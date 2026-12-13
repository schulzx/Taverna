/* ============================================================
   O ATOR (12/12, etapa AT1 — mente/lancamento/os-atores-e-a-sala-do-mestre.md)
   O módulo puro src/o-ator.js: o saber com fonte, o querer, o catálogo de
   jogadas, a escolha da jogada e a vez. Os pares que separam:
   §1 o saber: a fonte, a mesma coisa duas vezes, o teto que nunca corta o visto, o lixo;
   §2 a notícia corre: viu, ouviu pelo laço (um salto), boato só do feito público;
   §3 o querer: cada objetivo pela estrutura (papel, laço ferido, vínculo, índole), e a rede;
   §4 as jogadas: sabe e não sabe, pedido e sem pedido, segredo e sem segredo, armado e não;
   §5 a escolha: a mesma semente, a mesma jogada; outra semente pode dar outra; dados, nunca prosa;
   §6 a vez: um, vários, nenhum; o turno do jogador; quem está fora não tem a vez;
   §7 o save: null, lixo e save antigo; a jogada guardada sem mutar;
   §8 a população: o elenco de três mundos — todo ator tem objetivo e jogada, e não é sempre a mesma;
   §9 o vilão lê a mesma escolha por peso.
   Nomes e situações inventados aqui; nenhum de sessão.
   ============================================================ */
import {
  O_ATOR, FONTES_DO_SABER, fonteDoSaber, COMO_A_NOTICIA_CORRE, porPeso,
  garantirSaber, chegaAoAtor, oQueOAtorNaoSabe,
  DISPOSICOES, garantirAtor, garantirAtores, oAtorDoSave, comAJogada, aNoticiaCorre,
  DISPOSICAO_PELA_RELACAO, DISPOSICAO_PELA_FONTE, DISPOSICAO_PELO_VINCULO, PAPEIS_NA_QUEST,
  O_QUE_SE_ESCONDE, ARMADOS_POR_FONTE, LACOS_PROXIMOS, OS_OBJETIVOS, objetivoPorId, OBJETIVO_DE_SEMPRE,
  aDisposicaoDe, montarAtor, oQueOAtorQuer,
  CONDICOES_DA_JOGADA, AS_JOGADAS_DO_ATOR, jogadaPorId, TEMPERAMENTO, asJogadasPossiveis, aJogadaDoAtor,
  A_VEZ, porQueNinguem, quemTemAVez,
} from "../src/o-ator.js";
import { O_OUVIDO } from "../src/o-ouvido.js";
import { RELACOES_NPC, TIPOS_DE_LACO } from "../src/npcs.js";
import { TRACOS, PROPOSITOS, garantirIndole } from "../src/indole.js";
import { MARCOS_VINCULO } from "../src/vinculos.js";
import { gerarGeografia } from "../src/geografia.js";
import { estenderEspinha } from "../src/saga.js";
import { guildasDoMundo } from "../src/guildas.js";
import { elencoDoMundo, lacosDe } from "../src/elenco.js";
import { idDe } from "../src/quem-e-quem.js";
import { lerOHeroi, responder } from "../src/antagonista.js";
import { dadoDo } from "../src/semente.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const ids = (l) => l.map((x) => x.id).sort().join(",");

/* um ator sem traço nenhum: o temperamento não mexe nos pesos */
const NEUTRA = { tracos: [], relevancia: "recorrente" };
const ator = (id, extra = {}, ctx = {}, estado = null) => montarAtor(estado, { id, nome: id.replace(/^npc\|/, ""), indole: NEUTRA, ...extra }, { semente: "s-teste", ...ctx });
const FERREIRA = "npc|Odalys Bigorna";
const IRMAO = "npc|Teodric Bigorna";
const ESTRANHO = "npc|Wenna Sal-Grosso";
const CENA = { presentes: [FERREIRA, ESTRANHO], dia: 4, turno: 12 };

