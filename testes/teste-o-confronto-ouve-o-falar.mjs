/* O CONFRONTO OUVE O FALAR, E OS MIÚDOS (04/12/2026, Pacote X, a 25.ª sessão jogada)

   Com o cartão do confronto aberto, três frases seguidas de falar — pagar a dívida, chegar de mãos à vista e
   dizer que vinha tratar dela, «quero conversar com ela» — nunca marcaram «Falar», e uma quarta («chego perto…
   e pago a dívida») marcou «Espreitar»: a oração de andar ganhava do ato. A classe: a frase escolhe pelo ATO
   PRINCIPAL, oração a oração (o-confronto-da-quest.js#O_ATO_PRINCIPAL); andar é circunstância; pagar e pedir
   ao outro são proposta (Falar); o nome dito como assunto («falo com a Ilsa sobre o ogro») não tira a frase
   do cartão por quem é o assunto, e quem é o destinatário de fora do confronto tira.

     §1 as tabelas lidas de volta (cada escolha tem o que a diz; o ato principal tem as peças)
     §2 cada escolha do confronto por palavras próprias
     §3 a negação · §4 a circunstância que engana · §5 a ambígua · §6 destinatário e assunto
     §7 o que não é escolha (o gesto, a pergunta, a condicional) · §8 a estrada
     §9 os miúdos, um caso por classe (o golpe que derruba, quem volta, a porta de agora, a economia dos
        achados, o marco do anoitecer, o nome do item, o feixe de tochas, a fala antes do dado, o prêmio na
        pauta, o nome escondido na porta do lugar)

   As frases daqui NÃO são as da sessão: são a classe, dita de outros jeitos. */
import fs from "node:fs";
import { oCartaoDianteDaFrase, O_QUE_A_ESCOLHA_DIZ, O_ATO_PRINCIPAL, A_FRASE_DIANTE_DO_CARTAO } from "../src/o-confronto-da-quest.js";
import { oArmamentoDaFicha } from "../src/o-que-o-heroi-empunha.js";
import { osAdversariosDoEncontro } from "../src/a-luta-e-a-cena.js";
import { escolhasDoEncontro, ESCOLHAS_DO_CONFRONTO, ESCOLHAS_DO_ENCONTRO } from "../src/encontro-na-estrada.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { oOuvido } from "../src/o-ouvido.js";
import { avaliarEncontro, O_GOLPE_QUE_DERRUBA, oMenorPvDoGrupo, FAIXAS } from "../src/orcamento.js";
import { oHeroiConheceu, O_PASSADO_VOLTA, fioDaMemoria, marcarFio } from "../src/mestria.js";
import { aPortaVale, PORTA_DE_AGORA } from "../src/abas.js";
import { O_ESPOLIO_ADIANTA, O_ACHADO_ADIANTA, SECOES } from "../src/pauta.js";
import { LINHA_DO_ESPOLIO, BASE_DAS_MOEDAS, PAGA_DA_QUEST, ACHADO_DO_SITIO } from "../src/espolios.js";
import { A_ECONOMIA_DOS_ACHADOS, pagaMediaDaQuest, oAchadoNoTeto } from "../src/a-economia-dos-achados.js";
import { rolarEncontro, ACHADO_DA_ESTRADA } from "../src/encontros.js";
import { aEsperaDaFrase, oMinutoDoMarco, A_ESPERA_DA_FRASE } from "../src/motor/a-espera-da-frase.js";
import { PALAVRA_DA_HORA, rotuloDaVela } from "../src/mesa-do-mestre.js";
import { gerarLoot, PREFIXOS } from "../src/loot.js";
import { oQueOMundoDa, O_ITEM_QUE_E_USO } from "../src/os-caminhos-da-posse.js";
import { aplicarAsTransacoes } from "../src/a-troca-por-transacao.js";
import { consumivelPorId, itemConsumivel } from "../src/pocoes.js";
import { osNomesEscondidos } from "../src/motor/a-resolucao-a-vista.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const ler = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

