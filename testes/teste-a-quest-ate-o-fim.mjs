/* A QUEST DIZ A VERDADE ATÉ O FIM (03/12/2026, Pacote K do lote da 21.ª,
   depois da 23.ª sessão) — src/motor/a-quest-ate-o-fim.js, e as peças que ele
   toca: o `revela` das cartas e os `sabidos` do registo (biblioteca-de-
   quests.js), o fato do confronto com a pessoa (motor/a-resolucao-a-vista.js),
   o `semVeto` da pauta de um turno (motor/pauta-do-turno.js), o «o que falta»
   do passo e do quadro (a-quest-manda.js, quadro-da-quest.js).

   A 23.ª sessão jogou «As Botas na Estrada» até o fim. Esta suíte NÃO a usa
   para provar as curas: as classes provam-se nas outras quests da biblioteca
   (a jogada aparece só onde é a única que tem o dado — e é dito ali).
   §1 S4 — a escolha aberta: a frase que escolhe uma carta com outras
      palavras (marca), a que fica entre duas (pergunta), a que não é desta
      porta (null), e o fato de ferro enquanto está aberta;
   §2 S5 — o ganho que é informação: o nome e o sítio com a verdade, «aqui
      mesmo» quando é aqui, o veto que contradiria o fato fora da pauta do
      turno, os `sabidos`, e a varredura das cartas que prometem saber;
   §3 S6 — o confronto com a pessoa: o nome quando o herói o sabe, a figura
      quando não, e nunca nenhum dos outros presentes;
   §4 S7 — o que fecha o passo: a nota da quest, o passo, e o gesto que o
      texto do passo diz e não fecha;
   §5 S11 — poupado não é morto;
   §6 a fiação no App (por âncora), o lixo e o determinismo. */
import fs from "node:fs";
import { A_QUEST_ATE_O_FIM, aFraseNega, aCartaDaFrase, quemFicaComAFrase, aCartaFicaComAFrase, aEscolhaAbertaNaPauta, aPautaDaEscolhaComAVerdade, aLinhaDoQueFalta, aFamiliaDoPasso, aFamiliaDaFrase, oGestoQueNaoFecha, osMortosDeVerdade } from "../src/motor/a-quest-ate-o-fim.js";
import { BIBLIOTECA_DE_QUESTS, PAPEIS_DA_QUEST, O_QUE_SE_REVELA, vereditoDaEscolha, escolherNaQuest, estadoDaQuest, validarQuest, oClimaxDaQuest } from "../src/biblioteca-de-quests.js";
import { oPassoDaQuest } from "../src/a-quest-manda.js";
import { O_FATO_DO_CONFRONTO, quemEstaAFrente, oFatoDoConfronto } from "../src/motor/a-resolucao-a-vista.js";
import { oFatoDoEncontro, escolhasDoEncontro, ESCOLHAS_DO_CONFRONTO, ESCOLHAS_DO_ENCONTRO } from "../src/encontro-na-estrada.js";
import { oOuvido } from "../src/o-ouvido.js";
import { oConfrontoAqui, oCartaoDianteDaFrase, aEscolhaDoCartaoPeloConteudo, O_QUE_A_ESCOLHA_DIZ } from "../src/o-confronto-da-quest.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno, aPautaDoTurno } from "../src/motor/pauta-do-turno.js";
import { aEscolhaDaFrase, QUESTS_DO_TURNO } from "../src/motor/quests-do-turno.js";
import { LINHA_DO_VILAO } from "../src/plano-do-vilao.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { porNaPauta, textoDaPauta, SECOES, SECOES_QUE_CEDEM, TETO_DA_PAUTA } from "../src/pauta.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* ---------------- um registo de cada quest, com a escolha aberta ----------------
   Os papéis com nomes inventados (nenhum da sessão jogada); as etapas antes
   da da escolha feitas, a da escolha acesa. */
const NOMES = ["Brann", "Selma", "Odo", "Ilse", "Garrick", "Mira", "Tomas", "Yara", "Edda", "Hal"];
const ficha = (id) => BIBLIOTECA_DE_QUESTS.find((q) => q.id === id);
function registoNaEscolha(F, chave, nomes = NOMES) {
  const papeis = {}; let i = 0;
  for (const [p, d] of Object.entries(F.papeis)) {
    const tipo = PAPEIS_DA_QUEST[d.de].tipo;
    const nome = tipo === "pessoa" ? nomes[i++ % nomes.length] : tipo === "lugar" ? "Vau de " + p : "o " + p;
    papeis[p] = { nome, cidade: "Pedra Alta", tipo, id: (tipo === "pessoa" ? "npc|" : "x|") + nome, ...(tipo === "pessoa" ? { local: "Praça da Pedra" } : {}) };
  }
  const ord = F.etapas.map((x) => x.id);
  const etapa = chave ? F.escolhas[chave].etapa : ord[0];
  const ix = ord.indexOf(etapa);
  const feitas = {}, acesas = {};
  ord.slice(0, Math.max(0, ix)).forEach((id) => { feitas[id] = { dia: 1 }; acesas[id] = 1; });
  acesas[etapa] = 1;
  return { v: 1, id: F.id, tipo: F.tipo, inicio: 1, ultimoAvanco: 1, papeis, feitas, escolhas: {}, acesas, reviravoltas: [], consequencias: [], estado: "aberta" };
}
const ESTADO = { dia: 1, personagem: { moedas: 500 } };
function escolhaAberta(id, chave) {
  const F = ficha(id);
  const R = registoNaEscolha(F, chave);
  const v = vereditoDaEscolha(F, R, chave, { estado: ESTADO });
  return v ? { quest: id, titulo: F.titulo, ...v } : null;
}

