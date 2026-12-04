/* A FIGURA E O TEXTO DA GENTE (04/12/2026, Pacote Q do lote da 21.ª — U3, U4 e os nomes repetidos da 24.ª
   sessão jogada, v9.691).

   A 24.ª mostrou quatro defeitos de uma família só: o que o sistema sabe da gente não chegava inteiro, ou
   chegava errado, a quem conta a história.
     §1 A SEMENTE DO MUNDO, UMA FONTE SÓ. O save não guarda `mundo.semente`; a do mundo é derivada (o nome
        da campanha e o gênero). Oito leitores refaziam a conta, e um (a gente da quest) não a refazia: com
        o mundo do save, a figura de Varek («homem, elfo») saía vazia. Agora todos leem
        quem-e-quem.js#aSementeDoMundo / oMundoDaGente. A prova é no FORMATO REAL do save, sem semente —
        um caso com o recorte do save jogado (s24-pao-sem-semente.json).
     §2 A FIGURA CHEGA À PAUTA. A linha «sexo e raça» à parte era cortada com a pauta cheia; a figura cola-se
        ao nome na linha que já o diz (o passo de agora), e quem é quem continua a linha de antes.
     §3 O CONFRONTO DIZ O QUE A COISA É. «Quimera o Segundo Sol» virou um homem com navio: o fato diz «um
        bicho» (e a espécie), ou gente (mulher/homem, o povo).
     §4 O TEXTO CONCORDA COM QUEM OCUPA O PAPEL. «ontem ficou acordada» de um homem: a catraca
        (asMarcasSemForma, dentro de validarQuest) não deixa a biblioteca ter pronome ou adjetivo de um gênero
        colado a um papel que qualquer sexo ocupa; o papel que é de um sexo (`sexo`) escolhe a pessoa desse
        sexo no esqueleto.
     §5 DOIS DO MESMO NOME. Rio escura tem dois Varek; a gente que a semente gera não muda, mas o esqueleto
        prefere quem tem nome único na cidade, e a lista ao Narrador não diz «Varek, Varek».
   Gente e quests daqui não são as da sessão, salvo o caso do save real. */
import { readFileSync } from "node:fs";
import { aSementeDoMundo, oMundoDaGente, SEMENTE_DO_MUNDO, nomesSemRepetir, NOMES_SEM_REPETIR, genteDaCidade } from "../src/quem-e-quem.js";
import { aGenteDoPapel, asMarcasSemForma, MARCAS_DE_GENERO, validarQuest, questPorId, estadoDaQuest, BIBLIOTECA_DE_QUESTS } from "../src/biblioteca-de-quests.js";
import { aFiguraDaGente } from "../src/a-quest-manda.js";
import { quemEstaAFrente, oFatoDoConfronto, O_FATO_DO_CONFRONTO } from "../src/motor/a-resolucao-a-vista.js";
import { oBalancoDoTurno, oRetratoDoMundo, O_BALANCO_DO_TURNO } from "../src/motor/o-balanco-do-turno.js";
import { linhaDeQuemNaoEsta } from "../src/quem-esta-aqui.js";
import { esqueletoDaCampanha } from "../src/esqueleto.js";
import { chefesDoMundo } from "../src/mundo-base.js";
import { gerarGeografia } from "../src/geografia.js";
import { ESTRUTURAS } from "../src/historia.js";
import { estenderEspinha } from "../src/saga.js";
import { nucleoDaCampanha } from "../src/nucleo.js";
import { textoDaPauta } from "../src/pauta.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + String(extra).slice(0, 500) : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const sexoDe = (g) => (/^(f|mulher)/i.test(String(g || "")) ? "f" : g ? "m" : "");

