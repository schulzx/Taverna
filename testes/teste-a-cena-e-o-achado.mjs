/* A CENA E O ACHADO (05/12/2026, Pacote AE do lote da 21.ª — a 27.ª sessão). Prova as quatro classes com casos
   inéditos (nenhum nome, número ou frase da sessão):
     AE1 — uma pessoa é um id: quem viaja com você nunca leva rótulo de homônimo e nunca entra duas vezes; os
           homônimos de verdade continuam duas pessoas; à fogueira senta quem a cena tem (src/quem-esta-aqui.js,
           src/a-cena-e-o-achado.js#osDaRoda);
     AE2 — o dado é a entrada única: a falha que vira a essencial diz o preço da carta, sem «não encontra», sem o
           escondido e sem o XP do segredo (src/a-cena-e-o-achado.js#oDadoEAAchado, src/feito-do-sistema.js,
           src/motor/quests-do-turno.js `escondidoPerdido`);
     AE3 — ouvir é falar: nomear numa frase de ir não é conversa; o que a pessoa conta vai à tela
           (src/motor/ficha-de-ator.js#comQuemAFraseConversa, src/motor/o-balanco-do-turno.js);
     AE4 — o recolher da tela da vitória é do turno da vitória (src/o-fato-no-seu-turno.js#oRecolhimentoDaVitoria);
   e o achado do AB (o artigo não faz outro lugar: src/mundo-base.js#chaveDoLugar) e os miúdos que se consertaram
   (o gênero do «Poupar», o «ou» que repete o alvo). A fiação do App, por âncora. O caminho jogado está na
   bancada: frases-da-cena-e-do-achado.json. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { A_CENA_E_O_ACHADO, oDadoEAAchado, osDaRoda } from "../src/a-cena-e-o-achado.js";
import { ROTULO_DO_HOMONIMO, rotulosDosHomonimos, comRotuloDoHomonimo, osPresentesDaCena } from "../src/quem-esta-aqui.js";
import { FEITO_DO_SISTEMA, osFactosDoTurno, oFeitoDoTurno, lembrarOsFeitos } from "../src/feito-do-sistema.js";
import { O_FATO_NO_SEU_TURNO, oRecolhimentoDaVitoria, oRecolhimentoVaiANota } from "../src/o-fato-no-seu-turno.js";
import { comQuemAFraseConversa } from "../src/motor/ficha-de-ator.js";
import { O_BALANCO_DO_TURNO, oRetratoDoMundo, oBalancoDoTurno } from "../src/motor/o-balanco-do-turno.js";
import { CONSEQUENCIA_DO_GOLPE_FINAL, aConsequenciaDoGolpe } from "../src/golpe-final.js";
import { CONDICOES, LIMITES_DA_CONDICAO, julgarEtapa } from "../src/condicoes-da-quest.js";
import { chaveDoLugar, locaisDaCidade } from "../src/mundo-base.js";
import { garantirQuestsDaEspinha, oTurnoDasQuests } from "../src/motor/quests-do-turno.js";
import { achadoEscondido } from "../src/espolios.js";
import { esqueletoDaCampanha, comOEsqueleto } from "../src/esqueleto.js";
import { BIBLIOTECA_DE_QUESTS, questPorId } from "../src/biblioteca-de-quests.js";
import { garantirHistoria } from "../src/historia.js";
import { gerarGeografia } from "../src/geografia.js";
import { estenderEspinha } from "../src/saga.js";
import { nucleoDaCampanha } from "../src/nucleo.js";
import { chefesDoMundo } from "../src/mundo-base.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { anotarOLivro } from "../src/motor/livro-do-turno.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const APP = fs.readFileSync(path.join(AQUI, "..", "src", "App.jsx"), "utf8");
let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------------------------------------------------------------- AE1 */
sec("1. AE1 — uma pessoa é um id: o grupo não leva rótulo, e não entra duas vezes");
{
  const G = ROTULO_DO_HOMONIMO.motivoDoGrupo;
  const comp = { id: "grupo:Odete Frontal", nome: "Odete Frontal", motivo: G, papel: "erudita" };
  const outra = { id: "Vila Rasa|taverna|2", nome: "Odete", papel: "copeira" };
  const r = rotulosDosHomonimos([comp, outra]);
  t("a companheira (nome inteiro) e a copeira (só o primeiro nome): a copeira leva o rótulo, a companheira não", r.size === 1 && r.has(outra.id) && !r.has(comp.id), J([...r]));
  t("…e o rótulo da outra nunca é o nome da companheira", r.get(outra.id) && r.get(outra.id) !== comp.nome, J([...r]));
  const r2 = rotulosDosHomonimos([{ id: "g", nome: "Silvano Prado", comVoce: true }, { id: "x", nome: "Silvano", papel: "barqueiro" }]);
  t("a marca `comVoce` vale o mesmo que o motivo do grupo", !r2.has("g") && r2.has("x"));
  const r3 = rotulosDosHomonimos([{ id: "a", nome: "Brás", papel: "ferreiro" }, { id: "b", nome: "Brás", papel: "pastor" }]);
  t("homônimos de verdade (ids diferentes, nenhum do grupo) continuam duas pessoas, cada uma com o seu rótulo", r3.size === 2 && r3.get("a") !== r3.get("b"), J([...r3]));
  const q = comRotuloDoHomonimo({ porId: true, aqui: [comp, outra] });
  t("o EM CENA: a companheira sai com o nome dela, a copeira com o rótulo", q.aqui[0].nome === "Odete Frontal" && q.aqui[1].nome !== "Odete" && /Odete/.test(q.aqui[1].nome), J(q.aqui.map((x) => x.nome)));
  const qp = comRotuloDoHomonimo({ porId: true, aqui: [{ id: "c1", nome: "Rui Mattos", papel: "guarda" }], doPasso: [{ id: "c2", nome: "Rui", papel: "aprendiz" }] });
  t("quem a quest trouxe (doPasso) e um da gente do lugar com o mesmo primeiro nome: os dois rotulados, dois ids", qp.aqui[0].nome !== qp.doPasso[0].nome && qp.aqui[0].nomeProprio === "Rui Mattos", J([qp.aqui[0].nome, qp.doPasso[0].nome]));
  const L = [
    { tipo: "pessoa", nome: "Odete Frontal", aqui: true, id: "grupo:Odete Frontal", deOnde: "grupo", comigo: true },
    { tipo: "pessoa", nome: "Odete Frontal", aqui: true, id: "Vila Rasa|biblioteca|0" },
    { tipo: "pessoa", nome: "Odete", aqui: true, id: outra.id },
  ];
  const P = osPresentesDaCena(L);
  t("a lista de presentes: a companheira que vem do grupo e do registo com outro id é UMA", P.filter((p) => p.nome === "Odete Frontal").length === 1, J(P));
  t("…e a copeira do mesmo primeiro nome continua lá (é outra pessoa)", P.some((p) => p.nome === "Odete"), J(P));
  const P2 = osPresentesDaCena([{ tipo: "pessoa", nome: "Brás", aqui: true, id: "a" }, { tipo: "pessoa", nome: "Brás", aqui: true, id: "b" }]);
  t("o par: dois Brás de ids diferentes, sem grupo, são dois", P2.length === 2);
  const P3 = osPresentesDaCena([{ tipo: "pessoa", nome: "Ana Lis", aqui: true }, { tipo: "pessoa", nome: "Ana Lis", aqui: true }]);
  t("sem id dos dois lados, o mesmo nome é a mesma pessoa (como antes)", P3.length === 1);
}

