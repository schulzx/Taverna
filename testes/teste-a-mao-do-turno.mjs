/* A MÃO DO TURNO (27/11/2026, Lote A da 18.ª sessão) — src/a-mao-do-turno.js

   A classe: a verdade da posse existia e perdia o lugar na pauta (o veto da
   mão fechada a 2,41, o do fato dentro do NÃO PODE, a reação da vítima em
   ACABOU DE), e a reação que espera só era dita no turno em que nascia. O
   órgão é um registro único — dois retratos da mão comparados — de onde saem
   o fecho, a dívida que mudou e a reação pendente, numa secção de ferro.
   Esta suíte prova a CLASSE com casos escritos para ela (nomes de prova,
   nenhuma frase da sessão), cada peça com o par que não pode trazer a linha:
   §1  o fecho: sem fato e sem mudança, «nada mudou de mão» (com a promessa
       de pagar depois); com fato, «além do FATO… nada muda de mão»; a bolsa
       mudada sem fato vira fato;
   §2  as dívidas: a que abriu (os dois lados), a que fechou e a que abateu
       sem fato; com fato, a quitação é dele (não repete); a restituição e o
       preço do silêncio são de outra linha; o primeiro turno (sem retrato
       anterior) não inventa dívida;
   §3  a reação que espera: com a vítima em cena, o confronto e a cobrança,
       com a paciência que resta (tabela); fora de cena, a já resolvida, a do
       próprio turno (o evento a disse) e a sem prazo não entram;
   §4  o lugar na pauta: numa pauta cheia (todas as secções), a mão entra e a
       mão fechada antiga não; o teto não cresce;
   §5  a recusa do fiado (a-cena-do-ouvido.js): o motivo dito, o veto que a
       prosa não oferece fiado, e sem «alguém» quando a frase não tem nome;
       o par: a mesma leitura sem fiado continua a do dado;
   §6  determinismo, imutabilidade, lixo dá o vazio;
   §7  a fiação no App, atrás da chave do Mestre vivo e no calou. */
import { readFileSync } from "node:fs";
import { A_MAO_DO_TURNO, oRetratoDaMao, aMaoDoTurno, aPaciencia } from "../src/a-mao-do-turno.js";
import { A_REACAO_DA_VITIMA } from "../src/a-reacao-da-vitima.js";
import { garantirPosses } from "../src/quem-tem-o-que.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { porNaPauta, textoDaPauta, textoDaLei, TETO_DA_PAUTA, secaoPorId } from "../src/pauta.js";
import { O_VEREDITO_DA_TROCA } from "../src/o-veredito-da-troca.js";
import { aTrocaDoOuvido, A_CENA_DO_OUVIDO } from "../src/motor/a-cena-do-ouvido.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };

const M = A_MAO_DO_TURNO;
const H = "heroi";
const BENTO = "npc|Bento", IONE = "npc|Ione";
const NOMES = { [BENTO]: "Bento, o pescador", [IONE]: "Ione" };
const bolsa = (moedas, itens = ["Lampião de latão"], usos = { tochas: 3 }) => ({ moedas, itens, usos });
const moedas = (n) => ({ tipo: "moedas", nome: "moedas", quantos: n });
const divida = (id, de, para, n) => ({ id, de, para, oQue: moedas(n), quanto: n, dia: 4, prazo: 0, estado: "aberta", origem: "prova" });
const tomada = (id, de, oQue) => ({ id, de, por: H, oQue, dia: 4, onde: "o cais", viu: true, origem: "o que se tomou" });
const reacao = (tipo, extra) => ({ tipo, id: BENTO, nome: "Bento", dia: 4, turno: 10, estado: "pendente", preco: 0, ate: 16, divida: "", ...(extra || {}) });
const posses = (o) => ({ v: 1, delta: {}, aplicadas: [], dividas: [], ...(o || {}) });
const retrato = (b, p) => oRetratoDaMao(b, p);
const mao = (r) => (r && r[M.secao]) || [];
const tem = (r, s) => mao(r).some((l) => l.includes(s));

