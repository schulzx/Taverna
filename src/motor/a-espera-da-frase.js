/* ============================================================
   A ESPERA DA FRASE (04/11/2026, a 2.ª leva da proposta) — src/motor/a-espera-da-frase.js

   «Espero pela Inez até ela chegar» (14.ª, 8h → 8h) e «fico à espera dele
   até às onze» (17.ª T10, 9h40 → 9h50) não passavam o tempo: esperar não
   tinha porta, e o único caminho era o botão do relógio, escondido. A frase
   de esperar passa a ser lida aqui, e o App propõe-a (a-proposta-da-frase.js):
   «Esperar até as onze · 1 h 20» → o botão → o mesmo `passarTempo` do relógio.

     aEsperaDaFrase(frase, { minuto }) → null | { minutos, ate?, depois? } | { opcoes: [min…], depois? }
       depois: as outras ações da frase («e sigo Hilda»), que ficam para depois (S5, 04/12);
       linhas: o que o cartão de esperar diz delas, antes do clique
     oOutroPedidoDaEspera(depois) → { linhas, vetos } — a tela e a pauta do que ficou por fazer
       minuto: o minuto do dia agora (0–1439)
       ate:    o minuto do dia do fim, quando a frase diz uma hora
       opcoes: a frase espera sem dizer quanto («até ele chegar») — o
               jogador escolhe; quanto alguém demora não se sabe esperando

   Puro, sem React. Provado em `testes/teste-a-espera-da-frase.mjs`.
   ============================================================ */
import { asAcoesDaFrase } from "../o-ouvido.js";
import { A_PORTA_DO_LUGAR } from "./a-porta-do-lugar.js";
import { PALAVRA_DA_HORA } from "../mesa-do-mestre.js";

const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const A_ESPERA_DA_FRASE = Object.freeze({
  /* o verbo de esperar, na primeira pessoa (o «ele espera» da prosa não é meu) */
  verbo: /\b(espero|esperamos|aguardo|aguardamos|fico (a |à |a )?esper(a|ar|ando)|ficamos (a )?esper(a|ar|ando)|fico de tocaia|deixo (o tempo )?passar|deixamos (o tempo )?passar|faco hora|mato (o )?tempo)\b/,
  /* o que não é esperar: a negação, e o «espero que» do desejo */
  /* S19 (12/11, defeito 3): «Enquanto espero, estudo a cara dela» deu o chip
     «Esperar» — o «enquanto» faz da espera o pano de fundo, e o que se faz
     é o resto da frase (ali, ler a Margarida) */
  naoE: /\b(nao (espero|aguardo|fico)|espero que|esperamos que|espero bem|sem esperar|enquanto (eu )?(espero|esperamos|aguardo|aguardamos)|enquanto (fico|ficamos) (a |à )?esper(a|ar|ando))\b/,
  /* as horas ditas por extenso */
  horas: Object.freeze({ uma: 1, duas: 2, "tres": 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12 }),
  /* os minutos por extenso, para as durações */
  numeros: Object.freeze({ um: 1, uma: 1, dois: 2, duas: 2, "tres": 3, quatro: 4, cinco: 5, seis: 6, dez: 10, quinze: 15, vinte: 20, trinta: 30, quarenta: 40 }),
  /* os marcos do dia, em minutos. 04/12 (Pacote X, a 25.ª, T-miúdo 8): «Espero o anoitecer» às 19:50, com a
     vela da mesa a dizer «Tarde», deu «Esperar até as seis da tarde · 22 h» — o marco era 18h e a tela diz
     Tarde até as 20h. O marco que é o começo de um período sai da MESMA tabela que dá o nome do período à
     vela (mesa-do-mestre.js#PALAVRA_DA_HORA, `inicio`: a `palavra` cujo `de` abre o marco): enquanto a tela
     diz Tarde, o anoitecer ainda vem hoje. O meio-dia e a meia-noite são horas, e não períodos (`min`). */
  marcos: Object.freeze([
    { rx: /\b(o )?(amanhecer|nascer do sol|raiar do dia|de manha cedo|de manha|a manha)\b/, inicio: "Dia" },
    { rx: /\b(o )?meio[- ]dia\b/, min: 720 },
    { rx: /\b(o )?(entardecer|por do sol)\b/, inicio: "Tarde" },
    { rx: /\b(o )?(fim da tarde|anoitecer|cair da noite)\b/, inicio: "Noite" },
    { rx: /\ba meia[- ]noite\b|\bmeia[- ]noite\b/, min: 0 },
    { rx: /\b(a )?noite\b/, inicio: "Noite" },
  ]),
  /* a parte do dia que desambigua «as sete» */
  tarde: /\b(da tarde|da noite|de noite|a noite)\b/,
  manha: /\b(da manha|de manha|da madrugada)\b/,
  /* quando a frase não diz quanto: as escolhas, em minutos */
  opcoes: Object.freeze([60, 120, 240]),
  /* nunca mais de um dia por frase */
  teto: 1440,
  /* 04/12 (Pacote S, S5, a 24.ª): «espero a noite» — o marco dito como o objeto da espera (logo depois do verbo,
     com o artigo ou a preposição de quem espera POR alguma coisa) é o fim da espera, como «até a noite». O que
     pode vir entre o verbo e o marco; o marco é um dos de `marcos` acima, lido só ali */
  objeto: /^\s*(?:(?:pela|pelo|por|a|o|ate|as|que|cair|chegar)\s+)*/,
});