/* ============================================================ */
sec("§1 S4 — A ESCOLHA ABERTA: a frase que escolhe com outras palavras");
{
  /* a régua: uma carta à frente, com folga — marca; duas no páreo — pergunta;
     nada das cartas — null (a frase segue para o turno, com o fato de ferro) */
  const MARCA = [
    ["o_celeiro_de_inverno", "trigo", "Abro as portas do celeiro a quem tem fome.", "abrir"],
    ["o_celeiro_de_inverno", "trigo", "Queimo o trigo antes que alguém o compre.", "queimar"],
    ["o_celeiro_de_inverno", "trigo", "Fico de vigia ao trigo, junto com o dono.", "guardar"],
    ["os_dias_que_faltam", "segredo", "Conto tudo o que a curandeira disse.", "contar"],
    ["os_dias_que_faltam", "segredo", "Calo-me e procuro a cura sem dizer nada a ninguém.", "calar"],
    ["os_dias_que_faltam", "cura", "Pago o preço que pedem pela erva.", "pagar"],
    ["os_dias_que_faltam", "cura", "Roubo a erva do horto.", "roubar"],
    ["os_dias_que_faltam", "cura", "Confio no tratamento lento da curandeira.", "esperar"],
    ["o_que_desce_ao_anoitecer", "destino", "Entrego a fera à aldeia.", "aldeia"],
    ["o_que_desce_ao_anoitecer", "destino", "Ponho-lhe uma coleira e levo-a viva até a praça.", "coleira"],
    ["o_que_desce_ao_anoitecer", "destino", "Levo a besta para o alto do monte e solto-a lá em cima.", "monte"],
    ["o_enforcado_de_amanha", "forca", "Mostro a prova ao juiz, na praça.", "mostrar"],
    ["o_enforcado_de_amanha", "forca", "Tiro o acusado da cela durante a noite.", "soltar"],
    ["o_enforcado_de_amanha", "forca", "Guardo a prova e deixo-o na cela mais uns dias.", "guardar"],
    ["o_livro_dos_nomes", "livro", "Queimo o livro folha a folha.", "queimar"],
    ["o_livro_dos_nomes", "livro", "Devolvo o livro ao escrivão, inteiro.", "devolver"],
    ["o_livro_dos_nomes", "livro", "Ponho uma cópia no lugar dele, com os nomes trocados.", "trocar"],
    ["as_armas_do_poco", "armas", "Dou uma lança a cada porta da vila.", "armar"],
    ["as_armas_do_poco", "armas", "Atiro as armas ao poço velho.", "poco"],
    ["as_armas_do_poco", "armas", "Vendo as armas ao mercador de passagem.", "vender"],
    ["a_carta_que_nao_se_abre", "carta", "Abro a carta.", "abrir"],
    ["a_carta_que_nao_se_abre", "carta", "Queimo a carta.", "queimar"],
    ["a_carta_que_nao_se_abre", "carta", "Devolvo a carta fechada.", "guardar"],
    ["a_carta_que_nao_se_abre", "frente", "Ponho-me entre os dois.", "interpor"],
    ["a_carta_que_nao_se_abre", "frente", "Pago a dívida dele.", "pagar"],
    ["a_carta_que_nao_se_abre", "frente", "Deixo que acertem as contas como antigamente.", "deixar"],
  ];
  for (const [q, c, f, quer] of MARCA) {
    const e = escolhaAberta(q, c);
    const r = e ? aCartaDaFrase(f, e, {}) : null;
    t(`marca · ${q}/${c} · «${f}» → ${quer}`, r && r.tipo === "marca" && r.opcao === quer, J(r));
  }
  /* os pares que separam os lados: a mesma frase, outra quest — outra carta, ou nenhuma */
  const ePoco = escolhaAberta("as_armas_do_poco", "armas"), eLivro = escolhaAberta("o_livro_dos_nomes", "livro"), eCarta = escolhaAberta("a_carta_que_nao_se_abre", "carta");
  t("par · «Queimo o livro» queima o livro, e nas armas do poço não escolhe nada", (aCartaDaFrase("Queimo o livro.", eLivro, {}) || {}).opcao === "queimar" && aCartaDaFrase("Queimo o livro.", ePoco, {}) === null);
  t("par · «Abro a carta» abre-a; «Queimo a carta» queima-a (o verbo é o que separa)", (aCartaDaFrase("Abro a carta.", eCarta, {}) || {}).opcao === "abrir" && (aCartaDaFrase("Queimo a carta.", eCarta, {}) || {}).opcao === "queimar");

  const PERGUNTA = [
    ["o_celeiro_de_inverno", "trigo", "Abro as portas do celeiro ou queimo o trigo.", ["abrir", "queimar"]],
    ["os_dias_que_faltam", "cura", "Fico com a erva.", ["pagar", "roubar"]],
    ["o_que_desce_ao_anoitecer", "destino", "Levo a fera.", ["coleira", "monte"]],
    /* MOVIDA (Pacote P, a 24.ª sessão: o alcance do «não»): «soltar» diz «sem prova nem perdão» — a prova está
       na oração negada dela, e quem faz alguma coisa COM a prova fala das duas cartas que a afirmam */
    ["o_enforcado_de_amanha", "forca", "Faço alguma coisa com a prova.", ["mostrar", "guardar"]],
    ["as_armas_do_poco", "armas", "Decido o que fazer com as armas.", ["armar", "poco", "vender"]],
    ["a_carta_que_nao_se_abre", "carta", "Queimo a carta ou abro-a de uma vez.", ["abrir", "queimar"]],
  ];
  for (const [q, c, f, quer] of PERGUNTA) {
    const e = escolhaAberta(q, c);
    const r = e ? aCartaDaFrase(f, e, {}) : null;
    const ok = r && r.tipo === "pergunta" && quer.every((x) => r.opcoes.includes(x)) && r.opcoes.length >= 2 && r.opcoes.length <= 3;
    t(`pergunta · ${q}/${c} · «${f}» → ${quer.join(" ou ")}`, ok, J(r));
    if (ok) t(`  · a linha pergunta qual, com as cartas, e não nomeia mecanismo`, /^⚑ Qual destas você escolhe: «/.test(r.linha) && !/carta \d|opção|marca|sistema/i.test(r.linha.replace("Toque na carta", "")), r.linha);
  }

  const NULA = [
    ["o_celeiro_de_inverno", "trigo", "Falo com o dono sobre o tempo que vai fazer.", {}],
    ["os_dias_que_faltam", "cura", "Olho à minha volta.", {}],
    ["a_carta_que_nao_se_abre", "carta", "Abro a carta?", {}],
    ["o_celeiro_de_inverno", "trigo", "Queimo o trigo.", { leitura: { negada: true } }],
    ["o_livro_dos_nomes", "livro", "Queimo o livro.", { leitura: { condicional: true } }],
    ["o_livro_dos_nomes", "livro", "Olho para o livro, folha a folha.", { leitura: { familia: "olhar" } }],
    ["as_armas_do_poco", "armas", "Espero para ver o que fazem às armas.", { leitura: { familia: "esperar" } }],
    ["as_armas_do_poco", "armas", "/ajuda", {}],
    ["o_enforcado_de_amanha", "forca", "Pergunto ao mestre quem viu o crime.", { leitura: { familia: "perguntar_ao_mestre" } }],
    ["o_enforcado_de_amanha", "forca", "Mostro a prova ao juiz.", { leitura: { pergunta: true } }],
  ];
  for (const [q, c, f, o] of NULA) {
    const e = escolhaAberta(q, c);
    t(`não é desta porta · «${f}» ${J(o)}`, e && aCartaDaFrase(f, e, o) === null, J(e && aCartaDaFrase(f, e, o)));
  }
  /* a negada, SEM a linha do ouvido (a bancada da decisão, D9: «não vou queimar o livro» marcava a carta) —
     nas duas portas, a do conteúdo e a do verbo; e o par: a mesma frase sem o «não» escolhe */
  const NEGADAS = [
    ["o_livro_dos_nomes", "livro", "Não vou queimar o livro agora."],
    ["o_celeiro_de_inverno", "trigo", "Nunca abro as portas do celeiro."],
    ["as_armas_do_poco", "armas", "Jamais vendo as armas ao mercador."],
    ["os_dias_que_faltam", "cura", "Não roubo a erva do horto."],
  ];
  for (const [q, c, f] of NEGADAS) {
    const e = escolhaAberta(q, c);
    const sim = f.replace(/^(Não vou |Nunca |Jamais |Não )/, "").replace(/^\w/, (x) => x.toUpperCase());
    t(`negada · «${f}» não escolhe (nem pelo conteúdo nem pelo verbo); «${sim}» escolhe`, aFraseNega(f) && aCartaDaFrase(f, e, {}) === null && aEscolhaDaFrase(f, [e]) === null && (aCartaDaFrase(sim, e, {}) || {}).tipo === "marca", J(aCartaDaFrase(sim, e, {})));
  }
  t("aFraseNega: «nao», «nunca», «jamais», com ou sem acento; «anão» e «canonizar» não", aFraseNega("nao quero") && aFraseNega("NUNCA") && !aFraseNega("o anão queima o livro") && !aFraseNega("") && !aFraseNega(null));
  t("uma carta só, ou nenhuma: não há o que escolher", aCartaDaFrase("Queimo o trigo", { opcoes: [{ id: "a", texto: "queimar o trigo" }] }) === null && aCartaDaFrase("x", { opcoes: [] }) === null);

  /* a varredura: cada carta de cada escolha aberta, dita pelo seu próprio texto, marca-se a si mesma ou
     pergunta com ela no páreo — nunca marca OUTRA carta */
  let abertas = 0, cartas = 0, outra = [];
  for (const F of BIBLIOTECA_DE_QUESTS) for (const c of Object.keys(F.escolhas || {})) {
    const e = escolhaAberta(F.id, c);
    if (!e) continue;
    abertas++;
    for (const o of e.opcoes) {
      cartas++;
      const r = aCartaDaFrase(o.texto + ".", e, {});
      if (r && r.tipo === "marca" && r.opcao !== o.id) outra.push(`${F.id}/${c}/${o.id}→${r.opcao}`);
      if (r && r.tipo === "pergunta" && !r.opcoes.includes(o.id)) outra.push(`${F.id}/${c}/${o.id}→?${r.opcoes}`);
    }
  }
  console.log(`      · ${abertas} escolhas abertas na biblioteca, ${cartas} cartas`);
  t("varredura · nenhuma carta, dita pelo próprio texto, escolhe outra", abertas >= 50 && outra.length === 0, outra.join(" | "));

  /* o fato de ferro enquanto está aberta: DE FATO, e não só o veto */
  let semFato = [];
  for (const F of BIBLIOTECA_DE_QUESTS) for (const c of Object.keys(F.escolhas || {})) {
    const e = escolhaAberta(F.id, c);
    if (!e) continue;
    const p = aEscolhaAbertaNaPauta(e);
    if (!p || p.balanco.length !== 1 || p.naoPode.length !== 1 || p.balanco[0].length > A_QUEST_ATE_O_FIM.aberta.teto || !/nada do que as cartas oferecem aconteceu/.test(p.balanco[0])) semFato.push(F.id + "/" + c);
  }
  t("toda escolha aberta da biblioteca dá o fato de ferro (balanço ≤ 190) e o veto", semFato.length === 0, semFato.join(" "));
  const eC = escolhaAberta("o_celeiro_de_inverno", "trigo");
  const fa = aEscolhaAbertaNaPauta(eC);
  const pa = porNaPauta(porNaPauta({}, "balanco", fa.balanco), "naoPode", fa.naoPode);
  const tx = textoDaPauta(pa, { turno: 99999 });
  t("na pauta, o fato vai como DE FATO (ferro) e o veto como NÃO PODE", tx.includes(fa.balanco[0]) && tx.includes(fa.naoPode[0]) && /DE FATO/.test(tx), tx.slice(0, 300));
  t("o fato vai pelo canal de um turno (balanco e naoPode são secções dele)", PAUTA_DE_UM_TURNO.secoes.includes("balanco") && PAUTA_DE_UM_TURNO.secoes.includes("naoPode") && (() => { const j = juntarNaPautaDeUmTurno(null, fa); return J(j.balanco) === J(fa.balanco) && J(j.naoPode) === J(fa.naoPode); })());
}

