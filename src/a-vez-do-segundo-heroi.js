/* ============================================================
   A VEZ DO SEGUNDO HERÓI (SA-D, 22/12/2026) — a ação com dono

   Numa sala a dois, as duas frases do turno iam coladas a um envio só,
   e o motor as resolvia como se fossem do herói de quem abriu a mesa: a
   compra do Bento saía da bolsa da Lia, o «dou três moedas à Lia» do
   Bento não movia nada, e o Narrador decidia o resto. A frase de quem
   entrou é DELE: o fato, a recusa ou o cartão saem para o herói dele,
   com a ficha e a bolsa dele.

   ---------------- COMO ----------------
   O motor continua a ter um herói só (o de quem abriu). Esta peça vira a
   mesa para o lado de quem entrou SÓ PARA LER, e desvira para aplicar:

     1. aFichaDoSegundoHeroi(ficha, aPosse, dono) — a ficha DELE à frente,
        com a bolsa dele materializada pela posse, e o herói de quem abriu
        no grupo com a marca `deJogador` (a lente de a-frente-da-mesa.js:
        a mesma função, nenhuma segunda regra). Para a porta, quem abriu é
        outra pessoa com bolsa própria (pacote C).
     2. A porta única da frase (motor/uma-porta-so.js#aPortaUnica) lê a
        frase com essa ficha e o registro de posse visto do lado dele
        (osLadosDoSegundo: «heroi» passa a ser ele).
     3. As transações que ela devolve passam por comQuemAge: «heroi» vira
        o id dele no grupo, e o id de quem abriu vira «heroi». A MESMA
        aplicarAsTransacoes as aplica sobre a ficha de quem abriu e o
        registro de sempre. Se a estrutura recusa aqui, a recusa é dita
        com os nomes do lado dele.

   ---------------- O QUE SAI ----------------
   Toda frase acaba em uma de quatro, e nunca no silêncio:
     · «fato»    — a troca aplicada: a ficha e a posse novas (`aplicado`),
                   a linha na tela e o fato na pauta, com o rótulo dele;
     · «recusa»  — a linha e o NÃO PODE: nada mudou;
     · «cartao»  — a ação pede confirmação (o preço que ele não disse, a
                   partida, o pedido ao herói do outro). O cartão completo vai
                   em `cartao`, e quem abriu o entrega ao dono (SA-E, sala.js:
                   `proposta` e `escolha`). O que não vira cartão não se
                   aplica, e a linha honesta diz isso nas duas telas;
     · «narra»   — não é troca nem ida: a frase vai ao Narrador com o
                   rótulo dele, e só (o fato do preço, se houver, na pauta).

   ---------------- O LUGAR É DE DOIS (decisão 3 da §7) ----------------
   A mesa tem uma posição e um relógio. Ir, viajar e dormir levam os dois;
   se a frase de um MOVE a mesa e a do outro, no mesmo turno, FICA (a
   família «esperar» do ouvido, sem nenhum «mover» — a leitura, nunca a
   palavra), a ida não acontece, e a tela diz por quê (`fica`).

   ---------------- O ENVIO ----------------
   oConteudoDaSala(conteudo, envio, agora): o Narrador narra UMA vez. O
   envio de quem abriu leva a frase dele; esta função põe no lugar dela as
   falas do turno, na ordem de chegada, cada uma com o rótulo de quem a
   escreveu. Sem `envio` (o solo, sempre), devolve o conteúdo como veio.

   PURO E DETERMINÍSTICO: sem relógio (o `agora` entra), sem sorte, sem React.
   ============================================================ */
import { aFrenteDaMesa } from "./a-frente-da-mesa.js";
import { idDe } from "./quem-e-quem.js";
import { garantirPosses } from "./quem-tem-o-que.js";
import { aplicarAsTransacoes, nomesDasTransacoes, oVereditoDaRecusa } from "./a-troca-por-transacao.js";
import { aPortaUnica } from "./motor/uma-porta-so.js";
import { aPortaDoLugar } from "./motor/a-porta-do-lugar.js";
import { A_CENA_DO_OUVIDO } from "./motor/a-cena-do-ouvido.js";
import { oOuvido, asAcoesDaFrase } from "./o-ouvido.js";
import { rotuloDoJogador } from "./sala.js";

