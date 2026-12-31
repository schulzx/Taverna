/* ============================================================
   A SALA A DOIS — AS TELAS (pacote ST, 18/12/2026) — Taverna

   formas.md §«SA · a sala a dois», quadros F8 A a F. Fora do App.jsx: cada
   componente recebe estado e devolve intenções por props. Nenhum chama rede,
   lê o armazenamento ou conhece o transporte; quem fala com a sala é o App
   (e os pacotes do motor A a G, que montam estes pedaços).

   O CONTRATO (props)

   PainelJogarADois — a folha «Jogar a dois» (A3, A4), dentro da PortaDaCasa
   · codigo (o que está no campo) · fase: "escrevendo" | "batendo" | "cheia"
   · batendoDesde · agora, fusoMin (sem agora: o relógio vivo, só batendo)
   · cobranca (a chave da cobrança) · podeAbrir (vereditoDaSala do plano)
   · lembrada: { codigo, fechaEm } | null · telefone, idTitulo
   · aoMudarCodigo(codigoLido) · aoEntrar(codigo) · aoTrocarCodigo() ·
     aoAbrir() · aoVerAssinatura() · aoVoltarASala(codigo) · aoVoltar()

   PainelSaguao — o saguão (B1 a B4), a mesma tela para os dois
   · sala (sala.js) · eu (o id deste aparelho) · mundoPronto · fechaEm ·
     agora, fusoMin · presencaDaDupla (presencaDe) · copiadoEm (opcional:
     sem ele a tela guarda o «Copiado» sozinha por 4 s) · telefone
   · aoCopiar(codigo) · aoComecar() · aoMontar() · aoSair()

   PainelSairDaSala — os quatro vereditos (B5), na folha de 359
   · souQuemAbriu · andando · codigo · dupla: { nome, sexo } · eu: { nome,
     sexo } · fechaEm · agora, fusoMin · telefone, idTitulo
   · aoConfirmar() · aoFicar() (o vínculo de baixo, «Voltar» e Esc)

   PeEmSala — o pé da página em sala (C, D, E2): NESTE TURNO, a fala por
   cima das propostas, «seguir sem», a mesa parou, a nota do turno que saiu
   · entrada (a de oPeEmSala) · telefone · children (o pé de sempre)
   · aoReescrever() · aoSeguirSem() · aoVoltarAoMenu() · aoAbrirDiario() ·
     aoAbrirCodex()

   TiraDaRodada — a mão fechada na vez da dupla (F1, F1b)
   · entrada (a de aTiraDaRodada) · telefone · aoSeguirSem()

   RecusaNaPagina (E3) · NotaDoCartaoDoDono (E1) · NotaEmGuarda (F3)
   ============================================================ */
import React from "react";
import { T, FOLHA_DA_CASA, PECAS_DA_CASA, MEDIDAS_DA_SALA, SOMBRA_DA_MESA, GLIFOS_DA_CHEGADA, alfa } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { NotaDoMestre } from "./pecas-da-mesa.jsx";
import { Vinculo, BotaoDaMesa } from "./painel-chegada.jsx";
import { FolhaDaCasa, CampoDePapel, LinhaDeRecibo, AcaoDaCasa, NotaDaCasa, FraseDaCasa, SecaoDaCasa, PropostaComPreco } from "./pecas-da-casa.jsx";
import { useRelogioDaCasa } from "./painel-entrar.jsx";
import { CodigoDaSala, FalaAEspera, LugarAMesa, NomeDaFala, EstiloDaSala } from "./pecas-da-sala.jsx";
import {
  vistaDaFolha, vistaDoSaguao, vereditoDeSair, oPeEmSala, aTiraDaRodada, lerOCodigo, anuncioDaFala,
  notaDaRecusa, notaDoCartaoDoDono, notaEmGuarda, fusoDaSala, A_PRESENCA_NA_TELA, PALAVRAS_DA_SALA,
} from "./a-sala-na-tela.js";

const W = PALAVRAS_DA_SALA;
const M = MEDIDAS_DA_SALA;
const relogioDe = (agora, vivo) => (agora == null ? vivo : agora);
const SO_LEITOR = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", margin: 0, whiteSpace: "nowrap" };

