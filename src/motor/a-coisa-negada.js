/* ============================================================
   A COISA NEGADA (03/12/2026, Pacote F do lote da 21.ª sessão)
   src/motor/a-coisa-negada.js

   A 21.ª sessão (A-T4): «Fechado. Pago os dez pelo tônico.» — o sistema
   negou a compra («🤝 Ninguém aqui cede isso: nada muda de mão»), a ficha
   ficou certa (15 moedas, sem tônico), e a prosa entregou o vidro. Pior: o
   Narrador citou o tônico por mais quatro turnos («o tônico recém-comprado
   pesa no bolso», A-T7; «a esquerda, o vidro do tônico», A-T8). O fato
   «nada mudou de mão» vivia só na pauta daquele turno; nos seguintes, a
   memória do Narrador era a prosa dele, e nenhum veto dizia que a coisa
   não era minha. Os turnos de clique (Seguir) nem passam pelo conferente.

   A CLASSE: o que o sistema negou neste turno continua a não ser meu nos
   turnos seguintes, e ninguém o diz.

   O ÓRGÃO: um livro curto (o do balanço e o do Juiz têm a mesma forma de
   vida) — a coisa que a troca negou entra com o turno; enquanto a ficha não
   a tiver e a vida não acabar, ela vai em NÃO PODE na pauta de um turno
   (frase ou clique) e é «sem folga» para o conferente (a memória do
   inventado corta «você guarda o vidro»). Quando a coisa entra na ficha
   (comprou de verdade), o veto cai no mesmo turno.

   Puro, determinístico, sem React; nada que entra é mutado; lixo dá o
   vazio. O livro é só de sessão (um ref): nunca vai ao save.
   Provado em testes/teste-a-troca-e-a-voz.mjs.
   ============================================================ */

export const A_COISA_NEGADA = Object.freeze({
  /* quantos turnos o veto vive depois do turno da negação, e quantas coisas o livro guarda */
  vida: 4,
  guardados: 4,
  /* o corte do nome da coisa na linha (o pior caso da linha: ~110 caracteres) */
  nome: 40,
  /* a linha de NÃO PODE, na primeira pessoa como o resto da pauta */
  veto: "pôr {Coisa} comigo, no bolso ou na mão: não a comprei, e não é minha",
  /* as negadas que não dizem que algo deixou de vir a mim (o «você não tem isso» é outro veto) */
  semCoisa: Object.freeze(["nao_tem", "emUso", "naoLeva", "desiste", "semTroco"]),
});

const A = A_COISA_NEGADA;
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const obj = (x) => (x != null && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const sem = (x) => str(x).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const curto = (x) => str(x).replace(/\s*\(.*\)\s*$/, "").trim().slice(0, A.nome);
const inteiro = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : null; };
const mesma = (a, b) => { const x = sem(curto(a)), y = sem(curto(b)); return !!x && !!y && (x === y || x.replace(/s$/, "") === y.replace(/s$/, "")); };

/* ============================================================
   aCoisaNegadaNoLivro(livro, veredito, turno) → livro novo
   veredito: o da troca do turno (oVereditoDaTroca / a ponte do ouvido):
   só o NEGADO com `coisa` entra. O mesmo nome renova a entrada.
   ============================================================ */
export function aCoisaNegadaNoLivro(livro, veredito, turno) {
  try {
    const base = arr(livro).filter((x) => obj(x) && str(x.coisa).trim());
    const v = obj(veredito);
    const t = inteiro(turno);
    if (!v || v.estado !== "negada" || A.semCoisa.includes(str(v.motivo)) || t == null) return base;
    const coisa = curto(v.coisa);
    if (!coisa) return base;
    const resto = base.filter((x) => !mesma(x.coisa, coisa));
    return [...resto, Object.freeze({ coisa, turno: t, ate: t + A.vida })].slice(-A.guardados);
  } catch { return arr(livro); }
}

/* ============================================================
   oQueAindaNaoEMeu(livro, turno, posses) → { naoPode: [linha], coisas: [nome] }
   As entradas nascidas antes deste turno, dentro da vida, cuja coisa a ficha
   (posses: nomes ou { nome }) ainda não tem.
   ============================================================ */
export function oQueAindaNaoEMeu(livro, turno, posses) {
  const vazio = Object.freeze({ naoPode: Object.freeze([]), coisas: Object.freeze([]) });
  try {
    const t = inteiro(turno);
    if (t == null) return vazio;
    const tenho = arr(posses).map((p) => (obj(p) ? str(p.nome) : str(p))).filter(Boolean);
    const vivas = arr(livro).filter((x) => obj(x) && str(x.coisa).trim() && inteiro(x.turno) != null && t > x.turno && t <= (inteiro(x.ate) == null ? x.turno + A.vida : x.ate))
      .filter((x) => !tenho.some((n) => mesma(n, x.coisa)));
    if (!vivas.length) return vazio;
    return Object.freeze({
      naoPode: Object.freeze(vivas.map((x) => A.veto.replace("{Coisa}", x.coisa))),
      coisas: Object.freeze(vivas.map((x) => x.coisa)),
    });
  } catch { return vazio; }
}
