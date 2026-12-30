/* ============================================================
   O PLANO DO SEGUNDO HERÓI (SA-F, 30/12/2026) — a vez na luta, a dois

   Os casos são inéditos (nenhuma frase de sessão) e vêm em pares: o golpe em
   quem está e em quem não está, a cura que ele tem e a que não tem, o frasco da
   bolsa e o que falta, a frase de luta e a que só fala dela.

   §1 o golpe · §2 a cura e a bolsa · §3 o poder · §4 o que não é de luta
   §5 a frase de cada um (id, prazo, cadeira dispensada)
   §6 turnoDosCompanheiros: o humano faz o plano; o solo é igual, byte a byte
   §7 o texto · §8 a fiação
   ============================================================ */
import { deepStrictEqual } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { O_PLANO_DO_SEGUNDO_HEROI, oPlanoDoSegundoHeroi, asFrasesDaLuta, osPlanosDaSala } from "../src/o-plano-do-segundo-heroi.js";
import { turnoDosCompanheiros } from "../src/combate.js";
import { garantirFichaCompanheiro, decidirAcaoCompanheiro } from "../src/companheiros.js";
import { criarSala, sentarNaSala, sentarFicha, porAcao, asFalasDoTurno, FICA_PARADO } from "../src/sala.js";
import { oEnvioDaSala, A_VEZ_DO_SEGUNDO_HEROI } from "../src/a-vez-do-segundo-heroi.js";
import { comSorte, rng, hashSemente } from "../src/semente.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra !== undefined ? " — " + JSON.stringify(extra) : "")); } };
const sec = (s) => console.log("\n" + s);
const igual = (a, b) => { try { deepStrictEqual(a, b); return true; } catch { return false; } };

/* ---------------- a mesa: nenhuma sessão a jogou ---------------- */
const OTTO = (x) => garantirFichaCompanheiro({ nome: "Otto Pedra-Fria", deJogador: true, dono: "potto9", classe: "Clérigo", nivel: 5, vida: 10, vidaMax: 20, mana: 20, manaMax: 20, inventario: ["Poção de Cura Pequena", "Corda"], equipados: { arma: { nome: "Martelo de Guerra" } }, ...x });
const LUTA = () => [{ nome: "Harpia", vida: 9, vidaMax: 9 }, { nome: "Lobo Cinzento", vida: 6, vidaMax: 12 }, { nome: "Ogro", vida: 0, vidaMax: 30, derrotado: true }];
const LADO = () => [{ nome: "Isa Corre-Rio", vida: 5, vidaMax: 20 }, { nome: "Brisa", vida: 9, vidaMax: 9 }];
const plano = (frase, x) => oPlanoDoSegundoHeroi({ frase, heroi: OTTO(), inimigos: LUTA(), aliados: LADO(), ausentes: ["Tomás Ferreiro"], ...x });
const ataca = (frase, alvo, x) => { const p = plano(frase, x); t(`«${frase}» → golpe em ${alvo}`, p.tipo === "ataque" && p.alvoNome === alvo, p); };
const guarda = (frase, motivo, x) => { const p = plano(frase, x); t(`«${frase}» → guarda (${motivo})`, p.tipo === "guarda" && p.motivo === motivo && !!p.linha && !!p.nota, p); };

sec("§1 o golpe");
ataca("Ataco a harpia", "Harpia");
ataca("golpeio o lobo com o martelo", "Lobo Cinzento");
ataca("esmago o lobo com o martelo", "Lobo Cinzento");
ataca("Olho em volta e ataco a harpia pelo flanco", "Harpia");
ataca("desvio e acerto o lobo", "Lobo Cinzento");
ataca("dou um soco na harpia", "Harpia");
ataca("ataco", "Lobo Cinzento");
ataca("ataco a criatura", "Harpia", { aoAlcance: ["Harpia"] });
ataca("ataco o dragão", "Harpia", { inimigos: [{ nome: "Harpia", vida: 9 }] });
guarda("ataco o dragão", "semAlvo");
guarda("ataco o Tomás", "ausente");
guarda("ataco o ogro", "caido");
guarda("ataco a Isa", "aliado");
guarda("golpeio a harpia", "longe", { aoAlcance: ["Lobo Cinzento"] });
guarda("ataco", "longe", { aoAlcance: [] });
ataca("golpeio a harpia", "Harpia", { aoAlcance: ["Harpia"] });
guarda("entrego o martelo ao lobo", "pediu");

