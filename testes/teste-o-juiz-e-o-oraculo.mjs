/* O JUIZ DA BANCADA E O DADO DO ORÁCULO (18/12)

   Na conferência da v9.702 a bancada «frases» deu 97 de 98: o caso L14 («se eu pagar uma rodada, você me
   conta o que sabe, Tabitha?») esperava «nada» e veio «nega». O jogo fez o mesmo que na v9.701 — consultou
   o oráculo —, e o dado, que na v9.701 caía «Sim, e ainda mais…», passou a cair «Não, mas…» porque o décimo
   terceiro passo deslocou a fila de sorteios. O juiz lia a linha do oráculo pela palavra «não»: com «Sim» a
   frase valia «nada», com «Não» valia «nega». O mesmo comportamento, dois tipos, conforme o dado.

   A régua daqui: a linha do oráculo tem tipo próprio, serve a quem esperava «nada» ou «nega» (as duas
   leituras antigas), não conta como resposta de troca, e fica contada à parte. A nota de um caso não pode
   depender de como o dado cai. Pura, em Node, sem navegador. */
import { tipoDaLinha, classificar, comparar, ORACULO, TIPOS_QUE_O_ORACULO_SERVE } from "./bancada-da-troca/julgar.mjs";
import { linhaDaConsulta } from "../src/oraculo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };

/* as linhas saem da função do jogo, não de texto copiado: se a cara da linha mudar, esta suíte acompanha */
const GRAUS = ["Sim, e ainda mais…", "Sim.", "Sim, mas…", "Não, mas…", "Não.", "Não, e ainda por cima…"];
const linha = (rotulo, pergunta = "há saída pelos fundos?") => linhaDaConsulta({ pergunta, grau: { rotulo } });
const FICHA = { moedas: 10, inv: [], eq: [], rac: 1, agua: 1, toc: 1, grupo: [], lugar: "A", cidade: "B", pv: 5, dia: 1, xp: 0, nivel: 1 };

console.log("\n§1 a linha do oráculo tem um tipo só, qualquer que seja o lado do dado");
for (const g of GRAUS) t(`«${g}» é oraculo`, tipoDaLinha(linha(g), null) === "oraculo", tipoDaLinha(linha(g), null));
t("a régua reconhece a linha que o jogo escreve", ORACULO.test(linha("Sim.")));
t("a pergunta que traz «não» ou «ninguém» não muda o tipo", tipoDaLinha(linha("Sim.", "ninguém aqui viu o ferreiro, não é?"), null) === "oraculo");
t("uma recusa de troca continua a ser nega", tipoDaLinha("⛔ Você não tem ◉ 40.", { familia: "trocar" }) === "nega");
t("a linha de magia com o mesmo ícone não é a do oráculo", tipoDaLinha("🔮 Falar com os Mortos · −3 PM — o mundo responde.", null) !== "oraculo");

console.log("\n§2 a frase respondida só pelo oráculo tem o mesmo tipo dos dois lados do dado");
const soOraculo = (g) => classificar({ linhas: [linha(g)], cartoes: [], pergunta: null, ouvido: { familia: "convencer" }, fichaAntes: FICHA, fichaDepois: FICHA });
const tipos = new Set(GRAUS.map((g) => soOraculo(g).tipo));
t("seis graus, um tipo", tipos.size === 1 && tipos.has("oraculo"), [...tipos].join(","));
t("o dado do oráculo não conta como resposta de troca", GRAUS.every((g) => soOraculo(g).nResp === 0));
t("e fica registrado entre as respostas, para se contar à parte", GRAUS.every((g) => soOraculo(g).respostas.some((r) => r.k === "oraculo")));

console.log("\n§3 quando o sistema também respondeu, vale a resposta do sistema");
const comAplica = classificar({ linhas: ["◉ −2 · Você compra 2 × Tochas", linha("Não, mas…")], cartoes: [], pergunta: null, ouvido: { familia: "trocar" }, fichaAntes: FICHA, fichaDepois: { ...FICHA, moedas: 8 } });
t("aplica + oráculo é aplica", comAplica.tipo === "aplica", comAplica.tipo);
t("e conta uma resposta só", comAplica.nResp === 1, String(comAplica.nResp));
const comNega = classificar({ linhas: ["⛔ Você não tem ◉ 40.", linha("Sim.")], cartoes: [], pergunta: null, ouvido: { familia: "trocar" }, fichaAntes: FICHA, fichaDepois: FICHA });
t("nega + oráculo é nega", comNega.tipo === "nega", comNega.tipo);

console.log("\n§4 o julgamento: «oraculo» serve a quem esperava nada ou nega, e a mais ninguém");
const rodada = (g) => { const c = soOraculo(g); return { tipo: c.tipo, fase1: c, fase2: { respostas: [], nResp: 0, nAplica: 0 }, linhas1: [linha(g)], linhas2: [], fichaAntes: FICHA, fichaDepois: FICHA, ouvido: { familia: "convencer" } }; };
const caso = (tipo) => ({ id: "X", frase: "você me conta o que sabe?", tipo, ficha: {} });
t("as duas leituras antigas estão na tabela", TIPOS_QUE_O_ORACULO_SERVE.includes("nada") && TIPOS_QUE_O_ORACULO_SERVE.includes("nega") && TIPOS_QUE_O_ORACULO_SERVE.length === 2);
for (const esperado of ["nada", "nega", ["dado", "nega"], ["nada", "pergunta"]]) {
  const notas = new Set(GRAUS.map((g) => comparar(caso(esperado), rodada(g)).tipoOk));
  t(`esperava ${JSON.stringify(esperado)}: passa dos dois lados do dado`, notas.size === 1 && notas.has(true));
}
for (const esperado of ["aplica", "cartao", "dado", ["pergunta", "dado"]]) {
  const notas = new Set(GRAUS.map((g) => comparar(caso(esperado), rodada(g)).tipoOk));
  t(`esperava ${JSON.stringify(esperado)}: não passa de nenhum lado`, notas.size === 1 && notas.has(false));
}
t("quem esperava resposta e teve só o oráculo não é «sem resposta» (o tipo não é nada)", comparar(caso("nega"), rodada("Sim.")).semResposta === false);
t("o julgamento diz que quem respondeu foi o oráculo", GRAUS.every((g) => comparar(caso("nada"), rodada(g)).peloOraculo === true));
const semOraculo = { tipo: "nada", fase1: { tipo: "nada", respostas: [], nResp: 0, nAplica: 0 }, fase2: { respostas: [], nResp: 0, nAplica: 0 }, linhas1: [], linhas2: [], fichaAntes: FICHA, fichaDepois: FICHA, ouvido: null };
t("e não diz isso de um turno sem oráculo", comparar(caso("nada"), semOraculo).peloOraculo === false);

console.log("\n§5 a ficha esperada por tipo segue a leitura antiga");
const comFichaPorTipo = { id: "Y", frase: "me empresta o alaúde?", tipo: ["dado", "nega"], ficha: { moedas: -5 }, fichaPorTipo: { nega: {} } };
t("com fichaPorTipo.nega, o oráculo usa a ficha da nega", GRAUS.every((g) => comparar(comFichaPorTipo, rodada(g)).fichaOk === true));

console.log(`\n${bons} ok, ${maus} falhas`);
process.exit(maus ? 1 : 0);
