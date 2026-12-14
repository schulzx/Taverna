/* O CARTÃO ESPERA A ESCOLHA (01/12/2026, a 20.ª sessão jogada)

   Com o cartão «Frente a frente» aberto, «Antes que ela me veja, solto uma
   flecha nela» foi lido como ação comum, não marcou o cartão, e o Narrador
   narrou a flecha desviada. A classe: enquanto o encontro está na fase da
   escolha, nenhuma frase chega ao Narrador como ação — ou ela é uma escolha
   do cartão (e a marca), ou o sistema diz que o encontro espera.

     §1 o que o herói empunha sai da ficha, por tipo (a arma, a munição, a
        habilidade de ataque), e não de uma lista de verbos;
     §2 o ataque dito de jeitos que nenhum lote viu marca a escolha de
        atacar — com outra arma, outra munição, outra classe, outro verbo;
     §3 o que não é escolha nenhuma dá a linha da espera (a pergunta, o
        olhar, falar com a companheira, guardar a arma, a negada, a troca);
     §4 a pergunta e o olhar que têm escolha no cartão vão a ela;
     §5 fora da escolha, nada (a frase segue o turno de sempre);
     §6 a fiação no App: antes do ouvido, em calou, sem IA (a leitora não é
        chamada), marca pelo botão; o gesto da carta espera o cartão.

   As frases daqui NÃO são as da sessão: são a classe, dita de outros jeitos. */
import fs from "node:fs";
import { oCartaoDianteDaFrase, O_CARTAO_ESPERA, A_FRASE_DIANTE_DO_CARTAO, aLinhaDoEncontroAFrente } from "../src/o-confronto-da-quest.js";
import { O_QUE_O_HEROI_EMPUNHA, oArmamentoDaFicha, aFraseEmpunha, aFraseApontaPara, aFraseNomeia } from "../src/o-que-o-heroi-empunha.js";
import { osAdversariosDoEncontro, aEscolhaDeAtacar, O_ATAQUE_AO_ENCONTRO } from "../src/a-luta-e-a-cena.js";
import { escolhasDoEncontro } from "../src/encontro-na-estrada.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { oOuvido } from "../src/o-ouvido.js";
import { ARMAS } from "../src/itens.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* três heróis de três classes, cada um com o que empunha */
const BESTEIRO = { moedas: 12, equipados: { arma: { nome: "Besta do Pântano", base: "Besta Leve", tipo: "arma" } }, habilidades: [{ nome: "Rastrear" }] };
const MAGA = { moedas: 5, equipados: { arma: { nome: "Varinha Rúnica", base: "Varinha Rúnica", tipo: "arma" } }, habilidades: [{ nome: "Toque Gélido" }], preparadas: [] };
const GUERREIRO = { moedas: 30, equipados: { arma: { nome: "Machado de Guerra", base: "Machado de Guerra", tipo: "arma" }, escudo: { nome: "Broquel", tipo: "escudo" } }, habilidades: [{ nome: "Golpe Poderoso" }] };

/* um confronto (um ogro que ainda não viu o herói) e uma estrada (três ratos, já viram) */
const OGRO = { fase: "escolha", tabela: "confronto", quemViu: "heroi", criatura: "o que guarda a ponte", ameaca: "competente", quantos: 1, fala: true, inimigos: [{ nome: "Grumak, o Ogro", id: "npc|grumak" }], quest: { alvo: "npc|grumak" } };
const RATOS = { fase: "escolha", quemViu: "eles", criatura: "Rato Gigante", ameaca: "fraco", quantos: 3, inimigos: [{ id: "in|r1", nome: "Rato Gigante" }, { id: "in|r2", nome: "Rato Gigante" }, { id: "in|r3", nome: "Rato Gigante" }] };
const SOMBRA = { ...RATOS, quemViu: "heroi" };

const cenaDe = (ep, ficha) => aCenaDoOuvido({ lugar: { nome: "a ponte velha" }, pessoas: [], grupo: [{ nome: "Ilsa" }], bancas: [], ausentes: [], conhecidos: [], chao: [], ficha, foco: "Ilsa", adversarios: osAdversariosDoEncontro(ep) });
const decidir = (ep, ficha, frase, pericia = "") => oCartaoDianteDaFrase(ep, { frase, leitura: oOuvido(frase, cenaDe(ep, ficha)), pericia, armamento: oArmamentoDaFicha(ficha), escolhas: escolhasDoEncontro(ep, { moedas: ficha.moedas }) });

