/* A MÃO E O PREÇO DIZEM A VERDADE (04/12/2026, Pacote T do lote da 21.ª, depois da 25.ª sessão)

   A 25.ª viu a compra por frase («compro X pelo preço que combinamos») lida como
   escambo em que o herói DAVA a coisa que queria receber; o fato de ferro disse
   «nada mudou de mão», e a prosa contou as moedas pagas e o arco guardado sem
   que o conferente cortasse nada; e o mercador disse por extenso um preço que
   não era o do sistema. Três classes e uma lei, provadas aqui com casos escritos
   para elas (uma forja, uma botica, nomes de prova; nenhuma frase da sessão é o
   único caso da sua classe), cada uma com o par que não pode mudar:

   §1  a direção da posse (o-ouvido.js): o preço REFERIDO depois do «por» é a
       moeda do preço vigente, e a coisa à venda que não está na bolsa do herói
       é o que ele RECEBE — compra, nunca escambo de coisa que ele não tem; o
       par: o escambo com coisa do herói continua escambo, e a coisa que não é
       dele do outro lado vira a recusa verdadeira («não tenho cavalo»);
   §2  a mão fechada pela recusa (a-mao-do-turno.js): o fato que só recusa fecha
       a mão como a ausência de fato, e o App confere a resposta contra isso; o
       par: o fato feito, a bolsa que mexeu e a dívida que abriu não fecham;
   §3  o conferente da mão fechada nos dois sentidos (o-conferente-da-prosa.js#
       podarAEntradaNaMao): a moeda e a coisa que entram, saem ou que o herói
       guarda saem da prosa; o par: mostrar, continuar no balcão, contar e
       desistir, o «se», o «quase», a negação;
   §4  o preço na boca de quem vende (conferirOPrecoNaProsa, com o leitor de
       número do Juiz): algarismo, «◉» e por extenso trocam-se pelo preço
       vigente, na mesma voz; o par: o preço certo, o de outra coisa, a oferta
       do jogador, a bolsa, o número sem coisa;
   §5  a lei por porta (a troca): comprar, vender, dar, pedir, escambo e a
       pechincha acabam em fez, propõe ou recusa, e na recusa a mão fecha e a
       prosa que narra o contrário é cortada;
   §6  a fiação no App. */
import { readFileSync } from "node:fs";
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { aCenaDoOuvido, oOuvidoNaTroca } from "../src/motor/a-cena-do-ouvido.js";
import { A_MAO_DO_TURNO, aMaoDoTurno, aMaoFechou, oRetratoDaMao } from "../src/a-mao-do-turno.js";
import { podarAEntradaNaMao, conferirOPrecoNaProsa, oNumeroPorExtenso, aMaoQueMudaNaProsa, O_CONFERENTE } from "../src/motor/o-conferente-da-prosa.js";
import { oDinheiroDaProsa } from "../src/juiz-de-fidelidade.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* a cena de prova: uma forja com balcão, uma botica na mesma praça */
const RETRATO = Object.freeze({
  lugar: { nome: "Forja do Ganso", tipo: "ferraria" },
  pessoas: [{ nome: "Odalys Brasa", papel: "ferreira" }],
  bancas: [
    { id: "f1", nome: "Forja do Ganso", tipo: "ferreiro", estoque: [{ nome: "Elmo de Ferro", preco: 14, tipo: "armadura" }, { nome: "Machadinha", preco: 9, tipo: "arma" }, { nome: "Escudo Redondo", preco: 12, tipo: "escudo" }] },
    { id: "b2", nome: "Botica da Viúva", tipo: "boticario", estoque: [{ nome: "Tônico de Sálvia", preco: 6 }, { nome: "Unguento Amargo", preco: 11 }] },
  ],
  ficha: { moedas: 20, inventario: [{ nome: "Corda de cânhamo" }, { nome: "Lanterna" }], equipamento: [], equipados: { arma: { nome: "Lança" } }, suprimentos: { racoes: 2 } },
});
const CENA = aCenaDoOuvido(RETRATO);
const ouve = (f) => oOuvidoNaTroca(f, CENA);
const le = (f) => oOuvido(f, CENA);
const compra = (f, coisa) => { const o = ouve(f); return o.caminho === "aplicar" && o.leitura && o.leitura.subtipo === "comprar" && o.leitura.coisa === coisa; };

