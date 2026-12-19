/* ============================================================
   PEDIR UMA COISA A ALGUÉM É TROCA (18/12/2026)
   Pacote AU3 do lote da 21.ª, a 34.ª sessão (P1-18 e P1-14) — testes/teste-pedir-a-quem-tem.mjs

   A 34.ª: «Gareth, você me dá uma das suas cartas de baralho pra eu guardar?» → a pauta levou «A MÃO: neste turno
   nada mudou de mão» e, no mesmo pedido, «Falei com o guarda e CONSEGUI: a pessoa aceita»; a prosa entregou a carta
   e a ficha ficou igual. E o mesmo pedido em pergunta («Mercy, me empresta o alaúde só um instante?») ia ao dado do
   oráculo. A causa: o ouvido não chegava ao verbo de troca quando entre o vocativo e ele havia o sujeito do ouvinte
   («você»), o modal dele («pode», «poderia») ou a licença («me deixa ficar com») — lia `falar` —, e sem a leitura
   nada chegava à posse: respondia o sim da conversa (com o papel «guarda» da frase-modelo, que «guardar» continha) ou
   o oráculo. O sistema que fica:
   §1 o ouvido lê o pedido ao ouvinte (o-ouvido.js, O_OUVIDO.pedidoAoOuvinte): em pergunta ou em afirmação, a leitura
      é a mesma — troca, com quem e a coisa (e o partitivo «uma das suas X» é X);
   §2 a porta única responde pela ficha de quem tem (motor/uma-porta-so.js#aPortaUnica): quem anda com o herói dá o
      que tem ou não tem; o figurante vai ao dado do pedido; o que se vende vai à venda;
   §3 a troca cala o oráculo (aTrocaCalaOOraculo), e a pergunta ao mundo sem dono continua com ele;
   §4 o envelope nomeia a pessoa pela ficha, nunca pelo papel da frase-modelo (aFraseDiz, oQueAconteceSemDado);
   §5 a negativa da posse tira o «aceita» do momento (A_TROCA_NEGADA_NO_MOMENTO, oMomentoDaTrocaNegada);
   §6 os pares: perguntar se tem, perguntar o preço, pedir o que não é coisa, persuadir sem posse — nada disso é troca;
   §7 a fiação (o App lê a porta para calar o oráculo).
   Nenhuma frase, nome ou lugar da sessão aqui.
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { aPortaUnica, aTrocaCalaOOraculo } from "../src/motor/uma-porta-so.js";
import { aFraseDiz, valeRolagem } from "../src/motor/a-regua-do-momento.js";
import { oQueAconteceSemDado, oMomentoDaTrocaNegada, A_TROCA_NEGADA_NO_MOMENTO } from "../src/o-mestre-vivo-no-jogo.js";
import { lerAcao } from "../src/desafios.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ---------- a cena (nenhuma é a da sessão) ---------- */
const OFICINA = {
  lugar: { nome: "A Oficina do Cardo", tipo: "ferreiro" },
  pessoas: [{ nome: "Bertrande Pedra-Lisa", papel: "ferreira" }, { nome: "Osric", papel: "aprendiz" }],
  grupo: [{ nome: "Ianto Vau-Raso", inventario: ["Pederneira"] }],
  bancas: [{ nome: "Bertrande Pedra-Lisa", estoque: [{ nome: "Prego de Ferro", preco: 1 }, { nome: "Martelo de Bigorna", preco: 12 }] }],
  ficha: { moedas: 30, inventario: ["Faca de Esfolar"] },
};
const porta = (f) => aPortaUnica(f, OFICINA, { aPosse: {}, turno: 4 });
const ouve = (f) => oOuvido(f, aCenaDoOuvido({ ...OFICINA, foco: null }));
const quemLeu = (l) => (l && (l.quem || l.companheiro)) || "";

/* ---------------- §1 o ouvido ---------------- */
sec("§1 o pedido ao ouvinte é troca, em pergunta ou em afirmação");
/* [frase, subtipo, quem (começo), coisa (começo)] — o sujeito do ouvinte, o modal dele, a licença, «o senhor», o
   herói por destinatário, o partitivo */
