/* A DECISÃO É DO SISTEMA (03/12/2026, Pacote P do lote da 21.ª, depois da
   24.ª sessão) — motor/a-quest-ate-o-fim.js (aCartaDaFrase, asFigurasDaEscolha,
   A_QUEST_ATE_O_FIM.carta: `oracoes`, `peloQueE`, `naoAgem`) e o-ouvido.js
   (`gente`, `maoQueMudaDeDono`, a regra «a pessoa por objeto»).

   A 24.ª jogou uma decisão de duas cartas sobre uma PESSOA, uma delas
   negativa, e a frase escrita com palavras próprias falhou duas vezes: a
   negação da frase anulava a escolha (e a carta era ela mesma uma negação),
   «a menina» não era a pessoa da carta, a troca e o «levar alguém» ficavam
   com a frase, e a pessoa saiu como coisa («Você não tem menina»). Esta suíte
   NÃO usa a quest nem a gente da sessão, nem as da bancada: as classes provam-
   se nas outras quests da biblioteca e em escolhas montadas aqui.
   §1 o alcance do «não» — a frase com negação que escolhe × a que nega a carta;
   §2 a pessoa pelo que é — a idade, o sexo, a espécie, o pronome; e a figura;
   §3 o ato sobre a gente das cartas × a fala, a pergunta, o olhar;
   §4 o verbo de troca ou de levar que é a carta × a troca de verdade; a
      pessoa nunca é coisa (o ouvido);
   §5 a varredura da biblioteca: a paráfrase de cada carta, montada por regra;
   §6 a fiação no App, o lixo e o determinismo. */
import fs from "node:fs";
import { A_QUEST_ATE_O_FIM, aCartaDaFrase, asFigurasDaEscolha, quemFicaComAFrase } from "../src/motor/a-quest-ate-o-fim.js";
import { BIBLIOTECA_DE_QUESTS, PAPEIS_DA_QUEST, IDADES_DO_PAPEL, vereditoDaEscolha } from "../src/biblioteca-de-quests.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { aRespostaDoMestre } from "../src/a-regra-do-improviso.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const SESSAO = /hilda|varek|quimera|pao_que_sai|o_livro_dos_nomes/i;

/* ---------------- a escolha aberta de uma quest da biblioteca ----------------
   Os papéis com nomes inventados e o sexo dito no registo; as etapas antes da escolha feitas, e o herói já
   frente a frente com a gente da quest (o clímax que as escolhas pedem). */
const NOMES = ["Brann", "Selma", "Odo", "Ilse", "Garrick", "Mira", "Tomas", "Yara", "Edda", "Hal"];
const SEXO = { Brann: "homem", Selma: "mulher", Odo: "homem", Ilse: "mulher", Garrick: "homem", Mira: "mulher", Tomas: "homem", Yara: "mulher", Edda: "mulher", Hal: "homem" };
const ficha = (id) => BIBLIOTECA_DE_QUESTS.find((q) => q.id === id);
function aberta(id, chave) {
  const F = ficha(id);
  const papeis = {}; let i = 0;
  for (const [p, d] of Object.entries(F.papeis)) {
    const tipo = PAPEIS_DA_QUEST[d.de].tipo;
    const nome = tipo === "pessoa" ? NOMES[i++ % NOMES.length] : tipo === "lugar" ? "Vau de " + p : "o " + p;
    papeis[p] = { nome, cidade: "Pedra Alta", tipo, id: (tipo === "pessoa" ? "npc|" : "x|") + nome, ...(tipo === "pessoa" ? { local: "Praça da Pedra", genero: SEXO[nome] } : {}) };
  }
  const ord = F.etapas.map((x) => x.id); const etapa = F.escolhas[chave].etapa; const ix = ord.indexOf(etapa);
  const feitas = {}, acesas = {};
  ord.slice(0, ix).forEach((x) => { feitas[x] = { dia: 1 }; acesas[x] = 1; });
  acesas[etapa] = 1;
  const R = { v: 1, id: F.id, tipo: F.tipo, inicio: 1, ultimoAvanco: 1, papeis, feitas, escolhas: {}, acesas, reviravoltas: [], consequencias: [], estado: "aberta" };
  const pessoas = {};
  for (const p of Object.values(papeis)) if (p.tipo === "pessoa") pessoas[p.id] = { nome: p.nome, encontrado: { dia: 1, como: "encontro" } };
  const estado = { dia: 1, personagem: { moedas: 500 }, factos: garantirFactos({ pessoas }) };
  const v = vereditoDaEscolha(F, R, chave, { estado });
  if (!v) return null;
  const e = { quest: F.id, titulo: F.titulo, ...v };
  return { e, R, figuras: asFigurasDaEscolha(e, { registo: R, estado, mundo: {} }) };
}
const ler = (f) => oOuvido(f, {});
const carta = (a, f, extra) => aCartaDaFrase(f, a.e, { figuras: a.figuras, leitura: ler(f), ...(extra || {}) });
const marca = (r, id) => !!(r && r.tipo === "marca" && r.opcao === id);
const pergunta = (r, ids) => !!(r && r.tipo === "pergunta" && ids.every((x) => r.opcoes.includes(x)));

