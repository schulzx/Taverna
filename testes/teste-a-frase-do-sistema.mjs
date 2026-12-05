/* A FRASE DO SISTEMA (01/12/2026, a 20.ª sessão jogada)

   Ao escolher «Devolver o livro a Bjorn…» na encruzilhada final, a quest
   fechou certo e, no mesmo turno, a frase da carta foi relida como troca
   («🤝 Bjorn… não está aqui»; ao Narrador, «não houve com quem trocar»).
   A classe: toda frase que o sistema escreve para o jogador chega à
   resolução como a intenção que o sistema ofereceu, e o ouvido não a relê.

     §1 a ficha: o tipo vem da tabela, a frase reescrita deixa de ser a ficha;
     §2 o que a ficha fecha: a escolha decidida fecha a leitura; nenhuma vira troca;
     §3 a pauta da escolha: o ganho e o custo da carta escolhida, como fato
        do turno (pelo canal de um turno, nunca bloco estático);
     §4 a fiação no App, ponto a ponto (o inventário):
        · a carta da encruzilhada (confirmarAEscolha)   — coberta aqui (leitura fechada + fato);
        · a porta da abertura (S5)                     — coberta aqui (sem troca);
        · o rumo da busca, «Ir até…» (S7c)             — coberta aqui (sem troca);
        · o lugar tocado na planta («Vou a …»)          — coberta aqui (sem troca);
        · a oferta do quadro (a jogada oferecida)       — já coberta pelo lote Q;
        · o cartão da porta única (o preço confirmado)   — já coberto (a releitura com a chave).
   As frases daqui NÃO são as da sessão. */
import fs from "node:fs";
import { A_FRASE_DO_SISTEMA, aFichaDoSistema, aFichaNaVez, oQueAFichaFecha, aPautaDaEscolha } from "../src/a-frase-do-sistema.js";
import { PAUTA_DE_UM_TURNO } from "../src/motor/pauta-do-turno.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

sec("§1 a ficha");
{
  const f = aFichaDoSistema("encruzilhada", "Entregar a coroa à abadessa Ermelinda, em segredo");
  t("a ficha leva o tipo e a frase", f && f.tipo === "encruzilhada" && f.frase === "Entregar a coroa à abadessa Ermelinda, em segredo");
  t("tipo fora da tabela, ou frase vazia: nada", aFichaDoSistema("qualquer", "x") === null && aFichaDoSistema("rumo", "  ") === null && aFichaDoSistema(null, null) === null);
  t("na vez: a mesma frase (caixa, acento e pontuação não contam)", aFichaNaVez(f, "entregar a coroa a abadessa ermelinda em segredo!"));
  t("reescrita, a frase é do jogador e a ficha cai", !aFichaNaVez(f, "Entregar a coroa ao prior, em segredo") && !aFichaNaVez(null, "x"));
  t("a ficha é imutável", Object.isFrozen(f));
}

sec("§2 o que a ficha fecha");
{
  const enc = oQueAFichaFecha(aFichaDoSistema("encruzilhada", "Queimar o mapa"));
  t("a escolha da encruzilhada: leitura fechada e sem troca", enc.leitura === true && enc.troca === true);
  for (const tipo of ["abertura", "rumo", "planta"]) {
    const o = oQueAFichaFecha(aFichaDoSistema(tipo, "Vou ao Moinho Velho."));
    t(`${tipo}: anda pelo caminho do campo (a leitura fica), e nunca vira troca`, o.leitura === false && o.troca === true);
  }
  t("sem ficha: nada fecha", J(oQueAFichaFecha(null)) === J({ leitura: false, troca: false }));
  t("todo tipo da tabela diz os dois lados", Object.values(A_FRASE_DO_SISTEMA.tipos).every((x) => typeof x.fechaLeitura === "boolean" && typeof x.semTroca === "boolean"));
}

sec("§3 a pauta da escolha");
{
  const p = aPautaDaEscolha({ id: "abadessa", texto: "Entregar a coroa à abadessa Ermelinda.", ganha: "o mosteiro te deve um favor", custa: "o barão vai saber quem a levou" });
  t("o fato diz a carta, o que dá e o que custa", p && p.fato.length === 1 && /Entregar a coroa à abadessa Ermelinda/.test(p.fato[0]) && /mosteiro te deve um favor/.test(p.fato[0]) && /barão vai saber/.test(p.fato[0]), J(p));
  t("e o veto de decidir de novo vai em naoPode", p.naoPode.includes(A_FRASE_DO_SISTEMA.naoPode));
  t("as seções são do canal de um turno (nunca bloco estático)", Object.keys(p).every((k) => PAUTA_DE_UM_TURNO.secoes.includes(k)));
  t("sem o que dá nem o que custa, só a carta", J(aPautaDaEscolha({ texto: "Deixar ir" }).fato) === J(["escolhi «Deixar ir» — já está decidido e feito pelo sistema"]));
  t("lixo: nada", aPautaDaEscolha(null) === null && aPautaDaEscolha({}) === null);
  t("a linha não fala de dado, de troca nem de sistema por nome de mecanismo", !/\b(dado|per[ií]cia|troca|ouvido)\b/i.test(Object.values(A_FRASE_DO_SISTEMA.fato).join(" ")));
}

