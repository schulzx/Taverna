/* ============================================================
   A VEZ DO ATOR RESPONDE A QUEM O JOGADOR FALA (22/12/2026)
   Pacote AV do lote da 21.ª, a 35.ª sessão (P1-22) — testes/teste-a-vez-do-ator-com-quem-fala.mjs

   A 35.ª, nas duas campanhas: falar com o companheiro dava «[a vez] porque: falouComOutro», e em 20 turnos de duas
   sessões o ator só teve a vez quando o jogador não falou com ninguém. A conta de «com quem o jogador falou» morava
   no App: comparava o id do ouvido letra a letra (e o ouvido o traz em caixa baixa) e procurava por nome só o `quem` (e o
   ouvido põe o companheiro em `companheiro`, com `quem` nulo) — medido nos dois saves da sessão. O sistema que fica (a-vez-do-ator.js#comQuemFala):
   §1 a pessoa com quem se falou é achada pelo id (na caixa que vier), UMA vez, esteja no grupo, na cena ou nas duas listas;
   §2 o nome inteiro (o `quem`, ou o `companheiro`) quando o ouvido não traz id, e só se é de um id só;
   §3 os pares que continuam «?»: homônimos de verdade, o nomeado que não está, e ninguém nomeado é «»;
   §4 pela vez inteira (aVezDoAtor): falar com o companheiro deixa-lhe a vez; falar com quem não está não a dá a ninguém;
   §5 a fiação (o App chama a função, e não refaz a conta).
   Nenhuma frase, nome ou lugar da sessão aqui.
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { comQuemFala, aVezDoAtor, aPresencaDosAtores } from "../src/a-vez-do-ator.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);

/* ---------- as pessoas (nenhuma é da sessão) ---------- */
const MIR = "npc|Mirela Sal-Grosso", TOB = "npc|Tobias Fenda", RUA = "Vila|gente|Ruan Telha", ODA = "Vila|gente|Odalia Junco";
const ODA2 = "Porto|gente|Odalia Junco", ESTR = "Vila|gente|Bernal Cardo";
const mir = { id: MIR, nome: "Mirela Sal-Grosso" }, tob = { id: TOB, nome: "Tobias Fenda" }, rua = { id: RUA, nome: "Ruan Telha" };
const oda = { id: ODA, nome: "Odalia Junco" }, oda2 = { id: ODA2, nome: "Odalia Junco" }, estr = { id: ESTR, nome: "Bernal Cardo" };

sec("§1 pelo id, uma vez, esteja onde estiver");
const CASOS = [
  /* [nome, leitura, presença, esperado] */
  ["o companheiro só no grupo, pelo id", { quemId: MIR, quem: null, companheiro: "Mirela Sal-Grosso" }, { aqui: [rua], grupo: [mir] }, MIR],
  ["o companheiro só no grupo, sem id (o ouvido separa-o em `companheiro`)", { quem: null, companheiro: "Mirela Sal-Grosso" }, { aqui: [rua], grupo: [mir] }, MIR],
  ["o companheiro nas duas listas, pelo id", { quemId: MIR, quem: "Mirela Sal-Grosso" }, { aqui: [mir, rua], grupo: [mir] }, MIR],
  ["o companheiro nas duas listas, sem id, por `quem`", { quem: "Mirela Sal-Grosso" }, { aqui: [mir, rua], grupo: [mir] }, MIR],
  ["o companheiro nas duas listas, sem id, por `companheiro`", { quem: null, companheiro: "Mirela Sal-Grosso" }, { aqui: [mir, rua], grupo: [mir] }, MIR],
  ["o companheiro só na cena (a tela o pôs), sem id", { quem: "Mirela Sal-Grosso" }, { aqui: [mir], grupo: [] }, MIR],
  ["dois companheiros, fala-se com o segundo", { quem: null, companheiro: "Tobias Fenda" }, { aqui: [mir, tob], grupo: [mir, tob] }, TOB],
  ["a pessoa da quest na cena, pelo id", { quemId: RUA, quem: "Ruan Telha" }, { aqui: [rua, estr], grupo: [mir] }, RUA],
  ["a pessoa da quest na cena, sem id", { quem: "Ruan Telha" }, { aqui: [rua, estr], grupo: [mir] }, RUA],
  ["o estranho presente também é achado (a vez decide depois se ele pode)", { quem: "Bernal Cardo" }, { aqui: [rua, estr], grupo: [mir] }, ESTR],
  ["o nome com acento e caixa diferentes é o mesmo nome", { quem: "mirela sal-grosso" }, { aqui: [], grupo: [mir] }, MIR],
  ["o id do ouvido que não está, com o nome de quem está: vale o nome", { quemId: "npc|outro", quem: "Ruan Telha" }, { aqui: [rua], grupo: [] }, RUA],
  /* a causa medida nos saves da 35.ª: o ouvido traz o id do companheiro na caixa da cena dele, e o nome em `companheiro` */
  ["o id do ouvido em caixa baixa é o mesmo id (o companheiro nas duas listas)", { quemId: "npc|mirela sal-grosso", quem: null, companheiro: "Mirela Sal-Grosso" }, { aqui: [mir, rua], grupo: [mir] }, MIR],
  ["o id em caixa baixa sem nome nenhum", { quemId: "vila|gente|ruan telha" }, { aqui: [rua], grupo: [mir] }, RUA],
  ["um homônimo noutro lugar não atrapalha quem está (o id é de quem está)", { quemId: ODA, quem: "Odalia Junco" }, { aqui: [oda], grupo: [] }, ODA],
];
for (const [nome, l, p, esp] of CASOS) { const r = comQuemFala(l, p); t(`${nome} → ${esp}`, r === esp, r); }

