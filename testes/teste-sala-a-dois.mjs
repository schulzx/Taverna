/* A SALA A DOIS, PROVADA PELO FIO (SA1 · 17/12/2026)

   `teste-sala` prova o módulo puro (as cadeiras, o turno). Esta prova o que a
   bancada da sala (testes/bancada-da-sala) achou jogando com dois aparelhos, por
   classe, e o sistema que ficou:

   1. A ROTA SURDA — o índice de quem lê era a posição numa lista podada: depois
      do recado 400, `LRANGE 400 -1` devolvia vazio para sempre. Agora o índice é
      o número da sala (`sala:<código>:n`).
   2. QUEM CHEGA NÃO LÊ O PASSADO — o canal novo pergunta pelo fim (`desde:"fim"`)
      e nada sai dele antes de o fim ser marcado.
   3. O MUNDO UMA VEZ POR PERGUNTA — n ponteiros atrasados, um download.
   4. A ESPIA QUE SOSSEGA — 2 s quando algo acontece, até 6 s quieta, 15 s com a
      aba escondida.
   5. A CONTA DA SALA É OUTRA — a espia não gasta o teto do Narrador.
   6. QUEM EU SOU DEPOIS DE RECARREGAR — o id da aba, a cadeira do aparelho, a
      sala viva.
   7. A COSTURA NO APP — o convidado não grava o mundo do outro no disco; quem
      chega a meio recebe o mundo; a aba recarregada volta à mesa.

   Tudo em Node, sem rede: a rota de verdade (`api/sala.js`) roda contra o Redis
   de mentira da bancada, com `fetch` trocado por um que não sai do processo. */
import { readFileSync } from "node:fs";

let bom = 0, mau = 0;
const t = (nome, ok, extra = "") => {
  if (ok) bom++;
  else { mau++; console.log("  XX  " + nome + (extra ? ` — ${extra}` : "")); }
};
const sec = (s) => console.log(`\n${s}`);

const { oRedisEmMemoria } = await import("./bancada-da-sala/redis.mjs");
const T = await import("../src/transporte.js");
const P = await import("../api/_portao.js");

/* o Redis de mentira atrás de um `fetch` que não sai do processo */
const R = oRedisEmMemoria();
const fetchDoRedis = async (url, op) => {
  const corpo = JSON.parse(op.body);
  const out = /\/pipeline$/.test(url) ? corpo.map((c) => ({ result: R.rodar(c) })) : { result: R.rodar(corpo) };
  R.conta.idas++;
  return { ok: true, status: 200, text: async () => JSON.stringify(out), json: async () => out };
};
process.env.KV_REST_API_URL = "http://redis.de.mentira";
process.env.KV_REST_API_TOKEN = "prova";
delete process.env.VERCEL_URL; delete process.env.ORIGENS_EXTRA;
globalThis.fetch = fetchDoRedis;
const { default: rota } = await import("../api/sala.js");
const chamar = async (body, ip = "10.1.1.1") => {
  let status = 0, json = null;
  const res = { status(n) { status = n; return res; }, json(o) { json = o; return res; } };
  await rota({ method: "POST", headers: { "x-forwarded-for": ip }, body }, res);
  return { status, ...json };
};

sec("0. duas mesas, o mesmo código: o código é um endereço, não um sorteio do jogo");
{
  const S = await import("../src/sala.js");
  const { semearACasa, SEMENTE_DA_CASA } = await import("../src/semente.js");
  /* cada volta é uma página recém-aberta: a sorte da casa volta à semente fixa */
  const cods = [];
  for (let i = 0; i < 200; i++) { semearACasa(null); cods.push(S.criarSala({ anfitriao: "p" + i }).codigo); }
  t("200 páginas novas, 200 códigos diferentes (o defeito: o mesmo código em todas)", new Set(cods).size === 200, new Set(cods).size + "/200");
  t("e todos válidos", cods.every(S.codigoValido));
  { const { sorteDaCasa } = await import("../src/semente.js"); semearACasa("y"); const a = sorteDaCasa(); semearACasa("y"); S.criarSala({ anfitriao: "pz" }); const b = sorteDaCasa();
    t("criar a sala não gasta a sorte da casa (o mundo que vem depois é o mesmo)", a === b && typeof SEMENTE_DA_CASA === "string"); }
  t("quem passa a sorte continua a mandar nela (a semente segue valendo)", S.criarSala({ anfitriao: "pa", rnd: () => 0 }).codigo === "AAAAAA");
  const r = S.sorteDoEndereco();
  t("a sorte do endereço é um número em [0,1)", r >= 0 && r < 1);
}

