/* O DIREITO DE JOGAR (pacote CT1, 17/12/2026)

   A pessoa decidiu grátis limitado + assinatura, e a planta
   (mente/lancamento/a-conta-a-assinatura-e-a-sala.md) diz que o servidor é
   o árbitro. Esta suíte prova as três peças sem falar com serviço nenhum
   de fora — o Redis é um Map, o verificador da sessão é o selo HMAC de
   desenvolvimento, o leitor do direito é uma função:

   · a regra pura (src/o-direito-de-jogar.js): a tabela lida de volta, o
     plano vigente, o veredito do turno e da sala, a virada do dia, os
     textos;
   · a sessão (api/_conta.js): token ausente, malformado, vencido, forjado
     e de outra conta — e nenhum deles derruba o turno;
   · o árbitro no portão (api/_portao.js): com a chave DESLIGADA, o portão
     de hoje letra por letra; ligada, por conta e por endereço, vinte
     pedidos em paralelo que não passam por baixo do teto, a devolução, e
     nada que o navegador mande muda o plano. */
import { readFileSync, readdirSync } from "node:fs";
import * as D from "../src/o-direito-de-jogar.js";
import * as C from "../api/_conta.js";
import * as P from "../api/_portao.js";

let bons = 0, maus = 0;
const t = (n, c) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n); } };
const sec = (s) => console.log("\n" + s);

const DIA = Date.UTC(2027, 2, 10, 14, 0, 0);
const DIA_SEGUINTE = DIA + 24 * 60 * 60 * 1000;
const SEGREDO = "um-segredo-de-desenvolvimento-com-folga-0123456789";

/* ============================================================ */
sec("1. A TABELA, LIDA DE VOLTA");
{
  const { visitante, gratis, assinante } = D.PLANOS_DE_JOGO;
  t("três planos, e só estes", Object.keys(D.PLANOS_DE_JOGO).join(",") === "visitante,gratis,assinante");
  /* os números que a pessoa aprovou (15, 15, 100 turnos), pela conversão */
  t("o visitante joga 15 turnos por dia", D.turnosDeChamadas(visitante.chamadasPorDia) === 15);
  t("o grátis joga 15 turnos por dia", D.turnosDeChamadas(gratis.chamadasPorDia) === 15);
  t("o assinante joga 100 turnos por dia", D.turnosDeChamadas(assinante.chamadasPorDia) === 100);
  t("a conversão é a medida da 18.ª sessão (1,4 chamada por turno)", D.A_CHAMADA_E_O_TURNO.chamadas / D.A_CHAMADA_E_O_TURNO.turnos === 1.4);
  t("a conversão arredonda para baixo: 20 chamadas não são 15 turnos", D.turnosDeChamadas(20) === 14);
  t("lixo vira zero turnos", D.turnosDeChamadas(null) === 0 && D.turnosDeChamadas("x") === 0 && D.turnosDeChamadas(-7) === 0);
  t("só o assinante cria a sala a dois", !visitante.criaSala && !gratis.criaSala && assinante.criaSala);
  t("o teto do mês tem lugar, e ainda não tem número (null)", [visitante, gratis, assinante].every((p) => p.chamadasPorMes === null));
  t("o visitante conta por endereço; quem tem conta, pela conta", visitante.contaPor === "endereco" && gratis.contaPor === "conta" && assinante.contaPor === "conta");
  t("a tabela é congelada", Object.isFrozen(D.PLANOS_DE_JOGO) && Object.isFrozen(assinante));
  t("planoPorId lê a tabela, e recusa o que não é plano", D.planoPorId("gratis") === gratis && D.planoPorId("toString") === null && D.planoPorId(null) === null);
  t("o aviso do fim é um número de tabela", Number.isInteger(D.AVISO_DO_FIM.turnosRestantes) && D.AVISO_DO_FIM.turnosRestantes > 0);
}

/* ============================================================ */
sec("2. O PLANO VIGENTE — o erro só cai para o lado de quem paga a IA");
{
  const pv = (registro, extra) => D.planoVigente({ temConta: true, registro, agora: DIA, ...(extra || {}) }).plano;
  const futuro = new Date(DIA + 86400000 * 20).toISOString();
  t("sem conta é visitante", D.planoVigente({ temConta: false, registro: null, agora: DIA }).plano === "visitante");
  t("sem conta é visitante MESMO com registro de assinante", D.planoVigente({ temConta: false, registro: { plano: "assinante", validoAte: futuro }, agora: DIA }).plano === "visitante");
  t("entrada null é visitante", D.planoVigente(null).plano === "visitante");
  t("conta sem registro é grátis", pv(null) === "gratis");
  t("assinatura válida é assinante", pv({ plano: "assinante", validoAte: futuro, origem: "aviso" }) === "assinante");
  t("a validade em ms também se lê", pv({ plano: "assinante", validoAte: DIA + 1000 }) === "assinante");
  t("assinatura vencida volta a grátis", pv({ plano: "assinante", validoAte: new Date(DIA - 1).toISOString() }) === "gratis");
  t("vencendo exatamente agora já é grátis", pv({ plano: "assinante", validoAte: DIA }) === "gratis");
  t("assinante sem validade é grátis (assinatura sem fim não existe)", pv({ plano: "assinante" }) === "gratis");
  t("validade ilegível é grátis", pv({ plano: "assinante", validoAte: "amanhã cedo" }) === "gratis");
  t("plano desconhecido é grátis", pv({ plano: "rei", validoAte: futuro }) === "gratis");
  t("registro de visitante numa conta é grátis", pv({ plano: "visitante" }) === "gratis");
  t("registro em texto JSON se lê", pv(JSON.stringify({ plano: "assinante", validoAte: futuro })) === "assinante");
  t("texto ilegível é grátis", pv("{plano: assinante") === "gratis");
  t("lista, número e booleano são grátis", pv([1]) === "gratis" && pv(42) === "gratis" && pv(true) === "gratis");
  t("sem relógio, assinante não vale", D.planoVigente({ temConta: true, registro: { plano: "assinante", validoAte: futuro } }).plano === "gratis");
  t("o motivo da queda é dito (para o console)", D.planoVigente({ temConta: true, registro: { plano: "assinante", validoAte: DIA - 5 }, agora: DIA }).motivo === "assinatura-vencida");
  t("temConta só vale true de verdade (\"sim\" não é conta)", D.planoVigente({ temConta: "sim", registro: { plano: "assinante", validoAte: futuro }, agora: DIA }).plano === "visitante");
}

