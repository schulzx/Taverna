/* ============================================================
   A PAUTA DO TURNO, NO MOTOR (Fase 4, trilha B, 29/10/2026) — testes/teste-motor-pauta-do-turno.mjs

   A `pautaDoTurno` e as 50 funções do App que ela chama ganharam peça em
   src/motor/pauta-do-turno.js: `aPautaDoTurno(estado, entrada, portas)`. É
   o primeiro passo da ordem que o inventário de 14bde83 propôs para o
   `/api/turno` — a pauta montável em Node a partir do estado.

   Aqui a peça é provada contra o recorte à letra do App (`pauta-dourado.json`,
   de `gerar-pauta-dourado.mjs`) sobre os 275 casos de `pauta-bloco.mjs`: o
   texto que vai ao Narrador byte a byte, a pauta, os 82 refs do fim e a
   ordem das portas (o calou, a ficha, e o pushMsgs com a foto dos refs no
   instante em que o App recebe a palavra). E a prova tem de morder: o
   recorte mordido (o sino que não se apaga, o turno do juiz errado, a
   ordem trocada…) e o contrato mordido pelo lado de fora (a escrita que
   chega ao App depois do pushMsgs, o App sem `aplicar`, o render que não
   vem, o calou que não devolve a lista) TÊM de mudar fotos. A suíte não
   lê o texto de src/motor/ (a catraca teste-assercoes-de-texto): a peça
   prova-se jogando.

   Depois, o que só a peça promete: não muta o estado que recebe (corre
   sobre o estado congelado e dá o mesmo), o lixo não a derruba, a tabela
   dos refs é a do App, e o teto da pauta não mexeu.
   ============================================================ */
