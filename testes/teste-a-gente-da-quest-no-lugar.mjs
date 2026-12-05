/* ============================================================
   A GENTE DA QUEST NO LUGAR (05/12, Pacote AC — a 27.ª sessão jogada)

   Na 27.ª, «O Enforcado de Amanhã» mandava ouvir o acusado pela grade da
   cela, e o registo punha-o em casa: a cena não o mostrava, o cartão de ir
   levava a outro sítio, e a prosa inventava o encontro. E o servo morto teve
   no lugar um Dragão Ancião, numa quest do tamanho de uma briga de rua.

   Duas classes, e esta suíte prova as duas:
     AC1 — o lugar de cada pessoa da quest sai da própria quest
           (biblioteca-de-quests.js: A_GENTE_NO_LUGAR, osLugaresDaEstrutura,
           ondeAQuestPoe, aGenteNoLugar), aplicado pelo motor quando a quest
           nasce e quando a etapa muda (quests-do-turno.js, 4b), e a cena
           mostra-a lá a qualquer hora (quem-esta-aqui.js, `daQuest`);
     AC2 — quem fica no lugar do servo que caiu cabe na quest
           (esqueleto.js#papeisDePe: a escala, a natureza, o passo).
   ============================================================ */
import { garantirFactos, anotarTurno, comOMarco } from "../src/livro-de-factos.js";
import { CONDICOES } from "../src/condicoes-da-quest.js";
import { BIBLIOTECA_DE_QUESTS, questPorId, abrirQuest, estadoDaQuest, validarQuest, PAPEIS_DA_QUEST, ESCALA_DA_FERA,
  A_GENTE_NO_LUGAR, osLugaresDaEstrutura, ondeAQuestPoe, aGenteNoLugar } from "../src/biblioteca-de-quests.js";
import { esqueletoDaCampanha, comOEsqueleto, questsDoAto, papeisDePe, O_SUCESSOR_DO_FIO, PASSO_DO_ATO } from "../src/esqueleto.js";
import { elencoDoLivro } from "../src/motor/livro-do-turno.js";
import { oTurnoDasQuests, garantirQuestsDaEspinha } from "../src/motor/quests-do-turno.js";
import { oPassoDaQuest } from "../src/a-quest-manda.js";
import { quemEstaAqui, QUEM_ESTA_AQUI_TABELA } from "../src/quem-esta-aqui.js";
import { comOAcompanhante } from "../src/o-acompanhante.js";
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
const escrever = (E, oc) => ({ ...E, factos: anotarTurno(E.factos, { ...elencoDoLivro(E, {}), ...oc }).factos });

/* ============================================================ */
sec("§1 o vocabulário: quem a etapa encontra, e onde se pisa");
t("conversar, conhecer, derrotar, poupar e encontrar são encontros frente a frente (`diante`)",
  ["conversou", "conheceu", "derrotou", "poupou", "encontrou"].every((k) => CONDICOES[k] && CONDICOES[k].diante === true));
/* a decisão da 12.ª sessão (T25/T26, teste-mestre-vivo-sessao-12): consultar é ir ter com a pessoa em casa */
t("CONSULTAR não é encontro no lugar do passo — quem é consultado está em casa (a 12.ª sessão)", !CONDICOES.consultou.diante);
t("estar num lugar é pisá-lo (`pisa`); descobri-lo não", CONDICOES.esteve.pisa === true && CONDICOES.esta_em.pisa === true && !CONDICOES.descobriu.pisa);
t("a tabela diz o campo, quem é lugar, a situação que prende e o que anda ao lado",
  A_GENTE_NO_LUGAR.campo === "onde" && J(A_GENTE_NO_LUGAR.lugar) === J(["lugar"]) && A_GENTE_NO_LUGAR.fixa.includes("cativa") && A_GENTE_NO_LUGAR.aoLado === "acompanha");

sec("§2 a estrutura da condição põe a pessoa no lugar — e só a de que a etapa depende");
const D = { cela: { de: "lugar" }, praca: { de: "lugar" }, acusado: { de: "elenco" }, juiz: { de: "elenco" }, bando: { de: "grupo" } };
t("DEPENDE: «todos(esteve cela, conversou acusado)» põe o acusado na cela",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["conversou", "papel:acusado"]], D)) === J({ acusado: "cela" }));
t("…SÓ CITA: «todos(esteve cela, consultou juiz)» não põe o juiz em lado nenhum",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["consultou", "papel:juiz"]], D)) === "{}");
t("…sem o mesmo `todos`: «algum(esteve cela, conversou acusado)» não põe ninguém",
  J(osLugaresDaEstrutura(["algum", ["esteve", "lugar:cela"], ["conversou", "papel:acusado"]], D)) === "{}");
t("…dois lugares no mesmo `todos` não dizem qual: ninguém posto",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["esteve", "lugar:praca"], ["conversou", "papel:acusado"]], D)) === "{}");
t("…descobrir o lugar não é pisá-lo: ninguém posto",
  J(osLugaresDaEstrutura(["todos", ["descobriu", "lugar:cela"], ["conversou", "papel:acusado"]], D)) === "{}");