sec("§0 as tabelas falam a língua do sistema");
{
  t("toda porta de jogada é uma família (e subtipo) que o ouvido já julga", AS_JOGADAS_DO_ATOR.every((j) => j.porta === null || (O_OUVIDO.familias.includes(j.porta.familia) && (!j.porta.subtipo || O_OUVIDO.subtipos.includes(j.porta.subtipo)))));
  t("só calar não tem porta", AS_JOGADAS_DO_ATOR.filter((j) => j.porta === null).map((j) => j.id).join() === "calar");
  t("toda condição pedida por uma jogada existe", AS_JOGADAS_DO_ATOR.every((j) => j.precisa.every((p) => typeof CONDICOES_DA_JOGADA[p] === "function")));
  const gestos = new Set(TRACOS.flatMap((x) => [...x.puxa, ...x.nunca]));
  t("todo gesto de jogada é do vocabulário da índole (TRACOS.puxa/nunca)", AS_JOGADAS_DO_ATOR.every((j) => j.gestos.every((g) => gestos.has(g))));
  t("todo objetivo favorece só jogadas do catálogo", OS_OBJETIVOS.every((o) => Object.keys(o.favorece).every((k) => !!jogadaPorId(k))));
  t("a rede é o último objetivo, e vale sempre", OS_OBJETIVOS[OS_OBJETIVOS.length - 1].id === OBJETIVO_DE_SEMPRE && objetivoPorId(OBJETIVO_DE_SEMPRE).quando({}) === true);
  t("as relações da disposição são chaves do registo (RELACOES_NPC)", Object.keys(DISPOSICAO_PELA_RELACAO).every((k) => k in RELACOES_NPC));
  t("os marcos do vínculo são os de vinculos.js", Object.keys(DISPOSICAO_PELO_VINCULO).every((k) => MARCOS_VINCULO.some((m) => m.nome === k)));
  t("os laços que contam e os próximos são tipos do registo", [...COMO_A_NOTICIA_CORRE.lacos, ...LACOS_PROXIMOS].every((l) => TIPOS_DE_LACO.some((x) => x.id === l)));
  t("os propósitos que escondem existem na índole", O_QUE_SE_ESCONDE.propositos.every((p) => PROPOSITOS.some((x) => x.id === p)));
  t("os papéis que escondem são papéis da quest", O_QUE_SE_ESCONDE.papeis.every((p) => PAPEIS_NA_QUEST.some((x) => x.id === p)));
  t("a fonte armada e a hostil são as mesmas (o chefe)", ARMADOS_POR_FONTE.every((f) => DISPOSICAO_PELA_FONTE[f] <= -2));
  t("as disposições vão de -2 a 2", J(DISPOSICOES.map((d) => d.valor)) === J([-2, -1, 0, 1, 2]));
  t("o texto que pode chegar à pauta é PT-BR (sem «tu», sem o nome do mecanismo)", [...AS_JOGADAS_DO_ATOR.map((j) => j.o), ...OS_OBJETIVOS.map((o) => o.o)].every((s) => !/\b(tu|teu|tua|ator|objetivo|vez)\b/i.test(s)));
}

sec("§1 o saber");
{
  t("três fontes, e só o visto é protegido", FONTES_DO_SABER.map((f) => f.id).join() === "viu,ouviu,boato" && FONTES_DO_SABER.filter((f) => f.protegida).map((f) => f.id).join() === "viu");
  t("fonte que não existe vira boato", garantirSaber([{ o: "x", sobre: "f1", fonte: "sonhou" }])[0].fonte === "boato" && fonteDoSaber("sonhou") === null);
  let s = chegaAoAtor([], { o: "derrubou a porta do moinho", sobre: "f1", fonte: "boato", dia: 2 });
  s = chegaAoAtor(s, { o: "derrubou a porta do moinho", sobre: "f1", fonte: "viu", dia: 2 });
  t("a mesma coisa duas vezes é uma linha, e fica a mais certa", s.length === 1 && s[0].fonte === "viu");
  t("e a menos certa depois não rebaixa", chegaAoAtor(s, { o: "x", sobre: "f1", fonte: "boato", dia: 5 })[0].fonte === "viu");
  t("linha sem texto nem assunto não entra", chegaAoAtor(s, { o: "", fonte: "viu" }).length === 1);
  /* o teto: doze boatos e três vistos, os vistos mais velhos */
  let g = [];
  for (let i = 0; i < 3; i++) g = chegaAoAtor(g, { o: "visto " + i, sobre: "v" + i, fonte: "viu", dia: i });
  for (let i = 0; i < 12; i++) g = chegaAoAtor(g, { o: "boato " + i, sobre: "b" + i, fonte: "boato", dia: 10 + i });
  t(`o teto (${O_ATOR.tetoDoSaber}) segura o livro`, g.length === O_ATOR.tetoDoSaber);
  t("e corta o boato mais velho, nunca o visto (os três vistos, os mais velhos de todos, ficam)", ["v0", "v1", "v2"].every((k) => g.some((l) => l.sobre === k)) && !g.some((l) => l.sobre === "b0") && g.some((l) => l.sobre === "b11"));
  let d = [];
  for (let i = 0; i < 30; i++) d = chegaAoAtor(d, { o: "visto " + i, sobre: "v" + i, fonte: "viu", dia: i });
  t(`só o teto duro (${O_ATOR.tetoDuro}) corta o visto, e corta o mais velho`, d.length === O_ATOR.tetoDuro && d[0].sobre === "v14");
  t("null, lixo e texto não estouram", garantirSaber(null).length === 0 && garantirSaber("lixo").length === 0 && garantirSaber([null, 3, "x", {}]).length === 0);
  const feitos = [{ id: "f1", o: "derrubou a porta", dia: 2 }, { id: "f2", o: "pagou a dívida do moleiro", dia: 3 }, { o: "sem id" }];
  t("o que ele não sabe é o feito que não chegou, pelo id", J(oQueOAtorNaoSabe(s, feitos).map((f) => f.id)) === J(["f2"]));
  t("sem saber nenhum, não sabe nada do que tem id", oQueOAtorNaoSabe(null, feitos).length === 2 && oQueOAtorNaoSabe([], null).length === 0);
}

