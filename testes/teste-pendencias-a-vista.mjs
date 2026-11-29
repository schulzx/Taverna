/* PENDÊNCIAS À VISTA (29/11/2026, Lote C2a da 18.ª sessão) — src/pendencias-a-vista.js

   A classe: o que está aberto no registro de posse (as dívidas, as tomadas,
   `posses.reacoes`) não tinha leitura para quem joga — cada órgão dizia a sua
   linha no turno em que nascia e depois calava. «O veredito antes do clique»:
   o que vai custar ao herói aparece ANTES, com o preço de cada saída.
   Esta suíte prova a CLASSE com casos escritos para ela (nomes de prova,
   nenhuma frase da sessão), cada peça com o par que não pode trazer a linha:
   §1  sem nada aberto, nada aparece; lixo dá o vazio;
   §2  as dívidas nos dois sentidos; a quitada some;
   §3  a vítima que espera o que lhe tomaram de volta: o que exige, a
       paciência (degraus da mão do turno, nunca «turnos»), o preço de
       devolver e de deixar passar (com e sem cidade); o prazo no limite;
   §4  a cobrança do silêncio: o preço, pagar e recusar; a dívida do silêncio
       não se repete como dívida comum; paga, some;
   §5  a denúncia: o «procurado» de crime.js e a verdade de que devolver já
       não desfaz; devolvida, a linha diz que a denúncia segue; vencido o
       procurado, some;
   §6  a falta dada, o silêncio de quem viu, quem viu e ainda não está em
       cena (sem exigência nem paciência); quem não viu, no mesmo dia, nada;
   §7  a linha do evento leva as saídas da mesma pendência (uma vez por chave);
   §8  o que mudou desde a última vez: a paciência que desce um degrau vira
       linha; o mesmo degrau, não; a primeira leitura não repete tudo;
   §9  o sistema não fala de si; determinismo; imutabilidade;
   §10 de onde saiu o furto e de quem é a coisa da banca, pela forma;
   §11 a fiação no App, atrás da chave do Mestre vivo e no calou. */
import { readFileSync } from "node:fs";
import { PENDENCIAS_A_VISTA, asPendencias, comAsSaidas, asNovidadesAVista, comoDitas } from "../src/pendencias-a-vista.js";
import { A_REACAO_DA_VITIMA, asReacoesDoTurno, asLinhasDaReacao } from "../src/a-reacao-da-vitima.js";
import { A_MAO_DO_TURNO } from "../src/a-mao-do-turno.js";
import { aplicarTransacao, garantirPosses, posseInicial } from "../src/quem-tem-o-que.js";
import { registrarCrime } from "../src/crime.js";
import { O_VEREDITO_DA_TROCA, oVereditoDaTroca } from "../src/o-veredito-da-troca.js";
import { oVereditoDoFurto } from "../src/os-caminhos-da-posse.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };

const PV = PENDENCIAS_A_VISTA;
const R = A_REACAO_DA_VITIMA;
const SEMENTE = "A prova da pendência|Fantasia";
const VITIMA = "npc|Odila";
const NOME = "Odila";
const OUTRO = "npc|Teo";
const heroi = () => ({ nome: "Corin Vale", classe: "Ladino", moedas: 40, inventario: ["Corda curta"], equipamento: [], equipados: {}, suprimentos: {}, grupo: [] });
const ctxP = { semente: SEMENTE, dia: 4, pessoas: { [VITIMA]: { nome: NOME, papel: "tecelã" }, [OUTRO]: { nome: "Teo", papel: "barqueiro" } } };
const moedas = (n) => ({ tipo: "moedas", nome: "moedas", quantos: n });
const rica = () => garantirPosses({ v: 1, delta: { [VITIMA]: { moedas: 100 - posseInicial(VITIMA, ctxP).moedas, entrou: [], saiu: [] } }, dividas: [], aplicadas: [] });
const tomar = (viu, n = 10, chave = "p1") => {
  const s = aplicarTransacao(rica(), heroi(), { de: VITIMA, para: "heroi", oQue: moedas(n), contra: null, consentimento: "tomado", origem: "o furto", chave }, { ...ctxP, dado: viu ? { passou: true } : { passou: true, escondido: true } });
  if (!s.ok) throw new Error("a tomada de prova não aplicou: " + s.motivo);
  return s;
};
const emCena = (indole) => [{ id: VITIMA, nome: NOME, indole }];
const reagir = (posses, pessoas, extra = {}) => asReacoesDoTurno({ posses, pessoas, semente: SEMENTE, dia: 4, turno: 10, ...extra });
const sementeCom = (tipo, pessoas, posses) => { for (let i = 0; i < 600; i++) { const s = `${SEMENTE}#${i}`; const r = reagir(posses, pessoas, { semente: s }); if (r.eventos[0] && r.eventos[0].tipo === tipo) return s; } return null; };
const BRAVA = { tracos: ["corajoso", "teimoso"], medo: "" };
const GULOSA = { tracos: ["ganancioso"], medo: "" };
const ctxV = (extra = {}) => ({ dia: 4, turno: 10, nomes: {}, lei: null, cidade: "", ...extra });
const devolver = (s, n, chave = "dv1") => aplicarTransacao(s.posses, s.ficha, { de: "heroi", para: VITIMA, oQue: moedas(n), contra: null, consentimento: "devido", origem: "prova", chave }, ctxP);
const todos = [];
const guarda = (ps) => { for (const p of ps) todos.push(p.texto); return ps; };