t("…o veto (`nenhum`) não encontra ninguém",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["nenhum", ["derrotou", "papel:acusado"]]], D)) === "{}");
t("…o encontro aninhado num `algum` dentro do `todos` conta",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["algum", ["derrotou", "papel:acusado"], ["poupou", "papel:acusado"]]], D)) === J({ acusado: "cela" }));
t("…a pessoa posta em dois lugares pela mesma etapa não fica em nenhum",
  J(osLugaresDaEstrutura(["algum", ["todos", ["esteve", "lugar:cela"], ["conversou", "papel:acusado"]], ["todos", ["esteve", "lugar:praca"], ["conversou", "papel:acusado"]]], D)) === "{}");
t("…o grupo do herói não é gente da quest posta em lugares",
  J(osLugaresDaEstrutura(["todos", ["esteve", "lugar:cela"], ["conversou", "papel:bando"]], D)) === "{}");
t("lixo não estoura", J(osLugaresDaEstrutura(null, null)) === "{}" && J(osLugaresDaEstrutura(["todos", 3, null], {})) === "{}");

sec("§3 a declaração do acervo (`onde`): o papel desde que nasce, a etapa quando abre");
const ENF = questPorId("o_enforcado_de_amanha");
const CHA = questPorId("as_chaves_da_guarda");
t("o acusado do Enforcado está na cela desde que a quest nasce (o papel declara)", ENF.papeis.acusado.onde === "cela");
t("o servo das Chaves só está no quartel quando a etapa de o tirar de lá abre (a etapa declara)",
  !CHA.papeis.servo.onde && J(CHA.etapas.find((e) => e.id === "servo").onde) === J({ servo: "quartel" }));
const ruim = (f) => !validarQuest({ ...ENF, ...f }).ok;
t("a validação recusa o `onde` de papel que aponta para o que não é lugar", ruim({ papeis: { ...ENF.papeis, acusado: { ...ENF.papeis.acusado, onde: "juiz" } } }));
t("…e o `onde` num papel que não é pessoa", ruim({ papeis: { ...ENF.papeis, recibo: { ...ENF.papeis.recibo, onde: "cela" } } }));
t("…e o `onde` de etapa vazio, ou com lugar que não existe",
  ruim({ etapas: ENF.etapas.map((e, i) => (i ? e : { ...e, onde: {} })) }) && ruim({ etapas: ENF.etapas.map((e, i) => (i ? e : { ...e, onde: { acusado: "lua" } })) }));
t("a biblioteca inteira valida com as declarações", BIBLIOTECA_DE_QUESTS.every((q) => validarQuest(q).ok));

/* um registo à mão: a casa da gente, e os lugares da quest */
const papeisEnf = {
  acusado: { tipo: "pessoa", nome: "Osric Lã-Grossa", local: "A Casa do Tecelão", cidade: "Vila Alta" },
  cela: { tipo: "lugar", nome: "A Cadeia Velha", cidade: "Vila Alta" },
  juiz: { tipo: "pessoa", nome: "Dama Ilse", local: "A Cadeia Velha", cidade: "Vila Alta" },
  ruina: { tipo: "lugar", nome: "O Mercado Queimado", cidade: "Vila Alta" },
  servo: { tipo: "pessoa", nome: "Vargo, o Dente Torto", local: "O Cais", cidade: "Vila Alta" },
  recibo: { tipo: "item", nome: "o recibo meio queimado" },
};
const Renf = { id: ENF.id, tipo: ENF.tipo, inicio: 1, papeis: papeisEnf, feitas: {}, estado: "aberta", consequencias: [] };
const Evazio = { npcs: {}, factos: garantirFactos(null), dia: 1 };

sec("§4 ondeAQuestPoe e aGenteNoLugar: aberta × fechada, depende × anda ao lado");
t("ABERTA: a quest põe o acusado na cela (o papel, e a etapa de o ouvir pela grade)", J(Object.keys(ondeAQuestPoe(ENF, Renf))) === J(["acusado"]) && ondeAQuestPoe(ENF, Renf).acusado.lugar === "cela");
t("…e quando a etapa da grade fecha, é o papel que o segura na cela", J(ondeAQuestPoe(ENF, { ...Renf, feitas: { grade: { dia: 1 } } })) === J({ acusado: { lugar: "cela", de: "papel" } }));
const a1 = aGenteNoLugar(ENF, Renf, { estado: Evazio });
t("…e o registo passa a dizê-lo: o local é a cela, a cidade a dela", a1.registo.papeis.acusado.local === "A Cadeia Velha" && a1.registo.papeis.acusado.cidade === "Vila Alta");
t("…com a casa guardada para a volta (campo novo, aditivo)", J(a1.registo.papeis.acusado.casa) === J({ local: "A Casa do Tecelão", cidade: "Vila Alta" }));
t("…e diz quem mudou (o motor leva-o ao registo da gente)", a1.movidos.length === 1 && a1.movidos[0].nome === "Osric Lã-Grossa" && a1.movidos[0].pelaQuest === true);
t("…sem mutar o registo recebido", Renf.papeis.acusado.local === "A Casa do Tecelão" && !Renf.papeis.acusado.casa);
t("…e aplicar de novo não muda nada (a mesma etapa)", aGenteNoLugar(ENF, a1.registo, { estado: Evazio }).movidos.length === 0);
t("ANDA AO LADO × FICA: quem acompanha o herói não é puxado para a cela",
  aGenteNoLugar(ENF, Renf, { estado: Evazio, comigo: ["Osric Lã-Grossa"] }).registo.papeis.acusado.local === "A Casa do Tecelão");