sec("1. O FECHO DA MÃO");
{
  const a = retrato(bolsa(10), posses());
  const r = aMaoDoTurno({ um: null, antes: a, agora: a, turno: 3, presentes: [BENTO], nomes: NOMES });
  t("sem fato e sem mudança: a mão fechada, e é a primeira linha", mao(r)[0] === M.mao.fechada && !r.fato);
  t("a mão fechada fecha também a promessa de pagar depois (não há fiado)", /promete pagar depois/.test(M.mao.fechada));
  const rf = aMaoDoTurno({ um: { fato: ["Paguei ◉ 2 a Bento. Narre só isto; nada mais muda de mão."] }, antes: a, agora: retrato(bolsa(8), posses()), turno: 3, presentes: [], nomes: NOMES });
  t("com fato da troca: o fecho do fato, e nunca a mão fechada (o par)", mao(rf)[0] === M.mao.feita && !tem(rf, M.mao.fechada));
  t("com fato da troca: a bolsa não vira outro fato (o fato é um só)", !rf.fato);
  const rb = aMaoDoTurno({ um: null, antes: a, agora: retrato(bolsa(25, ["Lampião de latão", "Faca curva"]), posses()), turno: 3, presentes: [], nomes: NOMES });
  t("a bolsa que o sistema mudou sem fato vira o fato, com o que entrou", rb.fato && /◉ \+15/.test(rb.fato[0]) && /Faca curva/.test(rb.fato[0]) && rb.fato[0].endsWith(O_VEREDITO_DA_TROCA.fatoFecho));
  t("e a mão diz o fecho do fato, não a mão fechada", mao(rb)[0] === M.mao.feita);
  const rt = aMaoDoTurno({ um: null, antes: a, agora: retrato(bolsa(10, ["Lampião de latão"], { tochas: 2 }), posses()), turno: 3, presentes: [], nomes: NOMES });
  t("a tocha que arde não é mudança de mão (o uso que desce não conta)", mao(rt)[0] === M.mao.fechada && !rt.fato);
  const r0 = aMaoDoTurno({ um: null, antes: null, agora: a, turno: 1, presentes: [], nomes: NOMES });
  t("o primeiro turno (sem retrato anterior): a mão fechada, sem fato inventado", mao(r0)[0] === M.mao.fechada && !r0.fato);
}

