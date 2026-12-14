/* teste-uma-frase-uma-cobranca.mjs (14/12/2026, Pacote AO do lote da 21.ª)

   O defeito: «Dou cinco moedas ao Varek Barba-Ruiva», com uma quest em curso
   no lugar, tirou ◉ 15 da bolsa — ◉ 10 do gesto do quadro (pagar a quem sabe)
   e ◉ 5 da transação da porta única —, e a linha da entrega disse um saldo que
   a ficha não tinha. Duas portas cobravam a mesma frase.

   A regra provada aqui: a moeda que sai por uma frase tem um dono só.
     §1 quem é o dono (oDonoDaMoedaDaFrase), pelo resultado da porta única;
     §2 o que a transação aplicada deu, e a quem (aMoedaQueATransacaoDeu);
     §3 o gesto do quadro com o que a transação deu: vira, vira pela metade
        ou não vira, e NUNCA cobra (pago: true);
     §4 a fiação: o gesto pergunta o dono antes de cobrar, e a transação é
        quem o chama com o que aplicou (a catraca da classe: duas portas a
        cobrar a mesma frase quebram esta suíte);
     §5 a conta do turno: uma frase, uma cobrança, em todos os caminhos. */
import fs from "node:fs";
import { UMA_FRASE_UMA_COBRANCA, oDonoDaMoedaDaFrase, aMoedaQueATransacaoDeu } from "../src/motor/uma-frase-uma-cobranca.js";
import { aCartaDoGesto, PAGAR_A_MENOS, CAMINHOS_DA_CARTA, CAMINHOS_DA_EXTRA } from "../src/quadro-da-quest.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const U = UMA_FRASE_UMA_COBRANCA;
const D = U.donos;

/* ---------------- os quadros de prova (feitos à mão, na forma de oQuadroDaQuest) ---------------- */
const CID = "Forte do Rei";
const custoPessoa = CAMINHOS_DA_CARTA.pessoa.find((c) => c.id === "pagar").custa.moedas;
const custoLugar = CAMINHOS_DA_CARTA.lugar.find((c) => c.id === "pagar").custa.moedas;
const custoExtra = CAMINHOS_DA_EXTRA.find((c) => c.id === "pagar").custa.moedas;
const cartaPessoa = (id, nome, pid, tipo = "essencial") => ({
  id, tipo, forma: "pessoa", viravel: true, estado: "costas",
  caminhos: [{ id: "pagar", desafios: ["convencer"] }, { id: "falar", desafios: ["convencer"] }],
  juiz: { nomes: [nome], id: pid, nome, cidade: CID, nasce: null },
});
const quadro = (quest, cartas) => ({ quest, titulo: quest, cartas });
const VAREK = { id: "npc|varek-barba-ruiva", nome: "Varek Barba-Ruiva" };
const VAREK2 = { id: "npc|varek-da-foz", nome: "Varek da Foz" };
const QUILLA = { id: "npc|quilla", nome: "Quilla a Silenciosa" };
const qPessoa = quadro("q-varek", [cartaPessoa("c-varek", VAREK.nome, VAREK.id)]);
const qLugar = quadro("q-celeiro", [{
  id: "c-celeiro", tipo: "essencial", forma: "lugar", viravel: true, estado: "costas",
  caminhos: [{ id: "pagar", desafios: ["convencer"] }],
  juiz: { nomes: ["Celeiro Velho"], id: "lugar|celeiro", nome: "Celeiro Velho", cidade: CID, nasce: null },
}]);
const qExtra = quadro("q-fio", [{
  id: "extra:fraqueza", tipo: "extra", forma: "", viravel: true, estado: "costas",
  caminhos: [{ id: "pagar", desafios: ["convencer"] }],
  juiz: { nomes: ["Morvath"], id: "", nome: "", cidade: "", nasce: null },
}]);
const onde = { lugar: "O Escritório Solitário", cidade: CID, emCena: [VAREK.nome, QUILLA.nome] };
const dar = (para, n) => ({ de: "heroi", para, oQue: { tipo: "moedas", nome: "moedas", quantos: n }, contra: null, consentimento: "dado" });
const nomes = { [VAREK.id]: VAREK.nome, [VAREK2.id]: VAREK2.nome, [QUILLA.id]: QUILLA.nome };