sec("§1 o que o herói empunha, pela ficha");
{
  const b = oArmamentoDaFicha(BESTEIRO);
  t("a besta equipada, pelo nome, pela base e pela cabeça", b.some((a) => a.tipo === "arma" && a.ditos.some((d) => d.join(" ") === "besta do pantano") && a.ditos.some((d) => d.join(" ") === "besta")), J(b));
  t("a munição sai da base do catálogo (a besta leva virote)", b.some((a) => a.tipo === "municao" && a.ditos.some((d) => d.join(" ") === "virote")));
  t("a habilidade que não é de ataque fica de fora (Rastrear)", !b.some((a) => a.nome === "Rastrear"));
  const g = oArmamentoDaFicha(GUERREIRO);
  t("o escudo não é arma; a habilidade de ataque da classe entra pelo tipo (Golpe Poderoso)", !g.some((a) => /broquel/i.test(a.nome)) && g.some((a) => a.tipo === "habilidade" && a.nome === "Golpe Poderoso"), J(g.map((a) => a.nome)));
  t("toda munição da tabela é de uma arma do catálogo", Object.keys(O_QUE_O_HEROI_EMPUNHA.municao).every((n) => ARMAS.some((a) => a.nome === n)));
  t("lixo: nada, e nunca lança", J(oArmamentoDaFicha(null)) === "[]" && J(oArmamentoDaFicha({ equipados: null, habilidades: "x" })) === "[]");
  t("a frase que nomeia o armamento (plural tolerado)", !!aFraseEmpunha("disparo dois virotes", b) && !aFraseEmpunha("disparo dois gritos", b));
  t("o alvo apontado: pelo pronome ou pelas palavras que dizem o adversário", aFraseApontaPara("um virote nele", []) && aFraseApontaPara("contra o rato", ["Rato Gigante"]) && !aFraseApontaPara("para o céu", ["Rato Gigante"]));
  t("o nome dito (e só por palavra de verdade, não por «que»)", aFraseNomeia("cutuco a Ilsa", "Ilsa") && !aFraseNomeia("antes que ele veja", "o que guarda a ponte"));
}

sec("§2 o ataque dito de outros jeitos marca a escolha de atacar");
{
  const casos = [
    [OGRO, BESTEIRO, "Enquanto ele não me nota, meto um virote nele", "lutar"],
    [OGRO, BESTEIRO, "Apoio a besta no parapeito e solto contra o ogro", "lutar"],
    [OGRO, MAGA, "Aponto a varinha para Grumak", "lutar"],
    [OGRO, GUERREIRO, "Desço o machado na cabeça dele", "lutar"],
    [OGRO, GUERREIRO, "Uso o Golpe Poderoso contra ele", "lutar"],
    [OGRO, MAGA, "Lanço o Toque Gélido na criatura", "lutar"],
    [RATOS, BESTEIRO, "Mando um virote no rato da frente", "lutar"],
    [SOMBRA, MAGA, "Sem fazer barulho, ergo a varinha contra os ratos", O_ATAQUE_AO_ENCONTRO.porVer],
    [SOMBRA, GUERREIRO, "Arremesso o machado nele", O_ATAQUE_AO_ENCONTRO.porVer],
  ];
  for (const [ep, f, frase, esperado] of casos) {
    const d = decidir(ep, f, frase);
    t(`«${frase}» → ${esperado}`, d && d.marca === esperado && /mira/.test(d.linha), J(d));
  }
  t("a escolha de atacar é a mesma do toque (sem ser visto, se o cartão a oferece; senão Lutar)", aEscolhaDeAtacar(SOMBRA, escolhasDoEncontro(SOMBRA, {})) === O_ATAQUE_AO_ENCONTRO.porVer && aEscolhaDeAtacar(OGRO, escolhasDoEncontro(OGRO, {})) === O_ATAQUE_AO_ENCONTRO.visto);
}

sec("§3 o que não é escolha nenhuma: a linha da espera, nunca o Narrador");
{
  const casos = [
    [OGRO, GUERREIRO, "Pergunto à Ilsa se ela tem um plano"],
    [OGRO, GUERREIRO, "Ajeito o broquel no braço"],
    [OGRO, BESTEIRO, "Guardo a besta e respiro fundo"],
    [OGRO, BESTEIRO, "Entrego a besta para a Ilsa segurar"],
    [OGRO, GUERREIRO, "Não ataco o ogro"],
    [RATOS, MAGA, "Como um pedaço de pão"],
    [RATOS, MAGA, "Quanto tempo falta até a noite?"],
    [RATOS, BESTEIRO, "Penso na minha irmã"],
  ];
  for (const [ep, f, frase] of casos) {
    const d = decidir(ep, f, frase);
    t(`«${frase}» → espera`, d && !d.marca && d.espera === aLinhaDoEncontroAFrente(ep), J(d));
  }
  t("a linha da espera é a do confronto e a da estrada (tabela)", decidir(OGRO, GUERREIRO, "Penso").espera.includes("O que guarda a ponte") && decidir(RATOS, GUERREIRO, "Penso").espera === A_FRASE_DIANTE_DO_CARTAO.aFrente.estrada);
  t("a negada e a condicional nunca marcam (tabela)", O_CARTAO_ESPERA.naoMarca.includes("negada") && O_CARTAO_ESPERA.naoMarca.includes("condicional"));
}