sec("1. SEM NADA ABERTO, NADA APARECE");
{
  t("sem registro: nenhuma linha", asPendencias(null, ctxV()).length === 0 && asPendencias(undefined, null).length === 0);
  t("lixo dá o vazio", asPendencias("x", 3).length === 0 && asPendencias([], {}).length === 0 && asPendencias({ dividas: "x" }, ctxV()).length === 0);
  const esc = tomar(false);
  t("o que se tomou às escondidas, no mesmo dia: ninguém sabe, nada aparece", asPendencias(esc.posses, ctxV()).length === 0, J(asPendencias(esc.posses, ctxV())));
}

sec("2. AS DÍVIDAS NOS DOIS SENTIDOS");
{
  const c = { ...ctxP, aceito: true };
  const e = aplicarTransacao(rica(), heroi(), { de: "heroi", para: OUTRO, oQue: moedas(5), contra: null, consentimento: "emprestado", origem: "prova", chave: "e1", prazo: 7 }, c);
  const l = aplicarTransacao(e.posses, e.ficha, { de: VITIMA, para: "heroi", oQue: moedas(8), contra: null, consentimento: "emprestado", origem: "prova", chave: "e2", prazo: 7 }, c);
  t("as transações de prova aplicaram", e.ok && l.ok, J([e.motivo, l.motivo]));
  const ps = guarda(asPendencias(l.posses, ctxV({ nomes: { [OUTRO]: "Teo", [VITIMA]: NOME } })));
  t("o que o herói deve e o que lhe devem, as duas", ps.some((p) => /^Você deve ◉ 8 a Odila/.test(p.texto)) && ps.some((p) => /^Teo lhe deve ◉ 5/.test(p.texto)), J(ps.map((p) => p.texto)));
  const vencida = asPendencias(l.posses, ctxV({ dia: 40, nomes: { [OUTRO]: "Teo", [VITIMA]: NOME } }));
  t("a dívida vencida é urgente (a linha vermelha da bolsa)", vencida.every((p) => p.urgente) && vencida.length === 2, J(vencida));
  const pg = aplicarTransacao(l.posses, l.ficha, { de: "heroi", para: VITIMA, oQue: moedas(8), contra: null, consentimento: "devido", origem: "prova", chave: "e3" }, c);
  const depois = asPendencias(pg.posses, ctxV({ nomes: { [OUTRO]: "Teo", [VITIMA]: NOME } }));
  t("a quitada some (e a outra fica)", pg.ok && !depois.some((p) => /Odila/.test(p.texto)) && depois.some((p) => /Teo lhe deve/.test(p.texto)), J(depois.map((p) => p.texto)));
}

