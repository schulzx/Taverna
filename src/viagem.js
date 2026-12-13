/* ============================================================
   A VIAGEM COMO REGISTRO (v9.56) — o relógio da estrada

   A jornada existia desde a v9.29 e guardava quatro coisas: de onde,
   para onde, em que dia partiu e em que meio. Nenhuma delas dizia
   QUANTO ANDOU. E o que o Mestre recebia, turno após turno, era:

     "EM VIAGEM desde Nova do Norte (desde o dia 7) — não estou em
      cidade nenhuma"

   Repare no que não está aí: o destino. Nem para onde, nem quanto
   falta, nem quanto já se andou. Ele sabia que o herói estava na
   estrada e nada mais — e por isso escrevia "a estrada segue" turno
   após turno, sem escalar nada, porque não tinha como saber que o
   terceiro dia é diferente do primeiro.

   E havia um erro de aritmética embaixo disso. A chegada era medida em
   DIAS DE CALENDÁRIO — `dia_atual − dia_da_partida ≥ dias_da_rota` — e
   o avanço era em HORAS DE ESTRADA. Os dois relógios não são o mesmo:
   acampar cinco dias numa clareira, sem andar um metro, fazia o herói
   CHEGAR. O tempo passava, logo a viagem acontecia.

   Aqui a viagem passa a contar o que de fato importa: ESTRADA
   PERCORRIDA. Só andar anda. E como cada turno de estrada é uma fração
   fixa da jornada, "faltam dois turnos" sai exato, de graça — que era o
   número que o Mestre precisava para saber quando apertar.

   A RÉGUA DO TEMPO, e ela precisa fechar dos dois lados:

     · um dia de jornada tem OITO horas de marcha — ninguém caminha
       vinte e quatro;
     · um turno de estrada cobre QUATRO dessas horas, ou seja, meio dia
       de marcha;
     · logo o relógio avança MEIO DIA por turno, e uma rota de 6,5 dias
       leva treze turnos e gasta 6,5 dias de calendário.

   Antes desta versão o relógio andava quatro horas por turno enquanto a
   chegada cobrava dias inteiros: as duas contas discordavam, e a
   discordância era o bug.
   ============================================================ */

import { falta } from "./plural.js";

export const HORAS_MARCHA_POR_DIA = 8;

/* ---------------- O NOME DO LUGAR NA TELA (conserto V7/V8, 19/11) ----------------
   O banco de nomes do mundo (geografia.js, CIDADE_B) traz «clara», «valente»
   e «escura» em minúscula, e o mundo nascia com «Porto clara» e «Monte
   clara». O nome é guardado no save (mapa.cidades), e trocá-lo lá quebraria
   a busca de quem já o tem; por isso o conserto é de APRESENTAÇÃO, e só da
   forma que o banco faz: DUAS palavras, a primeira com maiúscula e a
   segunda sem, e que não é partícula («Porto clara» → «Porto Clara»). Um
   nome mais longo («O que sobrou de Gelo») é frase, e fica como está.
   Comparar nomes continua a ser sem caixa (igualNome, semNome). */
export const PARTICULAS_DO_NOME = Object.freeze(["de", "da", "do", "das", "dos", "e", "a", "o", "em", "na", "no"]);
export function nomeDeLugar(nome) {
  const n = String(nome == null ? "" : nome);
  const p = n.split(" ");
  if (p.length !== 2 || !/^[A-ZÀ-Ú]/.test(p[0]) || !/^[a-zà-ú]/.test(p[1]) || PARTICULAS_DO_NOME.includes(p[1])) return n;
  return `${p[0]} ${p[1].charAt(0).toUpperCase()}${p[1].slice(1)}`;
}
export const MINUTOS_ESTRADA_POR_TURNO = 240;      // 4 h de marcha efetiva
export const MINUTOS_RELOGIO_POR_TURNO = 720;      // meio dia de calendário
/* Um dia de calendário tem três meios-dias de marcha (8 h de estrada em 24). */
export const RELOGIO_POR_ESTRADA = (24 * 60) / (HORAS_MARCHA_POR_DIA * 60);

