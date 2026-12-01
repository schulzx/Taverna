/* O PULSO (P0-3 · 29/11/2026) — a telemetria anônima e o registro de erros.

   O que esta suíte protege é a PROMESSA, mais do que a conta: só contagem
   agregada por dia, nenhum texto de quem joga, nenhum identificador, e
   nunca custar o turno. Cada uma dessas frases tem aqui uma asserção que
   fica vermelha no dia em que alguém a quebrar sem querer — um campo a
   mais «só para depurar», um evento novo fora da tabela, um `await` no
   caminho do jogo. */
import fs from "node:fs";
import {
  PULSO, EVENTOS_DO_PULSO, ALVOS_DO_BETA, FUNIL_DO_PULSO,
  marcoDoTurno, baldeDaNarracao, baldeDaVolta, diasEntre, dataLocal, mensagemTecnica,
  eventoValido, lerOCorpo, baldeDaOrigem, chaveDoDia, chaveDosErros, campoDoErro,
  comandosDoEvento, comandosDoErro, diasDaLeitura, hashDoRedis, funilDoPulso, criarPulso,
} from "../src/pulso.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

sec("1. A TABELA");
{
  const ids = Object.keys(EVENTOS_DO_PULSO);
  for (const precisa of ["abriu", "sentou", "heroi_pronto", "primeira_narracao", "turno_1", "turno_3", "turno_10", "turno_20", "turno_40", "primeiro_dado", "primeira_luta", "voltou", "primeira_visita", "cartao_aberto", "cartao_partilhado", "erro"]) {
    t(`o marco «${precisa}» está na tabela`, ids.includes(precisa));
  }
  t("todo marco de turno da tabela tem o seu evento", PULSO.turnos.every((n) => ids.includes(marcoDoTurno(n))));
  t("turno fora da tabela não é marco", marcoDoTurno(2) === null && marcoDoTurno(11) === null);
  t("ids são snake_case curtos (rótulos, não texto)", ids.every((id) => /^[a-z0-9_]{2,24}$/.test(id)));
  t("a tabela é congelada", Object.isFrozen(EVENTOS_DO_PULSO) && Object.isFrozen(PULSO));
  t("a sessão normal não passa de ~15 eventos", ids.filter((id) => id !== "erro" && id !== "primeira_visita").length <= 15);
  t("os alvos do beta saem de campos que existem", ALVOS_DO_BETA.every((a) => ids.includes(a.de.split(":")[0]) && ids.includes(a.ate.split(":")[0])));
  t("o funil é feito de eventos da tabela", FUNIL_DO_PULSO.every((id) => ids.includes(id)));
  t("os alvos de §L1: 80 % à narração, 60 % ao turno 10, 30 % voltam, 15 % partilham",
    ALVOS_DO_BETA.find((a) => a.id === "chegam_a_narracao").alvo === 0.8 && ALVOS_DO_BETA.find((a) => a.id === "passam_do_turno_10").alvo === 0.6
    && ALVOS_DO_BETA.find((a) => a.id === "voltam_no_dia_seguinte").alvo === 0.3 && ALVOS_DO_BETA.find((a) => a.id === "partilham_o_cartao").alvo === 0.15);
}

sec("2. OS BALDES DE TEMPO");
{
  t("até 60 s", baldeDaNarracao(42) === "ate_60s" && baldeDaNarracao(60) === "ate_60s");
  t("até 90 s", baldeDaNarracao(61) === "ate_90s" && baldeDaNarracao(90) === "ate_90s");
  t("mais", baldeDaNarracao(91) === "mais" && baldeDaNarracao(NaN) === "mais");
  t("a volta: no dia seguinte", baldeDaVolta(1) === "dia_seguinte");
  t("a volta: até 7 dias", baldeDaVolta(5) === "ate_7_dias");
  t("a volta: mais", baldeDaVolta(30) === "mais");
  t("dias entre datas", diasEntre("2026-11-28", "2026-11-29") === 1 && diasEntre("2026-10-31", "2026-11-01") === 1 && diasEntre("x", "2026-11-01") === null);
  t("a data local é AAAA-MM-DD", /^\d{4}-\d{2}-\d{2}$/.test(dataLocal(Date.now())) && dataLocal(NaN) === "");
}

