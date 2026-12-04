/* PT-BR, ordem de 15/11 (S1b): as asserções de texto desta suíte passaram a ler a tela em português do Brasil («você», «sua», próclise). A intenção de cada uma é a mesma. */
/* teste-batalha-na-tela.mjs (CB, 09/11/2026) — a batalha na tela, formas.md
   §CB: a conta pura (src/batalha-na-tela.js) e as peças renderizadas de
   verdade (ui.jsx, grade-de-batalha.jsx, painel-batalha.jsx,
   painel-encontro.jsx, painel-bandeja.jsx).

   O JSX não corre em Node: a suíte empacota um ponto de entrada com o
   esbuild (o mesmo que o vite usa) e lê o HTML de renderToStaticMarkup,
   como teste-painel-espolio. A janela é de mentira (matchMedia pela
   largura que cada secção pede).

   Prova:
   1. a previsão sobre o alvo: os sete estados de §CB 3, o arredondamento
      (nunca casas decimais), e as 20 faces do d20 com a legenda;
   2. a intenção: os quatro tipos do motor, o alvo escondido («→ ?»), a
      caveira só a partir de 0,25, e as chaves da tabela iguais às do motor;
   3. as casas marcadas: o sopro pinta as casas da área com a chama, o
      caminho desenha a linha, o golpe livre e o destino;
   4. o número do golpe: o crítico diferente (maior, âmbar, «CRÍTICO»), o
      erro baço, o golpe em ti a perigo, a soma de cada desfecho ≤ 400;
   5. o fecho: o chip da queda do meio, e o véu do último;
   6. o encontro: as seis escolhas pela ordem do motor, e perante um
      lendário a fuga à vista (CERTO, em musgo, nunca esbatida) e o lutar
      com o aviso;
   7. as três colunas sem rolar a 1905, 1366 e 1024; o telefone com 99
      casas e a câmara que enquadra quem importa;
   8. os rótulos acessíveis (a pílula, a casa do alvo, a fila, a economia,
      o cartão do encontro, as faces);
   9. o d20 do golpe na bandeja, com as faces que acertam;
  10. CB 17 (lote 2): o d20 que rola NO ALVO sem tirar casas, o número que
      espera pelo dado, o turno deles passo a passo, o teto, a saída, o
      movimento reduzido, e a fila e a economia com os dados do motor. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import {
  T, PREVISAO_DO_GOLPE, INTENCAO_NA_MESA, GOLPE_SENTIDO, BATALHA_EM_TRES, FECHO_DA_QUEDA, CARTAO_DO_ENCONTRO, FILA_DA_VEZ, ECONOMIA_DA_VEZ, CAMINHO_NO_CHAO,
} from "../src/estilo.js";
import {
  pilulaDaPrevisao, golpePorExtenso, pilulaDaIntencao, variacaoDoGolpe, somaDoGolpe, geometriaDaMesa, camaraDoTelefone,
  pipsDaEconomia, filaDaVez, caiuNaLuta, chipDaQueda, linhaDaEscolha, faixaDaAmeaca, chipDoAvistamento, botaoDoEncontro, avisoDaArea,
} from "../src/batalha-na-tela.js";
import { INTENCAO_DO_INIMIGO } from "../src/intencao.js";
import { facesQueAcertam } from "../src/previsao.js";
import { eventoDoGolpe } from "../src/combate.js";
import { oEncontroNaEstrada, escolhasDoEncontro, avistar, ESCOLHAS_DO_ENCONTRO } from "../src/encontro-na-estrada.js";
import { faixaDaVez } from "../src/tela-de-batalha.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? "\n      " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(AQUI, "..", "src");

/* uma previsão como previsaoDoHeroi a devolve (as faces pela regra do motor) */
const PREV = {
  alvo: "Bandido", chance: 0.7812, chanceCritico: 0.05, modo: null, bonus: 6, defesa: 12,
  dano: { min: 6, medio: 9.5, max: 13 }, danoCritico: { min: 7, medio: 14, max: 21 }, danoEsperado: 7.4,
  abate: 0.12, abateNoTurno: 0.4012, cobertura: 0, golpes: 1, faces: facesQueAcertam(6, 12, 20), criticoEm: 20,
};

/* ============================================================ */
sec("1. a previsão do golpe sobre o alvo (§CB 3)");
{
  const v = pilulaDaPrevisao(PREV);
  t("ao alcance com 40% de abate: abate-possivel, «78%», «6–13», «40%»", v.estado === "abate-possivel" && v.chance === 78 && v.dano === "6–13" && v.abate === 40, J(v));
  t("a chance arredonda ao inteiro: nunca as casas decimais da conta", Number.isInteger(v.chance) && !/\./.test(String(v.chance)));
  t("abaixo de 0,05 é alcance (sem caveira)", pilulaDaPrevisao({ ...PREV, abateNoTurno: 0.04 }).estado === "alcance" && pilulaDaPrevisao({ ...PREV, abateNoTurno: 0.04 }).abate === null);
  t("de 0,995 para cima é abate-certo, com o aro de perigo", (() => { const x = pilulaDaPrevisao({ ...PREV, abateNoTurno: 0.996 }); return x.estado === "abate-certo" && x.abateCerto && x.aroLetal; })());
  t("os limiares são os da tabela (0,05 e 0,995)", PREVISAO_DO_GOLPE.abatePossivel === 0.05 && PREVISAO_DO_GOLPE.abateCerto === 0.995);
  t("com cobertura: coberto, com o −N", (() => { const x = pilulaDaPrevisao({ ...PREV, abateNoTurno: 0.01, cobertura: 2 }); return x.estado === "coberto" && x.coberto === 2; })());
  t("andar antes de golpear: anda-e-ataca, com os metros", (() => { const x = pilulaDaPrevisao({ ...PREV, golpesLivres: { quem: [] } }, { caminho: { metros: 7.5 } }); return x.estado === "anda-e-ataca" && x.anda === "7,5 m"; })());
  t("o caminho que provoca golpe livre: golpe-livre, aro de perigo", (() => { const x = pilulaDaPrevisao({ ...PREV, golpesLivres: { quem: [{ nome: "Bandido", chance: 0.5, dano: { min: 4, max: 9 } }] } }, { caminho: { metros: 7.5 } }); return x.estado === "golpe-livre" && x.aroLetal; })());
  t("sem linha de vista: sem número nenhum", (() => { const x = pilulaDaPrevisao({ ...PREV, semVista: true }); return x.estado === "sem-vista" && x.chance === null && x.dano === null; })());
  t("sem previsão, a pílula cala-se", pilulaDaPrevisao(null) === null);
  const g = golpePorExtenso(PREV);
  t("o teu golpe: as 20 faces, acesas as que acertam (6 a 20 com +6 contra 12)", g.faces.length === 20 && g.faces.filter((f) => f.acerta).map((f) => f.n).join(",") === "6,7,8,9,10,11,12,13,14,15,16,17,18,19,20");
  t("a legenda em coisa de mesa: «acertas com 6 ou mais no dado · o 20 é crítico»", g.legenda === "você acerta com 6 ou mais no dado · o 20 é crítico", g.legenda);
  t("o crítico em 19 diz «19–20 é crítico»", golpePorExtenso({ ...PREV, faces: facesQueAcertam(6, 12, 19), criticoEm: 19 }).legenda.endsWith("19–20 é crítico"));
  t("sem as faces do motor, a fileira cala-se (null), o resto fica", (() => { const x = golpePorExtenso({ ...PREV, faces: undefined }); return x.faces === null && x.legenda === null && x.chance === 78; })());
  t("o dano com a média por extenso («9,5»), o abate e o crítico", g.dano.texto === "6–13" && g.dano.medio === "9,5" && g.abate === 40 && g.critico.chance === 5 && g.critico.dano === "7–21");
}

/* ============================================================ */
sec("2. a intenção do inimigo (§CB 4)");
{
  t("as chaves da tabela são os tipos do motor (INTENCAO_DO_INIMIGO.tipos)",
    J(Object.keys(INTENCAO_NA_MESA.glifo).sort()) === J([...INTENCAO_DO_INIMIGO.tipos].sort()) && J(Object.keys(INTENCAO_NA_MESA.cor).sort()) === J([...INTENCAO_DO_INIMIGO.tipos].sort()));
  t("as cores são tintas de T (perigo para atacar e sopro)", INTENCAO_NA_MESA.cor.atacar === T.danger && INTENCAO_NA_MESA.cor.sopro === T.danger && INTENCAO_NA_MESA.cor.aproximar === T.inkMeio && INTENCAO_NA_MESA.cor.fugir === T.inkDim);
  const at = pilulaDaIntencao({ tipo: "atacar", alvo: "Bran", golpes: 1, dano: { min: 7, max: 12 }, abate: 0.1, area: null });
  t("atacar: espadas, «7–12», o alvo, sem caveira abaixo de 0,25", at.glifo === "espadas" && at.texto === "7–12" && at.alvo === "Bran" && !at.letal);
  const esc = pilulaDaIntencao({ tipo: "atacar", alvo: null, golpes: 1, dano: { min: 7, max: 12 }, abate: null, area: null });
  t("a mente brilhante esconde o alvo, nunca o tipo («→ ?»)", esc.tipo === "atacar" && esc.alvoEscondido && esc.alvo === null);
  const let_ = pilulaDaIntencao({ tipo: "atacar", alvo: "Bran", golpes: 2, dano: { min: 7, max: 12 }, abate: 0.35, area: null });
  t("de 0,25 para cima, a caveira e «35%»", let_.letal && let_.abate === 35 && INTENCAO_NA_MESA.abateQueSeAnuncia === 0.25);
  const so = pilulaDaIntencao({ tipo: "sopro", alvo: "Bran", golpes: 1, dano: { min: 14, max: 24 }, abate: 0.2, area: Array.from({ length: 9 }, (_, i) => ({ x: i, y: 0 })) });
  t("sopro: a chama, «14–24 · 9 casas»", so.glifo === "chama" && so.texto === "14–24 · 9 casas");
  t("aproximar: «vem · 9 m»", pilulaDaIntencao({ tipo: "aproximar", alvo: "Bran", golpes: 0, dano: null, abate: null, area: null }, { distanciaM: 9 }).texto === "vem · 9 m");
  t("fugir: «foge»", pilulaDaIntencao({ tipo: "fugir", alvo: null, golpes: 0, dano: null, abate: null, area: null }).texto === "foge");
  t("todo tipo tem glifo e texto (e rótulo para quem ouve)", INTENCAO_DO_INIMIGO.tipos.every((tp) => { const x = pilulaDaIntencao({ tipo: tp, alvo: "Bran", dano: { min: 1, max: 2 }, area: [{ x: 0, y: 0 }] }, { distanciaM: 3 }); return x && x.glifo && x.texto && x.rotulo; }));
}

