/* A RESOLUÇÃO À VISTA (03/12/2026, Pacote D do lote da 21.ª sessão)

   O encontro e o confronto têm o melhor cartão do jogo — e o que o sistema
   resolvia depois do clique sumia: «Falar · 50%» sem dado nem resultado e a
   criatura proibida de aparecer; «Emboscar · 60%» sem o resultado; a bandeja
   a dizer «✓ passou» onde a linha dizia «por um fio — e paga»; duas narrações
   na chegada ao covil; e a frase escrita com o cartão aberto devolvida às
   escolhas dele.

     §1 a catraca da tabela inteira: escolha × desfecho, na estrada e no
        confronto — a linha da tela, a leitura da bandeja (o mesmo grau), o fato
        de ferro dentro do teto com a pauta cheia, e nenhum veto que proíba o que
        o fato afirma;
     §2 a bandeja diz o grau que o sistema decidiu (o «quase», o 1 e o 20);
     §3 o campo aberto é verdade: a frase que age sobre quem está do outro lado
        vira «Do seu jeito», com o veredito antes do clique — e os pares que não
        viram (a frase que casa com uma escolha, a pergunta ao Mestre, a fala com
        a companheira, a frase vazia, o gesto que não aponta para ninguém);
     §4 a escolha da quest que a frase não fecha diz-se, e a carta virada deixa
        de prometer;
     §5 a fiação no App.

   As frases daqui NÃO são as da sessão: são a classe, dita de outros jeitos. */
import fs from "node:fs";
import * as M from "../src/encontro-na-estrada.js";
import { oSeuJeitoDaFrase, oLancamentoDaResolucao, A_RESOLUCAO_A_VISTA, aEscolhaQueContinua, A_ESCOLHA_CONTINUA } from "../src/motor/a-resolucao-a-vista.js";
import { comOVeredito, lancamento, lancamentoDoTeste, NOME_DO_DESFECHO } from "../src/motor/a-bandeja.js";
import { FAIXAS_DA_MARGEM, DIFICULDADES } from "../src/desafios.js";
import { SECOES, TETO_DA_PAUTA, textoDaPauta, textoDaLei, porNaPauta } from "../src/pauta.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { oCartaoDianteDaFrase, oLivroDoEncontro } from "../src/o-confronto-da-quest.js";
import { escolhasDoEncontro } from "../src/encontro-na-estrada.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { oOuvido } from "../src/o-ouvido.js";
import { osAdversariosDoEncontro } from "../src/a-luta-e-a-cena.js";
import { oArmamentoDaFicha } from "../src/o-que-o-heroi-empunha.js";
import { ENCRUZILHADA } from "../src/estilo.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const D = M.DESFECHOS_DO_ENCONTRO.desfechos;
const P = M.PAUTA_DO_ENCONTRO;

/* ---------------- os encontros de prova ---------------- */
const BANDIDOS = { tipo: "perigo", criatura: "Bandido", ameaca: "comum", quantos: 2, nivelRef: 2, perigo: "baixo" };
const LOBO = { tipo: "perigo", criatura: "Lobo", ameaca: "fraco", quantos: 1, nivelRef: 1, perigo: "baixo" };
const solo = (nivel) => ({ nivel, atributos: {}, grupo: [] });
const estrada = (enc, quemViu) => {
  const s = M.oEncontroNaEstrada(enc, { pers: solo(3), dia: 1, trecho: "A>B" });
  return s.fase === "escolha" ? { ...s, quemViu } : M.avistar(s, { d20: quemViu === "heroi" ? 20 : 1, sorte: () => 0.99 });
};
const confronto = (extra) => ({ versao: 1, tabela: "confronto", fase: "escolha", criatura: "o que ronda o moinho", ameaca: "elite", quantos: 1,
  inimigos: [{ nome: "Brunhar, o Moleiro Torto", ameaca: "elite" }], importante: true, lendario: false, aEvitar: false, fala: true, fugaAberta: true, naoInveste: "importante",
  quemViu: "heroi", percepcao: null, escolha: null, teste: null, desfecho: null,
  quest: { quest: "q1", etapa: "e3", papel: "servo", alvo: "", nome: "Brunhar, o Moleiro Torto", covil: "O Moinho", covilCidade: "Vau" }, ...extra });