sec("§2 a notícia corre");
{
  const lacos = [{ a: FERREIRA, b: IRMAO, tipo: "familia" }, { a: IRMAO, b: "npc|Quirino", tipo: "amizade" }, { a: ESTRANHO, b: "npc|Sela", tipo: "patrao" }];
  const feito = { id: "f-moinho", o: "quebrou o braço de Teodric", dia: 3, quem: IRMAO, efeito: -1 };
  const ats = aNoticiaCorre({}, feito, { presentes: [FERREIRA, ESTRANHO, "heroi"], lacos });
  t("quem estava viu", ats[FERREIRA].saber[0].fonte === "viu" && ats[ESTRANHO].saber[0].fonte === "viu");
  t("o herói não vira ator", !ats.heroi);
  t("quem tem laço com quem viu ouviu, e sabe de quem", ats[IRMAO].saber[0].fonte === "ouviu" && ats[IRMAO].saber[0].de === FERREIRA);
  t("um salto só: o amigo do irmão não ouviu", !ats["npc|Quirino"]);
  t("laço que não é do registo não passa notícia", !ats["npc|Sela"]);
  t("o feito que não é público não vira boato", !aNoticiaCorre({}, feito, { presentes: [], cidade: "Vau Torto", cidadeDe: { "npc|Lia": "Vau Torto" } })["npc|Lia"]);
  const pub = aNoticiaCorre({}, { ...feito, publico: true }, { presentes: [], cidade: "Vau Torto", cidadeDe: { "npc|Lia": "Vau Torto", "npc|Remo": "Baixa Fria" } });
  t("o público vira boato na cidade onde foi, e só nela", pub["npc|Lia"].saber[0].fonte === "boato" && !pub["npc|Remo"]);
  const antes = { [FERREIRA]: { saber: [] } };
  const fr = J(antes);
  aNoticiaCorre(antes, feito, { presentes: [FERREIRA] });
  t("o estado de antes fica intacto", J(antes) === fr);
  t("feito sem id não corre", J(aNoticiaCorre({}, { o: "x" }, { presentes: [FERREIRA] })) === "{}");
}