/* ============================================================ */
sec("3. O VEREDITO DO TURNO E O DA SALA");
{
  const v0 = D.vereditoDoTurno("gratis", { hoje: 0, mes: 0 });
  t("ninguém jogou: pode, restam 21 chamadas = 15 turnos", v0.pode && v0.resta === 21 && v0.turnos.resta === 15 && v0.teto === 21);
  const v20 = D.vereditoDoTurno("gratis", { hoje: 20 });
  t("na última chamada ainda pode", v20.pode && v20.resta === 1);
  const v21 = D.vereditoDoTurno("gratis", { hoje: 21 });
  t("no teto, não pode, e o motivo é o dia", !v21.pode && v21.motivo === "dia" && v21.resta === 0);
  t("passar do teto não dá resta negativo", D.vereditoDoTurno("gratis", { hoje: 999 }).resta === 0);
  t("plano desconhecido vale o visitante", D.vereditoDoTurno("imperador", null).plano === "visitante");
  t("usadas null não estoura", D.vereditoDoTurno("assinante", null).resta === 140);
  t("usadas tortas valem zero", D.vereditoDoTurno("assinante", { hoje: "muito", mes: NaN }).resta === 140);
  /* o teto do mês, ensaiado antes de a tabela ter o número */
  const comMes = { ...D.PLANOS_DE_JOGO.assinante, chamadasPorMes: 300 };
  t("com teto do mês, o mês fecha antes do dia", (() => { const v = D.vereditoDoTurno(comMes, { hoje: 5, mes: 300 }); return !v.pode && v.motivo === "mes"; })());
  t("e o que resta é o menor dos dois", D.vereditoDoTurno(comMes, { hoje: 5, mes: 290 }).resta === 10);
  t("linha torta (teto negativo) volta à da tabela", D.vereditoDoTurno({ id: "assinante", chamadasPorDia: -1, chamadasPorMes: null }, {}).teto === 140);
  t("o convidado entra sempre, até sem conta", D.vereditoDoTurno && D.vereditoDaSala({ papel: D.PAPEIS_DA_SALA.entrar, plano: "visitante" }).pode && D.vereditoDaSala({ papel: "entrar" }).pode);
  t("o assinante cria a sala", D.vereditoDaSala({ papel: D.PAPEIS_DA_SALA.criar, plano: "assinante" }).pode);
  t("o grátis não cria, e o motivo é a assinatura", D.vereditoDaSala({ papel: "criar", plano: "gratis" }).motivo === "sem-assinatura");
  t("o visitante não cria, e o motivo é a conta", D.vereditoDaSala({ papel: "criar", plano: "visitante" }).motivo === "sem-conta");
  t("sem papel não se cria nada; null não estoura", !D.vereditoDaSala(null).pode && !D.vereditoDaSala({ plano: "assinante" }).pode);
}

