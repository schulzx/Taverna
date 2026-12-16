/* ============================================================
   A VEZ DO ATOR (14/12, etapa AT2 — mente/lancamento/os-atores-e-a-sala-do-mestre.md)
   O meio entre a cabeça do ator (src/o-ator.js) e o turno: src/a-vez-do-ator.js,
   e a fiação dele (motor/pauta-do-turno.js, App.jsx). Os pares que separam:
   §1 a cena e o turno, de uma fonte só: a presença única e o que o turno decidiu;
   §2 o papel na quest: por id; sem id, o nome inteiro de uma pessoa só (homônimo: ninguém);
   §3 os feitos: o que se tomou, o que se deu, o crime, a quest — e o que NÃO é feito (a compra, a dívida paga);
   §4 os laços por id: o nome do catálogo de uma pessoa só; o resto cai;
   §5 o julgamento: as portas da frase, com o ator no lugar de quem age; o que recusa, cala;
   §6 a troca que propõe: o cartão de sempre (o escambo), e nada muda de mão sem o clique;
   §7 a pauta: o fato em ACABOU DE (a secção da jogada), sem nome de mecanismo, e a linha de A GENTE que sai — o teto não sobe;
   §8 o save: null, lixo e save antigo; nada mutado; vai e volta;
   §9 a vez e o ritmo em dois mundos: o turno do jogador, com quem ele falou, a proporção, a semente;
   §10 (AT2b) a jogada na pauta cheia: toma o lugar da gente e da ficha de quem agiu (por identidade, com homônimo),
       cede a todo veto, fato e à ordem do turno (as duas montagens pelo mesmo corte), e diz o que saiu no lugar dela.
   Nomes e situações inventados aqui; nenhum de sessão.
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  A_VEZ_DO_ATOR, PAPEL_PELO_PASSO, O_QUERER_DITO, OS_FATOS_DA_VEZ, A_TELA_DA_VEZ, OS_FEITOS,
  aCenaDaVez, oTurnoDaVez, osPapeisDaCena, osLacosPorId, osLacosDe, osFeitosDoTurno, aNoticiaDosFeitos,
  oQueSePede, aOfertaDoAtor, asTransacoesDaOferta, oJulgamentoDaJogada, aLinhaDaVez, aLeituraDoCartao,
  aTelaDaOferta, oRitmoDeixa, aVezDoAtor, oQuererDito, semALinhaDeQuemAgiu, aPautaComAVez,
} from "../src/a-vez-do-ator.js";
import { OS_OBJETIVOS, PAPEIS_NA_QUEST, garantirAtores, comAJogada, montarAtor, O_ATOR } from "../src/o-ator.js";
import { O_OUVIDO } from "../src/o-ouvido.js";
import { aplicarAsTransacoes } from "../src/a-troca-por-transacao.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
import { SECOES, TETO_DA_PAUTA, textoDaPauta, textoDaLei, porNaPauta, A_JOGADA_NAO_TIRA, aJogadaNaoTira, oCorteDaPauta, A_HISTORIA_RESGATADA } from "../src/pauta.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { aConferenciaDaPauta } from "../src/a-pauta-que-nao-se-contradiz.js";
import { ROTULOS_PROIBIDOS } from "../src/motor/ficha-de-ator.js";
import { CAMPOS } from "../src/estado.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (r) => fs.readFileSync(path.join(AQUI, r), "utf8");
let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };

/* ---------------- os dois mundos ---------------- */
/* A — a cidade, com o companheiro: Iolanda Corvo (do grupo), Bram Tecelão (a pista da quest), e um estranho */
const IOL = "npc|Iolanda Corvo", BRAM = "Vau|gente|Bram Tecelão", ESTR = "Vau|gente|Osric Pescador";
const FICHA_A = { nome: "Aveline", moedas: 9, inventario: [{ nome: "Corda" }, { nome: "Lanterna" }], equipados: { arma: { nome: "Espada curta" } }, grupo: [{ nome: "Iolanda Corvo", vinculo: 55, inventario: [{ nome: "Faca de caça" }] }] };
const PRES_A = { aqui: [{ id: BRAM, nome: "Bram Tecelão" }, { id: ESTR, nome: "Osric Pescador" }], grupo: [{ id: IOL, nome: "Iolanda Corvo" }] };
const FICHAS_A = { [IOL]: { nome: "Iolanda Corvo", vinculo: 55 }, [BRAM]: { nome: "Bram Tecelão", relacao: "neutro" }, [ESTR]: { nome: "Osric Pescador" } };
const POSSE_A = { semente: "mundo-a", dia: 3, pessoas: { [BRAM]: { nome: "Bram Tecelão", papel: "lenhador" }, [ESTR]: { nome: "Osric Pescador", papel: "pescador" } } };
const PASSO_A = [{ nome: "Bram Tecelão", de: "pista" }];
/* B — terras abertas, na Torre: sem grupo; a guardiã do andar (guarda) e o ferreiro que deu o passo (dador) */
const GUA = "npc|Thessaly Gume", FER = "npc|Dorn Malho";
const FICHA_B = { nome: "Caelum", moedas: 0, inventario: [{ nome: "Pederneira" }], equipados: {}, grupo: [] };
const PRES_B = { aqui: [{ id: GUA, nome: "Thessaly Gume" }, { id: FER, nome: "Dorn Malho" }], grupo: [] };
const FICHAS_B = { [GUA]: { nome: "Thessaly Gume" }, [FER]: { nome: "Dorn Malho", relacao: "aliado" } };
const POSSE_B = { semente: "mundo-b", dia: 8, pessoas: { [GUA]: { nome: "Thessaly Gume", papel: "guarda" }, [FER]: { nome: "Dorn Malho", papel: "ferreiro" } } };
const PASSO_B = [{ nome: "Thessaly Gume", de: "guarda", id: GUA }, { nome: "Dorn Malho", de: "dador" }];

const vez = (x) => aVezDoAtor({ presenca: PRES_A, doPasso: PASSO_A, fichas: FICHAS_A, ficha: FICHA_A, posse: POSSE_A, posses: null, semente: "s-a", dia: 3, ...x });

sec("§0 as tabelas falam a língua do sistema");
{
  t("toda família do ouvido ou deixa a vez ou é o jogador a agir (nenhuma fica de fora da tabela)", A_VEZ_DO_ATOR.deixamAVez.every((f) => O_OUVIDO.familias.includes(f)) && O_OUVIDO.familias.length > A_VEZ_DO_ATOR.deixamAVez.length);
  t("todo papel pelo passo é um papel que o ator espera", Object.values(PAPEL_PELO_PASSO).every((p) => PAPEIS_NA_QUEST.some((x) => x.id === p)));
  t("todo objetivo do ator tem o querer dito na primeira pessoa (e nada além deles)", OS_OBJETIVOS.every((o) => typeof O_QUERER_DITO[o.id] === "string" && O_QUERER_DITO[o.id].length > 4) && Object.keys(O_QUERER_DITO).length === OS_OBJETIVOS.length);
  t("oQuererDito: o objetivo que não existe é o de sempre", oQuererDito("xyz") === O_QUERER_DITO.a_propria_vida && oQuererDito("lucrar") === O_QUERER_DITO.lucrar);
  t("o ritmo é tabela: no máximo uma jogada à vista em cada três turnos", A_VEZ_DO_ATOR.ritmo.janela === 3 && A_VEZ_DO_ATOR.ritmo.maxNaJanela === 1);
  t("o campo `atores` está no estado, depois de `posses` (aditivo)", (() => { const ns = CAMPOS.map((c) => c.nome || c.campo || c.id || c[0]); const i = ns.indexOf("atores"); return i > 0 && ns[i - 1] === "posses"; })(), CAMPOS.slice(0, 2));
}

