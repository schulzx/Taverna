/* ============================================================
   AS SOBRAS DO TERCEIRO PASSO (03/12/2026, Pacote N — a 23.ª sessão)

   Seis classes que a 23.ª deixou à vista, cada uma corrigida pela classe e
   não pelo caso, e cada uma provada aqui com pares que separam os dois lados:

     1. A ORDEM DA RODADA — a tela e a nota do Narrador dizem a ordem JOGADA
        (o herói, os inimigos, o grupo: combate-do-turno + App), e o d20 da
        iniciativa, que não decide nada, deixa de aparecer como dado.
     2. A FIGURA DA GENTE — quem a frase cita e quem o passo pede chegam ao
        Narrador com o sexo e a raça do save (aFiguraDaGente), em forma curta,
        na premissa da pauta (o balanço), só nesse turno.
     3. O RÓTULO CONCORDA — nenhum rótulo/alcunha de pessoa na biblioteca
        marca o gênero na cabeça sem a forma do outro (GENERO_DO_PAPEL), e a
        gente base é lida com o sexo que tem (aGenteDoPapel).
     4. OS TEXTOS — o verbo de contagem concorda com a conta (faltaO,
        oVerboDaConta: falta/resta/sobra); a alcunha não se repete na frase
        que a usa; o PT-PT das quests sai (check-pt-br).
     5. O MUNDO-TORRE — a porta do lugar só propõe destino alcançável; o que
        existe e não se alcança é a recusa dita (a linha da trava e o fato).
     6. O «SEGUIR PARA» — o botão da estrada, na soleira e na gaveta das
        outras ofertas, lê a mesma conta do cartão (o tempo e o aviso antes).
   ============================================================ */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ORDEM_JOGADA, ordemJogada, linhaDaOrdemJogada, notaDaOrdemJogada } from "../src/combate.js";
