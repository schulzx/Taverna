/* teste-a-pauta-sem-repeticao.mjs (15/12/2026, Pacote AQ do lote da 21.ª — «a pauta que cabe», etapa 2)

   A pauta de um turno dizia o mesmo fato duas vezes, por órgãos diferentes, e o teto cortava o que conduz a história.
   A conferência tira a repetição (a-pauta-que-nao-se-contradiz.js#aPautaSemRepeticao), e esta suíte prova, com casos
   inventados (nenhum é de sessão) e os pares que separam os dois lados:
     1. a mão: o fecho de ferro × o veto da ficha (com troca, sem troca, a recusa, sem o fecho);
     2. a EM CENA × a lista de quem está (igual, «com você» = «comigo», rótulo a mais, lista cortada, ninguém aqui);
     3. a linha de quem não está × a lista de quem não está (alguém ausente × ninguém, o lugar a mais, o homônimo);
     4. nenhum veto perde conteúdo, a linha que fica chega, e o teto não mexeu;
     5. o motor: os turnos calmos dos estados da bancada (a medida da etapa 1) sem a repetição. */
import { aPautaSemRepeticao, A_PAUTA_SEM_REPETICAO, A_PAUTA_QUE_NAO_SE_CONTRADIZ } from "../src/a-pauta-que-nao-se-contradiz.js";
import { oVetoDaCena, O_VETO_DA_CENA } from "../src/quem-esta-aqui.js";
import { A_FICHA_DA_CENA, pautaDosAusentesDaHistoria, pautaDeQuemNaoEsta } from "../src/a-ficha-da-cena.js";
import { A_MAO_DO_TURNO } from "../src/a-mao-do-turno.js";
import { EM_CENA_TRATO } from "../src/em-cena.js";
import { textoDaPauta, oCorteDaPauta, TETO_DA_PAUTA, garantirPauta } from "../src/pauta.js";
import { osTurnos, aMedidaDoCorte } from "./medir-o-corte-da-pauta.mjs";

let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : JSON.stringify(info)) : "")); } };
const sec = (s) => console.log("\n" + s);
const _info = console.info; console.info = () => {};

const R = A_PAUTA_SEM_REPETICAO, F = A_FICHA_DA_CENA, M = A_MAO_DO_TURNO.mao;
const sr = (p, ctx) => aPautaSemRepeticao(p, ctx);
const tipos = (r) => r.repetidos.map((x) => x.tipo);

/* a cena inventada: Vau Alto, a Orla anda comigo, um barqueiro e uma pescadora; a Agnes ficou na Forja Velha */
const VETO = oVetoDaCena({ aqui: ["Orla a Ruiva (comigo)", "Tibério Cal (barqueiro)", "Moira das Redes"], bancas: ["A Sela Partida"], naoEstao: [{ nome: "Agnes Torre", onde: "a Forja Velha" }] });
const VETO_SEM_FORA = oVetoDaCena({ aqui: ["Orla a Ruiva (comigo)", "Tibério Cal (barqueiro)"], bancas: [] });
const CTX = { aqui: [{ nome: "Orla a Ruiva" }, { nome: "Tibério Cal" }, { nome: "Moira das Redes" }], fora: [{ nome: "Agnes Torre" }, { nome: "Bram Vidal" }], conhecidos: [{ nome: "Ilse Morro" }] };
const base = (mais) => garantirPauta({ onde: ["em Vau Alto (Serra Fria)"], naoPode: [VETO], rumo: ["reaja primeiro ao que eu fiz, na cara de quem está"], ...mais });

sec("1. A mão: o fecho de ferro já diz que nada muda de mão");
t("a tabela: o que fica é o fim do veto da ficha (o preço), e os fechos são os da mão do turno", F.mao.endsWith(F.maoSemAMao) && R.mao.veto === F.mao && R.mao.fica === F.maoSemAMao && R.mao.fechos.length === Object.keys(M).length);
for (const [nome, fecho] of [["sem troca (a mão fechada)", M.fechada], ["com troca (o fato feito)", M.feita], ["a recusa", M.recusada]]) {
  const r = sr(base({ mao: [fecho], naoPode: [VETO, F.mao] }), CTX);
  t(`${nome}: o veto da ficha vira só o preço`, r.pauta.naoPode.includes(F.maoSemAMao) && !r.pauta.naoPode.includes(F.mao) && tipos(r).includes("maoDuasVezes"), r.pauta.naoPode);
}
{
  const r = sr(base({ naoPode: [VETO, F.mao] }), CTX);
  t("sem A MÃO (o Mestre vivo desligado) o veto da ficha fica inteiro", r.pauta.naoPode.includes(F.mao) && !tipos(r).includes("maoDuasVezes"));
  const r2 = sr(base({ mao: ["Wilma me deve ◉ 4 desde agora"], naoPode: [VETO, F.mao] }), CTX);
  t("A MÃO que não abre pelo fecho (uma dívida solta) não tira nada do veto", r2.pauta.naoPode.includes(F.mao));
  const r3 = sr(base({ mao: [M.fechada, "a dívida entre mim e Wilma está quitada"], naoPode: [VETO] }), CTX);
  t("sem o veto da ficha, nada muda", JSON.stringify(r3.pauta.naoPode) === JSON.stringify([VETO]) && !tipos(r3).includes("maoDuasVezes"));
  const r4 = sr(base({ mao: [M.fechada], naoPode: [VETO, F.mao, F.maoSemAMao] }), CTX);
  t("o preço não vai duas vezes", r4.pauta.naoPode.filter((l) => l === F.maoSemAMao).length === 1);
}

