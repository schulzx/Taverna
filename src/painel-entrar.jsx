/* ============================================================
   ENTRAR (pacote CT2a, 17/12/2026) — Taverna

   A folha de entrar: link por e-mail e Google, sem senha (formas.md §«CT»
   §5, quadros 370:23759 a 370:23964). Recebe o estado da entrada
   (a-conta.js: entradaNova e as transições) e devolve intenções; quem fala
   com o serviço de contas é o App. Nada aqui chama rede, lê o
   armazenamento ou nomeia provedor.

   O CONTRATO (props)
   · estado        — o estado da entrada (a-conta.js). null vale o vazio.
   · resumo        — resumoDoDireito (para o estado 9, «aberta pelo limite»).
   · agora, fusoMin — o relógio e o fuso (sem eles: o relógio vivo e o fuso
                     do aparelho; a contagem «em 48 s» anda sozinha).
   · telefone, idTitulo
   · aoMudarEmail(valor) · aoPedirOLink() (o principal e Enter no campo) ·
     aoContinuarComOGoogle() · aoUsarOutroEmail() · aoVoltar() (a saída e
     Esc, pela porta) · aoVoltarAMesa() (estado «entrou») · aoAbrirTermos() ·
     aoAbrirPrivacidade()
   A porta (pecas-da-casa.jsx, PortaDaCasa) põe a folha no ar; o véu só
   fecha quando nada está escrito (fecharNoVeu = !estado.email).
   ============================================================ */
import React from "react";
import { T, FOLHA_DA_CASA, alfa } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { Vinculo } from "./painel-chegada.jsx";
import { FolhaDaCasa, BotaoDoGoogle, CampoDePapel, LinhaDeRecibo, CartaLacrada, AcaoDaCasa, NotaDaCasa, FraseDaCasa, ChaveDaCasa } from "./pecas-da-casa.jsx";
import { vistaDaEntrada, fusoDoAparelho, PALAVRAS_DA_ENTRADA } from "./a-conta.js";

const W = PALAVRAS_DA_ENTRADA;

/* o relógio vivo: anda de segundo em segundo só enquanto `ativo` */
export function useRelogioDaCasa(ativo) {
  const [agora, setAgora] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!ativo) return undefined;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ativo]);
  return agora;
}

/* o divisor «ou»: régua · itálico · régua */
function Ou() {
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ flex: 1, height: 1, background: T.latao }} />
      <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{W.ou}</span>
      <span style={{ flex: 1, height: 1, background: T.latao }} />
    </div>
  );
}
const Regua = () => <div aria-hidden="true" style={{ height: 1, background: alfa(T.latao, FOLHA_DA_CASA.reguaDaSecao) }} />;

/* a cruz do erro (lacreLume) + a frase em ink, ligada ao campo e anunciada */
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

