/* ============================================================
   A SALA DO MESTRE — A TELA (SM3 · 12/12/2026)

   A ordem da pessoa (12/12): «um botão que quando selecionado abre um chat,
   nesse chat você fala com o mestre, daí sim consegue fazer perguntas e
   conversar com o mestre sem afetar a história». A forma é a SM1
   (mente/formas.md, «## SM · a Sala do Mestre», §1–§15; Figma 357:67); o
   motor é a SM2 (a-sala-do-mestre.js). Aqui só se desenha e se liga: quem
   decide a resposta é o motor, e o número da folha é o de SALA_DO_MESTRE.

   Para o jogador isto chama-se «O Mestre», e o lugar «Fora da cena». «Sala
   do Mestre» é nome de bastidor e não vai à tela.

   AS PEÇAS (todas definidas fora de qualquer render: o campo não perde o foco)
   · BilheteDaPorta — o bilhete encostado ao escudo (mesa) ou na ponta da linha
     do campo (celular), com o estado «resposta à espera» (a gota).
   · SalaDoMestre — o conteúdo da folha, puro de props (a suíte o desenha em
     Node): o cabeçalho, a conversa (role="log", ancorada no fim), os atalhos e
     a mão de perguntas, o bilhete em branco.
   · BilheteDoMestre — os sete tipos de §6; BilheteDoJogador; a divisória.
   · CenaEspera — a linha que toma o lugar do campo enquanto a Sala está aberta.
   · PortaDaSalaDoMestre — a moldura viva: portal, foco preso e devolvido, Esc,
     o teclado do celular, a penumbra da mesa e o véu da página (§4).
   · useSalaDoMestre — o estado: aberta, a conversa guardada, as perguntas a
     pensar, a gota; a tecla «?»; o pedido leve pela fila de sempre.

   SÓ LÊ. Nada daqui escreve ficha, mundo, tempo ou histórico: a conversa vai
   só ao campo novo `salaDoMestre` (A_CONVERSA_GUARDADA), que o turno nunca lê.
   Provado em testes/teste-painel-sala-do-mestre.mjs e, no jogo inteiro, em
   testes/bancada-da-troca/sala.mjs.
   ============================================================ */
import React from "react";
import { createPortal } from "react-dom";
import { T, SALA_DO_MESTRE, SOMBRA_DA_MESA, TETO_DO_VEU, alfa } from "./estilo.js";
import { letraDaMesa, Proposta } from "./pecas-da-mesa.jsx";
import { FolhaDeCouro, PenaQueCorre, FacesDoD20 } from "./ui.jsx";
import { BotaoDaMesa } from "./painel-chegada.jsx";
import { lerOSilencio } from "./guardado.js";
import {
  PALAVRAS_DA_SALA, asSeisFamilias, aMaoDePerguntas, responderNaSala, aRespostaDoPedido, oBilheteFolheando,
  aBoasVindas, comATroca, garantirSalaDoMestre, ondeDaPergunta, aConversaNaTela,
} from "./a-sala-do-mestre.js";

const S = SALA_DO_MESTRE;
const W = PALAVRAS_DA_SALA;

/* ============================================================
   AS PALAVRAS QUE A TELA PRECISA E A SM2 NÃO TINHA — os nomes acessíveis
   (formas.md §«SM» §12) e o nome das faces. Nenhuma diz «IA», «modelo»,
   «fila», «sistema» ou «servidor»; as de leitura de tela também são tela.
   ============================================================ */
export const PALAVRAS_DO_PAINEL_DA_SALA = Object.freeze({
  dialogo: "Com o Mestre, fora da cena",
  conversa: "A conversa com o Mestre",
  faces: "passam: de {de} a 20",
  nenhumaFace: "nenhuma face passa",
  todasAsFaces: "todas as faces passam",
  carta: "Uma pista por virar",
});

/* ============================================================
   O PEDIDO LEVE — a fila de sempre (a mesma rota e a mesma tarefa «leve» que o
   conserto do portão e a leitora usam, com o mesmo teto global de gasto do
   portão). `tetoMs`: quem espera mais do que isto ouve «não ouviu». As linhas
   do silêncio (guardado.js#MOTIVOS_DO_SILENCIO) que querem dizer «o gasto do
   dia acabou» viram o bilhete das notas; qualquer outra queda é «sem rede».
   ============================================================ */
export const O_PEDIDO_DA_SALA = Object.freeze({
  maxTokens: 800,
  formato: "texto",
  tarefa: "leve",
  tetoMs: 20000,
  tetoDeGasto: Object.freeze(["sem_dinheiro", "casa_cheia", "teto_do_dia"]),
});
export function aVoltaDoPedido(erro) {
  try {
    const s = lerOSilencio(erro && typeof erro === "object" && "message" in erro ? erro.message : erro);
    return O_PEDIDO_DA_SALA.tetoDeGasto.includes(s.id) ? { tetoDeGasto: true } : { semRede: true };
  } catch (e) { return { semRede: true }; }
}

/* ============================================================
   A GEOMETRIA DA FOLHA (§3) — pura: a janela entra, o lugar sai.
   aFolhaNaJanela(largura, alto, teclado?) → { forma, estilo, enchimento,
     fio, costura, emFila }  · forma: "larga" | "media" | "telefone"
   ============================================================ */
export function aFolhaNaJanela(largura, alto, teclado = null) {
  const F = S.folha;
  const l = Number(largura) > 0 ? Number(largura) : 1440;
  const a = Number(alto) > 0 ? Number(alto) : 900;
  if (l >= F.quebra.largura) {
    const g = l >= F.quebra.larga ? F.larga : F.media;
    const h = a - 2 * F.cima;
    return { forma: l >= F.quebra.larga ? "larga" : "media", estilo: { position: "fixed", top: F.cima, right: g.direita, width: g.largura, height: h },
      enchimento: { cima: g.enchimento, lado: g.enchimento }, fio: F.fio.mesa, costura: F.costura.mesa, emFila: h - 2 * g.enchimento < F.quebra.altoUtil, semBaixo: false };
  }
  const Tf = F.telefone;
  const w = Math.min(l, Tf.larguraMax);
  const esquerda = Math.max(0, Math.round((l - w) / 2));
  if (teclado && Number(teclado.alto) > 0) {
    const topo = Tf.comTeclado.topo + (Number(teclado.topo) || 0);
    return { forma: "telefone", teclado: true, estilo: { position: "fixed", left: esquerda, width: w, top: topo, height: Math.max(0, Number(teclado.alto) - Tf.comTeclado.topo) },
      enchimento: Tf.enchimento, fio: F.fio.telefone, costura: F.costura.telefone, emFila: true, semBaixo: true };
  }
  const h = Math.min(Tf.alto, Math.max(0, a - Tf.comTeclado.topo));
  return { forma: "telefone", teclado: false, estilo: { position: "fixed", left: esquerda, width: w, bottom: 0, height: h },
    enchimento: Tf.enchimento, fio: F.fio.telefone, costura: F.costura.telefone, emFila: true, semBaixo: true };
}

