/* ============================================================
   UMA FRASE, UMA COBRANÇA (14/12/2026) — src/motor/uma-frase-uma-cobranca.js
   Pacote AO do lote da 21.ª.

   O defeito (a bancada do que sai da mão, 14/12): «Dou cinco moedas ao Varek
   Barba-Ruiva», com uma quest em curso no lugar, tirou ◉ 15 da bolsa e pôs
   duas linhas na tela — «◉ −10 moedas» e «◉ −5: Varek Barba-Ruiva recebe
   (bolsa: ◉ 76)» —, e a ficha ficou com ◉ 66. A pauta disse «Paguei ◉ 10 a
   quem estava aqui». O jogador disse cinco; saíram quinze, e a linha da
   entrega disse um saldo que a ficha não tinha.

   A causa: duas portas cobravam a mesma frase, e nenhuma sabia da outra. O
   gesto sem dado do quadro da quest (quadro-da-quest.js#aCartaDoGesto, no
   começo do turno) relia a frase e cobrava o custo do caminho da carta por
   conta própria — o `jaPagou` que o protegia era o que a proposta da frase
   cobrava, e com o Mestre vivo a proposta já não cobra; depois, a porta única
   (uma-porta-so.js#aPortaUnica) aplicava a transação que o ouvido leu, com
   uma bolsa que já não era a da ficha.

   O SISTEMA QUE FICA: A MOEDA QUE SAI POR UMA FRASE TEM UM DONO SÓ.
     · a porta única leu a frase como troca → a moeda é dela. O gesto não
       cobra nada; se a transação foi aplicada, ele recebe o que ela aplicou
       (quanto saiu da bolsa e a quem, pelo id) e decide a carta com isso, pelo
       contrato que o módulo do quadro já tinha (`gesto.pago`): deu o custo ou
       mais, a carta vira; deu menos, PAGAR_A_MENOS; quem recebeu não é quem a
       carta pede, a carta não vira. A troca recusada, no cartão, na pergunta
       ou no dado → o gesto espera (nada cobrado, nenhuma carta); depois do
       clique a transação aplica, e vale a mesma regra, uma vez só;
     · a porta única não leu troca (ou o Mestre vivo está desligado) → o gesto
       é o dono, como sempre, e cobra o custo do caminho uma vez.
   A frase que paga sem dizer quanto é da porta única (a pergunta, ou o cartão
   com o valor antes do clique): o gesto nunca tira da bolsa o que o jogador
   não viu.

   Módulo puro, sem React; o App só liga (dentro de calou).
   ============================================================ */

export const UMA_FRASE_UMA_COBRANCA = Object.freeze({
  /* o id do herói nas transações (a-troca-por-transacao.js) */
  heroi: "heroi",
  /* o tipo da coisa que é moeda nas transações */
  moeda: "moedas",
  /* o caminho da porta única em que a transação já foi aplicada à ficha */
  aplicado: "aplicado",
  /* os donos possíveis da moeda de uma frase */
  donos: Object.freeze({ gesto: "gesto", transacao: "transacao", espera: "espera" }),
  /* o gesto do quadro que a transação faz: moeda sem nada em troca é pagar;
     moeda como contrapartida de uma coisa que vem é comprar (GESTOS_DA_CARTA) */
  gestos: Object.freeze({ semContra: "pagar", comContra: "comprar" }),
});

const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const str = (x) => (typeof x === "string" ? x : "");
const inteiro = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) && n > 0 ? n : 0; };

/* ============================================================
   oDonoDaMoedaDaFrase(r) → "gesto" | "transacao" | "espera"
   `r`: o resultado de aPortaUnica para a frase do turno (ou null).
     · "gesto"     — a porta não leu troca: o gesto do quadro cobra como sempre;
     · "transacao" — a porta aplica a troca neste turno: o gesto espera o que
                     a transação aplicou e não cobra nada por conta própria;
     · "espera"    — a porta leu troca e ela não aplica agora (cartão,
                     pergunta, recusa, dado, desistência): nada se cobra e
                     nenhuma carta vira por esta frase.
   ============================================================ */
export function oDonoDaMoedaDaFrase(r) {
  const U = UMA_FRASE_UMA_COBRANCA;
  const R = obj(r);
  if (!R || !R.troca) return U.donos.gesto;
  return R.caminho === U.aplicado && arr(R.transacoes).length ? U.donos.transacao : U.donos.espera;
}

/* ============================================================
   aMoedaQueATransacaoDeu(transacoes, nomes) → null | { total, para, quem, gesto }
   A moeda que saiu da bolsa do herói pelas transações aplicadas, e a quem:
     · `oQue` moedas, de "heroi" → vai a `para`;
     · `contra` moedas, para "heroi", sem prazo → vai a `de` (a coisa veio, a
       moeda foi; com prazo a contrapartida fica devida e não saiu agora).
   `para`: o id de quem recebeu; `quem`: o nome dele (de `nomes`, o mapa
   { id: nome } de nomesDasTransacoes), nunca um pedaço de nome; `gesto`: o
   gesto do quadro que a transação fez (UMA_FRASE_UMA_COBRANCA.gestos).
   Moeda a mais de uma pessoa, ou nenhuma moeda: null (o gesto não vira
   carta nenhuma — não há um «a quem» só).
   ============================================================ */
export function aMoedaQueATransacaoDeu(transacoes, nomes) {
  const U = UMA_FRASE_UMA_COBRANCA;
  const N = obj(nomes) || {};
  const porQuem = new Map();
  let comContra = false;
  for (const t of arr(transacoes)) {
    const T = obj(t);
    if (!T) continue;
    const oQue = obj(T.oQue), contra = obj(T.contra);
    if (T.de === U.heroi && oQue && oQue.tipo === U.moeda && inteiro(oQue.quantos) && str(T.para) && T.para !== U.heroi) {
      porQuem.set(T.para, (porQuem.get(T.para) || 0) + inteiro(oQue.quantos));
    }
    if (T.para === U.heroi && contra && contra.tipo === U.moeda && inteiro(contra.quantos) && !(inteiro(T.prazo) && T.consentimento !== "devido") && str(T.de) && T.de !== U.heroi) {
      porQuem.set(T.de, (porQuem.get(T.de) || 0) + inteiro(contra.quantos));
      comContra = true;
    }
  }
  if (porQuem.size !== 1) return null;
  const [para, total] = [...porQuem.entries()][0];
  return Object.freeze({ total, para, quem: str(N[para]), gesto: comContra ? U.gestos.comContra : U.gestos.semContra });
}