sec("2. AS DÍVIDAS QUE MUDARAM");
{
  const a = retrato(bolsa(10), posses());
  const ab = aMaoDoTurno({ um: { fato: ["Emprestei ◉ 5 a Bento."] }, antes: a, agora: retrato(bolsa(5), posses({ dividas: [divida("div|e1", BENTO, H, 5)] })), turno: 4, presentes: [BENTO], nomes: NOMES });
  t("o empréstimo abre a dívida: «Bento me deve ◉ 5 desde agora» (o nome sem aposto)", tem(ab, "Bento me deve ◉ 5 desde agora"));
  const ab2 = aMaoDoTurno({ um: null, antes: a, agora: retrato(bolsa(10), posses({ dividas: [divida("div|e2", H, IONE, 7)] })), turno: 4, presentes: [], nomes: NOMES });
  t("a dívida do herói que abriu: «devo ◉ 7 a Ione desde agora», mesmo com Ione fora de cena", tem(ab2, "devo ◉ 7 a Ione desde agora"));
  t("dívida que abriu é mudança: o fecho do fato, não a mão fechada", mao(ab2)[0] === M.mao.feita);
  const comD = retrato(bolsa(5), posses({ dividas: [divida("div|e1", BENTO, H, 5)] }));
  const fe = aMaoDoTurno({ um: null, antes: comD, agora: retrato(bolsa(10), posses()), turno: 5, presentes: [], nomes: NOMES });
  t("sem fato, a dívida que sumiu diz que está quitada", tem(fe, "a dívida entre mim e Bento está quitada"));
  const feF = aMaoDoTurno({ um: { fato: ["Bento me passou ◉ 5. A dívida está paga."] }, antes: comD, agora: retrato(bolsa(10), posses()), turno: 5, presentes: [], nomes: NOMES });
  t("com fato, a quitação é do fato: a mão não a repete (o par)", !tem(feF, "quitada") && mao(feF).length === 1);
  const abate = aMaoDoTurno({ um: null, antes: comD, agora: retrato(bolsa(7), posses({ dividas: [divida("div|e1", BENTO, H, 3)] })), turno: 5, presentes: [], nomes: NOMES });
  t("sem fato, a dívida que abateu diz o que falta", tem(abate, "entre mim e Bento ainda faltam ◉ 3"));
  const igual = aMaoDoTurno({ um: null, antes: comD, agora: comD, turno: 5, presentes: [BENTO], nomes: NOMES });
  t("a dívida que já estava aberta não volta como «desde agora» (o par)", !tem(igual, "desde agora") && mao(igual)[0] === M.mao.fechada);
  const restit = aMaoDoTurno({ um: { fato: ["O furto deu certo."] }, antes: a, agora: retrato(bolsa(10, ["Lampião de latão", "Rede"]), posses({ dividas: [divida("div|tom|x1", H, BENTO, 1)] })), turno: 5, presentes: [BENTO], nomes: NOMES });
  t("a restituição do furto não vira «devo… desde agora» (é do fato e da reação)", !tem(restit, "desde agora"));
  const sil = aMaoDoTurno({ um: null, antes: a, agora: retrato(bolsa(10), posses({ dividas: [divida(A_REACAO_DA_VITIMA.divida.prefixo + "x1", H, BENTO, 6)] })), turno: 5, presentes: [BENTO], nomes: NOMES });
  t("o preço do silêncio não vira «devo… desde agora» (é da cobrança)", !tem(sil, "desde agora"));
  const sem = aMaoDoTurno({ um: null, antes: null, agora: comD, turno: 1, presentes: [BENTO], nomes: NOMES });
  t("sem retrato anterior, nenhuma dívida é dita como nova", !tem(sem, "desde agora"));
  t("a dívida entre dois outros (sem o herói) nem entra no retrato", retrato(bolsa(1), posses({ dividas: [divida("div|o1", BENTO, IONE, 2)] })).dividas.length === 0);
}