import { lerODourado, correrOsCasos, casosDaPauta, fotoGuardada, mesmaFoto, osModulos, osPadroes, N_CASOS, N_GRAVADOS, N_DA_PAUTA, N_COBERTURA } from "./pauta-bloco.mjs";
import { aPautaDoTurno, REFS_DA_PAUTA, RENDER_DA_PAUTA, PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { aPautaComAVez } from "../src/a-vez-do-ator.js";
import { textoDaPauta } from "../src/pauta.js";
import { CAMPOS_DO_SERVIDOR } from "../src/motor/eco-do-turno.js";
import { SECOES, TETO_DA_PAUTA, A_HISTORIA_RESGATADA } from "../src/pauta.js";
import { semearACasa, rng, hashSemente } from "../src/semente.js";
import { morderEmParalelo } from "./mordidas-em-paralelo.mjs";
import { semCena, soACena, soOsNomesCalaram } from "./s4c-normal.mjs";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const D = lerODourado();
const CASOS = casosDaPauta();
const conta = (fotos) => fotos.reduce((a, f, i) => a + (mesmaFoto(fotoGuardada(f, i), D.fotos[i]) ? 1 : 0), 0);
/* as mordidas correm sobre 201 dos 287 (os pares, os do aliado que vai embora e as lutas com golpes da rodada):
   a suíte inteira corre ~17 vezes os casos, e o rodar-tudo dá 120 s a cada uma.
   MOVIDA (29/10, a 13.ª): as quinze mordidas (secções 4 e 5) correm juntas,
   repartidas por trabalhadores (mordidas-em-paralelo.mjs) — os mesmos casos,
   a mesma conta de fotos que mudam, mordida a mordida; a suíte passou de
   ~139 s numa linha só para menos de metade. */
const PARA_MORDER = CASOS.filter((k) => k.i % 2 === 0 || k.i % 10 === 1 || k.i % 10 === 7);
const ONDE = { bloco: new URL("./pauta-bloco.mjs", import.meta.url).href, caso: "casoDaPauta",
  peca: new URL("../src/motor/pauta-do-turno.js", import.meta.url).href, nomeDaPeca: "aPautaDoTurno" };

sec("1. O dourado: o recorte à letra, e o recorte de novo dá as mesmas fotos");
/* MOVIDA (29/10, trilha B): a prova passa a correr também os 12 casos de
   cobertura da pauta (pauta-bloco.mjs, COBERTURA: ENTRETANTO e O QUE VOLTA),
   depois dos 275 — o dourado foi regenerado contra o mesmo commit e as 275
   fotos antigas ficaram iguais; só entraram casos */
t(`o dourado é de um commit (${D.commit}) e tem 275 fotos e ${N_COBERTURA} de cobertura`, /^[0-9a-f]{7,}$/.test(D.commit) && D.fotos.length === N_DA_PAUTA && N_CASOS === 275 && N_COBERTURA === 12);
t(`55 recortes: a pautaDoTurno, 50 funções do componente, os 2 valores do render e os 2 do módulo`, D.recortes.length === 55
  && D.recortes.filter((r) => r.de === "componente").length === 51 && D.recortes.filter((r) => r.de === "render").length === 2 && D.recortes.filter((r) => r.de === "modulo").length === 2);
t("o pushMsgs NÃO está no recorte (é porta)", !D.recortes.some((r) => r.nome === "pushMsgs"));
t(`82 refs, ${Object.values(D.refs).filter((r) => r.escreve).length} escritos pela pauta`, Object.keys(D.refs).length === 82);
t(`os casos: ${N_GRAVADOS} turnos gravados (sessões 8–10) e ${N_CASOS - N_GRAVADOS} só da prova`, N_GRAVADOS === 194);
const RECORTE = await correrOsCasos(D, { lado: "recorte", casos: CASOS });
t(`o recorte, corrido de novo com as dependências de hoje, dá as fotos do dourado (${conta(RECORTE)}/${N_DA_PAUTA} — se cair, regenere com gerar-pauta-dourado.mjs)`, conta(RECORTE) === N_DA_PAUTA);
t(`nenhum nome do recorte ficou sem dublê (faltas vazias nos ${N_DA_PAUTA})`, RECORTE.every((f) => f.faltas.length === 0));

sec(`2. A peça contra o recorte: ${N_DA_PAUTA}/${N_DA_PAUTA}`);
const PECA = await correrOsCasos(D, { lado: "peca", peca: aPautaDoTurno, casos: CASOS });
/* MOVIDA (16/11, S4 — a cena verdadeira), E O MOTIVO: o recorte é a pauta do
   App de um commit fixo, e nele quem está aqui era só pela CIDADE — o herói
   na estrada levava a cidade consigo (Doran, o ferreiro, «em cena» no moinho
   com a jornada aberta). A peça agora lê quem-esta-aqui.js: fora dos muros a
   cidade fica lá. Nos casos da prova com a jornada aberta (e só neles) a
   linha EM CENA e o ref `emCena` mudam DE PROPÓSITO; tudo o resto — as
   outras linhas, os outros refs, as portas — continua byte a byte o do
   dourado. A intenção fica: a peça é o recorte, salvo a correção escrita. */
const DE_S4 = (i) => !!(CASOS[i] && CASOS[i].estado && CASOS[i].estado.jornada);
const linhaEmCena = (l) => /^EM CENA\s/.test(l);
const semEmCena = (tx) => String(tx).split("\n").filter((l) => !linhaEmCena(l)).join("\n");
const semRefEmCena = (r) => JSON.stringify({ ...r, emCena: null });
/* MOVIDA (16/11, S4c — o Narrador obedece à cena), E O MOTIVO: a cena de um
   sítio passou a ter a gente do posto, o Intérprete (A GENTE) lê a conta única,
   os nomes à mão saem fora dos muros e onde o posto já põe gente, e o NÃO PODE
   ganha a linha de quem não está (testes/s4c-normal.mjs diz o quê e porquê).
   Quando a cena muda, mudam com ela o que lê quem está (o fecho que pede
   alguém em cena, o ANTES do arquivista, o aliado que age) e o que o teto
   deixa caber (a linha mais curta deixa entrar O PREÇO; o veto empurra a
   cauda da MASMORRA). A régua passa a ser: onde a cena NÃO mudou, byte a
   byte, como sempre; e nenhuma diferença fora da cena num caso em que a
   cena ficou igual — a diferença tem sempre a cena por causa. */
const cenaMudou = (i) => JSON.stringify(soACena({ t: PECA[i].texto, r: PECA[i].refs })) !== JSON.stringify(soACena({ t: RECORTE[i].texto, r: RECORTE[i].refs }));
const restoMudou = (i) => JSON.stringify(semCena({ t: PECA[i].texto, r: PECA[i].refs, p: PECA[i].portas, e: PECA[i].erro })) !== JSON.stringify(semCena({ t: RECORTE[i].texto, r: RECORTE[i].refs, p: RECORTE[i].portas, e: RECORTE[i].erro }));
const IDX_S4C = PECA.map((f, i) => i);
const aLetra = IDX_S4C.filter((i) => mesmaFoto(fotoGuardada(PECA[i], i), D.fotos[i])).length;
const daCena = IDX_S4C.filter(cenaMudou).length;
const orfaos = IDX_S4C.filter((i) => restoMudou(i) && !cenaMudou(i));
console.log(`      à letra: ${aLetra}; a cena mudou em ${daCena}, e o resto com ela em ${IDX_S4C.filter(restoMudou).length}; diferença sem a cena por causa: ${orfaos.length}`);
t(`as fotos da peça são as do dourado onde a cena não mudou (${IDX_S4C.filter((i) => !cenaMudou(i) && mesmaFoto(fotoGuardada(PECA[i], i), D.fotos[i])).length}/${IDX_S4C.filter((i) => !cenaMudou(i)).length})`, IDX_S4C.every((i) => cenaMudou(i) || mesmaFoto(fotoGuardada(PECA[i], i), D.fotos[i])));
t("o texto ao Narrador é o mesmo, byte a byte, onde a cena não mudou", IDX_S4C.every((i) => cenaMudou(i) || PECA[i].texto === RECORTE[i].texto));
t("os refs do fim são os mesmos, campo a campo, onde a cena não mudou", IDX_S4C.every((i) => cenaMudou(i) || JSON.stringify(PECA[i].refs) === JSON.stringify(RECORTE[i].refs)));
t("S4c: nenhuma diferença fora da cena sem a cena ter mudado (o texto, os refs, as portas, o erro)", orfaos.length === 0, orfaos.slice(0, 5).join(","));
/* MOVIDA (16/11, S4e — o elenco do lugar), E O MOTIVO: os nomes à mão calaram
   (ELENCO_DO_LUGAR.nomesAMao = false) e eles saíam justamente na rua da cidade;
   a rua pode mudar agora, mas só por eles (s4c-normal.mjs, soOsNomesCalaram). */
const soNomes = (i) => soOsNomesCalaram({ t: PECA[i].texto, r: PECA[i].refs }, { t: RECORTE[i].texto, r: RECORTE[i].refs });
/* MOVIDA (17/11, S7c — a ida que o sistema não fez), E O MOTIVO: a frase de
   ir que o turno não levou a outro sítio ganha no NÃO PODE a linha «estou em
   X» (lugar.js, aIdaSemOSistema) — também na rua da cidade. A rua pode mudar
   agora por ela; tirada essa linha, a cena é a do recorte (ou só os nomes). */
const semAIda = (tx) => String(tx).split("\n").filter((l) => !l.includes("daqui só saio quando o sistema me mover")).join("\n");
/* (os refs da cena que guardam o hash do texto — o elencoCache, os nomes
   pendentes — mudam com a linha; a régua é o texto sem ela, e as linhas da cena) */
const soAIda = (i) => PECA[i].texto.includes("daqui só saio quando o sistema me mover")
  && (semAIda(PECA[i].texto) === RECORTE[i].texto || JSON.stringify(soACena({ t: semAIda(PECA[i].texto) }).linhas) === JSON.stringify(soACena({ t: RECORTE[i].texto }).linhas)
    /* a ida junta-se aos nomes que calaram (casos 275 e 281: a linha EM CENA
       entra, e o teto deixa a QUEM CARREGA de fora — a regra do teto) */
    || (() => { const a = semAIda(PECA[i].texto).split("\n"), b = RECORTE[i].texto.split("\n"); return a.filter((l) => !b.includes(l)).every((l) => /^EM CENA\s/.test(l)); })());
t("S4c: a cena muda só onde há sítio, fora dos muros, masmorra ou estrada (na rua da cidade, só os nomes à mão que calaram, ou a ida sem o sistema)", IDX_S4C.every((i) => !cenaMudou(i) || soNomes(i) || soAIda(i) || !!(CASOS[i].estado && (CASOS[i].estado.lugar || CASOS[i].estado.jornada || CASOS[i].estado.masmorra || !CASOS[i].estado.cidadeAtual))), IDX_S4C.filter((i) => cenaMudou(i) && !soNomes(i) && !soAIda(i) && !(CASOS[i].estado && (CASOS[i].estado.lugar || CASOS[i].estado.jornada || CASOS[i].estado.masmorra || !CASOS[i].estado.cidadeAtual))).slice(0, 5).join(","));
/* 17/11: com combate aberto, a ida sem o sistema cala (lugar.js, naLuta) — em dois casos de luta ela tomava o lugar do QUEM na luta agora */
const IDX_LUTA = CASOS.map((k, i) => (k.estado && k.estado.combate ? i : -1)).filter((i) => i >= 0);
t("na luta, a linha da ida nunca entra na pauta (" + IDX_LUTA.length + " casos de luta)", IDX_LUTA.length > 0 && IDX_LUTA.every((i) => !String(PECA[i].texto || "").includes("daqui só saio quando o sistema me mover")), IDX_LUTA.filter((i) => String(PECA[i].texto || "").includes("daqui só saio quando o sistema me mover")).join(","));
t("S4: na jornada a linha EM CENA da peça nunca traz quem o recorte não trazia (só tira a cidade)", PECA.every((f, i) => { if (!DE_S4(i)) return true; /* S4c: o grupo («com você») cabe quando os nomes à mão saem — não é gente da cidade */ const nomes = (tx) => ((String(tx).split("\n").find(linhaEmCena) || "").replace(/[^·;]*\(com você\)/g, "").match(/[A-ZÁÉÍÓÚ][\wÀ-ú]+(?: [A-ZÁÉÍÓÚo][\wÀ-ú]+)*(?= \()/g) || []); const a = nomes(RECORTE[i].texto); return nomes(f.texto).every((n) => a.includes(n)); }));
t("as portas na mesma ordem onde a cena não mudou (calou, setPersonagem, pushMsgs com a foto dos refs)", PECA.every((f, i) => cenaMudou(i) || JSON.stringify(f.portas) === JSON.stringify(RECORTE[i].portas)));
t("os que estouram estouram igual (6, com a mesma mensagem)", PECA.filter((f) => f.erro).length === 6 && PECA.every((f, i) => f.erro === RECORTE[i].erro));

sec("3. O que os casos percorrem");
let comPush = 0, comCalou = 0, comFicha = 0;
for (const f of PECA) {
  if (f.portas.some((p) => p[0] === "pushMsgs")) comPush++;
  if (f.portas.some((p) => p[0] === "calou")) comCalou++;
  if (f.portas.some((p) => p[0] === "setPersonagem")) comFicha++;
}
const vivos = {};
for (const f of PECA) for (const s of Object.keys(f.pautaObj || {})) vivos[s] = (vivos[s] || 0) + 1;
/* MOVIDA (29/10, trilha B): ENTRETANTO (foraDeCena) e O QUE VOLTA (volta)
   ganharam os casos de cobertura (pauta-bloco.mjs, COBERTURA) e saem da
   lista. FORMA fica, e o motivo antigo («pedem um mundo com mais estrada»)
   era palpite: nenhum sítio da pauta escreve a secção — a forma da cena vai
   ao Narrador em envelope ([A FORMA DESTA CENA], no pedido). A asserção de
   baixo o diz: no dia em que um caso a pisar, ela sai daqui.
   MOVIDA (29/10, o boato que se confirma): e O BOATO — quem a escreve não é
   esta peça, é a do pedido (motor/pedido-do-turno.js#comOBoato, depois da
   pauta), e a prova dela é teste-boatos.mjs §9–§10.
   MOVIDA (14/11, QQ · Q3): e O CASO e o veto dele (quadro, vetoDoCaso) —
   escreve-os esta peça, mas só com uma quest do esqueleto aberta e com
   cartas (osQuadrosDoEstado), e nenhum dos casos gravados ou de cobertura a
   tem; o dourado ficou byte a byte o de antes (secção 1). A prova dela, com
   uma campanha de mistério pela mesma aPautaDoTurno, é
   teste-quadro-fiacao.mjs §8, e a medida contra o teto a §9. */
/* MOVIDA (16/11, S4e — o elenco do lugar): e NOMES À MÃO — a secção calou de
   propósito (elenco-do-lugar.js, ELENCO_DO_LUGAR.nomesAMao = false): quem
   atende um sítio é o figurante que o sistema escala e põe na tela, e quem
   passa na rua não tem nome. A prova é teste-elenco-do-lugar.mjs §1. */
/* MOVIDA (16/11, V10 — o cartão da sessão): e DA ÚLTIMA VEZ — a secção só
   se escreve no primeiro turno depois de reabrir a campanha (o bilhete
   daUltimaVez, que o load enche e a pauta zera), e nenhum dos casos
   gravados é um turno de volta; o dourado fica byte a byte o de antes. A
   prova dela pela mesma aPautaDoTurno, e a medida contra o teto, é
   teste-registro-da-sessao.mjs (a secção «a linha da volta na pauta»). */
/* MOVIDA (21/11, a nona sessão do Mestre vivo): e O FATO DESTE TURNO — a secção só se escreve
   pelo canal de um turno quando o veredito da troca decide (aplicada ou negada), e nenhum dos
   casos gravados tem troca; o dourado fica byte a byte o de antes. A prova dela (a 1.ª linha,
   de ferro, dentro do teto) é teste-mestre-vivo-sessao-9.mjs §10. */
/* MOVIDA (22/11, a décima terceira sessão do Mestre vivo, E1): e O MUNDO FECHADO (maoFechada) — a
   secção só se escreve pelo canal de um turno, e quem a põe é o envio do App com a chave do Mestre
   vivo (oMundoFechadoDoTurno); nenhum dos casos gravados a tem, e o dourado fica byte a byte o de
   antes. A prova dela (a linha, a prio e o que ela tira numa pauta cheia, medido nas 138 pautas
   reais da 6.ª e 7.ª sessões) é teste-mestre-vivo-sessao-13.mjs, E1. */
/* MOVIDA (27/11, Lote A da 18.ª): e A MÃO (mao) — como o mundo fechado, só se escreve pelo canal de um
   turno, e quem a põe é o envio do App com a chave do Mestre vivo (aMaoDoTurno); nenhum dos casos gravados
   a tem, e o dourado fica byte a byte o de antes. A prova dela é teste-a-mao-do-turno.mjs. */
/* MOVIDA (02/12, Pacote B do lote da 21.ª): e O BALANÇO (balanco) — como a mão, só se escreve pelo canal de
   um turno, e quem a põe é o envio do App com a chave do Mestre vivo (oBalancoDoTurno); nenhum dos casos
   gravados a tem, e o dourado fica byte a byte o de antes. A prova dela é teste-o-balanco-do-turno.mjs. */
/* MOVIDA (03/12, Pacote D do lote da 21.ª): e A RESOLUÇÃO (resolucao) — o fato do encontro, de ferro, só se
   escreve pelo canal de um turno, e quem o põe é o App (oFatoDoEncontro); nenhum dos casos gravados o tem, e o
   dourado fica byte a byte o de antes. A prova dela é teste-a-resolucao-a-vista.mjs. */
/* MOVIDA (03/12, Pacote H do lote da 21.ª): e A HISTÓRIA (premissa) — a premissa da quest só se escreve pelo
   canal de um turno, e quem a põe é o balanço do turno no envio do App; nenhum dos casos gravados a tem, e o
   dourado fica byte a byte o de antes. A prova dela é teste-o-balanco-do-turno.mjs (§10). */
/* MOVIDA (03/12, Pacote K do lote da 21.ª): e O QUE FECHA (fecha) — os caminhos do «ou» que fecham o passo só
   se escrevem com o esqueleto das quests da biblioteca (como O CASO, `quadro`), e nenhum dos casos gravados o
   tem; o dourado fica byte a byte o de antes. A prova dela é teste-a-quest-ate-o-fim.mjs (§4) e
   teste-quadro-fiacao.mjs (§8, O CASO não sai por ela). */
/* MOVIDA (14/12, etapa AT2b): e A JOGADA (jogada) — o fato de quem agiu por conta própria só se escreve pelo canal
   de um turno, e quem o põe é o envio do App com a chave do Mestre vivo (aVezDoAtor); nenhum dos casos gravados o
   tem, e o dourado fica byte a byte o de antes. A prova dela é teste-a-vez-do-ator.mjs (§7 e §10). */
const FALTAM = ["forma", "boato", "quadro", "vetoDoCaso", "nomes", "ultimaVez", "fato", "maoFechada", "mao", "balanco", "resolucao", "premissa", "fecha", "jogada"];
const POUCOS = SECOES.map((s) => s.id).filter((s) => !FALTAM.includes(s) && !(vivos[s] >= 5));
t(`toda secção da pauta aparece em ≥5 casos, salvo ${FALTAM.join(", ")} (que nenhum sítio da pauta escreve)${POUCOS.length ? " — poucos: " + POUCOS.join(",") : ""}`, POUCOS.length === 0,
  SECOES.map((s) => `${s.id} ${vivos[s.id] || 0}`).join(" · "));
t(`ENTRETANTO em ${vivos.foraDeCena || 0} casos e O QUE VOLTA em ${vivos.volta || 0}, todos dos de cobertura; a FORMA em ${vivos.forma || 0}`,
  vivos.foraDeCena >= 5 && vivos.volta >= 5 && !vivos.forma && PECA.slice(0, N_CASOS).every((f) => !(f.pautaObj || {}).foraDeCena && !(f.pautaObj || {}).volta));
t(`o pushMsgs (o aliado que vai embora) em ${comPush} casos, a ficha em ${comFicha}, o calou em ${comCalou}`, comPush >= 4 && comFicha >= 4 && comCalou >= 5);
/* MOVIDA (15/12, Pacote AQ, etapa B — a história tem orçamento próprio), E O MOTIVO: a pauta passou a ter duas partes, a lei
   no TETO_DA_PAUTA e o resgate da história (rumo, fecho, coração) num orçamento à parte (pauta.js#A_HISTORIA_RESGATADA); o
   texto do dourado pode passar de 1400 pelo que a história resgatou. A asserção guarda a parte da lei (pauta.js#textoDaLei),
   que continua em 1400, em todos os casos da peça; e o texto inteiro, no teto mais o orçamento. */
t("a parte da lei nunca passa do teto da pauta (TETO_DA_PAUTA, que não mexeu: 1400), e o texto não passa do teto mais o orçamento da história",
  TETO_DA_PAUTA === 1400 && PECA.every((f) => f.tamLei == null || f.tamLei <= TETO_DA_PAUTA) && D.fotos.every((f) => f.tam <= TETO_DA_PAUTA + A_HISTORIA_RESGATADA.orcamento));

const MORDIDAS_DO_RECORTE = [
  ["o sino que não se apaga", `p = porNaPauta(p, "momento", sinoDoTurnoRef.current); sinoDoTurnoRef.current = "";`, `p = porNaPauta(p, "momento", sinoDoTurnoRef.current);`],
  ["o veto do juiz no turno de agora (sem o +1)", `vetosParaAPauta(vetosDoJuizRef.current, { turno: turnoDeRegistroRef.current + 1,`, `vetosParaAPauta(vetosDoJuizRef.current, { turno: turnoDeRegistroRef.current,`],
  ["o crime que não se limpa", `          crimeDoTurnoRef.current = null;\n`, ``],
  ["o fecho sorteado por outra semente", `"|fecho|" + turnoDeRegistroRef.current`, `"|fecho|" + (turnoDeRegistroRef.current + 1)`],
  ["a cobrança sem a nota", "notaRef.current = `${notaRef.current ? notaRef.current + \"\\n\" : \"\"}${envelopeDoMundo(r)}`;", ""],
  ["a economia sem a cidade", `envelopeDoComercio(cidadeDoMapa(cidadeAtualRef.current), diaRef.current)`, `envelopeDoComercio(null, diaRef.current)`],
  ["o EM CENA antes do cederNaCena (a ordem trocada)", `      p = cederNaCena(p, { luta: !!combateRef.current, masmorra: !!masmorraRef.current, arredores: fora });`, `      p = cederNaCena(pautaComEmCena(p, montarEmCena(contextoDoEmCena(acaoDoTurno, aqui)), { luta: !!combateRef.current, turno: turnoDeRegistroRef.current + 1 }), { luta: !!combateRef.current, masmorra: !!masmorraRef.current, arredores: fora });`],
  ["o aliado que vai embora sem dizer", "    pushMsgs([{ autor: \"sistema\", texto: `${quem} pegou as coisas dele e foi embora.` }]);\n", ""],
  ["a vista da luta sem os golpes da rodada", `golpes: gR && gR.rodada === (cV.rodada || 1) - 1 ? gR.golpes : [] });`, `golpes: [] });`],
  ["quem é: a ficha que não espera a vez", `ultimas: q.ultimas, cenas: q.cenas,`, `ultimas: {}, cenas: {},`],
];

/* a catraca teste-assercoes-de-texto proíbe suíte que leia src/motor/: o que
   a peça promete morde-se pelo lado de fora — o recorte mordido no mesmo
   ponto, ou a peça chamada com a porta/o estado de outro jeito */
const MORDIDAS_DO_CONTRATO = [
  ["a escrita que chega ao App DEPOIS de ele ter a palavra (o pushMsgs vê os refs)", "recorte", [
    ["mem[quem] = { ...mem[quem], saiu: true };\n    aliadosRef.current = mem;\n", "mem[quem] = { ...mem[quem], saiu: true };\n"],
    ["pegou as coisas dele e foi embora.` }]);\n", "pegou as coisas dele e foi embora.` }]);\n    aliadosRef.current = mem;\n"]]],
  ["o calou que não devolve a lista vazia", "recorte", [[`} catch (e) { return calou("pessoasDaCena", e); }`, `} catch (e) { calou("pessoasDaCena", e); return undefined; }`]]],
  ["o App que não recebe o que a pauta escreveu (sem portas.aplicar)", "peca", (e, en, p) => aPautaDoTurno(e, en, { ...p, aplicar: undefined })],
  ["o render que não vem (vale o do estado)", "peca", (e, en, p) => aPautaDoTurno({ ...e, render: {} }, en, p)],
  ["o campo ausente que chega nulo em vez do valor de partida", "peca", (e, en, p) => aPautaDoTurno({ ...Object.fromEntries(Object.keys(REFS_DA_PAUTA).map((c) => [c, null])), ...Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined)) }, en, p)],
];
/* as quinze de uma vez (as do recorte e as do contrato), e as asserções na ordem de sempre */
const IDX = PARA_MORDER.map((k) => k.i);
const CONTAS = await morderEmParalelo(ONDE, [
  ...MORDIDAS_DO_RECORTE.map(([, de, para]) => ({ lado: "recorte", trocas: [[de, para]], casos: IDX })),
  ...MORDIDAS_DO_CONTRATO.map(([, lado, x]) => (lado === "recorte" ? { lado, trocas: x, casos: IDX } : { lado, peca: x, casos: IDX })),
]);
sec(`4. A prova morde: o recorte mordido muda fotos (em ${PARA_MORDER.length} casos)`);
const MORDEU_R = {};
MORDIDAS_DO_RECORTE.forEach(([nome], j) => {
  const n = CONTAS[j];
  MORDEU_R[nome] = n;
  t(`${nome}: ${n} fotos mudam`, n > 0);
});

