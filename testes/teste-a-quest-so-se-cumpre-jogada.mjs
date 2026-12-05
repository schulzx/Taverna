/* A QUEST SÓ SE CUMPRE JOGADA (05/12/2026, Pacote Y do lote da 21.ª — a 26.ª sessão, classe Y1)

   O defeito: uma quest se cumpriu sem ser jogada. Duas quests seguidas da mesma campanha dividiam o mesmo servo
   do vilão (o papel de fio, que o esqueleto prefere de propósito: «o vilão como fio»); ele morreu na luta da
   primeira; a segunda nasceu com ele no papel, e o passo «vencer o servo» já nasceu verdadeiro, porque o livro de
   factos dizia «derrotado» e não dizia QUANDO. Pagou XP, moedas, uma armadura e um nível por três conversas.

   O sistema que fica, e é ele que esta suíte prova (nunca a quest da sessão — nenhuma linha aqui a cita):
   §1 O CARIMBO: cada acontecimento do livro (ver, falar, vencer, dar de cara, pisar o lugar) leva o número da
      escrita em que se deu (livro-de-factos.js, O_CARIMBO_DO_FACTO); o saber que não se repete (o segredo, o
      favor) não tem carimbo; o save leva-o num campo novo e aditivo.
   §2 A CONDIÇÃO: o predicado de acontecimento (CONDICOES[*].acontece, decidido pela própria tabela) só conta,
      numa quest, o facto carimbado depois do marco dela (o número do livro quando nasceu). O estado (estar,
      ter, a morte) continua como era. Sem marco, como sempre foi.
   §3 O PAPEL DE PÉ: o servo morto não volta a ser escalado — passa a quem ficou no lugar dele (outro servo vivo,
      ou um sucessor nascido pela semente); a outra gente morta não deixa a quest nascer (esqueleto.js,
      papeisDePe). O poupado continua de pé, e vencê-lo DE NOVO é preciso.
   §4 A BIBLIOTECA INTEIRA EM SEQUÊNCIA: para cada quest e cada papel dela, com os factos que outra quest pode
      deixar (vencido e morto, vencido e poupado, conhecido, já conversado, herói já no lugar): (a) nenhuma
      etapa fecha no nascimento; (b) nenhuma etapa fecha por acontecimento sem um facto posterior; (c) nenhum
      papel da quest nascida é ocupado por um morto (o texto nunca o põe a agir); (d) o que a etapa pede ainda
      pode acontecer, e conta quando acontece.
   §5 ESQUELETOS DE VERDADE: campanhas por semente, de todas as espinhas; o servo partilhado entre duas quests é
      morto (ou poupado) na primeira, e a segunda nasce pelo motor do turno (oTurnoDasQuests) e é conferida. */
import { garantirFactos, anotarTurno, ultimoCarimbo, carimboDoFacto, carimbar, comOMarco, TIPOS_DE_FACTO, O_CARIMBO_DO_FACTO } from "../src/livro-de-factos.js";
import { CONDICOES, avaliarCondicao, marcoDaQuest } from "../src/condicoes-da-quest.js";
import { BIBLIOTECA_DE_QUESTS, questPorId, abrirQuest, avancarQuest, estadoDaQuest, PAPEIS_DA_QUEST, NOMES_DE_GENERO, osNomesSemForma } from "../src/biblioteca-de-quests.js";
import { esqueletoDaCampanha, comOEsqueleto, questsDoAto, papeisDePe, O_SUCESSOR_DO_FIO } from "../src/esqueleto.js";
import { elencoDoLivro } from "../src/motor/livro-do-turno.js";
import { oTurnoDasQuests, garantirQuestsDaEspinha } from "../src/motor/quests-do-turno.js";
import { garantirHistoria, ESTRUTURAS } from "../src/historia.js";
import { gerarGeografia } from "../src/geografia.js";
import { estenderEspinha } from "../src/saga.js";
import { nucleoDaCampanha } from "../src/nucleo.js";
import { chefesDoMundo } from "../src/mundo-base.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const J = (x) => JSON.stringify(x);

/* um mundo pequeno, à mão: o registo com as pessoas, o herói numa cidade */
const base = (npcs = {}) => ({
  dia: 1, cidadeAtual: "Vila Alta", lugar: null, jornada: null,
  personagem: { nome: "Vera", grupo: [], inventario: [], moedas: 10 },
  npcs, canone: {}, factos: garantirFactos(null), saber: [], npcTurno: 0,
});
const reg = (...nomes) => Object.fromEntries(nomes.map((n) => [n, { nome: n, local: "A Praça", cidade: "Vila Alta" }]));
/* escrever no livro como o fim do turno escreve: pelo elenco do estado */
const escrever = (E, oc) => ({ ...E, factos: anotarTurno(E.factos, { ...elencoDoLivro(E, {}), ...oc }).factos });
const P = (nome) => ({ tipo: "pessoa", nome, id: `npc|${nome}` });
const L = (nome) => ({ tipo: "lugar", nome, cidade: "Vila Alta", chave: `Vila Alta|${nome.toLowerCase()}`, id: `Vila Alta|${nome.toLowerCase()}` });
const vale = (cond, E, papeis, quest) => avaliarCondicao(cond, { estado: E, papeis, quest });

