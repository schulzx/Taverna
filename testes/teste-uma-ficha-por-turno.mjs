/* UMA FICHA POR TURNO (05/12/2026, Pacote AB do lote da 21.ª — a 27.ª sessão, AB1: a ficha perde o que o
   sistema deu). Prova o módulo puro src/uma-ficha-por-turno.js — a vista que sabe o que já foi, a ficha da
   entrada, a conta do turno e o conserto — com casos inéditos da classe (nenhum número, nome ou frase da sessão),
   e a fiação do App por âncora. O caminho jogado está na bancada: frases-da-ficha-que-fica.json. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  UMA_FICHA_POR_TURNO, aVistaComPassado, aFichaDaEntrada, oXpTotal, oRetratoDaConta, aDiferenca,
  aContaDoTurno, oConsertoDaConta, aLinhaDaConta,
} from "../src/uma-ficha-por-turno.js";
import { XP_POR_NIVEL } from "../src/constantes.js";
import { ESPOLIO_NO_TURNO } from "../src/motor/quests-do-turno.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const APP = fs.readFileSync(path.join(AQUI, "..", "src", "App.jsx"), "utf8");
let ok = 0, mal = 0;
const t = (nome, cond) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome); } };
const sec = (s) => console.log("\n" + s);

const heroi = (o = {}) => ({ nome: "Teodora", nivel: 1, xp: 40, moedas: 12, inventario: ["Corda"], equipamento: [], equipados: {}, ...o });

/* a vista de mentira: o campo de um estado, como estado.js#vistaDoCampo */
const umaVista = (inicial) => { const caixa = { current: { personagem: inicial } }; return { caixa, vista: { get current() { return caixa.current.personagem; }, set current(v) { caixa.current = { ...caixa.current, personagem: v }; } } }; };

sec("1. a tabela");
t("os campos conferidos são moedas, XP e itens", UMA_FICHA_POR_TURNO.campos.join(",") === "moedas,xp,itens");
t("o conserto só vale para a quest, e exige moedas E XP perdidos juntos", UMA_FICHA_POR_TURNO.reparaveis.join() === "quest" && UMA_FICHA_POR_TURNO.exige.join() === "moedas,xp");
t("a chave da paga é a de motor/quests-do-turno.js (uma fonte só)", UMA_FICHA_POR_TURNO.chaveDaPaga === ESPOLIO_NO_TURNO.chave);

sec("2. a vista que sabe o que já foi");
{
  const a = heroi(), b = heroi({ moedas: 30 }), c = heroi({ moedas: 31 });
  const { caixa, vista } = umaVista(a);
  const v = aVistaComPassado(vista);
  t("lê o valor do estado", v.current === a);
  v.current = b;
  t("escreve no estado (substitui, não muta)", caixa.current.personagem === b && a.moedas === 12);
  t("a ficha que saiu já foi a viva", v.jaFoiViva(a) === true);
  t("a viva de agora não é passado, e a ficha nova também não", v.jaFoiViva(b) === false && v.jaFoiViva(c) === false);
  t("null e lixo nunca são passado", v.jaFoiViva(null) === false && v.jaFoiViva(7) === false);
  const d1 = v.abrirODiario();
  v.etiquetar("quest", ["espolio:q1"], () => { v.current = c; });
  v.current = b;
  const d2 = v.abrirODiario();
  v.current = a;
  const l1 = d1.fechar(), l2 = d2.fechar();
  t("o diário vê cada escrita, na ordem, com o antes e o depois", l1.length === 3 && l1[0].antes === b && l1[0].depois === c && l1[2].depois === a);
  t("a escrita etiquetada é lançamento anunciado, com a chave", l1[0].anunciado === true && l1[0].de === "quest" && l1[0].chave === "espolio:q1" && l1[1].anunciado === false);
  t("dois diários sobrepostos: o segundo só vê o que veio depois dele", l2.length === 1 && l2[0].depois === a);
  v.current = c;
  t("o diário fechado não cresce mais", d1.lancamentos.length === 3);
  t("a etiqueta acaba com a função, mesmo se ela estourar", (() => { try { v.etiquetar("quest", "", () => { throw new Error("x"); }); } catch { /* esperado */ } const d = v.abrirODiario(); v.current = b; const l = d.fechar(); return l[0].anunciado === false; })());
  t("escrever o mesmo objeto não é lançamento", (() => { const d = v.abrirODiario(); v.current = v.current; return d.fechar().length === 0; })());
}