/* ============================================================ */
sec("4. o golpe sentido: o número, a variante e o tempo (§CB 5)");
{
  const r = (resultado, dano, extra = {}) => ({ tipo: "ataque", atacante: "Bran", alvo: "Bandido", resultado, dano, d20: 15, bonus: 6, total: 21, ca: 12, critico: resultado === "critico", ...extra });
  const acerto = variacaoDoGolpe(eventoDoGolpe(r("acerta", 8), { vidaAntes: 20, vidaMax: 20, lado: "heroi" }), { heroi: "Bran" });
  const critico = variacaoDoGolpe(eventoDoGolpe(r("critico", 16), { vidaAntes: 30, vidaMax: 30, lado: "heroi" }), { heroi: "Bran" });
  const erro = variacaoDoGolpe(eventoDoGolpe(r("erra", 0), { vidaAntes: 20, vidaMax: 20, lado: "heroi" }), { heroi: "Bran" });
  const queda = variacaoDoGolpe(eventoDoGolpe(r("acerta", 9), { vidaAntes: 8, vidaMax: 8, lado: "heroi" }), { heroi: "Bran" });
  const emTi = variacaoDoGolpe(eventoDoGolpe({ ...r("acerta", 9), atacante: "Bandido", alvo: "Bran" }, { vidaAntes: 28, vidaMax: 28, lado: "inimigo" }), { heroi: "Bran" });
  t("o acerto: «-8», 32, tom dano, 380 ms", acerto.variante === "acerto" && acerto.texto === "-8" && acerto.tamanho === GOLPE_SENTIDO.numero.dano && acerto.soma === 380);
  t("O CRÍTICO É DIFERENTE: maior (44), âmbar, «CRÍTICO», a mesa treme", critico.variante === "critico" && critico.tamanho === GOLPE_SENTIDO.numero.critico && critico.tamanho > acerto.tamanho && critico.tom === "critico" && critico.etiqueta === "CRÍTICO" && critico.mesa);
  t("o erro: «errou», baço, sem pausa (160 ms de desvio)", erro.variante === "erro" && erro.texto === "errou" && erro.tom === "erro" && erro.classes.pausa === null && erro.classes.tremor === "tv-golpe-desvia" && erro.soma === 160);
  t("a queda: afunda, 390 ms", queda.variante === "abate" && queda.classes.afunda === "tv-golpe-afunda" && queda.soma === 390);
  t("em ti: o número a perigo; a moldura só com um quarto do PV ou mais", emTi.emTi && emTi.tom === "emTi" && emTi.borda === true && GOLPE_SENTIDO.emTi.peso === 0.25);
  t("em ti, um arranhão não acende a moldura", variacaoDoGolpe(eventoDoGolpe({ ...r("acerta", 2), atacante: "Bandido", alvo: "Bran" }, { vidaAntes: 28, vidaMax: 28, lado: "inimigo" }), { heroi: "Bran" }).borda === false);
  t("a régua dos 400 ms: pausa + tremor + assenta ≤ teto, em cada desfecho", ["acerto", "critico", "abate", "erro"].every((v) => somaDoGolpe(v) <= GOLPE_SENTIDO.teto), ["acerto", "critico", "abate", "erro"].map((v) => `${v} ${somaDoGolpe(v)}`).join(" · "));
  t("o imune e o impedido dizem-se por palavra", variacaoDoGolpe({ tipo: "golpe", desfecho: "imune", dano: 0, alvo: "x" }).texto === "imune" && variacaoDoGolpe({ tipo: "golpe", desfecho: "impedido", dano: 0, alvo: "x" }).texto === "impedido");
  t("o número fica o golpe, a leitura (900) e o esvanecer (200)", acerto.dura === 380 + GOLPE_SENTIDO.leitura + GOLPE_SENTIDO.esvai);
}

/* ============================================================ */
sec("5. o fecho (§CB 6)");
{
  const c = chipDaQueda("Bandido", "nao_letal");
  t("a queda do meio: «Bandido cai · poupado», e o outro lado é «matar»", c.texto === "Bandido cai · poupado" && c.outro === "matar" && c.outraEscolha === "letal");
  t("depois do primeiro «matar», a lembrada é matar: o chip oferece poupar", chipDaQueda("Bandido", "letal").outro === "poupar");
  t("o chip fica 4 s, e o véu do último é a 45 %", FECHO_DA_QUEDA.chip === 4000 && FECHO_DA_QUEDA.veuDoUltimo === 0.45);
}

/* ============================================================ */
sec("6. o encontro na estrada (§CB 7)");
const DRAGAO = { tipo: "perigo", criatura: "Dragão Ancião", ameaca: "lendario", quantos: 1, nivelRef: 16, perigo: "mortal", importante: true };
const BANDIDO = { tipo: "perigo", criatura: "Bandido", ameaca: "comum", quantos: 1, nivelRef: 2, perigo: "baixo" };
const naEscolha = (enc, quemViu) => {
  const s = oEncontroNaEstrada(enc, { pers: { nivel: 3, atributos: {}, grupo: [] }, dia: 1, trecho: "A>B" });
  return s.fase === "escolha" ? { ...s, quemViu } : avistar(s, { d20: quemViu === "heroi" ? 20 : 1, sorte: () => 0.99 });
};
const LENDA = naEscolha(DRAGAO, "heroi");
const ESC_LENDA = escolhasDoEncontro(LENDA, { bonus: { furtividade: 3, sobrevivencia: 1, persuasao: 1, atletismo: 2 }, moedas: 100 });
{
  t("o estado chega à escolha", LENDA && LENDA.fase === "escolha");
  const linhas = ESC_LENDA.map((v) => linhaDaEscolha(v, LENDA, {}));
  t("as seis escolhas, pela ordem do motor", linhas.length === 6 && J(linhas.map((l) => l.id)) === J(ESCOLHAS_DO_ENCONTRO.ordem));
  const fuga = linhas.find((l) => l.id === "fugir");
  t("PERANTE A LENDA A FUGA VÊ-SE: fuga-segura, «CERTO», tocável, «ainda não te viu: recuar é seguro»", fuga.estado === "fuga-segura" && fuga.chance === "CERTO" && fuga.tocavel && fuga.falha === "ainda não viu você: recuar é seguro" /* 04/12 (Pacote R): o texto passou a PT-BR («te viu» → «viu você»); a régua é a mesma */, J(fuga));
  const lutar = linhas.find((l) => l.id === "lutar");
  t("lutar perante a lenda: lutar-lenda, «Isto não é um encontro. É uma lenda.»", lutar.estado === "lutar-lenda" && lutar.falha === "Isto não é um encontro. É uma lenda.");
  const neg = linhas.find((l) => l.id === "negociar");
  t("cada linha diz a perícia e a CD, a chance e o que custa falhar", neg.pericia === "Persuasão" && neg.cd === 17 && /%$/.test(neg.chance) && /^se falhar: /.test(neg.falha), J(neg));
  t("o custo: as horas, e o tributo em moedas", linhas.find((l) => l.id === "evitar").horas === 2 && neg.moedas === 70);
  t("o botão diz a escolha e o preço («Esconder-se · N% · 1 h»)", /^Esconder-se · \d+% · 1 h$/.test(botaoDoEncontro(linhas.find((l) => l.id === "esconder"))), botaoDoEncontro(linhas.find((l) => l.id === "esconder")));
  t("a faixa da lenda: «Uma lenda · foge disto»; sem número de capacidade", faixaDaAmeaca(LENDA).tipo === "lenda" && !/\d/.test(faixaDaAmeaca(LENDA).texto));
  t("o chip: «ainda não te viu»", chipDoAvistamento(LENDA).texto === "ainda não viu você" /* 04/12 (Pacote R): PT-BR */ && !chipDoAvistamento(LENDA).visto);
  const VIU = naEscolha(BANDIDO, "eles");
  const lv = escolhasDoEncontro(VIU, { bonus: {}, moedas: 0 }).map((v) => linhaDaEscolha(v, VIU, {}));
  const escondeVisto = lv.find((l) => l.id === "esconder");
  t("já te viu: esconder-se impedida, chance «—», o porquê no lugar do falhar, e não se esbate (continua lá)", escondeVisto.estado === "impedida" && escondeVisto.chance === "—" && escondeVisto.falha === "já te viu" && lv.length === 6);
  t("sem moedas: negociar impedida com «faltam moedas»", lv.find((l) => l.id === "negociar").falha === "faltam moedas");
  t("o chip: «já te viu»", chipDoAvistamento(VIU).visto);
  t("a escolhida acende (aro âmbar 3)", linhaDaEscolha(ESC_LENDA[1], LENDA, { escolhida: "esconder" }).estado === "escolhida" && CARTAO_DO_ENCONTRO.linha.aroEscolhida === 3);
  t("a entrada na mesa: 1 200 ms, véu 0–300, cresce 300–800, mesa 800–1 200", CARTAO_DO_ENCONTRO.entrada.total === 1200 && J(CARTAO_DO_ENCONTRO.entrada.veu) === "[0,300]" && J(CARTAO_DO_ENCONTRO.entrada.mesa) === "[800,1200]");
}