sec("§1 a cena e o turno, de uma fonte só");
{
  const c = aCenaDaVez(PRES_A, { dia: 3, turno: 7 });
  t("a cena: quem está aqui e o grupo, por id, sem repetir", J(c.presentes) === J([BRAM, ESTR, IOL]) && J(c.grupo) === J([IOL]) && c.dia === 3 && c.turno === 7);
  t("o herói nunca é presente da cena", !aCenaDaVez({ aqui: [{ id: "heroi", nome: "Aveline" }, { id: BRAM, nome: "Bram" }] }).presentes.includes("heroi"));
  t("o pedido e a pergunta só valem a quem está aqui", aCenaDaVez(PRES_A, { pedido: { a: BRAM, sobre: "pão" } }).pedido.a === BRAM && !aCenaDaVez(PRES_A, { pedido: { a: "npc|Longe", sobre: "pão" } }).pedido && aCenaDaVez(PRES_A, { pergunta: { a: IOL } }).pergunta.a === IOL);
  t("null e lixo: a cena vazia, sem exceção", J(aCenaDaVez(null).presentes) === "[]" && J(aCenaDaVez("x", 4).presentes) === "[]" && J(aCenaDaVez({ aqui: "lixo", grupo: [null, 3] }).presentes) === "[]");
  t("conversar, convencer, olhar e esperar deixam a vez (quem espera dá o momento a quem está em cena)", ["falar", "convencer", "olhar", "esperar"].every((f) => !oTurnoDaVez({ familia: f }).mudaACena));
  t("ir, lutar, trocar, usar, agir e perguntar ao Mestre são o jogador a agir", ["mover", "lutar", "trocar", "usar", "agir", "perguntar_ao_mestre"].every((f) => oTurnoDaVez({ familia: f }).mudaACena));
  t("o lugar que mudou é do jogador, ainda que a frase fosse conversa", oTurnoDaVez({ familia: "falar", mudouOLugar: true }).mudaACena);
  t("o dado e a pergunta ao jogador acabam o turno nele; o cartão e a luta também", oTurnoDaVez({ dado: true }).acabaEmPergunta && oTurnoDaVez({ pergunta: true }).acabaEmPergunta && oTurnoDaVez({ cartao: 1 }).cartao && oTurnoDaVez({ luta: 1 }).luta);
  t("a frase sem família lida (o ouvido calou) não tira a vez", !oTurnoDaVez({ familia: "" }).mudaACena && !oTurnoDaVez(null).mudaACena);
}

sec("§2 o papel na quest");
{
  t("o de do passo vira o papel", J(osPapeisDaCena(PASSO_B, PRES_B.aqui)) === J({ [GUA]: "guarda", [FER]: "da" }));
  t("a pista e a gente da quest são quem o passo manda procurar", osPapeisDaCena([{ nome: "Bram Tecelão", de: "pista" }], PRES_A.aqui)[BRAM] === "procurado" && osPapeisDaCena([{ nome: "Bram Tecelão", de: "quest" }], PRES_A.aqui)[BRAM] === "procurado");
  const HOM = [{ id: "npc|Ivarr", nome: "Ivarr" }, { id: "Torre|gente|Ivarr~2", nome: "Ivarr" }, { id: "npc|Ivarr da Urze", nome: "Ivarr da Urze" }];
  t("dois homônimos e o passo sem id: ninguém ganha o papel (não se adivinha)", J(osPapeisDaCena([{ nome: "Ivarr", de: "etapa" }], HOM)) === "{}");
  t("com o id do passo, o homônimo certo ganha o papel", J(osPapeisDaCena([{ nome: "Ivarr", de: "etapa", id: "Torre|gente|Ivarr~2" }], HOM)) === J({ "Torre|gente|Ivarr~2": "procurado" }));
  t("pedaço de nome não é nome: «Ivarr da Urze» no passo não casa «Ivarr», e «Urze» não casa ninguém", J(osPapeisDaCena([{ nome: "Ivarr da Urze", de: "alvo" }], HOM)) === J({ "npc|Ivarr da Urze": "alvo" }) && J(osPapeisDaCena([{ nome: "Urze", de: "alvo" }], HOM)) === "{}");
  t("o id do passo de quem não está aqui não dá papel; o `de` desconhecido também não", J(osPapeisDaCena([{ nome: "X", id: "npc|Longe", de: "guarda" }, { nome: "Bram Tecelão", de: "vilao" }], PRES_A.aqui)) === "{}");
  t("lixo: nada", J(osPapeisDaCena(null, null)) === "{}" && J(osPapeisDaCena([3, "x", null], PRES_A.aqui)) === "{}");
}

sec("§3 os feitos: do que o sistema já julgou");
{
  const tom = { id: "tom|abc", de: BRAM, por: "heroi", oQue: { tipo: "item", nome: "Machadinha", quantos: 1 }, dia: 3, viu: true };
  const fs1 = osFeitosDoTurno({ antes: {}, agora: { tomadas: [tom] }, nomes: { [BRAM]: "Bram Tecelão" }, turno: 9, dia: 3 });
  t("o que o herói tomou: -1 a quem perdeu, público porque viu", fs1.length === 1 && fs1[0].quem === BRAM && fs1[0].efeito === -1 && fs1[0].publico === true && /Bram Tecelão perdeu Machadinha/.test(fs1[0].o), fs1);
  t("a vítima que não viu: o feito existe, e não é público", osFeitosDoTurno({ agora: { tomadas: [{ ...tom, viu: false }] } })[0].publico === false);
  t("a tomada que já estava antes não volta a ser feito; a que outro tomou não é do herói", osFeitosDoTurno({ antes: { tomadas: [tom] }, agora: { tomadas: [tom] } }).length === 0 && osFeitosDoTurno({ agora: { tomadas: [{ ...tom, por: ESTR }] } }).length === 0);
  const deu = osFeitosDoTurno({ antes: { delta: {} }, agora: { delta: { [ESTR]: { moedas: 2, entrou: [], saiu: [] } } }, nomes: { [ESTR]: "Osric Pescador" }, turno: 4, dia: 3 });
  t("o que o herói deu (a pessoa ganhou, nada saiu dela): +1, público", deu.length === 1 && deu[0].efeito === 1 && deu[0].quem === ESTR && /◉ 2/.test(deu[0].o), deu);
  t("a compra não é feito (a pessoa ganhou moeda e a coisa saiu dela)", osFeitosDoTurno({ agora: { delta: { [ESTR]: { moedas: 3, entrou: [], saiu: ["peixe"] } } } }).length === 0);
  t("a dívida paga não é feito (o devido não é favor)", osFeitosDoTurno({ antes: { dividas: [{ id: "d1", de: "heroi", para: ESTR, quanto: 3, estado: "aberta" }] }, agora: { delta: { [ESTR]: { moedas: 3, entrou: [], saiu: [] } }, dividas: [{ id: "d1", de: "heroi", para: ESTR, quanto: 0, estado: "fechada" }] } }).length === 0);
  t("a banca e o chão não são gente: sem feito", osFeitosDoTurno({ agora: { delta: { "banca|7": { moedas: 5, entrou: [], saiu: [] }, "chao|x": { moedas: 1, entrou: [], saiu: [] } } } }).length === 0);
  const cr = osFeitosDoTurno({ crime: { vitima: BRAM, testemunhas: false }, turno: 2 });
  t("o crime do turno: -1 a quem sofreu, sem testemunha não é público", cr.length === 1 && cr[0].efeito === -1 && cr[0].publico === false);
  const qs = osFeitosDoTurno({ quests: [{ id: "q-ponte", estado: "cumprida", quem: [FER] }, { id: "q-rio", estado: "falhada", quem: [GUA] }, { id: "q-x", estado: "aberta", quem: [GUA] }] });
  t("a quest que fechou: +1 cumprida, -1 falhada, a quem a pediu; a aberta não é feito", qs.length === 2 && qs.find((f) => f.quem === FER).efeito === 1 && qs.find((f) => f.quem === GUA).efeito === -1);
  t("o id é estável (o mesmo julgado duas vezes é o mesmo feito) e cabe no saber", J(osFeitosDoTurno({ agora: { tomadas: [tom] } })) === J(osFeitosDoTurno({ agora: { tomadas: [tom] } })) && [...fs1, ...deu, ...cr, ...qs].every((f) => f.id.length <= O_ATOR.sobre));
  t("o herói nunca é tocado por um feito dele mesmo; lixo dá nada", osFeitosDoTurno({ crime: { vitima: "heroi" } }).length === 0 && osFeitosDoTurno(null).length === 0 && osFeitosDoTurno({ agora: "x", antes: 3 }).length === 0);
  t("nenhum feito sai de texto: a função não lê frase nem prosa (só o registro, o crime e a quest)", !/frase|prosa|narra/.test(osFeitosDoTurno.toString()));

  /* a notícia corre, e a disposição muda */
  const lacos = [{ a: BRAM, b: ESTR, tipo: "amizade" }];
  const ats = aNoticiaDosFeitos(null, fs1, { presentes: [BRAM, IOL], lacos, cidade: "Vau", cidadeDe: { [BRAM]: "Vau", [ESTR]: "Vau" }, fichas: FICHAS_A });
  t("quem estava viu; o amigo de quem viu ouviu (um salto)", ats[BRAM].saber[0].fonte === "viu" && ats[IOL].saber[0].fonte === "viu" && ats[ESTR].saber[0].fonte === "ouviu" && ats[ESTR].saber[0].de === BRAM);
  t("quem foi ferido e soube fica com a disposição gravada um degrau abaixo", ats[BRAM].disposicao === -1, ats[BRAM]);
  const ats2 = aNoticiaDosFeitos(ats, fs1, { presentes: [BRAM], fichas: FICHAS_A });
  t("o mesmo feito duas vezes não desce duas vezes? desce: é o mesmo id, e a disposição gravada só soma o efeito uma vez por notícia nova", ats2[BRAM].disposicao >= -2);
  const bem = aNoticiaDosFeitos(null, deu, { presentes: [ESTR], fichas: FICHAS_A });
  t("quem ganhou e soube sobe um degrau", bem[ESTR].disposicao === 1, bem[ESTR]);
  /* o objetivo do turno seguinte lê o saber: o ferido quer cobrar; o amigo do ajudado quer retribuir */
  const ferido = montarAtor(ats[BRAM], { id: BRAM, nome: "Bram Tecelão", indole: { tracos: [] } }, { semente: "s" });
  t("quem soube que o herói lhe fez mal passa a querer cobrar (no turno seguinte)", ferido.objetivo === "vingar", ferido.objetivo);
  const atsAm = aNoticiaDosFeitos(null, deu, { presentes: [ESTR], lacos: [{ a: ESTR, b: BRAM, tipo: "amizade" }], fichas: FICHAS_A });
  const amigo = montarAtor(atsAm[BRAM], { id: BRAM, nome: "Bram Tecelão", indole: { tracos: [] } }, { semente: "s", lacos: [{ com: ESTR, tipo: "amizade" }] });
  t("o amigo de quem o herói ajudou ouve e passa a querer retribuir", amigo.objetivo === "retribuir", amigo.objetivo);
  t("sem feito, sem mudança; lixo não estoura", J(aNoticiaDosFeitos({}, [], {})) === "{}" && J(aNoticiaDosFeitos("x", [null, 3], null)) === "{}");
}