/* O OUTRO PEDIDO DA FRASE DE ESPERA (04/12, Pacote S, S5, a 24.ª, T5). «Espero a noite cair e sigo Hilda quando ela
   sair pela janela»: o cartão de esperar abriu, e o «sigo Hilda» sumiu calado. As ações da frase são as do ouvido
   (o-ouvido.js#asAcoesDaFrase, o corte das orações pelo verbo); a que não é a espera fica para depois — a linha e o
   veto são os da frase de dois pedidos da porta do lugar (a-porta-do-lugar.js, O OUTRO PEDIDO), a mesma forma.
     oOutroPedidoDaEspera(depois) → { linhas, vetos } */
export function oOutroPedidoDaEspera(depois) {
  try {
    const F = A_PORTA_DO_LUGAR.outroPedido;
    const ts = (Array.isArray(depois) ? depois : []).map((x) => str(x).replace(/\s+/g, " ").trim().replace(/[.!?;,\s]+$/, "")).filter(Boolean);
    return { linhas: ts.map((x) => F.linha.replace("{X}", x)), vetos: ts.map((x) => F.veto.replace("{X}", x)) };
  } catch { return { linhas: [], vetos: [] }; }
}
/* as outras ações da frase (os trechos como o jogador os escreveu), sem a da espera */
function asOutrasAcoes(frase) {
  const E = A_ESPERA_DA_FRASE;
  const acoes = asAcoesDaFrase(frase);
  if (acoes.length < 2) return [];
  const i = acoes.findIndex((a) => E.verbo.test(sem(a)));
  return i < 0 ? [] : acoes.filter((_, k) => k !== i).map((a) => a.replace(/^(e|eu|depois|antes|entao|então)\s+/i, "").trim()).filter(Boolean);
}
/* o marco dito logo depois do verbo de esperar («espero a noite», «aguardo pelo amanhecer»), no minuto do dia, ou null */
function oMarcoEsperado(t) {
  const E = A_ESPERA_DA_FRASE;
  const m = t.match(E.verbo);
  if (!m) return null;
  const resto = t.slice(m.index + m[0].length).replace(E.objeto, "");
  /* «espero de manhã» é QUANDO se espera, e não até quando */
  if (/^de\s/.test(resto)) return null;
  for (const k of E.marcos) { const r = resto.match(k.rx); if (r && r.index === 0) return oMinutoDoMarco(k); }
  return null;
}

/* o minuto do dia de um marco: a hora fixa (`min`) ou o começo do período da vela (`inicio`, PALAVRA_DA_HORA) */
export function oMinutoDoMarco(k) {
  if (!k) return null;
  if (Number.isFinite(k.min)) return k.min;
  const p = PALAVRA_DA_HORA.find((x) => x.palavra === k.inicio);
  return p ? (Number(p.de) * 60) % 1440 : null;
}

