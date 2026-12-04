/* src/recibo-da-luta.js (Fase T1-A, 4.ª fatia, 28/10/2026) — o recibo do turno e o fim da luta

   A1 · B2 (10/10): puros, e por isso já moravam FORA do componente, no topo
   do App.jsx — a suíte `teste-a1-relato` os lia de lá como texto e os corria
   por `new Function`. Mudaram-se para cá sem mudar uma linha: a prova passa
   a importá-los e a corrê-los como corre qualquer módulo (a nota da trilha
   B, assercoes-de-texto.json, `paraOficial`).

   Dois campos NOVOS nas mensagens, que a versão antiga ignora (a ordem de
   28/09 permite campo de save novo e ignorado — um commit revertido não
   deixa nada para trás que ela não saiba ler):

   · `recibo` — SÓ na resposta do Mestre: o que a FICHA mudou entre o
     envio do turno e o fim dele (`reciboDoTurno`, glifos.js). Lê a ficha,
     nunca a frase — por isso não consegue discordar da bolsa.
   · `fimDaLuta` — na ÚLTIMA mensagem marcada `naLuta` de uma luta que
     fechou: quem caiu, quantas rodadas, o recibo da luta inteira (da ficha
     na abertura à ficha no fecho) e o desfecho.

   As duas trocas são cópias: a lista nova só difere da velha na mensagem
   marcada, e a marcada é um objeto novo. Quem não acha onde escrever
   devolve a MESMA lista — e é por identidade que o App sabe que não há
   nada a redesenhar. */

import { reciboDoTurno } from "./glifos.js";
import { GRAUS } from "./juiz.js";
import { etapaAtual, textoDaEtapa } from "./missoes.js";

/* o mesmo `calou` do App: um órgão que estoura não derruba a cena */
const calou = (onde, e) => {
  try { if (import.meta.env && import.meta.env.DEV) console.warn("[" + onde + "] calou:", e); } catch { /* fora do Vite */ }
  return [];
};

export const DESFECHOS_DA_LUTA = ["vitoria", "fuga", "queda", "encerrada", "derrota"];
/* O PORQUÊ DO FEITO NO RECIBO (13/11, a 21.ª sessão, defeito 3). O feito
   dado pelo sistema (feito-do-sistema.js, motor/aplicar.js) escreve a linha
   «✧ +17 XP — uma conversa que ficou.», e a regra de glifos.js (a morada
   `recibo` da peça 14) cala-a, porque o porquê de antes era o comentário do
   juiz («um feito de verdade»), bastidor. O chip ficava só «+17 XP» — o
   jogador via o número e não o gesto que contou. A frase agora é de mundo, e
   vai com o número: o chip de XP leva-a (`porque`, e o texto «+17 XP · uma
   conversa que ficou»). O tamanho genérico do juiz (GRAUS[*].diz) continua
   bastidor e não sobe.
     `linha`: a linha do feito, com o porquê no grupo 1; `entre`: o que
     separa o número do porquê no chip; `falado`: idem, no leitor de tela */
export const O_PORQUE_NO_RECIBO = Object.freeze({
  linha: /^✧ \+\d+ XP — (.+?)\.?$/u,
  entre: " · ",
  falado: ", ",
});
const porqueDoFeito = (lista, desde) => {
  const genericos = new Set(Object.values(GRAUS).map((g) => String(g.diz || "").trim()));
  for (let i = Math.max(0, Number(desde) || 0); i < lista.length; i++) {
    const m = lista[i];
    if (!m || m.autor !== "sistema" || typeof m.texto !== "string") continue;
    const k = m.texto.trim().match(O_PORQUE_NO_RECIBO.linha);
    const p = k ? k[1].trim() : "";
    if (p && !genericos.has(p)) return p;
  }
  return "";
};
const comOPorque = (recibo, porque) => (!porque ? recibo : recibo.map((c) => (c && c.tipo === "xp" && !c.porque
  ? { ...c, porque, texto: `${c.texto}${O_PORQUE_NO_RECIBO.entre}${porque}`, falado: `${c.falado || c.texto}${O_PORQUE_NO_RECIBO.falado}${porque}` }
  : c)));
