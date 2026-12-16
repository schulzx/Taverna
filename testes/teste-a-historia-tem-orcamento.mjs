/* teste-a-historia-tem-orcamento.mjs (15/12/2026, Pacote AQ, etapa B — «a pauta que cabe»)

   A pauta de um turno corta em duas fases (pauta.js#oCorteDaPauta): a LEI, no TETO_DA_PAUTA de sempre, e o RESGATE
   das linhas de história (pauta.js#A_HISTORIA_RESGATADA) que a lei cortou, num orçamento à parte. Esta suíte prova a
   classe pelos pares que separam os dois lados:
     · linha de história cortada pela lei × não cortada (a cortada é resgatada; a que entrou não muda nem gasta);
     · orçamento que cabe × que não cabe (a linha maior que o que sobra fica de fora; a seguinte, menor, pode entrar);
     · veto (ou qualquer linha que não é de história) cortado na fase 1 NÃO é resgatado;
     · com o orçamento em zero, o corte é o de antes, linha a linha — e com qualquer orçamento a parte da lei é a
       mesma do orçamento em zero (a história não toma lugar da lei, nem a lei da história);
   e, sobre os 287 casos da prova da pauta, a mesma igualdade da lei e os limites (lei ≤ teto, resgate ≤ orçamento). */
import { oCorteDaPauta, textoDaPauta, garantirPauta, TETO_DA_PAUTA, CUSTO_POR_LINHA, SECOES, A_HISTORIA_RESGATADA } from "../src/pauta.js";
import { aPautaDoTurno } from "../src/motor/pauta-do-turno.js";
import { semearACasa } from "../src/semente.js";

let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : JSON.stringify(info)) : "")); } };
const sec = (s) => console.log("\n" + s);
const _info = console.info; console.info = () => {};

const N = A_HISTORIA_RESGATADA.orcamento;
const dentro = (c, secao) => c.cand.filter((x) => x.secao === secao && x.dentro);
const daLei = (c) => c.cand.filter((x) => x.dentro && !x.resgatada).map((x) => x.secao + "|" + x.i).sort().join(";");
/* o corte de antes do pacote, reescrito aqui à letra (o laço de uma fase só): a régua da igualdade */
function oCorteDeAntes(p, { teto = TETO_DA_PAUTA, turno = 0 } = {}) {
  const c = oCorteDaPauta(p, { teto, turno, historia: 0 });
  let gasto = c.cabeca.length;
  const out = new Set();
  for (const x of [...c.cand].sort((a, b) => a.prio - b.prio)) { const custo = x.texto.length + 14; if (gasto + custo > teto) continue; out.add(x.secao + "|" + x.i); gasto += custo; }
  return [...out].sort().join(";");
}
/* uma pauta que a lei enche: o lugar, vetos do tamanho pedido, e a história */
/* vetos que deixam à lei só `sobra` caracteres de folga (o último veto acerta a conta) */
const vetosQueEnchem = (sobra = 10, turno = 0) => {
  const base = ["a".repeat(500), "b".repeat(500)];
  const g = oCorteDaPauta(garantirPauta({ onde: ["na Forja Velha, dentro de Vau Alto"], naoPode: base }), { turno, historia: 0 }).gasto;
  return [...base, "c".repeat(Math.max(1, TETO_DA_PAUTA - g - sobra - CUSTO_POR_LINHA))];
};
const cheia = (vetos, hist = {}) => garantirPauta({
  onde: ["na Forja Velha, dentro de Vau Alto"],
  naoPode: vetos,
  ...hist,
});

sec("1. A tabela");
t("A_HISTORIA_RESGATADA é congelada, com as secções e o orçamento", Object.isFrozen(A_HISTORIA_RESGATADA) && Object.isFrozen(A_HISTORIA_RESGATADA.secoes) && Number.isFinite(N));
t("o orçamento é positivo e não passa de 700 (o teto que quem rege deu)", N > 0 && N <= 700, N);
t("as secções resgatáveis existem em SECOES e são as da história (rumo, fecho, coração)", ["rumo", "fecho", "coracao"].every((id) => A_HISTORIA_RESGATADA.secoes.includes(id)) && A_HISTORIA_RESGATADA.secoes.every((id) => SECOES.some((s) => s.id === id)));
t("nenhuma secção de veto é resgatável", !A_HISTORIA_RESGATADA.secoes.some((id) => { const s = SECOES.find((x) => x.id === id); return /NÃO PODE/.test(s.rotulo) || id === "fato" || id === "mao"; }));

