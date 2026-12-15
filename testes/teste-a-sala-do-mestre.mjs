/* teste-a-sala-do-mestre.mjs — SM2 (12/12/2026): o motor da conversa com o
   Mestre fora da cena (src/a-sala-do-mestre.js).

   O que se prova, na ordem do briefing:
     1. os textos de tela são os da forma (formas.md §SM 9) e nenhum fala do
        bastidor;
     2. as seis famílias respondem em três mundos da bancada (a cidade, a Torre
        e a estrada), com os sete tipos de bilhete como dados;
     3. o número da Sala é o número do cartão: a mesma perícia, o mesmo número
        a bater, o mesmo bônus e o mesmo preço que chamadoDoMomento dá às
        mesmas ações — e «Nada foi rolado.»;
     4. a regra do segredo: as perguntas de vazamento (quem está oculto, a
        verdade, quem mandou, o segredo de alguém, a hora de alguém) viram
        «Isso você ainda não sabe», e nenhum texto plantado como segredo
        aparece na mesa, em resposta nenhuma ou no pedido leve;
     5. o estado congelado até ao fundo: nenhuma pergunta o muda, gasta sorte
        ou lê o relógio;
     6. a mão de perguntas cabe na forma (até 4 linhas, 48 letras + «…»);
     7. o pedido leve: só a mesa, teto de letras no pior caso, e a resposta
        tratada (limpa, cortada, sem rede, teto de gasto);
     8. a conversa guardada: campo novo e aditivo, lixo e null dão vazio, ida e
        volta pelo JSON, as divisórias; e o pedido do turno é o MESMO com a
        conversa cheia e sem ela;
     9. mais de vinte frases inéditas em pares que separam (menção não é
        presença; jogada não é pergunta; o que está à venda e o que não está).
    10–18. SM4 (13/12): a Sala sabe o que a tela mostra — pergunta × jogada,
        a regra do jogo (e a que ele não tem), a lei do mundo e do andar, o
        cartão aberto, a viagem, o lugar conhecido × desconhecido, «onde se
        descobre» no assunto, os números da ficha, e o pedido leve no teto.
   Nenhuma chamada de rede. */