const Emorto = escrever({ ...Evazio, npcs: { "Osric Lã-Grossa": { nome: "Osric Lã-Grossa" } }, factos: comOMarco(garantirFactos(null)) }, { derrotados: [{ nome: "Osric Lã-Grossa", como: "morto" }] });
t("…e o morto fica onde caiu", aGenteNoLugar(ENF, Renf, { estado: Emorto }).movidos.length === 0);
const fechada = { ...a1.registo, estado: "concluida" };
t("FECHADA: a quest não põe ninguém em lado nenhum", J(ondeAQuestPoe(ENF, fechada)) === "{}");
const a2 = aGenteNoLugar(ENF, fechada, { estado: Evazio });
t("…e quem ela pôs volta para casa, sem a casa guardada", a2.registo.papeis.acusado.local === "A Casa do Tecelão" && !a2.registo.papeis.acusado.casa && a2.movidos[0].pelaQuest === false);
const cativa = { ...fechada, consequencias: [{ de: "fecho", efeitos: [{ tipo: "situacao", papel: "acusado", situacao: "cativa" }] }] };
const a3 = aGenteNoLugar(ENF, cativa, { estado: Evazio });
t("…mas quem a quest deixou CATIVO fica onde a história o deixou", a3.registo.papeis.acusado.local === "A Cadeia Velha" && !a3.registo.papeis.acusado.casa);
const livre = { ...fechada, consequencias: [{ de: "fecho", efeitos: [{ tipo: "situacao", papel: "acusado", situacao: "livre" }] }] };
t("…e o LIBERTO (situação que não prende) volta", aGenteNoLugar(ENF, livre, { estado: Evazio }).registo.papeis.acusado.local === "A Casa do Tecelão");
/* a etapa: as Chaves, o servo no quartel só quando a etapa de o tirar abre */
const papeisCha = {
  quartel: { tipo: "lugar", nome: "O Quartel da Ponte", cidade: "Vila Alta" },
  capitao: { tipo: "pessoa", nome: "Capitão Rurik", local: "O Quartel da Ponte", cidade: "Vila Alta" },
  sargento: { tipo: "pessoa", nome: "Sargento Mabli", local: "A Muralha", cidade: "Vila Alta" },
  servo: { tipo: "pessoa", nome: "Bertel Dedo-Leve", local: "A Taberna do Rato", cidade: "Vila Alta" },
};
const Rcha = { id: CHA.id, tipo: CHA.tipo, inicio: 1, papeis: papeisCha, feitas: {}, estado: "aberta", consequencias: [] };
const feitas = (n) => Object.fromEntries(CHA.etapas.slice(0, n).map((e) => [e.id, { dia: 1, ramo: null, variante: null }]));
t("ETAPA FECHADA × ABERTA: antes da etapa do servo, ele está onde sempre esteve", !ondeAQuestPoe(CHA, Rcha).servo);
const Rcha2 = { ...Rcha, feitas: feitas(2) };
t("…com ela aberta, a quest põe-no no quartel (a etapa)", J(ondeAQuestPoe(CHA, Rcha2).servo) === J({ lugar: "quartel", de: "etapa" }));
t("…e o registo diz o quartel", aGenteNoLugar(CHA, Rcha2, { estado: Evazio }).registo.papeis.servo.local === "O Quartel da Ponte");
const Rcha3 = { ...aGenteNoLugar(CHA, Rcha2, { estado: Evazio }).registo, feitas: feitas(3) };
t("…e a etapa seguinte não o devolve a meio da quest: a etapa aberta leva-o, e ele fica", aGenteNoLugar(CHA, Rcha3, { estado: Evazio }).registo.papeis.servo.local === "O Quartel da Ponte");
t("lixo não estoura", J(ondeAQuestPoe(null, null)) === "{}" && aGenteNoLugar("nao_existe", null, null).movidos.length === 0 && aGenteNoLugar(ENF, { id: "outra" }).movidos.length === 0);

