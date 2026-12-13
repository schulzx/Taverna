/* teste-a-pauta-cabe-o-que-importa.mjs (04/12/2026, Pacote R — a 24.ª sessão jogada, classes U5 a U9 e os miúdos)

   A T4 da 24.ª: «O que ainda preciso fazer para resolver o caso do pão?» e a pauta foi a 1357 de 1400 sem
   uma linha do passo. Três órgãos diziam «quem está aqui», cada um à sua maneira (~500 caracteres); dois
   vetos de distância falavam de gente que ninguém citou (~300); o passo ia duas vezes quando cabia. E, no
   mesmo dia: o passo «ouvir» fechou pela procura sem a conversa (U6), a estrada não tinha os vetos da cidade
   e a prosa inventou uma mulher com pedido e nome (U7), uma frase moveu o herói 80 minutos sem cartão (U8),
   e a chegada disse duas coisas (U9).

   Esta suíte prova:
     1. a tabela do orçamento — o tamanho de cada secção, a pior cena de cidade, de estrada e de luta, antes
        e depois (o «antes» é o texto de ab26c21e, à letra);
     2. O VETO DA CENA, veto a veto: cada proibição dos quatro vetos de antes está na linha nova;
     3. os pares de cada item (o defeito antes, o certo depois), com casos que não são os da sessão;
     4. a fiação (o motor, o App e o prelúdio), lida no código. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { O_VETO_DA_CENA, oVetoDaCena, linhaDeQuemNaoEsta, naoEstaoAqui, aFraseCita, A_FRASE_CITA, quemEstaAqui, QUEM_ESTA_AQUI_TABELA } from "../src/quem-esta-aqui.js";
import { textoDaPauta, TETO_DA_PAUTA, O_PASSO_ADIANTA, QUEM_ESTA_A_FRENTE_ADIANTA, A_ESCOLHA_ABERTA_ADIANTA, AS_LINHAS_QUE_ADIANTAM, FICA_NA_PERGUNTA, prioDaLinha, secaoPorId } from "../src/pauta.js";
import { oPassoUmaVez, O_PASSO_UMA_VEZ, oRetratoDoMundo, oBalancoDoTurno, O_BALANCO_DO_TURNO } from "../src/motor/o-balanco-do-turno.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { semFaltaRepetida, IMPLICA_NA_FALTA } from "../src/condicoes-da-quest.js";
import { osDias, OS_DIAS_DA_TELA } from "../src/plural.js";
import { UMA_PORTA_PARA_ANDAR, aFraseMandaIr } from "../src/lugar.js";
import { fichaDaCenaNaPauta } from "../src/a-ficha-da-cena.js";
import { oElencoFechado, O_ELENCO_FECHADO } from "../src/motor/o-figurante.js";
import { chipDoAvistamento } from "../src/batalha-na-tela.js";
import { MURAL } from "../src/abertura.js";
import { oFatoDoConfronto, O_FATO_DO_CONFRONTO } from "../src/motor/a-resolucao-a-vista.js";
import { A_QUEST_ATE_O_FIM } from "../src/motor/a-quest-ate-o-fim.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (...p) => fs.readFileSync(path.join(AQUI, "..", "src", ...p), "utf8");
let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : JSON.stringify(info)) : "")); } };
const sec = (s) => console.log("\n" + s);
const custo = (l) => l.length + 14;

/* ---------------- O DE ANTES, À LETRA (ab26c21e) ----------------
   os quatro vetos que diziam «quem está aqui», e a linha do passo repetida na premissa */
