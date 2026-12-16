/* medir-o-corte-da-pauta.mjs (15/12/2026, Pacote AQ, «a pauta que cabe») — o que o teto da pauta corta

   A pauta de um turno tem teto (pauta.js, TETO_DA_PAUTA) e corta pela prio. Três pacotes seguidos tentaram pôr
   nela uma linha de 107 caracteres e ela não coube em nenhum de quinze turnos calmos: a pauta chegava cheia só
   com o que tem prio até 2,25, e ficava de fora, todo turno, o que conduz a história (o rumo, o fecho, o coração).
   Isto é a régua que diz, para um conjunto de turnos, o que ficou de fora — por secção, em quantos turnos, e
   quanto pesa o que entrou —, pelo MESMO corte que vai ao Narrador (pauta.js#oCorteDaPauta).

   Corre em Node, sem navegador, sem IA. Os turnos são dois conjuntos:
     · «bancada» — os estados de partida da bancada (testes/bancada-da-troca/estados/*.json, saves reais e de
       prova) pelo motor da pauta (motor/pauta-do-turno.js#aPautaDoTurno), num turno CALMO com o Mestre vivo:
       uma frase sem troca nem pergunta (AS_FRASES_CALMAS, nenhuma das sessões), e o canal de um turno que o App
       põe em todo turno assim — o fecho da mão sem troca (a-mao-do-turno.js#aMaoDoTurno) e o veto da ficha da
       cena (a-ficha-da-cena.js#fichaDaCenaNaPauta, a linha da mão). É a reconstrução do turno calmo; o que só
       o App sabe (a presença da tela, quem falou há pouco, a jogada de um ator) não está.
     · «bloco» — os 287 casos da prova da pauta (pauta-bloco.mjs: 194 turnos gravados das sessões 8 a 10, os
       sintéticos e os de cobertura), como estão.

   A FOLGA: quanto sobra do teto depois de tudo o que corta antes de uma prio dada (FOLGA_ANTES_DE). Uma linha
   de N caracteres nessa prio cabe se a folga for ≥ N + 14. A régua da jogada de um ator é 2,484.

   Uso:
     node testes/medir-o-corte-da-pauta.mjs                 a tabela dos dois conjuntos
     node testes/medir-o-corte-da-pauta.mjs --so bancada    um conjunto só
     node testes/medir-o-corte-da-pauta.mjs --json saida.json
     node testes/medir-o-corte-da-pauta.mjs --pedido        e o pedido inteiro de cada turno calmo da bancada: em
                                                            quantos o teto do pedido encolheu o resgate (Pacote AS)
   É MEDIDA, não portão. A suíte da classe (teste-a-pauta-que-cabe.mjs) lê a mesma medida e guarda o mínimo. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aPautaDoTurno } from "../src/motor/pauta-do-turno.js";
import { oCorteDaPauta, SECOES, TETO_DA_PAUTA, CUSTO_POR_LINHA, A_HISTORIA_RESGATADA } from "../src/pauta.js";
import { aMaoDoTurno, oRetratoDaMao } from "../src/a-mao-do-turno.js";
import { A_FICHA_DA_CENA } from "../src/a-ficha-da-cena.js";
import { semearACasa } from "../src/semente.js";
import { oPedidoDoTurno } from "../src/motor/pedido-do-turno.js";
import { tamanhoDoPedido } from "../src/o-teto-do-pedido.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

/* ---------------- a tabela da medida ---------------- */
export const A_MEDIDA_DA_PAUTA = Object.freeze({
  /* três turnos calmos por estado: conversa, espera, gesto — nenhum troca, nenhum pergunta */
  frases: Object.freeze([
    "Fico um tempo calado, olhando o fogo.",
    "Comento com quem estiver perto que o dia foi longo.",
    "Ajeito a mochila e respiro fundo.",
  ]),
  /* o turno de registro do turno calmo (a cabeça da pauta diz o número) */
  turno: 19,
  /* a prio da folga: a jogada de um ator (o pacote seguinte) corta com 2,484 */
  folgaAntesDe: 2.484,
  /* as secções que conduzem a história, a meta deste pacote */
  conduzem: Object.freeze(["rumo", "fecho", "coracao"]),
  /* o estado da Torre, o do turno calmo medido três vezes */
  torre: "torre",
});
const MD = A_MEDIDA_DA_PAUTA;

/* o canal de um turno de um turno calmo com o Mestre vivo: a mão fechada e o veto da ficha da cena */
function oCanalCalmo() {
  const mao = aMaoDoTurno({ agora: oRetratoDaMao({ moedas: 0, itens: [] }, null) });
  return { mao: [...((mao && mao.mao) || [])], naoPode: [A_FICHA_DA_CENA.mao] };
}