sec("§3 o querer");
{
  t("sem nada, cuida da própria vida", ator(ESTRANHO).objetivo === OBJETIVO_DE_SEMPRE);
  t("quem deu o passo quer que o herói o cumpra", ator(ESTRANHO, {}, { papel: "da" }).objetivo === "cumprir_o_passo");
  t("quem guarda o que o passo procura quer guardar", ator(ESTRANHO, {}, { papel: "guarda" }).objetivo === "guardar");
  const ferido = [{ o: "quebrou o braço do irmão", sobre: "f1", fonte: "ouviu", dia: 3, quem: IRMAO, efeito: -1 }];
  t("sabe que o herói feriu um dos seus: quer cobrar", ator(FERREIRA, {}, { lacos: [{ com: IRMAO, tipo: "familia" }] }, { saber: ferido }).objetivo === "vingar");
  t("o mesmo feito, sem laço com o ferido: não é com ele", ator(FERREIRA, {}, { lacos: [] }, { saber: ferido }).objetivo !== "vingar");
  t("o mesmo laço, sem saber do feito: não quer cobrar", ator(FERREIRA, {}, { lacos: [{ com: IRMAO, tipo: "familia" }] }).objetivo !== "vingar");
  t("a rivalidade não é «um dos seus»", ator(FERREIRA, {}, { lacos: [{ com: IRMAO, tipo: "rivalidade" }] }, { saber: ferido }).objetivo !== "vingar");
  const ajudado = [{ o: "curou a filha", sobre: "f2", fonte: "viu", dia: 3, quem: "npc|Filha", efeito: 1 }];
  t("sabe que o herói ajudou um dos seus: quer retribuir", ator(FERREIRA, {}, { lacos: [{ com: "npc|Filha", tipo: "familia" }] }, { saber: ajudado }).objetivo === "retribuir");
  t("o companheiro com vínculo de amizade quer proteger", ator("npc|Bram", { vinculo: 55 }, { noGrupo: true }).objetivo === "proteger");
  t("o companheiro recém-chegado ainda não", ator("npc|Bram", { vinculo: 10 }, { noGrupo: true }).objetivo !== "proteger");
  t("o chefe quer tirar o herói do caminho", ator("npc|Morvane", { fonte: "chefe" }).objetivo === "ameacar");
  t("o ganancioso quer lucrar", ator(ESTRANHO, { indole: { tracos: ["ganancioso"] } }).objetivo === "lucrar");
  t("o desconfiado quer sondar", ator(ESTRANHO, { indole: { tracos: ["desconfiado"] } }).objetivo === "sondar");
  t("o amigo quer o herói por perto", ator(ESTRANHO, { relacao: "amigo" }).objetivo === "aproximar");
  t("o inimigo quer o herói longe", ator(ESTRANHO, { relacao: "inimigo" }).objetivo === "afastar");
  t("o propósito de esconder um filho é guardar (com disposição não amiga)", ator(ESTRANHO, { indole: { tracos: ["medroso"], proposito: "esconder_filho" } }).objetivo === "guardar");
  t("o traidor tem segredo, mas o que quer é sondar", ator(ESTRANHO, { indole: { tracos: ["traidor"], proposito: "trair" } }).objetivo === "sondar" && ator(ESTRANHO, { indole: { tracos: ["traidor"], proposito: "trair" } }).segredo === true);
  t("os que guardam são propósitos que escondem", O_QUE_SE_ESCONDE.guardam.every((p) => O_QUE_SE_ESCONDE.propositos.includes(p)));
  t("o objetivo é o mesmo em toda chamada (sem sorte)", oQueOAtorQuer(ator(ESTRANHO, { indole: { tracos: ["curioso"] } })) === oQueOAtorQuer(ator(ESTRANHO, { indole: { tracos: ["curioso"] } })));
  t("e o lixo dá a rede", oQueOAtorQuer(null) === OBJETIVO_DE_SEMPRE);
  t("a disposição: a relação, o marco do vínculo, o chefe", aDisposicaoDe({ relacao: "inimigo" }) === -2 && aDisposicaoDe({ vinculo: 80 }) === 2 && aDisposicaoDe({ fonte: "chefe", relacao: "amigo" }) === -2 && aDisposicaoDe(null) === 0);
  t("e o feito que lhe fez mal, sabido, desce um degrau", aDisposicaoDe({ id: FERREIRA, relacao: "amigo" }, [{ o: "x", sobre: "f", quem: FERREIRA, efeito: -1, fonte: "viu" }]) === 0);
  t("a índole sem ficha deriva do nome pela semente (a mesma pessoa em toda chamada)", J(montarAtor(null, { id: "npc|Fina", nome: "Fina" }, { semente: "m1" }).indole) === J(montarAtor(null, { id: "npc|Fina", nome: "Fina" }, { semente: "m1" }).indole));
}

