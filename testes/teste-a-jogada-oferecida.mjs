/* teste-a-jogada-oferecida.mjs (01/12/2026, lote Q — a 19.ª sessão jogada)

   A quest principal travou no último passo: a oferta do quadro («Apertar
   Wystan até falar — Intimidação», «Puxar pelo que se conta — Saberes») era
   relida como frase livre, perdia a perícia e a carta, e não virava nada.
   A classe: a oferta do sistema carrega a própria intenção até à resolução
   (src/a-jogada-oferecida.js).

   A régua corre o CATÁLOGO INTEIRO (toda quest, toda etapa, todo arco, três
   sementes), não os casos da sessão:
     §1 as tabelas;
     §2 toda carta que se vira, por todo jeito: a ficha nasce, o desafio é um
        dos do jeito, e o catálogo lido com a ficha dá a perícia DELE — nunca
        a que a frase sugere (o texto do jeito tem «sem ser visto», «falar»…);
     §3 longe da âncora: a linha diz onde se faz, e nada se rola; perto: o
        dado (ou a mão que paga, sem moeda nenhuma: a linha da bolsa);
     §4 depois do dado: a essencial vira SEMPRE (limpa no sucesso, com preço
        na falha — a regra de 14/11), a extra só no sucesso; o «se falhar»
        do chamado é o da carta da ficha;
     §5 a conversa com quem sabe: a carta de consulta, à frente da pessoa,
        pela leitura do ouvido — e só ela;
     §6 a tela: o jeito que não se faz aqui diz onde, e a peça mostra;
     §7 a fiação do App (a ficha no toque, antes do ouvido; a carta da ficha
        depois do dado; o chamado; a tela). */
import {
  A_JOGADA_OFERECIDA, aJogadaDoCaminho, aJogadaNaVez, aJogadaNoTurno, aCartaDaJogada, aCartaDaJogadaEmJogo,
  aConversaComQuemSabe, ondeSeFaz, oQuadroComOnde,
} from "../src/a-jogada-oferecida.js";
import { oQuadroDaQuest, virarCarta, oQuadroNaTela, CAMINHOS_DA_CARTA, CAMINHOS_DA_EXTRA } from "../src/quadro-da-quest.js";
import { linhaDoCaminho } from "../src/quadro-na-tela.js";
import { BIBLIOTECA_DE_QUESTS, abrirQuest, PAPEIS_DA_QUEST } from "../src/biblioteca-de-quests.js";
import { ESTRUTURAS } from "../src/historia.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { DESAFIOS, lerAcao, desafioPorId } from "../src/desafios.js";
import { readFileSync } from "node:fs";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const congelar = (o) => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(congelar); } return o; };

sec("§1 as tabelas");
{
  const A = A_JOGADA_OFERECIDA;
  t("a conversa percorre um jeito que existe na carta de pessoa", CAMINHOS_DA_CARTA.pessoa.some((c) => c.id === A.caminhoDaConversa));
  t("as famílias da conversa são famílias do ouvido", A.familiasDaConversa.every((f) => ["falar", "convencer"].includes(f)));
  t("as linhas de onde se faz cobrem as âncoras que não são abertas", ["pessoa", "lugar", "cidade"].every((k) => typeof A.linhas[k] === "string" && typeof A.naTela[k] === "string"));
  t("nenhuma linha fala do bastidor (carta, quadro, jeito, oferta)", ![...Object.values(A.linhas), ...Object.values(A.naTela)].some((l) => /\b(carta|quadro|jeito|oferta|ficha)\b/i.test(l)));
  t("PT-BR: «você», nunca «tu»", ![...Object.values(A.linhas), ...Object.values(A.naTela)].some((l) => /\b(tu|teu|tua|ti)\b/i.test(l)));
  const todos = [...Object.values(CAMINHOS_DA_CARTA).flat(), ...CAMINHOS_DA_EXTRA];
  t("todo jeito tem um desafio que o catálogo conhece (é o que a ficha leva)", todos.every((c) => c.desafios.some((d) => desafioPorId(d))), todos.filter((c) => !c.desafios.some((d) => desafioPorId(d))).map((c) => c.id).join(","));
}

