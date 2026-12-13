/* A PAUTA QUE NÃO SE CONTRADIZ (08/12/2026, Pacote AK do lote da 21.ª, a 30.ª sessão).
   Prova a conferência (src/a-pauta-que-nao-se-contradiz.js) e as cinco correções de origem:
     AK1 — a lista de quem está é de um lugar (quem-esta-aqui.js#aListaQueATelaMostra/aListaDoLugar;
           motor/pauta-do-turno.js#aCenaDoLugar e o `onde` de juntarNaPautaDeUmTurno);
     AK2 — o «contra quem?» só diz à frente quem a presença única põe aqui (agressao.js, `naCena`);
     AK3 — a coisa cuja venda o fato recusou não ganha preço (o-veredito-da-troca.js `nega`, linhasSemACoisa);
     AK4 — quem guarda o andar tem lugar na lista (a-luta-que-a-lei-abre.js#oLugarDoInimigoDaLei);
     AK5 — quem deu o passo da quest fica (a-quest-manda.js#QUEM_DEU_O_PASSO_FICA, `ouvidos`).
   Nomes, lugares e coisas inventados para a suíte: nenhum da sessão. Cada classe tem o seu par (o lado que NÃO
   pode mudar). Roda de dentro de testes/. */
import {
  aConferenciaDaPauta, linhasSemACoisa, A_PAUTA_QUE_NAO_SE_CONTRADIZ, oRegistroDaPauta, O_REGISTRO_DA_PAUTA,
} from "../src/a-pauta-que-nao-se-contradiz.js";
import { O_VETO_DA_CENA, oVetoDaCena, aListaQueATelaMostra, aListaDoLugar } from "../src/quem-esta-aqui.js";
import { juntarNaPautaDeUmTurno, aCenaDoLugar, PAUTA_DE_UM_TURNO } from "../src/motor/pauta-do-turno.js";
import { oFatoDaTroca, O_FATO_QUE_NEGA_A_VENDA } from "../src/o-veredito-da-troca.js";
import { oLugarDoInimigoDaLei, O_LUGAR_DO_INIMIGO_DA_LEI } from "../src/a-luta-que-a-lei-abre.js";
import { guardiaoDoAndar } from "../src/lei-da-forma.js";
import { lerAgressao } from "../src/agressao.js";
import { BIBLIOTECA_DE_QUESTS, abrirQuest, PAPEIS_DA_QUEST } from "../src/biblioteca-de-quests.js";
import { oPassoDaQuest, QUEM_DEU_O_PASSO_FICA } from "../src/a-quest-manda.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { textoDaPauta, TETO_DA_PAUTA } from "../src/pauta.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const veto = (aqui, naoEstao = [], bancas = []) => oVetoDaCena({ aqui, bancas, naoEstao });
const tipos = (r) => r.contradicoes.map((c) => c.tipo);

sec("§1 a tabela sai dos moldes dos donos");
{
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  t("o veto da cena é lido pelo molde de quem-esta-aqui.js", T.veto.abre === O_VETO_DA_CENA.abre && O_VETO_DA_CENA.aqui.startsWith(T.veto.aqui) && O_VETO_DA_CENA.naoEstao.startsWith(T.veto.fora));
  t("as marcas de quem não está vêm dos moldes de a-ficha-da-cena.js", T.ausentes.marcas.length >= 1 && T.ausentes.marcas.every((m) => m && !m.includes("{")));
  t("o registro do console tem a marca que a bancada procura", oRegistroDaPauta([{ tipo: "x" }]).startsWith(O_REGISTRO_DA_PAUTA.marca + " ") && JSON.parse(oRegistroDaPauta([{ tipo: "x" }]).slice(O_REGISTRO_DA_PAUTA.marca.length)).contradicoes.length === 1);
}