export function mensagensComRecibo(lista, { desde = 0, texto = null, recibo = [] } = {}) {
  if (!Array.isArray(lista) || !Array.isArray(recibo) || !recibo.length) return lista;
  for (let i = Math.max(0, Number(desde) || 0); i < lista.length; i++) {
    const m = lista[i];
    if (!m || m.autor !== "mestre") continue;
    if (texto != null && m.texto !== texto) continue;
    if (m.recibo) return lista;
    let r = recibo;
    try { if (recibo.some((c) => c && c.tipo === "xp")) r = comOPorque(recibo, porqueDoFeito(lista, desde)); } catch (e) { calou("o porquê do feito no recibo", e); r = recibo; }
    return lista.map((x, k) => (k === i ? { ...x, recibo: r } : x));
  }
  return lista;
}
export function mensagensComFimDaLuta(lista, fim, { desde = 0 } = {}) {
  if (!Array.isArray(lista) || !fim) return lista;
  for (let i = lista.length - 1; i >= Math.max(0, Number(desde) || 0); i--) {
    const m = lista[i];
    if (!m || m.naLuta !== true) continue;
    if (m.fimDaLuta) return lista;
    return lista.map((x, k) => (k === i ? { ...x, fimDaLuta: fim } : x));
  }
  return lista;
}
export function caidosDaLuta(c) {
  return ((c && c.inimigos) || [])
    .filter((e) => e && !e.fugiu && (e.derrotado || (Number(e.vida) || 0) <= 0))
    .map((e) => e.nome).filter(Boolean);
}
/* O desfecho que a tela e a dobra dizem. A queda do herói manda sobre
   tudo menos a vitória (quem vence e fica a 0 venceu); a fuga vem de quem
   viu o herói sair (`fugiu`). Fora da tabela, `encerrada`. */
export function desfechoDoFecho(fecho, ficha, fugiu = false) {
  let d = fugiu ? "fuga" : (fecho && fecho.desfecho) || "encerrada";
  if (!DESFECHOS_DA_LUTA.includes(d)) d = "encerrada";
  const caiu = !!(ficha && (ficha.morto || (typeof ficha.vida === "number" && ficha.vida <= 0)));
  if (caiu && d !== "vitoria") d = "queda";
  return d;
}
/* A1 · B3: A PORTA DO ACEITE — "▸ Diário — {título} · próximo: {passo}".
   O travessão é o separador que `portaDaLinhaDeSistema` (painel-relato)
   lê para achar o nome da aba; o resto é o que se decide a seguir. Sem
   preço (a soleira mostrou-o antes do clique) e sem os números da paga. */
export function portaDoAceite(m) {
  if (!m) return "";
  let e = null;
  try { e = etapaAtual(m); } catch (err) { calou("a etapa da porta do aceite", err); }
  return "▸ Diário — " + (m.titulo || "") + (e ? " · próximo: " + textoDaEtapa(e) : "");
}
export function fimDaLutaDe(fecho, depois) {
  if (!fecho) return null;
  return {
    caidos: Array.from(new Set(fecho.caidos || [])),
    rodadas: Math.max(1, Number(fecho.rodadas) || 1),
    recibo: reciboDoTurno(fecho.fichaNaAbertura, depois),
    desfecho: desfechoDoFecho(fecho, depois),
  };
}

/* ============================================================
   QUEM CAIU, E QUEM ESTÁ DE PÉ (04/12, Pacote U do lote da 21.ª, a 25.ª sessão, V2)

   Na luta da Alfândega Tortuosa quem caiu foi Wren Voz-Grave, a guarda. A prosa matou Greta, a companheira do
   herói, que estava de pé com 12 de 12: «a voz de Greta falha… o corpo dela se desfaz». No mesmo pedido a guarda
   tinha dois nomes (o papel da quest numa linha, o nome da mesa noutra), e nenhuma linha dizia quem caiu e quem
   ficou: o Narrador deduzia pela ordem da rodada («Gareth → Wren Voz-Grave → Greta»), e errou de pessoa.

   A luta que o sistema fecha diz agora as duas coisas, num fato só, pela designação da mesa: quem caiu (morto,
   rendido, sem sentidos) e quem do lado do herói está de pé, com o corpo («inteira», «ferido»). Vai ao DESFECHO
   da pauta (golpe-final.js#golpeFinalNaPauta), o mesmo lugar dos prisioneiros e do golpe final.

     oFimDaLuta({ inimigos, heroi, grupo }) → { acabou: [linha] } | null
     osCaidosNoRegisto(npcs, inimigos, dia) → npcs (o MESMO objeto quando ninguém do registo caiu morto)

   O segundo: quem morreu na luta mecânica (o golpe que derruba o último) só era riscado na base do mundo
   (matarNaBase) — o registo de gente continuava «vivo», e a Wren morta foi listada como moradora de Casa clara
   (cena.js#elencoDaCena só lê o `status`). O mesmo «Morreu no dia N» do outro caminho da morte
   (combate-do-turno.js#aMorteDoAlvo). O rendido, o poupado sem sentidos e quem fugiu não morreram.
   ============================================================ */
