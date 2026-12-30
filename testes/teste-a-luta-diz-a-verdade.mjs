/* A LUTA E O DESCANSO DIZEM A VERDADE (03/12/2026, a 21.ª sessão, Pacote E)

   Na luta, no descanso e na estrada a tela dizia uma coisa e o sistema fazia
   outra. A classe: um mesmo fato com duas fontes (a que escreve o rótulo e a
   que faz a conta), que não conversam. Cada secção prova que ficou UMA:

     §1 a catraca das habilidades: para TODA habilidade da tabela, a porta por
        onde o golpe sai, o acerto e o PM que a previsão mostra são os da
        conta que o App rola e cobra;
     §2 a catraca das armas: para TODA arma do catálogo, de longe ou de perto,
        o atributo e o alcance leem a mesma fonte, e o alcance sai da tabela;
     §3 a habilidade armada vale no golpe por qualquer porta (frase, cartão,
        grade), com o PM cobrado uma vez;
     §4 o descanso longo enche o grupo (de 1, 2 e 3);
     §5 a estrada: o tempo que o avanço diz é o que o relógio cobra, e o
        corpo avisa antes do clique;
     §6 o golpe final não poupa quem não tem vida (pela mente da criatura);
     §7 a fiação no App (as portas leem as fontes únicas). */
import fs from "node:fs";
import { CLASSES } from "../src/classes.js";
import { oQueValeArmado, portaDaHabilidade, bonusDoArmado, custoDoArmado, alcanceDoArmado, O_GOLPE_ARMADO, HAB_OFENSIVA_RX } from "../src/a-habilidade-armada.js";
import { previsaoDoHeroi } from "../src/previsao.js";
import { golpePorExtenso } from "../src/batalha-na-tela.js";
import { valorParaHabilidade } from "../src/atributos.js";
import { ARMAS, CAT_ARMA, armaDeLonge, atributoDaArma } from "../src/itens.js";
import { alcanceDoHeroi, ALCANCES } from "../src/golpe.js";
import { mantemDistancia } from "../src/atirador.js";
import { aplicarLongo, cheioDoGrupo } from "../src/descanso.js";
import { abrirViagem, andar, tempoDoAvanco, relogioDoAvanco, minutosPorAvanco, RELOGIO_DO_RITMO, progressoDaViagem, aNoiteDaEstrada, O_SONO_DA_ESTRADA } from "../src/viagem.js";
import { oAvisoDoAvanco, O_AVISO_DO_AVANCO, oAcordarDaEstrada, oCorpoNoRelogio, osMinutosAndam, minutoAbsoluto } from "../src/motor/tempo-do-turno.js";
import { aJornadaDeVolta, aLeituraDaVolta } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase } from "../src/motor/a-proposta-da-frase.js";
import { haEscolhaNoGolpe, aplicarEscolha, envelopeDoGolpeFinal, oFechoPergunta, quedasComEscolhaNaRodada, podeSerPoupado, QUEM_SE_PODE_POUPAR } from "../src/golpe-final.js";
import { criarCondicao } from "../src/condicoes.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

const HEROI = { nome: "Iara", classe: "Caçador", nivel: 3, vida: 20, vidaMax: 20, mana: 8, manaMax: 8, atributos: { forca: 1, destreza: 3, vigor: 1, intelecto: 0, presenca: 0, percepcao: 2 }, equipados: { arma: { nome: "Arco Curto", tipo: "arma" } }, condicoes: [] };
const ALVO = { nome: "Bandido", vida: 12, vidaMax: 12, ameaca: "comum", nivel: 1, defesa: 11, condicoes: [] };
const todas = [];
for (const c of CLASSES) for (const h of c.habilidades || []) todas.push({ classe: c.nome, h });

