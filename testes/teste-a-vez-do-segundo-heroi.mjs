/* ============================================================
   A VEZ DO SEGUNDO HERÓI (SA-D, 22/12/2026) — a ação com dono

   A frase de quem entrou na sala é DELE: resolvida com a ficha e a bolsa do
   herói dele, aplicada pela mesma posse, dita com o nome dele, e lida pelo
   Narrador na ordem em que chegou. Os casos são inéditos (nenhuma frase de
   sessão), e vêm em pares: o que move e o que não move, o que tem e o que não
   tem, o que vai e o que fica. O solo é provado igual por deepEqual.

   §1 os lados (comQuemAge, osLadosDoSegundo, aFichaDoSegundoHeroi)
   §2 a troca de quem entrou (fato, recusa, cartão, narra)
   §3 um humano não se testa (pedir e tomar do outro herói)
   §4 a mesma última coisa
   §5 o lugar é de dois
   §6 a ordem de chegada (sala.js) e o envio (oConteudoDaSala)
   §7 a pauta: o fato de cada herói, e o solo letra por letra
   §8 o texto (PT-BR, sem nome de mecanismo) e a fiação no App
   ============================================================ */
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { A_VEZ_DO_SEGUNDO_HEROI, comQuemAge, osLadosDoSegundo, aFichaDoSegundoHeroi, aVezDoSegundoHeroi, aFraseFica, aFraseMove, oEnvioDaSala, oConteudoDaSala, oPedidoAoHumano, aLeituraDoPedido, aRespostaDoPedido, oCartaoDoDono, aIdaQueFica } from "../src/a-vez-do-segundo-heroi.js";
import { aPropostaDaFrase } from "../src/motor/a-proposta-da-frase.js";
import { criarSala, sentarNaSala, sentarFicha, porAcao, textoDoTurno, asFalasDoTurno, rotuloDoJogador, FICA_PARADO } from "../src/sala.js";
import { SECOES, oCorteDaPauta, textoDaPauta, textoDaLei, prioDaLinha, AS_LINHAS_QUE_ADIANTAM, O_FATO_DE_CADA_HEROI, TETO_DA_PAUTA, PRIO_DE_FERRO } from "../src/pauta.js";
import { aPortaUnica } from "../src/motor/uma-porta-so.js";
import { posseDe } from "../src/quem-tem-o-que.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const igual = (a, b) => { try { deepStrictEqual(a, b); return true; } catch { return false; } };
const J = (x) => JSON.stringify(x);

/* ---------------- uma mesa que nenhuma sessão jogou ---------------- */
const ISA = () => ({ nome: "Isa Corre-Rio", moedas: 12, inventario: ["Luneta", "Rede"], grupo: [
  { nome: "Otto", deJogador: true, dono: "potto9", moedas: 9, inventario: ["Corda", "Cantil"] },
  { nome: "Brisa", inventario: ["Faca"] },
] });
const BANCA = () => ({ id: "b3", nome: "Mirela", estoque: [{ nome: "Lanterna", preco: 4 }, { nome: "Sela", preco: 40 }] });
const POSSE = (delta) => ({ posses: delta ? { delta } : null, semente: "mesa-sa-d", dia: 2, pessoas: {} });
const retrato = (f) => ({ lugar: { nome: "Largo do Sino", tipo: "" }, pessoas: [{ nome: "Mirela", papel: "mercadora" }, { nome: "Teodoro", papel: "pescador" }, { nome: "Otto", papel: "" }], grupo: f.grupo, bancas: [BANCA()], ausentes: [], conhecidos: [], chao: [], anteriores: {}, casa: [], ficha: f, adversarios: [], tela: ["Otto"], lugares: [] });
const MAPA = { cidades: [{ nome: "Vau Claro", x: 40, y: 40, porte: "vila", bioma: "planicie", pisada: true }, { nome: "Serra Funda", x: 70, y: 20, porte: "aldeia", bioma: "montanha" }], rotas: [{ de: "Vau Claro", para: "Serra Funda", dias: 2, km: 60 }] };
const LUGAR = { cidade: "Vau Claro", jornada: null, mapa: MAPA, sitios: [{ nome: "O Moinho Torto", onde: "dentro", minutos: 6 }] };
const vez = (frase, o = {}) => {
  const ficha = o.ficha || ISA();
  const aPosse = o.aPosse || POSSE(o.delta);
  const fG = aFichaDoSegundoHeroi(ficha, aPosse, "potto9");
  return aVezDoSegundoHeroi({ frase, n: 2, nome: "Otto", dono: "potto9", ficha, retrato: fG ? retrato(fG) : null, aPosse, bancas: [BANCA()], lugar: LUGAR, fraseDoOutro: o.outro || "Olho o largo", emLuta: !!o.emLuta, ...(o.donoDoOutro ? { donoDoOutro: o.donoDoOutro } : {}), porta: { turno: 5, vaiAoCorpo: [], ...(o.confirmado ? { confirmado: o.confirmado } : {}) } });
};
const moedasDoOtto = (ficha, posses) => posseDe("npc|Otto", posses, ficha, {}).moedas;

