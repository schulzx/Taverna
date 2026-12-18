/* ============================================================
   A CONTA (pacote CT2a, 17/12/2026) — Taverna

   A folha «A conta» (formas.md §«CT» §6, quadros 372:24210 a 372:25147):
   quem, HOJE À MESA, O PLANO, A CAMPANHA e SAIR; para quem não entrou, a
   mesma folha é «VISITANTE». Na mesa são duas folhas (460 + 336); no
   celular, uma só, na mesma ordem. Os dois vereditos (cancelar a
   assinatura, apagar a conta) trocam a folha por outra, e «Voltar» devolve.

   O CONTRATO (props) — estado entra, intenção sai; nada de rede, de
   armazenamento ou de provedor:
   · email (""/null = visitante), resumo (resumoDoDireito), assinatura
     ({ renova } | null), preco (null = sem preço: nenhuma porta de
     assinar), salaADois (bool: a linha da sala só quando ela existir),
     campanha ({ heroi, nivel, guardadaEm } | null), guardar ("" |
     "guardando" | "guardada" | "semRede"), agora, fusoMin, telefone, idTitulo
   · aoVoltar() · aoEntrar() · aoAssinar() · aoGerenciarPagamento() ·
     aoCancelarAssinatura() (depois do veredito) · aoVoltarARenovar() ·
     aoGuardarAgora() · aoGuardarEmArquivo() · aoSair() · aoApagar() (depois
     da palavra escrita)
   ============================================================ */
import React from "react";
import { T, FOLHA_DA_CASA } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { FolhaDaCasa, SecaoDaCasa, LinhaDeRecibo, ContaDoDia, ReciboDaAssinatura, AcaoDaCasa, NotaDaCasa, FraseDaCasa, CampoDePapel } from "./pecas-da-casa.jsx";
import { vistaDaConta, vereditoDeCancelar, vereditoDeApagar, fusoDoAparelho, PALAVRAS_DA_CONTA } from "./a-conta.js";

const W = PALAVRAS_DA_CONTA;
const F = FOLHA_DA_CASA;

/* ---------------- as partes, puras de props ---------------- */
export function HojeAMesa({ hoje }) {
  return (
    <SecaoDaCasa titulo={W.hojeAMesa}>
      {/* sem resposta do servidor nesta sessão, a frase e a fita não existem (CT2d) */}
      {hoje.frase ? <FraseDaCasa forte>{hoje.frase}</FraseDaCasa> : null}
      {hoje.fita ? <ContaDoDia fita={hoje.fita} /> : null}
      {hoje.fita && hoje.fita.legenda ? <NotaDaCasa>{hoje.fita.legenda}</NotaDaCasa> : null}
      {hoje.vira ? <NotaDaCasa>{hoje.vira}</NotaDaCasa> : null}
    </SecaoDaCasa>
  );
}