/* ============================================================ */
sec("§1 o carimbo do facto");
{
  let E = base(reg("Odo", "Ilsa"));
  t("o livro novo não tem número (0)", ultimoCarimbo(E.factos) === 0);
  E = escrever(E, { falouCom: ["Odo"] });
  const n1 = carimboDoFacto(E.factos, "pessoa", "npc|Odo", "falou");
  t("a conversa leva o carimbo 1", n1 === 1 && ultimoCarimbo(E.factos) === 1);
  t("o «visto» da conversa leva o mesmo carimbo (aconteceram juntos)", carimboDoFacto(E.factos, "pessoa", "npc|Odo", "visto") === 1);
  E = escrever(E, { derrotados: [{ nome: "Ilsa", como: "rendido" }] });
  t("a queda seguinte leva o carimbo 2", carimboDoFacto(E.factos, "pessoa", "npc|Ilsa", "derrotado") === 2);
  E = escrever(E, { derrotados: [{ nome: "Ilsa", como: "rendido" }] });
  t("render-se de novo não muda a queda, e o carimbo é o da última vez (3)",
    E.factos.pessoas["npc|Ilsa"].derrotado.como === "rendido" && carimboDoFacto(E.factos, "pessoa", "npc|Ilsa", "derrotado") === 3);
  E = escrever(E, { encontros: [{ quem: "npc|Odo", como: "luta" }] });
  E = escrever(E, { encontros: [{ quem: "npc|Odo", como: "palavra" }] });
  t("o primeiro encontro fica, e o carimbo é o do último",
    E.factos.pessoas["npc|Odo"].encontrado.como === "luta" && carimboDoFacto(E.factos, "pessoa", "npc|Odo", "encontrado") === 5);
  E = escrever(E, { lugar: { nome: "A Praça", cidade: "Vila Alta" } });
  const idPraca = Object.keys(E.factos.lugares).find((k) => k.includes("praca"));
  t("pisar o lugar leva carimbo", !!idPraca && carimboDoFacto(E.factos, "lugar", idPraca, "esteve") === 6);
  E = escrever(E, { segredos: [{ nome: "A Praça", cidade: "Vila Alta" }] });
  t("o segredo que caiu é saber, não acontecimento: sem carimbo próprio",
    !!E.factos.lugares[idPraca].descobriu && carimboDoFacto(E.factos, "lugar", idPraca, "descobriu") === 0);
  t("só os tipos que se renovam têm carimbo (ver, falar, cair, dar de cara, pisar)",
    J(Object.keys(TIPOS_DE_FACTO).filter((k) => TIPOS_DE_FACTO[k].renova).sort()) === J(["derrotado", "encontrado", "esteve", "falou", "visto"]));
  const volta = garantirFactos(JSON.parse(JSON.stringify(E.factos)));
  t("o save leva os carimbos e os devolve iguais", J(volta.carimbos) === J(E.factos.carimbos));
  t("o campo é novo e aditivo (o livro de antes continua a ler-se)", garantirFactos({ v: 1, pessoas: { "npc|Odo": { falou: { de: 1, ate: 1, vezes: 1 } } }, lugares: {} }).carimbos === undefined);
  const lixo = garantirFactos({ ...E.factos, carimbos: { ...E.factos.carimbos, ultimo: "x", pessoas: { ...E.factos.carimbos.pessoas, "npc|Ninguém": { falou: 9 } } } });
  t("o carimbo de quem o livro não tem cai; o último nunca desce", !!lixo.carimbos && !lixo.carimbos.pessoas["npc|Ninguém"] && lixo.carimbos.ultimo >= 6);
  t("o campo torto inteiro cai sem estourar", garantirFactos({ ...E.factos, carimbos: { ultimo: "x", pessoas: 7, lugares: null } }).carimbos === undefined);
  t("comOMarco: o livro de antes do carimbo ganha o número 1", ultimoCarimbo(comOMarco({ v: 1, pessoas: { "npc|Odo": { falou: { de: 1, ate: 1, vezes: 1 } } }, lugares: {} })) === 1);
  t("comOMarco: o livro vazio e o já carimbado saem como entraram", comOMarco(garantirFactos(null)).carimbos === undefined && comOMarco(E.factos) === E.factos);
  const c = carimbar(E.factos, "pessoa", "npc|Odo", ["falou"]);
  t("carimbar dá o número seguinte só ao facto que existe", carimboDoFacto(c, "pessoa", "npc|Odo", "falou") === ultimoCarimbo(E.factos) + 1 && carimbar(E.factos, "pessoa", "npc|Ninguém", ["falou"]) === E.factos);
  t("o livro recebido nunca é mutado", E.factos.carimbos.pessoas["npc|Odo"].falou === 1);
  t("a tabela do carimbo diz as duas metades do livro", J(O_CARIMBO_DO_FACTO.de) === J({ pessoas: "pessoa", lugares: "lugar" }));
}