sec("§1 o dono da moeda da frase");
{
  t("sem leitura da porta, o gesto é o dono (como sempre)", oDonoDaMoedaDaFrase(null) === D.gesto);
  t("a porta leu, e não é troca: o gesto", oDonoDaMoedaDaFrase({ lido: true, troca: false, caminho: null }) === D.gesto);
  t("troca aplicada com transação: a transação", oDonoDaMoedaDaFrase({ troca: true, caminho: "aplicado", transacoes: [dar(VAREK.id, 5)] }) === D.transacao);
  for (const c of ["cartao", "pergunta", "nao", "dado", "desiste", "falar", null])
    t(`troca no caminho «${c}»: espera (nada se cobra, nenhuma carta)`, oDonoDaMoedaDaFrase({ troca: true, caminho: c, transacoes: [dar(VAREK.id, 5)] }) === D.espera);
  t("aplicado sem transação (a negativa de hoje): espera", oDonoDaMoedaDaFrase({ troca: true, caminho: "aplicado", transacoes: [] }) === D.espera);
  t("lixo não lança", [undefined, 0, "", [], {}, "x"].every((x) => [D.gesto, D.espera].includes(oDonoDaMoedaDaFrase(x))));
}

sec("§2 o que a transação deu, e a quem");
{
  const r = aMoedaQueATransacaoDeu([dar(VAREK.id, 5)], nomes);
  t("dar ◉ 5 ao Varek: total 5, para o id dele, o nome inteiro, gesto pagar", r && r.total === 5 && r.para === VAREK.id && r.quem === VAREK.nome && r.gesto === "pagar", J(r));
  const r2 = aMoedaQueATransacaoDeu([dar(VAREK.id, 5), dar(VAREK.id, 7)], nomes);
  t("duas entregas à mesma pessoa somam", r2 && r2.total === 12);
  t("moeda a duas pessoas: null (não há um «a quem» só)", aMoedaQueATransacaoDeu([dar(VAREK.id, 5), dar(QUILLA.id, 5)], nomes) === null);
  const compra = { de: VAREK.id, para: "heroi", oQue: { tipo: "coisa", nome: "corda", quantos: 1 }, contra: { tipo: "moedas", nome: "moedas", quantos: 8 }, consentimento: "pedido" };
  const rc = aMoedaQueATransacaoDeu([compra], nomes);
  t("a compra: a moeda foi contrapartida, a quem vendeu, e o gesto é comprar", rc && rc.total === 8 && rc.para === VAREK.id && rc.gesto === "comprar", J(rc));
  t("contrapartida com prazo (fica devida): nenhuma moeda saiu agora", aMoedaQueATransacaoDeu([{ ...compra, prazo: 3 }], nomes) === null);
  t("dar uma coisa sem moeda: null", aMoedaQueATransacaoDeu([{ de: "heroi", para: VAREK.id, oQue: { tipo: "coisa", nome: "faca", quantos: 1 }, contra: null }], nomes) === null);
  t("moeda que vem ao herói não é moeda que sai", aMoedaQueATransacaoDeu([{ de: VAREK.id, para: "heroi", oQue: { tipo: "moedas", quantos: 5 }, contra: null }], nomes) === null);
  const rh = aMoedaQueATransacaoDeu([dar(VAREK2.id, 5)], nomes);
  t("o homônimo: o id dele e o nome inteiro dele, nunca o primeiro nome", rh && rh.para === VAREK2.id && rh.quem === VAREK2.nome);
  t("sem o nome no mapa, o id vai sozinho (quem vazio)", (() => { const x = aMoedaQueATransacaoDeu([dar(VAREK.id, 5)], {}); return x && x.quem === "" && x.para === VAREK.id; })());
  t("lixo não lança", [null, undefined, 0, "x", [null, 3, "a"], [{}]].every((x) => aMoedaQueATransacaoDeu(x, x) === null));
}