sec("§1 a direção da posse: a coisa que a frase quer RECEBER não vai para o lado de dar");
{
  /* o preço referido, de vários jeitos (nenhum é o da sessão) */
  for (const [f, coisa] of [
    ["Combinado, compro o elmo de ferro pelo preço que você falou.", "Elmo de Ferro"],
    ["levo a machadinha pelo valor combinado", "Machadinha"],
    ["compro o elmo de ferro pelo acertado", "Elmo de Ferro"],
    ["fico com o escudo redondo pelo mesmo preço", "Escudo Redondo"],
    ["fico com a machadinha pelo valor de antes", "Machadinha"],
    ["quero o tônico de sálvia pelo preço de tabela", "Tônico de Sálvia"],
    ["levo o unguento amargo pelo custo que você disse", "Unguento Amargo"],
  ]) {
    const o = ouve(f);
    t(`«${f}» é compra de ${coisa}, sem quantia (o preço é o vigente), e não escambo`, compra(f, coisa) && o.leitura.quantia == null, J(o.leitura && { s: o.leitura.subtipo, c: o.leitura.coisa, q: o.leitura.quantia, cam: o.caminho }));
  }
  t("o nome do preço é tabela do ouvido (precoReferido), e não regra de frase", Array.isArray(O_OUVIDO.precoReferido) && O_OUVIDO.precoReferido.includes("preco") && O_OUVIDO.precoReferido.includes("combinado"));
  /* os pares que já valiam continuam */
  t("o par: «compro o elmo de ferro» continua compra (o cartão)", compra("compro o elmo de ferro", "Elmo de Ferro"));
  t("o par: o preço dito em moedas continua o preço da frase (q = 14)", (() => { const o = ouve("compro o elmo de ferro por quatorze moedas"); return compra("compro o elmo de ferro por quatorze moedas", "Elmo de Ferro") && o.leitura.quantia === 14; })());
  t("o par: «fico com a machadinha por nove moedas» é compra pela quantia dita", (() => { const o = ouve("fico com a machadinha por nove moedas"); return o.leitura && o.leitura.subtipo === "comprar" && o.leitura.quantia === 9; })());
  t("o par: «fico com o elmo de ferro», sem moeda nem preço, não vira compra sozinho", ouve("fico com o elmo de ferro").caminho !== "aplicar");
  /* o escambo de verdade */
  { const l = le("compro o elmo de ferro pela minha lanterna"); t("o escambo com coisa do herói: ele DÁ a lanterna (é dele) e recebe o elmo", l.subtipo === "escambo" && l.coisa === "Lanterna", J({ s: l.subtipo, c: l.coisa })); }
  { const l = le("troco a corda de cânhamo pela machadinha"); t("«troco a minha coisa pela dele»: o herói dá a corda", l.subtipo === "escambo" && l.coisa === "Corda de cânhamo", J({ s: l.subtipo, c: l.coisa })); }
  /* a coisa que não é dele do outro lado: os lados trocam, e a recusa diz a verdade */
  { const o = ouve("compro o escudo redondo pelo meu cavalo"); t("«pelo meu cavalo» sem cavalo: a recusa fala do CAVALO, nunca «você não tem Escudo Redondo»", o.caminho === "nao" && o.negada && /cavalo/.test(o.negada.fato) && !/Escudo/.test(o.negada.fato), J(o.negada)); }
  { const o = ouve("troco o elmo de ferro por um martelo"); t("«troco o elmo (dela) por um martelo» sem martelo: o herói não dá o elmo dela; a recusa é do martelo", o.caminho === "nao" && /martelo/.test(o.negada.fato) && !/Elmo/.test(o.negada.fato), J(o.negada)); }
  /* o que não está à venda: a recusa, nunca escambo */
  { const o = ouve("compro a espada longa pelo preço combinado"); t("a coisa que ninguém vende aqui, com o preço referido: recusa («ninguém vende»)", o.caminho === "nao" && /vende/.test(o.negada.fato) && o.leitura.subtipo === "comprar", J(o.negada)); }
  /* menção não é presença: o preço como assunto, sem compra */
  t("o par: «espero aqui pelo preço da lanterna» não é compra", ouve("espero aqui pelo preço da lanterna").caminho !== "aplicar");
}