/* ============================================================ */
sec("§2 a condição de acontecimento conta só o que veio depois de a quest nascer");
{
  /* o critério, predicado a predicado: lê só o livro, e o facto renova-se */
  const criterio = (d) => J(d.le) === J(["livro"]) && !!d.facto && !!(TIPOS_DE_FACTO[d.facto] || {}).renova && !d.reservado;
  const tortos = Object.keys(CONDICOES).filter((k) => !!CONDICOES[k].acontece !== criterio(CONDICOES[k]));
  t("a tabela decide: `acontece` vale exatamente onde o critério vale", tortos.length === 0, tortos.join(", "));
  t("e são seis: conheceu, conversou, derrotou, poupou, encontrou, esteve",
    J(Object.keys(CONDICOES).filter((k) => CONDICOES[k].acontece).sort()) === J(["conheceu", "conversou", "derrotou", "encontrou", "esteve", "poupou"]));

  let E = base(reg("Morn", "Tasha", "Bel"));
  E = escrever(E, { derrotados: [{ nome: "Morn", como: "morto" }, { nome: "Tasha", como: "rendido" }], falouCom: ["Bel"] });
  const marco = ultimoCarimbo(E.factos);
  const papeis = { servo: P("Morn"), poupada: P("Tasha"), mae: P("Bel") };
  const Q = { feitas: {}, escolhas: {}, marco };
  t("ANTES × sem marco: a morte de antes conta (como sempre contou)", vale(["derrotou", "papel:servo"], E, papeis, { feitas: {}, escolhas: {} }));
  t("ANTES × com marco: vencer quem caiu antes da quest não conta", !vale(["derrotou", "papel:servo"], E, papeis, Q));
  t("ANTES × com marco: poupar quem já foi poupado antes não conta", !vale(["poupou", "papel:poupada"], E, papeis, Q));
  t("ANTES × com marco: a conversa de antes não conta", !vale(["conversou", "papel:mae"], E, papeis, Q));
  t("ANTES × com marco: ter visto antes não conta", !vale(["conheceu", "papel:mae"], E, papeis, Q));
  t("o ESTADO não muda: o morto continua morto com marco", vale(["morto", "papel:servo"], E, papeis, Q));
  E = escrever(E, { derrotados: [{ nome: "Tasha", como: "rendido" }] });
  t("DEPOIS × com marco: vencer de novo a poupada conta", vale(["poupou", "papel:poupada"], E, papeis, Q) && vale(["derrotou", "papel:poupada"], E, papeis, Q));
  E = escrever(E, { falouCom: ["Bel"] });
  t("DEPOIS × com marco: a conversa nova conta", vale(["conversou", "papel:mae"], E, papeis, Q));
  t("a conta das vezes continua a valer (pedir 9 conversas não fecha com 2)", !vale(["conversou", "papel:mae", 9], E, papeis, Q));
  const El = escrever(base({}), { lugar: { nome: "O Moinho", cidade: "Vila Alta" } });
  const idM = Object.keys(El.factos.lugares).find((k) => k.includes("moinho"));
  const pl = { moinho: { tipo: "lugar", nome: "O Moinho", cidade: "Vila Alta", id: idM } };
  const Ql = { feitas: {}, escolhas: {}, marco: ultimoCarimbo(El.factos) };
  const Eaqui = { ...El, lugar: { nome: "O Moinho", cidade: "Vila Alta" } };
  t("lugar: «ir a» de antes não conta; «estar em» (estado) conta", !vale(["esteve", "lugar:moinho"], Eaqui, pl, Ql) && vale(["esta_em", "lugar:moinho"], Eaqui, pl, Ql));
  const E2 = escrever(Eaqui, { lugar: { nome: "O Moinho", cidade: "Vila Alta" } });
  t("lugar: pisar de novo depois de nascer conta", vale(["esteve", "lugar:moinho"], E2, pl, Ql));
  const legado = { ...base(reg("Morn")), factos: { v: 1, pessoas: { "npc|Morn": { derrotado: { dia: 1, como: "morto" } } }, lugares: {} } };
  t("o facto sem carimbo é anterior a toda quest com marco", !vale(["derrotou", "papel:servo"], legado, { servo: P("Morn") }, { feitas: {}, escolhas: {}, marco: 1 }));
  t("marco 0 (o livro vazio quando nasceu) julga como sempre", vale(["derrotou", "papel:servo"], legado, { servo: P("Morn") }, { feitas: {}, escolhas: {}, marco: 0 }));
  t("marcoDaQuest: lixo é 0", marcoDaQuest(null) === 0 && marcoDaQuest({ marco: -3 }) === 0 && marcoDaQuest({ marco: 4 }) === 4);
  const nenhum = ["nenhum", ["derrotou", "papel:servo"]];
  t("o veto («não lutar com») não se perde pela luta de antes da quest", vale(nenhum, E, papeis, Q) && !vale(nenhum, E, papeis, { feitas: {}, escolhas: {} }));
}

/* ============================================================ */
sec("§3 o papel de fio que caiu não é escalado como se estivesse de pé");
const FIO = BIBLIOTECA_DE_QUESTS.find((q) => Object.values(q.papeis).some((d) => d.de === "fio" && d.papel !== "vilao" && !arr(d.aceita).length)
  && Object.values(q.papeis).some((d) => d.de === "elenco"));