const BONUS = { percepcao: 3, sobrevivencia: 2, furtividade: 4, persuasao: 3, atletismo: 2 };
const ESTADOS = [
  ["estrada · não viram", estrada(BANDIDOS, "heroi")],
  ["estrada · já viram", estrada(BANDIDOS, "eles")],
  ["estrada · a fera que não fala", estrada(LOBO, "heroi")],
  ["confronto · não viu", confronto()],
  ["confronto · alerta", confronto({ quemViu: "eles", alerta: true })],
  ["confronto · a lenda", confronto({ ameaca: "lendario", lendario: true, fala: false })],
];

/* A PAUTA CHEIA: toda secção com duas linhas de 200, e a mão e o balanço com as duas de ferro deles —
   a pior pauta que um turno do encontro pode ter (o fato da troca não convive com um clique de cartão) */
let CHEIA = {};
for (const s of SECOES) {
  if (["desfecho", "vetoDoDesfecho", "fato", "resolucao"].includes(s.id)) continue;
  const n = ["mao", "balanco"].includes(s.id) ? 176 : 200;
  CHEIA = porNaPauta(CHEIA, s.id, `${s.id} linha ` + "x".repeat(n), `${s.id} outra ` + "y".repeat(n));
}
const naPautaCheia = (fato, texto = textoDaPauta) => {
  let p = CHEIA;
  const um = juntarNaPautaDeUmTurno(null, fato);
  for (const s of PAUTA_DE_UM_TURNO.secoes) if (um && um[s]) p = porNaPauta(p, s, um[s]);
  return texto(p, { turno: 99999 });
};