sec("§4 a fiação no App (o inventário)");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const trecho = (ini, n) => { const i = app.indexOf(ini); return i < 0 ? "" : app.slice(i, i + n); };
  const conf = trecho("const confirmarAEscolha = (opcaoId) => {", 2600);
  /* 03/12 (Pacote K do lote da 21.ª), e o motivo: a carta cujo ganho é informação leva a verdade (o nome, o
     sítio, «aqui mesmo») — a pauta é a de aPautaDaEscolhaComAVerdade, e a antiga fica de recuo. A intenção é a
     mesma: a frase parte com a ficha e a pauta da carta escolhida */
  t("a encruzilhada: a frase parte com a ficha e a pauta da carta escolhida", /fraseDoSistemaRef\.current = aFichaDoSistema\("encruzilhada", frase, \{ pauta: pautaK \|\| aPautaDaEscolha\(op\) \}\);[\s\S]{0,200}partirOTurno\(frase\)/.test(conf));
  t("a porta da abertura (S5) parte com a ficha", /fraseDoSistemaRef\.current = aFichaDoSistema\("abertura", p\.frase\);[\s\S]{0,140}if \(proporAFrase\(p\.frase\)\) return;/.test(app));
  t("o rumo da busca (S7c) parte com a ficha", /fraseDoSistemaRef\.current = aFichaDoSistema\("rumo", rumo\.frase\);[\s\S]{0,140}if \(proporAFrase\(rumo\.frase\)\) return;/.test(app));
  t("o lugar tocado na planta parte com a ficha", /fraseDoSistemaRef\.current = aFichaDoSistema\("planta", fP\);[\s\S]{0,140}partirOTurno\(fP\);/.test(app));
  const ag = trecho("const agirInterno = (texto) => {", 40000);
  const iFicha = ag.indexOf("fichaDoTurnoRef.current = fS && aFichaNaVez(fS, acao) ? fS : null;");
  const iGesto = ag.indexOf("aCartaDoGestoAgora(acao, pagoNaProposta)");
  const iFechada = ag.indexOf("calou(\"a frase do sistema · a leitura fechada\"");
  const iOuvido = ag.indexOf("ouvido = ouvirAFrase(acao)");
  t("o turno lê a ficha no começo (antes do gesto da carta), e a pauta dela vai ao canal de um turno", iFicha > 0 && iGesto > iFicha && /porNaPautaDoTurno\(fichaDoTurnoRef\.current\.pauta\)/.test(ag.slice(iFicha, iFicha + 400)), J({ iFicha, iGesto }));
  t("a leitura fechada vem antes do ouvido: a jogada é do sistema e a leitura sai fechada", iFechada > 0 && iFechada < iOuvido && /jogadaFeita = true;\s*ouvidoDoTurnoRef\.current = \{ frase: acao, lido: true, fechou: true, leitura: null, caminho: "sistema", troca: false \};/.test(ag.slice(iFechada - 500, iFechada)));
  t("o ouvido não a relê (a mesma porta da jogada oferecida)", /if \(!jogadaFeita\) ouvido = ouvirAFrase\(acao\)/.test(ag) && /const portasDeTroca = !ouvido && !jogadaFeita;/.test(ag));
  t("as portas de troca e o momento leem a leitura fechada e não abrem", /if \(ov && \(ov\.fechou \|\| ov\.caminho !== "aplicar" \|\| !ov\.intencao\)\) return;/.test(app) && /const ouvidoFechou = !!\(ouvidoDoTurnoRef\.current && ouvidoDoTurnoRef\.current\.frase === acao && ouvidoDoTurnoRef\.current\.fechou\);/.test(app));
  t("o gesto da carta não vira outra carta com a frase decidida", /if \(fichaDoTurnoRef\.current && aFichaNaVez\(fichaDoTurnoRef\.current, acao\) && oQueAFichaFecha\(fichaDoTurnoRef\.current\)\.leitura\) return false;/.test(app));
  const ouv = trecho("const ouvirAFrase = (acao) => {", 6000);
  t("o ouvido: a frase do sistema sem troca sai fechada, sem troca (antes de qualquer veredito)", /if \(r && r\.troca && fS && aFichaNaVez\(fS, acao\) && oQueAFichaFecha\(fS\)\.troca\) \{/.test(ouv) && ouv.indexOf("oQueAFichaFecha(fS).troca") < ouv.indexOf("aplicarOVereditoDaTroca"));
  /* 05/12 (Pacote AD): a condição ganhou `&& !levaGente` (a frase que leva uma pessoa não é troca: a porta do levar
     lê a oração). A intenção que fica: a frase do sistema sem troca continua a não partir como troca. */
  t("a proposta da frase: a frase do sistema sem troca não parte como troca", /if \(rU && rU\.troca && !semTrocaDoSistema(?: && !levaGente)?\) \{/.test(app));
  t("já cobertas antes: a oferta do quadro (a ficha da jogada) e o cartão da porta única (a releitura com a chave)", /const rj = aJogadaOferecidaAgora\(acao\);/.test(ag) && /confirmado: p\.porta/.test(app));
  t("tudo em calou", ["a frase do sistema · a ficha do turno", "a frase do sistema · a leitura fechada", "a frase do sistema · sem troca", "BQ7 · a ficha da escolha", "S5 · a ficha da porta", "S7c · a ficha do rumo", "a ficha da planta"].every((n) => app.includes(`calou("${n}"`)));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
