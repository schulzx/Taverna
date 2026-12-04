/* ============================================================
   O PLURAL DA TELA (15/11/2026, S6 — a tela não mostra o bastidor)

   Na sessão de 15/11 a tela disse «3 Rato Gigantes caíram» e «faltam 1
   avanco». Os dois saíam de um «+ s» e de um «=== 1 ?» espalhados pelo
   código, e cada sítio errava à sua maneira: o nome composto levava o «s»
   na última palavra, a contagem de um não concordava, e um deles nem tinha
   a cedilha. A regra mora aqui, uma vez, e quem escreve uma contagem na
   tela chama-a.

     pluralDoNome("Rato Gigante")     → "Ratos Gigantes"
     pluralDoNome("Lobo da Neve")     → "Lobos da Neve"   (a preposição para)
     pluralDoNome("Homem-Lagarto")    → "Homens-Lagarto"  (o hífen: só a cabeça)
     contagem(3, "Rato Gigante")      → "3 Ratos Gigantes"
     falta(1, "avanço")               → "falta 1 avanço"
     falta(3, "avanço")               → "faltam 3 avanços"

   PURO. Lixo dá "" (nunca exceção). Provado em testes/teste-plural.mjs, e o
   varredor testes/check-texto-de-tela.mjs corre-o contra as linhas de tela.
   ============================================================ */

/* ---------------- A TABELA ----------------
   `preposicoes`: depois delas o nome não varia («Lobos da Neve»).
   `invariaveis`: as palavras que não mudam no plural (terminam em -s/-x
   átono, ou são números romanos). `irregulares`: as que a regra erraria.
   `terminacoes`: [fim, troca] na ordem em que se testam — a primeira que
   casa ganha; sem nenhuma, a vogal leva «s». */
export const PLURAL_DA_TELA = Object.freeze({
  preposicoes: Object.freeze(["de", "da", "do", "das", "dos", "d'", "em", "na", "no", "nas", "nos", "e", "com", "sem", "sob", "sobre", "entre"]),
  invariaveis: Object.freeze(["lápis", "pires", "tórax", "ônix", "fênix", "ii", "iii", "iv", "vi", "vii", "viii", "ix", "xi", "xii"]),
  irregulares: Object.freeze({ mal: "males", cônsul: "cônsules", réptil: "répteis", fóssil: "fósseis", projétil: "projéteis", mão: "mãos", irmão: "irmãos", cristão: "cristãos", pão: "pães", cão: "cães", capitão: "capitães", alemão: "alemães", guardião: "guardiões" }),
  terminacoes: Object.freeze([
    ["ão", "ões"], ["al", "ais"], ["el", "éis"], ["ol", "óis"], ["ul", "uis"], ["il", "is"],
    ["m", "ns"], ["r", "res"], ["z", "zes"], ["s", "s"], ["x", "x"],
  ]),
  falta: Object.freeze({ um: "falta {n} {coisa}", varios: "faltam {n} {coisas}" }),
});
const P = PLURAL_DA_TELA;

const caixaComo = (modelo, palavra) => (modelo && modelo[0] === modelo[0].toUpperCase() && modelo[0] !== modelo[0].toLowerCase()
  ? palavra.charAt(0).toUpperCase() + palavra.slice(1) : palavra);

/* uma palavra só */
function pluralDaPalavra(w) {
  if (!w) return w;
  if (/^\d+$/.test(w)) return w;
  const k = w.toLowerCase();
  if (P.invariaveis.includes(k)) return w;
  if (P.irregulares[k]) return caixaComo(w, P.irregulares[k]);
  for (const [fim, troca] of P.terminacoes) {
    if (k.endsWith(fim)) {
      /* «-s» e «-x» ficam (o plural de «Ás» e de «Ônix» é ele mesmo) */
      if (fim === troca) return w;
      return w.slice(0, w.length - fim.length) + troca;
    }
  }
  return w + "s";
}

/* pluralDoNome(nome) → o plural de um nome (simples ou composto) */
export function pluralDoNome(nome) {
  if (typeof nome !== "string") return "";
  const n = nome.replace(/\s+/g, " ").trim();
  if (!n) return "";
  const partes = n.split(" ");
  const out = [];
  let parou = false;
  for (const p of partes) {
    if (parou || P.preposicoes.includes(p.toLowerCase())) { parou = true; out.push(p); continue; }
    /* o hífen: só a cabeça varia («Homens-Lagarto») */
    const [cabeca, ...resto] = p.split("-");
    out.push([pluralDaPalavra(cabeca), ...resto].join("-"));
  }
  return out.join(" ");
}

