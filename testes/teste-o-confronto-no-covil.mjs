/* teste-o-confronto-no-covil.mjs (01/12/2026, lote Q — a 19.ª sessão jogada)

   A prova jogada contou «o clímax não acontece onde a quest manda». A
   bancada sem IA, com o save da própria sessão, mostrou que o cartão do
   confronto ABRE no covil — o que falhava era o resto: a frase que
   enfrentava a criatura não chegava ao cartão, e o cartão seguia o herói
   para fora do covil (à partida, «há alguma coisa na estrada à frente»).

   Por que teste-quest-fechavel estava verde com a quest travada: ele mede
   que o covil EXISTE (o servo tem posto num lugar do mapa) — não que estar
   lá abre o encontro, nem que o encontro resolvido fecha a etapa. Esta
   suíte mede o caminho, para TODA quest da biblioteca com etapa de
   confronto:
     §1 a frase diante do cartão (a família do ouvido, a perícia do
        catálogo, o alvo; nunca palavra da frase);
     §2 o cartão fora do covil, e a linha de quem quer partir;
     §3 a varredura: cada etapa de confronto do catálogo, com as de antes
        feitas — o passo diz quem e onde; no covil (e num cômodo dele) o
        cartão abre, fora não; Lutar abre a luta; a luta vencida (o
        «derrotou» que a saída da luta escreve) ou o encontro sem sangue
        (o «encontrado» que o cartão escreve) cumpre o que a etapa exige;
     §4 a fiação do App. */
import {
  oConfrontoAqui, oLivroDoEncontro, aEscolhaDoCartaoPelaFrase, oConfrontoForaDoCovil, aLinhaDoEncontroAFrente, A_FRASE_DIANTE_DO_CARTAO,
} from "../src/o-confronto-da-quest.js";
import { resolverEscolha, ESCOLHAS_DO_CONFRONTO, ESCOLHAS_DO_ENCONTRO } from "../src/encontro-na-estrada.js";
import { oPassoDaQuest } from "../src/a-quest-manda.js";
import { BIBLIOTECA_DE_QUESTS, abrirQuest, PAPEIS_DA_QUEST, oClimaxDaQuest, avancarQuest, estadoDaQuest } from "../src/biblioteca-de-quests.js";
import { garantirFactos, anotarTurno, RESOLVER_NOME } from "../src/livro-de-factos.js";
import { O_OUVIDO } from "../src/o-ouvido.js";
import { readFileSync } from "node:fs";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* um confronto como o passo o dá (o-confronto-da-quest.js lê só isto) */
const passo = (o = {}) => ({ quest: "q", etapa: "e", confronto: { papel: "fera", id: o.id || "", nome: o.nome || "Garra Lenta", quem: o.quem || "o que ronda o moinho", covil: { nome: "O Moinho Velho", cidade: "Vau Fundo" } } });
const noCovil = { lugar: "O Moinho Velho", dentroDe: "", cidade: "Vau Fundo", foraDosMuros: false };