sec("2. AE1 — à fogueira senta quem a cena tem");
{
  const grupo = [{ nome: "Teo Barros" }, { nome: "Fumo", invocada: true }];
  const nucleo = [{ nome: "Celina", cidade: "Vila Rasa" }, { nome: "Dorival", cidade: "Vila Rasa" }];
  t("o grupo senta-se sempre (a invocação não)", J(osDaRoda({ grupo, nucleo, presentes: [] })) === J(["Teo Barros"]));
  t("do núcleo, quem mora na cidade e não está em cena NÃO se senta", !osDaRoda({ grupo, nucleo, presentes: [{ nome: "Teo Barros" }] }).includes("Celina"));
  t("do núcleo, quem está em cena senta-se", J(osDaRoda({ grupo, nucleo, presentes: [{ nome: "Celina" }] })) === J(["Teo Barros", "Celina"]));
  t("…também quando a cena a diz pelo rótulo (o nome próprio vale)", osDaRoda({ grupo: [], nucleo, presentes: [{ nome: "Dorival, estalajadeiro", nomeProprio: "Dorival" }] }).includes("Dorival"));
  t("ninguém duas vezes (o do grupo que também é do núcleo)", J(osDaRoda({ grupo: [{ nome: "Celina" }], nucleo, presentes: ["Celina"] })) === J(["Celina"]));
  t("a fiação: a roda da fogueira lê osDaRoda com a presença de quemAgora, em calou", /const presentes = \[\.\.\.osDaRoda\(\{ grupo: pers\.grupo \|\| \[\], nucleo: cidade \? nucleo\.pessoas : \[\], presentes: naCena \}\)\];/.test(APP) && /calou\("AE1 · quem a cena tem à fogueira"/.test(APP));
  t("…e a regra antiga (toda a gente do núcleo da cidade) saiu", !/sem\(p\.cidade\) === cidade && !presentes\.includes\(p\.nome\)\) presentes\.push/.test(APP));
}