sec("§4 as jogadas possíveis");
{
  const nomes = (a, c = CENA) => asJogadasPossiveis(a, c).map((j) => j.id);
  const base = ator(ESTRANHO);
  t("calar está sempre lá", nomes(base).includes("calar"));
  t("sem saber nada, não conta", !nomes(base).includes("contar"));
  t("com uma linha no saber, conta", nomes(ator(ESTRANHO, {}, {}, { saber: [{ o: "viu o herói no cais", sobre: "f9", fonte: "viu", dia: 2 }] })).includes("contar"));
  t("sem pedido do herói, não recusa", !nomes(base).includes("recusar"));
  t("com o pedido a ele, recusa é possível", nomes(base, { ...CENA, pedido: { a: ESTRANHO, sobre: "a chave" } }).includes("recusar"));
  t("e o pedido a outro não lhe dá recusa", !nomes(base, { ...CENA, pedido: { a: FERREIRA } }).includes("recusar"));
  const guarda = ator(ESTRANHO, {}, { papel: "guarda" });
  t("perguntado com segredo, esconde ou mente", nomes(guarda, { ...CENA, pergunta: { a: ESTRANHO } }).includes("esconder"));
  t("perguntado sem segredo, não", !nomes(base, { ...CENA, pergunta: { a: ESTRANHO } }).includes("esconder"));
  t("quem guarda barra; quem não guarda, não", nomes(guarda).includes("barrar") && !nomes(base).includes("barrar"));
  t("e a cena pode dizer quem guarda a passagem", nomes(base, { ...CENA, guardas: [ESTRANHO] }).includes("barrar"));
  const chefe = ator("npc|Morvane", { fonte: "chefe" });
  t("armado e hostil saca a arma, e a jogada abre o encontro", nomes(chefe).includes("sacar_arma") && jogadaPorId("sacar_arma").abreEncontro === true);
  t("onde não se luta, não saca", !nomes(chefe, { ...CENA, semLuta: true }).includes("sacar_arma"));
  t("hostil sem arma não saca", !nomes(ator(ESTRANHO, { relacao: "inimigo" })).includes("sacar_arma"));
  t("hostil não oferece troca", !nomes(chefe).includes("oferecer") && nomes(base).includes("oferecer"));
  t("o companheiro não vai embora nem passa a seguir (já anda junto)", !nomes(ator("npc|Bram", {}, { noGrupo: true })).some((x) => x === "ir_embora" || x === "seguir"));
  t("sem o herói na cena, nada que se dirija a ele", asJogadasPossiveis(base, { ...CENA, heroiPresente: false }).every((j) => jogadaPorId(j.id).a !== "heroi"));
  const sabeIrmao = { saber: [{ o: "quebrou o braço do irmão", sobre: "f1", fonte: "viu", dia: 3, quem: IRMAO, efeito: -1 }] };
  t("sabe de um feito que tocou um dos seus: pode avisar", nomes(ator(FERREIRA, {}, { lacos: [{ com: IRMAO, tipo: "familia" }] }, sabeIrmao)).includes("avisar"));
  t("o mesmo saber sem o laço: não tem a quem avisar", !nomes(ator(FERREIRA, {}, {}, sabeIrmao)).includes("avisar"));
  /* o temperamento: o calado nunca entrega nem se aproxima — contar (só «entrega») não existe para ele */
  const calado = ator(ESTRANHO, { indole: { tracos: ["calado"] } }, {}, { saber: [{ o: "x", sobre: "f", fonte: "viu", dia: 1 }] });
  t("o traço que nunca faz o gesto tira a jogada (o calado não conta)", !nomes(calado).includes("contar") && nomes(calado).includes("calar"));
  const pesoDe = (a, id) => (asJogadasPossiveis(a, CENA).find((j) => j.id === id) || {}).peso;
  t(`o traço que puxa o gesto soma ${TEMPERAMENTO.puxa} (o curioso pergunta mais)`, pesoDe(ator(ESTRANHO, { indole: { tracos: ["curioso"] } }), "perguntar") > pesoDe(base, "perguntar"));
  /* a rede favorece falar com +1, o passo com +3: a diferença é 2 */
  t("o objetivo soma às jogadas que favorece (o do passo fala mais)", pesoDe(ator(ESTRANHO, {}, { papel: "da" }), "falar") === pesoDe(base, "falar") + 2);
  const fez = ator(ESTRANHO, {}, {}, { ultima: { jogada: "falar", dia: 4, turno: 11 } });
  t(`repetir no mesmo dia pesa ×${O_ATOR.repetir}`, pesoDe(fez, "falar") === pesoDe(base, "falar") * O_ATOR.repetir);
  t("o morto não joga", asJogadasPossiveis(ator(ESTRANHO, { morto: true }), CENA).length === 0 && aJogadaDoAtor(ator(ESTRANHO, { morto: true }), CENA, "x") === null);
}