sec("1. a rota surda: o índice é da sala, não da lista podada");
{
  const S = "SURDA1";
  for (let i = 0; i < 450; i++) await chamar({ acao: "publicar", sala: S, recado: { tipo: "acao", de: "p1", i } });
  t("a lista guarda só a cauda (400)", R.kv.get(`sala:${S}:fila`).length === 400);
  const a = await chamar({ acao: "ler", sala: S, desde: 398 });
  t("quem leu até 398 recebe os 52 que faltam, e não 2", a.recados.length === 52 && a.total === 450, `${a.recados.length}/${a.total}`);
  t("e o primeiro que recebe é o 399.º", a.recados[0] && a.recados[0].i === 398);
  await chamar({ acao: "publicar", sala: S, recado: { tipo: "acao", de: "p1", i: 450 } });
  const b = await chamar({ acao: "ler", sala: S, desde: 450 });
  t("depois do recado 450 a sala ainda ouve (o defeito: vazio para sempre)", b.recados.length === 1 && b.recados[0].i === 450 && b.total === 451);
  const c = await chamar({ acao: "ler", sala: S, desde: 451 });
  t("em dia, a pergunta volta vazia", c.recados.length === 0 && c.total === 451);
  const d = await chamar({ acao: "ler", sala: S, desde: 0 });
  t("quem ficou muito para trás recebe a cauda inteira, não mais do que ela", d.recados.length === 400 && d.recados[0].i === 51);
  const e = await chamar({ acao: "ler", sala: S, desde: 9999 });
  t("quem leu além do que existe (sala refeita) recomeça do número de agora", e.recados.length === 0 && e.total === 451);
  const f = await chamar({ acao: "ler", sala: S, desde: "lixo" });
  t("desde torto vale zero (cauda), sem quebrar", f.status === 200 && f.recados.length === 400);
  await chamar({ acao: "fechar", sala: S });
  t("fechar apaga as três chaves", !R.kv.has(`sala:${S}:fila`) && !R.kv.has(`sala:${S}:mundo`) && !R.kv.has(`sala:${S}:n`));
}

sec("2. quem chega não lê o passado");
{
  const S = "CHEGA2";
  for (let i = 0; i < 7; i++) await chamar({ acao: "publicar", sala: S, recado: { tipo: "sala", de: "pA", i } });
  const a = await chamar({ acao: "ler", sala: S, desde: "fim" });
  t("«fim» devolve o número e nenhum recado", a.recados.length === 0 && a.total === 7);
  await chamar({ acao: "publicar", sala: S, recado: { tipo: "sala", de: "pA", i: 7 } });
  const b = await chamar({ acao: "ler", sala: S, desde: a.total });
  t("e a partir dele, só o que veio depois", b.recados.length === 1 && b.recados[0].i === 7);
  const c = await chamar({ acao: "ler", sala: "NOVA22", desde: "fim" });
  t("numa sala que ainda não tem nada, o fim é zero", c.recados.length === 0 && c.total === 0);
  const pub = await chamar({ acao: "publicar", sala: S, recado: { tipo: "sala", de: "pA" } });
  t("publicar devolve o número absoluto do recado", pub.total === 9);
}

sec("3. o mundo viaja uma vez por pergunta");
{
  const ponteiro = (v) => ({ tipo: "estado", de: "pA", __mundo: true, v });
  const l = [{ tipo: "sala", de: "pA" }, ponteiro(1), { tipo: "acao", de: "pB" }, ponteiro(2), ponteiro(3), { tipo: "saiu", de: "pB" }];
  const s = T.soOUltimoMundo(l);
  t("dos três ponteiros, fica o último", s.filter((r) => r.__mundo).length === 1 && s.find((r) => r.__mundo).v === 3);
  t("os outros recados ficam, na ordem", s.map((r) => r.tipo).join(",") === "sala,acao,estado,saiu");
  t("sem ponteiro, nada muda", T.soOUltimoMundo([{ tipo: "a" }, { tipo: "b" }]).length === 2);
  t("lixo vira lista vazia", Array.isArray(T.soOUltimoMundo(null)) && T.soOUltimoMundo(undefined).length === 0);
  t("um ponteiro só continua", T.soOUltimoMundo([ponteiro(9)]).length === 1);
  t("buracos na lista não quebram", T.soOUltimoMundo([null, ponteiro(1), undefined]).filter(Boolean).length === 1);
}

