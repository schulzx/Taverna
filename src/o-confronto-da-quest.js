/* ============================================================
   O CONFRONTO DA QUEST — a besta em cena, pelo cartão do encontro
   (S7, 17/11/2026) — src/o-confronto-da-quest.js

   A sessão de 15/11 fechou «O Que Desce ao Anoitecer» sem a besta
   aparecer (mente/lancamento/analise-jogo.md, P0-3). A regra do motor já
   diz que a etapa de confronto só fecha com ela em cena
   (O_CLIMAX_DA_QUEST, biblioteca-de-quests.js); este módulo é o lado que
   a põe lá:

     oConfrontoAqui(passos, onde, { mundo, aberto }) → estado | null
       Os passos ativos (osPassosDasQuests, a-quest-manda.js) dizem que
       etapa de confronto pede quem, e onde é o covil. Com o herói NO
       covil (noLugarDoPasso), nasce o encontro — o mesmo estado de
       encontro-na-estrada.js, com a tabela do confronto
       (ESCOLHAS_DO_CONFRONTO): espreitar, falar, capturar, lutar, recuar,
       cada uma com o veredito antes do clique. O herói chega primeiro (é
       ele quem procura), e todo dado falhado é luta: não há clímax sem
       risco. A ficha de quem se encontra sai do mundo (chefePorNome): o
       nível e a ameaça do servo, nunca um número inventado aqui.

     oLivroDoEncontro(livro, estado, { dia, turno }) → livro
       O encontro resolvido escreve «encontrado» no livro de factos, pelo id
       do papel — é o facto que a etapa de confronto exige. A captura
       escreve também a queda (rendido: o «poupou» da ficha). Recuar não
       escreve nada: quem recuou não esteve frente a frente. E o desfecho
       que abre luta também não (S7c): quem decide é o fim da luta — vencer
       escreve a queda; perder ou fugir não escreve nada.

     aDerrotaNoConfronto(estado, como) → { chave, efeitos, acabou, naoPode } | null
       S7c (17/11, a sessão jogada): a luta do confronto PERDIDA, ou fugida,
       não fecha nada — a besta segue viva e solta, a etapa continua aberta
       e o confronto pode ser tentado de novo. O que ela devolve: a chave do
       confronto (o App guarda-a: a besta fica ALERTA, e o cartão seguinte
       nasce com ela já a ver o herói — o Espreitar some, pela regra de
       sempre do cartão), o preço que não é da luta (o relógio do vilão anda
       um passo, pela porta de EFEITOS_DA_QUEST) e a linha da pauta que diz
       ao Narrador o que de facto aconteceu. A bolsa, as horas e o cativeiro
       já os cobra a saída da luta (saida-da-luta.js) — aqui não se repete.

   PURO E DETERMINÍSTICO. Nenhuma sorte aqui (o dado é do App, pela semente
   do turno); o `null` e o lixo dão null ou o livro de antes — nunca lançam.
   ============================================================ */
import { noLugarDoPasso } from "./a-quest-manda.js";
import { chefePorNome } from "./mundo-base.js";
import { QUEM_FALA, ESCOLHAS_DO_CONFRONTO, escolhasDoEncontro, O_SEU_JEITO } from "./encontro-na-estrada.js";
import { anotarTurno, RESOLVER_NOME } from "./livro-de-factos.js";
import { aEscolhaDoAtaque, aEscolhaDeAtacar, osAdversariosDoEncontro, aLinhaDoAtaque, oAlvoDaLeitura } from "./a-luta-e-a-cena.js";
import { aFraseEmpunha, aFraseApontaPara, aFraseNomeia, semOArmamento } from "./o-que-o-heroi-empunha.js";
import { O_OUVIDO } from "./o-ouvido.js";
import { aCartaDaFrase } from "./motor/a-quest-ate-o-fim.js";