const nomeFio = Object.keys(FIO.papeis).find((k) => FIO.papeis[k].de === "fio" && FIO.papeis[k].papel !== "vilao");
const nomeEl = Object.keys(FIO.papeis).find((k) => FIO.papeis[k].de === "elenco");
{
  const tenentes = [{ papel: "tenente_1", nome: "Vargo, o Dente Torto", passo: 1 }, { papel: "tenente_2", nome: "Selma Noite-Fria, a Mão Cinzenta", passo: 2 }];
  const espinha = { atos: [{}, {}, {}, {}, {}], fio: { antagonista: "Corvo Rubro, o Senhor das Valas", vilao: { tenentes } } };
  const papeis0 = Object.fromEntries(Object.entries(FIO.papeis).map(([k, d]) => [k, PAPEIS_DA_QUEST[d.de].tipo === "pessoa"
    ? { nome: k === nomeFio ? "Vargo, o Dente Torto" : `Gente ${k}` } : { nome: `Sítio ${k}`, cidade: "Vila Alta" }]));
  let E = { ...base(reg("Vargo, o Dente Torto", `Gente ${nomeEl}`)), espinha };
  const vivo = papeisDePe(FIO, papeis0, E, { mundo: { semente: "Y|1" }, ato: 3 });
  t("ninguém morto: os papéis saem como entraram", J(vivo.papeis) === J(papeis0) && vivo.trocados.length === 0);
  E = escrever(E, { derrotados: [{ nome: "Vargo, o Dente Torto", como: "morto" }] });
  const m = papeisDePe(FIO, papeis0, E, { mundo: { semente: "Y|1" }, ato: 3 });
  t("o servo MORTO passa a outro servo vivo do vilão", !!m && m.papeis[nomeFio].nome === "Selma Noite-Fria, a Mão Cinzenta", m && J(m.papeis[nomeFio]));
  t("…e o resto da quest fica igual", !!m && Object.keys(papeis0).every((k) => k === nomeFio || J(m.papeis[k]) === J(papeis0[k])));
  t("…e diz quem trocou por quem", !!m && J(m.trocados) === J([{ papel: nomeFio, de: "Vargo, o Dente Torto", por: "Selma Noite-Fria, a Mão Cinzenta" }]));
  t("o mesmo estado dá o mesmo herdeiro (semente)", J(papeisDePe(FIO, papeis0, E, { mundo: { semente: "Y|1" }, ato: 3 })) === J(m));
  const Ep = escrever({ ...base(reg("Vargo, o Dente Torto")), espinha }, { derrotados: [{ nome: "Vargo, o Dente Torto", como: "rendido" }] });
  t("MORTO × POUPADO: o poupado continua no papel (pode voltar: é o fio)", papeisDePe(FIO, papeis0, Ep, { mundo: { semente: "Y|1" }, ato: 3 }).papeis[nomeFio].nome === "Vargo, o Dente Torto");
  const Eel = escrever({ ...base(reg("Vargo, o Dente Torto", `Gente ${nomeEl}`)), espinha }, { derrotados: [{ nome: `Gente ${nomeEl}`, como: "morto" }] });
  t("FIO × ELENCO: a gente do elenco morta não deixa a quest nascer", papeisDePe(FIO, papeis0, Eel, { mundo: { semente: "Y|1" }, ato: 3 }) === null);
  const todos = escrever({ ...E, npcs: { ...E.npcs, ...reg("Selma Noite-Fria, a Mão Cinzenta") } }, { derrotados: [{ nome: "Selma Noite-Fria, a Mão Cinzenta", como: "morto" }] });
  const s = papeisDePe(FIO, papeis0, todos, { mundo: { semente: "Y|1" }, ato: 3 });
  const novo = s && s.papeis[nomeFio];
  t("sem servo vivo, um SUCESSOR nascido pela semente", !!novo && !tenentes.some((x) => x.nome === novo.nome) && /\s/.test(novo.nome), J(novo));
  t("…com nome que ninguém da campanha usa", !!novo && !Object.keys(todos.npcs).includes(novo.nome) && novo.nome.split(" ")[0] !== "Corvo");
  t("…e o gênero dito, para o texto concordar", !!novo && ["mulher", "homem"].includes(novo.genero));
  t("…e a mesma semente dá o mesmo sucessor", J(papeisDePe(FIO, papeis0, todos, { mundo: { semente: "Y|1" }, ato: 3 })) === J(s));
  t("…e outra semente pode dar outro", typeof papeisDePe(FIO, papeis0, todos, { mundo: { semente: "Y|2" }, ato: 3 }).papeis[nomeFio].nome === "string");
  const SO_FERA = { ...FIO, papeis: { ...FIO.papeis, [nomeFio]: { ...FIO.papeis[nomeFio], aceita: ["fera"] } } };
  t("o papel que só aceita bicho não ganha sucessor de gente: não nasce", papeisDePe(SO_FERA, papeis0, todos, { mundo: { semente: "Y|1" }, ato: 3 }) === null);
  const VIL = BIBLIOTECA_DE_QUESTS.find((q) => Object.values(q.papeis).some((d) => d.de === "fio" && d.papel === "vilao"));
  const kv = Object.keys(VIL.papeis).find((k) => VIL.papeis[k].de === "fio" && VIL.papeis[k].papel === "vilao");
  const Ev = escrever({ ...base(reg("Corvo Rubro")), espinha }, { derrotados: [{ nome: "Corvo Rubro", como: "morto" }] });
  t("o VILÃO morto não tem quem fique no lugar: a quest não nasce", papeisDePe(VIL, { [kv]: { nome: "Corvo Rubro" } }, Ev, { mundo: { semente: "Y|1" } }) === null);
  t("sem ficha, os papéis passam", J(papeisDePe("nao_existe", { a: { nome: "X" } }, E, {}).papeis) === J({ a: { nome: "X" } }));
  t("lixo não estoura", J(papeisDePe(null, null, null, null).papeis) === "{}");
  t("as pessoas da tabela do sucessor são as da quest", J(O_SUCESSOR_DO_FIO.pessoa) === J(Object.keys(PAPEIS_DA_QUEST).filter((k) => PAPEIS_DA_QUEST[k].tipo === "pessoa")));
  /* a quest nasce com o herdeiro, e vencer o herdeiro é que conta */
  const R = abrirQuest(FIO, { estado: comMarco(m && { ...E, npcs: { ...E.npcs, ...reg("Selma Noite-Fria, a Mão Cinzenta") } }), papeis: m.papeis });
  t("a quest nasce com quem ficou no lugar, e o morto não está em papel nenhum", !!R && !Object.values(R.papeis).some((p) => p.nome === "Vargo, o Dente Torto"));
}
function comMarco(E) { return E ? { ...E, factos: comOMarco(E.factos) } : E; }