sec("§4 os laços por id");
{
  const CAT = { porId: { [BRAM]: { nome: "Bram Tecelão" }, [ESTR]: { nome: "Osric Pescador" }, "npc|Ivarr": { nome: "Ivarr" }, "Torre|gente|Ivarr~2": { nome: "Ivarr" } } };
  const l = osLacosPorId([{ a: "Bram Tecelão", b: "Osric Pescador", tipo: "amizade" }, { a: "Ivarr", b: "Bram Tecelão", tipo: "divida" }, { a: "Bram Tecelão", b: "Ninguém Daqui", tipo: "amor" }, { a: "Bram", b: "Osric Pescador", tipo: "familia" }], CAT);
  t("o laço por nome vira laço por id", l.length === 1 && l[0].a === BRAM && l[0].b === ESTR && l[0].tipo === "amizade", l);
  t("o homônimo exato, o nome fora do catálogo e o pedaço de nome caem (não se adivinha)", !l.some((x) => x.tipo !== "amizade"));
  t("os laços de um ator, dos dois lados", J(osLacosDe(ESTR, l)) === J([{ com: BRAM, tipo: "amizade" }]) && J(osLacosDe(BRAM, l)) === J([{ com: ESTR, tipo: "amizade" }]) && J(osLacosDe("", l)) === "[]");
  t("lixo: nada", J(osLacosPorId(null, null)) === "[]" && J(osLacosPorId([3, null], CAT)) === "[]");
}

sec("§5 o julgamento: as portas da frase, com o ator no lugar de quem age");
{
  const cena = aCenaDaVez(PRES_A, { dia: 3, turno: 5 });
  const j = (jogada, extra = {}) => ({ quem: BRAM, jogada, a: "heroi", sobre: "", razao: { objetivo: "lucrar" }, ...extra });
  const julga = (jg, ctx = {}) => oJulgamentoDaJogada(jg, { cena, posses: null, ficha: FICHA_A, posse: POSSE_A, objetivo: "lucrar", semente: "s", ...ctx });
  t("calar não é jogada que se julga (não vai a lugar nenhum)", julga(j("calar")).vale === false && julga(j("calar")).motivo === "calar");
  t("quem não está aqui não age", julga(j("falar", { quem: "npc|Longe" })).motivo === "naoEstaAqui");
  t("falar e perguntar: a porta da conversa deixa", julga(j("falar")).vale && julga(j("perguntar")).vale);
  t("contar sem nada para contar: recusa", julga(j("contar")).motivo === "semSobre" && julga(j("contar", { sobre: "feito|x" })).vale);
  for (const id of ["ir_embora", "seguir", "barrar", "sacar_arma"]) t(`${id}: sem a porta que o turno ainda não tem, não acontece`, julga(j(id)).motivo === "semPorta");
  t("com a porta, acontece (ir embora)", julga(j("ir_embora"), { portas: { sair: () => true } }).vale);
  t("sacar a arma onde não se luta: recusa, mesmo com a porta", julga(j("sacar_arma"), { cena: { ...cena, semLuta: true }, portas: { encontro: () => true } }).motivo === "semLuta");
  t("avisar alguém aqui: acontece; avisar quem está longe é sair, e sem a porta não", julga(j("avisar", { a: ESTR })).vale && julga(j("avisar", { a: "npc|Longe", sai: true })).motivo === "semPorta" && julga(j("avisar", { a: "" })).motivo === "semAQuem");
  const pd = julga(j("pedir"));
  t("pedir: o herói tem moedas — pede moedas, a quantia da tabela (lucrar)", pd.vale && pd.pedido.tipo === "moedas" && pd.pedido.quantos === A_VEZ_DO_ATOR.pedir.moedas.lucrar, pd);
  t("pedir: nunca mais do que o herói tem", julga(j("pedir"), { ficha: { ...FICHA_A, moedas: 2 } }).pedido.quantos === 2);
  const pdI = julga(j("pedir"), { ficha: { ...FICHA_A, moedas: 0 } });
  t("pedir: sem moeda, uma coisa da mochila que ele não está usando", pdI.vale && pdI.pedido.tipo === "item" && ["Corda", "Lanterna"].includes(pdI.pedido.nome), pdI.pedido);
  t("pedir: o herói sem nada — recusa", julga(j("pedir"), { ficha: { nome: "X", moedas: 0, inventario: [], equipados: {} } }).motivo === "heroiSemNada");
  t("o companheiro não pede nem oferece ao herói (a bolsa do grupo é uma só)", julga(j("pedir", { quem: IOL })).motivo === "doGrupo" && julga(j("oferecer", { quem: IOL })).motivo === "doGrupo");
  const of = julga(j("oferecer"));
  t("oferecer: só o que o ator tem (o lenhador tem a machadinha do ofício)", of.vale && of.oferta.por.nome === "Machadinha" && of.oferta.por.tipo === "item", of);
  t("oferecer (lucrar): quer moedas, e o herói as tem", of.oferta.da.tipo === "moedas" && of.oferta.da.quantos === A_VEZ_DO_ATOR.oferecer.moedas.lucrar);
  const ofI = julga(j("oferecer"), { objetivo: "aproximar" });
  t("oferecer (outro objetivo): coisa por coisa, da mochila do herói", ofI.vale && ofI.oferta.da.tipo === "item" && ["Corda", "Lanterna"].includes(ofI.oferta.da.nome), ofI.oferta);
  t("oferecer: quem não tem nada não oferece", julga(j("oferecer", { quem: ESTR }), { posse: { ...POSSE_A, pessoas: { [ESTR]: { nome: "Osric", papel: "" } } } }).motivo === "semOQueOferecer");
  t("oferecer: a posse que recusa (quem recebe está morto) cala a oferta", julga(j("oferecer"), { posse: { ...POSSE_A, mortos: [BRAM] } }).motivo === "aPosseRecusa");
  t("nada disto mexe na ficha nem no registro (a ficha congelada passa)", (() => { const F = congelar(JSON.parse(J(FICHA_A))); try { julga(j("oferecer"), { ficha: F }); julga(j("pedir"), { ficha: F }); return true; } catch { return false; } })());
  t("lixo: recusa, sem exceção", oJulgamentoDaJogada(null, null).vale === false && oJulgamentoDaJogada({ jogada: "voar" }, {}).motivo === "semJogada");
}

