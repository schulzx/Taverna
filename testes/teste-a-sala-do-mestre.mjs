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
  t("A cena não abre mão: põe o convite no campo", aMaoDePerguntas(MESA.torre, "cena").abreCampo.convite === W.campo.conviteDaCena);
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
      if (f.id !== "cena") t(`${m} · ${f.id} tem pergunta pronta`, mao.linhas.length > 0 || (f.id === "sabe" && m === "terras-estrada"));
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

console.log(`\na sala do mestre (SM2): ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