sec("§1 os lados");
{
  const ts = [{ de: "heroi", para: "npc|Isa Corre-Rio", oQue: { tipo: "moedas", quantos: 2 } }, { de: "npc|Teodoro", para: "heroi", oQue: { tipo: "item", nome: "Rede", quantos: 1 } }];
  const m = comQuemAge(ts, "npc|Otto", "Isa Corre-Rio");
  t("comQuemAge: quem age (heroi) vira o id dele no grupo", m[0].de === "npc|Otto" && m[1].para === "npc|Otto");
  t("comQuemAge: quem abriu vira heroi", m[0].para === "heroi");
  t("comQuemAge: terceiro fica como está", m[1].de === "npc|Teodoro");
  t("comQuemAge: a chave leva o id dele (a mesma frase dos dois no mesmo turno são duas trocas)", comQuemAge([{ de: "heroi", para: "mundo", chave: "troca|5|k|0" }], "npc|Otto", "Isa")[0].chave === "troca|5|k|0|npc|Otto");
  t("comQuemAge não muta a entrada", ts[0].de === "heroi" && ts[0].para === "npc|Isa Corre-Rio");
  t("comQuemAge sem os dois ids devolve as mesmas transações", comQuemAge(ts, "", "Isa") === ts);
  const P = { delta: { "npc|Otto": { moedas: -3 }, "npc|Teodoro": { moedas: 2 } }, dividas: [{ id: "d1", de: "heroi", para: "npc|Otto", oQue: { tipo: "moedas", nome: "moedas", quantos: 2 }, quanto: 2, estado: "aberta", dia: 1 }] };
  const G = osLadosDoSegundo(P, "npc|Otto", "Isa Corre-Rio");
  t("osLadosDoSegundo: o delta dele sai (a bolsa dele está na ficha da frente)", G && !G.delta["npc|Otto"] && G.delta["npc|Teodoro"]);
  t("osLadosDoSegundo: a dívida de quem abriu com ele passa a ser «Isa deve a mim»", G && G.dividas.length === 1 && G.dividas[0].de === "npc|Isa Corre-Rio" && G.dividas[0].para === "heroi", J(G && G.dividas));
  t("osLadosDoSegundo: sem registro, o que veio", osLadosDoSegundo(null, "npc|Otto", "Isa") === null);
  const f = ISA();
  const fG = aFichaDoSegundoHeroi(f, POSSE({ "npc|Otto": { moedas: -4, entrou: [], saiu: [], usos: {} } }), "potto9");
  t("aFichaDoSegundoHeroi: a ficha dele à frente, com a bolsa pela posse (9 − 4 = 5)", fG && fG.nome === "Otto" && fG.moedas === 5, J(fG));
  t("aFichaDoSegundoHeroi: quem abriu desce ao grupo com a marca de outro humano", fG && fG.grupo.some((g) => g.nome === "Isa Corre-Rio" && g.deJogador === true));
  t("aFichaDoSegundoHeroi: o companheiro do sistema continua no grupo, sem marca", fG && fG.grupo.some((g) => g.nome === "Brisa" && !g.deJogador));
  t("aFichaDoSegundoHeroi: sem o herói desse dono, null", aFichaDoSegundoHeroi(f, POSSE(), "outro") === null && aFichaDoSegundoHeroi({ nome: "Só", grupo: [{ nome: "Brisa" }] }, POSSE(), "potto9") === null);
  t("aFichaDoSegundoHeroi não muta a ficha", igual(f, ISA()));
}

