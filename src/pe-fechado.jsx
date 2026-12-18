/* ============================================================
   O LIMITE DO DIA (pacote CT2a, 17/12/2026) — Taverna

   formas.md §«CT» §7 (quadros 373:25102 a 373:26111):
   · NotaDoDia — perto do fim, a nota do Mestre · Aviso no alto do pé da
     página, com «ver» (que abre a conta). Não tem botão, não tem âmbar,
     não fala de assinatura; role=status, anunciada uma vez.
   · PeFechado — o dia acabou: entra no lugar das propostas e da linha da
     pena, na mesma página de pergaminho. Nada cobre a prosa, nenhum véu.
     Os três vínculos sempre; as propostas com preço só as que cabem (sem
     preço, nenhuma «Assinar»); o assinante não vê nada à venda.
   · PainelJogarMais — a folha que «Assinar» abre: o recibo, depois de um
     toque. Sem preço não existe (devolve null).

   O CONTRATO (props) — nada de rede, armazenamento ou provedor:
   · NotaDoDia: resumo, agora?, fusoMin?, telefone, aoVer()
   · PeFechado: resumo, temConta, preco, agora?, fusoMin?, telefone,
     aoCriarConta(), aoAssinar(), aoAbrirDiario(), aoAbrirCodex(),
     aoGuardarEmArquivo()
   · PainelJogarMais: resumo, temConta, preco, salaADois, agora?, fusoMin?,
     telefone, idTitulo, aoVoltar(), aoAssinar()
   Quando o dia vira com a tela aberta, o App troca o pé fechado pelo pé de
   sempre (resumoDoDireito com o novo agora) e dá o foco à linha da pena.
   ============================================================ */
import React from "react";
import { T, LIMITE_DO_DIA, FOLHA_DA_CASA, GLIFOS_DA_CHEGADA } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { NotaDoMestre } from "./pecas-da-mesa.jsx";
import { Vinculo } from "./painel-chegada.jsx";
import { PropostaComPreco, FolhaDaCasa, ContaDoDia, ReciboDaAssinatura, NotaDaCasa, FraseDaCasa, EstiloDaCasa } from "./pecas-da-casa.jsx";
import { vistaDoLimite, vistaDeJogarMais, fusoDoAparelho, PALAVRAS_DA_CONTA } from "./a-conta.js";

const relogioDe = (agora) => (agora == null ? Date.now() : agora);

/* A NOTA DO DIA — «Restam 3 turnos à mesa hoje. O dia vira às 05:00.» e «ver» */
export function NotaDoDia({ resumo = null, agora = null, fusoMin = null, telefone = false, aoVer = null }) {
  const a = relogioDe(agora);
  const v = vistaDoLimite({ resumo, agora: a, fusoMin: fusoMin == null ? fusoDoAparelho(a) : fusoMin, telefone });
  if (!v || v.tipo !== "perto") return null;
  return (
    <div role="status" className="tv-casa-nota" data-nota-do-dia="sim" style={{ minHeight: LIMITE_DO_DIA.nota, marginBottom: LIMITE_DO_DIA.acimaDasPropostas, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <EstiloDaCasa />
      <NotaDoMestre tipo="aviso">{v.texto}</NotaDoMestre>
      {aoVer ? <Vinculo onClick={aoVer} sobrePapel>{v.ver}</Vinculo> : null}
    </div>
  );
}

/* O PÉ FECHADO — a pena + o título, a frase, a campanha, as propostas, os vínculos */
export function PeFechado({ resumo = null, temConta = false, preco = null, agora = null, fusoMin = null, telefone = false,
  aoCriarConta = null, aoAssinar = null, aoAbrirDiario = null, aoAbrirCodex = null, aoGuardarEmArquivo = null }) {
  const a = relogioDe(agora);
  const v = vistaDoLimite({ resumo, temConta, preco, agora: a, fusoMin: fusoMin == null ? fusoDoAparelho(a) : fusoMin, telefone });
  const titulo = React.useRef(null);
  const acabou = !!v && v.tipo === "acabou";
  /* ao entrar, o foco vai ao título dele (§14) */
  React.useEffect(() => { if (acabou) { try { titulo.current && titulo.current.focus(); } catch (e) { /* segue */ } } }, [acabou]);
  if (!acabou) return null;
  const intencao = { criarConta: aoCriarConta, assinar: aoAssinar, diario: aoAbrirDiario, codex: aoAbrirCodex, guardarEmArquivo: aoGuardarEmArquivo };
  return (
    <section aria-labelledby="pe-fechado-titulo" className="tv-casa-pe flex flex-col" data-pe-fechado={v.plano} style={{ gap: 10 }}>
      <EstiloDaCasa />
      <h2 id="pe-fechado-titulo" ref={titulo} tabIndex={-1} style={{ margin: 0, display: "flex", alignItems: "center", gap: 10, color: T.tintaDoPergaminhoDim, outline: "none", ...letraDaMesa("rotulo"), textTransform: "uppercase" }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d={GLIFOS_DA_CHEGADA.pena} fill="none" stroke={T.tintaDoPergaminhoDim} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {v.titulo}
      </h2>
      <FraseDaCasa sobre="papel">{v.frase}</FraseDaCasa>
      <NotaDaCasa sobre="papel">{v.campanha}</NotaDaCasa>
      {v.propostas.length ? (
        <div style={{ display: "flex", flexDirection: telefone ? "column" : "row", gap: 10 }}>
          {v.propostas.map((p) => <span key={p.id} style={{ flex: 1, minWidth: 0 }}><PropostaComPreco texto={p.texto} preco={p.preco} aoTocar={intencao[p.id]} /></span>)}
        </div>
      ) : null}
      <nav className="flex flex-wrap" style={{ gap: 12 }}>
        {v.vinculos.map((x) => <Vinculo key={x.id} sobrePapel onClick={intencao[x.id]}>{x.texto}</Vinculo>)}
      </nav>
    </section>
  );
}

/* «JOGAR MAIS» — a folha que «Assinar» abre; null sem preço */
export function PainelJogarMais({ resumo = null, temConta = false, preco = null, salaADois = false, agora = null, fusoMin = null, telefone = false, idTitulo = "casa-jogar-mais-titulo", aoVoltar = null, aoAssinar = null }) {
  const a = relogioDe(agora);
  const v = vistaDeJogarMais({ resumo, temConta, preco, salaADois, agora: a, fusoMin: fusoMin == null ? fusoDoAparelho(a) : fusoMin });
  if (!v) return null;
  return (
    <FolhaDaCasa casa={PALAVRAS_DA_CONTA.casa} titulo={v.titulo} idTitulo={idTitulo} chave={v.chave} saida={PALAVRAS_DA_CONTA.voltar} aoSair={aoVoltar} telefone={telefone}
      largura={telefone ? FOLHA_DA_CASA.larguras.celular : FOLHA_DA_CASA.larguras.uma}>
      <FraseDaCasa forte>{v.forte}</FraseDaCasa>
      <ContaDoDia fita={v.fita} />
      <NotaDaCasa>{v.reabre}</NotaDaCasa>
      <ReciboDaAssinatura recibo={v.recibo} aoAssinar={aoAssinar} />
      <NotaDaCasa>{v.assinandoAgora}</NotaDaCasa>
    </FolhaDaCasa>
  );
}