sec("5. A prova vê o que a peça promete (sem ler o texto dela: chamada e recorte mordido)");
const MORDEU_P = {};
MORDIDAS_DO_CONTRATO.forEach(([nome], j) => {
  const n = CONTAS[MORDIDAS_DO_RECORTE.length + j];
  MORDEU_P[nome] = n;
  t(`${nome}: ${n} fotos mudam`, n > 0);
});

sec("6. O estado não se muta");
const fundo = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { Object.freeze(x); for (const v of Object.values(x)) fundo(v); } return x; };
let iguais = 0, intactos = 0;
const mods = await osModulos(D.imports);
for (const [i, k] of CASOS.entries()) {
  const antes = JSON.stringify(k.estado);
  const congelado = fundo({ ...JSON.parse(antes), render: JSON.parse(JSON.stringify(k.render)) });
  let r = null, erro = null;
  semearACasa("pauta|" + k.i);
  try { r = aPautaDoTurno(congelado, { frase: k.frase }, {}); } catch (e) { erro = String(e && e.message); }
  const { render, ...sem } = congelado; void render;
  if (JSON.stringify(sem) === antes) intactos++;
  if ((erro === null) === (PECA[i].erro === null) && (!r || JSON.stringify(r.pauta) === JSON.stringify(PECA[i].pautaObj))) iguais++;
}
t(`sobre o estado congelado até ao fundo, a peça dá a mesma pauta (${iguais}/${N_DA_PAUTA}) — nada se escreve por dentro do que entrou`, iguais === N_DA_PAUTA);
t(`e o estado que entrou sai como entrou (${intactos}/${N_DA_PAUTA})`, intactos === N_DA_PAUTA);
t("as escritas voltam inteiras, e só nos campos que a tabela diz que a pauta escreve", PECA.every((f) => !f.ret || Object.keys(f.ret.escritas).every((c) => REFS_DA_PAUTA[c] && REFS_DA_PAUTA[c].escreve)));
t("o que o aplicar recebeu, somado, é o que volta em escritas", PECA.every((f) => !f.ret || JSON.stringify([...new Set(f.aplicados)].sort()) === JSON.stringify(Object.keys(f.ret.escritas).sort())));