sec("§2 a troca de quem entrou");
{
  const r = vez("Dou 4 moedas à Isa");
  t("dar moedas ao outro herói: fato", r.tipo === "fato", r.tipo + " " + J(r.linhas));
  t("…e move os DOIS lados: Isa 12 → 16, Otto 9 → 5", r.aplicado && r.aplicado.ficha.moedas === 16 && moedasDoOtto(r.aplicado.ficha, r.aplicado.posses) === 5, r.aplicado && J(r.aplicado.posses));
  t("…a linha diz o nome dele, e nunca «você»", r.linhas.length === 1 && !/você/i.test(r.linhas[0]) && /Otto|Isa/.test(r.linhas[0]), J(r.linhas));
  t("…o fato vai com o rótulo dele", r.pauta.fato.length === 1 && r.pauta.fato[0].startsWith(rotuloDoJogador(2, "Otto")));
  t("…e o veto da porta também (a 1.ª pessoa é a dele)", r.pauta.naoPode.every((x) => x.startsWith("[JOGADOR 2 — Otto]")));
  const r2 = vez("Dou o cantil para a Isa");
  t("dar uma coisa ao outro herói: sai do grupo dele, entra na mochila dela", r2.tipo === "fato" && r2.aplicado.ficha.inventario.includes("Cantil") && !r2.aplicado.ficha.grupo[0].inventario.includes("Cantil"), J(r2.aplicado && r2.aplicado.ficha));
  const r3 = vez("Dou 25 moedas à Isa");
  t("sem moedas que cheguem: recusa, com o motivo e o quanto ele tem", r3.tipo === "recusa" && /9/.test(r3.linhas[0]) && !r3.aplicado, J(r3.linhas));
  t("…e nada muda (sem ficha nova)", r3.aplicado === null);
  const r4 = vez("Compro a lanterna da Mirela por 4 moedas");
  t("a compra com o preço dito: fato", r4.tipo === "fato", r4.tipo + " " + J(r4.linhas));
  t("…paga da bolsa DELE: Isa continua com 12, Otto 9 → 5", r4.aplicado && r4.aplicado.ficha.moedas === 12 && moedasDoOtto(r4.aplicado.ficha, r4.aplicado.posses) === 5);
  t("…e a lanterna vai para a mochila dele", r4.aplicado && r4.aplicado.ficha.grupo[0].inventario.some((x) => (typeof x === "string" ? x : x.nome) === "Lanterna"));
  t("…e sai do estoque da banca (o mercado da mesa)", r4.aplicado && r4.aplicado.mercado && J(r4.aplicado.mercado.comprados).includes("Lanterna"));
  const r5 = vez("Compro a sela da Mirela por 40 moedas");
  t("a compra que a bolsa dele não paga: recusa (a dela, que pagaria, não entra)", r5.tipo === "recusa" && !r5.aplicado, J(r5.linhas));
  const r6 = vez("Compro a lanterna da Mirela");
  t("a compra sem o preço: o cartão completo, que não se aplica neste turno", r6.tipo === "cartao" && r6.cartao && r6.cartao.porta && r6.cartao.para === "potto9" && !r6.aplicado, J(r6.cartao));
  t("…e a linha honesta nas duas telas, com o NÃO PODE", r6.linhas.length === 1 && /Otto/.test(r6.linhas[0]) && r6.pauta.naoPode.length === 1);
  const r7 = vez("Dou 2 moedas ao Teodoro");
  t("dar a alguém da cena: sai da bolsa dele, e quem abriu não paga", r7.tipo === "fato" && r7.aplicado.ficha.moedas === 12 && moedasDoOtto(r7.aplicado.ficha, r7.aplicado.posses) === 7);
  const r8 = vez("Empresto a corda à Isa");
  t("emprestar ao outro herói: a corda passa, e fica a dívida de volta", r8.tipo === "fato" && r8.aplicado.ficha.inventario.includes("Corda") && (r8.aplicado.posses.dividas || []).some((d) => d.de === "heroi" && d.para === "npc|Otto"), J(r8.aplicado && r8.aplicado.posses));
  t("frase que não é troca: vai ao Narrador com o rótulo, e só", vez("Encosto no muro e conto as nuvens").tipo === "narra");
  t("na luta, a troca não corre (como no solo)", vez("Dou 4 moedas à Isa", { emLuta: true }).tipo === "narra");
  t("frase vazia ou envelope do sistema: narra, sem nada", vez("").tipo === "narra" && vez("[ENVELOPE] x").tipo === "narra");
  t("determinismo: a mesma entrada dá o mesmo resultado", igual(vez("Dou 4 moedas à Isa"), vez("Dou 4 moedas à Isa")));
}