const ANTES = {
  elenco: (nomes) => "dar nome a quem não é " + (nomes.length === 1 ? nomes[0] : nomes.slice(0, -1).join(", ") + " ou " + nomes[nomes.length - 1]) + " (quem mais aparecer fica sem nome), ou mudar a cena de lugar sem o sistema",
  ficha: (lista) => "pôr para falar, vender ou entregar quem não está aqui; aqui estão só: " + (lista.length > 4 ? [...lista.slice(0, 4), "…"] : lista).join(", "),
  fichaNinguem: "pôr alguém novo para falar, vender ou entregar: aqui não há ninguém além de mim",
  naoEstao: (nomes, onde, aqui) => "pôr a agir ou a falar quem não está nesta cena: " + nomes.join(", ") + (onde ? " (ficou em " + onde + ")" : "") + (aqui.length ? "; aqui estão " + aqui.join(", ") : "; aqui só está você"),
  mural: "ninguém oferece trabalho avulso ao herói nesta cena",
  distancia: (n, onde, d) => `${n} está em ${onde}, a ${d} ${d === 1 ? "dia" : "dias"} daqui — não entra nesta cena sem ${d * 24}h de estrada narradas`,
};
/* a cena da cidade (inventada, não a da sessão): Vau Alto, com o grupo, uma passante e três bancas */
const GRUPO = ["Orla a Ruiva"];
const PRESENTES = ["Orla a Ruiva (comigo)", "Tibério Cal (passante)", "Moira das Redes (pescadora)"];
const BANCAS = ["A Sela Partida", "O Barril de Cobre", "A Agulha Fina"];
const LONGE = [{ nome: "Agnes Torre", onde: "Pedra Funda", dias: 1 }, { nome: "Bram Vidal", onde: "Salgueiro", dias: 2 }];
const PASSO = "O PASSO: Encontrar a viúva Celeste — falta dar de cara com Celeste";
const SO_PASSO = "o passo de agora: encontrar a viúva Celeste (mulher, humana)";
const COMUM = {
  mao: ["neste turno nada mudou de mão: ninguém dá, recebe, toma, acha ou perde moeda ou coisa, e ninguém promete pagar depois"],
  onde: ["em Vau Alto (Serra Fria)", "⌖ C4 12,0 · 40,0"],
  emCena: ["Orla a Ruiva (com você) · Tibério Cal · Moira das Redes"],
  premissaResto: ["quem é quem: Celeste, a viúva do moleiro; Dario, o filho que sumiu"],
  vetosFixos: [
    "que a viúva saia da história fora de cena — por morte, prisão ou fuga — enquanto este caminho estiver aberto",
    "o lugar não comporta: esconder-se sem alguma coisa entre você e o olho do outro; ter certeza de que alguém continua aqui dentro; correr sem ser visto",
  ],
  maoVeto: "dar-me coisa, tirar-me moedas ou dizer preço além do que já foi registrado",
  juiz: ["explicar por que deu certo ou por que não havia o que temer: ninguém na cena fala em sucesso, teste, dado, sorte, folga ou risco"],
};
const FRASE = "O que ainda preciso fazer para achar a viúva?";
function pautaAntes(cena) {
  const naoPode = [...COMUM.vetosFixos];
  if (cena !== "luta") naoPode.push(...LONGE.map((f) => ANTES.distancia(f.nome, f.onde, f.dias)));
  if (cena === "cidade") naoPode.push(ANTES.mural, ANTES.elenco(["Orla a Ruiva", "Tibério Cal", "Moira das Redes"]), ANTES.ficha([...PRESENTES, ...BANCAS.map((b) => "quem atende " + b)]), COMUM.maoVeto);
  if (cena === "estrada") naoPode.push(ANTES.mural);
  return { mao: COMUM.mao, onde: COMUM.onde, ...(cena !== "estrada" ? { emCena: COMUM.emCena } : {}), ...(cena !== "luta" ? { premissa: [SO_PASSO, ...COMUM.premissaResto], momento: [PASSO] } : {}), naoPode, vetoDoJuiz: COMUM.juiz };
}
function pautaDepois(cena) {
  const naoPode = [...COMUM.vetosFixos];
  if (cena !== "luta") naoPode.push(...LONGE.filter((f) => aFraseCita(FRASE, f)).map((f) => ANTES.distancia(f.nome, f.onde, f.dias)));
  if (cena === "cidade") naoPode.push(oVetoDaCena({ aqui: PRESENTES, bancas: BANCAS }), COMUM.maoVeto);
  if (cena === "estrada") naoPode.push(oVetoDaCena({ aqui: GRUPO.map((g) => `${g} (${O_VETO_DA_CENA.doGrupo})`) }));
  const u = cena !== "luta" ? oPassoUmaVez([PASSO], [SO_PASSO, ...COMUM.premissaResto], FICA_NA_PERGUNTA.inicio.momento) : null;
  return { mao: COMUM.mao, onde: COMUM.onde, ...(cena !== "estrada" ? { emCena: COMUM.emCena } : {}), ...(u ? { premissa: u.premissa, momento: u.momento } : {}), naoPode, vetoDoJuiz: COMUM.juiz };
}
const porSecao = (p) => Object.fromEntries(Object.entries(p).map(([k, ls]) => [k, ls.reduce((a, l) => a + custo(l), 0)]));

