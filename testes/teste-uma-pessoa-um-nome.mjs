/* teste-uma-pessoa-um-nome.mjs (04/12/2026, Pacote U do lote da 21.ª — «uma pessoa, um nome; a cena é de agora»)

   A 25.ª sessão jogada (mente/lancamento/mestre-vivo-sessao-25.md) e as classes deste pacote, cada uma pela
   classe e nunca pelo caso da sessão (os nomes aqui são outros, de propósito):
     V2  — uma pessoa tem uma designação só por pedido: o nome que a mesa da luta já mostrou na tela não é
           segredo (a régua do nome escondido cede); e a luta que termina diz quem caiu e quem está de pé;
     V7  — a presença é função do lugar de agora: quem o registo põe num sítio de outra cidade fica lá
           (cena.js#cidadeDoSitio, quem-esta-aqui.js#osSitiosConhecidos), e o figurante novo nasce com a
           cidade no registo (o-figurante.js);
     V11 — quem está à frente leva a figura que se vê, pela tabela dos nomes (sexoDoNome), mesmo sem registo;
     miúdos — o bordão é de quem o tem (npcs.js#oBordaoDasNotas, ficha-de-ator.js); o morto sai do registo
           de quem está (recibo-da-luta.js#osCaidosNoRegisto), do veto que o protegia (quests-do-turno.js) e do
           texto das cartas (biblioteca-de-quests.js#semOMortoNoTexto).
   Cada classe com o par do outro lado (menção não é presença; o portão morde só o necessário). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { elencoDaCena, cidadeDoSitio, O_SITIO_SABE_A_CIDADE } from "../src/cena.js";
import { quemEstaAqui, quemAgeAqui, osSitiosConhecidos, OS_SITIOS_CONHECIDOS } from "../src/quem-esta-aqui.js";
import { oFiguranteDaCena, O_FIGURANTE_DA_CENA } from "../src/motor/o-figurante.js";
import { oBordaoDasNotas, O_BORDAO_DAS_NOTAS, resumoNPCsParaPrompt } from "../src/npcs.js";
import { aFichaDeAtor, A_VEZ_DA_MARCA } from "../src/motor/ficha-de-ator.js";
import { oFimDaLuta, O_FIM_DA_LUTA, osCaidosNoRegisto } from "../src/recibo-da-luta.js";
import { oQueAMesaMostra, osNomesEscondidos, semONomeEscondido, quemEstaAFrente, oFatoDoConfronto } from "../src/motor/a-resolucao-a-vista.js";
import { osPassosDasQuests } from "../src/a-quest-manda.js";
import { aMesaDasQuests } from "../src/motor/quests-do-turno.js";
import { semOMortoNoTexto, O_MORTO_SAI_DA_CARTA, osMortosDaLuta } from "../src/biblioteca-de-quests.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (...p) => fs.readFileSync(path.join(AQUI, "..", "src", ...p), "utf8");
const save = (n) => JSON.parse(JSON.parse(fs.readFileSync(path.join(AQUI, "bancada-da-troca", "estados", n + ".json"), "utf8")).ls.taverna_save_v1);
const J = (x) => JSON.stringify(x);
const arr = (x) => (Array.isArray(x) ? x : []);
let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : J(info)) : "")); } };
const sec = (s) => console.log("\n" + s);

/* um mapa de três cidades conhecidas e uma por descobrir, com as rotas */
const MAPA = {
  cidades: [
    { nome: "Vau Seco", porte: "vila", descoberta: true, pisada: true, x: 10, y: 10 },
    { nome: "Pedra Alta", porte: "vila", descoberta: true, pisada: true, x: 12, y: 10 },
    { nome: "Lago Fundo", porte: "aldeia", descoberta: true, x: 14, y: 10 },
    { nome: "Monte Ermo", porte: "aldeia", descoberta: false, x: 30, y: 30 },
  ],
  rotas: [{ de: "Vau Seco", para: "Pedra Alta", dias: 1 }, { de: "Pedra Alta", para: "Lago Fundo", dias: 1 }],
};
/* os sítios de cada cidade, como o App os passa (locaisDaCidade + arredoresDaCidade) */
const SITIOS_DE = {
  "Vau Seco": [{ nome: "A Caneca Rachada" }, { nome: "O Mercado do Sal" }],
  "Pedra Alta": [{ nome: "O Celeiro Velho" }, { nome: "A Forja Torta" }],
  "Lago Fundo": [{ nome: "A Ponte das Cordas" }, { nome: "O Mercado do Sal" }],
  "Monte Ermo": [{ nome: "A Torre Cega" }],
};
const sitiosDe = (c) => SITIOS_DE[c.nome] || [];
const SITIOS = osSitiosConhecidos(MAPA, sitiosDe, "Pedra Alta");
/* o moço da Caneca Rachada (Vau Seco), registado só com o sítio — como o registo antigo guardava */
const BRUNO = { nome: "Bruno Mão-Leve", papel: "moço da casa", genero: "homem", local: "A Caneca Rachada", status: "vivo", notas: "gente do lugar, posta em cena pelo sistema · fala: inventa provérbios" };
const NPCS = { "Bruno Mão-Leve": BRUNO };