/* um ogro que guarda a ponte e ainda não viu o herói (o confronto), e três ratos que já viram (a estrada) */
const OGRO = { fase: "escolha", tabela: "confronto", quemViu: "heroi", criatura: "o que guarda a ponte", ameaca: "competente", quantos: 1, fala: true, inimigos: [{ nome: "Grumak, o Ogro", id: "npc|grumak" }], quest: { alvo: "npc|grumak" } };
const RATOS = { fase: "escolha", quemViu: "eles", criatura: "Rato Gigante", ameaca: "fraco", quantos: 3, inimigos: [{ id: "in|r1", nome: "Rato Gigante" }, { id: "in|r2", nome: "Rato Gigante" }, { id: "in|r3", nome: "Rato Gigante" }] };
const HEROI = { moedas: 30, equipados: { arma: { nome: "Machado de Guerra", base: "Machado de Guerra", tipo: "arma" } }, habilidades: [{ nome: "Golpe Poderoso" }] };
const cenaDe = (ep) => aCenaDoOuvido({ lugar: { nome: "a ponte velha" }, pessoas: [], grupo: [{ nome: "Ilsa" }], bancas: [], ausentes: [], conhecidos: [], chao: [], ficha: HEROI, foco: "Ilsa", adversarios: osAdversariosDoEncontro(ep) });
const decidir = (frase, ep = OGRO) => oCartaoDianteDaFrase(ep, { frase, leitura: oOuvido(frase, cenaDe(ep)), pericia: "", armamento: oArmamentoDaFicha(HEROI), escolhas: escolhasDoEncontro(ep, { moedas: HEROI.moedas }) });
const marca = (frase, ep) => { const d = decidir(frase, ep) || {}; return d.marca || ""; };
const espera = (frase, ep) => { const d = decidir(frase, ep) || {}; return !d.marca && !!d.espera; };

sec("§1 as tabelas lidas de volta");
{
  t("toda escolha do confronto (menos o «Do seu jeito») tem o que a diz", ESCOLHAS_DO_CONFRONTO.ordem.every((id) => typeof O_QUE_A_ESCOLHA_DIZ.confronto[id] === "string" && O_QUE_A_ESCOLHA_DIZ.confronto[id].length > 8), J(O_QUE_A_ESCOLHA_DIZ.confronto));
  t("toda escolha da estrada tem o que a diz", ESCOLHAS_DO_ENCONTRO.ordem.every((id) => typeof (O_QUE_A_ESCOLHA_DIZ.estrada || {})[id] === "string"), J(Object.keys(O_QUE_A_ESCOLHA_DIZ.estrada || {})));
  t("o ato principal: o corte das orações, a circunstância (andar) e o porquê", O_ATO_PRINCIPAL.oracoes instanceof RegExp && O_ATO_PRINCIPAL.circunstancia.includes("mover") && typeof O_ATO_PRINCIPAL.porque === "string");
  t("a proposta é Falar no confronto e nada na estrada (o tributo da estrada se paga pelo toque)", A_FRASE_DIANTE_DO_CARTAO.porProposta.confronto === "negociar" && A_FRASE_DIANTE_DO_CARTAO.porProposta.estrada === null);
  t("pagar ao outro e pedir ao outro são as duas propostas", J(Object.keys(A_FRASE_DIANTE_DO_CARTAO.porProposta.subtipos).sort()) === J(["pagar", "pedir"]));
}

sec("§2 cada escolha do confronto por palavras próprias");
{
  t("espiar pela fresta → Espreitar", marca("Espio pela fresta da tábua para ver o que ele guarda") === "espreitar");
  t("escondido, vigiando → Espreitar (a oração de duas escolhas é desempatada pela outra)", marca("Fico escondido atrás do muro, vigiando o ogro em silêncio") === "espreitar");
  t("agachado atrás das caixas, observando → Espreitar (a postura cede ao ato que tem família)", marca("Fico agachado atrás das caixas, observando o ogro sem que ele perceba") === "espreitar");
  t("propor um acordo → Falar", marca("Proponho um acordo ao ogro: deixo-o em paz se ele me deixar passar") === "negociar");
  t("conversar frente a frente → Falar", marca("Converso com ele frente a frente, de mãos abertas") === "negociar");
  t("pagar o pedágio ao outro → Falar (a proposta)", marca("Pago ao ogro o pedágio que ele cobra") === "negociar");
  t("pedir que o deixe passar → Falar (a proposta)", marca("Peço ao ogro que me deixe atravessar") === "negociar");
  t("prender com a corda → Capturar", marca("Tento prendê-lo com a corda sem machucá-lo") === "capturar");
  t("amarrar pelos pulsos → Capturar", marca("Amarro o ogro pelos pulsos") === "capturar");
  t("o machado erguido → Lutar", marca("Ergo o machado e parto para cima dele") === "lutar");
  t("voltar atrás antes de ser visto → Recuar", marca("Volto atrás antes que ele me veja") === "recuar");
  t("afastar-se sem barulho → Recuar", marca("Me afasto da ponte sem fazer barulho") === "recuar");
}