/* ---------------------------------------------------------------- AE2 */
sec("3. AE2 — o dado e a carta: uma entrada só");
{
  const FALA = "↯ Você remexe a estante e não acha nada.";
  const custoSeco = { porPouco: false, faixa: "falha", diz: "você remexe a estante e não acha nada", minutosExtra: 20, pele: null };
  const essencial = (o = {}) => ({ carta: { id: "c1", tipo: "essencial", estado: "preco", face: "o que o Celeiro Torto escondia" }, preco: { id: "tempo", linha: "Você chegou lá, mas as horas se foram nisso." }, achado: { especie: "passo", quest: "q_trigo", etapa: "e2", lugar: { nome: "Celeiro Torto" } }, escreve: { predicado: "descobriu" }, ...o });
  const extra = { carta: { id: "c2", tipo: "extra", estado: "costas" }, preco: null, achado: null, perdeu: "olhar" };
  const s1 = oDadoEAAchado({ passou: true, custo: null, vira: { ...essencial(), preco: null, carta: { ...essencial().carta, estado: "virada" } }, fala: "" });
  t("sucesso: nada muda (a carta vira limpa, sem linha de custo)", !s1.pagou && s1.linha === "" && s1.semEscondido === "");
  const f1 = oDadoEAAchado({ passou: false, custo: custoSeco, vira: essencial(), fala: FALA, rotulo: "Investigação", total: 7, dc: 14 });
  t("falha × essencial: o sistema achou pagando", f1.pagou === true);
  t("…a linha da tela é o preço da carta (⚖), não o «não acha»", f1.linha.startsWith("⚖") && f1.linha.includes("as horas se foram") && !/não acha|não encontra/.test(f1.linha), f1.linha);
  t("…o tempo do catálogo não se soma ao preço da carta (um preço por dado)", f1.minutos === 0);
  t("…o escondido da quest se perde (o extra não sai na falha)", f1.semEscondido === "q_trigo");
  t("…e o envelope diz «acho, pagando», com o preço, e nunca «não revela nada»", /EU ACHO, PAGANDO/.test(f1.envelope) && f1.envelope.includes("as horas se foram") && !/NÃO revela nada/.test(f1.envelope) && f1.envelope.includes("Celeiro Torto"));
  const d1 = oDadoEAAchado({ passou: false, custo: { ...custoSeco, faixa: "desastre" }, vira: essencial(), fala: FALA });
  t("desastre × essencial: o mesmo (o desastre não desmente o achado)", d1.pagou && d1.linha.startsWith("⚖") && d1.minutos === 0);
  const x1 = oDadoEAAchado({ passou: false, custo: custoSeco, vira: extra, fala: FALA });
  t("falha × extra: a falha é falha — a linha do catálogo e o tempo dele", !x1.pagou && x1.linha === FALA && x1.minutos === 20 && x1.envelope === "" && x1.semEscondido === "");
  const x2 = oDadoEAAchado({ passou: true, custo: null, vira: { carta: { tipo: "extra", estado: "virada" }, preco: null }, fala: "" });
  t("sucesso × extra: a extra vira, nada se perde", !x2.pagou && x2.semEscondido === "");
  const n1 = oDadoEAAchado({ passou: false, custo: null, vira: essencial(), fala: "" });
  t("falha sem custo no catálogo, essencial virada: nenhuma linha de custo, e ainda assim o escondido se perde", n1.pagou && n1.semEscondido === "q_trigo" && !!n1.envelope);
  const c1 = oDadoEAAchado({ passou: false, custo: custoSeco, vira: essencial({ escreve: { predicado: "conversou" }, achado: null }), fala: FALA });
  t("essencial de pessoa (conversou): achou pagando, mas não há lugar cujo escondido perder", c1.pagou && c1.semEscondido === "");
  const p1 = oDadoEAAchado({ passou: true, custo: { porPouco: true, faixa: "mas", diz: "por um fio", minutosExtra: 5 }, vira: { ...essencial(), preco: null }, fala: "⚖ Por um fio: por um fio." });
  t("o por-um-fio (passou pagando no catálogo): a linha do catálogo, o tempo dele", !p1.pagou && p1.linha.startsWith("⚖ Por um fio") && p1.minutos === 5);
  t("sem carta: a regra de sempre", J(oDadoEAAchado({ passou: false, custo: custoSeco, vira: null, fala: FALA })) === J({ pagou: false, linha: FALA, minutos: 20, envelope: "", semEscondido: "" }));
  t("lixo não derruba", !oDadoEAAchado(null).pagou && !oDadoEAAchado({ vira: "x" }).pagou);
  t("a tabela diz o porquê de cada regra", ["linha", "tempo", "escondido", "roda"].every((k) => typeof A_CENA_E_O_ACHADO.porque[k] === "string"));
}

