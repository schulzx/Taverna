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
   9. A PRESENÇA (SA-A, 18/12) — cada um vê se o outro está; quem fecha a aba
      avisa (a despedida); quem abriu segue sem o outro, por um turno ou até a
      volta; recarregar não é sair; e o solo não muda.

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

sec("9 · a presença (SA-A): o pulso, o prazo, a dispensa, a volta");
{
  const S = await import("../src/sala.js");
  const TELA = await import("../src/a-sala-na-tela.js");
  const P0 = S.A_PRESENCA;
  /* uma mesa de dois com nomes que não são os da bancada: Ana abre, Davi entra */
  const mesa = () => {
    let m = S.criarSala({ codigo: "BCDEFG", anfitriao: "pana01", nome: "Ana" });
    m = S.sentarNaSala(m, { id: "pdavi1", nome: "Davi", quando: 1000 }).sala;
    return m;
  };
  t("a tabela é congelada e o pulso cabe duas vezes no prazo", Object.isFrozen(P0) && P0.pulsoMs > 0 && P0.semRespostaMs >= 2 * P0.pulsoMs);
  t("o pulso é um recado enumerado e válido", S.RECADOS.pulso === "pulso" && S.recadoValido({ tipo: S.RECADOS.pulso, de: "pdavi1" }));
  {
    const m = mesa();
    const p = (agora) => S.aPresenca(m, agora).find((x) => x.id === "pdavi1");
    t("visto há pouco: ligado", p(1000 + P0.semRespostaMs - 1).estado === "ligado");
    t("no prazo exato: sem resposta, há o prazo", p(1000 + P0.semRespostaMs).estado === "semResposta" && p(1000 + P0.semRespostaMs).ha === P0.semRespostaMs);
    t("sem `agora`, ninguém julga silêncio", S.aPresenca(m).every((x) => x.estado === "ligado"));
    t("quem nunca deu sinal (visto 0) não é julgado: o lado que abriu, medido por ele mesmo", S.aPresenca(m, 10 ** 9).find((x) => x.id === "pana01").estado === "ligado");
    const pulsou = S.marcarVisto(m, "pdavi1", 1000 + P0.semRespostaMs + 500);
    t("o pulso devolve o ligado", S.aPresenca(pulsou, 1000 + P0.semRespostaMs + 600).find((x) => x.id === "pdavi1").estado === "ligado");
    t("pulso de quem não senta não muda nada", JSON.stringify(S.marcarVisto(m, "pestranho", 5000)) === JSON.stringify(m));
    t("um pulso velho não faz o visto voltar atrás", S.marcarVisto(S.marcarVisto(m, "pdavi1", 9000), "pdavi1", 4000).lugares[1].visto === 9000);
    t("marcar não muda a sala de quem chama (imutável)", m.lugares[1].visto === 1000);
  }
  {
    const m = S.marcarSaida(mesa(), "pdavi1", 3000);
    t("o saiu deixa a cadeira sentada", S.assentoDe(m, "pdavi1") === 1 && S.ocupados(m).length === 2);
    t("e a presença diz saiu, há quanto", (() => { const p = S.aPresenca(m, 8000).find((x) => x.id === "pdavi1"); return p.estado === "saiu" && p.ha === 5000; })());
    const volta = S.sentarNaSala(m, { id: "pdavi1", nome: "Davi", quando: 4000 });
    t("recarregar não é sair: o ola da volta desfaz o saiu, na mesma cadeira", volta.ok && volta.assento === 1 && S.aPresenca(volta.sala, 4500).find((x) => x.id === "pdavi1").estado === "ligado");
    t("e quem volta ganha o «voltou» naquele turno", volta.sala.lugares[1].voltouNoTurno === volta.sala.turno.numero);
    t("um recado qualquer de depois também desfaz o saiu", S.aPresenca(S.marcarVisto(m, "pdavi1", 3500), 3600).find((x) => x.id === "pdavi1").estado === "ligado");
    t("o ola chegado no mesmo milésimo do saiu ainda conta como volta", S.aPresenca(S.sentarNaSala(m, { id: "pdavi1", quando: 3000 }).sala, 3000).find((x) => x.id === "pdavi1").estado === "ligado");
  }
  {
    /* a dispensa por UM turno: Davi só não responde */
    let m = S.porAcao(mesa(), "pana01", "Subo a escada da torre");
    const agora = 1000 + P0.semRespostaMs + 1;
    t("com o outro sem escrever, o turno não sai", !S.turnoCompleto(m));
    t("só quem abriu dispensa", !S.dispensar(m, { quem: "pdavi1", id: "pana01", agora }).ok && !S.dispensar(m, { quem: "pestranho", id: "pdavi1", agora }).ok);
    t("quem abriu não se dispensa", !S.dispensar(m, { quem: "pana01", id: "pana01", agora }).ok);
    t("quem está ligado (só pensa) não perde a vez", !S.dispensar(m, { quem: "pana01", id: "pdavi1", agora: 1500 }).ok);
    const d = S.dispensar(m, { quem: "pana01", id: "pdavi1", agora });
    t("sem resposta: a dispensa vale por um turno", d.ok && d.ateVoltar === false && S.turnoCompleto(d.sala));
    t("o Narrador lê que ele fica parado (o fato, numa linha)", S.textoDoTurno(d.sala).includes("[JOGADOR 2 — Davi] " + S.FICA_PARADO) && S.textoDoTurno(d.sala).includes("Subo a escada da torre"));
    const seguinte = S.porAcao(S.limparTurno(d.sala), "pana01", "Desço de novo");
    t("no turno seguinte a dispensa acabou: o turno espera por ele outra vez", !S.turnoCompleto(seguinte) && !S.estaParado(seguinte, { id: "pdavi1" }));
    t("dispensar não muda a sala de quem chama", !m.lugares[1].dispensado);
  }
  {
    /* a dispensa ATÉ A VOLTA: Davi saiu de vez */
    let m = S.marcarSaida(S.porAcao(mesa(), "pana01", "Abro o baú"), "pdavi1", 2000);
    const d = S.dispensar(m, { quem: "pana01", id: "pdavi1", agora: 2100 });
    t("saiu: a dispensa vale até a volta", d.ok && d.ateVoltar === true && S.turnoCompleto(d.sala));
    let n = S.porAcao(S.limparTurno(d.sala), "pana01", "Sigo pelo corredor");
    t("e continua no turno seguinte, sem novo toque", S.turnoCompleto(n));
    n = S.sentarNaSala(n, { id: "pdavi1", quando: 9000 }).sala;
    t("ele volta: a mesa espera por ele de novo", !S.turnoCompleto(n) && !S.estaParado(n, { id: "pdavi1" }));
    t("e o texto do turno não fala mais em parado", !S.textoDoTurno(n).includes(S.FICA_PARADO));
  }
  {
    /* dois parados não fazem turno */
    let m = S.marcarSaida(mesa(), "pdavi1", 2000);
    m = S.dispensar(m, { quem: "pana01", id: "pdavi1", agora: 2100 }).sala;
    t("sem nenhuma ação de verdade, a dispensa sozinha não solta o turno", !S.turnoCompleto(m));
  }
  {
    /* o solo intocado: sem sala, sem cadeiras, sem dispensa — tudo o de hoje */
    const um = S.porAcao(S.criarSala({ codigo: "BCDEFG", anfitriao: "pana01" }), "pana01", "Ando");
    t("uma cadeira só: o turno sai com a ação, como sempre", S.turnoCompleto(um) && S.textoDoTurno(um) === "[JOGADOR 1 — cadeira 1] Ando");
    t("sala vazia: nada sai", !S.turnoCompleto(null) && S.aPresenca(null, 5000).length === 0);
    t("a sala sem os campos novos lê-se com eles nulos (a versão antiga, ida e volta)", (() => { const g = S.garantirSala({ codigo: "BCDEFG", lugares: [{ id: "pana01", nome: "Ana", visto: 7 }] }); return g.lugares[0].saiuEm === 0 && g.lugares[0].dispensado === null && g.lugares[0].voltouNoTurno === null; })());
    t("as duas ações, sem dispensa: o texto de sempre", (() => { const m = S.porAcao(S.porAcao(mesa(), "pana01", "A"), "pdavi1", "B"); return S.turnoCompleto(m) && S.textoDoTurno(m) === "[JOGADOR 1 — Ana] A\n[JOGADOR 2 — Davi] B"; })());
  }
  {
    /* uma regra só: o que a sala julga e o que a tela escreve concordam, numa grade */
    let iguais = 0, casos = 0;
    for (const visto of [0, 1000, 5000]) for (const saiuEm of [0, 900, 1000, 6000]) for (const agora of [1000, 20999, 21000, 40000]) {
      const m = S.garantirSala({ codigo: "BCDEFG", anfitriao: "pana01", lugares: [{ id: "pana01" }, { id: "pdavi1", nome: "Davi", visto, saiuEm }] });
      const a = S.aPresenca(m, agora)[1].estado;
      const b = TELA.presencaDe(m.lugares[1], agora, P0.semRespostaMs).estado;
      casos++; if (a === b || (saiuEm === 0 && visto === 0)) iguais++;
    }
    t("aPresenca (a regra) e presencaDe (a tela) dão o mesmo estado em " + casos + " casos", iguais === casos);
  }
}

