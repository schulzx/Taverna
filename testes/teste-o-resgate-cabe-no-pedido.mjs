/* teste-o-resgate-cabe-no-pedido.mjs (16/12/2026, Pacote AS, etapa 1 — o resgate obedece ao teto do pedido)

   A pauta corta em duas fases (pauta.js#oCorteDaPauta): a lei, no TETO_DA_PAUTA, e o resgate da história num
   orçamento à parte (A_HISTORIA_RESGATADA). O resgate somava ao pedido sem olhar para o teto dele, e arrasta mais
   do que a linha resgatada: o coração que nomeia o chefe abre a lista dos chefes inteira. A regra, pela classe:
   O QUE A HISTÓRIA RESGATA É O QUE CABE NO QUE SOBRA DO PEDIDO (motor/pedido-do-turno.js#oPedidoDoTurno,
   o-teto-do-pedido.js#O_RESGATE_NO_PEDIDO).

   A prova é a pior cena da régua (o-pior-pedido.mjs#aPiorCena), nos três lugares, com a luta e sem ela, e o
   histórico da janela engordado para pôr o pedido a uma distância dada do teto. Os pares dos dois lados:
     · folga larga → o resgate inteiro, uma montagem só, o pedido de sempre byte a byte;
     · a N do teto, com a história a não caber inteira → o resgate encolhe e o pedido cabe;
     · no teto (sem resgate já é o teto) → resgate zero, a pauta da lei, o pedido igual ao do orçamento zero;
     · acima do teto já sem resgate → resgate zero, nada mais muda, e a sentinela avisa;
     · o chefe que o coração nomeia: a lista dos chefes abre, e a folga conta com ela (a linha caberia sozinha e
       o que ela arrasta não);
   e, em toda distância, as portas do App recebem só a montagem que fica, e a sorte anda como numa volta só. */
import { aPiorCena, LUGARES_DO_PIOR } from "./o-pior-pedido.mjs";
import { oPedidoDoTurno } from "../src/motor/pedido-do-turno.js";
import { TETO_DO_PEDIDO, tamanhoDoPedido, O_RESGATE_NO_PEDIDO } from "../src/o-teto-do-pedido.js";
import { A_HISTORIA_RESGATADA, CUSTO_POR_LINHA } from "../src/pauta.js";
import { semearACasa, sorteDaCasa } from "../src/semente.js";

let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : JSON.stringify(info)) : "")); } };
const sec = (s) => console.log("\n" + s);
const _info = console.info; console.info = () => {};

const TETO = TETO_DO_PEDIDO.chars;
const CHEFES = "CHEFES QUE JÁ EXISTEM NESTE MUNDO";
/* a pior cena com o histórico engordado em `pad` letras (uma narração da janela, no meio) */
function aCena(onde, luta, pad = 0) {
  const { estado, entrada } = aPiorCena({ onde, luta });
  if (pad > 0) {
    const h = estado.render.historico.slice();
    const j = h.findIndex((m, k) => k > 2 && m.role === "assistant");
    h[j] = { ...h[j], content: h[j].content + "a".repeat(pad) };
    estado.render = { ...estado.render, historico: h };
  }
  return { estado, entrada };
}
/* um turno: o pedido, o resgate, as chamadas às portas, e a sorte que sobrou depois */
function oTurno(onde, luta, pad, opcoes = null) {
  const { estado, entrada } = aCena(onde, luta, pad);
  semearACasa(`resgate|${onde}|${luta}`);
  const chamadas = [];
  const portas = Object.fromEntries(["calou", "pushMsgs", "setNpcs", "setPersonagem", "aplicar"].map((n) => [n, (...a) => chamadas.push(n + ":" + (n === "calou" ? a[0] : JSON.stringify(a).length))]));
  const r = oPedidoDoTurno(estado, entrada, portas, opcoes);
  const depois = [sorteDaCasa(), sorteDaCasa(), sorteDaCasa()].join(",");
  return { ...r, tam: tamanhoDoPedido(r.pedido), chamadas, depois };
}
const J = (x) => JSON.stringify(x);

sec("0. A tabela");
t("O_RESGATE_NO_PEDIDO é congelada, diz o porquê, e tem voltas ≥ 2 (uma para tentar, a última sem resgate)",
  Object.isFrozen(O_RESGATE_NO_PEDIDO) && O_RESGATE_NO_PEDIDO.voltas >= 2 && typeof O_RESGATE_NO_PEDIDO.porque === "string");

