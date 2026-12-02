/* ============================================================
   O QUE O HERÓI EMPUNHA (01/12/2026, a 20.ª sessão jogada) —
   src/o-que-o-heroi-empunha.js

   Na 20.ª sessão, com o cartão «Frente a frente» aberto, «Antes que ela me
   veja, solto uma flecha nela» foi lido pelo ouvido como ação comum (não
   como luta), e o Narrador narrou a flecha desviada. O Lote P reconhecia o
   ataque pela família que o ouvido dá à frase — e a família sai do verbo:
   bastou outro jeito de dizer o tiro para ele passar. Uma lista de verbos
   nunca fecha («solto», «disparo», «meto», «mando»…).

   O que não muda de frase para frase é o que o herói tem na mão. A frase
   que põe em jogo a arma equipada do herói, a munição dela ou uma
   habilidade de ataque da ficha, apontada para quem está do outro lado, é
   um ataque — seja qual for o verbo. Este módulo diz, pela ficha, o que o
   herói empunha (por tipo: a ficha do item em itens.js e a da habilidade
   em classes.js, nunca por uma lista de nomes), e se a frase o nomeia.

     oArmamentoDaFicha(ficha) → [{ tipo, nome, ditos }]
       As armas equipadas (fichaDoItem: família «arma»), a munição de cada
       uma (pela base do catálogo, O_QUE_O_HEROI_EMPUNHA.municao) e as
       habilidades e magias preparadas cujo tipo é de ataque. `ditos`: as
       formas como a frase as nomeia (o nome inteiro, a base, a cabeça).
     aFraseEmpunha(frase, armamento) → { tipo, nome } | null
       O primeiro do armamento que a frase nomeia.
     aFraseApontaPara(frase, ditos) → boolean
       A frase nomeia quem está do outro lado (pelas palavras que o dizem)
       ou o retoma por um pronome de alvo («nela», «contra ele»).

   Puro, sem React, determinístico. Provado em
   testes/teste-o-cartao-espera-a-escolha.mjs.
   ============================================================ */
import { fichaDoItem } from "./itens.js";
import { fichaDaHabilidade } from "./classes.js";

export const O_QUE_O_HEROI_EMPUNHA = Object.freeze({
  /* a munição de cada arma à distância do catálogo (itens.js#ARMAS), pela base */
  municao: Object.freeze({
    "Arco Curto": Object.freeze(["flecha", "seta"]),
    "Arco Longo": Object.freeze(["flecha", "seta"]),
    "Besta Leve": Object.freeze(["virote", "seta"]),
    "Besta Pesada": Object.freeze(["virote", "seta"]),
  }),
  /* o tipo de habilidade (classes.js, HAB) e de magia que é um ataque */
  tiposDeAtaque: Object.freeze(["ataque"]),
  /* as palavras que não são a cabeça de um nome («Cajado de Carvalho» é «cajado») */
  naoCabeca: Object.freeze(["o", "a", "os", "as", "de", "do", "da", "dos", "das", "e", "um", "uma"]),
  /* o tamanho mínimo da cabeça de um nome, para não casar com palavra curta da frase */
  cabecaMinima: 4,
  /* os pronomes que retomam o alvo de um gesto («solto uma flecha nela») */
  pronomesDoAlvo: Object.freeze(["nele", "nela", "neles", "nelas", "dele", "dela", "deles", "delas", "contra ele", "contra ela", "contra eles", "contra elas", "naquele", "naquela", "naquilo"]),
  porque: "a frase que usa o que o herói empunha contra quem está do outro lado é um ataque, seja qual for o verbo",
});