sec("§1 a catraca das habilidades (a tabela inteira)");
{
  const deAtaque = todas.filter((x) => x.h.tipo === "ataque");
  t(`toda habilidade de ataque (${deAtaque.length}) tem por onde sair: dano próprio, pela arma ou pelo efeito — nenhuma cobra o PM e some`,
    deAtaque.every((x) => ["propria", "arma", "efeito"].includes(portaDaHabilidade(x.h))),
    deAtaque.filter((x) => !["propria", "arma", "efeito"].includes(portaDaHabilidade(x.h))).map((x) => x.h.nome).join(", "));
  t("o que não é de ataque nunca sai pela arma (a defesa, a utilidade, o suporte)", todas.filter((x) => x.h.tipo !== "ataque").every((x) => portaDaHabilidade(x.h) !== "arma"));
  /* a previsão mostra o acerto da conta que o App rola: atributo + 2 + nível/4 + o da habilidade */
  const errosB = [], errosC = [];
  const comDadiva = { ...HEROI, dadivas: ["magia"] };
  for (const { h } of todas) {
    for (const p of [HEROI, comDadiva]) {
      const prev = previsaoDoHeroi(p, ALVO, { acao: "habilidade", habilidade: h });
      if (!prev) { errosB.push(h.nome + " sem previsão"); continue; }
      const esperado = valorParaHabilidade(p, h) + 2 + Math.floor((p.nivel - 1) / 4) + bonusDoArmado(h);
      if (prev.bonus !== esperado) errosB.push(`${h.nome}: ${prev.bonus}≠${esperado}`);
      const cobra = custoDoArmado(h, p);
      if (!prev.armada || prev.armada.custo !== cobra || prev.armada.nome !== h.nome) errosC.push(h.nome);
      const cheio = Math.max(0, Number(h.custo) || 0);
      if (cobra !== (cheio > 0 ? Math.max(0, cheio - (p.dadivas ? 1 : 0)) : 0)) errosC.push(h.nome + " (desconto)");
    }
  }
  t(`a chance mostrada usa o acerto que o golpe rola, nas ${todas.length} habilidades (com e sem dádiva)`, !errosB.length, errosB.slice(0, 4).join("; "));
  t("o PM mostrado é o PM que o turno cobra (a dádiva desconta 1; o truque de custo zero continua zero)", !errosC.length, errosC.slice(0, 4).join("; "));
  t("o bônus da habilidade que sai pela arma sai da tabela: +1 por PM, até o teto", todas.filter((x) => portaDaHabilidade(x.h) === "arma").every((x) => bonusDoArmado(x.h) === Math.min(O_GOLPE_ARMADO.tetoDoBonus, x.h.custo * O_GOLPE_ARMADO.bonusPorPM)));
  t("a habilidade de dano próprio não ganha bônus de acerto que não tinha", todas.filter((x) => portaDaHabilidade(x.h) !== "arma").every((x) => bonusDoArmado(x.h) === 0));
  t("o cartão do golpe diz a habilidade e o PM, lidos da previsão", (() => { const g = golpePorExtenso({ chance: 0.7, faces: [5, 6], armada: { nome: "Tiro Preciso", custo: 2 } }); return g && g.comTexto === "Tiro Preciso · −2 PM"; })());
  t("sem habilidade armada o cartão não inventa nada", (() => { const g = golpePorExtenso({ chance: 0.7, faces: [5, 6] }); return g && g.comTexto === "" && g.com === null; })());
}

sec("§2 a catraca das armas (o catálogo inteiro)");
{
  const errosA = [];
  for (const a of ARMAS) {
    const item = { nome: a.nome, tipo: "arma" };
    const longe = !!(CAT_ARMA[a.cat] || {}).distancia;
    if (armaDeLonge(item) !== longe) errosA.push(a.nome + " longe");
    if (longe && atributoDaArma(item) !== "destreza") errosA.push(a.nome + " atributo");
    const esperado = longe ? ALCANCES.armaDeLonge : ALCANCES.corpoACorpoPadrao + (a.props.includes("alcance") ? ALCANCES.bonusDaPropriedadeAlcance : 0);
    const r = alcanceDoHeroi({ nome: "X", equipados: { arma: item } });
    if (r !== esperado) errosA.push(`${a.nome} alcance ${r}≠${esperado}`);
  }
  t(`as ${ARMAS.length} armas: de longe pela categoria, Destreza e 36 m juntos; a de perto com o seu alcance`, !errosA.length, errosA.join("; "));
  t("o Arco Curto do kit (sem campo gravado) atira de 36 m — a 21.ª: 1,5 m", alcanceDoHeroi(HEROI) === 36);
  t("o arco com nome de loot («Arco Longo Flamejante») também é de longe", armaDeLonge({ nome: "Arco Longo Flamejante da Víbora", base: "Arco Longo", tipo: "arma" }) === true);
  t("o campo gravado pela invocação continua a valer", armaDeLonge({ nome: "Engenhoca", distancia: true }) === true);
  t("sem arma: o soco, 1,5 m", alcanceDoHeroi({ nome: "X" }) === 1.5 && armaDeLonge(null) === false);
  t("a lança chega a 3 m, a espada a 1,5 m", alcanceDoHeroi({ nome: "X", equipados: { arma: { nome: "Lança", tipo: "arma" } } }) === 3 && alcanceDoHeroi({ nome: "X", equipados: { arma: { nome: "Espada Longa", tipo: "arma" } } }) === 1.5);
  t("o companheiro marcado de longe mantém a distância na grade", mantemDistancia({ nome: "Orla", distancia: true }) === true && mantemDistancia({ nome: "Orla" }) === false);
  t("a habilidade que sai pela arma chega aonde a arma chega (o desenho e o uso)", alcanceDoArmado({ nome: "Tiro Preciso" }, HEROI) === 36 && alcanceDoArmado({ nome: "Cem Punhos" }, { nome: "M" }) === 1.5);
  t("a habilidade de dano próprio chega aonde a forma dela chega", alcanceDoArmado({ nome: "Flecha Perfurante" }, { nome: "M" }) >= 18);
}