sec("3. A REAÇÃO QUE ESPERA");
{
  const tom = [tomada("tom|x1", BENTO, { tipo: "item", nome: "Rede de pesca", quantos: 1 })];
  const comR = (r) => retrato(bolsa(10, ["Lampião de latão", "Rede de pesca"]), posses({ tomadas: tom, dividas: [divida("div|tom|x1", H, BENTO, 1)], reacoes: { v: 1, porChave: { "tom|x1": r } } }));
  t("o retrato atravessa garantirPosses (a forma do registro)", !!garantirPosses(posses({ tomadas: tom, reacoes: { v: 1, porChave: { "tom|x1": reacao("confrontar") } } })));
  const conf = comR(reacao("confrontar"));
  const rc = aMaoDoTurno({ um: null, antes: conf, agora: conf, turno: 12, presentes: [BENTO], nomes: NOMES });
  t("o confronto pendente, com Bento em cena: quem, o que exige e a paciência", tem(rc, "Bento viu que lhe tomei Rede de pesca e me cobra de volta") && tem(rc, aPaciencia(4)));
  t("a mão fechada vem antes da reação (as duas de ferro)", mao(rc)[0] === M.mao.fechada && mao(rc).length === 2);
  const cob = comR(reacao("cobrar", { preco: 6, ate: 13 }));
  const rb = aMaoDoTurno({ um: null, antes: cob, agora: cob, turno: 13, presentes: [BENTO], nomes: NOMES });
  t("a cobrança do silêncio pendente: o preço e a paciência que acabou (último turno)", tem(rb, "quer ◉ 6 para guardar segredo") && tem(rb, aPaciencia(0)));
  t("a paciência sai da tabela, por degrau", aPaciencia(0) === M.paciencia[0].o && aPaciencia(2) === M.paciencia[1].o && aPaciencia(9) === M.paciencia[2].o && aPaciencia(-3) === M.paciencia[0].o);
  t("o Narrador não lê «turno» na paciência (o tempo é da ficção)", M.paciencia.every((p) => !/turno/i.test(p.o)) && Object.values(M.reacao).every((l) => !/turno/i.test(l)));
  const fora = aMaoDoTurno({ um: null, antes: conf, agora: conf, turno: 12, presentes: [IONE], nomes: NOMES });
  t("o par: Bento fora de cena, a reação não entra", !tem(fora, "Bento") && mao(fora).length === 1);
  const doTurno = aMaoDoTurno({ um: null, antes: conf, agora: conf, turno: 10, presentes: [BENTO], nomes: NOMES });
  t("o par: a reação nascida neste turno não repete (o evento já a disse)", !tem(doTurno, "Bento"));
  for (const estado of ["feita", "paga", "devolvida", "seguiu"]) {
    const x = comR(reacao("confrontar", { estado }));
    t(`o par: a reação «${estado}» não espera mais`, !tem(aMaoDoTurno({ um: null, antes: x, agora: x, turno: 12, presentes: [BENTO], nomes: NOMES }), "Bento"));
  }
  const falta = comR(reacao("falta", { estado: "feita", ate: 0 }));
  t("o par: a falta e as reações sem prazo não esperam (são do evento)", !tem(aMaoDoTurno({ um: null, antes: falta, agora: falta, turno: 12, presentes: [BENTO], nomes: NOMES }), "Bento"));
  t("as reações que esperam têm teto", M.teto.reacoes >= 1 && M.teto.linhas >= 1 + M.teto.reacoes);
  t("o evento da reação vai à mesma secção, de ferro (a tabela da vítima)", A_REACAO_DA_VITIMA.secao === M.secao && PAUTA_DE_UM_TURNO.secoes.includes(M.secao));
}