sec("§1 a frase diante do cartão");
{
  const A = A_FRASE_DIANTE_DO_CARTAO;
  t("as famílias da tabela são do ouvido", Object.values(A.porFamilia).every((m) => Object.keys(m).every((f) => O_OUVIDO.familias.includes(f))));
  t("as escolhas da tabela existem nos cartões", Object.values(A.porFamilia.confronto).concat(Object.values(A.porPericia.confronto)).every((id) => ESCOLHAS_DO_CONFRONTO.escolhas[id])
    && Object.values(A.porFamilia.estrada).concat(Object.values(A.porPericia.estrada)).every((id) => ESCOLHAS_DO_ENCONTRO.escolhas[id]));
  t("na estrada, nenhuma frase compra o tributo (Negociar paga: fica no toque, com o veredito à vista)", !Object.values(A.porFamilia.estrada).includes("negociar"));
  const bicho = oConfrontoAqui([passo()], noCovil, {});
  const gente = oConfrontoAqui([passo({ nome: "Varr, o Cobrador", quem: "quem cobra a ponte" })], noCovil, {});
  t("lutar (sem alvo, como «ataco com tudo o que tenho»): Lutar", aEscolhaDoCartaoPelaFrase(bicho, { familia: "lutar" }) === "lutar");
  t("lutar com o alvo resolvido na criatura (pelo rótulo do cartão): Lutar", aEscolhaDoCartaoPelaFrase(bicho, { familia: "lutar", alvo: { nome: "o que ronda o moinho" } }) === "lutar");
  t("lutar com o alvo resolvido noutra pessoa da cena: a frase é com ela, o cartão fica", aEscolhaDoCartaoPelaFrase(bicho, { familia: "lutar", alvo: { nome: "Lysa", id: "npc|Lysa" } }) === null);
  t("falar com o bicho que não fala: nada (o cartão diz «não ouve»)", aEscolhaDoCartaoPelaFrase(bicho, { familia: "falar" }) === null);
  t("falar com gente: Falar", aEscolhaDoCartaoPelaFrase(gente, { familia: "convencer" }) === "negociar");
  t("a perícia do catálogo Furtividade: Espreitar", aEscolhaDoCartaoPelaFrase(bicho, { familia: "mover", pericia: "furtividade" }) === "espreitar");
  const alerta = oConfrontoAqui([passo()], noCovil, { alertas: ["q|e|fera"] });
  t("…mas não com a criatura alerta (quem já te viu não se espreita)", aEscolhaDoCartaoPelaFrase(alerta, { pericia: "furtividade" }) === null);
  t("olhar, esperar, mover sem perícia: nada (a frase segue o turno de sempre)", ["olhar", "esperar", "mover", "trocar"].every((f) => aEscolhaDoCartaoPelaFrase(bicho, { familia: f }) === null));
  t("fora da escolha, ou lixo: nada", aEscolhaDoCartaoPelaFrase({ ...bicho, fase: "resolvido" }, { familia: "lutar" }) === null && aEscolhaDoCartaoPelaFrase(null, null) === null);
  const estrada = { versao: 1, tabela: "estrada", fase: "escolha", criatura: "Lobo", ameaca: "comum", quantos: 2, inimigos: [{ nome: "Lobo" }, { nome: "Lobo" }], fala: false, quemViu: "heroi", fugaAberta: true };
  t("na estrada: lutar é Lutar; furtividade é Esconder-se; convencer não paga tributo", aEscolhaDoCartaoPelaFrase(estrada, { familia: "lutar" }) === "lutar"
    && aEscolhaDoCartaoPelaFrase(estrada, { pericia: "furtividade" }) === "esconder" && aEscolhaDoCartaoPelaFrase(estrada, { familia: "convencer" }) === null);
}

sec("§2 o cartão fora do covil, e a linha de quem quer partir");
{
  const e = oConfrontoAqui([passo()], noCovil, {});
  t("o cartão sabe a cidade do covil (campo novo)", e.quest.covilCidade === "Vau Fundo");
  t("no covil: fica", !oConfrontoForaDoCovil(e, noCovil));
  t("num cômodo do covil (o jazigo da Terra Torta): fica", !oConfrontoForaDoCovil(e, { lugar: "a cripta de baixo", dentroDe: "O Moinho Velho", cidade: "Vau Fundo" }));
  t("noutro sítio da cidade: saiu", oConfrontoForaDoCovil(e, { lugar: "A Praça", dentroDe: "", cidade: "Vau Fundo" }));
  t("um sítio com o mesmo nome noutra cidade: saiu", oConfrontoForaDoCovil(e, { lugar: "O Moinho Velho", cidade: "Outra Vila" }));
  t("o encontro da estrada não é do covil: nunca «fora»", !oConfrontoForaDoCovil({ tabela: "estrada", fase: "escolha", quest: null }, { lugar: "x" }));
  const l = aLinhaDoEncontroAFrente(e);
  t("à partida, a criatura do confronto está «à sua frente» (não «na estrada»)", /à sua frente/.test(l) && !/estrada/.test(l) && /O que ronda o moinho/.test(l), l);
  t("na estrada, a linha de sempre", /estrada/.test(aLinhaDoEncontroAFrente({ tabela: "estrada" })));
}