/* ---------------- o catálogo inteiro ---------------- */
const C = "Alto do Sal";
const e0 = congelar({ npcs: {}, cidadeAtual: C, lugar: { nome: "Praça", cidade: C }, personagem: { nome: "Vera", grupo: [], inventario: [] }, dia: 1, npcTurno: 0, factos: garantirFactos(null), baseMundo: null });
const ARCOS = ESTRUTURAS.filter((e) => e.espinha).map((e) => e.id);
const SEMENTES = ["LQ|a", "LQ|b", "LQ|c"];
const quadros = [];
for (const F of BIBLIOTECA_DE_QUESTS) {
  const papeis = {};
  for (const [k, d] of Object.entries(F.papeis)) {
    const tipo = (PAPEIS_DA_QUEST[d.de] || {}).tipo;
    papeis[k] = tipo === "lugar" ? { nome: `Casa ${k}`, cidade: C } : tipo === "item" ? { nome: `a coisa ${k}` } : { nome: `Pessoa ${k}`, cidade: C, local: `Casa da pessoa ${k}` };
  }
  const R = abrirQuest(F, { estado: e0, papeis });
  if (!R) continue;
  F.etapas.forEach((etapa, idx) => {
    const antes = F.etapas.slice(0, idx);
    const Ri = congelar({ ...R, feitas: Object.fromEntries(antes.map((e) => [e.id, { dia: 1 }])), acesas: Object.fromEntries([...antes, etapa].map((e) => [e.id, 1])) });
    for (const arco of ARCOS) for (const semente of SEMENTES) {
      const q = oQuadroDaQuest(Ri, e0, { arco, semente });
      if (q) quadros.push({ F, etapa, q, papeis });
    }
  });
}
/* cada carta que se vira agora, por cada jeito dela */
const jogadas = [];
for (const x of quadros) for (const c of x.q.cartas) if (c.viravel && c.estado === "costas") for (const k of c.caminhos) jogadas.push({ ...x, c, k });

/* o «onde» que satisfaz a âncora de um jeito, e um que não satisfaz */
const ancoraDe = (c, k) => ((c.tipo === "extra" ? CAMINHOS_DA_EXTRA : CAMINHOS_DA_CARTA[c.forma]).find((d) => d.id === k.id) || {}).ancora;
function ondeAqui(c, k) {
  const j = c.juiz || {};
  const a = ancoraDe(c, k);
  if (a === "lugar") return { lugar: j.nome, cidade: j.cidade || C, emCena: [] };
  if (a === "nasce") return { lugar: (j.nasce || {}).nome, cidade: (j.nasce || {}).cidade || C, emCena: [] };
  if (a === "pessoa") return { lugar: "Praça", cidade: C, emCena: [j.nomes[0]] };
  return { lugar: "Praça", cidade: C, emCena: [] };
}
const ondeLonge = { lugar: "Um beco qualquer", cidade: "Outra Cidade", emCena: [] };

sec(`§2 a ficha de cada jogada: ${jogadas.length} jogadas (carta × jeito) em ${quadros.length} quadros`);
{
  let semFicha = [], desafioFora = [], periciaTrocada = [], releitura = 0;
  for (const j of jogadas) {
    const texto = j.k.diz.replace(/^./, (s) => s.toUpperCase());
    const f = aJogadaDoCaminho([j.q], { carta: j.c.id, caminho: j.k.id, texto });
    if (!f) { semFicha.push(`${j.F.id}/${j.c.id}/${j.k.id}`); continue; }
    if (!j.k.desafios.includes(f.desafio)) desafioFora.push(`${j.c.id}/${j.k.id}:${f.desafio}`);
    const v = lerAcao(texto, { desafioDaOferta: f.desafio, personagem: { atributos: {} } });
    const esperado = (desafioPorId(f.desafio) || {}).pericia;
    if (!v || v.tipo !== "teste" || v.pericia !== esperado) periciaTrocada.push(`«${texto}» → ${v && v.pericia}/${esperado}`);
    /* o que a frase sozinha daria: quantas vezes a releitura escolheria OUTRA perícia (a classe da sessão) */
    const sozinha = lerAcao(texto, { personagem: { atributos: {} } });
    if (!sozinha || sozinha.tipo !== "teste" || sozinha.pericia !== esperado) releitura++;
  }
  console.log(`      a frase relida sozinha perdia a perícia anunciada em ${releitura} de ${jogadas.length} jogadas`);
  t("toda jogada viva dá ficha", semFicha.length === 0, semFicha.slice(0, 5).join(" | "));
  t("o desafio da ficha é um dos do jeito", desafioFora.length === 0, desafioFora.slice(0, 5).join(" | "));
  t("com a ficha, o catálogo rola a perícia anunciada — em todas", periciaTrocada.length === 0, periciaTrocada.slice(0, 5).join(" | "));
  t("…e sem ela a releitura erra em alguma (a classe existia)", releitura > 0);
  const f0 = aJogadaDoCaminho([jogadas[0].q], { carta: jogadas[0].c.id, caminho: jogadas[0].k.id, texto: "Revistar a casa." });
  t("a frase enviada como estava é a da ficha (acento, espaço e ponto não contam)", aJogadaNaVez(f0, "  revistar a  casa ") && aJogadaNaVez(f0, "Revistar a casa"));
  t("reescrita, a frase é do jogador e a ficha cai", !aJogadaNaVez(f0, "Revistar a casa com calma") && !aJogadaNaVez(null, "Revistar a casa."));
  t("carta que não existe, jeito queimado ou lixo: nenhuma ficha", aJogadaDoCaminho([jogadas[0].q], { carta: "nao:existe", caminho: "x", texto: "a" }) === null && aJogadaDoCaminho(null, null) === null && aJogadaDoCaminho([jogadas[0].q], { carta: jogadas[0].c.id, caminho: "nao_existe", texto: "a" }) === null);
}

