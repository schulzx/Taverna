/* ============================================================
   A CONTA NA CHEGADA — a porta da conta na primeira tela (pacote CT2c, 18/12/2026) — Taverna

   A chegada de quem chega pela primeira vez é montada pela RAIZ (main.jsx),
   antes de o jogo descer; a do App só se vê ao voltar do jogo. O CT2b ligou
   a conta só à segunda, e a primeira ficou sem a porta. Este arquivo leva a
   mesma porta à primeira, pelo mesmo caminho — o hook, as portas e as
   folhas de `a-conta-no-jogo.jsx` —, e não por uma segunda fiação.

   · adaptadorDaPagina — o adaptador da casa, UM por página: a raiz e o App
     leem o mesmo. O de ensaio guarda a sessão em memória; dois adaptadores
     dariam duas verdades (quem entra na chegada sairia ao abrir o jogo).
   · ChegadaComAConta — a Chegada da raiz com a porta da conta e as folhas.
     main.jsx só a carrega (import dinâmico) quando a porta está aberta;
     fechada, a primeira tela não importa nem pede nada a mais.

   Na raiz o jogo ainda não montou: trazer a campanha da conta para o
   aparelho grava direto no espaço do save (o autossave não está vivo para
   a apagar), guardando a anterior onde a importação a guarda.
   ============================================================ */
import React from "react";
import { MODO_PADRAO, espacoDoSave, espacoAnterior } from "./modos.js";
import { VERSAO, LEVA } from "./constantes.js";
import { adaptadorDaCasa, comRede, semProvedor } from "./a-conta-na-rede.js";
import { useAContaDaCasa, PortaDaContaNaChegada, FolhasDaCasa, baixarCampanhaEmArquivo } from "./a-conta-no-jogo.jsx";
import { Chegada } from "./painel-chegada.jsx";

const avisar = (onde, e) => { try { console.error(`Taverna · CT2c · ${onde} calou:`, e); } catch (x) { /* nada mais a fazer */ } };

/* ---------------- O ADAPTADOR DA PÁGINA ---------------- */
let adaptadorUnico = null;
export function adaptadorDaPagina() {
  if (adaptadorUnico) return adaptadorUnico;
  try {
    adaptadorUnico = adaptadorDaCasa({
      host: typeof window !== "undefined" && window.location ? window.location.hostname : "",
      lerChave: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    });
  } catch (e) { avisar("a porta da conta", e); adaptadorUnico = comRede(semProvedor()); }
  return adaptadorUnico;
}

/* ---------------- O SAVE DO APARELHO, COM O JOGO DESMONTADO ---------------- */
const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
function saveDoAparelho() {
  try {
    const sv = JSON.parse(localStorage.getItem(espacoDoSave(MODO_PADRAO)) || "null");
    return ehObjeto(sv) && ehObjeto(sv.personagem) ? sv : null;
  } catch (e) { return null; }
}
function gravarNoAparelho(sv) {
  try {
    if (!ehObjeto(sv) || !ehObjeto(sv.personagem)) return false;
    const chave = espacoDoSave(MODO_PADRAO);
    const anterior = localStorage.getItem(chave);
    if (anterior) localStorage.setItem(espacoAnterior(MODO_PADRAO), anterior);
    localStorage.setItem(chave, JSON.stringify(sv));
    return true;
  } catch (e) { avisar("trazer a campanha da conta", e); return false; }
}

/* as folhas não derrubam a chegada: um erro nelas some com elas */
class LimiteDaConta extends React.Component {
  constructor(props) { super(props); this.state = { erro: null }; }
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro) { avisar("as folhas da conta", erro); }
  render() { return this.state.erro ? null : this.props.children; }
}

/* ---------------- A CHEGADA COM A CONTA ----------------
   props: as da Chegada, mais `lerResumo()` (o resumo do save, relido depois
   que a campanha da conta desce para o aparelho). */
export function ChegadaComAConta({ lerResumo = null, resumo: resumoDaPorta, ...daChegada }) {
  const [resumo, setResumo] = React.useState(resumoDaPorta);
  const casa = useAContaDaCasa({
    adaptador: adaptadorDaPagina(), fio: null,
    lerOAparelho: saveDoAparelho,
    trazerParaOAparelho: (sv) => {
      const ok = gravarNoAparelho(sv);
      if (ok && typeof lerResumo === "function") { try { setResumo(lerResumo()); } catch (e) { avisar("o resumo da porta", e); } }
      return ok;
    },
    baixarArquivo: (sv) => { try { return baixarCampanhaEmArquivo(sv, { versao: VERSAO, leva: LEVA }); } catch (e) { avisar("o arquivo da campanha", e); return false; } },
  });
  return (
    <>
      <Chegada {...daChegada} resumo={resumo}
        portaDaConta={casa.existe ? ({ telefone, primeiraVisita }) => <PortaDaContaNaChegada casa={casa} telefone={telefone} primeiraVisita={primeiraVisita} /> : null} />
      {casa.existe ? <LimiteDaConta><FolhasDaCasa casa={casa} /></LimiteDaConta> : null}
    </>
  );
}