sec("2. A EM CENA não repete a lista de quem está");
{
  const r = sr(base({ emCena: ["Tibério Cal (barqueiro)"] }), CTX);
  t("o item igual sai, e a linha vazia sai com ele", !r.pauta.emCena && tipos(r).includes("emCenaNaLista"));
  const r2 = sr(base({ emCena: [`Orla a Ruiva (${EM_CENA_TRATO.comigo})`] }), CTX);
  t("«com você» da EM CENA é o «comigo» da lista: sai", !r2.pauta.emCena);
  const r3 = sr(base({ emCena: ["Moira das Redes (pescadora)"] }), CTX);
  t("a lista diz só o nome e a EM CENA diz o papel: fica (a EM CENA diz mais)", JSON.stringify(r3.pauta.emCena) === JSON.stringify(["Moira das Redes (pescadora)"]));
  const r4 = sr(base({ emCena: ["Tibério Cal (pescador)"] }), CTX);
  t("o mesmo nome com outro papel: fica (não é a mesma frase)", r4.pauta.emCena && r4.pauta.emCena[0] === "Tibério Cal (pescador)");
  const r5 = sr(base({ emCena: ["Tibério Cal (barqueiro) · Cão da várzea ×2 (hostil); à venda, em moedas: corda ◉3 · Tibério Cal (barqueiro); a quem não tem nome: Bran (homem) · Ilse (mulher)"] }), CTX);
  t("sai só a pessoa repetida: o bicho, a venda e os nomes à mão ficam inteiros", r5.pauta.emCena && r5.pauta.emCena[0] === "Cão da várzea ×2 (hostil); à venda, em moedas: corda ◉3 · Tibério Cal (barqueiro); a quem não tem nome: Bran (homem) · Ilse (mulher)", r5.pauta.emCena);
  const r6 = sr(base({ emCena: ["Tibério Cal (barqueiro; sabe: quem rouba o pão) · Moira das Redes"] }), CTX);
  t("o «; » dentro do rótulo não parte o item, e o item igual («Moira das Redes») sai", r6.pauta.emCena && r6.pauta.emCena[0] === "Tibério Cal (barqueiro; sabe: quem rouba o pão)", r6.pauta.emCena);
  const cortado = oVetoDaCena({ aqui: ["Orla a Ruiva (comigo)", "A (a)", "B (b)", "C (c)", "Tibério Cal (barqueiro)"], bancas: [] });
  const r7 = sr(garantirPauta({ naoPode: [cortado], emCena: ["Tibério Cal (barqueiro)"] }), CTX);
  t("a lista cortada pelo teto dela («…») sem a pessoa: a EM CENA fica", cortado.includes("…") && r7.pauta.emCena && r7.pauta.emCena[0] === "Tibério Cal (barqueiro)");
  const ninguem = oVetoDaCena({ aqui: [], bancas: [] });
  const r8 = sr(garantirPauta({ naoPode: [ninguem], emCena: ["Tibério Cal (barqueiro)"] }), CTX);
  t("«aqui não há ninguém além de mim»: a EM CENA não perde ninguém", ninguem.includes(O_VETO_DA_CENA.ninguem) && r8.pauta.emCena && r8.pauta.emCena.length === 1);
  const r9 = sr(garantirPauta({ emCena: ["Tibério Cal (barqueiro)"] }), CTX);
  t("sem o veto da cena, a EM CENA fica", r9.pauta.emCena && r9.repetidos.length === 0);
  /* o veto da cena que não chega ao texto (seis linhas de ferro enchem o teto) não leva a EM CENA consigo */
  const cheia = garantirPauta({ mao: ["x".repeat(185), "y".repeat(185)], fato: ["z".repeat(400)], balanco: ["w".repeat(185), "v".repeat(185)], naoPode: [VETO], emCena: ["Tibério Cal (barqueiro)"] });
  const r10 = sr(cheia, CTX);
  t("o veto da cena cortado pelo teto: a EM CENA fica (a linha que fica tem de chegar)", !oCorteDaPauta(cheia, { turno: 99999 }).cand.find((x) => x.texto === VETO).dentro && r10.pauta.emCena && r10.pauta.emCena.length === 1);
}