sec("§5 a escolha da jogada");
{
  const a = ator(ESTRANHO, { indole: { tracos: ["curioso"] } }, { papel: "da" }, { saber: [{ o: "viu o herói no cais", sobre: "f9", fonte: "viu", dia: 2 }] });
  const j1 = aJogadaDoAtor(a, CENA, "semente-A");
  t("a mesma semente dá a mesma jogada", J(j1) === J(aJogadaDoAtor(a, CENA, "semente-A")));
  const vistas = new Set();
  for (let i = 0; i < 40; i++) vistas.add(aJogadaDoAtor(a, CENA, "semente-" + i).jogada);
  t("e outra semente pode dar outra", vistas.size >= 3, [...vistas]);
  t("um gerador também serve de sorte", aJogadaDoAtor(a, CENA, dadoDo("g", 1)).jogada === aJogadaDoAtor(a, CENA, dadoDo("g", 1)).jogada);
  t("devolve dados: quem, o quê, a porta, a razão pelo objetivo", j1.quem === ESTRANHO && !!jogadaPorId(j1.jogada) && j1.razao.objetivo === "cumprir_o_passo" && j1.razao.quer === objetivoPorId("cumprir_o_passo").o);
  t("e nenhuma prosa: nenhum campo longo", Object.values(j1).every((v) => typeof v !== "string" || v.length <= O_ATOR.sobre));
  /* avisar: a quem e sobre o quê, e sair quando o avisado não está */
  const irma = ator(FERREIRA, { indole: { tracos: ["fiel"] } }, { lacos: [{ com: IRMAO, tipo: "familia" }] }, { saber: [{ o: "quebrou o braço do irmão", sobre: "f1", fonte: "viu", dia: 3, quem: IRMAO, efeito: -1 }] });
  let av = null;
  for (let i = 0; i < 60 && !av; i++) { const j = aJogadaDoAtor(irma, CENA, "av" + i); if (j.jogada === "avisar") av = j; }
  t("avisar diz a quem e sobre o quê", !!av && av.a === IRMAO && av.sobre === "f1");
  t("e avisar quem não está aqui é sair para avisar", !!av && av.sai === true);
  let rec = null;
  for (let i = 0; i < 60 && !rec; i++) { const j = aJogadaDoAtor(irma, { ...CENA, pedido: { a: FERREIRA, sobre: "o martelo" } }, "rc" + i); if (j.jogada === "recusar") rec = j; }
  t("recusar diz o que se recusou", !!rec && rec.sobre === "o martelo" && rec.porta.negada === true);
  t("null e lixo não estouram", aJogadaDoAtor(null, null, null) === null && aJogadaDoAtor({}, "x", 3) === null);
  /* a distribuição: calar é a jogada mais frequente de quem não quer nada */
  const conta = {};
  for (let i = 0; i < 300; i++) { const j = aJogadaDoAtor(ator(ESTRANHO), CENA, "d" + i).jogada; conta[j] = (conta[j] || 0) + 1; }
  const top = Object.entries(conta).sort((x, y) => y[1] - x[1])[0][0];
  t("de quem só cuida da própria vida, calar é o mais comum", top === "calar", conta);
}