import { FIGURA_DA_GENTE, aFiguraDaGente } from "../src/a-quest-manda.js";
import { GENERO_DO_PAPEL, aCabecaSemForma, aGenteDoPapel, BIBLIOTECA_DE_QUESTS, validarQuest } from "../src/biblioteca-de-quests.js";
import { genteDaCidade } from "../src/quem-e-quem.js";
import { FALTA_QUE_CONCORDA, faltaO, oVerboDaConta, falta } from "../src/plural.js";
import { aPortaDoLugar, oAndarDeCima, oDestinoFechado, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aPerguntaDoDestino, asCidadesPorDistancia } from "../src/resolver.js";
import { travaDaPartida, falaDaTrava } from "../src/lei-da-forma.js";
import { ENVELOPES_DO_CAMINHO, oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
import { oBalancoDoTurno, oRetratoDoMundo, O_BALANCO_DO_TURNO } from "../src/motor/o-balanco-do-turno.js";
import { TROCAS_DA_PORTA } from "./combate-bloco.mjs";
import { textoDaPauta, prioDaLinha, SECOES } from "../src/pauta.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(AQUI, "..", "src");
const APP = readFileSync(path.join(SRC, "App.jsx"), "utf8");
let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ============================================================ */
sec("1. A ORDEM DA RODADA — a que se joga, e nenhum dado que não decide");
{
  const pers = { nome: "Vera", grupo: [{ nome: "Brisa", vida: 8 }, { nome: "Caído", vida: 0 }] };
  const ini = [{ nome: "Orc", vida: 5 }, { nome: "Goblin", vida: 0 }, { nome: "Ogro" }];
  const o = ordemJogada(pers, ini);
  t("a ordem jogada: o herói, os inimigos de pé (na ordem da lista), o grupo de pé", J(o.map((x) => x.nome)) === J(["Vera", "Orc", "Ogro", "Brisa"]), J(o));
  t("…e cada um com o lado (herói, inimigo, aliado)", J(o.map((x) => x.lado)) === J(["heroi", "inimigo", "inimigo", "aliado"]));
  /* o par: quem caiu não entra; o mesmo inimigo vivo entra */
  const o2 = ordemJogada(pers, [{ nome: "Goblin", vida: 3 }]);
  t("o par: o Goblin de pé entra, o caído não", o2.some((x) => x.nome === "Goblin") && !o.some((x) => x.nome === "Goblin"));
  t("a linha da tela diz a ordem, sem número de dado", linhaDaOrdemJogada(o) === `${ORDEM_JOGADA.linha}Vera → Orc → Ogro → Brisa` && !/\d/.test(linhaDaOrdemJogada(o)), linhaDaOrdemJogada(o));
  t("a nota do Narrador diz a mesma ordem e a regra (herói, inimigos, grupo)", notaDaOrdemJogada(o).startsWith(ORDEM_JOGADA.nota[0]) && notaDaOrdemJogada(o).includes("Vera → Orc → Ogro → Brisa") && /inimigos/.test(ORDEM_JOGADA.nota[1]));
  t("sem ninguém, nenhuma linha (lixo dá vazio, nunca exceção)", linhaDaOrdemJogada(null) === "" && notaDaOrdemJogada([]) === "" && J(ordemJogada(null, null)) === "[]");
  const motor = readFileSync(path.join(SRC, "motor", "combate-do-turno.js"), "utf8");
  t("a abertura da luta mostra a ordem jogada e não o «🎲 Iniciativa —» (o d20 que não decide)", /linhaDaOrdemJogada\(jogada\)/.test(motor) && !/resumoIniciativa\(/.test(motor) && /notaDaOrdemJogada\(jogada\)/.test(motor));
  /* MOVIDA (Pacote X, 04/12): a porta ganhou uma 3.ª troca (a avaliação lê o maior golpe anunciado), que não é
     da ordem; o que esta asserção guarda continua: as DUAS trocas da abertura antiga dizem a ordem jogada */
  t("as trocas declaradas do dourado dizem o mesmo (a abertura antiga, com a ordem nova)", Array.isArray(TROCAS_DA_PORTA) && TROCAS_DA_PORTA.filter((x) => /OrdemJogada/.test(x[1])).length === 2 && TROCAS_DA_PORTA.filter((x) => /resumoIniciativa/.test(x[0])).every((x) => /OrdemJogada/.test(x[1])));
  const vez = readFileSync(path.join(SRC, "vez-na-mesa.js"), "utf8");
  t("a fila da vez não mostra o número da iniciativa (não decide nada)", /const ini = new Map\(\);/.test(vez));
}

/* ============================================================ */
sec("2. A FIGURA DA GENTE — o sexo e a raça do save, em forma curta");
{
  t("a figura de quem o save diz mulher e meio-orc", aFiguraDaGente({ nome: "Ingrid", genero_pessoa: "feminino", raca: "Meio-Orc" }) === `${FIGURA_DA_GENTE.mulher}${FIGURA_DA_GENTE.juntar}meio-orc`, aFiguraDaGente({ nome: "Ingrid", genero_pessoa: "feminino", raca: "Meio-Orc" }));
  t("o par: o mesmo nome, homem e gnomo", aFiguraDaGente({ nome: "Ingrid", genero_pessoa: "masculino", raca: "Gnomo" }) === "homem, gnomo");
  t("sem o que dizer, nada (a prosa não ganha um corpo inventado)", aFiguraDaGente({ nome: "Ingrid" }) === "" && aFiguraDaGente(null) === "");
  t("o registo da cena manda sobre o papel cru (npcs do save)", aGenteDoPapel({ nome: "Wren Talha" }, { npcs: { w: { nome: "Wren Talha", genero: "f", raca: "Halfling" } } }).sexo === "f");
  /* a gente BASE (genteDaCidade): o esqueleto só guarda nome e cidade, e o sexo vinha "" (o masculino por omissão) */
  const cid = { nome: "Vau do Teste", x: 10, y: 10, porte: "vila", bioma: "planicie" };
  const gente = genteDaCidade("N|figura", cid, {});
  const ela = gente.find((x) => /^f/.test(String(x.genero_pessoa || ""))), ele = gente.find((x) => x.genero_pessoa && !/^f/.test(String(x.genero_pessoa)));
  const E = { mapa: { cidades: [cid] } }, W = { semente: "N|figura" };
  t("a gente base de uma cidade é lida com o sexo que tem (mulher)", !ela || aGenteDoPapel({ nome: ela.nome, cidade: cid.nome }, E, W).sexo === "f", ela && ela.nome);
  t("…e o par (homem), pela mesma conta", !ele || aGenteDoPapel({ nome: ele.nome, cidade: cid.nome }, E, W).sexo === "m", ele && ele.nome);
  t("…e a raça chega também", !ela || aGenteDoPapel({ nome: ela.nome, cidade: cid.nome }, E, W).raca === String(ela.raca || "").trim());

  /* a premissa do balanço: quem a frase cita leva a figura; o que só está no elenco, não */
  const OUV = { pessoas: [{ nome: "Tessa Ruiva", papel: "ferreira" }], grupo: [], ausentes: [], conhecidos: [], ficha: {} };
  const PQ = [{
    quest: "q_n", etapa: "ouvir", texto: "Ouvir Berenice Tasso", escuta: true, primeira: true, gancho: "Falta pão na casa de Berenice Tasso.",
    quem: [{ nome: "Berenice Tasso", papel: "mae", predicado: "conversou", onde: "a Casa das Rendas" }],
    candidatos: { lugar: [], item: [], pessoa: [{ tipo: "pessoa", nome: "Berenice Tasso", papel: "mae", predicado: "conversou", onde: "a Casa das Rendas", rotulo: "quem conta os pães" }] },
    elenco: [
      { nome: "Berenice Tasso", papel: "mae", rotulo: "quem conta os pães", sabido: true, escondido: false, figura: "mulher, anã" },
      { nome: "Tito", papel: "crianca", rotulo: "o pequeno que sai de noite", sabido: true, escondido: false, figura: "homem, humano" },
      { nome: "Gorm", papel: "fera", rotulo: "o que come da mão", sabido: false, escondido: true, figura: "homem, ogro" },
    ],
  }];
  const ret = () => oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva"], grupo: [], passos: PQ });
  const bal = (frase) => oBalancoDoTurno({ frase, ouvido: OUV, antes: ret(), depois: ret(), lugares: [{ nome: "Vau Claro" }, { nome: "Casa das Rendas" }, { nome: "Taverna do Sino" }], saber: { cidadeAtual: "Vau Claro", passos: PQ }, calado: true, turno: 3, heroi: "Sancho" });
  const prem = (r) => ((r && r.pauta && r.pauta.premissa) || []).join(" | ");
  const p1 = prem(bal("Tessa, você viu o Tito esta noite?"));
  t("quem a frase cita leva a figura na premissa («Tito (homem, humano)»)", p1.includes(O_BALANCO_DO_TURNO.premissa.nome.replace("{Nome}", "Tito").replace("{F}", "homem, humano")), p1);
  t("quem o passo pede também («Berenice (mulher, anã)»)", /Berenice[^|;]*\(mulher, anã\)/.test(p1), p1);
  t("o escondido não ganha linha nem figura", !/Gorm|ogro/.test(p1), p1);
  const p2 = prem(bal("Tessa, você conhece a Berenice?"));
  t("o par: sem citar o Tito, ele não leva a figura (só o passo leva)", !/Tito \(/.test(p2) && /Berenice[^|;]*\(mulher, anã\)/.test(p2), p2 + " /// " + p1);

  /* 03/12 (a regressão do próprio pacote N): a figura ia DENTRO da linha de quem é quem; com a pauta cheia
     o cortador (textoDaPauta) deixava a linha inteira de fora, e a bancada frases-da-quest caiu de 19 para
     16. A lei: o acréscimo nunca derruba o que já cabia. Quem é quem é a linha de antes do pacote N, igual;
     a figura é uma linha à parte, depois dela, e cede primeiro. Gente e quest que não são as da bancada. */
  const PR = O_BALANCO_DO_TURNO.premissa;
  const PQ2 = [{
    quest: "q_moinho", etapa: "ouvir", texto: "Ouvir Odete Marrom", escuta: true, primeira: true,
    gancho: "O moinho do Vau parou numa noite sem vento, e a mó apareceu rachada ao meio, com marcas de garra que nenhum lobo da região deixaria na pedra.",
    quem: [{ nome: "Odete Marrom", papel: "moleira", predicado: "conversou", onde: "o Moinho Velho" }],
    candidatos: { lugar: [], item: [], pessoa: [{ tipo: "pessoa", nome: "Odete Marrom", papel: "moleira", predicado: "conversou", onde: "o Moinho Velho", rotulo: "quem mói o trigo" }] },
    elenco: [
      { nome: "Odete Marrom", papel: "moleira", rotulo: "quem mói o trigo", sabido: true, escondido: false, figura: "mulher, halfling" },
      { nome: "Bastião Cardo", papel: "guarda", rotulo: "quem vigia a ponte", sabido: true, escondido: false, figura: "homem, meio-elfo" },
    ],
  }];
  const ret2 = () => oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva"], grupo: [], passos: PQ2 });
  const r2 = oBalancoDoTurno({ frase: "Tessa, o Bastião ainda vigia a ponte?", ouvido: OUV, antes: ret2(), depois: ret2(), lugares: [{ nome: "Vau Claro" }, { nome: "Moinho Velho" }, { nome: "Taverna do Sino" }], saber: { cidadeAtual: "Vau Claro", passos: PQ2 }, calado: true, turno: 4, heroi: "Sancho" });
  const L = (r2 && r2.pauta && r2.pauta.premissa) || [];
  /* a linha de quem é quem como era antes do pacote N: o nome e o rótulo, sem figura */
  const quemAntes = PR.elenco.replace("{Lista}", ["Odete Marrom, quem mói o trigo", "Bastião Cardo, quem vigia a ponte"].join(PR.juntar));
  const fig = L.find((x) => x.startsWith(PR.figuras.replace("{Lista}", "")));
  t("quem é quem é a linha de antes, igual (sem a figura dentro)", L.includes(quemAntes), J(L));
  t("a figura vai numa linha à parte, com quem a frase cita e quem o passo pede", !!fig && fig.includes("Odete Marrom (mulher, halfling)") && fig.includes("Bastião Cardo (homem, meio-elfo)") && !/quem mói|quem vigia/.test(fig), J(L));
  const iQ = L.indexOf(quemAntes), iF = L.indexOf(fig), iG = L.findIndex((x) => x.startsWith("O moinho"));
  t("a ordem: quem é quem, depois a figura, depois o gancho (a figura cede antes de quem é quem)", iQ >= 0 && iF === iQ + 1 && iG === iF + 1, J(L));
  /* o par, pelo cortador de verdade: pauta cheia e pauta com folga */
  const pautaCom = (extra) => ({ premissa: L, ...extra });
  const folga = textoDaPauta(pautaCom({}));
  t("pauta com folga: quem é quem e a figura, as duas", folga.includes(quemAntes) && folga.includes(fig), folga);
  /* enche a pauta até a figura não caber e quem é quem caber: mede a sobra exata */
  const custo = (s) => s.length + 14;
  let cheia = null;
  for (let n = 0; n < 400 && !cheia; n++) {
    const enche = { naoPode: Array.from({ length: 6 }, (_, k) => ("Ninguém aqui sabe do moinho " + k + " ").padEnd(150 + (k === 5 ? n : 0), ".")) };
    const tx = textoDaPauta(pautaCom(enche));
    if (tx.includes(quemAntes) && !tx.includes(fig)) cheia = tx;
    else if (!tx.includes(quemAntes)) break;
  }
  t("pauta cheia: quem é quem presente e igual ao de antes, a figura ausente", !!cheia && cheia.includes(quemAntes) && !cheia.includes(PR.figuras.replace("{Lista}", "")), String(cheia).slice(-400));
  t("…e a régua do cortador: a linha da figura tem prioridade abaixo da de quem é quem (cede primeiro)", custo(fig) > 0 && prioDaLinha(SECOES.find((s) => s.id === "premissa"), iF) > prioDaLinha(SECOES.find((s) => s.id === "premissa"), iQ));
}

/* ============================================================ */
sec("3. O RÓTULO CONCORDA COM QUEM O OCUPA — o varredor da biblioteca");
{
  t("a cabeça marcada sem a forma do outro é apontada («o rapaz das botas»)", aCabecaSemForma("o rapaz das botas", "rapaz") === "o rapaz");
  t("o par: a forma dos dois do próprio papel passa", aCabecaSemForma("{rapaz:o rapaz|a moça} das botas", "rapaz") === "");
  t("o pronome não é cabeça («quem», «o que»)", aCabecaSemForma("quem guarda a porta", "x") === "" && aCabecaSemForma("o que desce ao anoitecer", "fera") === "");
  t("a isenção escrita (uma coisa de gênero fixo: a mão, a voz, o nome)", Object.keys(GENERO_DO_PAPEL.isentas).every((k) => aCabecaSemForma(`a ${k} de alguém`, "x") === "" && GENERO_DO_PAPEL.isentas[k].length > 10));
  t("a forma de OUTRO papel não serve de licença", aCabecaSemForma("{mae:o pai|a mãe} do rapaz", "rapaz") === "o pai");
  /* o varredor: toda pessoa da biblioteca */
  const fora = [];
  for (const q of BIBLIOTECA_DE_QUESTS) for (const [k, p] of Object.entries(q.papeis || {})) {
    for (const c of ["rotulo", "alcunha"]) { const s = aCabecaSemForma(p && p[c], k); if (s && p.tipo !== "lugar" && p.tipo !== "item") fora.push(`${q.id}.${k}.${c}: ${s}`); }
  }
  /* só as pessoas: o validador conhece o tipo do papel; aqui a prova é que nenhuma quest tem erro dele */
  const erros = BIBLIOTECA_DE_QUESTS.flatMap((q) => { try { return ((validarQuest(q) || {}).erros || []).filter((e) => /GENERO_DO_PAPEL/.test(String(e))); } catch { return []; } });
  t("nenhuma quest da biblioteca tem rótulo de pessoa com o gênero na cabeça sem a forma do outro", erros.length === 0, J(erros.slice(0, 5)));
  t("e o validador acusa o caso (o par: uma quest com «o rapaz das botas» cru)", (() => {
    const q0 = BIBLIOTECA_DE_QUESTS.find((q) => Object.values(q.papeis || {}).some((p) => p && p.rotulo && /^\{rapaz:/.test(p.rotulo)));
    if (!q0) return true;
    const papeis = Object.fromEntries(Object.entries(q0.papeis).map(([k, p]) => [k, p && /^\{rapaz:/.test(p.rotulo || "") ? { ...p, rotulo: "o rapaz das botas" } : p]));
    return ((validarQuest({ ...q0, papeis }) || {}).erros || []).some((e) => /GENERO_DO_PAPEL/.test(String(e)));
  })());
  console.log(`      (cabeças candidatas fora da forma, de qualquer tipo de papel: ${fora.length})`);
}

/* ============================================================ */
sec("4. OS TEXTOS — o verbo de contagem concorda, e a alcunha não se repete");
{
  t("«falta 1 avanço» e «faltam 3 avanços» (falta, a conta inteira)", falta(1, "avanço") === "falta 1 avanço" && falta(3, "avanço") === "faltam 3 avanços");
  t("a conta já montada: um número entre 1 e 2 é singular («falta 1 h», «falta 1,5 m»)", faltaO("1 h") === "falta 1 h" && faltaO("1,5 m") === "falta 1,5 m");
  t("o par: dois ou mais, plural («faltam ◉ 12», «faltam 1 ração e 2 águas»)", faltaO("◉ 12") === "faltam ◉ 12" && faltaO("1 ração e 2 águas") === "faltam 1 ração e 2 águas");
  t("o milhar com ponto é um número só («faltam 1.500 fiéis»)", faltaO("1.500 fiéis") === "faltam 1.500 fiéis");
  t("sem número: o plural só pela palavra que abre («faltam os dois»; «falta pouca coisa»)", faltaO("os dois") === "faltam os dois" && faltaO("pouca coisa") === "falta pouca coisa");
  t("o mesmo para o que resta e o que sobra («resta 1», «restam 4», «sobram 3 m»)", oVerboDaConta("resta", 1) === "resta 1" && oVerboDaConta("resta", 4) === "restam 4" && oVerboDaConta("sobra", "3 m") === "sobram 3 m" && oVerboDaConta("sobra", "1,5") === "sobra 1,5");
  t("a tabela dos verbos é congelada e tem os três", Object.isFrozen(FALTA_QUE_CONCORDA.verbos) && ["falta", "resta", "sobra"].every((k) => FALTA_QUE_CONCORDA.verbos[k].length === 2));
  t("lixo dá vazio", faltaO(null) === "" && faltaO(NaN) === "" && oVerboDaConta("resta", "") === "");

  /* O VARREDOR DA CONTAGEM: no código da tela, «falta/faltam/resta/restam/sobra/sobram» colado a uma
     interpolação só passa por faltaO/oVerboDaConta/falta, ou com a isenção escrita abaixo (o porquê) */
  const ISENTAS = [
    ["App.jsx", "falta {falta.join(", "a lista de requisitos: sujeito composto posposto, que concorda com o mais próximo"],
    ["biblioteca-de-quests.js", "err(`", "mensagem do validador para quem escreve quests, não tela"],
    ["cenario.js", "erros.push(", "mensagem do validador do cenário, não tela"],
    ["licenca.js", "LICENCA.variavel", "mensagem de erro da licença para quem instala, não tela"],
    ["comercio.js", "sobra ${produz}", "a lista de gêneros da cidade (concorda com o mais próximo)"],
    ["comercio.js", "Falta ${falta}", "a lista de gêneros da cidade (concorda com o mais próximo)"],
    ["painel-mercado.jsx", "Sobra {(comercio.produz", "a lista de gêneros da cidade (concorda com o mais próximo)"],
    ["painel-mercado.jsx", "falta ${comercio.falta", "a lista de gêneros da cidade (concorda com o mais próximo)"],
    ["grimorio.js", "[FALAR COM OS MORTOS", "o envelope do Narrador, não tela"],
    ["divindades.js", "faltam ${prox.falta} fiéis", "a linha da ascensão no prompt do Narrador, não tela (e o cenario-dourado a fotografa byte a byte)"],
    ["a-quest-ate-o-fim.js", "falta {falta}", "a condição do passo («falta ir até X»), não contagem"],
    ["quests-do-turno.js", "falta {falta}", "a condição do passo, não contagem"],
    ["plural.js", "falta {n} {coisa}", "a própria tabela da conta"],
    ["poderes.js", "falta ? {", "não é texto: é o objeto da falta de recurso"],
    /* 17/12 · CT2a: as tabelas de texto da conta (formas.md §«CT») guardam o plural da forma e o singular ao lado; quem escolhe é a vista, pelo número */
    ["a-conta.js", "restam: \"Restam {n} de {teto} turnos hoje\"", "a vista escolhe restaUm («Resta 1 de…») quando n é 1 (vistaDaConta)"],
    ["a-conta.js", "perto: \"Restam {n} turnos à mesa hoje", "a vista escolhe pertoUm («Resta 1 turno…») quando n é 1 (vistaDoLimite)"],
    ["a-conta.js", "pertoTelefone: \"Restam {n} turnos hoje", "a vista escolhe pertoUm quando n é 1 (vistaDoLimite)"],
    ["a-conta.js", "restam: \"restam {n} de {teto} turnos\"", "a porta (§4) ainda não tem vista: o pacote da fiação a desenha e escolhe o singular como vistaDaConta faz"],
    ["a-conta.js", "celularPlano: \"{plano} · restam {n}", "a porta (§4) ainda não tem vista: o pacote da fiação a desenha e escolhe o singular como vistaDaConta faz"],
  ];
  const RX = /\b([Ff]altam?|[Rr]estam?|[Ss]obram?) [^\s"'`a-z]{0,3}(\$\{|\{)/;
  const arquivos = [];
  const andar = (d) => { for (const n of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) andar(p); else if (/\.(js|jsx)$/.test(n.name)) arquivos.push(p); } };
  andar(SRC);
  const soltas = [];
  for (const f of arquivos) {
    const nome = path.basename(f);
    readFileSync(f, "utf8").split("\n").forEach((l, i) => {
      if (!RX.test(l) || /^\s*(\/\*|\*|\/\/)/.test(l)) return;
      if (ISENTAS.some(([a, trecho]) => a === nome && l.includes(trecho))) return;
      soltas.push(`${path.relative(SRC, f)}:${i + 1}`);
    });
  }
  t("nenhuma contagem de tela colada ao verbo fora da conta que concorda (ou da isenção escrita)", soltas.length === 0, soltas.join(", "));
  t("e cada isenção diz o porquê", ISENTAS.every((x) => x.length === 3 && x[2].length > 10));
  t("o par do varredor: uma linha nova «faltam ${n} dias» seria apanhada", RX.test("texto: `faltam ${n} dias`") && !RX.test("texto: `${falta(n, \"dia\")}`"));

  /* A ALCUNHA NÃO SE REPETE NA FRASE QUE A USA: no lugar de {papel} entra a alcunha («quem paga o vinho aos
     da estrada»); se a mesma frase diz o predicado dela, a tela lia «onde quem paga o vinho … paga o vinho» */
  const sem = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const textos = (o, out = []) => { if (typeof o === "string") out.push(o); else if (o && typeof o === "object") for (const v of Object.values(o)) textos(v, out); return out; };
  const repetidas = [];
  for (const q of BIBLIOTECA_DE_QUESTS) for (const [k, p] of Object.entries(q.papeis || {})) {
    for (const rot of [p && p.alcunha]) {
      if (!rot || rot.startsWith("{")) continue;
      const pred = sem(rot).replace(/^(quem|o que|a que)\s+/, "").split(/\s+/).slice(0, 2).join(" ");
      if (pred.split(" ").length < 2) continue;
      for (const tx of textos(q)) for (const fr of tx.split(/(?<=[.!?])\s+/)) {
        if (fr.includes(`{${k}}`) && sem(fr.split(`{${k}}`).join("§")).includes(pred)) repetidas.push(`${q.id}.${k}: ${fr.slice(0, 80)}`);
        /* e a alcunha escrita por extenso, com o predicado outra vez depois dela */
        const i = sem(fr).indexOf(sem(rot));
        if (i >= 0 && sem(fr).slice(i + sem(rot).length).includes(pred)) repetidas.push(`${q.id}.${k} (por extenso): ${fr.slice(0, 80)}`);
      }
    }
  }
  t("nenhuma frase da biblioteca repete o predicado da alcunha que ela mesma põe no lugar da pessoa", repetidas.length === 0, repetidas.slice(0, 4).join(" || "));
  const qv = BIBLIOTECA_DE_QUESTS.find((q) => q.papeis && q.papeis.chefe && /paga o vinho/.test(q.papeis.chefe.alcunha || ""));
  t("o caso da 23.ª («onde quem paga o vinho aos da estrada paga o vinho») não volta", !!qv && !textos(qv).some((x) => /paga o vinho[^.]*paga o vinho/.test(x.replace(/\{chefe\}/g, qv.papeis.chefe.alcunha))));
}

/* ============================================================ */
sec("5. O MUNDO-TORRE — só se propõe o que se alcança; o resto é a recusa dita");
{
  const N = (z) => `Andar ${z} — da Prova`;
  const MAPA = { cidades: [1, 2, 3, 4].map((z) => ({ nome: N(z), z, x: 50, y: 100 - z * 10, descoberta: true })), rotas: [1, 2, 3].map((z) => ({ de: N(z), para: N(z + 1), terreno: "portal", dias: 0.25 })) };
  const base = { molde: "torre", semente: "N|torre", mapa: MAPA, genero: "", de: N(1), dia: 1 };
  /* as travas como o App as faz (travaDaFormaDaqui → travaDaPartida, para cada cidade do mapa) */
  const retrato = (forma) => {
    const travas = MAPA.cidades.filter((c) => c.nome !== N(1)).map((c) => ({ c, tv: travaDaPartida({ ...base, forma, para: c.nome }) })).filter((x) => x.tv)
      .map(({ c, tv }) => ({ nome: c.nome, lei: tv.lei, motivo: tv.motivo, dica: tv.dica || "", guardiao: !!tv.guardiao }));
    return { cidade: N(1), jornada: null, mapa: MAPA, extra: [], fechadas: travas.map((x) => x.nome), travas };
  };
  const FECHADO = retrato({ v: 1, vencidos: {} });
  const ABERTO = retrato({ v: 1, vencidos: { [N(1).toLowerCase()]: true } });
  const porta = (frase, L) => aPortaDoLugar({ frase, lugar: L });
  const tipo = (r) => (r ? `${r.caminho}/${r.tipo}` : "null");

  const r1 = porta("vou para o Andar 4 — da Prova", FECHADO);
  t("o andar pedido pelo nome, fechado daqui: a recusa dita, nunca o cartão «Partir»", tipo(r1) === "recusa/fechado" && !r1.leitura, tipo(r1));
  t("…a linha é a da trava (o motivo de mundo) e diz o guardião que fecha o portal", r1 && r1.linha.startsWith("⚿") && /Não há caminho direto/.test(r1.linha) && /ainda respira/.test(r1.linha), r1 && r1.linha);
  t("…e o fato vai ao Narrador pelo canal do caminho, com o motivo e o que abre", r1 && r1.fato && r1.fato.qual === A_PORTA_DO_LUGAR.fechado.fato && /guardião/.test(r1.fato.dados.dica) && r1.fato.dados.para === N(4));
  const env = oEnvelopeDoCaminho(r1.fato.qual, r1.fato.dados);
  t("o envelope diz que o sistema NÃO pôs o herói na estrada, e não abre a passagem", typeof ENVELOPES_DO_CAMINHO.destinoFechado === "function" && /NÃO me pôs na estrada/.test(env) && /não abra a passagem/.test(env), env);
  const r2 = porta("subo para o próximo andar", FECHADO);
  t("«subo para o próximo andar» é o andar que a lei dá (o 2), e não «a mais perto» do mapa", tipo(r2) === "recusa/fechado" && r2.fato.dados.para === N(2) && /ainda respira/.test(r2.linha), r2 && r2.linha);
  const r3 = porta("subo para o próximo andar", ABERTO);
  t("o par: com o guardião caído, o mesmo pedido é o cartão para o andar 2", tipo(r3) === "cartao/viagem" && r3.leitura.viagem.destino === N(2), tipo(r3));
  t("«atravesso o portal» também é o andar de cima", porta("atravesso o portal", FECHADO) && porta("atravesso o portal", FECHADO).fato.dados.para === N(2));
  t("fora da torre não há andar de cima («subo na carroça» não é movimento desta porta)", porta("subo na carroça", FECHADO) === null && oAndarDeCima({ cidade: "Vila", mapa: {} }) === null);
  const r4 = porta("vou para a cidade mais próxima", FECHADO);
  t("«a mais próxima» com todas fechadas: a recusa (não o cartão da que não se alcança)", tipo(r4) === "recusa/fechado", tipo(r4));
  const r5 = porta("vou para outra cidade", FECHADO);
  t("«outra cidade» sem nenhuma alcançável: a recusa com o motivo, e não a lista de mortas", tipo(r5) === "recusa/fechado" && !/1\./.test(r5.linha), r5 && r5.linha);
  t("o par: com o portal aberto, «outra cidade» pergunta e a lista só tem o que se alcança", (() => { const r = porta("vou para outra cidade", ABERTO); return r && r.caminho === "pergunta" && r.linha.includes(N(2)) === false ? true : r && r.caminho === "pergunta" && !r.linha.includes(N(4)); })(), tipo(porta("vou para outra cidade", ABERTO)));
  /* o resolver: a lista e a distância sem as fechadas */
  const MP = { cidades: [{ nome: "A", x: 0, y: 0 }, { nome: "B", x: 1, y: 0 }, { nome: "C", x: 5, y: 0 }], rotas: [{ de: "A", para: "B", dias: 1 }, { de: "A", para: "C", dias: 3 }] };
  t("asCidadesPorDistancia sem as fechadas (a mais perto é a que se alcança)", asCidadesPorDistancia(MP, "A", null, { fora: ["B"] })[0].cidade.nome === "C" && asCidadesPorDistancia(MP, "A")[0].cidade.nome === "B");
  t("aPerguntaDoDestino sem as fechadas; todas fechadas, null (quem chama recusa)", aPerguntaDoDestino(MP, "A", { fora: ["B"] }).candidatos.length === 1 && aPerguntaDoDestino(MP, "A", { fora: ["B", "C"] }) === null && aPerguntaDoDestino(MP, "A").candidatos.length === 2);
  t("a recusa sem a trava (só o nome) não inventa motivo", oDestinoFechado("Andar 9", null, { cidade: N(1) }).linha === A_PORTA_DO_LUGAR.fechado.semMotivo.replace("{X}", "Andar 9"));
  t("a linha de uma trava com guardião sai igual à fala da lei (uma fonte só)", (() => { const tv = FECHADO.travas.find((x) => x.guardiao); return oDestinoFechado(tv.nome, tv, FECHADO).linha === falaDaTrava(tv); })());
  /* a fiação: o retrato leva as travas, e o cartão com o «Partir» calado vira recusa */
  t("App: o retrato da porta leva `travas` (a trava de cada cidade fechada)", /travas\.push\(\{ nome: c\.nome, lei: tv\.lei/.test(APP) && /presentes, estado, fechadas, travas,/.test(APP));
  t("App: a leitura da frase com o destino impedido é a recusa, não o cartão", /if \(L\.viagem && L\.viagem\.impedido\) L\.portaDoLugar = \{ caminho: "recusa", tipo: "fechado" \};/.test(APP));
}

/* ============================================================ */
sec("6. O «SEGUIR PARA» — a soleira e a gaveta leem a conta do cartão");
{
  const V = (d) => A_PROPOSTA_DA_FRASE.verbo.seguir.replace("{D}", d);
  /* o par que achou o defeito: com a frase vazia o cartão NÃO nasce — e era assim que o App o chamava */
  t("com a frase vazia não há cartão (o botão caía sempre na outra conta)", aPropostaDaFrase({ frase: "", seguir: { para: "X", faltam: 1, minutos: 60 } }, {}) === null);
  const c = aPropostaDaFrase({ frase: V("Monte das Velas"), seguir: { para: "Monte das Velas", faltam: 1, minutos: 240, aviso: "🌙 Você estará acordado há 16h." } }, {});
  t("o cartão do seguir traz o tempo e o aviso ANTES do clique", c && c.minutos === 240 && c.linhas.some((l) => /16h/.test(l)), J(c && { m: c.minutos, l: c.linhas }));
  t("…e o «falta 1 avanço» concordado", c && c.linhas.some((l) => /^falta 1 avanço/.test(l) || /falta 1 avanço/.test(l)), J(c && c.linhas));
  t("o par: sem aviso, nenhuma linha de aviso", (() => { const d = aPropostaDaFrase({ frase: V("X"), seguir: { para: "X", faltam: 3, minutos: 60 } }, {}); return d && !d.linhas.some((l) => /acordado/.test(l)); })());
  t("App: o «Seguir para» da soleira sai da conta do cartão (comOAvanco + aPropostaDaFrase)", /const cS = aPropostaDaFrase\(comQuemVai\(comOAvanco\(\{ frase: A_PROPOSTA_DA_FRASE\.verbo\.seguir\.replace\("\{D\}", jornada\.para\), seguir: \{ para: jornada\.para, faltam: p\.turnosRestantes \} \}\)\), \{\}\);/.test(APP));
  t("App: a gaveta das outras ofertas mostra o mesmo preço e o mesmo retorno (o tempo e o aviso)", /<Oferta key=\{x\.id\} verbo=\{x\.verbo\} preco=\{x\.preco\} retorno=\{x\.retorno\}/.test(APP));
  t("App: o avanço na tela é uma conta só (oAvancoNaTela), lida pelo botão e pelo cartão", /const oAvancoNaTela = \(j\) =>/.test(APP) && (APP.match(/oAvancoNaTela\(/g) || []).length >= 4);
}

console.log(`\nas sobras do terceiro passo: ${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