/* ================= V7 · a presença é função do lugar de agora ================= */
sec("V7 · quem fica para trás não vai atrás do herói");
t("os sítios conhecidos: as cidades descobertas e a de agora, cada sítio com a sua cidade (a por descobrir fica de fora)",
  SITIOS.some((s) => s.nome === "A Caneca Rachada" && s.cidade === "Vau Seco") && !SITIOS.some((s) => s.cidade === "Monte Ermo"), SITIOS);
t("lixo não estoura (o mapa nulo, o sitiosDe que estoura)", J(osSitiosConhecidos(null, sitiosDe)) === "[]" && J(osSitiosConhecidos(MAPA, () => { throw new Error("x"); })) === "[]");
t("o teto de cidades lidas é de tabela", OS_SITIOS_CONHECIDOS.max >= 4);
t("PAR · sem «sitios», a regra de sempre: o registo só com o sítio é «paradeiro não registrado» (presente)",
  elencoDaCena(NPCS, "Pedra Alta", MAPA).aqui.some((x) => x.nome === "Bruno Mão-Leve"));
const elP = elencoDaCena(NPCS, "Pedra Alta", MAPA, { sitios: SITIOS });
t("com «sitios», o moço da Caneca Rachada está em Vau Seco — longe de Pedra Alta, a um dia",
  !elP.aqui.some((x) => x.nome === "Bruno Mão-Leve") && elP.longe.some((x) => x.nome === "Bruno Mão-Leve" && x.onde === "Vau Seco"), elP);
t("…e em Lago Fundo também (a duas cidades)", elencoDaCena(NPCS, "Lago Fundo", MAPA, { sitios: SITIOS }).longe.some((x) => x.nome === "Bruno Mão-Leve" && x.onde === "Vau Seco"));
t("PAR · na cidade dele (Vau Seco), continua aqui", elencoDaCena(NPCS, "Vau Seco", MAPA, { sitios: SITIOS }).aqui.some((x) => x.nome === "Bruno Mão-Leve"));
t("PAR · quem anda com o herói (o grupo) está onde ele está, diga o registo o sítio que disser",
  elencoDaCena(NPCS, "Lago Fundo", MAPA, { sitios: SITIOS, comGrupo: [{ nome: "Bruno Mão-Leve" }] }).aqui.some((x) => x.nome === "Bruno Mão-Leve" && x.motivo === "viaja com você"));
t("o portão morde só o necessário: o local descritivo («atrás do balcão») continua plausível",
  elencoDaCena({ X: { nome: "Xisto", local: "atrás do balcão", status: "vivo" } }, "Pedra Alta", MAPA, { sitios: SITIOS }).aqui.some((x) => x.nome === "Xisto"));
t("o sítio com o mesmo nome em duas cidades (O Mercado do Sal) não decide nada — a dúvida não morde",
  cidadeDoSitio({ local: "O Mercado do Sal" }, SITIOS, "Pedra Alta") === "");