/* ---------------- O TETO DE AVANÇOS (v9.56) ----------------
   Medido ao ligar a conta pela primeira vez: o gerador produz rotas de até
   37 dias de marcha, e a 4 h por avanço isso davam SETENTA E CINCO cliques
   para atravessar o mapa. O modelo antigo escondia o número — bastava o
   calendário andar, e acampar contava —, então ninguém tinha visto.

   A saída não é encurtar o mundo: é fazer o PASSO crescer com a viagem. Um
   trecho curto se anda em meios-dias; uma travessia épica se anda em
   semanas, e o avanço passa a valer o que a jornada pede. Assim a viagem
   mais longa do mundo cabe em quatorze avanços, e o relógio continua
   fechando com a estrada, porque os dois saem do mesmo número. */
export const TETO_DE_AVANCOS = 14;

export const ESTADOS = { emCurso: "em_curso", pausada: "pausada", concluida: "concluida" };

/* `Number(null)` é 0 e `Number.isFinite(0)` é verdadeiro: sem tratar o nulo
   antes, uma rota sem dias declarados virava uma rota de zero minutos —
   viagem que termina no instante em que começa. */
const num = (v, padrao = 0) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? padrao : Number(v));

/* Quantos minutos de estrada uma rota inteira pede. Rota sem dias
   declarados vale três dias — o mesmo piso honesto de sempre. */
export function minutosDaRota(dias) {
  return Math.max(60, Math.round(Math.max(0.25, num(dias, 3)) * HORAS_MARCHA_POR_DIA * 60));
}

export function abrirViagem({ de, para, dia = 0, meio = "", rota = null }) {
  const dias = rota ? num(rota.dias, 3) : 3;
  return {
    de: de || "a última parada",
    para: para || "",
    meio: meio || "",
    desde: dia,                       // dia da partida (a tela e o save já usavam)
    km: rota ? num(rota.km, 0) : 0,
    terreno: (rota && rota.terreno) || "",
    dias,
    totalMin: minutosDaRota(dias),
    andadoMin: 0,
    estado: ESTADOS.emCurso,
    motivoPausa: "",
  };
}

/* Quanto de estrada um avanço cobre NESTA jornada, e quanto de relógio ele
   custa. Os dois saem do mesmo número, e é por isso que não podem discordar. */
export function minutosPorAvanco(jornada) {
  const total = Math.max(60, num(jornada && jornada.totalMin, minutosDaRota(jornada && jornada.dias)));
  return Math.max(MINUTOS_ESTRADA_POR_TURNO, Math.ceil(total / TETO_DE_AVANCOS));
}
/* ---------------- O RELÓGIO É O DA MARCHA (11/10, 4.ª sessão de prova, nº 8) ----------------
   Até aqui cada avanço custava ao calendário o passo INTEIRO vezes três
   (8 h de marcha num dia de 24) — e o passo tem piso de 4 h de estrada.
   Logo todo avanço custava 12 h, por mais curto que fosse: uma caminhada de
   97 minutos até uma vila gastava 12 h de relógio, e a ida de 4 h à Muralha
   da quarta sessão também — três vezes, e cada chegada rendia uma condição
   (Exausto). A conta dizia meio dia porque o piso dizia, não porque a
   estrada pedisse.

   Agora o relógio é o TEMPO REAL da marcha: o que se anda neste avanço
   (o passo, ou o que falta, se falta menos), mais as NOITES que a estrada
   atravessa. Um dia de estrada tem HORAS_MARCHA_POR_DIA de marcha; quem
   passa delas dormiu a noite pelo caminho, e a noite custa o resto do dia
   (RELOGIO_POR_ESTRADA: as 16 h que não se anda). Quem chega no fim da
   marcha de um dia não paga a noite seguinte — já chegou.

   Os números: 97 min a pé custam 97 min; a ida de 4 h custa 4 h; dois dias
   de marcha (16 h) custam 32 h — uma noite pelo caminho, e não as 48 h de
   quatro meios-dias inteiros. O PASSO (minutosPorAvanco) não muda: a
   estrada anda o mesmo; o que mudou foi o que o calendário cobra por ela. */