/* ============================================================ */
sec("4. A VIRADA DO DIA, O RESUMO E OS TEXTOS");
{
  /* MOVIDAS (CT2a, 17/12): estas duas diziam que o dia vira à meia-noite
     UTC. Quem rege decidiu que o dia do direito vira às 05:00 de Brasília
     (08:00 UTC), porque a meia-noite UTC é 21:00 em Brasília e cortava ao
     meio a sessão da noite. A intenção (a próxima virada, nunca a de agora)
     fica; a hora é a nova. */
  t("às 23h59 UTC, o dia vira às 08:00 UTC seguintes", D.quandoODiaVira(Date.UTC(2027, 2, 10, 23, 59)) === Date.UTC(2027, 2, 11, 8));
  t("às 08:00 UTC em ponto, vira na próxima", D.quandoODiaVira(Date.UTC(2027, 2, 11, 8)) === Date.UTC(2027, 2, 12, 8));
  t("às 07:59 UTC (04:59 em Brasília), vira daqui a um minuto", D.quandoODiaVira(Date.UTC(2027, 2, 11, 7, 59)) === Date.UTC(2027, 2, 11, 8));
  t("a virada é às 05:00 de Brasília (a tabela, lida de volta)", D.VIRADA_DO_DIREITO.horaLocal === 5 && D.VIRADA_DO_DIREITO.fusoMin === -180);
  t("21:00 de Brasília (meia-noite UTC) NÃO vira o dia", D.diaDoDireito(Date.UTC(2027, 2, 11, 0, 0)) === "2027-03-10" && D.diaDoDireito(Date.UTC(2027, 2, 10, 23, 59)) === "2027-03-10");
  t("04:59 de Brasília ainda é o dia anterior; 05:00 já é o novo", D.diaDoDireito(Date.UTC(2027, 2, 11, 7, 59)) === "2027-03-10" && D.diaDoDireito(Date.UTC(2027, 2, 11, 8)) === "2027-03-11");
  t("a virada de ano também é às 05:00", D.diaDoDireito(Date.UTC(2028, 0, 1, 7)) === "2027-12-31" && D.quandoODiaVira(Date.UTC(2027, 11, 31, 23)) === Date.UTC(2028, 0, 1, 8));
  t("o dia do direito sem relógio é null", D.diaDoDireito(undefined) === null && D.diaDoDireito("x") === null && D.diaDoDireito(null) === D.diaDoDireito(0));
  t("a virada fica sempre depois de agora e a menos de 24 h", [0, 1, 7, 8, 9, 20, 23].every((h) => { const a = Date.UTC(2027, 5, 3, h, 17); const v = D.quandoODiaVira(a); return v > a && v - a <= 24 * 3600 * 1000 && D.diaDoDireito(v) !== D.diaDoDireito(v - 1); }));
  t("sem relógio, null", D.quandoODiaVira(undefined) === null);
  const livre = D.resumoDoDireito({ plano: "gratis", usadas: { hoje: 0 }, agora: DIA });
  t("o resumo diz plano, restam, teto e a virada", livre.plano === "gratis" && livre.restamHoje === 15 && livre.tetoHoje === 15 && livre.viraEm === Date.UTC(2027, 2, 11, 8) && livre.momento === "livre" && livre.frase === "");
  const perto = D.resumoDoDireito({ plano: "gratis", usadas: { hoje: 17 }, agora: DIA });
  t("perto do fim, «restam N»", perto.momento === "perto" && perto.frase === "Restam 2 turnos à mesa hoje.");
  t("com uma chamada só, o aviso é de um turno", D.textoDoDireito(D.vereditoDoTurno("gratis", { hoje: 20 })) === D.TEXTOS_DO_DIREITO.restaUm);
  t("acabou para o visitante: convida a criar conta", D.resumoDoDireito({ plano: "visitante", usadas: { hoje: 21 }, agora: DIA }).frase === D.TEXTOS_DO_DIREITO.acabouVisitante && /conta/.test(D.TEXTOS_DO_DIREITO.acabouVisitante));
  t("acabou para o grátis: convida a assinar", D.resumoDoDireito({ plano: "gratis", usadas: { hoje: 21 }, agora: DIA }).frase === D.TEXTOS_DO_DIREITO.acabouGratis && /assina/.test(D.TEXTOS_DO_DIREITO.acabouGratis));
  /* CT2d: dizia «volta amanhã» e conferia a palavra. O servidor não sabe o fuso de
     quem joga (às 02:00 de Brasília a mesa reabre HOJE): o texto dele deixa de
     dizer o dia, e o dia e a hora vêm do aparelho (diaEHora, src/a-conta.js). */
  t("acabou para o assinante: reabre quando o dia virar", D.resumoDoDireito({ plano: "assinante", usadas: { hoje: 140 }, agora: DIA }).frase === D.TEXTOS_DO_DIREITO.acabouAssinante && /quando o dia virar/.test(D.TEXTOS_DO_DIREITO.acabouAssinante));
  t("nenhum texto do servidor diz o dia nem a hora", Object.values(D.TEXTOS_DO_DIREITO).every((x) => !/amanhã|\bàs \d|\d{1,2}:\d{2}|\d+h/.test(x)));
  t("acabou o mês: a frase do mês", D.textoDoDireito(D.vereditoDoTurno({ ...D.PLANOS_DE_JOGO.assinante, chamadasPorMes: 10 }, { hoje: 0, mes: 10 })) === D.TEXTOS_DO_DIREITO.acabouOMes);
  const futuro = DIA + 86400000 * 9;
  t("o resumo do assinante diz até quando vale", D.resumoDoDireito({ plano: "assinante", usadas: {}, agora: DIA, validoAte: futuro }).assinaturaAte === futuro);
  t("o do grátis não tem data de assinatura", D.resumoDoDireito({ plano: "gratis", validoAte: futuro, agora: DIA }).assinaturaAte === null);
  t("resumo e texto com null não estouram", D.resumoDoDireito(null).plano === "visitante" && D.textoDoDireito(null) === "" && D.textoDoDireito({ pode: true }) === "");
  const todos = Object.values(D.TEXTOS_DO_DIREITO).join(" ");
  /* nenhum promete preço (não foi decidido), nenhum diz o mecanismo, PT-BR */
  t("nenhum texto promete preço", !/R\$|\breais\b|grátis por|\d+[,.]\d{2}/i.test(todos));
  t("nenhum texto diz o mecanismo", !/chamada|plano|sistema|\bIA\b|limite|teto|servidor|token/i.test(todos));
  t("PT-BR: «você», nunca «tu»", !/(^|[^\p{L}])(tu|teu|tua|teus|tuas|podes|tens)([^\p{L}]|$)/iu.test(todos));
}