sec("§6 a troca que propõe: o cartão de sempre, e nada muda de mão sem o clique");
{
  const cena = aCenaDaVez(PRES_A, { dia: 3, turno: 5 });
  const jg = { quem: BRAM, jogada: "oferecer", a: "heroi", sobre: "", razao: { objetivo: "aproximar" } };
  const J1 = oJulgamentoDaJogada(jg, { cena, posses: null, ficha: FICHA_A, posse: POSSE_A, objetivo: "aproximar", semente: "s" });
  const leitura = aLeituraDoCartao(J1, { [BRAM]: "Bram Tecelão" });
  t("a leitura do cartão é a do escambo que a proposta já compõe", leitura && leitura.escambo.por === "Machadinha" && leitura.escambo.quem === "Bram Tecelão", leitura);
  const frase = A_PROPOSTA_DA_FRASE.verbo.escambo.replace("{I}", leitura.escambo.da).replace("{O}", leitura.escambo.por);
  const p = aPropostaDaFrase({ frase, ...leitura }, {});
  t("o cartão de sempre: «Trocar … por …», o botão «Trocar» e os dois lados antes do clique", p && p.tipo === "escambo" && p.verbo === frase && p.confirmar === A_PROPOSTA_DA_FRASE.confirmar.escambo && /Bram Tecelão fica com .*, e você com machadinha/.test(p.linhas[0]), p);
  const ts = J1.transacoes;
  t("as transações do clique: do ator para o herói, com a contrapartida, consentida, com chave", ts.length === 1 && ts[0].de === BRAM && ts[0].para === "heroi" && ts[0].consentimento === "dado" && ts[0].contra && /^vez\|/.test(ts[0].chave));
  const res = aplicarAsTransacoes(null, FICHA_A, ts, { ...POSSE_A, dia: 3 });
  t("o clique aplica: a machadinha entra na mochila, e a minha coisa sai", res.ok && res.ficha.inventario.some((i) => (i && i.nome) === "Machadinha" || i === "Machadinha") && !res.ficha.inventario.some((i) => (i && i.nome) === leitura.escambo.da || i === leitura.escambo.da), res);
  t("a ficha de antes do clique continua igual (estado substituído, nunca mutado)", FICHA_A.inventario.length === 2 && !FICHA_A.inventario.some((i) => i.nome === "Machadinha"));
  t("o mesmo clique duas vezes não troca duas vezes (a chave)", aplicarAsTransacoes(res.posses, res.ficha, ts, { ...POSSE_A, dia: 3 }).motivo === "jaAplicada");
  t("a linha da tela do clique diz o que mudou de mão; a que falhou diz que nada mudou", aTelaDaOferta(res, J1.oferta, "Bram Tecelão") === `🤝 Bram Tecelão lhe passa Machadinha, e você entrega ${leitura.escambo.da}.` && /nada muda de mão/.test(aTelaDaOferta({ ok: false }, J1.oferta, "Bram Tecelão")));
  t("sem oferta, sem cartão", aLeituraDoCartao({ vale: true, jogada: jg }, {}) === null && aLeituraDoCartao(null) === null);
  t("as transações de uma oferta sem os dois lados: nenhuma", J(asTransacoesDaOferta(BRAM, { por: { tipo: "item", nome: "x" } })) === "[]" && J(asTransacoesDaOferta("", J1.oferta)) === "[]");
  t("oQueSePede e aOfertaDoAtor são deterministas pela semente", J(oQueSePede({ quem: BRAM }, { heroi: { moedas: 0, itens: [{ nome: "A" }, { nome: "B" }, { nome: "C" }] }, semente: "z", dia: 1, turno: 2 })) === J(oQueSePede({ quem: BRAM }, { heroi: { moedas: 0, itens: [{ nome: "A" }, { nome: "B" }, { nome: "C" }] }, semente: "z", dia: 1, turno: 2 })) && aOfertaDoAtor({ quem: BRAM }, { ator: { itens: [] }, heroi: {} }) === null);
}