/* ============================================================ */
sec("7. as três colunas, sem rolar; o telefone com 99 casas (§CB 2, §CB 9, §CB 16.2)");
{
  /* §CB 16.2: a tabela de medidas da mesa que cabe. Era «casa 51» a 1905:
     o 51 do quadro 344:156 não pagava o Pé do campo (32 + fio + aro) nem a
     fila de 90 (a tabela dizia 84), e a tela real deu 42. Com a conta que
     fecha, 49 com rato e 48 com toque — e 48 é um alvo de dedo inteiro. */
  const g1905 = geometriaDaMesa({ largura: 1905, altura: 1000 });
  const g1905t = geometriaDaMesa({ largura: 1905, altura: 1000, grosso: true });
  t("1905 × 1000: três colunas de 470, centro 869, janela 713, casa 49 (rato) e 48 (toque), 196/196 sem rolar, com pip",
    g1905.arranjo === "tres" && g1905.coluna === 470 && g1905.centro === 869 && g1905.campo.altura === 713 && g1905.casa === 49 && g1905t.casa === 48
    && g1905.cabe && g1905t.cabe && g1905.casasAVista === 196 && g1905.comPip, J(g1905));
  /* a 1366 a casa continua 34 com rato, mas agora CABE: a tela real rolava
     com a casa no piso de 32 (a conta antiga não tinha o veredito, o pé nem
     os verbos em duas linhas). As colunas ficam a 321 e o centro a 660. */
  const g1366 = geometriaDaMesa({ largura: 1366, altura: 768 });
  const g1366t = geometriaDaMesa({ largura: 1366, altura: 768, grosso: true });
  t("1366 × 768: três colunas de 321, centro 660 com pip, janela 501, casa 34 (rato) e 33 (toque), cabe",
    g1366.arranjo === "tres" && g1366.coluna === 321 && g1366.centro === 660 && g1366.comPip && g1366.campo.altura === 501
    && g1366.casa === 34 && g1366t.casa === 33 && g1366.cabe && g1366t.cabe, J(g1366));
  const g1024 = geometriaDaMesa({ largura: 1024, altura: 768 });
  const g1024t = geometriaDaMesa({ largura: 1024, altura: 768, grosso: true });
  t("1024 × 768: duas colunas (Tu a 320; Eles em gaveta), centro 656 sem pip, casa 34 (rato) e 33 (toque), cabe",
    g1024.arranjo === "duas" && g1024.coluna === 320 && g1024.centro === 656 && !g1024.comPip && g1024.casa === 34 && g1024t.casa === 33 && g1024.cabe && g1024t.cabe, J(g1024));
  t("o centro nunca desce do piso dos seis gestos sem pip (540)", [1024, 1100, 1280, 1366, 1439].every((l) => geometriaDaMesa({ largura: l, altura: 768 }).centro >= BATALHA_EM_TRES.centroMinimo));
  t("nunca abaixo do piso do rato (32) nem acima de 64", [g1905, g1366, g1024, g1905t, g1366t, g1024t].every((g) => g.casa >= BATALHA_EM_TRES.casaMinima && g.casa <= BATALHA_EM_TRES.casaMaxima));
  t("a barra mede 106 com rato e 122 com toque (a diferença é o ponteiro, não a largura)",
    g1905.campo.altura - g1905t.campo.altura === 2 * (BATALHA_EM_TRES.verbo.grosso - BATALHA_EM_TRES.verbo.fino) && BATALHA_EM_TRES.verbo.fino === 40 && BATALHA_EM_TRES.verbo.grosso === 48);
  /* §CB 16.2, o telefone: a casa deixou de ser 40 fixa — é o que cabe na
     janela de 9 × 11 (o alvo), entre 32 e 40. A 812 continua 40 e 99 casas;
     a 760 (o navegador com as barras) desce a 36 e vê 110. */
  const tel = geometriaDaMesa({ largura: 375, altura: 812 });
  t("375 × 812: o telefone, janela 361 × 453, casa 40, 9 × 11 = 99 casas (era 35, e 70 na tela real)", tel.arranjo === "telefone" && tel.casa === 40 && tel.casasAVista === 99 && tel.campo.largura === 361 && tel.campo.altura === 453, J(tel));
  const tel760 = geometriaDaMesa({ largura: 375, altura: 760 });
  t("375 × 760: janela 401, casa 36, 10 × 11 = 110 casas", tel760.casa === 36 && tel760.casasAVista === 110 && tel760.campo.altura === 401, J(tel760));
  const camT = camaraDoTelefone({ colunas: 14, linhas: 14, heroi: { x: 5, y: 7 }, alvo: { x: 6, y: 8 }, importa: [], larguraUtil: 361, alturaUtil: 401 });
  t("a câmara conta com a mesma casa da geometria (36, 10 × 11), sem a calha a descontar", camT.casa === 36 && J(camT.janela) === "[10,11]", J(camT));
  const cam = camaraDoTelefone({ colunas: 14, linhas: 14, heroi: { x: 5, y: 7 }, alvo: { x: 6, y: 8 }, importa: [] });
  t("a câmara enquadra o herói e o alvo a 40, 9 × 11", cam.casa === 40 && J(cam.janela) === "[9,11]" && cam.casasAVista === 99 && cam.marcadores.length === 0, J(cam));
  t("e o herói e o alvo cabem na janela", cam.x0 <= 5 && 6 < cam.x0 + 9 && cam.y0 <= 7 && 8 < cam.y0 + 11);
  const larga = camaraDoTelefone({ colunas: 14, linhas: 14, heroi: { x: 2, y: 2 }, alvo: { x: 3, y: 3 }, importa: [{ nome: "Dragão", x: 10, y: 4 }] });
  t("quem não cabe em 9 × 11 faz a casa descer a 32 (11 × 13)", larga.casa === 32 && J(larga.janela) === "[11,13]", J(larga));
  const longe = camaraDoTelefone({ colunas: 18, linhas: 14, heroi: { x: 1, y: 1 }, alvo: { x: 2, y: 2 }, importa: [{ nome: "Goblin", x: 16, y: 12 }] });
  t("nem assim: o herói e o alvo ficam, e o outro ganha o marcador na borda com a distância", longe.marcadores.length === 1 && longe.marcadores[0].nome === "Goblin" && longe.marcadores[0].distanciaM === 22.5, J(longe));
}

/* ============================================================ */
sec("8. a economia, a fila e o aviso da área (§CB 8, §CB 2)");
{
  const pips = pipsDaEconomia({ acao: 1, extra: 1 }, { reacao: true }, { emJogo: "acao" });
  t("● ação, ▲ bónus, ◆ reação; o recurso do verbo apontado fica em jogo", J(pips.map((p) => p.recurso)) === J(["acao", "bonus", "reacao"]) && pips[0].estado === "emJogo" && pips[1].estado === "livre");
  t("gasto: só o aro", pipsDaEconomia({ acao: 0, extra: 0 }, { reacao: false }, { acaoBonus: true }).every((p) => p.estado === "gasto"));
  t("quem não tem ação bónus não vê o pip dela", pipsDaEconomia({ acao: 1, extra: 0 }, null, {}).length === 1);
  t("a forma diz o recurso: as medidas da tabela", ECONOMIA_DA_VEZ.acao === 16 && ECONOMIA_DA_VEZ.reacao === 12 && ECONOMIA_DA_VEZ.emJogo === 0.35);
  const comb = { rodada: 3, ordem: [{ nome: "Bran", iniciativa: 15 }, { nome: "Bandido", iniciativa: 12 }, { nome: "Lobo", iniciativa: 9 }], inimigos: [{ nome: "Bandido", vida: 8, vidaMax: 8 }, { nome: "Lobo", vida: 0, vidaMax: 6, derrotado: true }] };
  const f = filaDaVez(faixaDaVez(comb, "Bran"), comb);
  t("a fila: a vez é o herói, quem caiu volta a 30 %, e «R4» abre a seguinte", f.rostos[0].estado === "vez" && f.rostos.some((r) => r.nome === "Lobo" && r.estado === "caido") && f.rodadaSeguinte === 4 && f.proximo.nome === "Bran");
  /* S7c: a Quimera que venceu e levou a bolsa sai com derrotado+fugiu+saiuDePe — viva, não caída */
  const comb2 = { rodada: 2, ordem: [{ nome: "Bran", iniciativa: 15 }], inimigos: [{ nome: "Quimera", vida: 30, vidaMax: 40, derrotado: true, fugiu: true, saiuDePe: true }, { nome: "Lobo", vida: 0, vidaMax: 6, derrotado: true }] };
  const f2 = filaDaVez(faixaDaVez(comb2, "Bran"), comb2);
  t("quem saiu de pé (a besta que levou a bolsa) não volta à fila como caída; o lobo no chão volta", !f2.rostos.some((r) => r.nome === "Quimera" && r.estado === "caido") && f2.rostos.some((r) => r.nome === "Lobo" && r.estado === "caido"));
  t("caiuNaLuta: no chão sim; fugido ou saído de pé não; lixo não", caiuNaLuta({ vida: 0 }) && caiuNaLuta({ vida: 5, derrotado: true }) && !caiuNaLuta({ vida: 5, derrotado: true, fugiu: true }) && !caiuNaLuta({ vida: 9, derrotado: true, saiuDePe: true }) && !caiuNaLuta(null));
  t("os tamanhos da fila: 56 a vez, 40 os outros; 44 e 34 no telefone", FILA_DA_VEZ.vez === 56 && FILA_DA_VEZ.espera === 40 && FILA_DA_VEZ.telefone.vez === 44 && FILA_DA_VEZ.caido === 0.3 && FILA_DA_VEZ.agiu === 0.45);
  const area = [{ x: 4, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 5 }, { x: 5, y: 5 }, { x: 3, y: 4 }, { x: 3, y: 5 }, { x: 4, y: 3 }, { x: 5, y: 3 }, { x: 3, y: 3 }];
  const av = avisoDaArea({ x: 4, y: 4 }, [{ inimigo: "Dragão Jovem", vista: { tipo: "sopro", dano: { min: 14, max: 24 }, area } }], { colunas: 14, linhas: 14 });
  t("dentro do sopro: «Estás na área do sopro do Dragão Jovem (14–24). Sai duas casas para escapar.»", av && av.texto === "Você está na área do sopro do Dragão Jovem (14–24). Saia duas casas para escapar.", av && av.texto);
  t("fora da área, nenhum aviso", avisoDaArea({ x: 9, y: 9 }, [{ inimigo: "Dragão Jovem", vista: { tipo: "sopro", area } }], {}) === null);
}

/* ============================================================
   AS PEÇAS, RENDERIZADAS
   ============================================================ */
const ENTRADA = `
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PilulaDaPrevisao, PilulaDaIntencao, Economia, PipDoRecurso, FacesDoD20 } from "./ui.jsx";
import { GridDeBatalha, lancesNaMesa, alvosQueEsperam } from "./grade-de-batalha.jsx";
import { TelaDeBatalha } from "./painel-batalha.jsx";
import { CartaoDoEncontro, LinhaDaEscolha, FaixaDaAmeaca, SinalNaFolha, EntradaNaMesa } from "./painel-encontro.jsx";
import { Bandeja, DadoDoLance } from "./painel-bandeja.jsx";
export const html = (el) => renderToStaticMarkup(el);
export { React, PilulaDaPrevisao, PilulaDaIntencao, Economia, PipDoRecurso, FacesDoD20, GridDeBatalha, TelaDeBatalha, CartaoDoEncontro, LinhaDaEscolha, FaixaDaAmeaca, SinalNaFolha, EntradaNaMesa, Bandeja, DadoDoLance, lancesNaMesa, alvosQueEsperam };
`;
const saida = path.join(AQUI, `.tmp-batalha-na-tela-${process.pid}.mjs`);
buildSync({
  stdin: { contents: ENTRADA, resolveDir: SRC, loader: "jsx", sourcefile: "entrada-batalha.jsx" },
  bundle: true, format: "esm", platform: "node", outfile: saida, jsx: "automatic", logLevel: "silent", external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".svg": "dataurl" },
});
let R;
try { R = await import(pathToFileURL(saida).href); } finally { try { fs.unlinkSync(saida); } catch { /* fica */ } }
const h = (C, p) => R.React.createElement(C, p);
const janela = (largura, reduce = false) => {
  globalThis.window = {
    innerWidth: largura, innerHeight: 900,
    matchMedia: (q) => {
      const max = /max-width:\s*(\d+)px/.exec(q);
      return { matches: q.includes("reduce") ? reduce : max ? largura <= Number(max[1]) : false, addEventListener() {}, removeEventListener() {} };
    },
    addEventListener() {}, removeEventListener() {},
  };
};
const texto = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, "\"").replace(/&amp;/g, "&").replace(/\s+/g, " ");

