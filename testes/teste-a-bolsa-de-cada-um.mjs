/* ============================================================
   A BOLSA DE CADA UM (22/12/2026) — sala a dois, pacote C
   testes/teste-a-bolsa-de-cada-um.mjs

   A decisão 4 de quem rege (mente/lancamento/a-sala-a-dois-o-modelo.md, §7 e §8): cada herói humano tem a
   sua bolsa. As moedas que o herói de quem entrou na sala traz existem, quem compra paga, e dar moedas ou
   um item ao herói do outro é uma troca de posse como qualquer outra. As provisões continuam da mesa, e o
   companheiro do sistema continua no saco comum, como hoje.

   O critério é um só, e é da estrutura: a marca `deJogador` na ficha do membro do grupo
   (QUEM_TEM_O_QUE.bolsaPropria). Nenhum nome, verbo ou frase decide.
   §1 a posse: a base das moedas do herói humano é `grupo[g].moedas`; o companheiro do sistema, 0 + delta;
   §2 a transação: dar, pagar, emprestar, cobrar entre os dois heróis passam por aplicarAsTransacoes;
   §3 a porta da frase: o herói do outro humano é outra pessoa (aparece mesmo fora de grupo[0]); a moeda
      dada a ele anda; a oferta de moeda a ele é entrega, nunca dado; o companheiro continua recusado;
   §4 a vez do ator: a recusa «doGrupo» não vale para quem tem bolsa própria;
   §5 o solo intocado: os MESMOS estados de antes, deepEqual contra a foto gravada antes da mudança
      (testes/a-bolsa-de-cada-um-solo.json; `node teste-a-bolsa-de-cada-um.mjs --gravar` a refaz).
   Nenhuma frase, nome ou lugar de sessão real aqui.
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { QUEM_TEM_O_QUE, posseDe, aplicarTransacao, dividasDe } from "../src/quem-tem-o-que.js";
import * as QTQ from "../src/quem-tem-o-que.js";
import { aplicarAsTransacoes } from "../src/a-troca-por-transacao.js";
import { aPortaUnica } from "../src/motor/uma-porta-so.js";
import { aCenaDaVez, oJulgamentoDaJogada } from "../src/a-vez-do-ator.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const FOTO = path.join(AQUI, "a-bolsa-de-cada-um-solo.json");
let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };

/* ---------------- a mesa (nenhuma é de sessão) ---------------- */
const COR = "npc|Corin Valemar", TAM = "npc|Tamsin Rook", HES = "Brejo|gente|Hesper Brunt", WEN = "Brejo|gente|Wendel Fosso";
const COMPANHEIRO = { nome: "Corin Valemar", classe: "Guerreiro", vida: 20, inventario: ["Odre de couro"], equipados: { arma: { nome: "Lança curta" } } };
const DUPLA = { nome: "Tamsin Rook", classe: "Ladino", vida: 18, moedas: 25, inventario: ["Mapa dobrado", "Gazua fina"], equipados: { arma: { nome: "Adaga" } }, deJogador: true, dono: "j2" };
const fichaCom = (grupo) => congelar({ nome: "Aldric", moedas: 40, inventario: ["Lanterna", "Corda"], equipamento: [], equipados: { arma: { nome: "Espada" } }, suprimentos: { racoes: 3, agua: 2, tochas: 2, flechas: 0 }, grupo });
const SOLO = fichaCom([COMPANHEIRO]);
const SOLO_SEM = fichaCom([]);
const A_DOIS = fichaCom([COMPANHEIRO, DUPLA]);          /* o companheiro do sistema primeiro, o herói humano depois */
const A_DOIS_SO = fichaCom([DUPLA]);                     /* só os dois heróis humanos */
const BANCA = { id: "b1", nome: "Hesper Brunt", tipo: "taverna", estoque: [{ nome: "Caneca de sidra", preco: 2 }, { nome: "Pão de centeio", preco: 1 }] };
const POSSE = congelar({ semente: "brejo-7", dia: 4, pessoas: { [HES]: { nome: "Hesper Brunt", papel: "estalajadeira" }, [WEN]: { nome: "Wendel Fosso", papel: "carpinteiro" } }, bancas: [BANCA], mercado: { comprados: {}, gastos: {} }, cidade: { nome: "Brejo", riqueza: 2 } });
const retrato = (ficha) => congelar({
  lugar: { nome: "O Caneco Torto", tipo: "taverna" },
  pessoas: [{ id: HES, nome: "Hesper Brunt", papel: "estalajadeira" }, { id: WEN, nome: "Wendel Fosso", papel: "carpinteiro" }],
  grupo: ficha.grupo, bancas: [BANCA], ausentes: [], conhecidos: [], chao: [], anteriores: {}, casa: [], ficha, foco: null,
});
const porta = (frase, ficha, posses, extra) => aPortaUnica(frase, retrato(ficha), { aPosse: { ...POSSE, posses: posses || null }, turno: 6, ...(extra || {}) });
const tr = (de, para, oQue, extra) => ({ de, para, oQue, contra: null, consentimento: "dado", ...(extra || {}) });
const moedas = (n) => ({ tipo: "moedas", nome: "moedas", quantos: n });
const item = (nome) => ({ tipo: "item", nome, quantos: 1 });

