/* ============================================================
   A PORTA EM TODO LUGAR (08/12, Pacote AL do lote da 21.ª — a 30.ª sessão)
   A porta do lugar responde em todo estado de lugar, pedir pouso é pedir pouso, e o encontro da estrada acontece na
   estrada. As classes:
   §1 (AL1) no meio de uma viagem, o destino dito acaba na tela (motor/a-porta-do-lugar.js#oDestinoEmTransito,
       A_PORTA_DO_LUGAR.emTransito): o destino da viagem é seguir, a origem é voltar, o resto é a recusa com as saídas
       da estrada (asSaidasDaViagem), o fato do rumo e o veto; a outra ação «fica para depois»; o que a estrada tem (a
       feição do trecho) não se recusa. Os pares: o mesmo destino dito na cidade e na estrada; a ida sozinha e com uma
       segunda ação; a subida da Torre e a estrada de terras abertas; a volta (de volta à origem) e o acampamento;
   §2 (AL2) pedir pouso a alguém pelo nome é o mesmo pouso (descanso.js#oPousoDaFrase, O_POUSO_DA_FRASE.dativo), a
       coisa pedida a alguém continua troca, e o pouso pedido a quem não está aqui é a recusa da presença
       (descansoDaFrase com `presentes`; uma-porta-so.js);
   §3 (AL3) o encontro rolado no último trecho segura a chegada (viagem.js#aChegadaEsperaOEncontro).
   Frases e lugares novos, nenhum da sessão.
   ============================================================ */
