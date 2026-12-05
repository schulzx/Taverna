/* ============================================================
   O TEMPO DO TURNO, NO MOTOR (Fase T, trilha A, 28/10/2026) — src/motor/tempo-do-turno.js

   O replay da sessão gravada divergia no `minuto` em todo turno de
   exploração: quem escreve o relógio do dia é o `avancarOsMinutos` do App,
   e ele era chamado por dois órgãos que o replay não corria — o tempo da
   ação, no `agirInterno` (os minutos de um turno de exploração), e o da
   caminhada, no `moverParaLocal` (o cinturão é uma caminhada de verdade; o
   outro lado da praça, não; a escada da taverna é um minuto).

   Vêm para cá, na MESMA ordem e com os porquês de cada linha:

   - `osMinutosAndam` — a conta do relógio: os minutos somados e os dias
     que viram. O que um dia que vira faz (o reino, os festivais) continua
     a ser porta do App: lê e escreve o reino, os governos, o correio.
   - `oCorpoNoRelogio` — o que o tempo faz ao corpo: a invocação cujo prazo
     acabou (só fora da luta) e a vigília longa (o aviso das 16 h, a
     Exaustão das 20 h). Devolve o que mudar; quem escreve a ficha, a tela
     e a nota é o App, pela mesma porta de sempre (`naFicha`).
   - `oPassoNaCidade` — a parte pura do `moverParaLocal`: o lugar novo (com
     a âncora no prédio para um cômodo), os minutos da caminhada
     (`TEMPO_DA_CAMINHADA`), a linha da tela e a nota ao Mestre.
   - `oTempoDoTurno` e `oPassoDoReplay` — as mesmas peças, na ordem do App,
     sobre o estado do replay (o passo que `sessao.js` pode chamar).

   A forma é a das outras peças: o que entra é lido, nunca tocado; o que
   sai é novo. Provado byte a byte contra o App de antes (7a0d8b2) em
   `teste-motor-tempo-do-turno.mjs`.
   ============================================================ */
import { definirLugar, pontoDoLugar, comEm, comDe } from "../lugar.js";
import { expirarPorMinuto } from "../invocacoes.js";
import { criarCondicao, condicaoNoGenero, condicaoPorId } from "../condicoes.js";
import { HORAS_AVISO_SONO, HORAS_EXAUSTO, MINUTOS_POR_TURNO } from "../calendario.js";
import { oMundoAndaNoTurno } from "./antes-do-mestre.js";

/* o dia do relógio: 1440 minutos, e o minuto 0 é a meia-noite */
export const RELOGIO_DO_DIA = Object.freeze({ minutosDoDia: 1440 });

/* ---------------- A CAMINHADA (v9.58) ----------------
   O cinturão é uma caminhada de verdade (o arredor traz os minutos dele;
   sem eles, 40); o outro lado da praça, cinco; a escada da taverna, um. */
export const TEMPO_DA_CAMINHADA = Object.freeze({ comodo: 1, dentro: 5, arredores: 40 });

const fin = (x) => (Number.isFinite(x) ? x : 0);

/* ---------------- A CONTA DO RELÓGIO ----------------
   Os minutos somam; cada 1440 viram um dia (o App corre a porta do dia
   uma vez por dia virado: o reino, o festival). `aoVirar` é o minuto que
   o relógio marca no instante em que cada dia vira (a porta do dia corre
   com ele, como corria no App). → { minuto, dias, aoVirar } */
export function osMinutosAndam(ler, n) {
  const e = ler || {};
  const M = RELOGIO_DO_DIA.minutosDoDia;
  let minuto = fin(e.minuto) + fin(n);
  let dias = 0;
  const aoVirar = [];
  while (minuto >= M) { minuto -= M; dias++; aoVirar.push(minuto); }
  return { minuto, dias, aoVirar };
}

