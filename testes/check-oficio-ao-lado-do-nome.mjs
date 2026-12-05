/* O OFÍCIO AO LADO DO NOME (05/12, Pacote Y do lote da 21.ª — a 26.ª sessão, miúdo do gênero).

   «Astrid Sem-Medo, capitão da guarda»: o gancho d'As Chaves da Guarda punha um ofício de homem ao lado do nome
   de uma mulher. As catracas que já existiam não o viam: a da cabeça do rótulo (GENERO_DO_PAPEL) olha só o começo
   do rótulo, e a das marcas (MARCAS_DE_GENERO) olha pronomes e adjetivos. Faltava o APOSTO — o substantivo de
   pessoa colado ao nome do papel, depois («{capitao}, capitão da guarda») ou antes («o ferreiro {x}»).

   O QUE SE LÊ: todo texto de toda quest da biblioteca (a de biblioteca-de-quests.js e os lotes do acervo), fora
   das condições. O QUE FALHA: um substantivo de NOMES_DE_GENERO.pares colado a um papel que qualquer um ocupa
   (elenco, grupo, sem `sexo`), fora da forma dos dois — o conserto é «{capitao:capitão|capitã}». O papel com
   `sexo` e o do fio não entram: o primeiro escolhe quem o ocupa pelo sexo, o segundo vem da espinha. */
const B = await import("../src/biblioteca-de-quests.js");
const { BIBLIOTECA_DE_QUESTS, NOMES_DE_GENERO, osNomesSemForma } = B;

const FORA = new Set(["conclui", "quando", "gatilho", "acende", "exige", "pressupoe", "estabelece", "ramos", "afim", "mao"]);
const achados = [];
let lidas = 0;
for (const q of BIBLIOTECA_DE_QUESTS) {
  const andar = (x, onde) => {
    if (typeof x === "string") {
      lidas++;
      for (const a of osNomesSemForma(x, q.papeis)) achados.push(`${onde}: «${a.nome}» colado a {${a.papel}} sem a forma dos dois → {${a.papel}:${a.nome}|${NOMES_DE_GENERO.pares[a.nome] || a.nome}}`);
      return;
    }
    if (Array.isArray(x)) { x.forEach((y, i) => andar(y, `${onde}[${i}]`)); return; }
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!FORA.has(k)) andar(v, `${onde}.${k}`);
  };
  andar(q, q.id);
}

/* os dentes: o varredor morde o caso da sessão e a classe, e não morde o que não é dela */
const P = { capitao: { de: "elenco" }, ama: { de: "elenco", sexo: "f" }, servo: { de: "fio", papel: "tenente" }, quem: { de: "grupo" } };
const morde = (s) => osNomesSemForma(s, P).length > 0;
const dentes = [
  ["morde «{capitao}, capitão da guarda»", morde("{capitao}, capitão da guarda há vinte anos")],
  ["morde «o ferreiro {capitao}»", morde("e foi o ferreiro {capitao} quem abriu a porta")],
  ["morde «{quem}, a viúva do moleiro»", morde("{quem}, a viúva do moleiro, não quer ouvir")],
  ["não morde a forma dos dois", !morde("{capitao}, {capitao:capitão|capitã} da guarda")],
  ["não morde o papel que tem sexo", !morde("{ama}, senhora da casa")],
  ["não morde o servo do fio", !morde("{servo}, capitão dos seus")],
  ["não morde o adjetivo que fala de outra coisa", !morde("devolver o livro a {capitao}, inteiro, como estava")],
  ["não morde a palavra que não é de pessoa", !morde("{capitao}, de manhã, com a guarda")],
];
let falhas = 0;
for (const [nome, ok] of dentes) { if (!ok) falhas++; console.log((ok ? "  ok  " : "  XX  ") + nome); }
for (const a of achados) console.log("  XX  " + a);
falhas += achados.length;
console.log(`o ofício ao lado do nome: ${lidas} textos lidos em ${BIBLIOTECA_DE_QUESTS.length} quests, ${achados.length} achados, ${dentes.length} dentes`);
if (falhas) { console.log(`${falhas} falha(s)`); process.exit(1); }
console.log("Tudo passou");