/* ---------------- §3 a varredura ---------------- */
const C = "Vau Fundo";
const confrontos = [];
for (const F of BIBLIOTECA_DE_QUESTS) {
  const clim = oClimaxDaQuest(F);
  const etapas = F.etapas.filter((e) => clim[e.id] && clim[e.id].hostil);
  if (!etapas.length) continue;
  /* nomes próprios que não são palavra de alcunha nenhuma («Pessoa guarda» casava
     com «a mão que guarda {passo}» e o papel resolvia na pessoa errada) */
  const NOMES = ["Abelard Vinco", "Brisa Tolo", "Caio Murta", "Dalva Quine", "Elric Sarna", "Fiona Grael", "Gaspar Ulme", "Hilda Rocim"];
  const papeis = {};
  let n = 0;
  for (const [k, d] of Object.entries(F.papeis)) {
    const tipo = (PAPEIS_DA_QUEST[d.de] || {}).tipo;
    const nome = NOMES[n++ % NOMES.length];
    papeis[k] = tipo === "lugar" ? { nome: `Casa ${k}`, cidade: C, id: `${C}|${k}` } : tipo === "item" ? { nome: `a coisa ${k}` } : { nome, cidade: C, local: `Casa de ${nome}`, id: `npc|${nome}` };
  }
  for (const etapa of etapas) confrontos.push({ F, etapa, c: clim[etapa.id], papeis });
}
sec(`§3 a varredura: ${confrontos.length} etapas de confronto em ${new Set(confrontos.map((x) => x.F.id)).size} quests da biblioteca`);
{
  const semPasso = [], naoAbre = [], abreLonge = [], semComodo = [], lutaNao = [], exigeLuta = [], exigeSemSangue = [], fechaNaLuta = [];
  for (const { F, etapa, c, papeis } of confrontos) {
    const e0 = { npcs: {}, cidadeAtual: C, lugar: { nome: "Praça", cidade: C }, personagem: { nome: "Vera", grupo: [] }, dia: 2, npcTurno: 0, factos: garantirFactos(null) };
    const R0 = abrirQuest(F, { estado: e0, papeis });
    if (!R0) { semPasso.push(F.id + ": não abre"); continue; }
    const idx = F.etapas.indexOf(etapa);
    const antes = F.etapas.slice(0, idx);
    const Rc = { ...R0, feitas: Object.fromEntries(antes.map((e) => [e.id, { dia: 1 }])), acesas: Object.fromEntries([...antes, etapa].map((e) => [e.id, 1])) };
    const ctx = (factos) => ({ estado: { ...e0, factos }, mundo: null, quests: [] });
    /* o registo como o turno o tem: com as reviravoltas que já dispararam (no
       Salvo-Conduto, a guarda É o tenente: troca_papel) — é dele que o passo sai */
    const R = avancarQuest(F, Rc, ctx(e0.factos)) || Rc;
    const p = oPassoDaQuest(F, R, ctx(e0.factos));
    if (!p || p.etapa !== etapa.id || !p.confronto) { semPasso.push(`${F.id}/${etapa.id}: ${p ? p.etapa + (p.confronto ? "" : " sem confronto") : "sem passo"}`); continue; }
    const cv = papeis[c.covil];
    const onde = { lugar: cv.nome, dentroDe: "", cidade: C, foraDosMuros: false };
    const est = oConfrontoAqui([p], onde, {});
    if (!est) { naoAbre.push(`${F.id}/${etapa.id}`); continue; }
    if (oConfrontoAqui([p], { lugar: "Praça", cidade: C }, {})) abreLonge.push(`${F.id}/${etapa.id}`);
    if (!oConfrontoAqui([p], { lugar: "um cômodo", dentroDe: cv.nome, cidade: C }, {})) semComodo.push(`${F.id}/${etapa.id}`);
    /* Lutar pela frase abre a luta (o desfecho com luta) */
    const id = aEscolhaDoCartaoPelaFrase(est, { familia: "lutar" });
    const r = id && resolverEscolha(est, id, { d20: 10 });
    if (!r || !r.desfecho || !r.desfecho.luta) lutaNao.push(`${F.id}/${etapa.id}`);
    /* a luta vencida: o «derrotou» que a saída da luta escreve (pelo id do papel) */
    const quem = (est.quest && est.quest.alvo) || RESOLVER_NOME.prefixoDoRegisto + est.quest.nome;
    const venceu = anotarTurno(e0.factos, { dia: 2, turno: 9, derrotados: [{ nome: quem, como: "morto" }] }).factos;
    const vLuta = estadoDaQuest(F, avancarQuest(F, R, ctx(venceu)) || R, ctx(venceu));
    const faltaEncontro = (v) => JSON.stringify((v && v.falta) || []).includes('"encontrou"');
    const R2 = avancarQuest(F, R, ctx(venceu));
    if (R2 && R2.feitas && R2.feitas[etapa.id]) { /* fechou: a etapa pede só a vitória */ } else if (vLuta && vLuta.etapa === etapa.id && faltaEncontro(vLuta)) exigeLuta.push(`${F.id}/${etapa.id}`);
    /* a etapa que se fecha pela vitória: fecha, ou o que ainda falta não é a
       luta (uma reviravolta pode exigir mais — no Cimo da Escada, a refém ao lado) */
    const faltaALuta = (v) => /"(derrotou|encontrou)"/.test(JSON.stringify((v && v.falta) || []));
    if (JSON.stringify(etapa.conclui).includes('"derrotou"') && !(R2 && R2.feitas && R2.feitas[etapa.id]) && (!vLuta || vLuta.etapa !== etapa.id || faltaALuta(vLuta))) fechaNaLuta.push(`${F.id}/${etapa.id}`);
    /* o encontro sem sangue (espreitou): o «encontrado» que o cartão escreve cumpre o exige */
    const semSangue = { ...est, fase: "resolvido", escolha: "espreitar", desfecho: { id: "espreitou", luta: false } };
    const livro = oLivroDoEncontro(e0.factos, semSangue, { dia: 2, turno: 9 });
    const vSem = estadoDaQuest(F, avancarQuest(F, R, ctx(livro)) || R, ctx(livro));
    if (vSem && vSem.etapa === etapa.id && faltaEncontro(vSem)) exigeSemSangue.push(`${F.id}/${etapa.id}`);
  }
  t("toda etapa de confronto tem passo com quem e onde (o covil)", semPasso.length === 0, semPasso.slice(0, 5).join(" | "));
  t("no covil, o cartão abre — em todas", naoAbre.length === 0, naoAbre.slice(0, 5).join(" | "));
  t("num cômodo do covil, também", semComodo.length === 0, semComodo.slice(0, 5).join(" | "));
  t("fora do covil, não", abreLonge.length === 0, abreLonge.slice(0, 5).join(" | "));
  t("«ataco» diante do cartão abre a luta — em todas", lutaNao.length === 0, lutaNao.slice(0, 5).join(" | "));
  t("a luta vencida cumpre o que a etapa exige (a besta em cena)", exigeLuta.length === 0, exigeLuta.slice(0, 5).join(" | "));
  t("…e a etapa que se fecha pela vitória fecha com ela", fechaNaLuta.length === 0, fechaNaLuta.slice(0, 5).join(" | "));
  t("o encontro sem sangue (Espreitar) cumpre o exige — os outros caminhos da ficha abrem depois", exigeSemSangue.length === 0, exigeSemSangue.slice(0, 5).join(" | "));
}