sec("1. A TABELA DO ORÇAMENTO (custo = letras + 14 por linha; teto " + TETO_DA_PAUTA + ")");
{
  const linhas = [];
  const medidas = {};
  for (const cena of ["cidade", "estrada", "luta"]) {
    const a = pautaAntes(cena), d = pautaDepois(cena);
    /* o «antes» corta com a régua de antes: a linha do passo sem passar à frente (a cabeça disfarçada só para a medida) */
    const semAdiantar = (p) => (p.momento ? { ...p, momento: p.momento.map((l) => l.replace(O_PASSO_ADIANTA.inicio, "O PASSO  ")) } : p);
    const ta = textoDaPauta(semAdiantar(a), { turno: 24 }).replace("O PASSO  ", O_PASSO_ADIANTA.inicio), td = textoDaPauta(d, { turno: 24 });
    const sa = porSecao(a), sd = porSecao(d);
    medidas[cena] = { a, d, ta, td, sa, sd };
    linhas.push(`  ${cena.padEnd(8)} cru antes ${String(Object.values(sa).reduce((x, y) => x + y, 0)).padStart(5)} · depois ${String(Object.values(sd).reduce((x, y) => x + y, 0)).padStart(5)}   texto antes ${String(ta.length).padStart(4)} · depois ${String(td.length).padStart(4)}   o passo chega: antes ${ta.includes("O PASSO:") ? "sim" : "não"} · depois ${td.includes("O PASSO:") ? "sim" : "não"}`);
    for (const k of new Set([...Object.keys(sa), ...Object.keys(sd)])) linhas.push(`      ${k.padEnd(10)} ${String(sa[k] || 0).padStart(5)} → ${String(sd[k] || 0).padStart(5)}`);
  }
  console.log(linhas.join("\n"));
  const C = medidas.cidade, E = medidas.estrada, L = medidas.luta;
  t("cidade: o NÃO PODE encolhe (os quatro vetos de quem está viram um, e a distância só de quem a frase cita)", C.sd.naoPode < C.sa.naoPode, [C.sa.naoPode, C.sd.naoPode]);
  t("cidade: antes, a pauta cheia deixava o passo de fora (a T4, por outro caso)", !C.ta.includes("O PASSO:"), C.ta.length);
  t("cidade: depois, o passo chega, e com a figura de quem ele pede", C.td.includes("O PASSO: Encontrar a viúva Celeste (mulher, humana)"), C.td);
  t("cidade: o passo vai uma vez só (a premissa não o repete)", !C.td.includes(SO_PASSO.slice(0, 30)) && (C.td.match(/viúva Celeste/g) || []).length === 1);
  t("cidade: o veto da cena chega ao texto", C.td.includes(O_VETO_DA_CENA.abre));
  t("cidade: cabe no teto", C.td.length <= TETO_DA_PAUTA);
  t("estrada: o veto da cena vai também na estrada (U7), e o passo chega", E.td.includes(O_VETO_DA_CENA.abre) && E.td.includes("O PASSO:"), E.td);
  t("estrada: o veto do mural não se soma (o da cena já diz «oferecer trabalho avulso»)", !E.td.includes(MURAL.veto));
  t("luta: o veto da cena não se soma (a cena é do tabuleiro), e a pauta cabe", !L.td.includes(O_VETO_DA_CENA.abre) && L.td.length <= TETO_DA_PAUTA);
}

sec("2. O VETO DA CENA, VETO A VETO — cada proibição dos quatro de antes está na linha nova");
{
  const comGente = oVetoDaCena({ aqui: PRESENTES, bancas: BANCAS, naoEstao: [{ nome: "Agnes Torre", onde: "a Forja Velha" }] });
  const vazia = oVetoDaCena({});
  const DE_ANTES = {
    [ANTES.naoEstao(["X"], "Y", ["Z"])]: ["agir (quem não está)", "falar (quem não está)", "onde ficou quem não está", "a lista de quem está"],
    [ANTES.elenco(["A", "B"])]: ["dar nome a quem o sistema não pôs", "quem mais aparecer fica sem nome", "mudar a cena de lugar sem o sistema"],
    [ANTES.ficha(["A (comigo)", "quem atende B"])]: ["falar (quem não está)", "vender (quem não está)", "entregar (quem não está)", "a lista de quem está"],
    [ANTES.fichaNinguem]: ["ninguém além do herói"],
    [ANTES.mural]: ["ninguém oferece trabalho avulso"],
  };
  for (const [velho, ps] of Object.entries(DE_ANTES)) {
    for (const p of ps) {
      const pedaco = O_VETO_DA_CENA.cobre[p];
      const linha = p === "ninguém além do herói" ? vazia : comGente;
      t(`«${velho.slice(0, 48)}…» → «${p}» está em «${pedaco}»`, !!pedaco && linha.includes(pedaco), linha);
    }
  }
  t("e o pedido inventado da estrada (U7) também: «pedir ajuda»", comGente.includes(O_VETO_DA_CENA.cobre["ninguém inventado com pedido (a escolta da estrada)"]));
  t("cada entrada de `cobre` aparece numa das duas formas da linha", Object.values(O_VETO_DA_CENA.cobre).every((p) => comGente.includes(p) || vazia.includes(p)));
  t("a linha guarda «quem não está nesta cena» (a régua dos dourados e da ficha de ator)", comGente.includes("quem não está nesta cena") && vazia.includes("quem não está nesta cena"));
  t("uma linha só, no lugar de quatro: mais curta que a soma das de antes", comGente.length + 14 < [ANTES.elenco(["Orla a Ruiva", "Tibério Cal", "Moira das Redes"]), ANTES.ficha([...PRESENTES, ...BANCAS.map((b) => "quem atende " + b)]), ANTES.mural, ANTES.naoEstao(["Agnes Torre"], "a Forja Velha", ["Orla a Ruiva"])].reduce((a, l) => a + custo(l), 0));
}