sec("§2 a cura e a bolsa");
{
  const c = plano("curo a Isa");
  t("«curo a Isa» → a cura da ficha dele, na Isa", c.tipo === "cura" && c.alvo === "Isa Corre-Rio" && c.habilidade.nome === "Cura Leve", c);
  const s = plano("curo a Isa", { heroi: OTTO({ mana: 0 }) });
  t("sem PM, a mesma frase usa o frasco da bolsa", s.tipo === "pocao" && s.alvo === "Isa Corre-Rio" && s.item === "Poção de Cura Pequena" && s.consumivel.tipo === "cura", s);
  guarda("curo a Isa", "semCura", { heroi: OTTO({ mana: 0, inventario: ["Corda"] }) });
  guarda("cuido do ferimento da Brisa", "inteiro");
  const e = plano("corro até a Isa e estanco o sangue dela");
  t("«corro até a Isa e estanco o sangue dela» → cura na Isa", e.tipo === "cura" && e.alvo === "Isa Corre-Rio", e);
  const m = plano("me curo");
  t("«me curo» → cura nele", m.tipo === "cura" && m.alvo === "Otto Pedra-Fria", m);
  const d = plano("dou a poção de cura pra Isa");
  t("«dou a poção de cura pra Isa» → o frasco na Isa", d.tipo === "pocao" && d.alvo === "Isa Corre-Rio", d);
  const u = plano("uso a poção de cura na Isa");
  t("«uso a poção de cura na Isa» → o frasco na Isa (nunca um golpe nela)", u.tipo === "pocao" && u.alvo === "Isa Corre-Rio", u);
  const b = plano("bebo a poção de cura");
  t("«bebo a poção de cura» → o frasco nele", b.tipo === "pocao" && b.alvo === "Otto Pedra-Fria", b);
  guarda("bebo a poção de cura", "semItem", { heroi: OTTO({ inventario: ["Corda"] }) });
  guarda("bebo a poção de mana", "semItem");
  guarda("bebo a poção de cura", "inteiro", { heroi: OTTO({ vida: 20 }) });
}

sec("§3 o poder");
{
  const g = plano("uso Golpe Sagrado na harpia");
  t("«uso Golpe Sagrado na harpia» → a habilidade na Harpia", g.tipo === "habilidade" && g.alvoNome === "Harpia" && g.habilidade.nome === "Golpe Sagrado", g);
  guarda("uso Golpe Sagrado na harpia", "semMana", { heroi: OTTO({ mana: 1 }) });
  guarda("uso Golpe Sagrado no Tomás", "ausente");
  guarda("lanço Bola de Fogo na harpia", "semPoder");
  const l = plano("lanço Cura Leve na Isa");
  t("«lanço Cura Leve na Isa» → a cura, na Isa", l.tipo === "cura" && l.alvo === "Isa Corre-Rio", l);
  const x = plano("uso Escudo da Fé");
  t("«uso Escudo da Fé» → apoio ou guarda com a habilidade", ["buff", "guarda"].includes(x.tipo) && x.habilidade && x.habilidade.nome === "Escudo da Fé", x);
}

sec("§4 o que não é de luta, e quem não escreveu");
for (const f of ["fico em guarda", "protejo a Isa", "o que a harpia está fazendo?", "não ataco ninguém", "digo: \"vou te socar\"", "finjo que ataco a harpia", "se ela vier, ataco a harpia", "olho para o céu"]) guarda(f, "pediu");
guarda("", "semFrase");
guarda(null, "semFrase");
guarda(FICA_PARADO, "semFrase");
t("lixo não lança: guarda", oPlanoDoSegundoHeroi(null).tipo === "guarda" && oPlanoDoSegundoHeroi({ frase: "ataco", heroi: null, inimigos: null }).tipo === "guarda");