/* ============================================================ */
sec("§1b S4 — A DECISÃO ABERTA GANHA DA PORTA DA TROCA (segunda etapa)");
{
  /* a troca que a porta única nega, pergunta ou põe no cartão (frase 34) saltava as cartas: com a decisão
     aberta, a frase que casa com uma carta fica com a carta; só a que não casa com nenhuma segue para a
     troca. Quests que não são a jogada (o Livro dos Nomes fica de fora), e frases que não são da bancada */
  const P = (caminho) => ({ troca: true, caminho });
  const CARTA = [
    ["as_armas_do_poco", "armas", "Vendo as armas ao mercador de passagem.", P("cartao"), "vender"],
    ["as_armas_do_poco", "armas", "Dou uma lança a cada porta da vila.", P("nao"), "armar"],
    ["os_dias_que_faltam", "cura", "Pago o preço que pedem pela erva.", P("cartao"), "pagar"],
    ["os_dias_que_faltam", "cura", "Roubo a erva do horto.", P("pergunta"), "roubar"],
    ["a_carta_que_nao_se_abre", "frente", "Pago a dívida dele.", P("nao"), "pagar"],
    ["a_carta_que_nao_se_abre", "carta", "Devolvo a carta fechada.", P("nao"), "guardar"],
    ["o_celeiro_de_inverno", "trigo", "Queimo o trigo antes que alguém o compre.", P("cartao"), "queimar"],
    ["o_enforcado_de_amanha", "forca", "Mostro a prova ao juiz, na praça.", P("nao"), "mostrar"],
    ["o_que_desce_ao_anoitecer", "destino", "Entrego a fera à aldeia.", P("nao"), "aldeia"],
    ["o_celeiro_de_inverno", "trigo", "Abro as portas do celeiro ou queimo o trigo.", P("cartao"), ["abrir", "queimar"]],
    ["as_armas_do_poco", "armas", "Decido o que fazer com as armas.", P("pergunta"), ["armar", "poco", "vender"]],
  ];
  for (const [q, c, f, porta, quer] of CARTA) {
    const e = escolhaAberta(q, c);
    const kc = aCartaDaFrase(f, e, {});
    const ok = quemFicaComAFrase(porta, kc) === "carta" && (Array.isArray(quer) ? kc.tipo === "pergunta" && quer.every((x) => kc.opcoes.includes(x)) : kc.tipo === "marca" && kc.opcao === quer);
    t(`a carta ganha da troca «${porta.caminho}» · ${q}/${c} · «${f}» → ${[].concat(quer).join(" ou ")}`, ok, J(kc));
  }
  /* a troca de verdade no meio da decisão continua a ser troca: nenhuma carta casa */
  const TROCA = [
    ["as_armas_do_poco", "armas", "Compro um pão no balcão.", P("cartao")],
    ["o_celeiro_de_inverno", "trigo", "Pago duas moedas pela caneca.", P("cartao")],
    ["a_carta_que_nao_se_abre", "carta", "Compro uma vela ao taberneiro.", P("nao")],
    ["o_enforcado_de_amanha", "forca", "Compro pão e queijo para a viagem.", P("cartao")],
    ["o_que_desce_ao_anoitecer", "destino", "Vendo a pele de lobo ao curtidor.", P("cartao")],
    ["os_dias_que_faltam", "segredo", "Peço um quarto para a noite ao estalajadeiro.", P("pergunta")],
  ];
  for (const [q, c, f, porta] of TROCA) {
    const e = escolhaAberta(q, c);
    const kc = aCartaDaFrase(f, e, {});
    t(`a troca de verdade segue troca · ${q}/${c} · «${f}» (${porta.caminho})`, kc === null && quemFicaComAFrase(porta, kc) === "troca", J(kc));
  }
  /* sem a troca que salta (ou com a troca que o sistema aplica ou rola), a ordem de sempre — o verbo primeiro */
  const eA = escolhaAberta("as_armas_do_poco", "armas");
  const kA = aCartaDaFrase("Vendo as armas ao mercador de passagem.", eA, {});
  const VERBO = [null, undefined, {}, { troca: false, caminho: "nao" }, P("aplicado"), P("dado"), P("recolher"), { troca: true }];
  for (const porta of VERBO) t(`a ordem de sempre sem a troca que salta · ${J(porta)}`, quemFicaComAFrase(porta, kA) === "verbo" && quemFicaComAFrase(porta, null) === "verbo");
  t("lixo não estoura e dá a ordem de sempre", quemFicaComAFrase("x", 3) === "verbo" && quemFicaComAFrase(P("nao"), "lixo") === "troca" && quemFicaComAFrase(P("nao"), { tipo: "outro" }) === "troca");
  t("aCartaFicaComAFrase: a marca e a pergunta ficam com a carta (e a IA leitora não é chamada); o resto não",
    aCartaFicaComAFrase({ tipo: "marca", opcao: "x" }) && aCartaFicaComAFrase({ tipo: "pergunta", opcoes: ["a", "b"] }) && !aCartaFicaComAFrase(null) && !aCartaFicaComAFrase({ tipo: "outro" }) && !aCartaFicaComAFrase("marca"));
  t("a regra mora na tabela (as três trocas da frase 34)", J(A_QUEST_ATE_O_FIM.encruzilhada.trocaQueSalta) === J(["nao", "pergunta", "cartao"]) && Object.isFrozen(A_QUEST_ATE_O_FIM.encruzilhada.trocaQueSalta));
}