sec("3. O QUE É UM EVENTO VÁLIDO — e o que nunca passa");
{
  t("um marco simples passa", eventoValido({ e: "abriu" }).ok);
  t("com balde certo passa", eventoValido({ e: "primeira_narracao", b: "ate_60s" }).ok);
  t("evento fora da tabela é recusado", !eventoValido({ e: "comprou_algo" }).ok && eventoValido({ e: "comprou_algo" }).motivo === "evento");
  t("nem por herança do objeto", !eventoValido({ e: "toString" }).ok && !eventoValido({ e: "__proto__" }).ok);
  t("balde fora da tabela é recusado", !eventoValido({ e: "primeira_narracao", b: "ate_5s" }).ok);
  t("marco com balde obrigatório sem balde é recusado", !eventoValido({ e: "voltou" }).ok);
  /* A PROVA DA PROMESSA: o texto de quem joga não entra por campo nenhum */
  const texto = { heroi: "Saoirse", frase: "ataco o cão sem pelo", mundo: "Vale de Brum", semente: 12345, sessao: "abc", id: "x", ip: "1.2.3.4" };
  for (const [k, v] of Object.entries(texto)) {
    t(`campo a mais «${k}» recusa o evento inteiro`, !eventoValido({ e: "abriu", [k]: v }).ok && eventoValido({ e: "abriu", [k]: v }).motivo === "campo");
  }
  t("um balde num marco sem balde é campo a mais", !eventoValido({ e: "abriu", b: "ate_60s" }).ok);
  t("o erro com versão, onde e mensagem passa", eventoValido({ e: "erro", v: "v9.685", o: "limite_app", m: "x is not defined" }).ok);
  t("o erro com onde fora da tabela é recusado", !eventoValido({ e: "erro", v: "v9.685", o: "na cozinha", m: "x" }).ok);
  t("o erro com versão que não é versão é recusado", !eventoValido({ e: "erro", v: "Saoirse do Vale", o: "janela", m: "x" }).ok);
  t("o erro com campo a mais é recusado", !eventoValido({ e: "erro", v: "v9.685", o: "janela", m: "x", frase: "ataco" }).ok);
  const longa = eventoValido({ e: "erro", v: "v9.685", o: "janela", m: "a".repeat(500) + "\n    at pilha (modulo.js)" });
  t("a mensagem sai truncada e sem pilha", longa.ok && longa.evento.m.length === PULSO.mensagemDoErro && !/pilha/.test(longa.evento.m));
  t("a mensagem técnica de um Error é a primeira linha", mensagemTecnica(new TypeError("a\nb")) === "a" && mensagemTecnica(null) === "");
  t("lixo não é evento", !eventoValido(null).ok && !eventoValido([]).ok && !eventoValido("abriu").ok);
  t("o corpo em texto se lê", lerOCorpo('{"e":"abriu"}').e === "abriu");
  t("o corpo grande demais vira nada", lerOCorpo(JSON.stringify({ e: "abriu", lixo: "x".repeat(1000) })) === null && lerOCorpo({ e: "abriu", lixo: "x".repeat(1000) }) === null);
  t("o corpo ilegível vira nada", lerOCorpo("{nada") === null && lerOCorpo(undefined) === null);
}