function CampoDoEmail({ vista, ids, aoMudarEmail, aoPedirOLink }) {
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      <span id={ids.rotulo} style={{ color: T.inkMeio, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{W.rotuloEmail}</span>
      <CampoDePapel id={ids.campo} rotuloId={ids.rotulo} descritoPor={vista.erro ? ids.erro : undefined} valor={vista.campo.valor} estado={vista.campo.estado}
        convite={W.convite} aoMudar={aoMudarEmail} aoEnter={aoPedirOLink} />
      {vista.erro ? <ErroDoCampo id={ids.erro} texto={vista.erro} /> : null}
    </div>
  );
}

/* O CORPO, puro de props: o que a vista manda desenhar */
export function CorpoDeEntrar({ vista, ids, aoMudarEmail, aoPedirOLink, aoContinuarComOGoogle, aoUsarOutroEmail, aoVoltarAMesa, aoAbrirTermos, aoAbrirPrivacidade }) {
  const v = vista;
  const botao = v.botao ? <AcaoDaCasa rotulo={v.botao.rotulo} papel={v.botao.papel} nota={v.botao.razao || ""} aoTocar={aoPedirOLink} /> : null;
  if (v.corpo === "enviado") {
    return (
      <div className="tv-casa-corpo flex flex-col" data-corpo="enviado" style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
        {v.frases.map((f, i) => <FraseDaCasa key={i} forte={f.voz === "forte"}>{f.texto}</FraseDaCasa>)}
        {v.recibo.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
        {v.depois.map((f, i) => <NotaDaCasa key={i}>{f.texto}</NotaDaCasa>)}
        <Regua />
        {botao}
        <p role="status" className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", margin: 0 }}>{v.anuncio || ""}</p>
        <div><Vinculo onClick={aoUsarOutroEmail}>{W.outroEmail}</Vinculo></div>
      </div>
    );
  }
  if (v.corpo === "entrou") {
    return (
      <div className="tv-casa-corpo flex flex-col" data-corpo="entrou" style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
        {v.frases.map((f, i) => <FraseDaCasa key={i} forte={f.voz === "forte"}>{f.texto}</FraseDaCasa>)}
        {v.recibo.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
        {v.depois.map((f, i) => <NotaDaCasa key={i}>{f.texto}</NotaDaCasa>)}
        <AcaoDaCasa rotulo={W.voltarAMesa} papel="principal" aoTocar={aoVoltarAMesa} />
      </div>
    );
  }
  if (v.corpo === "vencido") {
    return (
      <div className="tv-casa-corpo flex flex-col" data-corpo="vencido" style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
        {v.frases.map((f, i) => <FraseDaCasa key={i}>{f.texto}</FraseDaCasa>)}
        <CampoDoEmail vista={v} ids={ids} aoMudarEmail={aoMudarEmail} aoPedirOLink={aoPedirOLink} />
        {botao}
        <Ou />
        <BotaoDoGoogle rotulo={W.google} aoTocar={aoContinuarComOGoogle} />
      </div>
    );
  }
  return (
    <div className="tv-casa-corpo flex flex-col" data-corpo="formulario" data-estado={v.estado} style={{ gap: FOLHA_DA_CASA.entreBlocos }}>
      <FraseDaCasa>{v.frases[0].texto}</FraseDaCasa>
      <NotaDaCasa>{v.frases[1].texto}</NotaDaCasa>
      <BotaoDoGoogle rotulo={W.google} aoTocar={aoContinuarComOGoogle} foco />
      <Ou />
      <CampoDoEmail vista={v} ids={ids} aoMudarEmail={aoMudarEmail} aoPedirOLink={aoPedirOLink} />
      {botao}
      {v.depois.map((f, i) => <NotaDaCasa key={i}>{f.texto}</NotaDaCasa>)}
      <Regua />
      <NotaDaCasa>{W.guarda}</NotaDaCasa>
      <div className="flex flex-wrap" style={{ gap: 16 }}>
        <Vinculo onClick={aoAbrirTermos}>{W.termos}</Vinculo>
        <Vinculo onClick={aoAbrirPrivacidade}>{W.privacidade}</Vinculo>
      </div>
    </div>
  );
}

/* A FOLHA */
export function PainelEntrar({ estado = null, resumo = null, agora = null, fusoMin = null, telefone = false, idTitulo = "casa-entrar-titulo",
  aoMudarEmail = null, aoPedirOLink = null, aoContinuarComOGoogle = null, aoUsarOutroEmail = null, aoVoltar = null, aoVoltarAMesa = null, aoAbrirTermos = null, aoAbrirPrivacidade = null }) {
  const base = React.useId();
  const fase = estado && typeof estado === "object" ? estado.fase : "";
  const vivo = useRelogioDaCasa(agora == null && fase === "enviado");
  const relogio = agora == null ? vivo : agora;
  const fuso = fusoMin == null ? fusoDoAparelho(relogio) : fusoMin;
  const vista = vistaDaEntrada(estado, { agora: relogio, fusoMin: fuso, resumo });
  const ids = { rotulo: base + "-rotulo", campo: base + "-campo", erro: base + "-erro" };
  /* a troca de corpo leva o foco ao título (§14): «O link foi enviado», «Você entrou» */
  React.useEffect(() => {
    if (vista.corpo !== "enviado" && vista.corpo !== "entrou") return;
    try { const h = document.getElementById(idTitulo); if (h) h.focus(); } catch (e) { /* segue */ }
  }, [vista.corpo]); // eslint-disable-line react-hooks/exhaustive-deps
  const icone = vista.chave === "carta" ? <CartaLacrada /> : <ChaveDaCasa estado={vista.chave} />;
  return (
    <FolhaDaCasa casa={vista.casa} titulo={vista.titulo} idTitulo={idTitulo} icone={icone} saida={W.voltar} aoSair={aoVoltar} telefone={telefone}
      largura={telefone ? FOLHA_DA_CASA.larguras.celular : FOLHA_DA_CASA.larguras.uma} focoNoTitulo={vista.corpo === "enviado" || vista.corpo === "entrou"}>
      <CorpoDeEntrar vista={vista} ids={ids} aoMudarEmail={aoMudarEmail} aoPedirOLink={aoPedirOLink} aoContinuarComOGoogle={aoContinuarComOGoogle}
        aoUsarOutroEmail={aoUsarOutroEmail} aoVoltarAMesa={aoVoltarAMesa} aoAbrirTermos={aoAbrirTermos} aoAbrirPrivacidade={aoAbrirPrivacidade} />
    </FolhaDaCasa>
  );
}