sec("§3 um humano não se testa");
{
  const p = vez("Isa, me passa a luneta?");
  t("pedir ao outro herói não vai ao dado: recusa dita, nada muda", p.tipo === "recusa" && /Isa/.test(p.linhas[0]) && !p.aplicado, p.tipo + " " + J(p.linhas));
  const q = vez("Tomo a rede da Isa");
  t("tomar do outro herói também não", q.tipo === "recusa" && !q.aplicado, q.tipo + " " + J(q.linhas));
  /* o par: o mesmo pedido a quem é do mundo continua no caminho de sempre (o dado), sem a recusa nova */
  const fSolo = { nome: "Isa Corre-Rio", moedas: 12, inventario: [], grupo: [{ nome: "Brisa" }] };
  const rSolo = aPortaUnica("Teodoro, me passa a rede?", { ...retrato(fSolo), pessoas: [{ nome: "Teodoro", papel: "pescador" }] }, { pendente: null, aPosse: POSSE(), turno: 5, vaiAoCorpo: [] });
  t("par: pedir a quem é do mundo não recusa como humano", !(rSolo.veredito && rSolo.veredito.motivo === "humano"), J(rSolo.caminho));
  const rSolo2 = aPortaUnica("Teodoro, me passa a rede?", { ...retrato(fSolo), pessoas: [{ nome: "Teodoro", papel: "pescador" }] }, { pendente: null, aPosse: POSSE(), turno: 5, vaiAoCorpo: [] });
  t("o solo é o mesmo objeto de saída, por deepEqual, a cada leitura", igual(rSolo, rSolo2));
}