export const O_FIM_DA_LUTA = Object.freeze({
  linha: "na luta caiu {caidos}; de pé, vivos: {dePe}",
  semNinguemDePe: "na luta caiu {caidos}",
  como: Object.freeze({ morto: "", rendido: "rendido", desacordado: "sem sentidos" }),
  corpo: Object.freeze({ inteiro: "inteiro", ferido: "ferido", mal: "mal ferido" }),
  /* no feminino (o gênero da ficha: genero, sexo) */
  corpoDela: Object.freeze({ inteiro: "inteira", ferido: "ferida", mal: "mal ferida" }),
  /* o corpo pela fração da vida: «mal» abaixo de um terço, «ferido» abaixo do máximo */
  mal: 1 / 3,
  max: 6,
  teto: 220,
  mais: "mais {n}",
  notaDaMorte: "Morreu no dia {dia}, na luta.",
});
const nomeLimpo = (x) => String((x && typeof x === "object" ? x.nome : x) || "").trim();
const corpoDe = (p) => {
  const v = Number(p && p.vida), m = Number(p && p.vidaMax);
  if (!Number.isFinite(v) || !Number.isFinite(m) || m <= 0) return "";
  const C = /^(f|mulher|fem|ela)/i.test(String((p && (p.genero || p.sexo || p.genero_pessoa)) || "").trim()) ? O_FIM_DA_LUTA.corpoDela : O_FIM_DA_LUTA.corpo;
  return v >= m ? C.inteiro : v <= m * O_FIM_DA_LUTA.mal ? C.mal : C.ferido;
};
export function oFimDaLuta(entrada) {
  try {
    const e = entrada && typeof entrada === "object" ? entrada : {};
    const T = O_FIM_DA_LUTA;
    const caidos = (Array.isArray(e.inimigos) ? e.inimigos : [])
      .filter((x) => x && typeof x === "object" && !x.fugiu && (x.derrotado || (Number(x.vida) || 0) <= 0) && nomeLimpo(x))
      .slice(0, T.max)
      .map((x) => { const c = x.rendido ? T.como.rendido : x.desacordado ? T.como.desacordado : T.como.morto; return c ? nomeLimpo(x) + " (" + c + ")" : nomeLimpo(x); });
    if (!caidos.length) return null;
    const lado = [e.heroi, ...(Array.isArray(e.grupo) ? e.grupo : [])]
      .filter((p) => p && typeof p === "object" && nomeLimpo(p) && !p.invocada && !p.morto && !(typeof p.vida === "number" && p.vida <= 0))
      .slice(0, T.max)
      .map((p) => { const c = corpoDe(p); return c ? nomeLimpo(p) + " (" + c + ")" : nomeLimpo(p); });
    const juntar = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0] || "");
    /* no teto, quem cede é a lista dos caídos («… e mais 3»): quem está de pé, vivo, é a metade que a prosa
       errou na 25.ª, e nunca é cortada antes */
    const montar = (n) => {
      const cs = n < caidos.length ? [...caidos.slice(0, n), T.mais.replace("{n}", String(caidos.length - n))] : caidos;
      return (lado.length ? T.linha.replace("{dePe}", juntar(lado)) : T.semNinguemDePe).replace("{caidos}", juntar(cs));
    };
    let n = caidos.length;
    let linha = montar(n);
    while (linha.length > T.teto && n > 1) linha = montar(--n);
    return { acabou: [linha.length > T.teto ? linha.slice(0, T.teto - 1).trimEnd() + "…" : linha] };
  } catch { return null; }
}
export function osCaidosNoRegisto(npcs, inimigos, dia) {
  try {
    const reg = npcs && typeof npcs === "object" ? npcs : null;
    if (!reg) return npcs;
    const sa = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    let out = reg;
    for (const x of Array.isArray(inimigos) ? inimigos : []) {
      if (!x || typeof x !== "object" || x.fugiu || x.rendido || x.desacordado || !(x.derrotado || (Number(x.vida) || 0) <= 0)) continue;
      const n = sa(nomeLimpo(x));
      if (!n) continue;
      const k = Object.keys(out).find((c) => out[c] && typeof out[c] === "object" && (sa(c) === n || sa(out[c].nome) === n));
      if (!k || sa(out[k].status) === "morto") continue;
      const nota = O_FIM_DA_LUTA.notaDaMorte.replace("{dia}", String(Number(dia) || 0));
      if (out === reg) out = { ...reg };
      out[k] = { ...out[k], status: "morto", notas: (String(out[k].notas || "") + " " + nota).trim() };
    }
    return out;
  } catch { return npcs; }
}