sec("§2 AK1 — o mesmo nome presente e ausente");
{
  /* a partida: os rótulos do sítio de onde se partiu, e a presença na estrada sabe-os lá */
  const linha = veto(["Brann (comigo)", "Ilse (moça da estalagem)", "Odo"], [{ nome: "Ilse", onde: "O Pote Vazio, em Vau Seco" }, { nome: "Odo", onde: "O Pote Vazio, em Vau Seco" }]);
  const r = aConferenciaDaPauta({ naoPode: [linha] }, { aqui: ["Brann"], fora: ["Ilse", "Odo"] });
  t("quem a presença sabe noutro lugar sai da lista de quem está", tipos(r).filter((x) => x === "foraNaListaDeAqui").length === 2, JSON.stringify(r.contradicoes));
  const nova = r.pauta.naoPode[0];
  t("…e continua em «não estão aqui», com o lugar", nova.includes(O_VETO_DA_CENA.aqui.split("{")[0] + "Brann (comigo)") && /não estão aqui: .*Ilse/.test(nova) && /não estão aqui: .*Odo/.test(nova), nova);
  t("…sem o rótulo órfão do nome que saiu", !nova.includes("(moça da estalagem)"), nova);
  /* sem a presença dizer de que lado está: a lista de quem não está ganha */
  const r2 = aConferenciaDaPauta({ naoPode: [veto(["Hedda"], [{ nome: "Hedda", onde: "o moinho" }])] }, { conhecidos: ["Hedda"] });
  t("o mesmo nome dos dois lados, sem presença: contradição, e «não estão aqui» ganha", tipos(r2).includes("presenteEAusente") && !r2.pauta.naoPode[0].includes("aqui estão só: Hedda"), JSON.stringify(r2));
  /* o par: quem está aqui na presença e só na lista de quem está — nada muda */
  const limpa = { naoPode: [veto(["Brann (comigo)", "Ilse"], [{ nome: "Odo", onde: "o moinho" }])] };
  const r3 = aConferenciaDaPauta(limpa, { aqui: ["Brann", "Ilse"], fora: ["Odo"] });
  t("o par: a pauta coerente volta igual (o mesmo objeto) e sem contradição", r3.contradicoes.length === 0 && r3.pauta === limpa);
  /* quem a presença põe aqui numa lista de quem não está: sai de lá */
  const r4 = aConferenciaDaPauta({ naoPode: ["Ilse aparecer ou falar aqui: está noutro lugar"] }, { aqui: ["Ilse"] });
  const g1 = aConferenciaDaPauta({ gente: ["Odo afia a lâmina sem olhar para ninguém", "Brann sabe de Odo (no moinho), e fala se lhe perguntarem"] }, { aqui: ["Brann"], fora: ["Odo"] });
  t("A GENTE: a cabeça da linha que está noutro lugar tira a linha inteira", tipos(g1).includes("foraNaListaDeAqui") && g1.pauta.gente.length === 1 && g1.pauta.gente[0].startsWith("Brann"), JSON.stringify(g1));
  const g2 = aConferenciaDaPauta({ gente: ["Brann sabe de Odo (no moinho), e fala se lhe perguntarem"] }, { aqui: ["Brann"], fora: ["Odo"] });
  t("o par: citar quem não está no meio da linha não é estar (o fio fica)", g2.contradicoes.length === 0);
  t("na lista de quem não está, quem a presença põe aqui: a linha sai",tipos(r4).includes("aquiNaListaDeFora") && !(r4.pauta.naoPode || []).length, JSON.stringify(r4));
}