sec("4. A ORIGEM E AS CHAVES");
{
  t("o localhost conta no balde de prova", baldeDaOrigem("http://localhost:5173") === "prova" && baldeDaOrigem("http://127.0.0.1:4173/") === "prova");
  t("o que só parece local conta no jogo", baldeDaOrigem("http://localhost.malandro.com") === "jogo");
  t("o jogo no ar conta no jogo", baldeDaOrigem("https://taverna.vercel.app") === "jogo" && baldeDaOrigem("") === "jogo");
  t("a chave do dia não tem nada de quem mandou", chaveDoDia("2026-11-29", "jogo") === "pulso:2026-11-29:jogo" && chaveDosErros("2026-11-29", "prova") === "pulso:2026-11-29:prova:erros");
  const c = comandosDoEvento({ e: "primeira_narracao", b: "ate_60s" }, "2026-11-29", "jogo");
  t("um evento é HINCRBY + EXPIRE numa ida só", c.length === 3 && c[0][0] === "HINCRBY" && c[1][2] === "primeira_narracao:ate_60s" && c[2][0] === "EXPIRE" && c[2][2] === PULSO.vidaDaChave);
  const ev = { e: "erro", v: "v9.685", o: "janela", m: "boom" };
  const ce = comandosDoEvento(ev, "2026-11-29", "jogo");
  t("o erro conta onde estourou e pergunta pelo hash dos distintos", ce.some((x) => x[2] === "erro:janela") && ce[ce.length - 2][0] === "HLEN" && ce[ce.length - 1][0] === "HEXISTS");
  t("abaixo do teto, a mensagem entra", comandosDoErro(ev, "2026-11-29", "jogo", { distintos: 3 })[0][2] === campoDoErro(ev));
  t("no teto, soma em «(outros)»", comandosDoErro(ev, "2026-11-29", "jogo", { distintos: PULSO.errosDistintosPorDia })[0][2] === PULSO.outrosErros);
  t("no teto, a que já existe continua a somar", comandosDoErro(ev, "2026-11-29", "jogo", { distintos: PULSO.errosDistintosPorDia, existe: true })[0][2] === campoDoErro(ev));
  const dias = diasDaLeitura(3, Date.parse("2026-11-29T12:00:00Z"));
  t("os dias da leitura, do mais novo ao mais velho", dias.join(",") === "2026-11-29,2026-11-28,2026-11-27");
  t("a leitura tem teto e padrão", diasDaLeitura(9999, Date.now()).length === PULSO.diasDaLeitura.maximo && diasDaLeitura(undefined, Date.now()).length === PULSO.diasDaLeitura.padrao);
  t("o HGETALL plano vira objeto", JSON.stringify(hashDoRedis(["abriu", "10", "sentou", "7"])) === '{"abriu":10,"sentou":7}');
}

sec("5. O EMISSOR — uma vez só, o teto de erros, o desligado");
{
  const mundo = () => {
    const saiu = [], guardado = {};
    let relogio = Date.parse("2026-11-29T15:00:00");
    let ligado = true;
    const p = criarPulso({ enviar: (c) => saiu.push(c), ler: (k) => guardado[k] || null, gravar: (k, v) => { guardado[k] = v; }, agora: () => relogio, versao: "v9.685", ligado: () => ligado });
    return { p, saiu, guardado, andar: (ms) => { relogio += ms; }, desligar: () => { ligado = false; } };
  };
  {
    const m = mundo();
    m.p.abrir();
    t("abrir manda «abriu» e «primeira_visita»", m.saiu.map((c) => c.e).join(",") === "abriu,primeira_visita");
    t("e guarda só a data local", m.guardado[PULSO.chaveDoDia] === "2026-11-29" && Object.keys(m.guardado).length === 1);
    m.p.abrir();
    t("abrir de novo na mesma visita não repete nada", m.saiu.length === 2);
    m.p.marcar("sentou"); m.p.marcar("sentou");
    t("o marco sai uma vez só", m.saiu.filter((c) => c.e === "sentou").length === 1);
    t("um marco fora da tabela não sai", m.p.marcar("comprou") === false && !m.saiu.some((c) => c.e === "comprou"));
    t("o erro não sai por marcar()", m.p.marcar("erro") === false);
    m.andar(75000); m.p.narrou(); m.p.narrou();
    const n = m.saiu.filter((c) => c.e === "primeira_narracao");
    t("a primeira narração sai uma vez, no balde do tempo desde a abertura", n.length === 1 && n[0].b === "ate_90s");
    for (let i = 0; i < 45; i++) m.p.turno();
    t("os turnos 1, 3, 10, 20 e 40 saem, e só eles", m.saiu.filter((c) => /^turno_/.test(c.e)).map((c) => c.e).join(",") === "turno_1,turno_3,turno_10,turno_20,turno_40");
    m.p.erro("limite_app", new Error("x is not defined"));
    m.p.erro("limite_app", new Error("x is not defined"));
    m.p.erro("janela", "outro"); m.p.erro("promessa", "terceiro"); m.p.erro("janela", "quarto");
    const erros = m.saiu.filter((c) => c.e === "erro");
    t("o erro repetido sai uma vez, e a visita tem teto de erros", erros.length === PULSO.errosPorVisita);
    t("o erro leva só versão, onde e mensagem", Object.keys(erros[0]).sort().join(",") === "e,m,o,v" && erros[0].v === "v9.685" && erros[0].o === "limite_app");
    t("toda coisa que saiu é um evento válido", m.saiu.every((c) => eventoValido(c).ok));
    t("nenhum texto de jogador em nada que saiu", !/Saoirse|ataco|semente/i.test(JSON.stringify(m.saiu)));
  }
  {
    const m = mundo();
    m.guardado[PULSO.chaveDoDia] = "2026-11-28";
    m.p.abrir();
    t("voltou no dia seguinte", m.saiu.some((c) => c.e === "voltou" && c.b === "dia_seguinte") && !m.saiu.some((c) => c.e === "primeira_visita"));
    const m2 = mundo();
    m2.guardado[PULSO.chaveDoDia] = "2026-11-29";
    m2.p.abrir();
    t("no mesmo dia não é volta", !m2.saiu.some((c) => c.e === "voltou" || c.e === "primeira_visita"));
  }
  {
    const m = mundo();
    m.desligar();
    m.p.abrir(); m.p.marcar("sentou"); m.p.narrou(); m.p.turno(); m.p.erro("janela", "boom");
    t("desligado, nada sai", m.saiu.length === 0);
    t("desligado, nem a data se guarda", Object.keys(m.guardado).length === 0);
  }
  {
    /* NUNCA CUSTA O TURNO: a rede que estoura, o armazenamento que estoura,
       a preferência que estoura — nada sobe para quem chamou */
    const p = criarPulso({ enviar: () => { throw new Error("rede caiu"); }, ler: () => { throw new Error("sem storage"); }, gravar: () => { throw new Error("cheio"); }, agora: () => Date.now(), versao: "v9.685" });
    let estourou = false;
    try { p.abrir(); p.marcar("sentou"); p.narrou(); p.turno(); p.erro("janela", "x"); } catch { estourou = true; }
    t("rede e armazenamento caídos não lançam", !estourou);
    const q = criarPulso({ ligado: () => { throw new Error("?"); } });
    t("preferência ilegível conta como desligada", q.marcar("abriu") === false);
  }
}

