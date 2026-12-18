/* ============================================================
   AS PEÇAS DA CASA (pacote CT2a, 17/12/2026) — Taverna

   As oito peças novas do lote F7 (formas.md §«CT» §3, quadro 369:23748),
   a moldura das folhas da casa (§2) e a porta que as abre (§13, §14):

   · ChaveDaCasa (Sem conta · Com conta · Com aviso) e ChaveGlifo (Feltro ·
     Página) — a conta é a chave da casa;
   · CartaLacrada — o ícone de «O link foi enviado»;
   · CampoDePapel — o primeiro campo de texto em papel da casa (cinco estados);
   · PropostaComPreco — a proposta com a seta e o preço da ação;
   · LinhaDeRecibo (Couro · Papel) — rótulo, pontilhado, valor;
   · ContaDoDia (Couro · Papel × Resta · Gasta) — a fita de turnos;
   · BotaoDoGoogle — com o «G» padrão e MARCA_DE_TERCEIRO;
   · o tipo Perigo do botão da mesa mora no próprio BotaoDaMesa
     (painel-chegada.jsx, `perigo`);
   · e as composições: FolhaDaCasa, SecaoDaCasa, CartaoDeCampanha,
     ReciboDaAssinatura, PortaDaCasa.

   Todas puras de props e definidas fora de qualquer render (o campo não
   perde o foco). As medidas saem de FOLHA_DA_CASA, PECAS_DA_CASA,
   CAMPO_DE_PAPEL, LIMITE_DO_DIA e BOTAO_DA_MESA; as cores, de T e de
   MATERIAIS_DOS_OBJETOS; a letra, de letraDaMesa. Nenhum número de forma
   solto, nenhuma cor literal. Nada aqui chama rede nem lê o armazenamento.
   ============================================================ */
import React from "react";
import { createPortal } from "react-dom";
import { T, ESCUDO_DO_MESTRE, FOLHA_DA_CASA, PECAS_DA_CASA, CAMPO_DE_PAPEL, LIMITE_DO_DIA, MARCA_DE_TERCEIRO, MATERIAIS_DOS_OBJETOS, SOMBRA_DA_MESA, CARTA_DO_HEROI, CSS_DA_CASA, alfa } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { Lacre, NotaDoMestre } from "./pecas-da-mesa.jsx";
import { FolhaDeCouro } from "./ui.jsx";
import { BotaoDaMesa, CartaDoHeroi } from "./painel-chegada.jsx";

const F = FOLHA_DA_CASA;
const P = PECAS_DA_CASA;
const CONTORNO = MATERIAIS_DOS_OBJETOS.contorno;

/* ---------------- 1 · A CHAVE DA CASA (§3) ----------------
   Latão com o contorno dos objetos da mesa; «Com conta» ganha a etiqueta de
   papel, «Com aviso» a gota de âmbar. Desenho: viewBox 72. */
export const ESTADOS_DA_CHAVE = Object.freeze(["semConta", "comConta", "comAviso"]);
export function ChaveDaCasa({ estado = "semConta", lado = P.chave.noCabecalho }) {
  const e = ESTADOS_DA_CHAVE.includes(estado) ? estado : "semConta";
  return (
    <svg aria-hidden="true" data-chave={e} width={lado} height={lado} viewBox="0 0 72 72" style={{ flex: "none" }}>
      <ellipse cx="34" cy="58" rx="20" ry="4" fill={alfa(MATERIAIS_DOS_OBJETOS.sombra, 0.45)} />
      <g stroke={CONTORNO} strokeWidth="1.5" strokeLinejoin="round">
        <circle cx="20" cy="40" r="11" fill={T.latao} />
        <circle cx="20" cy="40" r="5" fill={T.couroBaixo} />
        <path d="M30 36 L58 24 L61 30 L56 32 L58 36 L53 38 L52 34 L33 43 Z" fill={T.latao} />
      </g>
      <path d="M14 34 a9 9 0 0 1 9 -3" fill="none" stroke={T.lataoLume} strokeWidth="1.6" strokeLinecap="round" />
      {e === "comConta" ? (
        <g stroke={CONTORNO} strokeWidth="1.2" strokeLinejoin="round">
          <path d="M12 44 L26 47 L23 60 L9 57 Z" fill={T.osso} />
          <path d="M15 50 L22 51.5 M14 54 L20 55.3" stroke={T.ossoSombra} />
        </g>
      ) : null}
      {e === "comAviso" ? <circle cx="58" cy="14" r="5" fill={T.amber} stroke={CONTORNO} strokeWidth="1.2" /> : null}
    </svg>
  );
}