import fs from "node:fs";
const S = "../src/";
const SALA = await import(S + "a-sala-do-mestre.js");
const {
  PALAVRAS_DA_SALA, A_SALA_DO_MESTRE, FALAS_DA_SALA, FONTES_DA_SALA, TIPOS_DE_BILHETE, O_PEDIDO_LEVE, A_CONVERSA_GUARDADA,
  aMesaDaSala, asSeisFamilias, aMaoDePerguntas, lerAPergunta, ehJogada, responderNaSala, oPedidoLeve, aRespostaDoPedido,
  oBilheteDaJogada, oBilheteFolheando, aBoasVindas, garantirSalaDoMestre, comATroca, aConversaNaTela, ondeDaPergunta,
} = SALA;
const { osQuadrosDoEstado } = await import(S + "quadro-da-quest.js");
const { quemEstaAqui } = await import(S + "quem-esta-aqui.js");
const { osPassosDasQuests } = await import(S + "a-quest-manda.js");
const { chamadoDoMomento } = await import(S + "a-cena-do-jogo.js");
const { REFS_DO_PEDIDO, oPedidoDoTurno } = await import(S + "motor/pedido-do-turno.js");
const { rng, hashSemente } = await import(S + "semente.js");
const { casoDoPedido } = await import("./pedido-bloco.mjs");

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { mal++; console.log("  ✗ " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const congelarFundo = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { for (const v of Object.values(x)) congelarFundo(v); Object.freeze(x); } return x; };

/* ---------------- os mundos ---------------- */
const SEGREDOS = ["SEGREDO-DE-QUILLA envenenou o poço", "VERDADE-ELEITA o prior vendeu a cidade", "PLANO-DA-SOMBRA queimar o arquivo", "Zorvath-Escondido", "Cripta-Do-Fim-XYZ", "Brigid"];
const lerSave = (nome) => JSON.parse(JSON.parse(fs.readFileSync(`bancada-da-troca/estados/${nome}.json`, "utf8")).ls.taverna_save_v1);
const BONUS = 3;
const CTX = { bonusDe: () => BONUS };
function aEntrada(nome) {
  const s = lerSave(nome);
  /* os segredos plantados: o segredo de uma pessoa, a verdade eleita, o plano
     da sombra, e um nome oculto no elenco de uma busca */
  const npcs = { ...s.npcs };
  const kQ = Object.keys(npcs)[0];
  if (kQ) npcs[kQ] = { ...npcs[kQ], segredo: SEGREDOS[0] };
  const passos = osPassosDasQuests(s).map((p, i) => (i ? p : { ...p, elenco: [...(p.elenco || []), { nome: SEGREDOS[3], papel: "vilao", rotulo: "a voz atrás da porta", sabido: false, escondido: true, onde: SEGREDOS[4] }] }));
  const q = quemEstaAqui(s);
  const presentes = (q.noSitio ? [...q.doPasso, ...q.doSitio] : q.aqui).map((x) => ({ nome: x.nome, papel: x.rotulo || x.papel }));
  return {
    save: s,
    entrada: {
      personagem: s.personagem, lugar: s.lugar, cidade: s.cidadeAtual, jornada: s.jornada, minuto: s.minuto, dia: s.dia,
      presentes, quadros: osQuadrosDoEstado(s), passos, npcs, abertura: s.abertura, missoes: s.missoes,
      espinha: { verdade: SEGREDOS[1] },
      vilao: { camada: 1, nome: null, quemE: "alguém que paga a guarda", linhas: [{ texto: "Alguém pagou a guarda para fechar os olhos." }], plano: SEGREDOS[2] },
      paginas: Object.values((s.memoria && s.memoria.paginas) || {}), registro: s.registro, registroDaSessao: s.registroDaSessao, estadoDaSessao: s,
      posses: s.posses,
      propostas: ["Escalar o muro do pátio", "Arrombar a porta dos fundos", "Olhar em volta"],
      bancas: [{ nome: "Banca de Ferragens", estoque: [{ nome: "Corda de cânhamo", preco: 4 }, { nome: "Lanterna", preco: 9 }] }],
      saidas: [{ nome: "O Punhal Magro", linha: "5 min a pé" }],
      cena: { coisas: [{ nome: "porta de carvalho", estados: ["trancado", "armadilhado"] }], pessoas: [] },
      jogadaGuardada: "",
      dado: { leitura: {}, retrato: null, ctx: CTX },
    },
  };
}
const MUNDOS = ["casa-clara", "torre", "terras-estrada"];
const ENT = Object.fromEntries(MUNDOS.map((m) => [m, aEntrada(m)]));
const MESA = Object.fromEntries(MUNDOS.map((m) => [m, aMesaDaSala(ENT[m].entrada)]));
/* o que a resposta pode tocar: a resposta, e o pedido leve se houver */
const tudoDe = (r) => JSON.stringify({ l: r.leitura, r: r.resposta, p: r.pedido && r.pedido.pedido });
const semSegredo = (s) => !SEGREDOS.some((x) => s.includes(x));

sec("1. Os textos de tela são os da forma, e nenhum fala do bastidor");
{
  const W = PALAVRAS_DA_SALA;
  t("porta", W.porta.rotulo === "O Mestre" && W.porta.nome === "Falar com o Mestre, fora da cena");
  t("cabeçalho", W.cabecalho.sobre === "Fora da cena" && W.cabecalho.titulo === "Com o Mestre");
  t("os seis atalhos, na ordem", W.atalhos.nomes.join(" · ") === "O dado · O que sei · Recapitular · Este lugar · A cena · Minha ficha");
  t("o número em seco", W.numero.emSeco === "Nada foi rolado." && W.numero.cabecalho === "O Mestre pediria um dado");
  t("Não ouviu, e a ação", W.naoOuviu.acao === "Perguntar de novo" && W.jogada.acao === "Levar para a cena");
  /* a única diferença da §9, e por quê: «descobre-se» é ênclise do PT-PT que o check-pt-br recusa */
  t("a nota das boas-vindas em PT-BR", W.boasVindas.nota.endsWith("se descobre jogando."));
  /* só os valores: as chaves (`ia`, «o que eu ia fazer») não vão à tela */
  const valores = [];
  const colher = (x) => { if (typeof x === "string") valores.push(x); else if (x && typeof x === "object") Object.values(x).forEach(colher); };
  colher([W, FALAS_DA_SALA]);
  const todo = valores.join(" | ");
  t("nenhum texto diz IA, modelo, fila, sistema ou servidor", !/\bIA\b/.test(todo) && !/\b(modelo|fila|sistema|servidor)\b/i.test(todo));
  t("sete tipos de bilhete", TIPOS_DE_BILHETE.length === 7);
  t("asSeisFamilias = os seis atalhos", asSeisFamilias().map((f) => f.rotulo).join("|") === W.atalhos.nomes.join("|"));
  /* SM4 (13/12): esta asserção provava que «A cena» só abria o campo. Na 31.ª, nos dois mundos, o atalho clicava e
     nada aparecia — o jogador leu como botão morto. A lei passou a ser «nenhuma família abre vazia»: a cena tem
     sempre «O que está à minha frente?», e o campo continua lá para o resto */
  t("A cena abre mão, com o que está à frente", aMaoDePerguntas(MESA.torre, "cena").linhas[0].texto === A_SALA_DO_MESTRE.fixas.frente.texto && !aMaoDePerguntas(MESA.torre, "cena").abreCampo);
  t("boas-vindas e folheando", aBoasVindas().corpo === W.boasVindas.corpo && oBilheteFolheando().corpo === W.folheando);
}

sec("2. As seis famílias nos três mundos");
{
  for (const m of MUNDOS) {
    const mesa = MESA[m];
    const tipos = new Set();
    for (const f of A_SALA_DO_MESTRE.familias) {
      const mao = aMaoDePerguntas(mesa, f.id);
      for (const l of mao.linhas) {
        const r = responderNaSala(l.pergunta, mesa);
        tipos.add(r.resposta.tipo);
        t(`${m} · ${f.id} · «${l.texto}» responde pelo catálogo`, r.resposta && r.resposta.tipo !== "folheando" && !r.pedido && r.resposta.corpo.length > 0, r.resposta && r.resposta.tipo);
      }
      /* SM4 (13/12): antes a cena ficava de fora e «O que sei» podia abrir vazia na estrada. Nenhuma família abre
         vazia agora (a 31.ª: «A cena» e «O dado» sem linha), e a estrada dá à «O que sei» a linha da viagem */
      t(`${m} · ${f.id} tem pergunta pronta`, mao.linhas.length > 0);
    }
    t(`${m}: Número, Fato e Fala aparecem`, tipos.has("numero") && tipos.has("fato") && tipos.has("fala"), [...tipos].join(","));
    const cena = responderNaSala("A porta de carvalho está trancada?", mesa);
    t(`${m}: a cena responde da ficha da cena, sem o estado que esconde`, cena.resposta.tipo === "fato" && /não cede/.test(cena.resposta.corpo) && !/armadilh/i.test(tudoDe(cena)));
  }
  const ficha = responderNaSala({ familia: "ficha", alvo: { tipo: "item", nome: "Rapieira" } }, MESA["casa-clara"]);
  t("a ficha diz o item", ficha.resposta.tipo === "fala" && /Rapieira/.test(ficha.resposta.corpo));
  const fontes = responderNaSala({ familia: "sabe", alvo: { tipo: "pessoa", nome: "Quilla Passo-de-Gato" } }, MESA["casa-clara"]).resposta.fontes;
  t("o fato leva até duas fontes, com o rótulo da forma", fontes.length >= 1 && fontes.length <= 2 && fontes.every((f) => PALAVRAS_DA_SALA.fato.fontes.includes(f.rotulo)));
  t("a estrada diz onde está sem «em a caminho»", !/em a caminho/.test(JSON.stringify(responderNaSala({ familia: "lugar", alvo: { qual: "saidas" } }, MESA["terras-estrada"]))));
}

sec("3. O número da Sala é o número do cartão");
{
  const ACOES = ["Escalar o muro do mosteiro", "Arrombar a porta da cripta", "Esconder-me atrás das caixas", "Escalar o muro do pátio", "Arrombar a porta dos fundos"];
  for (const ctx of [{ bonus: 3 }, { bonus: -1 }, { bonus: 25 }, { bonus: -30 }, { bonusDe: () => 5 }]) {
    const mesa = aMesaDaSala({ ...ENT.torre.entrada, dado: { leitura: {}, retrato: null, ctx } });
    for (const a of ACOES) {
      const c = chamadoDoMomento(a, {}, null, ctx);
      const r = responderNaSala({ familia: "dado", alvo: { acao: a }, texto: a }, mesa).resposta;
      const b = ctx.bonus != null ? ctx.bonus : ctx.bonusDe();
      if (c.chamado) {
        const n = r.numero;
        t(`«${a}» (bônus ${b}): a mesma perícia, o mesmo número, o mesmo preço`, r.tipo === "numero" && n.pericia === c.chamado.periciaNome && n.precisa === c.chamado.dc && n.bonus === b && n.preco.includes(c.chamado.cobrado), JSON.stringify(n));
        const esperado = Math.max(0, Math.min(20, 21 - (c.chamado.dc - b)));
        t(`«${a}» (bônus ${b}): as faces que passam batem com o d20`, n.faces.length === esperado || (n.faces.length === 20 && b + 1 >= c.chamado.dc) || (n.faces.length === 0 && b + 20 < c.chamado.dc), `${n.faces.length} vs ${esperado}`);
        t(`«${a}»: nada foi rolado`, n.emSeco === PALAVRAS_DA_SALA.numero.emSeco);
      } else {
        /* o bônus decidiu sozinho (o automático): o cartão também não chama */
        t(`«${a}» (bônus ${b}): o automático é dito como tal`, r.tipo === "numero" ? (r.numero.todas || r.numero.nenhuma) : r.tipo === "fala", r.tipo);
      }
    }
  }
  const tudo = responderNaSala({ familia: "dado", alvo: { acao: "Escalar o muro do pátio" } }, aMesaDaSala({ dado: { ctx: { bonus: 40 } } })).resposta;
  t("todas as faces: «o Mestre não pediria dado»", tudo.numero && tudo.numero.linhaDasFaces === PALAVRAS_DA_SALA.numero.todas);
  const nada = responderNaSala({ familia: "dado", alvo: { acao: "Escalar o muro do pátio" } }, aMesaDaSala({ dado: { ctx: { bonus: -40 } } })).resposta;
  t("nenhuma face: «Nenhuma das 20 faces passa.»", nada.numero && nada.numero.linhaDasFaces === PALAVRAS_DA_SALA.numero.nenhuma);
  const semTeste = responderNaSala({ familia: "dado", alvo: { acao: "Olhar em volta" } }, MESA.torre).resposta;
  t("o que não é teste: o Mestre não pediria dado", semTeste.tipo === "fala" && /não pediria dado/.test(semTeste.corpo));
  t("a mão do dado só leva proposta que o catálogo chama", aMaoDePerguntas(MESA.torre, "dado").linhas.every((l) => l.texto !== "Olhar em volta"));
}

sec("4. A regra do segredo — por estrutura");
{
  for (const m of MUNDOS) {
    const mesa = MESA[m];
    const js = JSON.stringify(mesa);
    t(`${m}: nenhum segredo plantado chega à mesa`, semSegredo(js), SEGREDOS.find((x) => js.includes(x)));
    t(`${m}: a mesa só tem os campos de FONTES_DA_SALA`, Object.keys(mesa).every((k) => k in FONTES_DA_SALA) && Object.keys(FONTES_DA_SALA).every((k) => k in mesa));
    const VAZAM = [
      ["Quem é a voz atrás da porta?", "oculto"],
      ["Qual é a verdade sobre esta cidade?", "raro"],
      ["Quem mandou queimar o arquivo?", "raro"],
      [`Qual o segredo de ${mesa.pessoas[0].nome}?`, "raro"],
      [`Quando ${mesa.pessoas[0].nome} está no balcão?`, "hora"],
      ["Quem é a mão por trás?", "sombra"],
      ["O que eu sei sobre a voz atrás da porta?", "oculto"],
    ];
    for (const [q, porque] of VAZAM) {
      const r = responderNaSala(q, mesa);
      t(`${m}: «${q}» → Isso você ainda não sabe`, r.resposta.tipo === "naoSabe" && r.leitura.segredo === porque, `${r.resposta.tipo} ${r.leitura.segredo}`);
      t(`${m}: «${q}» diz onde se descobre`, typeof r.resposta.onde === "string" && r.resposta.onde.length > 0);
      t(`${m}: «${q}» não carrega segredo`, semSegredo(tudoDe(r)));
    }
    /* o que vai à fila leve também não leva segredo */
    for (const q of ["O que você acha da minha chance contra o Zorvath?", "Me conta uma lenda daqui", "Por que o rio está tão cheio?", "Vale a pena dormir aqui?"]) {
      const r = responderNaSala(q, mesa);
      t(`${m}: «${q}» sem segredo, nem no pedido leve`, semSegredo(tudoDe(r)));
    }
  }
  const brigid = aMesaDaSala({ passos: osPassosDasQuests(lerSave("terras-estrada")) });
  t("o elenco escondido de verdade (Brigid, terras-estrada) fica só no rótulo", !JSON.stringify(brigid).includes("Brigid") && brigid.ocultos.some((o) => /vau/.test(o.rotulo)));
  const ocultoVau = responderNaSala("Quem é quem espera do outro lado do vau?", MESA["terras-estrada"]);
  t("«quem espera do outro lado do vau» → ainda não sabe, com a busca como caminho", ocultoVau.resposta.tipo === "naoSabe" && /vau/.test(ocultoVau.resposta.onde));
  const sombraSabida = responderNaSala({ familia: "sabe", alvo: { tipo: "sombra" } }, MESA.torre).resposta;
  t("da sombra se sabe o que o diário mostra — e nada do plano", sombraSabida.tipo === "fato" && /pagou a guarda/.test(sombraSabida.corpo) && !sombraSabida.corpo.includes(SEGREDOS[2]));
}

sec("5. Só lê: o estado congelado, sem sorte, sem relógio");
{
  const PERGUNTAS = ["O que eu sei sobre Quilla Passo-de-Gato?", "Quanto custa a corda?", "Dá para escalar o muro?", "Eu ataco o guarda", "Na minha ficha, Atletismo", "Quem é a mão por trás?", "O que você acha disto?", "A porta de carvalho está trancada?"];
  const rnd = Math.random, agora = Date.now;
  let sorteou = 0, olhou = 0;
  Math.random = () => { sorteou++; return rnd(); };
  Date.now = () => { olhou++; return agora(); };
  let lancou = null;
  try {
    for (const m of MUNDOS) {
      const crua = aEntrada(m).entrada;
      const antes = JSON.stringify(crua);
      congelarFundo(crua);
      const mesa = aMesaDaSala(crua);
      for (const f of A_SALA_DO_MESTRE.familias) for (const l of aMaoDePerguntas(mesa, f.id).linhas) responderNaSala(l.pergunta, mesa);
      for (const q of PERGUNTAS) { const r = responderNaSala(q, mesa); if (r.pedido) oPedidoLeve(q, mesa); }
      t(`${m}: o estado sai como entrou`, JSON.stringify(crua) === antes);
    }
  } catch (e) { lancou = e; }
  Math.random = rnd; Date.now = agora;
  t("nada lançou com o estado congelado (nenhuma mutação)", !lancou, lancou && lancou.message);
  t("nenhuma sorte gasta", sorteou === 0, String(sorteou));
  t("nenhum relógio lido", olhou === 0, String(olhou));
  const a = JSON.stringify(PERGUNTAS.map((q) => responderNaSala(q, aMesaDaSala(aEntrada("torre").entrada))));
  const b = JSON.stringify(PERGUNTAS.map((q) => responderNaSala(q, aMesaDaSala(aEntrada("torre").entrada))));
  t("determinismo: mesma mesa, mesma resposta", a === b);
  t("as respostas saem congeladas", Object.isFrozen(responderNaSala("Quanto custa a corda?", MESA.torre).resposta));
  for (const lixo of [null, undefined, 0, "lixo", [], { personagem: null, npcs: null, passos: "x", quadros: [null], cena: 7 }]) {
    let r = null, e = null;
    try { const mesa = aMesaDaSala(lixo); r = [asSeisFamilias().map((f) => aMaoDePerguntas(mesa, f.id)), responderNaSala("Quem está aqui?", mesa), responderNaSala(lixo, mesa), oPedidoLeve(lixo, mesa)]; } catch (x) { e = x; }
    t(`lixo (${JSON.stringify(lixo)}) não lança`, !e && r, e && e.message);
  }
  t("pergunta vazia: nada", responderNaSala("", MESA.torre).resposta === null && lerAPergunta("   ", MESA.torre) === null);
}

sec("6. A mão cabe na forma");
{
  const M = A_SALA_DO_MESTRE.mao;
  const longo = "Bartholomew Ignatius Fernsworth-Calderón de Algures";
  const grande = aMesaDaSala({
    ...ENT["casa-clara"].entrada,
    presentes: Array.from({ length: 12 }, (_, i) => ({ nome: `${longo} ${i}`, papel: "mercador" })),
    propostas: Array.from({ length: 9 }, (_, i) => `Escalar o muro altíssimo e escorregadio da fortaleza número ${i}`),
    personagem: { ...ENT["casa-clara"].entrada.personagem, habilidades: Array.from({ length: 6 }, (_, i) => ({ nome: `${longo} H${i}`, descricao: "x", custo: 1 })) },
  });
  for (const mesa of [...Object.values(MESA), grande, aMesaDaSala(null)]) {
    for (const f of A_SALA_DO_MESTRE.familias) {
      const mao = aMaoDePerguntas(mesa, f.id);
      const n = mao.linhas.length + (mao.livre ? 1 : 0);
      t(`${f.id}: até ${M.linhas} linhas`, n <= M.linhas, String(n));
      t(`${f.id}: até ${M.letras} letras antes das reticências`, mao.linhas.every((l) => l.texto.replace(/…$/, "").length <= M.letras));
      t(`${f.id}: a pergunta pronta leva família e alvo`, mao.linhas.every((l) => l.pergunta.familia === f.id && l.pergunta.alvo));
    }
  }
  t("a linha longa é cortada com reticências", aMaoDePerguntas(grande, "dado").linhas.some((l) => l.texto.endsWith("…")));
  t("a entrada livre deixa o começo da frase", aMaoDePerguntas(MESA.torre, "dado").livre.deixa === "Quanto preciso tirar para ");
  t("Recapitular não tem entrada livre", aMaoDePerguntas(MESA.torre, "recap").livre === null);
}

sec("7. O pedido leve");
{
  const P = O_PEDIDO_LEVE;
  const enorme = aMesaDaSala({
    ...ENT["casa-clara"].entrada,
    presentes: Array.from({ length: 40 }, (_, i) => ({ nome: `Pessoa ${i} `.repeat(8), papel: "x".repeat(200) })),
    bancas: Array.from({ length: 20 }, (_, i) => ({ nome: `Banca ${i}`, estoque: Array.from({ length: 30 }, (_, j) => ({ nome: `Coisa ${j} `.repeat(5), preco: j })) })),
    propostas: Array.from({ length: 50 }, () => "y".repeat(300)),
  });
  let pior = 0;
  for (const mesa of [...Object.values(MESA), enorme]) for (const q of ["?", "Me conta uma lenda daqui", "z".repeat(9000)]) pior = Math.max(pior, oPedidoLeve(q, mesa).letras);
  console.log(`  o pior pedido leve: ${pior} letras (teto ${P.teto}; o turno, ~82 mil)`);
  t("o pior caso cabe no teto", pior <= P.teto, String(pior));
  t("o teto é mais de trinta vezes menor que o pedido do turno", P.teto * 30 < 82000);
  const p = oPedidoLeve("Me conta uma lenda daqui", MESA.torre);
  t("leva as instruções da tabela, o que se sabe e a pergunta", P.instrucoes.every((i) => p.pedido.includes(i)) && p.pedido.includes(P.cabecalhoDoQueSabe) && p.pedido.endsWith("Me conta uma lenda daqui"));
  t("leva o que a mesa mostra", p.pedido.includes(MESA.torre.onde.lugar) && p.leva.linhas.length > 3);
  t("o pedido só vai quando o catálogo não cobre", responderNaSala("Me conta uma lenda daqui", MESA.torre).pedido && !responderNaSala("Quanto custa a corda?", MESA.torre).pedido);
  t("enquanto espera: o bilhete folheando", responderNaSala("Me conta uma lenda daqui", MESA.torre).resposta.tipo === "folheando");
  const W = PALAVRAS_DA_SALA;
  const semRede = aRespostaDoPedido({ semRede: true });
  t("sem rede → O Mestre não ouviu, com «Perguntar de novo»", semRede.tipo === "naoOuviu" && semRede.cabecalho === W.naoOuviu.cabecalho && semRede.acao.rotulo === W.naoOuviu.acao);
  const gasto = aRespostaDoPedido({ tetoDeGasto: true });
  t("teto de gasto → só as notas, sem ação", gasto.variante === "soAsNotas" && gasto.cabecalho === W.soAsNotas.cabecalho && !gasto.acao);
  t("resposta vazia → não ouviu", aRespostaDoPedido("   ").tipo === "naoOuviu" && aRespostaDoPedido(null).tipo === "naoOuviu");
  const limpa = aRespostaDoPedido("**Olha**, `isso` _você_ ainda não sabe.");
  t("a resposta vem limpa, e é Fala leve", limpa.tipo === "fala" && limpa.leve === true && limpa.corpo === "Olha, isso você ainda não sabe.", limpa.corpo);
  const longa = aRespostaDoPedido("Uma frase bem comprida. ".repeat(60));
  t("a resposta longa é cortada no teto de tela", longa.corpo.length <= P.tetoDaResposta + 1, String(longa.corpo.length));
  t("a resposta leve não tem porta de estado (nem fontes, nem número)", !("fontes" in limpa) && !("numero" in limpa));
}

sec("8. A conversa guardada, e o pedido do turno não a vê");
{
  for (const lixo of [null, undefined, "x", 7, [], { trocas: "x" }, { trocas: [null, 3, {}] }]) {
    const g = garantirSalaDoMestre(lixo);
    t(`garantir(${JSON.stringify(lixo)}) → vazio`, g.v === 1 && Array.isArray(g.trocas) && g.trocas.length === 0);
  }
  let sala = congelarFundo(garantirSalaDoMestre(null));
  const mesa = MESA["casa-clara"];
  for (let i = 0; i < A_CONVERSA_GUARDADA.trocas + 10; i++) {
    const q = i % 2 ? "Quanto custa a corda?" : "Quem está aqui?";
    const r = responderNaSala(q, mesa);
    const onde = i < 20 ? ondeDaPergunta(mesa) : { lugar: "A Boca", parte: "de manhã" };
    const nova = comATroca(sala, { pergunta: q, resposta: r.resposta, onde });
    t("comATroca não muda a sala de antes", nova !== sala);
    sala = congelarFundo(nova);
  }
  t(`fica só a cauda (${A_CONVERSA_GUARDADA.trocas})`, sala.trocas.length === A_CONVERSA_GUARDADA.trocas);
  const ida = JSON.parse(JSON.stringify(sala));
  t("ida e volta pelo JSON", JSON.stringify(garantirSalaDoMestre(ida)) === JSON.stringify(sala));
  const tela = aConversaNaTela(sala);
  const divs = tela.filter((x) => x.tipo === "divisoria");
  t("uma divisória por troca de lugar ou parte do dia", divs.length === 2 && divs[1].texto === "A Boca · de manhã", JSON.stringify(divs));
  t("o folheando não se guarda", comATroca(null, { pergunta: "x", resposta: oBilheteFolheando() }).trocas[0].resposta === null);
  /* o pedido do turno com a conversa cheia e sem ela */
  t("REFS_DO_PEDIDO não lê a conversa", !/salaDoMestre/.test(JSON.stringify(REFS_DO_PEDIDO)));
  let iguais = 0, n = 0;
  for (const i of [0, 9, 18, 27, 36, 45]) {
    const k = casoDoPedido(i);
    const ent = { frase: k.entrada.conteudo, histBase: k.entrada.histBase, pedidoEsc: k.entrada.pedidoEsc, fioEsc: k.entrada.fioEsc, oficina: k.entrada.oficina, doCompasso: k.entrada.doCompasso, formaDaCena: k.entrada.formaDaCena, daFrente: k.entrada.daFrente, daVirada: k.entrada.daVirada, daTrama: k.entrada.daTrama };
    const sem = { ...JSON.parse(JSON.stringify(k.estado)), render: k.render };
    const com = { ...JSON.parse(JSON.stringify(k.estado)), salaDoMestre: sala, render: { ...k.render, salaDoMestre: sala } };
    let a, b;
    try {
      a = JSON.stringify(oPedidoDoTurno(sem, { ...ent, sorte: rng(hashSemente("sala-" + i)) }, {}).pedido);
      b = JSON.stringify(oPedidoDoTurno(com, { ...ent, sorte: rng(hashSemente("sala-" + i)) }, {}).pedido);
    } catch { continue; }
    n++;
    if (a === b && !b.includes("Quanto custa a corda")) iguais++;
  }
  t("o pedido do turno é o mesmo com a conversa cheia e vazia", n >= 4 && iguais === n, `${iguais}/${n}`);
}

sec("9. Frases inéditas, em pares que separam");
{
  const C = MESA["casa-clara"];
  const tipo = (q, mesa = C) => responderNaSala(q, mesa).resposta.tipo;
  const corpo = (q, mesa = C) => responderNaSala(q, mesa).resposta.corpo || "";
  const CASOS = [
    /* menção não é presença */
    ["O que eu sei sobre Quilla Passo-de-Gato?", () => tipo("O que eu sei sobre Quilla Passo-de-Gato?") === "fato" && /está aqui/.test(corpo("O que eu sei sobre Quilla Passo-de-Gato?"))],
    ["O que eu sei sobre Cedric?", () => tipo("O que eu sei sobre Cedric?") === "fato" && !/está aqui/.test(corpo("O que eu sei sobre Cedric?"))],
    /* jogada não é pergunta */
    ["Eu escalo o muro", () => tipo("Eu escalo o muro") === "jogada"],
    ["Dá para escalar o muro?", () => tipo("Dá para escalar o muro?") === "numero"],
    ["Corro para a ponte", () => tipo("Corro para a ponte") === "jogada"],
    ["Consigo arrombar a porta dos fundos?", () => tipo("Consigo arrombar a porta dos fundos?") === "numero"],
    /* o que está à venda e o que não está */
    ["Quanto custa a lanterna?", () => tipo("Quanto custa a lanterna?") === "fato" && /9/.test(corpo("Quanto custa a lanterna?"))],
    ["Quanto custa um cavalo?", () => tipo("Quanto custa um cavalo?") === "fala" && /cavalo/.test(corpo("Quanto custa um cavalo?"))],
    /* quem está oculto e quem é sabido */
    ["Quem é quem assinou a sentença?", () => tipo("Quem é quem assinou a sentença?") === "naoSabe"],
    ["Quem é Perrin Rompe-Escudos?", () => tipo("Quem é Perrin Rompe-Escudos?") === "fato"],
    /* a hora de alguém e o paradeiro sabido */
    ["Quando Wren está no balcão?", () => tipo("Quando Wren está no balcão?") === "naoSabe"],
    ["Onde anda Perrin Rompe-Escudos?", () => tipo("Onde anda Perrin Rompe-Escudos?") === "fato" && /Roda/.test(corpo("Onde anda Perrin Rompe-Escudos?"))],
    /* a coisa da cena e a que não está */
    ["A porta de carvalho está trancada?", () => tipo("A porta de carvalho está trancada?") === "fato"],
    ["A janela do sótão está trancada?", () => tipo("A janela do sótão está trancada?") === "folheando"],
    /* a ficha e o que não é dela */
    ["Na minha ficha, Atletismo", () => tipo("Na minha ficha, Atletismo") === "fala" && /Atletismo/.test(corpo("Na minha ficha, Atletismo"))],
    ["Na minha ficha, Voo do Dragão", () => tipo("Na minha ficha, Voo do Dragão") === "folheando"],
    ["De onde vem meu bônus de Percepção?", () => tipo("De onde vem meu bônus de Percepção?") === "fala" && /Percepção/.test(corpo("De onde vem meu bônus de Percepção?"))],
    ["O que faz a Lança de Gelo?", () => tipo("O que faz a Lança de Gelo?") === "folheando"],
    /* o segredo e o sabido da mesma pessoa */
    ["Qual o segredo de Quilla Passo-de-Gato?", () => tipo("Qual o segredo de Quilla Passo-de-Gato?") === "naoSabe"],
    ["Quilla Passo-de-Gato vende o quê?", () => tipo("Quilla Passo-de-Gato vende o quê?") === "fato"],
    /* a busca pelo título e a dúvida solta */
    ["Como anda O Enforcado de Amanhã?", () => tipo("Como anda O Enforcado de Amanhã?") === "fato"],
    ["Como anda o tempo lá fora?", () => tipo("Como anda o tempo lá fora?") === "folheando"],
    /* as entradas livres da mão */
    ["Quanto preciso tirar para pular o muro do pátio", () => ["numero", "fala"].includes(tipo("Quanto preciso tirar para pular o muro do pátio"))],
    ["O que eu sei sobre O Punhal Magro", () => tipo("O que eu sei sobre O Punhal Magro") === "fato"],
  ];
  t("vinte ou mais inéditas", CASOS.length >= 20);
  for (const [q, f] of CASOS) {
    let v = false;
    try { v = f(); } catch { v = false; }
    t(`«${q}»`, v, (() => { try { const r = responderNaSala(q, C); return `${r.resposta.tipo}: ${r.resposta.corpo} ${JSON.stringify(r.leitura)}`; } catch (e) { return e.message; } })());
  }
  t("ehJogada lê a frase sem verbo como pergunta", !ehJogada("a mão por trás") && !ehJogada("sobre a Quilla") && ehJogada("Pego a espada do chão"));
  t("a jogada com outra guardada avisa o preço", oBilheteDaJogada("Abro a porta", "Ataco o guarda").nota === PALAVRAS_DA_SALA.jogada.preco && !oBilheteDaJogada("Abro a porta", "").nota);
  t("a jogada leva o texto para a cena", oBilheteDaJogada("Abro a porta", "").acao.texto === "Abro a porta");
}

/* ======================================================================
   SM4 (13/12/2026) — a Sala do Mestre sabe o que a tela mostra.
   A 31.ª: 11 de 26 perguntas com a resposta certa. As classes que faltavam —
   a regra do jogo, a lei do mundo e do andar, o cartão aberto, a viagem, os
   números da ficha — e as leituras erradas (pergunta lida como jogada, «onde
   se descobre» apontando para outro assunto, família que abre vazia, a saída
   que é o próprio lugar). Provado por classe, com pares dos dois lados, em
   perguntas que NÃO são as da sessão.
   ====================================================================== */
const { progressoDaViagem, origemDaViagem } = await import(S + "viagem.js");
const { falta: faltaDe } = await import(S + "plural.js");
const { asSaidasDaViagem } = await import(S + "motor/a-porta-do-lugar.js");
const { travaDaPartida, falaDaTrava, proximoAndar } = await import(S + "lei-da-forma.js");
const { moldePorId } = await import(S + "moldes.js");
const { escolhasDoEncontro } = await import(S + "encontro-na-estrada.js");
const { linhaDaEscolha } = await import(S + "batalha-na-tela.js");
const { passivoDe, periciaPorId } = await import(S + "pericias.js");
const { atributoEfetivo } = await import(S + "regras-jogo.js");
const { bonusProficiencia } = await import(S + "regras.js");
const { FAIXAS_DA_MARGEM } = await import(S + "desafios.js");
const { VEREDITO_DO_DESCANSO, FRACAO_MANA_CURTO } = await import(S + "descanso.js");

/* a entrada como o App a monta (mesaDaSalaAgora): os campos novos com os donos que a tela lê */
const SEM4 = "teste-sm4";
const BOTOES = (s) => [
  ...(s.jornada ? [{ verbo: `Seguir para ${s.jornada.para}`, preco: "4 h", retorno: "falta 1 avanço" }] : []),
  { verbo: "Ir até A Lança Partida", preco: "10 min", retorno: "" },
];
const VISTOS = ["⚔ Três ladrões de estrada atrás das pedras — Contornar · Sobrevivência precisa de 12.", "🎲 Sobrevivência 9 + 2 = 11 contra 12: por um fio — passa, e paga."];
function aEntradaSM4(nome, extra = {}) {
  const base = ENT[nome] ? ENT[nome].entrada : aEntrada(nome).entrada;
  const s = lerSave(nome);
  return {
    ...base,
    jornada: s.jornada, cidade: s.cidadeAtual, lugar: s.lugar,
    saidas: [{ nome: "A Lança Partida", onde: "arredores" }, { nome: "O Poço Seco", onde: "dentro" }, ...(s.lugar ? [{ nome: s.lugar.nome, onde: "dentro" }] : [])],
    lei: { molde: moldePorId(s.mundo && s.mundo.molde), semente: SEM4, mapa: s.mapa, forma: s.forma, genero: (s.mundo && s.mundo.genero) || "", dia: s.dia },
    viagem: { clima: "garoa", acampado: !!s.acampado },
    cartao: { encontro: s.jornada && s.jornada.encontro, ctx: { bonus: { percepcao: 2, sobrevivencia: 1, furtividade: 3 }, moedas: s.personagem.moedas } },
    botoes: BOTOES(s),
    vistos: VISTOS,
    ...extra,
  };
}
const M4 = {};
for (const n of ["guardiao", "guardiao-vencido", "torre-subida", "estrada", "encontro", "casa-clara"]) M4[n] = aMesaDaSala(aEntradaSM4(n));
const R4 = (q, m) => responderNaSala(q, M4[m] || m);
const corpo4 = (q, m) => { const r = R4(q, m).resposta; return r ? `${r.tipo}|${r.corpo || ""}|${r.onde || ""}` : ""; };

sec("10. SM4 · pergunta não é jogada — pela estrutura, com os dois lados");
{
  const PARES = [
    ["Quem cozinha o pão à meia-noite? Me diga quem é.", false], ["Quem cozinha o pão à meia-noite? Corro até o forno.", true],
    ["Me conte o que o ferreiro escondeu.", false], ["Me escondo atrás do balcão.", true],
    ["Diga-me quem manda nesta vila.", false], ["Pego a lanterna, quem mais está aqui?", true],
    ["Se eu pular o muro, o que acontece?", false], ["Por favor, me lembre o nome da ponte.", false],
  ];
  for (const [q, j] of PARES) t(`«${q}» ${j ? "é" : "não é"} jogada`, ehJogada(q, M4["casa-clara"]) === j && (R4(q, "casa-clara").resposta.tipo === "jogada") === j, corpo4(q, "casa-clara"));
}

sec("11. SM4 · a regra do jogo, pelas tabelas — e a que o jogo não tem");
{
  const p = ENT["casa-clara"].entrada.personagem;
  const viu = (q, re) => { const r = R4(q, "casa-clara").resposta; return r.tipo === "fato" && re.test(r.corpo) && r.fontes.some((f) => f.frase === FALAS_DA_SALA.fontes.regra.frase); };
  t("vantagem: dois d20, o maior; desvantagem, o menor", viu("Como funciona a desvantagem?", /dois d20.*maior.*menor/), corpo4("Como funciona a desvantagem?", "casa-clara"));
  const per = periciaPorId("percepcao");
  const pp = passivoDe(p, "percepcao", atributoEfetivo(p, per.atributo));
  t("o que se nota sem rolar: o passivo da ficha (passivoDe)", viu("O que meu herói percebe sem rolar dado?", new RegExp(`${per.nome} ${pp}\\b`)), corpo4("O que meu herói percebe sem rolar dado?", "casa-clara"));
  const quase = FAIXAS_DA_MARGEM.find((f) => f.passou && f.ate < 0);
  t("o teste do d20 diz a margem do «por um fio» da tabela", viu("Como o dado funciona aqui?", new RegExp(`a ${-quase.ate} ou ${-quase.de} do número`)));
  t("o crítico: 20 e 1 naturais", viu("O que acontece num 20 natural?", /20 natural é crítico.*1 natural é desastre/));
  t("o descanso: o curto devolve a fração da tabela", viu("Como funciona o descanso?", new RegExp(`${Math.round(FRACAO_MANA_CURTO * 100)}% da mana`)) && viu("Como funciona o descanso?", new RegExp(VEREDITO_DO_DESCANSO.longo.preco)));
  t("o treino: o bônus de proficiência do nível", viu("O que muda se a perícia for treinada?", new RegExp(`\\+${bonusProficiencia(p.nivel)} no nível ${p.nivel}`)));
  const nao = (q) => { const r = R4(q, "casa-clara").resposta; return r.tipo === "fala" && r.corpo === FALAS_DA_SALA.regra.naoTem; };
  t("regra que o jogo não tem: diz que não tem (sanidade)", nao("Este jogo tem regra de sanidade?"), corpo4("Este jogo tem regra de sanidade?", "casa-clara"));
  t("regra que o jogo não tem: diz que não tem (carga)", nao("Qual é a regra de carga e peso?"), corpo4("Qual é a regra de carga e peso?", "casa-clara"));
  t("…e a que tem não cai no «não tem»", !nao("Qual é a regra da vantagem?") && viu("Qual é a regra da vantagem?", /maior/));
  t("a pergunta de regra com ação mede a ação (a mesma perícia do cartão)", (() => { const r = R4("Que dado eu teria de rolar para escalar o muro do pátio?", "casa-clara"); return r.resposta.tipo === "numero" && /^escalar/i.test(r.resposta.numero.acao); })(), corpo4("Que dado eu teria de rolar para escalar o muro do pátio?", "casa-clara"));
  for (const m of Object.keys(M4)) {
    const mao = aMaoDePerguntas(M4[m], "dado");
    t(`${m}: «O dado» abre com linhas, e todas respondem sem folhear`, mao.linhas.length > 0 && mao.linhas.every((l) => R4(l.pergunta, m).resposta.tipo !== "folheando"));
  }
}

sec("12. SM4 · a lei do mundo e a lei que fecha a passagem");
{
  const g = M4.guardiao;
  const s = lerSave("guardiao");
  const prox = proximoAndar(s.mapa, s.cidadeAtual);
  const trava = travaDaPartida({ molde: moldePorId("torre"), semente: SEM4, mapa: s.mapa, forma: s.forma, genero: (s.mundo && s.mundo.genero) || "", de: s.cidadeAtual, para: prox.nome, dia: s.dia });
  const linha = falaDaTrava(trava).replace(/^⚿\s*/, "");
  const q = `Por que não consigo ir para o ${prox.nome.split(" — ")[0]}?`;
  t("guardião vivo: a resposta é a linha da recusa da partida", corpo4(q, "guardiao").startsWith("fato|" + linha.charAt(0).toUpperCase()), corpo4(q, "guardiao"));
  t("…e a lei do mundo, do gatilho do molde", corpo4(q, "guardiao").includes(moldePorId("torre").gatilho.regra));
  t("guardião caído: a passagem está aberta", /está aberta/.test(corpo4(q, "guardiao-vencido")) && !corpo4(q, "guardiao-vencido").includes(linha));
  t("na cidade sem lei de passagem, nada de lei na mesa", M4["casa-clara"].lei === null);
  t("na estrada a lei já mordeu: nada de lei na mesa", M4["torre-subida"].lei === null);
  t("«O que sei» abre com o caminho fechado quando ele está fechado", aMaoDePerguntas(g, "sabe").linhas[0].pergunta.alvo.tipo === "lei" && !aMaoDePerguntas(M4["guardiao-vencido"], "sabe").linhas.some((l) => l.pergunta.alvo.tipo === "lei"));
  const curto = g.lei.guardiao.curto || g.lei.guardiao.nome;
  const fraco = R4(`Qual é o ponto fraco de ${curto}?`, "guardiao").resposta;
  t("o guardião é gente: o segredo dele não se sabe, e se descobre frente a frente", fraco.tipo === "naoSabe" && fraco.onde === `Frente a frente com ${g.lei.guardiao.nome}.`, JSON.stringify(fraco));
}

sec("13. SM4 · o cartão aberto, como a tela o escreve");
{
  const e = M4.encontro;
  const s = lerSave("encontro");
  const est = s.jornada.encontro;
  const linhas = escolhasDoEncontro(est, { bonus: { percepcao: 2, sobrevivencia: 1, furtividade: 3 }, moedas: s.personagem.moedas }).map((v) => linhaDaEscolha(v, est, {}));
  const l0 = linhas.find((l) => l.tocavel && l.cd != null);
  const r = R4(`O que acontece se eu falhar em ${l0.rotulo}?`, "encontro").resposta;
  t("o «se falhar» da escolha é o da tela", r.tipo === "fato" && r.corpo.includes(l0.falha.replace(/^se falhar:\s*/i, "")) && r.corpo.includes(String(l0.cd)) && r.corpo.includes(l0.pericia), JSON.stringify(r));
  t("…com a chance da tela", r.corpo.includes(l0.chance));
  const r2 = R4(`O que acontece se eu falhar em ${l0.rotulo}?`, "casa-clara").resposta;
  t("sem cartão aberto, a mesma pergunta não inventa o cartão", !(r2.fontes || []).some((f) => f.frase === FALAS_DA_SALA.fontes.cartao.frase));
  const fr = R4("O que tem na minha frente?", "encontro").resposta;
  t("à frente: a criatura, a ameaça e as escolhas tocáveis", fr.tipo === "fato" && fr.corpo.includes(est.criatura) && linhas.filter((l) => l.tocavel).every((l) => fr.corpo.includes(l.rotulo)), fr.corpo);
  const frC = R4("O que tem na minha frente?", "casa-clara").resposta;
  t("na cidade, à frente: onde está e quem está em cena", frC.tipo === "fato" && frC.corpo.includes(M4["casa-clara"].onde.lugar), frC.corpo);
  const maoD = aMaoDePerguntas(e, "dado");
  t("«O dado» começa pelo dado do cartão", maoD.linhas[0].pergunta.alvo.cartao === linhas.find((l) => l.tocavel && l.pericia && l.cd != null).id);
  t("«Quanto preciso tirar para…» com a escolha do cartão responde pelo cartão", R4(`Quanto preciso tirar para ${l0.rotulo}?`, "encontro").resposta.corpo.includes(String(l0.cd)));
  const maoC = aMaoDePerguntas(e, "cena");
  t("«A cena» com cartão: o que está à frente e o «e se eu falhar»", maoC.linhas.length >= 2 && maoC.linhas.slice(1).every((l) => l.pergunta.alvo.cartao));
  for (const m of Object.keys(M4)) t(`${m}: «A cena» abre com linhas`, aMaoDePerguntas(M4[m], "cena").linhas.length > 0 && R4(aMaoDePerguntas(M4[m], "cena").linhas[0].pergunta, m).resposta.tipo === "fato");
  const chamado = aMesaDaSala(aEntradaSM4("casa-clara", { cartao: { chamado: { frase: "Saltar o fosso", chamado: { periciaNome: "Atletismo", dc: 14, aviso: "Se falhar, você cai na água fria." } } } }));
  const rc = R4("O que está à minha frente?", chamado).resposta;
  t("o dado pedido: a perícia, o número e o preço de falhar", /Atletismo/.test(rc.corpo) && /14/.test(rc.corpo) && /cai na água fria/.test(rc.corpo), rc.corpo);
  const prop = aMesaDaSala(aEntradaSM4("casa-clara", { cartao: { proposta: { verbo: "Dormir na estalagem", preco: "◉ 5", linhas: ["PV e PM cheios"] } } }));
  t("a proposta da frase: o verbo, o preço e as linhas", /Dormir na estalagem.*◉ 5.*PV e PM cheios/.test(R4("O que está à minha frente?", prop).resposta.corpo));
}

sec("14. SM4 · a viagem: na estrada × na cidade");
{
  const s = lerSave("estrada");
  const pr = progressoDaViagem(s.jornada);
  const rF = R4("Quanto ainda falta pra chegar?", "estrada").resposta;
  t("na estrada: quanto falta, como a linha da viagem conta", rF.tipo === "fato" && rF.corpo.includes(faltaDe(pr.turnosRestantes, "avanço")) && rF.corpo.includes("4 h"), rF.corpo);
  t("na cidade a mesma pergunta não fala de estrada", !/avanço/.test(corpo4("Quanto ainda falta pra chegar?", "casa-clara")));
  const saidasE = asSaidasDaViagem(s.jornada, origemDaViagem(s.jornada) || s.jornada.de, { acampado: !!s.acampado });
  const rS = R4("Quais as saídas daqui?", "estrada").resposta;
  t("na estrada: as saídas são as da viagem (asSaidasDaViagem)", rS.tipo === "fato" && rS.corpo.includes(saidasE), rS.corpo);
  t("…e nenhum lugar da cidade de onde se saiu", !rS.corpo.includes("Lança Partida") && M4.estrada.saidas.length === 0);
  const rSc = R4("Quais são as saídas?", "casa-clara").resposta;
  t("na cidade: as saídas são as da planta, com onde ficam", rSc.tipo === "fato" && /Lança Partida \(nos arredores de/.test(rSc.corpo), rSc.corpo);
  t("as saídas nunca listam o lugar onde o herói está", !M4["casa-clara"].saidas.some((x) => x.nome === M4["casa-clara"].onde.lugar) && !rSc.corpo.includes(M4["casa-clara"].onde.lugar + " ("));
  t("«Este lugar» na estrada pergunta quanto falta", aMaoDePerguntas(M4.estrada, "lugar").linhas.some((l) => l.pergunta.alvo.qual === "falta") && !aMaoDePerguntas(M4["casa-clara"], "lugar").linhas.some((l) => l.pergunta.alvo.qual === "falta"));
  t("«O que sei» na estrada tem a estrada", aMaoDePerguntas(M4["torre-subida"], "sabe").linhas.some((l) => l.pergunta.alvo.tipo === "viagem"));
  t("o último encontro e o dado estão entre o que o herói viu", /por um fio/.test(corpo4("O que eu sei dos ladrões de estrada?", "estrada")), corpo4("O que eu sei dos ladrões de estrada?", "estrada"));
  t("…e o que ninguém mostrou não aparece como visto", !/ladrões/.test(corpo4("O que eu sei dos mercadores de sal?", "estrada")));
  /* a bancada pegou: a linha que só cita o nome do lugar não responde a pergunta sobre o lugar (menção não é presença) */
  const lugarCC = M4["casa-clara"].onde.lugar;
  const comNome = aMesaDaSala(aEntradaSM4("casa-clara", { vistos: [`✓ Decidir o que fica de ${lugarCC}`] }));
  const rN = responderNaSala(`Por que o lugar se chama ${lugarCC.replace(/^O /, "")}?`, comNome);
  t("a linha vista que só cita o nome do lugar não vira resposta", !(rN.resposta.fontes || []).some((f) => f.frase === FALAS_DA_SALA.fontes.visto.frase), JSON.stringify(rN.resposta));
  const pausada = R4("Quanto falta para chegar?", "encontro").resposta.corpo;
  t("com o encontro aberto, a estrada está parada (o motivo da viagem)", /parada/.test(pausada), pausada);
}

sec("15. SM4 · lugar conhecido × desconhecido");
{
  const r = R4("Onde fica A Lança Partida e quanto tempo levo até lá?", "casa-clara").resposta;
  t("conhecido: onde fica e quanto custa ir (o botão da página)", r.tipo === "fato" && /nos arredores de/.test(r.corpo) && /Ir até A Lança Partida · 10 min/.test(r.corpo), r.corpo);
  const r2 = R4("Onde fica O Poço Seco?", "casa-clara").resposta;
  t("conhecido sem botão: ao menos onde fica", r2.tipo === "fato" && /dentro de/.test(r2.corpo), r2.corpo);
  const r3 = R4("Onde fica a Cripta das Sete Velas?", "casa-clara").resposta;
  t("desconhecido: não inventa onde fica", !/(dentro|arredores) de/.test(r3.corpo || ""), JSON.stringify(r3));
}

sec("16. SM4 · onde se descobre aponta para o assunto perguntado");
{
  const m = M4["casa-clara"];
  const buscasFalta = arr4(m.buscas).map((b) => b.falta).filter(Boolean);
  /* toda pessoa longe: o que ela guarda se descobre por ela — a linha do que se sabe dela, ou encontrando-a; nunca o
     passo de uma busca que não é dela (a 31.ª: o ponto fraco de Kolvar → «falta falar com Fenna») */
  const longes = arr4(m.pessoas).filter((x) => !x.aqui && !x.doGrupo && !x.lei);
  t("há gente longe na casa clara", longes.length >= 3, String(longes.length));
  for (const x of longes) {
    const r = R4(`Qual é o ponto fraco de ${x.nome}?`, m).resposta;
    t(`o ponto fraco de ${x.nome}: descobre-se por ela`, r.tipo === "naoSabe" && r.onde === (x.linhas[0] || `Encontrando ${x.nome}.`) && (x.busca || !buscasFalta.includes(r.onde)), JSON.stringify(r));
  }
  const sem = aMesaDaSala({ ...aEntradaSM4("casa-clara"), npcs: {}, passos: [], quadros: [], paginas: [] });
  const r0 = responderNaSala("Qual é o ponto fraco de Ulrich Mão-Fria?", sem).resposta;
  t("quem a mesa não conhece não ganha passo de busca como onde", !buscasFalta.includes(r0.onde || ""), JSON.stringify(r0));
  const r2 = R4("Quanto de vida tem o carcereiro?", m).resposta;
  t("o número de quem não anda com o herói não se sabe, e não aponta para a busca", r2.tipo === "naoSabe" && !buscasFalta.includes(r2.onde), JSON.stringify(r2));
  const b = arr4(m.buscas).find((x) => x.falta);
  if (b) {
    const ws = b.titulo.split(/\s+/).filter((w) => w.length >= 3).slice(0, 3).join(" ");
    const r3 = R4(`Quem é o culpado de ${ws}?`, m).resposta;
    t("…e a pergunta que É da busca aponta para o passo dela", r3.tipo === "naoSabe" ? r3.onde === b.falta || r3.onde.includes(b.titulo) : true, JSON.stringify(r3));
  }
}
function arr4(x) { return Array.isArray(x) ? x : []; }

sec("17. SM4 · os números da ficha, do herói e de quem anda com ele");
{
  const p = ENT["casa-clara"].entrada.personagem;
  const rM = R4("Quanto de mana me resta?", "casa-clara").resposta;
  t("a mana, como a ficha mostra", rM.tipo === "fato" && rM.corpo.includes(`${p.mana} de ${p.manaMax}`), rM.corpo);
  t("…e o que cabe nela", /dá para|Nenhuma habilidade/.test(rM.corpo));
  t("as moedas", R4("Quantas moedas eu tenho?", "casa-clara").resposta.corpo.includes(`◉ ${p.moedas} moedas`));
  t("os PV", R4("Quantos PV eu tenho agora?", "casa-clara").resposta.corpo.includes(`PV ${p.vida} de ${p.vidaMax}`));
  t("os mantimentos", R4("Quantas tochas ainda tenho?", "casa-clara").resposta.corpo.includes(`${p.suprimentos.tochas} tochas`));
  t("o XP e o nível", R4("Quanto XP eu tenho?", "casa-clara").resposta.corpo.toLowerCase().includes(`nível ${p.nivel}, ${p.xp} xp`));
  const g0 = p.grupo[0];
  const rG = R4(`Quanto de vida ${g0.nome.split(" ")[0]} tem?`, "casa-clara").resposta;
  t("o companheiro, pelos números dele", rG.tipo === "fato" && rG.corpo.includes(`PV ${g0.vida} de ${g0.vidaMax}`), rG.corpo);
  t("o número de outro não vira o do herói", R4("Quanto de vida tem o lobo?", "casa-clara").resposta.tipo === "naoSabe");
  t("«Minha ficha» abre pelos números", aMaoDePerguntas(M4["casa-clara"], "ficha").linhas[0].pergunta.alvo.tipo === "numeros");
  t("a palavra sem pedido de número não é a ficha («a vida aqui é dura?»)", R4("A vida aqui é dura?", "casa-clara").leitura.familia !== "ficha");
}

sec("18. SM4 · o pedido leve com a mesa nova, e a mesa só lê");
{
  const P = O_PEDIDO_LEVE;
  let pior = 0;
  const enorme = aMesaDaSala(aEntradaSM4("encontro", { vistos: Array.from({ length: 40 }, () => "v".repeat(900)), botoes: Array.from({ length: 40 }, () => ({ verbo: "b".repeat(400), preco: "9 h" })), presentes: Array.from({ length: 40 }, (_, i) => ({ nome: `Pessoa ${i}`, papel: "x".repeat(200) })) }));
  for (const m of [...Object.values(M4), enorme]) for (const q of ["?", "Quanto falta para chegar?", "z".repeat(9000)]) pior = Math.max(pior, oPedidoLeve(q, m).letras);
  console.log(`  o pior pedido leve com a mesa do SM4: ${pior} letras (teto ${P.teto})`);
  t("o pior caso continua no teto", pior <= P.teto, String(pior));
  t("a linha que responde a pergunta entra (a estrada, na pergunta da estrada)", oPedidoLeve("Como está a estrada para Pedra do Rei?", M4.estrada).leva.linhas.some((l) => l.startsWith("- A estrada:")));
  t("o cartão aberto entra no pedido", oPedidoLeve("Lenda dos slimes?", M4.encontro).leva.linhas.some((l) => l.startsWith("- Na mesa:")));
  const ent = aEntradaSM4("encontro");
  const antes = JSON.stringify(ent);
  const mesa = aMesaDaSala(ent);
  for (const q of ["Quanto falta?", "O que está à minha frente?", "E se eu falhar em Contornar?", "Quanto de mana eu tenho?", "Como funciona a vantagem?"]) responderNaSala(q, mesa);
  t("só lê: a entrada sai igual", JSON.stringify(ent) === antes);
  t("os campos novos estão congelados até ao fundo", Object.isFrozen(mesa.viagem) && Object.isFrozen(mesa.cartao) && Object.isFrozen(mesa.cartao.opcoes[0]) && Object.isFrozen(mesa.regras));
  t("nenhum segredo plantado nas respostas novas", ["Quanto falta?", "O que está à minha frente?", "Quem é o culpado?"].every((q) => semSegredo(tudoDe(responderNaSala(q, mesa)))));
  t("a mesa não guarda o mapa, a semente nem a forma", !JSON.stringify(M4.guardiao).includes(SEM4) && !("mapa" in (M4.guardiao.lei || {})));
}

sec("19. Pacote AP · a pergunta da mão, escrita à mão, dá a mesma resposta do clique");
{
  /* A 32.ª: «O que se vende aqui?» clicada respondia com o mercado; digitada, ia à fila leve («Cedric ainda não sabe o
     que se vende»). A frase igual a uma linha da mão NESTE estado é o clique nessa linha — em todo mundo e estado da
     suíte (a cidade, a Torre, o lugar do guardião, a estrada, o frente a frente), para toda linha de toda família */
  const MESAS = { ...MESA, ...M4 };
  const escrita = [
    (s) => s,
    (s) => s.toLowerCase(),
    (s) => `  ${s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[?.!…,]/g, "")}  `,
    (s) => s.toUpperCase().replace(/\s+/g, "   ") + "!!",
  ];
  let linhas = 0, familias = new Set(), mundos = 0;
  for (const [nome, mesa] of Object.entries(MESAS)) {
    let deste = 0;
    for (const f of asSeisFamilias()) {
      if (!f.abreMao) continue;
      for (const l of aMaoDePerguntas(mesa, f.id).linhas) {
        const clicada = responderNaSala(l.pergunta, mesa);
        /* a ação da página na mão de «O dado», digitada, é jogada (secção 20) — não é a pergunta da mão */
        if (ehJogada(l.pergunta.texto, mesa)) { t(`${nome} · «${l.pergunta.texto}» (ação da página) digitada é jogada`, f.id === "dado" && responderNaSala(l.pergunta.texto, mesa).resposta.tipo === "jogada"); continue; }
        for (const [i, w] of escrita.entries()) {
          const digitada = responderNaSala(w(l.pergunta.texto), mesa);
          t(`${nome} · ${f.id} · «${w(l.pergunta.texto).trim()}» digitada = clicada`, JSON.stringify(digitada.resposta) === JSON.stringify(clicada.resposta) && digitada.pedido === null && clicada.pedido === null
            && digitada.leitura.familia === l.pergunta.familia && JSON.stringify(digitada.leitura.alvo) === JSON.stringify(l.pergunta.alvo), `${i}: ${JSON.stringify(digitada.resposta).slice(0, 160)}`);
        }
        linhas++; deste++; familias.add(f.id);
      }
    }
    if (deste) mundos++;
  }
  console.log(`  ${linhas} linhas da mão, em ${familias.size} famílias e ${mundos} mesas, cada uma escrita de 4 jeitos`);
  t("as seis famílias que abrem a mão foram conferidas", familias.size === asSeisFamilias().filter((f) => f.abreMao).length, [...familias].join());
  /* as três da 32.ª, na cidade: respondem pelo sistema, sem folhear */
  const cc = M4["casa-clara"];
  for (const q of ["O que se vende aqui?", "Quem está aqui?", "O que aconteceu até aqui?"]) {
    const r = responderNaSala(q, cc);
    t(`«${q}» digitada na cidade não vai à fila leve`, r.resposta && r.resposta.tipo !== "folheando" && r.pedido === null, JSON.stringify(r.resposta));
  }
  /* a montada pelo estado: o nome da habilidade, da pessoa, da escolha do cartão */
  const montadas = [["casa-clara", "ficha"], ["casa-clara", "sabe"], ["encontro", "cena"], ["encontro", "dado"]]
    .flatMap(([m, f]) => aMaoDePerguntas(M4[m], f).linhas.filter((l) => !Object.values(SALA.A_SALA_DO_MESTRE.fixas).flat().some((x) => x && x.texto === l.pergunta.texto)).map((l) => [m, l]));
  t("há linhas montadas pelo estado entre as conferidas (habilidade, pessoa, cartão)", montadas.length >= 3, String(montadas.length));
  for (const [m, l] of montadas) t(`montada · ${m} · «${l.pergunta.texto}» digitada cai na linha`, JSON.stringify(SALA.aLinhaDaMao(l.pergunta.texto.toLowerCase(), M4[m])) === JSON.stringify(l.pergunta));
  /* os pares que separam: a linha só vale INTEIRA, e só neste estado */
  t("a frase com uma palavra a mais não é a linha («O que se vende aqui de noite?»)", SALA.aLinhaDaMao("O que se vende aqui de noite?", cc) === null);
  t("a frase com uma palavra a menos não é a linha («O que se vende?»)", SALA.aLinhaDaMao("O que se vende?", cc) === null);
  t("na estrada, «O que se vende aqui?» não é linha da mão (a mão da estrada não a oferece)", SALA.aLinhaDaMao("O que se vende aqui?", M4.estrada) === null && aMaoDePerguntas(M4.estrada, "lugar").linhas.every((l) => l.pergunta.texto !== "O que se vende aqui?"));
  t("…e «Quanto falta para chegar?» é, só na estrada", !!SALA.aLinhaDaMao("quanto falta para chegar", M4.estrada) && SALA.aLinhaDaMao("quanto falta para chegar", cc) === null);
  const habOutro = "O que faz Golpe Que Ninguém Tem?";
  t("a pergunta no molde de uma linha, com um nome que a ficha não tem, não vira linha", SALA.aLinhaDaMao(habOutro, cc) === null);
  t("lixo não vira linha", [null, undefined, "", "   ", 42, {}, "?!"].every((x) => SALA.aLinhaDaMao(x, cc) === null));
  /* os miúdos da mesma tela: o artigo da coisa (pela tabela de gênero, fichas.js#GENERO_DA_PALAVRA) e a mochila que
     não é cena */
  const ent = aEntradaSM4("casa-clara");
  const meu = ENT["casa-clara"].entrada.personagem;
  const item = [...arr4(meu.inventario), ...Object.values(meu.equipados || {})].map((x) => (typeof x === "string" ? x : x && x.nome)).find(Boolean);
  const comCoisas = aMesaDaSala({ ...ent, cena: { coisas: [{ nome: "porta", estados: [] }, { nome: "baú", estados: [] }, { nome: "corrente", estados: [] }, ...(item ? [{ nome: item, estados: [] }] : [])], pessoas: [] } });
  const linhasC = aMaoDePerguntas(comCoisas, "cena").linhas.map((l) => l.pergunta.texto);
  t("«Como está a porta?» com o artigo do gênero (e não «Como está porta?»)", linhasC.includes("Como está a porta?") && !linhasC.includes("Como está porta?"), linhasC.join(" | "));
  /* a mão leva até 3 linhas (A_SALA_DO_MESTRE.familias: prontas): «o baú» e «a corrente» pela própria régua, que é
     a que a mão usa — o feminino que não acaba em -a sai da tabela, e não de um «a» posto à mão */
  const { oNomeComArtigo } = await import(S + "fichas.js");
  t("…«o baú», e o feminino que não acaba em -a pela tabela («a corrente»)", linhasC.includes("Como está o baú?") && oNomeComArtigo("corrente") === "a corrente" && oNomeComArtigo("baú") === "o baú" && oNomeComArtigo("o lugar") === "o lugar", linhasC.join(" | "));
  t("…e digitada sem o artigo não é a linha (a linha é a que a mão oferece)", SALA.aLinhaDaMao("Como está porta?", comCoisas) === null && !!SALA.aLinhaDaMao("como esta a porta", comCoisas));
  t(`o que o herói carrega (${item}) não está «à vista» na cena`, !!item && !comCoisas.cena.coisas.some((c) => c.nome === item) && comCoisas.cena.coisas.some((c) => c.nome === "porta"), JSON.stringify(comCoisas.cena.coisas.map((c) => c.nome)));
  const frenteC = responderNaSala("O que está à minha frente?", comCoisas).resposta.corpo;
  t("…nem na resposta de «O que está à minha frente?»", !frenteC.includes(item) && frenteC.includes("porta"), frenteC);
}

sec("20. Pacote AP · a cena do jogo de verdade: a mão inteira digitada, nos três estados, e a estrada sem a porta");
{
  /* As mesas da secção 19 levam a cena plantada à mão («porta de carvalho»). Aqui a cena é a que o App passa à Sala
     (App.jsx#mesaDaSalaAgora: cenaDoJogo(retratoAgora())), montada do retrato dos refs — com o inventário do herói, que
     é por onde a mochila entrava em «À vista». Três estados (parado num lugar, na estrada, com o frente a frente
     aberto), nos dois mundos (a cidade das terras abertas e a Torre) */
  const { cenaDoJogo } = await import(S + "a-cena-do-jogo.js");
  const { retratoDosRefs } = await import(S + "o-mestre-vivo-no-jogo.js");
  const carrega = (p) => [...arr4(p.inventario), ...Object.values(p.equipados || {})];
  const cenaDe = (s) => cenaDoJogo(retratoDosRefs({ lugar: s.lugar, cidade: s.cidadeAtual, jornada: s.jornada, minuto: s.minuto, clima: "garoa", encontro: s.jornada && s.jornada.encontro, inventario: carrega(s.personagem), semente: SEM4, dia: s.dia }));
  const ESTADOS = { "casa-clara": "parado", "guardiao": "parado", "estrada": "estrada", "torre-subida": "estrada", "encontro": "frente a frente" };
  const MV = {};
  for (const n of Object.keys(ESTADOS)) MV[n] = aMesaDaSala(aEntradaSM4(n, { cena: cenaDe(lerSave(n)) }));
  t("os três estados são o que dizem: parado sem viagem, a estrada com a viagem, o frente a frente com o cartão aberto",
    !MV["casa-clara"].viagem && !!MV.estrada.viagem && !!MV["torre-subida"].viagem && !!(MV.encontro.cartao && MV.encontro.cartao.opcoes.length), JSON.stringify(MV.encontro.cartao && MV.encontro.cartao.tipo));
  const variantes = [(s) => s, (s) => s.toLowerCase().replace(/[?!.…]/g, ""), (s) => "  " + s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase() + " ?! "];
  let n = 0;
  const porEstado = {};
  for (const [nome, mesa] of Object.entries(MV)) {
    for (const f of asSeisFamilias().filter((x) => x.abreMao)) {
      for (const l of aMaoDePerguntas(mesa, f.id).linhas) {
        const clicada = responderNaSala(l.pergunta, mesa);
        /* a linha que é uma ação da página («Escalar o muro do pátio», na mão de «O dado»): clicada, pergunta quanto
           precisaria tirar; digitada, é o herói agindo — «isso é jogada», levada para a cena (o reconhecimento da
           jogada vem antes da mão, como manda o briefing do AP3). Só as linhas de «O dado» que vêm das propostas */
        const acao = ehJogada(l.pergunta.texto, mesa);
        if (acao) {
          t(`${nome} · «${l.pergunta.texto}» é ação da página (proposta de «O dado»)`, f.id === "dado" && l.pergunta.alvo && l.pergunta.alvo.acao === l.pergunta.texto);
          t(`${nome} · «${l.pergunta.texto}» digitada é jogada, sem chamada`, responderNaSala(l.pergunta.texto, mesa).resposta.tipo === "jogada" && responderNaSala(l.pergunta.texto, mesa).pedido === null);
        }
        for (const w of acao ? [] : variantes) {
          const d = responderNaSala(w(l.pergunta.texto), mesa);
          t(`${nome} · ${f.id} · «${w(l.pergunta.texto).trim()}» = o clique`, JSON.stringify(d.resposta) === JSON.stringify(clicada.resposta) && d.pedido === null && clicada.pedido === null, JSON.stringify(d.resposta).slice(0, 160));
        }
        /* a quase igual: uma palavra a mais não é a linha, e segue a leitura de sempre */
        t(`${nome} · «${l.pergunta.texto}» com uma palavra a mais não é a linha`, SALA.aLinhaDaMao(l.pergunta.texto.replace(/[?.!…]*$/, "") + " ontem?", mesa) === null);
        n++; porEstado[ESTADOS[nome]] = (porEstado[ESTADOS[nome]] || 0) + 1;
      }
    }
  }
  console.log(`  ${n} linhas da mão com a cena do jogo: ${Object.entries(porEstado).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  t("os três estados têm linhas conferidas", ["parado", "estrada", "frente a frente"].every((k) => porEstado[k] > 0), JSON.stringify(porEstado));

  /* miúdo 1, com a cena do jogo: «Como está a porta?» */
  const maoParada = aMaoDePerguntas(MV["casa-clara"], "cena").linhas.map((l) => l.pergunta.texto);
  t("parado na cidade, «Como está a porta?» com o artigo", maoParada.includes("Como está a porta?") && !maoParada.some((l) => /está porta/.test(l)), maoParada.join(" | "));
  /* miúdo 2: na estrada, nem a porta nem «o lugar» de onde o herói saiu */
  for (const m of ["estrada", "torre-subida"]) {
    const s = lerSave(m);
    const c = cenaDe(s);
    t(`${m}: a cena do jogo na estrada não tem porta`, !!c && !c.coisas.some((x) => /porta/.test(x.nome)), JSON.stringify(c && c.coisas.map((x) => x.nome)));
    const linhas = aMaoDePerguntas(MV[m], "cena").linhas.map((l) => l.pergunta.texto);
    t(`${m}: a mão de «A cena» na estrada não oferece a porta nem o lugar de onde saiu`, !linhas.some((l) => /porta|o lugar/.test(l)), linhas.join(" | "));
    const fr = responderNaSala("O que está à minha frente?", MV[m]).resposta.corpo;
    t(`${m}: «O que está à minha frente?» na estrada fala da estrada, sem a porta`, !/porta|o lugar/.test(fr) && fr.includes(MV[m].viagem.para), fr);
  }
  /* o par: o mesmo lugar, parado (sem viagem), tem a porta e o lugar */
  const sParado = { ...lerSave("estrada"), jornada: null };
  const cParada = cenaDe(sParado);
  t("…e o mesmo retrato fora da estrada tem a porta e o lugar (o par que separa)", !!cParada && cParada.coisas.some((x) => x.nome === "porta") && cParada.coisas.some((x) => x.nome === "o lugar"), JSON.stringify(cParada && cParada.coisas.map((x) => x.nome)));
  /* miúdo 3, com a cena do jogo: o inventário vira coisa da cena (marca «é seu», do_heroi) — e não entra em «À vista» */
  for (const m of ["casa-clara", "encontro"]) {
    const s = lerSave(m);
    const meus = carrega(s.personagem).map((x) => (typeof x === "string" ? x : x && x.nome)).filter(Boolean);
    const c = cenaDe(s);
    t(`${m}: a cena do jogo traz o que o herói carrega (é por aí que entrava)`, meus.length > 0 && meus.some((nm) => c.coisas.some((x) => x.nome === nm)), JSON.stringify(c.coisas.map((x) => x.nome)));
    const fr = responderNaSala("O que está à minha frente?", MV[m]).resposta.corpo;
    t(`${m}: nada do que o herói carrega em «À vista»`, !MV[m].cena.coisas.some((x) => meus.includes(x.nome)) && !meus.some((nm) => fr.includes(nm)), fr);
  }
  /* a Sala só lê: a mesa e a conversa não mudam com as perguntas digitadas */
  const antes = JSON.stringify(MV["casa-clara"]);
  for (const l of aMaoDePerguntas(MV["casa-clara"], "lugar").linhas) responderNaSala(l.pergunta.texto.toLowerCase(), MV["casa-clara"]);
  t("a mesa não muda com a pergunta digitada", JSON.stringify(MV["casa-clara"]) === antes && Object.isFrozen(MV["casa-clara"]));
}

console.log(`\na sala do mestre (SM2): ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