/* o minuto absoluto da campanha (o dia 1 começa no 0) */
export const minutoAbsoluto = (dia, minuto) => (fin(dia) - 1) * RELOGIO_DO_DIA.minutosDoDia + fin(minuto);

/* a condição da vigília longa, posta na ficha (a que havia sai: uma só) */
export const comAExaustao = (p) => ({ ...p, condicoes: [...((p && p.condicoes) || []).filter((x) => x.id !== "exausto"), criarCondicao("exausto", { origem: "vigília longa demais" })] });

/* ---------------- O QUE O TEMPO FAZ AO CORPO ----------------
   ler: { combate, ficha, dia, minuto (os de DEPOIS de os minutos
   andarem), acordouAbs }; n: os minutos que andaram.

   v9.54: O PRAZO DA INVOCAÇÃO NO RELÓGIO DO MUNDO. Só fora da luta —
   dentro dela quem manda é a rodada, e deixar os dois correrem juntos
   desfaria a fera no meio do combate por causa dos seis segundos que a
   rodada custa no calendário.

   O sono: o corpo cobra. 16 h acordado = aviso; 20 h = Exaustão (condição
   por código). A Exaustão lê a ficha de DEPOIS da invocação desfeita (é a
   que o App tem nesse instante), e não se reanuncia: quem já está cansado
   não volta a ouvir a linha (a armadilha da v9.54 — a condição sumia entre
   um turno e outro porque se escrevia num lugar só).

   → { fim (o expirarPorMinuto, ou null), nota, exausto, aviso, linha, acordadoH } */
export function oCorpoNoRelogio(ler, n) {
  const e = ler || {};
  const abs = minutoAbsoluto(e.dia, e.minuto);
  let ficha = e.ficha;
  let fim = null, nota = null;
  if (!e.combate) {
    const f = expirarPorMinuto(ficha, abs);
    if (f.sumiram.length) {
      fim = f; ficha = f.pers;
      nota = `[INVOCAÇÃO ENCERRADA PELO SISTEMA] ${f.sumiram.join(", ")} ${f.sumiram.length > 1 ? "se desfizeram" : "se desfez"}: o prazo acabou. Narre o desmanche em uma frase e siga — ${f.sumiram.length > 1 ? "elas não estão mais" : "ela não está mais"} comigo.`;
    }
  }
  const acordadoH = (abs - e.acordouAbs) / 60;
  const cansadoJa = ((ficha || {}).condicoes || []).some((c) => c.id === "exausto" || (c.nome || "").toLowerCase().includes("cansado"));
  if (acordadoH >= HORAS_EXAUSTO && !cansadoJa) {
    return { fim, nota, exausto: true, aviso: false, acordadoH, linha: `🥱 Exaustão: ${Math.floor(acordadoH)}h ${condicaoNoGenero("acordado", (ficha || {}).genero)}. Você está ${condicaoNoGenero(condicaoPorId("exausto").rotulo, (ficha || {}).genero)} (desvantagem) até um descanso longo.` };
  }
  if (acordadoH >= HORAS_AVISO_SONO && (acordadoH - fin(n) / 60) < HORAS_AVISO_SONO) {
    return { fim, nota, exausto: false, aviso: true, acordadoH, linha: `🌙 Você está acordado há ${Math.floor(acordadoH)}h. O corpo pede acampamento — além de ${HORAS_EXAUSTO}h vem a exaustão.` };
  }
  return { fim, nota, exausto: false, aviso: false, acordadoH, linha: "" };
}

/* ---------------- O AVISO ANTES DO AVANÇO (03/12/2026, a 21.ª sessão, Pacote E) ----------------
   «🥱 Exaustão: 28h acordado» chegava DEPOIS do clique, três vezes numa
   viagem, sem aviso nenhum antes. O veredito antes do clique pergunta à
   MESMA conta do corpo (`oCorpoNoRelogio`) o que ela vai dizer quando os
   minutos do avanço andarem — nenhuma régua nova, nenhum número novo.
   ler: { ficha, dia, minuto, acordouAbs } (os de AGORA); n: os minutos de
   calendário que o avanço vai custar (`tempoDoAvanco`, viagem.js).
   → { exausta (o avanço traz a Exaustão), jaExausta (já a tem: segue com
       ela), acordadoH (depois do avanço), linha (o que o botão diz, ou "") } */