/* `ameacaSemFicha`: quem o mundo não acha pelo nome (um servo de uma
   campanha antiga) entra pela ameaça do meio dos tenentes (chefesDoMundo:
   competente, elite ou lendário). `naoEscreve`: os desfechos que não são
   encontro. `rendido`: os que são também uma queda sem sangue. */
export const O_CONFRONTO_DA_QUEST = Object.freeze({
  ameacaSemFicha: "competente",
  naoEscreve: Object.freeze(["recuou"]),
  rendido: Object.freeze(["capturou"]),
  /* S7c: o desfecho com luta não escreve o encontro — a derrota passava
     por aqui (o «descoberto» do Espreitar falhado escrevia «encontrado», e
     o assobio fechava a etapa com a besta livre) */
  lutaNaoEscreve: true,
  /* S7c: os fins de luta que não são vitória, e o que custam além da
     saída da luta: um passo do relógio do vilão */
  derrota: Object.freeze({
    comos: Object.freeze(["derrota", "queda", "encerrada", "fuga"]),
    efeitos: Object.freeze([Object.freeze({ tipo: "relogio_do_fio", n: 1 })]),
    tetoDeAlertas: 24,
  }),
  porque: "a etapa de confronto só fecha com a besta em cena (O_CLIMAX_DA_QUEST); o encontro no covil é o que a põe lá",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).trim();
const chaveDe = (c) => `${c.quest}|${c.etapa}|${c.papel}`;

export function oConfrontoAqui(passos, onde, opcoes) {
  try {
    const o = obj(opcoes) || {};
    const W = obj(o.mundo) || {};
    const recusados = new Set(arr(o.recusados).map(String));
    const alertas = new Set(arr(o.alertas).map(String));
    for (const p of arr(passos)) {
      const c = obj(p) && obj(p.confronto);
      if (!c || !limpo(c.quem) || !obj(c.covil)) continue;
      if (!noLugarDoPasso(c.covil, onde)) continue;
      const quest = { quest: limpo(p.quest), etapa: limpo(p.etapa), papel: limpo(c.papel) };
      if (recusados.has(chaveDe(quest))) continue;
      const alerta = alertas.has(chaveDe(quest));
      let ficha = null;
      try { ficha = c.nome ? chefePorNome(W.semente, W.mapa, W.genero, c.nome, W.lex) : null; } catch { ficha = null; }
      const ameaca = (ficha && ficha.ameaca) || O_CONFRONTO_DA_QUEST.ameacaSemFicha;
      const nivel = ficha && Number.isFinite(Number(ficha.nivel)) ? Number(ficha.nivel) : null;
      /* gente fala («Nome, o Título»); o bicho só se a espécie fala (QUEM_FALA) */
      const gente = limpo(c.nome).includes(",");
      const fala = gente || (!!ficha && QUEM_FALA.includes(ficha.especie));
      const nomeNaLuta = limpo(c.nome) || limpo(c.quem);
      return {
        versao: 1,
        tabela: "confronto",
        fase: "escolha",
        criatura: limpo(c.quem), ameaca, quantos: 1,
        inimigos: [{ nome: nomeNaLuta, ameaca, ...(nivel != null ? { nivel } : {}) }],
        nivelRef: nivel,
        perigo: null,
        importante: true, lendario: ameaca === "lendario", aEvitar: false, razao: null,
        fala, fugaAberta: true, naoInveste: "importante",
        clima: null, sinal: null, pedido: null,
        quemViu: alerta ? "eles" : "heroi",
        ...(alerta ? { alerta: true } : {}),
        percepcao: null,
        escolha: null, teste: null, desfecho: null,
        /* `covilCidade` (lote Q, 01/12): campo novo e aditivo — é por ele que o
           cartão sabe se o herói ainda está no covil (oConfrontoForaDoCovil) */
        quest: { ...quest, alvo: limpo(c.id), nome: nomeNaLuta, covil: limpo(c.covil.nome), covilCidade: limpo(c.covil.cidade) },
      };
    }
    return null;
  } catch { return null; }
}

/* A FICHA DE QUEM SE ENCONTROU: quem a quest pôs à frente entra no registo
   da gente (o sítio, o dia, inimigo), pela porta de sempre — é assim que o
   papel dele ganha id e o «encontrado» e o «derrotou» passam a contar.
   Quem já lá está fica como está (null: nada a fazer). */
export function aFichaDoEncontrado(estado, npcs, opcoes) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const nome = q ? limpo(q.nome) : "";
    if (!nome || limpo(q.alvo) || e.fase !== "resolvido") return null;
    if (obj(npcs) && obj(npcs[nome])) return null;
    const o = obj(opcoes) || {};
    return { nome, conhecidoEm: Number.isFinite(Number(o.dia)) ? Number(o.dia) : 0, local: limpo(q.covil), relacao: "inimigo", status: "vivo", consultas: 0 };
  } catch { return null; }
}