sec("§3 a habilidade armada vale no golpe por qualquer porta");
{
  const TP = { nome: "Tiro Preciso", custo: 2 };
  t("na luta, o Tiro Preciso armado vale (entra no turno do golpe)", oQueValeArmado([TP], { emCombate: true }).valem.length === 1);
  t("fora da luta, espera (não é cobrado numa fala)", oQueValeArmado([TP], { emCombate: false }).esperam.length === 1);
  t("o Tiro Preciso sai pela arma: a régua de dano não o via", portaDaHabilidade(TP) === "arma" && !HAB_OFENSIVA_RX.test("Tiro Preciso Ataque à distância com bônus de acerto."));
  const semH = previsaoDoHeroi(HEROI, ALVO, { acao: "habilidade", habilidade: { nome: "Coisa Rara", custo: 0, tipo: "ataque", descricao: "golpe" } });
  const comH = previsaoDoHeroi(HEROI, ALVO, { acao: "habilidade", habilidade: TP });
  t("a previsão do golpe com o Tiro Preciso sobe pelo acerto dele (+2)", comH && semH && comH.bonus - semH.bonus === 2 && comH.chance >= semH.chance, `${comH && comH.bonus} vs ${semH && semH.bonus}`);
  t("…e diz o PM que o clique cobra", comH.armada && comH.armada.custo === 2);
  t("o Tiro do Fim (7 PM) bate no teto do bônus", bonusDoArmado({ nome: "Tiro do Fim" }) === O_GOLPE_ARMADO.tetoDoBonus);
  t("uma aflição de ataque (Tiro Paralisante) sai pelo efeito, não pela arma", portaDaHabilidade({ nome: "Tiro Paralisante" }) === "efeito" && bonusDoArmado({ nome: "Tiro Paralisante" }) === 0);
  t("lixo não lança: porta «fora», bônus 0, custo 0", portaDaHabilidade(null) === "fora" && bonusDoArmado(undefined) === 0 && custoDoArmado(null, null) === 0);
}

sec("§4 o descanso longo enche o grupo");
{
  const sozinha = aplicarLongo({ vida: 2, vidaMax: 10, mana: 0, manaMax: 6, grupo: [] }, 3);
  t("grupo de 1 (só você): PV e PM cheios", sozinha.pers.vida === 10 && sozinha.pers.mana === 6 && sozinha.msgs[0].includes("PV e PM cheios"));
  const dois = aplicarLongo({ vida: 2, vidaMax: 10, mana: 0, manaMax: 6, grupo: [{ nome: "Orla", vida: 8, vidaMax: 14, mana: 5, manaMax: 9 }] }, 3);
  t("grupo de 2: a Orla acorda com 14/14 PV e 9/9 PM (a 21.ª: 5/9)", dois.pers.grupo[0].vida === 14 && dois.pers.grupo[0].mana === 9);
  const tres = aplicarLongo({ vida: 2, vidaMax: 10, mana: 0, manaMax: 6, grupo: [{ nome: "A", vida: 1, vidaMax: 9, mana: 0, manaMax: 4 }, { nome: "B", vida: 3, vidaMax: 12 }] }, 3);
  t("grupo de 3: cada um no seu máximo; quem não tem mana fica sem mana", tres.pers.grupo[0].vida === 9 && tres.pers.grupo[0].mana === 4 && tres.pers.grupo[1].vida === 12 && !("mana" in tres.pers.grupo[1]));
  t("a ficha que entrou não muda (imutável)", (() => { const g = { nome: "C", vida: 1, vidaMax: 5, mana: 0, manaMax: 3 }; cheioDoGrupo(g); return g.vida === 1 && g.mana === 0; })());
  t("o companheiro sem régua de PV não vira «cheio» de nada", cheioDoGrupo({ nome: "Sombra", vida: 4 }).vida === 4 && cheioDoGrupo(null) === null);
}