/* ---------------- o solo: os mesmos estados, antes e depois ---------------- */
const FRASES = [
  "Dou 5 moedas ao Corin.", "Dou a lanterna ao Corin.", "Empresto 4 moedas ao Corin.", "Pago 3 moedas ao Corin.",
  "Ofereço 10 moedas ao Corin para ele ficar quieto.", "Corin, me passa o odre?", "Peço 2 moedas ao Corin.",
  "Dou 5 moedas à Hesper.", "Pago 3 moedas à Hesper.", "Empresto 4 moedas ao Wendel.", "Dou a corda ao Wendel.",
  "Ofereço 10 moedas ao Wendel para ele abrir a porta.", "Cobro as moedas do Wendel.", "Dou uma moeda.",
  "Compro uma caneca de sidra.", "Dou 99 moedas ao Wendel.", "Wendel, me empresta o martelo?", "Furto a bolsa do Wendel.",
  "Dou 5 moedas à Tamsin.", "Corin, segura a lanterna pra mim.",
];
const DIVIDA = congelar({ v: 1, delta: {}, dividas: [{ id: "div|x", de: WEN, para: "heroi", oQue: { tipo: "moedas", nome: "moedas", quantos: 4 }, quanto: 4, dia: 2, prazo: 9, estado: "aberta", origem: "" }], aplicadas: [] });
const TRANSACOES = [
  [tr("heroi", COR, moedas(15))], [tr(COR, "heroi", moedas(1), { consentimento: "pedido" })], [tr("heroi", COR, moedas(15)), tr(COR, "heroi", moedas(5))],
  [tr("heroi", COR, item("Lanterna"))], [tr(COR, "heroi", item("Odre de couro"))], [tr("heroi", COR, moedas(6), { prazo: 5 })],
  [tr("heroi", WEN, moedas(3))], [tr(WEN, "heroi", moedas(4), { consentimento: "devido" })], [tr("heroi", "banca|b1", moedas(2))],
  [{ de: "banca|b1", para: "heroi", oQue: item("Caneca de sidra"), contra: moedas(2), consentimento: "pedido" }],
  [tr("heroi", COR, { tipo: "uso", nome: "tochas", quantos: 1 })], [tr(TAM, "heroi", moedas(1))],
];
const IDS = ["heroi", COR, TAM, HES, WEN, "banca|b1", "mundo", "nada", "npc|Ninguém"];
const JOGADAS = [["pedir", COR], ["oferecer", COR], ["pedir", HES], ["oferecer", HES], ["falar", COR]];
function oSolo() {
  const out = {};
  for (const [nomeF, F] of [["solo", SOLO], ["soloSemGrupo", SOLO_SEM]]) {
    for (const P of [null, DIVIDA]) {
      const k = `${nomeF}|${P ? "divida" : "limpo"}`;
      out[k] = {
        posse: IDS.map((id) => posseDe(id, P, F, POSSE)),
        transacoes: TRANSACOES.map((ts) => aplicarAsTransacoes(P, F, ts, { ...POSSE, aceito: true })),
        uma: TRANSACOES.map((ts) => aplicarTransacao(P, F, ts[0], POSSE)),
        porta: FRASES.map((f) => porta(f, F, P)),
        vez: JOGADAS.map(([jogada, quem]) => {
          const cena = aCenaDaVez({ aqui: [{ id: HES, nome: "Hesper Brunt" }, { id: WEN, nome: "Wendel Fosso" }], grupo: F.grupo.map((g) => ({ id: `npc|${g.nome}`, nome: g.nome })) }, { dia: 4, turno: 6 });
          return oJulgamentoDaJogada({ quem, jogada, a: "heroi", sobre: "", razao: { objetivo: "lucrar" } }, { cena, posses: P, ficha: F, posse: POSSE, objetivo: "lucrar", semente: "s" });
        }),
      };
    }
  }
  return J(out);
}