t("o sítio que também é desta cidade fica desta cidade", cidadeDoSitio({ local: "O Mercado do Sal" }, SITIOS, "Lago Fundo") === "");
t("o nome curto demais não casa (o mínimo é de tabela)", O_SITIO_SABE_A_CIDADE.minimo >= 3 && cidadeDoSitio({ local: "Rua" }, [{ nome: "A Ru", cidade: "Vau Seco" }], "Pedra Alta") === "");
t("o registo com a cidade escrita resolve-se pela cidade, como sempre (com ou sem sítios)",
  elencoDaCena({ B: { ...BRUNO, local: "A Caneca Rachada, em Vau Seco" } }, "Pedra Alta", MAPA).longe.some((x) => x.onde === "Vau Seco"));
/* a presença única: o ouvido, a tela e o veto da cena leem quemEstaAqui */
const q1 = quemEstaAqui({ npcs: NPCS, cidadeAtual: "Pedra Alta", mapa: MAPA, lugar: { nome: "O Celeiro Velho", cidade: "Pedra Alta", distancia: "dentro" }, lugares: SITIOS_DE["Pedra Alta"].map((l) => ({ ...l, onde: "dentro" })), sitios: SITIOS });
t("quemEstaAqui com «sitios»: em Pedra Alta, no Celeiro, Bruno não está no «aqui» nem age — está no longe",
  !arr(q1.aqui).some((x) => x.nome === "Bruno Mão-Leve") && !quemAgeAqui(q1).some((x) => x.nome === "Bruno Mão-Leve") && q1.longe.some((x) => x.nome === "Bruno Mão-Leve"), q1);
const q0 = quemEstaAqui({ npcs: NPCS, cidadeAtual: "Pedra Alta", mapa: MAPA, lugar: { nome: "O Celeiro Velho", cidade: "Pedra Alta", distancia: "dentro" }, lugares: SITIOS_DE["Pedra Alta"].map((l) => ({ ...l, onde: "dentro" })) });
t("PAR · sem «sitios» (como era): Bruno fica no «aqui» de Pedra Alta (a lista que a tela e o ouvido leem) — o defeito da 25.ª", arr(q0.aqui).some((x) => x.nome === "Bruno Mão-Leve"));
const q2 = quemEstaAqui({ npcs: NPCS, cidadeAtual: "Vau Seco", mapa: MAPA, lugar: { nome: "A Caneca Rachada", cidade: "Vau Seco", distancia: "dentro" }, lugares: SITIOS_DE["Vau Seco"].map((l) => ({ ...l, onde: "dentro" })), sitios: SITIOS });
t("PAR · de volta à Caneca Rachada, Bruno está em cena", [...quemAgeAqui(q2), ...(q2.doSitio || [])].some((x) => x.nome === "Bruno Mão-Leve"), q2);
t("a fiação: a presença única do App passa os sítios (quemAgora) e o registo do turno também (elencoDaOnda)",
  /sitios: vale\("QUEM ESTÁ · os lugares das cidades", \(\) => sitiosConhecidosAgora\(\)/.test(ler("App.jsx")) && /sitios: sitiosConhecidosAgora\(\) \}\);\n      const lacos/.test(ler("App.jsx")));

sec("V7 · o figurante nasce com a cidade no registo");
const fig = oFiguranteDaCena({ lugar: { nome: "A Forja Torta" }, cidadeAtual: "Pedra Alta", dia: 3, mundo: { genero: "Fantasia medieval" }, nomeCampanha: "prova", npcs: {} }, { atende: { nome: "Tomé Sete-Dedos", rotulo: "ajudante de forja", genero: "homem" } });
t("o registo do figurante diz o sítio E a cidade («A Forja Torta, em Pedra Alta»)", !!fig && fig.ficha.local === O_FIGURANTE_DA_CENA.localComCidade.replace("{sitio}", "A Forja Torta").replace("{cidade}", "Pedra Alta"), fig && fig.ficha);
t("…e a presença lê-o pela cidade sem precisar dos sítios", !!fig && elencoDaCena({ [fig.nome]: fig.ficha }, "Lago Fundo", MAPA).longe.some((x) => x.onde === "Pedra Alta"));
const figR = oFiguranteDaCena({ cidadeAtual: "Pedra Alta", dia: 3, mundo: { genero: "Fantasia medieval" }, nomeCampanha: "prova", npcs: {} }, { atende: { nome: "Tomé Sete-Dedos", rotulo: "aguadeiro", genero: "homem" } });
t("PAR · na rua (sem sítio), o registo diz a cidade, como sempre", !!figR && figR.ficha.local === "Pedra Alta");

