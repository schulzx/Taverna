/* ============================================================
   A VEZ DO ATOR (14/12/2026, etapa AT2 da planta
   mente/lancamento/os-atores-e-a-sala-do-mestre.md) — src/a-vez-do-ator.js

   A AT1 deu a cabeça (src/o-ator.js): o saber com fonte, o querer, o
   catálogo de jogadas e a vez — tudo em dados, solto do turno. Esta peça é
   o MEIO entre ela e o turno, e decide tudo o que o turno precisa saber
   para pôr UMA pessoa a agir por conta própria sem chamar IA nenhuma:

     1. A CENA E O TURNO, DE UMA FONTE SÓ. `aCenaDaVez` monta a cena da
        presença única (quem-esta-aqui.js#aPresencaUnica: quem a tela mostra
        é quem pode ter a vez; o grupo também) — nada de segunda lista de
        presentes. `oTurnoDaVez` traduz o que o turno já decidiu (a família
        da frase, o cartão, a pergunta, o dado, a luta, com quem falou) nos
        campos que `quemTemAVez` lê.
     2. O PAPEL NA QUEST. A pessoa do passo (motor/a-pessoa-do-passo.js)
        diz de onde vem (`de`: guarda, alvo, dador, pista, quest, etapa);
        PAPEL_PELO_PASSO traduz no papel que o ator espera. Achada por id;
        sem id, pelo nome INTEIRO e só se uma pessoa da cena o tem.
     3. OS FEITOS. Do que o sistema já julgou e gravou (o registro de posse
        antes e depois do turno, o crime do turno, a quest que fechou), um
        feito com id estável, a pessoa tocada, o efeito (-1, 0, 1) e se é
        público. Nenhum feito sai de texto.
     4. OS LAÇOS POR ID. O elenco (elenco.js) guarda os laços por nome; a
        ponte passa-os a id pelo catálogo (quem-e-quem.js), e o nome que o
        catálogo não diz de uma pessoa só cai — nunca se adivinha.
     5. O JULGAMENTO. A jogada passa pelas mesmas portas que a frase do
        jogador, com o ator no lugar de quem age: a presença, a posse
        (quem-tem-o-que.js#posseDe) e a transação provada contra ela
        (a-troca-por-transacao.js#aplicarAsTransacoes, a mesma que a porta
        única usa). O que a porta recusa, o ator não faz (cai em calar), e
        nada vai à tela. O que pede uma porta que o turno ainda não tem (ir
        embora, seguir, barrar, sacar a arma: mudam o lugar ou abrem luta)
        só existe quando quem chama dá a porta.
     6. O QUE SE TROCA. Pedir e oferecer escolhem a coisa e a quantia pela
        posse: o ator só oferece o que tem e não está usando, e só pede o
        que o herói tem. A oferta ao herói PROPÕE: devolve a leitura do
        cartão de sempre (o escambo de a-proposta-da-frase.js) e as
        transações que o clique aplica. Nada toca na ficha sem o clique.
     7. A PAUTA E A TELA. A jogada vira UM fato em ACABOU DE (o canal de um
        turno, PAUTA_DE_UM_TURNO), e a linha de A GENTE da mesma pessoa SAI
        (`vez`): substitui, não soma. A tela só ganha linha quando a ficha
        ou o mundo mudam (o clique da oferta). Textos em tabela, PT-BR, sem
        nome de mecanismo.
     8. O SAVE. O campo `atores` (o-ator.js#garantirAtores) leva a jogada
        feita (`comAJogada`), o que a notícia levou a cada um
        (`aNoticiaCorre`) e a disposição que um feito mudou.
     9. O RITMO, em tabela: um ator por turno; o mesmo não repete logo
        depois quando há outro (o-ator.js, A_VEZ.logoDepois); ninguém toma a
        vez quando o jogador falou com outra pessoa; e no máximo uma jogada
        que se vê em cada RITMO.janela turnos — o jogador é o protagonista.

   ---------------- O QUE ESTA PEÇA NÃO FAZ ----------------
   · Não escreve estado: devolve o que o App aplica (o save novo, as linhas,
     o cartão). Não chama IA. Não lê nome, verbo nem frase para decidir.
   · Não toca no vilão (antagonista.js): unificar é a AT4.
   · O segredo (o Narrador saber só o que o ator sabe) é a AT3.

   PURO E DETERMINÍSTICO: mesma semente e mesmo estado, mesma jogada.
   `null` e lixo dão o vazio, nunca uma exceção.
   ============================================================ */
import {
  O_ATOR, PAPEIS_NA_QUEST, garantirAtores, oAtorDoSave, comAJogada, aNoticiaCorre,
  montarAtor, aJogadaDoAtor, quemTemAVez, jogadaPorId, aDisposicaoDe, DISPOSICOES, objetivoPorId, OBJETIVO_DE_SEMPRE,
} from "./o-ator.js";
import { posseDe, asBolsasProprias } from "./quem-tem-o-que.js";
import { aplicarAsTransacoes } from "./a-troca-por-transacao.js";
import { dadoDo } from "./semente.js";
import { oCorteDaPauta, aJogadaNaoTira, garantirPauta, TETO_DA_PAUTA } from "./pauta.js";