/* ============================================================ */
sec("5. A SESSÃO — o contrato do verificador, e nenhum token ruim derruba o turno");
{
  const ver = C.verificadorDeSelo(SEGREDO);
  const req = (token) => ({ headers: token == null ? {} : { [C.SESSAO.cabecalho]: token } });
  const op = { verificador: ver, agora: DIA };
  const boa = C.selarSessao("conta-ana", DIA + 3600000, SEGREDO);
  t("o selo de desenvolvimento tem o formato da tabela", boa.startsWith(C.SESSAO.prefixo + ".conta-ana."));
  t("token bom: a conta", (await C.quemEstaLogado(req(boa), op)).conta === "conta-ana");
  t("sem token: null, motivo ausente", (await C.quemEstaLogado(req(null), op)) === null && (await C.conferirASessao(req(null), op)).motivo === C.MOTIVOS_DA_SESSAO.ausente);
  t("token malformado: null, motivo malformado", (await C.conferirASessao(req("ses1.x"), op)).motivo === C.MOTIVOS_DA_SESSAO.malformado);
  t("outro formato inteiro (um JWT qualquer) é malformado", (await C.conferirASessao(req("eyJh.eyJz.c2ln"), op)).motivo === "malformado");
  const vencida = C.selarSessao("conta-ana", DIA - 1000, SEGREDO);
  t("token vencido: null, motivo vencido", (await C.conferirASessao(req(vencida), op)).motivo === C.MOTIVOS_DA_SESSAO.vencido);
  const partes = boa.split(".");
  const forjada = [...partes.slice(0, 3), partes[3].slice(0, -1) + (partes[3].endsWith("A") ? "B" : "A")].join(".");
  t("token forjado (selo trocado): forjado", (await C.conferirASessao(req(forjada), op)).motivo === C.MOTIVOS_DA_SESSAO.forjado);
  const outra = C.selarSessao("conta-bia", DIA + 3600000, SEGREDO).split(".");
  const deOutra = [partes[0], "conta-bia", partes[2], partes[3]].join(".");
  t("o selo da Ana colado na conta da Bia: forjado", (await C.conferirASessao(req(deOutra), op)).motivo === "forjado" && outra[3] !== partes[3]);
  const prorrogada = [partes[0], partes[1], String(Number(partes[2]) + 99999), partes[3]].join(".");
  t("a validade esticada à mão: forjado", (await C.conferirASessao(req(prorrogada), op)).motivo === "forjado");
  const deOutroSegredo = C.selarSessao("conta-ana", DIA + 3600000, SEGREDO + "-outro");
  t("selado com outro segredo: forjado", (await C.conferirASessao(req(deOutroSegredo), op)).motivo === "forjado");
  t("forjado E vencido diz forjado (não ensina a validade a quem forja)",
    (await C.conferirASessao(req([...vencida.split(".").slice(0, 3), "A".repeat(43)].join(".")), op)).motivo === "forjado");
  t("sem verificador ninguém está logado", (await C.conferirASessao(req(boa), {})).motivo === C.MOTIVOS_DA_SESSAO.semVerificador);
  t("verificador que lança: null, sem estourar", (await C.conferirASessao(req(boa), { verificador: async () => { throw new Error("caiu"); } })).motivo === C.MOTIVOS_DA_SESSAO.verificadorFalhou);
  t("verificador que devolve lixo: null", (await C.quemEstaLogado(req(boa), { verificador: async () => ({ conta: "a b c" }) })) === null && (await C.quemEstaLogado(req(boa), { verificador: async () => 7 })) === null);
  t("segredo curto não faz verificador", C.verificadorDeSelo("curto") === null && C.verificadorDeSelo(null) === null);
  t("sem a variável, a casa não tem verificador (todo mundo visitante, o jogo de hoje)", C.verificadorDaCasa({}) === null && typeof C.verificadorDaCasa({ [C.SESSAO.variavel]: SEGREDO }) === "function");
  t("selar sem segredo, ou com conta torta, lança", (() => { try { C.selarSessao("a", DIA, "x"); return false; } catch { return true; } })() && (() => { try { C.selarSessao("a.b", DIA, SEGREDO); return false; } catch { return true; } })());
  t("token gigante não se lê", C.tokenDoPedido(req("x".repeat(C.SESSAO.tokenMax + 1))) === "");
  t("pedido null, cabeçalhos null: sem token, sem estourar", C.tokenDoPedido(null) === "" && C.tokenDoPedido({ headers: null }) === "" && (await C.quemEstaLogado(null, null)) === null);
  t("o cabeçalho não é o da licença (authorization)", C.SESSAO.cabecalho !== "authorization");
}

/* ============================================================ */
const VARS = ["VERCEL_URL", "ORIGENS_EXTRA", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "TETO_GLOBAL_DO_DIA", P.O_ARBITRO.variavel, C.SESSAO.variavel];
const guardado = { ...process.env };
const comAmbiente = async (vars, fn) => {
  for (const k of VARS) delete process.env[k];
  Object.assign(process.env, vars);
  try { return await fn(); } finally {
    for (const k of Object.keys(process.env)) if (!(k in guardado)) delete process.env[k];
    Object.assign(process.env, guardado);
  }
};
/* o Redis de mentira: pipeline (lista de comandos) e comando solto; cede a
   vez antes de responder, para os pedidos em paralelo se cruzarem de verdade */