/* ============================================================ */
/* o que fecha uma etapa SEM acontecimento: o átomo de acontecimento conta como falso, o resto lê-se */
function fechaSemAcontecimento(cond, ctx) {
  if (!Array.isArray(cond)) return false;
  const [op, ...r] = cond;
  if (op === "todos") return r.every((c) => fechaSemAcontecimento(c, ctx));
  if (op === "algum") return r.some((c) => fechaSemAcontecimento(c, ctx));
  if (op === "nenhum") return !r.some((c) => fechaSemAcontecimento(c, ctx));
  if (op === "pelo_menos") return r.slice(1).filter((c) => fechaSemAcontecimento(c, ctx)).length >= r[0];
  if (CONDICOES[op] && CONDICOES[op].acontece) return false;
  return avaliarCondicao(cond, ctx);
}
const atomosDe = (c, out = []) => { if (!Array.isArray(c)) return out; if (["todos", "algum", "nenhum"].includes(c[0])) c.slice(1).forEach((x) => atomosDe(x, out)); else if (c[0] === "pelo_menos") c.slice(2).forEach((x) => atomosDe(x, out)); else out.push(c); return out; };
const papelDoAtomo = (a) => (typeof a[1] === "string" && /^(papel|lugar):/.test(a[1]) ? a[1].split(":")[1] : null);

/* um mundo de verdade, pela semente, com um catálogo (a régua de pecas/a-prova.js) */
const ESTR = ESTRUTURAS.filter((e) => e && e.espinha !== false).map((e) => e.id);
function oMundo(semente, estrutura, catalogo) {
  try {
    const mapa = gerarGeografia(semente, null, null);
    const espinha0 = estenderEspinha({ semente, mapa, estrutura, cidadeInicial: mapa.cidades[0].nome, antecedente: "soldado", dia: 1 });
    const nucleo = nucleoDaCampanha(semente, mapa, { espinha: espinha0, antecedente: "soldado", grupo: [] });
    const esq = esqueletoDaCampanha({ semente, mapa, espinha: espinha0, antecedente: "soldado", nucleo, chefes: chefesDoMundo(semente, mapa), ...(catalogo ? { catalogo } : {}) });
    if (!esq) return null;
    const E = { espinha: comOEsqueleto(espinha0, esq), historia: garantirHistoria({ estrutura, etapa: 0 }), mapa, cidadeAtual: mapa.cidades[0].nome, lugar: null, jornada: null, personagem: { nome: "Vera", grupo: [], inventario: [], moedas: 100 }, npcs: {}, canone: {}, factos: garantirFactos(null), saber: [], dia: 1, npcTurno: 0 };
    return { E, esq, mundo: { semente } };
  } catch { return null; }
}
/* as quests do esqueleto, pela ordem dos atos, com o ato */
function questsDe(esq) {
  const out = [];
  for (const a of esq.atos) for (const q of questsDoAto(esq, a.ato)) out.push({ ...q, ato: a.ato });
  return out;
}
/* a gente da quest no registo (sem isso não tem id, e o livro não a escreve) */
function comAGente(E, F, papeis) {
  const npcs = { ...E.npcs };
  for (const [k, d] of Object.entries(F.papeis)) {
    const p = obj(papeis[k]);
    if (p && p.nome && PAPEIS_DA_QUEST[d.de].tipo === "pessoa") npcs[p.nome] = { nome: p.nome, ...(p.local ? { local: p.local } : {}), ...(p.cidade ? { cidade: p.cidade } : {}) };
  }
  return { ...E, npcs };
}

