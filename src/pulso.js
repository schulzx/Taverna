/* ============================================================
   O PULSO (P0-3 · 29/11/2026) — quantas mesas, e onde caíram.

   Até hoje o jogo não tinha nenhum canal por onde um fato agregado saísse
   do navegador. No dia do beta não saberíamos quantos entraram, onde
   desistiram, nem que o `LimiteErro` caiu na mesa de alguém. A régua do
   beta (mente/lancamento/plano-de-lancamento.md §L1) é medida, e medida
   sem canal é impressão.

   O pulso é esse canal, e ele é estreito de propósito:

   · SÓ CONTAGEM AGREGADA POR DIA. Um evento é um id de uma tabela
     fechada (EVENTOS_DO_PULSO). O servidor soma 1 no contador do dia e
     esquece o pedido. Nada de identificador de pessoa, de sessão ou de
     aparelho; nada de endereço guardado.
   · NENHUM TEXTO DE QUEM JOGA. Nem a frase, nem o nome do herói, nem o do
     mundo, nem a semente. O corpo de um evento tem só campos desta tabela,
     e `eventoValido` recusa qualquer campo a mais — no navegador, antes
     de sair, e no servidor, antes de gravar.
   · O ERRO leva a versão, ONDE (um rótulo de tabela) e a mensagem técnica
     truncada. Com teto de mensagens distintas por dia, para o Redis não
     inchar.
   · NUNCA CUSTA O TURNO. O emissor (`criarPulso`) recebe a rede por
     injeção e engole tudo: rede caída é silêncio.

   Este arquivo é puro: a regra (o que é um evento, o «uma vez só» de cada
   marco, os baldes de tempo, os comandos do Redis, o funil) é provada em
   Node por testes/teste-pulso.mjs. Quem toca a rede e o localStorage é
   `pulso-no-navegador.js`; quem grava é `api/pulso.js`.
   ============================================================ */

/* ---------------- A TABELA DOS NÚMEROS ---------------- */
export const PULSO = Object.freeze({
  rota: "/api/pulso",
  /* os marcos de turno contados nesta visita (a página aberta) */
  turnos: Object.freeze([1, 3, 10, 20, 40]),
  /* a primeira narração, em segundos desde a abertura da página */
  baldesDaNarracao: Object.freeze([
    Object.freeze({ id: "ate_60s", ate: 60 }),
    Object.freeze({ id: "ate_90s", ate: 90 }),
    Object.freeze({ id: "mais", ate: Infinity }),
  ]),
  /* a volta, em dias desde a última visita guardada neste aparelho */
  baldesDaVolta: Object.freeze([
    Object.freeze({ id: "dia_seguinte", ate: 1 }),
    Object.freeze({ id: "ate_7_dias", ate: 7 }),
    Object.freeze({ id: "mais", ate: Infinity }),
  ]),
  /* onde um erro pode ter estourado — rótulos, nunca texto livre */
  ondeDoErro: Object.freeze(["limite_app", "limite_raiz", "janela", "promessa"]),
  mensagemDoErro: 120,
  /* uma visita que estoura em laço não vira uma enxurrada de pedidos */
  errosPorVisita: 3,
  /* no servidor: mensagens distintas guardadas por dia e balde; o resto
     soma no campo «(outros)» */
  errosDistintosPorDia: 200,
  outrosErros: "(outros)",
  versao: /^v\d{1,3}(\.\d{1,4}){0,3}$/,
  /* o corpo inteiro de um evento cabe nisto; o maior é o do erro */
  corpoMaximo: 400,
  /* quanto um dia de contagem vive no Redis */
  vidaDaChave: 60 * 60 * 24 * 120,
  diasDaLeitura: Object.freeze({ padrao: 14, maximo: 120 }),
  /* as chaves de localStorage DA TELEMETRIA — não são campos do save */
  chaveDaPreferencia: "taverna_cfg_pulso",
  chaveDoDia: "taverna_pulso_dia",
  /* o que vem da máquina de quem desenvolve conta noutro balde */
  baldes: Object.freeze({ jogo: "jogo", prova: "prova" }),
  prefixo: "pulso",
});