/* as seis cenas, sem engordar: o pedido com o orçamento inteiro e com zero */
const CENAS = [];
for (const onde of LUGARES_DO_PIOR) for (const luta of [true, false]) {
  const cheio = oTurno(onde, luta, 0);
  const zero = oTurno(onde, luta, 0, { historia: 0 });
  CENAS.push({ onde, luta, nome: `${onde}, ${luta ? "na luta" : "em paz"}`, cheio, zero, arrasta: cheio.tam - zero.tam - cheio.resgate.gasto });
}

sec("1. A régua: engordar o histórico engorda o pedido letra por letra");
{
  const c = CENAS[0];
  const g = oTurno(c.onde, c.luta, 777, { historia: 0 });
  t(`+777 letras no histórico = +777 no pedido (${g.tam - c.zero.tam})`, g.tam - c.zero.tam === 777);
}

sec("2. Folga larga: o resgate inteiro, numa montagem só");
for (const c of CENAS) {
  t(`${c.nome}: ${c.cheio.tam} ≤ ${TETO}, orçamento ${c.cheio.resgate.orcamento}, gasto ${c.cheio.resgate.gasto}, ${c.cheio.resgate.voltas} volta`,
    c.cheio.tam <= TETO && c.cheio.resgate.orcamento === A_HISTORIA_RESGATADA.orcamento && c.cheio.resgate.voltas === 1 && c.cheio.resgate.gasto > 0, J(c.cheio.resgate));
}
t("em toda cena o resgate pesa no pedido (com o orçamento inteiro o pedido é maior que com zero)", CENAS.every((c) => c.cheio.tam > c.zero.tam), J(CENAS.map((c) => c.cheio.tam - c.zero.tam)));

sec("3. O chefe que o coração nomeia: a lista abre, e conta");
const comChefe = CENAS.filter((c) => c.arrasta > 200);
t(`há cena em que o resgate arrasta mais do que a linha (${comChefe.map((c) => c.nome + " +" + c.arrasta).join("; ")})`, comChefe.length > 0);
for (const c of comChefe) {
  /* a lista dos chefes vai no rodapé, na mensagem do turno (a última) */
  const bloco = (r) => { const m = r.pedido.messages; const s = String((m[m.length - 1] || {}).content || ""); const i = s.indexOf(CHEFES); if (i < 0) return ""; const f = s.indexOf("\n", i); return s.slice(i, f < 0 ? undefined : f); };
  t(`${c.nome}: a lista dos chefes é maior com o resgate (${bloco(c.cheio).length} × ${bloco(c.zero).length})`, bloco(c.cheio).length > bloco(c.zero).length);
  /* o pedido sem resgate a (linha resgatada + 20) do teto: a linha sozinha caberia, o que ela arrasta não */
  const pad = TETO - c.zero.tam - c.cheio.resgate.gasto - 20;
  const r = oTurno(c.onde, c.luta, pad);
  t(`${c.nome}, a ${c.cheio.resgate.gasto + 20} do teto: a linha caberia sozinha e o arrasto não — o pedido cabe (${r.tam} ≤ ${TETO}), orçamento ${r.resgate.orcamento}`,
    r.tam <= TETO && r.resgate.orcamento < A_HISTORIA_RESGATADA.orcamento && r.resgate.voltas >= 2, J(r.resgate));
}