sec("§3b o cartão ao dono (SA-E)");
{
  const D = { donoDoOutro: "pisa01" };
  /* a compra: o cartão, o clique, a bolsa dele */
  const c = vez("Compro a lanterna da Mirela", D).cartao;
  const ok = vez("Compro a lanterna da Mirela", { ...D, confirmado: c.porta });
  t("o clique aplica: a mesma frase com o cartão confirmado é fato", ok.tipo === "fato" && !!ok.aplicado, ok.tipo + J(ok.linhas));
  t("…e a moeda sai da bolsa DELE (9 → 5), a de quem abriu fica nos 12", moedasDoOtto(ok.aplicado.ficha, ok.aplicado.posses) === 5 && ok.aplicado.ficha.moedas === 12);
  t("confirmar OUTRO cartão não aplica: volta o cartão com o preço de agora", (() => { const x = vez("Compro a lanterna da Mirela", { ...D, confirmado: { ...c.porta, chave: "outra" } }); return x.tipo === "cartao" && !x.aplicado; })());
  t("o clique com a bolsa vazia não aplica: recusa dita", (() => { const x = vez("Compro a lanterna da Mirela", { ...D, confirmado: c.porta, delta: { "npc|Otto": { moedas: -9 } } }); return !x.aplicado && x.linhas.length > 0; })());
  const p = aPropostaDaFrase({ frase: c.frase, ...c.leitura }, {});
  const antes = J(p);
  const k = oCartaoDoDono(p, c, { dupla: "Isa Corre-Rio" });
  t("o cartão visível: o verbo de sempre, e de quem é a bolsa", k && k.verbo === p.verbo && k.linhas.includes(A_VEZ_DO_SEGUNDO_HEROI.cartao.daBolsa) && !k.recuo, J(k));
  t("…a bolsa que sobra é a dele (9 − 4), e não a de quem abriu", J(k.linhas).includes("5") && !J(k.linhas).includes("8"), J(k.linhas));
  t("…não muta a proposta, cabe em 2 KB e atravessa o fio igual", J(p) === antes && J(k).length < 2048 && igual(JSON.parse(J(k)), k));
  t("sem proposta não há cartão", oCartaoDoDono(null, c, {}) === null && oCartaoDoDono({}, c, {}) === null);
  /* a ida leva os dois */
  const ida = vez("Vou para Serra Funda", { ...D, outro: "Olho o largo" }).cartao;
  const ki = oCartaoDoDono({ verbo: "Partir para Serra Funda", linhas: ["2 dias"], efeitos: ["viagem"], frase: ida.frase }, ida, { dupla: "Isa Corre-Rio" });
  t("a ida diz que o outro vai também", ida.tipo === "lugar" && ki.linhas.some((x) => /Isa vai também/.test(x)) && !ki.linhas.includes(A_VEZ_DO_SEGUNDO_HEROI.cartao.daBolsa), J(ki));
  t("par: a compra não diz que alguém vai junto", !k.linhas.some((x) => /vai também/.test(x)));
  t("o «fico» do outro continua a cancelar, sem cartão", (() => { const x = vez("Vou para Serra Funda", { ...D, outro: "Fico aqui esperando" }); return x.tipo === "recusa" && !x.cartao; })());
  t("a ida que fica é a mesma recusa, venha da porta ou do cartão", igual(vez("Vou para Serra Funda", { ...D, outro: "Fico aqui esperando" }), aIdaQueFica(rotuloDoJogador(2, "Otto"), "Isa Corre-Rio")));
  /* o pedido ao herói do outro humano */
  for (const [frase, dar] of [["Isa, me passa a luneta?", "Dou luneta a Otto"], ["Tomo a rede da Isa", "Dou rede a Otto"], ["Isa, me dá 5 moedas", "Dou 5 moedas a Otto"], ["Isa, me empresta a rede?", "Empresto rede a Otto"]]) {
    const v = vez(frase, D);
    t("«" + frase + "» é o cartão de quem tem a coisa", v.tipo === "cartao" && v.cartao.tipo === "pedido" && v.cartao.para === "pisa01" && v.cartao.de === "potto9" && v.cartao.dar === dar && !v.aplicado, J(v));
    const f = ISA();
    const ctx = (x) => ({ pendente: null, aPosse: POSSE(), turno: 5, vaiAoCorpo: [], ...(x ? { confirmado: x } : {}) });
    let r = aPortaUnica(v.cartao.dar, { ...retrato(f), pessoas: [] }, ctx());
    if (r.caminho === "cartao") r = aPortaUnica(v.cartao.dar, { ...retrato(f), pessoas: [] }, ctx(r.cartao));
    t("…e a frase do dono aplica-se pela porta dele, sem dado", r.caminho === "aplicado" && r.transacoes.length > 0 && r.transacoes.every((x) => x.de === "heroi" || x.para === "npc|Otto"), r.caminho + J(r.transacoes));
  }
  const v = vez("Isa, me passa a luneta?", D).cartao;
  const kp = oCartaoDoDono(aPropostaDaFrase(aLeituraDoPedido(v, 12), {}), v, { dupla: "Otto" });
  t("o cartão do pedido: quem pede, o que sai, e «Não dar»", kp && /Otto escreveu/.test(kp.linhas[0]) && /luneta/i.test(kp.verbo) && kp.recuo === "Não dar" && kp.doPedido === true, J(kp));
  const vm = vez("Isa, me dá 5 moedas", D).cartao;
  t("o pedido de moedas mostra como fica a bolsa do dono", J(aPropostaDaFrase(aLeituraDoPedido(vm, 12), {}).linhas).includes("7"));
  t("moedas sem quantia: não há o que clicar, fica a recusa dita", (() => { const x = vez("Isa, me dá umas moedas", D); return x.tipo === "recusa" && !x.cartao && x.linhas.length === 1; })());
  t("sem o aparelho do outro, é a recusa de antes, igual em tudo", vez("Isa, me passa a luneta?").tipo === "recusa" && vez("Isa, me passa a luneta?").cartao === null);
  t("e as linhas da recusa não mudaram com ele", igual(vez("Isa, me passa a luneta?").linhas, vez("Isa, me passa a luneta?", D).linhas));
  /* o outro sentido: quem abriu pede ao de quem entrou */
  const fI = ISA();
  const rI = aPortaUnica("Otto, me passa o cantil?", { ...retrato(fI), pessoas: [] }, { pendente: null, aPosse: POSSE(), turno: 5, vaiAoCorpo: [] });
  const cI = oPedidoAoHumano(rI, { para: "potto9", de: "pisa01", n: 1, nome: fI.nome, frase: "Otto, me passa o cantil?" });
  t("quem abriu pede: o cartão é de quem entrou", cI && cI.para === "potto9" && cI.dar === "Dou cantil a Isa", J(cI));
  const deu = vez(cI.dar);
  t("…e o «sim» dele move o cantil do grupo para a mochila de quem abriu", deu.tipo === "fato" && deu.aplicado.ficha.inventario.includes("Cantil"));
  const rSolo = aPortaUnica("Teodoro, me passa a rede?", { ...retrato({ nome: "Isa", moedas: 1, inventario: [], grupo: [] }), pessoas: [{ nome: "Teodoro" }] }, { pendente: null, aPosse: POSSE(), turno: 5, vaiAoCorpo: [] });
  t("par: pedir a quem é do mundo nunca vira cartão de ninguém", oPedidoAoHumano(rSolo, { para: "x", nome: "Isa" }) === null && oPedidoAoHumano(null, { para: "x", nome: "Isa" }) === null);
  const sim = aRespostaDoPedido(true, "Isa Corre-Rio", "me passa?"), nao = aRespostaDoPedido(false, "Isa Corre-Rio", "me passa?");
  t("a resposta: dar cala a recusa; não dar diz-se, e o fato leva-a", sim.linha === "" && /me deu/.test(sim.fato) && /Isa não deu/.test(nao.linha) && /nada mudou/.test(nao.fato));
}