sec("§5 a frase de cada um");
{
  let s = criarSala({ codigo: "ABCDEF", anfitriao: "pisa1", nome: "" });
  s = sentarNaSala(s, { id: "potto9", nome: "", quando: 1 }).sala;
  s = sentarFicha(sentarFicha(s, "pisa1", { nome: "Isa Corre-Rio" }), "potto9", { nome: "Otto Pedra-Fria" });
  const cheia = porAcao(porAcao(s, "potto9", "Ataco a harpia"), "pisa1", "Curo o Otto");
  const envio = oEnvioDaSala(asFalasDoTurno(cheia), "Curo o Otto", 1000);
  const grupo = [OTTO(), { nome: "Brisa", vida: 9 }];
  t("a frase dele chega pelo id da cadeira, e só a dele", igual(asFrasesDaLuta(envio, s, grupo, 1500), { "Otto Pedra-Fria": "Ataco a harpia" }), asFrasesDaLuta(envio, s, grupo, 1500));
  t("o envio vencido não vale", igual(asFrasesDaLuta(envio, s, grupo, 1000 + A_VEZ_DO_SEGUNDO_HEROI.validadeMs + 1), { "Otto Pedra-Fria": "" }));
  t("sem envio: ninguém escreveu", igual(asFrasesDaLuta(null, s, grupo, 1500), { "Otto Pedra-Fria": "" }));
  t("outro dono: a frase não é dele", igual(asFrasesDaLuta(envio, s, [{ ...OTTO(), dono: "outro" }], 1500), { "Otto Pedra-Fria": "" }));
  const parado = { ...envio, falas: envio.falas.map((f) => (f.deQuemAbriu ? f : { ...f, texto: FICA_PARADO })) };
  t("a cadeira dispensada conta como sem frase", asFrasesDaLuta(parado, s, grupo, 1500)["Otto Pedra-Fria"] === "");
  t("sem herói humano: nada a ler", igual(asFrasesDaLuta(envio, s, [{ nome: "Brisa" }], 1500), {}));
  const ps = osPlanosDaSala({ frases: { "Otto Pedra-Fria": "Ataco a harpia" }, jogador: LADO()[0], grupo, inimigos: LUTA(), alcances: {} });
  t("um plano por herói humano, e nenhum para o companheiro", igual(Object.keys(ps), ["Otto Pedra-Fria"]) && ps["Otto Pedra-Fria"].alvoNome === "Harpia", ps);
}

sec("§6 turnoDosCompanheiros");
{
  const roda = (semente, ent) => comSorte(rng(hashSemente(semente)), () => turnoDosCompanheiros(ent));
  const jogador = { nome: "Isa Corre-Rio", vida: 5, vidaMax: 20 };
  const ent = (frase) => { const grupo = [OTTO()]; return { grupo, inimigos: LUTA(), jogador, jogadorNome: jogador.nome, rodada: 3, planos: frase === undefined ? null : osPlanosDaSala({ frases: { "Otto Pedra-Fria": frase }, jogador, grupo, inimigos: LUTA() }) }; };
  let so = 0, cura = 0, mudo = 0;
  for (let i = 0; i < 40; i++) {
    const a = roda("a" + i, ent("Ataco a harpia")); if (a.length === 1 && a[0].tipo === "ataque" && a[0].alvoNome === "Harpia" && a[0].r) so++;
    const c = roda("c" + i, ent("curo a Isa")); if (c.length === 1 && c[0].tipo === "cura" && c[0].alvo === "Isa Corre-Rio" && c[0].valor > 0) cura++;
    const m = roda("m" + i, ent(undefined)); if (igual(m, [{ companheiro: "Otto Pedra-Fria", tipo: "guarda" }])) mudo++;
  }
  t("o golpe escrito sai em 40 de 40 sementes, em quem ele disse", so === 40, so);
  t("a cura escrita sai em 40 de 40, com o valor", cura === 40, cura);
  t("sem plano, guarda em 40 de 40 — a cabeça do companheiro nunca decide por ele", mudo === 40, mudo);
  const g = roda("g", ent(""));
  t("a guarda leva a linha e a nota", g[0].tipo === "guarda" && /não disse o que faz/.test(g[0].linha) && !!g[0].nota, g);
  t("a mesma semente, a mesma vez", igual(roda("z", ent("Ataco a harpia")), roda("z", ent("Ataco a harpia"))));

  /* O SOLO, BYTE A BYTE. A impressão digital é a da função de antes desta etapa (a8d44314), sobre 600 estados
     semeados: grupos de 1 a 3, quatro classes, vidas, PM e bolsas variadas, as rodadas 1 a 4, a provocação e a
     fúria. O `planos` que sobrar não muda nada em quem não é humano. */
  const CLASSES = ["Clérigo", "Mago", "Guerreiro", "Druida"];
  const estado = (i) => {
    const r = rng(hashSemente("solo-" + i)), n = (k) => Math.floor(r() * k);
    const grupo = Array.from({ length: 1 + n(3) }, (_, k) => garantirFichaCompanheiro({ nome: ["Brisa", "Doro", "Vale"][k], classe: CLASSES[n(4)], nivel: 1 + n(8), vida: n(21), vidaMax: 20, mana: n(15), inventario: n(2) ? ["Poção de Cura Pequena"] : [], equipados: {} }));
    return { grupo, inimigos: Array.from({ length: n(4) }, (_, k) => ({ nome: "Fera " + k, vida: n(15), vidaMax: 15, derrotado: false })), jogador: { nome: "Isa", vida: n(21), vidaMax: 20 }, jogadorNome: "Isa", jogadorCaido: n(6) === 0, rodada: 1 + n(4), provocado: n(3) === 0, comFuria: n(3) === 0 ? ["Brisa"] : [] };
  };
  const h = createHash("sha256");
  let iguais = 0, acoes = 0;
  const tipos = new Set();
  for (let i = 0; i < 600; i++) {
    const a = roda("s" + i, estado(i));
    const b = roda("s" + i, { ...estado(i), planos: { Brisa: { tipo: "ataque", alvoNome: "Fera 0" }, Doro: { tipo: "guarda", linha: "x", nota: "y" } } });
    if (igual(a, b)) iguais++;
    acoes += a.length; a.forEach((x) => tipos.add(x.tipo));
    h.update(JSON.stringify(a));
  }
  t(`sem \`deJogador\`, com e sem \`planos\`: deepEqual em ${iguais} de 600`, iguais === 600);
  t(`a amostra passa por todos os tipos de ação (${acoes} ações: ${[...tipos].sort().join(", ")})`, ["ataque", "buff", "cura", "guarda", "habilidade", "pocao"].every((x) => tipos.has(x)), [...tipos]);
  const dig = h.digest("hex").slice(0, 24);
  t("a impressão digital do solo é a de antes desta etapa", dig === "dfceeedf31af02ca4809aff0", dig);
  /* (rebalancear uma habilidade ou a sorte de um golpe muda esta impressão com razão: aí ela se refaz, com o motivo escrito aqui) */
  /* e o companheiro do sistema, ao lado do humano, continua a decidir por si */
  const misto = roda("mm", { ...ent("Ataco a harpia"), grupo: [OTTO(), { nome: "Brisa", vida: 9, vidaMax: 9 }] });
  t("ao lado do humano, o companheiro do sistema age por si", misto.length === 2 && misto[1].tipo === decidirAcaoCompanheiro({ nome: "Brisa", vida: 9, vidaMax: 9 }, { inimigos: LUTA(), jogador: null, rodada: 3 }).tipo, misto);
}