export const A_VEZ_DO_SEGUNDO_HEROI = Object.freeze({
  /* o lado de quem age, no registro de posse */
  heroi: "heroi",
  registo: "npc|",
  /* o envio de quem abriu leva as falas do turno por este tempo, no máximo (o turno que parou num cartão não as deixa para outro) */
  validadeMs: 120000,
  /* as famílias do ouvido: a frase que fica (e nenhuma ação dela move) segura a ida do outro */
  fica: Object.freeze({ familia: "esperar", move: "mover" }),
  /* os caminhos da porta do lugar que levam a mesa a outro lugar (a recusa e o «aqui» não levam) */
  idaDoLugar: Object.freeze(["cartao", "faz", "pergunta"]),
  /* os caminhos da porta da troca */
  porta: Object.freeze({ aplica: "aplicado", recusa: Object.freeze(["nao", "desiste"]), espera: Object.freeze(["cartao", "pergunta", "dado", "recolher"]), fala: Object.freeze(["falar", "dado"]) }),
  /* «Você» na linha do lado dele vira o nome dele (o «você» do português conjuga na 3.ª pessoa: a frase continua certa) */
  voce: /(?<![\p{L}])[Vv]ocê(?![\p{L}])/gu,
  tela: Object.freeze({
    espera: "✋ {Nome}: «{frase}» ainda não se acerta daqui — nada mudou.",
    ida: "🧭 {Nome} quer levar a mesa: «{frase}». Daqui isso ainda não se decide — a mesa segue onde está.",
    fica: "🧭 A mesa fica onde está: {Outro} não vai, e o grupo anda junto.",
  }),
  fato: Object.freeze({
    espera: "Quis «{frase}», e isso não aconteceu neste turno: nada mudou.",
    fica: "{Outro} fica: ninguém saiu daqui neste turno.",
  }),
  naoPode: Object.freeze({
    espera: "narrar como feito o que {Nome} quis («{frase}»): não aconteceu neste turno",
    fica: "levar o grupo a outro lugar neste turno: {Outro} fica, e o grupo anda junto",
  }),
  /* SA-E (24/12) · O CARTÃO AO DONO: o que o cartão de uma mesa a dois diz a mais do que o do solo */
  cartao: Object.freeze({
    daBolsa: "as moedas saem da sua bolsa",
    leva: "o grupo anda junto: {Outro} vai também",
    pede: "{Outro} escreveu: «{frase}»",
    naoDar: "Não dar",
    /* os efeitos da proposta que tiram moeda de quem clica */
    paga: Object.freeze(["compra", "pagar"]),
    /* os efeitos que levam a mesa a outro lugar */
    lugar: Object.freeze(["passo", "ausente", "viagem", "seguir", "volta", "masmorra"]),
  }),
  /* pedir ou tomar do herói do outro humano: quem dá é o dono, com a frase dele */
  pedido: Object.freeze({
    motivo: "humano",
    verbo: Object.freeze({ emprestar: "Empresto", padrao: "Dou" }),
    gesto: Object.freeze({ emprestar: "emprestar", padrao: "dar" }),
    frase: "{V} {coisa} a {Nome}",
    moedas: "{n} moedas",
    naoDeu: "🤝 {Dono} não deu: nada mudou de mão.",
    fatoNaoDeu: "Quis isso de {Dono} («{frase}»), que não deu: nada mudou de mão.",
    fatoDeu: "Quis isso de {Dono} («{frase}»), que aceitou e me deu.",
  }),
});
const V = A_VEZ_DO_SEGUNDO_HEROI;

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const tpl = (s, o) => str(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? str(o[k]) : ""));
const sem = (s) => str(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const primeiro = (nome) => str(nome).trim().split(/\s+/)[0] || str(nome).trim();

/* o id de alguém do grupo (o mesmo que a posse lhe dá) */
const idDoGrupo = (quem) => { try { return idDe(typeof quem === "string" ? { nome: quem } : quem, "grupo") || ""; } catch { return ""; } };
const idDe2 = (x) => (str(x).startsWith(V.registo) ? str(x) : idDoGrupo(x));

/* ============================================================
   comQuemAge(transacoes, idDele, quemAbriu) → as transações do lado de quem abriu
   «heroi» (quem age: ele) → idDele; o id de quem abriu → «heroi». `quemAbriu`: o
   nome ou o id dele no grupo. Não muta; o que não é transação passa como veio.
   ============================================================ */
export function comQuemAge(transacoes, idDele, quemAbriu) {
  const eu = idDe2(idDele), anf = idDe2(quemAbriu);
  if (!eu || !anf) return arr(transacoes);
  const lado = (id) => (id === V.heroi ? eu : id === anf ? V.heroi : id);
  /* a chave da troca nasce do turno e da frase: a MESMA frase dita pelos dois no mesmo turno são duas trocas, e a de
     quem entrou leva o id dele na chave (sem isto, a de quem abriu saía como «já aplicada», calada) */
  const chave = (k) => (str(k) ? `${str(k)}|${eu}` : k);
  return arr(transacoes).map((t) => (obj(t) ? Object.freeze({ ...t, de: lado(t.de), para: lado(t.para), ...(str(t.chave) ? { chave: chave(t.chave) } : {}) }) : t));
}
/* o lado do outro: do registro de quem abriu para o de quem entrou (o inverso de comQuemAge) */
const doLadoDele = (id, eu, anf) => (id === V.heroi ? anf : id === eu ? V.heroi : id);

/* ============================================================
   osLadosDoSegundo(posses, idDele, quemAbriu) → o registro de posse visto do lado
   de quem entrou: as dívidas trocam de lado; o delta dele sai (a bolsa dele já está
   na ficha da frente, aFichaDoSegundoHeroi). Sem registro, o que veio.
   ============================================================ */
export function osLadosDoSegundo(posses, idDele, quemAbriu) {
  const P = garantirPosses(posses);
  const eu = idDe2(idDele), anf = idDe2(quemAbriu);
  if (!P || !eu || !anf) return posses;
  const delta = { ...P.delta };
  delete delta[eu];
  const dividas = P.dividas.map((d) => ({ ...d, de: doLadoDele(d.de, eu, anf), para: doLadoDele(d.para, eu, anf) }));
  return { ...P, delta, dividas };
}

/* ============================================================
   aFichaDoSegundoHeroi(ficha, aPosse, dono) → a ficha de quem entrou, à frente, com
   a bolsa dele pela posse e quem abriu no grupo (`deJogador`); null se o grupo não tem
   o herói desse dono. É a lente (a-frente-da-mesa.js#aFrenteDaMesa), sem segunda regra.
   ============================================================ */
export function aFichaDoSegundoHeroi(ficha, aPosse, dono) {
  const F = obj(ficha);
  if (!F || !dono || !arr(F.grupo).some((g) => obj(g) && g.deJogador === true && g.dono === dono)) return null;
  const P = obj(aPosse) || {};
  const S = aFrenteDaMesa({ personagem: F, posses: P.posses || null, pessoas: P.catalogo || undefined }, dono, "");
  const G = obj(S && S.personagem);
  return G && G !== F ? G : null;
}

/* a frase que fica (o ouvido: «esperar», e nenhuma ação dela move) */
export function aFraseFica(frase) {
  try {
    const f = str(frase).trim();
    if (!f || f.startsWith("/") || f.startsWith("[")) return false;
    const acoes = arr(asAcoesDaFrase(f));
    const fams = (acoes.length ? acoes : [f]).map((a) => str(obj(oOuvido(str(a), {})) && oOuvido(str(a), {}).familia));
    return fams.includes(V.fica.familia) && !fams.includes(V.fica.move);
  } catch { return false; }
}
/* a frase que leva a mesa a outro lugar (a porta do lugar: o cartão da ida, o levar, a pergunta do destino) */
export function aFraseMove(frase, lugar) {
  try {
    const r = aPortaDoLugar({ frase: str(frase), lugar: obj(lugar) || {} });
    return !!(r && V.idaDoLugar.includes(r.caminho));
  } catch { return false; }
}

/* a ida de quem entrou, com o outro que fica: ninguém sai, e a tela diz por quê (`quem`: quem fica) */
export function aIdaQueFica(rotulo, quem) {
  const o = { Outro: primeiro(quem) || "Quem abriu a mesa" };
  return Object.freeze({ tipo: "recusa", linhas: Object.freeze([tpl(V.tela.fica, o)]), pauta: Object.freeze({ fato: Object.freeze([rotulado(rotulo, tpl(V.fato.fica, o))]), naoPode: Object.freeze([tpl(V.naoPode.fica, o)]) }), aplicado: null, cartao: null, fica: false, transacoes: Object.freeze([]) });
}

/* a linha do lado dele, dita com o nome dele */
const comNome = (linha, nome) => str(linha).replace(V.voce, primeiro(nome));
/* o veto da porta fala na 1.ª pessoa («as minhas mãos»): com o rótulo, o Narrador sabe de quem são */
const rotulado = (rotulo, texto) => (str(texto).trim() ? `${rotulo} ${str(texto).trim()}` : "");

/* ============================================================
   oPedidoAoHumano(r, { para, de, n, nome, frase }) → o cartão do dono da coisa | null
   r: o que a porta única devolveu. Só quando ela recusou porque quem decide é outro
   humano, e o pedido diz o que quer (a coisa, ou quantas moedas). `para`: o dono da
   coisa; `de` e `nome`: quem pede. `dar` é a frase do dono que o «sim» resolve, pela
   mesma porta e pela mesma posse — nunca um dado.
   ============================================================ */
export function oPedidoAoHumano(r, ctx) {
  const c = obj(ctx) || {}, l = obj(r && r.leitura), P = V.pedido;
  if (!l || !r.veredito || r.veredito.motivo !== P.motivo || !str(c.para) || !str(c.nome).trim()) return null;
  const moeda = l.coisaTipo === "moeda";
  const n = Math.max(0, Math.floor(Number(l.quantia) || 0));
  const coisa = moeda ? (n ? tpl(P.moedas, { n }) : "") : str(l.coisa).trim();
  if (!coisa) return null;
  const gesto = P.gesto[l.subtipo] || P.gesto.padrao;
  const dar = tpl(P.frase, { V: P.verbo[l.subtipo] || P.verbo.padrao, coisa, Nome: primeiro(c.nome) });
  return Object.freeze({ tipo: "pedido", para: str(c.para), de: str(c.de), n: c.n || 2, frase: str(c.frase).trim(), dar,
    leitura: Object.freeze({ frase: dar, entrega: Object.freeze({ gesto, quem: str(c.nome).trim(), moedas: moeda ? n : 0, itens: Object.freeze(moeda ? [] : [Object.freeze({ nome: coisa, quantos: 1 })]) }) }) });
}
/* a leitura do cartão do pedido, com a bolsa do dono depois de dar */
export function aLeituraDoPedido(cartao, moedasDoDono) {
  const L = obj(cartao && cartao.leitura) || {}, E = obj(L.entrega) || {};
  return { ...L, entrega: { ...E, bolsa: Math.max(0, (Number(moedasDoDono) || 0) - (Number(E.moedas) || 0)) } };
}
/* o que quem pediu lê e o que o Narrador recebe, conforme a resposta do dono */
export function aRespostaDoPedido(deu, dono, frase) {
  const o = { Dono: primeiro(dono), frase: str(frase).trim() }, P = V.pedido;
  return Object.freeze({ linha: deu ? "" : tpl(P.naoDeu, o), fato: tpl(deu ? P.fatoDeu : P.fatoNaoDeu, o) });
}

/* ============================================================
   oCartaoDoDono(proposta, cartao, { dupla }) → o que vai ao aparelho do dono
   A proposta já composta (a-proposta-da-frase.js), só com o que a tela usa, e com o que uma
   mesa a dois precisa dizer antes do clique: de quem é a bolsa, que a ida leva os dois, quem
   pede. `dupla`: o nome do outro. Não muta a proposta.
   ============================================================ */
export function oCartaoDoDono(proposta, cartao, ctx) {
  const p = obj(proposta), c = obj(cartao);
  if (!p || !c || !str(p.verbo)) return null;
  const C = V.cartao, Outro = primeiro(ctx && ctx.dupla);
  const linhas = [
    ...(c.tipo === "pedido" ? [tpl(C.pede, { Outro, frase: c.frase })] : []),
    ...arr(p.linhas).filter(Boolean),
    ...(arr(p.efeitos).some((k) => C.paga.includes(k)) ? [C.daBolsa] : []),
    ...(c.tipo === "lugar" ? [tpl(C.leva, { Outro })] : []),
  ];
  return { frase: str(p.frase), tipo: p.tipo, glifo: p.glifo, verbo: p.verbo, confirmar: p.confirmar, preco: p.preco || "", minutos: p.minutos || null, linhas, tom: p.tom, impedido: str(p.impedido), dados: {}, ...(c.tipo === "pedido" ? { recuo: C.naoDar, doPedido: true } : {}) };
}

/* ============================================================
   aVezDoSegundoHeroi(entrada) → { tipo, linhas, pauta, aplicado, cartao, fica, transacoes }
   entrada: {
     frase, n, nome, dono      — a frase de quem entrou, a cadeira, o nome e o id do aparelho;
     ficha                     — a ficha de quem abriu (o herói do motor, com o grupo);
     retrato                   — o retrato do ouvido montado sobre aFichaDoSegundoHeroi;
     aPosse                    — o ctx da posse de quem abriu (posses, mercado, chão, dia…);
     bancas                    — as bancas da cena (para aplicar);
     lugar                     — o retrato da porta do lugar;
     fraseDoOutro              — a frase de quem abriu, no mesmo turno;
     donoDoOutro               — o aparelho de quem abriu: com ele, o pedido ao herói dele vira cartão
                                 para ele (SA-E); sem ele, é a recusa dita;
     emLuta                    — há combate (a troca não corre na luta, como no solo);
     porta                     — o resto do ctx da porta única (ofertaDe, ofertaDoUso, vaiAoCorpo, turno).
   }
   ============================================================ */
export function aVezDoSegundoHeroi(entrada) {
  const e = obj(entrada) || {};
  const frase = str(e.frase).trim();
  const nome = str(e.nome).trim();
  const rotulo = rotuloDoJogador(e.n || 2, nome);
  const ficha = obj(e.ficha);
  const fichaH = obj(ficha) || {};
  const nomeAnf = str(fichaH.nome).trim();
  const Outro = primeiro(nome);
  const saida = (tipo, x) => Object.freeze({ tipo, linhas: Object.freeze(arr(x && x.linhas).filter(Boolean)), pauta: Object.freeze({ fato: Object.freeze(arr(x && x.fato).filter(Boolean)), naoPode: Object.freeze(arr(x && x.naoPode).filter(Boolean)) }), aplicado: (x && x.aplicado) || null, cartao: (x && x.cartao) || null, fica: !!(x && x.fica), transacoes: Object.freeze(arr(x && x.transacoes)) });
  const dele = (vetos) => arr(vetos).map((x) => rotulado(rotulo, x));
  const espera = (extra) => ({ linhas: [tpl(V.tela.espera, { Nome: Outro, frase })], fato: [rotulado(rotulo, tpl(V.fato.espera, { frase }))], naoPode: [tpl(V.naoPode.espera, { Nome: Outro, frase })], ...(extra || {}) });
  try {
    if (!frase || frase.startsWith("/") || frase.startsWith("[")) return saida("narra", null);

    /* O LUGAR É DE DOIS: a ida de quem abriu, com a frase dele que fica, não acontece; e a dele, com a do outro que fica, também não */
    const fraseDoOutro = str(e.fraseDoOutro).trim();
    const lugar = obj(e.lugar) || {};
    if (!e.emLuta && fraseDoOutro && aFraseMove(fraseDoOutro, lugar) && aFraseFica(frase)) {
      const quem = Outro;
      return saida("recusa", { fica: true, linhas: [tpl(V.tela.fica, { Outro: quem })], fato: [rotulado(rotulo, tpl(V.fato.fica, { Outro: quem }))], naoPode: [tpl(V.naoPode.fica, { Outro: quem })] });
    }
    if (!e.emLuta && aFraseMove(frase, lugar)) {
      if (fraseDoOutro && aFraseFica(fraseDoOutro)) {
        return aIdaQueFica(rotulo, nomeAnf);
      }
      return saida("cartao", { ...espera(), linhas: [tpl(V.tela.ida, { Nome: Outro, frase })], cartao: Object.freeze({ tipo: "lugar", frase, para: str(e.dono), n: e.n || 2 }) });
    }

    /* a troca: na luta não corre (como no solo, ouvirAFrase) */
    if (e.emLuta || !ficha) return saida("narra", null);
    const retrato = obj(e.retrato);
    if (!retrato || !obj(retrato.ficha)) return saida("narra", null);
    const membro = arr(fichaH.grupo).find((g) => obj(g) && g.deJogador === true && g.dono === e.dono) || null;
    const idDele = membro ? idDoGrupo(membro) : "";
    const idAnf = idDoGrupo(fichaH);
    if (!idDele || !idAnf) return saida("narra", null);

    const aPosse = obj(e.aPosse) || {};
    const possesG = osLadosDoSegundo(aPosse.posses || null, idDele, idAnf);
    /* quem age não é gente da cena dele mesmo */
    const fora = (p) => sem(obj(p) ? p.nome : p) !== sem(nome) && primeiro(sem(obj(p) ? p.nome : p)) !== primeiro(sem(nome));
    const retratoG = { ...retrato, pessoas: arr(retrato.pessoas).filter(fora), tela: arr(retrato.tela).filter(fora), anteriores: {} };
    const p = obj(e.porta) || {};
    let r = null;
    try { r = aPortaUnica(frase, retratoG, { ...p, pendente: null, emLuta: false, aPosse: { ...aPosse, posses: possesG } }); } catch { r = null; }
    if (!r || !r.lido || !r.troca || !r.caminho) {
      /* não é troca: só o preço que o sistema sabe, se houver */
      const f0 = r && V.porta.fala.includes(r.caminho) && r.fato ? [rotulado(rotulo, r.fato)] : [];
      return saida("narra", { fato: f0 });
    }
    if (V.porta.recusa.includes(r.caminho) && r.veredito) {
      const pedido = str(e.donoDoOutro) ? oPedidoAoHumano(r, { para: e.donoDoOutro, de: e.dono, n: e.n, nome, frase }) : null;
      return saida(pedido ? "cartao" : "recusa", { cartao: pedido, linhas: [comNome(r.veredito.linha, nome)], fato: [rotulado(rotulo, r.veredito.fato)], naoPode: dele(r.veredito.veto) });
    }
    if (r.caminho === V.porta.aplica && r.veredito) {
      const tsG = arr(r.transacoes).length ? arr(r.transacoes) : arr(r.veredito.transacoes);
      if (!tsG.length) return saida("cartao", espera({ cartao: Object.freeze({ tipo: "troca", frase, para: str(e.dono), n: e.n || 2, porta: null }) }));
      const ts = comQuemAge(tsG, idDele, idAnf);
      let res = null;
      try { res = aplicarAsTransacoes(aPosse.posses || null, ficha, ts, { ...aPosse, bancas: arr(e.bancas), aceito: true }); } catch { res = null; }
      if (!res) return saida("cartao", espera());
      if (!res.ok) {
        if (res.motivo === "jaAplicada") return saida("narra", null);
        /* a recusa dita do lado dele (o «você» é ele) */
        const f = obj(res.falhou) || {};
        const resG = { ...res, falhou: { ...f, de: doLadoDele(f.de, idDele, idAnf), para: doLadoDele(f.para, idDele, idAnf) }, posses: osLadosDoSegundo(res.posses, idDele, idAnf) };
        const v = oVereditoDaRecusa(resG, nomesDasTransacoes(r.veredito, tsG, r.leitura), A_CENA_DO_OUVIDO.veto.nada);
        return saida("recusa", { linhas: [comNome(v.linha, nome)], fato: [rotulado(rotulo, v.fato)], naoPode: dele(v.veto) });
      }
      return saida("fato", {
        linhas: [comNome(r.veredito.linha, nome)], fato: [rotulado(rotulo, r.veredito.fato)], naoPode: dele(r.veredito.veto),
        aplicado: Object.freeze({ ficha: res.ficha, posses: res.posses, chao: res.chao, mercado: res.mercado }), transacoes: ts,
      });
    }
    if (V.porta.espera.includes(r.caminho)) {
      const cartao = r.caminho === "cartao" && r.cartao ? Object.freeze({ tipo: "troca", frase: str(r.frase) || frase, para: str(e.dono), n: e.n || 2, porta: r.cartao, leitura: r.cartao.leitura || null }) : null;
      return saida(cartao ? "cartao" : "recusa", espera({ cartao }));
    }
    return saida("recusa", espera());
  } catch {
    return saida("recusa", espera());
  }
}

/* ============================================================
   oEnvioDaSala(falas, fraseDoAnfitriao, agora) → o que o envio de quem abriu leva
   falas: asFalasDoTurno (sala.js), na ordem de chegada.
   ============================================================ */
export function oEnvioDaSala(falas, fraseDoAnfitriao, agora) {
  const f = str(fraseDoAnfitriao).trim();
  const lista = arr(falas).filter((x) => obj(x) && str(x.texto).trim()).map((x) => Object.freeze({ rotulo: str(x.rotulo), texto: str(x.texto).trim(), deQuemAbriu: str(x.texto).trim() === f && !x.parado }));
  if (!f || lista.length < 2) return null;
  return Object.freeze({ frase: f, falas: Object.freeze(lista), em: Number(agora) || 0 });
}

/* ============================================================
   oConteudoDaSala(conteudo, envio, agora) → o conteúdo do envio com as falas do turno
   Sem envio, vencido, ou conteúdo que não é texto: o conteúdo como veio.
   ============================================================ */
export function oConteudoDaSala(conteudo, envio, agora) {
  const E = obj(envio);
  if (!E || typeof conteudo !== "string" || !arr(E.falas).length) return conteudo;
  if (Number(agora) - (Number(E.em) || 0) > V.validadeMs || Number(agora) < (Number(E.em) || 0)) return conteudo;
  const bloco = arr(E.falas).map((x) => `${x.rotulo} ${x.texto}`).join("\n");
  const f = str(E.frase);
  const i = f ? conteudo.indexOf(f) : -1;
  if (i >= 0) return conteudo.slice(0, i) + bloco + conteudo.slice(i + f.length);
  const outras = arr(E.falas).filter((x) => !x.deQuemAbriu).map((x) => `${x.rotulo} ${x.texto}`).join("\n");
  return outras ? `${outras}\n${conteudo}` : conteudo;
}