sec("§5 a cena: quem a quest pôs no lugar está lá a qualquer hora, e não no posto da base");
{
  const A = "Monte Profundo";
  const mapa = { cidades: [{ nome: A, x: 0, y: 0 }], rotas: [] };
  const gente = [{ nome: "Ivarr Voz-Grave", local: "O Mercado de Cordas" }, { nome: "Fenna Sem-Medo", local: "A Roda dos Insones" }];
  const lugares = [{ nome: "O Mercado de Cordas", onde: "dentro" }, { nome: "A Roda dos Insones", onde: "dentro" }];
  const naCena = (npcs, sitio, m) => quemEstaAqui({ npcs, cidadeAtual: A, mapa, grupo: [], lugares, gente, lugar: { nome: sitio, distancia: "dentro" }, relogio: { semente: "ac", dia: 3, minuto: m, cidade: A, mapa } });
  const horas = [60, 300, 540, 780, 1020, 1260];
  const pelaQuest = { "Ivarr Voz-Grave": { nome: "Ivarr Voz-Grave", local: `A Roda dos Insones, em ${A}`, daQuest: "o_enforcado_de_amanha", antesDaQuest: { local: "O Mercado de Cordas" } } };
  const semQuest = { "Ivarr Voz-Grave": { nome: "Ivarr Voz-Grave", local: `A Roda dos Insones, em ${A}` } };
  t("DA QUEST: o Ivarr está na Roda a toda hora (seis horas do dia)", horas.every((m) => naCena(pelaQuest, "A Roda dos Insones", m).doSitio.some((x) => x.nome === "Ivarr Voz-Grave")));
  t("…e não no Mercado, o posto dele na base", horas.every((m) => !naCena(pelaQuest, "O Mercado de Cordas", m).doSitio.some((x) => x.nome === "Ivarr Voz-Grave")));
  t("SEM A QUEST: o registo que só diz a Roda não vence o posto da base (a regra de sempre)",
    !naCena(semQuest, "A Roda dos Insones", 780).doSitio.some((x) => x.nome === "Ivarr Voz-Grave"));
  /* quem o herói ainda não conhece: o elenco do passo da quest (a-quest-manda.js, `noLugar`) */
  const passo = (noLugar, escondido = false) => [{ quest: "q", elenco: [{ nome: "Ivarr Voz-Grave", papel: "acusado", onde: "A Roda dos Insones", sabido: false, escondido, ...(noLugar ? { noLugar: true } : {}) }] }];
  const comPasso = (ps, sitio, m) => quemEstaAqui({ npcs: {}, cidadeAtual: A, mapa, grupo: [], lugares, gente, passos: ps, lugar: { nome: sitio, distancia: "dentro" }, relogio: { semente: "ac", dia: 3, minuto: m, cidade: A, mapa } });
  t("DESCONHECIDO POSTO: quem a quest pôs na Roda e o herói não conhece está lá a toda hora", horas.every((m) => comPasso(passo(true), "A Roda dos Insones", m).doSitio.some((x) => x.nome === "Ivarr Voz-Grave")));
  t("…e não no posto da base", horas.every((m) => !comPasso(passo(true), "O Mercado de Cordas", m).doSitio.some((x) => x.nome === "Ivarr Voz-Grave")));
  t("…o elenco que só CITA o paradeiro (sem a quest o ter posto) não põe ninguém na Roda", !comPasso(passo(false), "A Roda dos Insones", 780).doSitio.some((x) => x.nome === "Ivarr Voz-Grave"));
  t("…e a gente do vilão que o herói ainda não viu não entra por aqui", !comPasso(passo(true, true), "A Roda dos Insones", 780).doSitio.some((x) => x.nome === "Ivarr Voz-Grave"));
  t("…e a Fenna, que a quest não tocou, continua a ser da hora dela", J(horas.map((m) => naCena(pelaQuest, "A Roda dos Insones", m).doSitio.some((x) => x.nome === "Fenna Sem-Medo")))
    === J(horas.map((m) => naCena({}, "A Roda dos Insones", m).doSitio.some((x) => x.nome === "Fenna Sem-Medo"))));
}

/* ============================================================ */
/* um mundo de verdade, pela semente (a régua de teste-a-quest-so-se-cumpre-jogada) */
const ESTR = ESTRUTURAS.filter((e) => e && e.espinha !== false).map((e) => e.id);
function oMundo(semente, estrutura) {
  try {
    const mapa = gerarGeografia(semente, null, null);
    const espinha0 = estenderEspinha({ semente, mapa, estrutura, cidadeInicial: mapa.cidades[0].nome, antecedente: "soldado", dia: 1 });
    const nucleo = nucleoDaCampanha(semente, mapa, { espinha: espinha0, antecedente: "soldado", grupo: [] });
    const esq = esqueletoDaCampanha({ semente, mapa, espinha: espinha0, antecedente: "soldado", nucleo, chefes: chefesDoMundo(semente, mapa) });
    if (!esq) return null;
    const E = { espinha: comOEsqueleto(espinha0, esq), historia: garantirHistoria({ estrutura, etapa: 0 }), mapa, cidadeAtual: mapa.cidades[0].nome, lugar: null, jornada: null, personagem: { nome: "Vera", grupo: [], inventario: [], moedas: 100 }, npcs: {}, canone: {}, factos: garantirFactos(null), saber: [], dia: 1, npcTurno: 0 };
    return { E, esq, mundo: { semente } };
  } catch { return null; }
}
function questsDe(esq) {
  const out = [];
  for (const a of esq.atos) for (const q of questsDoAto(esq, a.ato)) out.push({ ...q, ato: a.ato });
  return out;
}
function comAGente(E, F, papeis) {
  const npcs = { ...E.npcs };
  for (const [k, d] of Object.entries(F.papeis)) {
    const p = obj(papeis[k]);
    if (p && p.nome && PAPEIS_DA_QUEST[d.de].tipo === "pessoa" && d.de !== "grupo") npcs[p.nome] = { nome: p.nome, ...(p.local ? { local: p.local } : {}), ...(p.cidade ? { cidade: p.cidade } : {}) };
  }
  return { ...E, npcs };
}
const daGente = (F, k) => obj(F.papeis[k]) && PAPEIS_DA_QUEST[F.papeis[k].de].tipo === "pessoa" && F.papeis[k].de !== "grupo";

