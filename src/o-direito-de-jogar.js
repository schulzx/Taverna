/* ============================================================
   O DIREITO DE JOGAR (pacote CT1, 17/12/2026) — Taverna

   A pessoa decidiu (17/12): grátis limitado + assinatura; entrar por link
   de e-mail e por uma conta de fora (o nome dela mora em `api/`); só quem cria a sala a dois precisa assinar. A planta
   é `mente/lancamento/a-conta-a-assinatura-e-a-sala.md`, e a primeira lei
   dela é esta: O DIREITO DE JOGAR É CÓDIGO, E O SERVIDOR É O ÁRBITRO. Uma
   tabela diz o que cada plano pode; este módulo dá o veredito; o portão
   (`api/_portao.js`) aplica. O navegador mostra, nunca decide: quem edita o
   `localStorage` não ganha turno.

   Este módulo é a regra, e só a regra. Puro, provado em Node, sem React,
   sem rede, sem `node:crypto`. Quem é a conta (a sessão) e qual é o
   registro do direito dela (o que o aviso do pagamento gravou) chegam de
   fora, injetados — como a licença (`src/licenca.js`) faz com o armazém.
   Nenhum nome de provedor mora aqui (lei 2 da planta: vendedor é trocável).

   ---------------- A UNIDADE: A CHAMADA, E NÃO O TURNO ----------------

   O jogador lê «turnos». O servidor NÃO vê turnos: vê pedidos a
   `/api/narrador`, e um turno faz mais de um (o Narrador, a segunda escrita
   quando a primeira vem sem narrativa, o Cronista, a fila leve; a 18.ª
   sessão mediu 1,4 chamada por turno). O corpo do pedido traz `tarefa`
   («leve» ou não), mas é o NAVEGADOR que a escreve: contar turnos pela
   etiqueta seria contar o que o cliente declara, e um cliente que marcasse
   tudo «leve» nunca gastaria turno. A única coisa que o servidor enxerga
   sozinho, e que custa dinheiro toda vez, é a chamada que ele encaminha.

   Por isso a tabela guarda o teto EM CHAMADAS, e a conversão para os
   turnos que o jogador lê mora num lugar só: `A_CHAMADA_E_O_TURNO`. Ela é
   uma fração de inteiros (7 chamadas = 5 turnos, os 1,4 medidos) para a
   conta não tropeçar em vírgula flutuante: 21 chamadas são 15 turnos
   exatos, e 140 são 100. Quando a medida mudar, muda essa linha — e a
   suíte lê de volta que os tetos ainda dão os turnos que a pessoa aprovou.

   ---------------- O LADO SEGURO ----------------

   Registro `null`, ilegível, de plano desconhecido, sem validade ou
   vencido NUNCA é assinante: é `gratis` (com conta) ou `visitante` (sem).
   Nunca é erro também — um registro torto não pode custar o turno de
   ninguém. O erro só pode cair para o lado de quem paga a conta da IA.
   ============================================================ */

/* ---------------- OS PLANOS ----------------
   Os números iniciais da planta (15, 15, 100 turnos por dia), em chamadas
   pela conversão de baixo. `chamadasPorMes: null` = sem teto do mês: a
   planta recomenda um, e a pessoa decide o número junto com o preço.
   `criaSala`: só o assinante abre a sala a dois; o convidado entra sempre
   (`vereditoDaSala`). `contaPor`: o que o portão usa como «quem» — o
   endereço para quem não tem conta (o portão de hoje), a conta para quem
   tem (e a campanha vai com ela para outro aparelho). */
export const PLANOS_DE_JOGO = Object.freeze({
  visitante: Object.freeze({ id: "visitante", chamadasPorDia: 21, chamadasPorMes: null, criaSala: false, contaPor: "endereco" }),
  gratis: Object.freeze({ id: "gratis", chamadasPorDia: 21, chamadasPorMes: null, criaSala: false, contaPor: "conta" }),
  assinante: Object.freeze({ id: "assinante", chamadasPorDia: 140, chamadasPorMes: null, criaSala: true, contaPor: "conta" }),
});