sec("§4 a fiação do App");
{
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  /* MOVIDA (01/12, a 20.ª sessão): a frase diante do cartão (lote Q) entrou no portão do cartão
     (oCartaoDianteDaFraseAgora), que corre antes do ouvido e, sem escolha que sirva, responde com a
     espera em vez de deixar a frase ir ao Narrador. A intenção fica: antes das portas, em calou, pelo
     que o ouvido leu e pela perícia do catálogo, marcando a escolha no cartão com a linha da tabela
     (a família e a perícia são lidas agora em o-confronto-da-quest.js#oCartaoDianteDaFrase). */
  t("a frase diante do cartão corre antes das portas, dentro de calou", /&& !combateRef\.current && oCartaoDianteDaFraseAgora\(acao\)\) return;/.test(app) && app.includes("o cartão espera · no turno"));
  const i = app.indexOf("const oCartaoDianteDaFraseAgora = (acao) => {");
  /* MOVIDA (01/12, a junção dos lotes Q e P): a frase resolvia a escolha na hora
     (`escolherNoEncontro(id)`), enquanto o ataque por frase, nascido no mesmo dia no lote P, só a
     marcava no cartão. Uma ação, uma forma: a frase MARCA (`setEscolhaNoEncontro(id)`), com a linha
     da tabela, e o botão do cartão resolve — o veredito antes do clique. A intenção da asserção (a
     frase chega ao cartão pelo que o sistema leu) fica; muda o que ela faz ao chegar. */
  t("…pelo que o ouvido leu (a família, o alvo) e a perícia do catálogo, e marca a escolha no cartão", i > 0 && /oCartaoDianteDaFrase\(ep, \{ frase: acao, leitura: r && r\.leitura \? r\.leitura : null, pericia,/.test(app.slice(i, i + 2600)) && /setEscolhaNoEncontro\(d\.marca\)/.test(app.slice(i, i + 2600)) && !/escolherNoEncontro\(/.test(app.slice(i, i + 2600)));
  t("…e a linha marcada é a da tabela (A_FRASE_DIANTE_DO_CARTAO.marcada), dita pela função pura", /linha: A_FRASE_DIANTE_DO_CARTAO\.marcada/.test(readFileSync(new URL("../src/o-confronto-da-quest.js", import.meta.url), "utf8")));
  t("o cartão do confronto fora do covil fecha (recuo, nada escrito)", /if \(ep && oConfrontoForaDoCovil\(ep, ondeDoPasso\(\)\)\) \{ pousarOEncontro\(null\); return; \}/.test(app));
  t("a partida com o cartão por decidir diz quem está à frente", /texto: aLinhaDoEncontroAFrente\(encontroPendenteRef\.current\)/.test(app) && !app.includes(`texto: "Há alguma coisa na estrada à frente: primeiro, o que você faz?"`));
  t("o cômodo tem o tipo do prédio onde está (o chão da luta)", /\(l\.dentroDe \? locs\.find\(\(x\) => x && semNome\(x\.nome\) === semNome\(l\.dentroDe\)\) : null\)/.test(app));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