if (process.argv.includes("--gravar")) {
  fs.writeFileSync(FOTO, JSON.stringify(oSolo()) + "\n");
  console.log("foto do solo gravada: " + FOTO);
  process.exit(0);
}

sec("§5 o solo intocado: os mesmos estados, deepEqual contra a foto de antes");
{
  const foto = JSON.parse(fs.readFileSync(FOTO, "utf8"));
  const agora = oSolo();
  const chaves = Object.keys(foto);
  t("a foto tem os quatro estados (com e sem companheiro, com e sem dívida)", chaves.length === 4);
  for (const k of chaves) {
    for (const parte of ["posse", "transacoes", "uma", "porta", "vez"]) {
      const difs = foto[k][parte].map((x, i) => (isDeepStrictEqual(x, agora[k][parte][i]) ? -1 : i)).filter((i) => i >= 0);
      t(`${k} · ${parte}: ${foto[k][parte].length} saídas, todas iguais às de antes`, difs.length === 0 && foto[k][parte].length === agora[k][parte].length, difs);
    }
  }
}

sec("§1 a posse: o herói humano traz as moedas dele; o companheiro do sistema continua no saco comum");
{
  t("a marca é tabela (QUEM_TEM_O_QUE.bolsaPropria)", QUEM_TEM_O_QUE.bolsaPropria === "deJogador");
  t("o herói humano do grupo: a base é grupo[g].moedas", posseDe(TAM, null, A_DOIS, POSSE).moedas === 25);
  t("o companheiro do sistema na MESMA ficha: 0, como hoje (o par)", posseDe(COR, null, A_DOIS, POSSE).moedas === 0);
  t("o herói humano em grupo[0], sem companheiro do sistema: o mesmo", posseDe(TAM, null, A_DOIS_SO, POSSE).moedas === 25);
  const P = { v: 1, delta: { [TAM]: { moedas: 7, entrou: [], saiu: [], usos: {} } }, dividas: [], aplicadas: [] };
  t("o delta do registro soma por cima da base", posseDe(TAM, P, A_DOIS, POSSE).moedas === 32);
  const Pn = { v: 1, delta: { [TAM]: { moedas: -40, entrou: [], saiu: [], usos: {} } }, dividas: [], aplicadas: [] };
  t("a posse nunca fica negativa", posseDe(TAM, Pn, A_DOIS, POSSE).moedas === 0);
  t("as coisas dele são a mochila dele, e o que veste está em uso", posseDe(TAM, null, A_DOIS, POSSE).itens.join() === "Mapa dobrado,Gazua fina" && posseDe(TAM, null, A_DOIS, POSSE).emUso.length === 1);
  const semMarca = fichaCom([COMPANHEIRO, { ...DUPLA, deJogador: false }]);
  t("a marca falsa é companheiro: as moedas da ficha dele não contam (o saco comum)", posseDe(TAM, null, semMarca, POSSE).moedas === 0);
  t("a marca de outra coisa (a string) não é a marca", posseDe(TAM, null, fichaCom([{ ...DUPLA, deJogador: "sim" }]), POSSE).moedas === 0);
  t("asBolsasProprias: o herói humano, e só ele", JSON.stringify(QTQ.asBolsasProprias(A_DOIS.grupo).map((b) => b.id)) === JSON.stringify([TAM]) && QTQ.asBolsasProprias(SOLO.grupo).length === 0 && QTQ.asBolsasProprias(null).length === 0);
}