const MARCHA_DO_DIA = HORAS_MARCHA_POR_DIA * 60;
/* os minutos de calendário de 'm' minutos de marcha desde a partida */
function relogioDaMarcha(m) {
  const k = Math.max(0, Math.round(num(m)));
  if (!k) return 0;
  const noites = Math.floor((k - 1) / MARCHA_DO_DIA);
  return k + noites * Math.round(MARCHA_DO_DIA * (RELOGIO_POR_ESTRADA - 1));
}
export function relogioDoAvanco(jornada) {
  const total = Math.max(1, num(jornada && jornada.totalMin, minutosDaRota(jornada && jornada.dias)));
  const feito = Math.min(total, Math.max(0, num(jornada && jornada.andadoMin)));
  const passo = Math.min(minutosPorAvanco(jornada), total - feito);
  return relogioDaMarcha(feito + passo) - relogioDaMarcha(feito);
}

/* ---------------- O TEMPO QUE O AVANÇO DIZ (03/12/2026, a 21.ª sessão, Pacote E) ----------------
   Cada avanço da estrada dizia «4 h» (o PASSO, `minutosPorAvanco`), e o
   relógio cobrava `relogioDoAvanco` vezes o ritmo — a marcha mais as
   noites que ela atravessa. Seis avanços «de 4 h» somaram três dias, e a
   heroína chegou com Exaustão. Duas fontes para o mesmo número: o rótulo lia
   uma, o relógio outra. Agora os dois leem esta: o tempo de calendário do
   próximo avanço, com o ritmo (o mesmo fator que o App aplicava à mão,
   agora na tabela). */
export const RELOGIO_DO_RITMO = Object.freeze({ lento: 1.25, normal: 1, rapido: 0.8 });
export function tempoDoAvanco(jornada, ritmo) {
  const f = RELOGIO_DO_RITMO[String(ritmo || "normal")] || RELOGIO_DO_RITMO.normal;
  return Math.round(relogioDoAvanco(jornada) * f);
}

/* ---------------- A NOITE DA ESTRADA CONTA COMO SONO (03/12/2026, Pacote E) ----------------
   O relógio cobra as noites que a marcha atravessa (relogioDaMarcha: as
   16 h que não se anda), e o corpo não as contava como sono: o herói somava
   horas acordado por noites que o próprio sistema pulou, e chegava exausto
   depois de três dias de marcha (21.ª sessão, A-T23 a T28, «Exausta sem
   aviso»). A regra que fica:
   - a noite cobrada é sono AO RELENTO: as horas acordado recomeçam na manhã
     em que o avanço termina (o que se andou depois da última noite é o que
     conta como acordado). Não cura PV nem PM e não tira Exaustão já ganha —
     isso continua do acampamento montado;
   - na MARCHA FORÇADA a noite não é sono (anda-se por ela), e o aviso de
     Exaustão antes do clique continua a valer.
   O rótulo diz a noite, na linha que o botão já tem. */
export const O_SONO_DA_ESTRADA = Object.freeze({
  contaComoSono: true,
  naMarchaForcada: false,
  rotulo: Object.freeze({
    uma: "dorme uma noite ao relento",
    varias: "dorme {N} noites ao relento",
    forcada: "atravessa a noite sem dormir",
  }),
});
/* quantas noites a marcha atravessa até 'm' minutos andados (a mesma conta de relogioDaMarcha) */
const noitesAte = (m) => { const k = Math.max(0, Math.round(num(m))); return k ? Math.floor((k - 1) / MARCHA_DO_DIA) : 0; };
/* → { noites, conta (a noite vale sono), acordadoDepois (minutos de
     calendário andados depois da última noite, já com o ritmo), linha } */
export function aNoiteDaEstrada(jornada, ritmo, opcoes) {
  const nada = { noites: 0, conta: false, acordadoDepois: 0, linha: "" };
  if (!jornada) return nada;
  const forcada = !!(opcoes && opcoes.forcada);
  const total = Math.max(1, num(jornada.totalMin, minutosDaRota(jornada.dias)));
  const feito = Math.min(total, Math.max(0, num(jornada.andadoMin)));
  const fim = feito + Math.min(minutosPorAvanco(jornada), total - feito);
  const noites = noitesAte(fim) - noitesAte(feito);
  if (noites <= 0) return nada;
  const f = RELOGIO_DO_RITMO[String(ritmo || "normal")] || RELOGIO_DO_RITMO.normal;
  const S = O_SONO_DA_ESTRADA;
  const conta = forcada ? S.naMarchaForcada : S.contaComoSono;
  const linha = forcada ? S.rotulo.forcada : noites === 1 ? S.rotulo.uma : S.rotulo.varias.replace("{N}", String(noites));
  return { noites, conta, acordadoDepois: Math.round((fim - noitesAte(fim) * MARCHA_DO_DIA) * f), linha };
}