/* ---------------- OS EVENTOS ----------------
   `baldes`: os valores aceitos no campo `b` (sem a chave, o evento não
   leva balde). `erro` é o único com outros campos (v, o, m). Todos os
   marcos acontecem no máximo uma vez por visita; o erro, até
   PULSO.errosPorVisita vezes. */
const ids = (lista) => Object.freeze(lista.map((b) => b.id));
export const EVENTOS_DO_PULSO = Object.freeze({
  abriu: Object.freeze({ diz: "abriu a página" }),
  primeira_visita: Object.freeze({ diz: "primeira visita neste aparelho" }),
  voltou: Object.freeze({ diz: "voltou em outro dia", baldes: ids(PULSO.baldesDaVolta) }),
  sentou: Object.freeze({ diz: "sentou à mesa (foi criar um herói)" }),
  heroi_pronto: Object.freeze({ diz: "herói pronto (tocou em Começar)" }),
  primeira_narracao: Object.freeze({ diz: "a primeira narração de uma campanha nova chegou à tela", baldes: ids(PULSO.baldesDaNarracao) }),
  turno_1: Object.freeze({ diz: "jogou o turno 1 nesta visita" }),
  turno_3: Object.freeze({ diz: "jogou o turno 3 nesta visita" }),
  turno_10: Object.freeze({ diz: "jogou o turno 10 nesta visita" }),
  turno_20: Object.freeze({ diz: "jogou o turno 20 nesta visita" }),
  turno_40: Object.freeze({ diz: "jogou o turno 40 nesta visita" }),
  primeiro_dado: Object.freeze({ diz: "o primeiro dado pousou na bandeja" }),
  primeira_luta: Object.freeze({ diz: "a primeira luta começou" }),
  cartao_aberto: Object.freeze({ diz: "abriu o cartão da sessão" }),
  cartao_partilhado: Object.freeze({ diz: "guardou ou compartilhou o cartão da sessão" }),
  erro: Object.freeze({ diz: "um erro estourou", erro: true }),
});

/* o marco de turno de cada número da tabela */
export const marcoDoTurno = (n) => (PULSO.turnos.includes(n) ? `turno_${n}` : null);

/* ---------------- OS BALDES DE TEMPO ---------------- */
const noBalde = (lista, valor) => {
  const v = Number(valor);
  if (!Number.isFinite(v) || v < 0) return lista[lista.length - 1].id;
  return (lista.find((b) => v <= b.ate) || lista[lista.length - 1]).id;
};
export const baldeDaNarracao = (segundos) => noBalde(PULSO.baldesDaNarracao, segundos);
export const baldeDaVolta = (dias) => noBalde(PULSO.baldesDaVolta, dias);

const DATA = /^\d{4}-\d{2}-\d{2}$/;
/* dias inteiros entre duas datas AAAA-MM-DD (b depois de a); null se ilegível */
export function diasEntre(a, b) {
  if (!DATA.test(String(a || "")) || !DATA.test(String(b || ""))) return null;
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.round(ms / 86400000) : null;
}