sec("§6 o motor do turno: a quest nasce e põe a gente no lugar; o registo da gente acompanha; a volta");
{
  let caso = null;
  for (let k = 0; k < 80 && !caso; k++) {
    const w = oMundo(`AC6|${k}`, ESTR[k % ESTR.length]);
    if (!w) continue;
    const r0 = oTurnoDasQuests(w.E, { mundo: w.mundo });
    const r = r0 && { ...r0, estado: { ...w.E, ...r0.estado } };
    const regs = r && r.estado.espinha ? garantirQuestsDaEspinha(r.estado.espinha.quests).registos : [];
    for (const R of regs) {
      const F = questPorId(R.id);
      const k2 = Object.keys(R.papeis).find((x) => obj(R.papeis[x]) && obj(R.papeis[x].casa) && daGente(F, x));
      if (k2) { caso = { w, r, R, F, k: k2 }; break; }
    }
  }
  t("há campanha cuja primeira quest põe alguém no lugar (o caso existe)", !!caso);
  if (caso) {
    const { w, R, F, k } = caso;
    const p = R.papeis[k], onde = ondeAQuestPoe(F, R)[k];
    t("a quest nasce com a pessoa no lugar que ela mesma diz", !!onde && p.local === R.papeis[onde.lugar].nome, `${F.id}.${k}: ${p.local}`);
    /* o herói conhece-a depois: o registo da gente passa a dizer o lugar da quest, com a marca */
    const E2 = comAGente(caso.r.estado, F, { [k]: { ...p, local: p.casa.local, cidade: p.casa.cidade } });
    const r2 = { estado: { ...E2, ...oTurnoDasQuests(E2, { mundo: w.mundo }).estado } };
    const n2 = r2.estado.npcs[p.nome];
    t("quem o herói conhece depois de a quest o pôr no lugar: o registo da gente diz o lugar", !!n2 && String(n2.local).startsWith(p.local), n2 && n2.local);
    t("…com a marca da quest e a casa de antes (campos novos)", !!n2 && n2.daQuest === F.id && obj(n2.antesDaQuest) && n2.antesDaQuest.local === p.casa.local);
    t("…e a corrida seguinte, sem nada mudar, não mexe em nada", !oTurnoDasQuests(r2.estado, { mundo: w.mundo }).estado.npcs);
    /* o mesmo ponto da quest: quem o herói deixou noutro sítio fica lá (a quest não o arranca a cada turno) */
    const Eoutro = { ...r2.estado, npcs: { ...r2.estado.npcs, [p.nome]: { ...n2, local: "A Praça das Fontes" } } };
    t("O MESMO PONTO: quem ficou noutro sítio não é arrancado de lá a cada turno", !oTurnoDasQuests(Eoutro, { mundo: w.mundo }).estado.npcs);
    /* o save de antes do Pacote AC: o registo sem o ponto e sem a casa — a gente é posta no primeiro turno */
    const Qv = garantirQuestsDaEspinha(caso.r.estado.espinha.quests);
    const velho = Qv.registos.map((x) => (x.id !== F.id ? x : (() => { const { lugarDaGente: _p, ...r } = x; return { ...r, papeis: { ...r.papeis, [k]: { ...(() => { const { casa: _c, ...q } = r.papeis[k]; return q; })(), ...(p.casa.local ? { local: p.casa.local } : {}) } } }; })()));
    const Ev = { ...caso.r.estado, espinha: { ...caso.r.estado.espinha, quests: { ...caso.r.estado.espinha.quests, registos: velho } } };
    const rv = oTurnoDasQuests(Ev, { mundo: w.mundo });
    const Rv0 = rv.estado.espinha ? garantirQuestsDaEspinha(rv.estado.espinha.quests).registos.find((x) => x.id === F.id) : null;
    t("O SAVE DE ANTES: a quest que já estava aberta põe a gente no lugar no primeiro turno", !!Rv0 && Rv0.papeis[k].local === p.local && typeof Rv0.lugarDaGente === "string");
    /* a quest fecha (fora desta corrida): a volta para casa */
    const Q = garantirQuestsDaEspinha(r2.estado.espinha.quests);
    const Ef = { ...r2.estado, espinha: { ...r2.estado.espinha, quests: { ...r2.estado.espinha.quests, registos: Q.registos.map((x) => (x.id === F.id ? { ...x, estado: "falhada", fechouEm: 2 } : x)) } } };
    const r3 = { estado: { ...Ef, ...oTurnoDasQuests(Ef, { mundo: w.mundo }).estado } };
    const n3 = r3.estado.npcs[p.nome];
    const R3 = garantirQuestsDaEspinha(r3.estado.espinha.quests).registos.find((x) => x.id === F.id);
    t("FECHADA: a pessoa volta para a casa de antes, no registo da gente", !!n3 && n3.local === p.casa.local && !n3.daQuest && !n3.antesDaQuest, n3 && J({ n3, casa: p.casa, n2, R3: R3 && R3.papeis[k] }));
    t("…e no da quest, sem a casa guardada", !!R3 && R3.papeis[k].local === p.casa.local && !R3.papeis[k].casa);
    /* quem acompanha o herói não é puxado: a quest nasce com ele ao lado */
    const Ea = { ...w.E, personagem: comOAcompanhante(w.E.personagem, { nome: p.nome, quest: "outra", papel: "x", dia: 1 }) };
    const ra = { estado: { ...Ea, ...oTurnoDasQuests(Ea, { mundo: w.mundo }).estado } };
    const Ra = garantirQuestsDaEspinha(ra.estado.espinha.quests).registos.find((x) => x.id === F.id);
    t("ANDA AO LADO: quem acompanha o herói não é arrancado de junto dele", !!Ra && !obj(Ra.papeis[k].casa) && Ra.papeis[k].local === p.casa.local, Ra && J(Ra.papeis[k]));
  }
}