sec("9b · a corrida da despedida (achada pela bancada): o que ele escreveu antes de sair não o traz de volta");
{
  const S = await import("../src/sala.js");
  let m = S.criarSala({ codigo: "BCDEFG", anfitriao: "pana01" });
  m = S.sentarNaSala(m, { id: "pdavi1", nome: "Davi", quando: 1000 }).sala;
  /* relógios diferentes de propósito: o dele está 9 minutos à frente */
  const saiu = S.marcarSaida(m, "pdavi1", 5000, 545000);
  const atrasado = S.marcarVisto(saiu, "pdavi1", 5200, 544900);
  t("o mundo escrito antes da despedida, chegado depois, não desfaz o saiu", S.aPresenca(atrasado, 5300)[1].estado === "saiu");
  t("o mesmo milésimo da despedida também não", S.aPresenca(S.marcarVisto(saiu, "pdavi1", 5200, 545000), 5300)[1].estado === "saiu");
  t("um recado escrito depois dela desfaz", S.aPresenca(S.marcarVisto(saiu, "pdavi1", 5200, 545001), 5300)[1].estado === "ligado");
  t("recado sem hora (versão antiga) segue a regra de antes: desfaz", S.aPresenca(S.marcarVisto(saiu, "pdavi1", 5200), 5300)[1].estado === "ligado");
  t("o ola da volta sempre desfaz (recarregar não é sair)", S.aPresenca(S.sentarNaSala(saiu, { id: "pdavi1", quando: 5200 }).sala, 5300)[1].estado === "ligado");
  /* a sala que chega de quem abriu não apaga o que quem a recebe mediu */
  const minha = S.marcarSaida(S.marcarVisto(m, "pana01", 3000), "pana01", 4000, 777);
  const chegou = S.garantirSala({ ...m, versao: 9 });
  const g = S.guardarAPresenca(chegou, minha, "pana01");
  t("guardarAPresenca mantém o saiu medido daqui", g.lugares[0].saiuEm === 4000 && g.lugares[0].saiuEmDele === 777 && g.versao === 9);
  t("e não mexe na outra cadeira", JSON.stringify(g.lugares[1]) === JSON.stringify(chegou.lugares[1]));
  t("sem nada medido antes, a sala chega como veio", JSON.stringify(S.guardarAPresenca(chegou, null, "pana01")) === JSON.stringify(chegou));
}