/* 1b · A CHAVE (GLIFO) — 20 × 20, traço 1,6; vai à esquerda do vínculo da conta */
export function ChaveGlifo({ sobre = "feltro" }) {
  const cor = sobre === "pagina" ? T.tintaDoPergaminho : T.ink;
  const g = P.chave.glifo;
  return (
    <svg aria-hidden="true" width={g} height={g} viewBox="0 0 20 20" style={{ flex: "none" }}>
      <circle cx="6" cy="10" r="3.6" fill="none" stroke={cor} strokeWidth={P.chave.tracoDoGlifo} />
      <path d="M9.6 10 H18 M15 10 V13 M17.5 10 V12.5" fill="none" stroke={cor} strokeWidth={P.chave.tracoDoGlifo} strokeLinecap="round" />
    </svg>
  );
}

/* 2 · A CARTA LACRADA — envelope de papel com o lacre P */
export function CartaLacrada() {
  const C = P.carta;
  return (
    <span aria-hidden="true" style={{ position: "relative", display: "inline-block", width: C.largura, height: C.alto, flex: "none" }}>
      <svg width={C.largura} height={C.alto} viewBox="0 0 72 64">
        <ellipse cx="36" cy="58" rx="24" ry="4" fill={alfa(MATERIAIS_DOS_OBJETOS.sombra, 0.45)} />
        <g stroke={CONTORNO} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M6 14 L66 8 L68 48 L8 54 Z" fill={T.ossoLume} />
          <path d="M6 14 L38 34 L66 8" fill="none" />
          <path d="M8 54 L30 30 M68 48 L44 28" fill="none" stroke={T.ossoSombra} />
        </g>
      </svg>
      <span style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}><Lacre tamanho="P" rotulo=" " /></span>
    </span>
  );
}

/* 3 · O CAMPO DE PAPEL — Vazio · Foco · Escrito · Erro · Impedido (§3, §14).
   Controlado: quem escreve é o dono do valor. Enter é o «pedir» de quem chama. */
export const ESTADOS_DO_CAMPO = Object.freeze(["vazio", "foco", "escrito", "erro", "impedido"]);
export function bordaDoCampo(estado) {
  const C = CAMPO_DE_PAPEL;
  if (estado === "erro") return `${C.borda.erro}px solid ${T.perigoNoPergaminho}`;
  if (estado === "impedido") return `${C.borda.impedido}px ${C.tracoDoImpedido} ${T.tintaDoPergaminhoDim}`;
  if (estado === "foco") return `${C.borda.foco}px solid ${T.tintaDoPergaminho}`;
  return `${C.borda[estado] || C.borda.vazio}px solid ${T.tintaDoPergaminhoDim}`;
}
export function CampoDePapel({ valor = "", aoMudar = null, aoEnter = null, estado = "vazio", convite = "", id, rotuloId, descritoPor, tipo = "email", refCampo = null }) {
  const [foco, setFoco] = React.useState(false);
  const impedido = estado === "impedido";
  const visto = foco && !impedido && estado !== "erro" ? "foco" : estado;
  const C = CAMPO_DE_PAPEL;
  return (
    <input ref={refCampo} id={id} className="tv-campo-de-papel" data-estado={visto}
      type={tipo === "email" ? "email" : "text"} autoComplete={tipo === "email" ? "email" : "off"} inputMode={tipo === "email" ? "email" : "text"}
      spellCheck={false} autoCapitalize="none" value={valor} placeholder={convite} readOnly={impedido} aria-disabled={impedido || undefined}
      aria-labelledby={rotuloId} aria-describedby={descritoPor || undefined} aria-invalid={estado === "erro" || undefined}
      onChange={(e) => { if (!impedido && aoMudar) aoMudar(e.target.value); }}
      onKeyDown={(e) => { if (e.key === "Enter" && !impedido && aoEnter) { e.preventDefault(); aoEnter(); } }}
      onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
      style={{ width: "100%", height: C.alto, borderRadius: C.raio, padding: `0 ${C.respiro}px`, background: T.ossoLume, color: T.tintaDoPergaminho, border: bordaDoCampo(visto),
        boxShadow: SOMBRA_DA_MESA.peca, outline: "none", boxSizing: "border-box", ...letraDaMesa("proposta") }} />
  );
}

