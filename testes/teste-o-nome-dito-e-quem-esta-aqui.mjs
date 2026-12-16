/* O NOME DITO E QUEM ESTÁ AQUI (15/12/2026, Pacote AR do lote da 21.ª, a 33.ª sessão).
   A 33.ª, com dois de mesmo nome no mundo — um longe com o nome exato dito, o guardião do andar presente com o nome
   dito como começo do seu —, ouviu «Procuro <nome>» e respondeu com a distância do de longe; e a pauta do mesmo pedido
   dizia «aqui estão só: …, <o guardião>» ao lado de «<nome> NÃO está aqui». Prova a classe:
     §1 a procura — para o mesmo nome dito, quem está aqui ganha de quem está longe (o exato longe × o começo presente,
        começo × começo, exato × exato, o epíteto dito pela base, pelo título e inteiro); e o nome inteiro do de longe
        continua a ser ele. Ninguém presente: o exato antes do começo, qualquer que seja a ordem da lista;
     §2 quem a lei põe aqui entra na presença de quem lê a frase (quem-esta-aqui.js#aPresencaComALei), uma vez só;
     §3 a conferência da pauta tira da lista de quem não está o nome pelo qual quem está responde (e não o homônimo exato,
        que continua dúvida; e não o nome que só o de longe tem);
     §4 o envelope da procura entra na conferência (a-pauta-que-nao-se-contradiz.js#aProcuraNaConferencia).
   Nomes inventados para a suíte: nenhum da sessão. Roda de dentro de testes/. */
import { nomeProcurado, procurarPessoa, linhaDaProcura, envelopeDaProcura, aProcuraDizQueNaoEsta, PROCURA_QUE_NAO_ESTA } from "../src/procura.js";
import { aPresencaComALei, A_PRESENCA_COM_A_LEI, quemONomeDiz, linhaDeQual, oVetoDaCena, O_VETO_DA_CENA } from "../src/quem-esta-aqui.js";
import { aConferenciaDaPauta, aProcuraNaConferencia, O_NOME_DITO_E_QUEM_ESTA, semQuemEstaAquiNasLinhas } from "../src/a-pauta-que-nao-se-contradiz.js";
import { pautaDeQuemNaoEsta, pautaDosAusentesDaHistoria } from "../src/a-ficha-da-cena.js";
import { O_LUGAR_DO_INIMIGO_DA_LEI } from "../src/a-luta-que-a-lei-abre.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const tipos = (r) => r.contradicoes.map((c) => c.tipo);
const TIPO = O_NOME_DITO_E_QUEM_ESTA.tipo;

/* o mundo da suíte: um «Dorvan» da espinha, longe; o guardião deste andar, «Dorvan Pedra-Funda, o Selo Vivo» */
const GUARDIAO = Object.freeze({ nome: "Dorvan Pedra-Funda, o Selo Vivo", rotulo: O_LUGAR_DO_INIMIGO_DA_LEI.rotulo });
const ESPINHA = { atos: [{ marcos: [{ quem: "Dorvan", onde: "a Escada Rota", cidade: "Patamar Nove" }] }] };
const CENA = [{ nome: "Hesk Barra-Fria" }];
const presentes = aPresencaComALei(CENA, GUARDIAO);
const nomes = ["Dorvan", "Hesk Barra-Fria", GUARDIAO.nome];
const procura = (frase, extra = {}) => {
  const nome = nomeProcurado(frase, extra.nomes || nomes, { perto: extra.perto || presentes });
  return { nome, r: nome ? procurarPessoa(nome, { presentes: extra.presentes || presentes, espinha: extra.espinha || ESPINHA, longe: extra.longe || [], lugarAtual: "O Balcão Torto" }) : null };
};