sec("6. O FUNIL");
{
  const dias = [
    { dia: "2026-11-29", jogo: { abriu: 10, primeira_narracao: 8, "primeira_narracao:ate_60s": 6, turno_10: 5, primeira_visita: 6, cartao_aberto: 4, cartao_partilhado: 1 }, prova: { abriu: 99 } },
    { dia: "2026-11-30", jogo: { abriu: 10, primeira_narracao: 9, turno_10: 7, "voltou:dia_seguinte": 3, cartao_aberto: 0 }, prova: {} },
  ];
  const f = funilDoPulso(dias);
  t("soma os dias", f.soma.abriu === 20 && f.soma.primeira_narracao === 17);
  t("o balde de prova não entra no número do jogo", f.soma.abriu !== 119);
  const alvo = (id) => f.alvos.find((a) => a.id === id);
  t("chegam à narração: 85 %, bateu", Math.abs(alvo("chegam_a_narracao").fracao - 0.85) < 1e-9 && alvo("chegam_a_narracao").bateu === true);
  t("turno 10: 60 %, bateu", Math.abs(alvo("passam_do_turno_10").fracao - 0.6) < 1e-9 && alvo("passam_do_turno_10").bateu === true);
  t("voltam: 50 %", Math.abs(alvo("voltam_no_dia_seguinte").fracao - 0.5) < 1e-9);
  t("partilham: 25 %", Math.abs(alvo("partilham_o_cartao").fracao - 0.25) < 1e-9);
  t("sem dado, a fração é null (não zero)", funilDoPulso([]).alvos.every((a) => a.fracao === null && a.bateu === null));
}