/* Andou. `minutos` é ESTRADA, não relógio — quem passa a noite acampado
   avança o calendário e não avança um metro, que é exatamente a
   distinção que faltava. */
export function andar(jornada, minutos = null) {
  if (!jornada) return jornada;
  minutos = minutos === null ? minutosPorAvanco(jornada) : minutos;
  const andadoMin = Math.min(jornada.totalMin, Math.max(0, num(jornada.andadoMin) + Math.max(0, num(minutos))));
  const chegou = andadoMin >= jornada.totalMin;
  return { ...jornada, andadoMin, estado: chegou ? ESTADOS.concluida : ESTADOS.emCurso, motivoPausa: "" };
}

/* A emboscada no meio da estrada PARA a viagem — e isso existe para que
   o herói não "continue viajando" enquanto luta. Retomar é explícito. */
export function pausarViagem(jornada, motivo = "algo cortou o caminho") {
  if (!jornada || jornada.estado === ESTADOS.concluida) return jornada;
  return { ...jornada, estado: ESTADOS.pausada, motivoPausa: String(motivo || "") };
}
/* 08/12 (Pacote AL do lote da 21.ª, a 30.ª B4): A CHEGADA ESPERA O ENCONTRO. O encontro rolado no último trecho abria o
   cartão «na estrada» com o herói já dentro dos muros: o avanço acabava a estrada, a jornada concluía, e a pausa acima
   não pega numa jornada concluída — a chegada corria no mesmo turno. Com um encontro à frente, a jornada andada até o
   fim fica pausada (a estrada andada, a chegada por fazer); quem retoma é o desfecho, como no meio da estrada, e a
   chegada vem depois dele. No meio da estrada, é a pausa de sempre. */
export function aChegadaEsperaOEncontro(jornada, motivo = "algo cortou o caminho") {
  if (!jornada) return jornada;
  if (jornada.estado !== ESTADOS.concluida) return pausarViagem(jornada, motivo);
  return { ...jornada, estado: ESTADOS.pausada, motivoPausa: String(motivo || "") };
}
export function retomarViagem(jornada) {
  if (!jornada || jornada.estado !== ESTADOS.pausada) return jornada;
  return { ...jornada, estado: ESTADOS.emCurso, motivoPausa: "" };
}

/* ---------------- VOLTAR ATRÁS (CB3, 09/11) ----------------
   O encontro da estrada (encontro-na-estrada.js) oferece «Voltar atrás»
   perante o que não se quer enfrentar — e perante um lendário a volta é
   sempre possível. Até aqui a jornada só sabia ANDAR para a frente: o
   recuo não tinha onde morar, e a fiação teria de mexer em `andadoMin` à
   mão. Recuar é o avesso de `andar`: tira `minutos` de ESTRADA ao que foi
   andado, com piso no zero (quem recua mais do que andou está de volta à
   partida, `andadoMin` 0 — e é isso que a fiação lê para saber se voltou
   ao sítio de onde saiu).

   Os minutos são do preço da escolha (`ESCOLHAS_DO_ENCONTRO.fugir.custo`),
   não daqui: duas tabelas para o mesmo recuo discordariam no dia em que
   uma mudasse. Sem minutos válidos, a jornada volta como veio. O relógio do
   calendário não é desta função (quem recua gastou as horas da escolha, e
   quem as cobra é quem cobra as horas).

   A jornada concluída que recua volta a estar em curso (já não chegou); a
   pausada continua pausada — retomar é explícito, como sempre. */
export function recuarViagem(jornada, minutos) {
  if (!jornada || typeof jornada !== "object") return jornada || null;
  const m = num(minutos, NaN);
  if (!Number.isFinite(m) || m <= 0) return jornada;
  const andadoMin = Math.max(0, num(jornada.andadoMin) - m);
  const estado = jornada.estado === ESTADOS.concluida ? ESTADOS.emCurso : jornada.estado;
  return { ...jornada, andadoMin, estado };
}

