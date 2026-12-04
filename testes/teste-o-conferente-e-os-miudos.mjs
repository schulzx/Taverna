/* O CONFERENTE E OS MIÚDOS (03/12/2026, Pacote M do lote da 21.ª — a 23.ª sessão jogada)

   A 23.ª jogou uma quest inteira e deixou, além das falhas graves (outros
   pacotes), a prosa que põe coisa na mão do herói contra «A MÃO» e uma fila de
   miúdos. As classes, e não os casos:

   §1 S2 — A COISA QUE ENTRA NA MÃO: com o sistema sabendo que nada mudou de
      mão, a frase em que uma coisa ou moeda ENTRA na mão do herói (dada,
      estendida, enfiada, posta na palma, achada e guardada) sai — pela
      estrutura (quem dá, o gesto, a quem, o quê), em todo turno narrado, com
      frase ou sem ela (o cartão de esperar, o botão da estrada). Mostrar,
      apontar, oferecer, o gesto querido, a pergunta, a negação colada ao gesto
      e a coisa que já é do herói ficam.
   §2… os miúdos, cada um pela classe dele (veja cada secção).

   Os casos são INÉDITOS (outros nomes, outros objetos) e vêm em pares que
   separam os dois lados: menção não é presença, e o portão morde só o
   necessário. */
import { readFileSync } from "node:fs";
import { aCoisaQueEntraNaMao, podarAEntradaNaMao, conferirAProsa, O_CONFERENTE } from "../src/motor/o-conferente-da-prosa.js";
import { foraDoChipEmCena, semACriaturaCaida, EM_CENA_FORA_DO_CHIP } from "../src/em-cena.js";
import { papelCurto, PAPEL_CURTO, oficioNoGenero, OFICIO_NO_GENERO, oEpitetoFlexiona } from "../src/nomes.js";
import { aFalaAntesDasLinhas } from "../src/motor/o-balanco-do-turno.js";
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { TITULO_NO_GENERO } from "../src/mundo-base.js";
import { comOQueAQuestConta } from "../src/social.js";
import { A_GUARDA_DO_COMPANHEIRO } from "../src/companheiros.js";
import { ehNomeDeEspecie, NOME_DE_ESPECIE } from "../src/bestiario.js";
import { comEm } from "../src/lugar.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