const redisDeMentira = () => {
  const mapa = new Map(), idas = [];
  let queda = "";
  const um = ([op, k]) => {
    if (op === "INCR") { mapa.set(k, (mapa.get(k) || 0) + 1); return { result: mapa.get(k) }; }
    if (op === "DECR") { mapa.set(k, (mapa.get(k) || 0) - 1); return { result: mapa.get(k) }; }
    if (op === "GET") return { result: mapa.has(k) ? (typeof mapa.get(k) === "number" ? String(mapa.get(k)) : mapa.get(k)) : null };
    return { result: 1 };
  };
  const fetch = async (url, init) => {
    await new Promise((ok) => setImmediate(ok));
    const corpo = JSON.parse(init.body);
    idas.push(corpo);
    if (queda === "lanca") throw new Error("ECONNREFUSED");
    if (queda === "500") return { ok: false, json: async () => ({}) };
    const pipe = Array.isArray(corpo[0]);
    const out = pipe ? corpo.map(um) : um(corpo);
    return { ok: true, json: async () => out };
  };
  return { fetch, mapa, idas, cair: (q) => { queda = q; } };
};
const COM_REDIS = { KV_REST_API_URL: "https://redis.de-mentira.exemplo", KV_REST_API_TOKEN: "x", TETO_GLOBAL_DO_DIA: "100000" };
const LIGADO = { ...COM_REDIS, [P.O_ARBITRO.variavel]: "1" };
const de = (ip, token, extra) => ({ headers: { "x-forwarded-for": ip, ...(token ? { [C.SESSAO.cabecalho]: token } : {}), ...(extra || {}) }, body: {} });
const ver = C.verificadorDeSelo(SEGREDO);
const sessaoDe = (conta) => C.selarSessao(conta, DIA + 86400000 * 3, SEGREDO);
const leitorDe = (mapa) => async (conta) => (Object.prototype.hasOwnProperty.call(mapa, conta) ? mapa[conta] : null);
const ASSINANTE = { plano: "assinante", validoAte: new Date(DIA + 86400000 * 30).toISOString(), origem: "ensaio" };

sec("6. A CHAVE DESLIGADA — o portão de hoje, letra por letra");
{
  t("a chave tem nome, e é lida do ambiente", P.O_ARBITRO.variavel === "DIREITO_DE_JOGAR");
  for (const v of [undefined, "", "0", "true", "sim", "ligado", " 2 "]) {
    const ligado = await comAmbiente(v === undefined ? {} : { [P.O_ARBITRO.variavel]: v }, async () => P.arbitroLigado());
    t(`com ${v === undefined ? "a variável ausente" : JSON.stringify(v)}, desligada`, ligado === false);
  }
  t("com \"1\", ligada (e espaço em volta não atrapalha)", await comAmbiente({ [P.O_ARBITRO.variavel]: " 1 " }, async () => P.arbitroLigado()));
  await comAmbiente(COM_REDIS, async () => {
    const r = redisDeMentira();
    const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({ "conta-ana": ASSINANTE }) } };
    const x = await P.deixarEntrar(de("10.1.1.1", sessaoDe("conta-ana")), op);
    t("desligada, uma ida ao Redis com os quatro comandos de hoje", r.idas.length === 1 && r.idas[0].length === 4 && r.idas[0][0][1] === "uso:2027-03-10:10.1.1.1");
    t("desligada, a resposta tem o feitio de hoje (sem `direito`)", x.ok && x.teto === P.TETO_DIARIO && !("direito" in x) && Object.keys(x).join(",") === "ok,usos,teto");
    t("desligada, nenhuma chave do direito nasce", ![...r.mapa.keys()].some((k) => k.startsWith("direito")));
    let passaram = 1;
    for (let i = 1; i < P.TETO_DIARIO + 5; i++) if ((await P.deixarEntrar(de("10.1.1.1", sessaoDe("conta-ana")), op)).ok) passaram++;
    t(`desligada, a sessão de assinante não muda nada: o endereço faz as suas ${P.TETO_DIARIO}, nem uma a mais`, passaram === P.TETO_DIARIO);
    t("desligada, a devolução não faz nada", (await P.devolverODireito(x, { fetch: r.fetch })) === 0);
  });
}

