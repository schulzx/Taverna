/* ============================================================
   A PROSA A LIMPO (Lote L das correções da 19.ª sessão · 01/12/2026)
   src/a-prosa-a-limpo.js — mente/lancamento/mestre-vivo-sessao-19.md §4

   O defeito visto: o órgão do trato (o-trato-por-voce.js) convertia as
   falas em Node, e a tela mostrou «Tu queres apertar», «a tua mão»,
   «Tens até o sino». A suíte da peça estava verde.

   A CLASSE: quem limpa a prosa age DEPOIS de ela ser publicada. No envio
   do turno, `aplicarResposta` publicava a mensagem do Mestre com o texto
   cru (pela entrega do motor, `aEntrega`), e só depois o portão e o trato
   corriam — o resultado do trato ia ao histórico e ao recibo, nunca à
   tela. Um limpador novo, ligado no mesmo sítio, teria o mesmo destino.

   O MECANISMO: um ponto só por onde toda prosa do Mestre passa antes de
   chegar à tela e ao histórico.
     · `OS_QUE_LIMPAM` é a tabela dos limpadores puros (texto entra, texto
       sai, sem estado), na ordem em que correm. Limpador novo entra AQUI,
       e passa a valer na tela, no histórico e na crônica de uma vez;
     · `aProsaALimpo(texto)` corre a tabela; um limpador que estoura é
       pulado e o texto segue como estava (nunca pode custar o turno);
     · `asFalasALimpo(mensagens)` passa a limpo as mensagens cujo autor é
       de `AUTORES_DA_PROSA` — é o que a porta da tela (`pushMsgs`, no
       App) chama antes de pôr qualquer linha no relato, inclusive as que
       o portão segurou e soltou depois.
   A prova de fiação (testes/teste-a-prosa-a-limpo.mjs) falha se alguém
   publicar uma fala do Mestre por fora desta porta.
   ============================================================ */
import { oTratoPorVoce } from "./o-trato-por-voce.js";

/* os limpadores, na ordem em que correm (a suíte lê a tabela de volta) */
export const OS_QUE_LIMPAM = Object.freeze([
  Object.freeze({ nome: "o trato por você", limpar: oTratoPorVoce }),
]);

/* quem fala prosa no relato: só o Mestre (as linhas do sistema saem de
   tabela, e a catraca check-pt-br já as guarda na fonte) */
export const AUTORES_DA_PROSA = Object.freeze(["mestre"]);

/* A PEÇA: o texto passa por todos os limpadores. O que não é string volta
   tal qual. Idempotente, porque cada limpador é. */
export function aProsaALimpo(texto) {
  if (typeof texto !== "string" || !texto) return texto;
  let out = texto;
  for (const l of OS_QUE_LIMPAM) {
    try {
      const r = l.limpar(out);
      if (typeof r === "string") out = r;
    } catch { /* o limpador que estoura é pulado: a prosa segue como estava */ }
  }
  return out;
}

/* A PORTA DA TELA: as mensagens do relato, com a prosa do Mestre a limpo.
   Imutável: a mensagem trocada é uma cópia; sem troca nenhuma, volta a
   MESMA lista (quem compara por referência não vê mudança). */
export function asFalasALimpo(mensagens) {
  if (!Array.isArray(mensagens)) return mensagens;
  let mudou = false;
  const out = mensagens.map((m) => {
    if (!m || typeof m !== "object" || !AUTORES_DA_PROSA.includes(m.autor) || typeof m.texto !== "string") return m;
    const t = aProsaALimpo(m.texto);
    if (t === m.texto) return m;
    mudou = true;
    return { ...m, texto: t };
  });
  return mudou ? out : mensagens;
}