sec("§2 a mão fechada pela recusa: o fato que recusa fecha a mão");
{
  const M = A_MAO_DO_TURNO;
  const r0 = oRetratoDaMao({ moedas: 20, itens: ["Lanterna"], usos: {} }, null);
  const recusa = ouve("compro o escudo redondo pelo meu cavalo").negada.fato;
  const mr = aMaoDoTurno({ um: { fato: [recusa] }, antes: r0, agora: r0, turno: 5, presentes: [], nomes: {} });
  t("o fato que só recusa: a mão diz a recusa, e não o «além do fato» da troca feita", mr && mr.mao[0] === M.mao.recusada && !mr.mao.includes(M.mao.feita), J(mr));
  t("aMaoFechou: a recusa fecha a mão (o App confere a resposta contra ela)", aMaoFechou(mr));
  t("aMaoFechou: sem fato e sem mudança também (o que já valia)", aMaoFechou(aMaoDoTurno({ um: null, antes: r0, agora: r0, turno: 5, presentes: [], nomes: {} })));
  const feita = aMaoDoTurno({ um: { fato: ["Comprei Elmo de Ferro por ◉ 14. Narre só isto; nada mais muda de mão."] }, antes: r0, agora: oRetratoDaMao({ moedas: 6, itens: ["Lanterna", "Elmo de Ferro"], usos: {} }, null), turno: 5, presentes: [], nomes: {} });
  t("o par: o fato FEITO não fecha a mão (o «nada mais muda» não é selo de recusa)", feita && feita.mao[0] === M.mao.feita && !aMaoFechou(feita), J(feita && feita.mao));
  const mexeu = aMaoDoTurno({ um: { fato: [recusa] }, antes: r0, agora: oRetratoDaMao({ moedas: 26, itens: ["Lanterna"], usos: {} }, null), turno: 5, presentes: [], nomes: {} });
  t("o par: a recusa com a bolsa que mexeu (outro órgão pagou) não fecha a mão", mexeu && !aMaoFechou(mexeu), J(mexeu && mexeu.mao));
  const misto = aMaoDoTurno({ um: { fato: [recusa, "Paguei ◉ 2 a Odalys. Narre só isto; nada mais muda de mão."] }, antes: r0, agora: r0, turno: 5, presentes: [], nomes: {} });
  t("o par: um fato que recusa e outro que faz, no mesmo turno, não fecha a mão", misto && !aMaoFechou(misto));
  t("o selo da recusa é tabela (seloDaRecusa), e a linha cabe no corte da mão", M.seloDaRecusa.includes("nada mudou de mão") && M.mao.recusada.length <= M.teto.chars);
  t("lixo: aMaoFechou(null), ({}), ({ mao: 'x' }) é falso, nunca exceção", !aMaoFechou(null) && !aMaoFechou({}) && !aMaoFechou({ mao: "x" }));
}

sec("§3 o conferente da mão fechada, nos dois sentidos");
{
  const posses = [{ nome: "Corda de cânhamo" }, { nome: "Lanterna" }, { nome: "Lança" }];
  const ctx = { posses, doSistema: ["🎒 Você não tem cavalo."], pessoas: ["Odalys Brasa"] };
  const corta = (frase) => podarAEntradaNaMao(`A forja está quente e o fole sopra devagar. ${frase} Lá fora, a chuva insiste no telhado de zinco.`, ctx);
  const cortou = (frase) => corta(frase).podadas.some((p) => p.frase.includes(frase.slice(0, 18)));
  for (const f of [
    "Você conta as coroas na palma, e ela as recolhe com um aceno.",
    "Você paga as catorze moedas sem regatear.",
    "Você guarda o elmo na mochila.",
    "Odalys lhe passa o escudo redondo por cima da bigorna.",
    "Você entrega a lanterna à ferreira.",
    "Você conta as pratas, e a ferreira embolsa-as sem olhar.",
  ]) t(`a mão fechada corta: «${f}»`, cortou(f), J(corta(f).podadas));
  for (const f of [
    "Odalys mostra o elmo contra a luz da forja.",
    "O escudo redondo continua pendurado no gancho.",
    "Você conta as moedas e desiste, guardando a bolsa de volta.",
    "Se você pagar, ela embrulha o elmo num pano.",
    "Você quase entrega as moedas, mas recua.",
    "Ninguém lhe passa o escudo.",
    "Odalys oferece o elmo pelo preço de sempre.",
  ]) t(`o par: a mão fechada NÃO corta: «${f}»`, !cortou(f), J(corta(f).podadas));
  {
    const prosa = "O fole sopra devagar e a brasa estala. Odalys lhe passa o martelo de guerra por cima da bigorna. A chuva insiste no telhado.";
    const nega = podarAEntradaNaMao(prosa, { posses, doSistema: ["🛒 Ninguém aqui vende martelo."], pessoas: ["Odalys Brasa"] });
    t("a linha do sistema que NEGA não blinda a coisa: «Ninguém vende martelo» e a prosa que o passa sai", !/martelo/.test(nega.narrativa), nega.narrativa);
    const deu = podarAEntradaNaMao(prosa, { posses, doSistema: ["🤝 Odalys passa a você: Martelo de guerra"], pessoas: ["Odalys Brasa"] });
    t("o par: a linha que DEU o martelo continua a protegê-lo na prosa", /martelo/.test(deu.narrativa), deu.narrativa);
  }
  t("a saída é a régua do mundo fechado (aMaoQueMudaNaProsa lê a moeda embolsada pelo pronome)", aMaoQueMudaNaProsa("Você conta as peças de cobre, e ele as guarda no avental.", { posses }) === "pagamento");
  t("a quantia por extenso vem da tabela do número (voceDa lê «dezessete»)", O_CONFERENTE.maoFechada.voceDa.test("voce paga as dezessete moedas"));
}

