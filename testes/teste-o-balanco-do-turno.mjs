/* ============================================================
   teste-o-balanco-do-turno.mjs — O BALANÇO DO TURNO (02/12/2026, Pacote B do lote da 21.ª)

   A 21.ª sessão jogada viu a prosa executar o que o sistema não executou:
   chegar à cidade de onde a ficha não saiu, pôr a falar quem estava noutra
   cidade, entregar o menino que nunca saiu de onde estava, e inventar onde
   andava a pessoa da quest. O balanço compara o retrato do mundo de quando a
   frase chegou com o de depois da fase do sistema, lê a frase pelo ouvido, e
   diz ao Narrador (DE FATO, de ferro; NÃO PODE) o que não aconteceu.

   Os casos aqui são novos (nenhum é da sessão): um mundo de prova com Vau
   Claro, Pedra Alta, Tessa em cena, Dario no grupo, Ilsa Marrom (a pessoa da
   quest, no Cais Velho), Teobaldo Junco (na Forja Velha), Morgana (morta) e
   Quirino (conhecido, sem paradeiro). Cada classe tem o par negativo: falar
   DELE, lembrar, planejar, o sistema que cumpriu, o cartão, o dado.
   ============================================================ */
import { readFileSync } from "node:fs";
import { O_BALANCO_DO_TURNO, oRetratoDoMundo, oBalancoDoTurno, oQueAindaVale } from "../src/motor/o-balanco-do-turno.js";
import { PAUTA_DE_UM_TURNO, juntarNaPautaDeUmTurno } from "../src/motor/pauta-do-turno.js";
import { porNaPauta, textoDaPauta, TETO_DA_PAUTA, secaoPorId } from "../src/pauta.js";
import { UMA_PORTA_SO } from "../src/motor/uma-porta-so.js";
import { andarOsVetos } from "../src/motor/correcao-do-juiz.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };

const B = O_BALANCO_DO_TURNO;
/* o mundo de prova */
const OUVIDO = { pessoas: [{ nome: "Tessa Ruiva", papel: "ferreira" }], grupo: ["Dario"], ausentes: [{ nome: "Ilsa Marrom", onde: "" }, { nome: "Teobaldo Junco", onde: "a Forja Velha" }, { nome: "Quirino Sal", onde: "" }, { nome: "Morgana", onde: "", morto: true }], conhecidos: [], ficha: {} };
const PASSOS = [{ quest: "q1", etapa: "e1", texto: "Ouvir Ilsa Marrom antes que parta" }];
const naCidade = (extra = {}) => oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva"], grupo: ["Dario"], passos: PASSOS, ...extra });
const naEstrada = (andado = 300) => oRetratoDoMundo({ cidade: "Vau Claro", jornada: { de: "Vau Claro", para: "Pedra Alta", totalMin: 1200, andadoMin: andado }, presentes: [], grupo: ["Dario"], passos: PASSOS });
const SABER = { abertura: { cidade: "Vau Claro", pista: { nome: "Ilsa Marrom", papel: "mãe", local: "o Cais Velho" }, principalId: "x" }, cidadeAtual: "Vau Claro" };
const LUGARES = [{ nome: "Vau Claro" }, { nome: "Pedra Alta" }, { nome: "Forja Velha" }, { nome: "Cais Velho" }];
const bal = (frase, o = {}) => oBalancoDoTurno({ frase, ouvido: OUVIDO, antes: naCidade(), depois: naCidade(), lugares: LUGARES, saber: SABER, calado: true, turno: 5, ...o });
const linhas = (r) => (r && r.pauta && r.pauta[B.secao]) || [];
const vetos = (r) => (r && r.pauta && r.pauta.naoPode) || [];
const tudo = (r) => [...linhas(r), ...vetos(r)].join(" | ");