sec("§4 a pergunta e o olhar que têm escolha no cartão vão a ela");
{
  const d = decidir(SOMBRA, GUERREIRO, "Dá para me esgueirar sem que me vejam?", "furtividade");
  t("a pergunta de esgueirar-se, com o cartão a oferecê-lo: a escolha (o veredito é a resposta)", d && d.marca === "esconder" && d.linha === A_FRASE_DIANTE_DO_CARTAO.marcada, J(d));
  const e = decidir(OGRO, GUERREIRO, "Espio o ogro de trás da pilastra", "furtividade");
  t("o olhar furtivo no confronto é Espreitar", e && e.marca === "espreitar", J(e));
  const g = decidir(OGRO, GUERREIRO, "Olho bem para ele");
  t("o olhar sem escolha no cartão: a espera (o cartão já mostra quem está à frente)", g && g.espera, J(g));
  const h = decidir(OGRO, GUERREIRO, "Falo com o ogro, de mãos abertas");
  t("falar com quem está do outro lado (e fala): Falar", h && h.marca === "negociar", J(h));
}

sec("§5 fora da escolha, nada");
{
  t("no sinal, resolvido, ou sem encontro: null", decidir({ ...OGRO, fase: "sinal" }, GUERREIRO, "Desço o machado nele") === null && decidir({ ...OGRO, fase: "resolvido" }, GUERREIRO, "x") === null && oCartaoDianteDaFrase(null, {}) === null);
  t("lixo no turno: a espera (nunca lança, nunca deixa passar)", J(oCartaoDianteDaFrase(OGRO, null)) === J({ espera: aLinhaDoEncontroAFrente(OGRO) }));
}

sec("§6 a fiação no App");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const ag = app.slice(app.indexOf("const agirInterno = (texto) => {"), app.indexOf("const agirInterno = (texto) => {") + 40000);
  const iJog = ag.indexOf("const rj = aJogadaOferecidaAgora(acao);");
  const iPortao = ag.indexOf("oCartaoDianteDaFraseAgora(acao)) return;");
  const iOuvido = ag.indexOf("ouvido = ouvirAFrase(acao)");
  t("o portão corre depois da jogada oferecida (lote Q) e antes do ouvido, em calou", iJog > 0 && iPortao > iJog && iOuvido > iPortao && /calou\("o cartão espera · no turno"/.test(ag), J({ iJog, iPortao, iOuvido }));
  t("a jogada que o quadro ofereceu (o gesto que paga) passa, com o cartão aberto", /if \(!jogadaFeita && !acao\.startsWith\("\/"\)/.test(ag.slice(iPortao - 200, iPortao)));
  const i = app.indexOf("const oCartaoDianteDaFraseAgora = (acao) => {");
  const corpo = app.slice(i, i + 2600);
  t("decide pela função pura, com a leitura da porta única, a perícia, o armamento e as escolhas do cartão", /oCartaoDianteDaFrase\(ep, \{ frase: acao, leitura: r && r\.leitura \? r\.leitura : null, pericia, armamento, escolhas: escolhasDoEncontro\(ep, \{ bonus: bonusDoEncontro\(pA\), moedas: pA\.moedas \|\| 0 \}\) \}\)/.test(corpo));
  t("marca a escolha no cartão (o botão lança), ou diz a espera — e não envia nada", /if \(d\.marca\) setEscolhaNoEncontro\(d\.marca\);/.test(corpo) && /d\.marca \? d\.linha : d\.espera/.test(corpo) && !/enviar\(|partirOTurno\(|chamarModelo\(/.test(corpo));
  t("a linha do ouvido vai ao console (os testadores de sessão a leem)", /console\.info\(oRegistroDoOuvido\(acao/.test(corpo));
  t("o bloco do lote P e a chamada do lote Q saíram (o portão os contém)", !app.includes("aEscolhaDoAtaque(epA") && !app.includes("aFraseNoCartaoAgora"));
  t("a IA leitora não é chamada com o cartão na escolha", /!rolagem && !\(encontroPendenteRef\.current && encontroPendenteRef\.current\.fase === "escolha"\)\) \{/.test(app));
  t("a proposta da frase (o cartão de usar a habilidade) também espera o cartão", /const proporAFrase = \(texto\) => \{\n[^\n]*\n[^\n]*\n    if \(oCartaoEsperaAqui\(String\(texto \|\| ""\)\.trim\(\)\)\) return false;/.test(app));
  t("o turno sem Narrador guarda a frase e a linha", /calou\("o cartão espera · gravar"/.test(corpo));
  t("o gesto da carta espera o cartão (só a jogada oferecida passa)", /* 14/12 (Pacote AO): a assinatura ganhou `daTransacao` (o que a transação aplicou); a espera do cartão continua a primeira coisa */ /const aCartaDoGestoAgora = \(acao, jaPagou = 0, daTransacao = null\) => \{\n    try \{\n[^\n]*\n      if \(oCartaoEsperaAqui\(acao\)\) return false;/.test(app) && /return !\(f && aJogadaNaVez\(f, acao\)\);/.test(app));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