const PEDIDOS = [
  ["Osric, você me dá um avental?", "pedir", "Osric", "avental"],
  ["Osric, o senhor me dá uma ferradura velha?", "pedir", "Osric", "ferradura"],
  ["Osric, pode me emprestar a tenaz?", "emprestar", "Osric", "tenaz"],
  ["Osric, você poderia me emprestar a tenaz um minuto?", "emprestar", "Osric", "tenaz"],
  ["Osric, me deixa levar essa tenaz?", "pedir", "Osric", "tenaz"],
  ["Osric, você me deixa ficar com esse avental?", "pedir", "Osric", "avental"],
  ["Bertrande, você me dá uma das suas ferraduras?", "pedir", "Bertrande", "ferradura"],
  ["Bertrande, poderia me vender um prego de ferro?", "comprar", "Bertrande", "prego"],
  ["Bertrande, você me vende um martelo de bigorna?", "comprar", "Bertrande", "martelo"],
  ["Bertrande, vende um prego de ferro pra mim?", "comprar", "Bertrande", "prego"],
  ["Ianto, você me dá a sua pederneira?", "pedir", "Ianto", "pederneira"],
  ["Ianto, me deixa ficar com a pederneira?", "pedir", "Ianto", "pederneira"],
  ["Ianto, você pode me dar a pederneira?", "pedir", "Ianto", "pederneira"],
  ["Osric, você me empresta a tenaz só um instante?", "emprestar", "Osric", "tenaz"],
  /* o verbo que só diz o sentido da coisa (O_OUVIDO.sentidoSemGesto), em pergunta: lê a forma como a afirmação */
  ["Ianto, você me passa a pederneira?", "pedir", "Ianto", "pederneira"],
  ["Osric, você me passa uma das suas tenazes?", "pedir", "Osric", "tenaz"],
];
for (const [f, sub, quem, coisa] of PEDIDOS) {
  const l = ouve(f);
  t(`«${f}» → troca (${sub}), ${quem}, ${coisa}`, l.familia === "trocar" && l.subtipo === sub && sem(quemLeu(l)).startsWith(sem(quem)) && sem(l.coisa).startsWith(sem(coisa)),
    { familia: l.familia, subtipo: l.subtipo, quem: quemLeu(l), coisa: l.coisa, confianca: l.confianca });
}
/* a classe, e não a frase: a pergunta lê o mesmo que a afirmação com o clítico */
const PARES_DE_FORMA = [
  ["Osric, você me dá um avental?", "Osric, me dá um avental."],
  ["Osric, pode me emprestar a tenaz?", "Osric, me empresta a tenaz."],
  ["Bertrande, o senhor me vende um prego de ferro?", "Bertrande, me vende um prego de ferro."],
  ["Ianto, você me dá a sua pederneira?", "Ianto, me dá a pederneira."],
];
for (const [p, a] of PARES_DE_FORMA) {
  const lp = ouve(p), la = ouve(a);
  t(`«${p}» lê o mesmo que «${a}» (família, tipo, quem, coisa)`, lp.familia === la.familia && lp.subtipo === la.subtipo && quemLeu(lp) === quemLeu(la) && sem(lp.coisa) === sem(la.coisa),
    { pergunta: [lp.familia, lp.subtipo, quemLeu(lp), lp.coisa], afirmacao: [la.familia, la.subtipo, quemLeu(la), la.coisa] });
}
t("a tabela do pedido ao ouvinte existe e é da gramática (sujeito, «senhor», licença)", Array.isArray(O_OUVIDO.pedidoAoOuvinte.sujeito) && O_OUVIDO.pedidoAoOuvinte.sujeito.includes("voce") && O_OUVIDO.pedidoAoOuvinte.licenca.includes("deixa") && O_OUVIDO.pedidoAoOuvinte.senhor.includes("senhor"));
t("o partitivo não é coisa: «dos», «das» em naoECoisa", O_OUVIDO.naoECoisa.includes("dos") && O_OUVIDO.naoECoisa.includes("das"));

/* ---------------- §2 a porta responde pela ficha de quem tem ---------------- */
sec("§2 quem responde é a ficha de quem tem, pela porta que já existe");
{
  const r1 = porta("Ianto, você me dá a sua pederneira?");
  t("quem anda com o herói e TEM: dá (a troca aplicada, com a linha)", r1.troca && r1.caminho === "aplicado" && /Pederneira/.test((r1.veredito && r1.veredito.linha) || ""), { caminho: r1.caminho, linha: r1.veredito && r1.veredito.linha });
  const r2 = porta("Ianto, você me dá uma corda?");
  t("quem anda com o herói e NÃO tem: a recusa pela posse (nada muda de mão)", r2.troca && r2.caminho === "nao" && r2.veredito && r2.veredito.estado === "negada", { caminho: r2.caminho, v: r2.veredito });
  const r3 = porta("Osric, você me dá um avental?");
  t("o figurante: o pedido vai ao dado da troca (deGraca), e não à conversa", r3.troca && r3.caminho === "dado" && r3.intencao && r3.intencao.tipo === "deGraca", { caminho: r3.caminho, intencao: r3.intencao });
  const r4 = porta("Osric, você poderia me emprestar a tenaz um minuto?");
  t("o empréstimo pedido a quem está: troca, pelo caminho do dado sem caminho de hoje (adiado)", r4.troca && r4.caminho === "dado" && r4.adiado === true, { caminho: r4.caminho, adiado: r4.adiado });
  const r5 = porta("Bertrande, você me vende um martelo de bigorna?");
  t("o que se vende aqui, pedido em pergunta: o cartão da venda (o preço antes do clique)", r5.troca && r5.caminho === "cartao", { caminho: r5.caminho, linha: r5.veredito && r5.veredito.linha });
  const r6 = porta("Bertrande, você me vende uma sela?");
  t("o que ela não vende: a recusa da venda", r6.troca && r6.caminho === "nao", { caminho: r6.caminho });
  for (const f of ["Osric, você me dá um avental?", "Ianto, você me dá uma corda?", "Bertrande, poderia me vender um prego de ferro?"]) {
    const r = porta(f);
    t(`a porta nunca deixa «${f}» sem resposta de troca`, r.troca && !!r.caminho, { caminho: r.caminho });
  }
}