sec("§3 a negação");
{
  t("«não vou atacar: quero conversar» → Falar (a oração negada não age)", marca("Não vou atacar: quero conversar com ele") === "negociar");
  t("«não falo com ele; recuo» → Recuar", marca("Não falo com ele; recuo devagar") === "recuar");
  t("«não quero espiar, quero falar» → Falar", marca("Não quero espiar, quero falar com o ogro") === "negociar");
}

sec("§4 a circunstância que engana (andar é o caminho, e não o ato)");
{
  t("caminhar até a ponte e propor → Falar", marca("Caminho até a ponte e proponho um acordo ao ogro") === "negociar");
  t("aproximar-se devagar e amarrar → Capturar", marca("Me aproximo devagar e amarro o ogro com a corda") === "capturar");
  t("andar até ele e atacar → Lutar", marca("Ando até ele e ataco com o machado") === "lutar");
}

sec("§5 a ambígua: duas escolhas ditas, o cartão pergunta");
{
  const d = decidir("Converso com ele e depois amarro ele") || {};
  t("falar e amarrar: nada marcado, a espera com as duas ditas", !d.marca && !!d.espera && J([...(d.ditas || [])].sort()) === J(["capturar", "negociar"]), J(d));
}

sec("§6 destinatário e assunto");
{
  t("a ordem à companheira («atrás de mim») não é Recuar", espera("Digo à Ilsa para ficar atrás de mim"));
  t("falar COM a companheira sobre o ogro não marca Falar", espera("Falo com a Ilsa sobre o ogro"));
}

sec("§7 o que não é escolha");
{
  t("o gesto que o cartão não oferece (deixar comida e se afastar) espera — é do «Do seu jeito»", espera("Deixo um pedaço de pão perto dele e me afasto"));
  t("a pergunta espera", espera("Será que consigo convencê-lo?"));
  t("a condicional espera", espera("Se ele me vir, eu converso com ele"));
  t("a pergunta à companheira espera", espera("Pergunto à Ilsa o que ela acha do ogro"));
}

sec("§8 a estrada");
{
  t("fugir correndo → Fugir", marca("Fujo correndo pela estrada", RATOS) === "fugir");
  t("atacar os ratos → Lutar", marca("Ataco os ratos com o machado", RATOS) === "lutar");
}

sec("§9.1 o golpe que derruba (orcamento.js#O_GOLPE_QUE_DERRUBA)");
{
  const rato = [{ nome: "Rato", ameaca: "fraco", nivel: 1, vida: 5 }];
  const heroi = { nivel: 1, vida: 10, vidaMax: 10, grupo: [{ nome: "Greta", vida: 12 }] };
  const sem = avaliarEncontro(rato, heroi);
  const com = avaliarEncontro(rato, heroi, { maiorGolpe: 20 });
  const fraco = avaliarEncontro(rato, heroi, { maiorGolpe: 6 });
  t("o piso é uma faixa que existe", FAIXAS.some((f) => f.id === O_GOLPE_QUE_DERRUBA.piso));
  t("o menor PV de quem pode receber o golpe (o herói, 10)", oMenorPvDoGrupo(heroi) === 10 && oMenorPvDoGrupo(null) === null);
  t("sem o golpe anunciado, a conta de sempre (abaixo do piso)", FAIXAS.findIndex((f) => f.id === sem.faixa.id) < FAIXAS.findIndex((f) => f.id === O_GOLPE_QUE_DERRUBA.piso), J(sem.faixa));
  t("o golpe de 20 contra 10 PV sobe ao piso, com a nota que diz por quê", com.faixa.id === O_GOLPE_QUE_DERRUBA.piso && com.faixa.nota === O_GOLPE_QUE_DERRUBA.nota && com.derruba === true, J(com.faixa));
  t("o golpe que não derruba ninguém não mexe", fraco.faixa.id === sem.faixa.id && !fraco.derruba);
}

