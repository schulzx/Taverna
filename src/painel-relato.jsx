/* ============================================================
   O RELATO — Taverna (A1 · B1, 10/10/2026)

   O registo da página: o que o jogador disse, o que o Mestre contou, e as
   corridas de linhas do sistema entre um e outro. Morou no `App.jsx` até
   A1, e saiu dele inteiro, sem mudar um pixel — é uma mudança de casa, não
   de forma.

   POR QUE SAIU: a auditoria de A1 (`mente/a1-jogo.md`) mexe no relato
   em quase todas as peças — a dobra da luta, o recibo do turno, as portas.
   Dentro do arquivo de vinte e seis mil linhas, cada uma dessas mudanças
   pedia o bastão. Aqui, o relato passa a ser da mesa.

   O QUE O APP PASSA, e só isto (o resto é deste módulo):
     mensagens   a lista do registo, como está no save
     carregando  o turno partiu e a resposta não voltou (o filete âmbar)
     voz         { i, status } do botão de ouvir, ou null
     abertura    o índice da resposta que abre com cerimónia, ou null
     aoAbrir     (porta) => abre a aba/sub-aba que a linha com seta anuncia
     portaViva   (porta) => boolean: a porta ainda abre AGORA (abas.js#aPortaVale; Pacote X)
     aoOuvir     (i, texto) => lê em voz alta a resposta i
     tocaveis    { i, marcas, escrita, aberta, onToque, onAbrir, onFechar,
                 onVerbo } ou null — TP (09/11): os nomes da resposta i (a
                 de agora) passam a ser as fichas. `marcas` é o que o motor
                 devolve (`marcasDaProsa`); o resto é o mesmo estado e as
                 mesmas mãos do `EmCena`. Só a resposta i recebe marcas: as de
                 cima voltam a ser prosa (TP 7). Sem ele, a página é a de antes.
     horizonte   { i, dados, chegada, aoTocarLugar } ou null — TL 9: o
                 horizonte do sítio ONDE SE CHEGOU entra no relato, no turno
                 da chegada (a resposta i), como bloco que rola com a prosa
                 (a FaixaDoRumo, forma telefone). Sem ele (ou sem dados), 0 px.

   07/11 · TL (a tela limpa): A PÁGINA É A FOLHA. A folha de cada resposta
   saiu — o pergaminho é a área que rola inteira (.tv-folha, no App) —, e por
   isso tudo o que aqui era letra solta no couro passa à tinta do papel: a
   tua fala (tintaMeio 7,78, com o filete em tintaDim), a runa (a brasa
   6,71), o botão de ouvir, as linhas do sistema (tintaMeio / tintaDim, a
   porta em brasa). O que tem chão próprio — o ladrilho, as dobras, o
   recibo — continua da paleta da mesa, pousado por cima (a regra da folha).

   OS CAMPOS DA MENSAGEM que este módulo conhece: `autor`, `texto`, e os
   três de A1, todos novos e ignorados pela versão antiga:
     naLuta     a mensagem entrou com a luta aberta (`pushMsgs`, B1)
     recibo     na mensagem do Mestre: a fila de `reciboDoTurno` (B2)
     fimDaLuta  na última mensagem da luta: `{ caidos, rodadas, recibo,
                desfecho }` — é ela que fecha a dobra "A luta" (B2)

   A1 · QUEM MORA ONDE NÃO SE DECIDE AQUI: `arrumarORelato` (glifos.js),
   pura e provada em Node, lê `moradaDaLinha` e devolve os itens da
   página; este módulo só os desenha. `recibo` e `cala` não se desenham
   (ficam no save); `dia` vira a dobra "O dia"; a luta que fechou vira UMA
   dobra, "A luta", onde ela fechou. A PROSA DO MESTRE NUNCA ENTRA NUMA
   DOBRA (`formas.md` §A1, divergência 4).
   ============================================================ */

