/* ============================================================
   A ECONOMIA DOS ACHADOS (04/12/2026, Pacote X, a 25.ª sessão) — Taverna

   Em 36 turnos a bolsa recebeu ◉ 137 achadas sem procurar (a estrada, o troco
   da etapa, o segredo que a busca abriu) contra ◉ 105 pagas pelas duas quests:
   o achado ao acaso rendia mais que o trabalho. A régua é a PAGA MÉDIA DE UMA
   QUEST DO NÍVEL (`pagaMediaDaQuest`: a base das moedas × a média das
   temperaturas do começo — o que as quests da 25.ª pagaram, 56 e 49), e todo
   achado ao acaso se mede contra ela:

   · `caminho`: o múltiplo que o achado de uma etapa (espolios.js,
     ACHADO_DO_SITIO, `moedas`) paga por cima do seu número — o troco que caiu
     da banca, ◉ 25 no nível 2, passa a ◉ 12;
   · `teto`: o máximo que UM achado paga, em fração da paga média — a estrada
     (encontros.js), a etapa, e o segredo achado pela busca
     (mundo-base.js#recompensaDoAchado paga dc × 4 ou dc × 12, sem nível:
     ◉ 72 e ◉ 168 a um herói de nível 1);
   · a CATRACA (testes/teste-o-confronto-ouve-o-falar.mjs): o esperado por
     turno do que se acha sem procurar (a estrada a cada turno, no pior caso,
     e o achado da etapa repartido por `turnosPorQuest`) fica abaixo de
     `esperadoMax` da paga média por quest. Com os números de antes a conta
     dava mais que uma quest inteira.

   Folha sem importações de propósito: espolios.js e encontros.js leem daqui,
   e os dois vivem no mesmo anel de importações — uma importação a mais entre
   eles muda a ordem em que os módulos acordam (o NUMERO_POR_EXTENSO de
   mercado.js caía antes de existir). `base` e `temperaturas` repetem
   BASE_DAS_MOEDAS e PAGA_DA_QUEST (brasa, chama) de espolios.js; a suíte lê
   as duas de volta e o vermelho diz se divergirem.
   ============================================================ */

export const A_ECONOMIA_DOS_ACHADOS = Object.freeze({
  base: Object.freeze({ fixo: 25, porNivel: 12 }),
  temperaturas: Object.freeze({ brasa: 1, chama: 1.5 }),
  caminho: 0.5,
  teto: Object.freeze({ estrada: 0.25, caminho: 0.5, segredo: 0.75 }),
  turnosPorQuest: 18,
  esperadoMax: 0.6,
  porque: "o achado ao acaso não pode render mais que o trabalho: quem faz a quest ganha mais do que quem anda à toa",
});

/* A paga média de uma quest do nível, em moedas. */
export function pagaMediaDaQuest(nivel) {
  const E = A_ECONOMIA_DOS_ACHADOS;
  const ts = Object.values(E.temperaturas);
  const n = Math.max(1, Math.min(20, Math.floor(Number(nivel) || 1)));
  return (E.base.fixo + E.base.porNivel * n) * (ts.reduce((a, b) => a + b, 0) / ts.length);
}

/* O máximo que UM achado ao acaso paga no nível (`qual`: estrada, caminho,
   segredo): moedas → moedas no teto. `qual` desconhecido: as moedas como
   vieram. */
export function oAchadoNoTeto(moedas, nivel, qual) {
  const m = Math.max(0, Math.floor(Number(moedas) || 0));
  const f = Number(A_ECONOMIA_DOS_ACHADOS.teto[qual]);
  if (!Number.isFinite(f)) return m;
  return Math.min(m, Math.max(1, Math.round(pagaMediaDaQuest(nivel) * f)));
}
