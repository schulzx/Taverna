/* ============================================================
   O FATO NO SEU TURNO (05/12/2026, Pacote AA do lote da 21.ª, a 26.ª sessão, Y6)

   T13 da 26.ª: o golpe que derrubou Brigid pediu a prosa do desfecho no
   mesmo clique, e enquanto ela vinha o jogador tocou «Recolher tudo» e
   «Respirar fundo». A prosa chegou dizendo o que a pauta dizia quando foi
   pedida — o chão cheio —, e o «[RECOLHIMENTO — JÁ APLICADO]» dos três
   itens foi parar na pauta do turno SEGUINTE, como coisa daquele turno.
   T23: o achado de uma etapa de quest («✧ … +7», que cai depois da
   narração, na fila do fim do turno) voltou no turno seguinte como «FATO
   DESTE TURNO: Neste turno o sistema mudou a bolsa do herói: ◉ +7». E no
   próprio desfecho as duas linhas do chão nem concordavam: o veto da mão
   lia o chão inteiro, a vitória só o que caiu na luta.

   A CAUSA, uma só: o «antes» do turno era o instante em que o Narrador foi
   chamado (App#bolsaDoUltimoEnvioRef; o envelope do recolhimento, que
   espera na nota). O que mudava de mão com a prosa no ar, ou depois dela,
   ficava para o turno seguinte e era contado como dele.

   A REGRA: o que muda de mão antes de a prosa ser pedida é fato daquele
   turno, e só dele; o que o sistema aplica com a prosa já pedida fica na
   linha da tela, e não volta no turno seguinte como «fato deste turno».
     · aBolsaDoFimDoTurno — o retrato da mão que o próximo envio compara é o
       do FIM do turno (depois do Cronista e das quests da fila), e não o do
       envio; se outro envio já guardou o dele, esse fica;
     · oRecolhimentoVaiANota — recolher com um turno no ar só entra na nota
       se ela ainda espera um envio (o desfecho na fila, atrás da fala da
       entrada: aí é fato dele); com a nota já levada, fica na linha da tela;
     · oChaoDaVitoria — a vitória diz o chão de agora, o mesmo que o veto da
       mão lê (a-mao-da-frase.js#oVetoDaMao), e não só o que caiu na luta.
   ============================================================ */

const arr = (x) => (Array.isArray(x) ? x : []);

export const O_FATO_NO_SEU_TURNO = Object.freeze({
  /* o porquê de cada regra, para a suíte ler de volta */
  porque: Object.freeze({
    bolsa: "o retrato da mão do turno é o do fim dele: o que caiu com a prosa no ar não volta como fato do turno seguinte",
    recolhimento: "recolher com a prosa já pedida fica na linha da tela; com a nota à espera de um envio, é fato desse envio",
    chao: "a vitória diz o chão de agora, o mesmo do veto da mão",
    vitoria: "o que se recolhe na tela da vitória é do turno da vitória: fica como já contado, e não volta como fato do turno seguinte",
  }),
});

/* guardada: o retrato que está no ref agora; doEnvio: o que este turno guardou ao enviar; agora: () => o retrato de
   agora (só é lido se for para trocar). → o retrato que o próximo envio deve comparar */
export function aBolsaDoFimDoTurno(guardada, doEnvio, agora) {
  if (doEnvio == null || guardada !== doEnvio) return guardada;
  try { const a = typeof agora === "function" ? agora() : agora; return a == null ? guardada : a; } catch { return guardada; }
}

/* { noAr: um turno com a prosa pedida e ainda não acabado, notaPendente: a nota tem texto à espera de um envio } */
export function oRecolhimentoVaiANota(estado) {
  const e = estado && typeof estado === "object" ? estado : {};
  return !e.noAr || !!e.notaPendente;
}

/* 05/12 (Pacote AE, a 27.ª, AE4): Y6 não valeu ao vivo. A prosa do desfecho é pedida no golpe que acaba a luta, e quem
   joga lê a tela da vitória enquanto ela vem — e recolhe DEPOIS de ela chegar, com o turno já fechado. Sem prosa no ar e
   sem nota à espera, oRecolhimentoVaiANota mandava o «[RECOLHIMENTO — JÁ APLICADO]» à nota, e a mão do turno seguinte
   (que compara com o retrato do fim do turno da vitória) dizia «FATO DESTE TURNO: … entrou Retalho de Couro»: o que se
   recolhe na tela da vitória virava fato de um turno que não tinha nada com ele.
   A DECISÃO (pela raiz das duas que o briefing deu): o recolhimento da tela da vitória é do turno da vitória, e fica
   registrado como já contado — a tela já o diz («🤲 Você recolhe», e o «na bolsa» na linha do chão). Esperar a tela
   fechar para pedir a prosa mudaria o golpe final (o clique que mata já pede a cena dele) e deixaria a prosa refém de um
   painel que quem joga pode largar aberto.
     · com a nota à espera de um envio (o desfecho na fila): vai à nota — é fato desse envio;
     · com a prosa no ar: fica na linha da tela, e o retrato do fim do turno (aBolsaDoFimDoTurno) já o absorve;
     · com o turno já fechado: fica na linha da tela, e o retrato guardado passa a ser o de depois do recolhimento
       (`trocar`) — só se ele ainda é o de antes, para não engolir outra mudança que o turno seguinte deve contar.
   Fora da tela da vitória: a regra de Y6, como era.
   estado: { daVitoria, noAr, notaPendente, guardadaEraADeAntes } → { nota, trocar } */
export function oRecolhimentoDaVitoria(estado) {
  const e = estado && typeof estado === "object" ? estado : {};
  if (!e.daVitoria) return Object.freeze({ nota: oRecolhimentoVaiANota(e), trocar: false });
  if (e.notaPendente) return Object.freeze({ nota: true, trocar: false });
  return Object.freeze({ nota: false, trocar: !e.noAr && !!e.guardadaEraADeAntes });
}

/* chao: { itens } (o chão de agora); caiu: [achado] (o que a luta deixou) → os achados que a vitória diz */
export function oChaoDaVitoria(chao, caiu) {
  const agora = arr(chao && typeof chao === "object" ? chao.itens : null).filter(Boolean);
  return agora.length ? agora : arr(caiu).filter(Boolean);
}