sec("4. O LUGAR NA PAUTA (o teto não cresce)");
{
  const s = secaoPorId(M.secao);
  t("a secção existe na pauta, com ferro para as duas primeiras linhas da mão (o fecho e a reação, ou o evento e o fecho)", !!s && s.ferro === 2 && s.prio < secaoPorId("maoFechada").prio);
  t("cada linha tem corte (o pior caso cabe com folga no teto)", M.teto.linhas * (M.teto.chars + 14) < TETO_DA_PAUTA / 2);
  /* a pauta cheia: todas as secções com linhas longas — o turno de cena com gente, perto do teto */
  const longa = (n) => `linha de prova número ${n} com o comprimento de uma linha de verdade da pauta, que diz um lugar, uma pessoa ou um veto inteiro`;
  let p = {};
  for (const id of ["onde", "emCena", "quemE", "coracao", "momento", "gente", "nomes", "vetoDoJuiz", "rumo", "fecho", "economia", "acabou"]) p = porNaPauta(p, id, [longa(1), longa(2), longa(3)]);
  /* os nove vetos da cena (o que a sonda da bancada mediu: oito a nove linhas no NÃO PODE em cena com gente) */
  p = porNaPauta(p, "naoPode", [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => longa(10 + n)));
  const comFechada = porNaPauta(p, "maoFechada", [O_VEREDITO_DA_TROCA.mundoFechado.veto]);
  t("a medida que motivou o órgão: na pauta cheia, a mão fechada antiga (2,41) é cortada", !textoDaPauta(comFechada).includes(O_VEREDITO_DA_TROCA.mundoFechado.veto));
  const r = aMaoDoTurno({ um: null, antes: retrato(bolsa(1), posses()), agora: retrato(bolsa(1), posses()), turno: 2, presentes: [], nomes: NOMES });
  const um = juntarNaPautaDeUmTurno(null, r);
  let comMao = p;
  for (const sec0 of PAUTA_DE_UM_TURNO.secoes) if (um && um[sec0]) comMao = porNaPauta(comMao, sec0, um[sec0]);
  const txt = textoDaPauta(comMao, { turno: 99999 });
  t("a mesma pauta cheia com a mão do turno: a mão entra", txt.includes(M.mao.fechada));
  /* MOVIDA (15/12, Pacote AQ, etapa B — a história tem orçamento próprio), E O MOTIVO: a pauta passou a ter duas partes, a lei no TETO_DA_PAUTA (1400) e o resgate da história (rumo, fecho, coração) num orçamento à parte (pauta.js#A_HISTORIA_RESGATADA); o texto pode passar de 1400 pelo que a história resgatou. A asserção do teto passa a guardar a parte da lei (pauta.js#textoDaLei), que continua em 1400; o resto do que ela confere lê o texto inteiro, como antes. */
  t("e o teto não cresce", textoDaLei(comMao, { turno: 99999 }).length <= TETO_DA_PAUTA);
  const tom = [tomada("tom|x1", BENTO, { tipo: "item", nome: "Rede de pesca", quantos: 1 })];
  const conf = retrato(bolsa(1), posses({ tomadas: tom, reacoes: { v: 1, porChave: { "tom|x1": reacao("confrontar") } } }));
  const r2 = aMaoDoTurno({ um: null, antes: conf, agora: conf, turno: 12, presentes: [BENTO], nomes: NOMES });
  let p2 = p; for (const l of [["mao", r2.mao]]) p2 = porNaPauta(p2, l[0], l[1]);
  const txt2 = textoDaPauta(p2, { turno: 99999 });
  t("na pauta cheia, a reação que espera entra com a mão", r2.mao.every((l) => txt2.includes(l)) && textoDaLei(p2, { turno: 99999 }).length <= TETO_DA_PAUTA);
  t("toda linha da mão cabe no corte", [...mao(r), ...mao(r2)].every((l) => l.length <= M.teto.chars));
}

sec("5. A RECUSA DO FIADO (a-cena-do-ouvido.js)");
{
  const fichaH = { nome: "Aurelia", moedas: 40, inventario: [], equipamento: [], equipados: {}, suprimentos: {}, grupo: [] };
  const o = (leitura) => ({ caminho: "aplicar", leitura: { familia: "trocar", subtipo: "comprar", coisa: "rede", coisaTipo: "dele", quantia: 9, ...leitura }, resposta: { veredito: "dado", motivo: null } });
  const v = aTrocaDoOuvido(o({ quem: "Bento, o pescador", fiado: true }), { ficha: fichaH, porta: "" });
  t("o fiado recusado diz o motivo, com quem", v && v.estado === "negada" && /Bento não vende fiado/.test(v.linha) && /paga na hora/.test(v.linha));
  t("o fato diz que não ficou dívida, e o veto proíbe a prosa de oferecer fiado", /não fiquei devendo nada/.test(v.fato) && v.veto.includes(A_CENA_DO_OUVIDO.veto.fiado));
  const vr = aTrocaDoOuvido(o({ quem: "Bento", fiado: true }), { ficha: fichaH, porta: "rola" });
  t("o fiado não espera dado nem com a porta que rola (não há fiado)", vr && vr.estado === "negada" && /não vende fiado/.test(vr.linha));
  const vs = aTrocaDoOuvido(o({ quem: null, fiado: true }), { ficha: fichaH, porta: "" });
  t("sem nome na frase, o fiado é recusado sem rótulo cru («alguém»)", vs && /Aqui não se vende fiado/.test(vs.linha) && !/alguém/i.test(vs.linha + vs.fato));
  const vn = aTrocaDoOuvido(o({ quem: "Bento" }), { ficha: fichaH, porta: "" });
  t("o par: a mesma leitura sem fiado continua a do dado («não cede»), sem a linha do fiado", vn && /não cede/.test(vn.linha) && !/fiado/.test(vn.linha + vn.fato));
  const vq = aTrocaDoOuvido(o({ quem: null }), { ficha: fichaH, porta: "" });
  t("a recusa do dado sem nome também não diz «alguém» na tela", vq && !/alguém/i.test(vq.linha));
  t("a tela fala com «você», nunca «tu» (PT-BR)", [A_CENA_DO_OUVIDO.tela.fiado, A_CENA_DO_OUVIDO.tela.fiadoSemQuem].every((l) => /você/.test(l) && !/\btu\b|\bteu\b|\btua\b/.test(l)));
}