/* 03/12 (Pacote E, a noite da estrada): «até uma noite inteira» virou «até
   acampar» — a noite ao relento recomeça as horas acordado, mas não tira a
   Exaustão já ganha (O_SONO_DA_ESTRADA, viagem.js) */
export const O_AVISO_DO_AVANCO = Object.freeze({
  exausta: "você chega com Exaustão ({H} h acordado): acampar antes evita",
  jaExausta: "a Exaustão segue com você até acampar",
});
/* A HORA EM QUE O HERÓI ACORDOU, depois de um avanço de 'n' minutos de
   calendário. Se a noite da estrada conta como sono (aNoiteDaEstrada,
   viagem.js), acordou na manhã em que o avanço termina: o fim menos o que se
   andou depois da última noite. Se não conta (marcha forçada, ou nenhuma
   noite), continua a de antes. É a mesma conta para o aviso antes do clique
   e para o relógio depois dele. */
export function oAcordarDaEstrada(ler, n, noite) {
  const e = ler || {};
  const antes = fin(Number(e.acordouAbs));
  if (!noite || !noite.conta) return antes;
  const fim = minutoAbsoluto(e.dia, e.minuto) + Math.max(0, fin(Number(n)));
  return Math.max(antes, fim - Math.max(0, fin(Number(noite.acordadoDepois))));
}
export function oAvisoDoAvanco(ler, n, noite = null) {
  const e = ler || {};
  const nada = { exausta: false, jaExausta: false, acordadoH: 0, linha: "" };
  try {
    const m = Math.max(0, fin(Number(n)));
    const depois = osMinutosAndam({ minuto: fin(Number(e.minuto)) }, m);
    const dia = fin(Number(e.dia)) + depois.dias;
    const corpo = oCorpoNoRelogio({ combate: null, ficha: e.ficha || {}, dia, minuto: depois.minuto, acordouAbs: oAcordarDaEstrada(e, m, noite) }, m);
    const jaExausta = (((e.ficha || {}).condicoes) || []).some((c) => c && c.id === "exausto");
    const A = O_AVISO_DO_AVANCO;
    if (corpo.exausto) return { exausta: true, jaExausta: false, acordadoH: corpo.acordadoH, linha: A.exausta.replace("{H}", String(Math.floor(corpo.acordadoH))) };
    if (jaExausta) return { exausta: false, jaExausta: true, acordadoH: corpo.acordadoH, linha: A.jaExausta };
    return { ...nada, acordadoH: corpo.acordadoH };
  } catch { return nada; }
}

/* a cidade em que o herói pisa, no mapa (o `cidadeSobOsPes` do App) */
export function aCidadeSobOsPes(ler) {
  const e = ler || {};
  if (!e.cidadeAtual) return null;
  return (((e.mapa || {}).cidades) || []).find((c) => (c.nome || "").toLowerCase() === String(e.cidadeAtual).toLowerCase()) || null;
}
const semNome = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/* ---------------- O PASSO NA CIDADE (v9.58, v9.118) ----------------
   ler: { cidadeAtual, lugar, dia, mapa, daqui? }; alvo: o sítio pedido (o da
   frase ou o do mapa: as duas portas são o mesmo código).

   v9.118: TODO LUGAR NASCE COM PONTO. O arredor já sabe onde fica — ele
   nasceu com coordenada na v9.51 e ninguém a lia. Um cômodo se ancora no
   PRÉDIO, não na cidade: o quarto de cima é metros acima do salão, e
   ancorar na praça o poria a metros da praça, que é outro lugar.

   → null (não houve passo: sem alvo, sem cidade, ou já está lá), ou
     { lugar, minutos, caminhadaNaTela, linha, nota } */