/* a chave que o App guarda quando o herói recua: o mesmo confronto não
   volta a abrir enquanto ele não sair do covil */
export function aChaveDoConfronto(estado) {
  const q = obj(estado) && obj(estado.quest);
  return q ? chaveDe(q) : "";
}

export function oLivroDoEncontro(livro, estado, opcoes) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const d = e && obj(e.desfecho);
    /* 03/12 (Pacote D do lote da 21.ª): e a jogada própria («Do seu jeito», O_SEU_JEITO de
       encontro-na-estrada.js) — o sucesso dela é o mesmo fato que a etapa de confronto exige */
    if (!q || !d || e.fase !== "resolvido" || !(ESCOLHAS_DO_CONFRONTO.escolhas[e.escolha] || (e.escolha === O_SEU_JEITO.id && e.seuJeito))) return livro;
    if (O_CONFRONTO_DA_QUEST.naoEscreve.includes(d.id)) return livro;
    if (O_CONFRONTO_DA_QUEST.lutaNaoEscreve && d.luta) return livro;
    /* o servo que ainda não entrou no registo não tem id: escreve-se pelo id
       que o registo lhe vai dar (`npc|Nome`, RESOLVER_NOME) — o mesmo que o
       papel resolve quando a ficha dele entra (aFichaDoEncontrado) */
    const quem = limpo(q.alvo) || (limpo(q.nome) ? RESOLVER_NOME.prefixoDoRegisto + limpo(q.nome) : "");
    if (!quem) return livro;
    const o = obj(opcoes) || {};
    const ocorrido = { dia: o.dia, turno: o.turno, encontros: [{ quem, como: d.id }] };
    if (O_CONFRONTO_DA_QUEST.rendido.includes(d.id)) ocorrido.derrotados = [{ nome: quem, como: "rendido" }];
    return anotarTurno(livro, ocorrido).factos;
  } catch { return livro; }
}

/* A DERROTA NO CONFRONTO (S7c). `como`: o desfecho do fecho da luta
   (notarFechoDaLuta: derrota, queda, encerrada) ou «fuga». A vitória e o
   lixo dão null — nada a cobrar. */
export function aDerrotaNoConfronto(estado, como) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const D = O_CONFRONTO_DA_QUEST.derrota;
    if (!q || !limpo(q.quest) || !D.comos.includes(como)) return null;
    const nome = limpo(q.nome) || limpo(e.criatura) || "a besta";
    const fugiu = como === "fuga";
    return {
      chave: chaveDe(q),
      efeitos: D.efeitos.map((x) => ({ ...x })),
      acabou: [fugiu
        ? `fugi de ${nome}; segue viva e solta, e agora sabe de mim`
        : `${nome} me venceu e foi embora; segue viva e solta, e agora sabe de mim`],
      naoPode: [`narrar ${nome} vencida, presa, domada ou levada: segue solta`],
    };
  } catch { return null; }
}

