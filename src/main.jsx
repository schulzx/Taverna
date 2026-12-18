/* A RAIZ (C2 + V5 · 16/11/2026): nada de tela vazia.

   O jogo inteiro (`App.jsx` e os ~380 módulos que ele puxa) pesava 1,8 MB
   em gzip num arquivo só, e a primeira tela esperava por ele. Agora a
   primeira tela — a chegada e a criação em cartas — vive aqui, com o que
   ela precisa e nada mais; o jogo carrega em segundo plano logo depois do
   primeiro quadro (`import()`), e monta quando o jogador diz para onde vai:
   «Continuar», «Começar» ou o arquivo. A abertura em HTML do index.html
   (#tv) cobre até este primeiro quadro, e sai quando ele pinta.

   Um pedaço que falha ao carregar não derruba a mesa: o LimiteDaRaiz
   mostra o estado de erro do F3 com «Atualizar a página». */
import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./tailwind.css";
import { FONT_CSS } from "./estilo.js";
import { MODO_PADRAO, espacoDoSave, contaNaPorta } from "./modos.js";
import { ESTADO_VERSAO } from "./estado.js";
import { resumoDoSave, sementeDaVisita, sementeSeguinte } from "./criacao-da-mesa.js";
import { Chegada, MesaDaNoite, PedidoDaPorta } from "./painel-chegada.jsx";
import { Criacao, MesaSendoPosta } from "./painel-criacao.jsx";
import { pulsoDaCasa, escutarErrosDaJanela } from "./pulso-no-navegador.js";
import { salaLembrada } from "./transporte.js";

const carregarOJogo = () => import("./App.jsx");
const App = React.lazy(carregarOJogo);
/* CT2c (18/12): a porta da conta na chegada da raiz. Só desce quando a porta
   está aberta (modos.js#contaNaPorta); fechada, nada a mais se importa. */
const ChegadaComAConta = React.lazy(() => import("./a-conta-na-chegada.jsx").then((m) => ({ default: m.ChegadaComAConta })));

const avisar = (onde, e) => { try { console.error(`Taverna · ${onde} calou:`, e); } catch { /* nada mais a fazer */ } };

function lerAPorta() {
  try { return resumoDoSave(localStorage.getItem(espacoDoSave(MODO_PADRAO)), ESTADO_VERSAO); } catch (e) { avisar("a porta", e); return { estado: "nenhum" }; }
}

function portaDaContaAberta() {
  try { return contaNaPorta({ host: window.location.hostname, lerChave: (k) => { try { return localStorage.getItem(k); } catch { return null; } } }).aberta === true; } catch (e) { avisar("a porta da conta", e); return false; }
}

/* a conta que não desce (rede, pedaço quebrado) devolve a chegada de sempre */
class LimiteDaContaNaRaiz extends React.Component {
  constructor(props) { super(props); this.state = { erro: null }; }
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro) { avisar("a conta na chegada", erro); }
  render() { return this.state.erro ? this.props.reserva : this.props.children; }
}

class LimiteDaRaiz extends React.Component {
  constructor(props) { super(props); this.state = { erro: null }; }
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro) { avisar("o jogo ao carregar", erro); try { pulsoDaCasa.erro("limite_raiz", erro); } catch (e) { avisar("o pulso", e); } }
  render() {
    if (!this.state.erro) return this.props.children;
    return <MesaSendoPosta heroi={null} erro aoTentar={() => { try { window.location.reload(); } catch { /* idem */ } }} />;
  }
}

function Raiz() {
  /* SA1 (17/12): a aba recarregada no meio de uma sala a dois volta direto à mesa — a chegada
     esperaria um clique, e o jogo (que retoma a sala) só monta depois dele. O resto da volta é
     do App (a sala lembrada, src/transporte.js#salaLembrada). */
  const [entrada, setEntrada] = React.useState(() => { try { return salaLembrada(window.sessionStorage) ? { tipo: "sala" } : null; } catch { return null; } });
  const [tela, setTela] = React.useState("chegada");
  const [semente, setSemente] = React.useState(null);
  const [resumo] = React.useState(lerAPorta);
  const [contaAberta] = React.useState(portaDaContaAberta);

  /* a abertura em HTML sai no primeiro quadro pintado; o jogo começa a
     descer logo a seguir, sem disputar a rede com a primeira tela */
  React.useEffect(() => {
    try { requestAnimationFrame(() => { const tv = document.getElementById("tv"); if (tv) tv.remove(); }); } catch (e) { avisar("a abertura", e); }
    const id = setTimeout(() => { carregarOJogo().catch((e) => avisar("o jogo em segundo plano", e)); }, 600);
    return () => clearTimeout(id);
  }, []);

  if (entrada) {
    const espera = entrada.tipo === "comecar"
      ? <MesaSendoPosta heroi={{ ...entrada.mesa.heroi, genero: entrada.mesa.heroi.sexo, semente: entrada.mesa.semente }} />
      : <MesaDaNoite telefone={false} />;
    return <LimiteDaRaiz><Suspense fallback={espera}><PedidoDaPorta.Provider value={entrada}><App /></PedidoDaPorta.Provider></Suspense></LimiteDaRaiz>;
  }
  const daChegada = {
    resumo,
    aoSentar: () => { try { pulsoDaCasa.marcar("sentou"); } catch (e) { avisar("o pulso", e); } setSemente(sementeDaVisita(Date.now())); setTela("criacao"); },
    aoContinuar: () => setEntrada({ tipo: "continuar", comResumo: false }),
    aoOuvir: () => setEntrada({ tipo: "continuar", comResumo: true }),
    aoArquivo: () => setEntrada({ tipo: "arquivo" }),
    aoAtualizar: () => { try { window.location.reload(); } catch { /* idem */ } },
  };
  const chegada = <Chegada {...daChegada} />;
  return (
    <>
      <style>{FONT_CSS}</style>
      {tela === "criacao"
        ? <Criacao semente={semente} aoComecar={(mesa) => { try { pulsoDaCasa.marcar("heroi_pronto"); } catch (e) { avisar("o pulso", e); } setEntrada({ tipo: "comecar", mesa }); }} aoNovaSemente={() => setSemente((s) => sementeSeguinte(s))} />
        : contaAberta
          ? <LimiteDaContaNaRaiz reserva={chegada}><Suspense fallback={chegada}><ChegadaComAConta {...daChegada} lerResumo={lerAPorta} /></Suspense></LimiteDaContaNaRaiz>
          : chegada}
    </>
  );
}

/* o pulso (P0-3): a página abriu, e os erros que nenhum limite de React
   apanha. Contagem anônima; desligada no escudo do Mestre, nada sai. */
try { escutarErrosDaJanela(); pulsoDaCasa.abrir(); } catch (e) { avisar("o pulso", e); }

/* uma raiz só: o recarregamento a quente do servidor de desenvolvimento reexecuta
   este arquivo, e uma segunda createRoot no mesmo #root avisa no console */
const ONDE = document.getElementById("root");
if (!ONDE.__raiz) ONDE.__raiz = createRoot(ONDE);
ONDE.__raiz.render(<Raiz />);