sec("§3 os pares que continuam fora");
const FORA = [
  ["ninguém nomeado", { quem: null, companheiro: null }, { aqui: [rua], grupo: [mir] }, ""],
  ["sem leitura", null, { aqui: [rua], grupo: [mir] }, ""],
  ["nomeado e ausente (o nome não está na cena nem no grupo)", { quem: "Tobias Fenda" }, { aqui: [rua], grupo: [mir] }, "?"],
  ["o id de quem não está, e o nome também não", { quemId: TOB, quem: "Tobias Fenda" }, { aqui: [rua], grupo: [mir] }, "?"],
  ["homônimos de verdade (dois ids, o mesmo nome), sem id", { quem: "Odalia Junco" }, { aqui: [oda, oda2], grupo: [] }, "?"],
  ["homônimos de verdade, um na cena e outro no grupo, sem id", { quem: "Odalia Junco" }, { aqui: [oda], grupo: [oda2] }, "?"],
  ["homônimos de verdade, com o id de um deles: é esse", { quemId: ODA2, quem: "Odalia Junco" }, { aqui: [oda], grupo: [oda2] }, ODA2],
  ["o pedaço do nome não é o nome (o ouvido dá o nome inteiro)", { quem: "Mirela" }, { aqui: [], grupo: [mir] }, "?"],
  ["presença vazia, alguém nomeado", { quem: "Ruan Telha" }, { aqui: [], grupo: [] }, "?"],
  ["presença lixo, alguém nomeado", { quem: "Ruan Telha" }, "x", "?"],
  ["o herói não é com quem se fala", { quemId: "heroi", quem: "Eu" }, { aqui: [{ id: "heroi", nome: "Eu" }], grupo: [] }, "?"],
];
for (const [nome, l, p, esp] of FORA) { const r = comQuemFala(l, p); t(`${nome} → ${JSON.stringify(esp)}`, r === esp, r); }

sec("§4 pela vez inteira: falar com o companheiro deixa-lhe a vez");
{
  const PRES = { aqui: [mir, rua, estr], grupo: [mir] };
  const FICHAS = { [MIR]: { nome: "Mirela Sal-Grosso", vinculo: 60 }, [RUA]: { nome: "Ruan Telha" }, [ESTR]: { nome: "Bernal Cardo" } };
  const base = { presenca: PRES, doPasso: [{ nome: "Ruan Telha", de: "pista" }], fichas: FICHAS, ficha: { nome: "Heroína", moedas: 4, inventario: [{ nome: "Corda" }], equipados: {}, grupo: [{ nome: "Mirela Sal-Grosso", vinculo: 60 }] }, posse: { semente: "m", dia: 2, pessoas: {} }, posses: null, dia: 2 };
  const corre = (leitura, n = 40, semente = "s-av") => {
    let atores = null; const out = [];
    for (let k = 1; k <= n; k++) {
      const r = aVezDoAtor({ ...base, atores, semente, sinais: { numero: k, familia: "falar", falouCom: comQuemFala(leitura, PRES) } });
      atores = r.atores; out.push(r);
    }
    return out;
  };
  const comp = corre({ quem: "Mirela Sal-Grosso", companheiro: null });
  t("o companheiro nas duas listas, sem id: nunca «falouComOutro»", comp.every((r) => r.porque !== "falouComOutro"), comp.map((r) => r.porque));
  t("… e é ele quem tem a vez, quando alguém tem", comp.some((r) => r.quem === MIR) && comp.every((r) => !r.quem || r.quem === MIR));
  const comp2 = corre({ quem: null, companheiro: "Mirela Sal-Grosso" });
  t("o mesmo com o companheiro lido em `companheiro`", comp2.every((r) => r.porque !== "falouComOutro") && comp2.some((r) => r.quem === MIR));
  const quest = corre({ quem: "Ruan Telha" });
  t("falar com a pessoa da quest: só ela pode ter a vez", quest.every((r) => !r.quem || r.quem === RUA) && quest.some((r) => r.quem === RUA));
  const aus = corre({ quem: "Tobias Fenda" });
  t("falar com quem não está: ninguém toma a palavra (falouComOutro)", aus.every((r) => !r.quem) && aus.some((r) => r.porque === "falouComOutro"));
  const estranho = corre({ quem: "Bernal Cardo" });
  t("falar com o estranho sem papel: ninguém toma a palavra que era dele", estranho.every((r) => !r.quem));
  const ninguem = corre({ quem: null, companheiro: null });
  t("ninguém nomeado: quem pode continua a poder (nenhum falouComOutro)", ninguem.every((r) => r.porque !== "falouComOutro") && ninguem.some((r) => r.quem));
  t("determinismo: a mesma semente, a mesma sessão", JSON.stringify(corre({ quem: "Mirela Sal-Grosso" }, 20).map((r) => [r.quem, r.porque])) === JSON.stringify(corre({ quem: "Mirela Sal-Grosso" }, 20).map((r) => [r.quem, r.porque])));
}