sec("§3 longe e perto: onde se faz, o dado, a mão que paga");
{
  let longeMal = [], pertoMal = [], gestoMal = [], semMoedaMal = [];
  for (const j of jogadas) {
    const f = aJogadaDoCaminho([j.q], { carta: j.c.id, caminho: j.k.id, texto: j.k.diz });
    if (!f) continue;
    const a = ancoraDe(j.c, j.k);
    const longe = aJogadaNoTurno([j.q], f, { onde: ondeLonge, casas: [], moedas: 999 });
    /* a âncora «cidade» sem cidade na carta (as extra: perguntar por aí) faz-se em qualquer cidade */
    const presa = ["lugar", "pessoa", "nasce"].includes(a) || (a === "cidade" && !!(j.c.juiz && j.c.juiz.cidade));
    if (presa) { if (!longe || longe.tipo !== "longe" || !longe.linha) longeMal.push(`${j.c.id}/${j.k.id}:${longe && longe.tipo}`); }
    else if (longe && longe.tipo === "longe") longeMal.push(`${j.c.id}/${j.k.id}: aberta e dita longe`);
    const perto = aJogadaNoTurno([j.q], f, { onde: ondeAqui(j.c, j.k), casas: [], moedas: 999 });
    const paga = !!(j.k.custa && j.k.custa.moedas > 0);
    if (paga) {
      if (!perto || perto.tipo !== "gesto" || perto.alvo.veredito.resultado !== "sucesso") gestoMal.push(`${j.c.id}/${j.k.id}:${perto && perto.tipo}`);
      const pobre = aJogadaNoTurno([j.q], f, { onde: ondeAqui(j.c, j.k), casas: [], moedas: 0 });
      if (!pobre || pobre.tipo !== "semMoeda") semMoedaMal.push(`${j.c.id}/${j.k.id}`);
    } else if (!perto || perto.tipo !== "dado" || perto.desafio !== f.desafio) pertoMal.push(`${j.c.id}/${j.k.id}:${perto && perto.tipo}`);
  }
  t("longe da âncora: a linha de onde se faz, sem dado", longeMal.length === 0, longeMal.slice(0, 5).join(" | "));
  t("perto: o dado do desafio anunciado", pertoMal.length === 0, pertoMal.slice(0, 5).join(" | "));
  t("o jeito que custa moedas é a mão que paga: vira com sucesso, sem dado", gestoMal.length === 0, gestoMal.slice(0, 5).join(" | "));
  t("sem as moedas: a linha da bolsa, e nada vira", semMoedaMal.length === 0, semMoedaMal.slice(0, 5).join(" | "));
  /* a casa da pessoa entra na linha (o caso que não é o da sessão: uma pessoa noutra cidade) */
  const jp = jogadas.find((j) => ancoraDe(j.c, j.k) === "pessoa");
  const fp = aJogadaDoCaminho([jp.q], { carta: jp.c.id, caminho: jp.k.id, texto: jp.k.diz });
  const lp = aJogadaNoTurno([jp.q], fp, { onde: { lugar: "Praça", cidade: "Porto Fundo", emCena: [] }, casas: [{ nome: jp.c.juiz.nomes[0], onde: "A Forja Velha", cidade: C }], moedas: 0 });
  t("a pessoa noutra cidade: a linha diz o sítio e a cidade dela", lp && lp.tipo === "longe" && lp.linha.includes("A Forja Velha") && lp.linha.includes(C), J(lp));
  t("…e ondeSeFaz dá a mesma linha", (ondeSeFaz([jp.q], fp, { lugar: "Praça", cidade: "Porto Fundo", emCena: [] }, [{ nome: jp.c.juiz.nomes[0], onde: "A Forja Velha", cidade: C }]) || {}).linha === lp.linha);
  t("perto da pessoa, ondeSeFaz não diz nada", ondeSeFaz([jp.q], fp, ondeAqui(jp.c, jp.k), []) === null);
}

