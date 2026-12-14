/* ============================================================
   O NOME AO NARRADOR (14/12/2026, Pacote AP, etapa 2, a 32.ª sessão) — testes/teste-o-nome-ao-narrador.mjs

   A 32.ª: «Kolvar Cinza-Antiga, a Chave Viva» é uma pessoa (nome + epíteto), e em quatro prosas o Narrador
   escreveu dois seres — Kolvar e um bicho chamado Chave Viva. O nome chegava em listas separadas por vírgula
   («aqui estão só: Gareth (comigo), Kolvar Cinza-Antiga, a Chave Viva (guarda este andar), quem atende…») e nas
   linhas da luta. Aqui se prova, com os nomes que o gerador faz (guardiões de andar e chefes do mundo, de
   sementes que nenhuma sessão jogou — Kolvar não entra):
     1. todo nome gerado com vírgula tem epíteto, e escrito ao Narrador é uma entrada só; com o papel, do mesmo
        tamanho; sem, um caractere a mais;
     2. numa lista separada por vírgula, cada pessoa vira um item só, o papel continua lá, o nome sem epíteto e o
        texto em volta ficam como estavam, a reescrita é idempotente e não morde nome que só contém outro;
     3. a linha de um turno existe quando há alguém de epíteto na cena ou na luta, e não existe quando não há;
     4. a pauta continua dentro do TETO_DA_PAUTA, e a conferência da pauta (que lê o nome inteiro) acha a pessoa.
   ============================================================ */
import { O_NOME_AO_NARRADOR, oEpitetoDe, oNomeAoNarrador, nomesComEpiteto, comOsNomesAoNarrador, aLinhaDoNomeUnico } from "../src/o-nome-ao-narrador.js";
import { guardiaoDoAndar } from "../src/lei-da-forma.js";
import { chefesDoMundo } from "../src/mundo-base.js";
import { aPautaDoTurno } from "../src/motor/pauta-do-turno.js";
import { textoDaPauta, TETO_DA_PAUTA } from "../src/pauta.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const G = "Fantasia medieval";

/* os nomes do gerador: guardiões de cinco andares em quatro sementes, chefes de dois mundos em quatro */
const torre = { molde: "torre", cidades: [1, 2, 3, 4, 5].map((i) => ({ nome: `Andar ${i} — da Prova`, porte: "vila", z: i })), rotas: [] };
const aberto = { cidades: [{ nome: "Vau Largo", porte: "cidade", z: 1 }, { nome: "Pedra Fria", porte: "vila", z: 2 }], rotas: [] };
const GUARDIOES = [], CHEFES = [];
for (const s of ["ap-nome|1", "ap-nome|2", "ap-nome|3", "ap-nome|4"]) {
  for (const c of torre.cidades) { const g = guardiaoDoAndar(s, torre, G, c.nome); if (g) GUARDIOES.push(g.nome); }
  for (const c of chefesDoMundo(s, aberto, G)) CHEFES.push(c.nome);
}
const COM_VIRGULA = [...new Set([...GUARDIOES, ...CHEFES].filter((n) => n.includes(", ")))];
const SEM_VIRGULA = [...new Set(CHEFES.filter((n) => !n.includes(", ")))];
console.log(`      ${GUARDIOES.length} guardiões e ${CHEFES.length} chefes; ${COM_VIRGULA.length} nomes com vírgula, ${SEM_VIRGULA.length} sem`);