sec("7. LIGADA — o visitante, por endereço, com o teto do visitante");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } };
  let passaram = 0;
  for (let i = 0; i < 21; i++) if ((await P.deixarEntrar(de("10.2.2.2"), op)).ok) passaram++;
  t("o visitante faz as suas 21 chamadas (15 turnos)", passaram === 21);
  const recusa = await P.deixarEntrar(de("10.2.2.2"), op);
  t("a 22.ª é recusada com 429 e o campo direito_do_dia", !recusa.ok && recusa.status === 429 && recusa.motivo === P.RECUSAS_DO_DIREITO.dia.motivo);
  t("o texto começa como o teto de sempre (o jogo em cache o entende)", /^Limite diário alcançado/.test(recusa.erro));
  t("e traz a frase do visitante (convida a criar conta)", recusa.erro.endsWith(D.TEXTOS_DO_DIREITO.acabouVisitante));
  t("outro endereço passa", (await P.deixarEntrar(de("10.2.2.3"), op)).ok);
  const casa = r.mapa.get(`${P.ORCAMENTO_DO_DIA.prefixo}:2027-03-10`);
  t("a recusa não gastou o dia da casa (só as 22 que passaram contam)", casa === 22);
  const visto = r.idas.find((cmds) => Array.isArray(cmds[0]) && cmds[0][1].startsWith("direito-dia"));
  t("a chave do visitante é por endereço", visto && visto[0][1] === "direito-dia:2027-03-10:e:10.2.2.2");
  t("e o contador de 500 por endereço não é tocado nas rotas de IA", ![...r.mapa.keys()].some((k) => k.startsWith("uso:")));
  /* a sala e a voz não gastam IA: o portão de sempre */
  const sala = await P.deixarEntrar(de("10.2.2.2"), { ...op, rota: "sala" });
  /* ASSERÇÃO MOVIDA (18/12, ao juntar o CT1 com o SA1): esta linha lia a chave
     `uso:<dia>:<ip>`, a do teto de 500 que a sala dividia com o Narrador. O SA1
     deu à sala a conta dela (`CONTAS_DO_ENDERECO.sala`), porque a espia de dois
     aparelhos esgotava o teto do Narrador em dez minutos. A intenção é a mesma:
     com o árbitro ligado a sala não entra no direito e conta pelo endereço; o
     que muda é a chave onde conta, lida da tabela e não escrita aqui. */
  const chaveDaSala = `${P.CONTAS_DO_ENDERECO.sala.prefixo}:2027-03-10:10.2.2.2`;
  t("a sala, com o árbitro ligado, é o portão de hoje (sem direito, pelo endereço)", sala.ok && !("direito" in sala) && r.mapa.get(chaveDaSala) === 1);
  t("e a sala não gasta o teto de 500 do Narrador", ![...r.mapa.keys()].some((k) => k.startsWith("uso:")));
  t("a voz também", (await P.deixarEntrar(de("10.2.2.2"), { ...op, rota: "voz" })).ok);
  /* a virada do dia */
  t("no dia seguinte, o visitante joga de novo", (await P.deixarEntrar(de("10.2.2.2"), { ...op, agora: DIA_SEGUINTE })).ok);
});

sec("8. LIGADA — quem tem conta, contado pela conta, com o teto do plano");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const leitor = leitorDe({ "conta-ana": ASSINANTE, "conta-caio": { plano: "assinante", validoAte: new Date(DIA - 1).toISOString() } });
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor } };
  /* o grátis, de três endereços diferentes: a conta é uma só */
  let passaram = 0;
  for (let i = 0; i < 24; i++) if ((await P.deixarEntrar(de(`10.3.3.${i % 3}`, sessaoDe("conta-bia")), op)).ok) passaram++;
  t("a conta grátis faz 21 chamadas, troque ela de endereço ou não", passaram === 21);
  const recusaBia = await P.deixarEntrar(de("10.3.3.9", sessaoDe("conta-bia")), op);
  t("e a recusa convida a assinar", recusaBia.motivo === "direito_do_dia" && recusaBia.erro.endsWith(D.TEXTOS_DO_DIREITO.acabouGratis));
  t("o endereço dela, sem sessão, é outro contador (visitante)", (await P.deixarEntrar(de("10.3.3.0"), op)).ok);
  /* o assinante */
  let doAssinante = 0;
  for (let i = 0; i < 145; i++) if ((await P.deixarEntrar(de("10.4.4.4", sessaoDe("conta-ana")), op)).ok) doAssinante++;
  t("o assinante faz 140 chamadas (100 turnos)", doAssinante === 140);
  const recusaAna = await P.deixarEntrar(de("10.4.4.4", sessaoDe("conta-ana")), op);
  t("e a recusa dele diz «volta amanhã»", recusaAna.erro.endsWith(D.TEXTOS_DO_DIREITO.acabouAssinante));
  /* a assinatura vencida */
  let doCaio = 0;
  for (let i = 0; i < 30; i++) if ((await P.deixarEntrar(de("10.5.5.5", sessaoDe("conta-caio")), op)).ok) doCaio++;
  t("a assinatura vencida joga como grátis (21)", doCaio === 21);
  /* o que passou diz o plano e quem contou */
  const r2 = redisDeMentira();
  const ok = await P.deixarEntrar(de("10.6.6.6", sessaoDe("conta-ana")), { ...op, fetch: r2.fetch });
  t("a entrada diz o plano e que contou pela conta", ok.ok && ok.direito.plano === "assinante" && ok.direito.porConta === true && ok.teto === 140);
  t("a chave é da conta, não do endereço", r2.mapa.has("direito-dia:2027-03-10:c:conta-ana"));
});

