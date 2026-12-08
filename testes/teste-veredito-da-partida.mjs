/* O VEREDITO DA PARTIDA (P2, 10/10) — o preço inteiro de partir, antes do clique

   O pedido do mapa (`mente/pedidos-ao-sistema.md`, P2): o cartão de um lugar
   acaba no verbo "Partir para X" com o preço por baixo — as horas, a
   chegada, as noites na estrada, o perigo, a volta e por onde se vai. O
   `jogo` não assina o Partir sem isto, e a conta não pode ser da tela.

   A régua: o veredito NÃO TEM CONTA PRÓPRIA. Tudo o que diz tem de ser o
   que o jogo cobra ao partir — e é isso que esta suíte prova, par a par:

     1. as tabelas, lidas de volta (e o fator do ritmo contra o App);
     2. 200 regiões × todos os pares (de uma povoação, da base ou da boca de
        um lugar, a cada lugar e povoação): as horas e a rota são as da
        jornada que `idaAMasmorra`/`partidaNaRegiao` abrem; a chegada e as
        noites são as que o laço de `viajar` cobra; nenhuma viagem além da
        promessa sem o motivo do chão; o perigo da estrada é o da aresta do
        mapa vivo onde ela existe;
     3. a neblina: destino oculto → null; boato → sem perigo do lugar;
     4. o ritmo de marcha mexe no relógio, não nas horas;
     5. de onde se parte: a boca, o arredor; e onde não se parte;
     6. a volta é a ida de lá para cá, pela mesma porta;
     7. o mapa antigo e o continente; determinismo, lixo, imutabilidade;
     8. o que anda enquanto se anda: a exaustão, as invocações, as petições,
        a revolta e o passo da ameaça — e o prazo de missão, que NÃO anda;
     9. a medida (medir-regiao.mjs, secção k);
    10. MC8 (11/11) — o desafio do lugar: o patamar RELATIVO ao herói, e o
        mesmo à boca, à porta e na proposta de masmorra (uma régua só).

   FALHA ANTES: `src/partida.js` não existe, e o import cai na primeira
   linha — o cartão não tinha veredito nenhum. */

import { trocarACasa } from "../src/semente.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as PA from "../src/partida.js";
import * as R from "../src/regiao.js";
import * as RA from "../src/rastro.js";
import * as BO from "../src/boca.js";
import * as MA from "../src/marcha.js";
import * as MV from "../src/mapa-vivo.js";
import * as MB from "../src/mundo-base.js";
import * as VI from "../src/viagem.js";
import { RITMOS_VIAGEM } from "../src/ermos.js";
import { MINUTOS_POR_TURNO, ehNoite } from "../src/calendario.js";
import { gerarGeografia, TERRENO_VIAGEM } from "../src/geografia.js";
import { moldePorId } from "../src/moldes.js";
import { ESTRUTURAS } from "../src/historia.js";
import { sementeDe, generoDe, medirVeredito, mediana, maximo } from "./medir-regiao.mjs";
import { PATAMARES } from "../src/dificuldade.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); }
};
const sec = (s) => console.log("\n" + s);
const tenta = (f, d = null) => { try { return f(); } catch { return d; } };
const J = (v) => JSON.stringify(v);
const EPS = 0.005;
const P = R.PROMESSA_DA_REGIAO;
const T = PA.VEREDITO_DA_PARTIDA;

/* ---------------- os mundos ---------------- */
const N = 200;
const molde = moldePorId("sobremundo");
const mundos = [];
for (let i = 0; i < N; i++) {
  const semente = sementeDe(i), genero = generoDe(i);
  const mapa = R.mapaDaCampanhaNova(R.mapaDaCriacao({ semente, molde, genero, estrutura: ESTRUTURAS[i % ESTRUTURAS.length].id, modo: "historia" }));
  const nos = [...mapa.cidades.map((c, j) => ({ tipo: j ? "povoado" : "base", src: c, nome: c.nome, id: `cidade|${c.nome}` })), ...mapa.regiao.lugares.map((l) => ({ tipo: "lugar", src: l, nome: l.nome, id: String(l.id) }))];
  mundos.push({ i, semente, genero, mapa, nos, base: mapa.cidades[0], masmorras: MB.masmorrasDoMundo(semente, mapa) });
}
/* o herói em `a`, com tudo dito (a neblina é a secção 3) */
const todosOsNomes = (w) => w.nos.map((n) => n.nome);
const estadoEm = (w, a, extra = {}) => ({
  cidadeAtual: a.tipo === "lugar" ? w.base.nome : a.nome,
  lugar: a.tipo === "lugar" ? { nome: a.nome, coord: { x: a.src.x, y: a.src.y }, distancia: "perto", cidade: w.base.nome } : null,
  dia: 4, minuto: 9 * 60, semente: w.semente, conhecidos: todosOsNomes(w), mapa: w.mapa, ...extra,
});
const dadosDe = (w, e) => MV.dadosDoMapaVivo(w.mapa, e);

/* O relógio que `viajar` cobra, contado de OUTRA maneira.
   MOVIDO em 11/10 (4.ª sessão de prova, nº 8): até aqui era "avanços × o
   relógio de UM avanço", porque todo avanço custava o mesmo — o passo
   inteiro vezes três, com o piso de 4 h de estrada, isto é, 12 h por
   avanço, até para uma caminhada de 97 minutos. Agora o relógio é o tempo
   real da marcha (viagem.js): as horas que se andam mais uma noite (16 h)
   por cada dia de marcha completo que fica para trás antes do último. A
   conta de outra maneira passa a ser essa forma fechada — as horas de
   marcha da jornada, as noites, e o turno de cada avanço —, e não o laço.
   A pé até à boca, os minutos da caminhada e o turno, como antes.
   12/10 (MOVIDO, com o motivo): "o turno" aqui era MINUTOS_POR_TURNO, e o
   App nunca o cobrou num turno de viagem — a porta de movimento sai de
   agirInterno antes do relógio do turno (a prova viva da v9.443: o cartão
   disse 12:05, o relógio 12:00). O turno de viagem passou a ser
   T.minutosDoTurno (zero), e a secção 1 prova a ordem no App. */
const MARCHA_DO_DIA = VI.HORAS_MARCHA_POR_DIA * 60;
const relogioCobrado = (jornada, minutosAPe) => {
  if (!jornada) return minutosAPe + PA.VEREDITO_DA_PARTIDA.minutosDoTurno;
  const T = Math.round(Number(jornada.totalMin));
  const noites = Math.floor((T - 1) / MARCHA_DO_DIA);
  const n = VI.progressoDaViagem(jornada).turnosTotais;
  return T + noites * (1440 - MARCHA_DO_DIA) + n * PA.VEREDITO_DA_PARTIDA.minutosDoTurno;
};
/* com o fator do ritmo, que o App aplica avanço a avanço (arredondando cada
   um): o laço de `viajar`, sem os dados */