sec("7. O lixo não a derruba, e a mesma entrada dá a mesma pauta");
for (const [nome, args] of [["tudo nulo", [null, null, null]], ["nada", []], ["estado vazio", [{}, { frase: "olho em volta" }, {}]], ["entrada que é texto", [{}, "ataco", {}]], ["portas que são lixo", [{}, {}, { calou: 5, pushMsgs: "x", aplicar: null }]], ["render que é lixo", [{ render: 7 }, {}, {}]]]) {
  let r = null, erro = null;
  try { r = aPautaDoTurno(...args); } catch (e) { erro = e.message; }
  t(`${nome}: devolve pauta e escritas`, !erro && r && r.pauta && typeof r.pauta === "object" && r.escritas && typeof r.escritas === "object", erro);
}
{
  const k = CASOS.find((x) => x.i === 202);
  const um = (sorte) => JSON.stringify(aPautaDoTurno({ ...JSON.parse(JSON.stringify(k.estado)), render: k.render }, { frase: k.frase, sorte }, {}));
  semearACasa("x"); const a = um(); semearACasa("x"); const b = um();
  t("duas vezes o mesmo caso com a mesma sorte da casa: a mesma pauta e as mesmas escritas", a === b);
  /* a sorte injetada manda, e a da casa volta ao que era no fim */
  /* a casa semeada de dois jeitos diferentes, e a mesma sorte injetada: o mesmo resultado */
  semearACasa("p"); const comA = um(rng(hashSemente("semente-a")));
  semearACasa("q"); const comA2 = um(rng(hashSemente("semente-a")));
  t("com entrada.sorte semeada, a mesma semente dá a mesma pauta — seja qual for a sorte da casa", comA === comA2);
  const varia = CASOS.filter((x) => x.i >= N_GRAVADOS && x.i % 10 === 1).some((x) => {
    const r1 = JSON.stringify(aPautaDoTurno({ ...JSON.parse(JSON.stringify(x.estado)), render: x.render }, { frase: x.frase, sorte: rng(hashSemente("a")) }, {}).pauta);
    const r2 = JSON.stringify(aPautaDoTurno({ ...JSON.parse(JSON.stringify(x.estado)), render: x.render }, { frase: x.frase, sorte: rng(hashSemente("b")) }, {}).pauta);
    return r1 !== r2;
  });
  t("e a sorte entra mesmo: outra semente muda a pauta em algum caso (o aliado que fala)", varia);
}