/* uma escolha montada aqui (nenhuma ficha da biblioteca): a gente das cartas com a figura dita */
const E1 = {
  quest: "inventada", titulo: "O Menino do Moleiro", chave: "destino",
  quem: { menino: ["Tobias", "o menino do moleiro"], viuva: ["Dona Irma"], lobo: ["o que uiva no vale"] },
  opcoes: [
    { id: "abrigar", texto: "Levar Tobias para a casa de Dona Irma, e nunca mais o deixar sozinho", ganha: "Tobias dorme sob um teto.", custa: "O moleiro não perdoa.", papeis: ["menino", "viuva"] },
    { id: "entregar", texto: "Entregar Tobias ao moleiro, e voltar para a estrada", ganha: "O moleiro paga.", custa: "Tobias chora.", papeis: ["menino"] },
    { id: "cacar", texto: "Caçar o que uiva no vale antes que desça", ganha: "O vale dorme.", custa: "A noite é longa.", papeis: ["lobo"] },
  ],
};
const F1 = { menino: { idade: "crianca", sexo: "m", especie: "" }, viuva: { idade: "", sexo: "f", especie: "" }, lobo: { idade: "", sexo: "", especie: "fera" } };
const c1 = (f, extra) => aCartaDaFrase(f, E1, { figuras: F1, leitura: ler(f), ...(extra || {}) });
/* duas pessoas do mesmo sexo nas cartas: o pronome não aponta para nenhuma */
const E2 = {
  quest: "inventada2", titulo: "Os Dois Irmãos", chave: "qual",
  quem: { velho: ["Anselmo"], filho: ["Rui"] },
  opcoes: [
    { id: "pai", texto: "Levar Anselmo de volta à aldeia", papeis: ["velho"] },
    { id: "filho", texto: "Levar Rui de volta ao quartel", papeis: ["filho"] },
  ],
};
const F2 = { velho: { idade: "", sexo: "m", especie: "" }, filho: { idade: "", sexo: "m", especie: "" } };