sec("§5 a estrada: o tempo dito é o cobrado, e o corpo avisa antes");
{
  let j = abrirViagem({ de: "Ponta do Cão", para: "Cabo do Contrabando", dia: 1, rota: { dias: 3 } });
  const ditos = [];
  let soma = 0;
  while (!progressoDaViagem(j).chegou && ditos.length < 20) { const m = tempoDoAvanco(j); ditos.push(m); soma += m; j = andar(j); }
  t("os avanços dizem tempos diferentes quando a estrada atravessa a noite (não «4 h» em todos)", ditos.length === 6 && ditos.some((m) => m > minutosPorAvanco(j)), ditos.join(","));
  t("a soma do que os botões disseram é o relógio da viagem inteira (3 dias de marcha = 56 h)", soma === 56 * 60, String(soma));
  t("o tempo dito é o do relógio (relogioDoAvanco) vezes o ritmo da tabela", (() => { const k = abrirViagem({ de: "A", para: "B", rota: { dias: 3 } }); return tempoDoAvanco(k, "rapido") === Math.round(relogioDoAvanco(k) * RELOGIO_DO_RITMO.rapido) && tempoDoAvanco(k, "lento") === Math.round(relogioDoAvanco(k) * RELOGIO_DO_RITMO.lento) && tempoDoAvanco(k) === relogioDoAvanco(k); })());
  /* estes avisos são chamados SEM a noite da estrada (o terceiro argumento): é a conta de quem não dorme — a marcha forçada, ou um avanço sem noite. A noite que conta como sono tem os seus casos em §8 */
  const acordou = 8 * 60;  // dia 1, 8 h
  const exaure = oAvisoDoAvanco({ ficha: { condicoes: [] }, dia: 1, minuto: 12 * 60, acordouAbs: acordou }, 20 * 60);
  t("o avanço de 20 h às 12 h, acordada desde as 8 h, avisa a Exaustão antes do clique", exaure.exausta === true && exaure.linha.includes("Exaustão") && exaure.linha.includes("acampar"), exaure.linha);
  const naoExaure = oAvisoDoAvanco({ ficha: { condicoes: [] }, dia: 1, minuto: 12 * 60, acordouAbs: acordou }, 4 * 60);
  t("o avanço de 4 h não avisa nada (o portão morde só o necessário)", naoExaure.exausta === false && naoExaure.linha === "");
  const jaEx = oAvisoDoAvanco({ ficha: { condicoes: [criarCondicao("exausto", { origem: "vigília" })] }, dia: 2, minuto: 6 * 60, acordouAbs: acordou }, 4 * 60);
  /* 03/12 (MOVIDO, a noite da estrada): o texto passou de «até uma noite inteira» a «até acampar» — a noite ao relento não tira a Exaustão; a asserção lê a tabela, e o nome diz a regra nova */
  t("quem já está exausto lê que a Exaustão segue até acampar", jaEx.jaExausta === true && jaEx.linha === O_AVISO_DO_AVANCO.jaExausta && jaEx.linha.includes("acampar"));
  const descansada = oAvisoDoAvanco({ ficha: { condicoes: [] }, dia: 3, minuto: 7 * 60, acordouAbs: 2 * 1440 + 7 * 60 }, 4 * 60);
  t("depois do descanso longo, o avanço curto não avisa", descansada.exausta === false && descansada.linha === "");
  t("o aviso vira à meia-noite sem errar a conta (dia que vira)", oAvisoDoAvanco({ ficha: {}, dia: 1, minuto: 22 * 60, acordouAbs: 5 * 60 }, 4 * 60).exausta === true);
  const IDA = { ...abrirViagem({ de: "Lagoa Seca", para: "Porto Velado", rota: { dias: 2 } }), andadoMin: 600 };
  const lv = aLeituraDaVolta(IDA, {});
  t("o «Voltar para» diz o tempo que o relógio cobra na volta", lv && lv.minutos === tempoDoAvanco(aJornadaDeVolta(IDA, {})));
  const card = aPropostaDaFrase({ frase: "sigo viagem", seguir: { para: "Porto Velado", minutos: 1200, faltam: 3, aviso: exaure.linha } }, {});
  t("o cartão do «Seguir» leva o aviso nas linhas (o veredito antes do clique)", card && card.linhas.some((x) => x.includes("Exaustão")), JSON.stringify(card && card.linhas));
  const cardV = aPropostaDaFrase({ frase: "dou meia-volta", volta: { ...lv, aviso: exaure.linha } }, {});
  t("o cartão do «Voltar» também", cardV && cardV.linhas.some((x) => x.includes("Exaustão")), JSON.stringify(cardV && cardV.linhas));
}