sec("§4 a mesma última coisa");
{
  /* a de quem entrou resolve primeiro: a última lanterna é dele; a de quem abriu, no mesmo turno, recusa */
  const r = vez("Compro a lanterna da Mirela por 4 moedas");
  const fichaDepois = r.aplicado.ficha;
  const posseDepois = { ...POSSE(), posses: r.aplicado.posses, mercado: r.aplicado.mercado };
  const banca1 = { ...BANCA(), estoque: [{ nome: "Lanterna", preco: 4 }] };
  const rIsa = aPortaUnica("Compro a lanterna da Mirela por 4 moedas", { ...retrato(fichaDepois), bancas: [banca1] }, { pendente: null, aPosse: { ...posseDepois, bancas: [banca1] }, turno: 5, vaiAoCorpo: [] });
  t("quem entrou levou a última: a de quem abriu sai recusada, dita", rIsa.caminho === "nao" && rIsa.veredito && !!rIsa.veredito.linha, rIsa.caminho + " " + J(rIsa.veredito && rIsa.veredito.linha));
  t("…e a bolsa dela não foi tocada", fichaDepois.moedas === 12);
}

sec("§5 o lugar é de dois");
{
  t("a leitura: «fico» é esperar, sem mover", aFraseFica("Fico no cais esperando a maré") && aFraseFica("Eu fico aqui"));
  t("par: «fico de olho» é olhar, e não segura ninguém", !aFraseFica("Fico de olho na porta dos fundos"));
  t("par: «sigo a Isa» move, e não fica", !aFraseFica("Sigo a Isa pela ladeira"));
  t("a ida que leva a mesa: partir para outra cidade", aFraseMove("Partimos para Serra Funda", LUGAR));
  t("par: olhar não é ida", !aFraseMove("Olho as nuvens sobre a serra", LUGAR));
  const a = vez("Fico aqui esperando", { outro: "Vou para Serra Funda" });
  t("quem abriu vai e ele fica: a ida não acontece (fica), e a tela diz por quê", a.fica === true && /Otto/.test(a.linhas[0]) && a.pauta.naoPode.length === 1, J(a));
  const b = vez("Vou para Serra Funda", { outro: "Fico aqui esperando" });
  t("ele vai e quem abriu fica: a ida dele é recusada, com o nome de quem fica", b.tipo === "recusa" && /Isa/.test(b.linhas[0]) && !b.fica, J(b));
  const c = vez("Vou para Serra Funda", { outro: "Olho o largo" });
  t("ele vai e o outro não fica: a ida pede confirmação (o cartão), e não parte daqui", c.tipo === "cartao" && c.cartao && c.cartao.tipo === "lugar" && !c.aplicado);
  const d = vez("Sigo a Isa pela ladeira", { outro: "Vou para Serra Funda" });
  t("par: quem segue não segura a ida", !d.fica);
  t("na luta, ninguém segura ida nenhuma", !vez("Fico aqui esperando", { outro: "Vou para Serra Funda", emLuta: true }).fica);
}