/* ============================================================ */
sec("§1 O ALCANCE DO «NÃO»: a frase com negação que escolhe × a que nega a carta");
{
  const segredo = aberta("o_sangue_do_outro_lado", "segredo");
  t("«nunca conto a ninguém quem abriu a porta» é a carta que nega («calar»)", marca(carta(segredo, "Aceito o que ele sabe, e nunca conto a ninguém quem abriu a porta."), "calar"), J(carta(segredo, "Aceito o que ele sabe, e nunca conto a ninguém quem abriu a porta.")));
  t("«não conto nada» também: o «não» concorda com o «nunca contar» da carta", marca(carta(segredo, "Não conto nada a ninguém."), "calar"), J(carta(segredo, "Não conto nada a ninguém.")));
  t("o par: «conto que foi ele quem abriu a porta» é a carta que conta", marca(carta(segredo, "Recuso, e conto que foi ele quem abriu a porta."), "contar"), J(carta(segredo, "Recuso, e conto que foi ele quem abriu a porta.")));
  const cartas = aberta("as_maos_que_curam", "segredo");
  t("«guardo as cartas e não digo a ninguém» é «guardar» (a carta diz «e não dizer a ninguém»)", marca(carta(cartas, "Guardo as cartas comigo, e não digo a ninguém que as tenho."), "guardar"), J(carta(cartas, "Guardo as cartas comigo, e não digo a ninguém que as tenho.")));
  t("«não queimo as cartas: levo-as para que as leia» nega uma carta e escolhe outra («contar»)", marca(carta(cartas, "Não queimo as cartas: levo-as para que as leia."), "contar"), J(carta(cartas, "Não queimo as cartas: levo-as para que as leia.")));
  t("o par: «não vou queimar as cartas», e mais nada — nega a carta, não escolhe nenhuma", carta(cartas, "Não vou queimar as cartas.") === null, J(carta(cartas, "Não vou queimar as cartas.")));
  const dados = aberta("os_dados_dele", "partida");
  t("«jogo para valer, e não aceito mais nada» é «jogar» (a carta acaba em «e não aceitar mais nada»)", marca(carta(dados, "Jogo para valer com os dados dele, e não aceito mais nada."), "jogar"), J(carta(dados, "Jogo para valer com os dados dele, e não aceito mais nada.")));
  const armas = aberta("as_armas_do_poco", "armas");
  t("«vendo as armas ao mercador que não faz perguntas» é «vender» (a carta: «que paga bem e não pergunta»)", marca(carta(armas, "Vendo as armas ao mercador que paga bem e não faz perguntas."), "vender"), J(carta(armas, "Vendo as armas ao mercador que paga bem e não faz perguntas.")));
  t("o par: «nunca vendo as armas» nega «vender», e não escolhe outra", carta(armas, "Nunca vendo as armas.") === null, J(carta(armas, "Nunca vendo as armas.")));
  const forca = aberta("o_enforcado_de_amanha", "forca");
  t("«não tiro o acusado da cela» nega «soltar» e não escolhe", carta(forca, "Não tiro o acusado da cela.") === null, J(carta(forca, "Não tiro o acusado da cela.")));
  t("o par: «tiro o acusado da cela esta noite» é «soltar»", marca(carta(forca, "Tiro o acusado da cela esta noite."), "soltar"), J(carta(forca, "Tiro o acusado da cela esta noite.")));
  /* a escolha montada: a carta negativa («e nunca mais o deixar sozinho») */
  t("montada · «levo o Tobias e nunca mais o deixo sozinho» é «abrigar»", marca(c1("Levo o Tobias comigo e nunca mais o deixo sozinho."), "abrigar"), J(c1("Levo o Tobias comigo e nunca mais o deixo sozinho.")));
  t("montada · «não deixo o Tobias com ninguém: levo-o à casa da Dona Irma» é «abrigar»", marca(c1("Não deixo o Tobias com o moleiro: levo-o para a casa da Dona Irma."), "abrigar"), J(c1("Não deixo o Tobias com o moleiro: levo-o para a casa da Dona Irma.")));
  t("montada · o par: «não entrego o Tobias ao moleiro», e mais nada — não escolhe", c1("Não entrego o Tobias ao moleiro.") === null, J(c1("Não entrego o Tobias ao moleiro.")));
  t("a marca `negada` do ouvido numa frase sem palavra de negação nega a frase inteira", aCartaDaFrase("Entrego o Tobias ao moleiro.", E1, { figuras: F1, leitura: { familia: "trocar", negada: true } }) === null && marca(aCartaDaFrase("Entrego o Tobias ao moleiro.", E1, { figuras: F1, leitura: { familia: "trocar" } }), "entregar"));
  t("a tabela: as orações e as negações vêm de tabela (o «não» do ouvido)", A_QUEST_ATE_O_FIM.carta.oracoes instanceof RegExp && O_OUVIDO.negacoes.includes("nunca") && !A_QUEST_ATE_O_FIM.carta.marcas.includes("negada"));
}