sec("1. Todo nome gerado com vírgula tem epíteto, e ao Narrador é uma entrada só");
t("o gerador faz nomes com vírgula (guardiões e chefes), e muitos", COM_VIRGULA.length >= 15 && GUARDIOES.some((n) => n.includes(", ")) && CHEFES.some((n) => n.includes(", ")), COM_VIRGULA.length);
t("todo nome com vírgula tem epíteto (base e epíteto não vazios)", COM_VIRGULA.every((n) => { const e = oEpitetoDe(n); return e && e.base && e.epiteto && `${e.base}, ${e.epiteto}` === n; }), COM_VIRGULA.filter((n) => !oEpitetoDe(n)).join(" | "));
t("nome sem vírgula não tem epíteto (nem os «Troll a Corda Comprida»)", SEM_VIRGULA.every((n) => oEpitetoDe(n) === null) && oEpitetoDe("Gareth") === null);
t("ao Narrador, sem vírgula: «Base (epíteto)» e «Base (epíteto; papel)»", COM_VIRGULA.every((n) => { const e = oEpitetoDe(n); return oNomeAoNarrador(n) === `${e.base} (${e.epiteto})` && oNomeAoNarrador(n, "guarda este andar") === `${e.base} (${e.epiteto}; guarda este andar)` && !oNomeAoNarrador(n, "x").includes(", "); }));
t("com o papel, o mesmo tamanho; sem, um caractere a mais", COM_VIRGULA.every((n) => oNomeAoNarrador(n, "comigo").length === `${n} (comigo)`.length && oNomeAoNarrador(n).length === n.length + 1));
t("o nome sem epíteto fica como é (com o papel no parêntese de sempre)", oNomeAoNarrador("Gareth Cinza", "comigo") === "Gareth Cinza (comigo)" && oNomeAoNarrador("Gareth Cinza") === "Gareth Cinza");
t("lixo não estoura", [null, undefined, 42, {}, "", " , ", "a, b"].every((x) => typeof oNomeAoNarrador(x) === "string") && oEpitetoDe("a, b") === null && nomesComEpiteto(null).length === 0);
t("nomesComEpiteto: sem repetir, o mais longo primeiro, aceita { nome }", (() => { const ns = nomesComEpiteto([COM_VIRGULA[0], { nome: COM_VIRGULA[0] }, COM_VIRGULA[1], "Gareth"]); return ns.length === 2 && ns[0].length >= ns[1].length; })());

sec("2. Numa lista separada por vírgula, cada pessoa é um item só");
/* os itens de uma lista: vírgula fora de parêntese */
const itens = (s) => { const out = []; let d = 0, cur = ""; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && d === 0) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
const AMOSTRA = COM_VIRGULA.slice(0, 12);
for (let i = 0; i + 1 < AMOSTRA.length; i += 2) {
  const a = AMOSTRA[i], b = AMOSTRA[i + 1];
  const lista = `Gareth Cinza (comigo), ${a} (guarda este andar), ${b}, quem atende`;
  const linha = `aqui estão só: ${lista}; não estão aqui: Ilsa`;
  const nova = comOsNomesAoNarrador(linha, [a, b, "Gareth Cinza"]);
  const corpo = nova.slice("aqui estão só: ".length, nova.indexOf("; não estão aqui"));
  const ea = oEpitetoDe(a), eb = oEpitetoDe(b);
  t(`«${a}» e «${b}»: quatro pessoas, quatro itens`, itens(corpo).length === 4 && itens(lista).length === 6, JSON.stringify(itens(corpo)));
  t("…o papel continua com a pessoa, e o epíteto dentro do mesmo parêntese", corpo.includes(`${ea.base} (${ea.epiteto}; guarda este andar)`) && corpo.includes(`${eb.base} (${eb.epiteto})`), corpo);
  t("…o resto da linha é o mesmo, e com papel o tamanho não muda", nova.startsWith("aqui estão só: Gareth Cinza (comigo), ") && nova.endsWith("; não estão aqui: Ilsa") && nova.length === linha.length + 1);
  t("…idempotente (reescrever de novo não muda nada)", comOsNomesAoNarrador(nova, [a, b]) === nova);
}
{
  const [a] = COM_VIRGULA;
  const ea = oEpitetoDe(a);
  const luta = `${a} → Gareth: 7 de dano. Gareth → ${a}: errou.`;
  t("na linha da luta: «Base (epíteto) → Gareth»", comOsNomesAoNarrador(luta, [a]) === `${ea.base} (${ea.epiteto}) → Gareth: 7 de dano. Gareth → ${ea.base} (${ea.epiteto}): errou.`, comOsNomesAoNarrador(luta, [a]));
  t("nome que só CONTÉM outro não é mordido (fronteira de palavra dos dois lados)", comOsNomesAoNarrador(`Ma${a} chegou; ${a}s foram`, [a]) === `Ma${a} chegou; ${a}s foram`);
  t("nome que ninguém passou não muda (a lista é a do sistema, não a vírgula do texto)", comOsNomesAoNarrador(`${a} está aqui`, ["Outro, o Nome"]) === `${a} está aqui`);
  t("lixo entra, o texto sai como veio", comOsNomesAoNarrador("", [a]) === "" && comOsNomesAoNarrador(null, [a]) === "" && comOsNomesAoNarrador("x", null) === "x");
}
{
  /* dois do mesmo primeiro nome, um com epíteto e outro com outro epíteto: o mais longo primeiro, cada um o seu */
  const curto = "Halvard, o Que Não Dorme", longo = "Halvard Rompe-Escudos, a Viúva de Ferro";
  const s = comOsNomesAoNarrador(`aqui estão só: ${curto}, ${longo} (comigo), Halvard`, [curto, longo]);
  t("homônimos: cada um com o seu epíteto, e o «Halvard» solto fica", s === "aqui estão só: Halvard (o Que Não Dorme), Halvard Rompe-Escudos (a Viúva de Ferro; comigo), Halvard", s);
}

