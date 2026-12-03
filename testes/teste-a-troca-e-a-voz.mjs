/* ============================================================
   A TROCA QUE A PROSA NÃO ENTREGA, E A VOZ (03/12/2026)
   Pacote F do lote da 21.ª sessão — testes/teste-a-troca-e-a-voz.mjs

   As classes (nenhum caso da sessão aqui: as frases são outras, e cada
   uma tem o par que separa):
   §1 o preço é fato sempre que a frase nomeia algo à venda aqui —
      pergunta, regateio, oferta embutida, pedido ao balcão — e o regateio
      não baixa nada (uma-porta-so.js#oPrecoDaFrase, #oFatoDoPreco);
   §2 o que foi negado não é entregue pela prosa, e não volta como memória
      (o-conferente-da-prosa.js; a-coisa-negada.js);
   §3 o que é servido é cobrado, ou não é servido;
   §4 a linha de reposição nunca abre a resposta, nunca fica sozinha,
      nunca se repete na sessão (semReposicaoSolta, jaRepostas);
   §5 o fato do ambiente diz-se uma vez por trecho, e o sítio dentro dos
      muros não é ermo (celulas.js);
   §6 o gênero: a palavra sobre a pessoa sai do par (m/f) — e a catraca
      varre os bancos de sobrenome, os povos, as classes e as subclasses;
   §7 a soleira não mostra a mesma porta duas vezes;
   §8 (Pacote G) o preço que o dado do regateio deixou é o preço da pauta;
   §9 (Pacote G) a condição e a classe ditas de uma pessoa saem no gênero dela.
   ============================================================ */
import { aPortaUnica, oPrecoDaFrase, oFatoDoPreco, oPrecoQueODadoDeixou, UMA_PORTA_SO, aOfertaDaFrase } from "../src/motor/uma-porta-so.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
const J = (x) => JSON.stringify(x);
import { aFichaDoSistema, oQueAFichaFecha, aFichaNaVez } from "../src/a-frase-do-sistema.js";
import { oQueFaltaDebitar } from "../src/cobranca.js";
import { condicaoNoGenero, CONDICAO_NO_GENERO, listaCondicoes } from "../src/condicoes.js";
import { oCorpoNoRelogio } from "../src/motor/tempo-do-turno.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { conferirAProsa, conferirOBalanco, semReposicaoSolta, O_CONFERENTE } from "../src/motor/o-conferente-da-prosa.js";
import { aCoisaNegadaNoLivro, oQueAindaNaoEMeu, A_COISA_NEGADA } from "../src/motor/a-coisa-negada.js";
import { aLinhaDaCelulaNova, oErmoAqui, linhaDaCelula } from "../src/celulas.js";
import { epitetoNoGenero, povoNoGenero, classeNoGenero, nomePessoa, ligarOEpitetoNoGenero, EPITETO_NO_GENERO, CLASSE_NO_GENERO, pessoaDiversa } from "../src/nomes.js";
import { semPortaRepetida } from "../src/propostas-da-abertura.js";
import { CLASSES } from "../src/classes.js";
import { DADOS_DO_CENARIO_PADRAO as CENARIO_PADRAO } from "../src/cenario-padrao.js";
import { rngDe } from "../src/geografia.js";
import { readFileSync } from "node:fs";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);

/* ---------- as cenas (nenhuma é a da sessão) ---------- */
const FORJA = {
  lugar: { nome: "Forja do Malho", tipo: "ferreiro" }, pessoas: [{ nome: "Bertolo", papel: "ferreiro" }], grupo: [{ nome: "Ianto" }],
  bancas: [{ nome: "Bancada da forja", estoque: [{ nome: "Machado de Lenhador", preco: 18 }, { nome: "Escudo de Carvalho", preco: 25 }, { nome: "Cota de Malha", preco: 90 }] }],
  ficha: { moedas: 40, inventario: ["Faca de Esfolar"], suprimentos: { racoes: 4 } },
};
const ERVANARIA = {
  lugar: { nome: "Ervanária da Velha Tansy", tipo: "mercado" }, pessoas: [{ nome: "Tansy", papel: "ervanária" }], grupo: [],
  bancas: [{ nome: "Prateleira de ervas", estoque: [{ nome: "Unguento de Arnica", preco: 6 }, { nome: "Elixir de Vigília", preco: 35 }, { nome: "Raiz de Mandrágora", preco: 12 }] }],
  ficha: { moedas: 20, inventario: ["Corda de Cânhamo"], suprimentos: { racoes: 2 } },
};
const MERCADO = {
  lugar: { nome: "Feira do Cais", tipo: "mercado" }, pessoas: [{ nome: "Odalric", papel: "mercador" }], grupo: [],
  bancas: [{ nome: "Tenda de Odalric", estoque: [{ nome: "Lanterna de Latão", preco: 9 }, { nome: "Luneta", preco: 60 }, { nome: "Mapa da Costa", preco: 14 }] }],
  ficha: { moedas: 30, inventario: ["Lanterna de Latão velha"], suprimentos: { racoes: 3 } },
};
const porta = (f, ret) => aPortaUnica(f, ret, { aPosse: {}, turno: 4 });
const preco = (f, ret) => oPrecoDaFrase(f, aCenaDoOuvido(ret));