/* ---------------- A JORNADA SEM DESTINO TEM SAÍDA (12/10, MM11 · 8.ª sessão) ----------------
   Uma jornada aberta só por direção ("pela estrada", "para o norte") nasce
   com \`para\` vazio, e tudo o que fecha uma viagem pergunta pelo \`para\`:
   \`progressoDaViagem\` devolve nulo, e a chegada (o App) nem olha. Na 8.ª
   sessão a volta do Poço de Silêncio ficou assim do M35 ao fim — 720 min em
   curso, a chegada narrada pelo Mestre recusada, o acampamento "na estrada"
   com a heroína numa pensão.

   A saída: andada a estrada inteira (\`andadoMin\` ≥ \`totalMin\`), a jornada
   sem destino FECHA AO FIM DO TRECHO, no único sítio que o sistema conhece
   dela — a cidade de onde partiu, que é a referência que o herói nunca
   deixou de ter (\`jornadaValida\` exige \`de\` = a cidade de agora). Devolve
   a jornada com \`para\` = \`de\` e a marca \`semDestino\`, para quem a fecha
   seguir a régua de sempre; com destino, devolve-a igual.

   NÃO ESPERA O FIM DO TRECHO (13/10, MM11 · 10.ª sessão, M17–M23). A 10.ª
   abriu outra destas ("sigo para o sul, até o Rossio Torto" — uma feira da
   própria cidade): 240 de 1.440 minutos andados, e a saída acima só viria
   depois de mais vinte horas de estrada para lugar nenhum. Entretanto o mapa
   não a desenha (sem \`para\` não há para onde apontar) e ofereceu "Partir
   para Monte Rasa · 0 h" num botão que não partia; só uma frase escrita
   desfez o nó, seis turnos depois. A jornada sem destino FECHA JÁ, onde
   está a única referência que o sistema tem dela: a cidade de onde saiu, com
   o que foi andado como o trecho inteiro (\`espera: false\`). O tempo gasto
   fica gasto — o relógio já andou —, e ninguém anda o resto de uma estrada
   que não ia a lado nenhum. */
export const JORNADA_SEM_DESTINO = { fecha: "de", marca: "semDestino", espera: false };
export function jornadaSemDestino(jornada) {
  if (!jornada || typeof jornada !== "object" || jornada.para) return jornada || null;
  const de = typeof jornada.de === "string" ? jornada.de.trim() : "";
  if (!de || de === "a última parada") return jornada;
  const total = Math.max(1, num(jornada.totalMin, minutosDaRota(jornada.dias)));
  const andou = num(jornada.andadoMin);
  const fim = { para: jornada[JORNADA_SEM_DESTINO.fecha], [JORNADA_SEM_DESTINO.marca]: true };
  if (andou >= total || jornada.estado === ESTADOS.concluida) return { ...jornada, ...fim };
  if (JORNADA_SEM_DESTINO.espera) return jornada;
  /* o trecho passa a ser o que foi andado: a chegada é agora, à hora certa */
  const trecho = Math.max(1, Math.round(andou));
  return { ...jornada, ...fim, totalMin: trecho, andadoMin: trecho };
}

/* ---------------- O PROGRESSO ----------------
   Tudo o que o Mestre e a tela precisam saber, calculado num lugar só. */
export function progressoDaViagem(jornada) {
  if (!jornada || !jornada.para) return null;
  const total = Math.max(1, num(jornada.totalMin, minutosDaRota(jornada.dias)));
  const feito = Math.min(total, Math.max(0, num(jornada.andadoMin)));
  const faltamMin = total - feito;
  const passo = minutosPorAvanco(jornada);
  const turnosRestantes = Math.ceil(faltamMin / passo);
  const fracao = feito / total;
  return {
    fracao,
    pct: Math.round(fracao * 100),
    turnosRestantes,
    turnosTotais: Math.ceil(total / passo),
    minutosDoAvanco: passo,
    horasFeitas: Math.round(feito / 60),
    horasTotais: Math.round(total / 60),
    diasRestantes: Math.round((faltamMin / 60 / HORAS_MARCHA_POR_DIA) * 10) / 10,
    kmFeitos: jornada.km ? Math.round(jornada.km * fracao) : 0,
    kmTotais: num(jornada.km, 0),
    chegou: faltamMin <= 0,
    estado: jornada.estado || ESTADOS.emCurso,
  };
}