/* ---------------- §3 a troca cala o oráculo ---------------- */
sec("§3 o oráculo não responde por quem está em cena sobre uma coisa dele");
{
  for (const f of ["Osric, me empresta a tenaz só um instante?", "Bertrande, vende um prego de ferro pra mim?", "Osric, você me dá um avental?"]) {
    const r = porta(f);
    t(`«${f}»: a troca lida cala o oráculo`, aTrocaCalaOOraculo({ ...r, frase: f }, f) === true, { troca: r.troca, familia: r.leitura && r.leitura.familia });
  }
  const fM = "Vai nevar antes da meia-noite?";
  const rM = porta(fM);
  t("PAR: a pergunta ao mundo, sem dono em cena, continua com o oráculo", aTrocaCalaOOraculo(rM ? { ...rM, frase: fM } : null, fM) === false, rM && rM.leitura);
  const rT = porta("Osric, você me dá um avental?");
  t("PAR: a leitura de OUTRA frase não cala o oráculo desta", aTrocaCalaOOraculo({ ...rT, frase: "Osric, você me dá um avental?" }, "Vai nevar antes da meia-noite?") === false);
  t("lixo e null não estouram", aTrocaCalaOOraculo(null, "x") === false && aTrocaCalaOOraculo({ frase: "x" }, null) === false && aTrocaCalaOOraculo("x", "x") === false);
}

/* ---------------- §4 o nome da ficha, nunca o papel da frase-modelo ---------------- */
sec("§4 o envelope chama a pessoa pelo que a ficha diz dela");
{
  t("«guardar» não diz «guarda» (palavra inteira)", aFraseDiz("Odo, deixa eu guardar isto aqui?", "o guarda") === false);
  t("PAR: «falo com o guarda» diz «guarda»", aFraseDiz("Falo com o guarda do portão", "o guarda") === true);
  t("o nome inteiro, em sequência («Ivo Sal-Grosso»)", aFraseDiz("Peço ao Ivo Sal-Grosso que espere", "Ivo Sal-Grosso") === true && aFraseDiz("Peço ao Ivo que espere", "Ivo Sal-Grosso") === false);
  t("acento e caixa não separam", aFraseDiz("FALO COM A GUARDIÃ", "a guardiã") === true && aFraseDiz("falo com a guardia", "a guardiã") === true);
  t("lixo não estoura", aFraseDiz(null, "x") === false && aFraseDiz("x", null) === false && aFraseDiz("", "") === false);
  /* o veredito social da frase-modelo, com o papel que o jogador nunca disse */
  const v = { tipo: "teste", id: "convencer", pericia: "persuasao", dc: 10, quem: "o guarda", pessoa: null, social: { cede: "um favor pequeno: o que pediu", nunca: "nada além disso", custoEmMoedas: 0 } };
  const frase = "Ianto, você deixa eu guardar a tua faca?";
  const q = oQueAconteceSemDado(v, { porque: "dispostoCede", alvo: "Ianto Vau-Raso" }, { frase });
  t("o sim sem dado nomeia quem a régua achou na cena, e não o «guarda» da frase-modelo", q.efeito === "social" && q.quem === "Ianto Vau-Raso" && q.envelope.includes("Falei com Ianto Vau-Raso") && !q.envelope.includes("Falei com o guarda"), { quem: q.quem, envelope: String(q.envelope).slice(0, 90) });
  const q2 = oQueAconteceSemDado(v, { porque: "dispostoCede" }, { frase });
  t("sem pessoa, sem alvo e com o papel que a frase não diz: não há com quem a conversa fechou", q2.efeito === "nenhum", q2);
  const q3 = oQueAconteceSemDado(v, { porque: "dispostoCede" }, { frase: "Peço ao guarda que me deixe passar" });
  t("PAR: o papel que a frase DIZ continua a nomear a conversa", q3.efeito === "social" && q3.quem === "o guarda", { efeito: q3.efeito, quem: q3.quem });
  /* a régua: o alvo da conversa sai da cena, e o papel da frase-modelo só fica se a frase o diz */
  const fR = "Ianto, você deixa eu guardar isto no teu alforje?";
  const m = valeRolagem(lerAcao(fR, {}), { pessoas: [{ nome: "Ianto Vau-Raso", papel: "andarilho", estados: ["do_grupo"] }] }, { frase: fR, leitura: {} });
  t("a régua não toma «guardar» por «guarda»: o alvo é quem está na cena", !m.alvo || m.alvo === "Ianto Vau-Raso", { alvo: m.alvo, porque: m.porque });
}

