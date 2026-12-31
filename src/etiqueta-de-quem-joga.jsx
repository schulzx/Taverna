/* ============================================================
   A ETIQUETA DE QUEM JOGA (SA-H, 30/12/2026) — Taverna

   As duas peças pequenas da sala a dois (formas.md §«SA» §2, quadros
   386:27219 e 386:27241) que aparecem fora das telas dela: a chama de quem
   joga em outro aparelho e a etiqueta «VOCÊ» · «SUA DUPLA» · «EM GUARDA».
   Nasceram em pecas-da-sala.jsx, que continua a oferecê-las; saíram de lá
   porque a luta, a coluna do grupo e a faixa do celular também as usam.
   Puras de props, fora de qualquer render. As duas que pousam num retrato
   (EtiquetaNoRetrato, ChamaNoRetrato) trazem a folha <EstiloDaSala /> pela
   qual a chama respira; quem usa a chama sozinha põe-na uma vez.
   ============================================================ */
import React from "react";
import { T, VELA, MEDIDAS_DA_SALA, CSS_DA_SALA, alfa } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { rotuloDaEtiqueta, PALAVRAS_DA_SALA } from "./a-sala-na-tela.js";

const M = MEDIDAS_DA_SALA;
const W = PALAVRAS_DA_SALA;

/* a folha de estilo da sala (o respiro, a troca, a carta que vira) */
export function EstiloDaSala() {
  return <style>{CSS_DA_SALA}</style>;
}

/* ---------------- 1 · A CHAMA DE QUEM JOGA (386:27219) ----------------
   Uma vela pequena. Acesa: a chama inteira com o núcleo, respirando. Fraca:
   a chama baixa, parada. Apagada: o pavio com um fio de fumaça. A forma muda
   nos três estados: a cor nunca é a única pista (WCAG 1.4.1). Com `rotulo`,
   é imagem com nome; sem ele, enfeite ao lado de uma frase que já diz. */
export const ESTADOS_DA_CHAMA = Object.freeze(["acesa", "fraca", "apagada"]);
export function coresDaChama(sobre) {
  if (sobre === "pagina") return { base: T.tintaDoPergaminhoDim, cera: T.ossoLume, ceraSombra: T.tintaDoPergaminho, chama: T.brasaNoPergaminho, nucleo: T.ossoLume, fumo: T.tintaDoPergaminhoDim, pavio: T.tintaDoPergaminho };
  return { base: T.latao, cera: VELA.cor.cera, ceraSombra: VELA.cor.ceraSombra, chama: VELA.cor.chama, nucleo: VELA.cor.nucleo, fumo: VELA.cor.fumo, pavio: VELA.cor.pavio };
}
export function ChamaDeQuemJoga({ estado = "acesa", sobre = "feltro", lado = M.chama.lado, rotulo = "" }) {
  const e = ESTADOS_DA_CHAMA.includes(estado) ? estado : "acesa";
  const c = coresDaChama(sobre);
  const nome = rotulo ? { role: "img", "aria-label": rotulo } : { "aria-hidden": "true" };
  return (
    <svg {...nome} data-chama={e} data-sobre={sobre === "pagina" ? "pagina" : "feltro"} width={lado} height={lado} viewBox="0 0 20 20" style={{ flex: "none" }}>
      <ellipse cx="10" cy="18.2" rx="5" ry="1.4" fill={c.base} />
      <rect x="7.5" y="10.5" width="5" height="7.5" rx="1" fill={c.cera} stroke={c.ceraSombra} strokeWidth="0.8" />
      <path d="M10 10.5V8.8" stroke={c.pavio} strokeWidth="0.9" strokeLinecap="round" />
      {e === "acesa" ? (
        <g className="tv-sala-respira">
          <path d="M10 1.2C12.8 4.4 13 7 10 9.2C7 7 7.2 4.4 10 1.2Z" fill={c.chama} />
          <ellipse cx="10" cy="6.8" rx="1.2" ry="1.9" fill={c.nucleo} />
        </g>
      ) : null}
      {e === "fraca" ? <path d="M10 5.4C11.4 6.9 11.5 8 10 9C8.5 8 8.6 6.9 10 5.4Z" fill={c.chama} /> : null}
      {e === "apagada" ? <path d="M10 8.6C8.6 7.2 11.4 5.8 10 4.4C8.8 3.2 10.8 2.2 10.2 1" fill="none" stroke={c.fumo} strokeWidth="0.9" strokeLinecap="round" /> : null}
    </svg>
  );
}