sec("8. As tabelas são as do App");
const campos = Object.values(D.refs).map((r) => r.campo).sort();
/* MOVIDA (10/11, CB lote 2), E O MOTIVO: o recorte do App é de um commit fixo
   (o dourado), e um campo que a pauta passou a ler DEPOIS dele não pode estar
   lá. `pautaDeUmTurno` (PAUTA_DE_UM_TURNO, o canal de um turno) nasceu na
   peça; os 275 casos não o trazem e a pauta sem ele é byte a byte a de antes
   (secção 1). A intenção fica: nenhum campo na tabela que não seja do recorte
   ou desta lista, cada um com o seu porquê. */
/* MOVIDA (14/11, QQ · Q3), pelo mesmo motivo: `quadro` (a memória das cartas
   de pista, campo novo do save) nasceu depois do recorte; a pauta lê-o para
   O CASO, e os casos do dourado não o trazem (a pauta sem ele é a de antes). */
const NASCIDOS_DEPOIS_DO_RECORTE = Object.freeze({
  pautaDeUmTurno: "CB lote 2: o canal de um turno (o encontro da estrada deixou de ir emprestado pelo crime)",
  quadro: "QQ · Q3: a memória do quadro da quest (O CASO na pauta)",
  /* MOVIDA (16/11, V10), pelo mesmo motivo: o bilhete da volta nasceu depois do recorte */
  daUltimaVez: "V10: a linha «Da última vez…» do primeiro turno da volta (DA ÚLTIMA VEZ na pauta)",
});
t("REFS_DA_PAUTA tem um campo por ref do recorte, mais os nascidos depois dele (com o porquê), e mais nenhum", JSON.stringify(Object.keys(REFS_DA_PAUTA).filter((c) => !NASCIDOS_DEPOIS_DO_RECORTE[c]).sort()) === JSON.stringify(campos) && Object.keys(NASCIDOS_DEPOIS_DO_RECORTE).every((c) => REFS_DA_PAUTA[c] && !campos.includes(c)));
t("cada campo diz o ref do App, se o save o guarda e se a pauta o escreve", Object.entries(D.refs).every(([ref, r]) => REFS_DA_PAUTA[r.campo].ref === ref && REFS_DA_PAUTA[r.campo].salvo === r.salvo && REFS_DA_PAUTA[r.campo].escreve === r.escreve));
t(`o campo é o do save quando o save o guarda (contRef → contadores, aberturaMundoRef → abertura, elencoSaveRef → elenco)`, REFS_DA_PAUTA.contadores.ref === "contRef" && REFS_DA_PAUTA.abertura.ref === "aberturaMundoRef" && REFS_DA_PAUTA.elenco.ref === "elencoSaveRef");
const padroesDoApp = osPadroes(D, mods);
t("o valor de partida de cada campo é o do useRef do App", Object.entries(D.refs).every(([ref, r]) => JSON.stringify(REFS_DA_PAUTA[r.campo].padrao()) === JSON.stringify(padroesDoApp[ref]())));
t("o valor de partida nasce novo a cada pedido (não é o mesmo objeto)", REFS_DA_PAUTA.cobradas.padrao() !== REFS_DA_PAUTA.cobradas.padrao());
t(`RENDER_DA_PAUTA é o estado React que o recorte lê (${RENDER_DA_PAUTA.join(", ")})`, JSON.stringify([...RENDER_DA_PAUTA].sort()) === JSON.stringify(D.render.filter((n) => n !== "setPersonagem").sort()));
{
  /* o mercado do render manda: o App passa o do último render, e é ele que a pauta lê */
  const compra = CASOS.filter((x) => x.i >= N_GRAVADOS && /quanto custa|compro/.test(x.frase || "") && x.estado.cidadeAtual && !x.estado.masmorra);
  const mudou = compra.filter((k) => {
    semearACasa("m"); const comVazio = aPautaDoTurno({ ...JSON.parse(JSON.stringify(k.estado)), render: { ...k.render, mercadoAqui: [] } }, { frase: k.frase }, {});
    semearACasa("m"); const semNada = aPautaDoTurno({ ...JSON.parse(JSON.stringify(k.estado)), render: k.render }, { frase: k.frase }, {});
    return JSON.stringify(comVazio.pauta) !== JSON.stringify(semNada.pauta);
  }).length;
  t(`o mercadoAqui do render, quando vem, é o que a pauta lê; sem ele, refaz-se (${mudou} de ${compra.length} compras mudam com a banca vazia)`, compra.length > 0 && mudou > 0);
}