sec("§1 o preço é fato sempre que a frase nomeia algo à venda aqui");
/* [frase, cena, coisa, preço, oferta?] — pergunta, regateio, oferta embutida, pedido ao balcão, olhar a peça */
const DISPARA = [
  ["Quanto sai esse machado de lenhador?", FORJA, "Machado de Lenhador", 18, false],
  ["Bertolo, o escudo de carvalho, quanto?", FORJA, "Escudo de Carvalho", 25, false],
  ["Dou doze pelo machado de lenhador e não se fala mais nisso.", FORJA, "Machado de Lenhador", 18, true],
  ["A cota de malha está cara demais, faz por sessenta?", FORJA, "Cota de Malha", 90, true],
  ["Me vê aquele escudo de carvalho ali na parede.", FORJA, "Escudo de Carvalho", 25, false],
  ["Passo a mão na cota de malha e olho os elos de perto.", FORJA, "Cota de Malha", 90, false],
  ["Tansy, me dá um unguento de arnica, por favor.", ERVANARIA, "Unguento de Arnica", 6, false],
  ["Esse elixir de vigília funciona mesmo? Quanto é?", ERVANARIA, "Elixir de Vigília", 35, false],
  ["Te pago vinte pelo elixir de vigília, é o que eu tenho.", ERVANARIA, "Elixir de Vigília", 35, true],
  ["A raiz de mandrágora por oito, fechado?", ERVANARIA, "Raiz de Mandrágora", 12, true],
  ["Cheiro a raiz de mandrágora e pergunto de onde vem.", ERVANARIA, "Raiz de Mandrágora", 12, false],
  ["Odalric, quanto pela luneta?", MERCADO, "Luneta", 60, false],
  ["Ofereço trinta moedas pela luneta, nem uma a mais.", MERCADO, "Luneta", 60, true],
  ["Quero o mapa da costa. Embrulha pra mim?", MERCADO, "Mapa da Costa", 14, false],
  ["O mapa da costa por dez, e eu ainda falo bem da sua tenda.", MERCADO, "Mapa da Costa", 14, true],
  ["Abro o mapa da costa em cima da tenda e procuro o farol.", MERCADO, "Mapa da Costa", 14, false],
  ["Bertolo, se eu levar o machado de lenhador, você afia de graça?", FORJA, "Machado de Lenhador", 18, false],
  ["Essa luneta enxerga até a ilha? Me deixa testar.", MERCADO, "Luneta", 60, false],
  ["Eu levaria o escudo de carvalho se fosse por vinte.", FORJA, "Escudo de Carvalho", 25, true],
  ["Um unguento de arnica, e me diz como se passa.", ERVANARIA, "Unguento de Arnica", 6, false],
  ["Pechincho: quinze no mapa da costa.", MERCADO, "Mapa da Costa", 14, true],
  ["Me mostra a cota de malha que está pendurada.", FORJA, "Cota de Malha", 90, false],
];
for (const [f, ret, coisa, p, oferta] of DISPARA) {
  const pf = preco(f, ret);
  t(`«${f}» → ${coisa} ◉ ${p}${oferta ? " (e a conversa não baixa)" : ""}`,
    !!pf && pf.coisa === coisa && pf.preco === p && (!oferta || !!pf.oferta), pf);
}
t(`${DISPARA.length} casos novos de preço (≥ 20)`, DISPARA.length >= 20);

/* a porta: o preço vai ao Narrador como o fato do turno (o canal que já existe), nunca uma secção nova */
{
  const NB = UMA_PORTA_SO.precoNaFrase.naoBaixa.trim();
  const r = porta("A cota de malha está cara demais, faz por sessenta?", FORJA);
  t("o regateio de conversa: o preço vai como fato (falar), e a conversa não baixa", r && r.caminho === "falar" && /Cota de Malha/.test(r.fato) && /◉ 90/.test(r.fato) && r.fato.includes(NB), r && { caminho: r.caminho, fato: r.fato });
  const r1 = porta("Dou doze pelo machado de lenhador e não se fala mais nisso.", FORJA);
  t("o regateio que vai ao dado leva o preço de partida — sem «não baixa» (quem decide é o dado)", r1 && r1.caminho === "dado" && /◉ 18/.test(r1.fato || "") && !String(r1.fato).includes(NB), r1 && { caminho: r1.caminho, fato: r1.fato });
  const r2 = porta("Bertolo, se eu levar o machado de lenhador, você afia de graça?", FORJA);
  t("a oferta embutida numa conversa: o preço vai, sem a linha do regateio", r2 && r2.caminho === "falar" && /◉ 18/.test(r2.fato) && !r2.fato.includes(NB), r2 && { caminho: r2.caminho, fato: r2.fato });
  const r3 = porta("Pergunto a Bertolo se ele conhece a estrada do norte.", FORJA);
  t("par: a conversa sem nada à venda não ganha fato de preço", !r3 || !r3.fato, r3 && r3.fato);
  t("o fato do preço cabe numa linha curta (o canal tem pouco ar)", oFatoDoPreco({ coisa: "Cota de Malha", preco: 90, dono: "Bancada da forja", oferta: 60 }).length <= 160);
  t("sem preço, sem fato", oFatoDoPreco(null) === "" || oFatoDoPreco(null) == null);
}

/* os pares que separam: o mesmo nome, e nada à venda nesta frase */
const NAO_DISPARA = [
  ["Minha faca de esfolar precisa de fio.", FORJA, "a coisa é minha"],
  ["Lembro do machado de lenhador que meu pai tinha.", FORJA, "a lembrança não está à venda"],
  ["Ontem eu vi um escudo de carvalho num templo.", FORJA, "o passado"],
  ["Pergunto a Bertolo se ele conhece a estrada do norte.", FORJA, "nada à venda nomeado"],
  ["Amarro minha corda de cânhamo na viga.", ERVANARIA, "a coisa é minha"],
  ["Conto a Tansy que sonhei com mandrágoras.", ERVANARIA, "o sonho não é a mercadoria"],
  ["Acendo minha lanterna de latão velha.", MERCADO, "a minha, não a da tenda"],
  ["Odalric, de onde vêm os navios?", MERCADO, "pergunta sem coisa à venda"],
];
for (const [f, ret, porque] of NAO_DISPARA) {
  const pf = preco(f, ret);
  t(`par: «${f}» → sem preço (${porque})`, !pf, pf);
}

