/* teste-as-sobras-do-quarto-passo.mjs (04/12/2026, Pacote S do lote da 21.ª — as sobras que P, Q e R deixaram)

   Cinco classes, cada uma por classe e nunca pelo caso da sessão:
     S1 — quem o herói não conhece pelo nome não é nomeado em nenhuma linha da pauta (a bancada do R, C3: o
          ACABOU DE dizia «quem lê o livro à noite (…)» e a EM CENA, «Doran Barba-Ruiva, o Barão Rubro»);
     S2 — quem foi entregue deixa de acompanhar (a 24.ª, T16: Hilda continuava em `acompanham`);
     S3 — a linha do sistema que responde à frase entra depois da frase (a 24.ª, T11: «⚑ … continua por decidir»);
     S4 — o que falta, na tela, é uma frase inteira e curta (a nota e o «ainda não basta» cortavam no meio);
     S5 — a espera que a frase pede (a 24.ª, T5: «espero a noite e sigo Hilda» deu 1/2/4 h, e o segundo pedido sumiu).
   Os estados são os da bancada (saves jogados: confronto, pao-confronto, escolta, decisao2), lidos daqui. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { osNomesEscondidos, semONomeEscondido, O_NOME_ESCONDIDO, quemEstaAFrente } from "../src/motor/a-resolucao-a-vista.js";
import { osPassosDasQuests } from "../src/a-quest-manda.js";
import { textoDaPauta } from "../src/pauta.js";
import { quemJaNaoEPedido, semOsAcompanhantesDe, osQueAcompanham } from "../src/o-acompanhante.js";
import { oTurnoDasQuests, escolhasDasQuests, escolherNaQuestDoEstado, garantirQuestsDaEspinha, osPapeisAoLado } from "../src/motor/quests-do-turno.js";
import { aFalaAntesDasLinhas, aFalaEsperada } from "../src/motor/o-balanco-do-turno.js";
import { oQueFaltaInteiro, O_QUE_FALTA_INTEIRO, aLinhaDoQueFalta, oGestoQueNaoFecha, A_QUEST_ATE_O_FIM } from "../src/motor/a-quest-ate-o-fim.js";
import { BIBLIOTECA_DE_QUESTS, PAPEIS_DA_QUEST, estadoDaQuest } from "../src/biblioteca-de-quests.js";
import { semFaltaRepetida } from "../src/condicoes-da-quest.js";
import { aEsperaDaFrase, oOutroPedidoDaEspera, A_ESPERA_DA_FRASE, oMinutoDoMarco } from "../src/motor/a-espera-da-frase.js";
import { aPropostaDaFrase } from "../src/motor/a-proposta-da-frase.js";
import { A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (...p) => fs.readFileSync(path.join(AQUI, "..", "src", ...p), "utf8");
const save = (n) => JSON.parse(JSON.parse(fs.readFileSync(path.join(AQUI, "bancada-da-troca", "estados", n + ".json"), "utf8")).ls.taverna_save_v1);
const J = (x) => JSON.stringify(x);
let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : J(info)) : "")); } };
const sec = (s) => console.log("\n" + s);

/* ================= S1 · o nome escondido ================= */
sec("S1 · quem o herói não conhece pelo nome não é nomeado em linha nenhuma");
const svC = save("confronto");
const escC = osNomesEscondidos(osPassosDasQuests(svC, {}));
const doran = escC.find((x) => /Doran/.test(x.nome));
t("o elenco do confronto diz o servo escondido, com o rótulo e o título", !!doran && doran.comoSeDiz === "quem lê o livro à noite (o Barão Rubro)", escC);
t("…e só ele: quem o herói já ouviu (Isen) e a copista (que a quest não esconde) não entram", escC.length === 1, escC);
/* a pauta do C3, como a bancada a viu antes do conserto (as linhas à letra) */
const PAUTA_C3 = {
  acabou: ["quem lê o livro à noite (um homem, o Barão Rubro): fui ao encontro, de frente. Narre esse instante em uma ou duas frases; a luta abre depois."],
  onde: ["em Ala Estéril, dentro de Rígel Prime"],
  emCena: ["Doran Barba-Ruiva, o Barão Rubro"],
  naoPode: ["dar a fala, o gesto ou o lugar de quem está à frente a Piotr Coração-de-Ferro, Rowena da Urze nem Bjorn: quem está à frente é quem lê o livro à noite (um homem, o Barão Rubro), e não é nenhum deles"],
};
const p3 = semONomeEscondido(PAUTA_C3, escC);
t("a EM CENA do C3 diz o papel, e não o nome", p3.emCena[0] === "quem lê o livro à noite (o Barão Rubro)", p3.emCena);
t("…e o texto da pauta inteiro não tem o nome em linha nenhuma", !/Doran|Barba-Ruiva/.test(textoDaPauta(p3)), textoDaPauta(p3));
t("…o ACABOU DE e o veto, que já não o diziam, ficam byte a byte", p3.acabou === PAUTA_C3.acabou && p3.naoPode === PAUTA_C3.naoPode);
t("o nome sem o título também sai («Doran Barba-Ruiva ergue a espada»)", semONomeEscondido({ fato: ["Doran Barba-Ruiva ergue a espada"] }, escC).fato[0] === "quem lê o livro à noite (o Barão Rubro) ergue a espada");
t("na luta (a vista da luta, o veto do golpe): «QUEM Doran Barba-Ruiva, o Barão Rubro (ferido)»", semONomeEscondido({ luta: ["QUEM Doran Barba-Ruiva, o Barão Rubro (ferido)"] }, escC).luta[0] === "QUEM quem lê o livro à noite (o Barão Rubro) (ferido)");
t("o texto (string) também passa pela régua", semONomeEscondido("EM CENA   Doran Barba-Ruiva, o Barão Rubro", escC) === "EM CENA   quem lê o livro à noite (o Barão Rubro)");
/* outra quest: a escolta (Piotr guarda a Oficina) e o pão (a fera) */
const escE = osNomesEscondidos(osPassosDasQuests(save("escolta"), {}));
t("outra quest (o salvo-conduto): o tenente escondido é «quem guarda A Oficina Errante»", escE.some((x) => x.nome === "Piotr" && x.comoSeDiz === "quem guarda A Oficina Errante"), escE);
t("«Piotr» sozinho sai pelo papel", semONomeEscondido({ emCena: ["Piotr · Hilda Punho-de-Pedra (com você)"] }, escE).emCena[0] === "quem guarda A Oficina Errante · Hilda Punho-de-Pedra (com você)");
t("…mas «Piotr Coração-de-Ferro» é outra pessoa: fica (o nome não se troca dentro de outro nome)", semONomeEscondido({ naoPode: ["pôr a agir Piotr Coração-de-Ferro"] }, escE).naoPode[0] === "pôr a agir Piotr Coração-de-Ferro");
t("…nem colado a outra palavra («Piotrovic»)", semONomeEscondido({ emCena: ["Piotrovic, o ferreiro"] }, escE).emCena[0] === "Piotrovic, o ferreiro");
const escP = osNomesEscondidos(osPassosDasQuests(save("pao-confronto"), {}));
t("a terceira quest (o pão): a fera escondida é «o que come da mão de uma criança»", escP.some((x) => x.nome === "Quimera o Segundo Sol" && x.comoSeDiz === "o que come da mão de uma criança"), escP);
t("…e na EM CENA da luta com ela", semONomeEscondido({ emCena: ["Quimera o Segundo Sol"] }, escP).emCena[0] === "o que come da mão de uma criança");
/* o par: quem o herói já viu não está escondido (decisao2: a fera foi encontrada) */
const escD = osNomesEscondidos(osPassosDasQuests(save("decisao2"), {}));
t("o par: depois de a ver (a fera encontrada), o nome volta — não há nada escondido", !escD.some((x) => /Quimera/.test(x.nome)), escD);
t("sem escondidos, a pauta é o MESMO objeto (byte a byte a de antes)", semONomeEscondido(PAUTA_C3, []) === PAUTA_C3 && semONomeEscondido(PAUTA_C3, escD.filter((x) => !/Doran/.test(x.nome))) === PAUTA_C3);
t("a pauta sem o nome também volta a mesma", (() => { const p = { onde: ["em Ala Estéril"] }; return semONomeEscondido(p, escC) === p; })());
t("o escondido sem rótulo diz que o herói não o conhece pelo nome", osNomesEscondidos([{ elenco: [{ nome: "Ulf", escondido: true }] }])[0].comoSeDiz === O_NOME_ESCONDIDO.semRotulo);
t("lixo não estoura", J(osNomesEscondidos(null)) === "[]" && semONomeEscondido(null, escC) === null && semONomeEscondido(PAUTA_C3, null) === PAUTA_C3);
t("o fato do confronto e a régua dizem o mesmo rótulo (quemEstaAFrente sem conhecer)", (() => { const q = quemEstaAFrente({ tabela: "confronto", criatura: "quem lê o livro à noite", quest: { nome: "Doran Barba-Ruiva, o Barão Rubro" } }, { conhece: false }); return !!q && q.quem.startsWith("quem lê o livro à noite"); })());
t("a fiação: o fim da pauta do turno passa pela régua", /semONomeEscondido\(p, esc\)/.test(ler("motor", "pauta-do-turno.js")) && ler("motor", "pauta-do-turno.js").indexOf("semONomeEscondido(p, esc)") > ler("motor", "pauta-do-turno.js").indexOf("pautaComEmCena(p, lista"));