sec("4. a espia que sossega");
{
  const E = T.A_ESPIA;
  t("a tabela: base 2 s, quieta 6 s, escondida 15 s", E.base === 2000 && E.quieta === 6000 && E.escondida === 15000 && E.base === T.INTERVALO_DA_ESPIA);
  let e = E.base; const seq = [];
  for (let i = 0; i < 6; i++) { e = T.aProximaEspera(e, {}); seq.push(e); }
  t("sem nada, alarga a cada pergunta vazia", seq[0] === 3000 && seq[1] === 4500 && seq[2] === 6000, seq.join(","));
  t("e para na quieta", seq.every((x) => x <= E.quieta) && seq[5] === E.quieta);
  t("chegou recado: volta à base", T.aProximaEspera(6000, { chegou: true }) === E.base);
  t("aba escondida: espera a escondida", T.aProximaEspera(2000, { escondida: true }) === E.escondida);
  t("escondida E chegou recado: base (a mesa está a mexer)", T.aProximaEspera(15000, { chegou: true, escondida: true }) === E.base);
  t("falha: recua como antes, até o teto da falha", T.aProximaEspera(2000, { falhou: true }) === 3600 && T.aProximaEspera(14000, { falhou: true }) === T.ESPERA_MAXIMA);
  t("espera torta vale a base", T.aProximaEspera("x", null) === 3000 && T.aProximaEspera(-5, {}) === 3000);
  /* o custo, em número: a mesa quieta pergunta 10 vezes por minuto, e não 30 */
  t("quieta, 10 perguntas por minuto por aparelho (eram 30)", Math.round(60000 / E.quieta) === 10 && Math.round(60000 / T.INTERVALO_DA_ESPIA) === 30);
}

sec("5. a conta da sala é outra: a espia não gasta o teto do Narrador");
{
  const DIA = Date.UTC(2026, 11, 17, 12);
  const R2 = oRedisEmMemoria();
  const f2 = async (url, op) => { const c = JSON.parse(op.body); const out = /\/pipeline$/.test(url) ? c.map((x) => ({ result: R2.rodar(x) })) : { result: R2.rodar(c) }; return { ok: true, json: async () => out }; };
  const de = (ip) => ({ headers: { "x-forwarded-for": ip } });
  for (let i = 0; i < P.TETO_DIARIO + 50; i++) await P.deixarEntrar(de("192.0.2.7"), { rota: "sala", fetch: f2, agora: DIA });
  const narr = await P.deixarEntrar(de("192.0.2.7"), { rota: "narrador", fetch: f2, agora: DIA });
  t(`depois de ${P.TETO_DIARIO + 50} espiadas, o Narrador do mesmo endereço ainda responde`, narr.ok && narr.usos === 1, JSON.stringify(narr));
  t("a sala conta na chave dela", Number(R2.kv.get("uso-sala:2026-12-17:192.0.2.7")) === P.TETO_DIARIO + 50 && Number(R2.kv.get("uso:2026-12-17:192.0.2.7")) === 1);
  t("o teto da sala tem linha na tabela, e é maior que o do Narrador", P.CONTAS_DO_ENDERECO.sala.teto > P.TETO_DIARIO && P.CONTAS_DO_ENDERECO.sala.prefixo === "uso-sala");
  /* e continua a ser um teto: o laço que passa dele é barrado */
  R2.kv.set("uso-sala:2026-12-17:192.0.2.8", String(P.CONTAS_DO_ENDERECO.sala.teto));
  const barrado = await P.deixarEntrar(de("192.0.2.8"), { rota: "sala", fetch: f2, agora: DIA });
  t("o laço que passa do teto da sala é barrado", !barrado.ok && barrado.status === 429);
  t("a sala continua fora do orçamento do dia: das ${P.TETO_DIARIO + 51} chamadas, o dia contou só a do Narrador", P.ROTAS_QUE_GASTAM_IA.sala === false && Number(R2.kv.get("uso-do-dia:2026-12-17")) === 1, "o dia contou " + R2.kv.get("uso-do-dia:2026-12-17") + " (só a do Narrador)");
  /* um dia de mesa cabe: 20 h de espia quieta (10/min) por endereço */
  t("vinte horas de mesa quieta cabem no teto da sala", 20 * 60 * Math.round(60000 / T.A_ESPIA.quieta) <= P.CONTAS_DO_ENDERECO.sala.teto);
}