sec("3. QUEM VIU E QUER DE VOLTA: A EXIGÊNCIA, A PACIÊNCIA, O PREÇO DE CADA SAÍDA");
{
  const viu = tomar(true, 10);
  const sB = sementeCom("confrontar", emCena(BRAVA), viu.posses);
  t("há semente em que a vítima corajosa vai tirar satisfação", !!sB);
  const r = reagir(viu.posses, emCena(BRAVA), { semente: sB });
  const k = r.eventos[0].chave;
  const ate = r.reacoes.porChave[k].ate;
  const p0 = guarda(asPendencias(r.posses, ctxV({ cidade: "Vau Escuro" })));
  const p = p0.find((x) => x.chave === k);
  t("a linha diz quem, o que exige e quanto", !!p && /^Odila viu você tomar ◉ 10 e quer de volta\./.test(p.texto), p && p.texto);
  t("a paciência sai dos degraus da mão do turno (na ficção)", p && p.texto.includes(PV.paciencia[2].o) && PV.paciencia.every((d, i) => d.ate === A_MAO_DO_TURNO.paciencia[i].ate), p && p.texto);
  t("o preço de devolver, antes", p && p.texto.includes("Devolver ◉ 10 a Odila: o assunto morre aí."), p && p.texto);
  t("o preço de deixar passar, com a cidade de agora (a linha `seNao` da tabela registra crime)", p && p.texto.includes("Deixar passar: Odila vai à guarda de Vau Escuro, e você passa a ser procurado lá."), p && p.texto);
  const semLei = asPendencias(r.posses, ctxV()).find((x) => x.chave === k);
  t("na estrada, sem lei: deixar passar é a boca dela, sem «procurado»", semLei && semLei.texto.includes("Deixar passar: Odila conta a quem quiser ouvir.") && !/procurado/.test(semLei.texto), semLei && semLei.texto);
  t("com tempo, não é urgente", p && !p.urgente);
  /* o prazo no limite (o turno em que a reação ainda espera é o próprio `ate`) */
  const no = (turno) => asPendencias(r.posses, ctxV({ turno })).find((x) => x.chave === k);
  const longe = no(ate - PV.urgente - 1), curta = no(ate - PV.urgente), agora = no(ate);
  t("faltando mais que o degrau curto: «ainda há tempo», não urgente", longe && /Ainda há tempo, mas pouco/.test(longe.texto) && !longe.urgente, longe && longe.texto);
  t("no degrau curto: «a paciência está curta», urgente", curta && /A paciência está curta/.test(curta.texto) && curta.urgente, curta && curta.texto);
  t("no próprio limite: «a paciência acabou: é agora», urgente", agora && /A paciência acabou: é agora/.test(agora.texto) && agora.urgente, agora && agora.texto);
  t("o urgente sobe para o topo da bolsa", (() => { const e2 = aplicarTransacao(r.posses, viu.ficha, { de: OUTRO, para: "heroi", oQue: moedas(3), contra: null, consentimento: "emprestado", origem: "prova", chave: "u1", prazo: 9 }, { ...ctxP, aceito: true }); const ps = asPendencias(e2.posses, ctxV({ turno: ate })); return e2.ok && ps[0].chave === k && ps.length === 2; })());
  /* devolvida: o assunto morre aí, e a linha some */
  const dv = devolver({ posses: r.posses, ficha: viu.ficha }, 10);
  t("devolvida, a exigência some da bolsa", dv.ok && !asPendencias(dv.posses, ctxV()).some((x) => x.chave === k), J(asPendencias(dv.posses, ctxV())));
}

sec("4. A COBRANÇA DO SILÊNCIO: O PREÇO, PAGAR, RECUSAR");
{
  const viu = tomar(true, 12);
  const sG = sementeCom("cobrar", emCena(GULOSA), viu.posses);
  t("há semente em que a gulosa cobra", !!sG);
  const r = reagir(viu.posses, emCena(GULOSA), { semente: sG });
  const e = r.eventos[0];
  const ps = guarda(asPendencias(r.posses, ctxV({ cidade: "Vau Escuro" })));
  const p = ps.find((x) => x.chave === e.chave);
  t("a linha diz o preço do silêncio", p && p.texto.includes(`quer ◉ ${e.preco} para guardar segredo`), p && p.texto);
  t("o preço de pagar e o de recusar, antes", p && p.texto.includes(`Pagar ◉ ${e.preco} a Odila: o segredo fica guardado.`) && p.texto.includes("Recusar: Odila vai à guarda de Vau Escuro"), p && p.texto);
  t("a dívida do silêncio não aparece de novo como dívida comum", !ps.some((x) => /^Você deve/.test(x.texto)), J(ps.map((x) => x.texto)));
  const pg = aplicarTransacao(r.posses, viu.ficha, { de: "heroi", para: VITIMA, oQue: moedas(e.preco), contra: null, consentimento: "devido", origem: "prova", chave: "pg1" }, ctxP);
  t("paga, a cobrança some (antes mesmo de a vítima dizer que guarda o segredo)", pg.ok && !asPendencias(pg.posses, ctxV()).some((x) => x.chave === e.chave), J(asPendencias(pg.posses, ctxV())));
}