/* ---------------- 2 · A ETIQUETA DE QUEM JOGA (386:27241) ----------------
   «VOCÊ» · «SUA DUPLA» (com a chama) · «EM GUARDA» (com o escudo). Lê-se com
   o nome: «Lia, sua dupla, ligada» (§15). */
export const TIPOS_DA_ETIQUETA = Object.freeze(["voce", "dupla", "guarda"]);
export function EtiquetaDeQuemJoga({ tipo = "voce", chama = "acesa", nome = "" }) {
  const t = TIPOS_DA_ETIQUETA.includes(tipo) ? tipo : "voce";
  const E = M.etiqueta;
  const texto = t === "dupla" ? W.suaDupla : t === "guarda" ? W.emGuardaEtiqueta : W.voce;
  const lido = t === "dupla" && nome ? rotuloDaEtiqueta(nome, chama) : undefined;
  return (
    <span data-etiqueta={t} aria-label={lido} role={lido ? "img" : undefined}
      style={{ display: "inline-flex", alignItems: "center", gap: E.entre, height: E.alto, padding: `0 ${E.respiro}px`, borderRadius: E.alto, boxSizing: "border-box",
        background: T.ossoLume, border: `${E.aro}px solid ${T.tintaDoPergaminhoDim}`, color: T.tintaDoPergaminho, whiteSpace: "nowrap", ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>
      {t === "dupla" ? <ChamaDeQuemJoga estado={chama} sobre="pagina" lado={M.chama.naEtiqueta} /> : null}
      {t === "guarda" ? (
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" style={{ flex: "none" }}>
          <path d="M6 1L10.5 2.6V5.8C10.5 8.4 8.6 10.2 6 11C3.4 10.2 1.5 8.4 1.5 5.8V2.6Z" fill="none" stroke={T.tintaDoPergaminho} strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      ) : null}
      <span aria-hidden={lido ? "true" : undefined}>{texto}</span>
    </span>
  );
}

/* a etiqueta pousada na borda de cima de um retrato (§8: 11 acima do topo, centrada). O retrato é quem dá o `relative`.
   `etiqueta`: a de etiquetaDe; null não desenha nada */
export function EtiquetaNoRetrato({ etiqueta = null }) {
  if (!etiqueta) return null;
  return (
    <span data-de={etiqueta.nome || undefined} style={{ position: "absolute", top: -M.etiqueta.sobe, left: "50%", transform: "translateX(-50%)", zIndex: 2, pointerEvents: "none" }}>
      {etiqueta.tipo === "dupla" ? <EstiloDaSala /> : null}
      <EtiquetaDeQuemJoga {...etiqueta} />
    </span>
  );
}

/* no celular a etiqueta não cabe: a marca é a chama no canto do retrato da dupla (§8, §9); o seu não leva nada */
export function ChamaNoRetrato({ etiqueta = null }) {
  if (!etiqueta || etiqueta.tipo !== "dupla") return null;
  return (
    <span data-chama-no-retrato="" style={{ position: "absolute", right: -M.chama.fora, bottom: -M.chama.fora, width: M.chama.disco, height: M.chama.disco, borderRadius: "50%", boxSizing: "border-box", display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: T.couroBaixo, border: `1px solid ${alfa(T.latao, 0.5)}`, pointerEvents: "none", zIndex: 1 }}>
      <EstiloDaSala />
      <ChamaDeQuemJoga estado={etiqueta.chama} lado={M.chama.naEtiqueta} rotulo={rotuloDaEtiqueta(etiqueta.nome, etiqueta.chama)} />
    </span>
  );
}
