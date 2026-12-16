/* ============================================================
   O TETO DO PEDIDO (Pacote J, R6 da 22.ª sessão · 03/12/2026) — src/o-teto-do-pedido.js

   «O teto de prompt é sagrado» (CLAUDE.md): pior caso ~82 mil caracteres.
   Até aqui o número morava solto em três asserções de teste-prompt.mjs, e
   media só o SYSTEM montado por `montarSystemPrompt` — sem a pauta, sem o
   rodapé do turno, sem o histórico da janela e sem o JSON que vai à rede.
   A 22.ª sessão mostrou a diferença: a régua dizia ~77 mil e o jogo mandou
   83.338 (turno 18, uma luta na estrada).

   Daqui em diante o teto é UM número, de tabela, e mede o que a rede leva:
   o corpo do pedido ao Narrador, `{ system, messages, maxTokens, formato,
   tarefa, cache }`, serializado como o App o manda (`tamanhoDoPedido`). A
   régua do pior caso (testes/o-pior-pedido.mjs) monta esse corpo pela peça
   de verdade (`oPedidoDoTurno`), na pior cena que o jogo produz.

   `historico` é o histórico longo do pior caso, e é medida, não palpite:
   a janela ancorada respira até JANELA_MIN + SALTO_DA_ANCORA − 1 mensagens
   (janela.js), e as narrações guardadas nas sessões 19–22 mediram em média
   335–385 caracteres (a maior, 746); as frases do jogador, 40–94. O pior
   caso põe todas as narrações acima da média medida (400) e todas as
   frases acima da maior média (100) — 47 mensagens assim são ~11,5 mil,
   mais do que qualquer janela real das quatro sessões. `inimigos` é a luta
   mais cheia que o jogo deixa nascer: o bando do encontro e da emboscada
   é aparado por `quantosPara` (orcamento.js) com o teto de 12
   (encontros.js e emboscada.js passam `{ max: 12 }`). O tabuleiro aceita
   todos (`posicionar` em anéis, grid.js).

   Medido em 03/12 com esta régua (a luta e a paz, na estrada, na masmorra
   e na cidade): HEAD e005dcb3 mandava 95.103 na luta da estrada, 92.645 na
   da cidade e 87.317 na da masmorra, e 84.628 na estrada sem luta — a 22.ª
   viu 83 mil porque a cena dela era menor que a pior. O Pacote J pôs as
   seis abaixo do teto (a maior, a luta na cidade, em 81.137).

   Puro, sem React. Provado em testes/teste-o-teto-e-os-miudos.mjs e
   testes/teste-prompt.mjs.
   ============================================================ */

export const TETO_DO_PEDIDO = Object.freeze({
  chars: 82000,
  historico: Object.freeze({ letrasDaNarrativa: 400, letrasDaFrase: 100 }),
  inimigos: 12,
  porque: "o pedido inteiro que vai à rede — system, pauta, rodapé, histórico da janela e o JSON —, na pior cena que o jogo monta",
});

const str = (x) => (typeof x === "string" ? x : "");

/* O tamanho do pedido como a rede o leva: o corpo JSON que o App manda a
   /api/narrador. `pedido` é o que `oPedidoDoTurno` devolve em `pedido`. */
export function tamanhoDoPedido(pedido) {
  const p = pedido && typeof pedido === "object" ? pedido : {};
  const corpo = {
    system: str(p.system),
    messages: Array.isArray(p.messages) ? p.messages : [],
    maxTokens: Number(p.maxTokens) || 0,
    formato: str(p.formato),
    tarefa: str(p.tarefa),
    cache: p.cache && typeof p.cache === "object" ? p.cache : {},
  };
  return JSON.stringify(corpo).length;
}

/* ---------------- O RESGATE CABE NO PEDIDO ----------------
   (16/12/2026, Pacote AS, etapa 1) A pauta tem duas fases (pauta.js#oCorteDaPauta): a lei, no TETO_DA_PAUTA, e o
   resgate da história, num orçamento à parte (A_HISTORIA_RESGATADA). O resgate somava ao pedido sem olhar para o
   teto dele, e arrastava mais do que a linha resgatada: o coração que nomeia o chefe abre a lista dos chefes
   inteira (mundo-base.js#resumoChefesPrompt, pelos sinais do turno). Medido no AQ: o pior pedido passou de 81.324 a
   81.836, e um pedido isolado cresceu 954 com 700 de orçamento — o teto de pé por sorte do caso medido.

   A regra, pela classe: O QUE A HISTÓRIA RESGATA É O QUE CABE NO QUE SOBRA DO PEDIDO. O pedido monta-se com o
   orçamento inteiro e mede-se como a rede o leva (tamanhoDoPedido), com tudo o que o resgate arrastou; se passa do
   teto, monta-se de novo com o orçamento encolhido pelo excesso, e a última volta é sem resgate nenhum. As portas
   do App só recebem as escritas da volta que fica; a sorte de todas as voltas é a mesma (motor/pedido-do-turno.js).
     voltas: quantas montagens no máximo; a última é sempre com o orçamento em zero (a pauta da lei, à letra). */
export const O_RESGATE_NO_PEDIDO = Object.freeze({
  voltas: 3,
  porque: "o resgate da história nunca fura o teto do pedido: encolhe pelo excesso medido, e na última volta é zero",
});