sec("1. O LUGAR — pediu um lugar, e o mundo não mudou");
{
  const r = bal("vou para Pedra Alta agora mesmo");
  t("pediu Pedra Alta e continua na taverna: a linha diz que não fui e onde estou", linhas(r).some((l) => /quis ir para Pedra Alta e não fui/.test(l) && /Taverna do Sino/.test(l) && /Vau Claro/.test(l)), tudo(r));
  t("o veto proíbe narrar a chegada", vetos(r).some((v) => /narrar que cheguei a Pedra Alta/.test(v)));
  t("a conferência recebe o destino a que não cheguei", !!r && r.conferir && r.conferir.chegadas.some((c) => c.nome === "Pedra Alta"));
  t("com o sistema calado, a mesa diz onde você continua (🧭, «você»)", !!r && r.tela.some((l) => l.startsWith("🧭") && /Você continua/.test(l)));
  const fala = bal("vou para Pedra Alta agora mesmo", { calado: false });
  t("o par: o sistema já falou na tela neste turno — a linha da mesa não se repete, a pauta continua", fala && !fala.tela.length && linhas(fala).length === 1);
  const foi = bal("vou para Pedra Alta agora mesmo", { depois: naEstrada(0) });
  t("o par: o sistema abriu a estrada (o mundo mudou) — nada a dizer do lugar", !linhas(foi).some((l) => /quis ir/.test(l)));
  const chegou = bal("vou para Pedra Alta", { depois: oRetratoDoMundo({ cidade: "Pedra Alta", presentes: [], grupo: ["Dario"] }) });
  t("o par: já está em Pedra Alta — nada", chegou === null, J(chegou));
  t("o par: «amanhã vou para Pedra Alta» é plano, não pedido de agora", bal("amanhã vou para Pedra Alta") === null);
  t("o par: o turno rolou dado — o lugar é do desfecho, não do balanço", !linhas(bal("vou para Pedra Alta", { abriu: { dado: true } })).length);
  t("o par: o turno parou num cartão — o balanço não fala", bal("vou para Pedra Alta", { abriu: { cartao: true } }) === null);
  const rua = bal("vou para Pedra Alta", { antes: naEstrada(300), depois: naEstrada(300) });
  t("na estrada, a linha diz a estrada e quanto falta (a cidade de partida não é «onde estou»)", linhas(rua).some((l) => /na estrada de Vau Claro para Pedra Alta/.test(l)) || linhas(rua).length === 0, tudo(rua));
  const volta = bal("volto para Vau Claro", { antes: naEstrada(300), depois: naEstrada(300) });
  t("na estrada, pedir a cidade de onde saí não é estar nela: continuo na estrada", linhas(volta).some((l) => /quis ir para Vau Claro e não fui: continuo na estrada/.test(l)), tudo(volta));
  const ate = bal("vou até onde Ilsa Marrom está");
  t("«até onde X está»: o lugar é o da pessoa, com o paradeiro dela", linhas(ate).some((l) => /onde Ilsa Marrom está/.test(l) && /Cais Velho/.test(l)), tudo(ate));
}

sec("2. A GENTE — falar ou agir com quem não está");
{
  const r = bal("Ilsa, me conte o que viu no cais");
  t("o vocativo a quem está longe: «não está aqui», com o paradeiro pelo que sei", linhas(r).some((l) => /Ilsa Marrom não está aqui \(pelo que sei, anda no Cais Velho\)/.test(l)), tudo(r));
  t("o veto: ela não aparece nem fala nesta cena", vetos(r).some((v) => /Ilsa Marrom aparecer, falar ou agir/.test(v)));
  t("o passo da quest que a nomeia não se dá por feito", vetos(r).some((v) => /dar por feito o passo «Ouvir Ilsa Marrom/.test(v)));
  t("a tela é a da porta única («🤝 … não está aqui.»), só com o sistema calado", r.tela.includes(UMA_PORTA_SO.tela.ausente.replace("{Nome}", "Ilsa Marrom")));
  t("a conferência recebe a ausente (para podar a fala e a ação dela)", r.conferir.ausentes.some((a) => a.nome === "Ilsa Marrom" && !a.soFala));
  const tb = bal("falo com Teobaldo Junco sobre o preço");
  t("o paradeiro sai do posto que a presença conhece (a Forja Velha)", linhas(tb).some((l) => /Teobaldo Junco não está aqui \(pelo que sei, anda na Forja Velha\)/.test(l)), tudo(tb));
  const mo = bal("Morgana, me responda!");
  t("a morta: «morreu: ninguém me responde»", linhas(mo).some((l) => /Morgana morreu: ninguém me responde/.test(l)) && vetos(mo).some((v) => /Morgana aparecer ou falar: morreu/.test(v)), tudo(mo));
  const sobre = bal("falo com Tessa sobre a Ilsa");
  t("o par: falar COM quem está SOBRE quem não está — Tessa não ganha linha, Ilsa só o paradeiro", !/Tessa Ruiva não está/.test(tudo(sobre)) && linhas(sobre).some((l) => /^Ilsa Marrom: pelo que sei/.test(l)), tudo(sobre));
  t("e a ausente de quem só se fala perde só a FALA na prosa (soFala)", sobre.conferir.ausentes.some((a) => a.nome === "Ilsa Marrom" && a.soFala));
  t("o par: falar com quem está — nada", bal("falo com Tessa Ruiva sobre a forja") === null);
  const lembro = bal("lembro de Ilsa Marrom quando eu era criança");
  t("o par: a lembrança não é ato — nenhuma linha de «não está aqui»", !/não está aqui/.test(tudo(lembro)));
  const des = bal("falo com Bartolomeu sobre o porto");
  t("o nome que ninguém tem: «ninguém aqui se chama», e o veto de não o pôr em cena", linhas(des).some((l) => /ninguém aqui se chama Bartolomeu/.test(l)) && vetos(des).some((v) => /alguém chamado Bartolomeu/.test(v)), tudo(des));
  t("o par: a exclamação com maiúscula não é gente («Deuses, que dia!»)", !/ninguém aqui se chama/.test(tudo(bal("Deuses, que dia!"))));
  const dario = bal("Dario, me ajuda aqui");
  t("o par: quem é do grupo está comigo — nada", dario === null, J(dario));
}