sec("§2 a transação: entre os dois heróis humanos, pela mesma porta");
{
  const c = { ...POSSE, aceito: true };
  const r1 = aplicarAsTransacoes(null, A_DOIS, [tr("heroi", TAM, moedas(10))], c);
  t("dar 10 ao outro herói: sai da ficha, entra na posse dele", r1.ok && r1.ficha.moedas === 30 && posseDe(TAM, r1.posses, r1.ficha, POSSE).moedas === 35, r1.motivo);
  t("e o campo que já existe não muda de forma (grupo[].moedas fica como veio)", r1.ficha.grupo[1].moedas === 25 && r1.ficha.grupo[1].deJogador === true);
  const r2 = aplicarAsTransacoes(null, A_DOIS, [tr(TAM, "heroi", moedas(20))], c);
  t("ele paga do dele: 20 das 25 vêm à ficha", r2.ok && r2.ficha.moedas === 60 && posseDe(TAM, r2.posses, r2.ficha, POSSE).moedas === 5, r2.motivo);
  const r3 = aplicarAsTransacoes(null, A_DOIS, [tr(TAM, "heroi", moedas(26))], c);
  t("mais do que ele tem: recusa, com o motivo, e nada muda", !r3.ok && r3.motivo === "naoTem" && r3.texto === QUEM_TEM_O_QUE.motivos.naoTem && r3.ficha === A_DOIS);
  const r3c = aplicarAsTransacoes(null, A_DOIS, [tr(COR, "heroi", moedas(1))], c);
  t("o par: o companheiro do sistema não tem moeda até alguém lhe dar", !r3c.ok && r3c.motivo === "naoTem");
  const compra = [{ de: "banca|b1", para: TAM, oQue: item("Caneca de sidra"), contra: moedas(2), consentimento: "pedido" }];
  const r4 = aplicarAsTransacoes(null, A_DOIS, compra, c);
  t("quem compra paga: a caneca vai à mochila dele, as moedas saem da posse dele (e não da ficha do outro)", r4.ok && r4.ficha.moedas === 40 && r4.ficha.grupo[1].inventario.some((x) => (typeof x === "string" ? x : x && x.nome) === "Caneca de sidra") && posseDe(TAM, r4.posses, r4.ficha, POSSE).moedas === 23, r4.motivo);
  const r4c = aplicarAsTransacoes(null, A_DOIS, [{ ...compra[0], para: COR }], c);
  t("o par: o companheiro do sistema não compra com a bolsa de ninguém", !r4c.ok && r4c.motivo === "naoTem");
  const r5 = aplicarAsTransacoes(null, A_DOIS, [tr("heroi", TAM, moedas(6), { prazo: 3 })], { ...c, dia: 4 });
  const dv = dividasDe(r5.posses, TAM).deve;
  t("emprestar abre a dívida dele com o herói", r5.ok && dv.length === 1 && dv[0].para === "heroi" && dv[0].quanto === 6);
  const r6 = aplicarAsTransacoes(r5.posses, r5.ficha, [tr(TAM, "heroi", moedas(6), { consentimento: "devido" })], c);
  t("devolver do dele fecha a dívida", r6.ok && dividasDe(r6.posses, TAM).deve.length === 0 && posseDe(TAM, r6.posses, r6.ficha, POSSE).moedas === 25 && r6.ficha.moedas === 40);
  const r7 = aplicarAsTransacoes(null, A_DOIS, [tr("heroi", TAM, item("Lanterna"))], c);
  t("a coisa dada vai à mochila dele, e sai da do herói", r7.ok && !r7.ficha.inventario.includes("Lanterna") && r7.ficha.grupo[1].inventario.includes("Lanterna"));
  const r8 = aplicarAsTransacoes(null, A_DOIS, [{ de: TAM, para: "heroi", oQue: item("Mapa dobrado"), contra: moedas(3), consentimento: "dado" }], c);
  t("vender ao outro herói: a coisa e a moeda andam dos dois lados", r8.ok && r8.ficha.inventario.includes("Mapa dobrado") && r8.ficha.moedas === 37 && posseDe(TAM, r8.posses, r8.ficha, POSSE).moedas === 28);
}