const relogioComRitmo = (jornada, fator) => {
  let j = jornada, s = 0, n = 0;
  while (j && j.estado !== VI.ESTADOS.concluida && n < 60) { s += Math.round(VI.relogioDoAvanco(j) * fator) + T.minutosDoTurno; j = VI.andar(j, VI.minutosPorAvanco(j)); n++; }
  return s;
};

/* ============================================================ */
sec("1. as tabelas — lidas de volta, e o ritmo contra o App");
{
  const app = tenta(() => readFileSync(join(AQUI, "..", "src", "App.jsx"), "utf8"), "");
  /* 03/12 (MOVIDO, Pacote E, com o motivo): lia os três fatores escritos à
     mão numa linha do App (const fator = ...) e comparava com a tabela daqui.
     Eram duas fontes do mesmo fato. O fator mora agora numa tabela só,
     RELOGIO_DO_RITMO (viagem.js); o App cobra por tempoDoAvanco, e o
     veredito LÊ a mesma tabela. A intenção (o veredito usa os mesmos fatores
     que o relógio cobra) passa a ser provada por identidade, não por texto. */
  t("o App cobra o relógio da estrada pelo ritmo (tempoDoAvanco)", /minutosDoRelogio = tempoDoAvanco\(jornadaRef\.current, rit\.id\)/.test(app) && !/const fator = rit\.id/.test(app));
  t("e o veredito usa os MESMOS fatores (a mesma tabela)", T.relogioDoRitmo === VI.RELOGIO_DO_RITMO);
  t("um fator por ritmo de marcha, nenhum a mais", J(Object.keys(T.relogioDoRitmo).sort()) === J(RITMOS_VIAGEM.map((r) => r.id).sort()));
  /* 12/10 (MOVIDO, com o motivo): dizia "o turno paga os minutos do turno"
     e lia só que a linha existia no App — existia, mas a viagem não passa
     por ela. Agora prova a ORDEM: a porta de movimento sai antes do relógio
     do turno, logo o turno de viagem não paga MINUTOS_POR_TURNO, e o
     veredito não os soma. */
  const iMov = app.indexOf('if (faz === "movimento") return interceptarMovimento(acao);');
  /* MOVIDA (07/12, Pacote AF), e o motivo: o avanço mora em oRelogioDoTurno (que a frase decidida também chama), e
     agirInterno chama-o; a ordem que se prova é a mesma — a porta de movimento antes do relógio do turno. */
  const iTurno = app.indexOf('extraTempo = oRelogioDoTurno(acao, "soPergunta no tempo");');
  /* MOVIDA (28/10, T1-B fatia 3): PARTIDA EM DUAS. A metade que prova a regra do módulo deixa de depender do App e sobrevive à T2; a metade do App (fiação/tela) segue texto, na lista de T2 (testes/assercoes-de-texto.json). */
  t("o veredito do turno de viagem não soma os minutos do turno (que existem)", T.minutosDoTurno === 0 && MINUTOS_POR_TURNO > 0);
  t("e no App a porta de movimento sai antes do relógio do turno", iMov > 0 && iTurno > iMov);
  t("a caminhada até à boca cobra os minutos dela (irAteABoca)", /if \(ida\.rota\.modo === "a_pe"\) \{\s*const tempo = avancarMinutos\(Number\(ida\.rota\.minutos\) \|\| 0\)/.test(app));
  /* 03/12 (MOVIDO, Pacote E): relogioDoAvanco virou tempoDoAvanco (o mesmo
     relógio, já com o ritmo) — a ordem provada é a mesma: cobra, depois anda */
  t("e cada avanço o relógio do avanço (viajar)", /minutosDoRelogio = tempoDoAvanco\(jornadaRef\.current, rit\.id\);\s*jornadaRef\.current = andar\(jornadaRef\.current, minutosPorAvanco\(jornadaRef\.current\)/.test(app));
  const mv = tenta(() => readFileSync(join(AQUI, "..", "src", "mapa-vivo.js"), "utf8"), "");
  t("onde não se parte são estados do herói do mapa vivo", T.ondeNaoSeParte.every((o) => mv.includes(`onde: "${o}"`)));
  t("a ponta sem nó pesa como uma das pontas da tabela", MV.PERIGO_NA_ESTRADA[T.pontaSemNo] !== undefined);
}

/* ============================================================ */
sec("2. 200 regiões × todos os pares — o que o veredito diz é o que se cobra");
const nomeDoId = (w, id) => { const n = w.nos.find((x) => x.id === id); return n ? n.nome : null; };
{
  let pares = 0, comVeredito = 0, horasIguais = 0, rotaIgual = 0, relogioIgual = 0, chegadaCerta = 0, noitesCertas = 0;
  let desvios = 0, desvioPorPovoacoes = 0, promessa = 0, comAresta = 0, arestaIgual = 0, perigoIgual = 0, volta = 0, voltaIgual = 0;
  let deBoca = 0, aPe = 0, exemplo = null, contra = null, semAresta = 0, semArestaRegra = 0;
  const PER = R.PERIGO_POR_NIVEL.map((x) => x.id), PE = MV.PERIGO_NA_ESTRADA;
  for (const w of mundos) {
    for (const a of w.nos) {
      const e = estadoEm(w, a);
      const dados = dadosDe(w, e);
      for (const b of w.nos) {
        if (a === b) continue;
        pares++;
        const v = PA.vereditoDaPartida(dados, b.id, e);
        if (!v) { contra = contra || { i: w.i, de: a.nome, para: b.nome, porque: "sem veredito" }; continue; }
        comVeredito++;
        if (a.tipo === "lugar") deBoca++;
        /* A JORNADA DO JOGO, pela porta do jogo */
        let horas = NaN, rota = null, jornada = null, minutosAPe = 0;
        if (b.tipo === "lugar") {
          const ida = RA.idaAMasmorra(`Vou a ${b.nome}.`, { cidadeAtual: e.cidadeAtual, cidades: w.mapa.cidades.map((c) => c.nome), mapa: w.mapa, masmorras: w.masmorras, lugar: e.lugar, jornada: null });
          if (ida && ida.rota) {
            if (ida.rota.modo === "a_pe") { horas = ida.rota.minutos / 60; minutosAPe = ida.rota.minutos; aPe++; }
            else { jornada = BO.jornadaAteAMasmorra(ida, { de: e.cidadeAtual, dia: e.dia }); horas = jornada.totalMin / 60; }
            rota = ida.rota.percurso ? ida.rota.percurso.map((p) => p.nome) : [a.nome, b.nome];
          }
        } else {
          const p = MA.partidaNaRegiao(w.mapa, { cidadeAtual: e.cidadeAtual, lugar: e.lugar, destino: b.nome, dia: e.dia });
          if (p) { jornada = p.jornada; horas = p.jornada.totalMin / 60; rota = p.rota.percurso ? p.rota.percurso.map((q) => q.nome) : [a.nome, b.nome]; }
        }
        if (Math.abs(v.horas - horas) <= EPS) horasIguais++;
        else contra = contra || { i: w.i, de: a.nome, para: b.nome, horas: v.horas, jornada: horas };
        if (rota && J(v.rota.map((id) => nomeDoId(w, id))) === J(rota)) rotaIgual++;
        else contra = contra || { i: w.i, de: a.nome, para: b.nome, rota: v.rota, jornada: rota };
        const rel = relogioCobrado(jornada, minutosAPe);
        if (v.minutosDeRelogio === rel && v.avancos === (jornada ? VI.progressoDaViagem(jornada).turnosTotais : 0)) relogioIgual++;
        else contra = contra || { i: w.i, de: a.nome, para: b.nome, relogio: v.minutosDeRelogio, cobrado: rel };
        /* a chegada: o relógio de partida mais o cobrado, com o dia a virar à meia-noite */
        const fim = e.minuto + rel;
        if (v.chegada && v.chegada.dia === e.dia + Math.floor(fim / 1440) && v.chegada.minuto === fim % 1440 && v.chegada.noite === ehNoite(fim % 1440) && MV.FASES_DO_DIA.some((f) => f.id === v.chegada.fase)) chegadaCerta++;
        if (v.noites === Math.floor(fim / 1440) && Math.abs(v.dias - rel / 1440) < 0.006) noitesCertas++;
        /* o caminho pelas povoações quando o direto passa de um dia */
        if (v.desvio) {
          desvios++;
          if (v.rota.length > 2 && v.rota.slice(1, -1).every((id) => id.startsWith("cidade|")) && v.pernas.length === v.rota.length - 1) desvioPorPovoacoes++;
          if (!exemplo && b.tipo === "lugar" && a.tipo !== "lugar") exemplo = { de: a.nome, para: b.nome, v };
        }
        const teto = a.tipo === "base" || b.tipo === "base" ? P.daBase : P.pontaAPonta;
        if (v.horas <= teto + EPS || (!v.cumpre && v.motivo)) promessa++;
        /* a aresta do mapa vivo, quando o par a tem: a mesma hora e a mesma cor */
        const ar = dados.arestas.find((x) => (x.de === a.id && x.para === b.id) || (x.para === a.id && x.de === b.id));
        if (ar && !v.desvio) {
          comAresta++;
          const h = ar.de === a.id ? ar.horas : ar.horasDeVolta != null ? ar.horasDeVolta : ar.horas;
          if (Math.abs(h - v.horas) <= 0.05) arestaIgual++;
          if (ar.perigo === v.perigoDaEstrada) perigoIgual++;
        }
        /* sem traço no mapa, a mesma régua da aresta, com o chão da ida */
        if (!ar && !v.desvio) {
          const pp = (id) => { const n = dados.nos.find((x) => x.id === id); return !n ? null : n.tipo !== "lugar" ? PE.povoado : n.perigo; };
          const pa = pp(a.id), pb = pp(b.id);
          if (pa && pb) {
            semAresta++;
            const td = TERRENO_VIAGEM[v.pernas[0].terreno];
            let k = Math.max(PER.indexOf(pa), PER.indexOf(pb)) + (td && td.kmDia > 0 && td.kmDia < PE.kmDiaDoChaoDuro ? PE.chaoDuroSobe : 0);
            if (v.perigoDaEstrada === PER[Math.min(PER.length - 1, k)]) semArestaRegra++;
          }
        }
        /* a volta: o veredito de lá para cá, com o herói lá */
        const eLa = b.tipo === "lugar" ? estadoEm(w, b, { cidadeAtual: e.cidadeAtual }) : estadoEm(w, b);
        const casa = a;
        const vb = PA.vereditoDaPartida(dadosDe(w, eLa), casa.id, eLa);
        if (vb) { volta++; if (v.horasDeVolta === vb.horas) voltaIgual++; }
      }
    }
  }
  t(`há veredito para todo par (${comVeredito}/${pares})`, comVeredito === pares && pares > 20000, J(contra));
  t(`as horas são as da jornada que o jogo abre (${horasIguais}/${pares}: 0 contradições)`, horasIguais === pares, J(contra));
  t(`a rota é a da jornada — a ida reta, ou o percurso pelas povoações (${rotaIgual}/${pares})`, rotaIgual === pares, J(contra));
  t(`o relógio é o que viajar cobra, avanço a avanço (${relogioIgual}/${pares})`, relogioIgual === pares, J(contra));
  t(`a chegada: o dia, o minuto, a fase e a noite (${chegadaCerta}/${pares})`, chegadaCerta === pares);
  t(`as noites são as viradas do dia na estrada, e os dias o relógio (${noitesCertas}/${pares})`, noitesCertas === pares);
  t(`da boca de um lugar também (${deBoca} pares) e a pé até à boca (${aPe})`, deBoca > 8000 && aPe > 500);
  t(`o caminho pelas povoações aparece (${desvios}) e só passa por elas (${desvioPorPovoacoes}/${desvios})`, desvios > 500 && desvioPorPovoacoes === desvios);
  if (exemplo) console.log(`      ex.: ${exemplo.de} → ${exemplo.para}: ${exemplo.v.pernas.map((p) => `${p.horas} h ${p.modo === "a_pe" ? "a pé" : "de estrada"}`).join(" + ")}, por ${exemplo.v.rota.slice(1, -1).map((id) => id.slice(7)).join(" e ")}`);
  t(`nenhuma viagem além da promessa sem o motivo do chão (${promessa}/${pares})`, promessa === pares);
  t(`onde o mapa vivo desenha a aresta, a hora é a dela (${arestaIgual}/${comAresta})`, arestaIgual === comAresta && comAresta > 5000);
  t(`e a cor do perigo da estrada também — o veredito herda o traço (${perigoIgual}/${comAresta})`, perigoIgual === comAresta);
  t(`sem traço, a régua da aresta com o chão da ida (${semArestaRegra}/${semAresta})`, semArestaRegra === semAresta && semAresta > 1000);
  t(`a volta é o veredito de lá para cá (${voltaIgual}/${volta})`, voltaIgual === volta && volta === pares);
}

/* ============================================================ */
sec("3. a neblina — o que o mapa não mostra, o veredito não diz");
{
  let ocultos = 0, ocultoNulo = 0, boatos = 0, boatoSemPerigo = 0, boatoComHoras = 0, calada = 0, conhecidos = 0, comPerigo = 0;
  for (const w of mundos.slice(0, 100)) {
    const e = { cidadeAtual: w.base.nome, dia: 1, minuto: 480, semente: w.semente, mapa: w.mapa };
    const dados = dadosDe(w, e);
    for (const b of w.nos.filter((x) => x.tipo === "lugar")) {
      const no = dados.nos.find((x) => x.id === b.id);
      const v = PA.vereditoDaPartida(dados, b.id, e);
      if (!no) { ocultos++; if (v === null) ocultoNulo++; continue; }
      if (no.estado === "boato") {
        boatos++;
        if (v && v.perigoDoLugar === null) boatoSemPerigo++;
        if (v && v.horas > 0) boatoComHoras++;
        if (v && v.perigoDaEstrada === null) calada++;
      } else if (v) { conhecidos++; if (v.perigoDoLugar === no.perigo && v.perigoDoLugar) comPerigo++; }
    }
  }
  t(`o lugar oculto (o clímax antes do ato) não tem veredito (${ocultoNulo}/${ocultos})`, ocultos >= 100 && ocultoNulo === ocultos);
  t(`o boato tem preço de viagem (${boatoComHoras}/${boatos})`, boatos > 100 && boatoComHoras === boatos);
  t(`mas não o perigo do lugar (${boatoSemPerigo}/${boatos})`, boatoSemPerigo === boatos);
  t(`nem a cor da estrada que acaba nele (${calada}/${boatos})`, calada === boatos);
  t(`o lugar conhecido diz o perigo da ficha (${comPerigo}/${conhecidos})`, conhecidos > 50 && comPerigo === conhecidos);
  /* o id que não é nó (o clímax por id cru) não fura a neblina */
  const w = mundos[0];
  const climax = w.mapa.regiao.lugares.find((l) => l.ato === "fim");
  const e = { cidadeAtual: w.base.nome, dia: 1, minuto: 480, semente: w.semente, mapa: w.mapa };
  t("o clímax pedido pelo id, sem o jogador o conhecer: null", !!climax && PA.vereditoDaPartida(dadosDe(w, e), String(climax.id), e) === null);
  t("e quando o dizem ao herói, tem", !!climax && !!PA.vereditoDaPartida(dadosDe(w, { ...e, conhecidos: [climax.nome] }), String(climax.id), { ...e, conhecidos: [climax.nome] }));
}

/* ============================================================ */
sec("4. o ritmo de marcha — mexe no relógio, não na estrada");
{
  let n = 0, horasIguais = 0, rapidoMenos = 0, lentoMais = 0, aPeIgual = 0, aPes = 0, cobrado = 0;
  for (const w of mundos.slice(0, 40)) {
    const e = estadoEm(w, w.nos[0]);
    const dados = dadosDe(w, e);
    for (const b of w.nos.slice(1)) {
      const [vn, vr, vl] = ["normal", "rapido", "lento"].map((ritmo) => PA.vereditoDaPartida(dados, b.id, { ...e, ritmo }));
      if (vn.modo === "a_pe") { aPes++; if (vr.minutosDeRelogio === vn.minutosDeRelogio && vl.minutosDeRelogio === vn.minutosDeRelogio) aPeIgual++; continue; }
      n++;
      if (vr.horas === vn.horas && vl.horas === vn.horas && J(vr.rota) === J(vn.rota)) horasIguais++;
      if (vr.minutosDeRelogio < vn.minutosDeRelogio) rapidoMenos++;
      if (vl.minutosDeRelogio > vn.minutosDeRelogio) lentoMais++;
      /* MOVIDO em 11/10: o avanço deixou de custar sempre o mesmo (as noites
         caem no avanço que as atravessa) — o laço de viajar, com o fator */
      const j = { totalMin: Math.round(vn.horas * 60), andadoMin: 0, estado: VI.ESTADOS.emCurso };
      if (vr.minutosDeRelogio === relogioComRitmo(j, T.relogioDoRitmo.rapido)) cobrado++;
    }
  }
  t(`as horas e a rota não mudam com o ritmo (${horasIguais}/${n})`, n > 300 && horasIguais === n);
  t(`quem corre chega mais cedo (${rapidoMenos}/${n}), quem vai devagar mais tarde (${lentoMais}/${n})`, rapidoMenos === n && lentoMais === n);
  t(`com o fator que o App aplica (${cobrado}/${n})`, cobrado === n);
  t(`a caminhada até à boca não tem ritmo (${aPeIgual}/${aPes})`, aPeIgual === aPes);
  const w = mundos[0], e = estadoEm(w, w.nos[0]), d = dadosDe(w, e), b = w.nos[1];
  t("ritmo desconhecido é o normal", J(PA.vereditoDaPartida(d, b.id, { ...e, ritmo: "voando" })) === J(PA.vereditoDaPartida(d, b.id, e)));
}

/* ============================================================ */
sec("5. de onde se parte — e onde não se parte");
{
  const w = mundos[2], base = w.nos[0];
  const l = w.nos.find((x) => x.tipo === "lugar");
  const p = w.nos.find((x) => x.tipo === "povoado");
  /* o arredor: fora dos muros, sem nó no mapa */
  const arredor = { nome: "Moinho Velho", coord: { x: base.src.x + 0.2, y: base.src.y + 0.1 }, distancia: "perto", cidade: base.nome };
  const eA = { ...estadoEm(w, base), lugar: arredor };
  const dA = dadosDe(w, eA);
  const vA = PA.vereditoDaPartida(dA, l.id, eA);
  const ida = RA.idaAMasmorra(`Vou a ${l.nome}.`, { cidadeAtual: base.nome, cidades: w.mapa.cidades.map((c) => c.nome), mapa: w.mapa, masmorras: w.masmorras, lugar: arredor, jornada: null });
  const hA = ida.rota.modo === "a_pe" ? ida.rota.minutos / 60 : BO.jornadaAteAMasmorra(ida, { de: base.nome }).totalMin / 60;
  t(`o herói num arredor (${dA.heroi.onde}) parte do arredor para um lugar: ${vA && vA.horas} h = ${Math.round(hA * 100) / 100} h`, dA.heroi.onde === "arredor" && !!vA && Math.abs(vA.horas - hA) <= EPS);
  t("e a rota começa no destino seguinte (o arredor não é nó)", !!vA && vA.rota[vA.rota.length - 1] === l.id && !vA.rota.includes(null));
  const vAp = PA.vereditoDaPartida(dA, p.id, eA);
  const pp = MA.partidaNaRegiao(w.mapa, { cidadeAtual: base.nome, lugar: arredor, destino: p.nome });
  t("para uma povoação parte-se da cidade (a jornada de partidaNaRegiao)", !!vAp && Math.abs(vAp.horas - pp.jornada.totalMin / 60) <= EPS);
  t("e a volta de um arredor é para a cidade dele", !!vAp && vAp.horasDeVolta === PA.vereditoDaPartida(dadosDe(w, estadoEm(w, p)), base.id, estadoEm(w, p)).horas);
  /* onde não se parte */
  const eB = estadoEm(w, base), dB = dadosDe(w, eB);
  t("para onde já se está: null", PA.vereditoDaPartida(dB, base.id, eB) === null);
  const eL = estadoEm(w, l), dL = dadosDe(w, eL);
  t("à boca do próprio lugar: null", PA.vereditoDaPartida(dL, l.id, eL) === null);
  const ida2 = RA.idaAMasmorra(`Vou a ${l.nome}.`, { cidadeAtual: base.nome, cidades: w.mapa.cidades.map((c) => c.nome), mapa: w.mapa, masmorras: w.masmorras, lugar: null, jornada: null });
  const jr = ida2.rota.modo === "estrada" ? BO.jornadaAteAMasmorra(ida2, { de: base.nome }) : VI.abrirViagem({ de: base.nome, para: p.nome });
  const eV = { ...eB, jornada: jr }, dV = dadosDe(w, eV);
  t(`na estrada (${dV.heroi.onde}): null — anda-se na que se tem`, dV.heroi.onde === "viagem" && PA.vereditoDaPartida(dV, p.id, eV) === null);
  const eM = { ...eB, masmorra: { nome: l.nome, coord: { x: l.src.x, y: l.src.y }, salas: [] } }, dM = dadosDe(w, eM);
  t(`lá dentro (${dM.heroi.onde}): null — sai-se primeiro`, dM.heroi.onde === "masmorra" && PA.vereditoDaPartida(dM, p.id, eM) === null);
  const eN = { ...eB, cidadeAtual: "Lugar Nenhum" }, dN = dadosDe(w, eN);
  t(`sem saber onde o herói está (${dN.heroi.onde}): null`, dN.heroi.onde === "nenhum" && PA.vereditoDaPartida(dN, p.id, eN) === null);
  /* sem relógio: o preço sem a chegada */
  const eR = { ...eB, minuto: undefined }, vR = PA.vereditoDaPartida(dadosDe(w, eR), p.id, eR);
  t("sem relógio: as horas e o resto, a chegada e as noites null", !!vR && vR.horas > 0 && vR.chegada === null && vR.noites === null && vR.minutosDeRelogio > 0);
}

/* ============================================================ */
sec("6. o veredito antes de partir — o pedido do mapa, em número");
{
  /* o par que o pedido cita (Torre Serena → Agulha de Ferro, semente 0): o
     pedido supôs "por Pedra Serena, 8 h + 2,5 h a pé" porque o mapa vivo
     não desenha aresta entre os dois (a ficha da Agulha não traz a Torre
     por vizinha). A jornada do jogo vai DIRETA — 8 h, um dia de marcha —, e
     o veredito diz a do jogo, não a do desenho. */
  const w = mundos[0];
  const de = w.nos.find((n) => n.nome === "Torre Serena"), para = w.nos.find((n) => n.nome === "Agulha de Ferro");
  const e = estadoEm(w, de, { dia: 3, minuto: 480 }), d = dadosDe(w, e);
  const v = de && para ? PA.vereditoDaPartida(d, para.id, e) : null;
  const ida = RA.idaAMasmorra("Vou à Agulha de Ferro.", { cidadeAtual: de.nome, cidades: w.mapa.cidades.map((c) => c.nome), mapa: w.mapa, masmorras: w.masmorras, lugar: null, jornada: null });
  t(`Torre Serena → Agulha de Ferro: ${v && v.horas} h, ${v && v.noites} noite, chega dia ${v && v.chegada.dia} às ${v && v.chegada.hora}`, !!v && v.horas === BO.jornadaAteAMasmorra(ida, { de: de.nome }).totalMin / 60 && J(v.rota) === J([de.id, para.id]));
  t("o mapa vivo não desenha esse traço — e o veredito leva a perna para a tela o desenhar", !d.arestas.some((a) => (a.de === de.id && a.para === para.id) || (a.para === de.id && a.de === para.id)) && v.pernas.length === 1);
  /* MOVIDO em 11/10: meio dia de marcha (4 h) custa as 4 h que se andam —
     era meio dia de calendário (12 h), o piso de um avanço. Chega à hora
     do almoço, e não ao fim da tarde. */
  const meio = w.nos.find((n) => n.nome === "Muralha Quebrada de Prata Podre");
  const eC = estadoEm(w, w.nos[0], { minuto: 480 }), dC = dadosDe(w, eC);
  const vMeio = PA.vereditoDaPartida(dC, meio.id, eC);
  t(`meio dia de marcha (${vMeio.horas} h): parte às 08:00, chega às ${vMeio.chegada.hora} (${vMeio.chegada.fase}), sem noite`, vMeio.horas === 4 && vMeio.noites === 0 && vMeio.chegada.minuto === 480 + 240 + T.minutosDoTurno);
  /* o achado (v9.364) que ficou no relato: uma vila a minutos de uma boca,
     aberta como jornada, cobrava um avanço inteiro de relógio (12 h por 97
     minutos). MOVIDO em 11/10 (4.ª sessão, nº 8): agora cobra os minutos que
     se andam, e o veredito diz isso, porque é o que viajar cobra. */
  let curta = null;
  for (const x of mundos) {
    for (const l of x.nos.filter((n) => n.tipo === "lugar")) for (const c of x.nos.filter((n) => n.tipo === "povoado")) {
      const ee = estadoEm(x, l), vv = PA.vereditoDaPartida(dadosDe(x, ee), c.id, ee);
      if (vv && vv.modo === "a_pe" && (!curta || vv.horas < curta.v.horas)) curta = { de: l.nome, para: c.nome, v: vv };
    }
    if (curta) break;
  }
  if (curta) console.log(`      a jornada curta: ${curta.de} → ${curta.para}, ${Math.round(curta.v.horas * 60)} min de caminhada, e o relógio cobra ${curta.v.minutosDeRelogio} min (era 725)`);
  t("a jornada curta a uma povoação: o veredito diz os minutos da caminhada que viajar cobra, e não 12 h", !!curta && curta.v.avancos === 1 && curta.v.minutosDeRelogio === Math.round(curta.v.horas * 60) + T.minutosDoTurno && curta.v.minutosDeRelogio < VI.MINUTOS_RELOGIO_POR_TURNO);
}

/* ============================================================ */
sec("7. o mapa antigo, o continente, o lixo — e o determinismo");
{
  const w = mundos[5], base = w.nos[0], l = w.nos.find((x) => x.tipo === "lugar");
  const e = estadoEm(w, base), d = dadosDe(w, e);
  const v1 = { ...w.mapa, regiao: { ...w.mapa.regiao, versao: 1 } };
  t("a região v1 (medida pela régua antiga): null", PA.vereditoDaPartida(MV.dadosDoMapaVivo(v1, e), l.id, { ...e, mapa: v1 }) === null);
  const cont = R.mapaDaCampanhaNova(gerarGeografia(sementeDe(5), molde));
  const eC = { cidadeAtual: cont.cidades[0].nome, mapa: cont, dia: 1, minuto: 480 };
  t("o continente (dadosDoMapaVivo dá null): null", MV.dadosDoMapaVivo(cont, eC) === null && PA.vereditoDaPartida(MV.dadosDoMapaVivo(cont, eC), `cidade|${cont.cidades[1].nome}`, eC) === null);
  t("dados de um mapa, estado sem o mapa: null", PA.vereditoDaPartida(d, l.id, { ...e, mapa: undefined }) === null);
  const lixos = [null, undefined, {}, [], "x", 3, { nos: "x" }, { nos: [null, {}], heroi: null }];
  let estourou = 0, naoNulo = 0;
  for (const dd of [...lixos, d]) for (const id of [null, "", 7, {}, l.id, "nada"]) for (const ee of [...lixos, e, { ...e, mapa: null }, { ...e, mapa: { regiao: { versao: 2 } } }]) {
    if (dd === d && id === l.id && ee === e) continue;
    const r = tenta(() => PA.vereditoDaPartida(dd, id, ee), "estourou");
    if (r === "estourou") estourou++;
    else if (r !== null) naoNulo++;
  }
  t(`lixo não estoura (${estourou}) e não inventa (${naoNulo})`, estourou === 0 && naoNulo === 0);
  /* determinismo e imutabilidade */
  const copiaM = J(w.mapa), copiaD = J(d), copiaE = J({ ...e, mapa: null });
  const acaso = trocarACasa();
  let tocou = false, a = null, b = null;
  trocarACasa(() => { tocou = true; return 0.5; });
  try {
    a = w.nos.map((n) => PA.vereditoDaPartida(d, n.id, e));
    b = w.nos.map((n) => PA.vereditoDaPartida(d, n.id, e));
  } finally { trocarACasa(acaso); }
  t("mesmos dados, mesmo veredito", J(a) === J(b) && a.filter(Boolean).length === w.nos.length - 1);
  t("o veredito não toca no Math.random", !tocou);
  t("e não muta o mapa, os dados nem o estado", J(w.mapa) === copiaM && J(d) === copiaD && J({ ...e, mapa: null }) === copiaE);
  const fonte = tenta(() => readFileSync(join(AQUI, "..", "src", "partida.js"), "utf8"), "");
  t("partida.js não escreve Math.random", fonte.length > 0 && !/Math\.random/.test(fonte));
  t("nem fala de si: nenhuma linha de tela sai daqui (só números e ids)", !/pushMsgs|autor:/.test(fonte));
}

/* ============================================================ */
sec("8. o que anda enquanto se anda — os prazos (a pergunta do jogo)");
{
  /* o prazo de missão NÃO anda com a estrada: o relógio dele tem gatilho
     "noite", e o App só tiqueia "noite" no descanso longo — uma vez */
  const app = tenta(() => readFileSync(join(AQUI, "..", "src", "App.jsx"), "utf8"), "");
  const mis = tenta(() => readFileSync(join(AQUI, "..", "src", "missoes.js"), "utf8"), "");
  t("o prazo de missão conta noites (gatilho \"noite\")", /tipo: "ameaca", segmentos: noites, gatilho: "noite"/.test(mis));
  t("e a noite só se conta ao dormir (um só tiquear(\"noite\"), no descanso)", (app.match(/tiquear\("noite"/g) || []).length === 1 && /descanso longo[\s\S]{0,3000}tiquear\("noite"/.test(app));
  /* (movido, Fase T trilha A: a conta do relógio saiu para o motor — osMinutosAndam, src/motor/tempo-do-turno.js — e o App corre a porta do dia uma vez por dia virado, com o minuto daquele dia. A intenção é a mesma: o que roda na virada é o reino, não as missões.) */
  t("a virada do dia corre o reino (avancarDiasReino), não as missões", /for \(const aoVirar of rel\.aoVirar\) \{\s*minutoRef\.current = aoVirar;[^\n]*\n\s*const evs = avancarDiasReino\(1\)/.test(app));

  const w = mundos[3], base = w.nos[0], p = w.nos.find((x) => x.tipo === "povoado");
  /* MOVIDO em 11/10: parte às 20:00, e não às 08:00. Um dia de marcha (8 h)
     custava um dia de calendário (2 avanços de 12 h) e virava sempre o dia;
     no tempo real da marcha custa 8 h, e só vira o dia quem parte à noite —
     que é o caso que esta secção precisa (o que anda quando a estrada
     atravessa a meia-noite). */
  const e0 = estadoEm(w, base, { dia: 10, minuto: 20 * 60 });
  const d0 = dadosDe(w, e0);
  const v0 = PA.vereditoDaPartida(d0, p.id, e0);
  t(`um dia de marcha saindo às 20:00 (${v0.minutosDeRelogio} min): nada no estado, nenhum prazo`, J(v0.prazos) === "[]" && v0.chegada.dia === 11);
  const agora = (10 - 1) * 1440 + 20 * 60, chegada = (v0.chegada.dia - 1) * 1440 + v0.chegada.minuto;
  const e = {
    ...e0,
    acordouAbs: agora - 14 * 60,                                    // acordado há 14 h: passa das 20 h na estrada
    ficha: { grupo: [
      { nome: "Lobo Espectral", invocada: true, expiraMin: agora + 60 },     // vence pelo caminho
      { nome: "Corvo", invocada: true, expiraMin: chegada + 60 },           // vence depois de chegar
      { nome: "Sombra", invocada: true, expiraMin: agora - 1 },             // já se foi
      { nome: "Vera", expiraMin: agora + 60 },                              // não é invocada
    ] },
    correio: { recebidas: [
      { de: "Casa Vell", status: "pendente", prazo: 10 },   // vence no dia 11
      { de: "Liga do Sal", status: "pendente", prazo: 11 }, // ainda vale no dia 11
      { de: "Ordem Cinza", status: "respondida", prazo: 10 },
    ] },
    governos: { "Pedra Alta": { furiaDesde: 3 }, "Rio Manso": { furiaDesde: 9 }, "Vau": { furiaDesde: 0 } },
    nemesis: { nome: "O Rei Cinzento", passo: 1, ultimoPasso: 5, status: "ativa" },
  };
  const v = PA.vereditoDaPartida(dadosDe(w, e), p.id, e);
  const ids = v.prazos.map((x) => x.id + (x.nome ? ":" + x.nome : x.de ? ":" + x.de : x.cidade ? ":" + x.cidade : ""));
  console.log(`      ${J(ids)}`);
  t("a exaustão chega pelo caminho (o relógio do sono do App: 20 h)", v.prazos.some((x) => x.id === "exaustao" && (x.dia - 1) * 1440 + x.minuto === e.acordouAbs + 20 * 60));
  t("a invocação que vence pelo caminho, e só ela", ids.includes("invocacao:Lobo Espectral") && !ids.some((x) => /Corvo|Sombra|Vera/.test(x)));
  t("a petição que vence no dia que a estrada abre, e só ela", ids.includes("peticao:Casa Vell") && !ids.some((x) => /Liga do Sal|Ordem Cinza/.test(x)));
  t("a revolta que cai pelo caminho (8 dias de fúria), e não a que ainda tem tempo", ids.includes("revolta:Pedra Alta") && !ids.includes("revolta:Rio Manso") && !ids.includes("revolta:Vau"));
  t("o passo da ameaça, sem o nome dela", ids.includes("nemesis") && !J(v.prazos).includes("Rei Cinzento"));
  t("pela ordem a que acontecem", v.prazos.every((x, i, a) => i === 0 || (a[i - 1].dia - 1) * 1440 + a[i - 1].minuto <= (x.dia - 1) * 1440 + x.minuto));
  t("e a ida curta (a pé, sem virar o dia) não abre o dia do reino", (() => {
    const l = w.nos.find((x) => x.tipo === "lugar" && PA.vereditoDaPartida(d0, x.id, e0) && PA.vereditoDaPartida(d0, x.id, e0).modo === "a_pe");
    if (!l) return true;
    const vl = PA.vereditoDaPartida(dadosDe(w, e), l.id, e);
    return vl.noites === 0 && !vl.prazos.some((x) => ["peticao", "revolta", "nemesis"].includes(x.id));
  })());
  t("sem relógio, sem prazos", J(PA.vereditoDaPartida(dadosDe(w, { ...e, minuto: undefined }), p.id, { ...e, minuto: undefined }).prazos) === "[]");
  t("o que o estado traz não muda o resto do veredito", J({ ...v, prazos: [] }) === J({ ...v0, prazos: [] }));
  const lixo = { ...e0, acordouAbs: "x", ficha: { grupo: "x" }, correio: { recebidas: [null, 3] }, governos: { a: null }, nemesis: [] };
  t("prazos de lixo não estouram nem inventam", J(tenta(() => PA.vereditoDaPartida(dadosDe(w, lixo), p.id, lixo).prazos, "estourou")) === "[]");
}

/* ============================================================ */
sec("9. a medida (medir-regiao.mjs, secção k)");
{
  const M = await medirVeredito(R, 60);
  for (const [k, xs] of Object.entries(M.horas)) console.log(`      ${k}: horas mediana ${mediana(xs)} / pior ${maximo(xs)} · noites mediana ${mediana(M.noites[k])} / pior ${maximo(M.noites[k])}`);
  t(`a medida corre e não acha contradição (${M.contra} em ${M.pares})`, M.pares > 5000 && M.contra === 0);
}

/* ============================================================
   10. MC8 — O VEREDITO ANTES DE PARTIR (a 18.ª sessão, defeito 6)
   O mapa disse «perigo médio»; o «DIFÍCIL… 5,1× menos» só apareceu à boca,
   depois do clique. FALHA ANTES: `v.desafio` não existia (undefined), a
   tabela `seloDoPatamar` também não, e a proposta de masmorra nascia com o
   preço vazio e sem a linha da porta. */
sec("10. MC8 — o desafio do lugar: o mapa diz o que a boca dirá");
{
  /* heróis de vários tamanhos: o patamar é do herói, não do lugar */
  const heroi = (nivel, extra = {}) => ({ nome: "Ilsa Varn", nivel, vida: 8 + nivel * 6, vidaMax: 8 + nivel * 6,
    atributos: { forca: 1 + (nivel >> 2), destreza: 1, vigor: 1, intelecto: 0, presenca: 0, percepcao: 1 },
    grupo: [], suprimentos: { racoes: 3, agua: 3, tochas: 2, kit: false }, condicoes: [], ...extra });
  const HEROIS = [heroi(1), heroi(4), heroi(9), heroi(15), heroi(3, { grupo: [{ nome: "Bran", nivel: 3, vida: 20, vidaMax: 20 }] }), heroi(5, { vida: 6, suprimentos: { racoes: 1, agua: 1, tochas: 0, kit: false } })];

  /* a tabela */
  const SP = T.seloDoPatamar || {};
  const PER = R.PERIGO_POR_NIVEL.map((x) => x.id);
  t("um selo por patamar, nenhum a mais", J(Object.keys(SP).sort()) === J(PATAMARES.map((p) => p.id).sort()));
  t("cada selo é um perigo da régua do mapa", Object.values(SP).every((x) => PER.includes(x)));
  t("e sobe com o patamar (Fácil veste menos caveiras que Impossível)", PATAMARES.map((p) => PER.indexOf(SP[p.id])).every((x, i, a) => i === 0 || x >= a[i - 1]));

  let pares = 0, iguais = 0, iguaisBoca = 0, porEstrada = 0, aPe = 0, comSelo = 0, propostas = 0, propostasCertas = 0, naBoca = 0, naBocaCerta = 0;
  let semFicha = 0, semFichaNulo = 0, povoados = 0, povoadoNulo = 0;
  const patamaresPorLugar = new Map();
  for (const w of mundos.slice(0, 60)) {
    const base = w.nos.find((x) => x.tipo === "base");
    const e0 = estadoEm(w, base);
    const dados = dadosDe(w, e0);
    for (const n of w.nos.filter((x) => x.id !== base.id)) {
      if (n.tipo !== "lugar") {
        const v = PA.vereditoDaPartida(dados, n.id, { ...e0, ficha: HEROIS[0] });
        if (v) { povoados++; if (v.desafio === null) povoadoNulo++; }
        continue;
      }
      const m = w.masmorras.find((x) => String(x.id) === n.id);
      if (!m) continue;
      const vSem = PA.vereditoDaPartida(dados, n.id, e0);
      if (vSem) { semFicha++; if (vSem.desafio === null) semFichaNulo++; }
      for (const [hi, pers] of HEROIS.entries()) {
        const v = PA.vereditoDaPartida(dados, n.id, { ...e0, ficha: pers });
        if (!v || !v.perigoDoLugar) continue;
        pares++;
        const d = v.desafio;
        /* a porta (App: `vereditoDaMasmorra(doMapa, …)`) */
        /* S7b (17/11): a porta lê a ficha do lugar pelo mapa (todas as portas o recebem,
           e esta prova também), e o porquê do cartão diz as duas medidas («À porta: …
           No fundo: …»), a mesma frase da linha — a régua continua uma só */
        const porta = BO.vereditoDaMasmorra(m, pers, { mapa: w.mapa });
        const porqueDaPorta = porta && porta.porta ? `${BO.PERIGO_A_PORTA.porta}: ${porta.porta.porque}. ${BO.PERIGO_A_PORTA.fundo}: ${porta.dif.porque}` : porta && porta.dif.porque;
        if (d && porta && d.patamar === porta.dif.patamar.id && d.linha === porta.linha && d.porque === porqueDaPorta) iguais++;
        if (d && d.selo === SP[d.patamar]) comSelo++;
        /* a boca: a chegada que o jogo de facto faz — pela estrada (o alvo da
           jornada) ou a pé (a masmorra do mundo) */
        const origem = { x: base.src.x, y: base.src.y };
        const rota = tenta(() => BO.rotaAteAMasmorra(m, origem, { de: base.nome, regiao: w.mapa.regiao }));
        let boca = null;
        if (rota && rota.modo === "estrada") {
          const j = tenta(() => BO.jornadaAteAMasmorra({ rota, masmorra: m, origem }, { de: base.nome, dia: 4 }));
          if (j) { porEstrada++; boca = tenta(() => BO.chegadaABoca(j.alvo, { cidade: base.nome, dia: 4, pers, jornada: j, mapa: w.mapa })); }
        } else if (rota) { aPe++; boca = tenta(() => BO.chegadaABoca(m, { cidade: base.nome, dia: 4, pers, minutos: rota.minutos, mapa: w.mapa })); }
        if (d && boca && boca.linhas.includes(d.linha)) iguaisBoca++;
        /* a proposta: com a masmorra e o herói, e à boca */
        const pr = aPropostaDaFrase({ frase: `Vou até ${m.nome}`, masmorra: { nome: m.nome, linhas: rota ? [BO.linhaDaIda(rota)].filter(Boolean) : [], alvo: m, pers, mapa: w.mapa } }, {});
        propostas++;
        if (pr && d && pr.linhas.filter((x) => x === d.linha).length === 1 && pr.desafio && pr.desafio.patamar === d.patamar && pr.preco.includes(d.rotulo)) propostasCertas++;
        const pb = aPropostaDaFrase({ frase: "Entro.", masmorra: { nome: m.nome, linhas: [], alvo: m, pers, aBoca: true, mapa: w.mapa } }, {});
        naBoca++;
        if (pb && d && pb.linhas.includes(d.linha) && pb.verbo.startsWith("Entrar ") && pb.confirmar === A_PROPOSTA_DA_FRASE.confirmar.masmorraNaBoca) naBocaCerta++;
        const k = `${w.i}|${n.id}`;
        if (!patamaresPorLugar.has(k)) patamaresPorLugar.set(k, { perigo: v.perigoDoLugar, nivel: m.nivel, nome: m.nome, por: [] });
        patamaresPorLugar.get(k).por[hi] = d ? d.patamar : null;
      }
    }
  }
  t(`o mapa dá o desafio de todo lugar com perigo à vista (${pares} pares herói × lugar)`, pares > 1000);
  t(`uma régua só: o patamar, a linha e o porquê do mapa são os da porta (${iguais}/${pares})`, iguais === pares);
  t(`e os da boca, pela estrada e a pé (${iguaisBoca}/${pares}; ${porEstrada} pela estrada, ${aPe} a pé)`, iguaisBoca === pares && porEstrada > 0 && aPe > 0);
  t(`o selo de cada desafio é o da tabela (${comSelo}/${pares})`, comSelo === pares);
  t(`nenhuma proposta de masmorra sem veredito: a linha da porta, uma vez, e o patamar como preço (${propostasCertas}/${propostas})`, propostasCertas === propostas && propostas > 0);
  t(`e à boca o verbo é entrar, com a mesma linha (${naBocaCerta}/${naBoca})`, naBocaCerta === naBoca && naBoca > 0);
  t(`sem ficha, o mapa não opina (${semFichaNulo}/${semFicha})`, semFicha > 50 && semFichaNulo === semFicha);
  t(`uma povoação não tem desafio (${povoadoNulo}/${povoados})`, povoados > 50 && povoadoNulo === povoados);
  /* o defeito da sessão: o mesmo «perigo médio» que é Fácil para um e Difícil para outro */
  const medios = [...patamaresPorLugar.values()].filter((x) => x.perigo === "medio" && new Set(x.por.filter(Boolean)).size >= 2);
  const exemplo = medios.find((x) => x.por[0] !== "medio") || medios[0] || null;
  if (exemplo) console.log(`      «${exemplo.nome}» (nível ${exemplo.nivel}, «perigo médio» no mapa): ${HEROIS.map((h, i) => `nv ${h.nivel}${h.grupo.length ? "+1" : ""}${h.vida < h.vidaMax ? " ferido" : ""} → ${exemplo.por[i]}`).join(" · ")}`);
  t(`o «perigo médio» absoluto não é um patamar: muda com o herói (${medios.length} lugares médios com dois patamares ou mais)`, medios.length > 20);
  const todos = new Set([...patamaresPorLugar.values()].flatMap((x) => x.por.filter(Boolean)));
  t(`os quatro patamares aparecem no mapa (${[...todos].join(", ")})`, todos.size === PATAMARES.length);

  /* a proposta: o veredito pronto (o de `idaAMasmorra`) não se repete, e sem
     nada que o diga a proposta antiga fica como era */
  const w = mundos[0], m = w.masmorras[0], pers = HEROIS[1];
  const pv = BO.vereditoDaMasmorra(m, pers);
  const p1 = aPropostaDaFrase({ frase: "Vou à cripta", masmorra: { nome: m.nome, linhas: ["🧭 a caminho", pv.linha], veredito: pv } }, {});
  t("o veredito pronto que já vem nas linhas não se repete", !!p1 && p1.linhas.filter((x) => x === pv.linha).length === 1 && p1.preco === `${pv.dif.patamar.icone} ${pv.dif.patamar.rotulo}`);
  const p2 = aPropostaDaFrase({ frase: "Vou à cripta", masmorra: { nome: m.nome, linhas: ["🧭 a caminho"], veredito: pv } }, {});
  t("o pronto que não vem nas linhas entra logo depois do caminho", !!p2 && p2.linhas[0] === "🧭 a caminho" && p2.linhas[1] === pv.linha);
  const p3 = aPropostaDaFrase({ frase: "Vou à cripta", masmorra: { nome: m.nome, linhas: ["2 h"] } }, {});
  t("sem veredito nem herói, a proposta é a de antes (preço vazio, desafio null)", !!p3 && p3.preco === "" && p3.desafio === null && J(p3.linhas) === J(["2 h"]));
  const p4 = aPropostaDaFrase({ frase: "Vou à cripta", masmorra: { nome: m.nome, linhas: [], alvo: m, pers: null, veredito: { linha: "", dif: null } } }, {});
  t("veredito podre e herói nulo: sem linha inventada", !!p4 && p4.desafio === null && p4.linhas.length === 0);
  t("a proposta que não é de masmorra não leva desafio", (aPropostaDaFrase({ frase: "Durmo", sono: { tipo: "longo", preco: "", retorno: "" } }, {}) || {}).desafio === null);

  /* a neblina: o boato não tem ficha, logo não tem desafio */
  let boatos = 0, boatoNulo = 0;
  for (const w2 of mundos.slice(0, 60)) {
    const e = { cidadeAtual: w2.base.nome, dia: 1, minuto: 480, semente: w2.semente, mapa: w2.mapa, ficha: HEROIS[0] };
    const dados = dadosDe(w2, e);
    for (const no of dados.nos.filter((x) => x.tipo === "lugar" && x.estado === "boato")) {
      const v = PA.vereditoDaPartida(dados, no.id, e);
      if (v) { boatos++; if (v.desafio === null) boatoNulo++; }
    }
  }
  t(`o boato não tem desafio (${boatoNulo}/${boatos})`, boatos > 50 && boatoNulo === boatos);

  /* determinismo, lixo, imutabilidade */
  const wd = mundos[3], bd = wd.nos.find((x) => x.tipo === "base"), ld = wd.nos.find((x) => x.tipo === "lugar");
  const ed = { ...estadoEm(wd, bd), ficha: HEROIS[2] };
  const dd = dadosDe(wd, ed);
  const antes = J([ed.ficha, dd]);
  const a1 = J(PA.vereditoDaPartida(dd, ld.id, ed)), a2 = J(PA.vereditoDaPartida(dd, ld.id, ed));
  t("o mesmo herói no mesmo lugar dá o mesmo desafio", a1 === a2 && a1.includes('"desafio":{'));
  t("e não toca no herói nem nos dados", J([ed.ficha, dd]) === antes);
  for (const lixo of [null, "x", 3, []]) {
    const v = tenta(() => PA.vereditoDaPartida(dd, ld.id, { ...ed, ficha: lixo }), "estourou");
    t(`ficha de lixo (${J(lixo)}): sem desafio, e o resto do veredito de pé`, v !== "estourou" && !!v && v.desafio === null);
  }
}

console.log(`\nveredito da partida: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