sec("3. ITEM 1 — só quem está no sítio do herói, e a lista nunca cortada no meio de um nome");
{
  const muitos = Array.from({ length: 9 }, (_, i) => `Personagem Comprido Número ${i}`);
  const l = oVetoDaCena({ aqui: muitos, bancas: BANCAS });
  t("a lista leva no máximo `max` pessoas e termina em «…», sem nome cortado", (l.match(/Personagem Comprido Número \d/g) || []).length <= O_VETO_DA_CENA.max && l.includes(", …") && !/Personagem Comprido Núm(?!ero \d)/.test(l), l);
  t("as bancas vão num item só («quem atende A Sela Partida…»)", l.includes("quem atende A Sela Partida…") && !l.includes("quem atende O Barril"), l);
  t("cabe no teto da linha", l.length <= O_VETO_DA_CENA.letras);
  /* o sítio: quem a ficha põe no sítio onde o herói está não «ficou» lá (a Brigid da sessão, por outro caso) */
  const gente = [{ nome: "Isolda Fenn", local: "A Taberna do Remo", papel: "taberneira" }, { nome: "Ulrico Sal", local: "O Moinho Velho", papel: "moleiro" }];
  const q = { noSitio: true, aqui: [], grupo: [], doSitio: [], doPasso: [] };
  const fala = ["Isolda Fenn enxuga o balcão. Ulrico Sal passou cedo."];
  const nao = naoEstaoAqui(q, { mostrado: fala, gente, sitio: "A Taberna do Remo" });
  t("PAR: no sítio dela, Isolda não é «quem não está»", !nao.some((x) => x.nome === "Isolda Fenn"), nao);
  t("PAR: Ulrico, noutro sítio e citado, é", nao.some((x) => x.nome === "Ulrico Sal"), nao);
  const lv = linhaDeQuemNaoEsta(q, { mostrado: fala, gente, sitio: "A Taberna do Remo" });
  t("a linha de sempre contrai o lugar: «ficou no Moinho Velho», nunca «ficou em O Moinho»", lv.includes("(ficou no Moinho Velho)") && !lv.includes("em O "), lv);
  const lu = linhaDeQuemNaoEsta(q, { mostrado: fala, gente, sitio: "A Taberna do Remo", unico: true, cena: { aqui: ["Tibério Cal (passante)"], bancas: ["A Agulha Fina"], nomes: ["Tibério Cal", "Nuno Leme"] } });
  t("com a chave, o veto da cena: os rótulos da ficha, o nome do elenco que nenhum rótulo diz, as bancas e quem não está", lu.startsWith(O_VETO_DA_CENA.abre) && lu.includes("Tibério Cal (passante), Nuno Leme") && !lu.includes("Tibério Cal, ") && lu.includes("quem atende A Agulha Fina") && lu.includes("não estão aqui: Ulrico Sal (no Moinho Velho)"), lu);
  t("com a chave, sem ninguém citado de fora, o veto vai na mesma (toda cena)", linhaDeQuemNaoEsta(q, { mostrado: ["A rua está vazia."], gente, unico: true }).startsWith(O_VETO_DA_CENA.abre));
  t("sem a chave e sem ninguém citado, nada (o portão de sempre)", linhaDeQuemNaoEsta(q, { mostrado: ["A rua está vazia."], gente }) === "");
  /* U7: na estrada o grupo vai «comigo», e quem ficou na cidade não entra */
  const naEstrada = quemEstaAqui({ npcs: {}, cidadeAtual: "Vau Alto", jornada: { de: "Vau Alto", para: "Pedra Funda" }, grupo: [{ nome: "Orla a Ruiva" }] });
  const le = linhaDeQuemNaoEsta(naEstrada, { mostrado: ["Uma mulher acena da curva."], gente, unico: true });
  t("U7: na estrada, o veto da cena com o grupo («comigo») e o pedido inventado proibido", le.includes("Orla a Ruiva (comigo)") && le.includes("pedir ajuda") && le.includes("quem mais aparecer fica sem nome"), le);
  t("lixo não estoura", () => { oVetoDaCena(null); oVetoDaCena({ aqui: 7, bancas: "x", naoEstao: [null] }); linhaDeQuemNaoEsta(null, { unico: true, cena: 3 }); return true; });
}