sec("§3 o gesto do quadro com o que a transação deu");
{
  const com = (q, fr, d) => aCartaDoGesto([q], { frase: fr, quem: d.quem, quemId: d.para, gesto: d.gesto, moedas: 81, pago: d.total }, onde);
  const deu = (para, n) => aMoedaQueATransacaoDeu([dar(para, n)], nomes);
  const exato = com(qPessoa, "Dou dez moedas ao Varek Barba-Ruiva", deu(VAREK.id, custoPessoa));
  t("deu o custo exato à pessoa da carta: vira limpa, e não cobra (pago)", exato && exato.carta === "c-varek" && exato.veredito.resultado === "sucesso" && exato.pago === true, J(exato));
  const mais = com(qPessoa, "Pago quinze moedas ao Varek Barba-Ruiva", deu(VAREK.id, custoPessoa + 5));
  t("deu mais do que o custo: vira limpa, e não cobra", mais && mais.veredito.resultado === "sucesso" && mais.pago === true);
  const menos = com(qPessoa, "Dou cinco moedas ao Varek Barba-Ruiva", deu(VAREK.id, 5));
  t("deu menos (a essencial): vira pela metade (PAGAR_A_MENOS), e não cobra", menos && menos.veredito.resultado === "falha" && menos.veredito.preco === PAGAR_A_MENOS.essencial && menos.veredito.total === 5 && menos.pago === true, J(menos));
  t("deu ao homônimo (o mesmo primeiro nome): a carta do outro não vira", com(qPessoa, "Dou dez moedas ao Varek", deu(VAREK2.id, custoPessoa)) === null);
  t("deu a outra pessoa da cena: a carta não vira", com(qPessoa, "Dou dez moedas à Quilla", deu(QUILLA.id, custoPessoa)) === null);
  const soId = aCartaDoGesto([qPessoa], { frase: "Dou dez moedas ao Varek", quem: "", quemId: VAREK.id, gesto: "pagar", moedas: 81, pago: custoPessoa }, onde);
  t("sem o nome, o id basta (o id dos dois lados)", soId && soId.carta === "c-varek");
  t("com o id de outro e sem nome, a frase não é relida à procura do primeiro nome", aCartaDoGesto([qPessoa], { frase: "Dou dez moedas ao Varek", quem: "", quemId: VAREK2.id, gesto: "pagar", moedas: 81, pago: custoPessoa }, onde) === null);
  const semPalavra = com(qPessoa, "Passo dez ao Varek Barba-Ruiva", deu(VAREK.id, custoPessoa));
  t("o gesto vem da transação, não do verbo: «passo dez» também vira", semPalavra && semPalavra.carta === "c-varek");
  t("a compra (moeda como contrapartida) não vira a carta «pagar» da pessoa", com(qPessoa, "Compro uma corda do Varek Barba-Ruiva", aMoedaQueATransacaoDeu([{ de: VAREK.id, para: "heroi", oQue: { tipo: "coisa", nome: "corda", quantos: 1 }, contra: { tipo: "moedas", quantos: custoPessoa } }], nomes)) === null);
  const lugar = com(qLugar, "Dou dez moedas a quem me disser o que o Celeiro Velho esconde", deu(QUILLA.id, custoLugar));
  t("o lugar (pagar a quem sabe): quem recebe é quem sabe, e vira sem cobrar", lugar && lugar.carta === "c-celeiro" && lugar.pago === true);
  t("o lugar sem nomear o que se quer saber: não vira", com(qLugar, "Dou dez moedas à Quilla", deu(QUILLA.id, custoLugar)) === null);
  const extraCheia = com(qExtra, "Pago dez moedas a quem me disser da fraqueza de Morvath", deu(QUILLA.id, custoExtra));
  t("a extra paga por inteiro vira, sem cobrar", extraCheia && extraCheia.carta === "extra:fraqueza" && extraCheia.pago === true);
  t("a extra paga a menos não vira (PAGAR_A_MENOS.extra)", PAGAR_A_MENOS.extra === null && com(qExtra, "Pago cinco moedas a quem me disser da fraqueza de Morvath", deu(QUILLA.id, custoExtra - 5)) === null);
  /* o homônimo do vilão: as palavras que nomearam quem recebeu não são o assunto da carta */
  const qVilao = quadro("q-rei", [{ id: "extra:fraqueza", tipo: "extra", forma: "", viravel: true, estado: "costas",
    caminhos: [{ id: "pagar", desafios: ["convencer"] }], juiz: { nomes: ["Varek da Foz, o Rei Sem Coroa"], id: "", nome: "", cidade: "", nasce: null } }]);
  t("pagar ao Varek Barba-Ruiva não vira a extra do vilão Varek da Foz (mesmo primeiro nome)", com(qVilao, "Pago trinta moedas ao Varek Barba-Ruiva", deu(VAREK.id, 30)) === null);
  const doRei = com(qVilao, "Pago trinta moedas ao Varek Barba-Ruiva pelo que sabe do Rei Sem Coroa", deu(VAREK.id, 30));
  t("mas pagar-lhe pelo que sabe do Rei Sem Coroa vira, sem cobrar", doRei && doRei.carta === "extra:fraqueza" && doRei.pago === true, J(doRei));
  /* a releitura de sempre (o Mestre vivo desligado) não mudou */
  const velho = aCartaDoGesto([qPessoa], { frase: "Ofereço dez moedas para ele falar", quem: VAREK.nome, moedas: 81 }, onde);
  t("sem a transação, o gesto relê a frase e cobra o custo uma vez (pago: false)", velho && velho.carta === "c-varek" && velho.pago === false);
  t("e o remendo de 21/11 continua no caminho da releitura (a compra não é pagar a quem sabe)", aCartaDoGesto([qPessoa], { frase: "dou 10 moedas ao Varek Barba-Ruiva por duas rações", quem: VAREK.nome, moedas: 81 }, onde) === null);
  t("mesma entrada, mesma carta", J(com(qPessoa, "Dou cinco moedas ao Varek Barba-Ruiva", deu(VAREK.id, 5))) === J(menos));
}