export function OPlano({ oPlano, intencoes }) {
  return (
    <SecaoDaCasa titulo={W.oPlano}>
      {oPlano.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
      {oPlano.notas.map((n, i) => <NotaDaCasa key={i}>{n}</NotaDaCasa>)}
      {oPlano.acoes.map((a) => <AcaoDaCasa key={a.id} rotulo={a.rotulo} papel={a.papel} nota={a.nota} aoTocar={intencoes[a.id]} />)}
      <ReciboDaAssinatura recibo={oPlano.recibo} aoAssinar={intencoes.assinar} />
    </SecaoDaCasa>
  );
}

export function ACampanha({ aCampanha, intencoes }) {
  const a = aCampanha.acao;
  return (
    <SecaoDaCasa titulo={W.aCampanha}>
      {aCampanha.linha ? <LinhaDeRecibo rotulo={aCampanha.linha.rotulo} valor={aCampanha.linha.valor} /> : null}
      {aCampanha.nota ? <NotaDaCasa>{aCampanha.nota}</NotaDaCasa> : null}
      <AcaoDaCasa rotulo={a.rotulo} papel={a.papel} nota={a.nota} aoTocar={intencoes[a.id]} />
    </SecaoDaCasa>
  );
}

export function Sair({ sair, intencoes }) {
  if (!sair) return null;
  return (
    <SecaoDaCasa titulo={W.sair}>
      <AcaoDaCasa rotulo={sair.sairDesta.rotulo} papel="secundario" nota={sair.sairDesta.nota} aoTocar={intencoes.sair} />
      <AcaoDaCasa rotulo={sair.apagar.rotulo} papel="perigo" nota={sair.apagar.nota} aoTocar={intencoes.abrirApagar} />
    </SecaoDaCasa>
  );
}

/* O VEREDITO DE CANCELAR: dois secundários do mesmo peso, nenhum âmbar */
export function VereditoDeCancelar({ veredito, aoCancelar, aoManter }) {
  const v = veredito;
  return (
    <>
      <SecaoDaCasa titulo={v.secao}>
        {v.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
        <NotaDaCasa>{v.nota}</NotaDaCasa>
      </SecaoDaCasa>
      {v.botoes.map((b) => <AcaoDaCasa key={b.id} rotulo={b.rotulo} papel={b.papel} aoTocar={b.id === "cancelar" ? aoCancelar : aoManter} />)}
    </>
  );
}

/* O VEREDITO DE APAGAR: a palavra escrita libera o Perigo */
export function VereditoDeApagar({ veredito, palavra, aoEscrever, aoApagar, aoManter, ids }) {
  const v = veredito;
  const pode = v.apagar.papel === "perigo";
  return (
    <>
      <SecaoDaCasa titulo={v.apaga.secao}>{v.apaga.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}</SecaoDaCasa>
      <SecaoDaCasa titulo={v.fica.secao}>
        {v.fica.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
        <NotaDaCasa>{v.naoVolta}</NotaDaCasa>
      </SecaoDaCasa>
      <span id={ids.rotulo} style={{ color: T.ink, ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>{v.rotuloCampo}</span>
      <CampoDePapel id={ids.campo} rotuloId={ids.rotulo} tipo="texto" valor={palavra} convite={v.convite} estado={palavra ? "escrito" : "vazio"} aoMudar={aoEscrever} aoEnter={pode ? aoApagar : null} />
      <AcaoDaCasa rotulo={v.apagar.rotulo} papel={v.apagar.papel} nota={v.apagar.razao} aoTocar={pode ? aoApagar : null} />
      <AcaoDaCasa rotulo={v.manter.rotulo} papel={v.manter.papel} aoTocar={aoManter} />
    </>
  );
}

/* A FOLHA (e os vereditos) */
export function PainelConta({ email = "", resumo = null, assinatura = null, preco = null, salaADois = false, campanha = null, guardar = "", agora = null, fusoMin = null, telefone = false, idTitulo = "casa-conta-titulo",
  aoVoltar = null, aoEntrar = null, aoAssinar = null, aoGerenciarPagamento = null, aoCancelarAssinatura = null, aoVoltarARenovar = null, aoGuardarAgora = null, aoGuardarEmArquivo = null, aoSair = null, aoApagar = null }) {
  const [veredito, setVeredito] = React.useState(null);
  const [palavra, setPalavra] = React.useState("");
  const base = React.useId();
  const relogio = agora == null ? Date.now() : agora;
  const fuso = fusoMin == null ? fusoDoAparelho(relogio) : fusoMin;
  const entrada = { email, resumo, assinatura, preco, salaADois, campanha, guardar, agora: relogio, fusoMin: fuso };
  const v = vistaDaConta(entrada);
  const fechar = () => { setVeredito(null); setPalavra(""); };
  const intencoes = {
    entrar: aoEntrar, assinar: aoAssinar, gerenciar: aoGerenciarPagamento, cancelar: () => setVeredito("cancelar"),
    voltarARenovar: aoVoltarARenovar, guardarAgora: aoGuardarAgora, guardarEmArquivo: aoGuardarEmArquivo, sair: aoSair, abrirApagar: () => setVeredito("apagar"),
  };
  const larguraUma = telefone ? F.larguras.celular : F.larguras.uma;
  if (veredito === "cancelar") {
    const c = vereditoDeCancelar(entrada);
    return (
      <FolhaDaCasa casa={W.casa} titulo={c.titulo} idTitulo={idTitulo} chave="comConta" saida={W.voltar} aoSair={fechar} telefone={telefone} largura={larguraUma}>
        <VereditoDeCancelar veredito={c} aoCancelar={() => { fechar(); if (aoCancelarAssinatura) aoCancelarAssinatura(); }} aoManter={fechar} />
      </FolhaDaCasa>
    );
  }
  if (veredito === "apagar") {
    const a = vereditoDeApagar({ ...entrada, palavra });
    return (
      <FolhaDaCasa casa={W.casa} titulo={a.titulo} idTitulo={idTitulo} chave="comConta" saida={W.voltar} aoSair={fechar} telefone={telefone} largura={larguraUma}>
        <VereditoDeApagar veredito={a} palavra={palavra} aoEscrever={setPalavra} ids={{ rotulo: base + "-rotulo", campo: base + "-campo" }}
          aoApagar={() => { fechar(); if (aoApagar) aoApagar(); }} aoManter={fechar} />
      </FolhaDaCasa>
    );
  }
  const quem = v.email ? <FraseDaCasa forte>{v.email}</FraseDaCasa> : null;
  const esquerda = <>{quem}<HojeAMesa hoje={v.hoje} /><OPlano oPlano={v.oPlano} intencoes={intencoes} /></>;
  const direita = <><ACampanha aCampanha={v.aCampanha} intencoes={intencoes} /><Sair sair={v.sair} intencoes={intencoes} /></>;
  if (telefone) {
    return (
      <FolhaDaCasa casa={W.casa} titulo={v.titulo} idTitulo={idTitulo} chave={v.chave} saida={W.voltar} aoSair={aoVoltar} telefone largura={F.larguras.celular}>
        {esquerda}{direita}
      </FolhaDaCasa>
    );
  }
  return (
    <>
      <FolhaDaCasa casa={W.casa} titulo={v.titulo} idTitulo={idTitulo} chave={v.chave} saida={W.voltar} aoSair={aoVoltar} largura={F.larguras.uma}>{esquerda}</FolhaDaCasa>
      <FolhaDaCasa semCabecalho largura={F.larguras.lado}>{direita}</FolhaDaCasa>
    </>
  );
}