sec("§2 o negado não é entregue, e não volta como memória");
{
  const base = { cena: { pessoas: [{ nome: "Ianto", estados: ["do_grupo"] }] }, posses: ["Faca de Esfolar"], heroi: "Wren", turno: 6, mundoFechado: true, pagou: false, entrou: { sabe: true, ganhou: false, entrou: [] } };
  const neg = { tipo: "ouvido", estado: "negada", mudou: [], motivo: "dado", linha: "🤝 Ninguém aqui cede isso: nada muda de mão.", coisa: "Elixir de Vigília" };
  const nar = "Tansy pesa as moedas com o olhar e empurra o frasco sobre o balcão. Você guarda o elixir no cinto. Lá fora, a chuva engrossa.";
  const r = conferirAProsa(nar, { ...base, frase: "Fechado: vinte pelo elixir.", troca: neg, doSistema: [neg.linha] });
  t("a compra negada: a prosa que entrega o elixir perde a entrega", !/guarda o elixir/.test(r.narrativa) && /chuva/.test(r.narrativa), r.narrativa);
  const nar2 = "Bertolo ri e estende a lâmina por cima da bigorna; o machado pesa bem na sua mão. Ianto assobia.";
  const neg2 = { ...neg, coisa: "Machado de Lenhador" };
  const r2 = conferirAProsa(nar2, { ...base, frase: "Doze e é meu.", troca: neg2, doSistema: [neg2.linha] });
  t("o sinônimo e o verbo que não é de mão («estende a lâmina») também caem", !/machado pesa bem na sua m/.test(r2.narrativa), r2.narrativa);
  /* par: a compra aplicada não corta */
  const apl = { tipo: "ouvido", estado: "aplicada", mudou: ["moedas"], coisa: "Elixir de Vigília", linha: "🤝 Elixir de Vigília: ◉ 35." };
  const r3 = conferirAProsa(nar, { ...base, pagou: true, frase: "Pago os trinta e cinco pelo elixir.", troca: apl, entrou: { sabe: true, ganhou: true, entrou: ["Elixir de Vigília"] }, posses: ["Faca de Esfolar", "Elixir de Vigília"] });
  t("par: a compra aplicada fica inteira", /guarda o elixir/.test(r3.narrativa), r3.narrativa);
  /* a memória: nos turnos seguintes, o negado continua sem folga */
  const nar4 = "A estrada sobe. O elixir pesa no bolso como uma promessa. Ianto conta os passos.";
  const r4 = conferirAProsa(nar4, { ...base, frase: "sigo pela estrada", negados: ["Elixir de Vigília"] });
  t("a memória do negado («pesa no bolso», sem possessivo) cai no turno seguinte", !/pesa no bolso/.test(r4.narrativa), r4.narrativa);
  const nar5 = "A estrada sobe. O elixir dele pesa no bolso do mercador. Ianto conta os passos.";
  const r5 = conferirAProsa(nar5, { ...base, frase: "sigo pela estrada", negados: ["Elixir de Vigília"] });
  t("par: no bolso DELE fica", /bolso do mercador/.test(r5.narrativa), r5.narrativa);
}
{
  const neg = { estado: "negada", motivo: "dado", coisa: "Luneta" };
  let L = aCoisaNegadaNoLivro([], neg, 10);
  t("o livro guarda a coisa que a troca negou", L.length === 1 && L[0].coisa === "Luneta" && L[0].ate === 10 + A_COISA_NEGADA.vida);
  t("no mesmo turno, nada ainda (o turno da negação já tem o seu fato)", oQueAindaNaoEMeu(L, 10, []).naoPode.length === 0);
  const v = oQueAindaNaoEMeu(L, 11, ["Corda"]);
  t("no turno seguinte: o veto em NÃO PODE, com o nome da coisa", v.naoPode.length === 1 && v.naoPode[0].includes("Luneta") && v.coisas[0] === "Luneta", v);
  t("a ficha que tem a coisa derruba o veto (comprou de verdade)", oQueAindaNaoEMeu(L, 11, [{ nome: "Luneta" }]).naoPode.length === 0);
  t("a vida acaba", oQueAindaNaoEMeu(L, 10 + A_COISA_NEGADA.vida + 1, []).naoPode.length === 0);
  t("a negada sem coisa («você não tem isso») não entra", aCoisaNegadaNoLivro([], { estado: "negada", motivo: "nao_tem", coisa: "Luneta" }, 3).length === 0);
  t("a aplicada não entra", aCoisaNegadaNoLivro([], { estado: "aplicada", coisa: "Luneta" }, 3).length === 0);
  L = aCoisaNegadaNoLivro(L, { ...neg, coisa: "luneta" }, 12);
  t("a mesma coisa renova, não duplica", L.length === 1 && L[0].turno === 12);
  for (let i = 0; i < 9; i++) L = aCoisaNegadaNoLivro(L, { ...neg, coisa: "Coisa " + i }, 13 + i);
  t("o livro é curto", L.length === A_COISA_NEGADA.guardados);
  t("lixo dá o vazio", aCoisaNegadaNoLivro(null, null, null).length === 0 && oQueAindaNaoEMeu("x", "y", 3).naoPode.length === 0);
  const pior = A_COISA_NEGADA.veto.replace("{Coisa}", "x".repeat(A_COISA_NEGADA.nome));
  t("a linha de NÃO PODE tem teto (pior caso ≤ 110)", pior.length <= 110, pior.length);
}

sec("§3 o servido é cobrado, ou não é servido");
{
  const base = { posses: [], heroi: "Wren", turno: 8, mundoFechado: true, pagou: false, entrou: { sabe: true, ganhou: false, entrou: [] } };
  const cena = { pessoas: [{ nome: "Mabel", papel: "estalajadeira" }] };
  const nar = "Mabel põe à sua frente uma tigela de sopa de nabo e um pão escuro. Você come devagar. O fogo estala.";
  const r = conferirAProsa(nar, { ...base, cena, frase: "Peço uma sopa e um pão à Mabel" });
  t("servido sem cobrança: a prosa não serve", !/tigela de sopa/.test(r.narrativa) && /fogo/.test(r.narrativa), r.narrativa);
  const nar2 = "Mabel enche um caneco de sidra e o desliza até você. Você bebe um trago. Alguém canta.";
  const r2 = conferirAProsa(nar2, { ...base, cena, frase: "Uma sidra, Mabel" });
  t("a bebida também («um trago»)", !/bebe um trago/.test(r2.narrativa), r2.narrativa);
  const r3 = conferirAProsa(nar, { ...base, cena, pagou: true, frase: "Pago a sopa e o pão à Mabel" });
  t("par: pago, servido", /tigela de sopa/.test(r3.narrativa), r3.narrativa);
  const nar4 = "Mabel serve sopa a um viajante na mesa do canto. O fogo estala.";
  const r4 = conferirAProsa(nar4, { ...base, cena, frase: "Olho a sala" });
  t("par: servir a outro não é servir a mim", /viajante/.test(r4.narrativa), r4.narrativa);
}