sec("§4 depois do dado: a essencial vira sempre, a extra só no sucesso");
{
  let essMal = [], extMal = [], emJogoMal = [];
  for (const j of jogadas) {
    const f = aJogadaDoCaminho([j.q], { carta: j.c.id, caminho: j.k.id, texto: j.k.diz });
    if (!f || (j.k.custa && j.k.custa.moedas > 0)) continue;
    const oferta = { quest: j.q.quest, carta: j.c.id, caminho: j.k.id };
    for (const [resultado, total, dc] of [["sucesso", 18, 12], ["falha", 5, 15], ["falha", 11, 12]]) {
      const alvo = aCartaDaJogada([j.q], oferta, { desafio: f.desafio, resultado, total, dc });
      const vira = alvo && virarCarta(j.q, alvo.veredito, { carta: alvo.carta, caminho: alvo.caminho, memoria: null, dia: 1 });
      if (j.c.tipo === "essencial") {
        const certo = vira && vira.carta.estado === (resultado === "sucesso" ? "virada" : "preco") && vira.escreve && vira.escreve.predicado;
        if (!certo) essMal.push(`${j.F.id}/${j.c.id}/${j.k.id}/${resultado}`);
      } else {
        const certo = vira && (resultado === "sucesso" ? vira.carta.estado === "virada" : vira.perdeu === j.k.id);
        if (!certo) extMal.push(`${j.F.id}/${j.c.id}/${j.k.id}/${resultado}`);
      }
    }
    const ej = aCartaDaJogadaEmJogo([j.q], oferta);
    if (!ej || ej.carta !== j.c.id || ej.caminho !== j.k.id || ej.tipo !== j.c.tipo) emJogoMal.push(`${j.c.id}/${j.k.id}`);
  }
  t("a essencial vira no sucesso (limpa) e na falha (com preço), escrevendo o facto que fecha a etapa", essMal.length === 0, essMal.slice(0, 5).join(" | "));
  t("a extra vira no sucesso, e a falha queima só o jeito tentado", extMal.length === 0, extMal.slice(0, 5).join(" | "));
  t("antes do dado, o chamado sabe a carta e o jeito da ficha", emJogoMal.length === 0, emJogoMal.slice(0, 5).join(" | "));
  const j0 = jogadas[0];
  t("sem os números do dado, ou carta que já virou: nada", aCartaDaJogada([j0.q], { quest: j0.q.quest, carta: j0.c.id, caminho: j0.k.id }, { resultado: "sucesso" }) === null
    && aCartaDaJogada([j0.q], { quest: j0.q.quest, carta: "outra", caminho: j0.k.id }, { resultado: "sucesso", total: 1, dc: 1 }) === null);
}

sec("§5 a conversa com quem sabe");
{
  const consultas = jogadas.filter((j) => j.c.tipo === "essencial" && j.c.forma === "pessoa" && j.k.id === A_JOGADA_OFERECIDA.caminhoDaConversa && j.c.escreve.predicado === "consultou");
  const conversas = jogadas.filter((j) => j.c.tipo === "essencial" && j.c.forma === "pessoa" && j.k.id === A_JOGADA_OFERECIDA.caminhoDaConversa && j.c.escreve.predicado === "conversou");
  let mal5 = [];
  for (const j of consultas) {
    const nome = j.c.juiz.nomes[0];
    const onde = { lugar: "Praça", cidade: C, emCena: [nome] };
    const f = aConversaComQuemSabe([j.q], { familia: "falar", quem: nome, quemEstado: "aqui" }, onde, `${nome}, o que você sabe disto?`);
    if (!f || f.carta !== j.c.id || f.caminho !== "falar") mal5.push(j.F.id + "/" + j.c.id);
  }
  console.log(`      ${consultas.length} cartas de consulta e ${conversas.length} de conversa no catálogo`);
  t("falar com quem a carta de consulta pede, à frente dele: a ficha do jeito «falar»", consultas.length > 0 && mal5.length === 0, mal5.slice(0, 5).join(" | "));
  const j = consultas[0];
  const nome = j.c.juiz.nomes[0];
  t("a pessoa longe (o ouvido não a dá por presente): nada", aConversaComQuemSabe([j.q], { familia: "falar", quem: nome, quemEstado: "longe" }, {}, "x") === null);
  t("outra família (mover, trocar): nada", aConversaComQuemSabe([j.q], { familia: "mover", quem: nome, quemEstado: "aqui" }, {}, "x") === null
    && aConversaComQuemSabe([j.q], { familia: "trocar", quem: nome, quemEstado: "aqui" }, {}, "x") === null);
  t("outra pessoa: nada", aConversaComQuemSabe([j.q], { familia: "falar", quem: "Fulano de Tal", quemEstado: "aqui" }, {}, "x") === null);
  if (conversas.length) {
    const k = conversas[0];
    t("a carta de conversa não vai ao dado (falar com a pessoa já a vira pelo livro)", aConversaComQuemSabe([k.q], { familia: "falar", quem: k.c.juiz.nomes[0], quemEstado: "aqui" }, {}, "x") === null);
  }
}