const numero = (w) => { const n = Number(w); if (Number.isFinite(n)) return n; return A_ESPERA_DA_FRASE.numeros[w] ?? A_ESPERA_DA_FRASE.horas[w] ?? null; };

/* a hora do «até às onze», no minuto do dia, ou null */
function aHoraDoAte(t) {
  const E = A_ESPERA_DA_FRASE;
  const m = t.match(/\bate (as |a |o )?(\d{1,2})(?:[:h](\d{2})|h| horas?)?\b/) || t.match(/\bate (as |a )?(uma|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)( horas?)?\b/);
  if (m) {
    let h = numero(m[2]);
    if (h == null || h > 23) return null;
    const mm = Number(m[3]) || 0;
    if (h < 12 && E.tarde.test(t)) h += 12;
    return { h, mm, ambigua: h <= 12 && !E.tarde.test(t) && !E.manha.test(t) && !/\d{1,2}[:h]/.test(m[0]) };
  }
  for (const k of E.marcos) if (/\bate\b/.test(t) && k.rx.test(t.slice(t.indexOf("ate")))) { const mk = oMinutoDoMarco(k); if (mk !== null) return { h: Math.floor(mk / 60), mm: mk % 60, ambigua: false }; }
  return null;
}

export function aEsperaDaFrase(frase, ctx) {
  const t = sem(frase).replace(/[«»"“”]/g, " ");
  const E = A_ESPERA_DA_FRASE;
  if (!t.trim() || t.trimStart().startsWith("[") || !E.verbo.test(t) || E.naoE.test(t)) return null;
  /* 04/12 (Pacote S, S5): o outro pedido da frase vai junto, para o cartão e a tela dizerem que fica para depois */
  let depois = [];
  try { depois = asOutrasAcoes(str(frase)); } catch { depois = []; }
  const r = aEsperaDoTrecho(t, ctx);
  return r && depois.length ? { ...r, depois, linhas: oOutroPedidoDaEspera(depois).linhas } : r;
}
function aEsperaDoTrecho(t, ctx) {
  const E = A_ESPERA_DA_FRASE;
  const agora = ((Math.floor(Number(ctx && ctx.minuto) || 0) % 1440) + 1440) % 1440;
  /* a duração dita: «uma hora», «duas horas», «meia hora», «30 minutos» */
  const dh = t.match(/\b(\d+|uma|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze) horas?\b/);
  const dm = t.match(/\b(\d+|dez|quinze|vinte|trinta|quarenta) minutos?\b/);
  const meia = /\bmeia hora\b/.test(t);
  const ate = aHoraDoAte(t);
  if (ate) {
    const vem = (a) => { const f = a - agora; return f <= 0 ? f + 1440 : f; };
    let alvo = ate.h * 60 + ate.mm;
    /* «as sete» sem manhã nem tarde: a primeira das duas que ainda vem */
    if (ate.ambigua && ate.h < 12 && vem(alvo + 720) < vem(alvo)) alvo += 720;
    const falta = vem(alvo);
    if (falta > E.teto) return null;
    return { minutos: falta, ate: alvo % 1440 };
  }
  /* 04/12 (Pacote S, S5): «espero a noite» — o marco é o fim da espera, com o tempo que custa à vista no cartão */
  if (!dh && !dm && !meia) {
    const mk = oMarcoEsperado(t);
    if (mk !== null) { const f0 = mk - agora; const falta = f0 <= 0 ? f0 + 1440 : f0; if (falta <= E.teto) return { minutos: falta, ate: mk % 1440 }; }
  }
  if (meia) return { minutos: 30 };
  if (dh && !/\bate\b/.test(t.slice(0, dh.index))) { const n = numero(dh[1]); if (n && n * 60 <= E.teto) return { minutos: n * 60 }; }
  if (dm) { const n = numero(dm[1]); if (n) return { minutos: Math.min(E.teto, n) }; }
  return { opcoes: [...E.opcoes] };
}
