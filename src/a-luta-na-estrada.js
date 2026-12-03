/* ============================================================
   A LUTA NA ESTRADA (Pacote J, R6 da 22.ª sessão · 03/12/2026) — src/a-luta-na-estrada.js

   A 22.ª sessão mandou ao Narrador o maior pedido da casa: 83.338
   caracteres, no turno 18 — uma luta na estrada (quatro capangas, um
   Druida com as habilidades armadas, a companheira, a quest da biblioteca
   aberta). O teto é ~82 mil (o-teto-do-pedido.js). O mapa por secção do
   pedido mostrou o que pesava e não servia ao golpe: a cidade de PARTIDA.

   Na estrada o registo continua a dizer a cidade de onde o herói saiu (é
   ela que a viagem lê para «voltar»), e o rodapé levava, no meio da luta,
   os locais e a gente dela (O QUE EXISTE EM…, ~2,1 mil), a forma da
   muralha, os sítios fora dos muros (~1 mil), as saídas de um passo e a
   gente por conhecer da praça (~0,9 mil). Nada disso está na vala onde a
   luta acontece — e tudo convida o Narrador a trazer a praça para a
   estrada.

   É a mesma régua da masmorra (masmorra-sem-cidade.js, DENTRO_DA_MASMORRA):
   POR TABELA, e só enquanto a luta dura. Fora da luta o turno sai como
   antes. O que FICA: a VIAGEM PAUSADA (diz em que trecho a luta é, e que a
   estrada espera), o ONDE da pauta, o TERRENO DA LUTA, quem está em cena e
   os vetos.

   E a régua do pior caso (testes/o-pior-pedido.mjs) mostrou que a luta
   DENTRO da cidade era ainda maior (86 mil): a muralha, os sítios fora dos
   muros, as saídas de um passo e a gente por conhecer da praça também não
   decidem um golpe dado na taverna. Esses calam em QUALQUER luta
   (EM_QUALQUER_LUTA); só os locais e a gente da cidade — o «use isto, não
   invente» de quem está NELA — ficam na luta da cidade e calam na da
   estrada (NA_LUTA_DA_ESTRADA).

   Puro, sem React. Provado em testes/teste-o-teto-e-os-miudos.mjs.
   ============================================================ */

const obj = (o) => (o && typeof o === "object" ? o : {});

/* O QUE CALA NA LUTA DA ESTRADA. `cala: true` = mudo enquanto a luta dura
   na estrada; `false` = fica, e o porquê diz por que fica. As chaves do
   "aqui" são as de `aquiDoTurno` (masmorra-sem-cidade.js). */
export const NA_LUTA_DA_ESTRADA = Object.freeze({
  daqui: Object.freeze({ cala: true, porque: "os locais, a gente e os rumores da cidade de partida — a luta é na estrada, longe deles" }),
  viagem: Object.freeze({ cala: false, porque: "a VIAGEM PAUSADA diz em que trecho a luta é e que a estrada espera — sem ela o Narrador resolve a luta num lugar genérico" }),
  ondeEstou: Object.freeze({ cala: false, porque: "o local marcado, quando há, é onde o herói está" }),
});

/* É uma luta na estrada? Luta aberta, jornada em curso e nenhuma masmorra
   (lá dentro manda DENTRO_DA_MASMORRA). Lixo nunca é luta na estrada. */
export function eLutaNaEstrada(estado) {
  const e = obj(estado);
  const mm = e.masmorra;
  if (mm && typeof mm === "object" && !mm.encerrada) return false;
  return !!(e.combate && typeof e.combate === "object") && !!(e.jornada && typeof e.jornada === "object");
}

/* A CIDADE QUE A RELEVÂNCIA LÊ. Na estrada o registo guarda a cidade de
   partida, e a relevância do turno (relevancia.js) contava como «em jogo»
   toda a gente que vive nela — numa campanha longa, a cidade inteira, e com
   ela as linhas dela em PESSOAS CONHECIDAS e no cânone, no meio da estrada.
   Quem vive na cidade de partida não está na estrada: na jornada a
   relevância lê cidade nenhuma, e em jogo fica quem anda com o herói, quem
   a missão pede e quem o turno cita. Na masmorra, a mesma régua de
   DENTRO_DA_MASMORRA (masmorra-sem-cidade.js: «lá dentro a cena é a
   sala»): o lugar em jogo é a masmorra, que a relevância já lê pelo nome.
   E na LUTA, em qualquer lugar: quem vive na cidade e não está na luta não
   decide o golpe — em jogo fica quem está nela (o grupo, quem a cena e as
   duas últimas narrações citam, quem o turno nomeia, quem a missão pede, a
   gente do prédio onde se luta, que a relevância lê pelo nome do lugar).
   Fora das três, a cidade do registo, como sempre. */
export function cidadeDaRelevancia(estado) {
  const e = obj(estado);
  const mm = e.masmorra;
  const naMasmorra = !!(mm && typeof mm === "object" && !mm.encerrada);
  if (naMasmorra || (e.jornada && typeof e.jornada === "object") || (e.combate && typeof e.combate === "object")) return "";
  return typeof e.cidadeAtual === "string" ? e.cidadeAtual : "";
}

/* O QUE CALA EM QUALQUER LUTA (na cidade, na estrada ou no ermo). As bancas
   abertas: a 22.ª mandou, no meio da luta, a carroça e as lojas da cidade
   com o estoque — ninguém compra entre dois golpes. E o que é da cidade e
   não do chão da luta: a forma da muralha, os sítios fora dos muros, as
   saídas de um passo e a gente por conhecer. Tudo volta no turno em que a
   luta acaba. */
export const EM_QUALQUER_LUTA = Object.freeze({
  mercado: Object.freeze({ cala: true, porque: "ninguém compra nem vende entre dois golpes; as bancas voltam ao fim da luta" }),
  formaDaCidade: Object.freeze({ cala: true, porque: "muralha, portão e cais são a cidade vista de fora, não o chão onde se luta" }),
  arredores: Object.freeze({ cala: true, porque: "os locais a meia hora dos muros não são o lugar da luta" }),
  saidas: Object.freeze({ cala: true, porque: "as saídas de um passo são de quem anda; da luta só se sai pelo sistema" }),
  povoar: Object.freeze({ cala: true, porque: "a gente por conhecer é a da praça, e ninguém se apresenta no meio de um golpe" }),
});

/* `id` cala nesta luta? Lixo, ou sem luta aberta, nunca cala. */
export function calaNaLuta(id, estado) {
  const e = obj(estado);
  if (!(e.combate && typeof e.combate === "object")) return false;
  const k = Object.prototype.hasOwnProperty.call(EM_QUALQUER_LUTA, id) ? EM_QUALQUER_LUTA[id] : null;
  return !!(k && k.cala === true);
}

/* `id` cala neste estado? Só na luta da estrada, e só o que a tabela manda. */
export function calaNaLutaDaEstrada(id, estado) {
  if (!eLutaNaEstrada(estado)) return false;
  const k = Object.prototype.hasOwnProperty.call(NA_LUTA_DA_ESTRADA, id) ? NA_LUTA_DA_ESTRADA[id] : null;
  return !!(k && k.cala === true);
}
