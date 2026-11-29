/* ============================================================
   PENDÊNCIAS À VISTA (29/11/2026, Lote C2a da 18.ª sessão do Mestre vivo)

   A lei da casa: «o veredito antes do clique» — toda consequência mostra o
   preço antes de acontecer. Na 18.ª sessão o sistema decidiu sobre a posse e
   sobre a vítima, e a tela não disse:
     · a vítima que viu o furto «quer de volta» só no estado: nenhum prazo, e
       oito frases depois «Você é procurado… ◉ 45» do nada (T31–T39);
     · a dívida contra o herói (a restituição, o preço do silêncio) nunca
       apareceu na bolsa; só a que lhe deviam (T18, T31);
     · a vítima que não viu deu pela falta no dia seguinte, e nada na tela (T47);
     · devolver depois da denúncia fechou a dívida e o «procurado» ficou, sem
       a tela dizer, antes, que devolver já não desfaz a denúncia (T40).

   A CLASSE: o que está aberto no registro de posse (quem-tem-o-que.js: as
   dívidas, as tomadas e `posses.reacoes`) não tinha LEITURA para quem joga.
   Cada órgão dizia a sua linha no turno em que nascia (o evento) e, depois,
   calava; o Narrador tinha a mão do turno (a-mao-do-turno.js), o jogador
   não tinha nada.

   O MECANISMO: uma leitura só, do MESMO registro, que vira linhas de tela:
     · asPendencias — tudo o que está aberto contra o herói ou a favor dele:
       as dívidas nos dois sentidos (asDividasDaFicha, sem o preço do
       silêncio, que a cobrança diz), a reação que espera com o que exige,
       a paciência que resta (os degraus de A_MAO_DO_TURNO.paciencia: na
       ficção, nunca em turnos) e o preço de cada saída (devolver, pagar,
       recusar, deixar passar), a denúncia que segue (com o «procurado» que
       crime.js registrou e a verdade de que devolver não a desfaz), a falta
       dada, o silêncio de quem viu, o que tomaram do herói. É a linha de
       dívidas da bolsa (painel-bolsa.jsx), estendida.
     · comAsSaidas — a linha do evento (asLinhasDaReacao, no fio) com as
       saídas da MESMA pendência: o preço dito no turno em que nasce.
     · asNovidadesAVista / comoDitas — o que mudou desde a última vez que a
       tela falou (a pendência nova, a paciência que desceu um degrau, a
       dívida que venceu) vira a linha de sistema no fio; o que o evento já
       disse fica marcado como dito, e não se repete.

   A base de cada reação é a frase da tela da própria reação
   (A_REACAO_DA_VITIMA.tela, por asLinhasDaReacao): uma ação, uma forma.
   O sistema não fala de si: nenhuma linha diz «reação», «estado»,
   «registro» ou «turno». Nenhuma regra por palavra, nome ou frase: tudo sai
   da forma do registro (de quem, que tipo, que estado, o prazo) e das
   tabelas. PURO E DETERMINÍSTICO; nada que entra é mutado; `null` e lixo
   dão o vazio.
   ============================================================ */
import { QUEM_TEM_O_QUE, garantirPosses, tomadasDe } from "./quem-tem-o-que.js";
import { A_REACAO_DA_VITIMA, garantirReacoes, asLinhasDaReacao } from "./a-reacao-da-vitima.js";
import { A_MAO_DO_TURNO } from "./a-mao-do-turno.js";
import { asDividasDaFicha } from "./dividas-na-mesa.js";
import { garantirLei } from "./crime.js";

/* ---------------- A TABELA ----------------
   `teto`: quantas linhas a bolsa mostra, e o corte do nome.
   `urgente`: até quantos turnos restantes a paciência é «curta» (o degrau de
   A_MAO_DO_TURNO.paciencia que a mesa marca em vermelho, como a dívida vencida).
   `linha`: o que não é frase de reação — quem viu e ainda não se encontrou com
   o herói, a denúncia (com e sem a coisa ainda na mão do herói), o «procurado»
   que a lei da cidade guarda, e o que tomaram do herói.
   `saidas`: o preço de cada saída, dito antes; `saidaDe`: as duas saídas de
   cada reação que espera — a que fecha (pela porta única: «devolvo…»,
   «pago…») e a que deixa o prazo correr (a linha `seNao` da tabela da
   reação). `consequencia`: o que a linha `seNao` faz, quando ela registra
   crime (com a cidade de agora, ou sem lei).
   `ordem`: a ordem na bolsa (o urgente sobe antes de tudo). */
