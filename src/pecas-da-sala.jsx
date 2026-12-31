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
import { T, MEDIDAS_DA_SALA, SOMBRA_DA_MESA, CARTA_DO_HEROI } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { CartaDoHeroi, Vinculo } from "./painel-chegada.jsx";
import { ChamaDeQuemJoga, EtiquetaDeQuemJoga } from "./etiqueta-de-quem-joga.jsx";
import { soletrarOCodigo, PALAVRAS_DA_SALA } from "./a-sala-na-tela.js";

const M = MEDIDAS_DA_SALA;
const W = PALAVRAS_DA_SALA;

/* a chama, a etiqueta e a folha de estilo moram em etiqueta-de-quem-joga.jsx: a luta e a mesa também as usam, e não
   precisam do saguão inteiro para isso */
export { EstiloDaSala, ESTADOS_DA_CHAMA, coresDaChama, ChamaDeQuemJoga, TIPOS_DA_ETIQUETA, EtiquetaDeQuemJoga } from "./etiqueta-de-quem-joga.jsx";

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