sec("5. A DENÚNCIA: O PROCURADO, E DEVOLVER JÁ NÃO DESFAZ");
{
  const viu = tomar(true, 10);
  const sB = sementeCom("confrontar", emCena(BRAVA), viu.posses);
  const r = reagir(viu.posses, emCena(BRAVA), { semente: sB });
  const k = r.eventos[0].chave;
  const ate = r.reacoes.porChave[k].ate;
  const venceu = asReacoesDoTurno({ posses: r.posses, pessoas: [], semente: sB, dia: 4, turno: ate + 1 });
  t("o prazo passou: a linha `seNao` da tabela (denunciar), mesmo fora de cena", venceu.eventos.some((x) => x.tipo === "denunciar"), J(venceu.eventos));
  const lei = registrarCrime(null, { conhecido: true, cidade: { nome: "Vau Escuro", dias: 7, recompensa: 22 } }, { vitima: NOME, gravidade: "roubar" }, 4);
  const p = guarda(asPendencias(venceu.posses, ctxV({ lei, turno: ate + 1 }))).find((x) => x.chave === k);
  t("a linha diz que ela contou, e o procurado que a lei guarda", p && /^Odila contou o que você lhe tomou \(◉ 10\)\./.test(p.texto) && p.texto.includes("Você é procurado em Vau Escuro até o dia 11 (◉ 22 pela sua cabeça)."), p && p.texto);
  t("e a verdade ANTES de devolver: devolver agora não desfaz a denúncia", p && p.texto.endsWith("Devolver ◉ 10 agora fecha a conta com Odila, mas a denúncia fica.") && p.urgente, p && p.texto);
  const semLei = asPendencias(venceu.posses, ctxV({ turno: ate + 1 })).find((x) => x.chave === k);
  t("sem lei registrada (fora de cidade): a denúncia sem procurado, e o não desfaz fica", semLei && !/procurado/.test(semLei.texto) && /mas a denúncia fica/.test(semLei.texto) && !semLei.urgente, semLei && semLei.texto);
  const dv = devolver({ posses: venceu.posses, ficha: viu.ficha }, 10, "dv2");
  const pd = guarda(asPendencias(dv.posses, ctxV({ lei }))).find((x) => x.chave === k);
  t("devolvida depois da denúncia: a dívida fecha, e a linha diz que a denúncia segue", dv.ok && pd && /tem ◉ 10 de volta, mas o que contou fica contado/.test(pd.texto) && /procurado em Vau Escuro/.test(pd.texto), pd && pd.texto);
  t("vencido o procurado (crime.js: até o dia), a linha some", !asPendencias(dv.posses, ctxV({ lei, dia: 12 })).some((x) => x.chave === k));
  t("devolvida e sem procurado: nada", !asPendencias(dv.posses, ctxV()).some((x) => x.chave === k));
  t("o procurado de OUTRA vítima não entra na linha desta", (() => { const outra = registrarCrime(null, { conhecido: true, cidade: { nome: "Vau Escuro", dias: 7, recompensa: 22 } }, { vitima: "Teo", gravidade: "roubar" }, 4); const x = asPendencias(venceu.posses, ctxV({ lei: outra })).find((y) => y.chave === k); return x && !/procurado/.test(x.texto); })());
}