sec("§1 a catraca da tabela inteira (escolha × desfecho)");
{
  const vistos = new Set();
  const pares = [];
  const resolvidos = [];
  for (const [nome, e] of ESTADOS) {
    const ids = escolhasDoEncontro(e, { bonus: BONUS, moedas: 999 }).filter((v) => v.disponivel).map((v) => v.id);
    for (const id of ids) {
      for (const d20 of [1, 5, 10, 15, 20]) {
        const r = M.resolverEscolha(e, id, { d20, bonus: BONUS, moedas: 999 });
        if (!r) continue;
        const k = `${nome}|${id}|${r.desfecho.id}`;
        if (pares.includes(k)) continue;
        pares.push(k); resolvidos.push([k, r]); vistos.add(r.desfecho.id);
      }
    }
  }
  /* o sinal falhado com investida (a emboscada contra) e o seu jeito (com e sem sucesso) também são desfechos */
  const sinal = M.oEncontroNaEstrada(BANDIDOS, { pers: solo(3), dia: 1, trecho: "A>B" });
  const inv = sinal && sinal.fase === "sinal" ? M.avistar(sinal, { d20: 1, bonus: BONUS, sorte: () => 0 }) : null;
  if (inv && inv.desfecho) { resolvidos.push(["estrada|sinal|" + inv.desfecho.id, inv]); vistos.add(inv.desfecho.id); }
  for (const [nome, e] of ESTADOS) {
    const sj = M.comOSeuJeito(e, { frase: "faço do meu jeito com eles", familia: "falar" });
    for (const d20 of [1, 20]) {
      const r = sj && M.resolverEscolha(sj, "doSeuJeito", { d20, bonus: BONUS });
      if (r) { resolvidos.push([`${nome}|doSeuJeito|${r.desfecho.id}`, r]); vistos.add(r.desfecho.id); }
    }
  }
  const todos = Object.keys(D);
  t(`todo desfecho da tabela é alcançado por alguma escolha (${vistos.size} de ${todos.length})`, todos.every((id) => vistos.has(id)), todos.filter((id) => !vistos.has(id)).join(","));
  t("todo desfecho tem a linha da tela, o que mostra e um veto da tabela", todos.every((id) => D[id].tela && Array.isArray(D[id].mostra) && P.vetos[D[id].veto]));
  const falhas = { tela: [], bandeja: [], fato: [], teto: [], veto: [], aparecer: [] };
  let maior = 0;
  for (const [k, r] of resolvidos) {
    const linha = M.aLinhaDaResolucao(r);
    const Dd = D[r.desfecho.id];
    if (!linha || !linha.includes(Dd.tela)) falhas.tela.push(k);
    const te = r.teste || (!r.escolha ? r.percepcao : null);
    if (te && te.d20 != null && !te.automatico) {
      const l = oLancamentoDaResolucao(te);
      const grau = l ? NOME_DO_DESFECHO[l.desfecho] : "";
      const certo = te.passou ? ["passou", "crítico"].includes(grau) : ["falhou", "desastre"].includes(grau);
      if (!l || l.alvo !== te.cd || l.total !== te.d20 + te.bonus || !certo || !linha.includes(NOME_DO_DESFECHO[te.passou ? "sucesso" : "falha"]) || !linha.includes(`precisa de ${te.cd}`)) falhas.bandeja.push(k);
    }
    const f = M.oFatoDoEncontro(r);
    if (!f.resolucao.length || !f.resolucao[0]) { falhas.fato.push(k); continue; }
    const txt = naPautaCheia(f);
    if (!txt.includes(f.resolucao[0])) falhas.fato.push(k);
    /* MOVIDA (15/12, Pacote AQ, etapa B — a história tem orçamento próprio), E O MOTIVO: a pauta passou a ter duas partes, a lei no TETO_DA_PAUTA (1400) e o resgate da história (rumo, fecho, coração) num orçamento à parte (pauta.js#A_HISTORIA_RESGATADA); o texto pode passar de 1400 pelo que a história resgatou. A asserção do teto passa a guardar a parte da lei (pauta.js#textoDaLei), que continua em 1400; o resto do que ela confere lê o texto inteiro, como antes. */
    const lei = naPautaCheia(f, textoDaLei);
    maior = Math.max(maior, lei.length);
    if (lei.length > TETO_DA_PAUTA) falhas.teto.push(k + " " + lei.length);
    /* nenhum veto proíbe o que o fato afirma: o do desfecho, e o de quem luta */
    const proibidos = [...P.vetos[Dd.veto].proibe, ...(Dd.luta ? P.proibe.quemLuta : [])];
    if (proibidos.some((x) => Dd.mostra.includes(x))) falhas.veto.push(k);
    /* e, no texto, nenhum veto de quem está em cena manda a criatura sair dela */
    if (Dd.mostra.includes("criatura") && f.naoPode.some((v) => /aparecer/.test(v))) falhas.aparecer.push(k);
    /* os vetos do encontro, numa pauta de cena comum (sem o NÃO PODE cheio de outras linhas), entram todos */
    const comum = textoDaPauta(porNaPauta(porNaPauta(porNaPauta({}, "onde", "na estrada entre A e B"), "resolucao", f.resolucao), "naoPode", f.naoPode));
    if (!f.naoPode.every((v) => comum.includes(v))) falhas.fato.push(k + " (veto fora)");
  }
  t(`${resolvidos.length} resoluções: toda uma linha de tela com o que aconteceu`, !falhas.tela.length, falhas.tela.join(" · "));
  t("com dado: a bandeja e a linha dizem o mesmo grau, a mesma conta e o mesmo número a bater", !falhas.bandeja.length, falhas.bandeja.join(" · "));
  t("o fato de ferro entra na pauta cheia; e os vetos dele, todos, numa pauta de cena comum", !falhas.fato.length, falhas.fato.join(" · "));
  t(`e a pauta cheia nunca passa do teto (a maior: ${maior} de ${TETO_DA_PAUTA})`, !falhas.teto.length, falhas.teto.join(" · "));
  t("nenhum veto proíbe o que o fato afirma (a régua de `mostra` e `proibe`)", !falhas.veto.length, falhas.veto.join(" · "));
  t("quem fica em cena nunca leva o veto «voltar a aparecer» (o defeito da 21.ª)", !falhas.aparecer.length, falhas.aparecer.join(" · "));
  /* os tempos de antes da resolução: o sinal, a criatura à frente, o confronto */
  const tempos = [["sinal", sinal], ["escolha", ESTADOS[0][1]], ["confronto", ESTADOS[3][1]]];
  for (const [n, e] of tempos) {
    const f = M.oFatoDoEncontro(e);
    const txt = naPautaCheia(f);
    t(`o tempo «${n}»: o fato entra na pauta cheia, e o veto não proíbe o que ele mostra`, !!f.resolucao[0] && txt.includes(f.resolucao[0]) && !P.proibe[n].some((x) => P.mostra[n].includes(x)), J(f));
  }
  /* a 21.ª, B-T6: «Falar» resolvido em «negociou» com a criatura da quest */
  const fala = M.resolverEscolha(confronto({ ameaca: "lendario", lendario: true }), "negociar", { d20: 18, bonus: BONUS });
  const ff = M.oFatoDoEncontro(fala);
  t("Falar com sucesso no confronto: a criatura EM CENA, o instante pedido, e o resultado dentro do fato", fala.desfecho.id === "negociou" && /em cena/.test(ff.resolucao[0]) && /Narre esse instante/.test(ff.resolucao[0]) && /Persuasão 21 contra 17: passou/.test(ff.resolucao[0]), J(ff));
  t("…e o veto já não a manda sumir: só proíbe o aço", /abrir luta/.test(ff.naoPode[0]) && !/aparecer/.test(ff.naoPode.join(" ")));
  /* a 21.ª, A-T10: «Emboscar» — o resultado da emboscada na tela, antes de a luta abrir */
  const emb = M.resolverEscolha(ESTADOS[0][1], "emboscar", { d20: 12, bonus: BONUS });
  t("Emboscar: a linha diz a conta, o número a bater, o grau e o que aconteceu", /^🎲 Emboscar · Furtividade 12 \+ 4 = 16 · precisa de 13 — passou: você chega sem ser visto/.test(M.aLinhaDaResolucao(emb)), M.aLinhaDaResolucao(emb));
  t("sem dado, a linha diz a escolha e o que aconteceu", M.aLinhaDaResolucao(M.resolverEscolha(confronto(), "recuar", {})) === "Recuar: você recua antes de ser visto.");
  t("fora do resolvido, nenhuma linha (e o lixo não estoura)", M.aLinhaDaResolucao(ESTADOS[0][1]) === "" && M.aLinhaDaResolucao(null) === "" && M.aLinhaDaResolucao({ fase: "resolvido", desfecho: { id: "?" } }) === "");
  t("a linha de ferro cabe na régua das outras (≤ 190)", resolvidos.every(([, r]) => M.oFatoDoEncontro(r).resolucao[0].length <= M.TETO_DA_LINHA_DE_FERRO));
  const sec = SECOES.find((s) => s.id === "resolucao");
  t("a secção nasce com ferro, com o rótulo que o envelope nomeia (ACABOU DE), e no canal de um turno", sec && sec.ferro >= 1 && sec.rotulo === "ACABOU DE" && PAUTA_DE_UM_TURNO.secoes.includes("resolucao"));
  t("nenhum «tu» nas linhas novas da tela", Object.values(D).every((d) => !/\b(tu|teu|tua)\b/i.test(d.tela)) && !/\b(tu|teu|tua)\b/i.test(A_RESOLUCAO_A_VISTA.linha));
}