/* ============================================================ */
sec("§2 A PESSOA PELO QUE ELA É: a idade, o sexo, a espécie, o pronome");
{
  t("«o garoto» é o menino da carta, e «a velha senhora», a viúva: «abrigar»", marca(c1("Pego o garoto pela mão e o levo até a casa da senhora."), "abrigar"), J(c1("Pego o garoto pela mão e o levo até a casa da senhora.")));
  t("«agarro o menino»: um ato sobre a gente de duas cartas — o sistema pergunta qual", pergunta(c1("Agarro o menino com as duas mãos."), ["abrigar", "entregar"]), J(c1("Agarro o menino com as duas mãos.")));
  t("o par: «agarro a menina» — a carta nomeia um menino; ninguém das cartas, não é desta porta", c1("Agarro a menina com as duas mãos.") === null, J(c1("Agarro a menina com as duas mãos.")));
  const semSexo = { ...F1, menino: { idade: "crianca", sexo: "", especie: "" } };
  t("sem o sexo de quem ocupa o papel, a criança dita de qualquer jeito é ela", pergunta(aCartaDaFrase("Agarro a menina com as duas mãos.", E1, { figuras: semSexo, leitura: ler("Agarro a menina com as duas mãos.") }), ["abrigar", "entregar"]));
  t("«o bicho» é a fera da carta: pergunta, com a carta da caça", pergunta(c1("Amarro o bicho a uma árvore."), ["cacar"]), J(c1("Amarro o bicho a uma árvore.")));
  t("o par: sem a figura (a fera desconhecida), «o bicho» não aponta para ninguém", aCartaDaFrase("Amarro o bicho a uma árvore.", E1, { figuras: {}, leitura: ler("Amarro o bicho a uma árvore.") }) === null);
  t("«ele» é a única pessoa das cartas daquele sexo (a fera fica de fora): pergunta entre as do menino", pergunta(c1("Abraço ele com força."), ["abrigar", "entregar"]), J(c1("Abraço ele com força.")));
  t("o par: duas pessoas do mesmo sexo nas cartas — «ele» não aponta para nenhuma", aCartaDaFrase("Abraço ele com força.", E2, { figuras: F2, leitura: ler("Abraço ele com força.") }) === null);
  const desce = aberta("o_que_desce_ao_anoitecer", "destino");
  t("biblioteca · a figura da fera sai do papel do fio que só aceita bicho", desce && desce.figuras.fera && desce.figuras.fera.especie === "fera", J(desce && desce.figuras));
  t("biblioteca · «amarro o bicho e levo-o vivo até a praça» é «coleira»", marca(carta(desce, "Amarro o bicho e levo-o vivo até a praça."), "coleira"), J(carta(desce, "Amarro o bicho e levo-o vivo até a praça.")));
  t("biblioteca · «prendo a besta» toca a fera das três cartas: pergunta", pergunta(carta(desce, "Prendo a besta com uma corda."), ["aldeia", "coleira", "monte"]), J(carta(desce, "Prendo a besta com uma corda.")));
  const vida = aberta("a_vida_que_se_deve", "jura");
  t("asFigurasDaEscolha · o sexo vem de quem ocupa o papel (o registo diz «mulher»/«homem»)", vida && Object.values(vida.figuras).some((g) => g.sexo === "f" || g.sexo === "m"), J(vida && vida.figuras));
  t("asFigurasDaEscolha · lixo dá {}", J(asFigurasDaEscolha(null)) === "{}" && J(asFigurasDaEscolha({ quest: "nenhuma" })) === "{}" && J(asFigurasDaEscolha({ quest: "o_que_desce_ao_anoitecer" }, null)) !== "{}");
  /* a catraca da tabela: toda marca de criança da ficha (IDADES_DO_PAPEL) é uma palavra com que se fala dela */
  const P = A_QUEST_ATE_O_FIM.carta.peloQueE.idade.crianca;
  const todas = [...P.f, ...P.m, ...P.ambos];
  const faltam = IDADES_DO_PAPEL.crianca.marcas.filter((m) => !m.includes(" ") && !todas.includes(m));
  t("a tabela da criança cobre as marcas de IDADES_DO_PAPEL", faltam.length === 0, faltam.join(" "));
}