sec("6. A FALTA, O SILÊNCIO, QUEM VIU E NÃO ESTÁ EM CENA");
{
  const esc = tomar(false, 10);
  const f = asReacoesDoTurno({ posses: esc.posses, pessoas: emCena(BRAVA), semente: SEMENTE, dia: 4 + R.falta.dias, turno: 12 });
  const p = guarda(asPendencias(f.posses, ctxV({ dia: 5 })));
  t("deu pela falta: a linha diz, sem dizer quem foi", f.eventos[0] && f.eventos[0].tipo === "falta" && p.length === 1 && p[0].texto === "Odila deu pela falta de ◉ 10, sem saber quem foi.", J(p));
  t("e a linha do evento no fio é a mesma frase (a tela da reação)", asLinhasDaReacao(f.eventos[0]).tela === p[0].texto);
  const viu = tomar(true, 10);
  const fora = guarda(asPendencias(viu.posses, ctxV()));
  t("viu, e a vítima ainda não esteve em cena: só o fato, sem exigência e sem paciência", fora.length === 1 && fora[0].texto === "Odila viu você tomar ◉ 10." && !/quer|paciência|Devolver/i.test(fora[0].texto), J(fora));
  const daBanca = garantirPosses({ v: 1, delta: {}, aplicadas: ["bx"], dividas: [{ id: "div|tom|bx", de: "heroi", para: "banca|b7", oQue: moedas(4), quanto: 4, dia: 4, prazo: 0, estado: "aberta", origem: "o que se tomou" }], tomadas: [{ id: "tom|bx", de: "banca|b7", por: "heroi", oQue: moedas(4), dia: 4, onde: "", viu: true, origem: "o furto" }] });
  t("o par: a banca que «viu» não reage (só gente em cena reage), e a linha não promete o que não vem", !!daBanca && daBanca.tomadas.length === 1 && asPendencias(daBanca, ctxV({ nomes: { "banca|b7": "A Agulha Torta" } })).length === 0, J(asPendencias(daBanca, ctxV())));
  const sC = sementeCom("calar", emCena({ tracos: ["medroso", "calado"], medo: "" }), viu.posses);
  const c = reagir(viu.posses, emCena({ tracos: ["medroso", "calado"], medo: "" }), { semente: sC });
  const pc = guarda(asPendencias(c.posses, ctxV())).find((x) => x.chave === c.eventos[0].chave);
  t("calou: a linha diz que ela viu e guardou silêncio (sem saída a pagar)", pc && /guardou silêncio/.test(pc.texto) && pc.saidas === "", pc && pc.texto);
}

sec("7. A LINHA DO EVENTO LEVA AS SAÍDAS DA MESMA PENDÊNCIA");
{
  const ps = [{ chave: "a", saidas: " S." }, { chave: "b", saidas: " T." }];
  t("o evento com pendência leva as saídas", J(comAsSaidas([{ texto: "X.", chave: "a" }], ps)) === J(["X. S."]));
  t("duas linhas da mesma chave (a recusa e a denúncia): só a última leva", J(comAsSaidas([{ texto: "R.", chave: "b" }, { texto: "D.", chave: "b" }], ps)) === J(["R.", "D. T."]));
  t("a linha vazia não sai, e não rouba as saídas", J(comAsSaidas([{ texto: "D.", chave: "b" }, { texto: "", chave: "b" }], ps)) === J(["D. T."]));
  t("sem pendência (a paga, a devolvida): o mesmo texto", J(comAsSaidas([{ texto: "P.", chave: "z" }], ps)) === J(["P."]));
  t("lixo dá o vazio", J(comAsSaidas(null, null)) === "[]" && J(comAsSaidas([null, 3], ps)) === "[]");
}

