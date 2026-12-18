/* O «RESTAM N» NA RESPOSTA (pacote CT2b, etapa 4, 18/12/2026)

   Hoje a resposta do Narrador não traz o direito, e a tela não pode dizer
   «restam 3 turnos hoje» antes de acabar. Com o árbitro ligado
   (DIREITO_DE_JOGAR=1), a rota escreve o resumo de quem pediu no cabeçalho
   `x-taverna-direito`; com ele desligado, a resposta é BYTE A BYTE a de
   hoje: nenhum cabeçalho novo, o mesmo corpo. Os dois lados, aqui, com o
   handler de verdade de api/narrador.js (nas recusas, que não chamam IA) e
   com `deixarEntrar` + `escreverODireito` no caminho que passa. */
import * as P from "../api/_portao.js";
import * as C from "../api/_conta.js";
import handler from "../api/narrador.js";
import * as R from "../src/a-conta-na-rede.js";
import { readFileSync } from "node:fs";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = JSON.stringify;

const SEGREDO = "s".repeat(40);
const VARS = ["VERCEL_URL", "ORIGENS_EXTRA", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "TETO_GLOBAL_DO_DIA", P.O_ARBITRO.variavel, C.SESSAO.variavel];
const guardado = { ...process.env };
const fetchDeVerdade = globalThis.fetch;
const comAmbiente = async (vars, fn) => {
  for (const k of VARS) delete process.env[k];
  Object.assign(process.env, vars);
  try { return await fn(); } finally {
    for (const k of Object.keys(process.env)) if (!(k in guardado)) delete process.env[k];
    Object.assign(process.env, guardado);
    globalThis.fetch = fetchDeVerdade;
  }
};
const redisDeMentira = () => {
  const mapa = new Map();
  const um = ([op, k]) => {
    if (op === "INCR") { mapa.set(k, (mapa.get(k) || 0) + 1); return { result: mapa.get(k) }; }
    if (op === "DECR") { mapa.set(k, (mapa.get(k) || 0) - 1); return { result: mapa.get(k) }; }
    if (op === "GET") return { result: mapa.has(k) ? String(mapa.get(k)) : null };
    return { result: 1 };
  };
  const fetch = async (url, init) => {
    if (!String(url).includes("redis.de-mentira")) throw new Error("a suíte não fala com a rede: " + url);
    const corpo = JSON.parse(init.body);
    const out = Array.isArray(corpo[0]) ? corpo.map(um) : um(corpo);
    return { ok: true, json: async () => out };
  };
  return { fetch, mapa };
};
const COM_REDIS = { VERCEL_URL: "taverna.vercel.app", KV_REST_API_URL: "https://redis.de-mentira.exemplo", KV_REST_API_TOKEN: "x", TETO_GLOBAL_DO_DIA: "100000" };
const LIGADO = { ...COM_REDIS, [P.O_ARBITRO.variavel]: "1" };
const pedido = (ip, extra) => ({ method: "POST", headers: { origin: "https://taverna.vercel.app", "x-forwarded-for": ip, ...(extra || {}) }, body: { system: "x", messages: [] } });
/* uma resposta de mentira que grava tudo o que a rota escreve */
const resposta = () => {
  const r = { cabecalhos: {}, status: 0, corpo: undefined, bytes: "" };
  r.setHeader = (k, v) => { r.cabecalhos[String(k).toLowerCase()] = v; };
  r.status = (s) => { r.codigo = s; return r; };
  r.json = (c) => { r.corpo = c; r.bytes = J(c); return r; };
  return r;
};

sec("1 · desligado: a recusa de origem, como hoje");
await comAmbiente({ VERCEL_URL: "taverna.vercel.app" }, async () => {
  const res = resposta();
  await handler({ method: "POST", headers: { origin: "https://malandro.example" }, body: {} }, res);
  t("403, o corpo de sempre", res.codigo === 403 && Object.keys(res.corpo).join(",") === "erro,motivo,origem");
  t("nenhum cabeçalho escrito", Object.keys(res.cabecalhos).length === 0);
});

sec("2 · desligado: o teto do endereço, como hoje");
await comAmbiente(COM_REDIS, async () => {
  const r = redisDeMentira();
  globalThis.fetch = r.fetch;
  const hojeUTC = new Date().toISOString().slice(0, 10);
  r.mapa.set(`uso:${hojeUTC}:10.1.1.1`, P.TETO_DIARIO + 3);
  const res = resposta();
  await handler(pedido("10.1.1.1"), res);
  t("429 do teto do endereço, o corpo de sempre", res.codigo === 429 && res.corpo.motivo === "teto_do_endereco" && Object.keys(res.corpo).join(",") === "erro,motivo,origem");
  t("nenhum cabeçalho escrito (nem o do direito)", Object.keys(res.cabecalhos).length === 0);
  /* o caminho que passa: a entrada de hoje não traz resumo, e nada se escreve */
  const ok = await P.deixarEntrar(pedido("10.1.1.2"), { rota: "narrador", fetch: r.fetch });
  const res2 = resposta();
  t("a entrada que passa tem o feitio de hoje (ok, usos, teto)", ok.ok && Object.keys(ok).join(",") === "ok,usos,teto");
  t("escreverODireito não escreve nada", P.escreverODireito(res2, ok) === false && Object.keys(res2.cabecalhos).length === 0);
  /* e o Narrador não vê o resumo nem com sessão no pedido: a chave desligada manda */
  const comSessao = await P.deixarEntrar(pedido("10.1.1.3", { [C.SESSAO.cabecalho]: "qualquer" }), { rota: "narrador", fetch: r.fetch });
  t("com token no pedido e a chave desligada, também nada", Object.keys(comSessao).join(",") === "ok,usos,teto");
});