/* ============================================================ */
sec("§3b S6 — O CARTÃO DO ENCONTRO: a escolha dita pelo que ela é ganha do «Do seu jeito»");
{
  const ONDE_C = { lugar: "Gruta do Sal", dentroDe: "", cidade: "Lagoa Funda" };
  const conf = (nome, quem) => oConfrontoAqui([{ quest: "q", etapa: "fim", confronto: { papel: "chefe", id: "", nome, quem, covil: { nome: ONDE_C.lugar, cidade: ONDE_C.cidade } } }], ONDE_C, {});
  const C1 = conf("Hroald Sem-Dentes", "quem guarda a gruta");
  const C2 = conf("Vesna Fumo", "quem vende os afogados");
  const ESTR = { ...C1, tabela: "estrada", quemViu: "heroi", quest: null, fala: false };
  const leia = (f) => { try { return oOuvido(f, { presentes: [], adversarios: [] }); } catch { return null; } };
  const MARCA = [
    [C1, "Recuo um passo e depois outro, para a saída.", "recuar"],
    [C1, "Afasto-me devagar, para trás.", "recuar"],
    [C1, "Retiro-me antes que ele me veja.", "recuar"],
    [C2, "Volto para trás pelo mesmo túnel.", "recuar"],
    [C1, "Ataco-a com tudo o que tenho.", "lutar"],
    [C2, "Golpeio-o com o machado.", "lutar"],
    [C2, "Avanço e ataco-o de frente.", "lutar"],
    [C1, "Prendo-o com a corda que trago.", "capturar"],
    [C2, "Amarro-a antes que fuja.", "capturar"],
    [C1, "Tento capturá-lo vivo.", "capturar"],
    [ESTR, "Contorno o bando por fora da estrada.", "evitar"],
    [ESTR, "Desvio do caminho pelo mato.", "evitar"],
    [ESTR, "Fujo a correr antes que me alcancem.", "fugir"],
    [ESTR, "Golpeio o primeiro que se mexer.", "lutar"],
  ];
  for (const [e, f, quer] of MARCA) {
    const l = leia(f);
    const k = aEscolhaDoCartaoPeloConteudo(e, { frase: f, leitura: l });
    const d = oCartaoDianteDaFrase(e, { frase: f, leitura: l, pericia: "", armamento: [] });
    t(`marca «${quer}» · «${f}» (${e.tabela})`, k && k.marca === quer && d && d.marca === quer, J({ k, d }));
  }
  /* o que o cartão não oferece segue para o «Do seu jeito» (a espera sem `ditas`), e a pergunta, o olhar e a negada não escolhem */
  const NADA = [
    [C1, "Estendo-lhe um pedaço de pão."],
    [C2, "Imito o pio de um pássaro ferido."],
    [C1, "Olho para as paredes da gruta."],
    [C1, "Não recuo."],
    [C2, "Recuo ou luto?"],
    [C1, "Canto uma canção antiga da minha terra."],
    /* quem não fala (sem Falar no cartão): a conversa é «Do seu jeito», e o «deixar passar» não é Esconder-se */
    [ESTR, "Falo baixinho com os lobos, para me deixarem passar."],
    [ESTR, "Converso com o bicho até ele me deixar seguir viagem."],
  ];
  for (const [e, f] of NADA) {
    const l = leia(f);
    const k = aEscolhaDoCartaoPeloConteudo(e, { frase: f, leitura: l });
    const d = oCartaoDianteDaFrase(e, { frase: f, leitura: l, pericia: "", armamento: [] });
    t(`não é escolha do cartão · «${f}»`, k === null && d && d.espera && !d.ditas, J({ k, d }));
  }
  /* a escolha que o cartão não deixa (Falar com quem não fala; Esconder-se de quem já viu) não se marca por palavras */
  const naoFala = escolhasDoEncontro(C1, {}).find((x) => x.id === "negociar");
  t("Falar indisponível (quem não fala): «converso com ele» não marca Falar", naoFala && !naoFala.disponivel && (aEscolhaDoCartaoPeloConteudo(C1, { frase: "Converso com ele, frente a frente." }) || {}).marca !== "negociar");
  /* duas escolhas ditas: o cartão pergunta, sem «Do seu jeito» */
  const emp = aEscolhaDoCartaoPeloConteudo(C1, { frase: "Prendo-o com a corda ou recuo para a saída.", leitura: null });
  t("duas escolhas ditas em alternativa: empate, e o cartão espera com `ditas`", emp && Array.isArray(emp.empate) && emp.empate.includes("capturar") && emp.empate.includes("recuar"), J(emp));
  t("fora da fase da escolha, nada", aEscolhaDoCartaoPeloConteudo({ ...C1, fase: "resolvido" }, { frase: "Recuo." }) === null && aEscolhaDoCartaoPeloConteudo(null, { frase: "Recuo." }) === null);
  t("toda escolha das duas tabelas tem a sua frase (O_QUE_A_ESCOLHA_DIZ)", ESCOLHAS_DO_CONFRONTO.ordem.every((id) => O_QUE_A_ESCOLHA_DIZ.confronto[id]) && ESCOLHAS_DO_ENCONTRO.ordem.every((id) => O_QUE_A_ESCOLHA_DIZ.estrada[id]));
  t("cada escolha, dita pela própria frase, marca-se a si mesma (nunca outra)", ["confronto", "estrada"].every((tab) => {
    const e = tab === "confronto" ? C1 : ESTR;
    const disp = escolhasDoEncontro(e, {}).filter((x) => x.disponivel).map((x) => x.id);
    return disp.every((id) => { const k = aEscolhaDoCartaoPeloConteudo(e, { frase: O_QUE_A_ESCOLHA_DIZ[tab][id] + "." }); return !k || k.marca === id || (k.empate || []).includes(id); });
  }));
  t("a criatura dita pelo que é (Pacote L) continua: «Ataco o morto» marca Lutar pelo ouvido", (() => { const f = "Ataco o morto."; const d = oCartaoDianteDaFrase(C1, { frase: f, leitura: leia(f), pericia: "", armamento: [] }); return d && d.marca === "lutar"; })());
  t("a fiação: a frase que disse duas escolhas não vira «Do seu jeito»", /if \(d\.espera && !\(Array\.isArray\(d\.ditas\) && d\.ditas\.length\)\) \{\s*const sj = oSeuJeitoDaFrase\(/.test(fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8")));
}

/* ============================================================ */
sec("§2 S5 — O GANHO QUE É INFORMAÇÃO: o valor de verdade, dito e sabido");
{
  /* «A Mão que Mudou de Lado», a amnistia: o desertor conta onde está guardado o arquivo */
  const F = ficha("a_mao_que_mudou_de_lado");
  const MUNDOS = [["Brann", "Selma"], ["Odo", "Ilse"], ["Garrick", "Mira"], ["Tomas", "Yara"]];
  for (const ns of MUNDOS) {
    const R = registoNaEscolha(F, "preco", ns);
    R.papeis.arquivo = { ...R.papeis.arquivo, nome: `Cripta de ${ns[1]}` };
    const v = vereditoDaEscolha(F, R, "preco", { estado: ESTADO });
    const op = v && v.opcoes.find((o) => o.id === "amnistia");
    t(`amnistia (${ns[0]}) · o veredito diz o sítio de verdade: Cripta de ${ns[1]}`, op && op.revela && op.revela.tipo === "lugar" && op.revela.onde && op.revela.onde.nome === `Cripta de ${ns[1]}`, J(op && op.revela));
    const p = aPautaDaEscolhaComAVerdade(op, { aqui: false });
    t(`  · o fato do turno leva «o lugar é Cripta de ${ns[1]}», e o veto de não o trocar`, p && p.fato[0].includes(`o lugar é Cripta de ${ns[1]}`) && p.naoPode.includes(A_QUEST_ATE_O_FIM.revela.naoPode), J(p));
    const R2 = escolherNaQuest(F, R, "preco", "amnistia", { estado: ESTADO });
    t(`  · escolhida, o registo guarda o que o herói soube (sabidos.arquivo)`, R2 !== R && R2.sabidos && R2.sabidos.arquivo && R2.sabidos.arquivo.o.includes("onde"), J(R2.sabidos));
    const out = v.opcoes.filter((o) => o.id !== "amnistia");
    t(`  · as outras cartas não revelam nada, e o fato delas não diz «o que o herói fica sabendo»`, out.every((o) => !o.revela && !aPautaDaEscolhaComAVerdade(o, {}).fato[0].includes(A_QUEST_ATE_O_FIM.revela.cabeca)));
  }

  /* a classe, em toda a biblioteca: a carta que revela quem está à frente no clímax (o hostil, pessoa)
     dá o nome dele e o covil — em qualquer quest a que se dê `revela` */
  let provadas = 0;
  const falhas = [];
  for (const F0 of BIBLIOTECA_DE_QUESTS) {
    const cl = Object.values(oClimaxDaQuest(F0)).find((x) => x && x.hostil && x.covil && PAPEIS_DA_QUEST[F0.papeis[x.hostil].de].tipo === "pessoa");
    const chave = Object.keys(F0.escolhas || {}).find((c) => escolhaAberta(F0.id, c));
    if (!cl || !chave) continue;
    const opId = Object.keys(F0.escolhas[chave].opcoes)[0];
    const F = JSON.parse(JSON.stringify(F0));
    F.escolhas[chave].opcoes[opId].revela = { papel: cl.hostil, o: ["nome", "onde"] };
    if (!validarQuest(F).ok) { falhas.push(F0.id + ": não valida"); continue; }
    const R = registoNaEscolha(F, chave);
    const v = vereditoDaEscolha(F, R, chave, { estado: ESTADO });
    const op = v && v.opcoes.find((o) => o.id === opId);
    const nome = R.papeis[cl.hostil].nome, covil = R.papeis[cl.covil].nome;
    const rv = op && op.revela;
    const p = aPautaDaEscolhaComAVerdade(op, { aqui: true });
    const R2 = escolherNaQuest(F, R, chave, opId, { estado: ESTADO });
    const v2 = estadoDaQuest(F, R2, { estado: ESTADO });
    const ok = rv && rv.nome === nome && rv.onde && rv.onde.nome === covil && p.fato[0].includes(`é ${nome}`) && p.fato[0].includes(`está em ${covil}${A_QUEST_ATE_O_FIM.revela.aqui}`)
      && (rv.doFio ? p.semVeto.includes(LINHA_DO_VILAO.vetos.quemManda) : p.semVeto.length === 0)
      && v2 && v2.sabidos.includes(cl.hostil);
    if (ok) provadas++; else falhas.push(`${F0.id}/${chave}/${opId}: ${J(rv)} ${J(p && p.semVeto)} ${J(v2 && v2.sabidos)}`);
  }
  console.log(`      · ${provadas} quests com clímax de pessoa e escolha aberta, cada uma com \`revela\` dado à primeira carta`);
  t("classe · em toda quest, a carta que revela dá o nome e o covil de verdade, «aqui mesmo», e o herói passa a saber", provadas >= 10 && falhas.length === 0, falhas.slice(0, 4).join(" | "));

  /* aqui, longe, e sem saber: o fato não contradiz o estado */
  const op = { id: "x", texto: "deixar o servo ir em troca de um nome", ganha: "Diz a você o nome de quem anda farejando, e onde dorme.", custa: "Fica a dever.", revela: { papel: "cacador", tipo: "pessoa", o: ["nome", "onde"], doFio: true, como: "quem anda farejando", nome: "Hal Dentes-Frios", onde: { nome: "Moinho Velho", cidade: "Pedra Alta" } } };
  const aqui = aPautaDaEscolhaComAVerdade(op, { aqui: true }), longe = aPautaDaEscolhaComAVerdade(op, { aqui: false }), nem = aPautaDaEscolhaComAVerdade(op, {});
  t("par · com o confronto aqui, o fato diz «aqui mesmo»; longe, diz «é lá que se vai»", aqui.fato[0].includes("Moinho Velho — aqui mesmo") && longe.fato[0].includes("Moinho Velho — é lá que se vai") && !aqui.fato[0].includes("é lá que se vai"));
  t("sem saber onde o herói está, o fato não afirma nem uma coisa nem outra", !nem.fato[0].includes("aqui mesmo") && !nem.fato[0].includes("é lá que se vai") && nem.fato[0].includes("está em Moinho Velho"));
  t("o ganho troca a alcunha pelo nome («quem anda farejando» → Hal Dentes-Frios)", /o que isso dá: Diz a você o nome de Hal Dentes-Frios/.test(aqui.fato[0]) || /Hal Dentes-Frios é|quem anda farejando é Hal Dentes-Frios/.test(aqui.fato[0]), aqui.fato[0]);
  t("o fato diz quem é: «quem anda farejando é Hal Dentes-Frios»", aqui.fato[0].includes("quem anda farejando é Hal Dentes-Frios"));
  t("a gente do vilão: o veto «não diz quem manda» sai da pauta deste turno (semVeto)", J(aqui.semVeto) === J([LINHA_DO_VILAO.vetos.quemManda]));
  const semFio = aPautaDaEscolhaComAVerdade({ ...op, revela: { ...op.revela, doFio: false } }, { aqui: true });
  t("par · quem não é do vilão não tira veto nenhum", semFio.semVeto.length === 0);
  /* nenhum veto do mesmo turno proíbe o que o fato diz: o do servo sai, e o novo só proíbe trocar */
  const um = juntarNaPautaDeUmTurno({ naoPode: [LINHA_DO_VILAO.vetos.quemManda] }, aqui);
  t("o canal de um turno leva o semVeto junto (é ele que a pauta lê para tirar o veto)", J(um.semVeto) === J(aqui.semVeto) && PAUTA_DE_UM_TURNO.tira === "semVeto");
  /* jogado, e não lido: a pauta do turno com o veto do servo no canal e o semVeto ao lado — o veto sai, o resto fica */
  const OUTRO = "falar do tempo que vai fazer";
  const com = aPautaDoTurno({ pautaDeUmTurno: { naoPode: [LINHA_DO_VILAO.vetos.quemManda, OUTRO], semVeto: [LINHA_DO_VILAO.vetos.quemManda] } }, { frase: "olho em volta" }, {});
  const semTira = aPautaDoTurno({ pautaDeUmTurno: { naoPode: [LINHA_DO_VILAO.vetos.quemManda, OUTRO] } }, { frase: "olho em volta" }, {});
  t("par · com o semVeto, a pauta do turno perde o veto do servo e guarda os outros; sem ele, o veto fica",
    !com.pauta.naoPode.includes(LINHA_DO_VILAO.vetos.quemManda) && com.pauta.naoPode.includes(OUTRO) && semTira.pauta.naoPode.includes(LINHA_DO_VILAO.vetos.quemManda));
  t("e o semVeto não é secção: nenhuma linha dele vai ao texto como linha própria", !textoDaPauta(com.pauta, { turno: 99999 }).includes("semVeto"));

  /* validarQuest: o `revela` é dado e é provado */
  const Fm = JSON.parse(JSON.stringify(ficha("o_enforcado_de_amanha")));
  Fm.escolhas.forca.opcoes.guardar.revela = { papel: "ninguem", o: ["nome"] };
  t("validarQuest recusa o revela de um papel que a quest não tem", !validarQuest(Fm).ok);
  const lugarP = Object.keys(Fm.papeis).find((p) => PAPEIS_DA_QUEST[Fm.papeis[p].de].tipo === "lugar");
  Fm.escolhas.forca.opcoes.guardar.revela = { papel: lugarP, o: ["nome"] };
  t("validarQuest recusa revelar o «nome» de um lugar (O_QUE_SE_REVELA.lugar só tem «onde»)", !validarQuest(Fm).ok && !O_QUE_SE_REVELA.lugar.includes("nome"));
  Fm.escolhas.forca.opcoes.guardar.revela = { papel: lugarP, o: ["onde"] };
  t("e aceita o «onde» de um lugar", validarQuest(Fm).ok);
  t("toda a biblioteca valida com os revela que tem", BIBLIOTECA_DE_QUESTS.every((q) => validarQuest(q).ok));

  /* A VARREDURA DAS CARTAS QUE PROMETEM SABER: a carta cujo ganho diz que o HERÓI fica a saber um nome
     ou um sítio tem `revela` — ou está aqui isenta, com o motivo escrito. Uma carta nova que prometa
     saber sem uma coisa nem outra quebra a suíte. */
  const PROMETE = /(diz a você|conta a você|você fica sabendo|você fica com o nome|segue o rastro até|você vê o que)/i;
  const ISENTAS = {
    "a_carta_que_nao_se_abre/carta/abrir": "o que se sabe é o que a carta diz — a carta não tem texto no sistema; a prosa lê-a na cena",
    "o_sangue_do_outro_lado/segredo/calar": "o que se sabe é o próximo passo do vilão: dizê-lo subia a camada dele, e o plano tem a régua própria (CAMPOS_DA_CAMADA)",
    "a_estalagem_do_temporal/noite/trocar": "o nome é o do vilão: dá-lo pela carta saltava a camada do rosto",
    "as_pegadas_no_barro/rasto/seguir": "o sítio e a hora em que a fera dorme não existem no sistema (o clímax desta não tem covil)",
    "o_enforcado_de_amanha/forca/guardar": "o rastro é o passo seguinte da quest (a etapa que se abre), e não um nome dito agora",
    "do_outro_lado_do_vau/rosto/chamar": "o que se vê é o que o vilão quer — camada do plano, com a régua própria",
  };
  const semRevela = [];
  for (const Fq of BIBLIOTECA_DE_QUESTS) for (const [c, e] of Object.entries(Fq.escolhas || {})) for (const [id, o] of Object.entries(e.opcoes)) {
    if (!PROMETE.test(String(o.ganha || ""))) continue;
    const k = `${Fq.id}/${c}/${id}`;
    if (!o.revela && !ISENTAS[k]) semRevela.push(k);
  }
  t("varredura · toda carta que promete ao herói um nome ou um sítio tem `revela`, ou é isenta com motivo", semRevela.length === 0, semRevela.join(" | "));
  t("e nenhuma isenção apodreceu (cada uma ainda promete)", Object.keys(ISENTAS).every((k) => { const [q, c, id] = k.split("/"); const o = ((ficha(q) || {}).escolhas || {})[c]; return o && o.opcoes[id] && PROMETE.test(o.opcoes[id].ganha) && !o.opcoes[id].revela; }));
}

/* ============================================================ */
sec("§3 S6 — O CONFRONTO COM A PESSOA");
{
  const ONDE = { lugar: "Moinho Velho", dentroDe: "", cidade: "Pedra Alta" };
  const GENTE = [
    { nome: "Sigrun Vale-Escuro, a Cobradora", genero: "f", raca: "anã", oficio: "cobradora", rotulo: "quem cobra a portagem" },
    { nome: "Edmar Corvo", genero: "m", raca: "humano", oficio: "ferreiro", rotulo: "quem forja as correntes" },
    { nome: "Lys Brasa, o Juiz da Ponte", genero: "f", raca: "elfa", oficio: "", rotulo: "quem julga na ponte" },
    { nome: "Ottar Pé-Leve", genero: "m", raca: "", oficio: "contrabandista", rotulo: "quem leva o sal" },
    { nome: "Nhara Sete-Fios", genero: "", raca: "", oficio: "tecelã", rotulo: "quem tece os nomes" },
  ];
  const OUTROS = ["Wilmot", "Agnes Turfa", "Petra do Cais"];
  for (const g of GENTE) {
    const passo = { quest: "q_teste", etapa: "fim", confronto: { papel: "chefe", id: "", nome: g.nome, quem: g.rotulo, covil: { nome: ONDE.lugar, cidade: ONDE.cidade } } };
    const e = oConfrontoAqui([passo], ONDE, {});
    const npcs = { [g.nome]: { nome: g.nome, genero: g.genero, raca: g.raca, oficio: g.oficio } };
    const presentes = [...OUTROS, g.nome];
    const sabe = oFatoDoConfronto(e, { npcs, conhece: true, presentes });
    const naoSabe = oFatoDoConfronto(e, { npcs, conhece: false, presentes });
    const proprio = g.nome.split(",")[0];
    const todo = (f) => [...f.resolucao, ...f.naoPode].join(" \n ");
    t(`${proprio} · o herói sabe o nome: o fato do confronto diz «${proprio}»`, todo(sabe).includes(proprio), todo(sabe).slice(0, 240));
    t(`${proprio} · não sabe: o nome próprio não vaza, e vai o rótulo «${g.rotulo}»`, !todo(naoSabe).includes(proprio) && todo(naoSabe).includes(g.rotulo), todo(naoSabe).slice(0, 240));
    const fig = [g.genero === "f" ? "uma mulher" : g.genero === "m" ? "um homem" : "", g.raca, g.oficio].filter(Boolean);
    t(`${proprio} · sem o nome, a figura que se vê vai junto (${fig.join(", ") || "o título"})`, fig.every((x) => todo(naoSabe).includes(x)));
    const q = quemEstaAFrente(e, { npcs, conhece: false, presentes });
    t(`${proprio} · e não é nenhum dos outros presentes (${OUTROS.join(", ")}), que vêm no veto — ela/ele não`, OUTROS.every((o) => q.outros.includes(o) && todo(naoSabe).includes(o)) && !q.outros.includes(g.nome));
  }
  /* os pares: o mesmo cartão, só a pessoa muda — muda o fato; fora do confronto, byte a byte o de sempre */
  const passo = (nome, quem) => ({ quest: "q", etapa: "fim", confronto: { papel: "chefe", id: "", nome, quem, covil: { nome: ONDE.lugar, cidade: ONDE.cidade } } });
  const eA = oConfrontoAqui([passo("Brann Velho", "quem paga os da estrada")], ONDE, {});
  const eB = oConfrontoAqui([passo("Selma Fria", "quem paga os da estrada")], ONDE, {});
  t("par · o mesmo rótulo, outra pessoa sabida: o fato muda com ela", J(oFatoDoConfronto(eA, { conhece: true })) !== J(oFatoDoConfronto(eB, { conhece: true })) && J(oFatoDoConfronto(eA, { conhece: false })) === J(oFatoDoConfronto(eB, { conhece: false })));
  const estrada = { ...eA, tabela: "estrada" };
  t("fora do confronto (o encontro da estrada) é o fato de sempre, byte a byte", J(oFatoDoConfronto(estrada, { conhece: true, presentes: OUTROS })) === J(oFatoDoEncontro(estrada)));
  t("sem contexto, ninguém mais na cena: sem veto de outros, e o rótulo à frente", (() => { const f = oFatoDoConfronto(eA, null); return f.naoPode.every((l) => !l.includes("não é nenhum deles")) && f.resolucao.join(" ").includes("quem paga os da estrada"); })());
  t("o título do nome («, a Cobradora») é figura que se vê, e o nome próprio não", (() => { const q = quemEstaAFrente(oConfrontoAqui([passo("Sigrun Vale-Escuro, a Cobradora", "quem cobra")], ONDE, {}), { conhece: false }); return q.quem.includes("a Cobradora") && !q.quem.includes("Sigrun"); })());
  t("os outros têm teto (O_FATO_DO_CONFRONTO.outros)", quemEstaAFrente(eA, { presentes: ["a", "b", "c", "d", "e", "f"].map((x) => "Gente " + x) }).outros.length === O_FATO_DO_CONFRONTO.outros);
  t("lixo: estado que não é confronto → null; contexto lixo não lança", quemEstaAFrente(null, {}) === null && quemEstaAFrente({ tabela: "estrada" }, {}) === null && !!oFatoDoConfronto(eA, "lixo"));
}

/* ============================================================ */
sec("§4 S7 — O QUE FECHA O PASSO");
{
  /* o «ou» que fecha o passo vai ao Narrador numa secção de prio baixa (O QUE FECHA): numa pauta
     cheia ele cede ANTES do caso (O CASO) e do passo, e nunca passa do teto */
  {
    const fecha = SECOES.find((s) => s.id === "fecha");
    const quadro = SECOES.find((s) => s.id === "quadro");
    t("a secção O QUE FECHA existe, corta depois do caso e do passo, e cede na luta e na pergunta",
      !!fecha && fecha.prio > quadro.prio && fecha.prio > 2.48 && SECOES_QUE_CEDEM.luta.includes("fecha") && SECOES_QUE_CEDEM.pergunta.includes("fecha"));
    const linhaOu = QUESTS_DO_TURNO.passo.ou.replace("{falta}", "vencer ou ganhar a confiança de Ingrid");
    t("a linha do «ou» não fala do mecanismo da casa (sem «condição», «etapa», «sistema»)", !/condi[cç][aã]o|etapa|sistema/i.test(linhaOu));
    let soOCaso = 0, oOuSemOCaso = 0, dentro = 0, cabeSozinha = 0;
    for (let n = 0; n < 24; n++) {
      let p = {};
      p = porNaPauta(p, "momento", "O QUE O HERÓI ACHOU: uma lâmina enterrada", "O PASSO: Chegar a Ingrid no moinho");
      p = porNaPauta(p, "quadro", "o herói já sabe que Ingrid guarda a chave; falta saber de quem ela tem medo");
      p = porNaPauta(p, "fecha", linhaOu);
      if (n) p = porNaPauta(p, "fala", "Brann disse: " + "palavra ".repeat(n * 7)); /* uma fala só (prio 2) que cresce até encher a pauta */
      const tx = textoDaPauta(p);
      if (tx.length <= TETO_DA_PAUTA) dentro++;
      if (n === 0 && tx.includes(linhaOu)) cabeSozinha++;
      const caso = tx.includes("falta saber de quem"), ou = tx.includes(linhaOu);
      if (caso && !ou) soOCaso++;
      if (ou && !caso) oOuSemOCaso++;
    }
    t("numa pauta folgada a linha do «ou» chega ao Narrador", cabeSozinha === 1);
    t("numa pauta cheia, o «ou» sai antes do caso: há pautas só com O CASO, e nenhuma com o «ou» sem O CASO", soOCaso > 0 && oOuSemOCaso === 0, `${soOCaso} · ${oOuSemOCaso}`);
    t("e o texto nunca passa do TETO_DA_PAUTA", dentro === 24);
  }
  /* 04/12 (Pacote S, S4): a asserção mudou — dizia que uma exigência de 400 letras saía cortada no teto; a régua
     nova (oQueFaltaInteiro) nunca corta no meio de uma exigência: a de um caminho só, maior que o teto, vai
     inteira (melhor passar do teto do que mentir pela metade), e o teto vale entre exigências (teste-as-sobras-do-quarto-passo) */
  t("aLinhaDoQueFalta: «Falta: …», sem repetidos, com teto entre exigências e nunca no meio de uma", aLinhaDoQueFalta(["falar com Brann", "falar com Brann", "estar em Vau"]) === "Falta: falar com Brann; estar em Vau" && aLinhaDoQueFalta([]) === "" && aLinhaDoQueFalta(null) === "" && aLinhaDoQueFalta(["x".repeat(400)]) === "Falta: " + "x".repeat(400) && aLinhaDoQueFalta(["x".repeat(100), "y".repeat(100)]).length <= A_QUEST_ATE_O_FIM.falta.teto);
  /* a nota da quest e o passo levam o que falta, em toda quest da biblioteca na primeira etapa */
  let comFalta = 0, semFalta = [];
  for (const F of BIBLIOTECA_DE_QUESTS) {
    const R = registoNaEscolha(F, null);
    const v = estadoDaQuest(F, R, { estado: ESTADO });
    if (!v || !v.visivel || !v.acesa || !v.etapa) continue;
    const p = oPassoDaQuest(F, R, { estado: ESTADO });
    if (p && p.falta.length && p.falta.every((x) => v.faltaTexto.includes(x)) && aLinhaDoQueFalta(p.falta).startsWith("Falta: ")) comFalta++;
    else semFalta.push(F.id);
  }
  console.log(`      · ${comFalta} quests com a primeira etapa à vista`);
  t("toda quest à vista: o passo leva o «o que falta» (o mesmo da vista), e a linha da nota nasce dele", comFalta >= 20 && semFalta.length === 0, semFalta.join(" "));
  t("o PASSO no quadro: oQuadroNaTela leva `falta` (a nota da quest na mesa)", /falta: texto\(Q\.falta\)/.test(fs.readFileSync(new URL("../src/quadro-da-quest.js", import.meta.url), "utf8")));

  /* o verbo com que o passo abre, lido na tabela do ouvido */
  t("aFamiliaDoPasso · «Esperar…» é esperar; «Ouvir…» é olhar; «Chegar…» é mover; «Decidir…» não é gesto", aFamiliaDoPasso("Esperar os da cara tapada no vau") === "esperar" && aFamiliaDoPasso("Ouvir a velha do poço") === "olhar" && aFamiliaDoPasso("Chegar ao moinho") === "mover" && aFamiliaDoPasso("Decidir o que fica do livro") === null);
  t("aFamiliaDaFrase · o primeiro verbo da tabela, conjugado («espero», «sigo para»)", aFamiliaDaFrase("Espero escondido atrás do muro") === "esperar" && aFamiliaDaFrase("") === null);

  /* o gesto que o texto do passo diz e não fecha: em cada etapa da biblioteca cujo verbo é gesto */
  let gestos = 0, falhou = [];
  for (const F of BIBLIOTECA_DE_QUESTS) for (const et of F.etapas) {
    const fam = aFamiliaDoPasso(et.texto);
    if (!fam) continue;
    const antes = { quest: F.id, etapa: et.id, texto: et.texto, falta: ["falar com Brann"] };
    const depois = { ...antes, falta: ["falar com Brann", "estar em Vau de cima"] };
    const outra = Object.values({ a: "olhar", b: "esperar", c: "mover", d: "atacar" }).find((x) => x !== fam);
    const l = oGestoQueNaoFecha({ antes, depois, familia: fam });
    const ok = l && l.startsWith("⚑ " + et.texto.slice(0, 20)) && l.includes("falar com Brann e estar em Vau de cima")
      && oGestoQueNaoFecha({ antes, depois, familia: outra }) === null
      && oGestoQueNaoFecha({ antes, depois: { ...depois, etapa: "outra" }, familia: fam }) === null
      && oGestoQueNaoFecha({ antes, depois: { ...depois, falta: [] }, familia: fam }) === null;
    if (ok) gestos++; else falhou.push(`${F.id}/${et.id}`);
  }
  console.log(`      · ${gestos} etapas da biblioteca abrem com um gesto da tabela do ouvido`);
  t("toda etapa cujo verbo é gesto: o gesto feito e o passo de pé → a linha diz o que falta; outro gesto, passo que andou, ou nada a faltar → silêncio", gestos >= 20 && falhou.length === 0, falhou.slice(0, 5).join(" "));
  t("a linha do gesto não fala do sistema (sem «etapa», «condição», «passo»)", (() => { const l = oGestoQueNaoFecha({ antes: { quest: "q", etapa: "e", texto: "Esperar no vau", falta: ["x"] }, depois: { quest: "q", etapa: "e", falta: ["falar com Odo"] }, familia: "esperar" }); return l && !/etapa|condi[cç][aã]o|passo|sistema/i.test(l); })());
}

/* ============================================================ */
sec("§5 S11 — POUPADO NÃO É MORTO");
{
  const livro = garantirFactos({ pessoas: {
    "Brann Velho": { nome: "Brann Velho", derrotado: { dia: 2, como: "rendido" } },
    "Selma Fria": { nome: "Selma Fria", derrotado: { dia: 2, como: "morto" } },
    "Odo Raso": { nome: "Odo Raso", derrotado: { dia: 3, como: "desacordado" } },
    "Ilse Mó": { nome: "Ilse Mó", derrotado: { dia: 3, como: "fugiu" } },
  } });
  const CASOS = [
    [["Brann Velho"], []], [["Selma Fria"], ["Selma Fria"]], [["Odo Raso"], []], [["Ilse Mó"], []],
    [["Brann Velho", "Selma Fria"], ["Selma Fria"]], [["Selma Fria", "Odo Raso"], ["Selma Fria"]],
    [["Lobo Cinzento"], ["Lobo Cinzento"]], [["Brann Velho", "Lobo Cinzento", "Ilse Mó"], ["Lobo Cinzento"]],
    [["", null, "Selma Fria"], ["Selma Fria"]],
  ];
  for (const [ns, quer] of CASOS) t(`osMortosDeVerdade(${J(ns)}) → ${J(quer)}`, J(osMortosDeVerdade(ns, livro)) === J(quer), J(osMortosDeVerdade(ns, livro)));
  t("o último morto de verdade é o que o fio «o que você matou» puxa: Selma, e não o Brann rendido que caiu depois", osMortosDeVerdade(["Selma Fria", "Brann Velho"], livro).slice(-1)[0] === "Selma Fria");
  t("sem livro, todos contam (ninguém se diz poupado sem o livro o dizer)", J(osMortosDeVerdade(["Brann Velho"], null)) === J(["Brann Velho"]));
  t("lixo → []", J(osMortosDeVerdade(null, livro)) === "[]" && J(osMortosDeVerdade("x", livro)) === "[]");
}

/* ============================================================ */
sec("§6 A FIAÇÃO NO APP, O LIXO E O DETERMINISMO");
{
  const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("S4 · a frase com a escolha aberta passa por aCartaDaFrase: marca abre a carta escolhida; pergunta empurra a linha do sistema e não vai ao Narrador",
    /* MOVIDA (segunda etapa do K): a conta da carta saiu para aCartaDaFraseAgora (a mesma na encruzilhada e antes
       da IA leitora), e corre antes da ordem da troca (quemFicaComAFrase).
       MOVIDA de novo (Pacote P, a 24.ª sessão): a conta leva também a figura de quem ocupa cada papel
       (asFigurasDaEscolha), para «a menina» ser a pessoa da carta — a mesma chamada, com `figuras` ao lado */
    /const \{ alvo: alvoK, kc \} = aCartaDaFraseAgora\(entrada, rBQ && rBQ\.leitura\)/.test(APP) && /return \{ alvo, kc: alvo \? aCartaDaFrase\(frase, alvo, \{ leitura: leitura \|\| null, figuras \}\) : null \}/.test(APP)
    && /r0\.leitoraDecide && !aCartaFicaComAFrase\(aCartaDaFraseAgora\(e0, r0\.leitura\)\.kc\)/.test(APP) && /kc\.tipo === "marca"\) \{ abrirAEscolha\(alvoK, \{ preEscolhida: kc\.opcao/.test(APP) && /kc\.tipo === "pergunta"\) \{ pushMsgs\(\[\{ autor: "jogador"[^\n]*\{ autor: "sistema", texto: kc\.linha \}\]\); abrirAEscolha\(alvoK[^\n]*return; \}/.test(APP));
  t("S4 · o fato de ferro da escolha aberta vai pelo canal de um turno, fora da luta", /aEscolhaAbertaNaPauta\(escK\) : null;\s*if \(fa\) porNaPautaDoTurno\(fa\);/.test(APP));
  t("S5 · a carta confirmada leva a verdade (aPautaDaEscolhaComAVerdade, com «aqui» medido pelo lugar do passo)", /pautaK = aPautaDaEscolhaComAVerdade\(op, \{ aqui \}\)/.test(APP) && /noLugarDaRevelacao\(/.test(APP));
  t("S6 · o encontro e a entrada no confronto usam oFatoDoConfronto com quem está à frente", (APP.match(/porNaPautaDoTurno\(oFatoDoConfronto\(e, quemDoConfrontoAgora\(e\)\)\)/g) || []).length === 2);
  /* MOVIDA (08/12, Pacote AJ, AJ3): a linha do quadro passou a juntar o que falta com onde o passo está (ondeEstaOPasso),
     «falta X · Y está em Z»; o que falta continua a abrir a linha, e por isso a asserção lê o começo da junção */
  t("S7 · a nota da quest na mesa leva o que falta (seguinte), e o fim do turno diz o gesto que não fecha", /seguinte: \[qv\.falta \|\| ""/.test(APP) && /oGestoQueNaoFecha\(\{ antes: a/.test(APP));
  t("S11 · o fio «o que você matou» e a fala com os mortos leem osMortosDeVerdade", (APP.match(/osMortosDeVerdade\(derrotadosDaSessaoRef\.current/g) || []).length === 2);
  t("toda fiação nova no App está dentro de calou (os rótulos «K · …»)", (APP.match(/calou\("K · /g) || []).length >= 10);

  const e = escolhaAberta("o_livro_dos_nomes", "livro");
  const a = J([aCartaDaFrase("Queimo o livro.", e, {}), aEscolhaAbertaNaPauta(e), aLinhaDoQueFalta(["a", "b"])]);
  const b = J([aCartaDaFrase("Queimo o livro.", e, {}), aEscolhaAbertaNaPauta(e), aLinhaDoQueFalta(["a", "b"])]);
  t("determinismo: a mesma entrada, a mesma saída", a === b);
  const congelado = Object.freeze({ ...e, opcoes: Object.freeze(e.opcoes.map((o) => Object.freeze({ ...o }))) });
  t("imutabilidade: a escolha congelada lê-se sem lançar", (aCartaDaFrase("Devolvo o livro.", congelado, {}) || {}).opcao === "devolver");
  t("lixo: nada lança", aCartaDaFrase(null, null) === null && aEscolhaAbertaNaPauta(null) === null && aPautaDaEscolhaComAVerdade(null) === null && aPautaDaEscolhaComAVerdade({ texto: "" }) === null && aFamiliaDoPasso(null) === null && oGestoQueNaoFecha(null) === null && aLinhaDoQueFalta("x") === "");
  t("as tabelas estão congeladas", Object.isFrozen(A_QUEST_ATE_O_FIM) && Object.isFrozen(A_QUEST_ATE_O_FIM.carta) && Object.isFrozen(O_FATO_DO_CONFRONTO) && Object.isFrozen(O_QUE_SE_REVELA));
  t("o texto do jogador é PT-BR: «você», nunca «tu»", ![A_QUEST_ATE_O_FIM.carta.pergunta, A_QUEST_ATE_O_FIM.gesto.linha].some((s) => /\btu\b|\bteu\b/i.test(s)));
  t("o porquê está escrito", norm(A_QUEST_ATE_O_FIM.porque).includes("23"));
}

console.log(`\n${bons} ok, ${maus} falha(s)`);
process.exit(maus ? 1 : 0);