export const PENDENCIAS_A_VISTA = Object.freeze({
  v: 1,
  teto: Object.freeze({ linhas: 6, nome: 40 }),
  urgente: A_MAO_DO_TURNO.paciencia[1].ate,
  /* a paciência na tela: os MESMOS degraus da mão do turno (o número vem de lá), com a frase de quem joga — sem
     «não» (a frase do Narrador, «ainda espera, mas não muito», lia-se como negativa na linha de sistema) */
  paciencia: Object.freeze(A_MAO_DO_TURNO.paciencia.map((p, i) => Object.freeze({ ate: p.ate, o: ["A paciência acabou: é agora", "A paciência está curta", "Ainda há tempo, mas pouco"][i] || "Ainda há tempo, mas pouco" }))),
  moeda: "◉ {N}",
  linha: Object.freeze({
    viu: "{Nome} viu você tomar {Coisa}.",
    denuncia: "{Nome} contou o que você lhe tomou ({Coisa}).",
    denunciaDevolvida: "{Nome} tem {Coisa} de volta, mas o que contou fica contado.",
    procurado: " Você é procurado em {Cidade} até o dia {Ate} (◉ {Recompensa} pela sua cabeça).",
    meTomou: "{Nome} lhe tomou {Coisa}.",
  }),
  saidas: Object.freeze({
    paciencia: " {Paciencia}.",
    devolver: " Devolver {Coisa} a {Nome}: o assunto morre aí.",
    pagar: " Pagar {Preco} a {Nome}: o segredo fica guardado.",
    deixar: " Deixar passar: {Consequencia}.",
    recusar: " Recusar: {Consequencia}.",
    naoDesfaz: " Devolver {Coisa} agora fecha a conta com {Nome}, mas a denúncia fica.",
  }),
  saidaDe: Object.freeze({
    confrontar: Object.freeze({ fecha: "devolver", vence: "deixar" }),
    cobrar: Object.freeze({ fecha: "pagar", vence: "recusar" }),
  }),
  consequencia: Object.freeze({
    comLei: "{Nome} vai à guarda de {Cidade}, e você passa a ser procurado lá",
    semLei: "{Nome} conta a quem quiser ouvir",
  }),
  ordem: Object.freeze({ urgente: 0, espera: 1, divida: 2, fato: 3 }),
});

const P_ = PENDENCIAS_A_VISTA;
const R = A_REACAO_DA_VITIMA;
const Q = QUEM_TEM_O_QUE;
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const obj = (x) => (x != null && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const inteiro = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : 0; };
const tpl = (s, m) => str(s).replace(/\{(\w+)\}/g, (_, k) => str(m[k]));
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const semAposto = (n) => str(n).split(",")[0].trim().slice(0, P_.teto.nome);
const nomeDoId = (id) => str(id).split("|").pop().split("~")[0];
const aCoisa = (o) => { const x = obj(o) || {}; return x.tipo === "moedas" ? tpl(P_.moeda, { N: inteiro(x.quantos) }) : inteiro(x.quantos) > 1 ? `${inteiro(x.quantos)} ${str(x.nome)}` : str(x.nome); };
/* o degrau da paciência (o índice na tabela da mão do turno): a marca que muda quando ela desce */
const oDegrau = (restam) => { const n = inteiro(restam); const i = P_.paciencia.findIndex((p) => n <= p.ate); return i < 0 ? P_.paciencia.length - 1 : i; };
const aPacienciaNaTela = (restam) => P_.paciencia[oDegrau(restam)].o;

/* o «procurado» que a lei guarda por esta vítima, ainda valendo no dia (crime.js: porCidade, vitima) */
function oProcuradoPor(lei, nome, dia) {
  try {
    const L = garantirLei(lei);
    const n = sem(nome);
    if (!n) return null;
    for (const cidade of Object.keys(L.porCidade)) {
      const e = L.porCidade[cidade];
      if (sem(e.vitima) === n && dia >= e.desde && dia <= e.ate) return { cidade, ate: e.ate, recompensa: e.recompensa };
    }
    return null;
  } catch { return null; }
}