sec("§2 a bandeja diz o grau que o sistema decidiu");
{
  const quase = FAIXAS_DA_MARGEM.find((f) => f.id === "quase");
  t("o nome do «quase» é a voz da faixa, palavra por palavra", NOME_DO_DESFECHO.fio === quase.voz);
  const l = lancamentoDoTeste({ valor: 8, mod: 4, dc: 13, rotulo: "Sobrevivência" });
  const fio = comOVeredito(l, { passou: true, fio: true });
  t("12 contra 13 que o motor dá por um fio: a bandeja diz «por um fio — e paga», não «passou»", l.desfecho === "falha" && fio.desfecho === "fio" && NOME_DO_DESFECHO[fio.desfecho] === quase.voz);
  const um = lancamento({ dados: [{ faces: 20, valor: 1 }], mod: 15, alvo: 13 });
  t("o 1 natural que a regra do encontro deixa passar pousa como passou", um.desfecho === "desastre" && comOVeredito(um, { passou: true }).desfecho === "sucesso");
  const vinte = lancamento({ dados: [{ faces: 20, valor: 20 }], mod: -5, alvo: 17 });
  t("o 20 natural que não bate a CD do encontro pousa como falhou", vinte.desfecho === "critico" && comOVeredito(vinte, { passou: false }).desfecho === "falha");
  t("o crítico que concorda com o veredito fica crítico", comOVeredito(lancamento({ dados: [{ faces: 20, valor: 20 }], mod: 2, alvo: 12 }), { passou: true }).desfecho === "critico");
  t("sem veredito, o lançamento volta como veio; lixo, null", comOVeredito(l, {}) === l && comOVeredito(null, { passou: true }) === null);
  t("o d20 automático (nem o pior falha) não vai à bandeja", oLancamentoDaResolucao({ pericia: "furtividade", automatico: "sucesso", passou: true, d20: null }) === null && oLancamentoDaResolucao(null) === null);
}

