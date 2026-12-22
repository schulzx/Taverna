/* ============================================================
   O PEDIDO COM RODEIO (22/12/2026)
   Pacote AV do lote da 21.ª, a 35.ª sessão (o resto do P1-20) — testes/teste-o-pedido-com-rodeio.mjs

   A 35.ª: o pedido ao companheiro, sem rodeio, era lido como pedido e respondido pela ficha; o MESMO pedido com um
   trecho entre o nome e o pedido (entre vírgulas) era lido pela família do trecho (`agir`, `convencer` pela
   condicional) e a prosa ficava no ar. A causa: o ouvido tomava o primeiro trecho depois do vocativo como a oração
   principal. O sistema que fica (o-ouvido.js, O_OUVIDO.inciso): o trecho logo depois do vocativo, entre vírgulas, que
   não é oração com sujeito e verbo seus (abre por condicional, ou não tem sujeito dito nem verbo fora do gerúndio e do
   infinitivo) cai quando o que vem depois é o pedido ao ouvinte. Pela estrutura: nenhuma expressão de rodeio em tabela.
   §1 o pedido com rodeio lê o mesmo que o pedido sem ele (família, tipo, quem, coisa);
   §2 os pares: a oração de verdade entre as vírgulas fica principal; o que vem depois e não é pedido não muda;
      o rodeio sem vírgulas não é inciso; a pergunta que não pede coisa continua conversa;
   §3 a tabela é da gramática, e não de caso.
   Nenhuma frase, nome ou lugar da sessão aqui.
   ============================================================ */
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ---------- a cena (nenhuma é a da sessão) ---------- */
const CURTUME = {
  lugar: { nome: "O Curtume da Ponte", tipo: "oficina" },
  pessoas: [{ nome: "Hildeberta Couro-Fino", papel: "curtidora" }, { nome: "Tancredo", papel: "aprendiz" }],
  grupo: [{ nome: "Wendel Pau-Ferro", inventario: ["Pedra de Amolar", "Cantil de Couro"] }],
  bancas: [{ nome: "Hildeberta Couro-Fino", estoque: [{ nome: "Tira de Couro", preco: 2 }, { nome: "Bolsa de Cinto", preco: 9 }] }],
  ficha: { moedas: 25, inventario: ["Faca de Esfolar"] },
};
const ouve = (f) => oOuvido(f, aCenaDoOuvido({ ...CURTUME, foco: null }));
const quemLeu = (l) => (l && (l.quem || l.companheiro)) || "";
const assina = (l) => [l.familia, l.subtipo, quemLeu(l), sem(l.coisa)];

sec("§1 o rodeio entre o nome e o pedido não muda o que a frase pede");
/* [com rodeio, sem rodeio] — o gerúndio, o tratamento, a condicional de cortesia, o advérbio, dois incisos seguidos */
const PARES = [
  ["Wendel, olhando bem, você me devolve a pedra de amolar?", "Wendel, você me devolve a pedra de amolar?"],
  ["Wendel, sendo franco, me passa o cantil de couro?", "Wendel, me passa o cantil de couro?"],
  ["Wendel, se puder, você me dá o cantil de couro?", "Wendel, você me dá o cantil de couro?"],
  ["Wendel, caso dê, me deixa ficar com a pedra de amolar?", "Wendel, me deixa ficar com a pedra de amolar?"],
  ["Wendel, meu amigo, você me empresta o cantil de couro?", "Wendel, você me empresta o cantil de couro?"],
  ["Tancredo, por gentileza, você me empresta uma tira de couro?", "Tancredo, você me empresta uma tira de couro?"],
  ["Tancredo, rapaz, me dá um retalho de couro.", "Tancredo, me dá um retalho de couro."],
  ["Tancredo, de novo, você me passa a faca de raspar?", "Tancredo, você me passa a faca de raspar?"],
  ["Tancredo, só um minuto, você pode me emprestar a faca de raspar?", "Tancredo, você pode me emprestar a faca de raspar?"],
  ["Hildeberta, minha senhora, poderia me vender uma bolsa de cinto?", "Hildeberta, poderia me vender uma bolsa de cinto?"],
  ["Hildeberta, sem querer incomodar, a senhora me vende uma tira de couro?", "Hildeberta, a senhora me vende uma tira de couro?"],
  ["Hildeberta, por favor, vende uma bolsa de cinto pra mim?", "Hildeberta, vende uma bolsa de cinto pra mim?"],
  ["Hildeberta, se não for pedir muito, você me dá uma tira de couro?", "Hildeberta, você me dá uma tira de couro?"],
  ["Wendel, meu velho, falando sério, você me devolve a pedra de amolar?", "Wendel, você me devolve a pedra de amolar?"],
  ["Tancredo, olha, com todo o respeito, você me deixa levar essa tira de couro?", "Tancredo, você me deixa levar essa tira de couro?"],
  ["Wendel, lembrando agora, você me devolve o cantil de couro?", "Wendel, você me devolve o cantil de couro?"],
];
for (const [com, semR] of PARES) {
  const a = ouve(com), b = ouve(semR);
  t(`«${com}» lê o mesmo que «${semR}» (${assina(b).join(", ")})`, b.familia === "trocar" && JSON.stringify(assina(a)) === JSON.stringify(assina(b)), { com: assina(a), sem: assina(b) });
}