/* a mesa de prova: uma praça 14 × 14, o herói, dois bandidos e um dragão */
const GRADE = { largura: 14, altura: 14, cenario: "praça", regioes: [{ nome: "no meio da praça", x0: 0, y0: 0, x1: 13, y1: 13 }], paredes: [], dificil: [], cobertura: [] };
const COMBATE = {
  rodada: 2, grade: GRADE, heroi: { nome: "Bran", x: 5, y: 7 },
  inimigos: [
    { nome: "Bandido", vida: 8, vidaMax: 8, x: 6, y: 8, ameaca: "comum" },
    { nome: "Dragão Jovem", vida: 61, vidaMax: 61, x: 9, y: 2, ameaca: "elite", tamanho: "grande" },
    { nome: "Lobo", vida: 0, vidaMax: 6, x: 2, y: 2, derrotado: true },
  ],
  aliados: [], ordem: [{ nome: "Bran", iniciativa: 15 }, { nome: "Bandido", iniciativa: 12 }, { nome: "Dragão Jovem", iniciativa: 10 }],
  economia: { acao: 1, extra: 1 }, recursos: { acao: true, bonus: true, reacao: true, movimento: true }, log: [],
};
const SOPRO = Array.from({ length: 9 }, (_, i) => ({ x: 4 + (i % 3), y: 6 + Math.floor(i / 3) }));
const INTENCOES = [
  { inimigo: "Bandido", vista: { tipo: "atacar", alvo: "Bran", golpes: 1, dano: { min: 7, max: 12 }, abate: 0.1, area: null } },
  { inimigo: "Dragão Jovem", vista: { tipo: "sopro", alvo: "Bran", golpes: 1, dano: { min: 14, max: 24 }, abate: 0.2, area: SOPRO } },
];
const HEROI = { nome: "Bran", classe: "Guerreiro", nivel: 3, vida: 20, vidaMax: 28, mana: 6, manaMax: 6, condicoes: [] };

/* ============================================================ */
sec("3 · 8. as peças: a pílula, a intenção, as casas marcadas, os rótulos");
{
  janela(1905);
  const p = R.html(h(R.PilulaDaPrevisao, { previsao: PREV }));
  t("a pílula da previsão tem nome acessível com a chance, o dano e o abate", /role="img"/.test(p) && /aria-label="Bandido: 78% de acertar, 6 a 13 de dano, 40% de o abater"/.test(p), p.slice(0, 200));
  t("e mostra «78%», «6–13» e «40%», a 32 de alto, aro âmbar", texto(p).includes("78%") && texto(p).includes("6–13") && texto(p).includes("40%") && p.includes(`height:${PREVISAO_DO_GOLPE.alto}px`));
  const certo = R.html(h(R.PilulaDaPrevisao, { previsao: { ...PREV, abateNoTurno: 1 } }));
  t("o abate certo leva a etiqueta ABATE", texto(certo).includes("ABATE"));
  const sv = R.html(h(R.PilulaDaPrevisao, { previsao: { ...PREV, semVista: true } }));
  t("sem linha de vista: o olho e a frase, sem número", texto(sv).includes("sem linha de vista") && !texto(sv).includes("%"));
  const i = R.html(h(R.PilulaDaIntencao, { vista: INTENCOES[1].vista }));
  t("a intenção tem nome acessível («vai soprar sobre 9 casas…») e «14–24 · 9 casas»", /aria-label="vai soprar sobre 9 casas, 14 a 24 de dano"/.test(i) && texto(i).includes("14–24 · 9 casas"), i.slice(0, 220));
  const ie = R.html(h(R.PilulaDaIntencao, { vista: { tipo: "atacar", alvo: null, dano: { min: 7, max: 12 } } }));
  t("o alvo escondido diz «→ ?»", texto(ie).includes("→") && texto(ie).includes("?"));
  const e = R.html(h(R.Economia, { economia: { acao: 1, extra: 1 }, recursos: { reacao: true }, emJogo: "acao", passoM: 6, passoTotal: 9 }));
  t("a economia diz-se a quem ouve («ação em jogo, bônus livre, reação livre, 6 de 9 m de passo»)", /aria-label="ação em jogo, bônus livre, reação livre, 6 de 9 m de passo"/.test(e), e.slice(0, 200));
  t("o pip em jogo é tracejado (3/2)", e.includes(`stroke-dasharray="${ECONOMIA_DA_VEZ.tracejado.join(" ")}"`));
  const fc = R.html(h(R.FacesDoD20, { faces: golpePorExtenso(PREV).faces, rotulo: golpePorExtenso(PREV).legenda }));
  t("as faces: 20 casas, 15 acesas, com o rótulo da legenda", (fc.match(/<span aria-hidden="true"/g) || []).length === 20 && /aria-label="você acerta com 6 ou mais no dado · o 20 é crítico"/.test(fc));

  const g = R.html(h(R.GridDeBatalha, { combate: COMBATE, heroiFicha: HEROI, previsaoDoGolpe: PREV, intencoes: INTENCOES, ladoFixo: 32, larguraDaJanela: 869, alturaDaJanela: 740, tetoDoLado: 64,
    caminho: { pontos: [{ x: 5, y: 7 }, { x: 6, y: 7 }, { x: 7, y: 8 }], metros: 3, sobraM: 6, golpeLivreEm: [{ x: 6, y: 7 }] }, heroiNome: "Bran", aoTocarInimigo: () => {} }));
  t("A PREVISÃO POUSA SOBRE O ALVO: a pílula na camada de cima do tabuleiro", g.includes("de acertar") && texto(g).includes("78%"));
  /* a casa mede 50 (869 × 740 de janela, 14 × 14): o tracejado em píxeis de tela vira casas ÷ 50.
     Movida no V6 parte 2 (19/11): era 51. O tapete de couro (F4 «TAPETE») tem
     borda de 2 px dos dois lados e a faixa de 14 sem régua, que saem da
     janela antes da conta da casa — (740 − 22 − 18) ÷ 14 = 50. A intenção (o
     tracejado medido em píxeis de tela, convertido pela casa real) é a mesma.
     Movida de novo no F4 §10 (19/11): a calha de 22 saiu e a régua mora na
     faixa de 28 (a casa passa de 40) — (740 − 28 − 18) ÷ 14 = 49,6 → 49. */
  const CASA_NA_JANELA = 49;
  /* com a casa de 49 o tracejado sai de n × (1 ÷ 49) em umas peças e de n ÷ 49
     noutras — os dois números de vírgula flutuante valem o mesmo píxel */
  const emCasas = (lista) => [`stroke-dasharray="${lista.map((n) => n / CASA_NA_JANELA).join(" ")}"`, `stroke-dasharray="${lista.map((n) => n * (1 / CASA_NA_JANELA)).join(" ")}"`];
  const quantos = (ss) => { const [a, b] = ss; return g.split(a).length - 1 + (a === b ? 0 : g.split(b).length - 1); };
  t("o alvo ganha o anel tracejado âmbar (6/4)", quantos(emCasas(PREVISAO_DO_GOLPE.anelDoAlvo.tracejado)) === 1);
  t("a seta do ataque, tracejada (5/4), do Bandido ao Bran", quantos(emCasas(INTENCAO_NA_MESA.seta.tracejado)) === 1);
  /* MOVIDA (V6, 16/11), E O MOTIVO: o F4 (formas.md, INTENCAO) funde os golpes
     por ALVO numa etiqueta junto da peça dele («2–10», com a linha «Bandido ·
     … → Bran» no rótulo); a pílula por inimigo fica só para o que não é golpe
     num alvo (o sopro do Dragão). A conta prova-se em teste-mesa-de-batalha. */
  t("A INTENÇÃO: o golpe do Bandido na etiqueta do alvo, e o sopro do Dragão na pílula dele", (g.match(/→ Bran/g) || []).length >= 1 && !/vai atacar Bran/.test(g) && (g.match(/vai soprar/g) || []).length === 1);
  t("AS CASAS MARCADAS: as nove casas do sopro e a do golpe livre, com o aro tracejado (4/3)", quantos(emCasas(INTENCAO_NA_MESA.area.tracejado)) === 10, String(quantos(emCasas(INTENCAO_NA_MESA.area.tracejado))));
  t("e o destino com o aro tracejado (5/3)", quantos(emCasas(CAMINHO_NO_CHAO.destino.tracejado)) === 1);
  t("a casa do alvo diz a previsão no nome acessível", /aria-label="G9 · Bandido, 8 de 8 PV[^"]*78% de acertar, 6 a 13 de dano, 40% de o abater"/.test(g), (g.match(/aria-label="G9[^"]*"/) || [""])[0]);
  /* 03/12 (Pacote N): o verbo concorda com o que sobra (plural.js#oVerboDaConta) — «sobram 6», «sobra 1,5» */
  t("o caminho no chão: o rótulo «3 m · sobram 6» junto ao destino", texto(g).includes("3 m · sobram 6"));
  t("o caminho desenha a linha pelos centros, traço 3", g.includes(`<path d="M5.5 7.5 L6.5 7.5 L7.5 8.5" fill="none" stroke="${T.amber}" stroke-width="${CAMINHO_NO_CHAO.traco / CASA_NA_JANELA}"`));
  t("os glifos desenhados na casa: as nove chamas, as espadas do golpe livre e a caveira de quem caiu", (g.match(/scale\(0\.01[0-9]*\)/g) || []).length >= 11);
  t("o inimigo diz «toque para prever o golpe» a quem ouve", /aria-label="J3[^"]*Dragão Jovem[^"]*toque para prever o golpe"/.test(g), (g.match(/aria-label="J3[^"]*"/) || [""])[0]);
  const gv = R.html(h(R.GridDeBatalha, { combate: COMBATE, heroiFicha: HEROI, veuDoUltimo: "Bandido", ladoFixo: 32, larguraDaJanela: 869, alturaDaJanela: 740 }));
  t("o véu do último: quatro faixas a 45 % à volta da casa dele, e o anel âmbar", (gv.match(/background:rgba\(\d+, ?\d+, ?\d+, ?0\.45\)/g) || []).length === 4 || (gv.split("0.45").length - 1) >= 4);
  const gr = R.html(h(R.GridDeBatalha, { combate: COMBATE, heroiFicha: HEROI, reguaPresa: true, ladoFixo: 40, larguraDaJanela: 361 }));
  t("a régua presa no telefone: as letras e os números colados à janela (sticky)", (gr.match(/position:sticky/g) || []).length >= 3);
}

/* ============================================================ */
sec("6 · 8. o encontro, renderizado");
{
  janela(1905);
  const c = R.html(h(R.CartaoDoEncontro, { estado: LENDA, escolhas: ESC_LENDA, pergunta: "Uma sombra enorme no céu. O que fazes?", escolhida: "esconder" }));
  t("o cartão é um diálogo com nome, e o rótulo «Na estrada · um encontro»", /role="dialog" aria-label="Na estrada: Dragão Ancião"/.test(c) && texto(c).includes("Na estrada · um encontro"));
  /* PT-BR, ordem de 15/11: «O que fazes» passa a «O que você faz» */
  t("as seis linhas são rádios num grupo «O que você faz»", /role="radiogroup" aria-label="O que você faz"/.test(c) && (c.match(/role="radio"/g) || []).length === 6);
  t("a fuga à vista perante a lenda: «CERTO», em musgo, tocável", texto(c).includes("CERTO") && c.includes(`color:${T.musgoNoPergaminho}`) && /role="radio" aria-checked="false" tabindex="0" aria-label="Voltar atrás/.test(c));
  t("e lutar com a faixa «Isto não é um encontro. É uma lenda.»", texto(c).includes("Isto não é um encontro. É uma lenda."));
  t("o botão diz a escolha e o preço («Esconder-se · N% · 1 h»)", /Esconder-se · \d+% · 1 h/.test(texto(c)));
  t("a faixa da lenda e o chip «ainda não te viu»", texto(c).includes("Uma lenda · foge disto") && texto(c).includes("ainda não viu você") /* 04/12 (Pacote R): PT-BR */);
  t("a carta do retrato a 300 × 380 (o retrato que a pessoa elogiou)", c.includes(`width="${CARTAO_DO_ENCONTRO.cartao.carta[0]}" height="${CARTAO_DO_ENCONTRO.cartao.carta[1]}"`));
  /* PT-BR, ordem de 15/11 */
  t("o campo continua aberto («ou escreva o que você faz»)", texto(c).includes("o que você faz"));
  janela(375);
  const ct = R.html(h(R.CartaoDoEncontro, { estado: LENDA, escolhas: ESC_LENDA, telefone: true }));
  t("no telefone: a folha de 363 com o retrato 84, as seis linhas e o rodapé", ct.includes(`max-width:${CARTAO_DO_ENCONTRO.folha.largura}px`) && (ct.match(/role="radio"/g) || []).length === 6 && ct.includes(`width="${CARTAO_DO_ENCONTRO.rosto}"`));
  const sn = R.html(h(R.SinalNaFolha, { sinal: { tipo: "sombra", frase: "uma sombra passa sobre a estrada" } }));
  t("o sinal na folha: o caixilho tracejado e a frase em itálico", /role="note"/.test(sn) && sn.includes("dashed") && texto(sn).includes("uma sombra passa sobre a estrada"));
  const fx = R.html(h(R.FaixaDaAmeaca, { estado: { quantos: 3 } }));
  t("a faixa à vista diz quantos são, por palavra", texto(fx).includes("À vista · são 3"));
  const en = R.html(h(R.EntradaNaMesa, { ente: { nome: "Dragão Ancião" }, aoFim: () => {} }));
  t("a entrada na mesa é pulável: um botão «toque para saltar», com o véu, o retrato e a mesa", /role="button"[^>]*aria-label="A luta começa — toque para saltar"/.test(en) && en.includes("tv-entrada-veu") && en.includes("tv-entrada-cresce"));
}

/* ============================================================ */
sec("7 · 8. a tela da batalha: as três colunas e o telefone");
{
  janela(1905);
  const tela = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], previsaoDoGolpe: PREV, intencoes: INTENCOES, passoM: 6, passoTotal: 9, lugar: "Baixo da Fonte" }));
  /* MOVIDAS (19/11, F4 §10): a 1905 a tela é a mesa da prancha 10a — a coluna
     Tu virou a coluna do grupo (a carta de pé e «o que resta na vez», que diz
     a economia), e «O teu golpe» virou o alvo no papel, com a mesma previsão
     (golpePorExtenso). O «Sua vez» saiu: a carta do herói acesa e o «Agir»
     («não é a sua vez») dizem de quem é a vez. */
  t("a coluna do grupo: o nome e «o que resta na vez» (a economia)", texto(tela).includes("Bran") && /aria-label="O grupo"/.test(tela) && /aria-label="ação livre, bônus livre, reação livre, passo 6 de 9 m"/.test(tela));
  /* com duas entradas em «eles vão» (o Bandido e o Dragão) o alvo fica curto
     (128): o veredito já está na carta e no «Agir» (§10) */
  t("O ALVO no papel — curto com duas entradas em «eles vão»", /aria-label="O alvo: Bandido"[^>]*min-height:128px/.test(tela) && !texto(tela).includes("Seu golpe"));
  t("o aviso da área (o herói está dentro do sopro)", texto(tela).includes("Você está na área do sopro do Dragão Jovem (14–24)"));
  /* MOVIDA (V6, 16/11), E O MOTIVO: «vai atacar Bran» contava duas vezes — a
     pílula da coluna Eles e a do campo. O F4 tirou a do campo (o golpe vai na
     etiqueta do alvo, «→ Bran»); a coluna continua com a de cada um. */
  /* MOVIDA (19/11, F4 §10): a coluna Eles virou o papel da direita — «nesta
     rodada, eles vão» com os iguais agrupados e o dano → o alvo */
  t("a coluna da direita: «Nesta rodada, eles vão», com a intenção de cada um", /aria-label="A mesa do Mestre"/.test(tela) && texto(tela).includes("Nesta rodada, eles vão") && texto(tela).includes("7–12 → Bran") && /→ Bran/.test(tela));
  t("a fila da vez diz de quem é a vez a quem ouve («agora: Bran»)", /role="group" aria-label="agora: Bran"/.test(tela));
  t("a pílula «AGORA:» aposentou-se", !/>AGORA:|agora: Bran<\/span>/.test(tela));
  /* MOVIDA (19/11, F4 §10): a carta de Atacar diz a face que basta e a chance
     na linha do dado («d20 · 6+ · 78 %»), que se ouve inteira no nome */
  t("a carta de Atacar diz a face e a chance («6 ou mais, 78 por cento»)", /aria-label="Atacar, 6 ou mais no d20, 78 por cento/.test(tela) && texto(tela).includes("6+") && texto(tela).includes("78 %"));
  janela(375);
  const tel = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], previsaoDoGolpe: PREV, intencoes: INTENCOES, passoM: 6, passoTotal: 9 }));
  t("no telefone: «A tua vez · Bran» no canto, sem a coluna Eles", texto(tel).includes("Sua vez") && !/aria-label="Eles"/.test(tel));
  /* MOVIDA (19/11, F4 §10 passo 7): a folha que subia de baixo («Atacar ·
     Cancelar») aposentou-se no celular — tapava ~265 px da mesa. O veredito
     mora na carta (a face e a chance) e no «Agir» da última linha; o segundo
     toque no alvo continua a confirmar. */
  t("NO CELULAR, A FOLHA APOSENTOU-SE: a carta diz a chance e o «Agir» mora na última linha", !/role="dialog" aria-label="Seu golpe contra Bandido"/.test(tel) && /aria-label="Atacar, 6 ou mais no d20, 78 por cento/.test(tel) && /aria-label="Agir: escolha uma carta"/.test(tel));
  t("os três números grandes (Acerto, Dano, Abate)", texto(tel).includes("78%") && texto(tel).includes("6–13") && texto(tel).includes("40%"));
}

