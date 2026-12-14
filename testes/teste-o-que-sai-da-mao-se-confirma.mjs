/* ============================================================
   O QUE SAI DA MÃO SE CONFIRMA (13/12/2026)
   Pacote AM do lote da 21.ª — o pedido da pessoa (12/12): «podemos estender para toda ação importante que vai ter
   alguma consequência, até pra não ter erro de interpretação do sistema… nunca dentro de uma batalha por exemplo,
   ou algo que é óbvio demais.»

   A classe: a entrega por frase (dar, emprestar, devolver, pagar dizendo quanto) era aplicada direto, também quando o
   sistema teve de interpretar QUEM recebe ou O QUÊ sai. A regra (motor/o-que-sai-da-mao.js) sai da estrutura que o
   ouvido já lê — a marca de pessoa e a de coisa na frase, e como cada uma casou —, nunca de verbo ou de frase.

   Nenhum caso da sessão aqui: os mundos, os nomes e as frases são outros, e cada critério tem o par que separa os dois
   lados (o que confirma e o que segue direto; a luta, o dado, a conversa e o clique que nunca confirmam).
   §1 a tabela (o limite, e o motivo dele lido de volta nas faixas do jogo)
   §2 vira cartão: quem achado pelo sistema (homônimo, papel, pronome, o único candidato), o item ambíguo, a quantia
      que a bolsa calcula, o valor acima do limite — na cidade e na Torre
   §3 segue direta: quem, o quê e quanto ditos sem margem, e pouco (o «óbvio demais»)
   §4 nunca: na luta (o encontro e o combate), no dado, na conversa, no olhar, no botão
   §5 o cartão diz a ação com os nomes da ficha (o veredito antes do clique), na forma do cartão de sempre
   §6 o clique aplica uma vez (a chave), e o «não» não custa nada (nada aplicado; a frase volta ao campo)
   §7 a leitura do item dito inteiro (o ouvido: a inteira ganha entre duas minhas)
   ============================================================ */
import fs from "node:fs";
import { aPortaUnica } from "../src/motor/uma-porta-so.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
import { O_QUE_SAI_DA_MAO, aEntregaPedeCartao, comoOQuemFoiAchado, comoACoisaFoiAchada } from "../src/motor/o-que-sai-da-mao.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { DADOS_DO_CENARIO_PADRAO } from "../src/cenario-padrao.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------------- os dois mundos (inventados para este teste) ---------------- */
const CIDADE = Object.freeze({
  lugar: { nome: "A Praça do Sal", tipo: "praca" }, grupo: [{ nome: "Corvin" }],
  pessoas: [
    { id: "npc|Corvin", nome: "Corvin" },
    { id: "g|Mirela Vau", nome: "Mirela Vau", papel: "padeira" },
    { id: "g|Mirela da Ponte", nome: "Mirela da Ponte", papel: "barqueira" },
    { id: "g|Tobias Ferro", nome: "Tobias Ferro", papel: "ferreiro" },
  ],
  ausentes: [{ id: "g|Tobias Lima", nome: "Tobias Lima", onde: "o Cais" }],
  ficha: { moedas: 90, inventario: ["Faca de esfolar", "Faca de pão", "Cantil", { nome: "Espada Longa", raridade: "incomum" }, "Vela"] },
  foco: null,
});
const TORRE = Object.freeze({
  lugar: { nome: "O Balcão do Degrau", tipo: "balcao" }, grupo: [{ nome: "Wenna" }],
  pessoas: [
    { id: "npc|Wenna", nome: "Wenna" },
    { id: "g|Edda", nome: "Edda", papel: "escriba" },
    { id: "g|Joran Sete-Sinos", nome: "Joran Sete-Sinos", papel: "catador" },
  ],
  ausentes: [{ id: "g|Joran", nome: "Joran", onde: "a Última Brasa" }],
  ficha: { moedas: 64, inventario: ["Corda de cânhamo", { nome: "Poção de Cura Pequena", raridade: "comum" }, "Retalho de Couro"] },
  foco: "Edda",
});
const SO_UM = Object.freeze({ ...TORRE, pessoas: [{ id: "npc|Wenna", nome: "Wenna" }, { id: "g|Edda", nome: "Edda", papel: "escriba" }], foco: null });
const ENCONTRO = Object.freeze({ ...TORRE, adversarios: [{ id: "fera|lobo", nome: "Lobo Cinzento" }] });

