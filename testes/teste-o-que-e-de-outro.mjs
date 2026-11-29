/* O QUE É DE OUTRO (27/11/2026) — src/o-que-e-de-outro.js, e as três classes do Lote B da
   décima oitava sessão jogada

   A pessoa: «conserte o sistema e não caso a caso». A sessão mostrou três classes, e esta suíte
   prova o MECANISMO de cada uma com frases e nomes de prova (nunca os da sessão):

   §1  a tabela: cada intenção que a porta manda ao dado tem um desafio que existe;
   §2  o dado da troca é da porta: com a intenção dela, o catálogo rola a frase que a lista
       dele não ouve (furto de moeda sem «bolsa», tomar de coisa fora da lista);
   §3  a coisa é achada pela POSSE: o que a vítima tem com esse nome é a coisa, ainda que o
       nome fale de bolso; só a cabeça do nome diz que é o dinheiro;
   §4  a vítima é QUEM TEM a coisa: a banca, quando a coisa é do estoque dela; o dito, quando
       ele a tem; o único que a tem, quando o dito não; o dito, de mãos vazias, quando ninguém;
   §5  o furto por transação (os-caminhos-da-posse.js) segue a mesma régua;
   §6  o tomar: o que a posse tem se toma, sem a lista de coisas de mão;
   §7  o ouvido: a oração-moldura não é a ação — a ação é a primeira oração que abre por verbo
       (pares negativos: a moldura sem troca continua sem troca);
   §8  a IA leitora: a leitura fraca que fala de posse é dúvida, e ela é chamada;
   §9  a fiação no App (o texto do App): em calou, só com a porta, sem bloco no prompt. */
import { readFileSync } from "node:fs";
import { O_QUE_E_DE_OUTRO, oDesafioDaTrocaAoDado, aCoisaNaPosse, ehODinheiro, quemTemACoisa } from "../src/o-que-e-de-outro.js";
import { oFurtoPorTransacao } from "../src/os-caminhos-da-posse.js";
import { lerAcao, desafioPorId } from "../src/desafios.js";
import { oVereditoDaTroca } from "../src/o-veredito-da-troca.js";
import { oOuvido } from "../src/o-ouvido.js";
import { aLeitoraDecide, A_LEITORA } from "../src/a-leitora.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = JSON.stringify;

/* ---------------------------------------------------------------- */
sec("§1 a tabela");
for (const [it, id] of Object.entries(O_QUE_E_DE_OUTRO.desafioDaIntencao)) t(`«${it}» rola um desafio que existe (${id})`, !!desafioPorId(id));
t("a tabela é congelada", Object.isFrozen(O_QUE_E_DE_OUTRO) && Object.isFrozen(O_QUE_E_DE_OUTRO.desafioDaIntencao));

sec("§2 o dado da troca é da porta");
t("pelo tipo e pela intenção inteira", oDesafioDaTrocaAoDado("furto") === "bater_carteira" && oDesafioDaTrocaAoDado({ tipo: "tomar" }) === "forcar");
t("o que não vai ao dado não tem desafio (e o lixo não estoura)", oDesafioDaTrocaAoDado("comprar") === "" && oDesafioDaTrocaAoDado(null) === "" && oDesafioDaTrocaAoDado({}) === "" && oDesafioDaTrocaAoDado(42) === "");
{
  const CTX = { personagem: { atributos: {}, pericias: [] }, semente: "s", lugar: "o mercado de prova" };
  /* frases de prova: o furto de moeda que não diz «bolsa», contado ou não */
  for (const f of ["Furto as pratas do Osvaldo enquanto ele dorme.", "Furto sete moedas da Isaura quando ela se distrai.", "Surrupio umas moedas do Bento"]) {
    const v = lerAcao(f, { ...CTX, intencaoDaPorta: "furto" });
    t(`com a porta dizendo furto, «${f}» rola a mão leve`, v && v.tipo === "teste" && v.id === "bater_carteira", J(v && { tipo: v.tipo, id: v.id }));
  }
  const vT = lerAcao("Arrebato o cachimbo de osso da mão do Osvaldo.", { ...CTX, intencaoDaPorta: "tomar" });
  t("com a porta dizendo tomar, o tomar rola a força", vT && vT.tipo === "teste" && vT.id === "forcar", J(vT && vT.id));
  /* o par negativo: sem a porta, a mesma conversa continua sem dado (a decisão é da porta, não da frase) */
  const vN = lerAcao("Conto ao Osvaldo que as pratas dele sumiram ontem.", CTX);
  t("sem a porta, a conversa sobre moedas não rola nada", !vN || vN.tipo !== "teste" || vN.id !== "bater_carteira", J(vN && vN.id));
  const vC = lerAcao("Furto a bolsa do Osvaldo.", CTX);
  t("o catálogo continua a ouvir o que já ouvia (furto a bolsa), sem a porta", vC && vC.id === "bater_carteira");
}