/* ================= S2 · quem foi entregue deixa de acompanhar ================= */
sec("S2 · quem foi entregue deixa de acompanhar");
const svD = save("decisao2");
const escolha = escolhasDasQuests(svD, {})[0];
const rEsc = escolherNaQuestDoEstado(svD, escolha.quest, escolha.chave, "afastar", {});
const svD2 = { ...svD, ...rEsc.estado };
t("a carta escolhida põe Hilda ao lado (o passo seguinte, «Levar Hilda de volta», a pede)", J(osQueAcompanham(svD2.personagem)) === J(["Hilda"]), svD2.personagem.acompanham);
const RD2 = garantirQuestsDaEspinha(svD2.espinha.quests).registos.find((r) => r.id === "o_pao_que_sai_de_noite");
t("…porque um passo por fazer pede o papel dela ao lado", J(osPapeisAoLado(RD2)) === J(["crianca"]), osPapeisAoLado(RD2));
const svD3 = { ...svD2, lugar: { ...svD2.lugar, nome: "O Posto Perdido" } };
const rEnt = oTurnoDasQuests(svD3, {});
const svD4 = { ...svD3, ...rEnt.estado };
const RD4 = garantirQuestsDaEspinha(svD4.espinha.quests).registos.find((r) => r.id === "o_pao_que_sai_de_noite");
t("a entrega a Varek cumpre a quest…", RD4.estado === "concluida" && rEnt.linhas.some((l) => /cumprida/.test(l)), rEnt.linhas);
t("…e Hilda deixa de acompanhar", osQueAcompanham(svD4.personagem).length === 0, svD4.personagem.acompanham);
/* a quest aberta cujo passo que o trouxe fechou, e nada adiante o pede */
const P0 = { nome: "Ana", acompanham: [{ nome: "Bia", quest: "q1", papel: "levado" }, { nome: "Caio", quest: "q2", papel: "refem" }] };
t("quest aberta, papel que nenhum passo por fazer pede: sai", J(osQueAcompanham(quemJaNaoEPedido(P0, { q1: [], q2: ["refem"] }))) === J(["Caio"]));
t("o par: o papel ainda pedido adiante fica", J(osQueAcompanham(quemJaNaoEPedido(P0, { q1: ["levado"], q2: ["refem"] }))) === J(["Bia", "Caio"]));
t("a quest que não está nos pedidos (não se sabe) não larga ninguém", quemJaNaoEPedido(P0, {}) === P0);
t("quem não tem papel guardado fica (na dúvida, ninguém é largado na estrada)", (() => { const p = { acompanham: [{ nome: "Duda", quest: "q1" }] }; return quemJaNaoEPedido(p, { q1: [] }) === p; })());
t("nada muda: o MESMO personagem; lixo não estoura", quemJaNaoEPedido(P0, { q1: ["levado"], q2: ["refem"] }) === P0 && quemJaNaoEPedido(null, {}) === null && quemJaNaoEPedido(P0, null) === P0);
t("o formato do campo não muda (as entradas que ficam, como estavam)", J(quemJaNaoEPedido(P0, { q1: [], q2: ["refem"] }).acompanham) === J([{ nome: "Caio", quest: "q2", papel: "refem" }]));
/* a escolta de vários passos: o passo do meio fecha e o seguinte ainda a pede */
const escolta = BIBLIOTECA_DE_QUESTS.find((F) => F.etapas.filter((e) => J(e.conclui).includes('"acompanha"')).length >= 2);
if (escolta) {
  const ord = escolta.etapas.map((e) => e.id);
  const iUlt = ord.map((id, i) => [id, i]).filter(([id]) => J(escolta.etapas.find((e) => e.id === id).conclui).includes('"acompanha"')).pop()[1];
  const R1 = { id: escolta.id, feitas: { [ord[0]]: { dia: 1 } } };
  const R2 = { id: escolta.id, feitas: Object.fromEntries(ord.slice(0, iUlt + 1).map((x) => [x, { dia: 1 }])) };
  t(`a escolta de vários passos (${escolta.id}): com o primeiro passo feito, o seguinte ainda pede a pessoa ao lado`, osPapeisAoLado(R1).length > 0, osPapeisAoLado(R1));
  t("…e com o último passo que a pede feito, já ninguém a pede (as reviravoltas à parte)", (() => { const ps = osPapeisAoLado(R2); const dasRev = J(escolta.reviravoltas || []).includes('"acompanha"'); return dasRev || ps.length === 0; })(), osPapeisAoLado(R2));
}
t("a quest que não existe: não se sabe (null), e ninguém sai por ela", osPapeisAoLado({ id: "nao_existe" }) === null && osPapeisAoLado(null) === null);
/* a quest que fecha pelos outros dois lados (falhada, abandonada): quem acompanhava sai */
for (const fim of ["falhada", "abandonada"]) {
  const regs = garantirQuestsDaEspinha(svD2.espinha.quests).registos.map((r) => (r.id === "o_pao_que_sai_de_noite" ? { ...r, estado: fim } : r));
  const sv = { ...svD2, espinha: { ...svD2.espinha, quests: { ...garantirQuestsDaEspinha(svD2.espinha.quests), registos: regs } } };
  const r = oTurnoDasQuests(sv, {});
  const pf = (r && r.estado && r.estado.personagem) || sv.personagem;
  t(`a quest ${fim}: quem acompanhava deixa de acompanhar`, osQueAcompanham(pf).length === 0, pf.acompanham);
}
t("semOsAcompanhantesDe continua a régua da quest fechada", J(osQueAcompanham(semOsAcompanhantesDe(P0, ["q1"]))) === J(["Caio"]));
{
  const app = ler("App.jsx");
  const i = app.indexOf("const aplicarAsQuests = ");
  const corpo = app.slice(i, app.indexOf("const tomarOFeitoDoTurno", i));
  t("o save do fim das quests leva a ficha do ref (o estado React ainda não viu a que as quests escreveram)", /salvar\(\{ personagem: personagemRef\.current \|\| personagem \}\)/.test(corpo) && !/salvar\(\{\}\)/.test(corpo));
}