/* ============================================================ */
sec("§3 O ATO SOBRE A GENTE DAS CARTAS × A FALA, A PERGUNTA, O OLHAR");
{
  const pares = [
    ["Abraço o menino e não o largo.", true],
    ["Falo com o menino sobre o moleiro.", false],
    ["Olho para o menino de cima a baixo.", false],
    ["Mestre, o menino tem mais família na vila?", false],
    ["Tobias, venha comigo.", false],
    ["Escondo o menino atrás da carroça.", true],
  ];
  for (const [f, ato] of pares) {
    const r = c1(f);
    t(`${ato ? "ato" : "não é ato"} · «${f}» → ${ato ? "pergunta qual" : "não é desta porta"}`, ato ? pergunta(r, ["abrigar", "entregar"]) : r === null, J(r));
  }
  t("sem a leitura do ouvido: a fala entre aspas não é ato", aCartaDaFrase("«Vamos embora daqui», digo ao menino.", E1, { figuras: F1 }) === null);
  t("sem a leitura do ouvido: o vocativo («Tobias, …») não é ato", aCartaDaFrase("Tobias, segura a minha mão.", E1, { figuras: F1 }) === null);
  t("a pergunta da carta é a linha do sistema de sempre (⚑ Qual destas…), e não nomeia mecanismo", /^⚑ Qual destas você escolhe: «/.test((c1("Agarro o menino com as duas mãos.") || {}).linha || "") && !/sistema|porta|figura|papel/i.test((c1("Agarro o menino com as duas mãos.") || {}).linha || ""));
  t("o ato que só nega («não toco no menino») não pergunta", c1("Não toco no menino.") === null);
}