/* ---------------- §5 a negativa da posse tira o «aceita» ---------------- */
sec("§5 a negativa da posse e o sim da conversa não chegam juntos");
{
  const m = Object.freeze({ cena: true, rola: false, porque: "dispostoCede", alvo: "Osric", veredito: { tipo: "teste", id: "convencer" } });
  for (const motivo of ["naoTem", "caro"]) {
    const v = { tipo: "deGraca", estado: "negada", motivo, fato: "Pedi uma coisa, e não veio: nada mudou de mão." };
    const m2 = oMomentoDaTrocaNegada(m, v);
    t(`a troca negada por «${motivo}» vira a negativa no momento (sem o sim da conversa, sem alvo)`, m2 !== m && m2.veredito.negado === true && m2.porque === A_TROCA_NEGADA_NO_MOMENTO.porque && !m2.alvo, m2);
    const q = oQueAconteceSemDado(m2.veredito, m2, { frase: "Osric, você me dá um avental?" });
    t(`…e o sem-dado não dá envelope social com «${motivo}»`, q.efeito === "nenhum", q);
  }
  t("PAR: «deixa provar ali mesmo» não é negativa da posse (o momento fica)", oMomentoDaTrocaNegada(m, { tipo: "deGraca", estado: "negada", motivo: "ali", fato: "x" }) === m);
  t("PAR: a troca aplicada não mexe no momento", oMomentoDaTrocaNegada(m, { tipo: "deGraca", estado: "aplicada", fato: "x" }) === m);
  t("as negativas da posse moram na tabela", ["naoTem", "caro"].every((x) => A_TROCA_NEGADA_NO_MOMENTO.motivos.includes(x)));
}

/* ---------------- §6 os pares ---------------- */
sec("§6 os pares: o que não pede coisa a alguém não é troca");
const NAO_TROCA = [
  "Bertrande, você tem martelo de bigorna?",
  "Bertrande, você vende pregos?",
  "Bertrande, quanto custa o martelo de bigorna?",
  "Osric, você me ajuda a erguer a bigorna?",
  "Osric, me deixa entrar na forja?",
  "Bertrande, você me conta quem encomendou a espada?",
  "Osric, você pode me mostrar o caminho do rio?",
  "Vai nevar antes da meia-noite?",
  "Tento convencer a Bertrande a me deixar dormir na oficina",
  "Você acha que o Ianto está cansado?",
];
for (const f of NAO_TROCA) {
  const l = ouve(f);
  t(`«${f}» não é troca`, l.familia !== "trocar", { familia: l.familia, subtipo: l.subtipo });
  const r = porta(f);
  t(`…e a porta não abre troca`, !r.troca, { caminho: r.caminho });
}
{
  const r = porta("Compro um martelo de bigorna");
  t("PAR: comprar com preço continua venda (o cartão)", r.troca && r.caminho === "cartao", { caminho: r.caminho });
}

/* ---------------- §7 a fiação ---------------- */
sec("§7 a fiação: o App lê a porta para calar o oráculo");
{
  const app = fs.readFileSync(path.join("..", "src", "App.jsx"), "utf8");
  t("o sinal da pergunta ao mundo consulta aTrocaCalaOOraculo com o ouvido do turno", /ehPerguntaAoMundo: ler\(\(\) => ehPerguntaAoMundo\([^\n]*aTrocaCalaOOraculo\(ouvidoDoTurnoRef\.current, acao\)/.test(app));
  t("o import vem da porta única", /import \{[^}]*aTrocaCalaOOraculo[^}]*\} from "\.\/motor\/uma-porta-so\.js"/.test(app));
}

console.log(`\n${ok} ok, ${xx} XX`);
process.exit(xx ? 1 : 0);