sec("§1 a procura: o nome dito e quem está aqui");
{
  const { nome, r } = procura("Procuro Dorvan e pergunto por que ele guarda este andar");
  t("1. o exato longe × o começo presente: o nome procurado é o de quem está (o guardião)", nome === GUARDIAO.nome, nome);
  t("2. …e a procura o acha aqui, pelo nome inteiro de quem está", r && r.desfecho === "aqui" && r.nome === GUARDIAO.nome, JSON.stringify(r));
  t("3. …a linha diz que está aqui, e não a distância do de longe", /está aqui/.test(linhaDaProcura(r)) && !/🧭/.test(linhaDaProcura(r)), linhaDaProcura(r));
  /* o par: a fiação de antes (a presença sem quem a lei põe aqui) é o defeito da sessão */
  const antes = procura("Procuro Dorvan", { nomes: ["Dorvan", "Hesk Barra-Fria"], perto: CENA, presentes: CENA });
  t("4. o par: sem o guardião na presença, a procura vai ao de longe (o defeito da 33.ª)", antes.r && antes.r.desfecho === "noutro_lugar" && antes.r.nome === "Dorvan", JSON.stringify(antes.r));
  const base = procura("Procuro Dorvan Pedra-Funda");
  t("5. o epíteto dito pela base («Dorvan Pedra-Funda»): é o guardião", base.r && base.r.desfecho === "aqui" && base.r.nome === GUARDIAO.nome, JSON.stringify(base));
  const titulo = procura("Procuro o Selo Vivo");
  t("6. dito pelo título («o Selo Vivo»): é o guardião", titulo.nome === GUARDIAO.nome && titulo.r.desfecho === "aqui", JSON.stringify(titulo));
  const inteiro = procura("Procuro Dorvan Pedra-Funda, o Selo Vivo");
  t("7. dito inteiro: é o guardião", inteiro.nome === GUARDIAO.nome && inteiro.r.desfecho === "aqui", JSON.stringify(inteiro));
  /* o nome inteiro do de longe continua a ser ele: o inteiro decide antes do presente */
  const longo = procura("Procuro Ulla Rio-Turvo", { nomes: ["Ulla Rio-Turvo", "Ulla"], perto: [{ nome: "Ulla" }], presentes: [{ nome: "Ulla" }], espinha: { atos: [{ marcos: [{ quem: "Ulla Rio-Turvo", onde: "o Moinho Cego", cidade: "Vau Baixo" }] }] } });
  t("8. o inverso: o nome inteiro do de longe («Ulla Rio-Turvo», com «Ulla» presente) é o de longe", longo.nome === "Ulla Rio-Turvo" && longo.r.desfecho === "noutro_lugar", JSON.stringify(longo));
  const curto = procura("Procuro Ulla", { nomes: ["Ulla Rio-Turvo", "Ulla"], perto: [{ nome: "Ulla" }], presentes: [{ nome: "Ulla" }], espinha: { atos: [{ marcos: [{ quem: "Ulla Rio-Turvo", onde: "o Moinho Cego", cidade: "Vau Baixo" }] }] } });
  t("9. …e o primeiro nome dito, com ela presente, é ela", curto.nome === "Ulla" && curto.r.desfecho === "aqui", JSON.stringify(curto));
}
{
  /* começo × começo, um presente: «Ilda Mão-Leve» aqui, «Ilda Vau-Seco» noutro lugar (o longe da presença única) */
  const aqui = [{ nome: "Ilda Mão-Leve" }];
  const longe = [{ nome: "Ilda Vau-Seco", onde: "o Cais Velho" }];
  const x = procura("Procuro a Ilda", { nomes: ["Ilda Vau-Seco", "Ilda Mão-Leve"], perto: aqui, presentes: aqui, longe });
  t("10. começo × começo com um presente: é a presente", x.nome === "Ilda Mão-Leve" && x.r.desfecho === "aqui", JSON.stringify(x));
  /* exato × exato: dois «Teo», um aqui e um na espinha */
  const y = procura("Procuro Teo", { nomes: ["Teo"], perto: [{ nome: "Teo" }], presentes: [{ nome: "Teo" }], espinha: { atos: [{ marcos: [{ quem: "Teo", onde: "a Torre Baixa", cidade: "Patamar Dois" }] }] } });
  t("11. exato presente × exato longe: o presente", y.r && y.r.desfecho === "aqui", JSON.stringify(y));
  /* o exato longe na lista de quem está noutro lugar (e não na espinha) × o começo presente */
  const z = procura("Onde está Mirko?", { nomes: ["Mirko", "Mirko Sal-Grosso"], perto: [{ nome: "Mirko Sal-Grosso" }], presentes: [{ nome: "Mirko Sal-Grosso" }], longe: [{ nome: "Mirko", onde: "a Forja do Leste" }] });
  t("12. o exato no longe da presença × o começo presente: o presente", z.r && z.r.desfecho === "aqui" && z.r.nome === "Mirko Sal-Grosso", JSON.stringify(z));
}
{
  /* ninguém presente, dois longe: o exato antes do começo, seja qual for a ordem da lista */
  const L1 = [{ nome: "Ansel Torto", onde: "o Moinho" }, { nome: "Ansel", onde: "o Porto Fundo" }];
  const L2 = [...L1].reverse();
  const a = procurarPessoa("Ansel", { longe: L1, presentes: [] });
  const b = procurarPessoa("Ansel", { longe: L2, presentes: [] });
  t("13. ninguém presente, dois longe: o de nome exato (não o primeiro da lista)", a.desfecho === "noutro_lugar" && a.nome === "Ansel" && a.onde === "o Porto Fundo", JSON.stringify(a));
  t("14. …e a ordem da lista não muda a pessoa", b.nome === a.nome && b.onde === a.onde, JSON.stringify(b));
  const c = procurarPessoa("Ansel", { longe: [L1[0]], presentes: [] });
  t("15. ninguém presente, um longe pelo começo do nome: continua a ser ele (o que já era)", c.desfecho === "noutro_lugar" && c.nome === "Ansel Torto", JSON.stringify(c));
  /* o elenco: o exato antes do começo */
  const npcs = { a: { nome: "Breno Cardo", local: "Vau Baixo" }, b: { nome: "Breno", local: "Serra Alta" } };
  const d = procurarPessoa("Breno", { npcs, presentes: [], cidadeAtual: "Patamar Nove" });
  t("16. no elenco, dois longe: o de nome exato", d.nome === "Breno" && d.onde === "Serra Alta", JSON.stringify(d));
}
{
  /* dois presentes com o mesmo nome dito: a pergunta «qual?» que já existe (não muda) */
  const r = quemONomeDiz("Ilda", { aqui: ["Ilda Mão-Leve", "Ilda Vau-Seco"], longe: [{ nome: "Ilda", onde: "o Cais" }] });
  t("17. dois presentes e um longe exato: «qual?» entre os presentes", r.estado === "qual" && r.opcoes.length === 2 && !!linhaDeQual(r.opcoes), JSON.stringify(r));
  const s = quemONomeDiz("Dorvan", { aqui: aPresencaComALei(["Hesk Barra-Fria"], GUARDIAO).map((x) => (typeof x === "string" ? x : x.nome)), longe: [{ nome: "Dorvan", onde: "a Escada Rota" }] });
  t("18. o ouvido (quemONomeDiz) com o guardião na presença: «Dorvan» é ele", s.estado === "aqui" && s.nome === GUARDIAO.nome, JSON.stringify(s));
}