sec("3. A linha de um turno: existe quando há alguém de epíteto na cena ou na luta");
{
  const [a, b, c] = COM_VIRGULA;
  const l = aLinhaDoNomeUnico([a, "Gareth", b, c]);
  t("com gente de epíteto: uma linha, com o nome inteiro (é por ele que a conferência acha a pessoa)", typeof l === "string" && l.includes(a) && l.includes(`«${oEpitetoDe(a).epiteto}»`), l);
  t(`…no máximo ${O_NOME_AO_NARRADOR.maxNaLinha} pessoas, e curta (≤ 200)`, l.split("é o epíteto de").length - 1 === O_NOME_AO_NARRADOR.maxNaLinha && l.length <= 200, l);
  t("sem ninguém de epíteto: nenhuma linha", aLinhaDoNomeUnico(["Gareth", "Ilsa Morna"]) === null && aLinhaDoNomeUnico([]) === null && aLinhaDoNomeUnico(null) === null);
  t("a linha reescrita ao Narrador não traz mais o nome com vírgula", !comOsNomesAoNarrador(l, [a, b, c]).includes(a));
}

sec("4. Na pauta: a linha entra com a pessoa na cena ou na luta, e a pauta cabe no teto");
{
  const nomeG = COM_VIRGULA.find((n) => GUARDIOES.includes(n));
  const base = { semente: "ap-nome|1", mapa: aberto, cidadeAtual: "Vau Largo", npcs: {}, personagem: { nome: "Ilsa", grupo: [] }, porId: true };
  /* a conferência da pauta (a-pauta-que-nao-se-contradiz.js) registra o que tirou pelo console.info: aqui se escuta */
  const registros = [];
  const pautaDe = (estado) => {
    const info0 = console.info;
    console.info = (...a) => { registros.push(a.map(String).join(" ")); };
    try { const r = aPautaDoTurno(estado, { frase: "olho em volta" }, {}); return textoDaPauta(r.pauta, { turno: 3 }); } finally { console.info = info0; }
  };
  const sem = pautaDe(base);
  t("sem ninguém de epíteto na cena, a pauta não traz a linha", !sem.includes("fazer do epíteto outro ser"), sem.slice(0, 200));
  const comLuta = { ...base, combate: { heroi: { x: 0, y: 0, vida: 20, vidaMax: 20 }, inimigos: [{ nome: nomeG, vida: 30, vidaMax: 30, x: 1, y: 0 }], aliados: [], rodada: 1 } };
  const pl = pautaDe(comLuta);
  t(`na luta com «${nomeG}»: a linha está, com o nome inteiro`, pl.includes("fazer do epíteto outro ser") && pl.includes(nomeG), pl);
  t("…e a pauta cabe no teto", pl.length <= TETO_DA_PAUTA, pl.length);
  const derrotado = { ...base, combate: { ...comLuta.combate, inimigos: [{ ...comLuta.combate.inimigos[0], vida: 0, derrotado: true }] } };
  t("quem já caiu na luta não traz a linha", !pautaDe(derrotado).includes("fazer do epíteto outro ser"));
  const naCena = { ...base, presencaUnica: { aqui: [{ nome: nomeG }], fora: [], conhecidos: [], tela: [{ nome: nomeG }] } };
  const pc = pautaDe(naCena);
  t("na cena (a presença única põe a pessoa aqui): a linha está", pc.includes("fazer do epíteto outro ser") && pc.includes(nomeG), pc.slice(0, 400));
  t("…e a pauta cabe no teto", pc.length <= TETO_DA_PAUTA, pc.length);
  t("a conferência da pauta acha a pessoa pelo nome inteiro: não tirou nenhuma linha dela (nem a de um turno)", !registros.some((r) => r.includes(oEpitetoDe(nomeG).base)), registros.join(" | ").slice(0, 400));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