const porta = (frase, ret, ctx) => aPortaUnica(frase, ret, { aPosse: {}, turno: 5, ...(ctx || {}) });
const cartaoDe = (r) => (r && r.caminho === "cartao" && r.cartao && r.cartao.tipo === O_QUE_SAI_DA_MAO.tipo ? r.cartao : null);
const propostaDe = (r) => aPropostaDaFrase({ frase: r.frase, ...r.cartao.leitura }, {});

/* ---------------- §1 a tabela ---------------- */
sec("§1 — a tabela: os gestos, o limite e o que é do sistema");
{
  const R = O_QUE_SAI_DA_MAO;
  t("os gestos em que algo sai da mão (e que oCartao não propõe)", J(R.subtipos) === J(["dar", "emprestar", "devolver", "pagar"]));
  t("o limite em moedas é o da escala: «◉ 10 sustenta um pobre por uma semana»", R.limite.moedas === 10 && DADOS_DO_CENARIO_PADRAO.precos.escala.some((l) => new RegExp(`◉\\s${R.limite.moedas} sustenta`).test(l)));
  t("o limite do item é o valor do equipamento sem raridade, abaixo da raridade comum", R.limite.valorDoItem === DADOS_DO_CENARIO_PADRAO.precos.semRaridade && DADOS_DO_CENARIO_PADRAO.precos.raridade.comum > R.limite.valorDoItem && DADOS_DO_CENARIO_PADRAO.precos.miudeza <= R.limite.valorDoItem);
  t("o que é do sistema: quem (homônimo, papel, sistema), a coisa (ambígua, aproximada), a quantia (bolsa)",
    J(R.doSistema) === J({ quem: ["homonimo", "papel", "sistema"], coisa: ["ambigua", "aproximada"], quanto: ["bolsa"] }));
  t("o cartão é um efeito da proposta da frase, com o glifo e o botão de sempre", A_PROPOSTA_DA_FRASE.ordem.includes("entrega") && A_PROPOSTA_DA_FRASE.glifo.entrega === "bolsa" && A_PROPOSTA_DA_FRASE.confirmar.entrega.dar === "Dar");
}

/* ---------------- §2 vira cartão ---------------- */
sec("§2 — vira cartão: algum termo foi achado pelo sistema, ou o valor passa do limite");
const VIRA = [
  ["CIDADE", "Passo três moedas ao Tobias", "quem:homonimo", "Tobias Ferro"],
  ["CIDADE", "Entrego quatro moedas ao ferreiro", "quem:papel", "Tobias Ferro"],
  ["CIDADE", "Dou a faca para a Mirela Vau", "coisa:ambigua", "Mirela Vau"],
  ["CIDADE", "Dou 25 moedas ao Tobias Ferro", "limite:moedas", "Tobias Ferro"],
  ["CIDADE", "Dou a espada longa ao Tobias Ferro", "limite:item", "Tobias Ferro"],
  ["CIDADE", "Dou todas as moedas ao Tobias Ferro", "quanto:bolsa", "Tobias Ferro"],
  ["TORRE", "Dou duas moedas pra ela", "quem:sistema", "Edda"],
  ["TORRE", "Passo duas moedas ao Joran", "quem:homonimo", "Joran Sete-Sinos"],
  ["TORRE", "Empresto doze moedas à Edda", "limite:moedas", "Edda"],
  ["TORRE", "Pago 15 moedas ao catador", "quem:papel", "Joran Sete-Sinos"],
  ["TORRE", "Dou a poção de cura pequena à Edda", "limite:item", "Edda"],
  ["TORRE", "Dou metade das minhas moedas à Edda", "quanto:bolsa", "Edda"],
  ["SO_UM", "Dou duas moedas.", "quem:sistema", "Edda"],
];
const MUNDOS = { CIDADE, TORRE, SO_UM, ENCONTRO };
for (const [m, f, motivo, quem] of VIRA) {
  const r = porta(f, MUNDOS[m]);
  const k = cartaoDe(r);
  t(`${m} «${f}» → cartão (${motivo})`, !!k && k.motivos.includes(motivo) && !r.veredito, { caminho: r.caminho, cartao: r.cartao, linha: r.veredito && r.veredito.linha });
  if (k) t(`   …e o cartão diz quem recebe pelo nome da ficha: ${quem}`, propostaDe(r) && propostaDe(r).verbo.includes(quem), propostaDe(r));
}