sec("4. AE2 — o segredo achado pagando não paga XP");
{
  const livro = { lugares: { "vila rasa|sitio|celeiro torto": { nome: "Celeiro Torto", descobriu: { dia: 3 } } }, pessoas: {} };
  const mem = { v: 1, dia: 3, pequenos: 0, riscos: 0, vistos: [], testes: [] };
  const ff = osFactosDoTurno({ teste: { desafio: "investigar", sucesso: false }, factos: livro });
  const seg = ff.find((f) => f.fonte === "segredo");
  t("o teste do turno falhou: o segredo é facto, mas marcado para não pagar", !!seg && seg.semPaga === true, J(ff));
  t("…e o feito do turno não o paga", oFeitoDoTurno(ff, mem, { dia: 3 }) === null, J(oFeitoDoTurno(ff, mem, { dia: 3 })));
  const mem2 = lembrarOsFeitos(mem, ff, null, { dia: 3 });
  const ff2 = osFactosDoTurno({ teste: { desafio: "investigar", sucesso: true }, factos: livro });
  t("…e fica lembrado: um turno seguinte de sucesso não o paga depois", !oFeitoDoTurno(ff2, mem2, { dia: 3 }) || oFeitoDoTurno(ff2, mem2, { dia: 3 }).fonte !== "segredo");
  const fs1 = osFactosDoTurno({ teste: { desafio: "investigar", sucesso: true }, factos: livro });
  t("o par: com o teste que passou, o segredo paga (um feito)", (oFeitoDoTurno(fs1, mem, { dia: 3 }) || {}).fonte === "segredo");
  const fs2 = osFactosDoTurno({ factos: livro });
  t("o par: sem teste no turno (o segredo veio por outro caminho), paga como antes", (oFeitoDoTurno(fs2, mem, { dia: 3 }) || {}).fonte === "segredo");
  t("a tabela diz a regra", FEITO_DO_SISTEMA.fontes.segredo.naFalha === "lembra");
}