sec("§7 quem fica no lugar do servo que caiu cabe na quest (AC2)");
{
  const semente = "AC2|0";
  const mapa = gerarGeografia(semente, null, null);
  const chefes = chefesDoMundo(semente, mapa);
  const por = (f) => chefes.find(f);
  const lendaria = por((c) => c.linha !== "principal" && c.especie && !c.nome.includes(",") && c.ameaca === "lendario");
  const pequena = por((c) => c.linha !== "principal" && c.especie && !c.nome.includes(",") && c.ameaca === "competente");
  const gente = por((c) => c.linha !== "principal" && c.nome.includes(", "));
  t("o mundo do caso tem uma fera lendária, uma fera pequena e uma pessoa entre os servos", !!lendaria && !!pequena && !!gente);
  const kEnf = "servo";
  const papeis0 = { ...papeisEnf, servo: { tipo: "pessoa", nome: gente.nome } };
  const mundoC = { semente, mapa };
  const comServos = (ts) => {
    const espinha = { semente, atos: [{}, {}, {}, {}, {}], fio: { antagonista: chefes[0].nome, vilao: { tenentes: ts.map((x, i) => ({ papel: `tenente_${i + 1}`, nome: x.nome, passo: x.passo || 1 })) } } };
    const E = { npcs: Object.fromEntries(ts.map((x) => [x.nome, { nome: x.nome }])), factos: comOMarco(garantirFactos(null)), dia: 1, espinha, mapa };
    return escrever(E, { derrotados: [{ nome: gente.nome, como: "morto" }] });
  };
  const DE_FOGO = BIBLIOTECA_DE_QUESTS.find((q) => ESCALA_DA_FERA[q.temperatura].includes("lendario") && Object.entries(q.papeis).some(([, d]) => d.de === "fio" && d.papel !== "vilao" && arr(d.aceita).includes("fera") && arr(d.aceita).includes("gente")));
  const kFogo = Object.keys(DE_FOGO.papeis).find((x) => DE_FOGO.papeis[x].de === "fio" && DE_FOGO.papeis[x].papel !== "vilao");
  const papeisFogo = Object.fromEntries(Object.entries(DE_FOGO.papeis).map(([x, d]) => [x, PAPEIS_DA_QUEST[d.de].tipo === "pessoa" ? { nome: x === kFogo ? gente.nome : `Gente ${x}` } : { nome: `Sítio ${x}`, cidade: "Vila Alta" }]));
  /* a 27.ª: a quest de chama, o servo de gente morto, e o Dragão Ancião vivo entre os servos */
  const Ech = comServos([gente, lendaria]);
  const vch = papeisDePe(ENF, papeis0, Ech, { mundo: mundoC, ato: 2 });
  t("CHAMA: a fera lendária não entra no lugar do servo de uma quest de chama (o defeito da 27.ª)", !!vch && vch.papeis[kEnf].nome !== lendaria.nome, vch && vch.papeis[kEnf].nome);
  t("…e sem outro servo que caiba, nasce um sucessor pela semente", !!vch && !chefes.some((c) => c.nome === vch.papeis[kEnf].nome) && ["mulher", "homem"].includes(vch.papeis[kEnf].genero));
  const vfo = papeisDePe(DE_FOGO, papeisFogo, comServos([gente, lendaria]), { mundo: mundoC, ato: 2 });
  t(`FOGUEIRA × CHAMA: na quest do tamanho dela (${DE_FOGO.id}), a mesma fera lendária entra`, !!vfo && vfo.papeis[kFogo].nome === lendaria.nome, vfo && vfo.papeis[kFogo].nome);
  const vpe = papeisDePe(ENF, papeis0, comServos([gente, lendaria, pequena]), { mundo: mundoC, ato: 2 });
  t("CHAMA com uma fera pequena viva: entra a pequena, e não a lendária", !!vpe && vpe.papeis[kEnf].nome === pequena.nome, vpe && vpe.papeis[kEnf].nome);
  /* a natureza que não se prova */
  const vdes = papeisDePe(ENF, papeis0, comServos([gente, { nome: "Bruxa do Pântano" }]), { mundo: mundoC, ato: 2 });
  t("o servo que nenhum chefe do mundo conhece, sem título, não entra (não se prova o tamanho)", !!vdes && vdes.papeis[kEnf].nome !== "Bruxa do Pântano");
  const vtit = papeisDePe(ENF, papeis0, comServos([gente, { nome: "Selma Noite-Fria, a Mão Cinzenta" }]), { mundo: mundoC, ato: 2 });
  t("…e o que traz título («Nome, Título») é gente, e entra", !!vtit && vtit.papeis[kEnf].nome === "Selma Noite-Fria, a Mão Cinzenta");
  t("a tabela diz a natureza que não se sabe (não é nenhuma)", O_SUCESSOR_DO_FIO.desconhecido === "");
  /* o passo do ato primeiro */
  const passos = PASSO_DO_ATO[5];
  const doisServos = [gente, { nome: "Vargo, o Dente Torto", passo: passos[1] }, { nome: "Selma Noite-Fria, a Mão Cinzenta", passo: passos[3] }];
  const quem = (ato, s) => { const v = papeisDePe(ENF, papeis0, comServos(doisServos), { mundo: { ...mundoC, semente: s }, ato }); return v && v.papeis[kEnf].nome; };
  t("o servo do passo do ato entra primeiro, qualquer que seja a semente",
    ["s1", "s2", "s3", "s4", "s5", "s6"].every((s) => quem(1, s) === "Vargo, o Dente Torto" && quem(3, s) === "Selma Noite-Fria, a Mão Cinzenta"), ["s1", "s2", "s3"].map((s) => `${quem(1, s)}/${quem(3, s)}`).join(" "));
}