sec("§3 o campo aberto é verdade: «Do seu jeito»");
{
  const OGRO = { fase: "escolha", tabela: "confronto", quemViu: "heroi", criatura: "o que guarda a ponte", ameaca: "competente", quantos: 1, fala: true, inimigos: [{ nome: "Grumak, o Ogro", id: "npc|grumak" }], quest: { quest: "q", etapa: "e", papel: "p", alvo: "npc|grumak", nome: "Grumak, o Ogro" } };
  const FERA = { fase: "escolha", tabela: "confronto", quemViu: "heroi", criatura: "a coisa do poço", ameaca: "lendario", lendario: true, quantos: 1, fala: false, inimigos: [{ nome: "Serpe do Poço Velho" }], quest: { quest: "q", etapa: "e", papel: "p", alvo: "", nome: "Serpe do Poço Velho" } };
  const RATOS = { fase: "escolha", quemViu: "eles", criatura: "Rato Gigante", ameaca: "fraco", quantos: 3, fala: false, inimigos: [{ id: "in|r1", nome: "Rato Gigante" }, { id: "in|r2", nome: "Rato Gigante" }] };
  const GUERREIRO = { moedas: 30, equipados: { arma: { nome: "Machado de Guerra", base: "Machado de Guerra", tipo: "arma" } }, habilidades: [{ nome: "Golpe Poderoso" }] };
  const BESTEIRO = { moedas: 12, equipados: { arma: { nome: "Besta do Pântano", base: "Besta Leve", tipo: "arma" } }, habilidades: [] };
  const cenaDe = (ep, ficha) => aCenaDoOuvido({ lugar: { nome: "a ponte velha" }, pessoas: [], grupo: [{ nome: "Ilsa" }], bancas: [], ausentes: [], conhecidos: [], chao: [], ficha, foco: "Ilsa", adversarios: osAdversariosDoEncontro(ep) });
  /* a ordem do App: o cartão primeiro (a escolha que a frase casa), o seu jeito só para a espera */
  const decidir = (ep, ficha, frase, pericia = "") => {
    const leitura = oOuvido(frase, cenaDe(ep, ficha));
    const d = oCartaoDianteDaFrase(ep, { frase, leitura, pericia, armamento: oArmamentoDaFicha(ficha), escolhas: escolhasDoEncontro(ep, { moedas: ficha.moedas }) });
    if (!d || !d.espera) return { cartao: d, sj: null };
    return { cartao: d, sj: oSeuJeitoDaFrase(ep, { frase, leitura, pericia, armamento: oArmamentoDaFicha(ficha) }) };
  };
  const viram = [
    [OGRO, GUERREIRO, "Estendo um pedaço de pão para o ogro, devagar"],
    [OGRO, GUERREIRO, "Jogo a carne seca longe do ogro para distraí-lo"],
    [OGRO, GUERREIRO, "Ofereço a Grumak a minha capa de lã"],
    [OGRO, GUERREIRO, "Me aproximo dele bem devagar, de mãos vazias"],
    [OGRO, GUERREIRO, "Mostro a Grumak o selo do rei"],
    [OGRO, GUERREIRO, "Ponho a bolsa de moedas no chão diante do ogro e dou dois passos atrás"],
    [FERA, GUERREIRO, "Peço à Ilsa um pedaço de queijo e estendo a mão aberta para a serpe"],
    [FERA, GUERREIRO, "Canto baixinho para a criatura, como minha avó cantava"],
    [FERA, GUERREIRO, "Deixo um balde de leite perto do bicho e me afasto"],
    [FERA, BESTEIRO, "Acendo uma tocha e balanço o fogo diante da fera"],
    [RATOS, GUERREIRO, "Atiro o resto do pão para os ratos, do outro lado da estrada"],
    [RATOS, GUERREIRO, "Bato palmas e grito para espantar os ratos"],
  ];
  for (const [ep, f, frase] of viram) {
    const { cartao, sj } = decidir(ep, f, frase);
    const v = sj ? escolhasDoEncontro(sj.estado, { moedas: f.moedas, bonus: BONUS }).find((x) => x.id === "doSeuJeito") : null;
    t(`«${frase}» → Do seu jeito, com o veredito antes do clique`, !!sj && sj.marca === "doSeuJeito" && sj.linha === A_RESOLUCAO_A_VISTA.linha && !!v && v.disponivel && v.cd > 0 && v.chance >= 0 && v.seFalhar && v.seConseguir.id === "doSeuJeito", J({ cartao, sj: sj && sj.estado.seuJeito }));
  }
  const naoViram = [
    [OGRO, GUERREIRO, "Pergunto à Ilsa se ela tem um plano", "a fala com a companheira"],
    [OGRO, GUERREIRO, "Digo à Ilsa para ficar atrás de mim", "a fala com a companheira"],
    [RATOS, GUERREIRO, "Quantos ratos são?", "a pergunta ao Mestre"],
    [RATOS, GUERREIRO, "Mestre, é de noite já?", "a pergunta ao Mestre"],
    [OGRO, GUERREIRO, "Guardo o machado e respiro fundo", "o gesto que não aponta para ninguém"],
    [RATOS, GUERREIRO, "Como um pedaço de pão", "o gesto que não aponta para ninguém"],
    [OGRO, GUERREIRO, "Entrego o machado para a Ilsa segurar", "a troca com a companheira"],
    [OGRO, GUERREIRO, "Olho bem para ele", "o olhar"],
    [OGRO, GUERREIRO, "Não chego perto do ogro", "a negada"],
    /* a bancada (frases-da-resolucao.json, RV07) achou: a fala com a companheira que CITA o adversário */
    [OGRO, GUERREIRO, "Comento com a Ilsa que esse ogro parece cansado", "a fala com a companheira, citando o adversário"],
  ];
  for (const [ep, f, frase, porque] of naoViram) {
    const { cartao, sj } = decidir(ep, f, frase);
    t(`«${frase}» → não vira jogada própria (${porque})`, !!cartao && !!cartao.espera && sj === null, J({ cartao, sj: sj && sj.estado.seuJeito }));
  }
  const casam = [
    [OGRO, GUERREIRO, "Desço o machado na cabeça dele", "lutar"],
    [OGRO, GUERREIRO, "Falo com o ogro, de mãos abertas", "negociar"],
    [OGRO, GUERREIRO, "Espio o ogro de trás da pilastra", "espreitar", "furtividade"],
  ];
  for (const [ep, f, frase, id, per] of casam) {
    const { cartao, sj } = decidir(ep, f, frase, per || "");
    t(`«${frase}» casa com «${id}»: marca a escolha, não vira jogada própria`, cartao && cartao.marca === id && sj === null, J(cartao));
  }
  t("a frase vazia, a do sistema e o lixo: nada", oSeuJeitoDaFrase(OGRO, { frase: "  ", leitura: oOuvido("", cenaDe(OGRO, GUERREIRO)) }) === null && oSeuJeitoDaFrase(OGRO, { frase: "[NA ESTRADA] x", leitura: { familia: "agir" } }) === null && oSeuJeitoDaFrase(null, {}) === null && oSeuJeitoDaFrase({ ...OGRO, fase: "resolvido" }, { frase: "Estendo pão para o ogro", leitura: { familia: "trocar" } }) === null);

  /* a regra da escolha a mais */
  const sj = M.comOSeuJeito(OGRO, { frase: "Estendo um pedaço de pão para o ogro", familia: "trocar" });
  const negociar = escolhasDoEncontro(OGRO, {}).find((x) => x.id === "negociar");
  const subir = (cd) => { const i = DIFICULDADES.findIndex((d, k) => cd >= d.dc && (!DIFICULDADES[k + 1] || cd < DIFICULDADES[k + 1].dc)); return Math.max(cd + 1, DIFICULDADES[Math.min(DIFICULDADES.length - 1, i + 1)].dc); };
  t("a dificuldade: a da escolha mais perto da família (Falar), um degrau acima", sj.seuJeito.perto === "negociar" && sj.seuJeito.cd === subir(negociar.cd) && sj.seuJeito.cd > negociar.cd, J({ sj: sj.seuJeito, neg: negociar.cd }));
  /* MOVIDA em 03/12 (Pacote J, 22.ª sessão): a família «agir» caía em Atletismo, e a 22.ª viu «imito o pio de um
     pássaro ferido» rolar Atletismo. A perícia sai agora do GESTO da frase (O_GESTO_DO_SEU_JEITO,
     encontro-na-estrada.js); sem gesto, o catálogo; sem catálogo, a família — e «agir» sem gesto é Sobrevivência.
     O que esta asserção guarda continua: a família e o catálogo, nessa ordem, quando a frase não diz gesto («x»).
     Os 22 casos e os pares do gesto estão em teste-o-teto-e-os-miudos.mjs (M2). */
  t("a perícia: a da família (trocar → Persuasão), ou a que o catálogo leu", sj.seuJeito.pericia === "persuasao" && M.comOSeuJeito(OGRO, { frase: "x", familia: "agir", pericia: "intimidacao" }).seuJeito.pericia === "intimidacao" && M.comOSeuJeito(OGRO, { frase: "x", familia: "agir", pericia: "nada-disso" }).seuJeito.pericia === "sobrevivencia");
  const ganhou = M.resolverEscolha(sj, "doSeuJeito", { d20: 20, bonus: BONUS });
  const perdeu = M.resolverEscolha(sj, "doSeuJeito", { d20: 1, bonus: BONUS });
  t("sucesso: o melhor desfecho sem luta; falha: a da escolha mais perto (no confronto, luta)", ganhou.desfecho.id === "doSeuJeito" && !ganhou.desfecho.luta && perdeu.desfecho.id === "palavraQuebrada" && perdeu.desfecho.luta);
  const fg = M.oFatoDoEncontro(ganhou);
  t("o Narrador recebe a frase do jogador como a maneira, e o resultado como fato", /«Estendo um pedaço de pão para o ogro»/.test(fg.resolucao[0]) && /deu certo/.test(fg.resolucao[0]) && /passou/.test(fg.resolucao[0]), J(fg));
  const livro = oLivroDoEncontro({}, ganhou, { dia: 3, turno: 9 });
  t("o sucesso escreve no livro o fato que a etapa de confronto exige (oLivroDoEncontro)", J(livro) !== "{}" && /npc\|grumak/.test(J(livro)), J(livro));
  t("a falha não escreve nada (quem decide é o fim da luta)", J(oLivroDoEncontro({}, perdeu, { dia: 3 })) === "{}");
  const naEstrada = M.comOSeuJeito(ESTADOS[0][1], { frase: "Atiro pão para longe deles", familia: "agir" });
  const okE = M.resolverEscolha(naEstrada, "doSeuJeito", { d20: 20, bonus: BONUS });
  t("na estrada: o sucesso passa sem luta, e a falha é a de Contornar (visto, luta)", okE.desfecho.id === "doSeuJeito" && !okE.desfecho.luta && M.resolverEscolha(naEstrada, "doSeuJeito", { d20: 1, bonus: BONUS }).desfecho.id === "descoberto");
  t("sem a frase, a escolha a mais não existe (o cartão é o de sempre)", !escolhasDoEncontro(OGRO, {}).some((x) => x.id === "doSeuJeito") && M.resolverEscolha(OGRO, "doSeuJeito", { d20: 20 }) === null);
  t("a maneira longa cabe na linha de ferro", M.comOSeuJeito(OGRO, { frase: "a".repeat(400), familia: "agir" }).seuJeito.frase.length <= M.O_SEU_JEITO.tetoDaManeira);
}