/* ============================================================
   O CARTÃO À FRENTE (lote Q, 01/12/2026 — a 19.ª sessão jogada, P0-2)

   A prova jogada contou que «o clímax não acontece onde a quest manda». A
   bancada sem IA, com o save da própria sessão, mostrou outra coisa: o
   cartão do confronto ABRE no covil (a Terra Torta) assim que o herói lá
   chega — e foi o resto que falhou:
     · a frase que declara o confronto («entro na toca e encaro o que desce
       ao anoitecer», «disparo um raio da varinha nela») ia ao Narrador como
       conversa, com o veto «a escolha é do jogador», e o cartão ficava onde
       estava; o próprio cartão promete «ou escreva o que você faz»;
     · o cartão seguia o herói para fora do covil (o Posto Partido, dias
       depois) e, à partida, a estrada dizia «há alguma coisa na estrada à
       frente» — a criatura parecia um encontro de estrada (T34).

   A CLASSE: o cartão à frente não era a cena. Fecha-se em três peças:
     aEscolhaDoCartaoPelaFrase(estado, turno) → id | null
       A frase escrita com o cartão aberto é a resposta à pergunta dele
       quando o SISTEMA a lê como uma das escolhas: a família do ouvido
       (lutar → Lutar; falar/convencer → Falar, se a criatura fala) ou a
       perícia do desafio que o catálogo rolaria (Furtividade → Espreitar,
       ou Esconder-se na estrada). O alvo, quando o ouvido resolveu um, tem
       de ser quem está do outro lado; resolvido noutra pessoa, a frase é
       com ela, e o cartão fica. A escolha tem de estar disponível (a mesma
       régua do cartão). Nunca uma palavra da frase.
     oConfrontoForaDoCovil(estado, onde) → boolean
       O cartão do confronto com o herói já fora do covil: a fiação fecha-o
       como um recuo (não escreve nada: quem saiu não esteve frente a frente).
     aLinhaDoEncontroAFrente(estado) → texto
       A linha de quem quer partir com o cartão por decidir — a criatura
       «à sua frente» no confronto, «na estrada» na estrada.
   ============================================================ */
export const A_FRASE_DIANTE_DO_CARTAO = Object.freeze({
  /* a família do ouvido (o-ouvido.js) → a escolha, por tabela do cartão. Na
     estrada, Negociar paga tributo: um preço em moedas não sai de uma frase
     sem o veredito à vista (a lei «o veredito antes do clique»), e fica no
     toque do cartão */
  porFamilia: Object.freeze({
    confronto: Object.freeze({ lutar: "lutar", falar: "negociar", convencer: "negociar" }),
    estrada: Object.freeze({ lutar: "lutar" }),
  }),
  /* a perícia do desafio que a frase rolaria (pericias.js) → a escolha */
  porPericia: Object.freeze({
    confronto: Object.freeze({ furtividade: "espreitar" }),
    estrada: Object.freeze({ furtividade: "esconder" }),
  }),
  naCena: "aqui",
  /* 01/12 (a junção dos lotes Q e P): a frase MARCA a escolha no cartão, como
     o toque marca, e é o botão do cartão que rola — o veredito antes do clique.
     Uma ação, uma forma: o ataque por frase (a-luta-e-a-cena.js) já fazia assim. */
  marcada: "✦ O cartão do encontro marca o que você escolheu — o dado e o preço estão nele, antes do lance.",
  aFrente: Object.freeze({
    confronto: "{quem} está à sua frente: primeiro, o que você faz?",
    estrada: "Há alguma coisa na estrada à frente: primeiro, o que você faz?",
  }),
  porque: "a 19.ª sessão: o cartão do confronto abria no covil, mas a frase que o enfrentava não chegava a ele, e ele seguia o herói para fora",
});

const semAcento = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
/* quem está do outro lado: os nomes e ids da luta, o id do papel, e o rótulo */
function eDoOutroLado(estado, alvo) {
  const id = limpo(alvo.id);
  const ids = arr(estado.inimigos).map((x) => limpo(obj(x) ? x.id : "")).concat([limpo(obj(estado.quest) ? estado.quest.alvo : "")]).filter(Boolean);
  if (id && ids.length) return ids.includes(id);
  const nomes = arr(estado.inimigos).map((x) => semAcento(obj(x) ? x.nome : x)).concat([semAcento(estado.criatura)]).filter(Boolean);
  return nomes.includes(semAcento(alvo.nome));
}