sec("§8 a biblioteca em campanhas de verdade: (a) no lugar, (b) alcançável, (c) em cena a qualquer hora, (d) o texto diz o mesmo sítio, (e) ninguém preso no fecho, (f) quem fica no lugar cabe");
{
  const conta = { campanhas: 0, quests: 0, etapas: 0, postos: 0, dependentes: 0, cartoes: 0, cenas: 0, desconhecidos: 0, textos: 0, fechos: 0, aoLado: 0, trocas: 0, falhas: [] };
  const falha = (s) => { if (conta.falhas.length < 40) conta.falhas.push(s); };
  const horas = [60, 420, 780, 1140];
  for (let n = 0; n < 220; n++) {
    const est = ESTR[n % ESTR.length];
    const w = oMundo(`AC8|${n}`, est);
    if (!w) continue;
    conta.campanhas++;
    const cidades = new Set(arr(w.E.mapa.cidades).map((c) => c.nome));
    const chefes = chefesDoMundo(w.mundo.semente, w.E.mapa);
    for (const q of questsDe(w.esq)) {
      const F = questPorId(q.id);
      if (!F) continue;
      const E = { ...w.E, factos: comOMarco(w.E.factos) };
      const v = papeisDePe(F, q.papeis, E, { mundo: w.mundo, ato: q.ato });
      if (!v) continue;
      const Eg = comAGente(E, F, v.papeis);
      const R = abrirQuest(F, { estado: Eg, papeis: v.papeis, mundo: w.mundo });
      if (!R) continue;
      conta.quests++;
      let Rv = R;
      for (let i = 0; i < F.etapas.length; i++) {
        const e = F.etapas[i];
        const Ri = { ...Rv, feitas: Object.fromEntries(F.etapas.slice(0, i).map((x) => [x.id, { dia: 1, ramo: null, variante: null }])), acesas: { ...Rv.acesas, ...Object.fromEntries(F.etapas.slice(0, i + 1).map((x) => [x.id, 1])) } };
        const quer = ondeAQuestPoe(F, Ri);
        const g = aGenteNoLugar(F, Ri, { estado: Eg, mundo: w.mundo });
        Rv = g.registo;
        conta.etapas++;
        const rot = `${w.mundo.semente} · ${F.id} · ${e.id}`;
        for (const [k, o] of Object.entries(quer)) {
          const p = obj(Rv.papeis[k]), l = obj(Rv.papeis[o.lugar]);
          if (!p || !p.nome) continue;
          conta.postos++;
          if (o.de === "estrutura") conta.dependentes++;
          /* (a) no lugar */
          if (!l || !l.nome || p.local !== l.nome) { falha(`${rot}: (a) ${k} em «${p.local}», e a quest diz {${o.lugar}} «${l && l.nome}»`); continue; }
          /* (b) alcançável: o lugar existe numa cidade do mapa, e o cartão de ir aponta para lá */
          if (l.cidade && !cidades.has(l.cidade)) falha(`${rot}: (b) {${o.lugar}} numa cidade fora do mapa: ${l.cidade}`);
          let passo = null;
          try { passo = oPassoDaQuest(F, Rv, { estado: Eg, mundo: w.mundo }); } catch { passo = null; }
          const noCartao = passo ? arr(passo.quem).find((x) => x.papel === k) : null;
          if (noCartao) { conta.cartoes++; if (noCartao.onde !== l.nome) falha(`${rot}: (b) o cartão de ir leva ${k} a «${noCartao.onde}», e não a «${l.nome}»`); }
          /* (c) em cena a qualquer hora, com o registo da gente que o motor escreve */
          const cid = l.cidade || p.cidade || w.E.cidadeAtual;
          const npcs = { [p.nome]: { nome: p.nome, local: `${l.nome}, em ${cid}`, daQuest: F.id } };
          const lugares = [{ nome: l.nome, onde: "dentro" }];
          const todas = horas.every((m) => {
            const qa = quemEstaAqui({ npcs, cidadeAtual: cid, mapa: w.E.mapa, grupo: [], lugares, gente: [], lugar: { nome: l.nome, distancia: "dentro" }, relogio: { semente: w.mundo.semente, dia: 2, minuto: m, cidade: cid, mapa: w.E.mapa } });
            return qa.doSitio.some((x) => x.nome === p.nome) || qa.doSitio.length >= QUEM_ESTA_AQUI_TABELA.doSitio.max;
          });
          conta.cenas++;
          if (!todas) falha(`${rot}: (c) ${p.nome} não está em cena em «${l.nome}» a alguma hora`);
          /* (c') e quem o herói ainda não conhece, pelo elenco do passo de verdade (o que a pauta e a tela passam) */
          const doElenco = passo ? arr(passo.elenco).find((x) => x.papel === k) : null;
          if (doElenco && obj(p.casa) && !doElenco.escondido) {
            conta.desconhecidos++;
            const sem = horas.every((m) => {
              const qa = quemEstaAqui({ npcs: {}, cidadeAtual: cid, mapa: w.E.mapa, grupo: [], lugares, gente: [], passos: [passo], lugar: { nome: l.nome, distancia: "dentro" }, relogio: { semente: w.mundo.semente, dia: 2, minuto: m, cidade: cid, mapa: w.E.mapa } });
              return qa.doSitio.some((x) => x.nome === p.nome) || qa.doPasso.some((x) => x.nome === p.nome) || qa.doSitio.length >= QUEM_ESTA_AQUI_TABELA.doSitio.max;
            });
            if (!sem) falha(`${rot}: (c') ${p.nome}, que o herói não conhece, não está em cena em «${l.nome}» a alguma hora`);
          }
          /* (d) o texto da etapa que cita a pessoa e um lugar cita o lugar onde ela está */
          for (const f of String(e.texto).split(/(?<=[.!?;])\s+/)) {
            const cit = [...f.matchAll(/\{([a-z0-9_]+)/g)].map((x) => x[1]);
            const ls = cit.filter((x) => obj(F.papeis[x]) && A_GENTE_NO_LUGAR.lugar.includes(F.papeis[x].de));
            if (!cit.includes(k) || !ls.length) continue;
            conta.textos++;
            if (!ls.includes(o.lugar)) falha(`${rot}: (d) «${f}» põe ${k} em {${ls.join("}/{")}} e a quest em {${o.lugar}}`);
          }
          let vista = null;
          try { vista = estadoDaQuest(F, Rv, { estado: Eg, mundo: w.mundo }); } catch { vista = null; }
          if (vista && vista.etapa === e.id && vista.etapaTexto && new RegExp(`\\{${o.lugar}\\}`).test(e.texto) && !vista.etapaTexto.includes(l.nome.replace(/^(o|a|os|as)\s+/i, ""))) falha(`${rot}: (d) o texto montado não diz «${l.nome}»: ${vista.etapaTexto}`);
          /* quem anda com o herói não é puxado */
          const ao = aGenteNoLugar(F, Ri, { estado: Eg, mundo: w.mundo, comigo: [p.nome] });
          conta.aoLado++;
          if (ao.registo.papeis[k].local !== obj(Ri.papeis[k]).local) falha(`${rot}: quem acompanha (${k}) foi puxado`);
        }
      }
      /* (e) no fecho, ninguém fica preso onde a quest o pôs (a não ser o cativo, que §4 prova) */
      const fim = aGenteNoLugar(F, { ...Rv, estado: "concluida", consequencias: [] }, { estado: Eg, mundo: w.mundo });
      conta.fechos++;
      for (const k of Object.keys(F.papeis)) {
        const p = obj(fim.registo.papeis[k]);
        if (!p || !daGente(F, k)) continue;
        if (obj(p.casa)) falha(`${w.mundo.semente} · ${F.id}: (e) ${k} ficou com a casa guardada depois do fecho`);
        if (p.local !== obj(R.papeis[k]).local) falha(`${w.mundo.semente} · ${F.id}: (e) ${k} não voltou: «${p.local}» ≠ «${obj(R.papeis[k]).local}»`);
      }
      /* (f) o servo do fio morto: quem fica no lugar cabe na quest */
      for (const [k, d] of Object.entries(F.papeis)) {
        if (d.de !== "fio" || d.papel === "vilao" || !obj(R.papeis[k])) continue;
        const nome = R.papeis[k].nome;
        const Em = escrever({ ...E, npcs: { ...E.npcs, [nome]: { nome } } }, { derrotados: [{ nome, como: "morto" }] });
        const vm = papeisDePe(F, R.papeis, Em, { mundo: w.mundo, ato: q.ato });
        if (!vm) continue;
        const novo = vm.papeis[k].nome;
        if (novo === nome) { falha(`${w.mundo.semente} · ${F.id}: (f) o morto ficou no papel`); continue; }
        conta.trocas++;
        const c = chefes.find((x) => x.nome === novo);
        const fera = c && c.especie && !c.nome.includes(",") && c.nome.startsWith(c.especie);
        const aceita = arr(d.aceita).length ? d.aceita : PAPEIS_DA_QUEST.fio.aceita;
        if (fera && !aceita.includes("fera")) falha(`${w.mundo.semente} · ${F.id}: (f) uma fera (${novo}) num papel que não a aceita`);
        if (fera && !ESCALA_DA_FERA[F.temperatura].includes(c.ameaca)) falha(`${w.mundo.semente} · ${F.id}: (f) ${novo} (${c.ameaca}) não cabe numa quest de ${F.temperatura}`);
        if (!c && !aceita.includes("gente")) falha(`${w.mundo.semente} · ${F.id}: (f) sucessor de gente num papel só de fera`);
      }
    }
  }
  console.log(`      ${conta.campanhas} campanhas (${ESTR.length} espinhas), ${conta.quests} quests, ${conta.etapas} etapas; ${conta.postos} pessoas postas (${conta.dependentes} pela estrutura), ${conta.cartoes} cartões, ${conta.cenas} cenas × ${horas.length} horas (${conta.desconhecidos} de quem o herói não conhece), ${conta.textos} frases, ${conta.fechos} fechos, ${conta.trocas} servos trocados`);
  t("pelo menos 200 campanhas de verdade, de todas as espinhas", conta.campanhas >= 200 && ESTR.length >= 6, `${conta.campanhas}`);
  t("a prova não é vazia: gente posta pela estrutura e pela declaração, cartões, frases e trocas",
    conta.dependentes >= 100 && conta.postos - conta.dependentes >= 100 && conta.cartoes >= 50 && conta.textos >= 50 && conta.trocas >= 50, J({ d: conta.dependentes, p: conta.postos, c: conta.cartoes, t: conta.textos, f: conta.trocas }));
  t("(a)–(f) valem em todas as campanhas", conta.falhas.length === 0, conta.falhas.slice(0, 8).join(" | "));
}

console.log(`\na gente da quest no lugar: ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