/* contagem(n, nome) → «1 Rato Gigante», «3 Ratos Gigantes» */
export function contagem(n, nome) {
  const q = Number(n);
  if (!Number.isFinite(q) || typeof nome !== "string" || !nome.trim()) return "";
  const k = Math.round(q);
  return `${k} ${k === 1 ? nome.trim() : pluralDoNome(nome)}`;
}

/* falta(n, coisa) → «falta 1 avanço», «faltam 3 avanços» */
/* O VERBO QUE CONCORDA COM O QUE FALTA (pacote N, 03/12, a 23.ª sessão: «faltam
   1 avanço» voltou noutro cartão). A conta já vem pronta de quem a monta — «1
   h», «◉ 3», «1 ração e 2 águas», «1.500» — e o verbo saía sempre «faltam», ou
   sempre «falta». Aqui ele sai do que vem: um número só, entre 1 e 2 (1, «1,5
   m»), é singular; dois números ou mais (a soma de coisas, «1 h 30 min») ou um
   número maior, plural; sem número, o plural só pela palavra que abre
   (`plurais`), e o resto é singular («falta pouca coisa»).
     faltaO("1 h")     → "falta 1 h"      faltaO(3)          → "faltam 3"
     faltaO("◉ 12")    → "faltam ◉ 12"    faltaO("1.500 fiéis") → "faltam 1.500 fiéis"
   O varredor (testes/teste-as-sobras-do-terceiro-passo.mjs) recusa no código a
   contagem colada a «falta»/«faltam» que não passa por aqui nem por `falta`. */
export const FALTA_QUE_CONCORDA = Object.freeze({
  um: "falta", varios: "faltam",
  /* a mesma conta vale para todo verbo de contagem (o que resta, o que sobra): [singular, plural] */
  verbos: Object.freeze({ falta: Object.freeze(["falta", "faltam"]), resta: Object.freeze(["resta", "restam"]), sobra: Object.freeze(["sobra", "sobram"]) }),
  plurais: Object.freeze(["os", "as", "uns", "umas", "dois", "duas", "tres", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "varios", "varias", "muitos", "muitas"]),
});
export function faltaO(quanto) {
  return oVerboDaConta("falta", quanto);
}
/* oVerboDaConta("resta", 1) → "resta 1"; oVerboDaConta("sobra", "3 tochas") → "sobram 3 tochas" */
export function oVerboDaConta(verbo, quanto) {
  const F = FALTA_QUE_CONCORDA;
  const V = F.verbos[verbo] || F.verbos.falta;
  const t = typeof quanto === "number" ? (Number.isFinite(quanto) ? String(quanto) : "") : (quanto == null ? "" : String(quanto)).trim();
  if (!t) return "";
  const nums = t.match(/\d[\d.]*(?:,\d+)?/g) || [];
  let um;
  if (nums.length === 1) {
    const v = Number(nums[0].replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    um = Number.isFinite(v) && v >= 1 && v < 2;
  } else if (nums.length > 1) um = false;
  else um = !F.plurais.includes(t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/\s+/)[0]);
  return `${um ? V[0] : V[1]} ${t}`;
}

export function falta(n, coisa) {
  const q = Number(n);
  if (!Number.isFinite(q) || typeof coisa !== "string" || !coisa.trim()) return "";
  const k = Math.max(0, Math.round(q));
  return k === 1
    ? P.falta.um.replace("{n}", "1").replace("{coisa}", coisa.trim())
    : P.falta.varios.replace("{n}", String(k)).replace("{coisas}", pluralDoNome(coisa.trim()));
}

/* ---------------- OS DIAS (04/12, Pacote R, a 24.ª sessão) ----------------
   «0.5 dias de estrada», «depois de 0.5 dias de marcha»: o número cru da conta
   ia à tela com ponto e no plural. A régua do português: o meio dia tem nome,
   a fração leva vírgula, e o plural só começa no dois («1,5 dia», «2 dias»).
   osDias(0.5) → "meio dia"; osDias(1) → "1 dia"; osDias(1.5) → "1,5 dia";
   osDias(2) → "2 dias". Lixo, zero e negativo → "". */
export const OS_DIAS_DA_TELA = Object.freeze({ meio: "meio dia", um: "dia", varios: "dias", pluralDesde: 2, casas: 1, virgula: "," });
export function osDias(n) {
  const q = Number(n);
  if (!Number.isFinite(q) || q <= 0) return "";
  const D = OS_DIAS_DA_TELA;
  const r = Math.round(q * 10 ** D.casas) / 10 ** D.casas;
  if (r === 0.5) return D.meio;
  if (r <= 0) return "";
  return `${String(r).replace(".", D.virgula)} ${r >= D.pluralDesde ? D.varios : D.um}`;
}