/* 4 · A PROPOSTA COM PREÇO — a seta no lugar do dado; o preço da ação em itálico
   brasa; quebra em até três linhas; Repouso · Foco · Pressionada */
export function PropostaComPreco({ texto = "", preco = "", aoTocar = null }) {
  const Pr = P.proposta;
  const [foco, setFoco] = React.useState(false);
  const [premida, setPremida] = React.useState(false);
  return (
    <button type="button" onClick={aoTocar || undefined} data-estado={premida ? "pressionada" : foco ? "foco" : "repouso"}
      onFocus={() => setFoco(true)} onBlur={() => { setFoco(false); setPremida(false); }}
      onPointerDown={() => setPremida(true)} onPointerUp={() => setPremida(false)} onPointerLeave={() => setPremida(false)}
      style={{ minHeight: Pr.altoMin, width: "100%", textAlign: "left", padding: "6px 12px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderRadius: 4,
        background: premida ? T.pergaminhoBorda : T.ossoLume, border: foco ? `2px solid ${T.tintaDoPergaminho}` : `1px solid ${T.tintaDoPergaminhoDim}`,
        boxShadow: premida ? "none" : SOMBRA_DA_MESA.peca, transform: premida ? "translateY(1px)" : "none", outline: "none" }}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" style={{ flex: "none" }}>
        <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke={T.brasaNoPergaminho} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="flex flex-col" style={{ minWidth: 0 }}>
        <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("proposta") }}>{texto}</span>
        {preco ? <span style={{ color: T.brasaNoPergaminho, ...letraDaMesa("notaDoMestre"), display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{preco}</span> : null}
      </span>
    </button>
  );
}

/* 5 · A LINHA DE RECIBO — rótulo, pontilhado de 1,5 (traço 1, vão 5, ponta
   redonda), valor em negrito à direita. Sobre = Couro · Papel. */
export function LinhaDeRecibo({ rotulo = "", valor = "", sobre = "couro" }) {
  const R = P.recibo;
  const papel = sobre === "papel";
  const tinta = papel ? T.tintaDoPergaminho : T.ink;
  const ponto = papel ? T.tintaDoPergaminhoDim : T.inkMeio;
  return (
    <div data-recibo={sobre} style={{ display: "flex", alignItems: "baseline", gap: 6, minHeight: R.alto }}>
      <span style={{ color: tinta, ...letraDaMesa("proposta"), flex: "none", maxWidth: "60%" }}>{rotulo}</span>
      <svg aria-hidden="true" height={R.ponto * 2} style={{ flex: 1, minWidth: 12, overflow: "visible" }}>
        <line x1={R.ponto} y1={R.ponto} x2="100%" y2={R.ponto} stroke={ponto} strokeWidth={R.ponto} strokeDasharray={`${R.traco} ${R.vao}`} strokeLinecap="round" />
      </svg>
      <span style={{ color: tinta, ...letraDaMesa("proposta"), fontWeight: 700, textAlign: "right", flex: "none", maxWidth: "60%" }}>{valor}</span>
    </div>
  );
}

/* 6 · A CONTA DO DIA — quadrados de 11, raio 2, 3 entre eles; Resta = cheia,
   Gasta = só o aro. Enfeite da frase: aria-hidden (a frase é a versão lida). */
export function ContaDoDia({ fita = null, sobre = "couro" }) {
  const L = LIMITE_DO_DIA;
  const contas = fita && Array.isArray(fita.contas) ? fita.contas : [];
  const cor = sobre === "papel" ? T.tintaDoPergaminho : T.osso;
  return (
    <span aria-hidden="true" data-contas={contas.length} style={{ display: "inline-flex", gap: L.vao, flexWrap: "wrap" }}>
      {contas.map((c, i) => (
        <span key={i} data-gasta={c.gasta ? "sim" : "nao"} style={{ width: L.conta, height: L.conta, borderRadius: L.raio, boxSizing: "border-box", background: c.gasta ? "transparent" : cor, border: `1px solid ${cor}` }} />
      ))}
    </span>
  );
}

/* 7 · O BOTÃO DO GOOGLE — o «G» padrão de quatro cores (o desenho é o do
   logotipo, sem alteração; as cores e os números em MARCA_DE_TERCEIRO.google) */
