/* ============================================================
   AS PEÇAS DA SALA (pacote ST, 18/12/2026) — Taverna

   As seis peças novas do lote F8 (formas.md §«SA» §2, quadro 386:27180),
   ao lado das peças da casa:

   · ChamaDeQuemJoga (Sobre = feltro · página × Estado = acesa · fraca ·
     apagada) — a presença de uma pessoa em outro aparelho;
   · EtiquetaDeQuemJoga (voce · dupla · guarda);
   · PecaDeLetra (mesa · celular) e CodigoDaSala (as seis peças em 3 + 3, o
     ponto de latão, a linha soletrada, o rótulo do leitor de tela);
   · FalaAEspera — os sete estados (o objeto vem de falaAEspera, puro);
   · LugarAMesa (vago · entrou · pronto);
   · e as miúdas que as telas pedem: PortaDaSala (a porta no menu, A1/A2),
     NomeDaFala (o nome à frente da fala na página) e EstiloDaSala.

   Todas puras de props e definidas fora de qualquer render. Medidas de
   MEDIDAS_DA_SALA; cores de T e da VELA; letra de letraDaMesa. Nenhuma cor
   literal, nenhuma rede, nenhum armazenamento. Quem põe uma peça solta
   (fora dos painéis) põe também <EstiloDaSala /> uma vez: é ele que faz a
   chama acesa respirar, com a saída em movimento reduzido.
   ============================================================ */
import React from "react";
import { T, VELA, MEDIDAS_DA_SALA, CSS_DA_SALA, SOMBRA_DA_MESA, CARTA_DO_HEROI } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { CartaDoHeroi, Vinculo } from "./painel-chegada.jsx";
import { soletrarOCodigo, rotuloDaEtiqueta, PALAVRAS_DA_SALA } from "./a-sala-na-tela.js";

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

/* ---------------- 3 · A PEÇA DE LETRA (386:27252) ---------------- */
export function PecaDeLetra({ letra = "", tamanho = "mesa" }) {
  const L = tamanho === "celular" ? M.letra.celular : M.letra.mesa;
  return (
    <span aria-hidden="true" data-peca-de-letra={letra}
      style={{ width: L.largura, height: L.alto, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: M.letra.raio,
        background: T.ossoLume, color: T.tintaDoPergaminho, boxShadow: SOMBRA_DA_MESA.peca, fontFamily: "'Spectral', Georgia, serif", fontWeight: 700, fontSize: L.corpo, lineHeight: 1 }}>
      {letra}
    </span>
  );
}

/* ---------------- 4 · O CÓDIGO DA SALA (387:27317) ----------------
   Seis peças em 3 + 3, o ponto de latão no meio, e por baixo a linha que o
   soletra. Lido como texto: «Código da sala: L, P, B, J, 2, C» (§15). */