sec("§3 a coisa é achada pela posse");
const POSSE_MERCADOR = Object.freeze({ moedas: 9, itens: Object.freeze(["Balança de bolso", "Lanterna de latão"]), emUso: Object.freeze([]) });
t("o nome inteiro, a cabeça e o plural casam com o que ele tem", aCoisaNaPosse("Lanterna de latão", POSSE_MERCADOR) === "Lanterna de latão" && aCoisaNaPosse("a lanterna", POSSE_MERCADOR) === "Lanterna de latão" && aCoisaNaPosse("lanternas", POSSE_MERCADOR) === "Lanterna de latão");
t("«a balança de bolso» é a balança que ele tem (o bolso do nome não a faz dinheiro)", aCoisaNaPosse("a balança de bolso", POSSE_MERCADOR) === "Balança de bolso");
t("o que ele não tem não aparece", aCoisaNaPosse("o martelo", POSSE_MERCADOR) === null && aCoisaNaPosse("", POSSE_MERCADOR) === null && aCoisaNaPosse("a balança", null) === null);
t("a cabeça do nome diz o dinheiro: a bolsa de moedas, as pratas, a carteira", ehODinheiro("a bolsa de moedas") && ehODinheiro("moedas") && ehODinheiro("carteira de couro"));
t("…e não o complemento: a balança de bolso, o cinto não é a cabeça de «fivela de cinto»", !ehODinheiro("a balança de bolso") && !ehODinheiro("fivela de cinto") && !ehODinheiro(""));

sec("§4 a vítima é quem tem a coisa");
const CANDS = Object.freeze([
  Object.freeze({ id: "npc|osvaldo", nome: "Osvaldo, o funileiro", posse: Object.freeze({ moedas: 4, itens: ["Cachimbo de osso"] }) }),
  Object.freeze({ id: "npc|isaura", nome: "Isaura", posse: Object.freeze({ moedas: 12, itens: ["Lanterna de latão"] }) }),
  Object.freeze({ id: "banca|7", nome: "O Tear Dourado", posse: Object.freeze({ moedas: 80, itens: ["Mapa das Salinas", "Lanterna de latão"] }) }),
]);
const congelado = J(CANDS);
{
  const r = quemTemACoisa({ coisa: "o mapa", dito: { nomes: ["o tear"] }, candidatos: CANDS });
  t("a coisa do estoque é da banca, ainda que dita «do tear» (o nome sem o resto)", r && r.id === "banca|7" && r.achada === "Mapa das Salinas" && r.pelaPosse, J(r));
  const r2 = quemTemACoisa({ coisa: "o mapa", dito: { id: "npc|registo-que-nao-esta", nomes: ["a casa"] }, candidatos: CANDS });
  t("o dito que não está e não tem: a vítima é a única que tem (a banca)", r2 && r2.id === "banca|7", J(r2));
  const r3 = quemTemACoisa({ coisa: "a lanterna", dito: { nomes: ["Isaura"] }, candidatos: CANDS });
  t("duas têm a lanterna: vale a dita (Isaura), com a lanterna dela", r3 && r3.id === "npc|isaura" && r3.achada === "Lanterna de latão", J(r3));
  const r4 = quemTemACoisa({ coisa: "a lanterna", dito: { nomes: ["Osvaldo"] }, candidatos: CANDS });
  t("o dito não tem, e duas têm: fica o dito, de mãos vazias (nada se adivinha)", r4 && r4.id === "npc|osvaldo" && r4.achada === null && !r4.pelaPosse, J(r4));
  const r5 = quemTemACoisa({ coisa: "as moedas", dito: { nomes: ["Isaura"] }, candidatos: CANDS });
  t("a moeda é de quem foi dito", r5 && r5.id === "npc|isaura" && r5.achada === null, J(r5));
  const r6 = quemTemACoisa({ coisa: "", dito: { id: "npc|osvaldo" }, candidatos: CANDS });
  t("sem coisa dita, pelo id do dito", r6 && r6.id === "npc|osvaldo" && r6.nome === "Osvaldo");
  t("ninguém dito e ninguém que tenha: null", quemTemACoisa({ coisa: "o martelo", dito: {}, candidatos: CANDS }) === null);
  t("o lixo não estoura", quemTemACoisa(null) === null && quemTemACoisa({ candidatos: "x" }) === null);
  t("a saída é congelada e a entrada não muda", Object.isFrozen(r) && J(CANDS) === congelado);
}