sec("3. A COMPANHIA — levar quem não está comigo a quem não está aqui");
{
  const r = bal("levo Teobaldo Junco de volta para a Ilsa");
  t("levar quem não está comigo: a entrega não aconteceu, e onde ele anda", linhas(r).some((l) => /quis levar Teobaldo Junco/.test(l) && /Teobaldo Junco não está comigo/.test(l) && /a entrega não aconteceu/.test(l)), tudo(r));
  t("o veto proíbe narrar a entrega", vetos(r).some((v) => /narrar Teobaldo Junco comigo ou entregue/.test(v)));
  t("a conferência recebe a companhia que não há e as duas ausências", r.conferir.companhia.some((c) => c.nome === "Teobaldo Junco") && r.conferir.ausentes.some((a) => a.nome === "Ilsa Marrom"));
  t("a tela diz que ele não está com você", r.tela.some((l) => /Teobaldo Junco não está com você/.test(l)));
  const comigo = oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva", "Teobaldo Junco"], grupo: ["Dario"] });
  const semV = bal("levo Teobaldo Junco de volta para a Ilsa", { depois: comigo });
  t("com ele comigo e ela longe: a falta é a dela", linhas(semV).some((l) => /Ilsa Marrom não está aqui/.test(l) && /a entrega não aconteceu/.test(l)) && !semV.conferir.companhia.length, tudo(semV));
  const todos = oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Cais Velho" }, presentes: ["Ilsa Marrom", "Teobaldo Junco"], grupo: [] });
  t("o par: os dois em cena (o sistema cumpriu) — nada", bal("levo Teobaldo Junco de volta para a Ilsa", { depois: todos }) === null);
  t("o par: planejar a entrega não é pedi-la agora", !/entrega/.test(tudo(bal("amanhã levo Teobaldo Junco para a Ilsa"))));
}

sec("4. O PARADEIRO — onde anda quem a frase nomeia, pelo que o herói sabe");
{
  const r = bal("Onde está Ilsa Marrom agora?");
  t("a pergunta ao Mestre: o paradeiro pelo que sei, e o passo da quest na mesma linha", linhas(r).some((l) => /^Ilsa Marrom: pelo que sei, anda no Cais Velho; o que tenho a fazer: Ouvir Ilsa Marrom/.test(l)), tudo(r));
  t("o veto proíbe pô-la noutro lugar", vetos(r).some((v) => /pôr Ilsa Marrom noutro lugar que não no Cais Velho/.test(v)));
  const longe = bal("Onde está Ilsa Marrom agora?", { saber: { ...SABER, cidadeAtual: "Pedra Alta" } });
  t("de outra cidade: o paradeiro diz a cidade", linhas(longe).some((l) => /anda no Cais Velho, em Vau Claro/.test(l)), tudo(longe));
  const q = bal("Onde anda o Quirino Sal?");
  t("quem ninguém sabe onde anda: «ninguém aqui sabe», e o veto de inventar", linhas(q).some((l) => /Quirino Sal: ninguém aqui sabe onde anda agora/.test(l)) && vetos(q).some((v) => /inventar onde Quirino Sal está/.test(v)), tudo(q));
  const tessa = bal("Onde está Tessa Ruiva?");
  t("o par: quem está em cena não tem paradeiro a dizer", tessa === null, J(tessa));
}

