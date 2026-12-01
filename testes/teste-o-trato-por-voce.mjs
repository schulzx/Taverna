/* O TRATO POR «VOCÊ» (28/11/2026, Lote C1 da 18.ª sessão) — src/o-trato-por-voce.js

   A 18.ª sessão jogada: o Narrador tratou o jogador por «tu» em 20 de 59
   falas (na 17.ª, 7). A ordem da pessoa é PT-BR em tudo o que o jogador lê.
   A classe é toda marca de tratamento por «tu» na prosa que chega à tela;
   o mecanismo é um órgão puro na chegada, por tabela e por terminação.
   As frases daqui são da casa, escritas para a prova (nenhuma é da sessão).
   §1 a tabela; §2 pronome, oblíquo e contração; §3 possessivo; §4 o verbo
   do «tu», regular e irregular, por terminação; §5 o futuro do subjuntivo
   e o infinitivo pessoal; §6 as formas soltas e o «não»; §7 o reflexivo;
   §8 começo de frase, travessão e caixa; §9 o que só parece (os pares
   negativos); §10 o que já está em «você» não muda, e a peça é idempotente;
   §11 o lixo não lança; §12 a fiação no App (no ponto da narrativa final,
   dentro de calou); §13 a origem: as tabelas do motor sem «tu». */
import fs from "node:fs";
import { O_TRATO, oTratoPorVoce, asMarcasDoTrato } from "../src/o-trato-por-voce.js";
import { LEXICO_DOS_GENEROS } from "../src/lexico-do-mundo.js";
import { FACTO_DO_SUCESSO } from "../src/facto-do-sucesso.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
/* a frase entra, a esperada sai */
const vira = (de, para) => { const r = oTratoPorVoce(de); t(`«${de}» → «${para}»`, r === para, `saiu «${r}»`); };
const fica = (de) => { const r = oTratoPorVoce(de); t(`«${de}» fica`, r === de, `saiu «${r}»`); };

sec("§1 a tabela");
{
  t("os pronomes: tu, ti, contigo", O_TRATO.pronomes.tu === "você" && O_TRATO.pronomes.ti === "você" && O_TRATO.pronomes.contigo === "com você");
  t("os possessivos: teu, tua, teus, tuas", O_TRATO.possessivos.teu === "seu" && O_TRATO.possessivos.tuas === "suas");
  t("as terminações vão da mais longa à mais curta dentro de cada família (-ões antes de -es, -aste antes de -as)",
    O_TRATO.terminacoes.findIndex(([d]) => d === "ões") < O_TRATO.terminacoes.findIndex(([d]) => d === "es")
    && O_TRATO.terminacoes.findIndex(([d]) => d === "aste") < O_TRATO.terminacoes.findIndex(([d]) => d === "as"));
  t("a tabela é congelada", Object.isFrozen(O_TRATO) && Object.isFrozen(O_TRATO.terminacoes) && Object.isFrozen(O_TRATO.irregulares));
  t("as formas soltas são todas da 2.ª (terminam em -s ou em -ste)", O_TRATO.soltas.every((w) => /(?:s|ste)$/.test(w)));
}

sec("§2 o pronome, o oblíquo e a contração");
vira("Ele olha para tu e sorri.", "Ele olha para você e sorri.");
vira("Isto é para ti, guarda bem.", "Isto é para você, guarda bem.");
vira("A velha quer falar contigo antes do sino.", "A velha quer falar com você antes do sino.");
vira("E tu?", "E você?");

sec("§3 o possessivo");
vira("A tua bolsa pesa menos do que devia.", "A sua bolsa pesa menos do que devia.");
vira("Os teus amigos esperam no cais.", "Os seus amigos esperam no cais.");
vira("— Essa capa é tua?", "— Essa capa é sua?");
vira("Deixa as tuas botas na porta.", "Deixa as suas botas na porta.");