import React, { useState } from "react";
import { T, TIPOS, ALVOS, ESBATIMENTO, LADRILHO, PAGINA, RECIBO } from "./estilo.js";
/* a tinta das linhas soltas na página (TL 8: a página é o pergaminho) */
const TINTA = { meio: T.tintaDoPergaminhoMeio, dim: T.tintaDoPergaminhoDim, porta: T.brasaNoPergaminho };
import { DivisoriaRunica, Prosa, BotaoDeOuvir, Glifo, LadrilhoDoAssunto, Recibo, Dobra, useMesa } from "./ui.jsx";
import { FaixaDoRumo } from "./painel-mapa-vivo.jsx";
import { NotaDoMestre, Lacre, letraDaMesa } from "./pecas-da-mesa.jsx";

/* V4 · A VOZ DO SISTEMA DEIXA DE SER MÁQUINA (F1 §1.2). Até aqui toda linha
   do sistema na folha era JetBrains Mono 12 numa caixa escura (84 % dos
   caracteres visíveis sem IA, analise-visual §3.4): o terminal dentro do
   livro. Agora é a nota do Mestre (Spectral itálico 14, na margem, com um
   traço de pena) e, quando é selo, o lacre. A frase já diz o tipo; o traço
   só confirma: ganho (musgo), regra (brasa), aviso (perigo). A ordem desta
   tabela é a ordem do teste: o primeiro que casa decide. */
export const TIPO_DA_NOTA = [
  { tipo: "aviso", tom: "impedido" },
  { tipo: "ganho", lacre: "conquista", casa: /^(Conquista|T[íi]tulo)\b/i },
  { tipo: "ganho", casa: /(^\+|\bXP\b|\bmoedas?\b|\bganh|\bachou|\bencontrou|\bsubiu)/i },
  { tipo: "regra" },
];
export function tipoDaNota(texto, tom = "neutro") {
  const linha = String(texto == null ? "" : texto);
  return TIPO_DA_NOTA.find((r) => (r.tom ? r.tom === tom : r.casa ? r.casa.test(linha) : true)) || TIPO_DA_NOTA[TIPO_DA_NOTA.length - 1];
}
import { ChipDoAchado } from "./painel-espolio.jsx";
import { marcasParaProsa, CartaoNaProsa } from "./painel-fichas.jsx";
import { assuntoDaLinha, arrumarORelato, cabecalhoDaLuta, linhasDaLuta } from "./glifos.js";
import { SUBS_GESTAO } from "./abas.js";
/* As frases dos verbos da fileira (golpe.js, pela tela da batalha): é por
   elas que o eco do verbo se reconhece e cala dentro da dobra da luta. Lidas
   da tabela, nunca escritas aqui — no dia em que um verbo mudar de frase, o
   eco dele continua a calar. */
import { fileiraDeVerbos } from "./tela-de-batalha.js";
const FRASES_DOS_VERBOS = (() => { try { return fileiraDeVerbos().map((v) => v.frase).filter(Boolean); } catch (e) { return []; } })();