/* O VÉU DA PÁGINA COM A SALA ABERTA (§4): max(véu da luz, teto), nunca a soma.
   Recebe a luz da mesa (luzDaMesa) e devolve outra, só com o véu trocado. */
export function luzComASala(luz, aberta) {
  if (!aberta || !luz || typeof luz !== "object") return luz;
  const v = Number(luz.veuDaPagina) || 0;
  return { ...luz, veuDaPagina: Math.max(v, TETO_DO_VEU) };
}

/* A PENUMBRA DA MESA (§4), por folha de estilo de âmbito: o feltro escurece por
   uma sombra por dentro (abaixo da página, que não a leva), as colunas e a faixa
   do celular por brilho (1 − penumbra: o véu quase negro a 20 % é isto), tudo
   inerte ao ponteiro. Na página, só o pé e os nomes tocáveis ficam inertes —
   a rolagem continua viva. Escrita sem crase: é texto que vai a <style>. */
export function cssDaCenaEspera() {
  const p = S.penumbraDaSala;
  const veu = alfa(T.veuDaNoite, p);
  const brilho = "brightness(" + (1 - p).toFixed(2) + ")";
  const M = S.movimento;
  return [
    "[data-mesa-cheia] { box-shadow: inset 0 0 0 8px " + T.couroBaixo + ", inset 0 0 0 9px " + T.latao + ", inset 0 0 0 100vmax " + veu + " !important; }",
    "[data-mesa-telefone] { box-shadow: inset 0 0 0 100vmax " + veu + "; }",
    "[data-mesa-cheia] > aside, [data-faixa-do-telefone], [data-borda-do-telefone] { filter: " + brilho + "; pointer-events: none; }",
    ".tv-nome-tocavel, .tv-pe-da-pagina, [data-cena-espera] { pointer-events: none !important; }",
    /* a proposta impedida (sem chão): pesa mais que a regra da mesa que pinta as ofertas de osso, [data-mesa-cheia] [aria-label] button */
    "[data-cena-espera] button, [data-mesa-cheia] [data-cena-espera][data-cena-espera] button, [data-mesa-telefone] [data-cena-espera][data-cena-espera] button { background: transparent !important; box-shadow: none !important; cursor: default !important; }",
    ".tv-sala-folha { animation: tvSalaAbre " + M.abre + "ms ease-out both; }",
    ".tv-sala-folha[data-forma='telefone'] { animation-name: tvSalaSobe; }",
    ".tv-sala-entra { animation: tvSalaEntra " + M.bilhete + "ms ease-out both; }",
    ".tv-sala-gota { animation: tvSalaGota " + M.gota + "ms ease-out both; }",
    ".tv-sala-pena { stroke-dasharray: 1; animation: tvSalaPena " + M.pena + "ms linear infinite; }",
    "@keyframes tvSalaAbre { from { opacity: 0; transform: translateX(" + M.desliza + "px); } to { opacity: 1; transform: none; } }",
    "@keyframes tvSalaSobe { from { opacity: 0; transform: translateY(" + M.sobeNoTelefone + "px); } to { opacity: 1; transform: none; } }",
    "@keyframes tvSalaEntra { from { opacity: 0; transform: translateY(" + M.entraBilhete + "px); } to { opacity: 1; transform: none; } }",
    "@keyframes tvSalaGota { from { opacity: 0; transform: scale(.4); } to { opacity: 1; transform: none; } }",
    "@keyframes tvSalaPena { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }",
    "@keyframes tvSalaFade { from { opacity: 0; } to { opacity: 1; } }",
    "@media (prefers-reduced-motion: reduce) { .tv-sala-folha, .tv-sala-folha[data-forma='telefone'] { animation: tvSalaFade " + M.reduzido + "ms linear both; } .tv-sala-entra, .tv-sala-gota { animation: none; } .tv-sala-pena { animation: none; stroke-dasharray: none; } }",
  ].join("\n");
}

const encher = (molde, v) => String(molde || "").replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? String(v[k]) : ""));
const txt = (x) => (typeof x === "string" ? x : "");