sec("9. LIGADA — o token ruim não derruba o turno: é visitante");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({ "conta-ana": ASSINANTE }) } };
  const boa = sessaoDe("conta-ana").split(".");
  const ruins = {
    forjado: [...boa.slice(0, 3), "A".repeat(43)].join("."),
    vencido: C.selarSessao("conta-ana", DIA - 1, SEGREDO),
    "de outra conta": [boa[0], "conta-zeca", boa[2], boa[3]].join("."),
    malformado: "isto não é token",
  };
  for (const [nome, token] of Object.entries(ruins)) {
    const x = await P.deixarEntrar(de("10.7.7.7", token), op);
    t(`token ${nome}: passa como visitante (200), não como erro`, x.ok && x.direito.plano === "visitante" && x.direito.porConta === false);
  }
  const quebra = await P.deixarEntrar(de("10.7.7.8", sessaoDe("conta-ana")), { ...op, direito: { verificador: async () => { throw new Error("o serviço de contas caiu"); }, leitor: op.direito.leitor } });
  t("verificador fora do ar: visitante, sem erro", quebra.ok && quebra.direito.plano === "visitante");
  const leitorCaiu = await P.deixarEntrar(de("10.7.7.9", sessaoDe("conta-ana")), { ...op, direito: { verificador: ver, leitor: async () => { throw new Error("caiu"); } } });
  t("leitor do direito fora do ar: grátis (nunca assinante, nunca erro)", leitorCaiu.ok && leitorCaiu.direito.plano === "gratis" && leitorCaiu.direito.porConta);
});

sec("10. NADA QUE O NAVEGADOR MANDE MUDA O PLANO");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } };
  const pedidoMentiroso = de("10.8.8.8", sessaoDe("conta-dani"), { "x-plano": "assinante", "x-direito": JSON.stringify(ASSINANTE), cookie: "plano=assinante" });
  pedidoMentiroso.body = { plano: "assinante", direito: ASSINANTE, validoAte: ASSINANTE.validoAte, tarefa: "leve" };
  const x = await P.deixarEntrar(pedidoMentiroso, op);
  t("cabeçalho, cookie e corpo dizendo «assinante»: continua grátis", x.ok && x.direito.plano === "gratis" && x.teto === 21);
  /* a etiqueta «leve» é do navegador, e não compra chamada de graça */
  let passaram = 0;
  for (let i = 0; i < 30; i++) if ((await P.deixarEntrar(pedidoMentiroso, op)).ok) passaram++;
  t("marcar tudo «leve» não passa do teto (a unidade é a chamada)", passaram === 20);
  /* nenhuma rota deste pacote escreve plano */
  const fontes = readdirSync("../api").filter((f) => f.endsWith(".js")).map((f) => [f, readFileSync(`../api/${f}`, "utf8")]);
  const escreveDireito = fontes.filter(([, s]) => /\[\s*"(SET|HSET|SETEX|MSET|DEL)"[^\]]*direito/.test(s) || /direito:\$\{/.test(s) && /"SET"/.test(s));
  t("nenhum arquivo de api/ escreve em direito:", escreveDireito.length === 0);
  t("o leitor do Redis só lê (GET)", await (async () => {
    const rr = redisDeMentira();
    rr.mapa.set("direito:conta-ana", JSON.stringify(ASSINANTE));
    const ler = C.leitorDoRedis({ url: "https://redis.de-mentira.exemplo", token: "x", buscar: rr.fetch });
    const reg = await ler("conta-ana");
    return JSON.parse(reg).plano === "assinante" && rr.idas.length === 1 && rr.idas[0][0] === "GET" && rr.idas[0][1] === C.ONDE_MORA_O_DIREITO.prefixo + "conta-ana";
  })());
  t("sem credenciais, não há leitor", C.leitorDoRedis({}) === null && C.leitorDoRedis(null) === null);
  t("lerODireito: conta torta ou leitor que lança valem null", (await C.lerODireito("a b", async () => ASSINANTE)) === null && (await C.lerODireito("conta-ana", async () => { throw new Error("x"); })) === null && (await C.lerODireito("conta-ana", null)) === null);
  /* o leitor padrão do portão, pelo mesmo Redis: o registro que o AS1 gravar */
  const r3 = redisDeMentira();
  r3.mapa.set("direito:conta-eva", JSON.stringify(ASSINANTE));
  const pelaCasa = await P.deixarEntrar(de("10.8.8.9", sessaoDe("conta-eva")), { rota: "narrador", fetch: r3.fetch, agora: DIA, direito: { verificador: ver } });
  t("o leitor da casa lê o registro do Redis (o que o AS1 vai gravar)", pelaCasa.ok && pelaCasa.direito.plano === "assinante");
});

sec("11. VINTE PEDIDOS EM PARALELO NÃO PASSAM POR BAIXO DO TETO");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } };
  for (let i = 0; i < 10; i++) await P.deixarEntrar(de("10.9.9.9", sessaoDe("conta-fe")), op);
  const juntos = await Promise.all(Array.from({ length: 20 }, () => P.deixarEntrar(de("10.9.9.9", sessaoDe("conta-fe")), op)));
  const ok = juntos.filter((x) => x.ok).length;
  t(`com 10 já feitas, de 20 em paralelo passam exatamente 11 (passaram ${ok})`, ok === 11);
  t("e as outras 9 são recusas do dia", juntos.filter((x) => !x.ok).every((x) => x.motivo === "direito_do_dia"));
});