sec("§9.2 o passado volta só com quem o herói conheceu (mestria.js#oHeroiConheceu)");
{
  t("a passante com quem nunca falou não volta", oHeroiConheceu({ nome: "Eira", relacao: "neutro" }, { livro: null }) === false);
  t("quem tem relação com o herói volta", oHeroiConheceu({ nome: "Eira", relacao: "amiga" }, { livro: null }) === true);
  t("lixo: não", oHeroiConheceu(null) === false && oHeroiConheceu({}) === false);
  const ctx = { nomeEsquecido: { nome: "Eira" } };
  const mesa1 = marcarFio(null, "nome");
  t("o fio do nome não volta dentro do intervalo, nem pela saída do «sem repetir»", fioDaMemoria(ctx, { sorte: () => 0, mesa: mesa1 }) === null);
  const longe = ["nome", ...Array.from({ length: O_PASSADO_VOLTA.intervalo.nome }, (_, i) => "outro" + i)].reduce((m, id) => marcarFio(m, id), null);
  t("passado o intervalo, volta", (fioDaMemoria(ctx, { sorte: () => 0, mesa: longe }) || {}).id === "nome");
  t("o App filtra quem está longe por quem o herói conheceu", /oHeroiConheceu\(n, \{ livro: factosRef\.current \}\)/.test(ler("../src/App.jsx")));
}

sec("§9.3 a porta do relato é de agora (abas.js#aPortaVale)");
{
  t("o Mercado está na lista das portas de agora", PORTA_DE_AGORA.includes("mercado"));
  t("sem banca aqui, a linha do Mercado perde a porta", aPortaVale("mercado", { temBanca: false }) === false && aPortaVale("mercado", { temBanca: true }) === true);
  t("as outras portas valem sempre", aPortaVale("correio", {}) === true && aPortaVale("diario", null) === true);
  t("o relato pergunta antes de desenhar a seta", /portaViva\(porta0\)/.test(ler("../src/painel-relato.jsx")) && (ler("../src/App.jsx").match(/portaViva=\{portaDoSistemaViva\}/g) || []).length === 3);
}

sec("§9.4 a economia dos achados (a-economia-dos-achados.js)");
{
  const E = A_ECONOMIA_DOS_ACHADOS;
  t("a base e as temperaturas são as do espólio (lidas de volta)", E.base.fixo === BASE_DAS_MOEDAS.fixo && E.base.porNivel === BASE_DAS_MOEDAS.porNivel && Object.entries(E.temperaturas).every(([k, v]) => PAGA_DA_QUEST[k] && PAGA_DA_QUEST[k].moedas === v));
  t("o segredo que pagava dc × 12 (◉ 168 no nível 1) fica abaixo de uma quest", oAchadoNoTeto(168, 1, "segredo") < pagaMediaDaQuest(1), String(oAchadoNoTeto(168, 1, "segredo")));
  t("o teto desconhecido devolve as moedas como vieram", oAchadoNoTeto(50, 1, "outro") === 50);
  /* a CATRACA: o esperado por turno do que se acha sem procurar, contra a paga média de uma quest do nível */
  let s = 12345;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const amostras = 6000;
  let pior = { razao: 0, nivel: 0 };
  for (const nivel of [1, 2, 3, 5, 8, 12]) {
    let soma = 0;
    for (let i = 0; i < amostras; i++) { const r = rolarEncontro("Fantasia medieval", nivel, "", rnd); if (r && r.tipo === "achado") soma += Number(r.moedas) || 0; }
    const estradaPorTurno = soma / amostras;
    const ms = Object.values(ACHADO_DO_SITIO).flatMap((x) => x.caminho).filter((a) => Number.isFinite(a.moedas)).map((a) => a.moedas);
    const caminhoPorQuest = ms.reduce((acc, m) => acc + oAchadoNoTeto(Math.max(1, Math.round((E.base.fixo + E.base.porNivel * nivel) * m * E.caminho)), nivel, "caminho"), 0) / ms.length;
    const razao = (estradaPorTurno * E.turnosPorQuest + caminhoPorQuest) / pagaMediaDaQuest(nivel);
    if (razao > pior.razao) pior = { razao, nivel };
  }
  t(`o achado ao acaso rende menos que ${E.esperadoMax} da paga de uma quest, em todo nível (pior: ${pior.razao.toFixed(2)} no ${pior.nivel})`, pior.razao <= E.esperadoMax);
  t("o achado da estrada rola-se pela tabela", ACHADO_DA_ESTRADA.chanceDoMaior > 0 && ACHADO_DA_ESTRADA.chanceDoMaior < 1 && /ACHADO_DA_ESTRADA/.test(ler("../src/encontros.js")));
  t("o App põe o segredo achado no teto do nível", /oAchadoNoTeto\(rec\.moedas, persT\.nivel \|\| 1, "segredo"\)/.test(ler("../src/App.jsx")));
}