sec("4. A N do teto: o resgate encolhe, e o pedido cabe");
for (const c of CENAS) {
  const delta = c.cheio.tam - c.zero.tam;
  for (const falta of [Math.floor(delta / 2), Math.max(CUSTO_POR_LINHA + 1, delta - 60)]) {
    /* o pedido sem resgate a `falta` do teto: a história inteira não cabe (delta > falta) */
    const pad = TETO - c.zero.tam - falta;
    if (pad < 0) continue;
    const r = oTurno(c.onde, c.luta, pad);
    t(`${c.nome}, a ${falta} do teto (a história inteira pesa ${delta}): ${r.tam} ≤ ${TETO}, orçamento ${r.resgate.orcamento}, gasto ${r.resgate.gasto}`,
      r.tam <= TETO && r.resgate.gasto <= c.cheio.resgate.gasto && r.resgate.orcamento < A_HISTORIA_RESGATADA.orcamento && r.resgate.voltas >= 2, J(r.resgate));
  }
}
/* o encolher é parcial quando há espaço para parte: a cena em que a história arrasta pouco, a 3/4 do que ela pesa */
{
  /* a cena em que a história mais resgata e menos arrasta: há espaço para parte dela */
  const c = [...CENAS].sort((a, b) => (b.cheio.resgate.gasto - b.arrasta) - (a.cheio.resgate.gasto - a.arrasta))[0];
  const delta = c.cheio.tam - c.zero.tam;
  const pad = TETO - c.zero.tam - Math.floor(delta * 3 / 4);
  const r = oTurno(c.onde, c.luta, pad);
  t(`${c.nome} (arrasta ${c.arrasta}), a 3/4 do peso da história: o resgate é parcial (gasto ${r.resgate.gasto} de ${c.cheio.resgate.gasto}) e cabe (${r.tam})`,
    r.tam <= TETO && r.resgate.gasto > 0 && r.resgate.gasto < c.cheio.resgate.gasto, J(r.resgate));
}

sec("5. No teto e acima: o resgate é zero, e o pedido é o do orçamento zero");
for (const c of CENAS) {
  for (const d of [0, -5, 50]) {
    /* o pedido SEM resgate fica em TETO + d (d ≤ 0: cabe à justa; d > 0: já passava) */
    const pad = TETO + d - c.zero.tam;
    if (pad < 0) continue;
    const r = oTurno(c.onde, c.luta, pad);
    const z = oTurno(c.onde, c.luta, pad, { historia: 0 });
    const resgateZero = r.resgate.gasto === 0;
    const igual = J(r.pedido) === J(z.pedido) && J(r.saida.pauta) === J(z.saida.pauta);
    t(`${c.nome}, sem resgate em ${d >= 0 ? "+" : ""}${d} do teto: resgate zero, pedido igual ao do orçamento zero (${r.tam})`, resgateZero && igual, J(r.resgate));
    if (d > 0) t(`${c.nome}, já acima sem resgate: a sentinela avisa uma vez, na montagem que fica`, r.chamadas.filter((x) => x === "calou:o pedido passou do teto").length === 1, r.chamadas.filter((x) => x.startsWith("calou")).join());
    else t(`${c.nome}, cabe à justa: ${r.tam} ≤ ${TETO}`, r.tam <= TETO);
  }
}

sec("6. As portas e a sorte: as voltas são uma só para quem está fora");
for (const c of CENAS) {
  const delta = c.cheio.tam - c.zero.tam;
  const pad = TETO - c.zero.tam - Math.floor(delta / 2);
  if (pad < 0) continue;
  const r = oTurno(c.onde, c.luta, pad);
  /* a mesma montagem, numa volta só, com o orçamento com que a volta que ficou cortou */
  const s = oTurno(c.onde, c.luta, pad, { historia: r.resgate.orcamento });
  t(`${c.nome}: ${r.resgate.voltas} voltas — as portas recebem o que uma volta só com o orçamento ${r.resgate.orcamento} daria (${r.chamadas.length} chamadas)`,
    r.resgate.voltas >= 2 && J(r.chamadas) === J(s.chamadas) && J(r.pedido) === J(s.pedido), `${r.chamadas.length} × ${s.chamadas.length}`);
  t(`${c.nome}: a sorte de fora anda como numa volta só`, r.depois === s.depois);
}

sec("7. A lei não muda: toda linha da pauta do orçamento zero está na pauta que foi");
for (const c of CENAS) {
  const delta = c.cheio.tam - c.zero.tam;
  const pad = TETO - c.zero.tam - Math.floor(delta / 2);
  if (pad < 0) continue;
  const r = oTurno(c.onde, c.luta, pad);
  const z = oTurno(c.onde, c.luta, pad, { historia: 0 });
  const linhas = String(z.saida.pauta).split("\n").slice(1).map((l) => l.replace(/^[A-ZÀ-Ú ÇÃÉÍÓÚÊÔ]{0,9}\s+/, "").trim()).filter(Boolean);
  t(`${c.nome}: as ${linhas.length} linhas da lei estão todas na pauta com o resgate encolhido`, linhas.every((l) => String(r.saida.pauta).includes(l)), linhas.find((l) => !String(r.saida.pauta).includes(l)));
}

console.info = _info;
console.log(`\n${ok} ok, ${mal} falhas`);
process.exit(mal ? 1 : 0);