sec("3. a ficha da entrada (só semeia, e só se é nova)");
{
  const viva = heroi({ moedas: 50 }), velha = heroi({ moedas: 13 }), nova = heroi({ moedas: 77 });
  const passado = (p) => p === velha;
  t("sem argumento, a viva", aFichaDaEntrada({ argumento: null, viva, jaFoiViva: passado }) === viva);
  t("o argumento que é a própria viva, a viva", aFichaDaEntrada({ argumento: viva, viva, jaFoiViva: passado }) === viva);
  t("o argumento que JÁ FOI a viva não volta por cima dela (o retrato de antes da paga)", aFichaDaEntrada({ argumento: velha, viva, jaFoiViva: passado }) === viva);
  t("o argumento novo (montado agora por quem chama) semeia", aFichaDaEntrada({ argumento: nova, viva, jaFoiViva: passado }) === nova);
  t("sem viva nenhuma, o argumento", aFichaDaEntrada({ argumento: nova, viva: null }) === nova);
  t("nada serve: null (nunca lixo)", aFichaDaEntrada({ argumento: "x", viva: undefined }) === null && aFichaDaEntrada() === null);
  t("sem o juiz do passado, o argumento diferente semeia (a regra de antes da vista)", aFichaDaEntrada({ argumento: velha, viva }) === velha);
}

sec("4. o retrato e o XP total");
{
  t("o XP total soma os níveis já subidos", oXpTotal({ nivel: 3, xp: 5 }) === XP_POR_NIVEL(1) + XP_POR_NIVEL(2) + 5);
  t("save antigo sem nível nem XP: zero, sem NaN", oXpTotal({}) === 0 && oXpTotal(null) === 0);
  const r = oRetratoDaConta(heroi({ inventario: ["Corda", { nome: "Flecha", qtd: 3 }], equipamento: [{ nome: "Machado" }], equipados: { arma: { nome: "Adaga" }, escudo: null } }));
  t("o retrato conta os itens por nome, com a quantidade e o vestido", r.itens.Corda === 1 && r.itens.Flecha === 3 && r.itens.Machado === 1 && r.itens.Adaga === 1 && !("null" in r.itens));
  t("ficha null não tem retrato", oRetratoDaConta(null) === null);
  const d = aDiferenca(oRetratoDaConta(heroi()), oRetratoDaConta(heroi({ moedas: 20, inventario: [] })));
  t("a diferença diz só o que mudou", d.moedas === 8 && d.itens.Corda === -1 && d.xp === undefined);
}

sec("5. a conta do turno");
const lanc = (de, chave, antes, depois, anunciado = !!de) => ({ de, chave, anunciado, antes, depois });
{
  const p0 = heroi(), pPaga = heroi({ moedas: 12 + 25, xp: 40 + 90 }), pResp = heroi({ moedas: 12, xp: 40 });
  /* o caso da classe: a paga escreveu a viva, e a resposta regravou a ficha de antes */
  const c1 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "espolio:q7", p0, pPaga), lanc("", "", pPaga, pResp)], fim: pResp });
  t("a paga desfeita por uma escrita sem anúncio é perdida", !c1.bate && c1.perdidos.length === 1 && c1.perdidos[0].chave === "espolio:q7");
  t("e o que falta é o que a paga deu, nos campos que se perderam", c1.perdidos[0].falta.moedas === 25 && c1.perdidos[0].falta.xp === 90 && c1.perdidos[0].campos.join() === "moedas,xp");
  /* o par: a mesma paga, e a resposta que parte da viva (soma o seu, não apaga) */
  const pResp2 = heroi({ moedas: 37 - 5, xp: 130 });
  const c2 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "espolio:q7", p0, pPaga), lanc("", "", pPaga, pResp2)], fim: pResp2 });
  t("a cobrança legítima de moedas que não tira XP não desfaz a paga", c2.bate);
  /* dois lançamentos no mesmo turno, e só um perdido */
  const pA = heroi({ moedas: 20 }), pB = heroi({ moedas: 20, xp: 100 }), pC = heroi({ moedas: 20, xp: 40 });
  const c3 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pA), lanc("lugar", "", pA, pB), lanc("", "", pB, pC)], fim: pC });
  t("dois lançamentos: só o que foi desfeito aparece", c3.perdidos.length === 1 && c3.perdidos[0].de === "lugar" && c3.perdidos[0].falta.xp === 60);
  /* ganho de item */
  const pI = heroi({ inventario: ["Corda", "Amuleto"] });
  const c4 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pI), lanc("", "", pI, p0)], fim: p0 });
  t("o item que a quest deu e uma escrita velha tirou é perdido", c4.perdidos.length === 1 && c4.perdidos[0].falta.itens.Amuleto === 1);
  /* perda anunciada */
  const pPerda = heroi({ moedas: 2 });
  const c5 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pPerda), lanc("", "", pPerda, p0)], fim: p0 });
  t("a perda anunciada (o preço) que a escrita velha desfaz também é perdida", c5.perdidos.length === 1 && c5.perdidos[0].falta.moedas === -10);
  /* o par da perda: a escrita seguinte gasta mais, no mesmo sentido */
  const c6 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pPerda), lanc("", "", pPerda, heroi({ moedas: 0 }))], fim: heroi({ moedas: 0 }) });
  t("andar no mesmo sentido não é desfazer", c6.bate);
  /* nível que sobe: a paga atravessa o nível e a escrita velha volta para trás dele */
  const pNivel = heroi({ nivel: 2, xp: 10, moedas: 12 });
  const c7 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "espolio:q9", p0, pNivel), lanc("", "", pNivel, p0)], fim: p0 });
  t("o XP com subida de nível é contado pelo total (a paga que subiu o nível e se perdeu)", c7.perdidos.length === 1 && c7.perdidos[0].falta.xp === oXpTotal(pNivel) - oXpTotal(p0));
  /* uma escrita anunciada que tira o que outra anunciada deu não é perda (o sistema disse as duas) */
  const c8 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pA), lanc("compra", "", pA, p0)], fim: p0 });
  t("o anunciado contra o anunciado não é perda", c8.bate);
  /* a ficha do fim que não é a do último lançamento */
  const c9 = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pA)], fim: heroi({ moedas: 3 }) });
  t("a escrita que passou por fora da vista é dita (fora)", !c9.bate && c9.fora && c9.fora.moedas === -17);
  t("turno sem lançamento nenhum, com a ficha igual: bate", aContaDoTurno({ inicio: p0, lancamentos: [], fim: p0 }).bate);
  t("tudo null: bate, sem estourar", aContaDoTurno({ inicio: null, lancamentos: null, fim: null }).bate);
  t("lançamento torto não derruba a conta", aContaDoTurno({ inicio: p0, lancamentos: [null, 3, lanc("quest", "", null, null)], fim: p0 }).bate);
}