/* A conversão, num lugar só (o porquê está no cabeçalho). */
export const A_CHAMADA_E_O_TURNO = Object.freeze({ chamadas: 7, turnos: 5 });

/* O que a tela vai precisar, em número: a partir de quantos turnos
   restantes ela avisa «restam N» (o veredito antes do clique, lei 5 da
   planta). */
export const AVISO_DO_FIM = Object.freeze({ turnosRestantes: 3 });

/* ---------------- A VIRADA DO DIA (ajuste do CT1, pacote CT2a, 17/12) ----------------
   O dia do direito era o dia UTC, e a meia-noite UTC é 21:00 em Brasília:
   a mesa fechava no meio da sessão da noite, a hora em que mais se joga.
   Decisão de quem rege (a planta, §7): o dia do direito vira às 05:00 de
   Brasília. Brasília não tem horário de verão desde 2019, então o fuso é um
   deslocamento fixo de -180 min, e a virada é às 08:00 UTC em qualquer data.
   O contador do direito no portão (`dentroDoDireito`, api/_portao.js) lê o
   dia por `diaDoDireito`, e a tela lê a hora por `viraEm` do resumo: um
   relógio só. O teto antigo por endereço e o orçamento da casa continuam no
   dia UTC — com a chave desligada, nada muda. */
export const VIRADA_DO_DIREITO = Object.freeze({ horaLocal: 5, fusoMin: -180 });

const MS_DO_DIA = 24 * 60 * 60 * 1000;
/* quantos ms depois da meia-noite UTC o dia do direito vira (8 h) */
const DESLOCAMENTO_DA_VIRADA = (VIRADA_DO_DIREITO.horaLocal * 60 - VIRADA_DO_DIREITO.fusoMin) * 60 * 1000;

/* o dia do direito de `agora`, «AAAA-MM-DD» (o da data de Brasília depois
   das 05:00; antes disso, ainda o dia anterior). null sem relógio. */
export function diaDoDireito(agora) {
  const a = Number(agora);
  if (!Number.isFinite(a)) return null;
  return new Date(a - DESLOCAMENTO_DA_VIRADA).toISOString().slice(0, 10);
}

const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const inteiroNaoNegativo = (x) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };

/* as chamadas convertidas nos turnos que o jogador lê (sempre para baixo:
   prometer um turno que a última chamada não cobre seria mentir) */
export function turnosDeChamadas(chamadas) {
  return Math.floor((inteiroNaoNegativo(chamadas) * A_CHAMADA_E_O_TURNO.turnos) / A_CHAMADA_E_O_TURNO.chamadas);
}

/* o plano pelo id, ou null para o que não é plano */
export function planoPorId(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(PLANOS_DE_JOGO, id) ? PLANOS_DE_JOGO[id] : null;
}