sec("5. O LIVRO — a mentira não vira memória (o veto vive alguns turnos)");
{
  const r = bal("Ilsa, me conte o que viu no cais");
  t("o turno deixa uma entrada no livro, no formato do Juiz (alvo, linha, turno, ate)", r.vetos.length === 1 && r.vetos[0].especie === B.especie && r.vetos[0].ate === 5 + B.teto.vida);
  const livro = andarOsVetos([], r.vetos, { turno: 5 });
  const clique = bal("", { turno: 6, vivos: livro });
  t("no turno seguinte (um clique, sem frase), o veto continua em NÃO PODE", vetos(clique).some((v) => /Ilsa Marrom aparecer/.test(v)), J(clique));
  const veio = oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva", "Ilsa Marrom"], grupo: ["Dario"] });
  t("o par: ela chegou à cena — o veto morre (o estado já não o confirma)", bal("", { turno: 6, vivos: livro, depois: veio }) === null);
  t("o par: passada a vida, o veto morre", bal("", { turno: 5 + B.teto.vida + 1, vivos: livro }) === null);
  const lg = bal("vou para Pedra Alta");
  const livroL = andarOsVetos([], lg.vetos, { turno: 5 });
  t("o lugar a que não fui continua vetado enquanto não estou lá", oQueAindaVale(livroL, 6, naCidade()).length === 1);
  t("o par: cheguei a Pedra Alta — o veto do lugar morre", oQueAindaVale(livroL, 6, oRetratoDoMundo({ cidade: "Pedra Alta" })).length === 0);
}

sec("6. A PAUTA (o teto não cresce)");
{
  const s = secaoPorId(B.secao);
  t("a secção existe (DE FATO), de ferro nas duas primeiras linhas, no canal de um turno", !!s && s.ferro === 2 && PAUTA_DE_UM_TURNO.secoes.includes(B.secao));
  t("o pior caso da secção cabe com folga: duas linhas de ferro ≤ 190 + rótulo", 2 * (B.teto.chars + 14) < TETO_DA_PAUTA / 3);
  const longa = (n) => `linha de prova número ${n} com o comprimento de uma linha de verdade da pauta, que diz um lugar, uma pessoa ou um veto inteiro`;
  let p = {};
  for (const id of ["onde", "emCena", "quemE", "coracao", "momento", "gente", "nomes", "vetoDoJuiz", "rumo", "fecho", "economia", "acabou"]) p = porNaPauta(p, id, [longa(1), longa(2), longa(3)]);
  p = porNaPauta(p, "naoPode", [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => longa(10 + n)));
  /* o pior caso: três classes no mesmo turno (o lugar, a entrega e a gente), as linhas no corte */
  const r = bal("levo Teobaldo Junco para a Ilsa e vou para Pedra Alta");
  const pior = { [B.secao]: ["x".repeat(B.teto.chars), "y".repeat(B.teto.chars), "z".repeat(B.teto.chars)], naoPode: ["w".repeat(160), "v".repeat(160), "u".repeat(160)] };
  for (const um0 of [r && r.pauta, pior]) {
    const um = juntarNaPautaDeUmTurno(null, um0);
    let q = p;
    for (const s0 of PAUTA_DE_UM_TURNO.secoes) if (um && um[s0]) q = porNaPauta(q, s0, um[s0]);
    const txt = textoDaPauta(q, { turno: 99999 });
    t(`na pauta cheia, as duas primeiras linhas do balanço entram (${um0 === pior ? "o pior caso medido" : "o caso de três classes"}), e o teto não cresce (${txt.length}/${TETO_DA_PAUTA})`, (um[B.secao] || []).slice(0, 2).every((l) => txt.includes(l)) && txt.length <= TETO_DA_PAUTA);
  }
  const todas = [bal("vou para Pedra Alta"), bal("Ilsa, me conte"), bal("levo Teobaldo Junco para a Ilsa"), bal("Onde está Ilsa Marrom agora?"), bal("Morgana, me responda!")];
  t("toda linha cabe no corte; toda tela fala «você», nunca «tu»", todas.every((r0) => linhas(r0).every((l) => l.length <= B.teto.chars) && vetos(r0).every((v) => v.length <= 160) && r0.tela.every((l) => !/\btu\b|\bteu\b|\btua\b/.test(l))));
  t("a pauta do balanço fala na primeira pessoa e sem mecanismo (nenhum «sistema», «balanço», «veto»)", todas.every((r0) => !/sistema|balan[cç]o|veto|pauta/i.test(tudo(r0) + r0.tela.join(" "))));
}