sec("4. A FICHA E O ELENCO DÃO RÓTULOS; O CANAL JUNTA-OS");
{
  const m = { cena: { pessoas: [{ nome: "Rosa Brava", papel: "estalajadeira", estados: [] }, { nome: "Orla a Ruiva", papel: "", estados: ["do_grupo"] }], criaturas: [], coisas: [], cena: { estados: [] } }, veredito: null };
  const f = fichaDaCenaNaPauta({ frase: "Olho em volta", momento: m, bancas: [{ nome: "A Sela Partida" }] });
  t("a ficha não escreve mais a linha de quem está; dá `cena` com os rótulos e as bancas", !!f && !f.naoPode.some((l) => /quem não está/.test(l)) && f.cena.aqui.some((r) => r.startsWith("Rosa Brava")) && f.cena.aqui.includes("Orla a Ruiva (comigo)") && f.cena.bancas.includes("A Sela Partida"), f && JSON.stringify(f.cena));
  const e = oElencoFechado({ nomes: ["Rosa Brava", "Nuno Leme"], lugar: "A Sela Partida" });
  t("o elenco dá os nomes (`cena.nomes`), no máximo a tabela", !!e && JSON.stringify(e.cena.nomes) === JSON.stringify(["Rosa Brava", "Nuno Leme"]) && O_ELENCO_FECHADO.max >= e.cena.nomes.length);
  const j = juntarNaPautaDeUmTurno(juntarNaPautaDeUmTurno(null, { naoPode: ["x"], cena: f.cena }), e);
  t("o canal de um turno junta `cena` sem repetir, e guarda as secções", j && j.naoPode[0] === "x" && j[PAUTA_DE_UM_TURNO.cena].nomes.length === 2 && j[PAUTA_DE_UM_TURNO.cena].bancas[0] === "A Sela Partida", j);
  t("`cena` sozinha também entra; lixo é nada", !!juntarNaPautaDeUmTurno(null, { cena: { nomes: ["A"] } }) && juntarNaPautaDeUmTurno(null, { cena: 5 }) === null);
}

sec("5. ITEM 2 — o veto de distância só de quem a frase cita");
{
  const f = { nome: "Agnes Torre", onde: "Pedra Funda", dias: 1 };
  t("PAR: a frase que nomeia («escrevo à Agnes») cita", aFraseCita("escrevo uma carta à Agnes", f));
  t("PAR: a frase que tenta chegar («parto para Pedra Funda») cita", aFraseCita("parto amanhã cedo para Pedra Funda", f));
  t("PAR: a frase que não fala dela não cita", !aFraseCita("O que ainda preciso fazer para achar a viúva?", f));
  t("o primeiro nome curto demais não basta (régua `primeiroMinimo`)", !aFraseCita("vi o Bo na praça", { nome: "Bo Lima", onde: "Ermo" }) || A_FRASE_CITA.primeiroMinimo <= 2);
  t("o nome inteiro curto basta", aFraseCita("falo com Bo Lima", { nome: "Bo Lima", onde: "Ermo" }));
  t("lixo não estoura", () => !aFraseCita(null, null) && !aFraseCita("", {}));
}

sec("6. ITEM 3 — o passo chega, uma vez só, e o «falta» não repete o que se contém");
{
  const passoSec = secaoPorId(O_PASSO_ADIANTA.secao);
  t("o passo passa à frente do primeiro veto genérico (NÃO PODE começa em 2)", O_PASSO_ADIANTA.prio < prioDaLinha(secaoPorId("naoPode"), 0) && O_PASSO_ADIANTA.prio < prioDaLinha(passoSec, 0));
  t("a cabeça do passo é a da pergunta (uma régua só)", O_PASSO_ADIANTA.inicio === FICA_NA_PERGUNTA.inicio.momento);
  /* a pauta cheia de vetos: o passo chega mesmo assim */
  const cheia = { momento: ["O PASSO: Levar o sino a Ermo"], naoPode: Array.from({ length: 12 }, (_, i) => `veto genérico número ${i} ` + "x".repeat(90)) };
  t("PAR: com a pauta cheia de vetos, o passo chega", textoDaPauta(cheia).includes("O PASSO: Levar o sino a Ermo"));
  t("PAR: uma linha de momento que não é o passo não passa à frente", !textoDaPauta({ momento: ["a batida da história"], naoPode: cheia.naoPode }).includes("a batida da história"));
  const u = oPassoUmaVez(["O PASSO: Ouvir Brites — falta falar com Brites"], ["o passo de agora: ouvir Brites", "quem é quem: x"], "O PASSO: ");
  t("PAR: a premissa que repete a etapa sai", JSON.stringify(u.premissa) === JSON.stringify(["quem é quem: x"]));
  const u2 = oPassoUmaVez(["O PASSO: Ouvir Brites"], ["o passo de agora: levar o sino a Ermo"], "O PASSO: ");
  t("PAR: a premissa de outro passo fica", u2.premissa.length === 1);
  const u3 = oPassoUmaVez(["O PASSO: Ouvir Brites — falta falar com Brites"], ["quem é quem: x", "sexo e raça: Brites (mulher, anã); Caio (homem, elfo)"], "O PASSO: ");
  t("a figura de quem o passo pede vai colada na linha do passo, e sai da linha à parte", u3.momento[0] === "O PASSO: Ouvir Brites (mulher, anã) — falta falar com Brites" && u3.premissa.includes("sexo e raça: Caio (homem, elfo)"), u3);
  t("a régua da mesma etapa está na tabela", O_PASSO_UMA_VEZ.mesmaEtapa >= 10);
  t("sem passo no MOMENTO, nada muda", JSON.stringify(oPassoUmaVez([], ["o passo de agora: x"], "O PASSO: ").premissa) === JSON.stringify(["o passo de agora: x"]));
  /* o «falta» */
  const P = (predicado, alvo, texto) => ({ predicado, args: [alvo], texto });
  const c = { papel: "viuva" }, l = { id: "lugar|ermo" };
  const f1 = semFaltaRepetida([P("encontrou", c, "dar de cara com Celeste"), P("conheceu", c, "encontrar Celeste frente a frente"), P("esta_em", l, "estar em Ermo"), P("esteve", l, "ir a Ermo")]);
  t("PAR: estar lá já é ter ido; dar de cara já é ter conhecido", JSON.stringify(f1.map((x) => x.texto)) === JSON.stringify(["dar de cara com Celeste", "estar em Ermo"]), f1);
  const f2 = semFaltaRepetida([P("conheceu", c, "encontrar Celeste"), P("conheceu", { papel: "filho" }, "encontrar Dario")]);
  t("PAR: o mesmo predicado com alvos diferentes fica todo", f2.length === 2);
  const f3 = semFaltaRepetida([P("conheceu", c, "encontrar Celeste"), { predicado: "algum", opcoes: [[P("derrotou", c, "vencer Celeste")], [P("conversou", c, "falar com Celeste")]], texto: "vencer Celeste ou falar com Celeste" }]);
  t("PAR: um «algum» cujas opções todas cumprem a condição cobre-a", f3.length === 1 && f3[0].predicado === "algum", f3);
  const f4 = semFaltaRepetida([P("conheceu", c, "encontrar Celeste"), { predicado: "algum", opcoes: [[P("derrotou", c, "vencer Celeste")], [P("esteve", l, "ir a Ermo")]], texto: "x" }]);
  t("PAR: um «algum» com uma opção que não a cumpre não a cobre", f4.length === 2);
  t("o que nega não entra na régua", semFaltaRepetida([{ ...P("encontrou", c, "a"), nega: true }, P("conheceu", c, "b")]).length === 2);
  t("a régua é do predicado, numa tabela", Object.keys(IMPLICA_NA_FALTA).every((k) => Array.isArray(IMPLICA_NA_FALTA[k]) && IMPLICA_NA_FALTA[k].length));
  t("lixo não estoura", () => Array.isArray(semFaltaRepetida(null)) && semFaltaRepetida([null, 3]).length === 0);
}