/* o traço da pena que abre o cabeçalho de um bilhete do Mestre (o de NotaDoMestre) */
function TracoDaPena({ cor = T.tintaDoPergaminhoDim }) {
  return (
    <svg aria-hidden="true" width="18" height="20" viewBox="0 0 18 20" style={{ flex: "none" }}>
      <path d="M2 12c3-4 5-4 7-1s4 3 7-2" stroke={cor} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ============================================================
   A PORTA — o bilhete com a pergunta (§2). Dois papéis, o «?» em tinta.
   ============================================================ */
export function DesenhoDoBilhete({ lado = S.porta.desenho }) {
  return (
    <svg aria-hidden="true" width={lado} height={lado} viewBox="0 0 64 64" style={{ overflow: "visible" }}>
      <ellipse cx="33" cy="57" rx="20" ry="4" fill={alfa(T.veuDaNoite, 0.45)} />
      <g transform="rotate(7 32 32)">
        <rect x="17" y="9" width="32" height="42" rx="2" fill={T.ossoSombra} stroke={T.couroBaixo} strokeWidth="2" />
      </g>
      <g transform="rotate(-5 32 32)">
        <path d="M13 11h27l9 9v35H13z" fill={T.ossoLume} stroke={T.couroBaixo} strokeWidth="2" strokeLinejoin="round" />
        <path d="M40 11v9h9z" fill={T.pergaminhoBorda} stroke={T.couroBaixo} strokeWidth="2" strokeLinejoin="round" />
        <path d="M25 27c0-5 3-8 7-8s7 3 7 7c0 4-3 5-5 6-1.5.8-2 2-2 4" fill="none" stroke={T.tintaDoPergaminho} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="44" r="2.2" fill={T.tintaDoPergaminho} />
      </g>
    </svg>
  );
}
function Gota({ telefone = false }) {
  const P = S.porta;
  return (
    <span aria-hidden="true" className="tv-sala-gota" data-gota=""
      style={{ position: "absolute", top: telefone ? 2 : 4, right: telefone ? 2 : 6, width: P.gota, height: P.gota, borderRadius: "50%", background: T.amber, border: `${P.aroDaGota}px solid ${T.brasaNoPergaminho}`, boxSizing: "border-box" }} />
  );
}
export function BilheteDaPorta({ aoAbrir = null, telefone = false, aberta = false, comResposta = false, refBotao = null }) {
  const P = S.porta;
  const [sob, setSob] = React.useState(false);
  const [foco, setFoco] = React.useState(false);
  const on = (v) => () => setSob(v);
  const nome = comResposta ? W.porta.comResposta : W.porta.nome;
  const comum = { ref: refBotao, type: "button", onClick: aoAbrir || undefined, "aria-label": nome, "aria-haspopup": "dialog", "aria-expanded": !!aberta, "aria-keyshortcuts": "?", "data-porta-do-mestre": comResposta ? "com-resposta" : "pousada" };
  if (telefone) {
    return (
      <button {...comum} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
        style={{ position: "relative", width: P.telefone.alvo, height: P.telefone.alvo, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, background: "transparent", border: `2px solid ${foco ? T.tintaDoPergaminho : "transparent"}`, borderRadius: P.telefone.raio, cursor: "pointer", outline: "none" }}>
        <DesenhoDoBilhete lado={P.telefone.desenho} />
        {comResposta ? <Gota telefone /> : null}
      </button>
    );
  }
  return (
    <button {...comum} className="tv-anel-foco" onPointerEnter={on(true)} onPointerLeave={on(false)} onFocus={on(true)} onBlur={on(false)}
      style={{ position: "relative", width: P.alvo.largura, minHeight: P.alvo.alto, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: 0, background: "transparent", border: 0, cursor: "pointer" }}>
      <span style={{ display: "block", transform: sob ? `translateY(-${P.sobe}px)` : "none", transition: "transform 140ms ease-out" }}><DesenhoDoBilhete lado={P.desenho} /></span>
      <span style={{ color: sob ? T.amberSoft : T.ink, ...letraDaMesa("rotulo") }}>{W.porta.rotulo}</span>
      {comResposta ? <Gota /> : null}
    </button>
  );
}

/* ============================================================
   A CENA ESPERA (§4) — no lugar da linha do campo. Não é controle.
   ============================================================ */
export function CenaEspera({ jogada = "" }) {
  const E = S.espera;
  const j = txt(jogada).replace(/\s+/g, " ").trim();
  return (
    <div data-cena-espera-linha="" className="flex items-center"
      style={{ minHeight: S.campo.alto, gap: 12, paddingTop: 8, backgroundImage: `repeating-linear-gradient(to right, ${T.tintaDoPergaminhoDim} 0 ${E.traco}px, transparent ${E.traco}px ${E.traco + E.vao}px)`, backgroundSize: "100% 1px", backgroundRepeat: "no-repeat", backgroundPosition: "left bottom" }}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 16 16" style={{ flex: "none", transform: `rotate(${E.pena}deg)` }}>
        <path d="M14 2c-5 1-8 5-10 10l-1 2 2-1c5-2 9-5 9-11zM4 12l3-3" fill="none" stroke={T.tintaDoPergaminhoDim} strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className="flex flex-col" style={{ minWidth: 0, flex: 1 }}>
        <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{j ? W.espera.comJogada : W.espera.semJogada}</span>
        {j ? <span style={{ color: T.tintaDoPergaminhoMeio, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...letraDaMesa("falaDoJogador") }}>{j}</span> : null}
      </span>
    </div>
  );
}

/* ============================================================
   OS BILHETES (§6)
   ============================================================ */
export function BilheteDoJogador({ texto = "", naoChegou = false, novo = false }) {
  const B = S.bilhete;
  return (
    <div className={"flex flex-col items-end" + (novo ? " tv-sala-entra" : "")} data-bilhete="jogador" style={{ gap: 4 }}>
      <p style={{ margin: 0, maxWidth: B.jogadorAte, background: T.ossoLume, borderRadius: B.raio, boxShadow: SOMBRA_DA_MESA.peca, padding: `${B.enchimento.cima - 4}px ${B.enchimento.lado}px`,
        borderLeft: `${B.fioDaTinta}px solid ${T.tintaDoPergaminho}`, color: T.tintaDoPergaminhoMeio, overflowWrap: "anywhere", ...letraDaMesa("falaDoJogador") }}>{texto}</p>
      {naoChegou ? (
        <span className="flex items-center" data-nao-chegou="" style={{ gap: 6, color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>
          <svg aria-hidden="true" width={B.cruz} height={B.cruz} viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke={T.lacreLume} strokeWidth="2" strokeLinecap="round" /></svg>
          {W.naoChegou}
        </span>
      ) : null}
    </div>
  );
}

function CartaPorVirar() {
  const C = S.carta;
  return (
    <span role="img" aria-label={PALAVRAS_DO_PAINEL_DA_SALA.carta} style={{ width: C.largura, height: C.alto, flex: "none", borderRadius: 3, background: T.couro, border: `${C.aro}px solid ${T.latao}`, boxShadow: SOMBRA_DA_MESA.peca, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M10 1L19 10 10 19 1 10z" fill="none" stroke={T.latao} strokeWidth="1.6" /></svg>
    </span>
  );
}

/* as 20 faces da forma, das que passam (a lista do motor) */
export function facesDoNumero(numero) {
  const passam = new Set((numero && Array.isArray(numero.faces) ? numero.faces : []).filter((x) => Number.isInteger(x)));
  return Array.from({ length: 20 }, (_, i) => ({ n: i + 1, acerta: passam.has(i + 1) }));
}
export function nomeDasFaces(numero) {
  const P = PALAVRAS_DO_PAINEL_DA_SALA;
  const fs = (numero && Array.isArray(numero.faces) ? numero.faces : []).filter((x) => Number.isInteger(x)).sort((a, b) => a - b);
  if (!fs.length) return P.nenhumaFace;
  if (fs.length === 20) return P.todasAsFaces;
  return encher(P.faces, { de: fs[0] });
}

function Cabecalho({ texto, perigo = false }) {
  if (!texto) return null;
  return (
    <span className="flex items-center" style={{ gap: 8 }}>
      <TracoDaPena cor={perigo ? T.perigoNoPergaminho : T.tintaDoPergaminhoDim} />
      <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo") }}>{texto}</span>
    </span>
  );
}
const Regra = () => <span aria-hidden="true" style={{ display: "block", height: 1, background: T.pergaminhoBorda }} />;
const Nota = ({ children }) => (children ? <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("notaDoMestre") }}>{children}</span> : null);
const Corpo = ({ children }) => (children ? <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("prosa", true) }}>{children}</span> : null);

/* O BILHETE DO MESTRE — os sete tipos. `aoAcao(bilhete)`: o toque em
   «Perguntar de novo» ou em «Levar para a cena». O cabeçalho é lido antes do
   corpo (a ordem da marcação é a da leitura). */
export function BilheteDoMestre({ bilhete = null, aoAcao = null, novo = false }) {
  const b = bilhete && typeof bilhete === "object" ? bilhete : null;
  if (!b) return null;
  const B = S.bilhete;
  const caixa = { alignSelf: "flex-start", width: b.tipo === "folheando" ? "auto" : `calc(100% - ${B.recuoDoMestre}px)`, maxWidth: "100%", background: T.pergaminho, borderRadius: B.raio, boxShadow: SOMBRA_DA_MESA.peca,
    padding: `${B.enchimento.cima}px ${B.enchimento.lado}px`, display: "flex", flexDirection: "column", gap: B.entreBlocos, overflowWrap: "anywhere" };
  const cls = novo ? "tv-sala-entra" : undefined;
  if (b.tipo === "folheando") {
    return (
      <div className={cls} data-bilhete="folheando" style={caixa}>
        <PenaQueCorre papel="status" texto={b.corpo || W.folheando} estado="folheia" classe="tv-sala-pena" largura={64} estilo={{ ...letraDaMesa("notaDoMestre") }} />
      </div>
    );
  }
  const acao = b.acao && b.acao.rotulo && aoAcao ? (
    <Proposta texto={b.acao.rotulo} aoTocar={() => { try { aoAcao(b); } catch (e) { /* um toque nunca derruba a folha */ } }} />
  ) : null;
  if (b.tipo === "numero" && b.numero) {
    const n = b.numero;
    return (
      <div className={cls} data-bilhete="numero" style={caixa}>
        <Cabecalho texto={b.cabecalho} />
        <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("notaDoMestre") }}>{b.corpo}</span>
        {n.pericia ? <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("tituloObjeto") }}>{n.pericia}</span> : null}
        <span className="flex items-end justify-between" style={{ gap: 12 }}>
          <span style={{ color: T.brasaNoPergaminho, flex: 1, minWidth: 0, ...letraDaMesa("notaDoMestre") }}>{n.preco || ""}</span>
          {n.precisa != null ? (
            <span className="flex flex-col items-end" style={{ flex: "none" }}>
              <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo") }}>{W.numero.precisa}</span>
              <span data-precisa={n.precisa} style={{ color: T.tintaDoPergaminho, textDecoration: "underline", textDecorationThickness: 2, textUnderlineOffset: 4, ...letraDaMesa("titulo") }}>{n.precisa}</span>
            </span>
          ) : null}
        </span>
        <FacesDoD20 tom="papel" faces={facesDoNumero(n)} rotulo={nomeDasFaces(n)} />
        <Nota>{n.linhaDasFaces}</Nota>
        <span className="flex items-center" style={{ gap: 8 }}>
          <TracoDaPena />
          <span style={{ color: T.tintaDoPergaminho, ...letraDaMesa("notaDoMestre"), fontWeight: 700 }}>{n.emSeco || W.numero.emSeco}</span>
        </span>
      </div>
    );
  }
  if (b.tipo === "naoSabe") {
    return (
      <div className={cls} data-bilhete="naoSabe" style={caixa}>
        <Cabecalho texto={b.cabecalho} />
        <span className="flex items-start" style={{ gap: 12 }}><CartaPorVirar /><Corpo>{b.corpo}</Corpo></span>
        <Regra />
        {b.onde ? (
          <span className="flex flex-col" style={{ gap: 2 }}>
            <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo") }}>{W.naoSabe.onde}</span>
            <Nota>{b.onde}</Nota>
          </span>
        ) : null}
      </div>
    );
  }
  if (b.tipo === "fato") {
    const fontes = Array.isArray(b.fontes) ? b.fontes : [];
    return (
      <div className={cls} data-bilhete="fato" style={caixa}>
        <Cabecalho texto={b.cabecalho} />
        <Corpo>{b.corpo}</Corpo>
        {fontes.length ? <Regra /> : null}
        {fontes.map((f, i) => (
          <span key={i} className="flex flex-col" style={{ gap: 2 }}>
            <span style={{ color: T.tintaDoPergaminhoDim, ...letraDaMesa("rotulo") }}>{f.rotulo}</span>
            <Nota>{f.frase}</Nota>
          </span>
        ))}
      </div>
    );
  }
  if (b.tipo === "naoOuviu") {
    return (
      <div className={cls} data-bilhete="naoOuviu" data-variante={b.variante || undefined} style={caixa}>
        <Cabecalho texto={b.cabecalho} perigo />
        <Corpo>{b.corpo}</Corpo>
        <Nota>{b.nota}</Nota>
        {b.variante === "soAsNotas" ? null : acao}
      </div>
    );
  }
  if (b.tipo === "jogada") {
    return (
      <div className={cls} data-bilhete="jogada" style={caixa}>
        <Cabecalho texto={b.cabecalho} />
        <Corpo>{b.corpo}</Corpo>
        {acao}
        <Nota>{b.nota}</Nota>
      </div>
    );
  }
  /* fala: as boas-vindas, a regra, a recapitulação, a resposta leve */
  return (
    <div className={cls} data-bilhete="fala" style={caixa}>
      <Cabecalho texto={b.cabecalho || W.fala.cabecalho} />
      <Corpo>{b.corpo}</Corpo>
      <Nota>{b.nota}</Nota>
    </div>
  );
}