sec("§6 a vez");
{
  const um = [ator(ESTRANHO)];
  const varios = [ator(ESTRANHO), ator(FERREIRA, {}, { papel: "da" }), ator("npc|Longe")];
  t("com um presente, é dele", quemTemAVez(um, CENA, { numero: 12 }, "v1").quem === ESTRANHO);
  t("ninguém presente, ninguém", quemTemAVez(um, { presentes: [] }, { numero: 12 }, "v1") === null);
  t("quem não está aqui nunca tem a vez", Array.from({ length: 50 }, (_, i) => quemTemAVez(varios, CENA, { numero: i }, "v" + i)).every((v) => v && v.quem !== "npc|Longe"));
  const quem = new Set(Array.from({ length: 50 }, (_, i) => quemTemAVez(varios, CENA, { numero: i }, "w" + i).quem));
  t("com vários, no máximo um por turno, e não é sempre o mesmo", quem.size === 2, [...quem]);
  for (const n of A_VEZ.ninguem) t(`o turno é do jogador: ${n.o}`, quemTemAVez(varios, CENA, { numero: 3, [n.campo]: true }, "v") === null && porQueNinguem({ [n.campo]: true }) === n.id);
  t("turno comum: nenhuma condição segura", porQueNinguem({ numero: 3 }) === "" && porQueNinguem(null) === "");
  t("a mesma semente dá a mesma vez", J(quemTemAVez(varios, CENA, { numero: 7 }, "z")) === J(quemTemAVez(varios, CENA, { numero: 7 }, "z")));
  /* com quem o herói falou pesa mais; quem agiu logo antes, menos */
  const conta = (turno, lista) => { const c = {}; for (let i = 0; i < 400; i++) { const v = quemTemAVez(lista, CENA, turno, "p" + i); c[v.quem] = (c[v.quem] || 0) + 1; } return c; };
  const dois = [ator(ESTRANHO), ator(FERREIRA)];
  const falou = conta({ numero: 5, falouCom: FERREIRA }, dois);
  t("com quem o herói falou tem a vez mais vezes", falou[FERREIRA] > falou[ESTRANHO], falou);
  const agiu = conta({ numero: 5 }, [ator(ESTRANHO), ator(FERREIRA, {}, {}, { ultima: { jogada: "falar", dia: 4, turno: 4 } })]);
  t(`quem agiu no turno anterior pesa ×${A_VEZ.logoDepois}`, agiu[FERREIRA] < agiu[ESTRANHO], agiu);
  t("aceita o mapa do save também", quemTemAVez({ [ESTRANHO]: ator(ESTRANHO) }, CENA, { numero: 1 }, "m").quem === ESTRANHO);
  t("lixo não estoura", quemTemAVez(null, null, null, null) === null && quemTemAVez("x", 3, [], 0) === null);
}

sec("§7 o save");
{
  t("sem o campo (save antigo), null e lixo: o vazio", J(garantirAtores(undefined)) === "{}" && J(garantirAtores(null)) === "{}" && J(garantirAtores([1, 2])) === "{}" && J(garantirAtores("x")) === "{}");
  const a = garantirAtor({ saber: "lixo", objetivo: "dominar_o_mundo", disposicao: 9, ultima: { jogada: "voar" } }, ESTRANHO);
  t("o ator de lixo: saber vazio, objetivo e jogada que não existem caem, a disposição prende", a.saber.length === 0 && a.objetivo === "" && a.disposicao === 2 && a.ultima === null && a.id === ESTRANHO);
  t("disposição ausente fica null (deriva-se da ficha)", garantirAtor({}, ESTRANHO).disposicao === null);
  t("o herói e a chave vazia não são atores", J(Object.keys(garantirAtores({ heroi: {}, "": {}, [ESTRANHO]: {} }))) === J([ESTRANHO]));
  const muitos = {};
  for (let i = 0; i < O_ATOR.tetoDeAtores + 15; i++) muitos["npc|P" + i] = { saber: [{ o: "x", sobre: "f", fonte: "viu", dia: i }] };
  const cortado = garantirAtores(muitos);
  t(`o teto de atores (${O_ATOR.tetoDeAtores}) guarda os de vida mais recente`, Object.keys(cortado).length === O_ATOR.tetoDeAtores && !cortado["npc|P0"] && !!cortado["npc|P" + (O_ATOR.tetoDeAtores + 14)]);
  const s0 = { [ESTRANHO]: { saber: [] } };
  const f0 = J(s0);
  const j = aJogadaDoAtor(ator(ESTRANHO), CENA, "sv");
  const s1 = comAJogada(s0, j, 4, 12);
  t("a jogada fica no save, com o dia e o turno", s1[ESTRANHO].ultima.jogada === j.jogada && s1[ESTRANHO].ultima.dia === 4 && s1[ESTRANHO].ultima.turno === 12);
  t("e o estado de antes fica intacto", J(s0) === f0);
  t("a jogada de lixo não muda nada", J(comAJogada(s1, { quem: ESTRANHO, jogada: "voar" }, 5, 1)) === J(garantirAtores(s1)));
  t("o ator do save, ou o novo vazio", oAtorDoSave(s1, ESTRANHO).ultima.jogada === j.jogada && oAtorDoSave(s1, "npc|Ninguem").saber.length === 0);
  t("ida e volta pelo JSON dá o mesmo", J(garantirAtores(JSON.parse(J(s1)))) === J(garantirAtores(s1)));
  t("montar com o estado do save guarda o que ele sabe", montarAtor(oAtorDoSave(aNoticiaCorre({}, { id: "f1", o: "x", dia: 1 }, { presentes: [ESTRANHO] }), ESTRANHO), { id: ESTRANHO, nome: "Wenna" }, {}).saber.length === 1);
}