sec("7. A ROTA, com um Redis de mentira");
{
  const guardado = { ...process.env };
  const fetchDeVerdade = globalThis.fetch;
  const redis = { hashes: {}, idas: 0, ttl: {} };
  const falso = async (url, op) => {
    redis.idas++;
    const cmds = JSON.parse(op.body);
    const out = cmds.map(([c, k, ...a]) => {
      const h = (redis.hashes[k] = redis.hashes[k] || {});
      if (c === "HINCRBY") { h[a[0]] = (h[a[0]] || 0) + Number(a[1]); return { result: h[a[0]] }; }
      if (c === "EXPIRE") { redis.ttl[k] = a[0]; return { result: 1 }; }
      if (c === "HLEN") return { result: Object.keys(h).length };
      if (c === "HEXISTS") return { result: a[0] in h ? 1 : 0 };
      if (c === "HGETALL") return { result: Object.entries(h).flat().map(String) };
      return { error: "?" };
    });
    return { ok: true, json: async () => out };
  };
  const res = () => { const r = { s: 0, corpo: null, cab: {} }; r.status = (n) => { r.s = n; return r; }; r.json = (o) => { r.corpo = o; return r; }; r.setHeader = (k, v) => { r.cab[k] = v; }; r.end = () => r; return r; };
  const limpar = () => { for (const k of ["VERCEL_URL", "ORIGENS_EXTRA", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "PULSO_CHAVE"]) delete process.env[k]; };
  try {
    globalThis.fetch = falso;
    limpar();
    const { default: rota } = await import("../api/pulso.js");
    {
      const r = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: '{"e":"abriu"}' }, r);
      t("sem Redis: responde ok e não faz nada", r.s === 200 && r.corpo.ok === true && r.corpo.medido === false && redis.idas === 0);
    }
    process.env.KV_REST_API_URL = "https://redis.falso"; process.env.KV_REST_API_TOKEN = "tok";
    process.env.VERCEL_URL = "taverna.vercel.app";
    const hoje = new Date().toISOString().slice(0, 10);
    {
      const r = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: '{"e":"primeira_narracao","b":"ate_60s"}' }, r);
      const h = redis.hashes[`pulso:${hoje}:jogo`] || {};
      t("um evento válido soma 1, numa ida só", r.s === 200 && r.corpo.medido === true && h.primeira_narracao === 1 && h["primeira_narracao:ate_60s"] === 1 && redis.idas === 1);
      t("e a chave do dia ganha validade", redis.ttl[`pulso:${hoje}:jogo`] === PULSO.vidaDaChave);
    }
    {
      const antes = redis.idas;
      const r = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: JSON.stringify({ e: "abriu", heroi: "Saoirse" }) }, r);
      t("campo a mais: 400, e o Redis nem é tocado", r.s === 400 && redis.idas === antes);
      const r2 = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: '{"e":"inventado"}' }, r2);
      t("evento fora da tabela: 400", r2.s === 400 && redis.idas === antes);
      const r3 = res();
      await rota({ method: "POST", headers: { origin: "https://malandro.example" }, body: '{"e":"abriu"}' }, r3);
      t("outra origem: 403, e o Redis nem é tocado", r3.s === 403 && redis.idas === antes);
      const r4 = res();
      await rota({ method: "POST", headers: {}, body: '{"e":"abriu"}' }, r4);
      t("sem origem: 403", r4.s === 403);
    }
    {
      const r = res();
      await rota({ method: "POST", headers: { origin: "http://localhost:5173" }, body: { e: "abriu" } }, r);
      t("o localhost conta no balde de prova", (redis.hashes[`pulso:${hoje}:prova`] || {}).abriu === 1 && !(redis.hashes[`pulso:${hoje}:jogo`] || {}).abriu);
    }
    {
      const r = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: JSON.stringify({ e: "erro", v: "v9.685", o: "limite_app", m: "x is not defined" }) }, r);
      const he = redis.hashes[`pulso:${hoje}:jogo:erros`] || {};
      t("o erro entra no hash dos distintos com versão e onde", r.s === 200 && he["v9.685 | limite_app | x is not defined"] === 1);
      t("e soma no contador do dia por onde", redis.hashes[`pulso:${hoje}:jogo`]["erro:limite_app"] === 1);
      const k = `pulso:${hoje}:jogo:erros`;
      for (let i = 0; i < PULSO.errosDistintosPorDia; i++) redis.hashes[k][`v9.685 | janela | lixo ${i}`] = 1;
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: JSON.stringify({ e: "erro", v: "v9.685", o: "janela", m: "mensagem nova" }) }, res());
      t("passado o teto de distintos, soma em «(outros)»", redis.hashes[k][PULSO.outrosErros] === 1 && !("v9.685 | janela | mensagem nova" in redis.hashes[k]));
    }
    {
      const r = res();
      await rota({ method: "GET", headers: {}, query: { dias: "2" } }, r);
      t("a leitura sem PULSO_CHAVE não existe: 404", r.s === 404);
      process.env.PULSO_CHAVE = "segredo-longo-de-prova";
      const r2 = res();
      await rota({ method: "GET", headers: { authorization: "Bearer errado" }, query: { dias: "2" } }, r2);
      t("a leitura com a chave errada: 404", r2.s === 404);
      const r3 = res();
      await rota({ method: "GET", headers: {}, query: { dias: "2" } }, r3);
      t("a leitura sem chave nenhuma: 404", r3.s === 404);
      const r4 = res();
      await rota({ method: "GET", headers: { authorization: "Bearer segredo-longo-de-prova" }, query: { dias: "2" } }, r4);
      t("com a chave certa, as contagens dos dias", r4.s === 200 && r4.corpo.dias.length === 2 && r4.corpo.dias[0].dia === hoje && r4.corpo.dias[0].jogo.primeira_narracao === 1 && r4.corpo.dias[0].prova.abriu === 1);
      t("e os erros por balde", r4.corpo.dias[0].erros.jogo["v9.685 | limite_app | x is not defined"] === 1);
      t("sem cache", r4.cab["cache-control"] === "no-store");
    }
    {
      globalThis.fetch = async () => { throw new Error("redis fora"); };
      const r = res();
      await rota({ method: "POST", headers: { origin: "https://taverna.vercel.app" }, body: '{"e":"abriu"}' }, r);
      t("Redis fora do ar: o evento se perde em silêncio (200)", r.s === 200 && r.corpo.medido === false);
    }
    {
      const r = res();
      await rota({ method: "PUT", headers: {} }, r);
      t("outro método: 405", r.s === 405);
    }
  } finally {
    globalThis.fetch = fetchDeVerdade;
    for (const k of Object.keys(process.env)) if (!(k in guardado)) delete process.env[k];
    Object.assign(process.env, guardado);
  }
}