sec("5. AE2 — o escondido perdido entra no espólio, sem linha e sem paga");
{
  const DA_PLANTA = BIBLIOTECA_DE_QUESTS.filter((q) => ["o_salvo_conduto", "as_cinzas_de_ontem", "a_carta_que_nao_se_abre"].includes(q.id));
  const HEROI = { nome: "Ivo", classe: "Guerreiro", nivel: 3, xp: 0, nivelPendentes: 0, vidaMax: 30, vida: 30, manaMax: 10, mana: 10, moedas: 50, grupo: [], inventario: [], equipamento: [], equipados: {}, efeitos: [], condicoes: [] };
  const semente = "AE|cena";
  const mapa = gerarGeografia(semente, null, null);
  const espinha0 = estenderEspinha({ semente, mapa, estrutura: "jornada", cidadeInicial: mapa.cidades[0].nome, antecedente: "soldado", dia: 1 });
  const nucleo = nucleoDaCampanha(semente, mapa, { espinha: espinha0, antecedente: "soldado", grupo: [] });
  const esq = esqueletoDaCampanha({ semente, mapa, espinha: espinha0, antecedente: "soldado", nucleo, chefes: chefesDoMundo(semente, mapa), catalogo: DA_PLANTA });
  const W = { mundo: { semente } };
  let E = { espinha: comOEsqueleto(espinha0, esq), historia: garantirHistoria({ estrutura: "jornada", etapa: 0 }), mapa, cidadeAtual: mapa.cidades[0].nome, lugar: null, jornada: null, personagem: HEROI, npcs: {}, canone: {}, factos: garantirFactos(null), saber: [], dia: 1, npcTurno: 0, chao: { cena: "", itens: [] } };
  const turno = (E0, op = {}) => { const r = oTurnoDasQuests(E0, { mundo: W.mundo, ...op }); return { E: r ? { ...E0, ...r.estado } : E0, r }; };
  ({ E } = turno(E));
  const R0 = garantirQuestsDaEspinha(E.espinha.quests).registos.find((r) => r.id === "o_salvo_conduto");
  const P = R0 && R0.papeis;
  if (!P || !P.desvio) { t("o mundo de prova tem a quest com o desvio", false, J(Object.keys(P || {}))); }
  else {
    let nT = 1;
    const N = (nome, local) => ({ nome, conhecidoEm: 1, local, relacao: "neutro", status: "vivo", consultas: 0 });
    const E1 = { ...E, npcs: { [P.protegido.nome]: N(P.protegido.nome, P.origem.cidade), [P.guarda.nome]: N(P.guarda.nome, P.origem.cidade) } };
    ({ E } = turno({ ...E1, factos: anotarOLivro(E1, { tipo: "factos", dia: 1, turno: (nT += 10), falouCom: [P.protegido.nome, P.guarda.nome] }).factos }));
    const desvio = { nome: P.desvio.nome, chave: P.desvio.chave, cidade: P.desvio.cidade };
    const ir = (e) => { const e2 = { ...e, cidadeAtual: P.desvio.cidade, jornada: null, lugar: desvio }; return { ...e2, factos: anotarOLivro(e2, { lugar: desvio, dia: 1, turno: (nT += 10) }).factos }; };
    const Eir = ir(E);
    const comPaga = turno(Eir);
    const perdido = turno(Eir, { escondidoPerdido: ["o_salvo_conduto"] });
    const esc = achadoEscondido(questPorId("o_salvo_conduto"), garantirQuestsDaEspinha(E.espinha.quests).registos.find((r) => r.id === "o_salvo_conduto"), { semente, nivel: 3, estado: Eir, mundo: W.mundo });
    const Rp = garantirQuestsDaEspinha(perdido.E.espinha.quests).registos.find((r) => r.id === "o_salvo_conduto");
    t("o controle: sem a marca, o escondido sai com a linha ✧", comPaga.r && comPaga.r.linhas.some((l) => l.startsWith("✧")), J(comPaga.r && comPaga.r.linhas));
    t("com a marca: nenhuma linha ✧, nenhuma moeda e nada no chão", !(perdido.r && perdido.r.linhas.some((l) => l.startsWith("✧"))) && perdido.E.personagem.moedas === Eir.personagem.moedas && J(perdido.E.chao) === J(Eir.chao), J(perdido.r && perdido.r.linhas));
    t("…e o id entra no espólio como levado (não volta noutro turno)", !!esc && Rp && Rp.espolio && Rp.espolio.achados.some((id) => id.startsWith("o_salvo_conduto:escondido:")), J(Rp && Rp.espolio));
    const depois = turno(ir(perdido.E));
    t("…voltar ao lugar depois não o dá", !(depois.r && depois.r.linhas.some((l) => l.startsWith("✧"))));
    t("a marca de outra quest não toca esta", turno(Eir, { escondidoPerdido: ["outra_quest"] }).r.linhas.some((l) => l.startsWith("✧")));
  }
}