/* os estados da bancada, pelo nome do arquivo */
export function osEstadosDaBancada() {
  const dir = path.join(AQUI, "bancada-da-troca", "estados");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")).sort();
}
function oSave(nome) {
  const j = JSON.parse(fs.readFileSync(path.join(AQUI, "bancada-da-troca", "estados", nome + ".json"), "utf8"));
  const ls = j.ls || {};
  /* 16/12 (Pacote AS): o save é o do jogo, e não o diário da sessão («taverna_save_v1_sessao», que só traz o mundo e
     os turnos) — em 14 dos 32 estados a primeira chave com «save» era a da sessão, e o turno calmo media uma
     campanha sem herói, sem lugar e sem gente */
  const chaves = Object.keys(ls).filter((k) => /save/.test(k));
  const chave = chaves.find((k) => !/_sessao$/.test(k)) || chaves[0];
  return chave ? JSON.parse(ls[chave]) : null;
}

/* o estado de um turno calmo num estado da bancada */
function oEstadoCalmo(nome, frase) {
  const s = oSave(nome);
  if (!s) return null;
  const est = Object.fromEntries(Object.entries(s).filter(([, v]) => v != null));
  return { ...est, porId: true, ultimaAcao: frase, turnoDeRegistro: MD.turno, pautaDeUmTurno: oCanalCalmo(),
    render: { personagem: est.personagem, mundo: est.mundo, nomeCampanha: est.nomeCampanha, mercado: est.mercado, governos: est.governos } };
}

/* (16/12, Pacote AS) o pedido inteiro de um turno calmo, pela peça do jogo: o tamanho e o resgate com que saiu
   (motor/pedido-do-turno.js — o resgate da história encolhe se o pedido passa do teto) */
export function oPedidoCalmo(nome, frase) {
  const estado = oEstadoCalmo(nome, frase);
  if (!estado) return null;
  semearACasa(`medida|${nome}|${frase}`);
  const r = oPedidoDoTurno(estado, { frase }, {});
  return { tamanho: tamanhoDoPedido(r.pedido), resgate: r.resgate };
}

/* a pauta (em dados, antes do corte) de um turno calmo num estado da bancada */
export function aPautaCalma(nome, frase) {
  const estado = oEstadoCalmo(nome, frase);
  if (!estado) return null;
  semearACasa(`medida|${nome}|${frase}`);
  const r = aPautaDoTurno(estado, { frase }, { calou: () => {}, aplicar: () => {}, pushMsgs: () => {}, setPersonagem: () => {} });
  return r && r.pauta ? r.pauta : null;
}

/* os turnos de um conjunto: [{ id, pauta, turno }] */
export async function osTurnos(conjunto) {
  /* a conferência da pauta deixa o registro dela no console (`[a pauta] …`): a medida não o repete */
  const info = console.info;
  console.info = () => {};
  try { return await osTurnosDe(conjunto); } finally { console.info = info; }
}
async function osTurnosDe(conjunto) {
  if (conjunto === "bancada") {
    const out = [];
    for (const nome of osEstadosDaBancada()) MD.frases.forEach((frase, k) => { const p = aPautaCalma(nome, frase); if (p) out.push({ id: `${nome}#${k}`, estado: nome, pauta: p, turno: MD.turno + 1 }); });
    return out;
  }
  if (conjunto === "bloco") {
    const { casosDaPauta } = await import("./pauta-bloco.mjs");
    const out = [];
    for (const k of casosDaPauta()) {
      semearACasa("pauta|" + k.i);
      let p = null;
      try { p = aPautaDoTurno({ ...copia(k.estado), render: copia(k.render) }, { frase: k.frase }, { calou: () => {}, aplicar: () => {}, pushMsgs: () => {}, setPersonagem: () => {} }).pauta; } catch { p = null; }
      if (p) out.push({ id: `bloco#${k.i}`, estado: "bloco", pauta: p, turno: ((Number(k.estado && k.estado.turnoDeRegistro) || 0) + 1) });
    }
    return out;
  }
  throw new Error("conjunto desconhecido: " + conjunto);
}

/* a folga antes de uma prio: o teto menos a cabeça e tudo o que entra cortando antes dela */
export function aFolga(pauta, turno, prio = MD.folgaAntesDe) {
  const so = oCorteDaPauta(pauta, { turno });
  const antes = so.cand.filter((c) => c.prio < prio);
  let gasto = so.cabeca.length;
  for (const c of antes) if (gasto + c.custo <= so.teto) gasto += c.custo;
  return so.teto - gasto;
}

/* ============================================================
   aMedidaDoCorte(turnos) → { n, porSecao: { id: { candidata, fora, parcial, linhasFora, dentroChars } }, gastoMedio,
     folga: { min, mediana, cabe121 }, conduzem: { id: entrou } }
   ============================================================ */