/* ================= o bordão é de quem o tem ================= */
sec("o bordão só chega preso a quem o tem, e só com ela em cena");
const b = oBordaoDasNotas(BRUNO.notas);
t("o bordão sai das notas, inteiro, e o resto fica", b.tique === "inventa provérbios" && b.notas === "gente do lugar, posta em cena pelo sistema", b);
t("PAR · notas sem bordão ficam como estão", oBordaoDasNotas("deve dois favores ao herói").notas === "deve dois favores ao herói" && oBordaoDasNotas("deve dois favores ao herói").tique === "");
t("lixo não estoura", oBordaoDasNotas(null).notas === "" && O_BORDAO_DAS_NOTAS.fala instanceof RegExp);
const lista = resumoNPCsParaPrompt({ ...NPCS, Ana: { nome: "Ana Ribeira", papel: "pescadora", local: "Lago Fundo", status: "vivo", notas: "deve dois favores ao herói", ultimaVez: 9, consultas: 2, relacao: "aliado" } }, undefined, null);
t("a lista das PESSOAS CONHECIDAS (de toda a campanha) não leva o bordão de ninguém", !/provérbios/.test(lista), lista);
t("PAR · …e continua a levar as notas que dizem quem a pessoa é", /deve dois favores ao herói/.test(lista), lista);
const NOTA_CENA = "ONDE      Na Caneca Rachada, dentro de Vau Seco\nEM CENA   Bruno Mão-Leve (moço da casa)";
const fichaCom = aFichaDeAtor({ frase: "Bruno, que barulho foi aquele?", nota: NOTA_CENA, estado: { personagem: { nome: "Lia", grupo: [] }, npcs: NPCS } }).texto;
const linhaFala = (fichaCom.split("\n").find((l, i, a) => /^  Fala:/.test(l) && /^Bruno Mão-Leve/.test(a[i - 1] || "")) || "");
t("em cena, a ficha do turno dá a voz dele debaixo do nome (o traço, ou a forma de fora dele)", /provérbio/.test(linhaFala) || linhaFala.includes(A_VEZ_DA_MARCA.fora.proverbio), fichaCom);
const fichaSem = aFichaDeAtor({ frase: "Olho a ponte.", nota: "ONDE      Na Ponte das Cordas, dentro de Lago Fundo\nEM CENA   Ana Ribeira (pescadora)", estado: { personagem: { nome: "Lia", grupo: [] }, npcs: { ...NPCS, Ana: { nome: "Ana Ribeira", papel: "pescadora", notas: "" } } } }).texto;
t("PAR · com ele fora de cena, o bordão dele não aparece na ficha de ninguém", !/provérbio/.test(fichaSem), fichaSem);

/* ================= V2 · quem caiu, e quem está de pé ================= */
sec("V2 · a luta que termina diz quem caiu e quem está de pé");
const HEROI = { nome: "Lia Fenda-Clara", genero: "mulher", vida: 7, vidaMax: 11, grupo: [{ nome: "Duarte o Ruivo", genero: "homem", vida: 3, vidaMax: 14 }, { nome: "Mira", genero: "mulher", vida: 9, vidaMax: 9 }] };
const fim = oFimDaLuta({ inimigos: [{ nome: "Vasco Dente-Fino", vida: 0, derrotado: true }], heroi: HEROI, grupo: HEROI.grupo });
t("o fato: quem caiu, pela designação da mesa, e quem está de pé, com o corpo e no gênero",
  !!fim && fim.acabou[0] === "na luta caiu Vasco Dente-Fino; de pé, vivos: Lia Fenda-Clara (ferida), Duarte o Ruivo (mal ferido) e Mira (inteira)", fim);