sec("7. DETERMINISMO, IMUTABILIDADE, LIXO");
{
  const ctx = congelar({ frase: "Ilsa, me conte o que viu", ouvido: JSON.parse(J(OUVIDO)), antes: naCidade(), depois: naCidade(), lugares: LUGARES, saber: JSON.parse(J(SABER)), calado: true, turno: 5, vivos: [] });
  const r1 = oBalancoDoTurno(ctx), r2 = oBalancoDoTurno(ctx);
  t("mesma entrada, mesma saída", !!r1 && J(r1) === J(r2));
  t("nada que entra é mutado (as entradas congeladas não estouram)", !!r1);
  t("lixo dá o vazio, nunca exceção", oBalancoDoTurno(null) === null && oBalancoDoTurno({ frase: 7, depois: "x" }) === null && oRetratoDoMundo(null) === null && J(oQueAindaVale(null, null, null)) === "[]");
  t("`null` explícito nos campos não derruba", oBalancoDoTurno({ frase: "vou para Pedra Alta", leitura: null, ouvido: null, antes: null, depois: naCidade(), lugares: null, saber: null, abriu: null, um: null, vivos: null }) !== undefined);
  t("o retrato do mundo muda de chave a cada avanço na estrada", naEstrada(300).chave !== naEstrada(400).chave && naCidade().chave === naCidade().chave);
}