/* um mundo de prova no formato do save: nome da campanha, gênero, mapa — SEM semente */
const SAVE = { nomeCampanha: "As Velas de Ormo", mundo: { genero: "Fantasia medieval", molde: "sobremundo" } };
const SEMENTE = "As Velas de Ormo|Fantasia medieval";
const MAPA = gerarGeografia(SEMENTE, null, null);
SAVE.mapa = MAPA;
const CID = MAPA.cidades.find((c) => genteDaCidade(SEMENTE, c, oMundoDaGente(SAVE)).length >= 6) || MAPA.cidades[0];
const GENTE = genteDaCidade(SEMENTE, CID, oMundoDaGente(SAVE));

/* ============================================================ */
sec("1. A SEMENTE DO MUNDO, UMA FONTE SÓ — o formato real do save");
{
  t("o save sem semente dá a conta do App: «nome|gênero»", aSementeDoMundo(SAVE) === SEMENTE, aSementeDoMundo(SAVE));
  t("a forma do turno (render) dá a mesma", aSementeDoMundo({ render: { nomeCampanha: SAVE.nomeCampanha, mundo: SAVE.mundo } }) === SEMENTE);
  t("o par: a semente dita (mundoDaBase) manda sobre a derivada", aSementeDoMundo(SAVE, { semente: "outra|coisa" }) === "outra|coisa");
  t("sem nome de campanha, «aventura» (a tabela)", aSementeDoMundo({ mundo: { genero: "Faroeste" } }) === SEMENTE_DO_MUNDO.semNome + SEMENTE_DO_MUNDO.juntar + "Faroeste");
  t("o nome não é aparado: o espaço muda o mundo, como sempre mudou no App", aSementeDoMundo({ nomeCampanha: "Ormo ", mundo: { genero: "X" } }) === "Ormo |X");
  const MG = oMundoDaGente(SAVE);
  t("oMundoDaGente lê o molde e o gênero do save", MG.semente === SEMENTE && MG.genero === "Fantasia medieval" && !!MG.molde, J({ s: MG.semente, g: MG.genero }));
  /* o mundo que o App passa (App#mundoDaBase: semente, mapa, gênero, molde, lex) */
  const MB = { semente: SEMENTE, mapa: MAPA, genero: "Fantasia medieval", molde: "sobremundo", lex: null };
  t("a gente da cidade pelo save sem semente é a mesma que pelo mundo do App (com semente)", J(genteDaCidade(MG.semente, CID, MG).map((x) => x.nome)) === J(genteDaCidade(MB.semente, CID, oMundoDaGente(SAVE, MB)).map((x) => x.nome)) && GENTE.length > 0);
  t("estado nulo não estoura (a semente vazia da tabela)", aSementeDoMundo(null) === "aventura|" && oMundoDaGente(null).semente === "aventura|");
}

/* ============================================================ */
sec("2. A GENTE DA QUEST TEM SEXO E RAÇA SEM `mundo.semente`");
{
  const ela = GENTE.find((x) => sexoDe(x.genero_pessoa) === "f"), ele = GENTE.find((x) => sexoDe(x.genero_pessoa) === "m");
  t("o par: a gente base da cidade é lida com o sexo dela (mulher) — o mundo do save, sem semente", !!ela && aGenteDoPapel({ nome: ela.nome, cidade: CID.nome, local: ela.local }, SAVE, SAVE.mundo).sexo === "f", ela && ela.nome);
  t("…e ele (homem), pela mesma conta", !!ele && aGenteDoPapel({ nome: ele.nome, cidade: CID.nome, local: ele.local }, SAVE, SAVE.mundo).sexo === "m", ele && ele.nome);
  t("pessoa do registo × pessoa da base: o registo (npcs) manda", aGenteDoPapel({ nome: ele.nome, cidade: CID.nome, id: "npc|" + ele.nome }, { ...SAVE, npcs: { [ele.nome]: { nome: ele.nome, genero: "mulher", raca: "anã" } } }, SAVE.mundo).sexo === "f");
  const fig = aFiguraDaGente({ nome: ela.nome, cidade: CID.nome, local: ela.local }, SAVE, SAVE.mundo);
  t("a figura é «mulher, <povo>»", /^mulher, \S/.test(fig), fig);
  t("o povo concorda com o sexo (a mulher não sai «elfo»)", !/\b(elfo|anão|humano|halfling)\b$/.test(fig) || /halfling/.test(fig), fig);
  /* o save REAL do turno 1 da 24.ª, recortado: a mãe da quest do pão é Varek, sem gênero no papel */
  const S24 = JSON.parse(readFileSync(new URL("./s24-pao-sem-semente.json", import.meta.url), "utf8"));
  const Q24 = S24.espinha.quests.registos[0];
  t("o save real não tem semente no mundo (é o formato que a 24.ª jogou)", !S24.mundo.semente && !Q24.papeis.mae.genero);
  const f24 = aFiguraDaGente(Q24.papeis.mae, S24, S24.mundo);
  t("o save real: a figura de Varek sai da base (homem, e o povo)", /^homem, \S/.test(f24), f24);
  const v24 = estadoDaQuest(questPorId(Q24.id), Q24, { estado: S24, mundo: S24.mundo });
  t("o save real: o gancho concorda com quem ocupa o papel («ficou acordado», e não «acordada»)", !!v24 && /ficou acordado/.test(v24.gancho) && !/acordada/.test(v24.gancho), v24 && v24.gancho);
  t("…e o par: Hilda (mulher) sai «descalça»", !!v24 && /descalça/.test(v24.gancho), v24 && v24.gancho);
}