sec("§4 o preço na boca de quem vende é o do sistema");
{
  const precos = [{ nome: "Elmo de Ferro", preco: 14 }, { nome: "Machadinha", preco: 9 }, { nome: "Unguento Amargo", preco: 11 }];
  const ctx = (frase) => ({ precos, frase, conhecidos: [20] });
  const confere = (p, frase = "olho a bancada") => conferirOPrecoNaProsa(p, ctx(frase));
  { const r = confere("Ela vira o elmo nas mãos. — Por esse, peço dezesseis, e não é muito.", "dou dez pelo elmo de ferro"); t("por extenso: «peço dezesseis» pelo elmo vira «catorze»… escrito por extenso", /pe[cç]o quatorze/.test(r.narrativa) && r.trocados.length === 1, J(r)); }
  { const r = confere("— O elmo de ferro? Sai por 17 moedas."); t("algarismo: «17 moedas» vira «14 moedas»", /14 moedas/.test(r.narrativa) && !/17/.test(r.narrativa), r.narrativa); }
  { const r = confere("— A machadinha custa ◉ 12, freguês."); t("o glifo: «◉ 12» vira «◉ 9»", /◉ 9\b/.test(r.narrativa), r.narrativa); }
  { const r = confere("— O unguento amargo? Treze moedas, e cheira mal de graça."); t("feminino e maiúscula: «Treze moedas» vira «Onze moedas»", /Onze moedas/.test(r.narrativa), r.narrativa); }
  { const r = confere("— A machadinha? Vinte e uma moedas."); t("«vinte e uma moedas» é 21 (o leitor soma o «e uma»), e vira «Nove»", /Nove moedas/.test(r.narrativa), r.narrativa); }
  { const r = confere("Ela aponta a machadinha. — Essa eu deixo por cinco.", "quanto custa a machadinha?"); t("a coisa da frase anterior da prosa: «deixo por cinco» é da machadinha", /deixo por nove/.test(r.narrativa), r.narrativa); }
  { const r = confere("— Dou-lhe por oito, e já é muito.", "quanto você quer pela machadinha?"); t("sem coisa na prosa, a da frase do jogador", /por nove/.test(r.narrativa), r.narrativa); }
  /* os pares */
  t("o par: o preço certo fica («catorze pelo elmo»)", confere("— O elmo de ferro? Quatorze moedas.").trocados.length === 0);
  t("o par: a oferta do jogador repetida para recusar fica («Dez? Não.»)", confere("— Dez pelo elmo de ferro? Não, senhor.", "dou dez moedas pelo elmo de ferro").trocados.length === 0);
  t("o par: a bolsa do herói fica («você tem vinte moedas»)", confere("Você tem vinte moedas e olha o elmo de ferro.").trocados.length === 0);
  t("o par: o número sem coisa à venda fica («três filhos»)", confere("Ela tem três filhos e dois cachorros. O fole range.").trocados.length === 0);
  t("o par: o preço de outra coisa da mesa, dito com ela, fica («a machadinha, nove»)", confere("— O elmo é caro; a machadinha sai por nove moedas.").trocados.length === 0);
  t("o par: duas coisas com preços diferentes e um número ambíguo: o portão não morde", confere("— Elmo e machadinha, os dois por trinta.").trocados.length === 0);
  t("o leitor é um só: o do Juiz (oDinheiroDaProsa) lê «por dezesseis» e dá a posição", (() => { const d = oDinheiroDaProsa("Dou-lhe por dezesseis, e pronto.", {}); return d.length === 1 && d[0].valor === 16 && "Dou-lhe por dezesseis, e pronto.".slice(d[0].ini, d[0].nfim) === "dezesseis"; })());
  t("a escrita por extenso é tabela (oNumeroPorExtenso)", J([1, 14, 21, 100, 140, 999].map((n) => oNumeroPorExtenso(n))) === J(["um", "quatorze", "vinte e um", "cem", "cento e quarenta", "novecentos e noventa e nove"]) && oNumeroPorExtenso(22, true) === "vinte e duas");
  t("lixo: prosa vazia, sem preços ou ctx nulo devolve a prosa", confere("").narrativa === "" && conferirOPrecoNaProsa("Dezesseis.", null).narrativa === "Dezesseis." && conferirOPrecoNaProsa("Por dezesseis o elmo.", { precos: null }).trocados.length === 0);
}