sec("2. Cortada pela lei × não cortada");
{
  const rumo = "reaja primeiro ao que eu fiz, na cara de quem está, e só depois uma ponte para o passo";
  const fecho = "termine numa pergunta de alguém em cena";
  /* a lei enche: os vetos somam mais que o teto */
  const p = cheia(vetosQueEnchem(10, 5), { rumo: [rumo], fecho: [fecho] });
  const c = oCorteDaPauta(p, { turno: 5 });
  const c0 = oCorteDaPauta(p, { turno: 5, historia: 0 });
  t("sem orçamento o rumo e o fecho ficam de fora (a lei encheu)", dentro(c0, "rumo").length === 0 && dentro(c0, "fecho").length === 0);
  t("com o orçamento, o rumo cortado pela lei é resgatado", dentro(c, "rumo").length === 1 && dentro(c, "rumo")[0].resgatada === true);
  t("o fecho cortado pela lei é resgatado", dentro(c, "fecho").length === 1 && dentro(c, "fecho")[0].resgatada);
  t("o resgate gasta o custo de sempre por linha", c.resgate === rumo.length + fecho.length + 2 * CUSTO_POR_LINHA);
  const tx = textoDaPauta(p, { turno: 5 });
  t("as linhas resgatadas vão ao texto, no lugar da secção delas (O RUMO antes de O FECHO, depois do NÃO PODE)", tx.includes(rumo) && tx.includes(fecho) && tx.indexOf("O RUMO") < tx.indexOf("O FECHO") && tx.indexOf("NÃO PODE") < tx.indexOf("O RUMO"));
  t("o texto passa do TETO_DA_PAUTA só pelo resgate", tx.length <= TETO_DA_PAUTA + c.resgate && tx.length > TETO_DA_PAUTA - 400);

  const q = cheia(["a".repeat(200)], { rumo: [rumo], fecho: [fecho] });
  const d = oCorteDaPauta(q, { turno: 5 });
  t("com folga na lei, o rumo entra pela lei e não é resgatado", dentro(d, "rumo").length === 1 && !dentro(d, "rumo")[0].resgatada);
  t("e o resgate não gasta nada", d.resgate === 0);
  t("o texto com folga é o mesmo com orçamento e sem ele", textoDaPauta(q, { turno: 5 }) === textoDaPauta(q, { turno: 5, historia: 0 }));
}

sec("3. Orçamento que cabe × que não cabe");
{
  const grande = "g".repeat(300);
  const pequeno = "termine numa pergunta";
  const p = cheia(vetosQueEnchem(10), { rumo: [grande], fecho: [pequeno] });
  const justo = grande.length + CUSTO_POR_LINHA;
  t("orçamento exato do rumo: o rumo entra", dentro(oCorteDaPauta(p, { historia: justo }), "rumo").length === 1);
  t("um caractere a menos: o rumo fica de fora", dentro(oCorteDaPauta(p, { historia: justo - 1 }), "rumo").length === 0);
  t("…e o fecho, menor e de prio seguinte, ainda entra no que sobra", dentro(oCorteDaPauta(p, { historia: justo - 1 }), "fecho").length === 1);
  t("orçamento para os dois: os dois entram", (() => { const c = oCorteDaPauta(p, { historia: justo + pequeno.length + CUSTO_POR_LINHA }); return dentro(c, "rumo").length === 1 && dentro(c, "fecho").length === 1; })());
  t("o resgate vai por ordem de prio: com orçamento só para uma, é o rumo (2,42) e não o coração (2,46)", (() => {
    const r = cheia(vetosQueEnchem(10), { rumo: ["r".repeat(50)], coracao: ["k".repeat(50)] });
    const c = oCorteDaPauta(r, { historia: 64 + 10 });
    return dentro(c, "rumo").length === 1 && dentro(c, "coracao").length === 0;
  })());
  t("o resgate nunca passa do orçamento", [0, 1, 50, 120, 300, 700].every((h) => oCorteDaPauta(p, { historia: h }).resgate <= h));
  t("orçamento negativo ou lixo vale zero", oCorteDaPauta(p, { historia: -5 }).resgate === 0 && oCorteDaPauta(p, { historia: "x" }).resgate === 0);
}