/* ============================================================ */
sec("3. A FIGURA CHEGA À PAUTA (colada ao nome, quem é quem igual)");
{
  const OUV = { pessoas: [{ nome: "Ilda Fenn", papel: "estalajadeira" }], grupo: [], ausentes: [], conhecidos: [], ficha: {} };
  const PQ = [{
    quest: "q_sino", etapa: "ouvir", texto: "Ouvir Rodrigo Albar", escuta: true, primeira: true, gancho: "O sino da capela tocou sozinho três noites seguidas.",
    quem: [{ nome: "Rodrigo Albar", papel: "sineiro", predicado: "conversou", onde: "a Capela Baixa" }],
    candidatos: { lugar: [], item: [], pessoa: [{ tipo: "pessoa", nome: "Rodrigo Albar", papel: "sineiro", predicado: "conversou", onde: "a Capela Baixa", rotulo: "quem toca o sino" }] },
    elenco: [
      { nome: "Rodrigo Albar", papel: "sineiro", rotulo: "quem toca o sino", sabido: true, escondido: false, figura: "homem, anão" },
      { nome: "Celeste Mor", papel: "beata", rotulo: "quem reza de madrugada", sabido: true, escondido: false, figura: "mulher, elfa" },
    ],
  }];
  /* `sabido`: o herói já conhece a gente (há linha de quem é quem) ou ainda não (o começo da quest, a 24.ª) */
  const comSabido = (sabido) => PQ.map((p) => ({ ...p, elenco: p.elenco.map((e) => ({ ...e, sabido })) }));
  const bal = (frase, sabido) => {
    const P = comSabido(sabido);
    const ret = () => oRetratoDoMundo({ cidade: "Ormo", lugar: { nome: "Estalagem da Ponte" }, presentes: ["Ilda Fenn"], grupo: [], passos: P });
    return oBalancoDoTurno({ frase, ouvido: OUV, antes: ret(), depois: ret(), lugares: [{ nome: "Ormo" }, { nome: "Capela Baixa" }, { nome: "Estalagem da Ponte" }], saber: { cidadeAtual: "Ormo", passos: P }, calado: true, turno: 2, heroi: "Brás" });
  };
  const PR = O_BALANCO_DO_TURNO.premissa;
  const prem = (r) => (r && r.pauta && r.pauta.premissa) || [];
  const L = prem(bal("Mestre, o que eu faço agora?", false));
  t("ninguém conhecido ainda: o passo de agora leva a figura colada ao nome", L[0] === PR.soPasso.replace("{T}", "ouvir " + PR.nome.replace("{Nome}", "Rodrigo Albar").replace("{F}", "homem, anão")), J(L));
  t("…e não há linha à parte (a figura já foi)", !L.some((x) => x.startsWith(PR.figuras.replace("{Lista}", ""))), J(L));
  const L2 = prem(bal("Mestre, o que eu faço agora?", true));
  const quemAntes = PR.elenco.replace("{Lista}", ["Rodrigo Albar, quem toca o sino", "Celeste Mor, quem reza de madrugada"].join(PR.juntar));
  t("o par: com quem é quem na pauta, o passo de agora fica o de antes (o acréscimo não o alonga)", L2[0] === PR.soPasso.replace("{T}", "ouvir Rodrigo Albar") && L2.includes(quemAntes), J(L2));
  t("…e a figura vai à linha à parte, depois de quem é quem", L2.indexOf(PR.figuras.replace("{Lista}", PR.nome.replace("{Nome}", "Rodrigo Albar").replace("{F}", "homem, anão"))) === L2.indexOf(quemAntes) + 1, J(L2));
  t("quem o passo não pede e a frase não cita não leva figura", !/Celeste Mor \(/.test(L.join(" ") + L2.join(" ")), J(L2));
  const r3 = bal("Olho a chuva pela janela e espero.", false);
  t("a frase que não toca a quest não leva figura nenhuma", !/\((homem|mulher), /.test(textoDaPauta(r3 && r3.pauta)));
}

/* ============================================================ */
sec("4. O CONFRONTO DIZ O QUE A COISA É — bicho × gente");
{
  const CH = chefesDoMundo(SEMENTE, MAPA, "Fantasia medieval");
  const bicho = CH.find((c) => c && !String(c.nome).includes(","));
  const gente = CH.find((c) => c && String(c.nome).includes(","));
  const W = { semente: SEMENTE, mapa: MAPA, genero: "Fantasia medieval" };
  const conf = (nome, rot) => ({ tabela: "confronto", quest: { nome }, criatura: rot });
  const pb = bicho && quemEstaAFrente(conf(bicho.nome, "a fera do porto"), { mundo: W });
  t("o bicho do vilão sai «um bicho» no fato", !!pb && pb.quem.includes(O_FATO_DO_CONFRONTO.bicho), pb && pb.quem);
  t("…e nunca «um homem» / «uma mulher»", !!pb && !/um homem|uma mulher/.test(pb.quem), pb && pb.quem);
  /* a 24.ª: a fera chegou com a criatura = o próprio nome — o rótulo que é o nome também leva a figura */
  const pn = bicho && quemEstaAFrente(conf(bicho.nome, bicho.nome), { mundo: W });
  t("o rótulo que é o nome do bicho também diz «um bicho»", !!pn && pn.quem.startsWith(bicho.nome) && pn.quem.includes(O_FATO_DO_CONFRONTO.bicho), pn && pn.quem);
  /* a 24.ª: com a luta aberta o fato diz o nome da mesa (os inimigos), e a figura ia embora com a criatura */
  const naLuta = { ...conf(bicho.nome, bicho.nome), fase: "resolvido", desfecho: { id: "descoberto", luta: true, frase: "fui visto" }, inimigos: [{ nome: bicho.nome }] };
  const fl = oFatoDoConfronto(naLuta, { mundo: W });
  t("a luta aberta: o inimigo que é o bicho leva «um bicho» no ACABOU DE", J(fl.resolucao).includes(bicho.nome + " (" + O_FATO_DO_CONFRONTO.bicho), J(fl));
  const flSem = oFatoDoConfronto(naLuta, {});
  t("…e o par: sem mundo, o fato da luta é o de antes (o nome da mesa)", !J(flSem).includes(O_FATO_DO_CONFRONTO.bicho) && J(flSem.resolucao).includes(bicho.nome), J(flSem));
  const pg = gente && quemEstaAFrente(conf(gente.nome, "quem manda no cais"), { mundo: W });
  t("o par: o servo que é gente sai mulher ou homem, e não bicho", !!pg && /um homem|uma mulher/.test(pg.quem) && !pg.quem.includes("bicho"), pg && pg.quem);
  const pf = quemEstaAFrente(conf("Brena Sul", "quem guarda a chave"), { figura: "mulher, anã" });
  t("a figura que quem chama passa (a gente da quest) entra: «uma mulher, anã»", !!pf && pf.quem.includes("uma mulher") && pf.quem.includes("anã"), pf && pf.quem);
  const sem = quemEstaAFrente(conf("Brena Sul", "quem guarda a chave"), {});
  t("sem mundo nem figura, o fato é o de antes (rótulo)", !!sem && sem.quem === "quem guarda a chave", sem && sem.quem);
  const f = oFatoDoConfronto(conf(bicho.nome, "a fera do porto"), { mundo: W, presentes: ["Ilda Fenn"] });
  t("o fato inteiro leva o bicho e o veto de dar a fala a quem está na cena", J(f).includes("um bicho") && J(f).includes("Ilda Fenn"), J(f));
}

/* ============================================================ */
sec("5. O TEXTO CONCORDA COM QUEM OCUPA O PAPEL — a catraca da biblioteca");
{
  const P = { mae: { de: "elenco" }, ama: { de: "elenco", sexo: "f" }, vilao: { de: "fio" } };
  t("a marca de um gênero colada a um papel de qualquer sexo é apontada («{mae} ficou acordada»)", J(asMarcasSemForma("Ontem {mae} ficou acordada.", P)) === J([{ papel: "mae", marca: "acordada" }]));
  t("o par: a forma dos dois passa («{mae:acordado|acordada}»)", asMarcasSemForma("Ontem {mae} ficou {mae:acordado|acordada}.", P).length === 0);
  t("o papel que é de um sexo (`sexo: \"f\"`) pode ter a marca dele", asMarcasSemForma("{ama} ficou sentada na porta.", P).length === 0);
  t("o possessivo colado ao nome é de quem vem antes («{mae} e o filho dele»)", J(asMarcasSemForma("{mae} chorou o filho dele.", P)) === J([{ papel: "mae", marca: "dele" }]));
  t("outro nome do mesmo gênero no meio para a busca («{mae} achou a coleira e ficou com ela»)", asMarcasSemForma("{mae} achou a coleira na lama e ficou com ela.", P).length === 0);
  t("o papel do fio (o vilão) não entra na catraca", asMarcasSemForma("{vilao} esperou sozinho.", P).length === 0);
  const base = questPorId("o_que_a_ama_esqueceu");
  t("a quest com o papel de um sexo valida", !!base && validarQuest(base).ok, base && J(validarQuest(base).erros));
  const torta = { ...base, papeis: { ...base.papeis, ama: { ...base.papeis.ama, sexo: "x" } } };
  t("o `sexo` fora da tabela não valida", !validarQuest(torta).ok);
  const errada = { ...base, gancho: base.gancho + " {ama} e {" + Object.keys(base.papeis).find((k) => base.papeis[k].de === "elenco" && !base.papeis[k].sexo) + "} ficou sozinha." };
  t("o texto com a marca sem forma não valida", !validarQuest(errada).ok, J(validarQuest(errada).erros));
  const ruins = BIBLIOTECA_DE_QUESTS.filter((q) => !validarQuest(q).ok).map((q) => q.id);
  t("a biblioteca inteira valida com a catraca ligada (" + BIBLIOTECA_DE_QUESTS.length + " quests)", ruins.length === 0, J(ruins));
  t("a tabela de marcas tem os dois gêneros do mesmo tamanho", MARCAS_DE_GENERO.m.length === MARCAS_DE_GENERO.f.length && MARCAS_DE_GENERO.sexos.f === "mulher");
}

/* ============================================================ */
sec("6. O ESQUELETO — o sexo do papel e o nome único na cidade");
{
  const ESP = ESTRUTURAS.filter((e) => e.espinha).map((e) => e.id);
  let vistos = 0, certos = 0, base = 0, repetidos = 0, comUnico = 0;
  for (let i = 0; i < 60; i++) {
    const semente = "Prova Q|" + i;
    const mapa = gerarGeografia(semente, null, null);
    const espinha = estenderEspinha({ semente, mapa, estrutura: ESP[i % ESP.length], cidadeInicial: mapa.cidades[0].nome, antecedente: "", dia: 1 });
    const nucleo = nucleoDaCampanha(semente, mapa, { espinha, antecedente: "", grupo: [] });
    const k = esqueletoDaCampanha({ semente, mapa, espinha, antecedente: "", nucleo, chefes: chefesDoMundo(semente, mapa) });
    for (const a of [...k.atos, ...(k.coracao || [])].filter((x) => x && x.quest && x.papeis)) {
      const F = questPorId(a.quest);
      for (const [nome, p] of Object.entries(a.papeis)) {
        if (!p || !p.nome || !p.cidade) continue;
        const cid = mapa.cidades.find((c) => c.nome === p.cidade);
        const g = cid ? genteDaCidade(semente, cid) : [];
        const mesmos = g.filter((x) => x.nome === p.nome);
        if (!mesmos.length) continue;
        base++;
        if (mesmos.length > 1) { repetidos++; const nomes = g.map((x) => x.nome); if (nomes.some((n) => nomes.indexOf(n) === nomes.lastIndexOf(n))) comUnico++; }
        const d = F && F.papeis[nome];
        if (d && d.sexo) { vistos++; const b = mesmos.find((x) => x.local === p.local) || mesmos[0]; if (sexoDe(b.genero_pessoa) === d.sexo) certos++; }
      }
    }
  }
  t("o papel de um sexo é sempre ocupado por alguém desse sexo (" + certos + " de " + vistos + ")", vistos > 0 && certos === vistos);
  t("quem a base dá à quest tem nome único na cidade quando há quem o tenha (" + comUnico + " homônimos de " + base + ")", base > 100 && comUnico === 0);
}

/* ============================================================ */
sec("7. DOIS DO MESMO NOME — a lista não repete");
{
  t("dois Bruno com ofícios diferentes saem distinguidos", J(nomesSemRepetir([{ nome: "Bruno", oficio: "ferreiro", genero: "homem" }, { nome: "Bruno", oficio: "barqueiro", genero: "homem" }])) === J(["Bruno, o ferreiro", "Bruno, o barqueiro"]));
  t("o artigo concorda com quem é («Nádia, a tecelã»)", nomesSemRepetir([{ nome: "Nádia", oficio: "tecelã", genero: "mulher" }, { nome: "Nádia", oficio: "moleira", genero: "mulher" }])[0] === NOMES_SEM_REPETIR.distinto.replace("{nome}", "Nádia").replace("{artigo}", "a").replace("{oficio}", "tecelã"));
  t("sem nada que os separe, o nome vai uma vez só", J(nomesSemRepetir(["Bruno", "Bruno", "Lia"])) === J(["Bruno", "Lia"]));
  t("o par: nomes únicos ficam como estão, sem ofício", J(nomesSemRepetir([{ nome: "Bruno", oficio: "ferreiro" }, { nome: "Lia", oficio: "barqueira" }])) === J(["Bruno", "Lia"]));
  const gente = [
    { nome: "Bruno", local: "A Forja Torta", papel: "ferreiro", genero_pessoa: "homem" },
    { nome: "Bruno", local: "O Cais Velho", papel: "barqueiro", genero_pessoa: "homem" },
  ];
  const linha = linhaDeQuemNaoEsta({ fora: true, porId: true, aqui: [], grupo: [] }, { mostrado: ["Bruno acenou de longe e voltou ao trabalho."], gente, cidade: "Ormo" });
  t("o veto de quem não está não diz «Bruno, Bruno»", !!linha && !/Bruno, Bruno/.test(linha) && linha.includes("Bruno, o ferreiro") && linha.includes("Bruno, o barqueiro"), linha);
}

console.log(`\na figura e o texto da gente: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