sec("8. O QUE MUDOU DESDE A ÚLTIMA VEZ QUE A TELA FALOU");
{
  const viu = tomar(true, 10);
  const sB = sementeCom("confrontar", emCena(BRAVA), viu.posses);
  const r = reagir(viu.posses, emCena(BRAVA), { semente: sB });
  const k = r.eventos[0].chave;
  const ate = r.reacoes.porChave[k].ate;
  const em = (turno) => asPendencias(r.posses, ctxV({ turno }));
  const primeira = asNovidadesAVista(null, em(10));
  t("a primeira leitura guarda sem dizer (o jogo carregado não repete tudo)", primeira.linhas.length === 0 && primeira.vistas[k]);
  const mesmo = asNovidadesAVista(primeira.vistas, em(11));
  t("o mesmo degrau de paciência: nenhuma linha", mesmo.linhas.length === 0, J(mesmo.linhas));
  const desceu = asNovidadesAVista(mesmo.vistas, em(ate - PV.urgente));
  t("a paciência desceu um degrau: a linha volta ao fio, com o degrau novo", desceu.linhas.length === 1 && /A paciência está curta/.test(desceu.linhas[0]), J(desceu.linhas));
  const acabou = asNovidadesAVista(desceu.vistas, em(ate));
  t("e no limite, outra vez", acabou.linhas.length === 1 && /é agora/.test(acabou.linhas[0]), J(acabou.linhas));
  const nova = asNovidadesAVista({}, em(10));
  t("a pendência nova (fora da base) vira linha", nova.linhas.length === 1);
  const ditas = comoDitas({}, em(10), [k]);
  t("o que o evento disse fica dito: não se repete", asNovidadesAVista(ditas, em(10)).linhas.length === 0);
  t("sem base, comoDitas guarda a leitura inteira", J(comoDitas(null, em(10), [])) === J(primeira.vistas));
  const fechou = asNovidadesAVista(primeira.vistas, []);
  t("o que fechou não vira linha (quem fecha já disse)", fechou.linhas.length === 0);
}

sec("9. O SISTEMA NÃO FALA DE SI; DETERMINISMO; IMUTABILIDADE");
{
  t("há linhas para julgar", todos.length >= 8, String(todos.length));
  const cru = todos.filter((x) => /\b(turnos?|reação|reações|reacao|estado|registro|pendente|pendência|prazo|tomada)\b/i.test(x) || /\{|\}|undefined|null|NaN/.test(x));
  t("nenhuma linha diz o nome do mecanismo, nem deixa molde aberto", cru.length === 0, J(cru));
  /* a linha de sistema que diz «não» lê-se como negativa (a bancada da troca a classifica assim, e o jogador também):
     a pendência é um fato aberto, e não uma recusa */
  t("nenhuma linha de pendência se lê como negativa", !todos.some((x) => /não/i.test(x)), J(todos.filter((x) => /não/i.test(x))));
  t("PT-BR: «você», nunca «tu»/«teu»", !todos.some((x) => /\b(tu|teu|tua|teus|tuas)\b/i.test(x)));
  const viu = tomar(true, 10);
  const sB = sementeCom("confrontar", emCena(BRAVA), viu.posses);
  const r = reagir(viu.posses, emCena(BRAVA), { semente: sB });
  const P = congelar(JSON.parse(JSON.stringify(r.posses)));
  const a1 = asPendencias(P, ctxV({ cidade: "Vau Escuro" })), a2 = asPendencias(P, ctxV({ cidade: "Vau Escuro" }));
  t("o mesmo registro dá as mesmas linhas", J(a1) === J(a2) && a1.length > 0);
  t("o registro congelado entra e sai igual", J(P) === J(r.posses));
  t("as linhas saem congeladas", Object.isFrozen(a1) && Object.isFrozen(a1[0]));
}