sec("§5 a lei por porta: a troca acaba em fez, propõe ou recusa — e a recusa vale na prosa");
{
  const posses = [{ nome: "Corda de cânhamo" }, { nome: "Lanterna" }, { nome: "Lança" }];
  const r0 = oRetratoDaMao({ moedas: 20, itens: ["Corda de cânhamo", "Lanterna", "Lança"], usos: {} }, null);
  const MENTIRA = "Odalys sorri. Você conta as moedas, e ela as recolhe sem pressa. Você guarda o escudo novo e sai para a chuva fina.";
  const frases = [
    "levo a machadinha pelo valor combinado", "vendo minha lanterna", "dou a corda de cânhamo para Odalys",
    "troco a corda de cânhamo pela machadinha", "compro o escudo redondo pelo meu cavalo", "compro a espada longa pelo preço combinado",
    "compro o tônico de sálvia por duas moedas", "fico com o elmo de ferro pelo mesmo preço", "compro o elmo de ferro",
  ];
  for (const f of frases) {
    const o = ouve(f);
    const fim = o.caminho === "aplicar" ? "fez/propõe" : o.caminho === "pergunta" ? "pergunta" : o.caminho === "nao" ? "recusa" : "";
    const comFato = o.caminho === "nao" ? !!(o.negada && o.negada.fato) : o.caminho === "pergunta" ? !!(o.pergunta && o.pergunta.linha) : o.caminho === "aplicar";
    let prosaFiel = true;
    if (o.caminho === "nao") {
      const mf = aMaoDoTurno({ um: { fato: [o.negada.fato] }, antes: r0, agora: r0, turno: 7, presentes: [], nomes: {} });
      const pod = podarAEntradaNaMao(MENTIRA, { posses, doSistema: [o.negada.linha || ""], pessoas: ["Odalys Brasa"] });
      prosaFiel = aMaoFechou(mf) && !/recolhe|guarda o escudo/.test(pod.narrativa);
      if (!prosaFiel) console.log("     ", J({ fecha: aMaoFechou(mf), mao: mf && mf.mao, prosa: pod.narrativa }));
    }
    t(`«${f}» → ${fim || "(silêncio)"}${o.caminho === "nao" ? " · a mão fecha e a prosa mentirosa sai" : ""}`, !!fim && comFato && prosaFiel, J({ cam: o.caminho, sub: o.leitura && o.leitura.subtipo }));
  }
}

sec("§6 a fiação no App");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o envio guarda a mão fechada pela pergunta do órgão (aMaoFechou: sem fato ou com o fato que recusa)", /maoFechadaDoTurnoRef\.current = aMaoFechou\(mf\)/.test(APP) && /import \{ aMaoFechou \} from "\.\/a-mao-do-turno\.js";/.test(APP));
  t("o preço na prosa corre atrás da chave do Mestre vivo, fora da luta, no calou", /if \(mestreVivoLigado\(\) && !combateRef\.current[^\n]*\)\s*\{[\s\S]{0,900}?conferirOPrecoNaProsa\(resp\.narrativa, \{ precos: precosPr/.test(APP) && /calou\("Mestre vivo · o preço na prosa", e\)/.test(APP));
  t("o preço vigente sai das bancas da cena (a pechincha mora no estoque) e do balcão aberto", /bancasDaCena\(\)\.flatMap\(\(b\) => \(b && Array\.isArray\(b\.estoque\)/.test(APP) && /balcaoAbertoAgora\(\) \|\| \[\]/.test(APP));
}

console.log(`\n${bons} ok, ${maus} falharam`);
if (maus) process.exit(1);