sec("7. ITEM 5 (U6) — o passo de escuta que fecha por outro caminho conta o que a pessoa sabia");
{
  const passo = { quest: "q-sino", etapa: "ouvir", texto: "Ouvir Brites", escuta: true, primeira: true, gancho: "O sino de Ermo calou na noite em que a filha do sineiro sumiu. Ninguém sabe por quê.", depois: "Levar o sino a Ermo", quem: [{ nome: "Brites Sola", predicado: "conversou" }] };
  const antes = oRetratoDoMundo({ cidade: "Vau Alto", passos: [passo] });
  const depois = oRetratoDoMundo({ cidade: "Vau Alto", presentes: ["Brites Sola"], passos: [{ quest: "q-sino", etapa: "levar", texto: "Levar o sino a Ermo" }] });
  t("o retrato guarda, do passo de escuta, quem, o gancho e o passo de depois", antes.passos[0].escuta === true && antes.passos[0].quem[0].nome === "Brites Sola" && antes.passos[0].depois === "Levar o sino a Ermo");
  t("o retrato de um passo que não é de escuta continua só com a chave e o texto", JSON.stringify(Object.keys(depois.passos[0])) === JSON.stringify(["chave", "texto"]));
  const r = oBalancoDoTurno({ frase: "Procuro Brites pela feira e peço que me conte do sino", antes, depois, saber: { passos: [] }, turno: 3 });
  const linha = r && r.pauta && (r.pauta[O_BALANCO_DO_TURNO.secao] || [])[0];
  t("PAR: fechou pela procura — «Brites Sola me conta agora: …», com o gancho e o que vem a seguir", !!linha && linha.startsWith("Brites Sola me conta agora:") && linha.includes("O sino de Ermo calou") && linha.includes("O que vem a seguir: levar o sino a Ermo."), linha || r);
  const r2 = oBalancoDoTurno({ frase: "Procuro Brites pela feira", antes, depois: oRetratoDoMundo({ cidade: "Vau Alto", passos: [passo] }), saber: { passos: [] }, turno: 3 });
  const l2 = r2 && r2.pauta && (r2.pauta[O_BALANCO_DO_TURNO.secao] || [])[0];
  t("PAR: o passo continua aberto — nada se conta", !l2 || !l2.includes("me conta agora"), l2);
  const r3 = oBalancoDoTurno({ frase: "Não procuro Brites", antes, depois, saber: { passos: [] }, turno: 3, leitura: { negada: true } });
  const l3 = r3 && r3.pauta && (r3.pauta[O_BALANCO_DO_TURNO.secao] || [])[0];
  t("a frase negada não conta", !l3 || !l3.includes("me conta agora"), l3);
}