/* a reação que fechou numa denúncia: a própria (feita), ou a que seguiu para a linha `seNao` da tabela */
const oFimDa = (r) => (r.estado === "seguiu" ? str(obj(R.reacoes[r.tipo]) && R.reacoes[r.tipo].seNao) : r.estado === "feita" ? r.tipo : "");
const denunciou = (r) => { const f = oFimDa(r); return !!(f && R.reacoes[f] && R.reacoes[f].crime); };

/* ============================================================
   asPendencias(posses, ctx) → [{ chave, texto, base, saidas, urgente, marca, ordem }]
   ctx: { dia, turno (o de registro: o prazo da reação conta nele), nomes:
   { id: nome }, lei (o estado de crime.js), cidade (o nome da cidade onde o
   herói está; "" na estrada) }. Nada aberto: [].
   ============================================================ */
export function asPendencias(posses, ctx) {
  try {
    const c = obj(ctx) || {};
    const P = garantirPosses(posses);
    if (!P) return [];
    const dia = inteiro(c.dia), turno = inteiro(c.turno);
    const H = Q.lados.heroi;
    const nomes = obj(c.nomes) || {};
    const cidade = str(c.cidade).trim();
    const nomeDe = (id, r) => semAposto(r && r.nome) || semAposto(nomes[id]) || nomeDoId(id);
    const RR = garantirReacoes(P.reacoes);
    const porChave = (RR && RR.porChave) || {};
    const T = tomadasDe(P, H);
    const out = [];
    const poe = (chave, base, saidas, urgente, marca, ordem) => {
      if (!str(base).trim()) return;
      out.push(Object.freeze({ chave, base, saidas, texto: base + saidas, urgente: !!urgente, marca, ordem: urgente ? P_.ordem.urgente : ordem }));
    };

    /* 1. o que o herói tomou e ainda está com ele, pela forma da reação de quem perdeu */
    for (const t of T.tomou) {
      const r = porChave[t.id] || null;
      const Nome = nomeDe(t.de, r);
      const Coisa = aCoisa({ ...t.oQue, quantos: t.resta || t.oQue.quantos });
      const ev = (tipo, preco) => ({ tipo, id: t.de, nome: Nome, coisa: Coisa, preco: inteiro(preco) });
      if (r && denunciou(r)) {
        const proc = oProcuradoPor(c.lei, Nome, dia);
        const procurado = proc ? tpl(P_.linha.procurado, { Cidade: proc.cidade, Ate: proc.ate, Recompensa: proc.recompensa }) : "";
        if (t.aberta) poe(t.id, tpl(P_.linha.denuncia, { Nome, Coisa }) + procurado, tpl(P_.saidas.naoDesfaz, { Coisa, Nome }), !!proc, `denuncia|${proc ? proc.ate : 0}`, P_.ordem.fato);
        else if (proc) poe(t.id, tpl(P_.linha.denunciaDevolvida, { Nome, Coisa: aCoisa(t.oQue) }) + procurado, "", true, `devolvida|${proc.ate}`, P_.ordem.fato);
        continue;
      }
      if (!t.aberta) continue;
      if (r && r.estado === "pendente" && P_.saidaDe[r.tipo]) {
        /* a cobrança paga (a dívida do silêncio fechou) já não espera */
        if (r.tipo === "cobrar" && !P.dividas.some((d) => d.id === r.divida && d.estado === Q.estados.aberta)) continue;
        const restam = inteiro(r.ate) - turno;
        const S = P_.saidaDe[r.tipo];
        const L = R.reacoes[r.tipo];
        const prox = L && L.seNao ? R.reacoes[L.seNao] : null;
        const Preco = tpl(P_.moeda, { N: inteiro(r.preco) });
        const Consequencia = prox && prox.crime ? tpl(cidade ? P_.consequencia.comLei : P_.consequencia.semLei, { Nome, Cidade: cidade }) : "";
        const saidas = tpl(P_.saidas.paciencia, { Paciencia: aPacienciaNaTela(restam) })
          + tpl(P_.saidas[S.fecha], { Coisa, Nome, Preco })
          + (Consequencia ? tpl(P_.saidas[S.vence], { Consequencia }) : "");
        poe(t.id, asLinhasDaReacao(ev(r.tipo, r.preco)).tela, saidas, restam <= P_.urgente, `${r.tipo}|${oDegrau(restam)}`, P_.ordem.espera);
        continue;
      }
      if (r && (r.tipo === "falta" || r.tipo === "calar")) { poe(t.id, asLinhasDaReacao(ev(r.tipo, 0)).tela, "", false, r.tipo, P_.ordem.fato); continue; }
      /* a banca não reage (asReacoesDoTurno lê só gente em cena): dizer que ela viu prometeria o que não vem */
      if (!r && t.viu && !str(t.de).startsWith(Q.lados.banca)) poe(t.id, tpl(P_.linha.viu, { Nome, Coisa }), "", false, "viu", P_.ordem.fato);
    }

    /* 2. o que tomaram do herói, e ainda não voltou */
    for (const t of T.perdeu) if (t.aberta) poe(t.id, tpl(P_.linha.meTomou, { Nome: nomeDe(t.por, null), Coisa: aCoisa({ ...t.oQue, quantos: t.resta || t.oQue.quantos }) }), "", false, "meTomou", P_.ordem.fato);

    /* 3. as dívidas nos dois sentidos (a restituição e o preço do silêncio são das linhas de cima) */
    const semSilencio = { ...P, dividas: P.dividas.filter((d) => !A_MAO_DO_TURNO.ignora.some((p) => str(d.id).startsWith(p))) };
    for (const d of asDividasDaFicha(semSilencio, { dia, nomes })) poe(d.chave || d.texto, d.texto, "", !!d.vencida, d.vencida ? "vencida" : "aberta", P_.ordem.divida);

    return Object.freeze(out.map((x, i) => ({ x, i })).sort((a, b) => a.x.ordem - b.x.ordem || a.i - b.i).map((y) => y.x).slice(0, P_.teto.linhas));
  } catch { return []; }
}