sec("§3 AK1 — a lista e a cena são de um lugar");
{
  const lista = aListaDoLugar([{ nome: "Ilse" }], "O Pote Vazio, em Vau Seco");
  t("a lista carimbada no mesmo lugar vale", aListaQueATelaMostra(lista, [], "O Pote Vazio, em Vau Seco").length === 1);
  t("a lista carimbada noutro lugar não vale (a partida)", aListaQueATelaMostra(lista, [{ nome: "Zeno" }], "a estrada para Vau Alto").length === 0);
  t("o par: sem lugar dito, a regra de antes", aListaQueATelaMostra(lista, [], undefined).length === 1 && aListaQueATelaMostra([], [{ nome: "Zeno" }]).length === 1);
  const um = juntarNaPautaDeUmTurno(null, { cena: { aqui: ["Ilse (moça da estalagem)"] }, [PAUTA_DE_UM_TURNO.onde]: "O Pote Vazio" });
  t("a cena escrita noutro lugar não vale no turno da partida", aCenaDoLugar(um, "a estrada") === null && !!aCenaDoLugar(um, "O Pote Vazio"));
  const dois = juntarNaPautaDeUmTurno(um, { cena: { aqui: ["Brann (comigo)"] }, [PAUTA_DE_UM_TURNO.onde]: "a estrada" });
  t("juntar a cena de outro lugar: a velha sai, a nova fica", JSON.stringify(dois.cena.aqui) === JSON.stringify(["Brann (comigo)"]) && dois[PAUTA_DE_UM_TURNO.onde] === "a estrada");
  const tres = juntarNaPautaDeUmTurno(um, { cena: { aqui: ["Odo"] }, [PAUTA_DE_UM_TURNO.onde]: "O Pote Vazio" });
  t("o par: no mesmo lugar as cenas se somam", tres.cena.aqui.length === 2);
  t("a cena sem carimbo vale como antes", !!aCenaDoLugar({ cena: { aqui: ["X"] } }, "qualquer lugar"));
}

sec("§4 AK3 — a coisa cuja venda o fato recusou");
{
  const f = oFatoDaTroca({ estado: "negada", motivo: O_FATO_QUE_NEGA_A_VENDA.motivos[0], coisa: "queijo", fato: "Ninguém aqui vende queijo." });
  t("a recusa da venda leva a coisa no canal de um turno", f && Array.isArray(f.nega) && f.nega[0] === "queijo");
  const f2 = oFatoDaTroca({ estado: "negada", motivo: "sem_moeda", coisa: "queijo", fato: "Falta moeda." });
  t("o par: outra negativa (falta moeda) não nega a venda", f2 && !f2.nega);
  const juntou = juntarNaPautaDeUmTurno({ nega: ["queijo"] }, { nega: ["queijo", "sabão"] });
  t("juntar: as coisas negadas se somam sem repetir", JSON.stringify(juntou.nega) === JSON.stringify(["queijo", "sabão"]));
  const linhas = ["o preço daqui: queijo ◉ 2 moedas", "o preço daqui: corda ◉ 3 moedas"];
  t("linhasSemACoisa tira só a linha da coisa negada", JSON.stringify(linhasSemACoisa(linhas, ["queijos"])) === JSON.stringify([linhas[1]]));
  const r = aConferenciaDaPauta({ fato: ["Ninguém aqui vende queijo."], pergunta: [linhas[0]], preco: ["na banca: queijo curado"] }, { nega: ["queijo"] });
  t("a conferência acha a oferta negada em cada secção de oferta", tipos(r).filter((x) => x === "negadoComOferta").length === 2 && !r.pauta.pergunta && !r.pauta.preco && r.pauta.fato.length === 1, JSON.stringify(r));
  t("o par: a palavra parecida não é a coisa («queijeira» não é queijo)", linhasSemACoisa(["a queijeira da praça"], ["queijo"]).length === 1);
}