sec("4. O veto cortado pela lei NÃO é resgatado");
{
  const p = cheia([...vetosQueEnchem(10), "veto que a lei cortou"], { rumo: ["reaja primeiro"] });
  const c = oCorteDaPauta(p, { historia: 700 });
  const veto = c.cand.find((x) => x.texto === "veto que a lei cortou");
  t("o veto que não coube continua fora com orçamento de sobra", veto && !veto.dentro && !veto.resgatada);
  t("o rumo, sim, é resgatado", dentro(c, "rumo").length === 1 && dentro(c, "rumo")[0].resgatada);
  t("nenhuma linha resgatada é de secção fora da tabela", c.cand.every((x) => !x.resgatada || A_HISTORIA_RESGATADA.secoes.includes(x.secao)));
  const q = garantirPauta({ onde: ["o lugar"], naoPode: ["a".repeat(700), "b".repeat(600)], economia: ["e".repeat(120)], antes: ["f".repeat(90)], quemE: ["q".repeat(80)] });
  t("sem história na pauta, o orçamento não põe nada (a economia, o antes e o QUEM É cortados ficam fora)", oCorteDaPauta(q, { historia: 700 }).resgate === 0 && textoDaPauta(q, { historia: 700 }) === textoDaPauta(q, { historia: 0 }));
}

sec("5. A lei é a de antes, com o orçamento em zero e com qualquer orçamento");
{
  const pautas = [];
  for (let k = 0; k < 24; k++) {
    const v = Array.from({ length: 2 + (k % 4) }, (_, j) => String.fromCharCode(97 + j).repeat(120 + 37 * ((k + j) % 7)));
    pautas.push(cheia(v, { rumo: ["r".repeat(60 + 5 * k)], fecho: k % 3 ? ["f".repeat(40 + k)] : [], coracao: k % 2 ? ["c".repeat(90 + 3 * k), "c2".repeat(30)] : [], economia: ["e".repeat(100)], quemE: ["q".repeat(70)] }));
  }
  t("24 pautas inventadas: com orçamento zero, o corte é o laço de antes, linha a linha", pautas.every((p, k) => daLei(oCorteDaPauta(p, { turno: k, historia: 0 })) === oCorteDeAntes(p, { turno: k })));
  t("…e com o orçamento da tabela, a parte da lei é a mesma do orçamento zero", pautas.every((p, k) => daLei(oCorteDaPauta(p, { turno: k })) === daLei(oCorteDaPauta(p, { turno: k, historia: 0 }))));
  t("…e o gasto da lei é o mesmo e não passa do teto", pautas.every((p, k) => { const a = oCorteDaPauta(p, { turno: k }), b = oCorteDaPauta(p, { turno: k, historia: 0 }); return a.gasto === b.gasto && a.gasto <= TETO_DA_PAUTA; }));
  t("…e o resgate entra em alguma delas (a medida morde)", pautas.some((p, k) => oCorteDaPauta(p, { turno: k }).resgate > 0));
}

sec("6. Os 287 casos da prova da pauta");
{
  const { casosDaPauta } = await import("./pauta-bloco.mjs");
  const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const ps = [];
  for (const k of casosDaPauta()) {
    semearACasa("pauta|" + k.i);
    let p = null;
    try { p = aPautaDoTurno({ ...copia(k.estado), render: copia(k.render) }, { frase: k.frase }, { calou: () => {}, aplicar: () => {}, pushMsgs: () => {}, setPersonagem: () => {} }).pauta; } catch { p = null; }
    if (p) ps.push({ p, turno: (Number(k.estado && k.estado.turnoDeRegistro) || 0) + 1 });
  }
  t(`os casos montam pauta (${ps.length})`, ps.length >= 250, ps.length);
  t("em todos, com orçamento zero o corte é o laço de antes", ps.every(({ p, turno }) => daLei(oCorteDaPauta(p, { turno, historia: 0 })) === oCorteDeAntes(p, { turno })));
  t("em todos, a parte da lei com o orçamento é a mesma de sem ele", ps.every(({ p, turno }) => daLei(oCorteDaPauta(p, { turno })) === daLei(oCorteDaPauta(p, { turno, historia: 0 }))));
  t("em todos, lei ≤ teto e resgate ≤ orçamento", ps.every(({ p, turno }) => { const c = oCorteDaPauta(p, { turno }); return c.gasto <= TETO_DA_PAUTA && c.resgate <= N; }));
  t("em todos, o texto não passa do teto mais o orçamento", ps.every(({ p, turno }) => textoDaPauta(p, { turno }).length <= TETO_DA_PAUTA + N));
  const comResgate = ps.filter(({ p, turno }) => oCorteDaPauta(p, { turno }).resgate > 0).length;
  console.log(`      o resgate entra em ${comResgate} de ${ps.length} casos`);
  t("o resgate entra em alguns casos gravados (a história era cortada ali)", comResgate > 0, comResgate);
}

console.info = _info;
console.log(`\na história tem orçamento: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