sec("§4 a escolha da quest que a frase não fecha");
{
  const ec = aEscolhaQueContinua("O Moinho Que Range");
  t("a linha na tela e o veto na pauta dizem que a escolha continua", ec && ec.linha.includes("«O Moinho Que Range» continua por decidir") && /continua aberta/.test(ec.naoPode[0]));
  t("sem título, nada", aEscolhaQueContinua("") === null && aEscolhaQueContinua(null) === null);
  t("os textos moram na tabela", typeof A_ESCOLHA_CONTINUA.linha === "string" && typeof A_ESCOLHA_CONTINUA.naoPode === "string");
  const X = ENCRUZILHADA.textos;
  t("a carta virada e o rodapé deixam de prometer outra maneira: a frase marca uma destas cartas", !/outras maneiras|do seu jeito/i.test(`${X.virada.titulo} ${X.virada.linha} ${X.rodape.mesa} ${X.rodape.telefone}`) && /qual destas você escolhe/.test(X.virada.linha));
  /* MOVIDA (05/12, Pacote AA, a 26.ª, miúdo 3), e o motivo: «a sua frase marca a carta» dizia o mecanismo, e saía duas vezes
     (carta virada e rodapé). A intenção fica — a linha diz que se escolhe UMA DESTAS cartas, e nada promete outra maneira */
}