sec("§6 a ordem de chegada e o envio");
{
  let s = sentarNaSala(criarSala({ anfitriao: "pisa01" }), { id: "potto9" }).sala;
  s = sentarFicha(s, "pisa01", { nome: "Isa" });
  s = sentarFicha(s, "potto9", { nome: "Otto" });
  const doisPrimeiro = porAcao(porAcao(s, "potto9", "Seguro a corda"), "pisa01", "Desço o poço");
  const umPrimeiro = porAcao(porAcao(s, "pisa01", "Desço o poço"), "potto9", "Seguro a corda");
  t("quem escreveu primeiro é lido primeiro (o jogador 2 antes)", textoDoTurno(doisPrimeiro) === "[JOGADOR 2 — Otto] Seguro a corda\n[JOGADOR 1 — Isa] Desço o poço", textoDoTurno(doisPrimeiro));
  t("par: e o jogador 1 antes quando ele chegou antes (o texto de sempre)", textoDoTurno(umPrimeiro) === "[JOGADOR 1 — Isa] Desço o poço\n[JOGADOR 2 — Otto] Seguro a corda");
  const falas = asFalasDoTurno(doisPrimeiro);
  t("asFalasDoTurno: a cadeira de cada um e o rótulo", falas.length === 2 && falas[0].n === 2 && falas[1].n === 1 && falas[0].rotulo === "[JOGADOR 2 — Otto]");
  t("o rótulo é o que a pauta reconhece como fato de um herói", O_FATO_DE_CADA_HEROI.marca.test(rotuloDoJogador(2, "Otto")) && !O_FATO_DE_CADA_HEROI.marca.test("Dei ◉ 3 a Otto"));
  const env = oEnvioDaSala(falas, "Desço o poço", 1000);
  const c1 = oConteudoDaSala("Desço o poço\n(nota do turno)", env, 2000);
  t("o envio: a frase de quem abriu dá lugar às duas, na ordem de chegada", c1 === "[JOGADOR 2 — Otto] Seguro a corda\n[JOGADOR 1 — Isa] Desço o poço\n(nota do turno)", c1);
  const c2 = oConteudoDaSala("[ENVELOPE] outra coisa", env, 2000);
  t("o envio sem a frase de quem abriu: a do outro vai antes, e nada se perde", c2 === "[JOGADOR 2 — Otto] Seguro a corda\n[ENVELOPE] outra coisa", c2);
  t("o envio vencido não entra", oConteudoDaSala("Desço o poço", env, 1000 + A_VEZ_DO_SEGUNDO_HEROI.validadeMs + 1) === "Desço o poço");
  t("sem envio (o solo), o conteúdo é o mesmo objeto", oConteudoDaSala("Desço o poço", null, 5) === "Desço o poço");
  const obj = { a: 1 };
  t("conteúdo que não é texto passa como veio", oConteudoDaSala(obj, env, 2000) === obj);
  t("uma fala só não faz envio", oEnvioDaSala([falas[1]], "Desço o poço", 1) === null);
  const parado = { ...s, lugares: s.lugares.map((l) => (l && l.id === "potto9" ? { ...l, dispensado: { turno: s.turno.numero, ateVoltar: false } } : l)) };
  const fp = asFalasDoTurno(porAcao(parado, "pisa01", "Desço o poço"));
  t("quem ficou parado vai no fim, com a frase de quem não escreveu", fp.length === 2 && fp[1].parado && fp[1].texto === FICA_PARADO, J(fp));
}