/* ---------------- §1 S2 ---------------- */
sec("§1 S2 — a coisa que entra na mão do herói, sem fato");
{
  const POSSES = [{ nome: "Espada Curta" }, { nome: "Tocha" }];
  const PESSOAS = ["Mabel", "Kolvar", "Fenna", "Halvard"];
  const entra = (f, extra) => aCoisaQueEntraNaMao(f, { posses: POSSES, pessoas: PESSOAS, ...(extra || {}) });
  /* [frase que entra, par que fica] — o par muda UMA coisa da estrutura */
  const PARES = [
    ["Mabel lhe entrega uma chave de ferro.", "Mabel mostra uma chave de ferro na prateleira.", "o gesto de dar × o de mostrar"],
    ["O velho estende a você um frasco lacrado.", "O velho estende a você um frasco lacrado, mas não o solta.", "estende × estende… mas"],
    ["Kolvar enfia na sua mão um bilhete dobrado.", "Kolvar quase enfia na sua mão um bilhete dobrado.", "o gesto × o gesto quase feito"],
    ["Ela põe na sua palma três moedas de cobre.", "Ela não põe nada na sua palma, nem uma moeda.", "o gesto × a negação colada"],
    ["Na sua mão, um anel de prata que ninguém viu chegar.", "Na sua mão, a espada curta pesa como nunca.", "a coisa nova em aposto × a que já é do herói"],
    ["O menino passa-lhe uma vela acesa.", "Você passa-lhe uma vela acesa.", "o outro dá × o herói dá"],
    ["Você acha um amuleto entre as pedras e o guarda no bolso.", "Você vê um amuleto entre as pedras.", "achar e guardar × ver"],
    ["O guarda joga para você uma bolsa de couro.", "O guarda aponta para você uma bolsa de couro sobre a mesa.", "jogar × apontar"],
    ["A estalajadeira desliza até a sua mão uma moeda de ouro.", "A estalajadeira lhe oferece uma moeda de ouro se você ficar.", "deslizar × oferecer"],
    ["Halvard deu-lhe um mapa rasgado, sem dizer palavra.", "Halvard lhe deu as costas, sem dizer palavra.", "a coisa × o que não se pega"],
    ["Fenna te estende o punhal dela, cabo primeiro.", "Fenna te estende o punhal dela?", "a afirmação × a pergunta"],
    ["Mabel lhe entrega a lanterna.", "Se ele lhe entregar a lanterna, você segue.", "o gesto × o condicional"],
    ["Kolvar devolve a você o cantil cheio.", "Mabel entrega a Kolvar o cantil cheio.", "a você × a outro"],
    ["Um estranho deposita na sua mochila um frasco de óleo.", "Você entrega a Fenna o frasco de óleo.", "alguém põe na sua mochila × o herói entrega"],
    ["A mulher aperta na sua mão um pergaminho enrolado.", "Ninguém lhe entrega o pergaminho enrolado.", "o gesto × «ninguém»"],
    ["Junto à porta, e, na sua palma, a moeda que o barqueiro lhe enfiou, pedindo que você não conte a ninguém.", "Junto à porta, uma moeda brilha no chão, perto da sua bota.", "a moeda posta na palma (com «não» de outra oração) × a moeda no chão"],
    ["O ferreiro lhe entrega uma adaga nova.", "O ferreiro pode lhe entregar uma adaga nova por dez moedas.", "o gesto × o modal com o preço"],
  ];
  for (const [sim, nao, nome] of PARES) {
    t(`entra: «${sim.slice(0, 52)}» (${nome})`, !!entra(sim), entra(sim));
    t(`fica:  «${nao.slice(0, 52)}» (${nome})`, !entra(nao), entra(nao));
  }
  /* a moeda e a coisa */
  t("a moeda que entra diz «moeda»; a coisa diz «objeto»", entra("Ela põe na sua palma três moedas de cobre.") === "moeda" && entra("Mabel lhe entrega uma chave de ferro.") === "objeto");
  /* a linha do sistema nomeou a coisa: foi dada pelo sistema, e a prosa que a conta fica */
  const doSist = new Set(["cantil"]);
  t("o que a linha do sistema nomeou neste turno fica", !aCoisaQueEntraNaMao("Kolvar devolve a você o cantil cheio.", { posses: [], doSistema: doSist }));
  t("lixo não lança e não entra", aCoisaQueEntraNaMao(null) === "" && aCoisaQueEntraNaMao(42, null) === "" && aCoisaQueEntraNaMao("", {}) === "");

  /* o passo inteiro: a frase sai, a órfã vai junto, o resto fica */
  const P1 = 'Duas horas passam no cais. Kolvar estende a você um anel de osso e um punhado de coroas — coisa que não é sua. "Achei no barril. Alguém nos olha."\n\nO vento muda de lado.';
  const r1 = podarAEntradaNaMao(P1, { posses: [], doSistema: [], pessoas: PESSOAS });
  t("a frase da entrega sai", !/anel de osso/.test(r1.narrativa) && r1.podadas[0] && r1.podadas[0].motivo === "objeto");
  t("a fala órfã colada a ela vai junto", !/Achei no barril/.test(r1.narrativa) && r1.podadas.some((p) => p.motivo === "orfa"));
  t("o resto da prosa fica", /Duas horas passam no cais/.test(r1.narrativa) && /O vento muda de lado/.test(r1.narrativa));
  const P2 = "Kolvar lhe entrega um bilhete.";
  t("a prosa que some inteira dá lugar à linha de troca", podarAEntradaNaMao(P2, {}).narrativa === O_CONFERENTE.troca.objeto);
  const P3 = "A chuva bate no telhado. Mabel mostra o colar na vitrine, e espera.";
  t("par: nenhuma entrega, a prosa volta igual", podarAEntradaNaMao(P3, {}).narrativa === P3 && podarAEntradaNaMao(P3, {}).podadas.length === 0);
  t("lixo devolve a prosa", podarAEntradaNaMao(null, null).narrativa === "" && podarAEntradaNaMao("x", 7).narrativa === "x");

  /* dentro do conferente da frase: sabendo que nada mudou de mão */
  const ctxC = { frase: "Espero no cais.", cena: { pessoas: [{ nome: "Kolvar", doGrupo: true }] }, mundoFechado: true, pagou: false, entrou: { sabe: true, ganhou: 0, entrou: [] }, posses: [], heroi: "Ilse", turno: 4 };
  t("o conferente da frase corta a moeda posta na palma", !/moeda/.test(conferirAProsa("O cais range. Na sua palma, a moeda que o barqueiro lhe enfiou, pedindo silêncio, apesar de você não querer.", ctxC).narrativa));
  t("par: sem saber da bolsa, o conferente da frase não corta por isto", /moeda/.test(conferirAProsa("O cais range. Na sua palma, a moeda que o barqueiro lhe enfiou, pedindo silêncio, apesar de você não querer.", { ...ctxC, pagou: null, entrou: null, mundoFechado: false }).narrativa));

  /* a fiação: em todo turno narrado com «A MÃO» fechada, frase ou não */
  /* MOVIDA em 04/12 (Pacote T, a 25.ª, V1), e o motivo: a mão fechada deixou de ser só «sem fato» — o fato que
     RECUSA a troca fecha a mão também, e a pergunta passou para o órgão (a-mao-do-turno.js#aMaoFechou, provada em
     teste-a-mao-e-o-preco.mjs). A intenção fica: o envio guarda se a mão do turno ficou fechada, pela tabela. */
  t("App: o envio guarda se a mão do turno ficou fechada (o fecho da tabela)", /maoFechadaDoTurnoRef\.current = aMaoFechou\(mf\)/.test(APP));
  t("App: a resposta passa por podarAEntradaNaMao fora da luta, com a bolsa que não mexeu", /podarAEntradaNaMao\(resp\.narrativa, \{/.test(APP) && /oQueEntrou\(mfc\.bolsa, aBolsaAgora\(/.test(APP));
}

/* ---------------- §2 o chip «Em cena» ---------------- */
sec("§2 o chip «Em cena»: a mercadoria e o caído não são presença");
{
  t("a mercadoria da banca fica fora do chip", foraDoChipEmCena({ tipo: "coisa", nome: "Lanterna de Latão", deOnde: "banca" }) === true);
  t("par: a coisa da cena (o baú no canto) fica no chip", foraDoChipEmCena({ tipo: "coisa", nome: "Baú", deOnde: "cena" }) === false);
  t("o companheiro que anda comigo não é «em cena»", foraDoChipEmCena({ tipo: "pessoa", nome: "Odo", comigo: true }) === true);
  t("par: a pessoa do lugar fica no chip", foraDoChipEmCena({ tipo: "pessoa", nome: "Tobias" }) === false);
  t("o próprio lugar fica fora", foraDoChipEmCena({ tipo: "lugar", nome: "O Malho", deOnde: "lugar" }) === true);
  t("lixo não sai do chip por engano", foraDoChipEmCena(null) === false && foraDoChipEmCena({ tipo: "dragão" }) === false);
  t("as três regras moram numa tabela", Object.keys(EM_CENA_FORA_DO_CHIP).sort().join() === "coisa,lugar,pessoa");
  const vista = { nome: "Carniçal", tipo: "criatura" };
  t("a criatura à vista cai com ela (pelo nome com o número da luta)", semACriaturaCaida(vista, [{ nome: "Carniçal 2" }]) === null);
  t("par: outra criatura caída não a tira da vista", semACriaturaCaida(vista, [{ nome: "Lobo Cinzento" }]) === vista);
  t("nada à vista continua nada", semACriaturaCaida(null, [{ nome: "Lobo" }]) === null);
  t("App: o chip passa pela tabela, e a vista cai com os mortos", /!foraDoChipEmCena\(/.test(APP) && (APP.match(/semACriaturaCaida\(criaturaAVistaRef\.current/g) || []).length >= 2);
}

/* ---------------- §3 o rótulo cortado ---------------- */
sec("§3 o papel curto não acaba numa palavra solta, e o artigo só muda com o nome");
{
  t("o corte não termina em «de» (a 23.ª: «quem voltou de»)", papelCurto("quem voltou de Vau ontem à noite", 3) === "quem voltou");
  t("nem em «das» («a rapaz das» → «o rapaz»)", papelCurto("o rapaz das botas", 3) === "o rapaz");
  t("par: o papel dentro do teto fica inteiro", papelCurto("o rapaz das botas", 4) === "o rapaz das botas" && papelCurto("mercador de tecidos finos", 3) === "mercador de tecidos");
  t("não termina em «da»", papelCurto("a dona da banca de peixe do cais", 2) === "a dona");
  t("a folga e as miúdas moram numa tabela", PAPEL_CURTO.folga === 0 && PAPEL_CURTO.miudas.includes("de"));
  t("«o rapaz das botas» para uma mulher fica como está (não vira «a rapaz»)", oficioNoGenero("o rapaz das botas", "mulher") === "o rapaz das botas");
  t("par: «o ferreiro do cais» vira «a ferreira do cais» — artigo e nome juntos", oficioNoGenero("o ferreiro do cais", "mulher") === "a ferreira do cais");
  t("o artigo feminino sai da tabela", OFICIO_NO_GENERO.artigo.o === "a" && OFICIO_NO_GENERO.artigo.um === "uma");
}

/* ---------------- §4 a fala antes das linhas ---------------- */
sec("§4 a linha do sistema entra depois da fala de quem joga");
{
  const antes = [{ autor: "mestre", texto: "A loja abre." }];
  const sis = { autor: "sistema", texto: "🛒 Lanterna: ◉ −4" };
  const fala = { autor: "jogador", texto: "Compro a lanterna." };
  const r = aFalaAntesDasLinhas([...antes, sis], [fala, { autor: "mestre", texto: "Leve." }], { frase: "Compro a lanterna.", n: 1 });
  t("a linha 🛒 desce para depois da fala", r && r.lista.length === 1 && r.novas[0] === fala && r.novas[1] === sis);
  t("par: uma fala do Mestre no meio segura a ordem (não é só sistema)", aFalaAntesDasLinhas([...antes, { autor: "mestre", texto: "x" }], [fala], { frase: "Compro a lanterna.", n: 1 }) === null);
  t("par: outra frase não é a esperada", aFalaAntesDasLinhas([...antes, sis], [{ autor: "jogador", texto: "Vou embora." }], { frase: "Compro a lanterna.", n: 1 }) === null);
  t("sem espera, nada muda", aFalaAntesDasLinhas([...antes, sis], [fala], null) === null);
  /* 04/12 (Pacote S, S3): a asserção mudou de forma — o topo do turno já não monta `{ frase: acao, n: … }` à mão:
     passa por o-balanco-do-turno.js#aFalaEsperada, que guarda o tamanho do envio para a mesma frase (a fala
     esperada nasce no envio do campo). A intenção é a mesma: o topo do turno arma a fala esperada pela frase */
  t("App: o pushMsgs reordena pela fala esperada", /aFalaAntesDasLinhas\(mensagensRef\.current, novas, fe\)/.test(APP) && /falaEsperadaRef\.current = typeof acao === "string"[^\n]*aFalaEsperada\(falaEsperadaRef\.current, acao, /.test(APP));
}

/* ---------------- §5 o imperativo ao outro ---------------- */
sec("§5 «Fulano, espera» é fala ao outro, não o herói a esperar");
{
  const cena = { pessoas: [{ nome: "Tobias" }, { nome: "Odila" }], grupo: [{ nome: "Odo" }] };
  t("«Tobias, espera.» → falar", oOuvido("Tobias, espera.", cena).familia === "falar");
  t("«Tobias, esperem aqui comigo.» → falar", oOuvido("Tobias, esperem aqui comigo.", cena).familia === "falar");
  t("par: «Espero aqui.» → esperar", oOuvido("Espero aqui.", cena).familia === "esperar");
  t("par: «Tobias, eu espero aqui.» (a forma do herói) → esperar", oOuvido("Tobias, eu espero aqui.", cena).familia === "esperar");
  t("par: «Esperamos na porta.» → esperar", oOuvido("Esperamos na porta.", cena).familia === "esperar");
  t("as famílias e as formas moram numa tabela", O_OUVIDO.imperativoAoOutro.familias.includes("esperar"));
}

/* ---------------- §6 o título no gênero ---------------- */
sec("§6 o título do chefe concorda com o nome (só gente nova)");
{
  t("o título feminino começa por «a»", TITULO_NO_GENERO.fem.test("a Última Paladina") && !TITULO_NO_GENERO.fem.test("o Último Paladino"));
  t("par: o masculino por «o»", TITULO_NO_GENERO.masc.test("o Último Paladino") && !TITULO_NO_GENERO.masc.test("a Sombra"));
  t("só os mundos que flexionam (o mundo antigo vê os mesmos chefes)", typeof oEpitetoFlexiona() === "boolean");
  const MB = readFileSync(new URL("../src/mundo-base.js", import.meta.url), "utf8");
  t("o novo sorteio é de um gerador derivado, sob a flexão", /oEpitetoFlexiona\(\) \? sexoDoNome\(nome\)/.test(MB) && /\|chefes\|titulo\|/.test(MB));
}

/* ---------------- §7 o que a quest já contou ---------------- */
sec("§7 o segredo que a quest deu vale como alavanca");
{
  const passos = [{ elenco: [{ nome: "Odila, a peixeira", sabido: true, rotulo: "quem paga a guarda" }, { nome: "Bram", sabido: true, escondido: true, rotulo: "o ladrão" }] }];
  const o = comOQueAQuestConta({ nome: "Odila, a peixeira" }, passos);
  t("a pessoa ganha o que a quest contou", o.sabidoPelaQuest === "quem paga a guarda");
  t("par: o escondido não conta", !comOQueAQuestConta({ nome: "Bram" }, passos).sabidoPelaQuest);
  t("par: outra pessoa não herda", !comOQueAQuestConta({ nome: "Tobias" }, passos).sabidoPelaQuest);
  t("a pessoa não é mutada", !("sabidoPelaQuest" in { nome: "Odila" }) && o !== passos[0].elenco[0]);
  t("lixo devolve lixo", comOQueAQuestConta(null, passos) === null && comOQueAQuestConta({ nome: "X" }, null).nome === "X");
  const SO = readFileSync(new URL("../src/social.js", import.meta.url), "utf8");
  t("a alavanca do segredo confere o que a quest deu", /pessoa\.segredo \|\| pessoa\.sabidoPelaQuest/.test(SO));
  t("App: a pessoa do desafio passa pelo que a quest conta", /comOQueAQuestConta\(pN, passosDasQuestsAgora\(\)\)/.test(APP));
}

/* ---------------- §8 a guarda do companheiro ---------------- */
sec("§8 a guarda do companheiro dura até a vez dele voltar");
{
  t("erguida na rodada 1, conta da 2", A_GUARDA_DO_COMPANHEIRO.contaDe(1) === 2);
  t("par: na rodada 3, conta da 4", A_GUARDA_DO_COMPANHEIRO.contaDe(3) === 4);
  t("o atraso sai da tabela", A_GUARDA_DO_COMPANHEIRO.atraso === 1);
  t("App: a guarda do companheiro usa o prazo da tabela", /erguerGuarda\(comp, ac\.habilidade, A_GUARDA_DO_COMPANHEIRO\.contaDe\(/.test(APP));
}

/* ---------------- §9 o nome da espécie ---------------- */
sec("§9 o nome da espécie não vira pessoa morta");
{
  t("«Zumbi» é espécie", ehNomeDeEspecie("Zumbi") === true);
  t("«Zumbi 2» (o número da luta) é espécie", ehNomeDeEspecie("Zumbi 2") === true);
  t("«o zumbi» é espécie", ehNomeDeEspecie("o zumbi") === true);
  t("par: «Ingrid da Foz» é gente", ehNomeDeEspecie("Ingrid da Foz") === false);
  t("par: «Zumbi Rei» (um nome próprio) não é só a espécie", ehNomeDeEspecie("Zumbi Rei") === false);
  t("lixo não é espécie", ehNomeDeEspecie(null) === false);
  t("a regra mora numa tabela", NOME_DE_ESPECIE && typeof NOME_DE_ESPECIE === "object");
  /* o filtro do fim do turno (src/motor/fim-do-turno.js) se prova pela tabela acima: o motor não se lê como texto (teste-assercoes-de-texto) */
  t("App: a morte de uma espécie não vai à base como pessoa", /especieM = ehNomeDeEspecie\(n\) && !Object\.values\(npcsRef\.current/.test(APP));
}

/* ---------------- §10 o «em» que contrai ---------------- */
sec("§10 «Você está na Boca», não «em A Boca»");
{
  t("«A Boca» → «na Boca»", comEm("A Boca") === "na Boca");
  t("«o Malho» → «no Malho»", comEm("o Malho") === "no Malho");
  t("par: sem artigo, «em Vau»", comEm("Vau") === "em Vau");
  /* a linha da chegada (src/motor/fim-do-turno.js) usa comEm; o motor não se lê como texto (teste-assercoes-de-texto) */
  const TR = readFileSync(new URL("../src/tramas.js", import.meta.url), "utf8");
  t("os títulos das tramas contraem (a classe, não o caso)", !/[ `]em \$\{local\.nome\}/.test(TR));
}

console.log(`\no conferente e os miúdos: ${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