const sem = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const palavras = (x) => sem(x).replace(/[^a-z0-9\s-]+/g, " ").split(/\s+/).filter(Boolean);
const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
/* a mesma palavra, com o plural tolerado («flecha» e «flechas», «virote» e «virotes») */
const igual = (a, b) => a === b || a === b + "s" || b === a + "s" || a === b + "es" || b === a + "es";
function contem(toks, ws) {
  if (!ws.length) return false;
  for (let i = 0; i + ws.length <= toks.length; i++) {
    let ok = true;
    for (let k = 0; k < ws.length; k++) if (!igual(toks[i + k], ws[k])) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}
function cabeca(nome) {
  const ws = palavras(nome).filter((w) => !O_QUE_O_HEROI_EMPUNHA.naoCabeca.includes(w));
  return ws.length && ws[0].length >= O_QUE_O_HEROI_EMPUNHA.cabecaMinima ? ws[0] : "";
}
const ditosDe = (...nomes) => {
  const out = [];
  for (const n of nomes) {
    const ws = palavras(n);
    if (ws.length && !out.some((d) => d.join(" ") === ws.join(" "))) out.push(ws);
  }
  return out;
};

export function oArmamentoDaFicha(ficha) {
  try {
    const f = obj(ficha) ? ficha : null;
    if (!f) return [];
    const out = [];
    for (const item of Object.values(obj(f.equipados) ? f.equipados : {})) {
      if (!item) continue;
      const fi = fichaDoItem(item);
      if (!fi || fi.familia !== "arma") continue;
      out.push(Object.freeze({ tipo: "arma", nome: fi.nome, ditos: ditosDe(fi.nome, fi.base, cabeca(fi.nome), cabeca(fi.base)) }));
      const mun = O_QUE_O_HEROI_EMPUNHA.municao[fi.base] || O_QUE_O_HEROI_EMPUNHA.municao[Object.keys(O_QUE_O_HEROI_EMPUNHA.municao).find((b) => sem(fi.base).includes(sem(b))) || ""];
      if (mun) out.push(Object.freeze({ tipo: "municao", nome: mun[0], ditos: ditosDe(...mun) }));
    }
    for (const h of [...arr(f.habilidades), ...arr(f.preparadas)]) {
      const nome = typeof h === "string" ? h : obj(h) ? String(h.nome || "") : "";
      if (!nome.trim()) continue;
      let tipo = obj(h) && h.tipo ? String(h.tipo) : "";
      if (!tipo) { try { const fh = fichaDaHabilidade(nome); tipo = fh && fh.tipo ? String(fh.tipo) : ""; } catch { tipo = ""; } }
      if (!O_QUE_O_HEROI_EMPUNHA.tiposDeAtaque.includes(tipo)) continue;
      out.push(Object.freeze({ tipo: "habilidade", nome, ditos: ditosDe(nome) }));
    }
    return out;
  } catch { return []; }
}

export function aFraseEmpunha(frase, armamento) {
  try {
    const toks = palavras(frase);
    if (!toks.length) return null;
    for (const a of arr(armamento)) {
      if (!obj(a)) continue;
      if (arr(a.ditos).some((d) => contem(toks, arr(d)))) return { tipo: a.tipo, nome: a.nome };
    }
    return null;
  } catch { return null; }
}

/* semOArmamento(frase, armamento) → a frase sem as palavras do armamento.
   A palavra comum que o ouvido lê como o adversário («besta», «fera») pode
   ser a arma do próprio herói («guardo a besta»): para saber se a frase
   aponta para quem está do outro lado, o que o herói empunha sai dela. */
export function semOArmamento(frase, armamento) {
  try {
    const toks = palavras(frase);
    const fora = new Array(toks.length).fill(false);
    for (const a of arr(armamento)) {
      for (const d of arr(obj(a) ? a.ditos : [])) {
        const ws = arr(d);
        if (!ws.length) continue;
        for (let i = 0; i + ws.length <= toks.length; i++) {
          let ok = true;
          for (let k = 0; k < ws.length; k++) if (!igual(toks[i + k], ws[k])) { ok = false; break; }
          if (ok) for (let k = 0; k < ws.length; k++) fora[i + k] = true;
        }
      }
    }
    return toks.filter((_, i) => !fora[i]).join(" ");
  } catch { return String(frase || ""); }
}

export function aFraseApontaPara(frase, ditos) {
  try {
    const toks = palavras(frase);
    if (!toks.length) return false;
    if (O_QUE_O_HEROI_EMPUNHA.pronomesDoAlvo.some((p) => contem(toks, palavras(p)))) return true;
    return arr(ditos).some((d) => {
      const ws = palavras(d);
      if (contem(toks, ws)) return true;
      const c = cabeca(d);
      return !!c && contem(toks, [c]);
    });
  } catch { return false; }
}

/* a frase nomeia esta pessoa (por uma palavra do nome que não é título nem
   artigo) — para saber se o alvo que o ouvido resolveu foi DITO, ou só
   retomado por um pronome que, com o cartão aberto, é de quem está à frente */
export function aFraseNomeia(frase, nome) {
  try {
    const toks = palavras(frase);
    const todas = palavras(nome);
    if (todas.length && contem(toks, todas)) return true;
    const ws = todas.filter((w) => w.length >= O_QUE_O_HEROI_EMPUNHA.cabecaMinima && !O_QUE_O_HEROI_EMPUNHA.naoCabeca.includes(w));
    return ws.some((w) => toks.some((t) => igual(t, w)));
  } catch { return false; }
}