sec("6. AE2 — a fiação no App");
{
  const i0 = APP.indexOf("let falaDoCustoAgora = \"\", viraDoTeste = null;");
  const iVira = APP.indexOf("viraDoTeste = viraQ || null;");
  const iDado = APP.indexOf("dadoEAchado = oDadoEAAchado({ passou, custo, vira: viraDoTeste, fala: falaDoCustoAgora");
  const iPush = APP.indexOf("if (custo && linhaDoCusto) pushMsgs([{ autor: \"sistema\", texto: linhaDoCusto }]);");
  t("a linha do custo espera a carta: guardada antes, decidida depois de a carta virar, e só então à tela", i0 > 0 && iVira > i0 && iDado > iVira && iPush > iDado, J([i0, iVira, iDado, iPush]));
  t("…em calou (nunca custa o turno)", /calou\("AE2 · o dado e a carta"/.test(APP) && /calou\("AE2 · a linha do custo"/.test(APP));
  t("o envelope da falha cede ao «acho, pagando»", APP.includes("if (dadoEAchado && dadoEAchado.pagou && dadoEAchado.envelope) env = dadoEAchado.envelope;") && APP.includes("!(dadoEAchado && dadoEAchado.pagou)) env = `${envQueda}${envelopeDoCusto("));
  t("as duas corridas das quests do turno leem o escondido perdido", (APP.match(/escondidoPerdido: escondidoPerdidoRef\.current \|\| \[\]/g) || []).length === 2);
  t("…e o turno novo o esquece", APP.includes("escondidoPerdidoRef.current = []; /* AE2"));
}

/* ---------------------------------------------------------------- AE3 */
sec("7. AE3 — ouvir é falar: nomear numa frase de ir não é conversa");
{
  const L = [{ nome: "Graciete Mel", papel: "boticária" }, { nome: "Teo", comVoce: true }];
  t("«vou até a botica procurar a Graciete»: ninguém conversa", J(comQuemAFraseConversa("Vou até a botica procurar a Graciete.", L)) === "[]");
  t("«sigo para o mercado atrás da Graciete»: ninguém conversa", J(comQuemAFraseConversa("Sigo para o mercado atrás da Graciete", L)) === "[]");
  t("o par: «Graciete, me conte do frasco»: é com ela", J(comQuemAFraseConversa("Graciete, me conte do frasco.", L)) === J(["Graciete Mel"]));
  t("o par: «pergunto à Graciete pelo frasco»: é com ela", J(comQuemAFraseConversa("Pergunto à Graciete pelo frasco", L)) === J(["Graciete Mel"]));
  t("o par: «quero ouvir a Graciete»: é com ela (pedir para ouvir é falar)", J(comQuemAFraseConversa("Quero ouvir a Graciete sobre a febre", L)) === J(["Graciete Mel"]));
}

sec("8. AE3 — o que a pessoa do passo conta vai à tela");
{
  const B = O_BALANCO_DO_TURNO;
  const GANCHO = "As vacas do vale secam numa noite só, e a dona do curral jura que viu luz no poço. Desde então ninguém tira água dali.";
  const PQ = [{
    quest: "q_poco", etapa: "ouvir", texto: "Ouvir Amália Rocha", escuta: true, primeira: true, gancho: GANCHO, depois: "Descer ao poço de noite",
    quem: [{ nome: "Amália Rocha", papel: "dona", predicado: "conversou", onde: "o Curral Alto" }],
    candidatos: { lugar: [], item: [], pessoa: [{ tipo: "pessoa", nome: "Amália Rocha", papel: "dona", predicado: "conversou", onde: "o Curral Alto", rotulo: "a dona do curral" }] },
    elenco: [{ nome: "Amália Rocha", papel: "dona", rotulo: "a dona do curral", sabido: true, escondido: false, onde: "o Curral Alto" }],
  }];
  const OUV = { pessoas: [], grupo: ["Teo"], ausentes: [], conhecidos: [], ficha: {} };
  const noCurral = () => oRetratoDoMundo({ cidade: "Vila Funda", lugar: { nome: "Curral Alto" }, presentes: ["Amália Rocha"], grupo: ["Teo"], passos: PQ });
  const bal = (frase) => oBalancoDoTurno({ frase, ouvido: OUV, antes: noCurral(), depois: noCurral(), lugares: [{ nome: "Vila Funda" }, { nome: "Curral Alto" }], saber: { cidadeAtual: "Vila Funda", passos: PQ }, calado: true, turno: 4, heroi: "Ivo Lança" });
  const c = bal("Amália, me conte o que viu no poço");
  t("falou com a pessoa do passo: a tela recebe «🗣 Amália conta: …» com o começo do caso", c && c.tela && c.tela[0] && c.tela[0].startsWith("🗣 ") && c.tela[0].includes("As vacas do vale"), J(c && c.tela));
  t("…no teto da tabela", c && c.tela[0].length <= B.conta.telaChars);
  const m = bal("Vou até o curral procurar a Amália");
  t("o par: a frase de ir que só a nomeia não conta nada (nem na pauta nem na tela)", !m || (!(m.tela || []).some((l) => l.startsWith("🗣")) && !JSON.stringify(m.pauta || {}).includes("me conta agora")), J(m && m.tela));
  t("o 🗣 é glifo da cena (a mesa o desenha)", fs.readFileSync(path.join(AQUI, "..", "src", "glifos.js"), "utf8").includes("🗣"));
}

/* ---------------------------------------------------------------- AE4 */
sec("9. AE4 — o recolher da tela da vitória é do turno da vitória");
{
  t("com a nota à espera de um envio (o desfecho na fila): vai à nota", J(oRecolhimentoDaVitoria({ daVitoria: true, noAr: true, notaPendente: true })) === J({ nota: true, trocar: false }));
  t("com a prosa no ar: só a linha da tela (o fim do turno absorve)", J(oRecolhimentoDaVitoria({ daVitoria: true, noAr: true, notaPendente: false, guardadaEraADeAntes: true })) === J({ nota: false, trocar: false }));
  t("com o turno já fechado: não vai à nota, e o retrato guardado passa a ser o de depois", J(oRecolhimentoDaVitoria({ daVitoria: true, noAr: false, notaPendente: false, guardadaEraADeAntes: true })) === J({ nota: false, trocar: true }));
  t("…mas não engole outra mudança que o turno seguinte deve contar (o guardado já não era o de antes)", J(oRecolhimentoDaVitoria({ daVitoria: true, noAr: false, notaPendente: false, guardadaEraADeAntes: false })) === J({ nota: false, trocar: false }));
  t("fora da tela da vitória (pela cena): a regra de sempre", [{ noAr: false }, { noAr: true }, { noAr: true, notaPendente: true }].every((e) => oRecolhimentoDaVitoria(e).nota === oRecolhimentoVaiANota(e) && oRecolhimentoDaVitoria(e).trocar === false));
  t("o porquê está na tabela", typeof O_FATO_NO_SEU_TURNO.porque.vitoria === "string");
  t("a fiação: o recolher da tela da vitória diz de onde vem", APP.includes("aoRecolher={(id) => { try { recolherDoChao([id], { daVitoria: true }); }"));
  t("…e o recolher decide pela regra nova, em calou, trocando o retrato só quando ela manda", /const rv = oRecolhimentoDaVitoria\(\{ daVitoria,/.test(APP) && APP.includes("if (rv.trocar) bolsaDoUltimoEnvioRef.current = oRetratoDaMao("));
}

/* ---------------------------------------------------------------- o achado do AB e os miúdos */
sec("10. o achado do AB — o artigo não faz outro lugar");
{
  const semente = "AE|artigo";
  const mapa = gerarGeografia(semente, null, null);
  const c = mapa.cidades[0];
  const ls = locaisDaCidade(semente, c);
  const l = ls.find((x) => !/^(o|a|os|as)\s/i.test(x.nome)) || ls[0];
  const com = /^(o|a|os|as)\s/i.test(l.nome) ? l.nome : `O ${l.nome}`;
  const sem = l.nome.replace(/^(o|a|os|as)\s+/i, "");
  const k1 = chaveDoLugar(semente, mapa, com, { cidade: c.nome });
  const k2 = chaveDoLugar(semente, mapa, sem, { cidade: c.nome });
  t("com e sem o artigo, o mesmo id da base", !!k1 && k1 === k2, J([com, sem, k1, k2]));
  t("o nome que não existe continua sem id (o artigo não inventa lugar)", chaveDoLugar(semente, mapa, "O Lugar Que Ninguém Fez", { cidade: c.nome }) === "");
}

sec("11. os miúdos consertados — o gênero do «Poupar» e o «ou» que repetia o alvo");
{
  t("Poupar, para uma mulher: «cai desacordada, viva»", aConsequenciaDoGolpe("nao_letal", [{ genero: "mulher" }]) === "cai desacordada, viva");
  t("…para um homem: «cai desacordado, vivo»", aConsequenciaDoGolpe("nao_letal", [{ genero: "homem" }]) === "cai desacordado, vivo");
  t("…sem saber: a forma sem gênero; vários: o plural", aConsequenciaDoGolpe("nao_letal", [{}]) === CONSEQUENCIA_DO_GOLPE_FINAL.nao_letal.semSaber && aConsequenciaDoGolpe("letal", [{}, {}]) === "não se levantam mais");
  t("o cartão lê o texto da tabela (nenhum texto fixo)", !fs.readFileSync(path.join(AQUI, "..", "src", "painel-golpe-final.jsx"), "utf8").includes("— cai desacordado, vivo<"));
  t("o App manda o gênero de quem cai, em calou", (APP.match(/calou\("AE · o gênero de quem cai"/g) || []).length === 2);
  const papeis = { guardiao: { tipo: "pessoa", nome: "o vigia da comporta" } };
  const fj = julgarEtapa({ conclui: ["algum", ["derrotou", "papel:guardiao"], ["encontrou", "papel:guardiao"]] }, { estado: { factos: garantirFactos(null) }, papeis });
  const tx = (fj.falta[0] || {}).texto || "";
  t("o mesmo alvo nos dois caminhos diz-se uma vez", (tx.match(/vigia da comporta/g) || []).length === 1, tx);
  t("…e o encontro diz o que fazer («ir ao encontro de»)", /ir ao encontro d[oae]s? /.test(tx) && /^vencer ou /.test(tx) && !/dar de cara/.test(tx) && CONDICOES.encontrou.texto === "ir ao encontro de {0}", tx);
  const fj2 = julgarEtapa({ conclui: ["algum", ["derrotou", "papel:a"], ["conversou", "papel:b"]] }, { estado: { factos: garantirFactos(null) }, papeis: { a: { tipo: "pessoa", nome: "Ulisses" }, b: { tipo: "pessoa", nome: "Rosa" } } });
  t("o par: alvos diferentes ficam inteiros", /Ulisses/.test(fj2.falta[0].texto) && /Rosa/.test(fj2.falta[0].texto), fj2.falta[0].texto);
  t("a régua da cauda está na tabela", LIMITES_DA_CONDICAO.caudaComum === 2);
}

sec("12. o achado do AB — o turno que não houve leva a quest junto (o «Tentar de novo» paga)");
{
  const { O_QUE_O_TURNO_ANDA, turnoNaoAconteceu, fotografarOTurno } = await import("../src/guardado.js");
  const doW = ["espinha", "saber", "npcs", "factos"];
  for (const c of doW) {
    const l = O_QUE_O_TURNO_ANDA.find((x) => x.campo === c);
    t(`«${c}» está entre o que o turno anda antes do Mestre (as quests antes da pauta o escrevem)`, !!(l && l.noSave && l.quem.includes("aplicarAsQuests")));
  }
  const iAR = APP.indexOf("const aplicarRetrato = (retrato) => {");
  const AR = iAR >= 0 ? APP.slice(iAR, APP.indexOf("\n  };", iAR)) : "";
  for (const c of doW) t(`aplicarRetrato repõe «${c}»`, new RegExp(c + "Ref\\.current = [^;\\n]*\\br\\." + c + "\\b").test(AR));
  t("e em calou", /calou\("AE · a espinha no retrato"/.test(AR));
  /* a foto de antes de uma quest que fecha; o retrato de depois com a quest cumprida e paga: repor devolve a de antes */
  const antesE = { quests: { registos: [{ id: "q_x", estado: "aberta", feitas: { a: true } }], aplicadas: {} } };
  const depoisE = { quests: { registos: [{ id: "q_x", estado: "concluida", feitas: { a: true, b: true } }], aplicadas: { "espolio:q_x": true } } };
  const foto = fotografarOTurno({ retrato: { espinha: antesE, personagem: { xp: 17 }, factos: { a: 1 }, custo: 1 }, soltos: {} });
  const r = turnoNaoAconteceu(foto, { espinha: depoisE, personagem: { xp: 142 }, factos: { a: 1, b: 2 }, custo: 2 });
  t("o turno que não houve devolve a espinha de antes (a quest aberta, sem paga)", r && J(r.retrato.espinha) === J(antesE));
  t("…e a ficha de antes junto (nunca uma sem a outra)", r && r.retrato.personagem.xp === 17);
  t("…e o livro de antes", r && J(r.retrato.factos) === J({ a: 1 }));
  t("…e o gasto continua o de agora (sobrevive ao desfeito)", r && r.retrato.custo === 2);
}

console.log(`\na cena e o achado: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