export function CodigoDaSala({ codigo = "", tamanho = "mesa" }) {
  const s = soletrarOCodigo(codigo);
  if (!s) return null;
  const C = tamanho === "celular" ? M.codigo.celular : M.codigo.mesa;
  return (
    <div data-codigo-da-sala={s.naTela} style={{ width: C.largura, maxWidth: "100%", minHeight: C.alto, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div role="img" aria-label={s.rotulo} style={{ display: "flex", alignItems: "center", gap: M.codigo.entreGrupos }}>
        {s.grupos.map((g, i) => (
          <React.Fragment key={i}>
            {i ? <span aria-hidden="true" style={{ width: M.codigo.ponto, height: M.codigo.ponto, borderRadius: "50%", background: T.latao, flex: "none" }} /> : null}
            <span style={{ display: "inline-flex", gap: M.letra.entre }}>{[...g].map((x, j) => <PecaDeLetra key={j} letra={x} tamanho={tamanho} />)}</span>
          </React.Fragment>
        ))}
      </div>
      <div style={{ textAlign: "center", color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>
        {s.linhas.map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </div>
  );
}

/* ---------------- 5 · A FALA À ESPERA (387:27267) ----------------
   Recebe o objeto de falaAEspera (a-sala-na-tela.js). Na página: a chama, o
   nome em Cinzel 12, a fala em itálico ou o estado em nota; «reescrever» com
   alvo de 44 só na sua. No celular a fala corta em duas linhas e o toque abre. */
export function FalaAEspera({ fala = null, telefone = false, aoReescrever = null }) {
  const [aberta, setAberta] = React.useState(false);
  if (!fala || typeof fala !== "object") return null;
  const F = M.fala;
  const corte = telefone && fala.fala && !aberta
    ? { display: "-webkit-box", WebkitLineClamp: F.linhasNoCelular, WebkitBoxOrient: "vertical", overflow: "hidden" } : {};
  const dita = fala.fala
    ? <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("falaDoJogador"), ...corte }}>{fala.fala}</span>
    : (
      <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>
        {fala.estadoTexto}{fala.negrito ? <> <b style={{ color: T.tintaDoPergaminho, fontStyle: "normal", fontWeight: 700 }}>{fala.negrito}</b></> : null}
      </span>
    );
  return (
    <div data-fala={fala.estado} style={{ display: "flex", alignItems: "flex-start", gap: F.entre, minHeight: F.alto, width: "100%" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: F.colunaDoNome, minHeight: F.alto, flex: "none" }}>
        <ChamaDeQuemJoga estado={fala.chama} sobre="pagina" />
        <span style={{ color: fala.estado === "sua" || fala.estado === "semConexao" ? T.brasaNoPergaminho : T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{fala.nome}</span>
      </span>
      <span style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
        {telefone && fala.fala ? (
          <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", width: "100%" }}>{dita}</button>
        ) : dita}
      </span>
      {fala.reescrever && aoReescrever ? <span style={{ flex: "none", minHeight: M.alvo.reescrever, display: "inline-flex", alignItems: "center" }}><Vinculo sobrePapel onClick={aoReescrever}>{W.reescrever}</Vinculo></span> : null}
    </div>
  );
}

/* o nome à frente da fala de um jogador na página (§5): «LIA» em Cinzel 12 */
export function NomeDaFala({ nome = "" }) {
  if (!nome) return null;
  return <span data-nome-da-fala="" style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo"), textTransform: "uppercase", marginRight: 8 }}>{nome}</span>;
}

/* ---------------- 6 · O LUGAR À MESA (387:27373) ----------------
   Recebe um lugar de vistaDoSaguao. Vago: tracejado de latão. Entrou: a carta
   de costas (couro e latão). Pronto: A carta do herói reduzida, que é imagem
   (aria-hidden): o nome, o ofício e o estado vêm fora dela, em tamanho de
   texto (§2). A carta vira uma vez quando a ficha fica pronta. */
export function CostasDaCarta({ largura, alto }) {
  return (
    <span aria-hidden="true" data-costas="" style={{ width: largura, height: alto, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: M.lugar.raio, boxSizing: "border-box",
      background: T.couro, border: `2px solid ${T.latao}`, boxShadow: SOMBRA_DA_MESA.erguido }}>
      <svg width={largura * 0.36} height={largura * 0.36} viewBox="0 0 40 40">
        <path d="M20 2L38 20L20 38L2 20Z" fill="none" stroke={T.latao} strokeWidth="1.6" />
        <path d="M20 10L30 20L20 30L10 20Z" fill="none" stroke={T.latao} strokeWidth="1.2" />
      </svg>
    </span>
  );
}
export function LugarAMesa({ lugar = null, telefone = false }) {
  if (!lugar || typeof lugar !== "object") return null;
  const k = telefone ? M.lugar.celular : 1;
  const largura = Math.round(M.lugar.carta.largura * k), alto = Math.round(M.lugar.carta.alto * k);
  let carta;
  if (lugar.estado === "pronto") {
    carta = <span aria-hidden="true" className="tv-sala-vira" style={{ display: "inline-block" }}><CartaDoHeroi heroi={lugar.ficha} escala={largura / CARTA_DO_HEROI.largura} rodada={false} /></span>;
  } else if (lugar.estado === "entrou") {
    carta = <CostasDaCarta largura={largura} alto={alto} />;
  } else {
    carta = (
      <span data-vago="" style={{ width: largura, height: alto, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: M.lugar.raio, boxSizing: "border-box",
        border: `1.5px dashed ${T.lataoLume}`, color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{W.lugarVago}</span>
    );
  }
  return (
    <figure data-lugar={lugar.estado} data-lado={lugar.lado} style={{ margin: 0, width: telefone ? largura + 8 : M.lugar.largura, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
      <span style={{ color: T.ink, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{lugar.rotulo}</span>
      <span style={{ position: "relative", display: "inline-flex", paddingTop: lugar.etiqueta ? M.etiqueta.alto / 2 : 0 }}>
        {lugar.etiqueta ? <span style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", zIndex: 1 }}><EtiquetaDeQuemJoga tipo={lugar.etiqueta} chama={lugar.chama || "acesa"} nome={lugar.nome} /></span> : null}
        {carta}
      </span>
      <figcaption className="flex flex-col" style={{ gap: 2, alignItems: "center" }}>
        {lugar.nome ? <span style={{ color: T.ink, ...letraDaMesa("nome"), textTransform: "uppercase" }}>{lugar.nome}</span> : null}
        {lugar.quem && !telefone ? <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{lugar.quem}</span> : null}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>
          {lugar.chama ? <ChamaDeQuemJoga estado={lugar.chama} /> : null}{lugar.linha}
        </span>
      </figcaption>
    </figure>
  );
}

/* ---------------- A PORTA NO MENU (A1, A2) ----------------
   Recebe aPortaDaSala. A 1440: «A SEGUNDA CADEIRA», a carta pequena (tracejada,
   ou de costas com a chama quando o aparelho lembra a sala), o vínculo e a
   nota. A 375: o vínculo ao lado de «Já tenho conta», com o glifo de 20. */
export function PortaDaSala({ porta = null, telefone = false, aoJogarADois = null, aoVoltarASala = null }) {
  if (!porta || typeof porta !== "object") return null;
  const voltar = porta.estado === "voltar";
  const aoTocar = voltar ? aoVoltarASala : aoJogarADois;
  const P = M.porta;
  const glifo = (
    <svg aria-hidden="true" width={M.chama.lado} height={M.chama.lado} viewBox="0 0 20 20" style={{ flex: "none" }}>
      <rect x="4" y="2" width="12" height="16" rx="1.5" fill="none" stroke={T.ink} strokeWidth="1.4" strokeDasharray={voltar ? undefined : "2.5 2"} />
    </svg>
  );
  if (telefone) {
    return (
      <span data-porta-da-sala={porta.estado} style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: M.alvo.porta }}>
        {voltar ? <ChamaDeQuemJoga /> : glifo}
        <Vinculo onClick={aoTocar}>{porta.rotulo}</Vinculo>
      </span>
    );
  }
  return (
    <section data-porta-da-sala={porta.estado} aria-label={porta.secao} className="flex flex-col" style={{ gap: 10 }}>
      <span aria-hidden="true" style={{ color: T.inkMeio, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{porta.secao}</span>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        {voltar ? <CostasDaCarta largura={P.largura} alto={P.alto} /> : <span aria-hidden="true" style={{ width: P.largura, height: P.alto, flex: "none", borderRadius: 4, boxSizing: "border-box", border: `1.5px dashed ${T.lataoLume}` }} />}
        <div className="flex flex-col" style={{ gap: 4, minWidth: 0 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: M.alvo.porta }}>
            {voltar ? <ChamaDeQuemJoga /> : null}
            <Vinculo onClick={aoTocar}>{porta.rotulo}</Vinculo>
          </span>
          {porta.nota ? <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{porta.nota}</span> : null}
        </div>
      </div>
    </section>
  );
}