sec("3. A linha de quem não está não repete a lista de quem não está");
{
  const longe = pautaDosAusentesDaHistoria([{ nome: "Agnes Torre", onde: "a Forja Velha" }], ["Agnes Torre"], [], []).naoPode[0];
  const r = sr(base({ naoPode: [VETO, longe] }), CTX);
  t(`«${longe}» com Agnes na lista de quem não está: sai`, !r.pauta.naoPode.includes(longe) && tipos(r).includes("ausenteNaLista"));
  const r2 = sr(garantirPauta({ naoPode: [VETO_SEM_FORA, longe] }), CTX);
  t("ninguém na lista de quem não está: a linha fica", r2.pauta.naoPode.includes(longe));
  const comLugar = pautaDosAusentesDaHistoria([{ nome: "Agnes Torre", onde: "a Forja Velha", sitio: true }], ["Agnes Torre"], [], []).naoPode[0];
  const r3 = sr(base({ naoPode: [VETO, comLugar] }), CTX);
  t(`«${comLugar}»: o lugar é o da lista, sai`, !r3.pauta.naoPode.includes(comLugar));
  const outroLugar = comLugar.replace("Forja Velha", "Ponte Lenta");
  const r4 = sr(base({ naoPode: [VETO, outroLugar] }), CTX);
  t("a linha diz um lugar que a lista não diz: fica", r4.pauta.naoPode.includes(outroLugar));
  const chamada = pautaDeQuemNaoEsta({ nome: "Agnes Torre", onde: "a Forja Velha" }).naoPode[0];
  const r5 = sr(base({ naoPode: [VETO, chamada] }), CTX);
  t(`a frase chamou quem não está («${chamada}»), e a lista já a tem: sai`, !r5.pauta.naoPode.includes(chamada));
  const dois = pautaDosAusentesDaHistoria([{ nome: "Agnes Torre", onde: "x" }, { nome: "Bram Vidal", onde: "y" }], ["Agnes Torre", "Bram Vidal"], [], []).naoPode[0];
  const r6 = sr(base({ naoPode: [VETO, dois] }), CTX);
  t("dois na linha, um só na lista: a linha fica inteira (o Bram não está dito em outro lugar)", r6.pauta.naoPode.includes(dois), dois);
  const bram = pautaDosAusentesDaHistoria([{ nome: "Bram Vidal", onde: "y" }], ["Bram Vidal"], [], []).naoPode[0];
  const r7 = sr(base({ naoPode: [VETO, bram] }), CTX);
  t("quem não está na lista (o Bram): a linha fica", r7.pauta.naoPode.includes(bram));
  const r8 = sr(base({ naoPode: [longe, VETO] }), CTX);
  t("a linha de quem não está ANTES do veto da cena (prio mais alta): fica", r8.pauta.naoPode.includes(longe));
  const ctxHom = { ...CTX, aqui: [...CTX.aqui, { nome: "Agnes Torre", id: "agnes-2" }], fora: [{ nome: "Agnes Torre", id: "agnes-1" }] };
  const r9 = sr(base({ naoPode: [VETO, longe] }), ctxHom);
  t("a homônima exata (outra Agnes aqui): é dúvida, e nada sai", r9.pauta.naoPode.includes(longe));
  const r10 = sr(base({ naoPode: [VETO, longe] }), {});
  t("sem a gente do sistema, nada se afirma (a linha fica)", r10.pauta.naoPode.includes(longe));
}