export function DivisoriaDaConversa({ texto = "" }) {
  if (!texto) return null;
  const fio = <span aria-hidden="true" style={{ flex: 1, height: 1, background: alfa(T.latao, 0.6) }} />;
  return (
    <div role="separator" aria-label={texto} data-divisoria="" className="flex items-center" style={{ gap: 10 }}>
      {fio}<span aria-hidden="true" style={{ color: T.inkMeio, textAlign: "center", ...letraDaMesa("rotulo") }}>{texto}</span>{fio}
    </div>
  );
}

/* ============================================================
   OS ATALHOS E A MÃO DE PERGUNTAS (§5)
   ============================================================ */
function Atalho({ rotulo, aberto = false, aoTocar, emFila = false, refBotao = null }) {
  const A = S.atalho;
  const [premido, setPremido] = React.useState(false);
  return (
    <button ref={refBotao} type="button" onClick={aoTocar} aria-expanded={aberto} className="tv-anel-foco" data-atalho={rotulo}
      onPointerDown={() => setPremido(true)} onPointerUp={() => setPremido(false)} onPointerLeave={() => setPremido(false)}
      style={{ minHeight: A.alto, borderRadius: A.raio, border: `${A.aro}px solid ${T.latao}`, background: premido ? T.couroBaixo : "transparent", color: T.ink, cursor: "pointer",
        padding: emFila ? `0 ${A.enchimentoTelefone}px` : "0 6px", flex: emFila ? "none" : undefined, whiteSpace: "nowrap", ...letraDaMesa("proposta") }}>
      {rotulo}
    </button>
  );
}
function LinhaDaMao({ texto, aoTocar }) {
  return (
    <button type="button" onClick={aoTocar} className="tv-anel-foco flex items-center" data-linha-da-mao=""
      style={{ minHeight: S.atalho.alto, width: "100%", gap: 10, borderRadius: S.atalho.raio, border: `1px solid ${alfa(T.latao, 0.7)}`, background: "transparent", color: T.ink, cursor: "pointer", padding: "0 12px", textAlign: "left" }}>
      <span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...letraDaMesa("proposta") }}>{texto}</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" style={{ flex: "none" }}><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke={T.lataoLume} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}