export function aEscolhaDoCartaoPelaFrase(estado, turno) {
  try {
    const e = obj(estado);
    const T = obj(turno);
    if (!e || !T || e.fase !== "escolha") return null;
    const A = A_FRASE_DIANTE_DO_CARTAO;
    const tabela = e.tabela === "confronto" ? "confronto" : "estrada";
    const alvo = obj(T.alvo);
    if (alvo && limpo(alvo.nome) && !eDoOutroLado(e, alvo)) return null;
    const id = A.porFamilia[tabela][limpo(T.familia)] || A.porPericia[tabela][limpo(T.pericia)] || null;
    if (!id) return null;
    const v = escolhasDoEncontro(e, {}).find((x) => x.id === id);
    return v && v.disponivel ? id : null;
  } catch { return null; }
}

export function oConfrontoForaDoCovil(estado, onde) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    if (!q || e.tabela !== "confronto" || e.fase !== "escolha" || !limpo(q.covil)) return false;
    const o = obj(onde);
    if (!o) return false;
    return !noLugarDoPasso({ nome: q.covil, cidade: limpo(q.covilCidade) }, o);
  } catch { return false; }
}

export function aLinhaDoEncontroAFrente(estado) {
  const e = obj(estado);
  const A = A_FRASE_DIANTE_DO_CARTAO.aFrente;
  if (e && e.tabela === "confronto") return A.confronto.replace("{quem}", (limpo(e.criatura) || "a criatura").replace(/^./, (c) => c.toUpperCase()));
  return A.estrada;
}

/* ---------------- O CARTÃO ESPERA A ESCOLHA (01/12/2026, a 20.ª sessão) ----------------
   Com o cartão «Frente a frente» aberto, «Antes que ela me veja, solto uma
   flecha nela» foi lido pelo ouvido como ação comum, não marcou o cartão, e
   o Narrador narrou a flecha desviada: a ficção resolveu o que só o cartão
   resolve. Os lotes P e Q mapeavam algumas famílias do ouvido para escolhas
   e deixavam o resto passar ao Narrador — e o resto é infinito.

   A CLASSE: enquanto o encontro está na fase da escolha, nenhuma frase
   chega ao Narrador como ação. Ou ela é uma escolha do cartão (e MARCA a
   escolha: é o botão do cartão que lança, com o dado e o preço à vista),
   ou o sistema responde com a linha de quem tem o encontro à frente, sem
   chamada de IA e sem gastar o turno. A pergunta e o olhar seguem a mesma
   régua: se há uma escolha do cartão para isso (a perícia que o catálogo
   rolaria), é ela, e o veredito dela é a resposta; se não, a linha — o
   cartão já mostra o que se sabe de quem está à frente.

     oCartaoDianteDaFrase(estado, turno) → { marca, linha } | { espera } | null
       `turno`: { frase, leitura (a do ouvido, ou null), pericia (a do
       desafio que a frase rolaria), armamento (o-que-o-heroi-empunha.js#
       oArmamentoDaFicha), escolhas (escolhasDoEncontro, com o bônus) }.
       Pela ordem: o ataque que o ouvido leu (Lote P); o ataque pelo que o
       herói empunha — a arma, a munição ou a habilidade de ataque da ficha
       apontada para quem está do outro lado, seja qual for o verbo; a
       escolha pela família e pela perícia (Lote Q); e, sem nenhuma, a espera.
       Fora da fase da escolha, null (a frase segue o turno de sempre). */
export const O_CARTAO_ESPERA = Object.freeze({
  /* a leitura que não é um gesto do herói não marca nada (a negada, a condicional) */
  naoMarca: Object.freeze(["negada", "condicional"]),
  porque: "a 20.ª sessão: com o cartão do encontro aberto, a frase que não virava escolha ia ao Narrador, e a ficção resolvia o que só o cartão resolve",
});