sec("§6 o golpe final e a vida que há para poupar");
{
  const r = { dano: 9 };
  for (const n of ["Esqueleto", "Zumbi Inchado", "Golem de Pedra", "Espectro", "Lich"]) {
    t(`${n}: não há o que poupar — o fecho não pergunta`, haEscolhaNoGolpe({ alvo: { nome: n, vida: 5 }, r }).ha === false);
  }
  for (const n of ["Bandido", "Lobo", "Goblin", "Ogro"]) {
    t(`${n}: há escolha (poupar ou matar)`, haEscolhaNoGolpe({ alvo: { nome: n, vida: 5 }, r }).ha === true);
  }
  t("a mente declarada na ficha manda sobre o nome", podeSerPoupado({ nome: "Guarda Velho", mente: "morto" }) === false && podeSerPoupado({ nome: "Esqueleto Falante", mente: "pensa" }) === true);
  const corpo = aplicarEscolha({ nome: "Esqueleto 1", vida: 0, vidaMax: 13 }, "nao_letal", { semente: "s" });
  t("o esqueleto «poupado» por uma escolha lembrada cai sem ficar desacordado", corpo.derrotado === true && !corpo.desacordado && corpo.acordaEmHoras == null);
  const env = envelopeDoGolpeFinal({ alvo: { nome: "Esqueleto 1" }, escolha: "nao_letal", heroi: "Iara" });
  t("o fato à pauta não diz «desacordado, vivo» de quem não vive, e não veta a morte", !/desacordado|vivo/.test(env.acabou.join(" ")) && env.naoPode.length === 0, env.acabou.join(" "));
  t("o bandido poupado continua desacordado, vivo, com a hora do despertar", (() => { const c = aplicarEscolha({ nome: "Bandido", vida: 0 }, "nao_letal", { semente: "s" }); return c.desacordado === true && c.acordaEmHoras >= 1; })());
  const fe = oFechoPergunta({ alvo: { nome: "Esqueleto 2", vida: 3 }, r, inimigos: [{ nome: "Esqueleto 2", vida: 3 }], perguntas: 0 });
  t("o último esqueleto de pé não abre o cartão do fecho, nem leva escolha lembrada", fe.pergunta === false && fe.escolha === null);
  t("a queda pelo grupo também não pergunta por um esqueleto", quedasComEscolhaNaRodada([{ nome: "Esqueleto 1", autor: "Orla", r: { dano: 20 } }], [{ nome: "Esqueleto 1", vida: 5 }]).length === 0);
  t("a tabela diz quem tem vida para poupar, pelas três mentes", QUEM_SE_PODE_POUPAR.besta === true && QUEM_SE_PODE_POUPAR.pensa === true && QUEM_SE_PODE_POUPAR.morto === false);
}