const fim2 = oFimDaLuta({ inimigos: [{ nome: "Vasco Dente-Fino", vida: 0, derrotado: true, rendido: true }, { nome: "Rato", vida: 0, derrotado: true, desacordado: true }, { nome: "Fujão", fugiu: true }], heroi: HEROI, grupo: [{ nome: "Duarte o Ruivo", vida: 0, vidaMax: 14 }] });
t("o rendido e o sem sentidos dizem-se; quem fugiu não caiu; o companheiro a 0 não está de pé",
  !!fim2 && /Vasco Dente-Fino \(rendido\)/.test(fim2.acabou[0]) && /Rato \(sem sentidos\)/.test(fim2.acabou[0]) && !/Fujão/.test(fim2.acabou[0]) && !/Duarte/.test(fim2.acabou[0]), fim2);
t("PAR · ninguém caiu (todos fugiram): nada a dizer", oFimDaLuta({ inimigos: [{ nome: "Fujão", fugiu: true }], heroi: HEROI }) === null);
const muitos = oFimDaLuta({ inimigos: Array.from({ length: 6 }, (_, i) => ({ nome: "Bartolomeu Voz-de-Trovão " + i, vida: 0 })), heroi: HEROI, grupo: HEROI.grupo });
t("no teto, cede a lista dos caídos («e mais N»), e quem está de pé vai inteiro", !!muitos && muitos.acabou[0].length <= O_FIM_DA_LUTA.teto && /e mais \d/.test(muitos.acabou[0]) && /de pé, vivos: .*\)$/.test(muitos.acabou[0]), muitos && muitos.acabou[0]);
t("a linha tem teto de tabela, e lixo não estoura", O_FIM_DA_LUTA.teto <= 240 && oFimDaLuta(null) === null && oFimDaLuta({ inimigos: "x" }) === null);
t("a fiação: o fecho da luta põe o fato no DESFECHO (golpeFinalEnvelopeRef) e mata no registo", /oFimDaLuta\(\{ inimigos: c\.inimigos/.test(ler("App.jsx")) && /osCaidosNoRegisto\(npcsRef\.current, derrotados, diaRef\.current\)/.test(ler("App.jsx")));

sec("V2 · o morto sai do registo de quem está");
const REG = { "Vasco Dente-Fino": { nome: "Vasco Dente-Fino", local: "O Celeiro Velho", status: "vivo", notas: "" }, Rato: { nome: "Rato", status: "vivo" } };
const reg2 = osCaidosNoRegisto(REG, [{ nome: "Vasco Dente-Fino", vida: 0, derrotado: true }, { nome: "Rato", vida: 0, derrotado: true, desacordado: true }], 4);
t("quem morreu na luta fica «morto» no registo, com o dia", reg2["Vasco Dente-Fino"].status === "morto" && /dia 4/.test(reg2["Vasco Dente-Fino"].notas), reg2);
t("PAR · o sem sentidos não morreu", reg2.Rato.status === "vivo");
t("o registo é substituído, nunca mutado; sem morte, o MESMO objeto", REG["Vasco Dente-Fino"].status === "vivo" && osCaidosNoRegisto(REG, [{ nome: "Ninguém", vida: 0 }], 1) === REG);
t("e o morto sai da cena (e da linha de quem mora na cidade)", !elencoDaCena(reg2, "Pedra Alta", MAPA).aqui.some((x) => x.nome === "Vasco Dente-Fino"));

/* ================= V2 · uma pessoa, um nome ================= */
sec("V2 · o nome que a mesa já mostrou não é segredo");
t("a mesa mostra quem está na luta aberta e quem caiu numa luta (o livro de fatos)",
  J(oQueAMesaMostra({ combate: { inimigos: [{ nome: "Doran Barba-Ruiva, o Barão Rubro" }] }, factos: { pessoas: { "npc|Vasco": { nome: "Vasco Dente-Fino", derrotado: { dia: 1, como: "morto" } }, "npc|Ana": { nome: "Ana Ribeira", visto: { de: 1 } } } } })) === J(["Doran Barba-Ruiva, o Barão Rubro", "Vasco Dente-Fino"]));
t("lixo não estoura", J(oQueAMesaMostra(null)) === "[]");
const svC = save("confronto");
const passosC = osPassosDasQuests(svC, {});
const escSem = osNomesEscondidos(passosC);
const escCom = osNomesEscondidos(passosC, { mostra: ["Doran Barba-Ruiva, o Barão Rubro"] });
t("PAR · fora da luta, o nome que a quest esconde continua escondido", escSem.some((x) => /Doran/.test(x.nome)), escSem);
t("com a luta aberta contra ele, a régua cede: nada escondido", !escCom.some((x) => /Doran/.test(x.nome)), escCom);
const PAUTA_LUTA = { desfecho: ["na luta caiu Doran Barba-Ruiva, o Barão Rubro; de pé, vivos: Lia (inteira)"], luta: ["Doran Barba-Ruiva, o Barão Rubro — 9 de dano [CAIU]"] };
const pL = semONomeEscondido(PAUTA_LUTA, escCom);
t("…e a pauta da luta diz a pessoa por uma designação só (o desfecho e o envelope com o mesmo nome)", pL === PAUTA_LUTA);
t("a fiação: a régua do fim da pauta lê o que a mesa mostra", /osNomesEscondidos\(osPassosDasQuests\([^\n]*\{ mostra: oQueAMesaMostra\(\{ combate: \$ref\.combate, factos: \$ref\.factos \}\) \}\)/.test(ler("motor", "pauta-do-turno.js")));

/* ================= V11 · a figura de quem está à frente ================= */
sec("V11 · quem está à frente tem a figura que se vê");
const CONF = { tabela: "confronto", quest: { nome: "Elara Sal-Negro" }, criatura: "quem guarda o Celeiro Velho" };
const fr = quemEstaAFrente(CONF, { npcs: { "Elara Sal-Negro": { nome: "Elara Sal-Negro" } } });
t("sem sexo no registo nem figura da quest, o nome de tabela diz a figura (sem dizer o nome)", !!fr && /\(uma mulher\)$/.test(fr.quem) && !/Elara/.test(fr.quem), fr);
const frM = quemEstaAFrente({ ...CONF, quest: { nome: "Doran Barba-Ruiva, o Barão Rubro" } }, {});
t("…e o homem com título", !!frM && /um homem, o Barão Rubro/.test(frM.quem), frM);
t("PAR · o nome que a tabela não conhece não ganha figura inventada", quemEstaAFrente({ ...CONF, quest: { nome: "Zzyx Qorr" } }, {}).quem === "quem guarda o Celeiro Velho");
t("PAR · o sexo do registo manda sobre a tabela", /um homem/.test(quemEstaAFrente(CONF, { npcs: { "Elara Sal-Negro": { nome: "Elara Sal-Negro", genero: "homem" } } }).quem));
t("o fato do confronto leva a figura e o veto dos outros presentes", (() => { const f = oFatoDoConfronto(CONF, { presentes: ["Mira"] }); return f.naoPode.some((l) => /quem guarda o Celeiro Velho \(uma mulher\), e não é nenhum deles/.test(l)); })());
t("a fiação: o confronto deriva a figura pela gente da quest (aFiguraDaGente) e cede o nome com a luta aberta",
  /figura = aFiguraDaGente\(ppQ, estadoDasQuests\(\), mundoDaBase\(\)\)/.test(ler("App.jsx")) && /oQueAMesaMostra\(\{ combate: combateRef\.current, factos: factosRef\.current \}\)/.test(ler("App.jsx")));

/* ================= o morto sai dos vetos e das cartas ================= */
sec("o morto sai do veto que o protegia e do texto das cartas");
const svE = save("escolta");
const regs = svE.espinha.quests.registos.map((r) => (r.id !== "o_salvo_conduto" ? r : { ...r, papeis: { ...r.papeis, tenente: { ...r.papeis.tenente, id: "npc|Piotr" }, guarda: { ...r.papeis.guarda, id: "npc|Piotr" } } }));
const E0 = { ...svE, espinha: { ...svE.espinha, quests: { ...svE.espinha.quests, registos: regs } }, cidadeAtual: "Casa clara", lugar: { nome: "O Posto dos Andarilhos", cidade: "Casa clara" } };
const FACT = { ...(E0.factos || {}), pessoas: { ...((E0.factos || {}).pessoas || {}), "npc|Piotr": { nome: "Piotr", visto: { de: 1, ate: 1, vezes: 1 }, derrotado: { dia: 1, como: "morto" } } } };
const mVivo = aMesaDasQuests(E0, { cena: { presentes: ["Piotr"], lugar: "O Posto dos Andarilhos" } });
const mMorto = aMesaDasQuests({ ...E0, factos: FACT }, { cena: { presentes: [], lugar: "O Posto dos Andarilhos" } });
t("PAR · vivo, a mão da quest tem o veto «não sair da história por morte»", !!mVivo && mVivo.naoPode.some((l) => /por morte/.test(l)), mVivo && mVivo.naoPode);
t("morto na luta, o veto cai — e fica só «morreu na luta»", !!mMorto && !mMorto.naoPode.some((l) => /por morte/.test(l)) && mMorto.naoPode.some((l) => /morreu na luta/.test(l)), mMorto && mMorto.naoPode);
t("(a mesma régua do livro: osMortosDaLuta)", osMortosDaLuta("o_salvo_conduto", regs.find((r) => r.id === "o_salvo_conduto"), { estado: { ...E0, factos: FACT } }).some((m) => m.papel === "tenente"));
const CUSTA = "A lei anda devagar. Enquanto o papel passa de mesa em mesa, os braços continuam presos, e {feitor} fica sabendo quem levou as contas.";
t("a oração que nomeia o morto sai do lado da carta; o resto fica", semOMortoNoTexto(CUSTA, ["feitor"]) === "A lei anda devagar. Enquanto o papel passa de mesa em mesa, os braços continuam presos.");
t("a frase que só fala dele sai inteira", semOMortoNoTexto("{feitor} vai lembrar da sua cara. O resto da rua fica calado.", ["feitor"]) === "O resto da rua fica calado.");
t("PAR · com ele vivo, o texto fica como era", semOMortoNoTexto(CUSTA, []) === CUSTA && semOMortoNoTexto(CUSTA, ["outro"]) === CUSTA);
t("a carta nunca perde um lado: se nada sobra, o texto fica", semOMortoNoTexto("{feitor} vai lembrar.", ["feitor"]) === "{feitor} vai lembrar." && O_MORTO_SAI_DA_CARTA.oracoes instanceof RegExp);

sec("V7 · o motor lê a mesma presença (a bancada frases-da-cena-de-agora achou Ondine no «aqui estão só» do motor)");
const PT = ler("motor", "pauta-do-turno.js");
const PD = ler("motor", "pedido-do-turno.js");
const PR = ler("motor", "preludio-do-turno.js");
const LV = ler("motor", "livro-do-turno.js");
const APP = ler("App.jsx");
t("a pauta: o quemAgora do motor passa os lugares das cidades conhecidas", /sitios: vale\("QUEM ESTÁ · os lugares das cidades", \(\) => sitiosConhecidos\(\), \[\]\)/.test(PT));
t("a pauta: todo elencoDaCena do turno lê os sítios (nenhum sem)", !/elencoDaCena\(\$ref\.npcs, \$ref\.cidadeAtual, \$ref\.mapa, \{ (?!sitios)/.test(PT) && (PT.match(/sitios: sitiosDoTurno\(\)/g) || []).length >= 5);
t("a pauta: a conta é a de quem-esta-aqui.js, uma vez por turno, em try/calou", /osSitiosConhecidos\(\$ref\.mapa,/.test(PT) && /let sitiosMemo = null;/.test(PT) && /calou\("os lugares das cidades conhecidas"/.test(PT));
t("o pedido e o prelúdio: quem age aqui lê os sítios", /lugares: \[\], sitios: sitiosConhecidos\(\)/.test(PD) && /lugares: lugaresDaqui\(\), sitios: sitiosConhecidos\(\)/.test(PR));
t("o livro: a cena lê os sítios que o App lhe dá", /\.\.\.\(Array\.isArray\(E\.sitios\) \? \{ sitios: E\.sitios \} : \{\}\)/.test(LV) && /const rl = \{ \.\.\.retratoDoLivro\(\), personagem: pers, sitios: sitiosConhecidosAgora\(\) \}; anotarNoLivro\("o fim da resposta", oQueACenaDaAoLivro\(rl,/.test(APP));

console.log(`\n${ok} ok · ${mal} mal`);
if (mal) process.exit(1);