/* a data local do aparelho, AAAA-MM-DD — só ela se guarda */
export function dataLocal(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* ---------------- O ERRO ----------------
   A mensagem técnica: a primeira linha, sem pilha, espaços colapsados,
   truncada. É o que o `LimiteErro` já mostra na tela de quem jogou. */
export function mensagemTecnica(e) {
  let bruto = "";
  try { bruto = e && typeof e === "object" ? String(e.message || e.name || e) : String(e == null ? "" : e); } catch { bruto = ""; }
  return bruto.split(/\r?\n/)[0].replace(/\s+/g, " ").trim().slice(0, PULSO.mensagemDoErro);
}

/* ---------------- O QUE É UM EVENTO VÁLIDO ----------------
   Recebe o corpo (objeto) e devolve { ok, evento } com o corpo normalizado,
   ou { ok: false, motivo }. QUALQUER campo fora dos permitidos recusa o
   evento inteiro: é isto que impede um texto de jogador de entrar por um
   campo que ninguém previu. */
const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
export function eventoValido(corpo) {
  if (!ehObjeto(corpo)) return { ok: false, motivo: "corpo" };
  const id = corpo.e;
  if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(EVENTOS_DO_PULSO, id)) return { ok: false, motivo: "evento" };
  const def = EVENTOS_DO_PULSO[id];
  const permitidos = def.erro ? ["e", "v", "o", "m"] : def.baldes ? ["e", "b"] : ["e"];
  for (const k of Object.keys(corpo)) if (!permitidos.includes(k)) return { ok: false, motivo: "campo" };
  if (def.baldes) {
    if (typeof corpo.b !== "string" || !def.baldes.includes(corpo.b)) return { ok: false, motivo: "balde" };
    return { ok: true, evento: { e: id, b: corpo.b } };
  }
  if (def.erro) {
    if (typeof corpo.v !== "string" || !PULSO.versao.test(corpo.v)) return { ok: false, motivo: "versao" };
    if (typeof corpo.o !== "string" || !PULSO.ondeDoErro.includes(corpo.o)) return { ok: false, motivo: "onde" };
    if (typeof corpo.m !== "string") return { ok: false, motivo: "mensagem" };
    return { ok: true, evento: { e: id, v: corpo.v, o: corpo.o, m: mensagemTecnica(corpo.m) } };
  }
  return { ok: true, evento: { e: id } };
}

/* o corpo como chega ao servidor: texto (sendBeacon/fetch em text/plain)
   ou objeto já lido; grande demais ou ilegível vira null */
export function lerOCorpo(bruto) {
  try {
    if (bruto == null) return null;
    if (typeof bruto === "object" && !(typeof Buffer !== "undefined" && Buffer.isBuffer(bruto))) {
      return JSON.stringify(bruto).length <= PULSO.corpoMaximo ? bruto : null;
    }
    const txt = String(bruto);
    if (txt.length > PULSO.corpoMaximo) return null;
    return JSON.parse(txt);
  } catch { return null; }
}

/* ---------------- O BALDE DA ORIGEM ----------------
   A máquina de quem desenvolve (a mesma régua de api/_portao.js) conta à
   parte: as sessões de prova não sujam o número do beta. */
export const baldeDaOrigem = (origem) =>
  (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(String(origem || "").replace(/\/+$/, "")) ? PULSO.baldes.prova : PULSO.baldes.jogo);

/* ---------------- AS CHAVES E OS COMANDOS DO REDIS ----------------
   Um hash por dia e balde (`pulso:AAAA-MM-DD:jogo`), um campo por evento
   (e `evento:balde` quando há balde). Os erros num hash à parte. Uma ida
   por evento: HINCRBY + EXPIRE no mesmo pipeline. */
export const chaveDoDia = (dia, balde) => `${PULSO.prefixo}:${dia}:${balde}`;
export const chaveDosErros = (dia, balde) => `${PULSO.prefixo}:${dia}:${balde}:erros`;

export function comandosDoEvento(evento, dia, balde) {
  const k = chaveDoDia(dia, balde);
  const cmds = [["HINCRBY", k, evento.e, 1]];
  if (evento.b) cmds.push(["HINCRBY", k, `${evento.e}:${evento.b}`, 1]);
  if (evento.o) cmds.push(["HINCRBY", k, `${evento.e}:${evento.o}`, 1]);
  cmds.push(["EXPIRE", k, PULSO.vidaDaChave]);
  if (evento.e === "erro") {
    const ke = chaveDosErros(dia, balde);
    cmds.push(["HLEN", ke], ["HEXISTS", ke, campoDoErro(evento)]);
  }
  return cmds;
}