/* ---------------- utilidades ---------------- */
const ehObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const limpo = (x) => str(x).replace(/\s+/g, " ").trim();
const inteiro = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
const tpl = (t, o) => str(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : String(o[k])));
const nomeDe = (x) => limpo(ehObj(x) ? x.nome : x);
/* o nome inteiro, comparado sem caixa e sem acento — nunca um pedaço dele */
const plano = (s) => limpo(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/* o id curto e estável de um feito (o saber guarda a chave cortada em O_ATOR.sobre letras): o FNV-1a de 32 bits */
const fnv = (s) => { let h = 0x811c9dc5; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const idDoFeito = (tipo, base) => `feito|${tipo}|${fnv(base)}`;
const corta = (s, n) => { const t = limpo(s); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
const DISP_MIN = Math.min(...DISPOSICOES.map((d) => d.valor));
const DISP_MAX = Math.max(...DISPOSICOES.map((d) => d.valor));
const prender = (v) => Math.max(DISP_MIN, Math.min(DISP_MAX, Math.round(Number(v) || 0)));

/* ============================================================
   A TABELA DA CASA
   ============================================================ */
export const A_VEZ_DO_ATOR = Object.freeze({
  /* O RITMO: em cada `janela` turnos (o deste incluído), no máximo
     `maxNaJanela` com jogada que se vê. Calar não conta: não se vê.
     Medido na bancada (testes/bancada-da-troca/frases-da-vez-do-ator.json)
     e na suíte (§9): numa sessão de turnos neutros, a proporção fica em
     1 de 3 no máximo — o ator dá vida, não conduz. */
  ritmo: Object.freeze({ janela: 3, maxNaJanela: 1 }),
  /* AS FAMÍLIAS DA FRASE DO JOGADOR que deixam espaço (o-ouvido.js, O_OUVIDO.familias):
     conversar, convencer e olhar não mudam a cena. As outras são o jogador a agir
     (ir, lutar, trocar, usar, esperar, agir, perguntar ao Mestre): o turno é dele. */
  /* 14/12 (a bancada da AT2): esperar também deixa a vez — o jogador que espera é o momento de quem está em cena agir */
  deixamAVez: Object.freeze(["falar", "convencer", "olhar", "esperar"]),
  /* a jogada que a porta recusa por uma razão que não é do momento, trocada pela que cabe: o companheiro que «pediria»
     ou «ofereceria» ao herói (a bolsa do grupo é uma só) fala com ele */
  emVezDe: Object.freeze({ doGrupo: "falar" }),
  /* quem pode ter a vez nesta etapa: o companheiro (o grupo) e a gente da quest em curso.
     O elenco inteiro é a AT4. */
  quem: Object.freeze(["grupo", "quest"]),
  /* O PEDIDO: quantas moedas se pedem, pelo objetivo (o resto pede o mínimo); nunca mais
     do que o herói tem. Sem moeda, pede-se uma coisa da mochila que ele não está usando. */
  pedir: Object.freeze({ moedas: Object.freeze({ lucrar: 5, cumprir_o_passo: 2, vingar: 3 }), minimo: 1 }),
  /* A OFERTA: o que o herói daria em troca — moedas pelo objetivo (quem quer lucrar
     pede moeda), senão uma coisa da mochila. Nunca mais do que ele tem. */
  oferecer: Object.freeze({ moedas: Object.freeze({ lucrar: 4 }), origem: "a oferta de quem está em cena", chave: "vez" }),
  /* as jogadas cujo efeito é mudar o lugar de alguém, abrir luta ou travar o caminho:
     só existem quando o turno dá a porta delas (`portas`, no julgamento). */
  pedemPorta: Object.freeze({ ir_embora: "sair", seguir: "seguir", barrar: "barrar", sacar_arma: "encontro", avisarLonge: "sair" }),
  /* o tamanho da linha da pauta (a régua das outras linhas de ferro: ≤ 190) */
  tetoDaLinha: 190,
  /* 14/12 (AT2b): a secção da pauta em que a jogada vai (pauta.js#SECOES, «ACABOU DE» com prio própria), e as
     secções em que a descrição parada de quem agiu sai no turno da jogada — o que a pessoa faz agora vale mais do
     que o que a ficha diz dela (A GENTE: a linha da pessoa; QUEM É: a ficha inteira, quando é dela) */
  secao: "jogada",
  substitui: Object.freeze({ linhas: "gente", ficha: "quemE" }),
});

/* O PAPEL PELO PASSO: o `de` de aPessoaDoPasso → o papel que o ator espera
   (o-ator.js, PAPEIS_NA_QUEST). A pista, a etapa e a gente da quest são
   quem o passo manda procurar; o dador da missão deu-a ao herói. */
export const PAPEL_PELO_PASSO = Object.freeze({
  guarda: "guarda", alvo: "alvo", dador: "da", pista: "procurado", quest: "procurado", etapa: "procurado",
});

/* O QUE ELE QUER, DITO NA PRIMEIRA PESSOA DO HERÓI (a pauta fala como «eu»):
   um por objetivo de o-ator.js, sem gênero e sem nome de mecanismo. */
export const O_QUERER_DITO = Object.freeze({
  vingar: "cobrar o que fiz contra os seus",
  ameacar: "me tirar do caminho",
  guardar: "que o que guarda continue guardado",
  cumprir_o_passo: "que eu faça o que a busca pede",
  proteger: "me manter inteiro até o fim",
  retribuir: "pagar o bem que fiz aos seus",
  lucrar: "tirar proveito de mim",
  sondar: "saber de que barro sou feito",
  aproximar: "me ter por perto",
  afastar: "me ver longe",
  a_propria_vida: "cuidar da própria vida",
});

/* O FATO DE CADA JOGADA, para ACABOU DE. {N} quem age (o nome inteiro), {Q}
   o que quer (O_QUERER_DITO), {S} sobre o quê, {C} a coisa pedida, {A} a quem
   avisa, {Da} o que eu daria, {Por} o que ele dá. Toda linha diz que o
   sistema decidiu e o que NÃO mudou — a prosa não troca nada por conta. */
export const OS_FATOS_DA_VEZ = Object.freeze({
  falar: "{N} puxa conversa comigo por conta própria: quer {Q}.",
  perguntar: "{N} me faz uma pergunta por conta própria: quer {Q}.",
  contar: "{N} me conta por conta própria o que sabe: {S}.",
  contarSemSobre: "{N} me conta por conta própria o que sabe.",
  pedir: "{N} me pede {C}: quer {Q}. É só o pedido; nada mudou de mão.",
  oferecer: "{N} me propõe trocar {Por} por {Da}: quer {Q}. Nada mudou de mão: a troca espera a minha resposta.",
  recusar: "{N} recusa o que pedi{S}.",
  esconder: "{N} desconversa sobre o que perguntei: guarda o que sabe.",
  avisar: "{N} chama {A} à parte para contar o que sabe.",
  sobre: ": {S}",
});

/* A LINHA DA TELA, quando a ficha muda (o clique da oferta) — a forma das
   linhas de troca da casa (🤝). */
export const A_TELA_DA_VEZ = Object.freeze({
  trocou: "🤝 {N} lhe passa {Por}, e você entrega {Da}.",
  naoDeu: "🤝 {N} já não tem como fazer essa troca: nada muda de mão.",
  moeda: "◉ {Q}",
});

/* OS FEITOS: o que o sistema já julgou, e o efeito em quem foi tocado. */
export const OS_FEITOS = Object.freeze({
  /* `o`: a linha que chega ao saber de quem soube — na primeira pessoa do herói, como a pauta */
  tomou: Object.freeze({ efeito: -1, o: "{N} perdeu {C} para mim" }),
  deu: Object.freeze({ efeito: 1, o: "{N} ganhou {C} de mim" }),
  crime: Object.freeze({ efeito: -1, o: "{N} sofreu nas minhas mãos" }),
  cumprida: Object.freeze({ efeito: 1, o: "fiz o que {N} pediu" }),
  falhada: Object.freeze({ efeito: -1, o: "falhei o que {N} pediu" }),
  /* os estados da quest fechada que contam (quests-do-turno.js, r.fechou.quests[].estado) */
  estadosDaQuest: Object.freeze({ cumprida: "cumprida", concluida: "cumprida", falhada: "falhada", perdida: "falhada" }),
});

/* ============================================================
   1. A CENA E O TURNO
   ============================================================ */

/* aCenaDaVez(presenca, ctx) → a cena que o-ator lê
     presenca: a de aPresencaUnica ({ aqui, grupo, … }), ou { aqui, grupo } com ids
     ctx: { dia, turno, pedido: { a: id, sobre }, pergunta: { a: id, sobre },
            guardas: [id], semLuta }
   → { presentes: [id], grupo: [id], dia, turno, pedido?, pergunta?, guardas, semLuta } */
export function aCenaDaVez(presenca, ctx) {
  const P = ehObj(presenca) ? presenca : {};
  const c = ehObj(ctx) ? ctx : {};
  const ids = (l) => arr(l).filter(ehObj).map((x) => limpo(x.id)).filter((id) => id && id !== "heroi");
  const grupo = [...new Set(ids(P.grupo))];
  const presentes = [...new Set([...ids(P.aqui), ...grupo])];
  const out = { presentes, grupo, dia: inteiro(c.dia), turno: inteiro(c.turno), guardas: ids(arr(c.guardas).map((g) => (ehObj(g) ? g : { id: g }))), semLuta: !!c.semLuta };
  const alvo = (x) => (ehObj(x) && limpo(x.a) && presentes.includes(limpo(x.a)) ? { a: limpo(x.a), sobre: limpo(x.sobre) } : null);
  const pd = alvo(c.pedido); if (pd) out.pedido = pd;
  const pg = alvo(c.pergunta); if (pg) out.pergunta = pg;
  return out;
}

/* 22/12 (Pacote AV do lote da 21.ª, a 35.ª, P1-22): COM QUEM O JOGADOR FALA.
   comQuemFala(leitura, presenca) → "" (não nomeou ninguém) · o id de quem está · "?" (nomeou e não se acha)
     leitura: a do ouvido ({ quem, quemId, companheiro } — o ouvido separa o companheiro em `companheiro`)
     presenca: { aqui: [{ id, nome }], grupo: [{ id, nome }] } (a presença única)
   A 35.ª: falar com o companheiro («Gareth, me conta…», «Kolvar, o que você acha…») dava «falouComOutro», e o ator perdia a
   vez justamente quando o jogador lhe dava a palavra. A causa, medida nos saves da sessão: o ouvido põe o companheiro em
   `companheiro` (com `quem` nulo) e traz o id em caixa baixa («npc|kolvar»), e a conta do App comparava o id letra a letra
   e procurava só o `quem` — nenhum dos dois achava ninguém, e o «?» virava «outro». Pessoa é id: quem está no grupo e na
   cena é UMA pessoa, contada uma vez. O id do ouvido (na caixa que vier), se é de quem está; senão o nome inteiro (o
   `quem`, ou o `companheiro`) de um id só. Dois ids com o
   mesmo nome (homônimos de verdade) e o nome de quem não está continuam «?»: ninguém toma a palavra que era de outro. */
export function comQuemFala(leitura, presenca) {
  try {
    const l = ehObj(leitura) ? leitura : null;
    if (!l) return "";
    const quemId = limpo(l.quemId);
    const nomes = [limpo(l.quem), limpo(l.companheiro)].filter(Boolean);
    if (!quemId && !nomes.length) return "";
    const P = ehObj(presenca) ? presenca : {};
    const ids = new Map();
    for (const x of [...arr(P.aqui), ...arr(P.grupo)]) {
      const id = ehObj(x) ? limpo(x.id) : "";
      if (id && id !== "heroi" && !ids.has(id)) ids.set(id, nomeDe(x));
    }
    if (quemId && ids.has(quemId)) return quemId;
    /* o id do ouvido chega na caixa do catálogo da cena dele («npc|gareth …»), e o da presença na do nome: é o mesmo id */
    const pelaCaixa = quemId ? [...ids.keys()].filter((id) => plano(id) === plano(quemId)) : [];
    if (pelaCaixa.length === 1) return pelaCaixa[0];
    for (const n of nomes) {
      const casam = [...ids].filter(([, nome]) => plano(nome) === plano(n)).map(([id]) => id);
      if (casam.length === 1) return casam[0];
      if (casam.length > 1) return "?";
    }
    return "?";
  } catch {
    return "?";
  }
}

/* 30/12 (SA-F, a sala a dois): O HERÓI DO OUTRO HUMANO NÃO É ATOR.
   aPresencaDosAtores(presenca, grupo) → a presença sem quem tem `deJogador` no grupo
     presenca: { aqui: [{ id, nome }], grupo: [{ id, nome }] }; grupo: o da ficha
   Ele tem quem decida por ele: escolhido, o sistema punha palavras e ofertas na boca de uma pessoa que está do outro lado
   da sala. Sai só da escolha — com quem o jogador fala (comQuemFala) continua a ler a presença inteira, e falar com ele
   não dá a vez a mais ninguém. Sem `deJogador`, devolve a presença que veio, a mesma. */
export function aPresencaDosAtores(presenca, grupo) {
  const humanos = arr(grupo).filter((g) => ehObj(g) && g.deJogador === true && limpo(g.nome));
  if (!humanos.length || !ehObj(presenca)) return presenca;
  const nomes = new Set(humanos.map((g) => plano(g.nome)));
  const fica = (x) => !(ehObj(x) && nomes.has(plano(nomeDe(x))));
  return { ...presenca, aqui: arr(presenca.aqui).filter((x) => fica(x)), grupo: arr(presenca.grupo).filter((x) => fica(x)) };
}

/* oTurnoDaVez(sinais) → o turno que quemTemAVez lê
     sinais: { numero, familia (a da frase: O_OUVIDO.familias), mudouOLugar,
               cartao, pergunta (o turno acaba perguntando ao jogador), dado,
               luta, falouCom (id) }
   A frase de uma família que não deixa a vez, o lugar que mudou, o cartão,
   a pergunta, o dado e a luta dão o turno ao jogador. */
export function oTurnoDaVez(sinais) {
  const s = ehObj(sinais) ? sinais : {};
  const familia = limpo(s.familia);
  return {
    numero: inteiro(s.numero),
    mudaACena: !!s.mudouOLugar || (!!familia && !A_VEZ_DO_ATOR.deixamAVez.includes(familia)),
    acabaEmPergunta: !!s.pergunta || !!s.dado,
    cartao: !!s.cartao,
    luta: !!s.luta,
    falouCom: limpo(s.falouCom),
  };
}

/* ============================================================
   2. O PAPEL NA QUEST
   osPapeisDaCena(doPasso, presentes) → { id: papel }
     doPasso: o de aPessoaDoPasso ([{ nome, id?, de }])
     presentes: [{ id, nome }] (a presença única)
   O id do passo, quando ele o traz e a pessoa está aqui; sem id, o nome
   INTEIRO, e só se uma pessoa da cena o tem (dois homônimos: ninguém).
   ============================================================ */
export function osPapeisDaCena(doPasso, presentes) {
  const pres = arr(presentes).filter(ehObj).map((p) => ({ id: limpo(p.id), nome: nomeDe(p) })).filter((p) => p.id);
  const out = {};
  for (const x of arr(doPasso)) {
    if (!ehObj(x)) continue;
    const papel = PAPEL_PELO_PASSO[limpo(x.de)];
    if (!papel || !PAPEIS_NA_QUEST.some((p) => p.id === papel)) continue;
    let id = limpo(x.id);
    if (id && !pres.some((p) => p.id === id)) id = "";
    if (!id) {
      const n = plano(nomeDe(x));
      const casam = n ? pres.filter((p) => plano(p.nome) === n) : [];
      if (casam.length === 1) id = casam[0].id;
    }
    if (id && !out[id]) out[id] = papel;
  }
  return out;
}

/* ============================================================
   4. OS LAÇOS POR ID
   osLacosPorId(lacos, catalogo) → [{ a, b, tipo }] (ids)
     lacos: os do elenco ([{ a: nome, b: nome, tipo }])
     catalogo: o de quem-e-quem.js (porId: { id: { nome } }, alias)
   O nome vira o id da única pessoa do catálogo com esse nome inteiro;
   nenhuma ou duas: o laço cai (não se adivinha).
   osLacosDe(id, lacosPorId) → [{ com, tipo }] — os do ator, dos dois lados.
   ============================================================ */
export function osLacosPorId(lacos, catalogo) {
  const cat = ehObj(catalogo) && ehObj(catalogo.porId) ? catalogo.porId : {};
  const porNome = new Map();
  for (const id of Object.keys(cat)) {
    const n = plano(nomeDe(cat[id]));
    if (!n) continue;
    porNome.set(n, porNome.has(n) ? null : id);
  }
  const idDe = (nome) => porNome.get(plano(nome)) || "";
  const out = [];
  for (const l of arr(lacos)) {
    if (!ehObj(l)) continue;
    const a = idDe(l.a), b = idDe(l.b), tipo = limpo(l.tipo);
    if (!a || !b || a === b || !tipo) continue;
    if (!out.some((x) => x.a === a && x.b === b && x.tipo === tipo)) out.push({ a, b, tipo });
  }
  return out;
}
export function osLacosDe(id, lacosPorId) {
  const i = limpo(id);
  if (!i) return [];
  const out = [];
  for (const l of arr(lacosPorId)) {
    if (!ehObj(l)) continue;
    if (l.a === i) out.push({ com: l.b, tipo: l.tipo });
    else if (l.b === i) out.push({ com: l.a, tipo: l.tipo });
  }
  return out;
}

/* ============================================================
   3. OS FEITOS
   osFeitosDoTurno(e) → [{ id, o, dia, quem, efeito, publico }]
     e: { antes, agora (garantirPosses: o registro de posse no início e
          no fim do que o turno aplicou), crime: { vitima: id, testemunhas },
          quests: [{ id, estado, quem: [id] }], nomes: { id: nome },
          turno, dia }
   · o que se tomou (posses.tomadas novas, tomadas pelo herói): -1, público
     quando a vítima viu;
   · o que o herói deu (a pessoa ganhou e nada saiu dela, e não era dívida
     que se pagava): +1, público;
   · o crime do turno: -1 a quem sofreu, público com testemunha;
   · a quest que fechou: +1 cumprida, -1 falhada, a quem a pediu.
   O id é estável: a mesma coisa julgada duas vezes é o mesmo feito.
   ============================================================ */
export function osFeitosDoTurno(e) {
  const x = ehObj(e) ? e : {};
  const F = OS_FEITOS;
  const nomes = ehObj(x.nomes) ? x.nomes : {};
  const nome = (id) => limpo(nomes[id]) || str(id).split("|").pop().split("~")[0];
  const dia = inteiro(x.dia), turno = inteiro(x.turno);
  const coisa = (o) => (ehObj(o) ? (o.tipo === "moedas" ? tpl(A_TELA_DA_VEZ.moeda, { Q: inteiro(o.quantos) }) : limpo(o.nome)) : "");
  const out = [];
  const por = (f) => { if (f.id && f.quem && f.quem !== "heroi" && !out.some((y) => y.id === f.id)) out.push(f); };
  const A = ehObj(x.antes) ? x.antes : {}, G = ehObj(x.agora) ? x.agora : {};
  /* o que se tomou */
  const jaTomadas = new Set(arr(A.tomadas).filter(ehObj).map((t) => t.id));
  for (const t of arr(G.tomadas)) {
    if (!ehObj(t) || jaTomadas.has(t.id) || t.por !== "heroi" || !limpo(t.de)) continue;
    por({ id: idDoFeito("tomou", t.id), o: tpl(F.tomou.o, { C: coisa(t.oQue), N: nome(t.de) }), dia, quem: t.de, efeito: F.tomou.efeito, publico: t.viu === true });
  }
  /* o que o herói deu: a pessoa ganhou (moeda ou coisa), nada saiu dela, e nenhuma dívida dela a receber se pagou */
  const dA = ehObj(A.delta) ? A.delta : {}, dG = ehObj(G.delta) ? G.delta : {};
  const pagasA = new Map(arr(A.dividas).filter(ehObj).map((d) => [d.id, d]));
  const recebeuDivida = (id) => arr(G.dividas).some((d) => ehObj(d) && d.para === id && (() => { const a = pagasA.get(d.id); return a && (inteiro(a.quanto) > inteiro(d.quanto) || (a.estado !== d.estado)); })());
  for (const id of Object.keys(dG)) {
    if (!id || id.startsWith("banca|") || id.startsWith("chao|") || id === "heroi") continue;
    const a = ehObj(dA[id]) ? dA[id] : { moedas: 0, entrou: [], saiu: [] }, g = ehObj(dG[id]) ? dG[id] : {};
    const ganhouM = Number(g.moedas || 0) - Number(a.moedas || 0);
    const entrou = arr(g.entrou).length - arr(a.entrou).length;
    const saiu = arr(g.saiu).length - arr(a.saiu).length;
    if ((ganhouM > 0 || entrou > 0) && saiu <= 0 && ganhouM >= 0 && !recebeuDivida(id)) {
      const c = entrou > 0 ? limpo(nomeDe(arr(g.entrou)[arr(g.entrou).length - 1])) : tpl(A_TELA_DA_VEZ.moeda, { Q: ganhouM });
      por({ id: idDoFeito("deu", `${id}|${turno}`), o: tpl(F.deu.o, { C: c, N: nome(id) }), dia, quem: id, efeito: F.deu.efeito, publico: true });
    }
  }
  /* o crime do turno */
  if (ehObj(x.crime) && limpo(x.crime.vitima)) {
    const v = limpo(x.crime.vitima);
    por({ id: idDoFeito("crime", `${v}|${turno}`), o: tpl(F.crime.o, { N: nome(v) }), dia, quem: v, efeito: F.crime.efeito, publico: !!x.crime.testemunhas });
  }
  /* a quest que fechou, a quem a pediu */
  for (const q of arr(x.quests)) {
    if (!ehObj(q)) continue;
    const est = F.estadosDaQuest[limpo(q.estado)];
    if (!est) continue;
    for (const quem of arr(q.quem).map(limpo).filter(Boolean)) {
      por({ id: idDoFeito(est, `${limpo(q.id)}|${quem}`), o: tpl(F[est].o, { N: nome(quem) }), dia, quem, efeito: F[est].efeito, publico: true });
    }
  }
  return out;
}

/* A NOTÍCIA DOS FEITOS, E A DISPOSIÇÃO QUE ELES MUDAM.
   aNoticiaDosFeitos(atores, feitos, ctx) → atores novos
     ctx: { presentes, lacos (por id), cidade, cidadeDe, fichas: { id: pessoa } }
   Cada feito corre pelas três portas (o-ator.js#aNoticiaCorre). Quem foi
   tocado e soube fica com a disposição gravada: a da ficha (sem o saber,
   para não contar duas vezes) mais o efeito, presa entre -2 e 2. */
export function aNoticiaDosFeitos(atores, feitos, ctx) {
  let ats = garantirAtores(atores);
  const c = ehObj(ctx) ? ctx : {};
  const fichas = ehObj(c.fichas) ? c.fichas : {};
  const lacos = arr(c.lacos).filter(ehObj).map((l) => ({ a: l.a, b: l.b, tipo: l.tipo }));
  for (const f of arr(feitos)) {
    if (!ehObj(f)) continue;
    ats = aNoticiaCorre(ats, f, { presentes: c.presentes, lacos, cidade: c.cidade, cidadeDe: c.cidadeDe });
    const quem = limpo(f.quem);
    const ef = Number(f.efeito);
    const a = ats[quem];
    if (!a || !(ef === 1 || ef === -1) || !a.saber.some((l) => l.sobre === limpo(f.id).slice(0, O_ATOR.sobre))) continue;
    const base = a.disposicao != null ? a.disposicao : aDisposicaoDe({ ...(ehObj(fichas[quem]) ? fichas[quem] : {}), id: quem }, []);
    ats = garantirAtores({ ...ats, [quem]: { ...a, disposicao: prender(base + ef) } });
  }
  return ats;
}

/* ============================================================
   5 e 6. O JULGAMENTO, E O QUE SE TROCA
   ============================================================ */

/* a sorte de uma escolha da jogada (a coisa, a quantia): presa à semente, ao ator, ao dia e ao turno */
const sorteDe = (semente, ...partes) => dadoDo(semente == null ? "" : String(semente), "vez", ...partes);
const disponiveis = (posse) => {
  const emUso = new Set(arr(posse && posse.emUso).map((x) => plano(nomeDe(x))));
  const vistos = new Set();
  return arr(posse && posse.itens).filter((it) => {
    const n = plano(nomeDe(it));
    if (!n || emUso.has(n) || vistos.has(n)) return false;
    vistos.add(n);
    return true;
  });
};
const umDe = (lista, r) => (lista.length ? lista[Math.min(lista.length - 1, Math.floor(r() * lista.length))] : null);
const comoCoisa = (x) => (x.tipo === "moedas" ? { tipo: "moedas", quantos: x.quantos } : { tipo: "item", nome: x.nome, quantos: 1 });
const coisaDita = (x) => (!ehObj(x) ? "" : x.tipo === "moedas" ? tpl(A_TELA_DA_VEZ.moeda, { Q: x.quantos }) : limpo(x.nome));

/* oQueSePede(jogada, ctx) → { tipo: "moedas", quantos } | { tipo: "item", nome } | null
   ctx: { heroi: posseDe("heroi"), objetivo, semente, dia, turno } */
export function oQueSePede(jogada, ctx) {
  const c = ehObj(ctx) ? ctx : {};
  const H = ehObj(c.heroi) ? c.heroi : {};
  const T = A_VEZ_DO_ATOR.pedir;
  const moedas = inteiro(H.moedas);
  const quer = T.moedas[limpo(c.objetivo)] || T.minimo;
  if (moedas > 0) return { tipo: "moedas", quantos: Math.max(1, Math.min(moedas, quer)) };
  const it = umDe(disponiveis(H), sorteDe(c.semente, "pede", limpo(jogada && jogada.quem), inteiro(c.dia), inteiro(c.turno)));
  return it ? { tipo: "item", nome: nomeDe(it) } : null;
}

/* aOfertaDoAtor(jogada, ctx) → { da, por } | null
   `por`: o que o ator dá (uma coisa dele que não está usando);
   `da`: o que o herói daria (moedas, se o objetivo pede moeda e ele as tem; senão uma coisa dele).
   ctx: { ator: posseDe(ator), heroi: posseDe("heroi"), objetivo, semente, dia, turno } */
export function aOfertaDoAtor(jogada, ctx) {
  const c = ehObj(ctx) ? ctx : {};
  const quem = limpo(jogada && jogada.quem);
  const r = sorteDe(c.semente, "oferece", quem, inteiro(c.dia), inteiro(c.turno));
  const dele = umDe(disponiveis(c.ator), r);
  if (!dele) return null;
  const H = ehObj(c.heroi) ? c.heroi : {};
  const quer = A_VEZ_DO_ATOR.oferecer.moedas[limpo(c.objetivo)];
  if (quer && inteiro(H.moedas) >= quer) return { por: { tipo: "item", nome: nomeDe(dele) }, da: { tipo: "moedas", quantos: quer } };
  const meus = disponiveis(H).filter((it) => plano(nomeDe(it)) !== plano(nomeDe(dele)));
  const meu = umDe(meus, r);
  if (meu) return { por: { tipo: "item", nome: nomeDe(dele) }, da: { tipo: "item", nome: nomeDe(meu) } };
  if (inteiro(H.moedas) > 0) return { por: { tipo: "item", nome: nomeDe(dele) }, da: { tipo: "moedas", quantos: Math.min(inteiro(H.moedas), A_VEZ_DO_ATOR.pedir.minimo) } };
  return null;
}

/* as transações que o clique da oferta aplica: o ator passa a coisa dele, e recebe a minha (a contrapartida) */
export function asTransacoesDaOferta(quem, oferta, base) {
  const q = limpo(quem);
  if (!q || !ehObj(oferta) || !ehObj(oferta.por) || !ehObj(oferta.da)) return [];
  const b = ehObj(base) ? base : {};
  const chave = [A_VEZ_DO_ATOR.oferecer.chave, q, inteiro(b.dia), inteiro(b.turno)].join("|");
  return [{ de: q, para: "heroi", oQue: comoCoisa(oferta.por), contra: comoCoisa(oferta.da), consentimento: "dado", origem: A_VEZ_DO_ATOR.oferecer.origem, chave }];
}

/* oJulgamentoDaJogada(jogada, ctx) → { vale, motivo, jogada (completada), pedido?, oferta?, transacoes? }
   A jogada passa pelas portas da frase do jogador, com o ator no lugar de quem age.
   ctx: { cena (aCenaDaVez), posses, ficha (a do herói), posse (o ctx da posse:
          catalogo, pessoas, semente, bancas, mortos…), objetivo, semente, portas: { sair, seguir, barrar, encontro } }
   O que a porta recusa não acontece: vale=false, e quem chama cala. */
export function oJulgamentoDaJogada(jogada, ctx) {
  const j = ehObj(jogada) ? jogada : null;
  const c = ehObj(ctx) ? ctx : {};
  const recusa = (motivo) => Object.freeze({ vale: false, motivo, jogada: j });
  if (!j || !jogadaPorId(j.jogada)) return recusa("semJogada");
  if (j.jogada === "calar") return recusa("calar");
  const cena = ehObj(c.cena) ? c.cena : {};
  const presentes = arr(cena.presentes);
  if (!presentes.includes(j.quem)) return recusa("naoEstaAqui");
  const portas = ehObj(c.portas) ? c.portas : {};
  const P = A_VEZ_DO_ATOR.pedemPorta;
  const dia = inteiro(cena.dia), turno = inteiro(cena.turno);
  /* a porta do lugar e da luta: sem ela, o turno não tem como fazer isto */
  if (P[j.jogada] && typeof portas[P[j.jogada]] !== "function") return recusa("semPorta");
  if (j.jogada === "avisar") {
    if (!limpo(j.a)) return recusa("semAQuem");
    if (j.sai && typeof portas[P.avisarLonge] !== "function") return recusa("semPorta");
  }
  if (j.jogada === "sacar_arma" && cena.semLuta) return recusa("semLuta");
  if (j.jogada === "contar" && !limpo(j.sobre)) return recusa("semSobre");
  /* a troca: a posse decide, e a transação é provada contra ela */
  const posseCtx = ehObj(c.posse) ? c.posse : {};
  const heroi = () => posseDe("heroi", c.posses, c.ficha, posseCtx);
  /* a porta da troca com quem é do grupo: a bolsa do grupo é uma só (uma-porta-so.js, subornoAoGrupo) —
     o companheiro não pede nem vende ao herói o que já é dos dois */
  /* 22/12 (sala a dois, pacote C): a bolsa comum é a do companheiro do sistema. O herói de outro humano (a marca
     de quem-tem-o-que.js, asBolsasProprias) tem a sua, e para a posse é outra pessoa: a recusa não é dele */
  const daBolsaPropria = asBolsasProprias(ehObj(c.ficha) ? c.ficha.grupo : null).some((b) => b.id === j.quem);
  if (["pedir", "oferecer"].includes(j.jogada) && arr(cena.grupo).includes(j.quem) && !daBolsaPropria) return recusa("doGrupo");
  if (j.jogada === "pedir") {
    const coisa = oQueSePede(j, { heroi: heroi(), objetivo: c.objetivo, semente: c.semente, dia, turno });
    if (!coisa) return recusa("heroiSemNada");
    return Object.freeze({ vale: true, motivo: "", jogada: j, pedido: coisa });
  }
  if (j.jogada === "oferecer") {
    const oferta = aOfertaDoAtor(j, { ator: posseDe(j.quem, c.posses, c.ficha, posseCtx), heroi: heroi(), objetivo: c.objetivo, semente: c.semente, dia, turno });
    if (!oferta) return recusa("semOQueOferecer");
    const ts = asTransacoesDaOferta(j.quem, oferta, { dia, turno });
    let prova = null;
    try { prova = aplicarAsTransacoes(c.posses, c.ficha, ts, { ...posseCtx, dia }); } catch { prova = null; }
    if (!prova || !prova.ok) return recusa("aPosseRecusa");
    return Object.freeze({ vale: true, motivo: "", jogada: j, oferta, transacoes: ts });
  }
  return Object.freeze({ vale: true, motivo: "", jogada: j });
}

/* ============================================================
   7. A PAUTA, A TELA E O CARTÃO
   ============================================================ */

/* aLinhaDaVez(julgamento, nomes) → a linha de ACABOU DE | "" */
export function aLinhaDaVez(julgamento, nomes) {
  const J = ehObj(julgamento) ? julgamento : null;
  if (!J || !J.vale || !ehObj(J.jogada)) return "";
  const j = J.jogada;
  const ns = ehObj(nomes) ? nomes : {};
  const N = limpo(ns[j.quem]);
  if (!N) return "";
  const T = OS_FATOS_DA_VEZ;
  const Q = O_QUERER_DITO[(j.razao && j.razao.objetivo) || OBJETIVO_DE_SEMPRE] || O_QUERER_DITO[OBJETIVO_DE_SEMPRE];
  const sobre = limpo(ns[`sobre:${j.sobre}`]) || "";
  let l = "";
  switch (j.jogada) {
    case "falar": l = tpl(T.falar, { N, Q }); break;
    case "perguntar": l = tpl(T.perguntar, { N, Q }); break;
    case "contar": l = sobre ? tpl(T.contar, { N, S: sobre }) : tpl(T.contarSemSobre, { N }); break;
    case "pedir": l = J.pedido ? tpl(T.pedir, { N, Q, C: coisaDita(J.pedido) }) : ""; break;
    case "oferecer": l = J.oferta ? tpl(T.oferecer, { N, Q, Por: coisaDita(J.oferta.por), Da: coisaDita(J.oferta.da) }) : ""; break;
    case "recusar": l = tpl(T.recusar, { N, S: limpo(j.sobre) ? tpl(T.sobre, { S: limpo(j.sobre) }) : "" }); break;
    case "esconder": l = tpl(T.esconder, { N }); break;
    case "avisar": { const A = limpo(ns[j.a]); l = A ? tpl(T.avisar, { N, A }) : ""; break; }
    default: l = "";
  }
  return l ? corta(l, A_VEZ_DO_ATOR.tetoDaLinha) : "";
}

/* aLeituraDoCartao(julgamento, nomes) → a leitura que aPropostaDaFrase (o escambo) já sabe
   compor: o cartão de sempre, com os dois lados antes do clique. | null */
export function aLeituraDoCartao(julgamento, nomes) {
  const J = ehObj(julgamento) ? julgamento : null;
  if (!J || !J.vale || !J.oferta || !ehObj(J.jogada)) return null;
  const N = limpo((ehObj(nomes) ? nomes : {})[J.jogada.quem]);
  if (!N) return null;
  const da = coisaDita(J.oferta.da), por = coisaDita(J.oferta.por);
  if (!da || !por) return null;
  return { escambo: { da, por, quem: N } };
}

/* aTelaDaOferta(resultado, oferta, nome) → a linha do clique (o que mudou de mão) */
export function aTelaDaOferta(resultado, oferta, nome) {
  const N = limpo(nome);
  if (!ehObj(resultado) || !resultado.ok) return tpl(A_TELA_DA_VEZ.naoDeu, { N: N || "Quem ofereceu" });
  const o = ehObj(oferta) ? oferta : {};
  return tpl(A_TELA_DA_VEZ.trocou, { N, Por: coisaDita(o.por), Da: coisaDita(o.da) });
}

/* ============================================================
   9. O RITMO
   oRitmoDeixa(atores, numero) → true quando cabe mais uma jogada que se vê
   (nos últimos RITMO.janela turnos, contando o de agora, houve menos de
   maxNaJanela). A memória é o campo do save: a última jogada de cada um.
   ============================================================ */
export function oRitmoDeixa(atores, numero) {
  const R = A_VEZ_DO_ATOR.ritmo;
  const n = inteiro(numero);
  const ats = garantirAtores(atores);
  const vistos = Object.values(ats).filter((a) => a.ultima && a.ultima.jogada !== "calar" && n - a.ultima.turno < R.janela && a.ultima.turno <= n);
  return vistos.length < R.maxNaJanela;
}

/* ============================================================
   A VEZ DO ATOR — o turno inteiro desta peça
   aVezDoAtor(e) → { quem, jogada, julgamento, pauta, cartao, atores, semAJogada?, porque }
     `semAJogada`: o campo do save só com a notícia, sem a jogada — o turno que não deu lugar ao fato na pauta (o teto
     cortou ACABOU DE) volta a ele: a jogada que o Narrador não viu não aconteceu, e não gasta o ritmo
     e: {
       atores      — o campo do save
       presenca    — a presença única ({ aqui, grupo: [{ id, nome }] })
       doPasso     — a pessoa do passo (aPessoaDoPasso)
       fichas      — { id: { nome, fonte, relacao, vinculo, indole?, morto, armado? } }
       lacos       — os laços por id (osLacosPorId)
       sinais      — o de oTurnoDaVez
       cena        — { pedido, pergunta, guardas, semLuta } (o que a frase pediu/perguntou e a quem)
       posses, ficha, posse — para a troca
       semente, dia
       portas      — as do julgamento (sem elas, ir embora, seguir, barrar e sacar não existem)
     }
   `pauta`: { jogada: [linha], vez: [nome] } — o canal de um turno (A_VEZ_DO_ATOR.secao; vez: a linha
   de A GENTE e a ficha de QUEM É de quem age saem — aPautaComAVez); `cartao`: { leitura, transacoes, quem,
   oferta } quando a jogada é uma oferta ao herói.
   ============================================================ */
export function aVezDoAtor(e) {
  const x = ehObj(e) ? e : {};
  const nada = (porque, atores) => Object.freeze({ quem: "", jogada: null, julgamento: null, pauta: null, cartao: null, atores: atores || garantirAtores(x.atores), porque });
  try {
    const sinais = oTurnoDaVez(x.sinais);
    const numero = sinais.numero;
    const dia = inteiro(x.dia);
    const cenaC = ehObj(x.cena) ? x.cena : {};
    const cena = aCenaDaVez(x.presenca, { dia, turno: numero, pedido: cenaC.pedido, pergunta: cenaC.pergunta, guardas: cenaC.guardas, semLuta: cenaC.semLuta });
    const atores0 = garantirAtores(x.atores);
    if (!oRitmoDeixa(atores0, numero)) return nada("ritmo", atores0);
    /* quem pode: o grupo e a gente da quest em curso, presentes */
    const papeis = osPapeisDaCena(x.doPasso, arr(ehObj(x.presenca) ? x.presenca.aqui : []));
    const fichas = ehObj(x.fichas) ? x.fichas : {};
    const podem = cena.presentes.filter((id) => cena.grupo.includes(id) || !!papeis[id]);
    /* com quem o jogador falou: só essa pessoa pode responder com a vez (ninguém toma a palavra que era de outro) */
    const falou = sinais.falouCom;
    const elegiveis = falou ? podem.filter((id) => id === falou) : podem;
    if (!elegiveis.length) return nada(falou ? "falouComOutro" : "ninguem", atores0);
    const montados = elegiveis.map((id) => {
      const f = ehObj(fichas[id]) ? fichas[id] : {};
      return montarAtor(oAtorDoSave(atores0, id), { ...f, id }, { semente: x.semente, lacos: osLacosDe(id, x.lacos), noGrupo: cena.grupo.includes(id), papel: papeis[id] || "" });
    });
    const vez = quemTemAVez(montados, cena, sinais, x.semente);
    if (!vez) return nada("turnoDoJogador", atores0);
    const ator = montados.find((a) => a.id === vez.quem);
    const jogada0 = aJogadaDoAtor(ator, cena, x.semente);
    if (!jogada0) return nada("semJogada", atores0);
    const ctxJ = { cena, posses: x.posses, ficha: x.ficha, posse: x.posse, objetivo: ator.objetivo, semente: x.semente, portas: x.portas };
    let julgamento = oJulgamentoDaJogada(jogada0, ctxJ);
    let jogada = jogada0;
    const outra = !julgamento.vale && A_VEZ_DO_ATOR.emVezDe[julgamento.motivo];
    if (outra) { jogada = { ...jogada0, jogada: outra, a: "heroi", sobre: "" }; julgamento = oJulgamentoDaJogada(jogada, ctxJ); }
    /* o que a porta recusa, o ator não faz: cala (e a vez gasta-se calada, como calar) */
    const feita = julgamento.vale ? jogada : { ...jogada, jogada: "calar", a: "", sobre: "" };
    const atores = comAJogada(atores0, feita, dia, numero);
    if (!julgamento.vale) return Object.freeze({ quem: ator.id, jogada: feita, julgamento, pauta: null, cartao: null, atores, porque: julgamento.motivo });
    const nomes = { [ator.id]: limpo(ator.nome) || limpo((fichas[ator.id] || {}).nome) };
    if (jogada.a && jogada.a !== "heroi") nomes[jogada.a] = limpo((fichas[jogada.a] || {}).nome);
    if (jogada.sobre) { const l = ator.saber.find((s) => s.sobre === jogada.sobre); if (l) nomes[`sobre:${jogada.sobre}`] = l.o; }
    const linha = aLinhaDaVez(julgamento, nomes);
    if (!linha) return Object.freeze({ quem: ator.id, jogada: feita, julgamento, pauta: null, cartao: null, atores: comAJogada(atores0, { ...jogada, jogada: "calar" }, dia, numero), porque: "semLinha" });
    const cartao = julgamento.oferta ? { leitura: aLeituraDoCartao(julgamento, nomes), transacoes: julgamento.transacoes, quem: ator.id, nome: nomes[ator.id], oferta: julgamento.oferta } : null;
    return Object.freeze({ quem: ator.id, jogada, julgamento, pauta: { [A_VEZ_DO_ATOR.secao]: [linha], vez: [nomes[ator.id]] }, cartao, atores, semAJogada: atores0, porque: "" });
  } catch {
    return nada("erro");
  }
}

/* ============================================================
   A LINHA QUE SAI DE A GENTE (a jogada substitui a vontade)
   semALinhaDeQuemAgiu(linhas, vez, nomes) → linhas sem as de quem agiu
     linhas — as de A GENTE («{nome} {o que faz}», interprete.js)
     vez    — os nomes inteiros de quem agiu neste turno (o canal de um turno)
     nomes  — os nomes de quem está (as marcas do Intérprete, a presença, o grupo)
   A dona de uma linha é a pessoa de NOME MAIS LONGO com que a linha começa: «Ivarr da Urze cospe» é do Ivarr da Urze,
   nunca do Ivarr — pessoa é identidade, e o pedaço de nome não é nome. Sem dona, a linha fica.
   ============================================================ */
export function semALinhaDeQuemAgiu(linhas, vez, nomes) {
  const L = arr(linhas).filter((l) => typeof l === "string");
  const V = arr(vez).map(limpo).filter(Boolean);
  if (!V.length) return L;
  const todos = [...new Set([...arr(nomes).map(limpo), ...V].filter(Boolean))].sort((a, b) => b.length - a.length);
  return L.filter((l) => { const dona = todos.find((n) => l.startsWith(n + " ")); return !dona || !V.includes(dona); });
}

/* ============================================================
   A JOGADA NA PAUTA CHEIA (14/12, etapa AT2b)
   aPautaComAVez(pauta, vez, opcoes) → { pauta, entrou, cedeu, segurou }
     pauta  — a pauta em dados, já montada (com a secção A_VEZ_DO_ATOR.secao, e com A GENTE e QUEM É como estavam)
     vez    — { nomes: [quem agiu], conhecidos: [os nomes de quem está], quemE: o dono da ficha de QUEM É (nucleo.js#
              quemEParaPauta devolve-o: a ficha é de uma pessoa só) }
     opcoes — as do texto ({ teto, turno, historia })
   A jogada SUBSTITUI a descrição parada de quem agiu: sai a linha dela em A GENTE (semALinhaDeQuemAgiu) e a ficha
   dela em QUEM É (quando o dono é quem agiu: o nome inteiro, nunca um pedaço). E a jogada nunca tira um veto, um
   fato nem a ordem do turno: as duas montagens (com e sem a jogada) passam pelo mesmo corte (pauta.js#oCorteDaPauta),
   e se alguma linha de A_JOGADA_NAO_TIRA que entrava sem ela deixa de entrar com ela, a jogada cede — a pauta volta
   à de sem a jogada, com a gente e a ficha no lugar (e o App, sem o fato no texto, devolve o save: semAJogada).
   `cedeu`: as linhas que entravam sem a jogada e saíram com ela ([{ secao, texto }], a substituição incluída);
   `segurou`: as que fizeram a jogada ceder. Quando ela não cabe nem tirando a cor: `falta` (os caracteres que faltaram,
   na régua do corte) e `ocupam` (as linhas que ocupam a pauta, por secção). Puro; lixo devolve a pauta recebida.
   AS, etapa 2 (16/12): a jogada é história, e a primeira a ser resgatada (pauta.js#A_HISTORIA_RESGATADA): cortada
   pela lei, toma o orçamento da história antes do rumo, do fecho e do coração. O que a protege é a LEI: uma linha de
   A_JOGADA_NAO_TIRA que entrava pela lei e sai com a jogada segura-a; a que só entrava pelo resgate e perde o lugar
   para ela, não (é o orçamento da história a decidir entre as suas, e a jogada vem primeiro).
   ============================================================ */
export function aPautaComAVez(pauta, vez, opcoes) {
  const p = garantirPauta(pauta);
  const sec = A_VEZ_DO_ATOR.secao;
  const v = ehObj(vez) ? vez : {};
  const nomes = arr(v.nomes).map(limpo).filter(Boolean);
  const nada = Object.freeze({ pauta: p, entrou: false, cedeu: [], segurou: [] });
  try {
    if (!arr(p[sec]).length) return nada;
    const sem = { ...p };
    delete sem[sec];
    if (!nomes.length) return Object.freeze({ ...nada, pauta: sem });
    const S = A_VEZ_DO_ATOR.substitui;
    const com = { ...p };
    if (arr(com[S.linhas]).length) {
      const ficam = semALinhaDeQuemAgiu(com[S.linhas], nomes, arr(v.conhecidos));
      if (ficam.length) com[S.linhas] = ficam; else delete com[S.linhas];
    }
    const donoDaFicha = limpo(v.quemE);
    if (donoDaFicha && nomes.includes(donoDaFicha)) delete com[S.ficha];
    const o = ehObj(opcoes) ? opcoes : {};
    const cSem = oCorteDaPauta(sem, o), cCom = oCorteDaPauta(com, o);
    const chave = (c) => c.secao + "\u0000" + c.texto;
    const dentroCom = new Set([...cCom.dentro].map(chave));
    const saiu = [...cSem.dentro].filter((c) => !dentroCom.has(chave(c)));
    const segurou = saiu.filter((c) => !c.resgatada && aJogadaNaoTira(c)).map((c) => ({ secao: c.secao, texto: c.texto }));
    if (segurou.length) return Object.freeze({ pauta: sem, entrou: false, cedeu: [], segurou });
    if (![...cCom.dentro].some((c) => c.secao === sec)) {
      /* não coube nem tirando a cor: quanto faltou, e o que ocupa a pauta (por secção) — para quem mede saber o que a segura */
      const custo = arr(com[sec]).reduce((a, l) => a + str(l).length + 14, 0);
      const teto = Number.isFinite(Number(o.teto)) ? Number(o.teto) : TETO_DA_PAUTA;
      const ocupam = {};
      for (const c of cSem.dentro) ocupam[c.secao] = (ocupam[c.secao] || 0) + 1;
      /* o lugar que havia: a folga da lei ou o orçamento da história (a jogada é a primeira dele), o maior */
      const lugar = Math.max(teto - cCom.gasto, Number(cCom.orcamento) || 0);
      return Object.freeze({ pauta: sem, entrou: false, cedeu: [], segurou: [], falta: Math.max(0, custo - lugar), ocupam });
    }
    return Object.freeze({ pauta: com, entrou: true, cedeu: saiu.map((c) => ({ secao: c.secao, texto: c.texto })), segurou: [] });
  } catch {
    return nada;
  }
}

/* o objetivo dito (para a Sala, a leitura de pessoa e as suítes): o mesmo texto da pauta */
export function oQuererDito(objetivo) {
  return O_QUERER_DITO[objetivoPorId(objetivo) ? objetivo : OBJETIVO_DE_SEMPRE];
}