sec("10. DE ONDE SAIU O FURTO, E DE QUEM É A COISA DA BANCA — PELA FORMA");
{
  const res = (mudou, m) => ({ ok: true, ficha: { moedas: m }, mudou });
  const item = oVereditoDoFurto(res([{ coisa: "Pente de osso", quantos: 1, para: "heroi" }], 30), { alvo: "A Agulha Torta", de: "banca|b7" });
  const caixa = oVereditoDoFurto(res([{ coisa: "moedas", quantos: 4, para: "heroi" }], 34), { alvo: "A Agulha Torta", de: "banca|b7" });
  const gente = oVereditoDoFurto(res([{ coisa: "moedas", quantos: 4, para: "heroi" }], 34), { alvo: "Odila", de: VITIMA });
  t("a coisa que saiu de uma banca: «Da banca da …» (era «Da bolsa»)", item && item.linha === "🤲 Da banca da Agulha Torta: Pente de osso (bolsa: ◉ 30).", item && item.linha);
  t("a moeda de uma banca: «Do caixa da …»", caixa && caixa.linha.startsWith("🤲 Do caixa da Agulha Torta: ◉ 4"), caixa && caixa.linha);
  t("o par: de uma pessoa continua «Da bolsa de …»", gente && gente.linha.startsWith("🤲 Da bolsa de Odila: ◉ 4"), gente && gente.linha);
  t("sem o id (o jogo de antes): pessoa", oVereditoDoFurto(res([{ coisa: "moedas", quantos: 2, para: "heroi" }], 2), { alvo: "o barqueiro" }).linha.startsWith("🤲 Da bolsa do barqueiro"));
  t("a origem sai da tabela (tipo de dono × o que veio)", O_VEREDITO_DA_TROCA.origemDoFurto.banca.coisa === "Da banca" && O_VEREDITO_DA_TROCA.origemDoFurto.pessoa.moedas === "Da bolsa");
  const AGULHA = { id: "b7", nome: "A Agulha Torta", estoque: [{ nome: "Pente de osso", preco: 9 }, { nome: "Novelo de lã", preco: 3 }] };
  const ctxB = { ficha: heroi(), presentes: ["Teo Barqueiro"], chao: [], semente: SEMENTE, lugar: "feira", dia: 4, bancas: [AGULHA] };
  const pelaBanca = oVereditoDaTroca("pego o pente de osso da Agulha e guardo na mochila", ctxB);
  t("pegar à vista o que é da banca: o dono é a banca, pelo nome inteiro, e a linha diz o preço", pelaBanca && pelaBanca.motivo === "dono" && pelaBanca.linha === "🛒 Pente de osso é da Agulha Torta e custa ◉ 9: levar sem pedir é furto.", pelaBanca && pelaBanca.linha);
  const pelaCoisa = oVereditoDaTroca("pego o novelo de lã e guardo na mochila", ctxB);
  t("sem dizer de quem: a mesma linha, pela posse", pelaCoisa && pelaCoisa.motivo === "dono" && /é da Agulha Torta e custa ◉ 3/.test(pelaCoisa.linha), pelaCoisa && pelaCoisa.linha);
  const pelaPessoa = oVereditoDaTroca("pego o pente de osso da banca da costureira e guardo na mochila", ctxB);
  t("o par: quem a frase aponta (e não é a coisa nem a banca) continua o dono", pelaPessoa && pelaPessoa.linha === "✋ Isso é da costureira: levar sem pedir é furto.", pelaPessoa && pelaPessoa.linha);
}

sec("11. A FIAÇÃO NO APP");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const corpo = (ini) => { const i = app.indexOf(ini); return i >= 0 ? app.slice(i, app.indexOf("\n  };\n", i)) : ""; };
  t("a bolsa lê as pendências (atrás da chave do Mestre vivo, no calou)", /const dividasDaFichaAgora = \(\) => \{\n    if \(!mestreVivoLigado\(\)\) return null;/.test(app) && /pendenciasAgora\(\)\.map\(\(p\) => \(\{ texto: p\.texto, vencida: p\.urgente \}\)\)/.test(app));
  t("as pendências leem o registro, a lei, a cidade e o turno de registro", /asPendencias\(possesRef\.current, \{ dia: diaRef\.current, turno: turnoDeRegistroRef\.current, nomes, lei: leiRef\.current, cidade \}\)/.test(app));
  const fio = corpo("const pendenciasNoFio = ");
  t("o fio: atrás da chave, no calou, e as vistas num ref que não vai ao save", /if \(!mestreVivoLigado\(\)\) return;/.test(fio) && /calou\("as pendências à vista · o fio"/.test(fio) && /const pendenciasVistasRef = useRef\(null\);/.test(app) && !/pendenciasVistas:/.test(app));
  t("a linha do evento da vítima leva as saídas, e o que ela disse fica dito", /comAsSaidas\(r\.eventos\.map\(/.test(app) && /pendenciasNoFio\(r\.eventos\.map\(\(e\) => e\.chave\)\)/.test(app));
  t("a cada chamada do Narrador com o Mestre vivo, o que mudou vai ao fio", /calou\("Mestre vivo · a mão do turno", e\); \}\n      pendenciasNoFio\(null\);/.test(app));
  t("o furto passa o id da vítima (a origem da linha)", /oVereditoDoFurto\(resF, \{ alvo: nomeVF, de: vitima,/.test(app));
}

console.log(`\n${bons} ok, ${maus} falharam`);
if (maus) process.exit(1);