/* a validade lida: ms, ou null para o que não se lê */
const validadeEmMs = (v) => {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Date.parse(String(v));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/* ---------------- O PLANO VIGENTE ----------------
   `registro`: o que o leitor do direito devolveu para a conta —
   `{ plano, validoAte, origem }` (texto JSON também serve) ou null.
   `temConta`: se a sessão foi verificada pelo servidor. `agora`: ms.
   Devolve `{ plano, validoAte, origem, motivo }`; `motivo` diz por que o
   plano caiu (para o console, nunca para a tela). */
export function planoVigente(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const semConta = { plano: PLANOS_DE_JOGO.visitante.id, validoAte: null, origem: "", motivo: "sem-conta" };
  if (e.temConta !== true) return semConta;
  const piso = (motivo) => ({ plano: PLANOS_DE_JOGO.gratis.id, validoAte: null, origem: "", motivo });
  let r = e.registro;
  if (typeof r === "string") { try { r = JSON.parse(r); } catch { return piso("registro-ilegivel"); } }
  if (r == null) return piso("sem-registro");
  if (!ehObjeto(r)) return piso("registro-ilegivel");
  const plano = planoPorId(r.plano);
  if (!plano) return piso("plano-desconhecido");
  const origem = typeof r.origem === "string" ? r.origem.slice(0, 80) : "";
  /* o visitante não é plano de quem tem conta: quem entrou é, no mínimo, grátis */
  if (plano.id !== PLANOS_DE_JOGO.assinante.id) return { ...piso(""), origem };
  const ate = validadeEmMs(r.validoAte);
  if (ate == null) return piso("assinatura-sem-validade");
  const agora = Number(e.agora);
  if (!Number.isFinite(agora)) return piso("sem-relogio");
  if (ate <= agora) return { ...piso("assinatura-vencida"), origem };
  return { plano: plano.id, validoAte: ate, origem, motivo: "" };
}

/* ---------------- O VEREDITO DO TURNO ----------------
   `plano` (o id ou a linha da tabela) e `usadas` = `{ hoje, mes }`, as
   chamadas JÁ FEITAS antes desta. Devolve `{ pode, resta, teto, motivo,
   turnos: { resta, teto } }`: `resta` e `teto` em chamadas (o que o
   servidor conta), `turnos` no que o jogador lê. `motivo`: "" quando pode,
   "dia" quando o dia acabou, "mes" quando o mês acabou. Plano que não se lê
   vale o visitante — o menor. */
/* a linha de plano lida: a da tabela pelo id, ou uma linha com o mesmo
   feitio (a pessoa ainda vai decidir o teto do mês, e a suíte ensaia a
   conta com ele antes de a tabela o ter). Linha torta vale o visitante. */
const tetoValido = (x, aceitaNulo) => (aceitaNulo && x === null) || (Number.isInteger(x) && x >= 0);
function linhaDoPlano(plano) {
  if (ehObjeto(plano)) {
    const base = planoPorId(plano.id);
    if (base && tetoValido(plano.chamadasPorDia, false) && tetoValido(plano.chamadasPorMes, true)) {
      return { ...base, chamadasPorDia: plano.chamadasPorDia, chamadasPorMes: plano.chamadasPorMes };
    }
    return base || PLANOS_DE_JOGO.visitante;
  }
  return planoPorId(plano) || PLANOS_DE_JOGO.visitante;
}

export function vereditoDoTurno(plano, usadas) {
  const p = linhaDoPlano(plano);
  const u = ehObjeto(usadas) ? usadas : {};
  const hoje = inteiroNaoNegativo(u.hoje), mes = inteiroNaoNegativo(u.mes);
  const restaDia = Math.max(0, p.chamadasPorDia - hoje);
  const restaMes = p.chamadasPorMes == null ? null : Math.max(0, p.chamadasPorMes - mes);
  const resta = restaMes == null ? restaDia : Math.min(restaDia, restaMes);
  const motivo = restaDia <= 0 ? "dia" : restaMes != null && restaMes <= 0 ? "mes" : "";
  return {
    pode: motivo === "", resta, teto: p.chamadasPorDia, motivo, plano: p.id,
    turnos: { resta: turnosDeChamadas(resta), teto: turnosDeChamadas(p.chamadasPorDia) },
  };
}

/* ---------------- A SALA A DOIS ----------------
   Só quem cria precisa assinar; quem entra com o código entra sempre. */
export const PAPEIS_DA_SALA = Object.freeze({ criar: "criar", entrar: "entrar" });

export function vereditoDaSala(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  if (e.papel === PAPEIS_DA_SALA.entrar) return { pode: true, motivo: "" };
  if (e.papel !== PAPEIS_DA_SALA.criar) return { pode: false, motivo: "papel-desconhecido" };
  const p = planoPorId(e.plano) || PLANOS_DE_JOGO.visitante;
  return p.criaSala ? { pode: true, motivo: "" } : { pode: false, motivo: p.id === PLANOS_DE_JOGO.visitante.id ? "sem-conta" : "sem-assinatura" };
}

/* quando o dia do direito vira: as próximas 05:00 de Brasília (08:00 UTC)
   depois de `agora`, em ms. É o `viraEm` do resumo, e a tela escreve a
   hora no fuso de quem joga. */
export function quandoODiaVira(agora) {
  const a = Number(agora);
  if (!Number.isFinite(a)) return null;
  return (Math.floor((a - DESLOCAMENTO_DA_VIRADA) / MS_DO_DIA) + 1) * MS_DO_DIA + DESLOCAMENTO_DA_VIRADA;
}

/* ---------------- OS TEXTOS (PT-BR, na voz da casa) ----------------
   Os momentos da tela. Nenhum promete preço (o preço não foi decidido) e
   nenhum diz o nome do mecanismo: dizem a mesa, o dia, a campanha. «N» é
   trocado pelo número em `textoDoDireito`. Nenhum diz o dia nem a hora
   (pacote CT2d): o servidor não sabe o fuso de quem joga, e «amanhã» às
   02:00 de Brasília é hoje. O dia e a hora são do aparelho, por `diaEHora`
   (src/a-conta.js), na folha, na nota do dia e no pé fechado. */
export const TEXTOS_DO_DIREITO = Object.freeze({
  restam: "Restam N turnos à mesa hoje.",
  restaUm: "Resta um turno à mesa hoje.",
  acabouVisitante: "A mesa encerrou os seus turnos de hoje e reabre quando o dia virar. Crie uma conta para levar a campanha a qualquer aparelho.",
  acabouGratis: "A mesa encerrou os seus turnos de hoje e reabre quando o dia virar. Quem assina joga muito mais por dia.",
  acabouAssinante: "Você jogou tudo o que a mesa aguenta num dia. Ela reabre quando o dia virar, e a campanha fica guardada como está.",
  acabouOMes: "A mesa encerrou os seus turnos deste mês. A campanha fica guardada como está.",
});

/* ---------------- O RESUMO (o que a tela vai ler) ----------------
   `{ plano, usadas: { hoje, mes }, validoAte, agora }` → `{ plano,
   restamHoje (turnos), tetoHoje (turnos), viraEm (ms), assinaturaAte (ms
   ou null), momento, frase }`. `momento`: "livre" | "perto" | "acabou";
   `frase`: a linha da tabela de cima para o momento, ou "" quando não há
   o que dizer. Não monta tela: devolve o que a tela vai precisar. */
export function resumoDoDireito(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const v = vereditoDoTurno(e.plano, e.usadas);
  const ehAssinante = v.plano === PLANOS_DE_JOGO.assinante.id;
  const ate = ehAssinante ? validadeEmMs(e.validoAte) : null;
  const momento = !v.pode ? "acabou" : v.turnos.resta <= AVISO_DO_FIM.turnosRestantes ? "perto" : "livre";
  return {
    plano: v.plano,
    restamHoje: v.turnos.resta,
    tetoHoje: v.turnos.teto,
    viraEm: quandoODiaVira(e.agora),
    assinaturaAte: ate,
    momento,
    frase: textoDoDireito(v),
  };
}

/* A frase do momento, a partir de um veredito. "" quando não há aviso. */
export function textoDoDireito(veredito) {
  const v = ehObjeto(veredito) ? veredito : null;
  if (!v || !ehObjeto(v.turnos)) return "";
  if (!v.pode) {
    if (v.motivo === "mes") return TEXTOS_DO_DIREITO.acabouOMes;
    if (v.plano === PLANOS_DE_JOGO.assinante.id) return TEXTOS_DO_DIREITO.acabouAssinante;
    if (v.plano === PLANOS_DE_JOGO.gratis.id) return TEXTOS_DO_DIREITO.acabouGratis;
    return TEXTOS_DO_DIREITO.acabouVisitante;
  }
  const n = inteiroNaoNegativo(v.turnos.resta);
  if (n > AVISO_DO_FIM.turnosRestantes) return "";
  if (n === 1) return TEXTOS_DO_DIREITO.restaUm;
  /* zero turnos com chamada sobrando (a fração da conversão): a última
     chamada ainda passa, e o aviso honesto é o de um turno só */
  if (n === 0) return TEXTOS_DO_DIREITO.restaUm;
  return TEXTOS_DO_DIREITO.restam.replace("N", String(n));
}