/* ============================================================ */
sec("§4 O VERBO DE TROCA OU DE LEVAR QUE É A CARTA × A TROCA DE VERDADE; A PESSOA NÃO É COISA");
{
  const trigo = aberta("o_celeiro_de_inverno", "trigo");
  t("a troca de verdade sobre a coisa das cartas («compro um saco de trigo ao mercador») é troca", carta(trigo, "Compro um saco de trigo ao mercador.") === null, J(carta(trigo, "Compro um saco de trigo ao mercador.")));
  t("o par: «dou o trigo a quem tem fome, de portas abertas» diz a carta, e não só a coisa: «abrir»", marca(carta(trigo, "Dou o trigo a quem tem fome, de portas abertas."), "abrir"), J(carta(trigo, "Dou o trigo a quem tem fome, de portas abertas.")));
  t("o verbo de levar que é a carta: «levo o Tobias à casa da Dona Irma» é «abrigar» (e não a porta do «levar alguém»)", marca(c1("Levo o Tobias à casa da Dona Irma."), "abrigar"));
  t("o verbo de troca que é a carta: «entrego o garoto ao moleiro» é «entregar»", marca(c1("Entrego o garoto ao moleiro."), "entregar"), J(c1("Entrego o garoto ao moleiro.")));
  const kc = c1("Agarro o menino com as duas mãos.");
  t("a troca que a porta nega fica com as cartas quando a frase é delas (pergunta); sem carta, a troca", quemFicaComAFrase({ troca: true, caminho: "nao" }, kc) === "carta" && quemFicaComAFrase({ troca: true, caminho: "nao" }, null) === "troca");
  /* o ouvido: o nome comum que diz uma pessoa nunca é coisa */
  const o1 = ler("Pego a menina pela mão e a tiro deste cais.");
  t("ouvido · «pego a menina pela mão…» não é troca, e a menina não é coisa", o1.familia !== "trocar" && !o1.coisa, J({ f: o1.familia, c: o1.coisa }));
  const o2 = ler("Vendo o rapaz ao capitão do navio.");
  t("ouvido · «vendo o rapaz» não é venda de coisa", o2.familia !== "trocar" && !o2.coisa, J({ f: o2.familia, c: o2.coisa }));
  const o3 = ler("Pego a corda.");
  t("ouvido · o par: «pego a corda» continua a pegar a corda", o3.familia === "trocar" && o3.coisa && /corda/.test(J(o3.coisa)));
  const o4 = ler("Pago o guarda.");
  t("ouvido · pagar alguém continua troca (a pessoa é a quem se paga)", o4.familia === "trocar" && o4.subtipo === "pagar", J({ f: o4.familia, s: o4.subtipo }));
  const cena = { pessoas: [{ nome: "Tobias", id: "npc|Tobias", vende: [] }, { nome: "Marta", id: "npc|Marta", vende: [{ item: "corda", preco: 3 }] }], heroi: { carrega: ["pão"], moeda: 20 } };
  const o5 = oOuvido("Pego o Tobias pelo braço.", cena);
  t("ouvido · alguém da cena pelo nome, por objeto do verbo de mão: não é troca", o5.familia !== "trocar", J({ f: o5.familia, s: o5.subtipo, c: o5.coisa }));
  const o6 = oOuvido("Dou ao Tobias o pão.", cena);
  t("ouvido · o par: a pessoa a quem se dá, com a coisa depois, continua troca", o6.familia === "trocar" && o6.coisa && /pão|pao/.test(J(o6.coisa)), J({ f: o6.familia, c: o6.coisa }));
  const o7 = oOuvido("Compro a corda da Marta.", cena);
  t("ouvido · o par: a compra da corda continua compra", o7.familia === "trocar" && o7.subtipo === "comprar", J({ f: o7.familia, s: o7.subtipo }));
  const rm = aRespostaDoMestre("Pego a menina pela mão e a tiro deste cais.", { heroi: { carrega: [] } });
  t("a regra do improviso não responde «não tem» a quem leva uma pessoa", rm.motivo !== "nao_tem" && rm.veredito === null, J(rm));
  t("a tabela: toda palavra de `gente` está em `naoECoisa`", O_OUVIDO.gente.every((w) => O_OUVIDO.naoECoisa.includes(w)) && O_OUVIDO.gente.includes("menina") && !O_OUVIDO.gente.includes("cavalo"));
}