sec("§7 a fiação no App (as portas leem as fontes únicas)");
{
  /* 30/12 (SA-F) · ASSERÇÃO MOVIDA: a mesma porta serve também a quem entrou numa sala a dois, e a condição ganhou
     essa segunda metade; com habilidade armada, o caminho é o de antes. */
  t("o golpe da grade, com habilidade armada, vai pela porta da frase", /if \(\(armadasAgora\(\)\.valem \|\| \[\]\)\.length \|\| \(salaRef\.current && !souAnfitriaoRef\.current\)\) \{[\s\S]{0,600}agir\(fraseDoGolpe\(nomeA\)\);/.test(app));
  t("a habilidade que sai pela arma passa a régua do golpe (e não cobra o PM para nada)", /const pelaArma = portaDaHabilidade\(h\) === "arma";\s*if \(!pelaArma && h\.danoBase == null/.test(app));
  t("o acerto da habilidade soma o da tabela, como a previsão", /const bonusAtk = atr \+ 2 \+ Math\.floor\(\(\(pers\.nivel \|\| 1\) - 1\) \/ 4\) \+ bonusDoArmado\(h\);/.test(app));
  t("o PM cobrado é custoDoArmado, o mesmo da previsão", /const custo = custoDoArmado\(h, pers\);/.test(app));
  t("o alcance da habilidade é o que a grade desenha (alcanceDoArmado)", /const alcanceMagia = alcanceDoArmado\(h, pers, /.test(app) && /alcanceM: alcanceDoGolpeAgora\(pers\)/.test(app) && /const alcanceM = alcanceDoGolpeAgora\(persMov\);/.test(app));
  t("nenhuma porta do App pergunta ao item gravado se ele é de distância", !/arma\.distancia|armaEq\.distancia|armaEq && armaEq\.distancia/.test(app));
  t("o golpe de arma lê a linha única do alcance", /const alcanceArma = alcanceDoHeroi\(pers\);/.test(app));
  t("o companheiro com arma de longe é marcado de longe para o passo", /armaDeLonge\(\(\(\(persBase\.grupo \|\| \[\]\)\[i\] \|\| \{\}\)\.equipados \|\| \{\}\)\.arma\)/.test(app));
  t("a previsão do golpe usa a habilidade armada", /acao: "habilidade", habilidade: hArmada/.test(app));
  t("o relógio da estrada cobra tempoDoAvanco, e os dois botões dizem o mesmo", /minutosDoRelogio = tempoDoAvanco\(jornadaRef\.current, rit\.id\);/.test(app) && /preco: emTempo\(oAvancoNaTela\(jornada\)\.minutos\)/.test(app) && /preco: emTempo\(oAvancoNaTela\(aJornadaDeVolta\(jornada/.test(app));
  t("o fator do ritmo não está mais cravado no App", !/rit\.id === "rapido" \? 0\.8/.test(app));
  t("a régua de dano mora no módulo puro", !/const HAB_OFENSIVA_RX = /.test(app));
}

sec("§8 a noite cobrada na estrada conta como sono (menos na marcha forçada)");
{
  const S = O_SONO_DA_ESTRADA;
  t("a tabela: a noite da estrada conta como sono, e na marcha forçada não", S.contaComoSono === true && S.naMarchaForcada === false);
  t("o rótulo da noite está na tabela, em PT-BR", /noite ao relento/.test(S.rotulo.uma) && /\{N\} noites ao relento/.test(S.rotulo.varias) && /sem dormir/.test(S.rotulo.forcada));
  /* um avanço que atravessa a noite: 7 h já andadas num dia de 8 h de marcha */
  const base = abrirViagem({ de: "A", para: "B", rota: { dias: 3 } });
  const cruza = { ...base, andadoMin: 7 * 60 };
  const passo = minutosPorAvanco(cruza);
  for (const ritmo of ["lento", "normal", "rapido"]) {
    const f = RELOGIO_DO_RITMO[ritmo];
    const n = tempoDoAvanco(cruza, ritmo);
    const noite = aNoiteDaEstrada(cruza, ritmo);
    const depoisEsperado = Math.round((7 * 60 + passo - 8 * 60) * f);
    t(`${ritmo}: o avanço que cruza o fim da marcha do dia atravessa uma noite, e ela conta`, noite.noites === 1 && noite.conta === true && noite.linha === S.rotulo.uma, JSON.stringify(noite));
    t(`${ritmo}: acordado depois da noite é só o que se andou na manhã (${depoisEsperado} min)`, noite.acordadoDepois === depoisEsperado && noite.acordadoDepois < n);
    const ler = { dia: 1, minuto: 18 * 60, acordouAbs: 6 * 60 };
    const acordou = oAcordarDaEstrada(ler, n, noite);
    t(`${ritmo}: o herói acorda na manhã em que o avanço termina`, acordou === minutoAbsoluto(1, 18 * 60) + n - depoisEsperado, String(acordou));
  }
  /* um avanço que não atravessa: o primeiro passo do dia */
  const curto = aNoiteDaEstrada(base, "normal");
  t("o avanço que não atravessa a noite não dorme e não diz nada", curto.noites === 0 && curto.conta === false && curto.linha === "");
  t("e a hora de acordar fica a de antes", oAcordarDaEstrada({ dia: 1, minuto: 9 * 60, acordouAbs: 7 * 60 }, tempoDoAvanco(base), curto) === 7 * 60);
  /* a marcha forçada: a noite é atravessada, e não é sono */
  const forc = aNoiteDaEstrada(cruza, "normal", { forcada: true });
  t("na marcha forçada a noite é atravessada sem dormir (e o rótulo diz)", forc.noites === 1 && forc.conta === false && forc.linha === S.rotulo.forcada);
  t("e a hora de acordar não muda", oAcordarDaEstrada({ dia: 1, minuto: 18 * 60, acordouAbs: 6 * 60 }, tempoDoAvanco(cruza), forc) === 6 * 60);
  /* a noite ao relento não tira a Exaustão já ganha */
  const exausta = oAvisoDoAvanco({ ficha: { condicoes: [criarCondicao("exausto", { origem: "vigília" })] }, dia: 1, minuto: 18 * 60, acordouAbs: 6 * 60 }, tempoDoAvanco(cruza), aNoiteDaEstrada(cruza, "normal"));
  t("a noite ao relento não tira a Exaustão já ganha (segue até acampar)", exausta.jaExausta === true && exausta.linha === O_AVISO_DO_AVANCO.jaExausta);

  /* três dias de marcha, como o App faz em viajar: a hora de acordar antes
     dos minutos andarem, e o aviso antes do clique contra o corpo depois dele */
  const marchar = (ritmo, forcada) => {
    let j = abrirViagem({ de: "Ponta do Cão", para: "Cabo do Contrabando", dia: 1, rota: { dias: 3 } });
    let dia = 1, minuto = 8 * 60, acordouAbs = 7 * 60;
    let exaustoes = 0, coerente = true, passos = 0;
    const ficha = { condicoes: [] };
    while (!progressoDaViagem(j).chegou && passos < 30) {
      const n = tempoDoAvanco(j, ritmo);
      const noite = aNoiteDaEstrada(j, ritmo, { forcada });
      const aviso = oAvisoDoAvanco({ ficha, dia, minuto, acordouAbs }, n, noite);
      acordouAbs = oAcordarDaEstrada({ dia, minuto, acordouAbs }, n, noite);
      const rel = osMinutosAndam({ minuto }, n);
      dia += rel.dias; minuto = rel.minuto;
      const corpo = oCorpoNoRelogio({ combate: null, ficha, dia, minuto, acordouAbs }, n);
      if (corpo.exausto) exaustoes++;
      if (aviso.exausta !== corpo.exausto) coerente = false;
      j = andar(j); passos++;
      if (corpo.exausto) break;
    }
    return { exaustoes, coerente, passos };
  };
  for (const ritmo of ["lento", "normal", "rapido"]) {
    const r = marchar(ritmo, false);
    t(`três dias de marcha no ritmo ${ritmo}: chega sem Exaustão`, r.exaustoes === 0, JSON.stringify(r));
    t(`e o aviso antes do clique disse, a cada avanço, o que o corpo fez depois (${ritmo})`, r.coerente);
  }
  const rf = marchar("normal", true);
  t("a marcha forçada pelas noites exaure", rf.exaustoes === 1, JSON.stringify(rf));
  t("e o aviso antes do clique avisou no avanço em que ela veio", rf.coerente);
  /* a fiação: viajar acorda o herói ANTES de os minutos andarem; o botão lê a mesma noite */
  const iSono = app.indexOf("acordouAbsRef.current = oAcordarDaEstrada(");
  const iMin = app.indexOf("const extraTempo = avancarMinutos(Math.round(minutosDoRelogio));");
  t("no App, viajar põe a hora de acordar antes de os minutos andarem", iSono > 0 && iMin > iSono && iMin - iSono < 600);
  t("e a noite de viajar é a da marcha forçada quando ela vale", /aNoiteDaEstrada\(jornadaRef\.current, rit\.id, \{ forcada: marchouForcado \}\)/.test(app));
  t("o botão do avanço diz a noite e avisa pela mesma conta", /const noite = aNoiteDaEstrada\(j, ritmo, \{ forcada: !!forcarMarchaRef\.current \}\);/.test(app) && /oAvisoDoAvanco\([^\n]*minutos, noite\)/.test(app));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
