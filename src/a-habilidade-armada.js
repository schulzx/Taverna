/* ============================================================
   A HABILIDADE ARMADA MORRE COM A LUTA (01/12/2026, a 20.ª sessão
   jogada) — src/a-habilidade-armada.js

   Na 20.ª sessão, a habilidade marcada no tabuleiro («✓ Tiro Preciso»)
   continuou armada depois de a luta acabar: a fala seguinte saiu
   «Tiro Preciso — Devolver o livro…» e gastou 2 PM fora de combate. Na
   19.ª, «Rajada Instintiva — Seguro a ação e observo». A seleção do painel
   (habsSel, no App) não sabia que a luta tinha acabado, e o turno que
   «usa as habilidades armadas» as cobrava em qualquer frase.

   A CLASSE: o que se arma para um golpe não sobrevive ao fim da luta, nem
   é cobrado numa ação que não é o golpe. Pelo TIPO da habilidade (o HAB de
   classes.js; a magia pelo grimório), nunca pelo nome:

     oQueValeArmado(habs, { emCombate }) → { valem, esperam }
       Na luta, tudo o que está armado vale. Fora dela, o que é só de luta
       (O_QUE_SE_ARMA_PARA_A_LUTA.soNaLuta: o ataque, a defesa) espera — não
       entra no turno nem é cobrado —, e o resto (a utilidade, o suporte)
       vale como sempre valeu.
     oQueSobraDoFimDaLuta(habs) → habs
       A luta acabou: o que é só de luta sai da seleção; o resto fica.

   Puro, determinístico, nunca lança.
   ============================================================ */
import { fichaDaHabilidade } from "./classes.js";

export const O_QUE_SE_ARMA_PARA_A_LUTA = Object.freeze({
  /* os tipos de habilidade (classes.js, HAB) que só existem dentro de uma luta */
  soNaLuta: Object.freeze(["ataque", "defesa"]),
  porque: "a 20.ª sessão: a habilidade marcada para o golpe ficou armada depois da luta e foi cobrada numa fala",
});

const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);

function tipoDe(h) {
  try {
    if (obj(h) && typeof h.tipo === "string" && h.tipo) return h.tipo;
    const nome = typeof h === "string" ? h : obj(h) ? String(h.nome || "") : "";
    if (!nome.trim()) return "";
    const f = fichaDaHabilidade(nome);
    return f && typeof f.tipo === "string" ? f.tipo : "";
  } catch { return ""; }
}
const soDaLuta = (h) => O_QUE_SE_ARMA_PARA_A_LUTA.soNaLuta.includes(tipoDe(h));

export function oQueValeArmado(habs, contexto) {
  const lista = arr(habs).filter(Boolean);
  try {
    if (obj(contexto) && contexto.emCombate) return { valem: lista, esperam: [] };
    return { valem: lista.filter((h) => !soDaLuta(h)), esperam: lista.filter(soDaLuta) };
  } catch { return { valem: [], esperam: lista }; }
}

export function oQueSobraDoFimDaLuta(habs) {
  try { return arr(habs).filter((h) => h && !soDaLuta(h)); } catch { return []; }
}