/* ================= S3 · a linha depois da fala ================= */
sec("S3 · a linha do sistema que responde à frase entra depois da frase");
const FR = "Greta, o que você acha que seria melhor para a menina?";
const LINHA = { autor: "sistema", texto: "⚑ «O Pão Que Sai de Noite» continua por decidir: a escolha fecha por uma das cartas." };
const ANTES = [{ autor: "mestre", texto: "prosa" }];
const fe0 = aFalaEsperada(null, FR, ANTES.length);
t("a fala esperada nasce no envio, com o tamanho de então", J(fe0) === J({ frase: FR, n: 1 }));
const fe1 = aFalaEsperada(fe0, FR, ANTES.length + 1);
t("o topo do turno recalcula para a MESMA frase e guarda o tamanho do envio (a linha que entrou no meio vai para depois)", fe1.n === 1, fe1);
const r3 = aFalaAntesDasLinhas([...ANTES, LINHA], [{ autor: "jogador", texto: FR }], fe1);
t("…e a fala entra antes da linha «continua por decidir»", !!r3 && r3.lista.length === 1 && r3.novas[0].autor === "jogador" && r3.novas[1] === LINHA, r3);
t("o par: sem a fala esperada do envio (o de antes), a linha ficava antes da frase", aFalaAntesDasLinhas([...ANTES, LINHA], [{ autor: "jogador", texto: FR }], aFalaEsperada(null, FR, 2)) === null);
t("outra frase: a fala esperada recomeça do tamanho de agora", aFalaEsperada(fe0, "Olho em volta.", 5).n === 5);
t("o tamanho guardado maior que o de agora (um relato podado) não vale", aFalaEsperada({ frase: FR, n: 9 }, FR, 3).n === 3);
t("duas linhas do sistema no meio: as duas vão para depois, na ordem", (() => { const L2 = { autor: "sistema", texto: "🎒 outra" }; const r = aFalaAntesDasLinhas([...ANTES, LINHA, L2], [{ autor: "jogador", texto: FR }], fe1); return !!r && r.novas[1] === LINHA && r.novas[2] === L2; })());
t("a prosa no meio não se reordena (só linhas do sistema)", aFalaAntesDasLinhas([...ANTES, { autor: "mestre", texto: "x" }], [{ autor: "jogador", texto: FR }], fe1) === null);
t("frase vazia: nenhuma fala esperada; lixo não estoura", aFalaEsperada(fe0, "  ", 3) === null && aFalaEsperada(undefined, FR, "x").n === 0);
{
  const app = ler("App.jsx");
  const iL = app.indexOf("const lancarODado = () => {");
  const corpo = app.slice(iL, app.indexOf("lancarODadoRef.current = lancarODado;", iL));
  const iFe = corpo.indexOf("aFalaEsperada(falaEsperadaRef.current, entrada.trim()");
  const iEc = corpo.indexOf("aEscolhaQueContinua(escA.titulo)");
  t("a fiação: no envio do campo, a fala esperada nasce antes da linha da escolha que continua", iFe > 0 && iEc > iFe, [iFe, iEc]);
  t("a fiação: o topo do turno usa a mesma régua (guarda o tamanho do envio)", /falaEsperadaRef\.current = typeof acao === "string" && acao\.trim\(\) && !seguraRef\.current \? aFalaEsperada\(falaEsperadaRef\.current, acao,/.test(app));
}

/* ================= S4 · o que falta, inteiro ================= */
sec("S4 · o que falta é uma frase inteira e curta");
const F = A_QUEST_ATE_O_FIM.falta;
const longo = "vencer Quimera o Segundo Sol ou levar Hilda para longe dali, e nunca mais a deixar sair de noite ou deixar Hilda levar o pão mais uma noite, com uma rede à espera";
t("o caso da sessão (três caminhos, 160 de teto): corta entre os caminhos e diz que há outro", (() => { const l = aLinhaDoQueFalta([longo]); return l.length <= F.teto && !l.includes("…") && l.endsWith(O_QUE_FALTA_INTEIRO.ou + O_QUE_FALTA_INTEIRO.outroCaminho) && l.startsWith(F.cabeca + "vencer Quimera o Segundo Sol ou levar Hilda"); })(), aLinhaDoQueFalta([longo]));
const quatro = ["estar no Trapiche de Ferro", "vencer o que come da mão de uma criança ou dar de cara com o que come da mão de uma criança", "ter o livro dos nomes", "falar com Varek no Posto Perdido"];
t("várias exigências: as que cabem vão inteiras, e o resto é «mais N coisas»", (() => { const l = aLinhaDoQueFalta(quatro); return l.length <= F.teto && !l.includes("…") && /mais (uma coisa|\d+ coisas)$/.test(l) && l.includes(quatro[0]) && l.includes(quatro[1]); })(), aLinhaDoQueFalta(quatro));
t("o que cabe vai como sempre (sem «mais»)", aLinhaDoQueFalta(["falar com Varek"]) === "Falta: falar com Varek" && aLinhaDoQueFalta(["a", "b"]) === "Falta: a; b");
t("o repetido vai uma vez", aLinhaDoQueFalta(["ir a Vau", "ir a Vau"]) === "Falta: ir a Vau");
t("nada que falte: vazio", aLinhaDoQueFalta([]) === "" && aLinhaDoQueFalta(null) === "");
t("uma exigência de um caminho só maior que o teto vai inteira (nunca cortada no meio)", (() => { const x = "a".repeat(200); const l = oQueFaltaInteiro([x], { cabeca: "Falta: ", teto: 50 }); return l === "Falta: " + x; })());
t("«mais uma coisa» no singular, «mais 2 coisas» no plural", oQueFaltaInteiro(["aaaa", "bbbbbbbb", "cccccccc"], { cabeca: "", junta: "; ", teto: 20 }) === "aaaa; mais 2 coisas" && oQueFaltaInteiro(["aaaa", "bbbbbbbbbbbbbbbb"], { cabeca: "", junta: "; ", teto: 20 }) === "aaaa; mais uma coisa");
const g = oGestoQueNaoFecha({ antes: { quest: "q", etapa: "seguir", texto: "Seguir Hilda de noite até O Trapiche de Ferro" }, depois: { quest: "q", etapa: "seguir", falta: [longo, "encontrar o que come da mão de uma criança frente a frente"] }, familia: "mover" });
t("a linha «ainda não basta» usa a mesma régua: inteira, no teto, e diz que há mais", !!g && g.length <= A_QUEST_ATE_O_FIM.gesto.teto && !g.includes("…") && g.endsWith(".") && g.startsWith("⚑ Seguir Hilda de noite até O Trapiche de Ferro: ainda não basta — falta "), g);
/* o acervo inteiro, passo a passo, com nomes compridos (os do mundo de verdade) */
const NOMES = ["Doran Barba-Ruiva, o Barão Rubro", "Quimera o Segundo Sol", "Hilda Punho-de-Pedra", "Isen Filho da Névoa", "Rowena da Urze", "Piotr Coração-de-Ferro", "Brigid Voz-Grave", "Gwynn Punho-de-Pedra"];
let passos = 0, cortados = [], repetidos = [], gestos = [];
for (const Q of BIBLIOTECA_DE_QUESTS) {
  const papeis = {}; let i = 0;
  for (const [p, d] of Object.entries(Q.papeis)) {
    const tipo = PAPEIS_DA_QUEST[d.de].tipo;
    const nome = tipo === "pessoa" ? NOMES[i++ % NOMES.length] : tipo === "lugar" ? "O Trapiche de Ferro do " + p : "o " + p + " de bronze";
    papeis[p] = { nome, cidade: "Rio escura", tipo, id: (tipo === "pessoa" ? "npc|" : "x|") + nome };
  }
  const ord = Q.etapas.map((x) => x.id);
  ord.forEach((id, ix) => {
    const feitas = {}, acesas = {};
    ord.slice(0, ix).forEach((x) => { feitas[x] = { dia: 1 }; acesas[x] = 1; });
    acesas[id] = 1;
    const R = { v: 1, id: Q.id, tipo: Q.tipo, inicio: 1, ultimoAvanco: 1, papeis, feitas, escolhas: {}, acesas, reviravoltas: [], consequencias: [], estado: "aberta" };
    const v = estadoDaQuest(Q, R, { estado: { dia: 1, personagem: { moedas: 0 } } });
    if (!v || v.etapa !== id || v.estado !== "aberta") return;
    passos++;
    const fs0 = (v.faltaTexto || []).map((s) => String(s).trim()).filter(Boolean);
    if (new Set(fs0).size !== fs0.length) repetidos.push(`${Q.id}/${id}: ${J(fs0)}`);
    const objs = Array.isArray(v.falta) ? v.falta.filter((x) => x && typeof x === "object" && x.predicado) : [];
    if (objs.length && semFaltaRepetida(objs).length !== objs.length) repetidos.push(`${Q.id}/${id} (o que se contém): ${J(objs.map((x) => x.texto))}`);
    const linha = aLinhaDoQueFalta(fs0);
    const corpo = linha.slice(F.cabeca.length).split(F.junta);
    /* cada pedaço é uma exigência inteira, o «mais N», ou os primeiros caminhos inteiros de uma exigência de caminhos */
    const deCaminhos = (p) => O_QUE_FALTA_INTEIRO.separadores.some((sp) => { const fim = sp + O_QUE_FALTA_INTEIRO.outroCaminho; return p.endsWith(fim) && fs0.some((f) => f.startsWith(p.slice(0, -fim.length) + sp)); });
    const inteira = corpo.every((p) => fs0.includes(p) || /^mais (uma coisa|\d+ coisas)$/.test(p) || deCaminhos(p));
    if (linha.includes("…") || !inteira || (linha.length > F.teto && fs0.length > 1)) cortados.push(`${Q.id}/${id}: ${linha}`);
    const gl = oGestoQueNaoFecha({ antes: { quest: Q.id, etapa: id, texto: "Ir " + id }, depois: { quest: Q.id, etapa: id, falta: fs0 }, familia: "mover" });
    if (gl && gl.includes("…")) gestos.push(`${Q.id}/${id}: ${gl}`);
  });
}
t(`o acervo inteiro, passo a passo (${passos} passos): nenhuma nota corta no meio de uma exigência`, passos >= 100 && cortados.length === 0, cortados.slice(0, 5));
t("…nenhuma exigência repetida (o texto igual, ou o que outra já contém)", repetidos.length === 0, repetidos.slice(0, 5));
t("…e a linha «ainda não basta» também nunca corta no meio", gestos.length === 0, gestos.slice(0, 5));

/* ================= S5 · a espera que a frase pede ================= */
sec("S5 · a espera que a frase pede");
const M8 = { minuto: 480 };
const e1 = aEsperaDaFrase("Espero a noite cair e sigo Hilda quando ela sair pela janela.", M8);
t("«espero a noite» às 8h: o cartão vai até a noite (20h), 12 h à vista", !!e1 && e1.minutos === 720 && e1.ate === oMinutoDoMarco(A_ESPERA_DA_FRASE.marcos.find((m) => m.rx.test("a noite"))), e1);
/* (04/12, Pacote X, miúdo 8: o marco da noite já não guarda `min` — sai do começo da «Noite» da vela, PALAVRA_DA_HORA;
   a asserção lê o mesmo número pelo leitor do marco, e continua a provar 20h) */
t("…e a noite do marco é as 20h da vela", e1 && e1.ate === 1200, e1);
t("…e o segundo pedido não some: fica para depois", !!e1 && J(e1.depois) === J(["sigo Hilda quando ela sair pela janela."]) && e1.linhas[0] === "⚑ «sigo Hilda quando ela sair pela janela» fica para depois: diga de novo quando quiser.", e1);
/* MOVIDA (04/12, Pacote X, miúdo 8): o amanhecer é o começo do «Dia» da vela (mesa-do-mestre.js#PALAVRA_DA_HORA,
   5h) — o marco e o nome do período saem da mesma tabela; o que se prova continua: o marco é o fim da espera */
t("«aguardo pelo amanhecer» às 20h: 9 h, até as 5h (o começo do Dia na vela)", (() => { const r = aEsperaDaFrase("Aguardo pelo amanhecer junto ao fogo.", { minuto: 1200 }); return !!r && r.minutos === 540 && r.ate === 300; })());
t("«espero o meio-dia» às 9h: 3 h", (() => { const r = aEsperaDaFrase("espero o meio-dia", { minuto: 540 }); return !!r && r.minutos === 180 && r.ate === 720; })());
t("«fico esperando a meia-noite» às 22h: 2 h", (() => { const r = aEsperaDaFrase("fico esperando a meia-noite", { minuto: 1320 }); return !!r && r.minutos === 120 && r.ate === 0; })());
t("o par: «espero de manhã na praça» diz QUANDO, e não até quando (as escolhas de sempre)", J(aEsperaDaFrase("espero de manhã na praça", M8)) === J({ opcoes: A_ESPERA_DA_FRASE.opcoes }));
t("o par: a noite que não é o objeto da espera («espero aqui, quieto, que é noite») não vira marco", (() => { const r = aEsperaDaFrase("espero aqui quieto, de olho na porta da noite", M8); return !!r && !r.ate; })());
t("o «até» de sempre não muda («espero até as onze»)", J(aEsperaDaFrase("espero até as onze", M8)) === J({ minutos: 180, ate: 660 }));
t("a duração dita ganha do marco («espero duas horas pela noite»)", aEsperaDaFrase("espero duas horas pela noite", M8).minutos === 120);
t("uma ação só: nada fica para depois (o resultado de antes, byte a byte)", J(aEsperaDaFrase("espero por ela", M8)) === J({ opcoes: [60, 120, 240] }) && !("depois" in aEsperaDaFrase("espero a noite", M8)));
t("o outro pedido antes da espera também é dito («falo com Varek e espero a noite»)", (() => { const r = aEsperaDaFrase("Falo com Varek e espero a noite", M8); return !!r && r.minutos === 720 && J(r.depois) === J(["Falo com Varek"]); })());
t("a linha e o veto são os da frase de dois pedidos (a mesma forma)", (() => { const o = oOutroPedidoDaEspera(["vou à taverna."]); return o.linhas[0] === A_PORTA_DO_LUGAR.outroPedido.linha.replace("{X}", "vou à taverna") && o.vetos[0] === A_PORTA_DO_LUGAR.outroPedido.veto.replace("{X}", "vou à taverna"); })());
t("lixo não estoura", J(oOutroPedidoDaEspera(null)) === J({ linhas: [], vetos: [] }));
const BASE = { personagem: { nome: "Gareth", grupo: [] }, dia: 1, minuto: 480, npcs: {}, missoes: [], lugar: null, cidadeAtual: "Rio escura", mapa: { cidades: [] } };
const pr = aPropostaDaFrase({ frase: "Espero a noite cair e sigo Hilda quando ela sair pela janela.", espera: e1 }, BASE);
t("o cartão: «Esperar até…», 12 h, e a linha do que fica para depois antes do clique", !!pr && pr.faz === "esperar" && pr.minutos === 720 && /^Esperar até/.test(pr.verbo) && pr.linhas.includes(e1.linhas[0]), pr);
t("…e o executor recebe o outro pedido (os dados da espera)", !!pr && J(pr.dados.espera.depois) === J(e1.depois));
{
  const app = ler("App.jsx");
  t("a fiação: depois do tempo, a linha na tela e o veto na pauta", /passarTempo\(Math\.max\(0\.1, Math\.round\(min \/ 6\) \/ 10\), \{ frase: p\.frase, depois:/.test(app) && /const od = oOutroPedidoDaEspera\(opcoesDoTempo && opcoesDoTempo\.depois\);/.test(app) && /porNaPautaDoTurno\(\{ naoPode: od\.vetos \}\)/.test(app));
}

console.log(`\nas sobras do quarto passo: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