function Atalhos({ familias = [], mao = null, emFila = false, telefone = false, aoFamilia, aoPergunta, aoLivre, aoAsSeis, refDaFamilia = null }) {
  const A = S.atalho;
  if (mao && Array.isArray(mao.linhas) && (mao.linhas.length || mao.livre)) {
    return (
      <section aria-label={mao.rotulo} className="flex flex-col" data-mao={mao.familia} style={{ gap: S.mao.entre }}>
        <span className="flex items-center justify-between" style={{ gap: 8 }}>
          <span style={{ color: T.amberSoft, ...letraDaMesa("nome") }}>{mao.rotulo}</span>
          <Atalho rotulo={W.atalhos.asSeis} aberto aoTocar={aoAsSeis} emFila />
        </span>
        {mao.linhas.map((l, i) => <LinhaDaMao key={i} texto={l.texto} aoTocar={() => aoPergunta && aoPergunta(l.pergunta)} />)}
        {mao.livre ? <LinhaDaMao texto={mao.livre.rotulo} aoTocar={() => aoLivre && aoLivre(mao.livre.deixa)} /> : null}
      </section>
    );
  }
  if (emFila) {
    return (
      <div style={{ position: "relative", minWidth: 0 }}>
        <div className="tv-scroll flex" role="group" aria-label={W.atalhos.rotulo} style={{ gap: A.entre, overflowX: "auto", paddingBottom: 2, paddingRight: A.esbatimento }}>
          {familias.map((f) => <Atalho key={f.id} rotulo={f.rotulo} aoTocar={() => aoFamilia && aoFamilia(f)} emFila refBotao={refDaFamilia ? (el) => { refDaFamilia.current[f.id] = el; } : null} />)}
        </div>
        <span aria-hidden="true" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: A.esbatimento, pointerEvents: "none", background: `linear-gradient(to right, ${alfa(T.couro, 0)}, ${T.couro})` }} />
      </div>
    );
  }
  return (
    <section aria-label={W.atalhos.rotulo} className="flex flex-col" style={{ gap: 8 }}>
      {telefone ? null : <span aria-hidden="true" style={{ color: T.inkMeio, ...letraDaMesa("rotulo") }}>{W.atalhos.rotulo}</span>}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${A.porFila}, minmax(0, 1fr))`, gap: A.entre }}>
        {familias.map((f) => <Atalho key={f.id} rotulo={f.rotulo} aoTocar={() => aoFamilia && aoFamilia(f)} refBotao={refDaFamilia ? (el) => { refDaFamilia.current[f.id] = el; } : null} />)}
      </div>
    </section>
  );
}

/* ============================================================
   O BILHETE EM BRANCO (§6) — o campo que cresce até três linhas, e o «dizer»
   ============================================================ */
export function BilheteEmBranco({ valor = "", aoMudar = null, aoEnviar = null, convite = W.campo.convite, refCampo = null }) {
  const C = S.campo;
  const escrito = !!(valor && String(valor).trim());
  const [foco, setFoco] = React.useState(false);
  const enviar = () => { if (escrito && aoEnviar) aoEnviar(String(valor)); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); enviar(); }} data-bilhete-em-branco={escrito ? "escrito" : "vazio"} className="flex items-end"
      style={{ gap: 10, minHeight: C.alto, background: T.ossoLume, borderRadius: S.bilhete.raio, boxShadow: SOMBRA_DA_MESA.peca, padding: "5px 5px 5px 14px",
        border: `${foco || escrito ? 2 : 1}px solid ${foco || escrito ? T.tintaDoPergaminho : T.tintaDoPergaminhoDim}` }}>
      <textarea ref={refCampo} value={valor} rows={1} placeholder={convite} aria-label={convite}
        onChange={(e) => aoMudar && aoMudar(e.target.value)} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(); } }}
        className="tv-scroll tv-sala-campo"
        style={{ flex: 1, minWidth: 0, resize: "none", background: "transparent", border: 0, outline: "none", alignSelf: "center", color: T.tintaDoPergaminho, maxHeight: C.linhas * C.entrelinha + 4, overflowY: "auto", fieldSizing: "content", ...letraDaMesa("falaDoJogador") }} />
      <button type="submit" disabled={!escrito} aria-label={W.campo.enviar} className="tv-anel-foco"
        style={{ width: 44, height: 44, flex: "none", borderRadius: "50%", background: T.amber, border: `2px solid ${T.brasaNoPergaminho}`, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: escrito ? "pointer" : "default" }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke={T.onAccent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </form>
  );
}

/* ============================================================
   A CONVERSA — o que a folha desenha, na ordem: as boas-vindas (sempre a
   primeira), as trocas guardadas com as divisórias, e as perguntas a pensar.
   aConversaDaFolha(sala, pendentes) → [{ tipo, … }] (pura)
   ============================================================ */
export function aConversaDaFolha(sala, pendentes) {
  const out = [{ tipo: "resposta", bilhete: aBoasVindas(), chave: "boas-vindas" }];
  let itens = [];
  try { itens = aConversaNaTela(sala); } catch (e) { itens = []; }
  let ultima = "";
  itens.forEach((x, i) => {
    const prox = itens[i + 1];
    if (x.tipo === "pergunta") { ultima = x.texto; out.push({ ...x, naoChegou: !!(prox && prox.tipo === "resposta" && prox.bilhete && prox.bilhete.tipo === "naoOuviu" && prox.bilhete.variante !== "soAsNotas"), chave: "t" + i }); }
    else if (x.tipo === "resposta") out.push({ ...x, chave: "t" + i, pergunta: ultima });
    else { ultima = ""; out.push({ ...x, chave: "t" + i }); }
  });
  for (const p of Array.isArray(pendentes) ? pendentes : []) {
    if (!p) continue;
    out.push({ tipo: "pergunta", texto: p.pergunta, chave: "p" + p.n + "q" });
    out.push({ tipo: "resposta", bilhete: oBilheteFolheando(), chave: "p" + p.n });
  }
  return out;
}

/* ============================================================
   A FOLHA — o conteúdo, puro de props. A moldura viva é PortaDaSalaDoMestre.
   ============================================================ */
export function SalaDoMestre({
  forma = "larga", emFila = false, teclado = false, conversa = [], novosDesde = Infinity,
  familias = [], mao = null, campo = "", convite = W.campo.convite,
  aoMudarCampo = null, aoEnviar = null, aoFamilia = null, aoPergunta = null, aoLivre = null, aoAsSeis = null, aoAcao = null, aoVoltar = null,
  refCampo = null, refConversa = null, refVoltar = null, refDaFamilia = null, aoRolar = null, rolou = false,
}) {
  const telefone = forma === "telefone";
  const cabeca = telefone ? (
    <header className="flex items-center justify-between" style={{ gap: 12, minHeight: 44, flex: "none" }}>
      <span className="flex flex-col" style={{ minWidth: 0 }}>
        <span style={{ color: T.inkMeio, ...letraDaMesa("rotulo") }}>{W.cabecalho.sobre}</span>
        <h2 id="sala-do-mestre-titulo" style={{ margin: 0, color: T.amberSoft, ...letraDaMesa("lugar") }}>{W.cabecalho.titulo}</h2>
      </span>
      <VoltarACena aoVoltar={aoVoltar} refVoltar={refVoltar} />
    </header>
  ) : (
    <header className="flex flex-col" style={{ gap: 6, flex: "none", paddingBottom: 12, borderBottom: `1px solid ${T.latao}` }}>
      <span className="flex items-center justify-between" style={{ gap: 12 }}>
        <span style={{ color: T.amberSoft, ...letraDaMesa("nome") }}>{W.cabecalho.sobre}</span>
        <VoltarACena aoVoltar={aoVoltar} refVoltar={refVoltar} />
      </span>
      <h2 id="sala-do-mestre-titulo" style={{ margin: 0, color: T.amberSoft, ...letraDaMesa("tituloObjeto") }}>{W.cabecalho.titulo}</h2>
      <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{W.cabecalho.aviso}</span>
    </header>
  );
  const Cv = S.conversa;
  /* com o teclado aberto ficam o lugar, a última troca e o bilhete (§8) */
  const itens = teclado ? ultimaTroca(conversa) : conversa;
  return (
    <div className="flex flex-col" data-sala-forma={forma} style={{ flex: 1, height: "100%", minHeight: 0, minWidth: 0, gap: S.folha.entreBlocos }}>
      {cabeca}
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div ref={refConversa} role="log" aria-live="polite" aria-label={PALAVRAS_DO_PAINEL_DA_SALA.conversa} tabIndex={0} onScroll={aoRolar || undefined} className="tv-scroll tv-anel-foco"
          style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: Cv.entreBilhetes, paddingRight: 4, scrollbarColor: `${alfa(T.latao, Cv.alfaDoPolegar)} transparent`, scrollbarWidth: "thin" }}>
          {itens.map((x, i) => {
            const novo = i >= novosDesde;
            if (x.tipo === "divisoria") return <DivisoriaDaConversa key={x.chave || i} texto={x.texto} />;
            if (x.tipo === "pergunta") return <BilheteDoJogador key={x.chave || i} texto={x.texto} naoChegou={!!x.naoChegou} novo={novo} />;
            return <BilheteDoMestre key={x.chave || i} bilhete={x.bilhete} novo={novo} aoAcao={aoAcao ? (b) => aoAcao(b, x) : null} />;
          })}
        </div>
        {rolou ? <span aria-hidden="true" data-esbatimento="" style={{ position: "absolute", left: 0, right: 0, top: 0, height: Cv.esbatimento, pointerEvents: "none", background: `linear-gradient(to bottom, ${T.couro}, ${alfa(T.couro, 0)})` }} /> : null}
      </div>
      {teclado ? null : (
        <div style={{ flex: "none", minWidth: 0 }}>
          <Atalhos familias={familias} mao={mao} emFila={emFila} telefone={telefone} aoFamilia={aoFamilia} aoPergunta={aoPergunta} aoLivre={aoLivre} aoAsSeis={aoAsSeis} refDaFamilia={refDaFamilia} />
        </div>
      )}
      <div style={{ flex: "none" }}>
        <BilheteEmBranco valor={campo} aoMudar={aoMudarCampo} aoEnviar={aoEnviar} convite={convite} refCampo={refCampo} />
      </div>
    </div>
  );
}
function VoltarACena({ aoVoltar, refVoltar }) {
  /* «O botão da mesa · Secundário» (44 de altura): o BotaoDaMesa não aceita
     ref, então o foco devolvido mora no invólucro (o primeiro botão dele) */
  return (
    <span ref={refVoltar} style={{ flex: "none" }} data-voltar-a-cena="">
      <BotaoDaMesa onClick={aoVoltar}>{W.voltar}</BotaoDaMesa>
    </span>
  );
}
/* com o teclado aberto (§8): a última divisória (o lugar), a última pergunta e o que veio depois */
export function ultimaTroca(conversa) {
  const c = Array.isArray(conversa) ? conversa : [];
  let i = -1;
  for (let k = c.length - 1; k >= 0; k--) if (c[k] && c[k].tipo === "pergunta") { i = k; break; }
  if (i < 0) return c.slice(-1);
  let div = null;
  for (let k = i - 1; k >= 0; k--) if (c[k] && c[k].tipo === "divisoria") { div = c[k]; break; }
  return [...(div ? [div] : []), ...c.slice(i)];
}

/* ============================================================
   A MOLDURA VIVA — portal no body, sem `inert` na raiz (a página continua a
   rolar), o foco preso na folha e devolvido, Esc que volta à cena ANTES do
   escudo (ouve em captura, e a tecla não chega a mais ninguém), o teclado do
   celular por visualViewport, a penumbra e o véu.
   ============================================================ */
const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
function medirJanela() {
  try {
    const l = window.innerWidth || 1440, a = window.innerHeight || 900;
    const vv = window.visualViewport;
    const teclado = vv && l < S.folha.quebra.largura && a - vv.height > S.folha.telefone.comTeclado.encolhe ? { alto: vv.height, topo: vv.offsetTop || 0 } : null;
    return { l, a, teclado };
  } catch (e) { return { l: 1440, a: 900, teclado: null }; }
}
export function PortaDaSalaDoMestre({ sala: estado = null, montarMesa = null }) {
  const s = estado && typeof estado === "object" ? estado : null;
  const aberta = !!(s && s.aberta);
  const [janela, setJanela] = React.useState(medirJanela);
  const [campo, setCampo] = React.useState("");
  const [convite, setConvite] = React.useState(W.campo.convite);
  const [mao, setMao] = React.useState(null);
  const [rolou, setRolou] = React.useState(false);
  const caixa = React.useRef(null);
  const campoRef = React.useRef(null);
  const conversaRef = React.useRef(null);
  const voltarRef = React.useRef(null);
  const familiaRef = React.useRef({});
  const noFim = React.useRef(true);
  const [novosDesde, setNovosDesde] = React.useState(Infinity);

  React.useEffect(() => {
    if (!aberta) return undefined;
    const medir = () => { try { setJanela(medirJanela()); } catch (e) { /* segue */ } };
    medir();
    try { window.addEventListener("resize", medir); if (window.visualViewport) window.visualViewport.addEventListener("resize", medir); } catch (e) { /* segue */ }
    return () => { try { window.removeEventListener("resize", medir); if (window.visualViewport) window.visualViewport.removeEventListener("resize", medir); } catch (e) { /* segue */ } };
  }, [aberta]);

  /* ao abrir: a mão fechada, o foco no bilhete em branco, a conversa no fim */
  const conversa = aberta ? aConversaDaFolha(s.sala, s.pendentes) : [];
  React.useEffect(() => {
    if (!aberta) return undefined;
    setMao(null); setConvite(W.campo.convite); noFim.current = true; setNovosDesde(conversa.length);
    const t = setTimeout(() => {
      try { if (campoRef.current) campoRef.current.focus(); } catch (e) { /* segue */ }
      try { const c = conversaRef.current; if (c) c.scrollTop = c.scrollHeight; } catch (e) { /* segue */ }
    }, 0);
    return () => clearTimeout(t);
  }, [aberta]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ancorada no fim: a resposta nova fica à vista — se o jogador rolou para cima, ela não o arrasta */
  /* a assinatura conta também a troca de «folheando» pela resposta, que é mais alta */
  const assinatura = conversa.map((x) => x.tipo + (x.bilhete ? ":" + x.bilhete.tipo : "")).join("|");
  React.useEffect(() => {
    if (!aberta) return;
    try { const c = conversaRef.current; if (c && noFim.current) c.scrollTop = c.scrollHeight; } catch (e) { /* segue */ }
  }, [aberta, assinatura, mao, janela.l, janela.a, !!janela.teclado]);

  /* Esc volta à cena antes de qualquer outro dono da tecla (o escudo ouve depois) */
  React.useEffect(() => {
    if (!aberta) return undefined;
    const tecla = (e) => {
      try { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (s.fechar) s.fechar(); } } catch (er) { /* segue */ }
    };
    try { window.addEventListener("keydown", tecla, true); } catch (e) { return undefined; }
    return () => { try { window.removeEventListener("keydown", tecla, true); } catch (e) { /* segue */ } };
  }, [aberta]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!aberta || typeof document === "undefined") return null;
  const g = aFolhaNaJanela(janela.l, janela.a, janela.teclado);
  const telefone = g.forma === "telefone";
  const mesa = () => { try { return montarMesa ? montarMesa() : null; } catch (e) { return null; } };
  const familias = (() => { try { return asSeisFamilias(); } catch (e) { return []; } })();
  const enviar = (pergunta) => {
    try {
      const foi = s.perguntar ? s.perguntar(pergunta) : false;
      /* a pergunta foi: a mão recolhe às seis, e a resposta fica com o espaço */
      if (foi) { setCampo(""); setConvite(W.campo.convite); setMao(null); noFim.current = true; }
    } catch (e) { /* uma pergunta que estoura não derruba a folha */ }
  };
  const focarCampo = () => setTimeout(() => { try { const c = campoRef.current; if (c) { c.focus(); const n = c.value.length; c.setSelectionRange(n, n); } } catch (e) { /* segue */ } }, 0);
  const aoFamilia = (f) => {
    try {
      const m = aMaoDePerguntas(mesa(), f.id);
      if (!m) return;
      if (m.abreCampo) { setMao(null); setConvite(m.abreCampo.convite || W.campo.convite); focarCampo(); return; }
      setMao(m);
    } catch (e) { /* segue */ }
  };
  const aoAsSeis = () => {
    const qual = mao && mao.familia;
    setMao(null);
    setTimeout(() => { try { const b = familiaRef.current[qual]; if (b) b.focus(); } catch (e) { /* segue */ } }, 0);
  };
  const aoLivre = (deixa) => { setCampo(String(deixa || "")); setMao(null); focarCampo(); };
  const aoAcao = (b, x) => {
    try {
      if (b.tipo === "jogada" && s.levarParaACena) s.levarParaACena(b.acao && b.acao.texto);
      else if (b.tipo === "naoOuviu" && s.deNovo) { if (s.deNovo(x && x.pergunta)) noFim.current = true; }
    } catch (e) { /* segue */ }
  };
  const aoRolar = (e) => {
    try {
      const c = e.currentTarget;
      noFim.current = c.scrollHeight - c.scrollTop - c.clientHeight < S.conversa.noFim;
      setRolou(c.scrollTop > 0);
    } catch (er) { /* segue */ }
  };
  const tecla = (e) => {
    if (e.key === "Escape") return;
    if (e.key !== "Tab") { e.stopPropagation(); return; }
    try {
      const lista = [...caixa.current.querySelectorAll(FOCAVEIS)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!lista.length) return;
      const primeiro = lista[0], ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    } catch (er) { /* o Tab segue o caminho de sempre */ }
  };
  const F = S.folha;
  return createPortal(
    <>
      <style>{cssDaCenaEspera()}</style>
      <div ref={caixa} role="dialog" aria-modal="true" aria-label={PALAVRAS_DO_PAINEL_DA_SALA.dialogo} data-sala-do-mestre="aberta" data-forma={g.forma} onKeyDown={tecla}
        className="tv-sala-folha" style={{ ...g.estilo, zIndex: F.zIndex, display: "flex" }}>
        <FolhaDeCouro largura="100%" alto="100%" maxAlto="none" rola={false} borda={F.borda} raio={F.raio} fio={g.fio} costura={g.costura}
          enchimento={g.enchimento.lado} traco={F.costura.traco} vao={F.costura.vao} alfaDaCostura={F.costura.alfa} semBaixo={g.semBaixo}
          interior={{ minWidth: 0, padding: `${g.enchimento.cima - g.fio}px ${g.enchimento.lado - g.fio}px ${g.enchimento.lado - (g.semBaixo ? 0 : g.fio)}px` }}>
          <SalaDoMestre forma={g.forma} emFila={g.emFila} teclado={!!g.teclado} conversa={conversa} novosDesde={novosDesde}
            familias={familias} mao={mao} campo={campo} convite={convite}
            aoMudarCampo={setCampo} aoEnviar={(t) => enviar(t)} aoFamilia={aoFamilia} aoPergunta={(p) => enviar(p)} aoLivre={aoLivre} aoAsSeis={aoAsSeis} aoAcao={aoAcao}
            aoVoltar={() => { try { if (s.fechar) s.fechar(); } catch (e) { /* segue */ } }}
            refCampo={campoRef} refConversa={conversaRef} refVoltar={voltarRef} refDaFamilia={familiaRef} aoRolar={aoRolar} rolou={rolou} />
        </FolhaDeCouro>
      </div>
    </>,
    document.body,
  );
}

/* ============================================================
   O ESTADO — useSalaDoMestre({ sala, porASala, montarMesa, chamarLeve, pode,
   campoRef, aoLevar, aberta/porAberta })
   · `sala`/`porASala`: a conversa guardada (o App é o dono do campo do save);
   · `montarMesa()`: a entrada de aMesaDaSala montada dos refs, na hora;
   · `chamarLeve(pedido)`: a fila leve de sempre → Promise<texto>; `pedido` é
     o de oPedidoLeve ({ pedido, leva: { pergunta, linhas }, letras });
   · `pode`: a mesa está à vista (fora da luta, sem objeto nem escudo aberto);
   · `campoRef`: a linha do campo, para «?» e para o foco devolvido;
   · `aoLevar(texto)`: «Levar para a cena» põe o texto na linha, sem enviar.
   Devolve o que a porta e a folha leem: { aberta, abrir, fechar, sala,
   pendentes, comResposta, perguntar, deNovo, levarParaACena }.
   ============================================================ */
export function useSalaDoMestre({ sala = null, porASala = null, montarMesa = null, chamarLeve = null, pode = false, campoRef = null, aoLevar = null, abertaRef = null } = {}) {
  const [aberta, setAberta] = React.useState(false);
  const [pendentes, setPendentes] = React.useState([]);
  const [comResposta, setComResposta] = React.useState(false);
  const aberto = React.useRef(false);
  const conta = React.useRef(0);
  const salaAtual = React.useRef(sala);
  salaAtual.current = sala;
  const guardar = (nova) => { try { salaAtual.current = nova; if (porASala) porASala(nova); } catch (e) { /* segue */ } };
  const marcar = (v) => { aberto.current = v; try { if (abertaRef) abertaRef.current = v; } catch (e) { /* segue */ } setAberta(v); };

  const abrir = () => { try { if (!pode || aberto.current) return; setComResposta(false); marcar(true); } catch (e) { /* segue */ } };
  const fechar = (texto) => {
    try {
      if (!aberto.current) return;
      marcar(false);
      /* a linha do campo volta com o texto inteiro, o cursor no fim e o foco nela */
      setTimeout(() => {
        try {
          const c = campoRef && campoRef.current;
          if (!c) return;
          c.focus();
          const n = typeof texto === "string" ? texto.length : c.value.length;
          c.setSelectionRange(n, n);
        } catch (e) { /* segue */ }
      }, 0);
    } catch (e) { /* segue */ }
  };

  /* a mesa deixou de estar à vista (a luta começou, um objeto abriu): a folha recolhe */
  React.useEffect(() => { if (!pode && aberto.current) fechar(); }, [pode]); // eslint-disable-line react-hooks/exhaustive-deps

  /* «?» abre a Sala quando a linha do campo está vazia, ou quando o foco não
     está em campo nenhum — e o «?» não é escrito */
  React.useEffect(() => {
    const tecla = (e) => {
      try {
        if (e.key !== "?" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || aberto.current || !pode) return;
        const ativo = document.activeElement;
        const escrita = !!(ativo && (ativo.tagName === "INPUT" || ativo.tagName === "TEXTAREA" || ativo.tagName === "SELECT" || ativo.isContentEditable));
        const linhaVazia = !!(campoRef && campoRef.current && ativo === campoRef.current && !String(campoRef.current.value || "").trim());
        if (escrita && !linhaVazia) return;
        if (document.querySelector('[aria-modal="true"], [role="alertdialog"], [role="dialog"]:not([aria-hidden="true"])')) return;
        e.preventDefault();
        abrir();
      } catch (er) { /* segue */ }
    };
    try { window.addEventListener("keydown", tecla); } catch (e) { return undefined; }
    return () => { try { window.removeEventListener("keydown", tecla); } catch (e) { /* segue */ } };
  }); // a cada render: lê o `pode` de agora

  const mesa = () => { try { return montarMesa ? montarMesa() : null; } catch (e) { return null; } };
  const pelaFila = (texto, onde, pedido) => {
    const n = ++conta.current;
    setPendentes((ps) => [...ps, { n, pergunta: texto, onde }]);
    let feito = false;
    const fim = (volta) => {
      if (feito) return;
      feito = true;
      try {
        const b = aRespostaDoPedido(volta);
        guardar(comATroca(salaAtual.current, { pergunta: texto, resposta: b, onde }));
      } catch (e) { /* segue */ }
      setPendentes((ps) => ps.filter((p) => p.n !== n));
      if (!aberto.current) setComResposta(true);
    };
    const P = O_PEDIDO_DA_SALA;
    const relogio = setTimeout(() => fim({ semRede: true }), P.tetoMs);
    try {
      Promise.resolve()
        .then(() => (chamarLeve ? chamarLeve(pedido) : Promise.reject(new Error("sem rede"))))
        .then((t) => { clearTimeout(relogio); fim({ texto: typeof t === "string" ? t : "" }); }, (e) => { clearTimeout(relogio); fim(aVoltaDoPedido(e)); });
    } catch (e) { clearTimeout(relogio); fim({ semRede: true }); }
  };
  const perguntar = (pergunta) => {
    try {
      const m = mesa();
      const r = responderNaSala(pergunta, m);
      if (!r || !r.resposta) return false;
      const texto = typeof pergunta === "string" ? pergunta.trim() : String((pergunta && pergunta.texto) || "");
      const onde = ondeDaPergunta(m);
      if (r.pedido) { pelaFila(texto, onde, r.pedido); return true; }
      guardar(comATroca(salaAtual.current, { pergunta: texto, resposta: r.resposta, onde }));
      return true;
    } catch (e) { return false; }
  };
  /* «Perguntar de novo»: o bilhete «não ouviu» daquela pergunta sai, e ela
     volta a ser feita (o «folheando» entra no fim da conversa) */
  const deNovo = (pergunta) => {
    try {
      const sv = garantirSalaDoMestre(salaAtual.current);
      const alvo = String(pergunta || "");
      let k = -1;
      for (let i = sv.trocas.length - 1; i >= 0; i--) {
        const tr = sv.trocas[i];
        if (tr && tr.resposta && tr.resposta.tipo === "naoOuviu" && tr.resposta.variante !== "soAsNotas" && (!alvo || tr.pergunta === alvo)) { k = i; break; }
      }
      if (k < 0) return false;
      const texto = sv.trocas[k].pergunta;
      guardar({ v: sv.v, trocas: [...sv.trocas.slice(0, k), ...sv.trocas.slice(k + 1)] });
      return perguntar(texto);
    } catch (e) { return false; }
  };
  const levarParaACena = (texto) => {
    try { const t = String(texto || ""); if (aoLevar) aoLevar(t); fechar(t); } catch (e) { /* segue */ }
  };
  return { aberta, abrir, fechar: () => fechar(), sala, pendentes, comResposta, perguntar, deNovo, levarParaACena };
}