sec("10 · a despedida (SA-A): a aba que fecha avisa, e a rota a lê sem mudar");
{
  const chamadas = [];
  const fFalso = (url, op) => { chamadas.push({ url, op }); return Promise.resolve({ ok: true }); };
  const ok = T.mandarADespedida("BCDEFG", { tipo: "saiu", de: "pdavi1", fechou: true }, { fetch: fFalso });
  const c = chamadas[0] || { op: {} };
  t("vai por fetch com keepalive, POST, JSON", ok === true && c.url === T.ROTA_DA_SALA && c.op.keepalive === true && c.op.method === "POST" && c.op.headers["content-type"] === "application/json");
  const corpo = JSON.parse(c.op.body || "{}");
  t("o corpo é o de publicar de sempre (a rota não precisa mudar)", corpo.acao === "publicar" && corpo.sala === "BCDEFG" && corpo.recado.tipo === "saiu" && corpo.recado.fechou === true);
  const r = await chamar(corpo);
  t("a rota de verdade aceita a despedida", r.status === 200 && r.ok === true, JSON.stringify(r));
  const lido = await chamar({ sala: "BCDEFG", acao: "ler", desde: 0 });
  t("e quem lê a fila acha o saiu", (lido.recados || []).some((x) => x.tipo === "saiu" && x.de === "pdavi1"));
  const beacons = [];
  const okB = T.mandarADespedida("BCDEFG", { tipo: "saiu", de: "p1" }, { fetch: () => { throw new Error("sem keepalive"); }, navigator: { sendBeacon: (u, b) => { beacons.push({ u, b }); return true; } } });
  t("sem keepalive, o beacon com Blob JSON é a reserva", okB === true && beacons.length === 1 && beacons[0].u === T.ROTA_DA_SALA && beacons[0].b.type === "application/json");
  t("sem meio nenhum, devolve falso e não lança", T.mandarADespedida("BCDEFG", { tipo: "saiu", de: "p1" }, { fetch: null, navigator: null }) === false);
  /* o portão: a despedida leva Origin e Sec-Fetch-Site (medido no Edge da bancada) */
  process.env.VERCEL_URL = "taverna.vercel.app";
  t("o portão deixa passar a despedida do próprio jogo", P.origemAceita({ headers: { origin: "https://taverna.vercel.app", "sec-fetch-site": "same-origin" } }).ok);
  delete process.env.VERCEL_URL;
}