sec("§5 AK4 — quem guarda o andar tem lugar");
{
  const MAPA = { cidades: [{ nome: "Andar 1 — do Limo", z: 1 }, { nome: "Andar 2 — das Brasas", z: 2 }, { nome: "Andar 3 — do Sereno", z: 3 }], rotas: [] };
  const GEN = "Fantasia medieval";
  const W = { molde: "torre", semente: "teste-ak|1", mapa: MAPA, forma: { v: 1, vencidos: {} }, lex: null, genero: GEN };
  const g = guardiaoDoAndar(W.semente, MAPA, GEN, "Andar 1 — do Limo");
  const L = oLugarDoInimigoDaLei(W, { cidade: "Andar 1 — do Limo" });
  t("no andar com guardião vivo: o nome dele e o rótulo da tabela", !!g && !!L && L.nome === g.nome && L.rotulo === O_LUGAR_DO_INIMIGO_DA_LEI.rotulo, JSON.stringify(L));
  t("o par: na estrada, em luta, ou vencido, ninguém", oLugarDoInimigoDaLei(W, { cidade: "Andar 1 — do Limo", naEstrada: true }) === null
    && oLugarDoInimigoDaLei({ ...W, forma: { v: 1, vencidos: { "andar 1 — do limo": true } } }, { cidade: "Andar 1 — do Limo" }) === null
    && oLugarDoInimigoDaLei(null, null) === null);
  const linha = veto(["Brann (comigo)"], [], ["A Forja Fria"]);
  const r = aConferenciaDaPauta({ naoPode: [linha] }, { aqui: ["Brann"], oferece: [{ nome: "Mordo Pele-de-Cinza", rotulo: "guarda este andar" }] });
  const nova = r.pauta.naoPode[0];
  t("na lista exclusiva sem ele: entra, com o rótulo, antes de «quem atende»", tipos(r).includes("faltaNaListaSo") && nova.indexOf("Mordo Pele-de-Cinza (guarda este andar)") > 0 && nova.indexOf("Mordo") < nova.indexOf(O_VETO_DA_CENA.atende.split("{")[0]), nova);
  const ninguem = aConferenciaDaPauta({ naoPode: [veto([])] }, { oferece: [{ nome: "Mordo", rotulo: "guarda este andar" }] });
  t("«aqui não há ninguém além de mim» vira a lista com ele", ninguem.pauta.naoPode[0].includes(O_VETO_DA_CENA.aqui.split("{")[0] + "Mordo (guarda este andar)") && !ninguem.pauta.naoPode[0].includes(O_VETO_DA_CENA.ninguem), ninguem.pauta.naoPode[0]);
  const cortada = aConferenciaDaPauta({ naoPode: [O_VETO_DA_CENA.abre + O_VETO_DA_CENA.aqui.replace("{lista}", "Brann (comigo), Ilse, Odo, Zeno…")] }, { oferece: [{ nome: "Mordo", rotulo: "guarda este andar" }] });
  t("o par: a lista cortada pelo teto não é dita inteira — não se acusa a falta", cortada.contradicoes.length === 0);
}

sec("§6 AK2 — o «contra quem?» diz à frente só quem está");
{
  const presentes = [{ nome: "Rhosyn da Fonte" }, { nome: "Tobiah Grelha" }];
  const sem = lerAgressao("Ataco ele com o machado.", { presentes, grupo: [] });
  const com = lerAgressao("Ataco ele com o machado.", { presentes, grupo: [], naCena: ["Tobiah Grelha"] });
  t("sem a presença única, os presentes da cidade (a regra de antes)", sem.tipo === "semAlvoConhecido" && JSON.stringify(sem.candidatos) === JSON.stringify(["Rhosyn da Fonte", "Tobiah Grelha"]), JSON.stringify(sem));
  t("com a presença única, quem está noutro sítio não é candidato", com.tipo === "semAlvoConhecido" && JSON.stringify(com.candidatos) === JSON.stringify(["Tobiah Grelha"]), JSON.stringify(com));
  const vazio = lerAgressao("Ataco ele com o machado.", { presentes, grupo: [], naCena: [] });
  t("o par: ninguém na cena, ninguém à frente", vazio.tipo === "semAlvoConhecido" && vazio.candidatos.length === 0, JSON.stringify(vazio));
}