sec("§4b o herói do outro humano não é ator (SA-F, a sala a dois)");
{
  const PRES = { aqui: [tob, mir, estr], grupo: [tob, mir] };
  const FICHAS = { [MIR]: { nome: "Mirela Sal-Grosso", vinculo: 60 }, [TOB]: { nome: "Tobias Fenda", vinculo: 60 }, [ESTR]: { nome: "Bernal Cardo" } };
  const grupoDe = (humano) => [{ nome: "Tobias Fenda", vinculo: 60, ...(humano ? { deJogador: true, dono: "ptob" } : {}) }, { nome: "Mirela Sal-Grosso", vinculo: 60 }];
  const corre = (humano, leitura, semente) => {
    const grupo = grupoDe(humano); let atores = null; const out = [];
    for (let k = 1; k <= 40; k++) {
      const r = aVezDoAtor({ presenca: aPresencaDosAtores(PRES, grupo), doPasso: [], fichas: FICHAS, ficha: { nome: "Heroína", moedas: 4, inventario: [{ nome: "Corda" }], equipados: {}, grupo }, posse: { semente: "m", dia: 2, pessoas: {} }, posses: null, dia: 2, atores, semente, sinais: { numero: k, familia: "falar", falouCom: comQuemFala(leitura, PRES) } });
      atores = r.atores; out.push(r);
    }
    return out;
  };
  const sem = ["s1", "s2", "s3"].flatMap((x) => corre(false, null, x)), com = ["s1", "s2", "s3"].flatMap((x) => corre(true, null, x));
  t("sem a marca, o Tobias tem a vez alguma vez; com ela, nunca — e a Mirela continua a tê-la", sem.some((r) => r.quem === TOB) && com.every((r) => r.quem !== TOB) && com.some((r) => r.quem === MIR), { sem: sem.filter((r) => r.quem === TOB).length, com: com.filter((r) => r.quem === TOB).length });
  t("falar com o herói do outro humano: ninguém toma a palavra dele", corre(true, { quem: "Tobias Fenda" }, "s1").every((r) => !r.quem));
  t("sem herói humano, a presença é a mesma que veio", aPresencaDosAtores(PRES, grupoDe(false)) === PRES && aPresencaDosAtores(null, grupoDe(true)) === null);
  const P = aPresencaDosAtores(PRES, grupoDe(true));
  t("com ele, sai das duas listas, e a presença de entrada não muda", P.aqui.length === 2 && P.grupo.length === 1 && PRES.aqui.length === 3 && PRES.grupo.length === 2);
}

sec("§5 a fiação");
{
  const APP = fs.readFileSync(path.join(AQUI, "../src/App.jsx"), "utf8");
  const i = APP.indexOf("const quemV = ");
  const trecho = i >= 0 ? APP.slice(i, i + 200) : "";
  t("o App acha com quem o jogador falou por comQuemFala (a conta mora no módulo)", /const quemV = comQuemFala\(lV, \{ aqui: PV\.aqui \|\| \[\], grupo: PV\.grupo \|\| \[\] \}\)/.test(trecho), trecho.slice(0, 120));
  t("a escolha do ator recebe a presença sem o herói do outro humano (SA-F)", /presenca: aPresencaDosAtores\(\{ aqui: PV\.aqui \|\| \[\], grupo: PV\.grupo \|\| \[\] \}, pV\.grupo\)/.test(APP));
  t("o App não refaz a conta por nome (pNomeV saiu)", !/pNomeV/.test(APP));
  t("o App importa comQuemFala de a-vez-do-ator.js", /import \{[^}]*\bcomQuemFala\b[^}]*\} from "\.\/a-vez-do-ator\.js"/.test(APP));
}

console.log(`\n${ok} ok, ${xx} falhas`);
process.exit(xx ? 1 : 0);