/* ============================================================ */
sec("§5 A VARREDURA: cada carta de cada escolha aberta, dita por uma paráfrase montada por regra");
{
  /* a regra: o primeiro verbo (o infinitivo que abre a carta e cada oração) vai à primeira pessoa; a frase
     abre com «Decido:». A segunda volta troca o nome de quem a carta nomeia pela palavra da figura («o
     bicho», «a criança»). A paráfrase marca a própria carta ou pergunta com ela no páreo; nunca outra, e
     nunca sai desta porta (null) */
  const IRREG = { dizer: "digo", por: "ponho", fazer: "faço", ir: "vou", ter: "tenho", ver: "vejo", pedir: "peço", trazer: "trago", ficar: "fico", sair: "saio", ouvir: "ouço", dar: "dou" };
  const conj = (w) => { const s = w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); if (IRREG[s]) return IRREG[s]; return /(ar|er|ir)$/.test(s) ? w.slice(0, -2) + "o" : w; };
  const parafrase = (texto) => {
    const t0 = texto.replace(/^([^\s,]+)/, (m) => conj(m)).replace(/([,:]\s+(?:e\s+)?)([a-zà-ú]+(?:ar|er|ir))\b/gi, (m, a1, v) => a1 + conj(v)).replace(/(\se\s)([a-zà-ú]+(?:ar|er|ir))\b/gi, (m, a1, v) => a1 + conj(v));
    return "Decido: " + t0.charAt(0).toLowerCase() + t0.slice(1) + ".";
  };
  const P = A_QUEST_ATE_O_FIM.carta.peloQueE;
  const palavraDe = (g) => (g.especie ? "o " + P.especie[g.especie][0] : g.idade ? (g.sexo === "f" ? "a " + P.idade[g.idade].f[0] : g.sexo === "m" ? "o " + P.idade[g.idade].m[0] : "a " + P.idade[g.idade].ambos[0]) : null);
  let abertas = 0, n = 0, n2 = 0, sessao = 0;
  const nulas = [], outra = [], troca = [];
  for (const F of BIBLIOTECA_DE_QUESTS) for (const c of Object.keys(F.escolhas || {})) {
    if (SESSAO.test(F.id)) { sessao++; continue; }
    const a = aberta(F.id, c);
    if (!a || a.e.opcoes.length < 2) continue;
    abertas++;
    for (const o of a.e.opcoes) {
      const frases = [parafrase(o.texto)];
      /* a figura no lugar do nome */
      for (const [p, g] of Object.entries(a.figuras)) {
        const w = palavraDe(g);
        const nomes = (a.e.quem[p] || []).filter((x) => o.texto.includes(x));
        if (w && nomes.length) { frases.push(parafrase(o.texto.split(nomes[0]).join(w))); n2++; }
      }
      for (const f of frases) {
        n++;
        const r = carta(a, f);
        if (!r) nulas.push(`${F.id}/${c}/${o.id}: «${f}»`);
        else if (r.tipo === "marca" && r.opcao !== o.id) outra.push(`${F.id}/${c}/${o.id}→${r.opcao}`);
        else if (r.tipo === "pergunta" && !r.opcoes.includes(o.id)) outra.push(`${F.id}/${c}/${o.id}→?${r.opcoes}`);
        if (r && quemFicaComAFrase({ troca: true, caminho: "nao" }, r) !== "carta") troca.push(`${F.id}/${c}/${o.id}`);
      }
    }
  }
  console.log(`      · ${abertas} escolhas abertas (de duas cartas ou mais, fora a quest da sessão e a da bancada: ${sessao}), ${n} paráfrases (${n2} com a figura no lugar do nome)`);
  t("varredura · nenhuma paráfrase escolhe outra carta", abertas >= 40 && outra.length === 0, outra.join(" | "));
  t("varredura · nenhuma paráfrase sai desta porta (marca ou pergunta, sempre)", nulas.length === 0, nulas.slice(0, 6).join(" | "));
  t("varredura · nenhuma paráfrase vai à troca que a porta nega", troca.length === 0, troca.slice(0, 6).join(" | "));
  t("varredura · houve figuras a trocar pelo nome (a fera, a criança)", n2 >= 3, String(n2));
}

/* ============================================================ */
sec("§6 A FIAÇÃO NO APP, O LIXO E O DETERMINISMO");
{
  const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("App · a carta da frase leva a figura dos papéis (asFigurasDaEscolha, com o registo da quest e o mundo), dentro de calou",
    /figuras = asFigurasDaEscolha\(alvo, \{ registo, estado: E, mundo: mundoDoLivro\(\) \}\)/.test(APP) && /calou\("P · a figura dos papéis da escolha", e\)/.test(APP) && /aCartaDaFrase\(frase, alvo, \{ leitura: leitura \|\| null, figuras \}\)/.test(APP));
  t("lixo · aCartaDaFrase com figuras lixo não lança", aCartaDaFrase("Agarro o menino.", E1, { figuras: "x" }) !== undefined && aCartaDaFrase(null, E1, { figuras: F1 }) === null && aCartaDaFrase("Agarro o menino.", null, { figuras: F1 }) === null);
  const f = "Pego o garoto pela mão e o levo até a casa da senhora.";
  t("determinismo · a mesma frase dá o mesmo, sempre", J(c1(f)) === J(c1(f)) && J(c1("Agarro o menino com as duas mãos.")) === J(c1("Agarro o menino com as duas mãos.")));
  t("a suíte não usa a quest nem a gente da sessão", !SESSAO.test(J(E1) + J(E2) + NOMES.join(" ")));
}

console.log(`\n${bons} ok, ${maus} falha(s)`);
process.exit(maus ? 1 : 0);