sec("§2 quem a lei põe aqui é presença de quem lê a frase");
{
  const l = aPresencaComALei([{ nome: "Hesk Barra-Fria" }], GUARDIAO);
  t("19. entra uma vez, com o rótulo do que faz ali", l.length === 2 && l[1].nome === GUARDIAO.nome && l[1].papel === GUARDIAO.rotulo && l[1].deOnde === A_PRESENCA_COM_A_LEI.deOnde, JSON.stringify(l));
  const l2 = aPresencaComALei([{ nome: "Dorvan Pedra-Funda" }], GUARDIAO);
  t("20. quem já está pela base do nome não entra de novo", l2.length === 1, JSON.stringify(l2));
  const l3 = aPresencaComALei(["Hesk"], null);
  t("21. sem lei (a estrada, a luta, outro molde), a lista como veio", l3.length === 1 && l3[0] === "Hesk");
  t("22. lixo não estoura", Array.isArray(aPresencaComALei(null, 7)) && aPresencaComALei(null, 7).length === 0);
}

sec("§3 a conferência da pauta: «não está aqui» ao lado de «aqui estão só»");
const ABRE_FORA = O_VETO_DA_CENA.naoEstao.split("{")[0];
{
  /* a fonte já obedece: o veto da cena não põe em «não estão aqui» quem tem o nome de alguém daqui */
  const daFonte = oVetoDaCena({ aqui: ["Hesk Barra-Fria (comigo)", `${GUARDIAO.nome} (${GUARDIAO.rotulo})`], naoEstao: [{ nome: "Dorvan", onde: "na Escada Rota" }, { nome: "Orla", onde: "no poço" }], bancas: [] });
  t("23a. a fonte: o veto da cena não diz «Dorvan» fora com o guardião aqui (e diz quem não tem o nome de ninguém daqui)", !daFonte.includes("Escada Rota") && daFonte.includes("não estão aqui: Orla"), daFonte);
  /* a rede: a mesma linha escrita à mão (outra fonte que a escrevesse), e a conferência a vê */
  const linha = oVetoDaCena({ aqui: ["Hesk Barra-Fria (comigo)", `${GUARDIAO.nome} (${GUARDIAO.rotulo})`], bancas: [] }) + O_VETO_DA_CENA.naoEstao.replace("{lista}", "Dorvan (na Escada Rota)");
  const r = aConferenciaDaPauta({ naoPode: [linha] }, { aqui: ["Hesk Barra-Fria"], fora: ["Dorvan"], oferece: [GUARDIAO] });
  const n = r.pauta.naoPode[0];
  t("23. o veto da cena: «não estão aqui: Dorvan» com o guardião aqui é contradição", tipos(r).includes(TIPO), JSON.stringify(r.contradicoes));
  t("24. …sai o item de quem não está, e o guardião fica inteiro, uma vez", !n.includes("Escada Rota") && !n.includes(ABRE_FORA) && n.split("Pedra-Funda").length === 2, n);
  /* sem a presença dizer de que lado o de longe está (fora do catálogo): o primeiro nome do guardião (AK) já o lê como
     ele, e o item sai do mesmo jeito */
  const r2 = aConferenciaDaPauta({ naoPode: [linha] }, { aqui: ["Hesk Barra-Fria"], oferece: [GUARDIAO] });
  t("25. o de longe fora do catálogo da presença: o item de quem não está sai também", r2.contradicoes.length === 1 && !r2.pauta.naoPode[0].includes("Escada Rota") && r2.pauta.naoPode[0].split("Pedra-Funda").length === 2, JSON.stringify(r2));
  /* a linha de quem não está (a ficha da cena): «Dorvan não pode aparecer…» */
  const qn = pautaDeQuemNaoEsta({ nome: "Dorvan", onde: "a Escada Rota" }).naoPode[0];
  const r3 = aConferenciaDaPauta({ naoPode: [linha.replace(/; não estão aqui: .*$/, ""), qn] }, { aqui: ["Hesk Barra-Fria"], fora: ["Dorvan"], oferece: [GUARDIAO] });
  t("26. a linha de quem não está («Dorvan … aparecer ou falar») com o guardião aqui: sai", tipos(r3).includes(TIPO) && !r3.pauta.naoPode.includes(qn), JSON.stringify(r3));
  /* o par: o nome que só o de longe tem */
  const l4 = oVetoDaCena({ aqui: [`${GUARDIAO.nome} (${GUARDIAO.rotulo})`], naoEstao: [{ nome: "Dorvan do Cais", onde: "no cais" }], bancas: [] });
  const r4 = aConferenciaDaPauta({ naoPode: [l4] }, { fora: ["Dorvan do Cais"], oferece: [GUARDIAO] });
  t("27. o par: «Dorvan do Cais» (palavra que o guardião não tem) fica na lista de quem não está", !tipos(r4).includes(TIPO) && r4.pauta.naoPode[0].includes("Dorvan do Cais"), JSON.stringify(r4.contradicoes));
  /* o título não é primeiro nome */
  const l5 = oVetoDaCena({ aqui: [`${GUARDIAO.nome} (${GUARDIAO.rotulo})`], naoEstao: [{ nome: "Selo", onde: "na mina" }], bancas: [] });
  const r5 = aConferenciaDaPauta({ naoPode: [l5] }, { fora: ["Selo"], oferece: [GUARDIAO] });
  t("28. «Selo» longe não é o «…, o Selo Vivo» presente (o título não é o nome dito)", !tipos(r5).includes(TIPO), JSON.stringify(r5.contradicoes));
  /* o homônimo exato continua dúvida (Pacote AN) */
  const l6 = oVetoDaCena({ aqui: ["Teo (ferreiro)"], naoEstao: [{ nome: "Teo", onde: "no porto" }], bancas: [] });
  const r6 = aConferenciaDaPauta({ naoPode: [l6] }, { aqui: ["Teo"], fora: ["Teo"] });
  t("29. dois «Teo» exatos, um de cada lado: dúvida, nada sai", r6.contradicoes.length === 0 && r6.pauta.naoPode[0] === l6, JSON.stringify(r6));
  /* ninguém presente responde: nada */
  const l7 = oVetoDaCena({ aqui: ["Hesk Barra-Fria (comigo)"], naoEstao: [{ nome: "Dorvan", onde: "na Escada Rota" }], bancas: [] });
  const r7 = aConferenciaDaPauta({ naoPode: [l7] }, { aqui: ["Hesk Barra-Fria"], fora: ["Dorvan"] });
  t("30. sem ninguém presente que responda por «Dorvan»: a linha volta intacta", r7.contradicoes.length === 0 && r7.pauta.naoPode[0] === l7, JSON.stringify(r7));
}