/* confere (a)–(d) numa quest que nasce depois dos factos que E já tem; `mortos`: os nomes caídos de vez */
function conferir(F, papeis, E0, mundo, ato, mortos, rotulo, conta) {
  const E = comMarco(E0);
  const v = papeisDePe(F, papeis, E, { mundo, ato });
  if (!v) { conta.naoNasce++; return; }
  /* (c) nenhum papel da quest nascida é de um morto */
  const comMorto = Object.entries(v.papeis).filter(([k, p]) => PAPEIS_DA_QUEST[F.papeis[k].de].tipo === "pessoa" && obj(p) && mortos.includes(p.nome));
  if (comMorto.length) conta.falhas.push(`${rotulo}: (c) o papel ${comMorto[0][0]} nasce com o morto ${comMorto[0][1].nome}`);
  const Eg = comAGente(E, F, v.papeis);
  const R = abrirQuest(F, { estado: Eg, papeis: v.papeis, mundo });
  if (!R) { conta.recusada++; return; }
  conta.nasceu++;
  const vista = estadoDaQuest(F, R, { estado: Eg, mundo });
  if (vista && mortos.some((n) => J([vista.gancho, vista.etapaTexto]).includes(n))) conta.falhas.push(`${rotulo}: (c) o texto nomeia um morto`);
  /* (a) nada fecha no nascimento */
  const R1 = avancarQuest(F, R, { estado: Eg, mundo });
  if (Object.keys(R1.feitas).length) conta.falhas.push(`${rotulo}: (a) fechou no nascimento: ${Object.keys(R1.feitas).join(", ")}`);
  /* (b) e (d), etapa a etapa, com as anteriores feitas */
  const etapas = arr(F.etapas);
  etapas.forEach((e, i) => {
    const feitas = Object.fromEntries(etapas.slice(0, i).map((x) => [x.id, { dia: 1, ramo: null, variante: null }]));
    const Ri = { ...R1, feitas, acesas: { ...R1.acesas, ...Object.fromEntries(etapas.slice(0, i + 1).map((x) => [x.id, 1])) } };
    const ctx = { estado: Eg, papeis: R1.papeis, mundo, quest: { feitas: Object.fromEntries(Object.keys(feitas).map((k) => [k, true])), escolhas: {}, marco: R.marco } };
    const Rj = avancarQuest(F, Ri, { estado: Eg, mundo });
    if (Rj && Rj.feitas[e.id] && !fechaSemAcontecimento(e.conclui, ctx)) conta.falhas.push(`${rotulo}: (b) a etapa ${e.id} fechou por acontecimento sem facto posterior`);
    conta.etapas++;
    /* (d) cada acontecimento sobre gente pode ainda acontecer, e conta quando acontece */
    for (const a of atomosDe(e.conclui)) {
      if (!["derrotou", "poupou", "conversou", "conheceu"].includes(a[0])) continue;
      const k = papelDoAtomo(a);
      const p = k && obj(R1.papeis[k]);
      if (!p || !p.nome) continue;
      if (mortos.includes(p.nome)) { conta.falhas.push(`${rotulo}: (d) a etapa ${e.id} pede ${a[0]} de um morto`); continue; }
      const oc = a[0] === "derrotou" ? { derrotados: [{ nome: p.nome, como: "morto" }] } : a[0] === "poupou" ? { derrotados: [{ nome: p.nome, como: "rendido" }] } : a[0] === "conversou" ? { falouCom: [p.nome] } : { falouCom: [p.nome] };
      let Ed = comAGente(Eg, F, R1.papeis);
      for (let n = 0; n < (Number.isInteger(a[2]) ? a[2] : 1); n++) Ed = escrever({ ...Ed, dia: Ed.dia + n }, oc);
      const R2 = avancarQuest(F, R1, { estado: Ed, mundo });
      const ctx2 = { estado: Ed, papeis: (R2 || R1).papeis, mundo, quest: { feitas: {}, escolhas: {}, marco: R.marco } };
      if (!avaliarCondicao(a, ctx2)) conta.falhas.push(`${rotulo}: (d) ${a[0]} ${k} depois de nascer não conta`);
      conta.acontecimentos++;
    }
  });
}