sec("3 · ligado: o caminho que passa leva o resumo");
await comAmbiente({ ...LIGADO, [C.SESSAO.variavel]: SEGREDO }, async () => {
  const r = redisDeMentira();
  const DIA = Date.UTC(2027, 2, 10, 20, 40);
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA };
  let ultima;
  for (let i = 0; i < 17; i++) ultima = await P.deixarEntrar(pedido("10.2.2.2"), op);
  t("a entrada traz o resumo", ultima.ok && ultima.resumo && ultima.resumo.plano === "visitante");
  t("17 de 21 chamadas: restam 2 turnos de 15, perto", ultima.resumo.restamHoje === 2 && ultima.resumo.tetoHoje === 15 && ultima.resumo.momento === "perto");
  t("e a virada é a do direito (05:00 de Brasília)", ultima.resumo.viraEm === Date.UTC(2027, 2, 11, 8));
  const res = resposta();
  t("escreverODireito escreve o cabeçalho", P.escreverODireito(res, ultima) === true && typeof res.cabecalhos[P.CABECALHO_DO_DIREITO] === "string");
  const valor = res.cabecalhos[P.CABECALHO_DO_DIREITO];
  t("o valor é ASCII (um cabeçalho com acento estoura no Node)", /^[\x20-\x7e]+$/.test(valor));
  t("sem a frase do servidor (a tela monta a sua)", !("frase" in JSON.parse(valor)));
  const lido = R.direitoDaResposta({ get: (k) => (k === R.CABECALHO_DO_DIREITO ? valor : null) });
  t("o cliente lê o mesmo resumo (os nomes batem dos dois lados)", R.CABECALHO_DO_DIREITO === P.CABECALHO_DO_DIREITO && lido && lido.restamHoje === 2 && lido.momento === "perto");
  /* o assinante pela conta: a validade viaja */
  const ASS = { plano: "assinante", validoAte: new Date(DIA + 864e5 * 30).toISOString(), origem: "ensaio" };
  const token = C.selarSessao("conta-ana", DIA + 864e5 * 3, SEGREDO);
  const comConta = await P.deixarEntrar(pedido("10.2.2.9", { [C.SESSAO.cabecalho]: token }), { ...op, direito: { verificador: C.verificadorDeSelo(SEGREDO), leitor: async () => ASS } });
  t("o assinante: 100 turnos, a assinatura até a data do registro", comConta.resumo.plano === "assinante" && comConta.resumo.tetoHoje === 100 && comConta.resumo.assinaturaAte === Date.parse(ASS.validoAte) && comConta.resumo.momento === "livre");
});

sec("4 · ligado: a recusa do direito leva o resumo do fim, e o corpo não muda");
await comAmbiente(LIGADO, async () => {
  const r = redisDeMentira();
  globalThis.fetch = r.fetch;
  for (let i = 0; i < 21; i++) await P.deixarEntrar(pedido("10.3.3.3"), { rota: "narrador" });
  const res = resposta();
  await handler(pedido("10.3.3.3"), res);
  t("429 com o motivo do direito", res.codigo === 429 && res.corpo.motivo === "direito_do_dia");
  t("o corpo tem as mesmas três chaves de sempre", Object.keys(res.corpo).join(",") === "erro,motivo,origem");
  t("o texto ainda começa como o teto de sempre (o jogo em cache o entende)", /^Limite diário alcançado/.test(res.corpo.erro));
  const lido = R.direitoDaResposta({ get: (k) => res.cabecalhos[k] || null });
  t("o cabeçalho diz «acabou», com zero", lido && lido.momento === "acabou" && lido.restamHoje === 0 && lido.tetoHoje === 15);
  t("e o cliente reconhece a recusa pelo campo", R.recusaDoDireito(res.codigo, res.corpo));
  /* a casa cheia, com o árbitro ligado, não é recusa do direito: sem resumo */
  await comAmbiente({ ...LIGADO, TETO_GLOBAL_DO_DIA: "0" }, async () => {
    const r2 = redisDeMentira();
    globalThis.fetch = r2.fetch;
    const res2 = resposta();
    await handler(pedido("10.3.3.4"), res2);
    t("a casa cheia: 429 casa_cheia, sem cabeçalho do direito", res2.corpo.motivo === "casa_cheia" && !(P.CABECALHO_DO_DIREITO in res2.cabecalhos));
  });
});

sec("5 · o lado seguro do cabeçalho");
{
  const res = resposta();
  t("entrada sem resumo: nada", P.escreverODireito(res, { ok: true }) === false && P.escreverODireito(res, null) === false);
  t("res sem setHeader: nada, sem estourar", P.escreverODireito({}, { resumo: { plano: "gratis" } }) === false);
  t("setHeader que lança: nada, sem estourar", P.escreverODireito({ setHeader: () => { throw new Error("x"); } }, { resumo: { plano: "gratis" } }) === false);
  t("resumo com acento não vai (nunca derruba a resposta)", P.escreverODireito(res, { resumo: { plano: "grátis" } }) === false && Object.keys(res.cabecalhos).length === 0);
  t("resumoDaEntrada de lixo: null", P.resumoDaEntrada(null) === null && P.resumoDaEntrada({ medido: false, direito: {} }) === null && P.resumoDaEntrada({ medido: true }) === null);
  const NARR = readFileSync(new URL("../api/narrador.js", import.meta.url), "utf8");
  t("a rota escreve o direito logo depois do portão, antes de qualquer resposta", /deixarEntrar\(req, \{ rota: "narrador" \}\); escreverODireito\(res, p\); if \(!p\.ok\)/.test(NARR));
}

console.log(`\no restam na resposta: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