sec("§3 a porta da frase: o herói do outro humano é outra pessoa para a posse");
{
  const ts = (r) => (r && Array.isArray(r.transacoes) ? r.transacoes : []);
  const d1 = porta("Dou 5 moedas à Tamsin.", A_DOIS);
  t("a moeda dada ao outro herói anda: heroi → ele, 5", ts(d1).length === 1 && ts(d1)[0].de === "heroi" && ts(d1)[0].para === TAM && ts(d1)[0].oQue.quantos === 5, [d1.caminho, d1.veredito && d1.veredito.motivo]);
  const d1c = porta("Dou 5 moedas ao Corin.", A_DOIS);
  t("o par: ao companheiro do sistema, a moeda fica na bolsa comum (recusa de sempre)", d1c.caminho === "nao" && !ts(d1c).length);
  const d2 = porta("Pago 3 moedas à Tamsin pela ajuda.", A_DOIS);
  t("pagar ao outro herói", ts(d2).length === 1 && ts(d2)[0].para === TAM && ts(d2)[0].oQue.tipo === "moedas", [d2.caminho, d2.veredito && d2.veredito.motivo]);
  const d3 = porta("Empresto 4 moedas à Tamsin.", A_DOIS);
  t("emprestar ao outro herói abre o prazo", ts(d3).length === 1 && ts(d3)[0].para === TAM && Number(ts(d3)[0].prazo) > 0, [d3.caminho, ts(d3)]);
  const d4 = porta("Dou a lanterna à Tamsin.", A_DOIS);
  t("a coisa dada ao outro herói vai a ele (o item, para o id dele)", ts(d4).length === 1 && ts(d4)[0].para === TAM && ts(d4)[0].oQue.nome === "Lanterna", [d4.caminho, ts(d4)]);
  const d5 = porta("Ofereço 10 moedas à Tamsin para ela me ajudar.", A_DOIS);
  t("a moeda oferecida ao outro herói é entrega, e nunca dado contra um humano", d5.caminho !== "dado" && !(d5.veredito && d5.veredito.motivo === "grupo") && ts(d5).length === 1 && ts(d5)[0].para === TAM, [d5.caminho, d5.veredito && d5.veredito.motivo]);
  const d5c = porta("Ofereço 10 moedas ao Corin para ele ficar quieto.", A_DOIS);
  t("o par: a mesma oferta ao companheiro do sistema é a recusa de sempre (a bolsa comum)", d5c.caminho === "nao" && d5c.veredito && d5c.veredito.motivo === "grupo");
  const P = { v: 1, delta: {}, dividas: [{ id: "div|t", de: TAM, para: "heroi", oQue: { tipo: "moedas", nome: "moedas", quantos: 8 }, quanto: 8, dia: 2, prazo: 9, estado: "aberta", origem: "" }], aplicadas: [] };
  const d6 = porta("Cobro as 8 moedas da Tamsin.", A_DOIS, P);
  t("cobrar do outro herói o que ele deve: devido, dele para o herói", d6.caminho === "aplicado" && ts(d6).length === 1 && ts(d6)[0].de === TAM && ts(d6)[0].consentimento === "devido", [d6.caminho, ts(d6)]);
  const d6n = porta("Cobro as 8 moedas da Tamsin.", A_DOIS, null);
  t("sem dívida, a cobrança se recusa com o motivo", d6n.caminho === "nao" && d6n.veredito && /dívida|divida|deve/i.test(String(d6n.veredito.linha || "")), [d6n.caminho, d6n.veredito && d6n.veredito.linha]);
  const d7 = porta("Dou 5 moedas à Tamsin.", A_DOIS_SO);
  t("o herói humano em grupo[0] também é pessoa (a mesma regra, outra posição)", ts(d7).length === 1 && ts(d7)[0].para === TAM, [d7.caminho, d7.veredito && d7.veredito.motivo]);
  const d8 = porta("Dou 99 moedas à Tamsin.", A_DOIS);
  t("mais moedas do que o herói tem: nada sai, e nunca o silêncio", !ts(d8).length && d8.caminho === "nao" && d8.veredito && String(d8.veredito.linha || "").length > 0, [d8.caminho, d8.veredito]);
  /* a prova de ponta a ponta: o que a porta devolveu, aplicado à posse de agora, move os dois lados */
  const pr = aplicarAsTransacoes(null, A_DOIS, ts(d1), { ...POSSE, aceito: true });
  t("aplicado, o que a porta devolveu move a posse dos dois lados", pr.ok && pr.ficha.moedas === 35 && posseDe(TAM, pr.posses, pr.ficha, POSSE).moedas === 30);
  const semMarca = fichaCom([COMPANHEIRO, { ...DUPLA, deJogador: false }]);
  const d9 = porta("Dou 5 moedas à Tamsin.", semMarca);
  t("sem a marca, o mesmo membro é companheiro: a moeda não anda", !ts(d9).length, [d9.caminho, ts(d9)]);
}

sec("§4 a vez do ator: a recusa «doGrupo» é da bolsa comum, e não de quem tem a sua");
{
  const cena = aCenaDaVez({ aqui: [{ id: HES, nome: "Hesper Brunt" }], grupo: [{ id: COR, nome: "Corin Valemar" }, { id: TAM, nome: "Tamsin Rook" }] }, { dia: 4, turno: 6 });
  const julga = (jogada, quem) => oJulgamentoDaJogada({ quem, jogada, a: "heroi", sobre: "", razao: { objetivo: "lucrar" } }, { cena, posses: null, ficha: A_DOIS, posse: POSSE, objetivo: "lucrar", semente: "s" });
  t("o companheiro do sistema: pedir e oferecer seguem recusados (o par)", julga("pedir", COR).motivo === "doGrupo" && julga("oferecer", COR).motivo === "doGrupo");
  t("quem tem bolsa própria não cai em «doGrupo» ao pedir", julga("pedir", TAM).vale === true);
  const of = julga("oferecer", TAM);
  t("e a oferta dele sai da posse dele (provada contra ela)", of.motivo !== "doGrupo" && (of.vale ? of.transacoes[0].de === TAM : of.motivo !== "doGrupo"), of);
}

console.log(`\n${ok} ok, ${xx} falhas`);
process.exit(xx ? 1 : 0);