sec("§4 a biblioteca inteira, em sequência: cada quest depois dos factos que outra pode deixar");
{
  const conta = { nasceu: 0, recusada: 0, naoNasce: 0, etapas: 0, acontecimentos: 0, falhas: [], quests: 0, cenarios: 0, semMundo: [] };
  for (const F of BIBLIOTECA_DE_QUESTS) {
    /* um mundo onde o esqueleto consegue pôr esta quest */
    let achou = null;
    for (let k = 0; k < 16 && !achou; k++) {
      const w = oMundo(`Y4|${F.id}|${k}`, ESTR[k % ESTR.length], [F]);
      const q = w && questsDe(w.esq).find((x) => x.id === F.id);
      if (q) achou = { w, q };
    }
    /* a quest do fim pressupõe o rosto do vilão, que só as quests de antes estabelecem: procura-se numa campanha
       com a biblioteca inteira */
    for (let k = 0; k < 60 && !achou; k++) {
      const w = oMundo(`Y4c|${k}`, ESTR[k % ESTR.length], undefined);
      const q = w && questsDe(w.esq).find((x) => x.id === F.id);
      if (q) achou = { w, q };
    }
    /* o mapa da semente sem porto não dá cais: os papéis à mão, no primeiro mundo, com a gente do vilão de lá */
    if (!achou) {
      const w = oMundo("Y4s|0", ESTR[0], undefined);
      const fio = w.E.espinha.fio;
      const cid = w.E.mapa.cidades[0].nome;
      const papeis = {};
      let n = 0;
      for (const [k, d] of Object.entries(F.papeis)) {
        const tipo = PAPEIS_DA_QUEST[d.de].tipo;
        if (d.de === "fio") papeis[k] = { nome: d.papel === "vilao" ? String(fio.antagonista).split(",")[0] : fio.vilao.tenentes[n++ % fio.vilao.tenentes.length].nome };
        else if (tipo === "pessoa") papeis[k] = { nome: `Gente ${k}`, cidade: cid };
        else if (d.de === "cidade") papeis[k] = { cidade: cid };
        else if (tipo === "lugar") papeis[k] = { nome: `Sítio ${k}`, cidade: cid };
        else papeis[k] = { nome: (d.nome || k).replace(/_/g, " "), cidade: cid };
      }
      achou = { w, q: { id: F.id, tipo: F.tipo, papeis, ato: 1 } };
    }
    if (!achou) { conta.semMundo.push(F.id); continue; }
    conta.quests++;
    const { w, q } = achou;
    const E0 = comAGente(w.E, F, q.papeis);
    for (const [k, d] of Object.entries(F.papeis)) {
      const p = obj(q.papeis[k]);
      if (!p) continue;
      const tipo = PAPEIS_DA_QUEST[d.de].tipo;
      const cenarios = tipo === "pessoa" && p.nome
        ? [["morto", { derrotados: [{ nome: p.nome, como: "morto" }] }, [p.nome]], ["poupado", { derrotados: [{ nome: p.nome, como: "rendido" }] }, []],
          ["conhecido", { emCena: [{ tipo: "pessoa", nome: p.nome, aqui: true, deOnde: "registo" }] }, []], ["conversado", { falouCom: [p.nome] }, []]]
        : tipo === "lugar" && p.nome ? [["no lugar", { lugar: { nome: p.nome, cidade: p.cidade } }, []]] : [];
      for (const [nomeC, oc, mortos] of cenarios) {
        conta.cenarios++;
        let E = escrever(E0, oc);
        if (nomeC === "no lugar") E = { ...E, lugar: { nome: p.nome, cidade: p.cidade }, cidadeAtual: p.cidade || E.cidadeAtual };
        conferir(F, q.papeis, E, w.mundo, q.ato, mortos, `${F.id} · ${k} ${nomeC}`, conta);
      }
    }
  }
  console.log(`      ${conta.quests} quests, ${conta.cenarios} cenários: ${conta.nasceu} nasceram, ${conta.recusada} recusadas no nascimento (o que já tinha acontecido), ${conta.naoNasce} sem nascer (gente morta fora do fio); ${conta.etapas} etapas, ${conta.acontecimentos} acontecimentos conferidos`);
  if (conta.semMundo.length) console.log(`      sem mundo onde o esqueleto as ponha: ${conta.semMundo.join(", ")}`);
  t("a prova cobre a biblioteca inteira, cada quest num mundo de verdade", conta.quests === BIBLIOTECA_DE_QUESTS.length,`${conta.quests} de ${BIBLIOTECA_DE_QUESTS.length}`);
  t("e as quests nascem (a prova não passa por ninguém nascer)", conta.nasceu >= conta.quests * 3, `${conta.nasceu}`);
  t("(a)–(d) valem em todos os cenários", conta.falhas.length === 0, conta.falhas.slice(0, 6).join(" | "));
}