sec("§4 o verbo do «tu», por terminação");
/* o tu do Brasil com o verbo já na 3.ª: só o pronome troca */
vira("Mas tu conhece o caminho.", "Mas você conhece o caminho.");
vira("E tu já chegou tarde.", "E você já chegou tarde.");
/* a 2.ª conjugada: regular */
vira("Tu falas alto demais.", "Você fala alto demais.");
vira("Tu comes depressa.", "Você come depressa.");
vira("Tu partes amanhã.", "Você parte amanhã.");
vira("Tu falavas de outra coisa.", "Você falava de outra coisa.");
vira("Tu darias tudo por isso.", "Você daria tudo por isso.");
vira("Tu farás o que eu disser.", "Você fará o que eu disser.");
vira("Tu pões a mesa.", "Você põe a mesa.");
vira("Tu possuis uma chave.", "Você possui uma chave.");
vira("Tu produzes mais do que gastas.", "Você produz mais do que gastas.");
/* o pretérito regular */
vira("Tu pagaste a dívida.", "Você pagou a dívida.");
vira("Tu bebeste do poço.", "Você bebeu do poço.");
vira("Tu partiste antes do sol.", "Você partiu antes do sol.");
/* irregulares */
vira("Tu és corajoso.", "Você é corajoso.");
vira("Tu tens uma cara conhecida.", "Você tem uma cara conhecida.");
vira("Tu estás ferido.", "Você está ferido.");
vira("Tu vais ver.", "Você vai ver.");
vira("Tu fizeste bem.", "Você fez bem.");
vira("Tu trouxeste a lanterna.", "Você trouxe a lanterna.");
vira("Tu queres pão?", "Você quer pão?");
/* o -erir no presente: -ere, não -er */
vira("Tu preferes o vinho.", "Você prefere o vinho.");
vira("Tu corres muito.", "Você corre muito.");
/* a ponte: advérbio e «não» entre o «tu» e o verbo */
vira("Tu não sabes nada.", "Você não sabe nada.");
vira("Tu ainda me deves duas moedas.", "Você ainda me deve duas moedas.");
vira("Tu mesmo disseste isso.", "Você mesmo disse isso.");

sec("§5 o futuro do subjuntivo e o infinitivo pessoal");
vira("Se tu quiseres, eu espero.", "Se você quiser, eu espero.");
vira("Quando tu chegares, avisa.", "Quando você chegar, avisa.");
vira("É para tu fazeres hoje.", "É para você fazer hoje.");
vira("Pago o dobro se dormires bem.", "Pago o dobro se dormir bem.");
vira("Quando voltares, conto o resto.", "Quando voltar, conto o resto.");
/* o subjuntivo presente das -arar não é futuro: -e, não corta */
vira("Quero que tu compares os dois.", "Quero que você compare os dois.");

sec("§6 as formas soltas e o «não»");
vira("Tens cara de quem já viu o mar.", "Tem cara de quem já viu o mar.");
vira("Trouxeste a corda?", "Trouxe a corda?");
vira("Não faças isso aqui.", "Não faça isso aqui.");
vira("Ela disse que não olhes para trás.", "Ela disse que não olhe para trás.");
vira("— Sabes o caminho?", "— Sabe o caminho?");

sec("§7 o reflexivo");
vira("Tu te lembras da ponte?", "Você se lembra da ponte?");
vira("Não te preocupes com o guarda.", "Não se preocupe com o guarda.");
vira("Tu lembras-te dele?", "Você se lembra dele?");
/* o «te» objeto, com sujeito que não é «tu», é português do Brasil e fica */
fica("A taverneira te encara e ri.");
fica("Ninguém te deve nada aqui.");

sec("§8 começo de frase, travessão e caixa");
vira("Tu sabes onde fica.", "Você sabe onde fica.");
vira("— Tua irmã passou por aqui.", "— Sua irmã passou por aqui.");
vira("Ela para. «Teu pai mandou isto.»", "Ela para. «Seu pai mandou isto.»");
vira("— Fica — diz ele. — Tu não vais sozinho.", "— Fica — diz ele. — Você não vai sozinho.");
vira("TU SABE DISSO.", "VOCÊ SABE DISSO.");
vira("O monge diz:\nTu voltaste.", "O monge diz:\nVocê voltou.");

sec("§9 o que só parece (os pares negativos)");
fica("Tudo atua no tutano da terra.");
fica("A titia deixou um tutu de feijão.");
fica("O tutor de Tuane chegou de Tumba.");
/* maiúscula no meio da frase é nome próprio */
fica("Falei com Tua, a barqueira, e com Teu Velho, o cão.");
fica("O mestre Tu ensina a espada no pátio.");
fica("Encontrei Ti no mercado.");
/* «ele insiste», «existe», «veste» não são pretérito */
fica("Ele insiste que a peste veio do leste.");
fica("A moça veste um manto celeste e triste.");
/* «se» e «quando» antes de nome no plural */
fica("Se mulheres aparecerem, deixe passar.");
fica("Quando lugares assim somem, ninguém lembra.");
/* -as/-es de nome e de outras pessoas do verbo não mudam sem «tu» */
fica("As mesas estão cheias e as velas acesas.");
fica("Vocês sabem o caminho; nós temos as cordas.");
/* o «não» antes de palavra de função */
fica("Não mais que três moedas.");
fica("Não às margens, mas ao meio do rio.");
/* hífen: ênclise e nome composto ficam */
fica("Eamon Punho-de-Tu ergue a caneca.");
/* «deste» e «neste» são preposição com demonstrativo */
fica("O cheiro deste lugar e neste inverno.");