sec("6. o conserto (só onde a idempotência é provada)");
{
  const p0 = heroi(), pPaga = heroi({ moedas: 37, xp: 130 }), pVelha = heroi();
  const conta = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "espolio:q7", p0, pPaga), lanc("", "", pPaga, pVelha)], fim: pVelha });
  const r1 = oConsertoDaConta({ conta, ficha: pVelha, aplicadas: { "espolio:q7": 1 }, repostas: [] });
  t("a paga com a chave em `aplicadas` volta: só o que falta", r1.repos.length === 1 && r1.ficha.moedas === 37 && r1.ficha.xp === 130 && r1.repostas.includes("espolio:q7"));
  t("a ficha nova é outra (a de antes não é mutada)", r1.ficha !== pVelha && pVelha.moedas === 12);
  const r2 = oConsertoDaConta({ conta, ficha: r1.ficha, aplicadas: { "espolio:q7": 1 }, repostas: r1.repostas });
  t("correr o conserto de novo não paga duas vezes", r2.repos.length === 0 && r2.ficha === r1.ficha);
  const r3 = oConsertoDaConta({ conta, ficha: pVelha, aplicadas: {}, repostas: [] });
  t("sem a chave em `aplicadas` (a paga nunca foi aplicada), nada volta", r3.repos.length === 0 && r3.ficha === pVelha);
  const contaSoMoedas = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "espolio:q8", p0, heroi({ moedas: 30 })), lanc("", "", heroi({ moedas: 30 }), p0)], fim: p0 });
  t("a paga que perdeu só as moedas (sem o XP) só se registra", oConsertoDaConta({ conta: contaSoMoedas, ficha: p0, aplicadas: { "espolio:q8": 1 } }).repos.length === 0);
  const contaAchado = aContaDoTurno({ inicio: p0, lancamentos: [lanc("quest", "", p0, pPaga), lanc("", "", pPaga, p0)], fim: p0 });
  t("o lançamento sem chave de paga só se registra", oConsertoDaConta({ conta: contaAchado, ficha: p0, aplicadas: { "espolio:q7": 1 } }).repos.length === 0);
  const contaLugar = aContaDoTurno({ inicio: p0, lancamentos: [lanc("lugar", "espolio:q7", p0, pPaga), lanc("", "", pPaga, p0)], fim: p0 });
  t("de outra origem que não a quest, nunca se conserta", oConsertoDaConta({ conta: contaLugar, ficha: p0, aplicadas: { "espolio:q7": 1 } }).repos.length === 0);
  const pN = heroi({ nivel: 1, xp: 0, moedas: 0 });
  const pNp = heroi({ nivel: 1, xp: XP_POR_NIVEL(1) + 3, moedas: 5 });
  const cN = aContaDoTurno({ inicio: pN, lancamentos: [lanc("quest", "espolio:qn", pN, pNp), lanc("", "", pNp, pN)], fim: pN });
  const rN = oConsertoDaConta({ conta: cN, ficha: pN, aplicadas: { "espolio:qn": 1 } });
  t("o XP reposto que atravessa o nível sobe o nível (aplicarNivel)", rN.repos.length === 1 && rN.ficha.nivel === 2 && oXpTotal(rN.ficha) === oXpTotal(pNp));
  t("ficha null ou conta null: nada muda, sem estourar", oConsertoDaConta({ conta: null, ficha: null }).repos.length === 0 && oConsertoDaConta({ conta, ficha: null }).ficha === null);
  t("a linha de depuração diz o que se perdeu e o que voltou", /espolio:q7/.test(aLinhaDaConta(conta, r1.repos)) && aLinhaDaConta(conta, r1.repos).startsWith(UMA_FICHA_POR_TURNO.registro));
  t("conta que bate não tem linha", aLinhaDaConta({ bate: true, perdidos: [] }) === "");
}