sec("4. Nenhum veto perde conteúdo; a linha que fica chega; o teto é o mesmo");
{
  const longe = pautaDosAusentesDaHistoria([{ nome: "Agnes Torre", onde: "a Forja Velha" }], ["Agnes Torre"], [], []).naoPode[0];
  const antes = base({ mao: [M.fechada], naoPode: [VETO, F.mao, longe], emCena: ["Tibério Cal (barqueiro) · Cão da várzea"] });
  const congelada = JSON.stringify(antes);
  const r = sr(antes, CTX);
  const tx = textoDaPauta(r.pauta, { turno: 99999 });
  t("a pauta recebida não é mutada", JSON.stringify(antes) === congelada);
  t("as três repetições saem juntas", ["maoDuasVezes", "emCenaNaLista", "ausenteNaLista"].every((k) => tipos(r).includes(k)), tipos(r));
  t("o veto da cena fica, à letra (a linha dos ausentes da cena não é tocada)", r.pauta.naoPode.includes(VETO) && tx.includes(VETO));
  t("«nada muda de mão» chega pela A MÃO, e o preço pelo NÃO PODE", tx.includes(M.fechada) && tx.includes(F.maoSemAMao));
  t("quem a EM CENA perdeu está na lista de quem está, e a Agnes na de quem não está — tudo no texto", tx.includes("Tibério Cal (barqueiro)") && tx.includes("Agnes Torre (na Forja Velha)") && tx.includes("Cão da várzea"));
  t("a pauta encolheu (custo de linha incluído)", textoDaPauta(r.pauta, { turno: 3 }).length < textoDaPauta(antes, { turno: 3 }).length);
  t("o teto continua 1400", TETO_DA_PAUTA === 1400);
  t("a mesma entrada dá a mesma saída (determinístico)", JSON.stringify(sr(antes, CTX)) === JSON.stringify(r));
  t("lixo e null não estouram (a pauta volta como veio)", sr(null).pauta === null && sr("x").pauta === "x" && sr(undefined, null).repetidos.length === 0);
  t("a pauta sem repetição volta a mesma (nada a tirar)", (() => { const p = base({}); return sr(p, CTX).pauta === p; })());
  t("os tipos estão na tabela", Object.keys(R.tipos).length === 3 && A_PAUTA_QUE_NAO_SE_CONTRADIZ.veto.abre === O_VETO_DA_CENA.abre);
}

sec("5. O motor: os turnos calmos dos estados da bancada");
{
  const turnos = await osTurnos("bancada");
  const comMaoEFicha = turnos.filter((x) => (x.pauta.mao || []).length && (x.pauta.naoPode || []).includes(F.mao));
  t(`nenhum dos ${turnos.length} turnos calmos leva o fecho da mão e o veto da ficha inteiro`, turnos.length >= 90 && comMaoEFicha.length === 0, comMaoEFicha.map((x) => x.id));
  t("e todos levam o preço no NÃO PODE", turnos.every((x) => (x.pauta.naoPode || []).includes(F.maoSemAMao)));
  /* a EM CENA não repete nenhum item da lista de quem está, quando o veto da cena chega */
  const repetida = turnos.filter((x) => {
    const v = (x.pauta.naoPode || []).find((l) => l.startsWith(O_VETO_DA_CENA.abre));
    if (!v || !x.pauta.emCena) return false;
    const aqui = (v.split(O_VETO_DA_CENA.aqui.split("{")[0])[1] || "").split(O_VETO_DA_CENA.naoEstao.split("{")[0])[0];
    return x.pauta.emCena.some((l) => l.split(" · ").some((it) => aqui.split(", ").includes(it.replace(` (${EM_CENA_TRATO.comigo})`, ` (${O_VETO_DA_CENA.doGrupo})`))));
  });
  t("nenhuma EM CENA repete um item da lista de quem está", repetida.length === 0, repetida.map((x) => x.id));
  /* A META (o número): a medida da etapa 1, antes 51/96 rumo, 57/96 fecho, 0/42 coração; a folga mediana antes de 2,484 era 26 */
  const m = aMedidaDoCorte(turnos);
  const soma = m.conduzem.rumo + m.conduzem.fecho + m.conduzem.coracao;
  /* MOVIDA (16/12, Pacote AS), E O MOTIVO: a medida lia, em 14 dos 32 estados da bancada, o diário da sessão
     («taverna_save_v1_sessao», só o mundo e os turnos) no lugar do save do jogo, e media turnos sem herói, sem lugar e
     sem gente — pautas vazias que folgavam. Com o save certo (medir-o-corte-da-pauta.mjs#oSave) a folga mediana é 44,
     e o coração é candidato em 48 turnos (eram 42). A intenção fica: a pauta sem repetição deixa folga acima da de
     antes (26), e as três que conduzem entram em mais turnos que os 108 de antes.
     MOVIDA (18/12, Pacote AU), E O MOTIVO: entraram na bancada quatro estados do rumo (fazer-estado-o-rumo.mjs) — cópias
     de saves que já estavam aqui, com o degrau da escuta posto no «sinal» e no «vem buscar», onde o rumo traz a cena e a
     pauta vai mais cheia. Com eles a folga mediana é 41; sem eles, a mesma árvore mede 44 (medido nesse dia, tirando os
     quatro arquivos). O código da pauta não mudou de tamanho: a régua desce ao que o conjunto de estados mede, e a
     intenção (folga acima dos 26 de antes) fica */
  t(`o rumo, o fecho e o coração entram em ${soma} turnos (eram 108); a folga mediana é ${m.folga.mediana} (era 26)`, soma >= 114 && m.folga.mediana >= 41, m.conduzem);
}

console.info = _info;
console.log(`\na pauta sem repetição: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