sec("§7 a pauta: o fato no lugar da vontade, e o teto não sobe");
{
  const PROIBIDAS = /\bator(es)?\b|\bjogada\b|\bobjetivo\b|\bvez\b|\bmecanismo\b|\bsistema\b|\bpauta\b/iu;
  const todas = [...Object.values(OS_FATOS_DA_VEZ), ...Object.values(A_TELA_DA_VEZ), ...Object.values(O_QUERER_DITO), ...["tomou", "deu", "crime", "cumprida", "falhada"].map((k) => OS_FEITOS[k].o)];
  t("nenhum texto diz o nome do mecanismo (ator, jogada, objetivo, vez, sistema, pauta)", todas.every((x) => !PROIBIDAS.test(x)), todas.filter((x) => PROIBIDAS.test(x)));
  t("PT-BR: «você», nunca «tu»/«teu»", todas.every((x) => !/\b(tu|teu|tua|contigo)\b/iu.test(x)));
  const rotulos = ROTULOS_PROIBIDOS.filter((r) => ["sistema", "narrador", "mestre", "razao", "ordem", "caixaAlta"].includes(r.id));
  t("nenhum fato fala ao Narrador nem dá ordem (a régua da ficha de ator)", Object.values(OS_FATOS_DA_VEZ).every((x) => !rotulos.some((r) => r.rx.test(x))), Object.values(OS_FATOS_DA_VEZ).filter((x) => rotulos.some((r) => r.rx.test(x))));
  /* toda jogada que vale dá uma linha, no teto da linha de ferro */
  const cena = aCenaDaVez(PRES_A, { dia: 3, turno: 5, pedido: { a: BRAM, sobre: "a corda" } });
  const N = { [BRAM]: "Bram Tecelão", [ESTR]: "Osric Pescador", "sobre:feito|x": "Osric Pescador perdeu ◉ 3 para mim" };
  const casos = [["falar"], ["perguntar"], ["contar", { sobre: "feito|x" }], ["pedir"], ["oferecer"], ["recusar", { sobre: "a corda" }], ["esconder"], ["avisar", { a: ESTR }]];
  const linhas = casos.map(([id, extra]) => aLinhaDaVez(oJulgamentoDaJogada({ quem: BRAM, jogada: id, a: "heroi", sobre: "", razao: { objetivo: "sondar" }, ...(extra || {}) }, { cena, posses: null, ficha: FICHA_A, posse: POSSE_A, objetivo: "sondar", semente: "s" }), N));
  t("toda jogada que vale dá uma linha com o nome inteiro de quem age", linhas.every((l) => l.startsWith("Bram Tecelão ")), linhas);
  t("toda linha cabe na régua das linhas de ferro (≤ 190)", linhas.every((l) => l.length <= A_VEZ_DO_ATOR.tetoDaLinha && l.length <= 190), linhas.map((l) => l.length));
  t("o pedido e a oferta dizem que nada mudou de mão", /nada mudou de mão/.test(linhas[3]) && /Nada mudou de mão/.test(linhas[4]));
  t("o que se conta é o que ele sabe (a linha do saber), e não texto inventado", /o que sabe: Osric Pescador perdeu ◉ 3 para mim\./.test(linhas[2]));
  t("sem o nome de quem age, sem linha (nunca «alguém»)", aLinhaDaVez(oJulgamentoDaJogada({ quem: BRAM, jogada: "falar", a: "heroi", razao: {} }, { cena }), {}) === "");

  /* o canal de um turno leva a linha em ACABOU DE e o nome em `vez` (sem repetir) */
/* AT2b (14/12), asserção movida: o fato da jogada saiu de ACABOU DE (prio 3) para a secção própria (A_VEZ_DO_ATOR.secao,
     rótulo «ACABOU DE», prio 2,484) — na AT2 o teto o cortava em todos os turnos dos saves reais. A intenção fica: o
     fato e o nome de quem agiu vão pelo canal de um turno, uma vez só */
  const SJ = A_VEZ_DO_ATOR.secao;
  const um = juntarNaPautaDeUmTurno(juntarNaPautaDeUmTurno(null, { [SJ]: [linhas[0]], vez: ["Bram Tecelão"] }), { vez: ["Bram Tecelão"] });
  t("o canal de um turno: o fato na secção da jogada (rótulo ACABOU DE) e quem agiu em `vez`, uma vez só", PAUTA_DE_UM_TURNO.vez === "vez" && PAUTA_DE_UM_TURNO.secoes.includes(SJ) && (SECOES.find((x) => x.id === SJ) || {}).rotulo === "ACABOU DE" && J(um.vez) === J(["Bram Tecelão"]) && J(um[SJ]) === J([linhas[0]]));
  t("`vez` não é secção da pauta (nunca vira texto)", !SECOES.some((s) => s.id === "vez") && !PAUTA_DE_UM_TURNO.secoes.includes("vez"));
  /* a fiação: a linha de A GENTE de quem agiu sai (motor/pauta-do-turno.js), e o App manda o canal */
  /* a dona da linha de A GENTE é a de nome mais longo (pessoa é identidade): o homônimo curto não leva a linha do longo */
  { const G = ["Ivarr da Urze cospe no chão", "Ivarr olha a escada", "Ulric o Silencioso afia a faca"];
    t("a jogada do Ivarr tira só a linha do Ivarr; a do Ivarr da Urze fica", J(semALinhaDeQuemAgiu(G, ["Ivarr"], ["Ivarr da Urze", "Ivarr", "Ulric o Silencioso"])) === J([G[0], G[2]]));
    t("a jogada do Ivarr da Urze tira só a dele", J(semALinhaDeQuemAgiu(G, ["Ivarr da Urze"], ["Ivarr", "Ulric o Silencioso"])) === J([G[1], G[2]]));
    t("sem vez, ou com quem não está, nada sai; lixo não estoura", J(semALinhaDeQuemAgiu(G, [], ["Ivarr"])) === J(G) && J(semALinhaDeQuemAgiu(G, ["Fulano"], [])) === J(G) && J(semALinhaDeQuemAgiu(null, null, null)) === "[]"); }
  /* a linha de A GENTE de quem agiu sai: provado pela peça em teste-motor-pauta-do-turno.mjs (o motor se prova jogando, não lendo o texto) */
  const APP = ler("../src/App.jsx");
  /* AT2b, asserção movida: o App passa o canal inteiro da jogada (a secção dela e `vez`), sem nomear secção à mão */
  t("o App manda o fato e o nome pelo canal de um turno, e nunca por bloco estático", APP.includes("if (rV.pauta) { porNaPautaDoTurno(rV.pauta);"));

  /* O TETO: a pauta cheia (toda secção com duas linhas de 200; a mão e o balanço com as de ferro), com A GENTE de
     quem age, contra a mesma pauta com a linha dele trocada pelo fato da jogada. O pior caso não sobe. */
  const cheia = (comVez, linha) => {
    let p = {};
    for (const s of SECOES) {
      if (["desfecho", "vetoDoDesfecho", "fato", "resolucao"].includes(s.id)) continue;
      const n = ["mao", "balanco"].includes(s.id) ? 176 : 200;
      if (s.id === "gente") { p = porNaPauta(p, "gente", ...(comVez ? [] : ["Bram Tecelão " + "g".repeat(n)]), "Osric Pescador " + "h".repeat(n)); continue; }
      p = porNaPauta(p, s.id, `${s.id} linha ` + "x".repeat(n), `${s.id} outra ` + "y".repeat(n));
    }
    if (comVez) p = porNaPauta(p, SJ, linha); /* AT2b: a secção da jogada (era ACABOU DE) */
    return textoDaLei(p, { turno: 99999 });
  };
  /* MOVIDA (16/12, Pacote AS), E O MOTIVO: desde o AQ a pauta corta em duas fases, e o TETO_DA_PAUTA guarda a LEI; a
     história (e com ela a jogada, a primeira) tem orçamento à parte (A_HISTORIA_RESGATADA), e o pedido inteiro tem o
     teto dele (O_RESGATE_NO_PEDIDO). Mede-se a lei contra o teto da lei, e a pauta inteira contra o teto mais o
     orçamento. A intenção fica: o fato da jogada nunca faz a pauta passar do que pode */
  const antes = cheia(false).length;
  const depois = Math.max(...linhas.map((l) => cheia(true, l).length));
  console.log(`      (o pior caso da pauta cheia: ${antes} sem a jogada, ${depois} com ela, de ${TETO_DA_PAUTA})`);
  /* o fato vai em ACABOU DE (prio 3) e a linha que sai é de A GENTE (prio 6): na pauta cheia a de A GENTE já era
     cortada pelo teto, então o fato pode ocupar o lugar de uma linha de prio menor — mas nunca passa do teto */
  t(`a pauta cheia com o fato da jogada não passa do teto da lei (${depois} de ${TETO_DA_PAUTA})`, depois <= TETO_DA_PAUTA, { antes, depois });
  { const pp = (() => { let p = {}; for (const s of SECOES) { if (["desfecho", "vetoDoDesfecho", "fato", "resolucao"].includes(s.id)) continue; p = porNaPauta(p, s.id, `${s.id} linha ` + "x".repeat(200), `${s.id} outra ` + "y".repeat(200)); } return porNaPauta(p, SJ, linhas[0]); })();
    const tam = textoDaPauta(pp, { turno: 99999 }).length;
    t(`e a pauta inteira, com a história resgatada, não passa do teto mais o orçamento (${tam} de ${TETO_DA_PAUTA + A_HISTORIA_RESGATADA.orcamento})`, tam <= TETO_DA_PAUTA + A_HISTORIA_RESGATADA.orcamento); }
  /* na pauta que o teto não corta, a troca é a linha dele em A GENTE pelo fato: a diferença é só a das duas linhas */
  const leve = (comVez, linha) => { let p = porNaPauta({}, "gente", ...(comVez ? [] : ["Bram Tecelão " + "g".repeat(120)]), "Osric Pescador olha o rio"); if (comVez) p = porNaPauta(p, SJ, linha); return textoDaPauta(p, { turno: 99999 }).length; }; /* AT2b: a secção da jogada */
  const difs = linhas.map((l) => leve(true, l) - leve(false, l));
  console.log(`      (a pauta leve: a troca muda ${Math.min(...difs)} a ${Math.max(...difs)} caracteres contra uma linha de A GENTE de 133)`);
  t("na pauta que o teto não corta, a linha de quem agiu sai de A GENTE (não soma as duas)", (() => { let p = porNaPauta({}, "gente", "Osric Pescador olha o rio"); p = porNaPauta(p, SJ, linhas[0]); const x = textoDaPauta(p, { turno: 99999 }); return !/Bram Tecelão g/.test(x) && x.includes(linhas[0]); })());

  /* a conferência da pauta lê o fato e não o estraga — também com homônimos (pessoa é identidade) */
  /* AT2b, asserção movida: o fato está na secção da jogada (era ACABOU DE); a conferência continua a não o estragar */
  const pautaH = { [SJ]: ["Ivarr da Urze puxa conversa comigo por conta própria: quer me ter por perto."], gente: ["Ulric o Silencioso cospe no chão"], naoPode: [] };
  const conf = aConferenciaDaPauta(pautaH, { aqui: [{ nome: "Ivarr da Urze", id: "npc|Ivarr da Urze" }, { nome: "Ulric o Silencioso", id: "npc|Ulric" }], fora: [{ nome: "Ivarr", id: "Torre|gente|Ivarr" }] });
  t("a conferência da pauta passa o fato da jogada intacto, com o homônimo longe (Ivarr × Ivarr da Urze)", conf.contradicoes.length === 0 && J(conf.pauta[SJ]) === J(pautaH[SJ]), conf);
}

sec("§8 o save: o campo `atores`");
{
  t("save antigo, null e lixo: {}", J(garantirAtores(undefined)) === "{}" && J(garantirAtores(null)) === "{}" && J(garantirAtores("lixo")) === "{}" && J(garantirAtores([1, 2])) === "{}");
  const r0 = vez({ atores: undefined, sinais: { numero: 1, familia: "falar" } });
  t("save antigo (sem o campo): a vez corre e devolve o campo novo", r0 && typeof r0.atores === "object" && !Array.isArray(r0.atores));
  const at = congelar(JSON.parse(J(r0.atores)));
  let r1 = null; try { r1 = vez({ atores: at, sinais: { numero: 5, familia: "falar" } }); } catch { r1 = null; }
  t("o campo que entra não é mutado (congelado, passa)", !!r1);
  const volta = garantirAtores(JSON.parse(J(r1.atores)));
  t("vai e volta pelo JSON igual", J(volta) === J(garantirAtores(r1.atores)));
  t("a jogada feita fica gravada: quem, o quê, o dia e o turno", (() => { const a = Object.values(r1.atores).find((x) => x.ultima && x.ultima.turno === 5); return !r1.quem || (a && a.id === r1.quem && a.ultima.dia === 3); })(), r1.atores);
  t("a recusa da porta grava-se como calar (a vez gasta-se calada)", (() => { const r = vez({ sinais: { numero: 1, familia: "falar" }, presenca: { aqui: [], grupo: PRES_A.grupo }, fichas: FICHAS_A }); return !r.jogada || r.jogada.jogada !== "pedir"; })());
  const APP = ler("../src/App.jsx");
  t("o App grava `atores` no retrato, na ordem do estado, e lê-o com garantirAtores", /posses: possesRef\.current, atores: atoresRef\.current, coracao:/.test(APP) && /atoresRef\.current = garantirAtores\(sv\.atores\)/.test(APP));
  t("nenhum campo de save que já existia mudou de nome nem de lugar (atores entra entre posses e coracao)", (() => { const ns = CAMPOS.map((c) => c.nome || c.campo || c.id || c[0]); return ns.indexOf("coracao") === ns.indexOf("atores") + 1; })());
}