/* o alvo da leitura, e a companheira também (o ouvido a dá à parte, em `companheiro`):
   a frase com quem está do lado de cá nunca é uma escolha do cartão */
const oAlvoDoTurno = (leitura) => oAlvoDaLeitura(leitura) || (leitura && limpo(leitura.companheiro) ? { nome: limpo(leitura.companheiro), id: "", estado: "aqui" } : null);

function oAtaquePeloQueEmpunha(estado, T, leitura, escolhas) {
  if (leitura && (leitura.negada || leitura.condicional || leitura.pergunta)) return null;
  if (!aFraseEmpunha(T.frase, T.armamento)) return null;
  if (!osAdversariosDoEncontro(estado).length) return null;
  /* para onde a frase aponta, sem as palavras do que o herói empunha: «guardo a besta» não é a
     Besta do outro lado, ainda que o ouvido leia a palavra comum como o adversário */
  const resto = semOArmamento(T.frase, T.armamento);
  /* quem está do outro lado: o rótulo da mesa inteiro (ou a cabeça dele) e os nomes de combate,
     palavra a palavra — ou um pronome de alvo */
  const nomes = arr(estado.inimigos).map((x) => limpo(obj(x) ? x.nome : x)).filter(Boolean);
  const rotulo = limpo(estado.criatura);
  /* e as palavras comuns que o ouvido já lê como o adversário de um encontro aberto («a fera», «o bicho») */
  const nomeiaAdv = nomes.some((n) => aFraseNomeia(resto, n)) || (!!rotulo && aFraseApontaPara(resto, [rotulo])) || O_OUVIDO.adversario.genericos.some((g) => aFraseNomeia(resto, g));
  const aponta = nomeiaAdv || aFraseApontaPara(resto, []);
  /* o alvo que o ouvido resolveu noutra pessoa, e que a frase DIZ pelo nome: o gesto é com ela */
  const alvo = oAlvoDoTurno(leitura);
  if (alvo && !eDoOutroLado(estado, alvo) && aFraseNomeia(resto, alvo.nome) && !nomeiaAdv) return null;
  if (!aponta) return null;
  return aEscolhaDeAtacar(estado, escolhas);
}

/* ---------------- A ESCOLHA DITA PELO QUE ELA É (03/12/2026, Pacote K, a 23.ª sessão) ----------------
   «Recuo devagar, sem tirar os olhos dele» com o cartão do confronto aberto marcou «Do seu jeito», e
   «Ataco-o já, de espada na mão» não marcou nada: o ouvido leu «mover» e «agir» (a ênclise esconde o
   alvo), e as famílias e perícias do Lote Q não chegavam a «Recuar» nem a «Lutar». O cartão OFERECE as
   escolhas, e a frase que diz uma delas é ela.

   A CLASSE: cada escolha do cartão diz-se em palavras (O_QUE_A_ESCOLHA_DIZ, uma frase por escolha das
   duas tabelas), e a frase casa-se com elas pelo CONTEÚDO — a mesma régua das cartas da quest
   (motor/a-quest-ate-o-fim.js#aCartaDaFrase: o texto de uma só é dela, o partilhado fica a meio, a
   negada, a pergunta e o olhar não escolhem). Só as escolhas disponíveis contam. Uma à frente: marca-a.
   Duas no páreo: o cartão pergunta (a linha de sempre, sem «Do seu jeito», porque a frase disse escolhas
   do cartão). Nenhuma: segue como antes — o «Do seu jeito» é para o que o cartão não oferece.
     aEscolhaDoCartaoPeloConteudo(estado, turno) → { marca } | { empate: [ids] } | null */
