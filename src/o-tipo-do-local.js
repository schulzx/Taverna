/* ============================================================
   O TIPO DO LOCAL (Lote C2b, 29/11/2026) — src/o-tipo-do-local.js

   O primeiro elo de «a luta é a cena» (a-luta-e-a-cena.js, o cabeçalho):
   uma tabela só com TODO tipo de local que os moldes dão, e o chão da luta
   (grid.js) e o achado da etapa (espolios.js) saem dela. Não importa nada:
   o grid.js lê-a no topo do módulo.
   ============================================================ */
const sem = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/* ---------------- 1. O TIPO DO LOCAL ----------------
   Cada tipo de local que os moldes dão (moldes.js, LOCAIS_*), sem acento:
     · `planta`: o chão da luta ali (uma chave de PLANTAS, grid.js), ou
       null quando nenhuma planta é desse tipo — aí vale o chão de sempre
       (o interior, a rua, o bioma), mas NUNCA o palpite do covil;
     · `sitio`: a chave de ACHADO_DO_SITIO (espolios.js) — o que a etapa
       que fecha ali deixa.
   O poço das brigas é um salão com balcão, mesas e apostadores (a Roda
   dos Punhos da 18.ª sessão): a planta da taverna. A arena a céu aberto é a
   praça com a arcada. O cais é o convés. O cemitério é o muro caído. */
export const O_TIPO_DO_LOCAL = Object.freeze({
  taverna: Object.freeze({ planta: "taverna", sitio: "taverna" }),
  "taverna do porto": Object.freeze({ planta: "taverna", sitio: "taverna" }),
  descanso: Object.freeze({ planta: "taverna", sitio: "taverna" }),
  mercado: Object.freeze({ planta: "cidade", sitio: "mercado" }),
  "feira do andar": Object.freeze({ planta: "cidade", sitio: "mercado" }),
  "mercado de espolios": Object.freeze({ planta: "cidade", sitio: "mercado" }),
  concourse: Object.freeze({ planta: "cidade", sitio: "mercado" }),
  praca: Object.freeze({ planta: "cidade", sitio: "mercado" }),
  portal: Object.freeze({ planta: "cidade", sitio: "ruina" }),
  templo: Object.freeze({ planta: null, sitio: "templo" }),
  "capela do degrau": Object.freeze({ planta: null, sitio: "templo" }),
  "capela do mar": Object.freeze({ planta: null, sitio: "templo" }),
  "capela do vacuo": Object.freeze({ planta: null, sitio: "templo" }),
  forja: Object.freeze({ planta: null, sitio: "forja" }),
  oficina: Object.freeze({ planta: null, sitio: "forja" }),
  "oficina de casco": Object.freeze({ planta: null, sitio: "forja" }),
  estaleiro: Object.freeze({ planta: null, sitio: "forja" }),
  quartel: Object.freeze({ planta: null, sitio: "quartel" }),
  "posto de seguranca": Object.freeze({ planta: null, sitio: "quartel" }),
  forte: Object.freeze({ planta: null, sitio: "forte" }),
  cadeia: Object.freeze({ planta: null, sitio: "cadeia" }),
  cela: Object.freeze({ planta: null, sitio: "cadeia" }),
  biblioteca: Object.freeze({ planta: null, sitio: "biblioteca" }),
  arquivo: Object.freeze({ planta: null, sitio: "biblioteca" }),
  "casa de cartas": Object.freeze({ planta: null, sitio: "biblioteca" }),
  "nucleo de dados": Object.freeze({ planta: null, sitio: "biblioteca" }),
  docas: Object.freeze({ planta: "navio", sitio: "docas" }),
  cais: Object.freeze({ planta: "navio", sitio: "docas" }),
  "doca de atracacao": Object.freeze({ planta: "navio", sitio: "docas" }),
  arena: Object.freeze({ planta: "cidade", sitio: "arena" }),
  "arena do andar": Object.freeze({ planta: "cidade", sitio: "arena" }),
  "poco das brigas": Object.freeze({ planta: "taverna", sitio: "arena" }),
  "poco de gravidade": Object.freeze({ planta: "taverna", sitio: "arena" }),
  cemiterio: Object.freeze({ planta: "ruina", sitio: "cemiterio" }),
  guilda: Object.freeze({ planta: null, sitio: "guilda" }),
  "casa de banhos": Object.freeze({ planta: null, sitio: "casa" }),
  enfermaria: Object.freeze({ planta: null, sitio: "casa" }),
});

/* o tipo de um local pela tabela (com ou sem acento, qualquer caixa) →
   { tipo, planta, sitio } | null (o que a tabela não conhece) */
export function oTipoDoLocal(tipo) {
  const k = sem(tipo);
  if (!k || !Object.prototype.hasOwnProperty.call(O_TIPO_DO_LOCAL, k)) return null;
  return { tipo: k, ...O_TIPO_DO_LOCAL[k] };
}