console.log(`(as mordidas do recorte: ${Object.entries(MORDEU_R).map(([k, v]) => `${k} ${v}`).join(" · ")})`);
sec("9. O canal de um turno (CB lote 2) — o encontro já não vai emprestado pelo crime");
{
  /* CB lote 2 (10/11): `pautaDeUmTurno` ({ acabou, naoPode }) é consumido no
     sítio do crime, com as mesmas secções, uma vez só, e limpo. */
  /* 21/11 (a nona sessão do Mestre vivo): o canal ganhou «fato» — a troca que o sistema decidiu,
     a 1.ª linha da pauta (FATO DESTE TURNO, de ferro). A intenção que fica: o canal só escreve
     em secções que a pauta já tem, e nenhum bloco estático nasce dele. */
  /* 22/11 (a décima terceira sessão do Mestre vivo, E1): e «maoFechada» — o mundo fechado, o veto de todo turno
     em que nada mudou de mão. A intenção continua: só secções que a pauta já tem (SECOES), nenhum bloco estático */
  /* MOVIDA (27/11, Lote A da 18.ª): e a mão do turno (mao) — o fecho, a reação que espera e a dívida que mudou */
  /* MOVIDA (02/12, Pacote B do lote da 21.ª): e o balanço do turno (balanco) — o que a frase pediu e o
     sistema não fez, e o paradeiro de quem ela nomeia. A intenção continua: só secções que a pauta já
     tem (SECOES, onde «DE FATO» nasceu com ferro 2 dentro do TETO_DA_PAUTA), nenhum bloco estático */
  /* MOVIDA (03/12, Pacote D do lote da 21.ª): e a resolução do encontro (resolucao) — o que o sistema resolveu
     no encontro, que em ACABOU DE (prio 3) o teto cortava. A intenção continua: só secções que a pauta já tem
     (SECOES, onde a resolução nasceu com ferro 1 dentro do TETO_DA_PAUTA), nenhum bloco estático */
  /* MOVIDA (03/12, Pacote H do lote da 21.ª): e a premissa da quest (premissa, A HISTÓRIA) — o começo do gancho, o
     passo de agora e quem é quem, sem ferro. A intenção continua: só secções que a pauta já tem (SECOES), nenhum
     bloco estático */
  /* MOVIDA (14/12, etapa AT2b): e a jogada (jogada, rótulo ACABOU DE) — o fato de quem agiu por conta própria, que em
     ACABOU DE (prio 3) o teto cortava em todo turno dos saves reais. A intenção continua: só secções que a pauta já tem
     (SECOES), nenhum bloco estático */
  t("as secções do canal são as que a pauta tem para isto (o fato da troca, ACABOU DE, a jogada, NÃO PODE, o mundo fechado, a mão, o balanço, a resolução e a premissa)", JSON.stringify(PAUTA_DE_UM_TURNO.secoes) === JSON.stringify(["fato", "acabou", "jogada", "naoPode", "maoFechada", "mao", "balanco", "resolucao", "premissa"]) && PAUTA_DE_UM_TURNO.secoes.every((x) => SECOES.some((s) => s.id === x)));
  const j = juntarNaPautaDeUmTurno({ acabou: ["o lobo uivou"] }, { acabou: "a ponte rangeu", naoPode: ["não abra luta"], outra: ["fica de fora"] });
  t("juntar soma ao que já lá estava, sem apagar, e só as duas secções", JSON.stringify(j) === JSON.stringify({ acabou: ["o lobo uivou", "a ponte rangeu"], naoPode: ["não abra luta"] }));
  t("juntar nada dá nada, e o lixo não estoura", juntarNaPautaDeUmTurno(null, null) === null && juntarNaPautaDeUmTurno([], "x") === null && juntarNaPautaDeUmTurno({ acabou: [3, "", null] }, {}) === null);
  const base = CASOS.find((k) => !k.estado.combate) || CASOS[0];
  const correr = (extra) => { semearACasa("canal"); return aPautaDoTurno({ ...JSON.parse(JSON.stringify(base.estado)), ...extra, render: base.render }, { frase: base.frase }, {}); };
  const sem = correr({});
  const com = correr({ pautaDeUmTurno: { acabou: ["Um vulto grande cruzou a estrada à tua frente."], naoPode: ["não abra luta: o jogador ainda escolhe"] } });
  const txt = com.pauta ? textoDaPauta(com.pauta, { turno: 1 }) : "";
  t("o que o canal traz chega à pauta (ACABOU DE e NÃO PODE)", txt.includes("Um vulto grande cruzou a estrada") && txt.includes("não abra luta: o jogador ainda escolhe"));
  t("e o canal é limpo depois de lido (escreve null)", Object.prototype.hasOwnProperty.call(com.escritas, "pautaDeUmTurno") && com.escritas.pautaDeUmTurno === null);
  t("sem canal, a pauta é a de sempre e o campo não se escreve", !Object.prototype.hasOwnProperty.call(sem.escritas, "pautaDeUmTurno"));
  /* 14/12 (etapa AT2, a vez do ator): `vez` no canal — quem agiu por conta própria neste turno. O fato vai em ACABOU DE,
     e a linha dessa pessoa em A GENTE sai (a jogada substitui a vontade derivada); as outras ficam. Pela peça, em todo
     caso gravado que tem A GENTE: o nome é o de quem a linha começa (o maior prefixo que a tira).
     AT2b (14/12), asserção movida: a peça já não tira a linha — devolve `vez` (quem agiu, os nomes de quem está, o dono
     da ficha), e a troca se faz no fim da montagem (aPautaComAVez), porque só lá se sabe se a jogada cabe sem tirar
     veto. A intenção fica, provada pela peça mais a troca: sem teto (a troca, e não o corte), sai a linha de quem agiu
     e só ela, e o nome que não está não tira nada. O fato vai na secção da jogada. */
  t("o canal leva `vez`, que não é secção (nunca vira texto)", PAUTA_DE_UM_TURNO.vez === "vez" && !SECOES.some((x) => x.id === "vez"));
  {
    let provados = 0, errados = [];
    for (const k of CASOS) {
      const run = (um) => { semearACasa("vez"); return aPautaDoTurno({ ...JSON.parse(JSON.stringify(k.estado)), ...(um ? { pautaDeUmTurno: um } : {}), render: k.render }, { frase: k.frase }, {}); };
      let s0 = null; try { s0 = run(null); } catch { continue; } /* o caso que só corre com as portas do bloco (o torneio) fica para as provas dele */
      const g0 = (s0.pauta && Array.isArray(s0.pauta.gente)) ? s0.pauta.gente : [];
      if (!g0.length) continue;
      const alvo = g0[0], palavras = alvo.split(" ");
      let achou = null;
      for (let n = 1; n <= Math.min(4, palavras.length - 1) && !achou; n++) {
        const nome = palavras.slice(0, n).join(" ");
        const r0 = run({ jogada: [nome + " puxa conversa comigo por conta própria."], vez: [nome] });
        const r = { ...r0, pauta: aPautaComAVez(r0.pauta, r0.vez, { teto: 1e9 }).pauta };
        const g = (r.pauta && r.pauta.gente) || [];
        if (!g.includes(alvo)) achou = { nome, g, r, r0 };
      }
      if (!achou) { errados.push(k.frase); continue; }
      const outros = g0.filter((l) => l !== alvo && !l.startsWith(achou.nome + " "));
      const ninguem0 = run({ jogada: ["Fulano Inexistente puxa conversa comigo por conta própria."], vez: ["Fulano Inexistente"] });
      const ninguem = { pauta: aPautaComAVez(ninguem0.pauta, ninguem0.vez, { teto: 1e9 }).pauta };
      const ok1 = outros.every((l) => achou.g.includes(l)) && JSON.stringify((ninguem.pauta && ninguem.pauta.gente) || []) === JSON.stringify(g0) && (achou.r.pauta.jogada || []).some((l) => /puxa conversa comigo/.test(l)) && JSON.stringify(s0.pauta.gente) === JSON.stringify(achou.r0 ? achou.r0.pauta.gente : s0.pauta.gente);
      if (ok1) provados++; else errados.push(k.frase);
    }
    t(`a linha de A GENTE de quem agiu sai, as outras ficam, e o nome que não está não tira nada (${provados} casos com A GENTE)`, provados > 0 && !errados.length, errados);
  }
  t("é bilhete: viaja com a frase, só a pauta o lê, e o save não o guarda", CAMPOS_DO_SERVIDOR.pautaDeUmTurno && CAMPOS_DO_SERVIDOR.pautaDeUmTurno.via === "bilhete" && REFS_DA_PAUTA.pautaDeUmTurno.salvo === false && REFS_DA_PAUTA.pautaDeUmTurno.escreve === true);
}

console.log(`\n${ok} ok, ${mal} falha(s)`);

console.log(`(as mordidas do contrato: ${Object.entries(MORDEU_P).map(([k, v]) => `${k} ${v}`).join(" · ")})`);
if (mal) process.exit(1);