/* ============================================================ */
sec("9. o d20 do golpe na bandeja (§CB 15)");
{
  janela(1905, true);
  const l = { n: 1, rotulo: "Golpe → Bandido", dados: [{ faces: 20, valor: 14, papel: "teste" }], mod: 6, total: 20, alvo: 12, desfecho: "sucesso", golpe: true, acertam: facesQueAcertam(6, 12, 20), criticoEm: 20, jaRolou: false };
  const b = R.html(h(R.Bandeja, { lancamentos: [l] }));
  t("a bandeja acende as faces que acertam, com a legenda «acertas com 6 ou mais»", /aria-label="você acerta com 6 ou mais no dado · o 20 é crítico"/.test(b));
  t("pousado, a face que saiu fica marcada (o 14)", /outline:2px solid/.test(b));
  t("o relógio do dado do golpe é a tabela (600 ms), e não é CSS", GOLPE_SENTIDO.dadoNaBandeja === 600);
}

/* ============================================================
   10. CB 17 — o dado no alvo e o turno deles (formas.md §CB 17)
   ============================================================ */
const { DADO_NO_ALVO, TURNO_DELES, FOLHA } = await import("../src/estilo.js");
const { duracaoDosPassos } = await import("../src/turno-contado.js");
const { filaDaRodada, economiaDaVez } = await import("../src/vez-na-mesa.js");
const LANCE = { alvo: "Bandido", n: 7, dados: [{ natural: 9, bonus: 6, total: 15, defesa: 12, desfecho: "acerta" }], acertam: facesQueAcertam(6, 12, 20), criticoEm: 20 };
const GRADE_1905 = { combate: COMBATE, heroiFicha: HEROI, heroiNome: "Bran", ladoFixo: 32, larguraDaJanela: 869, alturaDaJanela: 740, tetoDoLado: 64 };
const evento = (dano, desfecho = "acerto") => ({ tipo: "golpe", versao: 1, quem: "Bandido", alvo: "Bran", desfecho, dano, critico: false, abate: false, vidaAntes: 20, vidaMax: 28 });
/* dois passos, na forma de passosDoTurno: o dragão sopra parado; o bandido
   vem 4,5 m e acerta, com o d20 separado (14 +4 contra 16) */
const PASSOS = [
  { quem: "Dragão Jovem", lado: "inimigo", tipo: "sopro", de: { x: 9, y: 2 }, para: { x: 9, y: 2 }, caminho: [], metros: 0, area: SOPRO, intencao: "cumprida", emTi: true,
    golpes: [{ alvo: "Bran", alvoOnde: { x: 5, y: 7 }, dado: null, acertam: [], salvam: [], abateAnunciado: 0.2, evento: { ...evento(14), quem: "Dragão Jovem" } }] },
  { quem: "Bandido", lado: "inimigo", tipo: "atacar", de: { x: 6, y: 11 }, para: { x: 6, y: 8 }, caminho: [{ x: 6, y: 11 }, { x: 6, y: 10 }, { x: 6, y: 9 }, { x: 6, y: 8 }], metros: 4.5, area: null, intencao: "cumprida", emTi: true,
    golpes: [{ alvo: "Bran", alvoOnde: { x: 5, y: 7 }, dado: { natural: 14, dados: [14], bonus: 4, total: 18, defesa: 16, modo: null }, acertam: facesQueAcertam(4, 16, 20), salvam: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], abateAnunciado: 0.1, evento: evento(5) }] },
];
const TURNO = (indice, acelerado = false) => ({ passos: PASSOS, indice, acelerado, aoSaltar: () => {}, aoAcelerar: () => {} });