/* o ícone do cabeçalho das folhas da sala: duas cartas, a segunda cadeira */
export function IconeDaSala({ lado = PECAS_DA_CASA.chave.noCabecalho }) {
  return (
    <svg aria-hidden="true" width={lado} height={lado} viewBox="0 0 56 56" style={{ flex: "none" }}>
      <g fill="none" stroke={T.latao} strokeWidth="1.6" strokeLinejoin="round">
        <rect x="9" y="12" width="22" height="31" rx="3" transform="rotate(-10 20 27)" fill={T.couro} />
        <rect x="23" y="11" width="22" height="31" rx="3" transform="rotate(8 34 26)" fill={T.couro} />
        <path d="M34 20L39 26L34 32L29 26Z" />
      </g>
    </svg>
  );
}

/* o divisor «ou» e o erro do campo, como na folha de entrar */
function Ou() {
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ flex: 1, height: 1, background: T.latao }} />
      <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{W.ou}</span>
      <span style={{ flex: 1, height: 1, background: T.latao }} />
    </div>
  );
}
function ErroDoCampo({ id, texto }) {
  return (
    <p id={id} role="alert" style={{ margin: 0, display: "flex", gap: 8, alignItems: "flex-start", color: T.ink, ...letraDaMesa("notaDoMestre") }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" style={{ flex: "none", marginTop: 3 }}>
        <path d="M2 2l10 10M12 2L2 12" stroke={T.lacreLume} strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{texto}</span>
    </p>
  );
}

/* o recibo «A ASSINATURA» com a caixa do preço VAZIA (A4·5): nenhum número de preço */
export function ReciboSemPreco({ recibo = null }) {
  if (!recibo) return null;
  const R = PECAS_DA_CASA.reciboDaAssinatura, L = PECAS_DA_CASA.lugarDoPreco;
  return (
    <div data-recibo-sem-preco="sim" className="flex flex-col" style={{ gap: 8, background: T.pergaminho, borderRadius: R.raio, padding: R.enchimento }}>
      <h4 style={{ margin: 0, color: T.tintaDoPergaminho, ...letraDaMesa("nome"), textTransform: "uppercase" }}>{recibo.titulo}</h4>
      {recibo.linhas.map((l, i) => (
        <div key={i} className="flex flex-col" style={{ gap: 2 }}>
          <LinhaDeRecibo rotulo={l.rotulo} valor={l.valor} sobre="papel" />
          {l.nota ? <NotaDaCasa sobre="papel">{l.nota}</NotaDaCasa> : null}
        </div>
      ))}
      <div style={{ borderTop: `1px solid ${T.tintaDoPergaminhoDim}`, paddingTop: 8, display: "flex", alignItems: "center", gap: 12 }}>
        <span data-lugar-do-preco="" style={{ width: L.largura, height: L.alto, boxSizing: "border-box", border: `1px dashed ${T.tintaDoPergaminhoDim}`, borderRadius: 3, display: "inline-flex", alignItems: "center", justifyContent: "center", color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{recibo.lugarDoPreco}</span>
        <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{recibo.porMes}</span>
      </div>
    </div>
  );
}

/* ---------------- A FOLHA «JOGAR A DOIS» (A3, A4) ---------------- */
export function CorpoDeJogarADois({ vista, ids, aoMudarCodigo, aoEntrar, aoTrocarCodigo, aoAbrir, aoVerAssinatura, aoVoltarASala }) {
  const v = vista;
  const intencao = {
    entrar: () => { if (aoEntrar && lerOCodigo(v.codigo).completo) aoEntrar(v.codigo); },
    trocar: aoTrocarCodigo, abrir: aoAbrir, verAssinatura: aoVerAssinatura,
    voltarASala: () => { if (aoVoltarASala) aoVoltarASala(v.lembrada); },
  };
  const mudar = (valor) => { if (aoMudarCodigo) aoMudarCodigo(lerOCodigo(valor).codigo); };
  const temErro = v.blocos.some((b) => b.tipo === "erro");
  return (
    <div className="tv-casa-corpo flex flex-col" data-corpo="jogar-a-dois" data-estado={v.estado} style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
      {v.blocos.map((b, i) => {
        if (b.tipo === "frase") return b.anuncio ? <div key={i} role="status"><FraseDaCasa>{b.texto}</FraseDaCasa></div> : <FraseDaCasa key={i}>{b.texto}</FraseDaCasa>;
        if (b.tipo === "secao") return <SecaoDaCasa key={i} titulo={b.texto} />;
        if (b.tipo === "rotulo") return <span key={i} id={ids.rotulo} style={{ color: T.inkMeio, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{b.texto}</span>;
        if (b.tipo === "campo") {
          return (
            <CampoDePapel key={i} id={ids.campo} rotuloId={v.blocos.some((x) => x.tipo === "rotulo") ? ids.rotulo : ids.outro} descritoPor={temErro ? ids.erro : undefined}
              valor={v.campo.valor} estado={v.campo.estado} convite={v.campo.convite} tipo="texto" aoMudar={mudar} aoEnter={intencao.entrar} />
          );
        }
        if (b.tipo === "acao") return <AcaoDaCasa key={i} rotulo={b.rotulo} papel={b.papel} nota={b.nota || ""} aoTocar={b.papel === "impedido" ? null : intencao[b.id]} />;
        if (b.tipo === "nota") return <NotaDaCasa key={i}>{b.texto}</NotaDaCasa>;
        if (b.tipo === "recibo") return <LinhaDeRecibo key={i} rotulo={b.rotulo} valor={b.valor} />;
        if (b.tipo === "erro") return <ErroDoCampo key={i} id={ids.erro} texto={b.texto} />;
        if (b.tipo === "ou") return <Ou key={i} />;
        if (b.tipo === "assinatura") return <ReciboSemPreco key={i} recibo={b.recibo} />;
        return null;
      })}
    </div>
  );
}

export function PainelJogarADois({ codigo = "", fase = "escrevendo", batendoDesde = null, agora = null, fusoMin = null, cobranca = false, podeAbrir = true, lembrada = null,
  telefone = false, idTitulo = "sala-jogar-a-dois-titulo",
  aoMudarCodigo = null, aoEntrar = null, aoTrocarCodigo = null, aoAbrir = null, aoVerAssinatura = null, aoVoltarASala = null, aoVoltar = null }) {
  const base = React.useId();
  const vivo = useRelogioDaCasa(agora == null && fase === "batendo");
  const relogio = relogioDe(agora, vivo);
  const vista = vistaDaFolha({ codigo, fase, batendoDesde, agora: relogio, fusoMin: fusoDaSala(fusoMin, relogio), cobranca, podeAbrir, lembrada });
  const comLembrada = { ...vista, lembrada: lembrada && lembrada.codigo ? String(lembrada.codigo).toUpperCase() : "" };
  const ids = { rotulo: base + "-rotulo", campo: base + "-campo", erro: base + "-erro", outro: base + "-outro" };
  return (
    <FolhaDaCasa casa={vista.casa} titulo={vista.titulo} idTitulo={idTitulo} icone={<IconeDaSala />} saida={vista.voltar} aoSair={aoVoltar} telefone={telefone}
      largura={telefone ? FOLHA_DA_CASA.larguras.celular : FOLHA_DA_CASA.larguras.uma}>
      <span id={ids.outro} style={SO_LEITOR}>{W.outroCodigo}</span>
      <CorpoDeJogarADois vista={comLembrada} ids={ids} aoMudarCodigo={aoMudarCodigo} aoEntrar={aoEntrar} aoTrocarCodigo={aoTrocarCodigo}
        aoAbrir={aoAbrir} aoVerAssinatura={aoVerAssinatura} aoVoltarASala={aoVoltarASala} />
    </FolhaDaCasa>
  );
}

/* ---------------- O SAGUÃO (B1 a B4) ---------------- */
function OQueFalta({ vista }) {
  return (
    <section aria-label={vista.oQueFalta} className="flex flex-col" style={{ gap: 4, width: "100%", maxWidth: M.saguao.larguraDoMeio }}>
      <span aria-hidden="true" style={{ color: T.ink, ...letraDaMesa("rotulo"), textTransform: "uppercase", textAlign: "center" }}>{vista.oQueFalta}</span>
      {vista.falta.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
    </section>
  );
}
function CopiarOCodigo({ vista, aoCopiar }) {
  return (
    <div className="flex flex-col" style={{ gap: 6, alignItems: "center" }}>
      <span style={{ minHeight: M.alvo.copiar, display: "inline-flex" }}><BotaoDaMesa onClick={aoCopiar}>{vista.copiar.rotulo}</BotaoDaMesa></span>
      <span role="status" style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre"), textAlign: "center" }}>{vista.copiar.nota}</span>
    </div>
  );
}
export function PainelSaguao({ sala = null, eu = "", mundoPronto = true, fechaEm = null, agora = null, fusoMin = null, presencaDaDupla = null, copiadoEm = null, telefone = false,
  aoCopiar = null, aoComecar = null, aoMontar = null, aoSair = null }) {
  const [copiadoAqui, setCopiadoAqui] = React.useState(null);
  React.useEffect(() => {
    if (copiadoAqui == null) return undefined;
    const t = setTimeout(() => setCopiadoAqui(null), A_PRESENCA_NA_TELA.copiadoMs);
    return () => clearTimeout(t);
  }, [copiadoAqui]);
  const relogio = agora == null ? Date.now() : agora;
  const vista = vistaDoSaguao({ sala, eu, mundoPronto, fechaEm, agora: relogio, fusoMin: fusoDaSala(fusoMin, relogio), presencaDaDupla, copiadoEm: copiadoEm != null ? copiadoEm : copiadoAqui });
  const codigo = vista.codigo ? vista.codigo.grupos.join("") : "";
  const copiar = () => { if (aoCopiar) aoCopiar(codigo); setCopiadoAqui(agora == null ? Date.now() : agora); };
  const intencao = { comecar: aoComecar, montar: aoMontar };
  const b = vista.botao;
  const botao = <AcaoDaCasa rotulo={b.rotulo} papel={b.papel} nota={b.nota} aoTocar={b.papel === "impedido" ? null : intencao[b.id]} />;
  const sair = (
    <div style={{ display: "flex", alignItems: "flex-start", flexDirection: telefone ? "row" : "column", gap: telefone ? 10 : 2 }}>
      <Vinculo onClick={aoSair}>{vista.sair.rotulo}</Vinculo>
      <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre"), paddingTop: telefone ? 12 : 0 }}>{vista.sair.nota}</span>
    </div>
  );
  const cabeca = (
    <header className="flex flex-col" style={{ gap: 4, alignItems: "center", textAlign: "center" }}>
      <span style={{ color: T.inkMeio, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{vista.rotulo}</span>
      <h1 style={{ margin: 0, color: T.amberSoft, ...letraDaMesa(telefone ? "lugar" : "titulo"), textTransform: "uppercase" }}>{vista.titulo}</h1>
      <p style={{ margin: 0, color: T.ink, ...letraDaMesa(telefone ? "notaDoMestre" : "proposta") }}>{vista.frase}</p>
    </header>
  );
  if (telefone) {
    return (
      <main data-saguao={vista.souQuemAbriu ? "abriu" : "entrou"} className="tv-sala-troca flex flex-col" style={{ gap: 14, alignItems: "center", width: "100%", padding: "16px 12px" }}>
        <EstiloDaSala />
        {cabeca}
        <CodigoDaSala codigo={codigo} tamanho="celular" />
        <CopiarOCodigo vista={vista} aoCopiar={copiar} />
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>{vista.lugares.map((l) => <LugarAMesa key={l.lado} lugar={l} telefone />)}</div>
        <OQueFalta vista={vista} />
        <div style={{ width: "100%" }}>{botao}</div>
        <div style={{ alignSelf: "stretch" }}>{sair}</div>
      </main>
    );
  }
  return (
    <main data-saguao={vista.souQuemAbriu ? "abriu" : "entrou"} className="tv-sala-troca flex flex-col" style={{ gap: 24, alignItems: "center", width: "100%", maxWidth: M.saguao.largura, padding: "24px 40px", boxSizing: "border-box" }}>
      <EstiloDaSala />
      {cabeca}
      <div style={{ display: "flex", gap: M.saguao.entreColunas, alignItems: "flex-start", justifyContent: "center" }}>
        <LugarAMesa lugar={vista.lugares[0]} />
        <div className="flex flex-col" style={{ gap: 12, alignItems: "center", width: M.saguao.larguraDoMeio, paddingTop: 40 }}>
          <CodigoDaSala codigo={codigo} />
          <CopiarOCodigo vista={vista} aoCopiar={copiar} />
        </div>
        <LugarAMesa lugar={vista.lugares[1]} />
      </div>
      <OQueFalta vista={vista} />
      <div style={{ width: M.lugar.largura }}>{botao}</div>
      <div style={{ alignSelf: "flex-start" }}>{sair}</div>
    </main>
  );
}

/* ---------------- SAIR: OS QUATRO VEREDITOS (B5) ---------------- */
export function PainelSairDaSala({ souQuemAbriu = false, andando = false, codigo = "", dupla = null, eu = null, fechaEm = null, agora = null, fusoMin = null,
  telefone = false, idTitulo = "sala-sair-titulo", aoConfirmar = null, aoFicar = null }) {
  const relogio = agora == null ? Date.now() : agora;
  const v = vereditoDeSair({ souQuemAbriu, andando, codigo, dupla, eu, fechaEm, agora: relogio, fusoMin: fusoDaSala(fusoMin, relogio) });
  return (
    <FolhaDaCasa casa={v.casa} titulo={v.titulo} idTitulo={idTitulo} icone={<IconeDaSala />} saida={v.voltar} aoSair={aoFicar} telefone={telefone} largura={FOLHA_DA_CASA.larguras.celular}>
      <div className="tv-casa-corpo flex flex-col" data-corpo="sair" data-veredito={v.id} style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
        <FraseDaCasa>{v.frase}</FraseDaCasa>
        {v.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
        <AcaoDaCasa rotulo={v.botao.rotulo} papel={v.botao.papel} aoTocar={aoConfirmar} />
        <div style={{ display: "flex", justifyContent: "center" }}><Vinculo onClick={aoFicar}>{v.ficar}</Vinculo></div>
      </div>
    </FolhaDaCasa>
  );
}

/* ---------------- O PÉ EM SALA (C, D, E2) ----------------
   Nenhum estado da sala cobre a prosa: tudo mora no pé (§1.2). Só a TROCA de
   estado é região viva; o contador de segundos não. */
const RotuloDoPe = ({ children }) => <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{children}</span>;
function APenaPousada({ titulo }) {
  return (
    <h2 role="status" style={{ margin: 0, display: "flex", alignItems: "center", gap: 10, color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d={GLIFOS_DA_CHEGADA.pena} fill="none" stroke={T.tintaDoPergaminhoDim} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {titulo}
    </h2>
  );
}
export function PeEmSala({ entrada = null, telefone = false, aoReescrever = null, aoSeguirSem = null, aoVoltarAoMenu = null, aoAbrirDiario = null, aoAbrirCodex = null, children = null }) {
  const p = oPeEmSala(entrada);
  let corpo;
  if (p.modo === "saiu") {
    corpo = <NotaDoMestre tipo="regra">{p.nota}</NotaDoMestre>;
  } else if (p.modo === "mesaParou") {
    const vinculos = [aoAbrirDiario, aoAbrirCodex];
    corpo = (
      <section data-mesa-parou={p.anuncio} className="flex flex-col" style={{ gap: 10 }}>
        <APenaPousada titulo={p.titulo} />
        <FraseDaCasa sobre="papel">{p.porque}</FraseDaCasa>
        <NotaDaCasa sobre="papel">{p.fazer}</NotaDaCasa>
        <PropostaComPreco texto={p.sair.texto} preco={p.sair.preco} aoTocar={aoVoltarAoMenu} />
        <nav className="flex flex-wrap" style={{ gap: 12 }}>{p.abertos.map((x, i) => <Vinculo key={x} sobrePapel onClick={vinculos[i]}>{x}</Vinculo>)}</nav>
      </section>
    );
  } else if (p.modo === "nesteTurno") {
    const [minha, dela] = p.linhas;
    corpo = (
      <section aria-label={p.titulo} data-neste-turno={dela.estado} className="flex flex-col" style={{ gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <RotuloDoPe>{p.titulo}</RotuloDoPe>
          <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{p.cabecalho}{p.cartao ? " " + p.cartao : ""}</span>
        </div>
        <FalaAEspera fala={minha} telefone={telefone} aoReescrever={aoReescrever} />
        {p.nota ? <NotaDaCasa sobre="papel">{p.nota}</NotaDaCasa> : null}
        <FalaAEspera fala={dela} telefone={telefone} />
        <span aria-live="polite" style={SO_LEITOR}>{anuncioDaFala(dela)}</span>
        {p.seguirSem ? (
          <div className="flex flex-col" style={{ gap: 6 }}>
            <PropostaComPreco texto={p.seguirSem.texto} preco={p.seguirSem.preco} aoTocar={aoSeguirSem} />
            {p.seguirSem.nota ? <NotaDaCasa sobre="papel">{p.seguirSem.nota}</NotaDaCasa> : null}
          </div>
        ) : null}
      </section>
    );
  } else {
    corpo = (
      <>
        {p.porCima ? <FalaAEspera fala={p.porCima} telefone={telefone} /> : null}
        <span aria-live="polite" style={SO_LEITOR}>{anuncioDaFala(p.porCima)}</span>
        {children}
      </>
    );
  }
  return (
    <div key={p.modo} data-pe-em-sala={p.modo} className="tv-sala-troca flex flex-col" style={{ gap: 10 }}>
      <EstiloDaSala />
      {corpo}
    </div>
  );
}

/* ---------------- A TIRA DA RODADA (F1, F1b) ---------------- */
export function TiraDaRodada({ entrada = null, telefone = false, aoSeguirSem = null }) {
  const tira = aTiraDaRodada(entrada);
  if (!tira) return null;
  const [minha, dela] = tira.linhas;
  return (
    <section aria-label={tira.titulo} data-tira-da-rodada={dela.estado} className="tv-sala-troca"
      style={{ minHeight: M.tira.altoMin, background: T.pergaminho, borderRadius: 4, padding: 16, boxSizing: "border-box", display: "flex", gap: 16, flexDirection: telefone ? "column" : "row" }}>
      <EstiloDaSala />
      <div className="flex flex-col" style={{ gap: 8, flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <RotuloDoPe>{tira.titulo}</RotuloDoPe>
          {tira.seguirSem ? null : <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{tira.frase}</span>}
        </div>
        <FalaAEspera fala={minha} telefone={telefone} />
        <FalaAEspera fala={dela} telefone={telefone} />
        <span aria-live="polite" style={SO_LEITOR}>{anuncioDaFala(dela)}</span>
      </div>
      {tira.seguirSem ? <div style={{ flex: "none", width: telefone ? "100%" : 300 }}><PropostaComPreco texto={tira.seguirSem.texto} preco={tira.seguirSem.preco} aoTocar={aoSeguirSem} /></div> : null}
    </section>
  );
}

/* ---------------- O CARTÃO, A RECUSA, A GUARDA (E1, E3, F3) ---------------- */

/* E1 · por baixo do cartão, na tela do dono */
export function NotaDoCartaoDoDono({ nomeDaDupla = "" }) {
  return nomeDaDupla ? <NotaDaCasa sobre="papel">{notaDoCartaoDoDono(nomeDaDupla)}</NotaDaCasa> : null;
}

/* E3 · as duas falas com o nome à frente, na ordem em que chegaram, e a nota do Mestre */
export function RecusaNaPagina({ falas = [], oQue = "", nome = "", escreveu = "" }) {
  const nota = notaDaRecusa({ oQue, nome, escreveu });
  const lista = Array.isArray(falas) ? falas.filter((f) => f && f.texto) : [];
  return (
    <div data-recusa="" className="flex flex-col" style={{ gap: 8 }}>
      {lista.map((f, i) => (
        <p key={i} style={{ margin: 0, paddingLeft: 10, borderLeft: `2px solid ${alfa(T.tintaDoPergaminhoDim, 0.6)}`, color: T.tintaDoPergaminhoMeio, ...letraDaMesa("falaDoJogador") }}>
          <NomeDaFala nome={f.nome} />{f.texto}
        </p>
      ))}
      {nota ? <NotaDoMestre tipo="regra">{nota}</NotaDoMestre> : null}
    </div>
  );
}

/* F3 · sobre o tapete, por uma rodada */
export function NotaEmGuarda({ nome = "" }) {
  const t = notaEmGuarda(nome);
  const N = M.notaNoTapete;
  return t ? (
    <div style={{ padding: `${N.respiroY}px ${N.respiroX}px`, borderRadius: N.raio, background: T.ossoLume, boxShadow: SOMBRA_DA_MESA.peca }}>
      <NotaDoMestre tipo="regra">{t}</NotaDoMestre>
    </div>
  ) : null;
}