{
  /* a gente da história longe: a linha diz o PRIMEIRO nome, e por ele responde quem está aqui */
  const aus = [{ nome: "Sabela Ventoforte", onde: "o Farol" }];
  const comPresente = pautaDosAusentesDaHistoria(aus, ["Sabela Ventoforte"], [], ["Sabela Rocha-Mansa"]);
  t("30a. «Sabela» longe (da história) com «Sabela Rocha-Mansa» aqui: a linha não a dá como ausente", comPresente === null, JSON.stringify(comPresente));
  const sem = pautaDosAusentesDaHistoria(aus, ["Sabela Ventoforte"], [], ["Hesk Barra-Fria"]);
  t("30b. o par: sem ninguém aqui de primeiro nome «Sabela», a linha vai como sempre", !!sem && /^Sabela aparecer ou falar/.test(sem.naoPode[0]), JSON.stringify(sem));
}

sec("§4 o envelope da procura entra na conferência");
{
  const longe = procurarPessoa("Dorvan", { presentes: CENA, espinha: ESPINHA });
  const env = envelopeDaProcura(longe);
  const nota = `[OUTRA COISA] fica.\n${env}\n[MAIS] também fica.`;
  const c = aProcuraNaConferencia({ ...longe, envelope: env }, nota, { aqui: CENA, oferece: [GUARDIAO] });
  t("31. «Dorvan NÃO está aqui» com o guardião presente: contradição, na secção da procura", tipos(c).includes(TIPO) && c.contradicoes[0].secao === O_NOME_DITO_E_QUEM_ESTA.secaoDaProcura && c.contradicoes[0].presente === GUARDIAO.nome, JSON.stringify(c.contradicoes));
  t("32. …o envelope sai da nota, e o resto fica como estava", !c.nota.includes("PROCURA") && c.nota === "[OUTRA COISA] fica.\n[MAIS] também fica.", JSON.stringify(c.nota));
  const sem = aProcuraNaConferencia({ ...longe, envelope: env }, nota, { aqui: CENA });
  t("33. o par: ninguém presente responde por «Dorvan» — a nota volta como veio", sem.contradicoes.length === 0 && sem.nota === nota);
  const achou = procura("Procuro Dorvan").r;
  const envA = envelopeDaProcura(achou);
  const cA = aProcuraNaConferencia({ ...achou, envelope: envA }, envA, { aqui: CENA, oferece: [GUARDIAO] });
  t("34. a procura que achou aqui não é conferida (não diz que não está)", cA.contradicoes.length === 0 && cA.nota === envA);
  const ning = { nome: "Dorvan", desfecho: "ninguem", envelope: "[PROCURA] ninguém" };
  t("35. «ninguém com esse nome» com o guardião aqui: também é contradição", tipos(aProcuraNaConferencia(ning, ning.envelope, { oferece: [GUARDIAO] })).includes(TIPO));
  const outro = { nome: "Dorvan", desfecho: "aqui", outroSitio: true, envelope: "[PROCURA] noutro sítio" };
  t("36. «noutro sítio desta cidade» com o guardião aqui: também", tipos(aProcuraNaConferencia(outro, outro.envelope, { oferece: [GUARDIAO] })).includes(TIPO));
  t("37. o envelope que já não está na nota: nada (o bilhete de um turno não vale no seguinte)", aProcuraNaConferencia({ ...longe, envelope: env }, "[OUTRA] nota", { oferece: [GUARDIAO] }).contradicoes.length === 0);
  t("38. lixo e null: a nota como veio", aProcuraNaConferencia(null, "x", null).nota === "x" && aProcuraNaConferencia(7, null, 7).nota === "");
  t("39. a tabela: os desfechos que dizem que não está", PROCURA_QUE_NAO_ESTA.desfechos.every((d) => aProcuraDizQueNaoEsta({ desfecho: d })) && !aProcuraDizQueNaoEsta({ desfecho: "aqui" }) && !aProcuraDizQueNaoEsta({ desfecho: "no_grupo" }) && !aProcuraDizQueNaoEsta(null));
}

/* §5 — a linha de um turno (escrita antes do passo) e a presença de agora */
{
  const L = ["Sabela aparecer ou falar aqui: está noutro lugar", "o resto fica"];
  t("40. a linha velha de quem agora está (nome inteiro) sai", JSON.stringify(semQuemEstaAquiNasLinhas(L, { aqui: [{ nome: "Sabela Rocha-Mansa" }] })) === JSON.stringify(["o resto fica"]));
  t("41. com outra pessoa aqui, a linha fica igual", semQuemEstaAquiNasLinhas(L, { aqui: ["Orla"] }) === L);
  t("42. o guardião do andar conta como presente", semQuemEstaAquiNasLinhas(["Dorvan aparecer ou falar aqui: está noutro lugar"], { aqui: [], oferece: [{ nome: "Dorvan Pedra-Funda, o Selo Vivo" }] }).length === 0);
  t("43. sem ninguém aqui, ou lixo, nada muda", semQuemEstaAquiNasLinhas(L, {}) === L && semQuemEstaAquiNasLinhas(L, null) === L && Array.isArray(semQuemEstaAquiNasLinhas(null, { aqui: ["Orla"] })));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