sec("8. A FIAÇÃO NO APP");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  t("o App importa o órgão e a conferência", /import \{ oBalancoDoTurno, oRetratoDoMundo \} from "\.\/motor\/o-balanco-do-turno\.js";/.test(app) && /conferirOBalanco/.test(app));
  t("o retrato de antes, no topo do turno, atrás da chave e no calou", /balancoAntesRef\.current = \{ frase: acao, ouvido: ouvB, retrato: retratoDoMundoAgora\(ouvB\) \};[\s\S]{0,120}calou\("o balanço · o retrato de antes", e\)/.test(app));
  t("o balanço no envio, dentro do Mestre vivo e no calou, ao canal de um turno", /if \(mestreVivoLigado\(\)\) \{[\s\S]{0,3000}?oBalancoDoTurno\(\{[\s\S]{0,1600}?porNaPautaDoTurno\(bl\.pauta\)[\s\S]{0,600}?calou\("Mestre vivo · o balanço do turno", e\)/.test(app));
  t("a conferência depois do conferente, e a prosa conferida é a que segue para o histórico", /calou\("Mestre vivo · o conferente da prosa", e\); \}\n[\s\S]{0,1600}?conferirOBalanco\(resp\.narrativa, bc,[\s\S]{0,300}?resp = \{ \.\.\.resp, narrativa: cb\.narrativa \};[\s\S]{0,400}?calou\("Mestre vivo · o balanço na prosa", e\)/.test(app));
  t("o livro anda pelo andarOsVetos do Juiz e morre com a campanha (as três limpezas)", /vetosDoBalancoRef\.current = andarOsVetos\(vetosDoBalancoRef\.current, bl\.vetos/.test(app) && (app.match(/vetosDoJuizRef\.current = \[\]; vetosDoBalancoRef\.current = \[\];/g) || []).length === 3);
  t("os refs do balanço ficam só em memória (nenhum vai ao save)", !/balancoAntes[^R]|vetosDoBalanco[^R]|balancoDoTurno[^R]/.test(app.replace(/balancoAntesRef|vetosDoBalancoRef|balancoDoTurnoRef/g, "")));
}

sec("9. O NOME QUE DOIS TÊM (03/12, Pacote G) — quem está ganha; sem nenhuma, as duas pelo que as distingue");
{
  /* duas Nadia conhecidas: uma com posto que a presença conhece, outra sem paradeiro; um Bento a mais, só um */
  const OUV2 = { ...OUVIDO, ausentes: [...OUVIDO.ausentes, { nome: "Nadia Brasa", onde: "o Moinho de Cima" }, { nome: "Nadia Ferro", onde: "" }] };
  const b2 = (frase, o = {}) => bal(frase, { ouvido: OUV2, ...o });
  const r = b2("Nadia, me conte o que você sabe da ponte");
  t("o vocativo do nome que duas têm, nenhuma em cena: a linha DE FATO diz as duas", linhas(r).some((l) => /ninguém chamado Nadia está aqui: conheço Nadia Brasa \(no Moinho de Cima\) e Nadia Ferro \(não sei onde anda\)/.test(l)), tudo(r));
  t("e não diz «X não está aqui» de nenhuma das duas (não adivinha qual)", !/Nadia (Brasa|Ferro) não está aqui/.test(tudo(r)), tudo(r));
  t("o veto: ninguém com esse nome aparece ou responde nesta cena", vetos(r).some((v) => /alguém chamado Nadia aparecer ou responder/.test(v)), tudo(r));
  t("a mesa diz que ninguém com esse nome está aqui (só com o sistema calado)", r.tela.some((l) => /^🤝 Ninguém chamado Nadia está aqui \(Nadia Brasa e Nadia Ferro\)\.$/.test(l)), J(r.tela));
  t("a conferência recebe as duas como ausentes (a prosa não as põe a falar)", ["Nadia Brasa", "Nadia Ferro"].every((n) => r.conferir.ausentes.some((a) => a.nome === n)), J(r.conferir));
  const com = b2("falo com Nadia sobre o moinho");
  t("depois de «com» (o endereço) também", linhas(com).some((l) => /ninguém chamado Nadia/.test(l)), tudo(com));
  const onde = b2("onde anda a Nadia?");
  t("a pergunta pelo paradeiro: as duas, cada uma onde anda", linhas(onde).some((l) => /Nadia Brasa \(no Moinho de Cima\)/.test(l) && /Nadia Ferro/.test(l)), tudo(onde));
  const calado = b2("Nadia, me ouça", { calado: false });
  t("o par: o sistema já falou na tela — a linha da mesa não se repete, a pauta continua", calado && !calado.tela.length && linhas(calado).some((l) => /ninguém chamado Nadia/.test(l)), tudo(calado));
  /* quem está ganha de quem não está: com a Nadia Brasa em cena, «Nadia» é ela */
  const OUV3 = { ...OUV2, pessoas: [...OUVIDO.pessoas, { nome: "Nadia Brasa", papel: "moleira" }], ausentes: [...OUVIDO.ausentes, { nome: "Nadia Ferro", onde: "" }] };
  const aqui = oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva", "Nadia Brasa"], grupo: ["Dario"], passos: PASSOS });
  const r3 = bal("Nadia, me conte o que você sabe da ponte", { ouvido: OUV3, antes: aqui, depois: aqui });
  t("o par: uma das duas em cena — é com ela que se fala, e nada se diz de ausência", !/Nadia/.test(tudo(r3)), tudo(r3));
  t("o par: o nome que só um tem segue a regra de sempre («não está aqui», com o paradeiro)", linhas(b2("Teobaldo, me ouça")).some((l) => /Teobaldo Junco não está aqui/.test(l)), tudo(b2("Teobaldo, me ouça")));
  t("o par: lembrar da Nadia não é falar com ela", b2("lembro da Nadia e da ponte velha") === null || !/ninguém chamado Nadia/.test(tudo(b2("lembro da Nadia e da ponte velha"))), tudo(b2("lembro da Nadia e da ponte velha")));
  t("o par: a palavra com maiúscula que não é nome de ninguém conhecido não vira homônimo", !/ninguém chamado/.test(tudo(b2("Deuses, que dia!"))), tudo(b2("Deuses, que dia!")));
  const dentro = linhas(r).every((l) => l.length <= B.teto.chars);
  t("a linha cabe no teto da secção (o canal tem pouco ar)", dentro, J(linhas(r).map((l) => l.length)));
}

console.log(`\n${bons} ok, ${maus} falharam`);
if (maus) process.exit(1);