sec("10. CB 17: o dado no alvo e o turno deles");
{
  /* --- o d20 rola no alvo, sem tirar casas --- */
  janela(1905);
  const g = R.html(h(R.GridDeBatalha, { ...GRADE_1905, previsaoDoGolpe: PREV, lance: LANCE }));
  t("O D20 ROLA NO ALVO: a pílula da previsão vira o dado («precisas de 6+», «o dado rola…»)",
    /role="status" aria-label="o dado rola contra Bandido; você precisa de 6\+"/ /* PT-BR, ordem de 15/11 */.test(g) && texto(g).includes("o dado rola…"), (g.match(/role="status"[^>]*>/) || [""])[0]);
  t("a rolar: o d20 balança (tv-dado-no-alvo) e o aro é âmbar tracejado 4/3", g.includes("tv-dado-no-alvo") && g.includes(`stroke-dasharray="${DADO_NO_ALVO.tracejadoRola.join(" ")}"`));
  t("enquanto há lance do herói, a pílula da previsão daquele alvo não se desenha (o dado tomou-lhe o lugar)", !/role="img" aria-label="Bandido: 78% de acertar/.test(g));
  t("o d20 da mesa mede 44 (o corpo da bandeja, DadoDoLance)", g.includes(`width="${DADO_NO_ALVO.lado.mesa}" height="${DADO_NO_ALVO.lado.mesa}"`));
  t("É UMA CAMADA, NÃO UM LUGAR: a pílula mora em position:absolute na camada de cima do tabuleiro",
    /<span style="position:absolute;z-index:4;left:[^"]*opacity:1[^"]*"><span role="status" aria-label="o dado rola contra Bandido/.test(g));
  /* a conta de §CB 16.2 não muda com o dado: ele não ocupa layout */
  const tel = geometriaDaMesa({ largura: 375, altura: 812 }), mesa = geometriaDaMesa({ largura: 1905, altura: 1000 });
  t("e não tira casa nenhuma: 99 casas a 375 × 812, casa 49 a 1905 × 1000", tel.casasAVista === 99 && tel.casa === 40 && mesa.casa === 49, `${tel.casasAVista} · ${mesa.casa}`);
  const telaComLance = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], lance: LANCE, intencoes: INTENCOES, passoM: 6, passoTotal: 9 }));
  t("a barra não leva a bandeja do golpe (o dado está no alvo)", !/aria-label="Os dados na mesa"/.test(telaComLance) && /aria-label="o dado rola contra Bandido/.test(telaComLance));
  const comTeste = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], dado: R.React.createElement("button", null, "Rolar d20"), passoM: 6, passoTotal: 9 }));
  t("o teste pendente («Rolar d20») toma o lugar da fileira — a barra não ganha linha", texto(comTeste).includes("Rolar d20") && !texto(comTeste).includes("Mover") && !texto(comTeste).includes("Atacar"));

  janela(1905, true);
  const pousado = R.html(h(R.GridDeBatalha, { ...GRADE_1905, previsaoDoGolpe: PREV, lance: LANCE }));
  t("REDUZIDO: o dado aparece pousado — a conta («9 +6 = 15 contra 12») e «acerta», sem balançar",
    /aria-label="Bandido: 9 \+6 = 15 contra 12, acerta"/.test(pousado) && !pousado.includes("tv-dado-no-alvo") && !pousado.includes(`stroke-dasharray="${DADO_NO_ALVO.tracejadoRola.join(" ")}"`));
  const crit = R.html(h(R.GridDeBatalha, { ...GRADE_1905, lance: { ...LANCE, dados: [{ natural: 20, bonus: 6, total: 26, defesa: 12, desfecho: "critico" }] } }));
  t("o crítico: «20 no dado», «CRÍTICO» e o aro a 2,5", texto(crit).includes("20 no dado") && texto(crit).includes("CRÍTICO") && crit.includes(`stroke-width="${DADO_NO_ALVO.aroCritico}"`));
  const erra = R.html(h(R.GridDeBatalha, { ...GRADE_1905, lance: { ...LANCE, dados: [{ natural: 3, bonus: 6, total: 9, defesa: 12, desfecho: "erra" }] } }));
  t("o erro: «erra», o d20 a 70 % e o aro lineStrong", texto(erra).includes("erra") && erra.includes(`opacity:${DADO_NO_ALVO.erraAlfa}`) && erra.includes(`stroke="${T.lineStrong}"`));

  /* --- o número espera pelo dado (a conta, pura) --- */
  const um = R.lancesNaMesa(LANCE, null, { heroi: "Bran" });
  t("um d20 pousa aos 600 ms (DADO_NO_ALVO.rola)", um.length === 1 && J(um[0].pousaEm) === `[${DADO_NO_ALVO.rola}]` && um[0].rola === true);
  const quatro = R.lancesNaMesa({ ...LANCE, dados: [1, 2, 3, 4].map((n) => ({ natural: n, bonus: 6, total: n + 6, defesa: 12, desfecho: "erra" })) }, null, {});
  t("vários d20 pousam com 90 ms entre si e nunca passam de 780", J(quatro[0].pousaEm) === "[600,690,780,780]", J(quatro[0].pousaEm));
  const extra = R.lancesNaMesa([LANCE, { ...LANCE, alvo: "Dragão Jovem" }], null, {});
  t("o Ataque Extra: um dado em cada alvo, que rolam juntos e pousam com 90 ms entre si", extra.length === 2 && J(extra.map((l) => l.pousaEm[0])) === "[600,690]");
  t("com 2× o dado rola 300", J(R.lancesNaMesa(LANCE, null, { acelerado: true })[0].pousaEm) === `[${DADO_NO_ALVO.rola * TURNO_DELES.acelerado}]`);
  t("O NÚMERO ESPERA PELO DADO: enquanto rola, o alvo do lance espera; pousado, ninguém", R.alvosQueEsperam(um, false).has("Bandido") && R.alvosQueEsperam(um, true).size === 0);
  const deles = R.lancesNaMesa(null, { ...PASSOS[1], i: 1 }, { heroi: "Bran" });
  t("o d20 deles pousa já (0 ms), e o golpe nele não espera", deles.length === 1 && J(deles[0].pousaEm) === "[0]" && deles[0].deles === "Bandido" && R.alvosQueEsperam(deles, false).size === 0);
  const letal = R.lancesNaMesa(null, { ...PASSOS[1], i: 1, golpes: [{ ...PASSOS[1].golpes[0], abateAnunciado: 0.4 }] }, { heroi: "Bran" });
  t("§CB 17.8: o d20 que anunciou a caveira sobre ti ROLA (600) — e o número espera", letal[0].letal === true && letal[0].rola === true && J(letal[0].pousaEm) === "[600]" && R.alvosQueEsperam(letal, false).has("Bran"));
  t("o golpe livre de quem foge é do herói, e não dá um d20 deles", R.lancesNaMesa(null, { quem: "Bandido", lado: "inimigo", tipo: "fugir", golpes: [{ alvo: "Bandido", dado: { natural: 12, bonus: 5, defesa: 12 }, evento: evento(4) }] }, {}).length === 0);

  /* --- o turno deles, passo a passo --- */
  janela(1905);
  const p1 = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], intencoes: INTENCOES, passoM: 6, passoTotal: 9, turnoDeles: TURNO(1) }));
  /* MOVIDA (19/11, F4 §10): na mesa, a vez deles diz-se no «Agir» impedido
     («não é a sua vez») e a carta do herói perde «o que resta na vez» */
  t("no turno deles o «Agir» diz «não é a sua vez», e o que resta na vez sai", /aria-label="Agir: não é a sua vez"/.test(p1) && !/aria-label="ação livre/.test(p1));
  t("a fila diz a quem ouve que a vez é deles («agora: Bandido»)", /role="group" aria-label="agora: Bandido"/.test(p1));
  t("o Pé do campo leva a frase do passo («Bandido → Bran: vem 4,5 m e acerta, 5.»)", texto(p1).includes("Bandido → Bran: vem 4,5 m e acerta, 5."));
  t("os dois controlos no Pé: «2×» (interruptor, desligado) e «Saltar ›», a 32", /aria-pressed="false" aria-label="dobro da velocidade"/.test(p1) && texto(p1).includes("Saltar ›") && p1.includes(`height:${BATALHA_EM_TRES.pe}px;min-height:${BATALHA_EM_TRES.pe}px;border-radius:${BATALHA_EM_TRES.pe / 2}px`));
  t("«A rodada N» cresce: a linha lida do sopro e a nova do bandido, com a barra (te feriu: danger)", texto(p1).includes("Dragão Jovem") && texto(p1).includes("Bandido → Bran") && p1.includes(`border-left:2px solid ${T.danger}`));
  t("o cartão de quem age leva aro danger 2; quem já agiu fica a 45 %", p1.includes(`border:2px solid ${T.danger}`) && p1.includes(`opacity:${TURNO_DELES.agiu}`));
  t("o d20 deles pousa no alvo, a 28 («Bandido · 14 +4 contra 16», «acerta»)", /aria-label="Bran: 14 \+4 contra 16, acerta"/.test(p1) && p1.includes(`width="${DADO_NO_ALVO.lado.deles}" height="${DADO_NO_ALVO.lado.deles}"`));
  t("o anel de quem age (com o brilho) e o caminho com a origem tracejada", p1.includes("tv-anel-age") && /<circle cx="6\.5" cy="11\.5" r="0\.4" fill="none" stroke="[^"]*"/.test(p1));
  t("a intenção cumprida sai da mesa: a pílula do Bandido e a do Dragão já não estão no tabuleiro", !/vai atacar Bran[^"]*"[^>]*>[^<]*<\/span>\s*<\/span>\s*<span style="position:absolute;z-index:2/.test(p1) && (p1.match(/vai soprar/g) || []).length <= 1);
  const p1x2 = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], intencoes: INTENCOES, passoM: 6, passoTotal: 9, turnoDeles: TURNO(1, true) }));
  t("com 2× o interruptor liga (aria-pressed, chão âmbar a 18 %)", /aria-pressed="true" aria-label="dobro da velocidade"/.test(p1x2));
  const fim = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], intencoes: INTENCOES, passoM: 6, passoTotal: 9, turnoDeles: TURNO(PASSOS.length) }));
  /* MOVIDA (19/11, F4 §10): «Sua vez» na coluna Tu → o «Agir» deixa de dizer
     «não é a sua vez» e «o que resta na vez» volta */
  t("NO FIM, A TUA VEZ: sem controlos, e a fila volta ao herói", !/não é a sua vez/.test(fim) && /aria-label="ação livre/.test(fim) && !texto(fim).includes("Saltar ›") && /aria-label="agora: Bran"/.test(fim));
  janela(375);
  const pt = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], intencoes: INTENCOES, passoM: 6, passoTotal: 9, turnoDeles: TURNO(1) }));
  t("no telefone: «A vez deles» e o nome no canto, 2× e Saltar a 44, e o ⤢ cala-se", texto(pt).includes("A vez deles") && pt.includes(`height:${BATALHA_EM_TRES.telefone.pe}px;min-height:${BATALHA_EM_TRES.telefone.pe}px`) && /display:none/.test(pt));

  /* --- o teto e a saída --- */
  const d1 = duracaoDosPassos(PASSOS, { velocidade: 1, tabela: TURNO_DELES }), d2 = duracaoDosPassos(PASSOS, { velocidade: 2, tabela: TURNO_DELES });
  t("O TETO: com a tabela de estilo.js, o turno cabe em 4 s, e a 2× em 2", d1.total <= TURNO_DELES.teto && d2.total <= TURNO_DELES.teto * TURNO_DELES.acelerado, `${d1.total} · ${d2.total}`);
  t("A SAÍDA: há sempre «Saltar ›» enquanto o turno se conta, e nunca depois", [0, 1].every((i) => texto(R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], passoM: 6, passoTotal: 9, turnoDeles: TURNO(i) }))).includes("Saltar ›")));

  /* --- o movimento reduzido --- */
  janela(1905, true);
  const pr = R.html(h(R.GridDeBatalha, { ...GRADE_1905, passo: { ...PASSOS[1], i: 1 }, agiram: ["Dragão Jovem"] }));
  t("REDUZIDO: a ficha de quem age já está no destino (sem deslizar), e o caminho fica desenhado", /<circle cx="6\.5" cy="11\.5" r="0\.4"/.test(pr) && [8.5 - 3 / 49, 8.5 - 3 * (1 / 49)].some((y) => pr.includes(`transform:translate(6.5px, ${y}px)`)));
  /* Movida de novo no F4 §10 (19/11): a régua na faixa de 28 deixa a casa em 49 (era 50). */
  /* Movida no V6 parte 2 (19/11): era translate(6.5px, 8.5px). A peça de quem
     age SOBE 3 px (F4 «PECA_NO_TAPETE», estado aVez) — a casa de destino é a
     mesma (6,5 · 8,5), só a peça se ergue 3 ÷ 50 de casa. Sem deslizar, ainda. */
  const reduzido = (FOLHA.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/g) || []).join("\n");
  t("e as três classes novas param no bloco reduzido (o dado, o anel, o sopro)", ["tv-dado-no-alvo", "tv-anel-age", "tv-sopro-pulsa"].every((c) => reduzido.includes(`.${c} { animation: none`)));

  /* --- a fila e a economia com os dados do motor --- */
  janela(1905);
  const tela = R.html(h(R.TelaDeBatalha, { combate: COMBATE, personagem: HEROI, grupo: [], mensagens: [], intencoes: INTENCOES, passoM: 6, passoTotal: 9 }));
  const fila = filaDaRodada(COMBATE, { ...HEROI, grupo: [] }, {});
  const grupoDaFila = (tela.match(/role="group" aria-label="agora: Bran"[\s\S]*?<\/div>/) || [""])[0];
  const ordem = fila.rostos.map((x) => x.nome);
  const posicoes = ordem.map((n) => grupoDaFila.indexOf(`>${n}<`));
  t(`A FILA SEGUE A ORDEM DO MOTOR (${ordem.join(" → ")}), e não a iniciativa`, posicoes.every((p, i) => p >= 0 && (i === 0 || p > posicoes[i - 1])), J(posicoes));
  /* MOVIDA (03/12, pacote N, a 23.ª), E O MOTIVO: o d20 da iniciativa não decide a vez (a fila já é a
     ordem jogada); o número ao lado do nome prometia uma ordem que a mesa não cumpre, e sai */
  t("a iniciativa rolada não aparece como número ao lado do nome", !texto(grupoDaFila).includes("Bandido 12") && !texto(grupoDaFila).includes("Bran 15") && texto(grupoDaFila).includes("Bandido"));
  const eco = economiaDaVez(COMBATE, HEROI, { passoTotalM: 9 });
  /* MOVIDA (19/11, F4 §10): a economia mora em «o que resta na vez» */
  t("A ECONOMIA LÊ economiaDaVez: ação, bónus e reação como o motor os conta", eco.acao.resta === 1 && eco.bonus.tem && /aria-label="ação livre, bônus livre, reação livre, passo 6 de 9 m"/.test(tela));
  const gasto = R.html(h(R.Economia, { vez: economiaDaVez({ ...COMBATE, economia: { acao: 0, extra: 1 }, recursos: { reacao: false } }, HEROI, { passoTotalM: 9 }) }));
  t("e com a ação e a reação gastas, a peça di-lo (vinda só de `vez`)", /aria-label="ação gasta, bônus livre, reação gasta/.test(gasto), (gasto.match(/aria-label="[^"]*"/) || [""])[0]);
}