sec("§9.5 o marco do anoitecer sai da tabela da vela");
{
  const noite = PALAVRA_DA_HORA.find((p) => p.palavra === "Noite");
  t("às 19:50 a vela diz Tarde, e «espero o anoitecer» espera 10 minutos (até a Noite da vela)", rotuloDaVela(19 + 50 / 60).startsWith("Tarde") && (aEsperaDaFrase("Espero o anoitecer", { minuto: 19 * 60 + 50 }) || {}).minutos === 10);
  t("o marco do anoitecer é o começo da Noite da vela", oMinutoDoMarco(A_ESPERA_DA_FRASE.marcos.find((k) => k.rx.test("o anoitecer"))) === noite.de * 60);
  t("todo marco tem um minuto (a hora fixa ou o período da vela)", A_ESPERA_DA_FRASE.marcos.every((k) => Number.isFinite(oMinutoDoMarco(k))));
}

sec("§9.6 o nome do item concorda, com o adjetivo depois");
{
  const pares = PREFIXOS.filter((p) => p[0] !== p[1]);
  let erradas = [], antes = 0;
  for (let i = 0; i < 1500; i++) {
    const it = gerarLoot(["incomum", "raro", "epico"][i % 3], { tipo: "arma", nivel: 5 });
    if (!it || !it.nome) continue;
    const ws = it.nome.split(" ");
    if (PREFIXOS.some((p) => p.includes(ws[0]))) antes++;
    const fem = /a$/i.test(ws[0]);
    if (fem && pares.some(([m]) => ws.includes(m))) erradas.push(it.nome);
  }
  t("nenhuma peça de nome feminino com o adjetivo no masculino («Rapieira Pesado»)", erradas.length === 0, erradas.slice(0, 3).join(" · "));
  t("o adjetivo não vem antes do nome («Pesado Rapieira»)", antes === 0, String(antes));
}

sec("§9.7 o feixe de tochas acende o contador (os-caminhos-da-posse.js#O_ITEM_QUE_E_USO)");
{
  t("a quantidade é a do catálogo", O_ITEM_QUE_E_USO.tochas.quantos === consumivelPorId("tochas").quantas);
  const ts = oQueOMundoDa({ caminho: "achado", itens: [itemConsumivel("tochas")], identidade: "teste|feixe" });
  t("o mundo dá tochas (uso), e não um item da mochila", ts.length === 1 && ts[0].oQue.tipo === "uso" && ts[0].oQue.nome === "tochas" && ts[0].oQue.quantos === 3, J(ts.map((x) => x.oQue)));
  const r = aplicarAsTransacoes(null, { moedas: 0, inventario: [], suprimentos: { tochas: 5 } }, ts, {});
  t("o contador sobe de 5 para 8, e a mochila não ganha o feixe", r && r.ok && r.ficha.suprimentos.tochas === 8 && !(r.ficha.inventario || []).length, J(r && r.ficha));
}

sec("§9.8 a fala de quem joga vem antes do dado");
{
  const app = ler("../src/App.jsx");
  const i = app.indexOf("X · a fala antes do dado");
  const j = app.indexOf("const desfechoH = resolverHabilidadeOfensiva(");
  t("a fala sai antes do laço que rola o golpe", i > 0 && j > i, `${i} ${j}`);
}

sec("§9.9 o prêmio chega à pauta à frente de quem carrega");
{
  const coracao = SECOES.find((x) => x.id === "coracao");
  t("os começos são os da linha do espólio", O_ESPOLIO_ADIANTA.inicio === LINHA_DO_ESPOLIO.abre && O_ACHADO_ADIANTA.inicio === LINHA_DO_ESPOLIO.achou);
  t("e a prioridade fica à frente do QUEM CARREGA", O_ESPOLIO_ADIANTA.prio < coracao.prio && O_ACHADO_ADIANTA.prio < coracao.prio);
}

sec("§9.10 a porta do lugar não diz onde está quem a quest esconde");
{
  const passos = [{ elenco: [{ nome: "Tibério Mão-Leve", escondido: true }, { nome: "Lina", escondido: false }] }];
  t("o nome escondido é lido dos passos", osNomesEscondidos(passos).some((x) => x.nome === "Tibério Mão-Leve") && !osNomesEscondidos(passos).some((x) => x.nome === "Lina"));
  /* (o motor não se lê como texto — teste-assercoes-de-texto; a porta do lugar lê os passos pelo estado) */
  t("o App passa os passos das quests ao estado da porta do lugar", /passos: passosDasQuestsAgora\(\)/.test(ler("../src/App.jsx")));
}

console.log(`\no confronto ouve o falar: ${ok} ok · ${mal} falhas`);
process.exit(mal ? 1 : 0);