sec("§5 o furto por transação segue a mesma régua");
{
  const fI = oFurtoPorTransacao({ vitima: "npc|merc", coisa: "a balança de bolso", posse: POSSE_MERCADOR, turno: 3, frase: "f" });
  t("furtar «a balança de bolso» tira a balança (antes, o bolso do nome dava moedas)", fI.transacoes.length === 1 && fI.transacoes[0].oQue.tipo === "item" && fI.transacoes[0].oQue.nome === "Balança de bolso", J(fI.transacoes[0] && fI.transacoes[0].oQue));
  const fM = oFurtoPorTransacao({ vitima: "npc|merc", coisa: "a bolsa de moedas", posse: POSSE_MERCADOR, turno: 3, frase: "f" });
  t("furtar «a bolsa de moedas» tira a moeda que ele tem", fM.transacoes.length === 1 && fM.transacoes[0].oQue.tipo === "moedas" && fM.transacoes[0].oQue.quantos === 9);
  const fS = oFurtoPorTransacao({ vitima: "npc|merc", coisa: "o martelo", posse: POSSE_MERCADOR, turno: 3, frase: "f" });
  t("o que ele não tem não vem (semACoisa), e nada se inventa", fS.transacoes.length === 0 && fS.semACoisa);
}

sec("§6 o tomar: o que a posse tem se toma");
{
  const ficha = { moedas: 10, inventario: [], equipamento: [], grupo: [] };
  const base = { ficha, intencao: { tipo: "tomar", coisa: "balança" }, alvo: { nome: "Osvaldo" }, presentes: ["Osvaldo"], semente: "s", lugar: "x", dia: 1 };
  const sem = oVereditoDaTroca("arrebato a balança da mão do Osvaldo", base);
  const com = oVereditoDaTroca("arrebato a balança da mão do Osvaldo", { ...base, naPosse: true });
  t("sem a posse conferida, a lista de coisas de mão ainda julga (o jogo sem registro)", sem && sem.estado === "negada", J(sem && sem.estado));
  t("com a posse conferida (ele tem a balança), o tomar espera o dado", com && com.estado === "pendente", J(com && com.estado));
}