sec("§7 o texto");
{
  const todos = Object.values(O_PLANO_DO_SEGUNDO_HEROI.guarda).flatMap((x) => [x.tela, x.mesa, x.nota]);
  t("toda guarda tem tela, mesa e nota", todos.every((x) => typeof x === "string" && x.length > 8));
  t("nenhum texto diz o nome do mecanismo nem fala em «tu»", !todos.some((x) => /plano|sistema|cadeira|anfitri|convidad|deJogador|\b(tu|teu|tua|ecr[ãa])\b/i.test(x)));
}

sec("§8 a fiação");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a vez dos companheiros recebe os planos da sala", /comFuria, planos: planosDaSala \}\)/.test(app) && /osPlanosDaSala\(\{ frases: asFrasesDaLuta\(salaEnvioRef\.current/.test(app));
  t("a guarda dele diz por quê na tela e ao Narrador", /else if \(ac\.linha\) \{/.test(app) && /\$\{compTxt\}\$\{guardaTxt\}/.test(app));
  /* o toque em «Atacar» na grade chamava o golpe direto: a rodada saía sem a frase da dupla */
  const golpe = app.slice(app.indexOf("const declararGolpe = "), app.indexOf("const resolverHabilidadeOfensiva = "));
  const naSala = golpe.indexOf("if (salaRef.current) { agir(fraseDoGolpe(escolhido)); return; }");
  t("o toque em «Atacar», na sala, vai pela frase antes de rolar", naSala > 0 && naSala < golpe.indexOf("aplicarGolpeDoJogador(fraseDoGolpe(escolhido)"));
  t("quem entrou manda a frase sem a conta de alcance do aparelho dele", /\|\| \(salaRef\.current && !souAnfitriaoRef\.current\)\) \{/.test(golpe));
}

console.log(`\no plano do segundo herói: ${bons} passaram, ${maus} falharam`);
if (maus) process.exit(1);