export function oPassoNaCidade(ler, alvo) {
  const e = ler || {};
  const nomeCidade = e.cidadeAtual;
  if (!alvo || !alvo.nome || !nomeCidade) return null;
  if (e.lugar && semNome(e.lugar.nome) === semNome(alvo.nome)) return null;
  const distancia = alvo.onde === "arredores" ? "arredores" : "dentro";
  const cidAqui = aCidadeSobOsPes(e);
  const ancora = alvo.onde === "comodo" && alvo.dentroDe
    ? { nome: alvo.dentroDe, ...(pontoDoLugar(alvo.dentroDe, cidAqui, "dentro") || {}) }
    : cidAqui;
  const lugar = definirLugar(alvo.nome, { cidade: nomeCidade, dia: e.dia, distancia, dentroDe: alvo.dentroDe || "", ancora, coord: alvo.coord || null });
  if (!lugar) return null;
  const T = TEMPO_DA_CAMINHADA;
  /* 05/12 (Pacote AD do lote da 21.ª, a 27.ª T9): DE ONDE O HERÓI ESTÁ. Da casa de muda (58 min fora dos muros) o
     cartão disse «Ir até o Ringue do Monge · a 5 min a pé», e o relógio andou 5: o passo media como se o herói
     estivesse na praça. Fora dos muros, o caminho começa por voltar a eles: os minutos de onde ele está até os
     muros (`ler.daqui`, os do arredor de agora; sem eles, a caminhada de fora da tabela) somam-se ao passo de
     dentro, ou à ida ao outro arredor. Uma conta só: o cartão, o relógio e a linha leem esta. */
  const fora = !!(e.lugar && e.lugar.distancia === "arredores");
  const daqui = fora ? (Number(e.daqui) > 0 ? Number(e.daqui) : T.arredores) : 0;
  const minutos = daqui + (alvo.onde === "arredores" ? (Number(alvo.minutos) || T.arredores) : alvo.onde === "comodo" && !fora ? T.comodo : T.dentro);
  const ondeDiz = alvo.onde === "comodo" ? ` — ${alvo.dentroDe}` : alvo.onde === "arredores" ? ` — ${Math.round(Number(alvo.minutos) || T.arredores)} min de caminhada desde ${nomeCidade}` : "";
  const lugarDito = alvo.onde === "comodo" ? `${comEm(alvo.nome)}, dentro ${comDe(alvo.dentroDe)}` : comEm(alvo.nome);
  return {
    lugar, minutos,
    /* só a caminhada de verdade diz o relógio na tela */
    caminhadaNaTela: alvo.onde === "arredores" || fora,
    linha: `📍 Você está ${comEm(alvo.nome)}${ondeDiz}.`,
    nota: `[MOVIMENTO — REGISTRADO PELO SISTEMA] Eu me desloquei${alvo.onde === "dentro" ? ` dentro de ${nomeCidade}` : ""} e AGORA estou ${lugarDito}${alvo.onde === "arredores" ? `, nos arredores de ${nomeCidade}` : ""}. O sistema já registrou o lugar e o tempo. Narre a chegada e a cena AQUI — não me descreva a caminho, não me deixe na praça e não me devolva ao ponto de partida. Só eu decido sair daqui.`,
  };
}

/* os minutos andados sobre o estado do replay: o minuto e o dia (o que o
   dia virado faz ao reino é porta do App, e o replay não o corre). Um
   estado SEM relógio (as sessões de prova jogadas em Node não o levam)
   continua sem ele: o passo não inventa uma hora que ninguém marcou. */
const andarNoEstado = (E, n) => {
  if (!Number.isFinite(E.minuto)) return E;
  const r = osMinutosAndam(E, n);
  return { ...E, minuto: r.minuto, dia: r.dias ? fin(E.dia) + r.dias : E.dia };
};