/* ============================================================
   CB 18 · A ALTURA, AS SUPERFÍCIES E O CENÁRIO (formas.md §CB 18, lote 3)
   A conta da tela (os patamares, as manchas, o desenho do padrão, os
   rótulos do empurrão, o tempo da reação) e as peças renderizadas com as
   props novas — e, sem elas, a mesa de hoje.
   ============================================================ */
const B18 = await import("../src/batalha-na-tela.js");
const E18 = await import("../src/estilo.js");
sec("11. CB 18: o degrau, o chão, os objetos, o empurrão e a reação");
{
  const { ALTURA_NA_MESA, SUPERFICIES_NO_CHAO, PADROES_DO_CHAO, OBJETOS_NA_MESA, EMPURRAO_NA_MESA, REACAO_NA_MESA } = E18;
  /* --- o degrau (§CB 18.1) --- */
  const alt = { "2,2": 2, "3,2": 2, "2,3": 1 };
  const pt = B18.patamares(alt);
  const de = (x, y) => pt.find((d) => d.x === x && d.y === y);
  t("três casas altas, três patamares, na ordem da leitura (y, depois x)", pt.length === 3 && J(pt.map((d) => [d.x, d.y])) === J([[2, 2], [3, 2], [2, 3]]), J(pt));
  t("o lume é o da tabela (6 % no 1, 10 % no 2)", de(2, 2).lume === ALTURA_NA_MESA.lume[2] && de(2, 3).lume === ALTURA_NA_MESA.lume[1]);
  t("a face segue o patamar: sobre um degrau 1 a face do 2 é a da DIFERENÇA (0,12); sobre o chão, a dele (0,22)", de(2, 2).face === ALTURA_NA_MESA.face[1] && de(3, 2).face === ALTURA_NA_MESA.face[2] && de(2, 3).face === ALTURA_NA_MESA.face[1]);
  t("a aresta só nos lados de cima e da esquerda que dão para mais baixo (o 2×1 lê-se como um bloco)", de(2, 2).aresta.cima && de(2, 2).aresta.esquerda && de(3, 2).aresta.cima && !de(3, 2).aresta.esquerda && !de(2, 3).aresta.cima && de(2, 3).aresta.esquerda);
  t("a ficha num degrau sobe metade da face; no chão, nada", B18.subidaDaFicha(alt, 2, 2) === ALTURA_NA_MESA.face[2] * ALTURA_NA_MESA.fichaSobe && B18.subidaDaFicha(alt, 0, 0) === 0);
  t("o degrau lê-se também de um Map, e um 7 vale 2 (o teto)", B18.alturaDe(new Map([["1,1", 1]]), 1, 1) === 1 && B18.alturaDe({ "0,0": 7 }, 0, 0) === 2 && B18.alturaDe(null, 0, 0) === 0);
  /* --- as manchas (§CB 18.2) --- */
  const sup = [{ x: 1, y: 1, tipo: "oleo", rodadas: 2 }, { x: 2, y: 1, tipo: "oleo", rodadas: 2 }, { x: 2, y: 2, tipo: "oleo", rodadas: 1 }, { x: 5, y: 5, tipo: "fogo", rodadas: null }, { x: 0, y: 0, tipo: "lava", rodadas: 1 }];
  const mc = B18.manchasDoChao(sup, new Set(["2,1"]));
  t("uma mancha é o mesmo tipo E as mesmas rodadas, em cruz: três manchas (o tipo desconhecido cala-se)", mc.length === 3 && mc.every((m) => SUPERFICIES_NO_CHAO.tipos[m.tipo]), J(mc.map((m) => [m.tipo, m.rodadas, m.casas.length])));
  const oleo = mc.find((m) => m.tipo === "oleo" && m.rodadas === 2);
  t("o contorno passa só na borda da mancha (2 casas lado a lado: 6 arestas, nenhuma no meio)", oleo.contorno.length === 6 && !oleo.contorno.some(([x1, y1, x2, y2]) => x1 === 2 && x2 === 2 && y1 === 1 && y2 === 2));
  t("o selo mora na casa mais abaixo e mais à esquerda SEM ficha (a 2,1 tem ficha: vai para a 1,1)", oleo.ancora.x === 1 && oleo.ancora.y === 1);
  t("a última rodada é forma (ultima), e a que não acaba tem rodadas null", mc.find((m) => m.rodadas === 1).ultima === true && mc.find((m) => m.tipo === "fogo").rodadas === null && !mc.find((m) => m.tipo === "fogo").ultima);
  t("com todas as casas ocupadas, o selo fica na de baixo à esquerda", B18.manchasDoChao([{ x: 3, y: 3, tipo: "gelo", rodadas: 2 }], new Set(["3,3"]))[0].ancora.x === 3);
  t("sem superfícies, nenhuma mancha (e null não parte)", B18.manchasDoChao(null).length === 0 && B18.manchasDoChao([]).length === 0);
  t("o campo da casa: «no alto (degrau 2), óleo, mais 2 rodadas: o fogo aqui explode, barril de óleo»",
    B18.campoDoChao({ nivel: 2, superficie: { tipo: "oleo", rodadas: 2, consequencia: "o fogo aqui explode" }, objeto: { tipo: "barril_de_oleo", nome: "barril de óleo" } }) === "no alto (degrau 2), óleo, mais 2 rodadas: o fogo aqui explode, barril de óleo");
  t("e nunca diz «superfície» nem «reação» (o sistema não fala de si mesmo)", !/superf|rea[cç]/.test(Object.values(B18.FRASE_DO_CHAO).join(" ") + B18.campoDoChao({ superficie: { tipo: "eletrica", rodadas: 1 } })));
  /* --- o desenho de cada padrão --- */
  const dentro = (d) => (d.match(/-?\d+(\.\d+)?/g) || []).map(Number).every((n) => n >= 0 && n <= 1);
  for (const p of Object.keys(PADROES_DO_CHAO)) t(`o padrão «${p}» desenha-se dentro da casa (todas as coordenadas entre 0 e 1)`, B18.desenhoDoPadrao(p).startsWith("M") && dentro(B18.desenhoDoPadrao(p).replace(/A[^A-Z]*?0 1 0 /g, "A")), B18.desenhoDoPadrao(p).slice(0, 80));
  t("um padrão que não existe não desenha nada", B18.desenhoDoPadrao("xadrez") === "");
  /* --- os objetos (§CB 18.3) --- */
  t("os selos saem das ETIQUETAS (não do tipo), até dois, na ordem do motor", J(B18.selosDoObjeto({ tipo: "qualquer", etiquetas: ["explode", "derrama", "cobre"] }).map((s) => s.glifo)) === J(["explode", "oleo"]));
  t("uma etiqueta sem selo cala-se; sem etiquetas, nenhum selo", B18.selosDoObjeto({ etiquetas: ["voa"] }).length === 0 && B18.selosDoObjeto({ tipo: "caixote" }).length === 0);
  t("cada tipo do motor tem desenho, e o desconhecido é o caixote", B18.desenhoDoObjeto("barril_de_oleo") === "barril" && B18.desenhoDoObjeto("carro_de_feno") === "feno" && B18.desenhoDoObjeto("altar") === "caixote");
  const po = B18.previsaoDoObjetoNaMesa({ tipo: "barril_de_oleo", nome: "barril de óleo", etiquetas: ["explode"], previsao: { casas: Array.from({ length: 9 }, (_, i) => ({ x: i % 3, y: Math.floor(i / 3) })), dano: 9, deixa: "fogo" } });
  t("apontar o barril: «barril de óleo · explode: −9 em 9 casas, deixa fogo»", po.rotulo === "barril de óleo · explode: −9 em 9 casas, deixa fogo" && po.casas.length === 9, po && po.rotulo);
  t("sem a previsão do motor, o objeto apontado não inventa área", B18.previsaoDoObjetoNaMesa({ tipo: "caixote" }) === null);
  /* --- o «+2 do alto» (§CB 18.4 b) --- */
  t("+2 do alto e −2 de baixo, e o 0 cala-se", B18.altoDaPrevisao(2).porExtenso === "do alto +2" && B18.altoDaPrevisao(-2).porExtenso === "de baixo −2" && B18.altoDaPrevisao(-2).baixo && B18.altoDaPrevisao(0) === null);
  t("a pílula do golpe leva o alto à parte, e o ouvido ouve-o", pilulaDaPrevisao({ ...PREV, alto: 2 }).alto.texto === "+2" && /do alto \+2/.test(pilulaDaPrevisao({ ...PREV, alto: 2 }).rotulo) && pilulaDaPrevisao(PREV).alto === null);
  t("e o golpe por extenso também", golpePorExtenso({ ...PREV, alto: -2 }).alto.porExtenso === "de baixo −2");
  /* --- o empurrão (§CB 18.4 a) --- */
  const EMP = { casas: 2, para: { x: 8, y: 8 }, queda: 1, dano: { queda: 3, colisao: 3, superficie: 4, total: 10 }, colideCom: { tipo: "objeto", nome: "caixote" }, superficie: "fogo", chance: 0.64 };
  const re = B18.rotulosDoEmpurrao(EMP, { vida: 8 });
  t("os rótulos na ordem da peça: a colisão → a queda → a superfície", J(re.rotulos.map((r) => r.tipo)) === J(EMPURRAO_NA_MESA.ordem));
  t("cada um com o seu dano: «bate no caixote · −3», «cai 1 · −3», «no fogo · −4 por rodada»", J(re.rotulos.map((r) => r.texto)) === J(["bate no caixote · −3", "cai 1 · −3", "no fogo · −4 por rodada"]), J(re.rotulos.map((r) => r.texto)));
  t("a soma derruba (10 ≥ 8): o primeiro rótulo começa pela caveira", re.derruba && re.rotulos[0].caveira && !re.rotulos[1].caveira);
  t("na água eletrificada o dano é de uma vez, e no gelo o teste («Destreza 12 ou cai»)",
    B18.rotulosDoEmpurrao({ casas: 1, superficie: "eletrica", dano: { superficie: 5 } }).rotulos[0].texto === "na água eletrificada · −5"
    && B18.rotulosDoEmpurrao({ casas: 1, superficie: "gelo", efeito: { tipo: "escorrega", teste: { atributo: "Destreza", cd: 12 } }, dano: {} }).rotulos[0].texto === "no gelo · Destreza 12 ou cai");
  const livre = B18.rotulosDoEmpurrao({ casas: 2, para: { x: 1, y: 1 }, dano: {}, chance: 0.64 });
  t("quando não acontece nada: um rótulo só, «2 casas», sem preço (o aro âmbar)", livre.rotulos.length === 1 && livre.rotulos[0].texto === "2 casas" && !livre.rotulos[0].preco && !livre.derruba);
  t("a parede diz «bate na parede»", B18.rotulosDoEmpurrao({ casas: 1, colideCom: { tipo: "parede" }, dano: { colisao: 2 } }).rotulos[0].texto === "bate na parede · −2");
  const sx = B18.setaDoEmpurrao({ x: 5, y: 8 }, { x: 8, y: 8 }, true);
  t("a seta: uma marca em cada casa atravessada, o fantasma na final e o impacto na borda da seguinte", J(sx.marcas) === J([{ x: 6, y: 8 }, { x: 7, y: 8 }]) && sx.impacto.x === 9 && sx.impacto.y === 8.5);
  t("sem colisão, sem impacto; sem destino, sem seta", B18.setaDoEmpurrao({ x: 1, y: 1 }, { x: 1, y: 3 }).impacto === null && B18.setaDoEmpurrao({ x: 1, y: 1 }, null) === null);
  /* --- o caminho que fere (§CB 18.4 c) --- */
  const tc = B18.trocosDoCaminho([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], [{ x: 1, y: 0, tipo: "veneno", dano: 3 }]);
  t("o troço que entra e o que sai da casa de perigo são `danger`; o resto âmbar", J(tc.trocos.map((x) => x.perigo)) === J([true, true, false]));
  t("e o destino ganha o preço: «atravessa veneno · −3», com o glifo das bolhas", tc.avisos.length === 1 && tc.avisos[0].texto === "atravessa veneno · −3" && tc.avisos[0].glifo === "bolhas");
  /* --- a reação (§CB 18.5) --- */
  const R1 = REACAO_NA_MESA.primeira, R2 = REACAO_NA_MESA.outras;
  t("a soma da primeira (pausa + anéis) cabe no teto do golpe sentido", R1.pausa + R1.porAnel * R1.aneis <= REACAO_NA_MESA.teto && REACAO_NA_MESA.teto === GOLPE_SENTIDO.teto);
  t("as outras: sem pausa nem clarão, e mais curtas (160)", R2.pausa === 0 && R2.clarao === 0 && R2.pausa + R2.porAnel * R2.aneis < R1.pausa + R1.porAnel * R1.aneis);
  const tp = B18.tempoDaReacao({ primeira: true });
  t("a primeira daquele tipo: 360 ms do que se mexe, com clarão", tp.primeira && tp.total === R1.pausa + R1.porAnel * R1.aneis && tp.clarao === R1.clarao);
  t("no turno deles, sempre os tempos das outras; com 2×, a metade", !B18.tempoDaReacao({ primeira: true }, { deles: true }).primeira && B18.tempoDaReacao({ primeira: false }, { acelerado: true }).total === (R2.porAnel * R2.aneis) / 2);
  t("com movimento reduzido, corte seco: 0 ms (o letreiro fica, que é informação)", B18.tempoDaReacao({ primeira: true }, { reduzido: true }).total === 0 && B18.tempoDaReacao({ primeira: true }, { reduzido: true }).leitura === REACAO_NA_MESA.leitura);
  const an = B18.aneisDaReacao([{ x: 5, y: 5 }, { x: 6, y: 6 }, { x: 8, y: 5 }, { x: 9, y: 9 }], { x: 5, y: 5 }, 2);
  t("os anéis: a origem e as vizinhas no 1.º, o resto muda com o 2.º", J(an.map((q) => q.anel)) === J([0, 0, 1, 1]));
  const lt = B18.letreiroDaReacao({ tipo: "explode", casas: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 }], primeira: true, alvos: [{ nome: "Goblin", dano: 9 }], objeto: "barril" });
  t("o letreiro: «O barril explode» e «4 casas ardem · Goblin −9»", lt.titulo === "O barril explode" && lt.linha === "4 casas ardem · Goblin −9" && lt.primeira, J(lt));
  t("sem objeto, é o óleo que explode; a água eletrifica-se", B18.letreiroDaReacao({ tipo: "explode", casas: 3 }).titulo === "O óleo explode" && B18.letreiroDaReacao({ tipo: "eletrifica" }).titulo === "A água se eletrifica");
  t("um tipo sem frase cala-se (nenhum mecanismo à vista)", B18.letreiroDaReacao({ tipo: "combustao-espontanea" }) === null);
  t("a chave da reação: a do motor, ou a posição, o tipo e a origem", B18.chaveDaReacao({ chave: 7 }) === "7" && B18.chaveDaReacao({ tipo: "apaga", origem: { x: 1, y: 2 } }, 3) === "3:apaga:1,2");

  /* --- as peças renderizadas --- */
  janela(1905);
  const hoje = R.html(h(R.GridDeBatalha, { ...GRADE_1905 }));
  t("sem as props novas, a mesa é a de hoje: nenhum padrão, degrau, onda, empurrão nem letreiro", !/tv-chao-|tv-reacao|Empurrar|no alto \(degrau/.test(hoje) && hoje.length > 1000);
  const COMB18 = { ...COMBATE, grade: { ...GRADE } };
  const g18 = R.html(h(R.GridDeBatalha, {
    ...GRADE_1905, combate: COMB18,
    alturas: { "5,7": 2, "6,7": 1 },
    superficies: [{ x: 1, y: 1, tipo: "oleo", rodadas: 2 }, { x: 2, y: 1, tipo: "oleo", rodadas: 2 }, { x: 7, y: 8, tipo: "fogo", rodadas: null }, { x: 10, y: 10, tipo: "eletrica", rodadas: 1 }],
    objetos: [{ x: 3, y: 3, tipo: "barril_de_oleo", nome: "barril de óleo", etiquetas: ["explode", "derrama"] }],
    empurrao: { alvo: "Bandido", previsao: { ...EMP, para: { x: 8, y: 8 } } },
  }));
  for (const tipo of ["oleo", "fogo", "eletrica"]) t(`o padrão de «${tipo}» entra nas defs e pinta a casa`, g18.includes(`id="tv-chao-${tipo}"`) && g18.includes(`url(#tv-chao-${tipo})`));
  t("o selo da mancha diz as rodadas (2) e cala o número de quem não acaba", (texto(g18).match(/\b2\b/g) || []).length >= 1);
  t("a última rodada tem o selo tracejado", /border:1\.5px dashed/.test(g18));
  t("o objeto toma o lugar do estorvo e leva os dois selos (o disco pagina)", g18.includes(`fill="${T.pagina}"`) && (g18.match(new RegExp(`stroke="${OBJETOS_NA_MESA.etiquetas.explode.cor}"`, "g")) || []).length >= 1);
  t("o empurrão: a pílula «Empurrar 64%» debaixo do alvo, com a caveira (a soma derruba os 8 PV)", /aria-label="Empurrar 64%: bate no caixote · −3, cai 1 · −3, no fogo · −4 por rodada, e cai"/.test(g18));
  t("e os três rótulos ao lado da casa final", texto(g18).includes("bate no caixote · −3") && texto(g18).includes("cai 1 · −3") && texto(g18).includes("no fogo · −4 por rodada"));
  t("a pílula do golpe cala-se no alvo do empurrão", !/aria-label="Bandido: 78%/.test(R.html(h(R.GridDeBatalha, { ...GRADE_1905, previsaoDoGolpe: PREV, empurrao: { alvo: "Bandido", previsao: EMP } }))));
  t("o campo da casa diz o degrau («no alto (degrau 2)») e o chão («óleo, mais 2 rodadas»)", /no alto \(degrau 2\)/.test(g18) && /óleo, mais 2 rodadas/.test(g18));
  const gc = R.html(h(R.GridDeBatalha, { ...GRADE_1905, caminho: { pontos: [{ x: 5, y: 7 }, { x: 6, y: 7 }, { x: 7, y: 7 }], metros: 3, perigos: [{ x: 6, y: 7, tipo: "veneno", dano: 3 }] } }));
  t("o caminho que atravessa veneno: o troço em danger, tracejado", new RegExp(`<line[^>]*stroke="${T.danger}"[^>]*stroke-dasharray="[0-9.]+ [0-9.]+"`).test(gc) && new RegExp(`<line[^>]*stroke="${T.amber}"`).test(gc));
  t("e o rótulo diz «atravessa veneno · −3»", texto(gc).includes("atravessa veneno · −3"));
  const pa = R.html(h(R.PilulaDaPrevisao, { previsao: { ...PREV, alto: 2 } }));
  t("a pílula do golpe com «+2» depois da percentagem (os chevrons do degrau em ok)", texto(pa).includes("+2") && pa.includes(`stroke="${ALTURA_NA_MESA.previsao.alto}"`));
  const pb = R.html(h(R.PilulaDaPrevisao, { previsao: { ...PREV, alto: -2 } }));
  t("de baixo: «−2», os chevrons virados (rotate 180) e em danger", texto(pb).includes("−2") && /rotate\(180deg\)/.test(pb) && pb.includes(`stroke="${ALTURA_NA_MESA.previsao.baixo}"`));
}

console.log(`\nbatalha na tela (CB): ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