import { aPortaDoLugar, oTipoDito, asLinhasDoOutroPedido, aIdaRecusadaFechaOPedido, asSaidasDaViagem, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";
import { oPousoDaFrase, descansoDaFrase, O_POUSO_DA_FRASE } from "../src/descanso.js";
import { aPortaUnica, UMA_PORTA_SO } from "../src/motor/uma-porta-so.js";
import { abrirViagem, andar, progressoDaViagem, retomarViagem, aChegadaEsperaOEncontro, pausarViagem, ESTADOS } from "../src/viagem.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const porta = (f, L) => aPortaDoLugar({ frase: f, lugar: L }) || {};

/* ---------- os retratos (nomes que nenhuma sessão jogou) ---------- */
const MAPA_TORRE = { cidades: [{ nome: "Andar 4 — do Cobre", z: 4 }, { nome: "Andar 5 — das Brasas", z: 5 }] };
/* parado no Andar 4: um sítio de taverna, nenhuma banca */
const PATAMAR = { cidade: "Andar 4 — do Cobre", lugar: null, foraDosMuros: false, mapa: MAPA_TORRE,
  sitios: [{ nome: "O Fole Rachado", tipo: "taverna", onde: "dentro" }], bancas: [], bancasDaCidade: [], conhecidos: ["Ivonne Mão-Leve"], presentes: [] };
/* a subida do Andar 4 para o Andar 5, no meio: o retrato que a estrada dá (os sítios ainda os de onde se saiu) */
const SUBIDA = { ...PATAMAR, jornada: { de: "Andar 4 — do Cobre", para: "Andar 5 — das Brasas", totalMin: 480, andadoMin: 240, estado: "em_curso", dias: 1,
  trechos: [{ id: "1,1", feicao: { nome: "a escada dos ecos" } }, { id: "1,2", feicao: { nome: "o patamar torto" } }] },
  longe: [{ nome: "A Bigorna Fria", cidade: "Andar 5 — das Brasas", tipo: "forja" }],
  sono: { longo: { preco: "", retorno: "" }, curto: { preco: "", retorno: "" } } };
const MAPA_ABERTO = { cidades: [{ nome: "Pedra Alta" }, { nome: "Lago Fundo" }, { nome: "Vau Seco" }] };
/* a estrada de Pedra Alta para Lago Fundo, em terras abertas */
const ESTRADA = { cidade: "Pedra Alta", lugar: null, mapa: MAPA_ABERTO, presentes: ["Brom"], conhecidos: ["Brom", "Selene Doce-Lume"],
  sitios: [{ nome: "O Cântaro Azul", tipo: "taverna", onde: "dentro" }],
  longe: [{ nome: "A Ponte dos Corvos", cidade: "Lago Fundo", tipo: "ponte" }, { nome: "Casa de Pedra Torta", cidade: "Vau Seco", tipo: "cabana" }],
  jornada: { de: "Pedra Alta", para: "Lago Fundo", totalMin: 960, andadoMin: 240, estado: "em_curso", dias: 2,
    trechos: [{ id: "4,4", feicao: { nome: "o carvalho oco" } }, { id: "4,5", feicao: { nome: "a fonte seca" } }] } };
const ACAMPADO = { ...ESTRADA, acampado: true };
const DE_VOLTA = { ...ESTRADA, jornada: { ...ESTRADA.jornada, para: "Pedra Alta" } };

sec("§1 no meio da viagem, o destino dito acaba na tela (oDestinoEmTransito)");
/* o par que a 30.ª separou: o mesmo destino na cidade e na estrada */
const p1 = porta("Corro até a taverna e peço um caldo.", PATAMAR);
t("parado no andar, a taverna que existe aqui não é recusa (o cartão de sempre: a porta cala)", p1.caminho !== "recusa", p1);
const r1 = porta("Corro até a taverna e peço um caldo.", { ...SUBIDA, sitios: [] });
t("na subida, a taverna dita (sem sítio dela) é a recusa dita com «Isto não aconteceu»", r1.caminho === "recusa" && /No meio da estrada para Andar 5/.test(r1.linha) && /não há taverna/.test(r1.linha) && /Isto não aconteceu/.test(r1.linha), r1);
t("…com as saídas da viagem (seguir, voltar, acampar)", /seguir até Andar 5 — das Brasas, voltar para Andar 4 — do Cobre ou acampar/.test(r1.linha), r1.linha);
t("…o fato do rumo ao Narrador, com o artigo que a frase deu («a taverna»)", r1.fato && r1.fato.qual === A_PORTA_DO_LUGAR.fato.recusa && r1.fato.dados.outro === "a taverna" && /NÃO me pôs a caminho da taverna/.test(oEnvelopeDoCaminho(r1.fato.qual, r1.fato.dados)), r1.fato);
t("…o veto na pauta («isto não aconteceu»)", /isto não aconteceu/.test(r1.veto || ""), r1.veto);
t("…e a outra ação fica para depois, dita e vetada", J(asLinhasDoOutroPedido(r1)) === J([A_PORTA_DO_LUGAR.outroPedido.linha.replace("{X}", "peço um caldo")]) && aIdaRecusadaFechaOPedido("Corro até a taverna e peço um caldo.", { ...SUBIDA, sitios: [] }) === true, asLinhasDoOutroPedido(r1));
const r1b = porta("Vou até a ferraria.", ESTRADA);
t("a ida sozinha, em terras abertas: a recusa, sem «para depois»", r1b.caminho === "recusa" && /não há ferraria/.test(r1b.linha) && !asLinhasDoOutroPedido(r1b).length, r1b);
t("…a ida sozinha não fecha pedido nenhum", aIdaRecusadaFechaOPedido("Vou até a ferraria.", ESTRADA) === false);
/* o destino que é o da viagem, e o que é a origem */
const s1 = porta("Vou até A Ponte dos Corvos.", ESTRADA);
t("o sítio da cidade para onde se vai, pelo nome: seguir (o cartão da viagem, nunca a recusa)", s1.caminho === "cartao" && s1.tipo === "seguir" && s1.leitura.seguir.para === "Lago Fundo", s1);
const v1 = porta("Vou até O Cântaro Azul beber alguma coisa.", ESTRADA);
t("o sítio da cidade de onde se saiu: voltar (a meia-volta de sempre)", v1.caminho === "cartao" && v1.tipo === "volta", v1);
const v2 = porta("Vou até O Cântaro Azul.", DE_VOLTA);
t("…e na volta, a origem é o destino: seguir", v2.caminho === "cartao" && v2.tipo === "seguir", v2);
const o1 = porta("Vou até a Casa de Pedra Torta.", ESTRADA);
t("o sítio de uma terceira cidade: a recusa diz onde ele fica", o1.caminho === "recusa" && /Casa de Pedra Torta fica em Vau Seco/.test(o1.linha) && /Isto não aconteceu/.test(o1.linha), o1);
const k1 = porta("Subo até A Bigorna Fria e compro uma lima.", SUBIDA);
t("na Torre, o sítio do andar de cima pelo nome: seguir (e a compra fica para depois)", k1.caminho === "cartao" && k1.tipo === "seguir" && asLinhasDoOutroPedido(k1).some((x) => /compro uma lima/.test(x)), k1);
/* o que a estrada tem */
t("a feição do trecho é da estrada: não se recusa", porta("Vou até o carvalho oco e olho dentro dele.", ESTRADA).caminho === undefined, porta("Vou até o carvalho oco e olho dentro dele.", ESTRADA));
/* o nome que ninguém tem, e a pessoa */
const n1 = porta("Vou até o Solar das Três Lebres.", ESTRADA);
t("o nome de lugar que ninguém tem, na estrada: a recusa com o nome", n1.caminho === "recusa" && /Solar das Três Lebres não está ao seu alcance/.test(n1.linha), n1);
const pz = porta("Vou atrás de Selene para lhe pedir conselho.", ESTRADA);
t("a pessoa que não está na estrada: a recusa com o nome", pz.caminho === "recusa" && /Selene Doce-Lume não está ao seu alcance/.test(pz.linha), pz);
t("a pessoa que anda junto não pede caminho (a fala segue)", porta("Vou falar com Brom.", ESTRADA).caminho === undefined, porta("Vou falar com Brom.", ESTRADA));
/* o que a viagem já resolvia continua igual */
t("a cidade da viagem pelo nome continua seguir", porta("Sigo para Lago Fundo.", ESTRADA).tipo === "seguir");
t("outra cidade pelo nome continua o rumo que não muda", /Vau Seco fica para depois/.test(porta("Vou para Vau Seco.", ESTRADA).linha || ""), porta("Vou para Vau Seco.", ESTRADA));
t("dormir na estrada continua o acampamento (o cartão do sono)", porta("Montamos acampamento para dormir.", ESTRADA).tipo === "sono");
/* as saídas da viagem */
t("acampado, a saída «acampar» some", !/acampar/.test(porta("Vou até a ferraria.", ACAMPADO).linha || "x"), porta("Vou até a ferraria.", ACAMPADO).linha);
t("na volta, a saída é só seguir (e acampar)", asSaidasDaViagem(DE_VOLTA.jornada, "Pedra Alta", DE_VOLTA) === "seguir até Pedra Alta ou acampar", asSaidasDaViagem(DE_VOLTA.jornada, "Pedra Alta", DE_VOLTA));
t("o artigo que a preposição traz contraído («ao mercado», «na feira»)", oTipoDito("vou ao mercado").artigo === "o" && oTipoDito("passo na feira").artigo === "a" && oTipoDito("vou até feira").artigo === "", [oTipoDito("vou ao mercado"), oTipoDito("passo na feira")]);
t("a frase sem destino nenhum, na estrada, segue para o turno", porta("Olho as nuvens e aperto o passo.", ESTRADA).caminho === undefined);
t("lixo não lança", aPortaDoLugar({ frase: "Vou até a taverna.", lugar: { jornada: { de: "x" } } }) === null && asSaidasDaViagem(null, "", null) === "seguir até  ou acampar".replace(" ou acampar", "") + " ou acampar");

sec("§2 pedir pouso a alguém pelo nome é pedir pouso (oPousoDaFrase, O_POUSO_DA_FRASE.dativo)");
const POUSO = [
  ["Peço a Odila um quarto para esta noite.", "quarto", "odila"],
  ["Peço à Odila Vento-Bravo uma cama até de manhã.", "cama", "odila vento-bravo"],
  ["Peço ao estalajadeiro um leito.", "leito", "estalajadeiro"],
  ["Pago a Ruperto o quarto e durmo.", "quarto", "ruperto"],
  ["Peço-lhe um quarto para o grupo.", "quarto", ""],
];
for (const [f, c, q] of POUSO) {
  const p = oPousoDaFrase(f);
  t(`«${f}» pede pouso (${c}${q ? ", a " + q : ""})`, !!p && p.coisa === c && p.quem === q, p);
}
t("o nome dito é nome; o ofício não é", oPousoDaFrase("Peço a Odila um quarto.").nome === true && oPousoDaFrase("Peço ao estalajadeiro um leito.").nome === false);
for (const f of ["Peço a Odila uma manta de lã.", "Pergunto a Odila se há um quarto livre.", "Peço a Odila que me conte do quarto do rei.", "Peço a cerveja e depois vejo."]) {
  t(`«${f}» não pede pouso`, oPousoDaFrase(f) === null, oPousoDaFrase(f));
}
t("sem o nome, continua igual", (oPousoDaFrase("Quero uma cama para esta noite.") || {}).coisa === "cama");
/* o descanso: o mesmo cartão com e sem o nome; a quem não está aqui, nada */
t("pouso pedido a quem está aqui: o descanso longo", (descansoDaFrase("Peço a Odila um quarto para esta noite.", { presentes: ["Odila Vento-Bravo"] }) || {}).tipo === "longo");
t("pouso pedido a quem NÃO está aqui: não é descanso", descansoDaFrase("Peço a Ruperto um quarto para esta noite.", { presentes: ["Odila Vento-Bravo"] }) === null);
t("pouso pedido ao ofício: o descanso (o ofício não se confere pela presença)", (descansoDaFrase("Peço ao estalajadeiro um leito.", { presentes: [] }) || {}).tipo === "longo");
t("sem a lista de presentes (quem chama não a deu): o pouso vale", (descansoDaFrase("Peço a Ruperto um quarto.", {}) || {}).tipo === "longo");
t("a tabela do dativo tem as preposições e o limite", O_POUSO_DA_FRASE.dativo.prep.includes("a") && O_POUSO_DA_FRASE.dativo.max >= 3);
/* a porta da troca */
const ESTALAGEM = { lugar: { nome: "O Ganso Gordo", tipo: "estalagem" }, pessoas: [{ nome: "Odila Vento-Bravo", papel: "estalajadeira" }], grupo: [],
  ausentes: [{ nome: "Ruperto Sal-Grosso" }],
  bancas: [{ nome: "Balcão do Ganso", estoque: [{ nome: "Caneca de Sidra", preco: 1 }] }], ficha: { moedas: 20, inventario: [], suprimentos: { racoes: 1 } } };
const rT = aPortaUnica("Peço a Odila um quarto para esta noite.", ESTALAGEM, { aPosse: {}, turno: 3 });
t("pouso a quem está: a troca não abre, lê espera (o sono escrito dorme)", rT && rT.troca === false && rT.leitura && rT.leitura.familia === UMA_PORTA_SO.pouso.familia, rT && { troca: rT.troca, f: rT.leitura && rT.leitura.familia, v: rT.veredito });
const rM = aPortaUnica("Peço a Odila uma manta de lã.", ESTALAGEM, { aPosse: {}, turno: 3 });
t("a coisa pedida a quem está continua troca", rM && rM.leitura && rM.leitura.familia === "trocar", rM && rM.leitura && rM.leitura.familia);
const rA = aPortaUnica("Peço a Ruperto um quarto para esta noite.", ESTALAGEM, { aPosse: {}, turno: 3 });
t("pouso a quem não está aqui: a recusa da presença, e não a da coisa", rA && rA.veredito && /Ruperto/.test(rA.veredito.linha || "") && /não está aqui/.test(rA.veredito.linha || ""), rA && { v: rA.veredito, f: rA.leitura && rA.leitura.familia });

sec("§3 o encontro do último trecho segura a chegada (aChegadaEsperaOEncontro)");
const j0 = abrirViagem({ de: "Pedra Alta", para: "Lago Fundo", rota: { dias: 0.5 } });
const jFim = andar(j0, 10000);
t("a viagem andada até o fim conclui, e a pausa de sempre não a pega", jFim.estado === ESTADOS.concluida && pausarViagem(jFim, "x").estado === ESTADOS.concluida);
const jE = aChegadaEsperaOEncontro(jFim, "um encontro na estrada");
t("com o encontro, a chegada espera: pausada, com a estrada andada", jE.estado === ESTADOS.pausada && jE.motivoPausa === "um encontro na estrada" && progressoDaViagem(jE).chegou === true, jE);
t("o desfecho retoma, e aí a chegada vem", retomarViagem(jE).estado === ESTADOS.emCurso && progressoDaViagem(retomarViagem(jE)).chegou === true);
const jMeio = andar(abrirViagem({ de: "Pedra Alta", para: "Lago Fundo", rota: { dias: 2 } }), 60);
t("no meio da estrada é a pausa de sempre", aChegadaEsperaOEncontro(jMeio, "y").estado === ESTADOS.pausada && J(aChegadaEsperaOEncontro(jMeio, "y")) === J(pausarViagem(jMeio, "y")));
t("sem jornada, nada", aChegadaEsperaOEncontro(null) === null);
t("imutável: a jornada de antes não muda", jFim.estado === ESTADOS.concluida);

sec("§4 a fiação: na estrada não há passo a pé pela cidade de onde se saiu (o passo do App; o do prelúdio, na bancada)");
/* Na bancada (TS06, ES02) a porta recusava «corro até o templo» na subida, e o passo do envio levava o herói à capela
   do andar de baixo — os sítios «daqui» ainda são os da origem até a chegada. As duas cópias do passo (App e prelúdio)
   têm de sair com a jornada no ar; é fiação, e a prova viva está na bancada frases-do-destino-em-transito. */
{
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corpo = (s, de) => { const i = s.indexOf(de); return i < 0 ? "" : s.slice(i, i + 1600); };
  t("App: alvoLocalPedido sai com a jornada no ar", /if \(jornadaRef\.current\) return null;/.test(corpo(app, "const alvoLocalPedido = (texto) => {")));
  /* a cópia do prelúdio (src/motor/) tem a mesma guarda, mas a catraca teste-assercoes-de-texto proíbe ler o texto do
     motor (o motor se prova jogando): a prova dela é a bancada, TS06 e ES02 em 100% */
}

console.log(`\n${ok} ok, ${xx} falhas`);
if (xx) process.exit(1);