sec("§10 o que já está em «você» não muda, e a peça é idempotente");
{
  const limpas = [
    "Você desembarca no cais e a medalha pesa no seu pescoço.",
    "— Você sabe o que veio fazer — diz ela, e te empurra com o ombro.",
    "Se você quiser, a corda é sua por cinco moedas.",
    "O guarda olha para a sua cara e não diz nada.",
  ];
  for (const s of limpas) fica(s);
  const sujas = [
    "Tu amarras a corda e a tua mão treme; não sabes o que vem.",
    "— Se tu fores, vou contigo. Tens a minha palavra.",
    "Os teus passos ecoam. Trouxeste a lanterna?",
  ];
  for (const s of sujas) {
    const uma = oTratoPorVoce(s), duas = oTratoPorVoce(uma);
    t(`idempotente: «${s.slice(0, 40)}…»`, uma === duas, `«${uma}» → «${duas}»`);
    t(`sem marca depois: «${s.slice(0, 40)}…»`, asMarcasDoTrato(uma).length === 0, JSON.stringify(asMarcasDoTrato(uma)));
    t(`havia marca antes: «${s.slice(0, 40)}…»`, asMarcasDoTrato(s).length > 0);
  }
  /* a pontuação e os espaços saem como entraram (e «Contigo» depois do travessão é começo de frase: troca) */
  const s = "  Tu,  e a tua  sombra…\n\n— Contigo? ";
  const r = oTratoPorVoce(s);
  t("pontuação e espaços intactos", r === "  Você,  e a sua  sombra…\n\n— Com você? ", JSON.stringify(r));
}

sec("§11 o lixo não lança");
{
  let lancou = false;
  try {
    t("null volta null", oTratoPorVoce(null) === null);
    t("undefined volta undefined", oTratoPorVoce(undefined) === undefined);
    t("número volta número", oTratoPorVoce(7) === 7);
    t("vazio volta vazio", oTratoPorVoce("") === "");
    t("asMarcasDoTrato(null) é []", Array.isArray(asMarcasDoTrato(null)) && asMarcasDoTrato(null).length === 0);
  } catch { lancou = true; }
  t("nada lançou", !lancou);
  /* determinismo: o mesmo texto, a mesma saída, mil vezes */
  const base = "Tu tens a tua parte, e se quiseres vais contigo.";
  const r0 = oTratoPorVoce(base);
  t("mesma entrada, mesma saída", Array.from({ length: 1000 }, () => oTratoPorVoce(base)).every((x) => x === r0));
}

sec("§12 a fiação no App");
{
  /* 01/12 (Lote L, 19.ª sessão): estas asserções olhavam o trato ligado
     direto no `narrativaFinal` do App, depois do portão — e era esse o
     defeito: ali a mensagem do Mestre já estava na tela, e o trato só
     chegava ao histórico («Tu queres apertar» na 19.ª, com esta suíte
     verde). O trato passou a ser um dos limpadores de
     src/a-prosa-a-limpo.js, que a porta da tela (`pushMsgs`) e o
     histórico chamam; a fiação mora agora em teste-a-prosa-a-limpo.mjs.
     Aqui fica a intenção de antes: a peça está ligada, e por um caminho
     que chega à tela. */
  const limpo = fs.readFileSync(new URL("../src/a-prosa-a-limpo.js", import.meta.url), "utf8");
  t("o trato é um dos limpadores da prosa", /import \{ oTratoPorVoce \} from "\.\/o-trato-por-voce\.js";/.test(limpo) && /limpar: oTratoPorVoce/.test(limpo));
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o App não liga o trato por fora da porta da prosa", !/oTratoPorVoce\(/.test(app));
}

sec("§13 a origem: as tabelas do motor não semeiam o «tu»");
{
  const comoSeFala = Object.values(LEXICO_DOS_GENEROS).flatMap((g) => (g && Array.isArray(g.comoSeFala) ? g.comoSeFala : []));
  t("nenhum «COMO SE FALA» ensina o «tu»", comoSeFala.length > 0 && comoSeFala.every((s) => asMarcasDoTrato(s).length === 0 && !/\btu\b/i.test(s)), JSON.stringify(comoSeFala.filter((s) => /\btu\b/i.test(s))));
  const doLivro = [...Object.values(FACTO_DO_SUCESSO.doLivro), FACTO_DO_SUCESSO.frases.livro];
  t("as linhas do livro de factos estão em «você»", doLivro.every((s) => oTratoPorVoce(s) === s && !/-te\b/.test(s)), JSON.stringify(doLivro));
}

console.log(`\no trato por você: ${bons} ok · ${maus} falhas`);
process.exit(maus ? 1 : 0);