sec("§4 a fiação (a catraca da classe)");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corpo = (nome) => { const i = app.indexOf(`const ${nome} = (`); if (i < 0) return ""; const j = app.indexOf("\n  };\n", i); return app.slice(i, j); };
  const gesto = corpo("aCartaDoGestoAgora");
  const troca = corpo("aTrocaPorTransacao");
  t("o gesto pergunta o dono da moeda antes de tocar na bolsa", gesto.includes("oDonoDaMoedaDaFrase(") && gesto.indexOf("oDonoDaMoedaDaFrase(") < gesto.indexOf("aCartaDoGesto("));
  t("com a transação por dona, o gesto não cobra e espera", /donos\.transacao\)\s*\{\s*gestoDaTransacaoRef\.current\s*=\s*\{\s*frase\s*\};\s*return false;/.test(gesto));
  t("e no cartão, na pergunta, na recusa e no dado, também não", /donos\.espera\)\s*return false;/.test(gesto));
  t("o que a transação deu vai ao gesto como `pago`, `quemId` e `gesto`", /quemId:\s*String\(dT\.para/.test(gesto) && /gesto:\s*String\(dT\.gesto/.test(gesto) && /dT \? Math\.max\(0, Number\(dT\.total\)/.test(gesto));
  t("a transação, depois de aplicada, é quem chama o gesto com o que aplicou", troca.includes("aMoedaQueATransacaoDeu(ts") && /aCartaDoGestoAgora\(gT\.frase, 0, dT\)/.test(troca)
    && troca.indexOf("aplicarOVereditoDaTroca({ ...r.veredito, ficha: res.ficha })") < troca.indexOf("aCartaDoGestoAgora("));
  const chamadas = app.match(/aCartaDoGestoAgora\(/g) || [];
  t(`o gesto tem duas portas de entrada, e só duas (o começo do turno e a transação): ${chamadas.length}`, chamadas.length === 2);
  t("a espera é zerada a cada turno (a frase de ontem não vira a carta de hoje)", /gestoDaTransacaoRef\.current = null;\n\s*try \{\n\s*if \(!decidida\)/.test(app));
}

sec("§5 a conta do turno: uma frase, uma cobrança");
{
  /* a ordem do turno, reduzida ao que toca a bolsa: o gesto no começo, a transação depois */
  const oTurno = (q, frase, r, bolsa) => {
    let b = bolsa, cobrancas = 0, carta = null;
    const dono = oDonoDaMoedaDaFrase(r);
    if (dono === D.gesto) {
      const g = aCartaDoGesto([q], { frase, quem: VAREK.nome, moedas: b }, onde);
      if (g) { carta = g; if (!g.pago) { b -= g.veredito.dc; cobrancas++; } }
    }
    if (r && r.caminho === "aplicado" && r.transacoes) {
      const d = aMoedaQueATransacaoDeu(r.transacoes, nomes);
      for (const x of r.transacoes) if (x.de === "heroi" && x.oQue.tipo === "moedas") { b -= x.oQue.quantos; cobrancas++; }
      if (dono === D.transacao && d) { const g = aCartaDoGesto([q], { frase, quem: d.quem, quemId: d.para, gesto: d.gesto, moedas: b, pago: d.total }, onde); if (g) { carta = g; if (!g.pago) { b -= g.veredito.dc; cobrancas++; } } }
    }
    return { bolsa: b, cobrancas, carta };
  };
  const tr = (n, para = VAREK.id) => ({ lido: true, troca: true, caminho: "aplicado", transacoes: [dar(para, n)] });
  const a = oTurno(qPessoa, "Dou cinco moedas ao Varek Barba-Ruiva", tr(5), 81);
  t("«dou cinco ao Varek» (o defeito): a bolsa cai ◉ 5, uma cobrança", a.bolsa === 76 && a.cobrancas === 1, J(a));
  const b = oTurno(qPessoa, "Pago trinta moedas ao Varek Barba-Ruiva", tr(30), 81);
  t("«pago trinta ao Varek»: a bolsa cai ◉ 30, uma cobrança, e a carta vira", b.bolsa === 51 && b.cobrancas === 1 && b.carta && b.carta.veredito.resultado === "sucesso", J(b));
  const c = oTurno(qPessoa, "Dou cinco moedas ao Varek Barba-Ruiva", { lido: true, troca: true, caminho: "cartao", transacoes: [dar(VAREK.id, 5)] }, 81);
  t("o cartão antes do clique: nada sai, nenhuma carta", c.bolsa === 81 && c.cobrancas === 0 && !c.carta);
  const d = oTurno(qPessoa, "Ofereço dez moedas para ele falar", null, 81);
  t("sem troca lida (o caminho de sempre): o gesto cobra o custo, uma vez", d.bolsa === 81 - custoPessoa && d.cobrancas === 1);
  const e = oTurno(qPessoa, "Dou dez moedas ao Varek", tr(custoPessoa, VAREK2.id), 81);
  t("ao homônimo: só a transação, e a carta do outro fica de costas", e.bolsa === 81 - custoPessoa && e.cobrancas === 1 && !e.carta);
}

console.log(`\n${bons} ok · ${maus} falha(s)`);
if (maus) process.exit(1);