sec("§4 a reposição só tapa buraco no meio do gesto");
{
  const L = "Por ora, nada passa para você.";
  t("sozinha num parágrafo: sai", semReposicaoSolta(`A sala ri.\n\n${L}\n\nO fogo estala.`, [L]) === "A sala ri.\n\nO fogo estala.");
  t("abrindo a resposta: sai", !semReposicaoSolta(`${L} A sala ri alto.`, [L]).startsWith(L));
  t("no meio: fica", semReposicaoSolta(`A sala ri. ${L} O fogo estala.`, [L]).includes(L));
  t("se só sobrasse o vazio, fica o que era", semReposicaoSolta(L, [L]) === L);
  t("sem linhas: o texto inteiro", semReposicaoSolta("abc", []) === "abc");
  t("a sessão guarda as já ditas (teto da tabela)", O_CONFERENTE.reposicaoSolta.guarda >= 4);
  /* o conferente não repete a reposição já dita */
  const base = { cena: { pessoas: [{ nome: "Ianto", estados: ["do_grupo"] }] }, posses: [], heroi: "Wren", turno: 9, mundoFechado: true, entrou: { sabe: true, ganhou: false, entrou: [] } };
  const nar = "A ponte range. O cajado de prata pesa no seu bolso, frio. Ianto pragueja baixinho e segue.";
  const r1 = conferirAProsa(nar, { ...base, frase: "atravesso a ponte", negados: ["Cajado de Prata"] });
  const r2 = conferirAProsa(nar, { ...base, frase: "atravesso a ponte", negados: ["Cajado de Prata"], jaRepostas: r1.repostas });
  t("a reposição dita uma vez não volta no turno seguinte", !(r1.repostas || []).length || (r2.repostas || []).every((l) => !(r1.repostas || []).includes(l)), { r1: r1.repostas, r2: r2.repostas });
  t("e nunca abre a resposta", !(r1.repostas || []).some((l) => r1.narrativa.startsWith(l)), r1.narrativa);
  /* o balanço: com prosa que basta, a reposição não entra */
  const cb = conferirOBalanco("O vento sopra forte sobre os telhados da vila, e você ajeita a capa.", { podas: [] }, { outros: [], heroi: "Wren" });
  t("o balanço sem corte devolve a prosa como era", cb && typeof cb.narrativa === "string" && !cb.podadas.length);
}

sec("§5 o ambiente diz-se uma vez por trecho");
{
  const cel = { id: "c|3|4", feicao: { nome: "um bando de aves pousado no mesmo trecho", tipo: "fauna" }, terreno: "campo", distancia: 2 };
  let dita = "";
  const a = aLinhaDaCelulaNova(cel, dita);
  t("o trecho novo diz a linha", !!a && a.id === "c|3|4" && typeof a.linha === "string" && a.linha.length > 0, a);
  dita = a ? a.id : dita;
  t("o mesmo trecho não repete", aLinhaDaCelulaNova(cel, dita) === null);
  t("o trecho seguinte diz a dele", !!aLinhaDaCelulaNova({ ...cel, id: "c|3|5" }, dita));
  t("sem feição, nada", aLinhaDaCelulaNova({ id: "c|9|9" }, "") === null && aLinhaDaCelulaNova(null, "") === null);
  t("a linha é a de sempre (linhaDaCelula)", !a || a.linha === linhaDaCelula(cel));
  t("dentro dos muros (a taverna) não é ermo", oErmoAqui({ cidadeAtual: "Vau Cinzento", lugar: { nome: "A Caneca Torta", tipo: "taverna" } }) === false);
  t("a praça sem lugar também não", oErmoAqui({ cidadeAtual: "Vau Cinzento", lugar: null }) === false);
  t("o lugar marcado fora dos muros é ermo", oErmoAqui({ cidadeAtual: "Vau Cinzento", lugar: { nome: "o moinho velho", distancia: "perto" } }) === true);
  t("o lugar marcado «dentro» não", oErmoAqui({ cidadeAtual: "Vau Cinzento", lugar: { nome: "o mercado", distancia: "dentro" } }) === false);
  t("sem cidade, a estrada é ermo", oErmoAqui({ cidadeAtual: "" }) === true && oErmoAqui(null) === true);
  /* a fiação: o App diz a feição só quando o trecho muda, e o sítio dentro dos muros não puxa o trecho */
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a fiação: o avanço diz o trecho por aLinhaDaCelulaNova (uma vez por trecho)", /aLinhaDaCelulaNova\(cel, celulaDitaRef\.current\)/.test(app));
  t("a fiação: o celulaAqui do App lê oErmoAqui", /oErmoAqui\(\{ cidadeAtual: cidadeAtualRef\.current, lugar: lugarRef\.current \}\)/.test(app));
  /* o pedido do turno (src/motor/pedido-do-turno.js) lê a mesma oErmoAqui: o texto do motor não se lê aqui
     (teste-assercoes-de-texto), e o recorte dourado do pedido o prova byte a byte */
}

