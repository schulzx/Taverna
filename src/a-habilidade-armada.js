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

   O GOLPE QUE SAI PELA ARMA (03/12/2026, a 21.ª sessão, Pacote E). Na
   21.ª, «✓ Tiro Preciso» marcada no painel, o golpe pela grade saiu «Ataco
   Esqueleto 1», com os mesmos 70% e o PM 8→8; e pela frase a habilidade
   cobrava os 2 PM e não disparava nada (a régua de «habilidade ofensiva»
   do App não acha palavra de dano em «ataque à distância»). Duas fontes
   para o mesmo golpe: a que escreve o rótulo e a que faz a conta. A régua
   mudou-se para cá (HAB_OFENSIVA_RX), e com ela a pergunta que faltava:

     portaDaHabilidade(h) → "propria" | "arma" | "efeito" | "fora"
       "propria": a habilidade traz o seu dano (danoBase, limiar, o que o
         golpe ignora, ou palavra de dano) — o App a resolve como sempre;
       "arma": é de ATAQUE e não traz dano próprio, nem aflição, nem área
         (Tiro Preciso, Tiro do Fim, Cem Punhos…) — sai pela arma: o
         alcance é o da arma do herói e o acerto ganha o bônus da tabela
         O_GOLPE_ARMADO (por PM pago, com teto);
       "efeito": de ataque com aflição ou área, sem dano próprio — o
         efeito é o golpe (a aflição corre pela porta dela);
       "fora": não é de ataque.
     bonusDoArmado(h)        → o acerto que a habilidade soma ao golpe
     custoDoArmado(h, pers)  → o PM que se cobra (a dádiva desconta; o
                                truque de custo zero continua zero) — o
                                mesmo número que a previsão mostra.
     alcanceDoArmado(h, pers, meta) → até onde o golpe da habilidade chega:
                                o da arma (porta "arma"), ou o da forma da
                                habilidade (36 m sem forma; o que ela ignora
                                estica) — o mesmo que a grade desenha.

   Puro, determinístico, nunca lança.
   ============================================================ */
import { fichaDaHabilidade } from "./classes.js";
import { limiarDe, ignoraDoGolpe } from "./habilidades.js";
import { aflicaoDe } from "./aflicoes.js";
import { ehArea, geometriaDe } from "./grimorio.js";
import { descontoDePM } from "./dadivas.js";
import { alcanceDoHeroi } from "./golpe.js";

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

/* ---------------- O GOLPE QUE SAI PELA ARMA ---------------- */

/* A régua de «habilidade ofensiva» que morava no App (v7.4.4): palavra de
   dano no nome ou na descrição. Lida aqui, uma fonte só. */
export const HAB_OFENSIVA_RX = /dano|ataca|golpe|projetil|projétil|chama|gelo|raio|lamina|lâmina|fogo|destrui|ferir|maldic|explos|impacto|perfur|cort[ae]|drena|execut/i;

export const O_GOLPE_ARMADO = Object.freeze({
  /* o tipo de habilidade (classes.js, HAB) que pode sair pela arma */
  tipo: "ataque",
  /* +1 no acerto por PM pago, até +5: o Tiro Preciso (2 PM) soma 2, o
     Tiro do Fim (7 PM) bate no teto. É a mesma escada de 1 PM ≈ 1 ponto
     que a guarda e o absorve já pagam nesta casa. */
  bonusPorPM: 1,
  tetoDoBonus: 5,
  porque: "a 21.ª sessão: «✓ Tiro Preciso» armada, o golpe da grade saiu igual e o PM não saiu; pela frase, o PM saiu e o golpe não",
});

const objH = (h) => (obj(h) ? h : typeof h === "string" ? { nome: h } : null);
const comFicha = (h) => {
  const x = objH(h);
  if (!x) return null;
  if (x.tipo && x.descricao != null && x.custo != null) return x;
  try {
    const f = fichaDaHabilidade(String(x.nome || ""));
    return f ? { ...f, ...x, tipo: x.tipo || f.tipo, descricao: x.descricao != null ? x.descricao : f.descricao, custo: x.custo != null ? x.custo : f.custo } : x;
  } catch { return x; }
};

export function portaDaHabilidade(h) {
  try {
    const x = comFicha(h);
    if (!x) return "fora";
    const texto = `${x.nome || ""} ${x.descricao || ""}`;
    if (x.danoBase != null || limiarDe(x) || ignoraDoGolpe(x) || HAB_OFENSIVA_RX.test(texto)) return "propria";
    if ((x.tipo || tipoDe(x)) !== O_GOLPE_ARMADO.tipo) return "fora";
    if (aflicaoDe(x.nome || "", x.descricao || "") || ehArea(x)) return "efeito";
    return "arma";
  } catch { return "fora"; }
}

export function bonusDoArmado(h) {
  try {
    if (portaDaHabilidade(h) !== "arma") return 0;
    const x = comFicha(h);
    const pm = Math.max(0, Number(x && x.custo) || 0);
    return Math.min(O_GOLPE_ARMADO.tetoDoBonus, pm * O_GOLPE_ARMADO.bonusPorPM);
  } catch { return 0; }
}

export function custoDoArmado(h, pers) {
  try {
    const x = objH(h);
    const cheio = Math.max(0, Number(x && x.custo) || 0);
    if (cheio <= 0) return 0;
    let desconto = 0;
    try { desconto = Number(descontoDePM(pers || {})) || 0; } catch { desconto = 0; }
    return Math.max(0, cheio - desconto);
  } catch { return 0; }
}

/* `meta`: a metamagia que estica a próxima magia (o App a consome e passa a
   conta, alcanceComMetamagia); sem ela, o alcance como está. */
export function alcanceDoArmado(h, pers, meta) {
  try {
    if (portaDaHabilidade(h) === "arma") return alcanceDoHeroi(pers);
    const x = comFicha(h) || {};
    const estica = typeof meta === "function" ? meta : (m) => m;
    const daForma = Math.max(1.5, Number((geometriaDe(x) || {}).alcance) || 36);
    const ig = ignoraDoGolpe(x);
    return Math.max(Number(estica(daForma)) || daForma, (ig && ig.alcanceM) || 0);
  } catch { return alcanceDoHeroi(pers); }
}