export function aMedidaDoCorte(turnos) {
  const porSecao = {};
  const folgas = [];
  let gasto = 0, resgate = 0, comResgate = 0, resgateMax = 0;
  const conduzem = Object.fromEntries(MD.conduzem.map((id) => [id, 0]));
  for (const t of turnos) {
    const c = oCorteDaPauta(t.pauta, { turno: t.turno });
    gasto += c.gasto;
    /* 15/12 (etapa B): o que a história resgatou no orçamento dela (pauta.js#A_HISTORIA_RESGATADA) */
    resgate += c.resgate || 0;
    if (c.resgate) comResgate++;
    resgateMax = Math.max(resgateMax, c.resgate || 0);
    folgas.push(aFolga(t.pauta, t.turno));
    const ids = [...new Set(c.cand.map((x) => x.secao))];
    for (const id of ids) {
      const ls = c.cand.filter((x) => x.secao === id);
      const s = porSecao[id] || (porSecao[id] = { candidata: 0, fora: 0, parcial: 0, linhasFora: 0, dentroChars: 0 });
      const dentro = ls.filter((x) => x.dentro);
      s.candidata++;
      if (!dentro.length) s.fora++; else if (dentro.length < ls.length) s.parcial++;
      s.linhasFora += ls.length - dentro.length;
      s.dentroChars += dentro.reduce((a, x) => a + x.custo, 0);
      if (id in conduzem && dentro.length) conduzem[id]++;
    }
  }
  const ord = [...folgas].sort((a, b) => a - b);
  return {
    n: turnos.length, porSecao, gastoMedio: turnos.length ? Math.round(gasto / turnos.length) : 0,
    folga: { min: ord.length ? ord[0] : 0, mediana: ord.length ? ord[Math.floor(ord.length / 2)] : 0, cabe121: folgas.filter((f) => f >= 107 + CUSTO_POR_LINHA).length },
    conduzem,
    resgate: { orcamento: A_HISTORIA_RESGATADA.orcamento, turnos: comResgate, medio: comResgate ? Math.round(resgate / comResgate) : 0, max: resgateMax },
  };
}

/* a tabela em texto, na ordem das secções */
export function aTabela(m, titulo) {
  const out = [`\n## ${titulo} — ${m.n} turnos · gasto médio ${m.gastoMedio}/${TETO_DA_PAUTA} · folga antes de ${MD.folgaAntesDe}: mín ${m.folga.min}, mediana ${m.folga.mediana}, ≥121 em ${m.folga.cabe121}`];
  out.push("secção       cand  fora  parc  lin.fora  chars dentro/turno");
  for (const s of SECOES) {
    const x = m.porSecao[s.id];
    if (!x) continue;
    out.push(`${s.id.padEnd(12)} ${String(x.candidata).padStart(4)} ${String(x.fora).padStart(5)} ${String(x.parcial).padStart(5)} ${String(x.linhasFora).padStart(9)}  ${String(Math.round(x.dentroChars / Math.max(1, x.candidata))).padStart(6)}`);
  }
  if (m.resgate) out.push(`resgate da história (orçamento ${m.resgate.orcamento}): em ${m.resgate.turnos} turnos, médio ${m.resgate.medio}, máximo ${m.resgate.max}`);
  out.push("conduzem (turnos em que entrou): " + Object.entries(m.conduzem).map(([k, v]) => `${k} ${v}/${m.porSecao[k] ? m.porSecao[k].candidata : 0}`).join(" · "));
  return out.join("\n");
}

/* ---------------- a linha de comando ---------------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const op = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  const conjuntos = op("--so") ? [op("--so")] : ["bancada", "bloco"];
  const tudo = {};
  for (const cj of conjuntos) {
    const turnos = await osTurnos(cj);
    tudo[cj] = aMedidaDoCorte(turnos);
    console.log(aTabela(tudo[cj], cj));
    if (cj === "bancada") {
      const torre = turnos.filter((t) => t.estado === MD.torre);
      tudo.torre = aMedidaDoCorte(torre);
      console.log(aTabela(tudo.torre, `a Torre calma (${MD.torre})`));
    }
  }
  if (args.includes("--pedido")) {
    const info = console.info;
    console.info = () => {};
    let n = 0, encolheu = 0, maior = 0, erros = 0;
    try {
      for (const nome of osEstadosDaBancada()) for (const frase of MD.frases) {
        let r = null;
        try { r = oPedidoCalmo(nome, frase); } catch { erros++; }
        if (!r) continue;
        n++;
        if (r.resgate.voltas > 1) encolheu++;
        maior = Math.max(maior, r.tamanho);
      }
    } finally { console.info = info; }
    tudo.pedido = { n, encolheu, maior, erros };
    console.log(`\n## o pedido dos turnos calmos da bancada — ${n} turnos · o teto do pedido encolheu o resgate em ${encolheu} · o maior pedido ${maior}${erros ? ` · ${erros} estouraram` : ""}`);
  }
  if (op("--json")) fs.writeFileSync(op("--json"), JSON.stringify(tudo, null, 1));
}