sec("§2 os pares: o que não é inciso, ou não é pedido, fica como estava");
/* [frase, a família que NÃO pode ser lida, ou a que tem de ser] */
const NAO = [
  /* a oração de verdade entre as vírgulas (sujeito dito, ou verbo conjugado): ela continua a principal */
  ["Wendel, eu vou embora, você fica com a pedra de amolar.", (l) => l.familia !== "trocar"],
  ["Wendel, eu vou embora, você me dá a pedra de amolar?", (l) => l.familia !== "trocar"],
  ["Tancredo, ela mentiu, você me dá um retalho de couro?", (l) => l.familia !== "trocar"],
  ["Hildeberta, compro uma tira de couro, você me empresta a faca de raspar?", (l) => l.familia === "trocar" && l.subtipo === "comprar" && sem(l.coisa).startsWith("tira")],
  /* o que vem depois do rodeio não é pedido de coisa: a leitura é a de sempre */
  ["Hildeberta, por favor, quanto custa a bolsa de cinto?", (l) => l.familia === "falar"],
  ["Tancredo, por favor, você me conta o que viu na ponte?", (l) => l.familia !== "trocar"],
  ["Tancredo, olhando bem, você tem uma tira de couro?", (l) => l.familia !== "trocar"],
  ["Wendel, sendo franco, vou embora.", (l) => l.familia !== "trocar"],
  ["Tancredo, olhando bem, eu ataco você.", (l) => l.familia !== "trocar"],
  /* a condicional que é a ação, e não cortesia: o que vem depois não é pedido ao ouvinte */
  ["Tancredo, se você me der o retalho, eu pago.", (l) => l.condicional === true && l.familia !== "trocar"],
  /* o rodeio sem as vírgulas não é trecho entre vírgulas: não se adivinha */
  ["Wendel olhando bem você me devolve a pedra de amolar?", (l) => l.familia !== "trocar"],
];
for (const [f, ok0] of NAO) { const l = ouve(f); t(`«${f}» → ${l.familia}${l.subtipo ? " (" + l.subtipo + ")" : ""}`, ok0(l), assina(l)); }

sec("§3 a tabela é da gramática, e não de caso");
t("O_OUVIDO.inciso existe: o sujeito dito e o gerúndio", Array.isArray(O_OUVIDO.inciso.sujeito) && O_OUVIDO.inciso.sujeito.includes("eu") && O_OUVIDO.inciso.gerundio instanceof RegExp && O_OUVIDO.inciso.gerundio.test("olhando") && !O_OUVIDO.inciso.gerundio.test("olho"));
t("nenhuma expressão de rodeio mora na tabela (só pronome e terminação)", Object.keys(O_OUVIDO.inciso).sort().join(",") === "gerundio,sujeito" && O_OUVIDO.inciso.sujeito.every((w) => !/\s/.test(w)));

console.log(`\n${ok} ok, ${xx} falhas`);
process.exit(xx ? 1 : 0);