sec("6. quem eu sou depois de recarregar");
{
  const guarda = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
  const aba = guarda();
  const id1 = T.idDaAba(aba);
  t("a aba ganha um id", /^p[a-z0-9]+$/.test(id1));
  t("e é o mesmo depois de «recarregar»", T.idDaAba(aba) === id1 && T.idDaAba(aba) === id1);
  t("outra aba, outro id", T.idDaAba(guarda()) !== id1);
  t("sem armazém (modo privado), um id assim mesmo", /^p[a-z0-9]+$/.test(T.idDaAba(null)));
  const quebrado = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
  t("armazém que estoura não derruba", /^p[a-z0-9]+$/.test(T.idDaAba(quebrado)));
  const torto = guarda(); torto.setItem(T.LEMBRANCAS_DA_MESA.eu, "<script>");
  t("id torto no armazém é trocado por um bom", T.idDaAba(torto) !== "<script>");

  const aparelho = guarda();
  t("a primeira vez na sala, a cadeira é a do id de agora", T.cadeiraNaSala(aparelho, "ABCDEF", "paaaaaa1") === "paaaaaa1");
  t("voltar à mesma sala com outra aba senta na cadeira de antes", T.cadeiraNaSala(aparelho, "ABCDEF", "pbbbbbb2") === "paaaaaa1");
  t("outra sala, outra cadeira", T.cadeiraNaSala(aparelho, "GHJKLM", "pbbbbbb2") === "pbbbbbb2");
  T.esquecerACadeira(aparelho, "ABCDEF");
  t("quem saiu de propósito esquece a cadeira", T.cadeiraNaSala(aparelho, "ABCDEF", "pccccc3") === "pccccc3");

  const s = guarda();
  t("nada lembrado é null", T.salaLembrada(s) === null);
  T.lembrarDaSala(s, { codigo: "ABCDEF", anfitriao: false, sala: { segredo: 1 } });
  const v = T.salaLembrada(s);
  t("o convidado lembra o código, e não a sala (quem a tem é o anfitrião)", v && v.codigo === "ABCDEF" && v.anfitriao === false && v.sala === null);
  T.lembrarDaSala(s, { codigo: "ABCDEF", anfitriao: true, sala: { codigo: "ABCDEF", lugares: [] } });
  t("o anfitrião lembra a sala inteira", T.salaLembrada(s).sala.codigo === "ABCDEF" && T.salaLembrada(s).anfitriao === true);
  T.lembrarDaSala(s, null);
  t("sala nula esquece", T.salaLembrada(s) === null);
  s.setItem(T.LEMBRANCAS_DA_MESA.viva, "{lixo");
  t("lembrança corrompida é null", T.salaLembrada(s) === null);
  s.setItem(T.LEMBRANCAS_DA_MESA.viva, JSON.stringify({ codigo: 7 }));
  t("lembrança sem código de texto é null", T.salaLembrada(s) === null);
}