sec("§6 a tela: o jeito que não se faz aqui diz onde");
{
  const jp = jogadas.find((j) => ancoraDe(j.c, j.k) === "pessoa");
  const qt = oQuadroNaTela(jp.q);
  const longe = oQuadroComOnde(qt, [jp.q], { lugar: "Praça", cidade: C, emCena: [] }, [{ nome: jp.c.juiz.nomes[0], onde: "O Posto Velho", cidade: C }]);
  const k = longe.cartas.find((c) => c.id === jp.c.id).caminhos.find((x) => x.id === jp.k.id);
  t("o jeito da pessoa ausente leva «onde»", typeof k.onde === "string" && k.onde.includes("O Posto Velho"), J(k));
  const l = linhaDoCaminho(k);
  t("a linha da peça mostra-o (e o nome acessível também)", l.linha.includes("O Posto Velho") && l.nome.includes("O Posto Velho"), J(l));
  const perto = oQuadroComOnde(qt, [jp.q], ondeAqui(jp.c, jp.k), []);
  t("com a pessoa à frente, nada muda (o mesmo objeto)", perto === qt);
  t("lixo devolve o que veio", oQuadroComOnde(null, [], {}, []) === null);
}

sec("§7 a fiação do App");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const i = app.indexOf("const escreverOCaminho = (verbo, caminho, carta) => {");
  t("o toque no jeito guarda a ficha (a carta e o jeito)", i > 0 && /aJogadaDoCaminho\(quadrosAgora\(\), \{ carta: carta && carta\.id, caminho: caminho && caminho\.id, texto \}\)/.test(app.slice(i, i + 900)));
  const k = app.indexOf("const rj = aJogadaOferecidaAgora(acao);");
  const o = app.indexOf("ouvido = ouvirAFrase(acao);");
  t("a ficha resolve-se ANTES do ouvido e das portas de troca", k > 0 && o > k && /const portasDeTroca = !ouvido && !jogadaFeita;/.test(app));
  t("depois do dado, a carta da ficha vem primeiro", /if \(des\.oferta\) alvoQ = aCartaDaJogada\(quadrosDoTeste, des\.oferta/.test(app));
  t("o chamado mostra o «se falhar» da carta da ficha", /if \(v && v\.oferta\) c = aCartaDaJogadaEmJogo\(qs, v\.oferta\)/.test(app));
  t("o dado da ficha é o desafio anunciado (o catálogo não relê a frase)", /lerAcao\(acao, \{ \.\.\.ctxDesafio\(\), desafioDaOferta: r\.desafio \}\)/.test(app) && /rolarDesafio\(\{ \.\.\.v, oferta: r\.oferta \}, acao\)/.test(app));
  t("a tela leva onde se faz", /oQuadroComOnde\(q, brutos, ondeT, casasT\)/.test(app));
  /* a 19.ª: «apertar Wystan» era oferecido com ele noutro sítio — a régua de quem está à frente é a cena, não a cidade */
  t("quem está à frente é a presença da cena (a da tela), não a cidade inteira", /emCena = \(presencaAgora\("tela"\)\.tela \|\| \[\]\)/.test(app) && (app.match(/ondeDaJogadaAgora\(\)/g) || []).length >= 3);
  t("tudo dentro de calou", ["lote Q · a ficha da jogada", "lote Q · a jogada no turno", "lote Q · a carta da jogada", "lote Q · onde se faz na tela", "lote Q · a conversa no turno"].every((s) => app.includes(s)));
  const peca = readFileSync(new URL("../src/painel-quadro.jsx", import.meta.url), "utf8");
  t("a peça entrega a carta junto com o jeito", /aoEscrever\(l\.verbo, caminho, carta\)/.test(peca) && /<BotaoDoCaminho caminho=\{c\} carta=\{carta\}/.test(peca));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