export const O_QUE_A_ESCOLHA_DIZ = Object.freeze({
  confronto: Object.freeze({
    espreitar: "espreitar e observar de perto, às escondidas, sem ser visto",
    negociar: "falar, conversar e negociar frente a frente",
    capturar: "capturar e prender com a corda, amarrar e imobilizar",
    lutar: "lutar: atacar e golpear com a arma, de frente",
    recuar: "recuar, afastar e retirar antes de ser visto, voltar para trás",
  }),
  estrada: Object.freeze({
    evitar: "contornar, desviar e dar a volta por fora",
    esconder: "esconder e ocultar, agachado e quieto",
    negociar: "falar, negociar e pagar um tributo",
    emboscar: "emboscar e surpreender: chegar sem ser visto e cair de surpresa",
    fugir: "fugir e correr para trás antes de ser alcançado",
    lutar: "lutar: atacar e golpear com a arma, de frente",
  }),
  porque: "a 23.ª sessão: «recuo devagar» marcou «Do seu jeito», e «eu o ataco» não marcava nada, com Recuar e Lutar no cartão",
});

export function aEscolhaDoCartaoPeloConteudo(estado, turno) {
  try {
    const e = obj(estado);
    const T = obj(turno) || {};
    if (!e || e.fase !== "escolha") return null;
    const diz = O_QUE_A_ESCOLHA_DIZ[e.tabela === "confronto" ? "confronto" : "estrada"];
    const escolhas = arr(T.escolhas).length ? T.escolhas : escolhasDoEncontro(e, {});
    const opcoes = escolhas.filter((x) => obj(x) && x.disponivel && diz[x.id]).map((x) => ({ id: x.id, texto: diz[x.id] }));
    if (opcoes.length < 2) return null;
    const r = aCartaDaFrase(T.frase, { opcoes, quem: {} }, { leitura: obj(T.leitura) });
    if (!r) return null;
    if (r.tipo === "marca") return { marca: r.opcao };
    return arr(r.opcoes).length >= 2 ? { empate: r.opcoes.slice() } : null;
  } catch { return null; }
}

export function oCartaoDianteDaFrase(estado, turno) {
  const e = obj(estado);
  if (!e || e.fase !== "escolha") return null;
  try {
    const T = obj(turno) || {};
    const leitura = obj(T.leitura);
    const escolhas = arr(T.escolhas).length ? T.escolhas : escolhasDoEncontro(e, {});
    const idP = aEscolhaDoAtaque(e, leitura, escolhas);
    if (idP) return { marca: idP, linha: aLinhaDoAtaque(e) };
    const idA = oAtaquePeloQueEmpunha(e, T, leitura, escolhas);
    if (idA) return { marca: idA, linha: aLinhaDoAtaque(e) };
    const naoMarca = !!leitura && O_CARTAO_ESPERA.naoMarca.some((k) => leitura[k]);
    const idQ = naoMarca ? null : aEscolhaDoCartaoPelaFrase(e, { familia: leitura ? leitura.familia : "", alvo: oAlvoDoTurno(leitura), pericia: T.pericia });
    if (idQ) return { marca: idQ, linha: A_FRASE_DIANTE_DO_CARTAO.marcada };
    /* Pacote K: a escolha dita pelo que ela é; no empate, o cartão pergunta (`ditas`: não é «Do seu jeito») */
    const k = naoMarca ? null : aEscolhaDoCartaoPeloConteudo(e, { frase: T.frase, leitura, escolhas });
    if (k && k.marca) return { marca: k.marca, linha: A_FRASE_DIANTE_DO_CARTAO.marcada };
    if (k && k.empate) return { espera: aLinhaDoEncontroAFrente(e), ditas: k.empate };
    return { espera: aLinhaDoEncontroAFrente(e) };
  } catch { return { espera: aLinhaDoEncontroAFrente(e) }; }
}

/* as chaves guardadas no save (campo novo e aditivo): só texto, sem
   repetir, as mais novas até ao teto */
export function garantirAlertas(x) {
  const vistos = [];
  for (const c of arr(x)) { const k = limpo(c); if (k && !vistos.includes(k)) vistos.push(k); }
  return vistos.slice(-O_CONFRONTO_DA_QUEST.derrota.tetoDeAlertas);
}