sec("8. A FIAÇÃO — o mínimo, e sempre sem custar o turno");
{
  const ler = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const app = ler("App.jsx"), main = ler("main.jsx"), cartao = ler("painel-cartao.jsx"), escudo = ler("painel-escudo.jsx"), nav = ler("pulso-no-navegador.js");
  t("a porta abre o pulso e escuta os erros da janela", /escutarErrosDaJanela\(\); pulsoDaCasa\.abrir\(\);/.test(main));
  t("sentou e herói pronto na porta", /pulsoDaCasa\.marcar\("sentou"\)/.test(main) && /pulsoDaCasa\.marcar\("heroi_pronto"\)/.test(main));
  t("o limite da raiz e o do jogo reportam o erro", /pulsoDaCasa\.erro\("limite_raiz", erro\)/.test(main) && /pulsoDaCasa\.erro\("limite_app", erro\)/.test(app));
  t("a primeira narração, o turno, o dado e a luta no App", /pulsoDaCasa\.narrou\(\)/.test(app) && /pulsoDaCasa\.turno\(\)/.test(app) && /pulsoDaCasa\.marcar\("primeiro_dado"\)/.test(app) && /pulsoDaCasa\.marcar\("primeira_luta"\)/.test(app));
  t("o cartão aberto e partilhado", /marcar\("cartao_aberto"\)/.test(cartao) && (cartao.match(/marcar\("cartao_partilhado"\)/g) || []).length === 2);
  /* toda chamada ao pulso, nos arquivos de tela, mora dentro de um try */
  const chamadas = [app, main, cartao].flatMap((s) => s.split("\n").filter((l) => /pulsoDaCasa\.(marcar|erro|turno|narrou|abrir)\(/.test(l)));
  t(`as ${chamadas.length} chamadas de tela estão dentro de try`, chamadas.length >= 10 && chamadas.every((l) => /try \{/.test(l)), chamadas.filter((l) => !/try \{/.test(l)).join(" | "));
  t("nenhum await no caminho do jogo", ![app, main, cartao].some((s) => /await pulsoDaCasa/.test(s)) && !/await /.test(nav));
  t("o envio é keepalive (ou beacon), sem credenciais", /keepalive: true/.test(nav) && /credentials: "omit"/.test(nav) && /sendBeacon/.test(nav));
  t("o escudo liga a chave pela mesma forma das preferências", /<Interruptor rotulo=\{W\.pulso\.rotulo\}/.test(escudo) && /pulsoLigado\(\)/.test(escudo) && /ligarPulso\(/.test(escudo));
  t("a preferência é chave própria, fora do save", PULSO.chaveDaPreferencia.startsWith("taverna_cfg_") && !/taverna_cfg_pulso|taverna_pulso_dia/.test(ler("guardado.js")));
  /* nenhuma dependência nova e nenhum serviço de terceiros */
  t("o envio vai à rota da casa, não a terceiros", PULSO.rota === "/api/pulso" && !/https?:\/\//.test(nav.replace(/\/\*[\s\S]*?\*\//g, "")));
}

console.log(`\npulso: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