/* ---------------- §3 segue direta ---------------- */
sec("§3 — segue direta: quem, o quê e quanto ditos sem margem, e pouco");
const DIRETA = [
  ["CIDADE", "Dou três moedas ao Tobias Ferro", { moedas: 87 }],
  ["CIDADE", "Dou o cantil à Mirela Vau", null],
  ["CIDADE", "Pago uma moeda à Mirela da Ponte", { moedas: 89 }],
  ["CIDADE", "Dou a vela ao Tobias Ferro", null],
  ["CIDADE", "Dou o cantil ao Corvin", null],
  ["TORRE", "Empresto duas moedas ao Joran Sete-Sinos", { moedas: 62 }],
  ["TORRE", "Dou dez moedas à Edda", { moedas: 54 }],
  ["TORRE", "Dou a corda à Edda", null],
];
for (const [m, f, ficha] of DIRETA) {
  const r = porta(f, MUNDOS[m]);
  t(`${m} «${f}» → aplica direto`, r.caminho === "aplicado" && !r.cartao && (!ficha || (r.veredito && r.veredito.ficha && r.veredito.ficha.moedas === ficha.moedas)), { caminho: r.caminho, cartao: r.cartao, linha: r.veredito && r.veredito.linha });
}
/* o par que separa: o mesmo gesto, o mesmo mundo, um termo a mais dito pelo sistema */
{
  const a = porta("Dou três moedas ao Tobias Ferro", CIDADE), b = porta("Dou três moedas ao Tobias", CIDADE);
  t("o par do homônimo: o nome inteiro segue, o primeiro nome (com outro Tobias conhecido) confirma", a.caminho === "aplicado" && !!cartaoDe(b));
  const c = porta("Dou dez moedas à Edda", TORRE), d = porta("Dou onze moedas à Edda", TORRE);
  t("o par do limite: ◉ 10 segue, ◉ 11 confirma", c.caminho === "aplicado" && !!cartaoDe(d));
  const e = porta("Dou o cantil à Mirela Vau", CIDADE), g = porta("Dou o cantil à padeira", CIDADE);
  t("o par do papel: o nome segue, o ofício confirma", e.caminho === "aplicado" && !!cartaoDe(g));
}