/* ============================================================
   OS TRECHOS DA ROTA (etapa 2)

   Uma viagem de treze avanços passava por um espaço que, do ponto de
   vista do sistema, era liso: a mesma estrada do começo ao fim. As
   células do ermo (v9.54) já sabiam desenhar o caminho — que terreno,
   que perigo, que feição — e ninguém as pendurava na jornada.

   Aqui a rota passa a ter TRECHOS. Cada avanço cai num deles, e o
   Mestre recebe o trecho ATUAL com o nome do que há nele. O ganho não é
   cosmético: é o que faz o terceiro dia parecer o terceiro dia, e é o
   que faz a volta pelo mesmo caminho reencontrar as mesmas coisas.

   A lista chega pronta de fora — este arquivo não sabe o que é uma
   célula, e não deveria: ele sabe onde a viagem está, e quem sabe o que
   há lá é `celulas.js`.
   ============================================================ */

export function comTrechos(jornada, trechos) {
  if (!jornada) return jornada;
  const lista = (Array.isArray(trechos) ? trechos : []).filter(Boolean);
  return { ...jornada, trechos: lista.map((c) => ({ id: c.id, bioma: c.bioma, perigo: c.perigo, rotuloPerigo: c.rotuloPerigo, feicao: c.feicao })) };
}

/* Em qual trecho a viagem está agora. A fração já é o progresso, então
   o trecho é uma divisão simples — e o `min` existe porque quem chega
   ao fim está no último trecho, não num que não existe. */
export function trechoAtual(jornada) {
  const t = (jornada && jornada.trechos) || [];
  if (!t.length) return null;
  const p = progressoDaViagem(jornada);
  if (!p) return null;
  const i = Math.min(t.length - 1, Math.floor(p.fracao * t.length));
  return { ...t[i], indice: i, total: t.length };
}

/* ---------------- OS TEXTOS ----------------
   "Turno" é palavra do SISTEMA e o Mestre não pode dizê-la na prosa: ele
   recebe o número para saber onde apertar o ritmo, e traduz em ficção. O
   mesmo vale para quilômetro e para porcentagem. */
export function resumoViagemPrompt(jornada) {
  const p = progressoDaViagem(jornada);
  if (!p) return "";
  if (p.estado === ESTADOS.pausada) {
    return `VIAGEM PAUSADA (do sistema): eu ia de ${jornada.de} para ${jornada.para} e ${jornada.motivoPausa || "algo cortou o caminho"}. Já cobri ${p.pct}% do trecho. Enquanto isto não se resolver eu NÃO avanço na estrada — não me faça chegar a lugar nenhum e não descreva o destino no horizonte.`;
  }
  const perto = p.turnosRestantes <= 1
    ? "ESTE É O ÚLTIMO TRECHO: no próximo avanço eu chego. Feche o caminho — o cheiro do destino, a estrada ficando movimentada, os primeiros telhados."
    : p.turnosRestantes === 2
      ? "Falta pouco: comece a mostrar o destino se aproximando (tráfego na estrada, marcos, o que se ouve dizer de lá)."
      : p.fracao < 0.2
        ? "Ainda é o começo do caminho: o que ficou para trás pesa mais do que o que vem pela frente."
        : "Meio do caminho: nem a partida nem a chegada — é aqui que a estrada cansa e é aqui que ela surpreende.";
  const tr = trechoAtual(jornada);
  const ondeAgora = tr
    ? `\n- O TRECHO DE AGORA (o ${tr.indice + 1}º de ${tr.total}): ${tr.rotuloPerigo}. Há aqui ${tr.feicao.nome} — ${tr.feicao.desc}. Isto EXISTE e é permanente: na volta pelo mesmo caminho estará no mesmo lugar. Use se couber; não invente outro lugar por cima dele.`
    : "";
  /* MM17 nº 3 (v9.364): o caminho com escalas passa por elas, e o Mestre
     sabe-o — só quando a jornada as tem (a de sempre não muda um byte) */
  const escalas = Array.isArray(jornada.percurso) ? jornada.percurso.slice(1, -1).map((q) => q && q.nome).filter(Boolean) : [];
  return `EM VIAGEM (do sistema — números exatos, obedeça): ${rotuloDaRota(jornada, "prompt")}${escalas.length ? `, passando por ${escalas.join(" e ")}` : ""}${jornada.meio ? `, de ${jornada.meio}` : ""}${jornada.terreno ? `, por ${jornada.terreno}` : ""}. Percorrido: ${p.pct}% do trecho (${p.horasFeitas} de ${p.horasTotais} horas de marcha${p.kmTotais ? `, ${p.kmFeitos} de ${p.kmTotais} km` : ""}). FALTAM ${p.turnosRestantes} ${p.turnosRestantes === 1 ? "avanço" : "avanços"} de estrada (${p.diasRestantes} ${p.diasRestantes === 1 ? "dia" : "dias"} de marcha).${ondeAgora}
- ${perto}
- NÃO me faça chegar antes: quem registra a chegada é o sistema, e ele avisa. Enquanto faltar avanço, a cena acontece NO CAMINHO.
- E nunca diga "turno", "avanço de estrada", porcentagem ou quilômetro na narração: esses números são meus, não da ficção. Traduza em imagem — a luz do dia, o cansaço, o que já dá para ver ao longe.`;
}