/* ---------------- PARA O REPLAY: O TEMPO DA AÇÃO ----------------
   No `agirInterno`, um turno de exploração custa MINUTOS_POR_TURNO —
   só com frase do jogador, fora da luta, do acampamento e da masmorra, e
   quando a frase não é SÓ pergunta (MM14). Corre antes de "o sítio pela
   frase" (no App, o `agirInterno` vem antes do `enviar`). */
export function oTempoDoTurno(estado, entrada) {
  const E = estado || {};
  const frase = typeof (entrada || {}).frase === "string" ? entrada.frase : "";
  if (!frase || frase.trimStart().startsWith("[")) return E;
  if (!oMundoAndaNoTurno(E, frase).anda) return E;
  return andarNoEstado(E, MINUTOS_POR_TURNO);
}

/* ---------------- PARA O REPLAY: O PASSO NA CIDADE ----------------
   O `moverParaLocal` sobre o estado do replay, com o alvo que o replay já
   achou pela frase: o lugar (com a coordenada que o sítio gravado traz) e
   os minutos da caminhada. Sem passo, o estado volta o mesmo. */
export function oPassoDoReplay(estado, alvo) {
  const E = estado || {};
  const p = oPassoNaCidade({ cidadeAtual: E.cidadeAtual, lugar: E.lugar, dia: fin(E.dia), mapa: E.mapa }, alvo);
  if (!p) return E;
  return andarNoEstado({ ...E, lugar: p.lugar }, p.minutos);
}

/* PASSAR O TEMPO E A NOITE (T2-A, 29/10/2026 — saiu do App: passarTempo e o
   fim do descanso). Eram números de regra soltos no App:

   - a ESCALA com que o envelope de passar o tempo diz ao Narrador quanto o
     mundo muda (até 3 h, até 8 h, até 16 h, mais) — `ateHoras` é inclusivo,
     como era o `horas <= 3` do App; a última linha não tem teto, e é ela que
     responde a horas que não são número (o App caía no último ramo);
   - a CHANCE de o clima virar: ao passar 8 h ou mais, 0,65; menos, 0,35 (o
     `horas >= 8` do App: NaN cai na curta); na noite do descanso longo, 0,6;
   - a chance de a noite longa trazer um SONHO, 0,25 (v6.7: um quarto das
     noites longas).

   O texto das linhas que daqui nascem (o [CLIMA], o [SONHO]) é do motor dos
   envelopes (ENVELOPES_DO_TEMPO, src/motor/envelopes-do-turno.js). */
export const ESCALA_DE_PASSAR_O_TEMPO = Object.freeze([
  Object.freeze({ ateHoras: 3, diz: "algumas horas (mudanças pequenas)" }),
  Object.freeze({ ateHoras: 8, diz: "boa parte do dia (mudanças perceptíveis)" }),
  Object.freeze({ ateHoras: 16, diz: "quase um dia inteiro (mudanças significativas)" }),
  Object.freeze({ ateHoras: Infinity, diz: "um dia completo (o mundo se move bastante)" }),
]);
export function aEscalaDoTempo(horas) {
  const degrau = ESCALA_DE_PASSAR_O_TEMPO.find((e) => horas <= e.ateHoras);
  return (degrau || ESCALA_DE_PASSAR_O_TEMPO[ESCALA_DE_PASSAR_O_TEMPO.length - 1]).diz;
}
export const CHANCE_DO_CLIMA = Object.freeze({ horasDaLonga: 8, aoPassarLongo: 0.65, aoPassarCurto: 0.35, naNoiteLonga: 0.6 });
export const aChanceDoClimaAoPassar = (horas) => (horas >= CHANCE_DO_CLIMA.horasDaLonga ? CHANCE_DO_CLIMA.aoPassarLongo : CHANCE_DO_CLIMA.aoPassarCurto);
export const CHANCES_DA_NOITE = Object.freeze({ clima: CHANCE_DO_CLIMA.naNoiteLonga, sonho: 0.25 });
