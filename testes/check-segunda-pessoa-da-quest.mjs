/* A SEGUNDA PESSOA DA QUEST (04/12, Pacote W do lote da 21.ª — a 25.ª sessão, T36-a).

   O texto das quests é o que o jogador mais lê do sistema — a etapa, o ganho e o custo da escolha, a reviravolta,
   o fim — e estava em PT-PT em mais de cem lugares que a catraca geral (check-pt-br.mjs) não pegava, porque ela
   deixa passar o «te» proclítico: «E há quarenta lá dentro que te viram sair», «só sai se confiar que voltas pelos
   outros», «{dono} te ouve de braços cruzados». No texto da casa o herói é «você», e o pronome dele é «lhe» (o
   indireto: «lhe diz», «lhe oferece») ou «você» depois do verbo (o direto: «ouve você», «viram você sair»).

   O QUE SE LÊ: as strings ("…") do acervo de quests (a biblioteca, os lotes de quests e de planos, os artefatos),
   fora da fala citada. O QUE FALHA: «tu», «teu/tua», «ti/contigo», a ênclise «-te», o «te» proclítico e o verbo na
   segunda pessoa do singular (a lista de check-pt-br e mais os que ela não tem, como «voltas»).

   AS EXCEÇÕES, CURTAS E COM MOTIVO:
   - a fala citada («…»): é a voz de quem fala, e um NPC pode tratar o herói por tu;
   - os ids (minúsculas_com_underscore: «o_teu_nome_na_parede», «as_tuas_cores»): são chave de save e de suíte;
   - NOMES: o nome próprio de um artefato vive no save de quem o tem, e trocá-lo seria mudar campo que já existe. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARQUIVOS = ["src/biblioteca-de-quests.js", ...fs.readdirSync(path.join(RAIZ, "src/acervo")).filter((f) => /^(quests|planos|artefactos)-.*\.js$/.test(f)).map((f) => "src/acervo/" + f)];
const NOMES = new Map([["A Cara Que Te Roubaram", "nome de artefato: vive no save de quem o carrega"]]);

const B = "(?<![\\p{L}\\p{N}_])", E = "(?![\\p{L}\\p{N}_])";
const palavras = (lista) => new RegExp(B + "(?:" + lista.trim().split(/\s+/).join("|") + ")" + E, "iu");
const VERBOS_2SG = `estás pões tens podes queres ficas precisas chegas sabes vais fazes vês és tinhas estavas podias querias deves consegues
  encontras ouves sentes ganhas perdes trazes vens dizes segues entras escolhes decides tentas sobes desces morres arriscas recuas voltas
  deixas olhas pensas lembras pedes dás foste fizeste tiveste disseste viste saíste chegaste ficaste deixaste`;
const MARCAS_DA_SEGUNDA_PESSOA = Object.freeze([
  ["tu", palavras("tu")],
  ["teu/tua", palavras("teu teus tua tuas")],
  ["ti/contigo", palavras("ti contigo")],
  ["-te (ênclise)", new RegExp("\\p{L}-te" + E, "u")],
  ["te (próclise)", palavras("te")],
  ["verbo na 2.ª pessoa", palavras(VERBOS_2SG)],
]);

const achados = [];
let lidas = 0;
for (const f of ARQUIVOS) {
  const s = fs.readFileSync(path.join(RAIZ, f), "utf8");
  const rx = /"(?:[^"\\\n]|\\.)*"/g;
  let m;
  while ((m = rx.exec(s))) {
    const str = m[0].slice(1, -1);
    if (/^[a-z0-9_]*$/.test(str)) continue;
    lidas++;
    let fora = str.replace(/«[^»]*»/g, " ");
    for (const nome of NOMES.keys()) fora = fora.split(nome).join(" ");
    for (const [nome, re] of MARCAS_DA_SEGUNDA_PESSOA) {
      const k = fora.match(re);
      if (k) achados.push(`${f}:${s.slice(0, m.index).split("\n").length} [${nome}] …${fora.slice(Math.max(0, k.index - 40), k.index + 40)}…`);
    }
  }
}

/* os dentes: a catraca tem de morder o que a 25.ª viu */
const morde = (frase) => MARCAS_DA_SEGUNDA_PESSOA.some(([, re]) => re.test(frase.replace(/«[^»]*»/g, " ")));
const dentes = [
  ["morde «que te viram sair»", morde("E há quarenta lá dentro que te viram sair.")],
  ["morde «voltas pelos outros»", morde("Só sai se confiar que voltas pelos outros")],
  ["morde «diz-te»", morde("{quem} diz-te o nome")],
  ["morde «o teu nome»", morde("o teu nome na parede")],
  ["não morde «lhe diz» nem «ouve você»", !morde("{quem} lhe diz tudo e ouve você até o fim")],
  ["não morde a fala citada", !morde("e diz: «para que te veja quem não te quer ver.»")],
  ["não morde «noite» nem «parte»", !morde("à noite, a parte que fica")],
];
let falhas = 0;
for (const [nome, ok] of dentes) { if (!ok) falhas++; console.log((ok ? "  ok  " : "  XX  ") + nome); }
for (const a of achados) console.log("  XX  " + a);
falhas += achados.length;
console.log(`a segunda pessoa da quest: ${lidas} strings lidas em ${ARQUIVOS.length} arquivos, ${achados.length} achados, ${dentes.length} dentes`);
if (falhas) { console.log(`${falhas} falha(s)`); process.exit(1); }
console.log("Tudo passou");