/* o campo de um erro distinto: versão · onde · mensagem */
export const campoDoErro = (evento) => `${evento.v} | ${evento.o} | ${evento.m}`;

/* o segundo passo do erro (só ele custa duas idas, e erro é raro): a
   mensagem entra se já existe ou se ainda há lugar; senão soma em
   «(outros)», que é um campo só */
export function comandosDoErro(evento, dia, balde, { distintos = 0, existe = false } = {}) {
  const ke = chaveDosErros(dia, balde);
  const campo = existe || Number(distintos) < PULSO.errosDistintosPorDia ? campoDoErro(evento) : PULSO.outrosErros;
  return [["HINCRBY", ke, campo, 1], ["EXPIRE", ke, PULSO.vidaDaChave]];
}

/* ---------------- A LEITURA ---------------- */
/* os dias da leitura, do mais novo ao mais velho, em UTC (o dia do servidor) */
export function diasDaLeitura(n, agoraMs) {
  const q = Math.max(1, Math.min(PULSO.diasDaLeitura.maximo, Math.floor(Number(n)) || PULSO.diasDaLeitura.padrao));
  const fim = Number(agoraMs);
  const out = [];
  for (let i = 0; i < q; i++) out.push(new Date(fim - i * 86400000).toISOString().slice(0, 10));
  return out;
}

/* o HGETALL do Upstash volta como [campo, valor, campo, valor…] */
export function hashDoRedis(plano) {
  const out = {};
  if (Array.isArray(plano)) for (let i = 0; i + 1 < plano.length; i += 2) out[String(plano[i])] = Number(plano[i + 1]) || 0;
  else if (ehObjeto(plano)) for (const [k, v] of Object.entries(plano)) out[k] = Number(v) || 0;
  return out;
}

/* ---------------- OS ALVOS DO BETA (§L1) ----------------
   Cada medida é uma razão entre dois campos somados no período. A volta
   compara quem voltou no dia seguinte com quem veio pela primeira vez —
   no agregado de vários dias, é a aproximação honesta que contagem sem
   identificador permite. */
export const ALVOS_DO_BETA = Object.freeze([
  Object.freeze({ id: "chegam_a_narracao", diz: "chegam à primeira narração", de: "abriu", ate: "primeira_narracao", alvo: 0.8 }),
  Object.freeze({ id: "narracao_em_60s", diz: "a primeira narração em até 60 s", de: "primeira_narracao", ate: "primeira_narracao:ate_60s", alvo: null }),
  Object.freeze({ id: "passam_do_turno_10", diz: "passam do turno 10", de: "abriu", ate: "turno_10", alvo: 0.6 }),
  Object.freeze({ id: "voltam_no_dia_seguinte", diz: "voltam no dia seguinte", de: "primeira_visita", ate: "voltou:dia_seguinte", alvo: 0.3 }),
  Object.freeze({ id: "partilham_o_cartao", diz: "partilham o cartão da sessão", de: "cartao_aberto", ate: "cartao_partilhado", alvo: 0.15 }),
]);

/* a ordem do funil dos primeiros dez minutos */
export const FUNIL_DO_PULSO = Object.freeze(["abriu", "sentou", "heroi_pronto", "primeira_narracao", "turno_1", "turno_3", "primeiro_dado", "primeira_luta", "turno_10", "turno_20", "turno_40"]);