sec("§7 AK5 — quem deu o passo da quest fica");
{
  const C = "Vau Seco";
  const tem = (c, p) => Array.isArray(c) && (c[0] === p || c.some((x) => tem(x, p)));
  const F = BIBLIOTECA_DE_QUESTS.find((q) => q.etapas.some((e, i) => i < q.etapas.length - 1 && Array.isArray(e.conclui) && QUEM_DEU_O_PASSO_FICA.predicados.includes(e.conclui[0]) && String(e.conclui[1] || "").startsWith(QUEM_DEU_O_PASSO_FICA.papel)));
  t("o catálogo tem quest com etapa de ouvir alguém antes de outra", !!F);
  if (F) {
    const i = F.etapas.findIndex((e, k) => k < F.etapas.length - 1 && Array.isArray(e.conclui) && QUEM_DEU_O_PASSO_FICA.predicados.includes(e.conclui[0]) && String(e.conclui[1] || "").startsWith(QUEM_DEU_O_PASSO_FICA.papel));
    const papel = F.etapas[i].conclui[1].slice(QUEM_DEU_O_PASSO_FICA.papel.length);
    const papeis = {};
    for (const [k, d] of Object.entries(F.papeis)) {
      const tipo = (PAPEIS_DA_QUEST[d.de] || {}).tipo;
      papeis[k] = tipo === "lugar" ? { nome: `Casa ${k}`, cidade: C } : tipo === "item" ? { nome: `a coisa ${k}` } : { nome: `Pessoa ${k}`, local: `A Banca de ${k}`, cidade: C };
    }
    const e0 = { npcs: {}, cidadeAtual: C, lugar: { nome: "Praça", cidade: C }, personagem: { nome: "Vera", grupo: [], inventario: [] }, dia: 1, npcTurno: 0, factos: garantirFactos(null), baseMundo: null };
    const R = abrirQuest(F, { estado: e0, papeis });
    const feitasAte = (n) => ({ ...R, feitas: Object.fromEntries(F.etapas.slice(0, n).map((e) => [e.id, { dia: 1 }])), acesas: { ...(R && R.acesas), [F.etapas[n].id]: 1 } });
    const passo = R ? oPassoDaQuest(F, feitasAte(i + 1), { estado: e0 }) : null;
    const ouvido = passo && (passo.ouvidos || []).find((o) => o.papel === papel);
    t("cumprida a etapa de ouvir, quem foi ouvido sai no passo de agora, com a casa", !!ouvido && ouvido.nome === `Pessoa ${papel}` && /Banca/.test(ouvido.onde || "") && ouvido.cidade === C, JSON.stringify(passo && passo.ouvidos));
    const antes = R ? oPassoDaQuest(F, feitasAte(i), { estado: e0 }) : null;
    t("o par: com a etapa de ouvir ainda por fazer, ninguém é «ouvido»", !!antes && !(antes.ouvidos || []).some((o) => o.papel === papel), JSON.stringify(antes && antes.ouvidos));
    void tem;
  }
}

sec("§8 a conferência não estoura e não faz a pauta crescer");
{
  t("lixo e null: volta como veio", aConferenciaDaPauta(null, null).pauta === null && aConferenciaDaPauta("x", {}).contradicoes.length === 0 && aConferenciaDaPauta({ naoPode: [null, 3] }, { aqui: [null, {}] }).contradicoes.length === 0);
  const grande = { naoPode: [veto(["Brann (comigo)", "Ilse (moça da estalagem)", "Odo (o ferreiro)"], [{ nome: "Ilse", onde: "o moinho" }, { nome: "Odo", onde: "o moinho" }])], pergunta: ["o preço daqui: queijo ◉ 2 moedas"] };
  const r = aConferenciaDaPauta(grande, { aqui: ["Brann"], fora: ["Ilse", "Odo"], nega: ["queijo"] });
  t("o reparo só tira: o texto da pauta encolhe", textoDaPauta(r.pauta).length < textoDaPauta(grande).length && textoDaPauta(r.pauta).length <= TETO_DA_PAUTA);
  const r2 = aConferenciaDaPauta(grande, { aqui: ["Brann"], fora: ["Ilse", "Odo"], nega: ["queijo"] });
  t("determinística: a mesma entrada, a mesma saída", JSON.stringify(r) === JSON.stringify(r2));
  t("imutável: a pauta de entrada não muda", grande.naoPode[0].includes("Ilse (moça da estalagem)") && grande.pergunta.length === 1);
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