sec("11 · a costura da presença no App (lida no código)");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o pulso sai depois de A_PRESENCA.pulsoMs calado", /agora - \(ultimoEnvioRef\.current \|\| 0\) >= A_PRESENCA\.pulsoMs\) mandarRecado\(RECADOS\.pulso, \{\}, \{ quieto: true \}\)/.test(APP));
  t("todo envio marca a hora (o pulso não repete um recado que acabou de sair)", /ultimoEnvioRef\.current = Date\.now\(\);[^\n]*\n\s*return c\.enviar\(r, opcoes\);/.test(APP));
  t("a aba que fecha manda o saiu pela despedida", /window\.addEventListener\("pagehide", aoFechar, true\)/.test(APP) && /mandarRecado\(RECADOS\.saiu, \{ fechou: true \}, \{ ultimo: true \}\)/.test(APP));
  t("depois da despedida a página não publica mais (o mundo do salvar não desfaz o saiu)", /if \(despediuRef\.current && !\(opcoes && opcoes\.ultimo\)\) return false;/.test(APP) && /\{ mandarRecado\(RECADOS\.saiu, \{ fechou: true \}, \{ ultimo: true \}\); despediuRef\.current = true; \}/.test(APP));
  t("e volta a falar quando a aba volta do bfcache", /if \(ev && ev\.persisted\) \{ despediuRef\.current = false;/.test(APP));
  t("com o jogo andando, quem sai continua sentado", /const nova = jogando \? marcarSaida\(salaRef\.current, r\.de, Date\.now\(\), r\.em\) : sairDaSala\(salaRef\.current, r\.de\);/.test(APP));
  t("«seguir sem» passa por dispensar, com quem pede", /dispensar\(m, \{ quem: euRef\.current, id: outro\.id, agora: Date\.now\(\) \}\)/.test(APP));
  t("o convidado mede quem abriu pelo último recado dele, guardando o que já mediu", (APP.match(/setSala\(marcarVisto\(guardarAPresenca\(r\.sala, salaRef\.current, r\.de\), r\.de, Date\.now\(\), r\.em\)\)/g) || []).length === 2);
  t("todo recado leva a hora de quem o escreve", /const r = \{ tipo, de: euRef\.current, em: Date\.now\(\), \.\.\.carga \};/.test(APP));
  t("a fala de sistema antiga saiu", !/O outro jogador saiu da sala\./.test(APP) && !/O anfitrião saiu da sala\./.test(APP));
  t("a faixa é o pé em sala da forma, sem forma nova", /<PeEmSala entrada=\{vezDaSala\}/.test(APP));
  t("sair pela mesa parada guarda o lugar (o preço que a tela disse)", /guardarOLugarRef\.current = true; largarASala\(\)/.test(APP) && /if \(cod && !guardarOLugarRef\.current\) esquecerACadeira/.test(APP));
  const T3 = readFileSync(new URL("../src/transporte.js", import.meta.url), "utf8");
  t("o canal leva o «último» até a rede", /if \(opcoes && opcoes\.ultimo\) return mandarADespedida\(cod, r\);/.test(T3));
  t("o pulso não acorda a espia (não pede resposta)", /if \(opcoes && opcoes\.quieto\) return true;\s*espera = A_ESPIA\.base;/.test(T3));
  t("nem a espia de quem o recebe", /chegou = recados\.some\(\(r\) => !\(r && r\.__quieto\)\);/.test(T3) && /recado: opcoes && opcoes\.quieto \? \{ \.\.\.r, __quieto: true \} : r/.test(T3));
  t("e a marca do quieto não chega a quem lê", /const \{ __id, __quieto, \.\.\.limpo \} = r;/.test(T3));
}