/* ---------------- §4 nunca ---------------- */
sec("§4 — nunca: na luta, no dado, na conversa, no olhar, no botão");
{
  const rE = porta("Dou 30 moedas ao catador", ENCONTRO);
  t("com o encontro aberto (adversário em cena), a entrega grande pelo papel não vira cartão", !cartaoDe(rE), rE);
  const rL = porta("Dou 30 moedas ao catador", TORRE, { emLuta: true });
  t("em combate (o App diz `emLuta`), também não", !cartaoDe(rL), rL);
  t("…e fora da luta, a mesma frase confirma (o par)", !!cartaoDe(porta("Dou 30 moedas ao catador", TORRE)));
  t("aEntregaPedeCartao com emLuta: null, mesmo com todo motivo", aEntregaPedeCartao({ l: { subtipo: "dar", quem: "Edda" }, t: { mudou: [{ coisa: "moedas", quantos: 99, de: "heroi", para: "Edda" }] }, cena: {}, frase: "dou tudo", ficha: { moedas: 99 }, emLuta: true }) === null);
  const rD = porta("Furto a bolsa do ferreiro", CIDADE);
  t("o furto vai ao dado (o dado já é o botão), sem cartão de entrega", rD.caminho === "dado" && !cartaoDe(rD), rD.caminho);
  const rF = porta("Pergunto à padeira se ela viu o Tobias Lima", CIDADE);
  t("perguntar não tira nada da mão: sem cartão", !cartaoDe(rF) && rF.caminho !== "cartao", rF.caminho);
  const rO = porta("Olho a faca de pão contra a luz", CIDADE);
  t("olhar não tira nada da mão: sem cartão", !cartaoDe(rO) && rO.caminho !== "cartao", rO.caminho);
  const rR = porta("Peço duas moedas emprestadas à Edda", TORRE);
  t("o que entra na mão (pedir) não é desta classe", !cartaoDe(rR), rR.caminho);
  const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o botão e o comando (a frase entre colchetes ou com barra) não passam pela porta da frase",
    /if \(acao0 && !acao0\.startsWith\("\/"\) && !acao0\.startsWith\("\["\)[^\n]*!combateRef\.current/.test(APP));
  t("o App diz à porta quando há combate (emLuta), nas duas leituras da frase",
    (APP.match(/aPortaUnica\([^\n]*emLuta: emLutaAgora/g) || []).length === 2 && /const emLutaAgora = \(\(\) => \{ try \{ return !!combateRef\.current; \} catch \(e\) \{ calou\(/.test(APP));
}

/* ---------------- §5 o cartão diz a ação ---------------- */
sec("§5 — o cartão diz o que vai acontecer, com os nomes da ficha");
{
  const r = porta("Passo três moedas ao Tobias", CIDADE);
  const p = propostaDe(r);
  t("o verbo de mesa, o que sai e a quem", p.verbo === "Dar ◉ 3 a Tobias Ferro", p.verbo);
  t("o botão é o do gesto, e o preço é o que sai", p.confirmar === "Dar" && p.preco === "◉ 3", p);
  t("quem recebe pelo nome inteiro, com o ofício que a cena conhece", p.linhas[0] === "Tobias Ferro (ferreiro) fica com ◉ 3", p.linhas);
  t("como fica a bolsa depois", p.linhas.includes("a bolsa fica com ◉ 87"), p.linhas);
  t("o cartão é o de sempre (tipo, glifo, a forma da proposta), e o sistema não fala de si",
    p.tipo === "entrega" && p.glifo === "bolsa" && !/confirma|sistema|interpret/i.test(J([p.verbo, p.linhas, p.confirmar])), p);
  const rI = porta("Dou a faca para a Mirela Vau", CIDADE);
  const pI = propostaDe(rI);
  t("o item: o nome dele na mochila, e que ele sai dela", /^Dar Faca de (esfolar|pão) a Mirela Vau$/.test(pI.verbo) && pI.linhas.some((l) => /sai da sua mochila$/.test(l)), pI);
  const rE = porta("Empresto doze moedas à Edda", TORRE);
  const pE = propostaDe(rE);
  t("o empréstimo diz que volta", pE.verbo === "Emprestar ◉ 12 a Edda" && pE.confirmar === "Emprestar" && pE.linhas[0] === "Edda (escriba) fica com ◉ 12 e lhe deve a volta" && pE.linhas.includes("a bolsa fica com ◉ 52"), pE);
  const rP = porta("Pago 15 moedas ao catador", TORRE);
  const pP = propostaDe(rP);
  t("o pagar dito com a quantia, pelo ofício: o nome de quem recebe", pP.verbo === "Pagar ◉ 15 a Joran Sete-Sinos" && pP.confirmar === "Pagar", pP);
}

/* ---------------- §6 o clique e o não ---------------- */
sec("§6 — o clique aplica uma vez; o «não» não custa nada");
for (const [m, f, moedas] of [["CIDADE", "Passo três moedas ao Tobias", 87], ["TORRE", "Empresto doze moedas à Edda", 52], ["TORRE", "Dou duas moedas pra ela", 62]]) {
  const r = porta(f, MUNDOS[m]);
  t(`${m} «${f}»: antes do clique nada mudou de mão (sem veredito, ficha intocada)`, !!cartaoDe(r) && !r.veredito && MUNDOS[m].ficha.moedas === (m === "CIDADE" ? 90 : 64), r);
  const c = porta(f, MUNDOS[m], { confirmado: r.cartao });
  t(`${m} «${f}»: o clique (a chave) aplica, uma vez, sem novo cartão`, c.caminho === "aplicado" && !c.cartao && c.veredito && c.veredito.ficha.moedas === moedas, { caminho: c.caminho, linha: c.veredito && c.veredito.linha });
  const c2 = porta(f, MUNDOS[m], { confirmado: r.cartao.chave });
  t(`${m} «${f}»: a chave sozinha também vale (o mesmo cartão nunca pergunta duas vezes)`, c2.caminho === "aplicado");
}
{
  /* a escolha da pergunta já é o jogador dizendo quem: não se confirma de novo */
  const q = porta("Dou duas moedas à Mirela", CIDADE);
  t("dois de mesmo primeiro nome aqui: a pergunta, e nada sai da mão", q.caminho === "pergunta" && !q.veredito, q.caminho);
  const a = porta("2", CIDADE, { pendente: q.pergunta });
  t("…e a resposta escolhida aplica direto (o jogador disse quem), sem cartão", a.caminho === "aplicado" && !a.cartao && a.veredito.ficha.moedas === 88, { caminho: a.caminho, cartao: a.cartao });
  const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corpo = (nome) => { const i = APP.indexOf(`const ${nome} = `); const j = APP.indexOf("\n  };", i); return i < 0 ? "" : APP.slice(i, j); };
  const mostrar = corpo("mostrarOCartaoDaPorta"), reescrever = corpo("reescreverAProposta");
  t("mostrar o cartão não parte o turno (nem Narrador, nem relógio): só o põe na mesa", mostrar.length > 0 && !/partirOTurno|enviar\(|agirInterno/.test(mostrar), mostrar.slice(0, 80));
  t("«Reescrever» devolve a frase ao campo e não parte turno nenhum", /setEntrada\(p\.frase\)/.test(reescrever) && !/partirOTurno|aplicarTransacao|porNaPautaDoTurno/.test(reescrever), reescrever.slice(0, 80));
  t("a frase que abre o cartão para antes do turno (o cartão volta antes de partir)", /if \(rU && rU\.caminho === "cartao" && rU\.cartao\) return mostrarOCartaoDaPorta\(rU\);/.test(APP));
}

/* ---------------- §7 a leitura do item dito inteiro ---------------- */
sec("§7 — o item dito inteiro é o item (o ouvido), e o termo é lido como casou");
{
  const r = porta("Dou a faca de pão à Mirela Vau", CIDADE);
  t("«a faca de pão», com a de esfolar antes na mochila, é a Faca de pão — e segue direta", r.caminho === "aplicado" && r.leitura.coisa === "Faca de pão", { caminho: r.caminho, coisa: r.leitura && r.leitura.coisa });
  const r2 = porta("Dou a faca de esfolar à Mirela Vau", CIDADE);
  t("…e «a faca de esfolar» é a Faca de esfolar", r2.caminho === "aplicado" && r2.leitura.coisa === "Faca de esfolar", r2.leitura && r2.leitura.coisa);
  const cena = aCenaDoOuvido(CIDADE);
  t("como o quem casou: inteiro · homônimo · papel", comoOQuemFoiAchado("dou ao Tobias Ferro", cena, { quem: "Tobias Ferro" }) === "inteiro"
    && comoOQuemFoiAchado("dou ao Tobias", cena, { quem: "Tobias Ferro" }) === "homonimo"
    && comoOQuemFoiAchado("dou ao ferreiro", cena, { quem: "Tobias Ferro" }) === "papel");
  t("como a coisa casou: inteira · cabeça (uma só) · ambígua (duas)", comoACoisaFoiAchada("dou o cantil", cena, "Cantil") === "inteira"
    && comoACoisaFoiAchada("dou a espada", cena, "Espada Longa") === "cabeca"
    && comoACoisaFoiAchada("dou a faca", cena, "Faca de esfolar") === "ambigua");
  t("sem marca de pessoa na frase, quem recebe é do sistema", comoOQuemFoiAchado("dou duas moedas", cena, { quem: "Tobias Ferro" }) === "sistema");
}

console.log(`\n${ok} ok, ${xx} falha(s)`);
process.exit(xx ? 1 : 0);