sec("7. a fiação no App (por âncora)");
{
  const iE = APP.indexOf("const enviar = useCallback(async (conteudo, persAtual, histBase) => {");
  const corpoE = APP.slice(iE, APP.indexOf("}, [historico, mensagens, aplicarResposta, salvar, nomeCampanha, mundo]);", iE));
  t("enviar semeia a viva antes da foto do envio", corpoE.indexOf("const fichaDaEntrada = semearAViva(persAtual); persAtual = null;") > 0 && corpoE.indexOf("semearAViva(persAtual)") < corpoE.indexOf("fotoEnvio = fotografarOTurno("));
  t("e o semear vem depois da fila do envio (a vez de quem está no ar)", corpoE.indexOf("depoisDaVez(conteudo, persAtual, histBase)") < corpoE.indexOf("semearAViva(persAtual)"));
  t("nenhum passo de enviar prefere o argumento à viva", !/persAtual \|\| (personagemRef\.current|fichaViva\(\))/.test(corpoE));
  t("aplicarResposta parte da viva (o argumento só semeia)", /let pers = semearAViva\(persAtual\) \|\| personagem;/.test(APP));
  t("a conta do turno corre na fila, em calou, e só no turno que deu certo", corpoE.includes("aContaDoTurno({ inicio: dF.inicio, lancamentos: dF.fechar(), fim: fichaViva() })") && corpoE.includes("if (dF && !turnoInteiroDaFicha) dF.fechar();") && corpoE.includes('calou("AB · a conta do turno"'));
  t("o conserto lê `aplicadas` do registo das quests", corpoE.includes("aplicadas: garantirQuestsDaEspinha((espinhaRef.current || {}).quests).aplicadas"));
  t("a escrita da quest vai etiquetada com as chaves das pagas que nasceram nela", APP.includes('personagemRef.etiquetar("quest", chavesDaPaga, () => { personagemRef.current = e.personagem; })'));
  t("o save do fim da resposta grava a viva da hora", APP.includes("salvar({ personagem: fichaViva() || pers, historico: histFinal"));
  t("o preço da derrota no confronto cobra-se depois de a ficha da luta ir à viva", (() => { const i = APP.indexOf("const fecharSemSaida = "); const c = APP.slice(i, APP.indexOf("const fecharSeTodosCairam", i)); return c.indexOf("pers = mudarFicha(() => pers) || pers;") < c.indexOf("cobrarADerrotaNoConfronto(desfechoDoFecho);"); })());
  t("o passo de dentro do turno (a conjuração da luta) escolhe sem escrever: a ficha de trabalho segue, a velha cede", /const limparConjuracoesDaLuta = \(persBase\) => \{[\s\S]{0,700}?const p0 = aFichaDoPasso\(persBase\);/.test(APP) && /const aFichaDoPasso = \(argumento\) => \{[\s\S]{0,200}?aFichaDaEntrada\(\{ argumento, viva, jaFoiViva: personagemRef\.jaFoiViva \}\)/.test(APP));
  t("a vista da ficha sabe o que já foi", APP.includes("r.current = aVistaComPassado(vistaDoCampo(estadoRef, campo));"));
}

console.log(`\numa ficha por turno: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