/* soma os dias e devolve o funil e os alvos, em fração (0..1) ou null */
export function funilDoPulso(dias, balde = PULSO.baldes.jogo) {
  const soma = {};
  for (const d of Array.isArray(dias) ? dias : []) {
    const h = (d && d[balde]) || {};
    for (const [k, v] of Object.entries(h)) soma[k] = (soma[k] || 0) + (Number(v) || 0);
  }
  const razao = (a, b) => (soma[a] ? (soma[b] || 0) / soma[a] : null);
  return {
    soma,
    funil: FUNIL_DO_PULSO.map((id) => ({ id, n: soma[id] || 0, fracao: razao("abriu", id) })),
    alvos: ALVOS_DO_BETA.map((a) => {
      const fracao = razao(a.de, a.ate);
      return { ...a, fracao, bateu: a.alvo == null || fracao == null ? null : fracao >= a.alvo };
    }),
  };
}

/* ---------------- O EMISSOR ----------------
   A regra do «uma vez só» e do teto de erros, com a rede e o armazenamento
   injetados. Nada aqui lança: cada porta engole o que der errado, porque
   a telemetria nunca pode custar o turno.

   deps: { enviar(corpo), ler(chave), gravar(chave, valor), agora(), versao, ligado() } */
export function criarPulso(deps = {}) {
  const d = deps || {};
  let estado = { feitos: [], turnos: 0, abertoEm: null, erros: 0, mensagens: [] };
  const ligado = () => { try { return d.ligado ? !!d.ligado() : true; } catch { return false; } };
  const agora = () => { try { return Number(d.agora ? d.agora() : Date.now()); } catch { return NaN; } };
  const sair = (corpo) => {
    const v = eventoValido(corpo);
    if (!v.ok) return false;
    try { if (d.enviar) d.enviar(v.evento); } catch { /* rede caída é silêncio */ }
    return true;
  };
  const marcar = (id, balde) => {
    try {
      if (!ligado() || id === "erro" || estado.feitos.includes(id)) return false;
      const corpo = balde ? { e: id, b: balde } : { e: id };
      if (!eventoValido(corpo).ok) return false;
      estado = { ...estado, feitos: [...estado.feitos, id] };
      return sair(corpo);
    } catch { return false; }
  };
  return {
    marcar,
    /* a página abriu: o marco, e a primeira visita ou a volta (só a data
       local se guarda, numa chave própria da telemetria) */
    abrir: () => {
      try {
        if (!ligado()) return false;
        estado = { ...estado, abertoEm: agora() };
        marcar("abriu");
        const hoje = dataLocal(agora());
        let antes = null;
        try { antes = d.ler ? d.ler(PULSO.chaveDoDia) : null; } catch { antes = null; }
        if (!antes) marcar("primeira_visita");
        else {
          const n = diasEntre(antes, hoje);
          if (n != null && n > 0) marcar("voltou", baldeDaVolta(n));
        }
        try { if (hoje && d.gravar) d.gravar(PULSO.chaveDoDia, hoje); } catch { /* segue */ }
        return true;
      } catch { return false; }
    },
    narrou: () => {
      try {
        const desde = estado.abertoEm == null ? NaN : (agora() - estado.abertoEm) / 1000;
        return marcar("primeira_narracao", baldeDaNarracao(desde));
      } catch { return false; }
    },
    turno: () => {
      try {
        estado = { ...estado, turnos: estado.turnos + 1 };
        const m = marcoDoTurno(estado.turnos);
        return m ? marcar(m) : false;
      } catch { return false; }
    },
    erro: (onde, e) => {
      try {
        if (!ligado() || estado.erros >= PULSO.errosPorVisita) return false;
        const m = mensagemTecnica(e);
        const o = PULSO.ondeDoErro.includes(onde) ? onde : PULSO.ondeDoErro[2];
        const marca = `${o}|${m}`;
        if (estado.mensagens.includes(marca)) return false;
        estado = { ...estado, erros: estado.erros + 1, mensagens: [...estado.mensagens, marca] };
        return sair({ e: "erro", v: String(d.versao || ""), o, m });
      } catch { return false; }
    },
    /* para a suíte: o que já saiu nesta visita */
    feitos: () => [...estado.feitos],
  };
}