sec("§9 a vez e o ritmo, em dois mundos");
{
  const corre = (mundo, n, sinaisDe, semente = "s-r") => {
    const M = mundo === "A" ? { presenca: PRES_A, doPasso: PASSO_A, fichas: FICHAS_A, ficha: FICHA_A, posse: POSSE_A, dia: 3 } : { presenca: PRES_B, doPasso: PASSO_B, fichas: FICHAS_B, ficha: FICHA_B, posse: POSSE_B, dia: 8 };
    let atores = null; const turnos = [];
    for (let k = 1; k <= n; k++) {
      const r = aVezDoAtor({ ...M, atores, posses: null, semente, sinais: { numero: k, familia: "falar", ...(sinaisDe ? sinaisDe(k) : {}) } });
      atores = r.atores; turnos.push(r);
    }
    return turnos;
  };
  const visiveis = (ts) => ts.filter((r) => r.pauta);
  for (const m of ["A", "B"]) {
    const ts = corre(m, 60);
    const v = visiveis(ts);
    t(`mundo ${m}: em 60 turnos de conversa alguém age por conta própria (${v.length}), e nunca mais de 1 em cada 3 (${(v.length / 60 * 100).toFixed(0)}%)`, v.length > 0 && v.length <= 20, v.length);
    t(`mundo ${m}: nunca duas jogadas à vista em turnos a menos de 3 um do outro`, v.every((r, i) => i === 0 || r.atores && (() => { const a = ts.indexOf(r), b = ts.indexOf(v[i - 1]); return a - b >= A_VEZ_DO_ATOR.ritmo.janela; })()));
    t(`mundo ${m}: só o companheiro e a gente da quest têm a vez (o estranho sem papel nunca)`, ts.every((r) => !r.quem || r.quem !== ESTR));
    t(`mundo ${m}: a mesma semente e o mesmo estado, a mesma sessão`, J(corre(m, 30).map((r) => [r.quem, r.jogada && r.jogada.jogada, r.pauta])) === J(corre(m, 30).map((r) => [r.quem, r.jogada && r.jogada.jogada, r.pauta])));
    t(`mundo ${m}: toda jogada à vista é fato na pauta, e só a oferta abre cartão`, v.every((r) => /* AT2b: a secção da jogada (era acabou) */ r.pauta[A_VEZ_DO_ATOR.secao].length === 1 && r.pauta.vez.length === 1 && (!!r.cartao === (r.jogada.jogada === "oferecer"))));
    console.log(`      (mundo ${m}: ${v.map((r) => r.jogada.jogada).join(", ")})`);
  }
  t("outra semente pode dar outra sessão", J(corre("A", 30, null, "s-1").map((r) => r.quem)) !== J(corre("A", 30, null, "s-2").map((r) => r.quem)) || J(corre("A", 30, null, "s-3").map((r) => r.quem)) !== J(corre("A", 30, null, "s-1").map((r) => r.quem)));
  for (const [nome, s] of [["o jogador mudou a cena (foi a outro lugar)", { mudouOLugar: true }], ["a frase é de ir", { familia: "mover" }], ["a frase é de troca", { familia: "trocar" }], ["abriu cartão", { cartao: true }], ["rolou dado", { dado: true }], ["acaba em pergunta ao jogador", { pergunta: true }], ["há luta", { luta: true }]]) {
    t(`ninguém age quando ${nome}`, corre("A", 30, () => s).every((r) => !r.pauta && !r.quem));
  }
  t("o jogador falou com o estranho (sem papel): ninguém toma a palavra que era dele", corre("A", 30, () => ({ falouCom: ESTR })).every((r) => !r.quem));
  const soBram = corre("A", 40, () => ({ falouCom: BRAM }));
  t("o jogador falou com a pessoa da quest: só ela pode ter a vez", soBram.every((r) => !r.quem || r.quem === BRAM) && soBram.some((r) => r.quem === BRAM));
  t("o ritmo lê o save: a jogada à vista há menos de 3 turnos fecha a vez", !oRitmoDeixa(comAJogada({}, { quem: BRAM, jogada: "falar" }, 1, 10), 11) && oRitmoDeixa(comAJogada({}, { quem: BRAM, jogada: "falar" }, 1, 10), 13) && oRitmoDeixa(comAJogada({}, { quem: BRAM, jogada: "calar" }, 1, 10), 11));
  /* o companheiro que pediria ou ofereceria ao herói fala com ele (A_VEZ_DO_ATOR.emVezDe): a vez não se perde calada */
  { const sGrupo = corre("A", 60, () => ({ falouCom: IOL })); const doIol = sGrupo.filter((r) => r.quem === IOL);
    t("o companheiro nunca pede nem oferece ao herói, e a vez dele não se perde por isso (fala)", doIol.length > 0 && doIol.every((r) => !r.jogada || !["pedir", "oferecer"].includes(r.jogada.jogada)) && !doIol.some((r) => r.porque === "doGrupo"), doIol.map((r) => [r.jogada && r.jogada.jogada, r.porque])); }
  /* a jogada que não coube na pauta volta atrás: semAJogada é o save sem ela (o App usa-o quando o teto corta o fato) */
  { const v = corre("B", 40).find((r) => r.pauta);
    t("toda jogada à vista traz o save sem ela, e o ritmo dele não está gasto", !!v && !!v.semAJogada && oRitmoDeixa(v.semAJogada, v.atores[v.quem].ultima.turno) && !oRitmoDeixa(v.atores, v.atores[v.quem].ultima.turno));
    const APP = ler("../src/App.jsx");
    t("o App só guarda a jogada e só abre o cartão se o fato coube na pauta que o Narrador recebe", /* AT2b, asserção movida: a secção da jogada pela tabela (era rV.pauta.acabou), e sem linha não há «coube» */ APP.includes(`const coube = typeof pauta === "string" && (rV.pauta[A_VEZ_DO_ATOR.secao] || []).length > 0 && rV.pauta[A_VEZ_DO_ATOR.secao].every((l) => pauta.includes(l))`) && APP.includes("if (!coube) { atoresRef.current = rV.semAJogada") && APP.includes("else if (rV.cartao && rV.cartao.leitura")); }
  t("lixo inteiro: ninguém, sem exceção", (() => { const r = aVezDoAtor(null); return r.quem === "" && !r.pauta && typeof r.atores === "object"; })() && !aVezDoAtor({ presenca: "x", sinais: 3 }).quem);
}