sec("§8 a população: o elenco de três mundos");
{
  const G = "Fantasia medieval";
  const dist = {}, objs = {};
  let atoresVistos = 0, semObjetivo = 0, semJogada = 0;
  for (const semente of ["ator-mundo-1", "ator-mundo-2", "ator-mundo-3"]) {
    const mapa = gerarGeografia(semente, "sobremundo");
    const espinha = estenderEspinha({ semente, mapa, genero: G, cidadeInicial: mapa.cidades[0].nome });
    const guildas = guildasDoMundo(semente, mapa, G);
    const el = elencoDoMundo(semente, mapa, { genero: G, espinha, guildas });
    const idPor = new Map(el.pessoas.map((p) => [p.nome, idDe(p, "nucleo")]));
    const todos = el.pessoas.map((p) => montarAtor(null, { ...p, id: idPor.get(p.nome) }, {
      semente,
      lacos: lacosDe(el, p.nome).map((l) => ({ com: idPor.get(l.com), tipo: l.tipo })),
    }));
    todos.forEach((a, i) => {
      atoresVistos++;
      if (!objetivoPorId(a.objetivo)) semObjetivo++;
      objs[a.objetivo] = (objs[a.objetivo] || 0) + 1;
      /* a cena comum: o herói e mais alguém do elenco, ninguém pediu nada */
      const cena = { presentes: [a.id, todos[(i + 1) % todos.length].id], dia: 10, turno: 30 };
      if (!asJogadasPossiveis(a, cena).some((j) => j.id !== "calar")) semJogada++;
      const j = aJogadaDoAtor(a, cena, semente);
      if (j) dist[j.jogada] = (dist[j.jogada] || 0) + 1;
    });
  }
  console.log("      objetivos:", J(objs));
  console.log("      jogadas:  ", J(dist));
  t(`todo ator do elenco tem objetivo (${atoresVistos} atores)`, atoresVistos >= 60 && semObjetivo === 0);
  t("todo ator tem ao menos uma jogada além de calar numa cena comum", semJogada === 0, semJogada);
  t("e a jogada não é sempre a mesma", Object.keys(dist).length >= 4, dist);
  t("nem o objetivo é sempre o mesmo", Object.keys(objs).length >= 4, objs);
}

sec("§9 o vilão lê a mesma escolha por peso");
{
  const r = () => 0.5;
  t("porPeso: o primeiro cujo peso cobre o sorteio", porPeso([{ peso: 1, id: "a" }, { peso: 1, id: "b" }], r).id === "a" && porPeso([{ peso: 1, id: "a" }, { peso: 3, id: "b" }], r).id === "b");
  t("porPeso: vazio, sem sorte ou sem peso dá null", porPeso([], r) === null && porPeso([{ peso: 1 }], null) === null && porPeso([{ peso: 0 }], r) === null);
  t("e o peso pode vir de uma função", porPeso([{ p: 0 }, { p: 2, id: "x" }], r, (x) => x.p).id === "x");
  /* a leitura e a resposta do vilão: as mesmas de antes da AT1, pela semente */
  const mente = { nome: "Morvane", passo: 3, quanto: 3, certezaMax: 2, ignora: 3, fama: 30, nivel: 5, heroiRico: true, desdeQueAgiu: 9 };
  const l1 = lerOHeroi(mente, { sorte: dadoDo("vilao", 1) });
  t("o vilão lê o herói pela mesma semente do mesmo jeito", !!l1 && l1.id === lerOHeroi(mente, { sorte: dadoDo("vilao", 1) }).id);
  const rs = responder(mente, { sorte: dadoDo("vilao", 2) });
  t("e responde", !!rs && !!rs.resposta && rs.resposta.id === responder(mente, { sorte: dadoDo("vilao", 2) }).resposta.id);
}

console.log(`\no ator: ${ok} passaram, ${xx} falharam`);
if (xx) process.exit(1);