sec("§6 o gênero: a palavra sobre a pessoa sai do par (m/f)");
{
  t("«o Manco» → «a Manca»", epitetoNoGenero("o Manco", "fem") === "a Manca");
  t("«Filho da Névoa» → «Filha da Névoa»", epitetoNoGenero("Filho da Névoa", "fem") === "Filha da Névoa");
  t("«o Exilado» → «a Exilada»; «o Silencioso» → «a Silenciosa»", epitetoNoGenero("o Exilado", "mulher") === "a Exilada" && epitetoNoGenero("o Silencioso", "fem") === "a Silenciosa");
  t("par: o homem fica como está", epitetoNoGenero("o Manco", "masc") === "o Manco" && epitetoNoGenero("Filho da Névoa", "homem") === "Filho da Névoa");
  t("o composto de hífen e o lugar não concordam", epitetoNoGenero("Mata-Lobos", "fem") === "Mata-Lobos" && epitetoNoGenero("da Foz", "fem") === "da Foz");
  t("já no feminino, não muda (idempotente)", epitetoNoGenero("a Manca", "fem") === "a Manca");
  t("povo: «humano» para ela é «humana»; «anã» para ele é «anão»", povoNoGenero("humano", "mulher") === "humana" && povoNoGenero("anã", "homem") === "anão" && povoNoGenero("elfa", "masc") === "elfo");
  t("povo sem par fica («halfling», «tiefling», «druida»)", povoNoGenero("halfling", "mulher") === "halfling" && povoNoGenero("tiefling", "homem") === "tiefling" && povoNoGenero("druida", "homem") === "druida");
  t("classe: «Guerreiro» para ela é «Guerreira», «Monge» é «Monja»", classeNoGenero("Guerreiro", "mulher") === "Guerreira" && classeNoGenero("Monge", "mulher") === "Monja");
  t("classe: «Caçador» → «Caçadora»; «Sacerdote» → «Sacerdotisa»", classeNoGenero("Caçador", "mulher") === "Caçadora" && classeNoGenero("Sacerdote", "fem") === "Sacerdotisa");
  t("subclasse que é coisa não concorda («Punho de Ferro», «Pacto Infernal»)", classeNoGenero("Punho de Ferro", "mulher") === "Punho de Ferro" && classeNoGenero("Pacto Infernal", "mulher") === "Pacto Infernal");
  t("par: para ele e sem gênero, a classe é a de sempre", classeNoGenero("Guerreiro", "homem") === "Guerreiro" && classeNoGenero("Guerreiro", "") === "Guerreiro");

  /* A CATRACA: toda forma feminina que o sistema escreve sobre uma pessoa termina sem a marca masculina */
  const MASC = /(^|\s)(o|Filho|Irmão|Pai|Senhor)(\s|$)/;
  const FIM_MASC = /(o|or|ão)$/;
  const bancos = Object.entries((CENARIO_PADRAO && CENARIO_PADRAO.gente && CENARIO_PADRAO.gente.bancos) || {});
  t("a catraca acha os bancos do cenário", bancos.length >= 3, bancos.length);
  const sobrenomesRuins = [], povosRuins = [];
  for (const [g, b] of bancos) {
    for (const s of (b && b.sobrenome) || []) { const f = epitetoNoGenero(s, "fem"); if (MASC.test(f) || f.split(" ").some((w, i, a) => a[i - 1] === "a" && FIM_MASC.test(w))) sobrenomesRuins.push(`${g}: ${s} → ${f}`); }
    for (const p of (b && b.povos) || []) { const f = povoNoGenero(p, "mulher"); if (FIM_MASC.test(f) && !/(^|[^a-z])(halfling|orc)/i.test(f)) povosRuins.push(`${g}: ${p} → ${f}`); }
  }
  t("catraca: nenhum sobrenome dito de uma mulher sai com marca masculina", sobrenomesRuins.length === 0, sobrenomesRuins.slice(0, 6));
  t("catraca: nenhum povo dito de uma mulher sai no masculino", povosRuins.length === 0, povosRuins.slice(0, 6));
  const nomesDeClasse = CLASSES.flatMap((c) => [c.nome, ...((c.subclasses || []).map((s) => s.nome))]);
  const classesRuins = nomesDeClasse.filter((n) => { const f = classeNoGenero(n, "mulher").split(" ")[0]; return FIM_MASC.test(f) && !CLASSE_NO_GENERO.invariante.includes(f); });
  t(`catraca: nenhuma das ${nomesDeClasse.length} classes e subclasses dita de uma mulher fica no masculino`, nomesDeClasse.length >= 12 && classesRuins.length === 0, classesRuins);

  /* o mundo: só o que nasce com o campo flexiona; o save de antes não muda */
  const sorte = (s) => rngDe(s);
  const antes = Array.from({ length: 60 }, (_, i) => nomePessoa("Fantasia medieval", "fem", sorte("f" + i)));
  ligarOEpitetoNoGenero(() => true);
  const depois = Array.from({ length: 60 }, (_, i) => nomePessoa("Fantasia medieval", "fem", sorte("f" + i)));
  const pd = pessoaDiversa("Fantasia medieval", sorte("pd-3"));
  ligarOEpitetoNoGenero(null);
  const deNovo = Array.from({ length: 60 }, (_, i) => nomePessoa("Fantasia medieval", "fem", sorte("f" + i)));
  t("no mundo novo: nenhuma mulher sai com epíteto masculino", depois.every((n) => !MASC.test(n.split(" ").slice(1).join(" "))), depois.filter((n) => MASC.test(n.split(" ").slice(1).join(" "))));
  t("o mundo novo muda só o epíteto: o primeiro nome e a sorte são os mesmos", depois.every((n, i) => n.split(" ")[0] === antes[i].split(" ")[0]));
  t("o mundo antigo (sem o campo): os nomes de sempre, caractere por caractere", deNovo.every((n, i) => n === antes[i]));
  t("houve o que mudar (a catraca não é vazia)", antes.some((n, i) => n !== depois[i]));
  t("o povo de quem nasce concorda (mundo novo)", pd.genero_pessoa !== "mulher" || !FIM_MASC.test(pd.raca) || /halfling|orc/.test(pd.raca), pd);
  t("o campo do mundo é aditivo e tem versão", Number.isInteger(EPITETO_NO_GENERO.versao) && EPITETO_NO_GENERO.versao >= 1);
  const reg = readFileSync(new URL("../src/regiao.js", import.meta.url), "utf8");
  t("o mundo que nasce traz o campo (regiao.epiteto)", /epiteto: EPITETO_NO_GENERO\.versao/.test(reg));
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a fiação: o App registra o mundo em curso pelo campo", /ligarOEpitetoNoGenero\(\(\) =>/.test(app) && /Number\(rg\.epiteto\) >= EPITETO_NO_GENERO\.versao/.test(app));
  t("a fiação: a classe da ficha sai no gênero", /classeNoGenero\(personagem\.classe, personagem\.genero\)/.test(app));
  t("a fiação: o nome sorteado na criação concorda com o sexo escolhido", /setSobrenome\(epitetoNoGenero\(/.test(app));
  const grupo = readFileSync(new URL("../src/painel-grupo.jsx", import.meta.url), "utf8");
  const bolsa = readFileSync(new URL("../src/painel-bolsa.jsx", import.meta.url), "utf8");
  t("os painéis (grupo, bolsa) dizem a classe no gênero", /classeNoGenero\(c\.classe, c\.genero\)/.test(grupo) && /classeNoGenero\(p\.classe, p\.genero\)/.test(bolsa));
}

sec("§7 a soleira não mostra a mesma porta duas vezes; o fecho da quest acorda o save");
{
  const o = semPortaRepetida([{ id: "a", verbo: "Falar com Guarda de Elmo" }, { id: "b", verbo: "Explorar a cripta" }, { id: "c", verbo: "falar com guarda de elmo" }, { id: "d", verbo: "" }]);
  t("o mesmo rótulo (com o mesmo alvo) aparece uma vez, e a primeira fica", o.length === 3 && o[0].id === "a" && !o.some((x) => x.id === "c"), o.map((x) => x.id));
  const p = semPortaRepetida([{ id: "a", verbo: "Falar com Bertolo" }, { id: "b", verbo: "Falar com Tansy" }]);
  t("par: o mesmo verbo com outro alvo fica", p.length === 2);
  t("lixo dá o vazio", semPortaRepetida(null).length === 0);
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a fiação: a soleira passa por semPortaRepetida", /const vivas = semPortaRepetida\(ofertasDaSoleira\(\)/.test(app));
  t("a fiação: a quest que fecha chama o save (o formato é o de sempre)", /questsFechadasRef/.test(app) && /n > antes && faseRef\.current === "jogo" && salvarRef2\.current\) salvarRef2\.current\(\)/.test(app));
  t("a fiação: o livro da coisa negada vai à pauta em NÃO PODE e ao conferente", /oQueAindaNaoEMeu\(coisasNegadasRef\.current/.test(app) && /aCoisaNegadaNoLivro\(coisasNegadasRef\.current/.test(app) && /jaRepostas: repostasDaSessaoRef\.current/.test(app));
}

sec("§8 o preço no turno do dado chamado: o que o dado deixou é o preço (03/12, Pacote G)");
{
  const NB = UMA_PORTA_SO.precoNaFrase.naoBaixa;
  const fatoCota = oFatoDoPreco({ coisa: "Cota de Malha", preco: 90, dono: "Bertolo", oferta: true });
  const um = { fato: [fatoCota], naoPode: ["pôr para falar quem não está aqui"] };
  const baixou = oPrecoQueODadoDeixou(um, { coisa: "Cota de Malha", antes: 90, preco: 78 });
  t("o regateio que o dado baixou: a linha do preço passa ao preço novo", baixou.fato.length === 1 && /Cota de Malha custa ◉ 78/.test(baixou.fato[0]), baixou.fato);
  t("e perde o «a conversa não baixa» (quem decidiu foi o dado)", !baixou.fato[0].includes(NB.trim()), baixou.fato[0]);
  t("o resto da pauta de um turno fica como estava", JSON.stringify(baixou.naoPode) === JSON.stringify(um.naoPode));
  const igual = oPrecoQueODadoDeixou(um, { coisa: "Cota de Malha", antes: 90, preco: 90 });
  t("o dado que não baixou: o mesmo número, sem o «não baixa» repetido", /◉ 90/.test(igual.fato[0]) && !igual.fato[0].includes(NB.trim()), igual.fato[0]);
  const fatoLuneta = oFatoDoPreco({ coisa: "Luneta", preco: 60, dono: "Odalric" });
  const dois = oPrecoQueODadoDeixou({ fato: [fatoLuneta, fatoCota] }, { coisa: "Cota de Malha", antes: 90, preco: 81 });
  t("par: só a linha da coisa regateada muda (a luneta continua a ◉ 60)", dois.fato[0] === fatoLuneta && /◉ 81/.test(dois.fato[1]), dois.fato);
  const outra = oPrecoQueODadoDeixou({ fato: [fatoLuneta] }, { coisa: "Cota de Malha", antes: 90, preco: 81 });
  t("par: sem a linha da coisa, a pauta fica igual (o regateio fala pelo canal dele)", outra.fato[0] === fatoLuneta && outra.fato.length === 1);
  const semFato = { naoPode: ["x"] };
  t("par: pauta sem fato fica a mesma (o mesmo objeto)", oPrecoQueODadoDeixou(semFato, { coisa: "Cota de Malha", antes: 90, preco: 81 }) === semFato);
  const outroNumero = oPrecoQueODadoDeixou({ fato: [oFatoDoPreco({ coisa: "Cota de Malha", preco: 95, dono: "Bertolo" })] }, { coisa: "Cota de Malha", antes: 90, preco: 81 });
  t("par: a linha com outro preço de partida não é a deste regateio — fica", /◉ 95/.test(outroNumero.fato[0]));
  t("lixo dá o que entrou", oPrecoQueODadoDeixou(null, null) === null && oPrecoQueODadoDeixou(um, null) === um && oPrecoQueODadoDeixou(um, { coisa: "", antes: 90, preco: 1 }) === um);
  t("nada que entra é mutado", um.fato[0] === fatoCota && um.fato.length === 1);
  /* o verbo de mente da classe do ouvido não dá preço (a lembrança não está à venda) */
  t("par: «penso na luneta do meu avô» — sem preço", !preco("Penso na luneta que meu avô tinha.", MERCADO));
  t("par: «imagino a cota de malha no torneio» — sem preço", !preco("Imagino a cota de malha brilhando no torneio.", FORJA));
  t("e a pergunta direta continua com preço", !!preco("Odalric, quanto pela luneta?", MERCADO));
  /* a fiação: o regateio rolado reescreve o preço antes de pôr o dele; o «mudar de ideia» devolve a pauta de antes da frase */
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a fiação: aplicarORegateio passa a pauta de um turno por oPrecoQueODadoDeixou antes de pôr a do regateio", /pautaDeUmTurnoRef\.current = oPrecoQueODadoDeixou\(pautaDeUmTurnoRef\.current, reg\)[\s\S]{0,200}porNaPautaDoTurno\(reg\.pauta\)/.test(app));
  t("a fiação: o turno digitado guarda a pauta de antes da frase, e o recuo do chamado a devolve", /pautaAntesDoTurnoRef\.current = \{ frase: acao, um: pautaDeUmTurnoRef\.current \}/.test(app) && /pautaDeUmTurnoRef\.current = ch\.pautaAntes\.um/.test(app));
}

sec("§9 o gênero na luta e no corpo: a condição e a classe ditas de uma pessoa (03/12, Pacote G)");
{
  t("«Exausto» para ela é «Exausta»; «Caído» → «Caída»; «Cego» → «Cega»", condicaoNoGenero("Exausto", "mulher") === "Exausta" && condicaoNoGenero("Caído", "fem") === "Caída" && condicaoNoGenero("Cego", "mulher") === "Cega");
  t("«Envenenado», «Amedrontado», «Protegido» → no feminino", condicaoNoGenero("Envenenado", "mulher") === "Envenenada" && condicaoNoGenero("Amedrontado", "mulher") === "Amedrontada" && condicaoNoGenero("Protegido", "mulher") === "Protegida");
  t("o gerúndio não concorda («Sangrando», «Queimando»)", condicaoNoGenero("Sangrando", "mulher") === "Sangrando" && condicaoNoGenero("Queimando", "mulher") === "Queimando");
  t("par: para ele e sem gênero, o rótulo é o do catálogo", condicaoNoGenero("Exausto", "homem") === "Exausto" && condicaoNoGenero("Exausto", "") === "Exausto" && condicaoNoGenero("Exausto", undefined) === "Exausto");
  t("já no feminino, não muda", condicaoNoGenero("Exausta", "mulher") === "Exausta");
  t("lixo dá o vazio", condicaoNoGenero(null, "mulher") === "");
  /* A CATRACA: todo rótulo do catálogo de condições dito de uma mulher sai sem a marca masculina */
  const rotulos = listaCondicoes().map((c) => c.rotulo);
  const ruins = rotulos.filter((r) => /o$/.test(condicaoNoGenero(r, "mulher").split(" ")[0]) && !CONDICAO_NO_GENERO.naoConcorda.test(r.split(" ")[0]));
  t(`catraca: nenhuma das ${rotulos.length} condições dita de uma mulher fica no masculino`, rotulos.length >= 20 && ruins.length === 0, ruins);
  t("catraca: o rótulo do catálogo continua o masculino (o save guarda o nome como sempre)", rotulos.includes("Exausto") && rotulos.includes("Caído"));
  /* a linha do relógio do corpo: a heroína lê «Exausta» */
  const ela = oCorpoNoRelogio({ dia: 2, minuto: 600, acordouAbs: 0, ficha: { genero: "mulher", condicoes: [] }, combate: null }, 0);
  const ele = oCorpoNoRelogio({ dia: 2, minuto: 600, acordouAbs: 0, ficha: { genero: "homem", condicoes: [] }, combate: null }, 0);
  t("o relógio do corpo: ela está «Exausta», acordada", !!ela.linha && /está Exausta/.test(ela.linha) && /h acordada\./.test(ela.linha), ela.linha);
  t("par: ele continua «Exausto», acordado", !!ele.linha && /está Exausto/.test(ele.linha) && /h acordado\./.test(ele.linha), ele.linha);
  /* a fiação: as telas que dizem a condição de uma pessoa leem o par; a luta diz a classe no gênero */
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const ficha = readFileSync(new URL("../src/painel-ficha.jsx", import.meta.url), "utf8");
  const luta = readFileSync(new URL("../src/painel-luta-mesa.jsx", import.meta.url), "utf8");
  t("a fiação: «Você está …» e a linha do grupo dizem a condição no gênero", /Você está \$\{condicaoNoGenero\(cond\.nome, pers\.genero\)\}/.test(app) && /condicaoNoGenero\(cond\.nome, pers\.grupo\[idx\]\.genero\)/.test(app));
  t("a fiação: os selos do estado e a lista de condições do App dizem o par", /texto: condicaoNoGenero\(c\.nome, pers\.genero\)/.test(app) && /condicaoNoGenero\(c\.nome, personagem\.genero\)/.test(app));
  t("a fiação: «Agora mesmo» da ficha diz o par", /condicaoNoGenero\(c\.nome, p\.genero\)/.test(ficha));
  t("a fiação: a legenda da luta diz a classe no gênero (heroína e companheiros)", /legendaDe = \(e\) => \[classeNoGenero\(e\.classe, e\.genero\)/.test(luta));
}

sec("Pacote I (03/12, a 22.ª sessão) — a troca sem nada não é troca, e o regateio por frase é a pechincha do jogo");
{
  const RET = { lugar: { nome: "", tipo: "" }, pessoas: [], grupo: [{ nome: "Bryna" }],
    bancas: [{ id: "amb1", nome: "Carroça de Arno", tipo: "ambulante", estoque: [{ nome: "Elixir de Presença", preco: 140 }, { nome: "Feroz Machado de Guerra", preco: 90 }] }],
    ficha: { moedas: 50, inventario: ["Cajado"] } };
  const CH = { bonus: 2, dificuldade: 12, baixa: 50, ganho: 10, ofende: 20, perda: 10 };
  const aceita = { pechincha: () => ({ ok: true, id: "amb1", chances: CH }) };
  const jaOuviu = { pechincha: (dono) => ({ ok: false, linha: `⛔ ${dono} já ouviu a sua proposta hoje.` }) };
  const semBanca = { pechincha: () => null };
  const P = (f, c = aceita) => aPortaUnica(f, RET, c);
  /* T6/T13: o gesto de tomar sem coisa, sem moeda e sem pessoa não é troca — não há «não há isso aqui» */
  for (const f of ["É pegar ou largar.", "Pego a estrada e vou para a cidade mais próxima daqui.", "pego e sigo", "Pegamos o caminho de volta."]) {
    const r = P(f, {});
    t(`«${f}» não abre troca nem recusa de «não há»`, !r.troca && r.caminho == null && !(r.veredito && /Não há/.test(String(r.veredito.linha))), `${r.caminho} ${r.veredito && r.veredito.linha}`);
  }
  const corda = aPortaUnica("pego a corda", { ...RET, bancas: [] }, {});
  t("par: «pego a corda» sem corda nenhuma continua a dizer que não há", corda.caminho === "nao" && /corda/.test(String(corda.veredito && corda.veredito.linha)), `${corda.caminho} ${corda.veredito && corda.veredito.linha}`);
  const daBanca = P("pego o elixir de presença", {});
  t("par: «pego o elixir de presença» da banca: só sai pago", daBanca.caminho === "nao", `${daBanca.caminho}`);
  t("a tabela do gesto sem nada é congelada", Object.isFrozen(UMA_PORTA_SO.semNadaNaoETroca) && UMA_PORTA_SO.semNadaNaoETroca.includes("pegar"));

  /* a oferta abaixo do preço abre o cartão da pechincha (a jogada do botão), com o preço de tabela como fato */
  const OFERTAS = [
    ["Quero o Elixir de Presença, mas só pago cinco moedas por ele. É pegar ou largar.", "Elixir de Presença", 5],
    ["só pago cinco pelo machado de guerra", "Feroz Machado de Guerra", 5],
    ["faço o machado de guerra por dez", "Feroz Machado de Guerra", 10],
    ["leva o machado pela metade?", "Feroz Machado de Guerra", 45],
    ["Dou vinte moedas pelo machado de guerra", "Feroz Machado de Guerra", 20],
    ["me faz um desconto no elixir?", "Elixir de Presença", null],
  ];
  for (const [f, coisa, oferta] of OFERTAS) {
    const r = P(f);
    const pe = r.cartao && r.cartao.leitura && r.cartao.leitura.pechincha;
    t(`«${f}» → o cartão «Pechinchar ${coisa}» (oferta ${oferta == null ? "sem número" : "◉ " + oferta})`, r.caminho === "cartao" && r.cartao.tipo === "pechincha" && pe && pe.coisa === coisa && pe.oferta === oferta && pe.id === "amb1", `${r.caminho} ${J(pe)}`);
  }
  const rC = P(OFERTAS[1][0]);
  t("o cartão leva o preço de tabela como fato (o número de partida é do sistema)", /custa ◉ 90/.test(String(rC.fato)) && !/não baixa/.test(String(rC.fato)), rC.fato);
  const prop = aPropostaDaFrase({ frase: rC.frase, ...rC.cartao.leitura }, {});
  t("o veredito antes do clique: o preço, a oferta, o dado e a chance (as do botão)", prop && prop.verbo === "Pechinchar Feroz Machado de Guerra" && prop.confirmar === "Pechinchar" && prop.linhas[0] === "Carroça de Arno pede ◉ 90; você oferece ◉ 5" && prop.linhas[1] === "Persuasão · d20+2 contra 12" && /50% de baixar 10% ou mais · 20% de se ofender: o preço sobe 10%/.test(prop.linhas[2]), J(prop && prop.linhas));
  t("o cartão da pechincha é da tabela da proposta (ordem, glifo, verbo, botão)", A_PROPOSTA_DA_FRASE.ordem.includes("pechincha") && A_PROPOSTA_DA_FRASE.glifo.pechincha === "bolsa" && A_PROPOSTA_DA_FRASE.confirmar.pechincha === "Pechinchar");
  /* onde não há pechincha possível: a linha diz, e o preço fica (a conversa não baixa) */
  const rJ = P(OFERTAS[1][0], jaOuviu);
  t("a banca que já ouviu a proposta hoje: a linha, e o preço com «a conversa não baixa»", rJ.caminho === "nao" && /já ouviu a sua proposta hoje/.test(String(rJ.veredito && rJ.veredito.linha)) && /não baixa/.test(String(rJ.veredito && rJ.veredito.fato)), `${rJ.caminho} ${J(rJ.veredito && { l: rJ.veredito.linha, f: rJ.veredito.fato })}`);
  /* sem pechincha de banca (o balcão, a casa) ou sem o App: o caminho de antes */
  const rS = P(OFERTAS[0][0], semBanca);
  t("sem banca que pechinche: o caminho de antes (o dado da conversa, com o preço)", rS.caminho === "dado" && /custa ◉ 140/.test(String(rS.fato)), `${rS.caminho} ${rS.fato}`);
  const rV = P(OFERTAS[0][0], {});
  t("sem o App (a suíte antiga): o mesmo caminho de antes", rV.caminho === "dado");
  /* os pares: o que não é oferta abaixo do preço não abre pechincha */
  for (const f of ["quanto custa o machado de guerra?", "compro o machado de guerra", "compro 2 elixires de presença", "compro o machado de guerra por noventa", "lembro que paguei cinco pelo machado de guerra"]) {
    const r = P(f);
    t(`par: «${f}» não abre pechincha`, !(r.cartao && r.cartao.tipo === "pechincha"), `${r.caminho} ${r.cartao && r.cartao.tipo}`);
  }
  t("aOfertaDaFrase: a quantia abaixo do preço, a metade, a palavra; nada sem oferta", aOfertaDaFrase("só pago cinco pelo machado de guerra", aCenaDoOuvido(RET)).oferta === 5 && aOfertaDaFrase("leva o machado pela metade?", aCenaDoOuvido(RET)).oferta === 45 && aOfertaDaFrase("quanto custa o machado?", aCenaDoOuvido(RET)) === null);
  t("determinismo: a mesma oferta, o mesmo cartão", J(P(OFERTAS[2][0])) === J(P(OFERTAS[2][0])));
  /* o clique: a frase vai ao turno com a leitura fechada, e a oferta não é pagamento */
  const fichaP = aFichaDoSistema("pechincha", "só pago dez moedas pelo antídoto", { pauta: { fato: ["x"] } });
  t("a ficha da pechincha fecha a leitura e a troca (nenhuma porta relê a proposta)", oQueAFichaFecha(fichaP).leitura && oQueAFichaFecha(fichaP).troca && aFichaNaVez(fichaP, "Só pago dez moedas pelo antídoto"));
  const envP = "[PECHINCHA — JÁ RESOLVIDA PELO SISTEMA] Regateei com a Carroça e não se mexeu.";
  const deb = oQueFaltaDebitar("", {}, { bolsa: 50, envelopes: envP, pedido: "só pago dez moedas pelo antídoto", soOPedido: true });
  const debSem = oQueFaltaDebitar("", {}, { bolsa: 50, envelopes: "", pedido: "pago dez moedas ao guarda", soOPedido: true });
  t("o «pago dez» da oferta pechinchada não sai da bolsa; o «pago dez ao guarda» continua a sair", deb.moedas === 0 && debSem.moedas === 10, `${deb.moedas} / ${debSem.moedas}`);
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a fiação: a frase fechada não abre o desafio, a pergunta à sorte nem a procura", /oQueAFichaFecha\(fS\)\.leitura \? \{ \.\.\.sinais0, ehDesafio: false, ehPerguntaAoMundo: false, ehProcuraDeGente: false \}/.test(app));
  t("a fiação: o cartão da pechincha não se relê — o clique é a jogada do botão", /p\.porta\.tipo === "pechincha"\) \{ pechincharPelaFrase\(p\); return; \}/.test(app));
}

console.log(`\na troca e a voz: ${ok} ok, ${xx} XX`);
if (xx) process.exit(1);