/* ---------------- O SINAL DE SETA FICA RESERVADO AO QUE SE TOCA (R3) ----------------
   O defeito mais curto do estudo de R1, e o mais difícil de defender: o
   Mestre fecha o turno escrevendo uma linha de sistema com o sinal de
   seta — o glifo universal de "vá aqui" — e o que chega ao DOM é
   `{tag:"SPAN", clicavel:false, cursor:"auto"}`. Nove afordâncias no
   primeiro ecrã, zero tocáveis. O jogo desenha a porta e não põe a
   maçaneta, e o que está do outro lado existe, funciona e é bom.

   A LEI NOVA, escrita pelo `desenho` em R1 e aplicada aqui: o sinal de
   seta fica reservado ao que se toca. Onde ele não puder abrir nada, ELE
   SAI — não fica um glifo a mentir. As duas metades vivem juntas de
   propósito: quem um dia acrescentar uma linha nova com seta ou lhe dá
   destino, ou vê a seta desaparecer sozinha na tela.

   O ROTULO SAI DA MESMA TABELA QUE ESCREVEU A LINHA. `falaDaNovidade`
   monta o texto a partir de `SUBS_GESTAO`; ler o rótulo de volta da
   MESMA lista é o que impede as duas pontas de divergirem. Uma lista de
   nomes escrita à mão aqui envelheceria no dia em que uma aba mudasse de
   nome — e envelheceria calada, porque a linha continuaria a aparecer,
   só que morta outra vez.

   (O Códex é o único que não está em `SUBS_GESTAO`: ele é aba de cima,
   mora em `ABAS_COM_PORTA`, e lá o rótulo não é campo da tabela. É a
   única cópia, e está aqui declarada em vez de escondida.) */
const SETA_DA_PORTA = "\u25B8 ";
/* (A1 \u00B7 B3: o Di\u00E1rio \u00E9 a segunda aba de cima com porta \u2014 a do aceite,
   "\u25B8 Di\u00E1rio \u2014 {t\u00EDtulo} \u00B7 pr\u00F3ximo: {passo}", que `portaDoAceite` escreve no
   App. Sem esta entrada a seta mentia: a linha nascia e n\u00E3o abria nada. O id
   \u00E9 o de `ABAS` no App, o mesmo que `abrirPortaDoSistema` passa a `setAba`.) */
const PORTAS_DO_SISTEMA = [
  ...SUBS_GESTAO.map((sub) => ({ rotulo: sub.rotulo, aba: "gestao", sub: sub.id })),
  { rotulo: "C\u00F3dex", aba: "codex", sub: null },
  { rotulo: "Di\u00E1rio", aba: "diario", sub: null },
];
function portaDaLinhaDeSistema(texto) {
  const linha = String(texto == null ? "" : texto);
  if (!linha.startsWith(SETA_DA_PORTA)) return null;
  const nome = linha.slice(SETA_DA_PORTA.length).split("\u2014")[0].trim();
  if (!nome) return null;
  return PORTAS_DO_SISTEMA.find((p) => p.rotulo.toLowerCase() === nome.toLowerCase()) || null;
}
function semSetaQueMente(texto) {
  const linha = String(texto == null ? "" : texto);
  return linha.startsWith(SETA_DA_PORTA) ? linha.slice(SETA_DA_PORTA.length) : linha;
}

/* ---------------- UMA CORRIDA DE LINHAS DO SISTEMA (v9.32) ----------------
   O que não se dobra fica em cima, como sempre foi. O que é contabilidade
   pura desce para uma linha só de saldo, que abre com um toque. A dobra
   nasce FECHADA de propósito: quem quer conferir a conta clica; quem quer
   ler a cena não precisa fazer nada. */