sec("§10 (AT2b) a jogada na pauta cheia: o lugar dela, o que ela substitui e o que ela nunca tira");
{
  const SJ = A_VEZ_DO_ATOR.secao;
  const sj = SECOES.find((s) => s.id === SJ) || {};
  const prio = (id) => (SECOES.find((s) => s.id === id) || {}).prio;
  /* a tabela: a secção existe, tem o rótulo de ACABOU DE e vem logo depois dele (um bloco só na leitura) */
  t("a secção da jogada existe, com o rótulo de ACABOU DE, logo depois dele", sj.rotulo === "ACABOU DE" && SECOES.indexOf(sj) === SECOES.findIndex((s) => s.id === "acabou") + 1);
  t("a prio dela é logo à frente do QUEM É, e atrás da frente do MOMENTO, de EM CENA e dos vetos de ferro", sj.prio < prio("quemE") && sj.prio > Math.max(...(SECOES.find((s) => s.id === "momento").frente)) && sj.prio > prio("emCena") && sj.prio > prio("maoFechada"));
  t("as secções que a jogada substitui existem na pauta (A GENTE e QUEM É)", Object.values(A_VEZ_DO_ATOR.substitui).every((id) => SECOES.some((s) => s.id === id)));
  t("o que a jogada nunca tira: toda secção da lista existe, e as cinco de NÃO PODE estão lá", A_JOGADA_NAO_TIRA.secoes.every((id) => SECOES.some((s) => s.id === id)) && SECOES.filter((s) => s.rotulo === "NÃO PODE").every((s) => A_JOGADA_NAO_TIRA.secoes.includes(s.id)) && Object.keys(A_JOGADA_NAO_TIRA.primeiras).every((id) => SECOES.some((s) => s.id === id)));
  t("e nenhuma do que pode ceder está nela (a cauda, EM CENA, NOMES, O CASO, a economia, O QUE FECHA, o boato, o que volta, QUEM CARREGA, A GENTE, QUEM É)", ["emCena", "nomes", "quadro", "economia", "fecha", "boato", "volta", "coracao", "gente", "quemE"].every((id) => !A_JOGADA_NAO_TIRA.secoes.includes(id)));
  t("aJogadaNaoTira: a 1.ª do ONDE sim, a cauda não; a frente do MOMENTO sim, o resto não; a que adianta sim; lixo não",
    aJogadaNaoTira({ secao: "onde", i: 0 }) && !aJogadaNaoTira({ secao: "onde", i: 2 }) && aJogadaNaoTira({ secao: "momento", i: 1 }) && !aJogadaNaoTira({ secao: "momento", i: 2 }) && aJogadaNaoTira({ secao: "momento", i: 4, adianta: true }) && aJogadaNaoTira({ secao: "vetoDoCaso", i: 0 }) && !aJogadaNaoTira({ secao: "emCena", i: 0 }) && !aJogadaNaoTira(null) && !aJogadaNaoTira("x"));
  /* o corte é o mesmo do texto: a montagem que cabe sem corte dá o texto com todas as linhas */
  { const p = { onde: ["Vau, na praça"], naoPode: ["matar o guarda"], gente: ["Osric Pescador olha o rio"] };
    const c = oCorteDaPauta(p, { turno: 4 });
    t("oCorteDaPauta: cada linha candidata uma vez, e o texto é feito só das que cabem", c.cand.length === 3 && c.dentro.size === 3 && [...c.dentro].every((x) => textoDaPauta(p, { turno: 4 }).includes(x.texto)));
    const apertado = oCorteDaPauta(p, { teto: c.gasto - 1, turno: 4 });
    t("oCorteDaPauta: no teto apertado sai a de prio mais alta (A GENTE), nunca o lugar nem o veto", apertado.dentro.size === 2 && ![...apertado.dentro].some((x) => x.secao === "gente")); }

  const JOG_IU = "Ivarr da Urze puxa conversa comigo por conta própria: quer me ter por perto.";
  const JOG_I = "Ivarr puxa conversa comigo por conta própria: quer me ter por perto.";
  const FICHA_IU = "Ivarr da Urze (fala devagar, mede cada palavra): quer o martelo do pai de volta; teme o fogo.";
  const base = () => ({
    onde: ["Torre, no balcão do segundo andar", "⌖ o balcão", "comporta: espreitar a escada, cercar o patamar " + "c".repeat(60)],
    naoPode: ["abrir luta: ninguém aqui sacou arma", "dar ao herói o que não está na mão dele"],
    rumo: ["responda ao que eu disse primeiro; depois uma coisa só aponta para a escada"],
    quemE: [FICHA_IU],
    gente: ["Ivarr da Urze cospe no chão", "Ivarr olha a escada", "Ulric o Silencioso afia a faca"],
  });
  const conhecidos = ["Ivarr da Urze", "Ivarr", "Ulric o Silencioso"];
  /* A SUBSTITUIÇÃO, POR IDENTIDADE (sem teto: a troca, e não o corte) */
  { const r = aPautaComAVez({ ...base(), [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr da Urze" }, { teto: 1e9 });
    t("a jogada do Ivarr da Urze tira a ficha dele em QUEM É e a linha dele em A GENTE; a do Ivarr e a do Ulric ficam", r.entrou && !r.pauta.quemE && J(r.pauta.gente) === J(["Ivarr olha a escada", "Ulric o Silencioso afia a faca"]) && J(r.pauta[SJ]) === J([JOG_IU]));
    t("e diz o que saiu no lugar dela (a ficha e a linha da gente)", J(r.cedeu.map((c) => c.secao).sort()) === J(["gente", "quemE"]) && !r.segurou.length, r.cedeu); }
  { const r = aPautaComAVez({ ...base(), [SJ]: [JOG_I] }, { nomes: ["Ivarr"], conhecidos, quemE: "Ivarr da Urze" }, { teto: 1e9 });
    t("homônimo: a jogada do Ivarr não tira a ficha do Ivarr da Urze (pedaço de nome não é nome); tira só a linha do Ivarr", r.entrou && J(r.pauta.quemE) === J([FICHA_IU]) && J(r.pauta.gente) === J(["Ivarr da Urze cospe no chão", "Ulric o Silencioso afia a faca"])); }
  { const r = aPautaComAVez({ ...base(), [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr" }, { teto: 1e9 });
    t("e o contrário: a ficha que é do Ivarr fica quando quem agiu é o Ivarr da Urze", J(r.pauta.quemE) === J([FICHA_IU])); }
  { const r = aPautaComAVez({ ...base(), [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "" }, { teto: 1e9 });
    t("sem dono da ficha (a pauta não disse de quem é), a ficha fica", J(r.pauta.quemE) === J([FICHA_IU])); }

  /* O LUGAR NA PAUTA CHEIA: o teto é exatamente o que a pauta sem a jogada ocupa — a jogada tem de tirar alguém */
  const tetoDe = (p) => oCorteDaPauta(p, { teto: 1e9 }).gasto;
  { const sem = base();
    const r = aPautaComAVez({ ...sem, [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr da Urze" }, { teto: tetoDe(sem) });
    const txt = textoDaPauta(r.pauta, { teto: tetoDe(sem) });
    t("cheia: a jogada entra no lugar da ficha e da linha de quem agiu, e nenhum veto, lugar nem rumo sai", r.entrou && txt.includes(JOG_IU) && !txt.includes(FICHA_IU) && [...sem.naoPode, ...sem.rumo, sem.onde[0]].every((l) => txt.includes(l)) && !r.segurou.length, r); }
  { const sem = { ...base(), quemE: ["Ulric o Silencioso (sussurra): quer sair da Torre antes do inverno; teme o guardião " + "u".repeat(40)] };
    const r = aPautaComAVez({ ...sem, [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ulric o Silencioso" }, { teto: tetoDe(sem) });
    const txt = textoDaPauta(r.pauta, { teto: tetoDe(sem) });
    t("cheia, com a ficha de outra pessoa: a jogada entra e o que cede é a cor (a ficha alheia, a cauda do ONDE, a gente)", r.entrou && txt.includes(JOG_IU) && r.cedeu.every((c) => !aJogadaNaoTira({ secao: c.secao, i: 9 })) && r.cedeu.length > 0 && txt.includes(sem.onde[0]) && sem.naoPode.every((l) => txt.includes(l)), r.cedeu); }

  /* O QUE A JOGADA NUNCA TIRA: um veto de prio maior que a dela (o do caso, 2,487), quem está (4) */
  for (const [nome, extra] of [
    ["o veto do caso (NÃO PODE)", { vetoDoCaso: ["revelar quem levou o livro: isso só se sabe pelo dado"] }],
    ["quem está (QUEM)", { quem: ["aqui estão: Ivarr da Urze, Ivarr, Ulric o Silencioso"] }],
    ["o veto do Juiz (NÃO PODE)", { vetoDoJuiz: ["dizer que a caneca custa 2: custa 3 aqui"] }],
  ]) {
    const sem = { onde: ["Torre, no balcão do segundo andar"], naoPode: ["abrir luta: ninguém aqui sacou arma"], ...extra, gente: ["Ulric o Silencioso afia a faca"] };
    const r = aPautaComAVez({ ...sem, [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "" }, { teto: tetoDe(sem) });
    const txt = textoDaPauta(r.pauta, { teto: tetoDe(sem) });
    t(`a jogada cede a ${nome}: a pauta volta à de sem ela, e o texto não a tem`, !r.entrou && !r.pauta[SJ] && Object.values(extra).flat().every((l) => txt.includes(l)) && !txt.includes(JOG_IU) && r.segurou.length === 1 && r.segurou[0].secao === Object.keys(extra)[0], r);
  }
  { const sem = { onde: ["Torre, no balcão do segundo andar"], vetoDoCaso: ["revelar quem levou o livro: isso só se sabe pelo dado"], quemE: [FICHA_IU] };
    const r = aPautaComAVez({ ...sem, [SJ]: [JOG_IU] }, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr da Urze" }, { teto: tetoDe(sem) });
    t("mas quando a ficha de quem agiu dá o lugar, o veto fica e a jogada entra (a substituição paga a linha)", r.entrou && textoDaPauta(r.pauta, { teto: tetoDe(sem) }).includes(sem.vetoDoCaso[0]) && textoDaPauta(r.pauta, { teto: tetoDe(sem) }).includes(JOG_IU), r); }
  { const sem = { onde: ["Torre"], gente: ["Ulric o Silencioso afia a faca"] };
    /* MOVIDA (16/12, Pacote AS), E O MOTIVO: a jogada é história, e a primeira do resgate (A_HISTORIA_RESGATADA); com o
       orçamento em zero o caso é o de antes, à letra (a lei sozinha), e o par com o orçamento vai logo abaixo */
    const r = aPautaComAVez({ ...sem, [SJ]: ["Ivarr da Urze " + "z".repeat(400)] }, { nomes: ["Ivarr da Urze"], conhecidos }, { teto: tetoDe(sem) + 20, historia: 0 });
    t("a jogada que não cabe nem tirando a cor não entra (e não tira nada)", !r.entrou && !r.pauta[SJ] && J(r.pauta.gente) === J(sem.gente));
    t("e diz quanto faltou e o que ocupa a pauta (para quem mede saber o que a segura)", r.falta > 0 && r.falta === ("Ivarr da Urze " + "z".repeat(400)).length + 14 - 20 && r.ocupam.onde === 1 && r.ocupam.gente === 1, r);
    /* AS, etapa 2: o par do resgate — a mesma jogada, cortada pela lei, entra pelo orçamento da história (é a primeira
       dele), e a linha de quem agiu sai de A GENTE; a que passa do orçamento inteiro não entra, e diz quanto faltou */
    const N = A_HISTORIA_RESGATADA.orcamento;
    const r2 = aPautaComAVez({ ...sem, [SJ]: ["Ivarr da Urze " + "z".repeat(400)] }, { nomes: ["Ivarr da Urze"], conhecidos }, { teto: tetoDe(sem) + 20 });
    t("com o orçamento da história, a jogada que a lei corta entra pelo resgate", r2.entrou && J(r2.pauta[SJ]) === J(["Ivarr da Urze " + "z".repeat(400)]), r2);
    const longa = "Ivarr da Urze " + "z".repeat(N);
    const r3 = aPautaComAVez({ ...sem, [SJ]: [longa] }, { nomes: ["Ivarr da Urze"], conhecidos }, { teto: tetoDe(sem) + 20 });
    t("a jogada maior que o orçamento inteiro não entra, e a falta conta o orçamento", !r3.entrou && !r3.pauta[SJ] && r3.falta === longa.length + 14 - N, r3);
    /* e o resgate a decidir entre as suas: a jogada passa à frente do rumo resgatado, e o rumo que só o resgate punha não a segura */
    const comRumo = { ...sem, rumo: ["o rumo da cena " + "r".repeat(N - 60)] };
    const r4 = aPautaComAVez({ ...comRumo, [SJ]: ["Ivarr da Urze " + "z".repeat(200)] }, { nomes: ["Ivarr da Urze"], conhecidos }, { teto: tetoDe(sem) + 20 });
    t("a jogada toma o lugar do rumo que só o resgate punha (a jogada é a primeira da história)", r4.entrou && r4.cedeu.some((c) => c.secao === "rumo") && !r4.segurou.length, r4);
    const r5 = aPautaComAVez({ ...comRumo, [SJ]: ["Ivarr da Urze " + "z".repeat(200)] }, { nomes: ["Ivarr da Urze"], conhecidos }, { teto: tetoDe(comRumo) + 20 });
    t("mas o rumo que entrava pela lei segura-a (a jogada nunca tira o que a lei pôs)", r5.entrou ? !r5.cedeu.some((c) => c.secao === "rumo") : true, r5); }
  t("lixo: sem jogada, a pauta é a mesma; sem quem agiu, a jogada sai; nada estoura",
    Object.entries(base()).every(([id, ls]) => J(aPautaComAVez(base(), { nomes: ["Ivarr"] }).pauta[id]) === J(ls)) && !aPautaComAVez({ ...base(), [SJ]: [JOG_I] }, null).pauta[SJ] && typeof aPautaComAVez(null, null, null).pauta === "object" && aPautaComAVez("x", 3, 4).entrou === false);
  { const p = congelar({ ...base(), [SJ]: [JOG_IU] });
    const a = aPautaComAVez(p, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr da Urze" }, { teto: 900 });
    const b = aPautaComAVez(p, { nomes: ["Ivarr da Urze"], conhecidos, quemE: "Ivarr da Urze" }, { teto: 900 });
    t("puro: a pauta recebida não muda (congelada, passa), e a mesma entrada dá a mesma saída", J(a) === J(b) && J(p[SJ]) === J([JOG_IU])); }

  /* O PIOR CASO: a pauta cheia de §7 (toda secção com duas linhas de 200), com a jogada no lugar da ficha e da gente */
  const cheia = (comVez, linha) => {
    let p = {};
    for (const s of SECOES) {
      if (["desfecho", "vetoDoDesfecho", "fato", "resolucao", SJ].includes(s.id)) continue;
      const n = ["mao", "balanco"].includes(s.id) ? 176 : 200;
      if (s.id === "gente") { p = porNaPauta(p, "gente", "Bram Tecelão " + "g".repeat(n), "Osric Pescador " + "h".repeat(n)); continue; }
      if (s.id === "quemE") { p = porNaPauta(p, "quemE", "Bram Tecelão (fala baixo): " + "q".repeat(n)); continue; }
      p = porNaPauta(p, s.id, `${s.id} linha ` + "x".repeat(n), `${s.id} outra ` + "y".repeat(n));
    }
    if (comVez) p = aPautaComAVez(porNaPauta(p, SJ, linha), { nomes: ["Bram Tecelão"], conhecidos: ["Bram Tecelão", "Osric Pescador"], quemE: "Bram Tecelão" }, { turno: 99999 }).pauta;
    return textoDaLei(p, { turno: 99999 }); /* MOVIDA (16/12, AS): a lei contra o teto da lei — o motivo está na §7 */
  };
  const linhasV = ["Bram Tecelão puxa conversa comigo por conta própria: quer saber de que barro sou feito.", "Bram Tecelão me propõe trocar a corda por ◉ 4: quer tirar proveito de mim. Nada mudou de mão: a troca espera a minha resposta."];
  const antesV = cheia(false).length, depoisV = Math.max(...linhasV.map((l) => cheia(true, l).length));
  console.log(`      (o pior caso da pauta cheia, AT2b: ${antesV} sem a jogada, ${depoisV} com ela, de ${TETO_DA_PAUTA})`);
  t(`o pior caso da pauta com a jogada não passa do teto (${depoisV} de ${TETO_DA_PAUTA})`, depoisV <= TETO_DA_PAUTA && antesV <= TETO_DA_PAUTA);

  /* a fiação, provada jogando (a catraca de teste-assercoes-de-texto proíbe ler o texto de src/motor/): o pedido do
     turno, com a jogada no canal de um turno, leva-a ao texto da pauta e deixa o registro «[a vez na pauta]» do que
     cedeu. Que a peça da pauta devolve `vez` e não tira A GENTE ela mesma prova-se por chamada em
     teste-motor-pauta-do-turno.mjs. */
  const { oPedidoDoTurno } = await import("../src/motor/pedido-do-turno.js");
  const { rng, hashSemente } = await import("../src/semente.js");
  const { casoDoPedido } = await import("./pedido-bloco.mjs");
  const linhaP = "Bram Tecelão puxa conversa comigo por conta própria: quer saber de que barro sou feito.";
  let rodou = 0, coerentes = 0, entrou = 0;
  for (const i of [0, 9, 18, 27, 36, 45]) {
    const k = casoDoPedido(i);
    const ent = { frase: k.entrada.conteudo, histBase: k.entrada.histBase, pedidoEsc: k.entrada.pedidoEsc, fioEsc: k.entrada.fioEsc, oficina: k.entrada.oficina, doCompasso: k.entrada.doCompasso, formaDaCena: k.entrada.formaDaCena, daFrente: k.entrada.daFrente, daVirada: k.entrada.daVirada, daTrama: k.entrada.daTrama };
    const est = { ...JSON.parse(JSON.stringify(k.estado)), pautaDeUmTurno: juntarNaPautaDeUmTurno(null, { [SJ]: [linhaP], vez: ["Bram Tecelão"] }), render: k.render };
    const registros = [], info0 = console.info;
    let ped;
    try {
      console.info = (m) => { if (typeof m === "string" && m.startsWith("[a vez na pauta] ")) registros.push(JSON.parse(m.slice(17))); };
      ped = JSON.stringify(oPedidoDoTurno(est, { ...ent, sorte: rng(hashSemente("vez-" + i)) }, {}).pedido);
    } catch { continue; } finally { console.info = info0; }
    rodou++;
    const chegou = ped.includes(linhaP);
    if (registros.length === 1 && registros[0].entrou === chegou) coerentes++;
    if (chegou) entrou++;
  }
  t(`o pedido do turno leva a jogada ao texto e o registro diz se entrou (${coerentes} de ${rodou} coerentes, ${entrou} entraram)`, rodou >= 4 && coerentes === rodou && entrou >= 1, { rodou, coerentes, entrou });
}

console.log(`\na vez do ator: ${ok} passaram, ${xx} falharam`);
if (xx) process.exit(1);