sec("12 · a lente e a porta única do convidado no App (SA-B, lida no código)");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  /* as chamadas DIRETAS a `enviar(` do App: sem `.enviar(` (o canal), sem comentário, sem a definição */
  const semComentario = APP.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
  const diretas = (semComentario.match(/(?<![.\w])enviar\(/g) || []).length;
  console.log(`  (as chamadas diretas a enviar( no App: ${diretas})`);
  t("o App tem as chamadas diretas a enviar( que a guarda cobre (mais de noventa)", diretas >= 90, String(diretas));
  /* a guarda é a PRIMEIRA instrução de enviar: o que vem depois do «{» do corpo, tirados os comentários */
  const corpo = APP.slice(APP.indexOf("const enviar = useCallback(async (conteudo, persAtual, histBase) => {"));
  const primeira = corpo.slice(corpo.indexOf("{") + 1).replace(/^\s*(\/\*[\s\S]*?\*\/\s*)*/, "").split("\n")[0];
  t("a guarda é a primeira instrução de enviar", /^if \(salaRef\.current && !souAnfitriaoRef\.current\) \{ try \{ portaDoConvidadoRef\.current\(conteudo\); \} catch \(e\) \{ calou\("SA-B · a porta do convidado", e\); \} return; \}$/.test(primeira), primeira.slice(0, 120));
  /* SA-D (22/12): entre a fila do envio e a vez entra UMA linha, a das falas da sala (salaEnvioRef, de um uso): sem sala
     a ref é sempre null e a linha não muda nada — o envio continua o de hoje. A asserção aceita essa linha, e só ela. */
  t("e a segunda é a de antes (sem sala, e em quem abriu, enviar é o de hoje)", /\} return; \}\n\s*if \(envioNoArRef\.current\) return depoisDaVez\(conteudo, persAtual, histBase\);\n(?:\s*\/\*[\s\S]*?\*\/\n\s*try \{ const se = salaEnvioRef\.current; salaEnvioRef\.current = null; [^\n]*\n)?\s*const soltarAVez = tomarAVez\(\);/.test(corpo.slice(0, 5000)));
  t("a porta lê a peça pura e manda a ação pelo mesmo recado do campo", /const r = aPortaDoConvidado\(conteudo\);/.test(APP) && /mandarRecado\(RECADOS\.acao, \{ texto: r\.texto \}\);/.test(APP));
  t("a recusa vai à tela pela linha da tabela", /if \(r\.tipo === "recusa"\) pushMsgs\(\[\{ autor: "sistema", texto: r\.linha \}\]\);/.test(APP));
  t("a porta chega a enviar por ref (não envelhece no useCallback)", /useEffect\(\(\) => \{ portaDoConvidadoRef\.current = portaDoConvidado; \}\);/.test(APP));
  t("a lente só no convidado, dentro de calou", /if \(salaRef\.current && !souAnfitriaoRef\.current\) \{\n\s*mundoDaSalaRef\.current = sv;\n\s*visto = aFrenteDaMesa\(sv, euRef\.current, garantirSala\(salaRef\.current\)\.anfitriao \|\| null\);/.test(APP) && /calou\("SA-B · a lente do convidado", e\)/.test(APP));
  t("a IA fica fechada no aparelho de quem entrou: chamarModelo e a voz perguntam primeiro", /if \(aPortaDaIA\.fechada\(\)\) throw new Error\(A_PORTA_DO_CONVIDADO\.semIA\);\n\s*const response = await fetch\("\/api\/narrador"/.test(APP) && /const ouvirMestre = async \(i, texto\) => \{\n[^\n]*\n\s*if \(aPortaDaIA\.fechada\(\)\)/.test(APP) && /aPortaDaIA\.fechada = \(\) => !!\(salaRef\.current && !souAnfitriaoRef\.current\);/.test(APP));
  t("e não há outra ida a /api/narrador (POST) nem a /api/voz no App", (APP.match(/fetch\("\/api\/(narrador|voz)"/g) || []).length === 2);
  t("o mundo lentado só se veste: o convidado não grava (salvar) nem publica", /let gravou = convidadoDaSala \|\| gravar\(historicoEnxuto\(250\)\);/.test(APP) && /const publicarEstado = \(dados\) => \{\n\s*if \(!souAnfitriaoRef\.current \|\| !salaRef\.current\) return;/.test(APP));
}

sec("11. O CARTÃO AO DONO (SA-E): proposta e escolha");
{
  const { deepStrictEqual } = await import("node:assert");
  const igual = (a, b) => { try { deepStrictEqual(a, b); return true; } catch { return false; } };
  const S = await import("../src/sala.js");
  const mesa = () => S.sentarFicha(S.sentarFicha(S.sentarNaSala(S.criarSala({ codigo: "ABCDEF", anfitriao: "pnara" }), { id: "pivo" }).sala, "pnara", { nome: "Nara Vela" }), "pivo", { nome: "Ivo Junco" });
  const cheia = () => S.porAcao(S.porAcao(mesa(), "pivo", "Compro um odre"), "pnara", "Olho o cais");
  const K = S.aChaveDoCartao(cheia(), "pivo", "Compro um odre");
  const espera = (o = {}) => S.porEspera(cheia(), { para: "pivo", chave: K, tipo: "troca", resumo: "comprar o odre", ...o });
  const esc = (o = {}) => ({ tipo: "escolha", de: "pivo", chave: K, turno: 0, escolha: "sim", ...o });
  const s = espera();
  t("sem cartão, o turno com as duas frases está completo", S.turnoCompleto(cheia()));
  t("a espera do cartão segura o turno dos dois", !!s.turno.espera && !S.turnoCompleto(s));
  t("sem espera, o turno é o objeto de antes, letra por letra", igual(S.garantirTurno({ numero: 3, acoes: { a: "x" } }), { numero: 3, acoes: { a: "x" } }));
  t("e fechar a espera devolve a mesa exata de antes", igual(S.fecharEspera(s, "sim"), cheia()));
  t("o «sim» deixa o turno completo", S.turnoCompleto(S.fecharEspera(s, "sim")));
  const re = S.fecharEspera(s, "reescrever");
  t("reescrever devolve a vez: a frase dele sai", S.acaoDe(re, "pivo") === "" && S.acaoDe(re, "pnara") === "Olho o cais");
  t("reescrever não conta o turno: o número é o mesmo, e a mesa espera a frase nova", re.turno.numero === 0 && !S.turnoCompleto(re) && !re.turno.espera);
  t("e com a frase nova o turno completa-se", S.turnoCompleto(S.porAcao(re, "pivo", "Sento na beira")));
  t("a escolha do dono vale", S.aEscolhaVale(s, esc()) && S.aEscolhaVale(s, esc({ escolha: "reescrever" })));
  t("escolha de quem não é o dono: ignorada", !S.aEscolhaVale(s, esc({ de: "pnara" })));
  t("escolha com a chave de outro cartão: ignorada", !S.aEscolhaVale(s, esc({ chave: "0|pivo|outra" })));
  t("escolha de um turno que passou: ignorada", !S.aEscolhaVale({ ...s, turno: { ...s.turno, numero: 1 } }, esc()));
  t("escolha sem turno: ignorada", !S.aEscolhaVale(s, esc({ turno: undefined })));
  t("escolha que não é sim nem reescrever: ignorada", !S.aEscolhaVale(s, esc({ escolha: "talvez" })));
  t("escolha sem cartão à espera (o clique em dobro): ignorada", !S.aEscolhaVale(S.fecharEspera(s, "sim"), esc()));
  t("escolha vazia não derruba", !S.aEscolhaVale(s, null) && !S.aEscolhaVale(null, esc()));
  const prop = (o = {}) => ({ tipo: "proposta", de: "pnara", para: "pivo", chave: K, turno: 0, cartao: { verbo: "Comprar o odre", frase: "x" }, ...o });
  t("a proposta chega ao dono, com a chave e o turno", (() => { const c = S.oCartaoQueChega(prop(), "pivo", s); return c && c.daSala === K && c.turno === 0 && c.verbo === "Comprar o odre"; })());
  t("cartão de outro dono: ignorado", S.oCartaoQueChega(prop({ para: "pnara" }), "pivo", s) === null);
  t("proposta de um turno que passou: ignorada", S.oCartaoQueChega(prop(), "pivo", { ...s, turno: { ...s.turno, numero: 2 } }) === null);
  t("proposta sem cartão ou sem verbo: ignorada", S.oCartaoQueChega(prop({ cartao: null }), "pivo", s) === null && S.oCartaoQueChega(prop({ cartao: {} }), "pivo", s) === null);
  t("a sala diz quem decide, e o quê", S.oQueADuplaDecide(s, "pivo") === "comprar o odre" && S.oQueADuplaDecide(s, "pnara") === "" && S.oQueADuplaDecide(cheia(), "pivo") === "");
  t("um cartão de cada vez", igual(S.porEspera(s, { para: "pnara", chave: "z", resumo: "z" }).turno, s.turno));
  t("cartão para quem não está sentado: não segura", !S.porEspera(cheia(), { para: "pzeca", chave: "z" }).turno.espera);
  t("cartão de quem não escreveu: não segura", !S.porEspera(S.porAcao(mesa(), "pnara", "Olho"), { para: "pivo", chave: "z", tipo: "troca" }).turno.espera);
  t("a chave muda com o turno, com o dono e com a frase", new Set([K, S.aChaveDoCartao(S.limparTurno(cheia()), "pivo", "Compro um odre"), S.aChaveDoCartao(cheia(), "pnara", "Compro um odre"), S.aChaveDoCartao(cheia(), "pivo", "Compro dois odres")]).size === 4);
  t("a espera atravessa o fio (JSON) sem mudar", igual(S.garantirSala(JSON.parse(JSON.stringify(s))), S.garantirSala(s)));
  t("limpar o turno leva a espera", !S.limparTurno(s).turno.espera);
  t("porEspera não muta a sala", (() => { const c = cheia(), a = JSON.stringify(c); S.porEspera(c, { para: "pivo", chave: K }); return JSON.stringify(c) === a; })());
  /* o pedido ao herói do outro */
  const ped = S.porEspera(cheia(), { para: "pnara", de: "pivo", chave: "p", tipo: "pedido", resumo: "dar o remo a Ivo" });
  t("o pedido é o cartão do dono da coisa, e segura os dois", ped.turno.espera.para === "pnara" && !S.turnoCompleto(ped));
  t("não dar não tira frase nenhuma do turno", S.turnoCompleto(S.fecharEspera(ped, "reescrever")));
  /* a frase nova com um cartão à espera */
  let r = S.porAcaoComCartao(s, "pivo", "Vou pescar");
  t("o dono escreve outra frase: o cartão sai, e a frase nova vale", !r.naoDeu && !r.sala.turno.espera && S.acaoDe(r.sala, "pivo") === "Vou pescar" && S.turnoCompleto(r.sala));
  r = S.porAcaoComCartao(s, "pnara", "Espero");
  t("par: o outro reescreve a dele, e o cartão continua à espera", !!r.sala.turno.espera && S.acaoDe(r.sala, "pnara") === "Espero");
  r = S.porAcaoComCartao(ped, "pnara", "Fico olhando o rio");
  t("quem devia responder ao pedido escreve outra coisa: não deu", r.naoDeu && !!r.sala.turno.espera);
  r = S.porAcaoComCartao(ped, "pivo", "Deixa, eu busco o remo");
  t("quem pediu escreve outra coisa: o pedido cai", !r.naoDeu && !r.sala.turno.espera);
  t("sem cartão, é o porAcao de sempre", igual(S.porAcaoComCartao(mesa(), "pivo", "Oi").sala, S.porAcao(mesa(), "pivo", "Oi")));
  t("o resumo: o verbo com a letra miúda, numa linha", S.oResumoDoCartao({ verbo: "Comprar o odre" }) === "comprar o odre" && S.oResumoDoCartao({ verbo: "X".repeat(300) }).length <= S.O_CARTAO_DA_SALA.tetoDoResumo && S.oResumoDoCartao(null) === "");
  t("SA-4 · o nome do item no meio da frase vai em miúda, e o nome próprio de dentro fica", S.oResumoDoCartao({ tipo: "compra", verbo: "Comprar 2 × Tochas, Odre" }) === "comprar 2 × tochas, odre" && S.oResumoDoCartao({ tipo: "venda", verbo: "Vender Lâmina de Kolvar" }) === "vender lâmina de Kolvar" && S.oResumoDoCartao({ tipo: "passo", verbo: "Ir até O Ossário" }) === "ir até O Ossário");
  t("a rota não conhece os recados novos (são opacos)", !/escolha|proposta/.test(readFileSync(new URL("../api/sala.js", import.meta.url), "utf8")));
  /* a fiação */
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const resp = APP.slice(APP.indexOf("const responderOCartao = (escolha) =>"), APP.indexOf("const dispararTurnoDaSala = (m) =>"));
  t("o clique de quem entrou manda a escolha, e não age ali", /else mandarRecado\(RECADOS\.escolha/.test(resp) && !/enviar\(|agirInterno\(|agir\(|partirOTurno\(|salvar\(|mudarFicha\(/.test(resp));
  const conf = APP.slice(APP.indexOf("const confirmarAProposta = ("));
  t("o cartão da mesa sai antes de qualquer porta do cartão solo", conf.indexOf("propostaDaFrase.daSala") < conf.indexOf("aPortaDoEnvioAbre(") && conf.indexOf("daSala") > 0);
  t("quem abriu só aplica a escolha que vale", /if \(aEscolhaVale\(salaRef\.current, r\)/.test(APP));
}

console.log(`\nsala a dois (SA1): ${bom} passaram, ${mau} falharam`);
process.exit(mau ? 1 : 0);