/* ---------------- DE ONDE PARA ONDE (12/10, a prova do mapa vivo) ----------------
   Na volta de uma boca, a jornada nasce com `de` = a povoação do registo
   (o herói à boca de um lugar continua "em" Vila Clara), e a linha dizia
   «Vila clara → Vila clara». A origem verdadeira é a primeira escala do
   percurso quando a jornada o tem (MM17); sem ela, a volta diz-se como
   volta. `ROTULO_DA_ROTA`: as duas formas, por tabela. */
export const ROTULO_DA_ROTA = { linha: "{de} → {para}", volta: "de volta a {para}", prompt: "de {de} para {para}" };
const igualNome = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
export function origemDaViagem(jornada) {
  if (!jornada || typeof jornada !== "object") return "";
  const de = String(jornada.de || "");
  if (!igualNome(de, jornada.para)) return de;
  const primeiro = Array.isArray(jornada.percurso) && jornada.percurso[0] && typeof jornada.percurso[0] === "object" ? String(jornada.percurso[0].nome || "") : "";
  return primeiro && !igualNome(primeiro, jornada.para) ? primeiro : "";
}
function rotuloDaRota(jornada, forma) {
  const de = nomeDeLugar(origemDaViagem(jornada)), para = nomeDeLugar(String(jornada.para || ""));
  return (de ? ROTULO_DA_ROTA[forma] : ROTULO_DA_ROTA.volta).replace("{de}", de).replace("{para}", para);
}

/* A linha da tela: curta, com barra. O jogador quer saber quanto falta
   sem ler um parágrafo. */
export function linhaDaViagem(jornada) {
  const p = progressoDaViagem(jornada);
  if (!p) return "";
  const rota = rotuloDaRota(jornada, "linha");
  if (p.estado === ESTADOS.pausada) return `🧭 ${rota} · PAUSADA (${p.pct}%) — ${jornada.motivoPausa}`;
  if (p.chegou) return `🧭 ${rota} · chegando`;
  const cheias = Math.max(0, Math.min(8, Math.round(p.fracao * 8)));
  /* S6 (15/11): «faltam 1 avanço» não concorda — a contagem é a da tela (plural.js) */
  return `🧭 ${rota} · ${"▰".repeat(cheias)}${"▱".repeat(8 - cheias)} ${p.pct}% · ${falta(p.turnosRestantes, "avanço")}`;
}

export const VIAGEM_PROMPT = `VIAGEM (v9.56 — o sistema mede, você narra):
- Enquanto o herói estiver na estrada, você recebe QUANTO já foi percorrido e QUANTOS avanços faltam. Use isso para dosar o ritmo: o começo do caminho não é o fim dele, e o último trecho deve cheirar a chegada.
- Você NUNCA faz o herói chegar. A chegada é registrada pelo sistema e vem anunciada; até lá, toda cena acontece no caminho, por mais que a ficção pareça pedir o portão.
- Os números da viagem (avanços, porcentagem, quilômetros, horas de marcha) são do SISTEMA e não existem na ficção. Nunca os diga: traduza em imagem — a luz mudando, os pés, o que já se avista.
- Se a viagem estiver PAUSADA, ela está parada de verdade: nada de avançar no trecho enquanto o que a interrompeu não se resolver.`;
