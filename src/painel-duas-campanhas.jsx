/* ============================================================
   DUAS CAMPANHAS, UM LUGAR (pacote CT2a, 17/12/2026) — Taverna

   formas.md §«CT» §8 (quadros 374:26538, 374:26672, 374:26821). Aparece ao
   entrar quando o aparelho e a conta têm campanhas DIFERENTES
   (vereditoDasDuas → caso «duas»). Nenhuma vem escolhida; com a escolha,
   «O QUE ACONTECE» é escrito antes do clique, e o principal pede ao App que
   baixe em arquivo a que sai e só depois troque. «Decidir depois» (a saída,
   Esc e o véu) não toca em nada.

   O CONTRATO (props) — nada de rede, armazenamento ou provedor:
   · aparelho, conta (os dois saves), agora?, fusoMin?, telefone, idTitulo,
     falhou (bool: o arquivo não foi baixado, nada mudou)
   · aoDecidirDepois() · aoContinuar({ fica, sai, baixar }) — `baixar` é a
     origem («aparelho» | «conta») cujo arquivo se baixa antes da troca.
   ============================================================ */
import React from "react";
import { T, FOLHA_DA_CASA } from "./estilo.js";
import { FolhaDaCasa, SecaoDaCasa, CartaoDeCampanha, LinhaDeRecibo, AcaoDaCasa, NotaDaCasa, FraseDaCasa } from "./pecas-da-casa.jsx";
import { vistaDasDuas, fusoDoAparelho, PALAVRAS_DAS_DUAS_CAMPANHAS } from "./a-conta.js";

const W = PALAVRAS_DAS_DUAS_CAMPANHAS;

/* o grupo de rádio (§14): setas trocam, espaço escolhe; um só na ordem do Tab */
export function GrupoDeCampanhas({ cartoes, telefone, aoEscolher }) {
  const refs = [React.useRef(null), React.useRef(null)];
  const escolhido = cartoes.findIndex((c) => c.escolhida);
  const tecla = (e) => {
    const i = refs.findIndex((r) => r.current === document.activeElement);
    if (i < 0) return;
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const j = (i + 1) % cartoes.length;
      try { refs[j].current.focus(); } catch (er) { /* segue */ }
      if (aoEscolher) aoEscolher(cartoes[j].origem);
    }
  };
  return (
    <div role="radiogroup" aria-label={W.titulo} onKeyDown={tecla} style={{ display: "flex", flexDirection: telefone ? "column" : "row", gap: FOLHA_DA_CASA.entre, alignItems: "stretch" }}>
      {cartoes.map((c, i) => (
        <CartaoDeCampanha key={c.origem} cartao={c} estreito={telefone} aoEscolher={aoEscolher} refCartao={refs[i]} palavras={W}
          tabIndex={escolhido < 0 ? (i === 0 ? 0 : -1) : (i === escolhido ? 0 : -1)} />
      ))}
    </div>
  );
}

/* O CORPO, puro de props: a pergunta, os dois cartões, o que acontece, o principal */
export function CorpoDasDuas({ vista, telefone = false, aoEscolher = null, aoContinuar = null }) {
  const v = vista;
  const p = v.principal;
  return (
    <>
      <FraseDaCasa>{v.pergunta}</FraseDaCasa>
      <GrupoDeCampanhas cartoes={v.cartoes} telefone={telefone} aoEscolher={aoEscolher} />
      {v.acontece ? (
        <SecaoDaCasa titulo={W.oQueAcontece}>
          {v.acontece.linhas.map((l, i) => <LinhaDeRecibo key={i} rotulo={l.rotulo} valor={l.valor} />)}
          <NotaDaCasa>{v.acontece.nota}</NotaDaCasa>
        </SecaoDaCasa>
      ) : null}
      {v.falhou ? <div role="alert"><NotaDaCasa cor={T.ink}>{v.falhou}</NotaDaCasa></div> : null}
      <AcaoDaCasa rotulo={p.rotulo} papel={p.papel} nota={p.razao} aoTocar={p.intencao && aoContinuar ? () => aoContinuar(p.intencao) : null} />
      <NotaDaCasa>{v.pe}</NotaDaCasa>
    </>
  );
}

export function PainelDuasCampanhas({ aparelho = null, conta = null, agora = null, fusoMin = null, telefone = false, idTitulo = "casa-duas-titulo", falhou = false, aoDecidirDepois = null, aoContinuar = null }) {
  const [escolhida, setEscolhida] = React.useState("");
  const a = agora == null ? Date.now() : agora;
  const v = vistaDasDuas({ aparelho, conta, escolhida, falhou, agora: a, fusoMin: fusoMin == null ? fusoDoAparelho(a) : fusoMin });
  if (!v) return null;
  return (
    <FolhaDaCasa casa={W.casa} titulo={v.titulo} idTitulo={idTitulo} chave="comAviso" saida={W.decidirDepois} aoSair={aoDecidirDepois} telefone={telefone}
      largura={telefone ? FOLHA_DA_CASA.larguras.celular : FOLHA_DA_CASA.larguras.duas}>
      <CorpoDasDuas vista={v} telefone={telefone} aoEscolher={setEscolhida} aoContinuar={aoContinuar} />
    </FolhaDaCasa>
  );
}