sec("8. ITENS 7 E 8 (U8, U9) — uma porta para andar, e a chegada diz uma coisa só");
{
  const pre = ler("motor", "preludio-do-turno.js");
  t("a tabela das portas existe e vale", UMA_PORTA_PARA_ANDAR.aMesmaRegua === true && UMA_PORTA_PARA_ANDAR.naChegadaNaoAnda === true);
  t("U8: com o Mestre vivo, o envio só anda com a régua do cartão (o verbo de ir declarado)", /if \(UMA_PORTA_PARA_ANDAR\.aMesmaRegua && \$E\.porId === true && !aFraseMandaIr\(String\(texto \|\| ""\)\)\) return;/.test(pre));
  t("PAR U8: «levo você até a Roda» não é ida; «vou até a Roda e pergunto…» é", !aFraseMandaIr("Digo à moça que a levo até a Roda") && aFraseMandaIr("Vou até a Roda e pergunto ao Isen quem levou o barco"));
  t("U9: no turno em que a estrada acaba, a frase não anda", /const naEstradaAntes = !!\$ref\.jornada;\s*talvezChegarSozinho\(\);\s*if \(!\(UMA_PORTA_PARA_ANDAR\.naChegadaNaoAnda && naEstradaAntes && !\$ref\.jornada\)\) talvezAndarNaCidade\(conteudo\);/.test(pre));
  t("a chegada diz os dias em português («meio dia»)", /Fim da estrada: depois de \$\{osDias\(dias\)/.test(pre));
  const app = ler("App.jsx");
  t("o cartão confirmado continua a andar no App (a porta que fica)", /if \(pc && pc\.frase === acao\) \{ const alvoP = alvoLocalPedido\(acao\); if \(alvoP\) moverParaLocal\(alvoP/.test(app));
}

sec("9. A FIAÇÃO — o motor e o App");
{
  const mot = ler("motor", "pauta-do-turno.js");
  const app = ler("App.jsx");
  /* MOVIDA no Pacote AK (08/12, a 30.ª): os rótulos do canal já não entram crus — só os escritos NESTE lugar
     (aCenaDoLugar: na partida, a cena do sítio de onde se partiu dizia presentes os que ficaram), somados a quem a
     presença única põe aqui e a quem guarda o andar (`cenaAK`). A intenção é a mesma: o veto da cena com a chave,
     os rótulos do canal e o sítio. */
  t("o motor monta o veto da cena com a chave, os rótulos do canal (do lugar) e o sítio", /unico: true, cena: cenaAK/.test(mot) && /aCenaDoLugar\(\$ref\.pautaDeUmTurno, ondeAgoraAK\)/.test(mot) && /sitio: \(\$ref\.lugar && \$ref\.lugar\.nome\)/.test(mot));
  t("o veto do mural sai quando o da cena vai", /vetoDaCenaUnico \? vetosM\.filter\(\(v\) => v !== PORTAO_DAS_SECUNDARIAS\.veto\)/.test(mot));
  t("a distância só de quem a frase cita, com a chave", /longeDaPauta = \(longe \|\| \[\]\)\.filter\(\(f\) => aFraseCita\(acaoDoTurno, f\)\)/.test(mot));
  t("o passo uma vez só, ao juntar a premissa", /oPassoUmaVez\(p\.momento, premissaUm, FICA_NA_PERGUNTA\.inicio\.momento\)/.test(mot));
  t("o App passa o elenco ao canal (sem a linha de antes)", /if \(ef\) porNaPautaDoTurno\(ef\);/.test(app) && !/porNaPautaDoTurno\(\{ naoPode: \[ef\] \}\)/.test(app));
  t("e o canal aceita `cena` sozinha", /pa\[PAUTA_DE_UM_TURNO\.cena\] && typeof pa\[PAUTA_DE_UM_TURNO\.cena\] === "object"/.test(app));
}

sec("9b. QUEM ESTÁ À FRENTE NÃO É NENHUM DOS OUTROS (frases-da-decisao C3) — o veto não cede, e o nome não vaza");
{
  const E = { tabela: "confronto", criatura: "quem guarda a chave do farol", quest: { nome: "Ilda Murta, a Guardiã", quest: "q", papel: "guardia" }, inimigos: [{ nome: "Ilda Murta, a Guardiã" }] };
  const f = oFatoDoConfronto(E, { npcs: {}, conhece: false, presentes: ["Orla a Ruiva", "Tibério Cal", "Ilda Murta, a Guardiã"] });
  const naoE = (f.naoPode || []).find((l) => l.startsWith(QUEM_ESTA_A_FRENTE_ADIANTA.inicio)) || "";
  t("com outra gente presente, o veto «não é nenhum deles» é montado, com a luta aberta", !!naoE && naoE.includes("Orla a Ruiva") && naoE.includes("e não é nenhum deles"), f);
  t("o começo da linha é o da tabela do confronto (uma régua só)", O_FATO_DO_CONFRONTO.naoE.startsWith(QUEM_ESTA_A_FRENTE_ADIANTA.inicio));
  t("quem o herói não conhece não ganha o nome pela mesa", !JSON.stringify(f.resolucao || "").includes("Ilda Murta") && !naoE.includes("Ilda Murta"), f.resolucao);
  const fc = oFatoDoConfronto(E, { npcs: {}, conhece: true, presentes: ["Orla a Ruiva"] });
  t("PAR: quem ele conhece vai pelo nome (a mesa e o veto); quem não conhece, pelo papel", (fc.naoPode || []).some((l) => l.includes("quem está à frente é Ilda Murta")) && naoE.includes("quem está à frente é quem guarda a chave do farol"), fc);
  const cheia = { naoPode: [...Array.from({ length: 10 }, (_, i) => `veto genérico ${i} ` + "y".repeat(100)), naoE] };
  t("PAR: na pauta cheia, o veto de quem está à frente chega; o último genérico não", textoDaPauta(cheia).includes("e não é nenhum deles") && !textoDaPauta(cheia).includes("veto genérico 9 "));
  t("as linhas que passam à frente estão numa tabela só", AS_LINHAS_QUE_ADIANTAM.includes(O_PASSO_ADIANTA) && AS_LINHAS_QUE_ADIANTAM.includes(QUEM_ESTA_A_FRENTE_ADIANTA) && AS_LINHAS_QUE_ADIANTAM.includes(A_ESCOLHA_ABERTA_ADIANTA));
}

sec("9c. A ESCOLHA ABERTA NÃO SE NARRA COMO FEITA (frases-da-decisao D6/D7) — o veto da decisão não cede ao veto da cena");
{
  t("o começo da linha é o da tabela da quest (uma régua só)", A_QUEST_ATE_O_FIM.aberta.naoPode.startsWith(A_ESCOLHA_ABERTA_ADIANTA.inicio));
  const linha = A_QUEST_ATE_O_FIM.aberta.naoPode.replace("{titulo}", "Decidir o que fica do livro");
  const cena = oVetoDaCena({ aqui: ["Piotr Coração-de-Ferro (comigo)", "Bryna (passante)"], bancas: ["A Bigorna do Vigia"] });
  const cheia = { naoPode: [...Array.from({ length: 8 }, (_, i) => `veto genérico ${i} ` + "y".repeat(100)), cena, linha] };
  t("PAR: na pauta cheia, o veto da escolha aberta chega; o último genérico não", textoDaPauta(cheia).includes("só o botão a fecha") && !textoDaPauta(cheia).includes("veto genérico 7 "));
  const semAdianta = { naoPode: [...cheia.naoPode.slice(0, 9), "outra linha qualquer " + linha.slice(A_ESCOLHA_ABERTA_ADIANTA.inicio.length)] };
  const tx = textoDaPauta(semAdianta);
  /* sem o começo da tabela, a linha não salta: se ela entrou, nenhum genérico anterior a ela ficou de fora */
  t("PAR: a mesma cauda sem o começo da tabela não passa à frente de um veto anterior", !tx.includes("outra linha qualquer") || tx.includes("veto genérico 7 "), tx.length);
}

sec("10. OS MIÚDOS");
{
  t("«0.5 dias» → «meio dia»; «1 dia»; «1,5 dia»; «2 dias»", osDias(0.5) === OS_DIAS_DA_TELA.meio && osDias(1) === "1 dia" && osDias(1.5) === "1,5 dia" && osDias(2) === "2 dias" && osDias(2.5) === "2,5 dias");
  t("lixo, zero e negativo: nada", osDias(0) === "" && osDias(-1) === "" && osDias("x") === "" && osDias(null) === "");
  t("o chip do avistamento em PT-BR: «ainda não viu você»", chipDoAvistamento({ quemViu: "heroi" }).texto === "ainda não viu você");
  t("«ficou no …» na linha de quem não está (comEm), na tabela de sempre", QUEM_ESTA_AQUI_TABELA.naoEstao.linha(["A"], "O Posto Perdido", []).includes("(ficou no Posto Perdido)"));
  const pr = ler("motor", "a-proposta-da-frase.js");
  /* 05/12 (Pacote AD, a 27.ª T13): a asserção lia «osDias(d)» na linha do cartão. O cartão passou a dizer a estrada
     na conta da jornada (aEstradaDoCartao: horas quando a marcha cabe num dia, os dias de osDias quando não cabe),
     para o cartão, a tela e o relógio dizerem o mesmo número. A intenção que fica: uma régua só — e a de mais de um
     dia continua a ser osDias, lida aqui dentro da função. */
  t("o cartão da estrada diz os dias pela mesma régua", /tpl\(LN\.dias, \{ X: aEstradaDoCartao\(d\) \}\)/.test(pr) && /return osDias\(d\)/.test(pr));
}

console.log(`\na pauta cabe o que importa: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