function BlocoSistema({ visiveis = [], dobradas = [], saldo = "", aoAbrir, portaViva }) {
  const [aberto, setAberto] = useState(false);
  /* ---------------- A FORMA SEGUE O CONTEÚDO (v9.149) ----------------
     A pílula centralizada foi feita para o aviso de uma linha ("⛔ item
     equipado"), e serve muito bem para isso. O recap da retomada é uma
     LISTA — lugar, o que pesou, o que ficou devendo — e dentro da pílula
     ele virava um parágrafo corrido e centralizado: as quebras de linha
     sumiam e seis fatos viravam um muro.

     A regra não é "recap tem forma própria", é mais simples e vale para
     o que vier depois: texto com quebra de linha é bloco, texto sem
     quebra é pílula. Quem escreve a mensagem decide a forma sem precisar
     saber que esta função existe. */
  /* V3b (25/09) · A PÍLULA CENTRADA SAIU; cada fala é uma LINHA com o
     `LadrilhoDoAssunto` (36, glifo 16 — a linha do registo da v3, `47:2`) e a
     frase alinhada à coluna. O emoji do motor vira o assunto por
     `assuntoDaLinha` (`glifos.js`); o motor não se toca. `⛔` vira o tom
     Impedido (ladrilho oco, frase a cinza), não um glifo. Sem assunto, um
     vazio de 36: as frases ficam na mesma coluna. A porta é a linha feita
     botão: a seta no ladrilho (o assunto dela é IR), fio `lineStrong` e a
     largura do texto (`v3-jogo.md` §9.2-1: sem fio, lia-se frase realçada).
     O alvo continua o de R3: quem abre uma porta cumpre `ALVOS.piso`, e o
     ladrilho nunca é o alvo — é a linha inteira. */
  const linha = (txt, i) => {
    const bruto = String(txt);
    /* 04/12 (Pacote X): a porta é de agora (abas.js#aPortaVale) — a que já não abre nada perde a seta e fica lembrança */
    const porta0 = aoAbrir ? portaDaLinhaDeSistema(bruto) : null;
    const porta = porta0 && (typeof portaViva !== "function" || portaViva(porta0)) ? porta0 : null;
    const { tom, resto } = assuntoDaLinha(semSetaQueMente(bruto));
    const bloco = resto.includes("\n");
    /* V4: a porta é uma tira de papel com a seta de brasa (a forma da
       Proposta, F1 §4), Spectral itálico 14; o alvo continua ALVOS.piso */
    if (porta) return (
      <button key={i} type="button" onClick={() => aoAbrir(porta)} className="tv-fade tv-anel-foco w-fit max-w-full text-left flex items-center"
        style={{ ...letraDaMesa("notaDoMestre"), color: TINTA.porta, minHeight: ALVOS.piso, gap: LADRILHO.espaco, cursor: "pointer", background: T.ossoLume, border: "1px solid " + TINTA.dim, borderRadius: 3, padding: "0 14px 0 10px" }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" style={{ flex: "none" }}><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke={TINTA.porta} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className={bloco ? "whitespace-pre-line min-w-0" : "min-w-0"}>{resto}</span>
      </button>
    );
    const nota = tipoDaNota(resto, tom);
    return (
      <div key={i} className={"tv-fade flex items-start" + (bloco ? " whitespace-pre-line" : "")} style={{ gap: 10 }} data-nota={nota.tipo}>
        {nota.lacre ? <span className="shrink-0" style={{ marginTop: -4 }}><Lacre tamanho="P" tipo={nota.lacre} bate /></span> : null}
        <NotaDoMestre tipo={nota.tipo}>{resto}</NotaDoMestre>
      </div>
    );
  };
  const doSaldo = assuntoDaLinha(saldo);
  return (
    <div className="tv-coluna space-y-2">
      {visiveis.map(linha)}
      {dobradas.length > 0 && (
        <div className="tv-fade flex flex-col gap-1.5">
          <button onClick={() => setAberto((v) => !v)}
            title={aberto ? "Esconder as rolagens e os golpes" : "Ver rolagem por rolagem, golpe por golpe"}
            className="tv-anel-foco w-full text-left flex items-center rounded-xl"
            style={{ ...letraDaMesa("notaDoMestre"), minHeight: ALVOS.piso, gap: LADRILHO.espaco, color: TINTA.meio }}>
            <LadrilhoDoAssunto glifo={doSaldo.glifo || "dado"} />
            <span style={{ color: TINTA.porta }}>{doSaldo.resto}</span>
            <span style={{ opacity: 0.7 }}>{aberto ? "▴ esconder" : `▾ ${dobradas.length} linhas`}</span>
          </button>
          {aberto && (
            <div className="w-full space-y-1" style={{ paddingLeft: LADRILHO.lado + LADRILHO.espaco }}>
              {dobradas.map((t, i) => { const d = assuntoDaLinha(t); return (
                <div key={i} className="flex items-center gap-2" style={{ ...letraDaMesa("notaDoMestre"), color: TINTA.dim }}>
                  {d.glifo ? <Glifo nome={d.glifo} tamanho={14} /> : null}<span>{d.resto}</span>
                </div>
              ); })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- A1 · A DOBRA "O DIA" (#39) ----------------
   O dia que vira traz o reino, a festa, o boato e as rendas — vários,
   um atrás do outro. O Matt abre o dia com uma frase e guarda o resto
   para quem perguntar: a PRIMEIRA notícia fica à vista, e as outras moram
   numa `A dobra` (a de R15, sem eixo novo: `mais 2 notícias`), que fecha
   no mesmo alvo, o último da lista. */
function DobraDoDia({ linhas = [], aoAbrir, portaViva }) {
  const [aberta, setAberta] = useState(false);
  if (!linhas.length) return null;
  const vistas = aberta ? linhas : linhas.slice(0, 1);
  return (
    <div className="flex flex-col gap-2">
      <BlocoSistema visiveis={vistas} aoAbrir={aoAbrir} portaViva={portaViva} />
      {linhas.length > 1 && (
        <div className="tv-coluna">
          <Dobra quantos={linhas.length - 1} singular="notícia" plural="notícias"
            estado={aberta ? "aberta" : "dobrada"} aoAlternar={() => setAberta((v) => !v)} />
        </div>
      )}
    </div>
  );
}

/* ---------------- A1 · A3 · A DOBRA "A LUTA" (`formas.md` §A1 2) ----------------
   A luta inteira numa dobra só, fechada, onde ela FECHOU. O cabeçalho diz
   quem caiu e as rodadas (no telefone, só quem caiu) e leva o recibo da
   luta — a ficha da abertura contra a do fecho, nunca a soma das frases.
   Aberta, a gramática do rastro da batalha (peça 104): uma linha por golpe,
   glifo do assunto a `inkDim` e a conta em mono `TIPOS.maquina` a
   `inkMeio`; `rodada n` é um rótulo de máquina; a fala livre do jogador
   fica na voz dele (Spectral itálico). O relato não herda a mono 10 do
   rastro — a letra volta ao piso. Nenhuma porta nasce lá dentro. */
const ENTRE_GLIFO_E_LINHA = 8;
function LinhaDaLuta({ linha }) {
  const altura = { lineHeight: `${RECIBO.entrelinha}px` };
  if (linha.rotulo) {
    return <div style={{ ...letraDaMesa("rotulo"), ...altura, color: T.inkMeio }}>{linha.rotulo}</div>;
  }
  if (linha.voz === "jogador") {
    return <div className="tv-body" style={{ ...altura, fontSize: TIPOS.rotulo, fontStyle: "italic", color: T.inkMeio }}>{linha.texto}</div>;
  }
  return (
    <div className="flex items-start" style={{ ...letraDaMesa("servico"), ...altura, gap: ENTRE_GLIFO_E_LINHA, color: T.inkMeio }}>
      <span aria-hidden="true" className="inline-flex items-center shrink-0" style={{ height: RECIBO.entrelinha, width: TIPOS.piso, color: T.inkDim }}>
        {linha.glifo ? <Glifo nome={linha.glifo} tamanho={TIPOS.piso} /> : null}
      </span>
      <span className="min-w-0">{linha.texto}</span>
    </div>
  );
}
function DobraDaLuta({ linhas = [], fimDaLuta = null }) {
  const [aberta, setAberta] = useState(false);
  const mesa = useMesa();
  const f = fimDaLuta || {};
  return (
    <div className="tv-fade tv-coluna">
      <Dobra conteudo="luta" cabecalho={cabecalhoDaLuta(f, { telefone: !mesa })} recibo={Array.isArray(f.recibo) ? f.recibo : null}
        telefone={!mesa} estado={aberta ? "aberta" : "dobrada"} aoAlternar={() => setAberta((v) => !v)}>
        {linhasDaLuta(linhas).map((l, k) => <LinhaDaLuta key={k} linha={l} />)}
      </Dobra>
    </div>
  );
}

/* ---------------- A1 · A2 · O RECIBO DEBAIXO DA PROSA (`formas.md` §A1 1) ----------------
   Dentro do bloco da resposta, a `PAGINA.entreParagrafos` do último
   parágrafo, alinhado à esquerda DA PROSA (o recibo pertence à resposta,
   não ao recuo das linhas da mesa). Chega com a prosa — se o turno o
   calcula depois, aparece no fim do bloco SEM movimento e só cresce para
   baixo. Vazio: 0 px, nem a margem. */
/* TE11 (09/11, formas.md §TE 3) · o achado do turno é o PRIMEIRO chip do
   recibo: os chips `achado` (o App põe-nos à frente) desenham-se com a peça
   deles (ChipDoAchado: a raridade, o «melhor», e tocar abre o exame do
   chão); o resto é o Recibo de sempre, com a regra de corte de sempre.
   `achados`: { heroi, aoTocar } — sem ele, o achado cai no Recibo como texto. */
function ReciboDaResposta({ chips, achados = null, pousa = false }) {
  const mesa = useMesa();
  const lista = Array.isArray(chips) ? chips : [];
  if (!lista.length) return null;
  const comPeca = !!(achados && typeof achados === "object");
  const deAchado = comPeca ? lista.filter((c) => c && c.tipo === "achado" && c.achado) : [];
  const resto = comPeca ? lista.filter((c) => !(c && c.tipo === "achado" && c.achado)) : lista;
  if (!deAchado.length) {
    return (
      <div style={{ marginTop: PAGINA.entreParagrafos }}>
        <Recibo chips={resto} telefone={!mesa} naPagina />
      </div>
    );
  }
  return (
    <div className="flex items-center flex-wrap" style={{ marginTop: PAGINA.entreParagrafos, gap: mesa ? RECIBO.entre : RECIBO.entreTelefone }}>
      {deAchado.map((c, i) => <ChipDoAchado key={"a" + i} achado={c.achado} heroi={achados.heroi || null} aoTocar={achados.aoTocar} pousa={pousa} />)}
      {resto.length ? <div className="flex-1 min-w-0"><Recibo chips={resto} telefone={!mesa} naPagina /></div> : null}
    </div>
  );
}

/* ---------------- TP · A PROSA TOCÁVEL (formas.md §TP 10, item 4) ----------------
   A resposta de agora com os nomes que o motor marcou: a `Prosa` com as
   marcas, o sr-only das linhas no fim (o `aria-describedby` de cada nome) e o
   cartão junto ao nome aberto. Mora no módulo, nunca dentro do render. */
function ProsaTocavel({ texto, abertura, tocaveis }) {
  const refs = React.useRef({});
  const base = "tv-nome-" + React.useId().replace(/:/g, "");
  const idDoCartao = base + "-cartao";
  const tv = tocaveis || {};
  const marcas = marcasParaProsa(tv.marcas, {
    escrita: tv.escrita, aberta: tv.aberta, onToque: tv.onToque, onAbrir: tv.onAbrir, onFechar: tv.onFechar,
    idDoCartao, idBase: base, refs,
  });
  const aberta = tv.aberta == null ? null : marcas.find((m) => m.id === tv.aberta) || null;
  const focar = (id) => { try { const el = refs.current[String(id)]; if (el) el.focus({ preventScroll: true }); } catch (e) { /* sem foco, segue */ } };
  /* o que conta como «dentro» para o toque fora: qualquer nome desta resposta */
  const nomes = React.useMemo(() => ({ contains: (el) => Object.values(refs.current).some((b) => !!b && b.contains(el)) }), []);
  const comLinha = marcas.filter((m) => m.idDaLinha);
  return (
    <>
      <Prosa texto={texto} abertura={abertura} marcas={marcas} />
      {comLinha.length ? (
        <div className="sr-only">
          {comLinha.map((m) => <span key={m.idDaLinha} id={m.idDaLinha}>{m.linha}</span>)}
        </div>
      ) : null}
      {aberta ? (
        <CartaoNaProsa id={idDoCartao} ficha={aberta.ficha} ancora={refs.current[String(aberta.id)] || null} raiz={nomes}
          focar={focar} onFechar={tv.onFechar} onVerbo={tv.onVerbo} />
      ) : null}
    </>
  );
}

/* ---------------- O RELATO ----------------
   Os componentes moram no módulo, nunca dentro de um render: um componente
   declarado no corpo de outro remonta a cada letra e mata o foco. O `Relato`
   devolve um fragmento — os mesmos filhos que o laço devolvia dentro da área
   que rola —, e por isso o DOM é o de antes, nó por nó. */
export function Relato({ mensagens, carregando = false, voz = null, abertura = null, aoAbrir, portaViva = null, aoOuvir, horizonte = null, tocaveis = null, achados = null }) {
  /* `= []` no destructuring não cobre `null`: trata-se aqui. */
  const lista = Array.isArray(mensagens) ? mensagens : [];
  /* TE11: o chip do achado pousa só na resposta mais nova; nas de trás, parado */
  let ultimaDoMestre = -1;
  for (let j = lista.length - 1; j >= 0; j--) { if (lista[j] && lista[j].autor === "mestre") { ultimaDoMestre = j; break; } }
  return (
    <>
      {arrumarORelato(lista, { frasesDosVerbos: FRASES_DOS_VERBOS }).map((item, k) => {
        /* v9.32: as linhas do sistema chegam AGRUPADAS. Uma rodada de
           combate empurrava vinte balões iguais entre a ação do
           jogador e a narração — e a narração, que é o que ele quer
           ler, sumia no meio. Agora o que muda uma decisão continua na
           tela e a contabilidade vira uma linha de saldo, com o
           detalhe a um toque.
           A1: e antes disso cada linha passa pela sua morada — o que o
           recibo diz e o que a tela já disse não chegam aqui; o dia e a
           luta chegam como as suas dobras. */
        if (item.tipo === "bloco") return <BlocoSistema key={`b${item.inicio}`} {...item} aoAbrir={aoAbrir} portaViva={portaViva} />;
        if (item.tipo === "dia") return <DobraDoDia key={`d${item.inicio}`} linhas={item.linhas} aoAbrir={aoAbrir} portaViva={portaViva} />;
        if (item.tipo === "luta") return <DobraDaLuta key={`l${item.inicio}`} linhas={item.linhas} fimDaLuta={item.fimDaLuta} />;
        const i = item.i, m = item.m;
        if (m.autor === "jogador") {
          /* R3: a fala do jogador FICA na página — um livro também
             regista o que você disse —, mas em itálico, recuada, em
             `inkMeio` e com filete próprio. Nunca tem a cor nem o peso
             da prosa do Mestre. Sai o balão alinhado à direita, que era
             a gramática do Messenger num RPG de texto.

             E o FILETE ÂMBAR enquanto se espera: o `jogo` mediu que,
             durante os 14,3 s com a tela apagada, a frase que o jogador
             acabou de escrever é o ÚNICO sinal de que o turno foi
             enviado. Uma espera muda de catorze segundos é o jogador a
             perguntar se clicou. A saída é o acontecimento, não o
             relógio: chegando a resposta, o filete assenta sozinho.

             O que FALTA, e fica dito em vez de improvisado: `formas.md`
             pede que este filete RESPIRE (pulso lento de 1,6 s, no
             filete e nunca no texto) e que `A voz` tenha um eixo
             `Resposta`. R2 não fabricou nem um nem outro — a peça só
             tem `quem` e `voz`. Pedido ao `desenho`, não inventado
             aqui. */
          /* TL 8 (Figma 307:809): na página de pergaminho a tua fala é tinta
             meia em itálico, na letra da prosa, recuada por um filete de 2 em
             tintaDim (6,56) — sem caixa e sem o cabeçalho «Você» (na folha só
             há tinta). O filete da espera passa à brasa do papel (6,71; o
             âmbar daria 1,56 sobre o pergaminho), e assenta quando o Mestre
             responde. */
          const esperaResposta = carregando && i === lista.length - 1;
          return (
            <div key={i} className="tv-fade tv-coluna" data-fala="jogador">
              <div className="tv-body whitespace-pre-wrap"
                style={{ fontSize: TIPOS.prosa, lineHeight: PAGINA.entrelinha, fontStyle: "italic", color: TINTA.meio, paddingLeft: 12, borderLeft: `2px solid ${esperaResposta ? TINTA.porta : TINTA.dim}` }}>{m.naFolha || m.texto}</div>
            </div>
          );
        }
        /* A RESPOSTA DO MESTRE (R2 → V5).

           COMEÇA POR UMA RUNA, e não por `O MESTRE`: a runa ornamental
           do meio da prosa da pessoa (`129:20`) passa a ter um sentido
           só — *começa uma resposta* —, uma por resposta e nunca dentro
           dela (o `jogo`, V5 §4). O BOTÃO DE OUVIR NÃO SAI: fica na ponta
           direita da runa, com o alvo de 48 de R2, e o estado dele
           (preparando, lendo) passa a ser o glifo e o nome do botão.

           A PROSA É PARÁGRAFOS a 16 (`Prosa`, ui.jsx), como o nó, e não
           um bloco com linhas vazias de 27,6. A medida continua a de R2:
           `.tv-coluna` (65ch, centrada, peso 300) — é o único desvio
           grande da composição da pessoa, que corre a prosa a 1 086 px
           (~137 caracteres por linha; a WCAG 1.4.8 pede ≤ 80).

           A ABERTURA DE CERIMÔNIA (a primeira frase na letra de
           `ABERTURA`) só no turno que `abertura` marcou: a chegada a
           um lugar novo e a primeira resposta da sessão. */
        return (
          <div key={i} data-msg={i} className="tv-fade tv-coluna" style={{ scrollMarginTop: ESBATIMENTO.altura }}>
            {horizonte && horizonte.i === i && horizonte.dados ? (
              <div data-horizonte="chegada" style={{ marginBottom: PAGINA.entreBlocos }}>
                <FaixaDoRumo dados={horizonte.dados} chegada={horizonte.chegada || null} telefone aoTocarLugar={horizonte.aoTocarLugar || null} />
              </div>
            ) : null}
            <DivisoriaRunica respiro={0} naFolha ponta={<BotaoDeOuvir naFolha estado={voz && voz.i === i ? (voz.status === "gerando" ? "preparando" : "lendo") : "muda"} aoOuvir={() => aoOuvir && aoOuvir(i, m.texto)} />} />
            {tocaveis && tocaveis.i === i && Array.isArray(tocaveis.marcas) && tocaveis.marcas.length
              ? <ProsaTocavel texto={m.texto} abertura={abertura === i ? "cerimonia" : "nenhuma"} tocaveis={tocaveis} />
              : <Prosa texto={m.texto} abertura={abertura === i ? "cerimonia" : "nenhuma"} />}
            {/* A1 · A2: `m.recibo` — o que a ficha mudou neste turno
                (`reciboDoTurno`, que o App calcula no fim do turno, B2) —
                desenha-se por baixo da prosa. */}
            <ReciboDaResposta chips={m.recibo} achados={achados} pousa={i === ultimaDoMestre} />
          </div>
        );
      })}
    </>
  );
}