sec("§7 o ouvido: a oração-moldura não é a ação");
{
  const CENA = { heroi: { moeda: 30, carrega: ["Faca de cozinha"] }, pessoas: [{ nome: "Osvaldo" }, { nome: "Isaura" }], bancas: [{ nome: "O Tear Dourado", vende: [{ item: "Lanterna de latão", preco: 6 }, { item: "Mapa das Salinas", preco: 40 }] }], foco: null };
  const casos = [
    ["Depois do almoço, compro uma lanterna no Tear Dourado.", "comprar"],
    ["Já que sobrou dinheiro: compro o mapa das salinas do Tear Dourado.", "comprar"],
    ["Aproveito que o Osvaldo cochila e furto as moedas dele.", "furtar"],
    ["Enquanto a Isaura conta a história, furto a bolsa dela.", "furtar"],
    ["Quando o sino tocar, vendo a faca de cozinha ao Osvaldo.", "vender"],
  ];
  for (const [f, sub] of casos) { const l = oOuvido(f, CENA); t(`«${f}» → ${sub}`, l.familia === "trocar" && l.subtipo === sub, `${l.familia}/${l.subtipo} ${l.confianca}`); }
  /* os pares negativos: a moldura com outra ação continua outra ação */
  for (const [f, fam] of [["Antes de comprar qualquer coisa, olho as lanternas do Tear Dourado.", "olhar"], ["Enquanto o Osvaldo fala de dinheiro, fico quieto.", "esperar"], ["Quando a Isaura terminar, vamos embora.", "mover"]]) {
    const l = oOuvido(f, CENA);
    t(`«${f}» → ${fam}, sem troca`, l.familia === fam, `${l.familia}/${l.subtipo}`);
  }
  const semV = oOuvido("Duas lanternas, por favor.", CENA);
  t("a oração sem verbo que nomeia posse continua a ser lida por si (não salta)", semV.familia === "trocar", `${semV.familia}/${semV.subtipo}`);
  t("o traço `posseDita`: a frase que nomeia moeda ou coisa da cena", oOuvido("Penso nas moedas que perdi.", CENA).posseDita === true && oOuvido("Penso na vida.", CENA).posseDita === false);
}

sec("§8 a IA leitora: a leitura fraca que fala de posse é dúvida");
{
  const lim = A_LEITORA.duvida.confiancaAte;
  t("o limiar é número de tabela (o do caminho sem verbo do ouvido)", typeof lim === "number" && lim > 0 && lim < 0.5, lim);
  t("fraca e com posse dita: chama", aLeitoraDecide({ familia: "agir", confianca: lim, posseDita: true }) === true);
  t("fraca e sem posse dita: não chama (a regra de sempre)", aLeitoraDecide({ familia: "agir", confianca: lim, posseDita: false }) === false);
  t("forte e sem coisa: não chama (o ouvido sabe o que leu)", aLeitoraDecide({ familia: "agir", confianca: 0.9, posseDita: true }) === false);
  t("onde o ouvido manda continua a mandar (o tomar)", aLeitoraDecide({ familia: "trocar", subtipo: "furtar", confianca: lim, posseDita: true }) === false);
}

sec("§9 a fiação no App");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o App importa o órgão", /import \{ oDesafioDaTrocaAoDado, quemTemACoisa, aCoisaNaPosse \} from "\.\/o-que-e-de-outro\.js";/.test(APP));
  t("o teste da porta só com a chave, só com a troca dela, em calou", /mestreVivoLigado\(\) && ovT && ovT\.frase === acao && ovT\.troca && !ovT\.fechou && ovT\.intencao && oDesafioDaTrocaAoDado\(ovT\.intencao\)\) v = lerAcao\(acao, \{ \.\.\.ctxDesafio\(\), intencaoDaPorta: ovT\.intencao\.tipo \}\) \|\| v;\s*\} catch \(e\) \{ calou\("a troca ao dado · o teste da porta", e\); \}/.test(APP));
  t("a vítima do furto por quem tem a coisa, em calou", /const qt = quemTemACoisa\(\{[^\n]*\}\);[\s\S]{0,200}\} catch \(e\) \{ calou\("o furto · quem tem a coisa", e\); \}/.test(APP));
  t("o tomar confere a posse, em calou", /ctx\.naPosse = true;[\s\S]{0,40}\} catch \(e\) \{ calou\("o tomar · a coisa na posse", e\); \}/.test(APP));
  t("nada disto vai ao prompt (o órgão não é lido por quem monta o Narrador)", !/O_QUE_E_DE_OUTRO/.test(APP));
}

console.log(`\n${bons} ok, ${maus} XX`);
process.exit(maus ? 1 : 0);