sec("§7 a pauta");
{
  /* o solo, letra por letra: sem linha rotulada, a prio de cada linha é a de sempre (prioDaLinha, ou a linha que adianta) */
  const regua = (p) => {
    const c = oCorteDaPauta(p, { turno: 7 });
    const adiantou = new Map();
    return c.cand.every((x) => {
      const s = SECOES.find((y) => y.id === x.secao);
      const a = AS_LINHAS_QUE_ADIANTAM.find((z) => s.id === z.secao && (adiantou.get(z) || 0) < z.linhas && x.texto.startsWith(z.inicio)) || null;
      if (a) adiantou.set(a, (adiantou.get(a) || 0) + 1);
      return x.prio === (a ? a.prio : prioDaLinha(s, x.i));
    });
  };
  const solo = { fato: ["Dei ◉ 3 a Teodoro.", "Também paguei a corda."], onde: ["Largo do Sino", "o sino toca"], naoPode: ["inventar moeda"], gente: ["Teodoro, pescador"] };
  t("solo: cada linha corta na prio de sempre", regua(solo));
  t("solo: duas linhas de fato sem rótulo — só a primeira é de ferro, como antes", (() => { const c = oCorteDaPauta(solo, { turno: 7 }); const f = c.cand.filter((x) => x.secao === "fato"); return f[0].prio === PRIO_DE_FERRO && f[1].prio > 2; })());
  const longa = { ...solo, onde: ["Largo do Sino " + "pedra ".repeat(60)], momento: ["x ".repeat(300)], gente: ["y ".repeat(300)] };
  t("solo: o texto da lei não passa do teto", textoDaLei(longa, { turno: 7 }).length <= TETO_DA_PAUTA + 400 && oCorteDaPauta(longa, { turno: 7 }).gasto <= TETO_DA_PAUTA);
  const sala = { fato: ["[JOGADOR 2 — Otto] Dei ◉ 4 a Isa.", "Comprei a lanterna."], onde: ["Largo do Sino " + "pedra ".repeat(80)], naoPode: ["z ".repeat(200)], gente: ["y ".repeat(300)] };
  const cs = oCorteDaPauta(sala, { turno: 7 });
  const fs2 = cs.cand.filter((x) => x.secao === "fato");
  t("sala: o fato de cada herói é de ferro (o dele e o de quem abriu)", fs2.every((x) => x.prio < 1) && fs2.every((x) => x.dentro), J(fs2.map((x) => x.prio)));
  t("sala: dentro do mesmo teto", cs.gasto <= TETO_DA_PAUTA);
  t("sala: o texto leva os dois fatos", textoDaPauta(sala, { turno: 7 }).includes("[JOGADOR 2 — Otto]") && textoDaPauta(sala, { turno: 7 }).includes("Comprei a lanterna"));
  const sala2 = { fato: ["[JOGADOR 2 — Otto] a.", "[JOGADOR 2 — Otto] b."] };
  t("sala: a segunda linha do MESMO herói não é de ferro", (() => { const f = oCorteDaPauta(sala2).cand.filter((x) => x.secao === "fato"); return f[0].prio < 1 && f[1].prio > 2; })());
}

sec("§8 o texto e a fiação");
{
  const textos = [...Object.values(A_VEZ_DO_SEGUNDO_HEROI.tela), ...Object.values(A_VEZ_DO_SEGUNDO_HEROI.fato), ...Object.values(A_VEZ_DO_SEGUNDO_HEROI.naoPode)];
  t("PT-BR: nenhum «tu»", textos.every((x) => !/(?<![\p{L}])(tu|teu|tua)(?![\p{L}])/iu.test(x)));
  t("o sistema não fala de si: nem cartão, nem porta, nem pauta, nem sistema", Object.values(A_VEZ_DO_SEGUNDO_HEROI.tela).every((x) => !/cart[ãa]o|porta|pauta|sistema|rótulo|lente/i.test(x)));
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const enviar = APP.slice(APP.indexOf("const enviar = useCallback("), APP.indexOf("const soltarAVez = tomarAVez();"));
  t("enviar: a ref de um uso é lida e limpa, só com sala e em quem abriu", /salaEnvioRef\.current = null; if \(se && salaRef\.current && souAnfitriaoRef\.current\)/.test(enviar));
  t("enviar: a guarda do convidado continua a primeira linha", enviar.indexOf("portaDoConvidadoRef.current(conteudo)") < enviar.indexOf("salaEnvioRef"));
  /* SA-E (24/12): a janela cresceu de 900 para 1300 — antes da vez entra a linha do cartão que segura o turno */
  const disp = APP.slice(APP.indexOf("const dispararTurnoDaSala = (m) =>"), APP.indexOf("const dispararTurnoDaSala = (m) =>") + 1300);
  t("dispararTurnoDaSala: a vez de quem entrou antes, e a frase de quem abriu sozinha", /aVezDaSalaAgora\(s\)/.test(disp) && /if \(vez && vez\.frase\) texto = vez\.frase;/.test(disp) && /agirInterno\(texto\)/.test(disp));
  t("retratoDoOuvido aceita a ficha (opcional)", /const retratoDoOuvido = \(fichaDada\) =>/.test(APP));
  const agir = APP.slice(APP.indexOf("const agirInterno = (texto) =>"), APP.indexOf("const agirInterno = (texto) =>") + 4000);
  t("agirInterno não lê nada da sala nova", !/salaEnvioRef|aVezDoSegundoHeroi/.test(agir));
}

console.log(`\n${bons} ok, ${maus} falhas`);
if (maus) process.exit(1);