sec("§5 esqueletos de verdade: o servo partilhado, morto ou poupado na primeira quest, e a seguinte pelo motor do turno");
{
  const conta = { campanhas: 0, partilhas: 0, peloMotor: 0, nasceu: 0, trocou: 0, mesmoServo: 0, falhas: [], nasceu2: 0, recusada: 0, naoNasce: 0, etapas: 0, acontecimentos: 0 };
  for (let i = 0; i < 240; i++) {
    const estrutura = ESTR[i % ESTR.length];
    const w = oMundo(`Y5|${i}`, estrutura, undefined);
    if (!w) continue;
    conta.campanhas++;
    const qs = questsDe(w.esq).filter((q) => q.tipo === 1);
    /* a primeira quest com um servo que uma seguinte reutiliza */
    let par = null;
    for (let a = 0; a < qs.length && !par; a++) {
      const Fa = questPorId(qs[a].id);
      for (const [k, d] of Object.entries(Fa.papeis)) {
        if (d.de !== "fio" || d.papel === "vilao" || !obj(qs[a].papeis[k])) continue;
        const nome = qs[a].papeis[k].nome;
        for (let b = a + 1; b < qs.length && !par; b++) {
          const Fb = questPorId(qs[b].id);
          const kb = Object.keys(Fb.papeis).find((x) => Fb.papeis[x].de === "fio" && Fb.papeis[x].papel !== "vilao" && obj(qs[b].papeis[x]) && qs[b].papeis[x].nome === nome);
          if (kb) par = { qa: qs[a], qb: qs[b], Fb, kb, nome };
        }
        if (par) break;
      }
    }
    if (!par) continue;
    conta.partilhas++;
    const morre = conta.partilhas % 2 === 1;
    let E = { ...w.E, npcs: { ...w.E.npcs, [par.nome]: { nome: par.nome } } };
    E = escrever(E, { derrotados: [{ nome: par.nome, como: morre ? "morto" : "rendido" }] });
    /* a seguinte, pela conferência (a)–(d) */
    conferir(par.Fb, par.qb.papeis, E, w.mundo, par.qb.ato, morre ? [par.nome] : [], `${w.mundo.semente} · ${par.Fb.id}`, conta);
    /* e pelo motor do turno: o ato dela aberto, o livro com a queda — a quest nasce pela fiação de verdade */
    const Et = { ...E, historia: garantirHistoria({ estrutura, etapa: par.qb.ato }) };
    const r = oTurnoDasQuests(Et, { mundo: w.mundo });
    const reg2 = r && r.estado && r.estado.espinha ? garantirQuestsDaEspinha(r.estado.espinha.quests).registos.find((x) => x.id === par.Fb.id) : null;
    if (!reg2) continue;
    conta.peloMotor++;
    const quem = obj(reg2.papeis[par.kb]) ? reg2.papeis[par.kb].nome : "";
    if (morre && quem === par.nome) conta.falhas.push(`${w.mundo.semente}: o motor fez nascer ${par.Fb.id} com o servo morto`);
    if (morre && quem !== par.nome) conta.trocou++;
    if (!morre && quem === par.nome) conta.mesmoServo++;
    if (Object.keys(reg2.feitas).some((id) => atomosDe((par.Fb.etapas.find((e) => e.id === id) || {}).conclui).some((a) => (a[0] === "derrotou" || a[0] === "poupou") && papelDoAtomo(a) === par.kb)))
      conta.falhas.push(`${w.mundo.semente}: ${par.Fb.id} fechou o passo de vencer o servo no turno em que nasceu`);
    if (!(reg2.marco > 0)) conta.falhas.push(`${w.mundo.semente}: ${par.Fb.id} nasceu sem marco`);
  }
  console.log(`      ${conta.campanhas} campanhas (${ESTR.length} espinhas), ${conta.partilhas} com servo partilhado; pelo motor: ${conta.peloMotor} nasceram, ${conta.trocou} com quem ficou no lugar do morto, ${conta.mesmoServo} com o poupado de volta`);
  t("pelo menos 200 campanhas de verdade, de todas as espinhas", conta.campanhas >= 200 && ESTR.length >= 6, `${conta.campanhas}`);
  t("o servo partilhado é comum (a prova não é vazia)", conta.partilhas >= 30, `${conta.partilhas}`);
  t("o motor faz nascer a seguinte com quem ficou no lugar do morto", conta.trocou >= 10, `${conta.trocou}`);
  t("o poupado volta no papel (é o fio)", conta.mesmoServo >= 10, `${conta.mesmoServo}`);
  t("(a)–(d) e o motor valem em todas as campanhas", conta.falhas.length === 0, conta.falhas.slice(0, 6).join(" | "));
}

sec("§6 o miúdo do gênero: o ofício ao lado do nome concorda com quem ocupa o papel");
{
  const decl = { quem: { de: "elenco" }, ama: { de: "elenco", sexo: "f" } };
  t("o aposto de ofício sem a forma dos dois é apontado", J(osNomesSemForma("{quem}, mestre da guilda, não sai da porta", decl)) === J([{ papel: "quem", nome: "mestre" }]));
  t("na forma dos dois, não", osNomesSemForma("{quem}, {quem:mestre|mestra} da guilda", decl).length === 0);
  t("o papel que é de um sexo escreve à vontade", osNomesSemForma("{ama}, senhora da casa", decl).length === 0);
  t("os pares são de pessoa, nos dois sentidos", NOMES_DE_GENERO.pares["capitão"] === "capitã" && !Object.keys(NOMES_DE_GENERO.pares).includes("inteiro"));
  let achados = 0;
  for (const q of BIBLIOTECA_DE_QUESTS) {
    const andar = (x) => { if (typeof x === "string") achados += osNomesSemForma(x, q.papeis).length; else if (x && typeof x === "object") Object.values(x).forEach(andar); };
    andar(q);
  }
  t("nenhum texto da biblioteca põe um ofício de um gênero ao lado de quem qualquer um ocupa", achados === 0, `${achados}`);
}

console.log(`\na quest só se cumpre jogada: ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
