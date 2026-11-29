/* ============================================================
   A LUTA É A CENA (Lote C2b, 29/11/2026) — src/a-luta-e-a-cena.js

   A 17.ª e a 18.ª sessões jogadas viram o mesmo defeito por quatro portas:
   a luta que o sistema abria não era a cena que a história contava.

     · S18 T33: a luta do confronto da quest na Roda dos Punhos (um «poço
       das brigas», com balcão e apostadores) abriu «na boca da caverna /
       atrás das estalagmites / no poço escuro»;
     · S18 T35: depois de POUPAR o golem, a linha do achado disse «as moedas
       sobre os olhos de um morto sem nome», e a essência, «o que sobra
       quando algo com poder morre»;
     · S18 T52: o cartão disse que o cultista «ainda não te viu» um turno
       depois de ele agarrar o pulso do herói (o herói tentou furtá-lo);
     · S17: a luta com o vilão da quest abriu em caverna em plena feira.

   A CLASSE: o que a luta usa para se situar não vinha da cena — vinha de
   um palpite. Três elos, e cada um tinha o mesmo vício:

   1. O TIPO DO LUGAR. O mundo dá a cada local um tipo (moldes.js: a
      taverna, o cais, o poço das brigas…), mas o chão da luta
      (grid.js#PLANTA_DO_LUGAR.porTipo) e o achado da etapa
      (espolios.js#sitioDe) só conheciam uns poucos, remendados sessão a
      sessão (o portal na 13.ª, a feira na 13.ª). O tipo que a tabela não
      conhecia caía num palpite: o «covil é caverna» do confronto, ou o
      primeiro `tipos` da ficha da quest (o cemitério). Mora UMA tabela
      (o-tipo-do-local.js),
      `O_TIPO_DO_LOCAL`, com TODO tipo que os moldes dão — o chão e o achado
      saem dela, e a suíte prova que nenhum tipo do mundo fica de fora (a
      catraca lê MOLDES). Tipo conhecido nunca cai no palpite.

   2. A SURPRESA. O encontro guarda `quemViu` no instante do sinal e nunca
      mais o relê — mas a cena continua: o herói fala com quem está à
      vista, mete-lhe a mão na bolsa. `oEncontroDianteDaFrase` relê o
      encontro à luz da frase do jogador: quem a frase NOMEIA num gesto que
      não é de se esconder já viu o herói. O lado do Narrador (não o pôr a
      falar com o herói enquanto «ainda não me viu») é o veto da pauta do
      encontro (encontro-na-estrada.js#PAUTA_DO_ENCONTRO.naoViu).

   3. O DESFECHO. A linha da essência dizia «morre» para quem foi poupado:
      `aLinhaDaEssencia` escolhe a frase pelo como de cada caído (a régua de
      sempre, COMO_CAIU de livro-de-factos.js).

   Puro, sem React, determinístico (nenhum sorteio). Provado em
   testes/teste-a-luta-e-a-cena.mjs.
   ============================================================ */
import { COMO_CAIU } from "./livro-de-factos.js";
/* o tipo do local (o elo 1) mora em o-tipo-do-local.js, que não importa nada:
   o grid.js lê-o no topo, e daqui o caminho voltaria ao grid (livro-de-factos) */

const sem = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);

/* ---------------- 2. A SURPRESA QUE A CENA DESFAZ ----------------
   `semSerVisto`: os gestos de quem continua escondido — espreitar,
   contornar, esperar, recuar… A frase que nomeia quem está à vista SEM um
   destes é um gesto feito à vista dele (falar, furtar, empurrar, atacar).
   `cabecaMinima`: a palavra do nome que a frase tem de dizer (a primeira
   com pelo menos isto de letras: «Golem», «Cultista», «Godfrey»). */
export const A_SURPRESA_DA_CENA = Object.freeze({
  semSerVisto: /\b(escond\w*|espreit\w*|contorn\w*|evit\w*|desvi\w*|recu\w*|fuj\w*|fug\w*|embosc\w*|observ\w*|vigi\w*|esper\w*|agach\w*|rastej\w*|furtiv\w*|silencio\w*|de longe|sem ser vist\w*|sem que (ele|ela|eles|elas) (me )?(veja|vejam|note|notem|perceba|percebam)|as escondidas|a distancia)\b/,
  particulas: Object.freeze(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "e"]),
  cabecaMinima: 4,
  porque: "quem o herói nomeia num gesto feito à vista já o viu: a cena desfaz a surpresa que o sinal deu",
});

const cabecaDoNome = (nome) => {
  const A = A_SURPRESA_DA_CENA;
  const w = sem(String(nome || "").split(",")[0]).replace(/[^a-z0-9 -]+/g, " ").split(/[\s-]+/)
    .filter((x) => x && !A.particulas.includes(x));
  return w.find((x) => x.length >= A.cabecaMinima) || "";
};

/* Os nomes de quem está do outro lado, como a cena os conhece: os da luta
   (`inimigos`) e, fora do confronto, a criatura (no confronto, a criatura é
   o rótulo — «o que desce ao anoitecer» — e não um nome que se diga). */
function nomesDoAdversario(estado) {
  const n = arr(estado.inimigos).map((x) => (obj(x) ? x.nome : x));
  if (estado.tabela !== "confronto") n.push(estado.criatura);
  return [...new Set(n.map((x) => String(x || "").trim()).filter(Boolean))];
}

/* oEncontroDianteDaFrase(estado, frase) → estado (o mesmo, se nada muda)
   O encontro na fase da escolha, com o herói ainda por ver, e a frase do
   jogador que nomeia quem está à vista num gesto que não é de se esconder:
   esse já viu o herói (`quemViu: "eles"`, `vistoPelaCena: true`). O cartão
   relê as escolhas pela régua de sempre (o espreitar e o esconder somem,
   «já te viu»), e a pauta do encontro passa a dizer «já me viu». */
export function oEncontroDianteDaFrase(estado, frase) {
  try {
    if (!obj(estado) || estado.fase !== "escolha" || estado.quemViu !== "heroi") return estado;
    const f = sem(frase);
    if (!f || f.startsWith("/")) return estado;
    if (A_SURPRESA_DA_CENA.semSerVisto.test(f)) return estado;
    const nomeia = nomesDoAdversario(estado).some((n) => {
      const c = cabecaDoNome(n);
      return !!c && new RegExp(`\\b${c}\\w{0,2}\\b`).test(f);
    });
    if (!nomeia) return estado;
    return { ...estado, quemViu: "eles", vistoPelaCena: true };
  } catch { return estado; }
}

/* ---------------- 3. O DESFECHO NA LINHA ----------------
   A essência que sobra da luta, dita pelo como dos caídos: basta um morto
   para «morre»; todos poupados (desacordado, rendido, fugido —
   COMO_CAIU.poupado) e a frase não mata ninguém. */
export const LINHA_DA_ESSENCIA = Object.freeze({
  morto: "⚗ +{n} de essência — o que sobra quando algo com poder morre.",
  poupado: "⚗ +{n} de essência — o que se desprende de algo com poder, vencido e ainda vivo.",
});

export function aLinhaDaEssencia(n, caidos) {
  const q = Math.max(0, Math.floor(Number(n) || 0));
  const lista = arr(caidos).filter(obj);
  const poupados = lista.length > 0 && lista.every((e) => COMO_CAIU.poupado.some((f) => e[f]));
  return (poupados ? LINHA_DA_ESSENCIA.poupado : LINHA_DA_ESSENCIA.morto).replace("{n}", String(q));
}