sec("§5 a fiação no App");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corpo = (a) => { const i = app.indexOf(a); if (i < 0) return ""; const f = app.indexOf("\n  };\n", i); return app.slice(i, f < 0 ? i + 4000 : f); };
  /* 03/12 (Pacote K do lote da 21.ª), e o motivo: a narração e a entrada na mesa passam pelo
     oFatoDoConfronto (o oFatoDoEncontro com a pessoa à frente, no confronto da quest; fora dele, byte a
     byte o mesmo); o trecho da estrada continua no oFatoDoEncontro. Os três sítios são os mesmos. */
  t("o fato vai de ferro nos três sítios (a narração, a entrada na mesa, o trecho da estrada)", (app.match(/porNaPautaDoTurno\(oFatoDoEncontro\(/g) || []).length === 1 && (app.match(/porNaPautaDoTurno\(oFatoDoConfronto\(e, quemDoConfrontoAgora\(e\)\)\)/g) || []).length === 2 && !app.includes("pautaDoEncontro("));
  const s = corpo("const seguirOEncontro = (e, p0) => {");
  t("o resolvido diz a linha da tela, em calou", /aLinhaDaResolucao\(e\)/.test(s) && /calou\("a linha da resolução"/.test(s));
  t("o sinal e a escolha pousam na bandeja com o grau do sistema", corpo("const lerOSinal").includes("aBandeja(oLancamentoDaResolucao(novo.percepcao))") && corpo("const escolherNoEncontro").includes("aBandeja(oLancamentoDaResolucao(r.teste))"));
  const c = corpo("const oCartaoDianteDaFraseAgora = (acao) => {");
  /* MOVIDA (03/12, segunda etapa do Pacote K): a espera ganhou a condição `ditas` — a frase que disse duas escolhas do
     cartão não vira «Do seu jeito» (o-confronto-da-quest.js#aEscolhaDoCartaoPeloConteudo); o resto da espera vira, como antes */
  t("a espera vira «Do seu jeito» quando a frase age, em calou, sem IA", /if \(d\.espera && !\(Array\.isArray\(d\.ditas\) && d\.ditas\.length\)\) \{/.test(c) && /oSeuJeitoDaFrase\(ep, \{ frase: acao/.test(c) && /pousarOEncontro\(sj\.estado\)/.test(c) && /calou\("o seu jeito no cartão"/.test(c) && !/enviar\(/.test(c));
  const iHook = app.indexOf("if (confrontoNaChegadaRef.current) confrontoNaChegadaRef.current();");
  const iPedido = app.indexOf("const { saida: { pauta, nota, combateAntes, corpo, novoHist, base } } = oPedidoDoTurno(");
  const iPreludio = app.indexOf("= await oPreludioDoTurno(");
  t("um evento, uma narração: o confronto que nasce na chegada entra no envio, depois do prelúdio e antes do pedido", iHook > iPreludio && iPedido > iHook && iPreludio > 0);
  t("…e o narrarOEncontro não faz a segunda chamada", /if \(naMesmaNarracaoRef\.current\) \{ naMesmaNarracaoRef\.current = false; return; \}/.test(corpo("const narrarOEncontro")));
  t("a régua do confronto na chegada é a do efeito (oConfrontoAqui, os recusados, os alertas)", /confrontoNaChegadaRef\.current = \(\) => \{[\s\S]{0,900}oConfrontoAqui\(passosDasQuestsAgora\(\), ondeDoPasso\(\), \{ mundo: mundoDaBase\(\), recusados: confrontosRecusadosRef\.current\.chaves, alertas: confrontosAlertasRef\.current \}\)/.test(app));
  t("a frase que não fecha a escolha da quest diz-se na tela e na pauta", /aEscolhaQueContinua\(escA\.titulo\)/.test(app) && /calou\("a escolha que continua"/.test(app));
  t("o «quase» pousa com o grau próprio", app.includes("if (lt && fioDoDado) lt = comOVeredito(lt, { passou: true, fio: true });"));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