/* ============================================================
   comAsSaidas(linhas, pendencias) → [texto]
   linhas: [{ texto, chave }] — as linhas dos eventos de um turno, na ordem
   (asLinhasDaReacao(...).tela, e a chave da tomada). Cada linha não vazia
   sai; a ÚLTIMA de cada chave leva as saídas da mesma pendência (o preço
   dito no turno em que nasce — a recusa seguida da denúncia diz o «não
   desfaz» uma vez só, na denúncia).
   ============================================================ */
export function comAsSaidas(linhas, pendencias) {
  try {
    const ls = arr(linhas).map((l) => ({ texto: str(obj(l) && l.texto), chave: str(obj(l) && l.chave) }));
    const out = [];
    ls.forEach((l, i) => {
      if (!l.texto.trim()) return;
      const ultima = !ls.slice(i + 1).some((x) => x.chave === l.chave && x.texto.trim());
      const p = ultima && l.chave ? arr(pendencias).find((x) => obj(x) && x.chave === l.chave) : null;
      out.push(l.texto + (p ? str(p.saidas) : ""));
    });
    return out;
  } catch { return []; }
}

/* ============================================================
   asNovidadesAVista(vistas, pendencias) → { linhas: [texto], vistas }
   vistas: { chave: marca } da última vez que a tela falou (null: a primeira
   leitura — guarda sem dizer nada, para o jogo carregado não repetir tudo).
   O que é novo, ou mudou de marca (a paciência desceu um degrau, a dívida
   venceu, a denúncia ficou com a coisa devolvida), vira linha. O que fechou
   não: quem fecha (a quitação, o evento) já disse.
   ============================================================ */
export function asNovidadesAVista(vistas, pendencias) {
  try {
    const ps = arr(pendencias).filter((x) => obj(x) && str(x.chave));
    const agora = {};
    for (const p of ps) agora[p.chave] = str(p.marca);
    const v = obj(vistas);
    if (!v) return { linhas: [], vistas: agora };
    const linhas = ps.filter((p) => v[p.chave] !== str(p.marca)).map((p) => p.texto);
    return { linhas, vistas: agora };
  } catch { return { linhas: [], vistas: obj(vistas) || {} }; }
}

/* comoDitas(vistas, pendencias, chaves) → as vistas com estas chaves marcadas como ditas (o evento já as
   disse no fio); sem vistas, a leitura inteira vira a base */
export function comoDitas(vistas, pendencias, chaves) {
  try {
    const ps = arr(pendencias).filter((x) => obj(x) && str(x.chave));
    const v = obj(vistas);
    if (!v) return asNovidadesAVista(null, ps).vistas;
    const ks = new Set(arr(chaves).map(str));
    const out = { ...v };
    for (const p of ps) if (ks.has(p.chave)) out[p.chave] = str(p.marca);
    return out;
  } catch { return obj(vistas) || {}; }
}