sec("6. DETERMINISMO, IMUTABILIDADE, LIXO");
{
  const tom = [tomada("tom|x1", BENTO, { tipo: "moedas", nome: "moedas", quantos: 6 })];
  const P = congelar(posses({ tomadas: tom, dividas: [divida("div|e1", BENTO, H, 5)], reacoes: { v: 1, porChave: { "tom|x1": reacao("cobrar", { preco: 3 }) } } }));
  const B = congelar(bolsa(12));
  const a = retrato(B, P);
  const ctx = congelar({ um: null, antes: retrato(bolsa(10), posses()), agora: a, turno: 12, presentes: [BENTO], nomes: NOMES });
  const r1 = aMaoDoTurno(ctx), r2 = aMaoDoTurno(ctx);
  t("mesma entrada, mesma saída", J(r1) === J(r2));
  t("nada que entra é mutado (as entradas congeladas não estouram)", !!r1 && !!a);
  t("lixo dá o vazio, nunca exceção", aMaoDoTurno(null) === null && aMaoDoTurno({ agora: null }) === null && oRetratoDaMao(null, null) === null && oRetratoDaMao(7, "x") === null);
  t("bolsa sem registro ainda retrata (só a bolsa)", oRetratoDaMao(bolsa(3), null).dividas.length === 0);
  t("`null` explícito nos campos não derruba", !!aMaoDoTurno({ um: null, antes: null, agora: a, turno: null, presentes: null, nomes: null }));
}

sec("7. A FIAÇÃO NO APP");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o App importa o órgão", /import \{ aMaoDoTurno, oRetratoDaMao \} from "\.\/a-mao-do-turno\.js";/.test(app));
  /* 03/12 (Pacote M, S2): a janela depois de aMaoDoTurno passou de 400 a 1000 — o mesmo try guarda agora, logo a
     seguir, se a mão ficou fechada (maoFechadaDoTurnoRef), para conferir a resposta. A intenção não muda: a mão do
     turno corre atrás da chave e dentro do calou dela. */
  t("a mão do turno corre atrás da chave do Mestre vivo e no calou", /if \(mestreVivoLigado\(\)\) \{\s*try \{[\s\S]{0,900}?aMaoDoTurno\(\{[\s\S]{0,1000}?\} catch \(e\) \{ calou\("Mestre vivo · a mão do turno", e\); \}/.test(app));
  t("o retrato fica só em memória (o ref do envio; nunca no save)", /bolsaDoUltimoEnvioRef\.current = retE;/.test(app) && !/bolsaDoUltimoEnvio[^R]/.test(app.replace(/bolsaDoUltimoEnvioRef/g, "")));
  t("o canal de um turno aceita toda secção da tabela (a mão incluída)", /PAUTA_DE_UM_TURNO\.secoes\.some\(\(sec\) => Array\.isArray\(pa\[sec\]\)/.test(app));
}

console.log(`\n${bons} ok, ${maus} falharam`);
if (maus) process.exit(1);