sec("12. O TURNO QUE O PROVEDOR NÃO ENTREGOU SE DEVOLVE");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } };
  const chave = "direito-dia:2027-03-10:c:conta-gil";
  let ultima;
  for (let i = 0; i < 21; i++) ultima = await P.deixarEntrar(de("10.10.0.1", sessaoDe("conta-gil")), op);
  t("21 feitas, o contador está no teto", r.mapa.get(chave) === 21 && ultima.ok);
  t("a última falhou no provedor: devolve-se um", (await P.devolverODireito(ultima, { fetch: r.fetch })) === 1 && r.mapa.get(chave) === 20);
  t("e a conta joga mais uma", (await P.deixarEntrar(de("10.10.0.1", sessaoDe("conta-gil")), op)).ok);
  t("a recusa não tem o que devolver", (await P.devolverODireito(await P.deixarEntrar(de("10.10.0.1", sessaoDe("conta-gil")), op), { fetch: r.fetch })) === 0);
  t("contador que não é do direito não se toca", (await P.devolverODireito({ ok: true, direito: { contadores: [["uso-do-dia:2027-03-10", 60]] } }, { fetch: r.fetch })) === 0);
  t("null, lixo e Redis caído não estouram", (await P.devolverODireito(null)) === 0 && (await P.devolverODireito({ ok: true, direito: { contadores: "x" } })) === 0
    && (await (async () => { r.cair("lanca"); const n = await P.devolverODireito({ ok: true, direito: { contadores: [[chave, 60]] } }, { fetch: r.fetch }); r.cair(""); return n; })()) === 0);
  const NARR = readFileSync("../api/narrador.js", "utf8");
  t("o Narrador devolve quando o provedor não entregou (5xx)", /if \(status >= 500\) \{ try \{ await devolverODireito\(entrada\)/.test(NARR));
});

sec("13. LIGADA — a casa cheia fala primeiro, e o Redis fora não derruba ninguém");
await comAmbiente({ ...LIGADO, TETO_GLOBAL_DO_DIA: "2" }, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } };
  await P.deixarEntrar(de("10.11.0.1"), op);
  await P.deixarEntrar(de("10.11.0.2"), op);
  const cheia = await P.deixarEntrar(de("10.11.0.3"), op);
  t("com a casa cheia, a recusa é a da casa", !cheia.ok && cheia.motivo === "casa_cheia" && cheia.erro === P.RECUSAS_DO_PORTAO.casaCheia.erro);
  t("e o turno recusado pela casa não gasta o dia de quem chegou", r.mapa.get("direito-dia:2027-03-10:e:10.11.0.3") === 0);
});
for (const queda of ["lanca", "500"]) {
  await comAmbiente(LIGADO, async () => {
    const r = redisDeMentira();
    r.cair(queda);
    const x = await P.deixarEntrar(de("10.12.0.1", sessaoDe("conta-ana")), { rota: "narrador", fetch: r.fetch, agora: DIA, direito: { verificador: ver, leitor: leitorDe({}) } });
    t(`Redis ${queda === "lanca" ? "que não responde" : "que devolve 500"}: passa, sem medida`, x.ok);
  });
}
await comAmbiente({ [P.O_ARBITRO.variavel]: "1" }, async () => {
  const m = await P.dentroDoDireito(de("10.12.0.2"), null);
  t("ligada sem Redis: passa, sem medida; opções null não estouram", m.ok && m.medido === false);
});

sec("13b. A SESSÃO DA NOITE NÃO É CORTADA (CT2a: o dia vira às 05:00 de Brasília)");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  const op = (agora) => ({ rota: "narrador", fetch: r.fetch, agora, direito: { verificador: ver, leitor: leitorDe({}) } });
  /* 20:00 de Brasília (23:00 UTC) e 22:00 (01:00 UTC do dia seguinte): a mesma noite */
  let passaram = 0;
  for (let i = 0; i < 15; i++) if ((await P.deixarEntrar(de("10.13.0.1"), op(Date.UTC(2027, 2, 10, 23)))).ok) passaram++;
  for (let i = 0; i < 10; i++) if ((await P.deixarEntrar(de("10.13.0.1"), op(Date.UTC(2027, 2, 11, 1)))).ok) passaram++;
  t("antes e depois da meia-noite UTC, um contador só: 21 passam, 4 não", passaram === 21);
  t("a chave é a do dia de Brasília, e só uma nasceu", r.mapa.has("direito-dia:2027-03-10:e:10.13.0.1") && !r.mapa.has("direito-dia:2027-03-11:e:10.13.0.1"));
  const manha = await P.deixarEntrar(de("10.13.0.1"), op(Date.UTC(2027, 2, 11, 8, 1)));
  t("às 05:01 de Brasília o dia virou e a mesa reabre", manha.ok && r.mapa.get("direito-dia:2027-03-11:e:10.13.0.1") === 1);
  t("o orçamento da casa continua no dia UTC", r.mapa.has("uso-do-dia:2027-03-11") && r.mapa.has("uso-do-dia:2027-03-10"));
});

sec("14. VENDEDOR É TROCÁVEL — nenhum nome de provedor na regra");
{
  const src = readFileSync("../src/o-direito-de-jogar.js", "utf8");
  t("src/o-direito-de-jogar.js não nomeia provedor", !/supabase|stripe|mercado ?pago|asaas|google|upstash|redis|firebase|auth0|clerk/i.test(src));
  t("e não abre rede nem cripto", !/\bfetch\(|node:crypto|import\s/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
  t("o portão importa a regra e a sessão", /from "\.\.\/src\/o-direito-de-jogar\.js"/.test(readFileSync("../api/_portao.js", "utf8")) && /from "\.\/_conta\.js"/.test(readFileSync("../api/_portao.js", "utf8")));
}

console.log(`\no direito de jogar: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