export function GDoGoogle() {
  const G = MARCA_DE_TERCEIRO.google;
  return (
    <svg aria-hidden="true" width={G.g} height={G.g} viewBox="0 0 48 48" style={{ flex: "none" }}>
      <path fill={G.cores.vermelho} d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill={G.cores.azul} d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill={G.cores.amarelo} d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill={G.cores.verde} d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
export function BotaoDoGoogle({ rotulo = "", aoTocar = null, refBotao = null, foco = false }) {
  const G = MARCA_DE_TERCEIRO.google;
  return (
    <button ref={refBotao} type="button" onClick={aoTocar || undefined} className="tv-mesa-foco" data-casa-foco={foco ? "google" : undefined}
      style={{ width: "100%", height: G.alto, borderRadius: G.raio, background: G.fundo, border: `${G.aro}px solid ${G.contorno}`, color: G.texto, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", gap: G.depoisDoG, padding: `0 ${G.depoisDoTexto}px 0 ${G.antesDoG}px`,
        fontFamily: G.fonte, fontWeight: G.peso, fontSize: G.corpo, lineHeight: `${G.entrelinha}px` }}>
      <GDoGoogle />
      <span>{rotulo}</span>
    </button>
  );
}

/* ---------------- AS COMPOSIÇÕES ---------------- */

/* a geometria da folha da casa (§2), pura: a janela e o tipo entram, o lugar sai.
   tipo: "uma" | "conta" | "duas". */
export function aFolhaDaCasa(largura, tipo = "uma") {
  const l = Number(largura) > 0 ? Number(largura) : 1440;
  if (l < F.quebra) {
    return { telefone: true, larguras: [Math.min(F.larguras.celular, l - 2 * F.margemCelular)], enchimento: F.enchimento.celular, fio: F.fio.celular, costura: F.costura.celular };
  }
  const larguras = tipo === "conta" ? [F.larguras.uma, F.larguras.lado] : tipo === "duas" ? [F.larguras.duas] : [F.larguras.uma];
  return { telefone: false, larguras, enchimento: F.enchimento.mesa, fio: F.fio.mesa, costura: F.costura.mesa };
}

/* o rótulo de seção: Mesa/nome (Cinzel 13, amberSoft), régua de latão a 60 % */
export function SecaoDaCasa({ titulo = "", children, sobre = "couro" }) {
  const papel = sobre === "papel";
  return (
    <section aria-label={titulo || undefined} className="flex flex-col" style={{ gap: 8 }}>
      {titulo ? <h3 style={{ margin: 0, paddingBottom: 6, borderBottom: `1px solid ${alfa(T.latao, F.reguaDaSecao)}`, color: papel ? T.tintaDoPergaminho : T.amberSoft, ...letraDaMesa("nome"), textTransform: "uppercase" }}>{titulo}</h3> : null}
      {children}
    </section>
  );
}

/* uma nota (Mesa/nota) e uma frase (Mesa/prop), as duas vozes da folha */
export function NotaDaCasa({ children, id, sobre = "couro", cor = null }) {
  return <p id={id} style={{ margin: 0, color: cor || (sobre === "papel" ? T.tintaDoPergaminhoDim : T.inkMeio), ...letraDaMesa("notaDoMestre") }}>{children}</p>;
}
export function FraseDaCasa({ children, forte = false, sobre = "couro" }) {
  return <p style={{ margin: 0, color: sobre === "papel" ? T.tintaDoPergaminho : T.ink, ...letraDaMesa("proposta"), fontWeight: forte ? 700 : 500, overflowWrap: "anywhere" }}>{children}</p>;
}

/* um botão da mesa com a nota por baixo (a razão do impedido, ou o veredito
   escrito antes do clique). papel: principal | secundario | perigo | impedido */
export function AcaoDaCasa({ rotulo = "", papel = "secundario", nota = "", aoTocar = null }) {
  const id = React.useId();
  const impedido = papel === "impedido";
  return (
    <div className="flex flex-col" style={{ gap: 6 }}>
      <BotaoDaMesa principal={papel === "principal"} perigo={papel === "perigo"} impedido={impedido} razao={impedido ? nota : ""} largura="100%" onClick={impedido ? undefined : aoTocar}>{rotulo}</BotaoDaMesa>
      {!impedido && nota ? <NotaDaCasa id={id}>{nota}</NotaDaCasa> : null}
    </div>
  );
}

/* A folha cabe no conteúdo (pacote CT2d): a parte que rola nasce da altura
   do conteúdo (`flex: 1 1 auto`) e só rola quando a janela é mais baixa que
   ele. A altura de uma folha que cabe sai com fração de pixel, e o navegador
   chegava a desenhar a barra por menos de um pixel a mais (165 contra 164, a
   1440): a barra só aparece quando a sobra passa de FOLGA_DA_ROLAGEM. */
const FOLGA_DA_ROLAGEM = 1;
function useRolaSoSePrecisa() {
  const ref = React.useRef(null);
  const [rola, setRola] = React.useState(false);
  /* no Node (a suíte desenha em texto) não há layout: o efeito comum, sem aviso */
  const efeito = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
  efeito(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => { try { setRola(el.scrollHeight - el.clientHeight > FOLGA_DA_ROLAGEM); } catch (e) { /* segue rolando */ } };
    medir();
    let ro = null;
    try {
      ro = new ResizeObserver(medir);
      ro.observe(el);
      for (const filho of el.children) ro.observe(filho);
    } catch (e) { ro = null; }
    try { window.addEventListener("resize", medir); } catch (e) { /* segue */ }
    return () => { try { if (ro) ro.disconnect(); window.removeEventListener("resize", medir); } catch (e) { /* segue */ } };
  });
  return [ref, rola ? "auto" : "hidden"];
}

/* A FOLHA DA CASA (§2): a FolhaDeCouro do escudo com o cabeçalho de duas
   linhas («A CASA» · a saída; a chave + o título; a régua), a costura
   tracejada e as quatro geometrias. Passou do teto, o corpo rola e o
   cabeçalho fica; no celular a folha inteira rola e arrastar o cabeçalho
   para baixo (mais de 96 px) é sair. */
export function FolhaDaCasa({ casa = "", titulo = "", idTitulo, chave = "semConta", icone = null, saida = null, aoSair = null, telefone = false, largura = F.larguras.uma, focoNoTitulo = false, semCabecalho = false, children }) {
  const E = ESCUDO_DO_MESTRE.folha;
  const enchimento = telefone ? F.enchimento.celular : F.enchimento.mesa;
  const arrasto = React.useRef(null);
  const [refRola, transborda] = useRolaSoSePrecisa();
  const aoDescer = (e) => { if (telefone) arrasto.current = e.clientY; };
  const aoMover = (e) => {
    if (arrasto.current == null) return;
    if (e.clientY - arrasto.current > F.arrastoQueFecha) { arrasto.current = null; if (aoSair) aoSair(); }
  };
  const aoSoltar = () => { arrasto.current = null; };
  const cabecalho = (
    <header onPointerDown={aoDescer} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar} style={{ flex: "none", touchAction: telefone ? "pan-x" : undefined }}>
      <div style={{ minHeight: F.cabecalho, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span style={{ color: T.inkMeio, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{casa}</span>
        {saida ? <span style={{ flex: "none" }}><BotaoDaMesa onClick={aoSair}>{saida}</BotaoDaMesa></span> : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: F.entreIconeETitulo, padding: "10px 0 12px", borderBottom: `1px solid ${T.latao}` }}>
        {icone || <ChaveDaCasa estado={chave} lado={P.chave.noCabecalho} />}
        <h2 id={idTitulo} tabIndex={-1} data-casa-foco={focoNoTitulo ? "titulo" : undefined} style={{ margin: 0, color: T.amberSoft, outline: "none", ...letraDaMesa(telefone ? "lugar" : "tituloObjeto"), textTransform: "uppercase" }}>{titulo}</h2>
      </div>
    </header>
  );
  const corpo = <div className="flex flex-col" style={{ gap: F.entreBlocos, paddingTop: semCabecalho ? 0 : F.entreBlocos }}>{children}</div>;
  return (
    <FolhaDeCouro largura={largura} rola={false} borda={E.borda} raio={E.raio} fio={telefone ? F.fio.celular : F.fio.mesa} costura={telefone ? F.costura.celular : F.costura.mesa}
      enchimento={enchimento} traco={5} vao={6} maxAlto={`calc(100dvh - ${telefone ? 2 * F.margemCelular : F.folgaDoTeto}px)`} estilo={{ maxWidth: "100%" }}>
      {telefone ? (
        <div ref={refRola} className="tv-scroll" style={{ flex: "1 1 auto", minHeight: 0, overflowY: transborda, position: "relative" }}>{semCabecalho ? null : cabecalho}{corpo}</div>
      ) : (
        <>
          {semCabecalho ? null : cabecalho}
          <div ref={refRola} className="tv-scroll" style={{ flex: "1 1 auto", minHeight: 0, overflowY: transborda, position: "relative" }}>{corpo}</div>
        </>
      )}
    </FolhaDeCouro>
  );
}

/* O RECIBO DA ASSINATURA (§6): um papel com «A ASSINATURA», as linhas, o
   preço e o principal. Recebe a vista de reciboDaAssinatura (null = nada). */
export function ReciboDaAssinatura({ recibo = null, aoAssinar = null }) {
  if (!recibo) return null;
  const R = P.reciboDaAssinatura;
  return (
    <div data-recibo-da-assinatura="sim" className="flex flex-col" style={{ gap: 8, background: T.pergaminho, borderRadius: R.raio, padding: R.enchimento }}>
      <h4 style={{ margin: 0, color: T.tintaDoPergaminho, ...letraDaMesa("nome"), textTransform: "uppercase" }}>{recibo.titulo}</h4>
      {recibo.linhas.map((l, i) => (
        <div key={i} className="flex flex-col" style={{ gap: 2 }}>
          <LinhaDeRecibo rotulo={l.rotulo} valor={l.valor} sobre="papel" />
          {l.nota ? <NotaDaCasa sobre="papel">{l.nota}</NotaDaCasa> : null}
        </div>
      ))}
      <div style={{ borderTop: `1px solid ${T.tintaDoPergaminhoDim}`, paddingTop: 8, display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ color: T.tintaDoPergaminho, fontFamily: "'Spectral', Georgia, serif", fontWeight: 700, fontSize: R.preco, whiteSpace: "nowrap" }}>{recibo.preco}</span>
        <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("proposta") }}>{recibo.porMes}</span>
      </div>
      <NotaDaCasa sobre="papel">{recibo.renova}</NotaDaCasa>
      <BotaoDaMesa principal largura="100%" onClick={aoAssinar || undefined}>{recibo.assinar}</BotaoDaMesa>
      <NotaDaCasa sobre="papel">{recibo.pagamento}</NotaDaCasa>
    </div>
  );
}

/* O CARTÃO DE CAMPANHA (§3, composição): um rádio do grupo. A escolha se lê
   por três sinais — a marca, «ESTA CONTINUA», a borda — nunca só pela cor. */
export function CartaoDeCampanha({ cartao = null, estreito = false, aoEscolher = null, refCartao = null, tabIndex = 0, palavras = null }) {
  if (!cartao) return null;
  const C = P.cartao;
  const esc = !!cartao.escolhida;
  const W = palavras || {};
  const retrato = estreito ? C.retratoEstreito : C.retratoLargo;
  const cabeca = (
    <div className="flex flex-col" style={{ gap: 2, minWidth: 0, flex: 1 }}>
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{cartao.rotuloOrigem}</span>
        <span aria-hidden="true" data-marca={esc ? "cheia" : "vazia"} style={{ width: C.marca, height: C.marca, borderRadius: "50%", border: `${C.aroDaMarca}px solid ${T.tintaDoPergaminho}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
          {esc ? <span style={{ width: C.marca / 2, height: C.marca / 2, borderRadius: "50%", background: T.tintaDoPergaminho }} /> : null}
        </span>
      </span>
      <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("lugar") }}>{cartao.nome}</span>
      <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{cartao.quem}</span>
      {esc && estreito ? <span style={{ color: T.brasaNoPergaminho, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{W.estaContinua}</span> : null}
    </div>
  );
  const linhas = (
    <div className="flex flex-col" style={{ gap: 4, borderTop: `1px solid ${T.tintaDoPergaminhoDim}`, paddingTop: 8 }}>
      {cartao.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} sobre="papel" />)}
      {cartao.maisRecente ? <NotaDoMestre tipo="ganho">{W.maisRecente}</NotaDoMestre> : null}
      {esc && !estreito ? <span style={{ color: T.brasaNoPergaminho, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{W.estaContinua}</span> : null}
    </div>
  );
  return (
    <div ref={refCartao} role="radio" aria-checked={esc} aria-label={cartao.rotulo} tabIndex={tabIndex} data-origem={cartao.origem} className="tv-mesa-foco"
      onClick={() => aoEscolher && aoEscolher(cartao.origem)}
      onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (aoEscolher) aoEscolher(cartao.origem); } }}
      style={{ cursor: "pointer", borderRadius: C.raio, padding: C.enchimento, flex: 1, minWidth: 0,
        background: esc ? T.ossoLume : T.pergaminho, border: esc ? `${C.bordaEscolhida}px solid ${T.tintaDoPergaminho}` : `${C.bordaLivre}px solid ${T.pergaminhoBorda}`,
        boxShadow: esc ? SOMBRA_DA_MESA.erguido : SOMBRA_DA_MESA.pousado, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <span aria-hidden="true" style={{ flex: "none" }}><CartaDoHeroi heroi={cartao.heroi} escala={retrato / CARTA_DO_HEROI.largura} rodada={false} /></span>
        {estreito ? cabeca : <div className="flex flex-col" style={{ gap: 8, flex: 1, minWidth: 0 }}>{cabeca}{linhas}</div>}
      </div>
      {estreito ? linhas : null}
    </div>
  );
}

/* ---------------- A PORTA DA CASA ----------------
   O portal no body, o véu do escudo, role=dialog e aria-modal nomeados pelo
   título, o foco que entra no primeiro controle (ou em [data-casa-foco]),
   fica preso e volta para a porta que abriu; Esc é a saída (§2, §14). O toque
   no véu só fecha quando `fecharNoVeu` (a folha diz se há algo escrito).
   `children`: um elemento, ou uma função ({ telefone }) → elemento. */
const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
export function telefoneNaJanela() {
  try { return window.innerWidth < F.quebra; } catch (e) { return false; }
}
export function PortaDaCasa({ aberta = false, aoFechar = null, idTitulo, fecharNoVeu = true, refDevolver = null, children }) {
  const caixa = React.useRef(null);
  const [telefone, setTelefone] = React.useState(telefoneNaJanela);
  React.useEffect(() => {
    const medir = () => setTelefone(telefoneNaJanela());
    try { window.addEventListener("resize", medir); } catch (e) { /* segue */ }
    return () => { try { window.removeEventListener("resize", medir); } catch (e) { /* segue */ } };
  }, []);
  React.useEffect(() => {
    if (!aberta) return undefined;
    let antes = null;
    try { antes = document.activeElement; } catch (e) { antes = null; }
    const t = setTimeout(() => {
      try {
        const c = caixa.current;
        const alvo = c && (c.querySelector("[data-casa-foco]") || c.querySelector(FOCAVEIS));
        if (alvo) alvo.focus();
      } catch (e) { /* segue */ }
    }, 0);
    return () => {
      clearTimeout(t);
      try { const volta = (refDevolver && refDevolver.current) || antes; if (volta && volta.focus) volta.focus(); } catch (e) { /* segue */ }
    };
  }, [aberta]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!aberta || typeof document === "undefined") return null;
  const tecla = (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (aoFechar) aoFechar(); return; }
    if (e.key !== "Tab") return;
    try {
      const lista = [...caixa.current.querySelectorAll(FOCAVEIS)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!lista.length) return;
      const primeiro = lista[0], ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    } catch (er) { /* o Tab segue o caminho de sempre */ }
  };
  const conteudo = typeof children === "function" ? children({ telefone }) : children;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={idTitulo} data-casa="aberta" onKeyDown={tecla}
      style={{ position: "fixed", inset: 0, zIndex: 85, display: "flex", alignItems: telefone ? "flex-start" : "center", justifyContent: "center", padding: telefone ? F.margemCelular : 0 }}>
      <style>{CSS_DA_CASA}</style>
      <div aria-hidden="true" className="tv-casa-veu" onClick={() => { if (fecharNoVeu && aoFechar) aoFechar(); }} style={{ position: "absolute", inset: 0, background: alfa(T.couroBaixo, ESCUDO_DO_MESTRE.veu) }} />
      <div ref={caixa} className="tv-casa-folha" style={{ position: "relative", display: "flex", gap: F.entre, alignItems: "center", maxWidth: "100%", maxHeight: "100%" }}>
        {conteudo}
      </div>
    </div>,
    document.body,
  );
}

/* a folha de estilo da casa, para quem a desenha fora da porta (o pé fechado) */
export function EstiloDaCasa() {
  return <style>{CSS_DA_CASA}</style>;
}