sec("7. a costura no App (a fiação, lida no código)");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o id da aba sai de idDaAba (sessionStorage)", /euRef\.current = idDaAba\(window\.sessionStorage\)/.test(APP));
  /* SA1: a guarda saiu de dentro de `gravar` para a linha de `gravou` — teste-estado lê `gravar`
     como âncora de `saveDoEstado`, e as duas provas têm de valer juntas */
  t("o convidado não grava o mundo do outro no disco", /const convidadoDaSala = !!\(salaRef\.current && !souAnfitriaoRef\.current\);/.test(APP) && /let gravou = convidadoDaSala \|\| gravar\(historicoEnxuto\(250\)\);/.test(APP));
  t("quem bate à porta com o jogo andando recebe o mundo", /if \(faseRef\.current === "jogo"\) republicarOMundo\(\);/.test(APP));
  t("o mundo republicado tira os mesmos campos locais que o salvar", /const \{ versao: _v, elenco: _e, lei: _l, memoria: _m, factos: _f, \.\.\.paraSala \} = d;/.test(APP) && /const \{ versao: _versaoLocal, elenco: _elencoLocal, lei: _leiLocal, memoria: _memoriaLocal, factos: _factosLocal, \.\.\.paraSala \} = dados;/.test(APP));
  t("o convidado volta à mesma cadeira do aparelho", /euRef\.current = cadeiraNaSala\(window\.localStorage, cod, euRef\.current\)/.test(APP));
  /* SA1: o retorno ao save mora num ajudante — teste-nome-da-campanha lê o corpo de `largarASala` em 400 caracteres */
  t("quem sai devolve a memória ao save do aparelho", /if \(eraConvidado\) voltarAoSaveDoAparelho\(cod\);/.test(APP) && /const voltarAoSaveDoAparelho = \(cod\) => \{[\s\S]{0,200}esquecerACadeira[\s\S]{0,300}saveRef\.current = sv; setTemSave\(sv\);/.test(APP));
  t("a aba recarregada retoma a sala lembrada", /viva = salaLembrada\(window\.sessionStorage\)/.test(APP) && /if \(!viva\.anfitriao\) \{ entrarNaSalaPeloCodigo\(viva\.codigo\); return; \}/.test(APP));
  t("o anfitrião só volta ao jogo se o save é desta mesa", /g\.deJogador && g\.dono === outro\.id/.test(APP));
  t("a sala viva é lembrada em todo setSala", /lembrarDaSala\(window\.sessionStorage, nova && nova\.codigo \?/.test(APP));
  const T2 = readFileSync(new URL("../src/transporte.js", import.meta.url), "utf8");
  t("o canal pergunta pelo fim antes de tudo", /desde: desde == null \? "fim" : desde/.test(T2));
  t("e nada sai antes de o fim ser marcado", /pronto\.then\(\(\) => pedir\(corpo\)\)/.test(T2));
  /* SA1 (eco): a linha ganhou o filtro do próprio eco antes da escolha do último
     mundo; a asserção segue a provar que a espia passa pelos dois, nesta ordem */
  t("a espia lê só o último mundo, sem o próprio eco", /const recados = soOUltimoMundo\(semOMeuEco\(d\.recados, jaVi\)\);/.test(T2));
  t("o canal da rede recebe do canal o carimbo do que já viu", /canalDaRede\(cod, entregar, \(id\) => !!id && visto\.has\(id\)\)/.test(T2));
}

sec("8 · o eco do mundo não se baixa");
{
  const viu = new Set(["meu1", "meu2"]);
  const jaVi = (id) => viu.has(id);
  const fila = [{ __id: "meu1", __mundo: true }, { __id: "outro", __mundo: true }, { __id: "meu2", __mundo: true }, { __id: "meu3", tipo: "acao" }];
  const r = T.soOUltimoMundo(T.semOMeuEco(fila, jaVi));
  t("o meu eco por último não esconde o mundo do outro", r.some((x) => x.__id === "outro"), JSON.stringify(r.map((x) => x.__id)));
  t("nenhum ponteiro meu vira download", !r.some((x) => x.__mundo && viu.has(x.__id)));
  t("recado leve passa (o carimbo de entregar cuida dele)", r.some((x) => x.__id === "meu3"));
  t("só o meu eco: nada a baixar", T.soOUltimoMundo(T.semOMeuEco([{ __id: "meu1", __mundo: true }], jaVi)).length === 0);
  t("sem quem diga o que já vi, nada se filtra", T.semOMeuEco(fila).length === fila.length);
  t("fila nula é fila vazia", Array.isArray(T.semOMeuEco(null, jaVi)) && T.semOMeuEco(null, jaVi).length === 0);
}

console.log(`\nsala a dois (SA1): ${bom} passaram, ${mau} falharam`);
process.exit(mau ? 1 : 0);
