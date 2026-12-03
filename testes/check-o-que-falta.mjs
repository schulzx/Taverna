/* check-o-que-falta.mjs (03/12/2026, Pacote K do lote da 21.ª, a 23.ª sessão)
   — o varredor do «o que falta» de cada passo da biblioteca de quests.

   A 23.ª sessão ficou parada no passo «Esperar os da cara tapada»: o
   jogador esperou, o passo não fechou, e o que o fechava (estar lá e
   conhecê-los) não estava em lugar nenhum — nem na tela, nem no Narrador.
   A cura (motor/a-quest-ate-o-fim.js, quadro-da-quest.js, quests-do-turno.js)
   mostra e diz o «Falta: …» de cada passo; este varredor prova que ele
   EXISTE para todos, e que nenhuma quest nova nasce com um passo mudo:
   1. cada condição de cada passo (o `conclui` e o `exige` de toda etapa,
      e o das reviravoltas que abrem etapa) tem frase de mundo no
      vocabulário (CONDICOES: `texto`, `rotulo` ou o `diz` da opção); a de
      dentro de um `nenhum` tem a do veto (`nao`);
   2. de ponta a ponta: cada etapa de cada quest, posta como a de agora
      (as de antes feitas, nenhum facto no livro), dá um «o que falta» com
      frase — e cada frase dele não está vazia nem traz chaves por encher;
   3. a linha da nota da quest (aLinhaDoQueFalta) nasce dele e cabe no teto.
   Sai com 1 se alguma falhar. */
import { BIBLIOTECA_DE_QUESTS, PAPEIS_DA_QUEST, estadoDaQuest } from "../src/biblioteca-de-quests.js";
import { CONDICOES, COMBINADORES } from "../src/condicoes-da-quest.js";
import { aLinhaDoQueFalta, A_QUEST_ATE_O_FIM } from "../src/motor/a-quest-ate-o-fim.js";

const erros = [];
let condicoes = 0, etapas = 0;

/* 1. o vocabulário */
function varrer(cond, onde, dentroDeNenhum) {
  if (!Array.isArray(cond) || typeof cond[0] !== "string") return;
  const [op, ...resto] = cond;
  if (COMBINADORES[op]) {
    const filhos = op === "pelo_menos" ? resto.slice(1) : resto;
    for (const c of filhos) varrer(c, onde, dentroDeNenhum || op === "nenhum");
    return;
  }
  condicoes++;
  const v = CONDICOES[op];
  if (!v) { erros.push(`${onde}: «${op}» não está no vocabulário`); return; }
  const temFrase = (typeof v.texto === "string" && v.texto.trim()) || (typeof v.rotulo === "string" && v.rotulo.trim()) || (v.args || []).some((a) => a && a.diz);
  if (!temFrase) erros.push(`${onde}: «${op}» não tem frase de mundo`);
  if (dentroDeNenhum && !(typeof v.nao === "string" && v.nao.trim())) erros.push(`${onde}: «${op}» dentro de «nenhum» não tem a frase do veto`);
}
for (const F of BIBLIOTECA_DE_QUESTS) {
  for (const e of F.etapas) { varrer(e.conclui, `${F.id}/${e.id}`, false); for (const c of e.exige || []) varrer(c, `${F.id}/${e.id} (exige)`, false); }
  for (const r of F.reviravoltas || []) for (const ef of r.efeitos || []) if (ef && ef.tipo === "abre_etapa" && ef.etapa) varrer(ef.etapa.conclui, `${F.id}/${r.id}→${ef.etapa.id}`, false);
}

/* 2. de ponta a ponta */
const NOMES = ["Brann", "Selma", "Odo", "Ilse", "Garrick", "Mira", "Tomas", "Yara", "Edda", "Hal"];
const ESTADO = { dia: 1, personagem: { moedas: 0 } };
let mudos = 0;
for (const F of BIBLIOTECA_DE_QUESTS) {
  const papeis = {}; let i = 0;
  for (const [p, d] of Object.entries(F.papeis)) {
    const tipo = PAPEIS_DA_QUEST[d.de].tipo;
    const nome = tipo === "pessoa" ? NOMES[i++ % NOMES.length] : tipo === "lugar" ? "Vau de " + p : "o " + p;
    papeis[p] = { nome, cidade: "Pedra Alta", tipo, id: (tipo === "pessoa" ? "npc|" : "x|") + nome };
  }
  const ord = F.etapas.map((x) => x.id);
  ord.forEach((id, ix) => {
    const feitas = {}, acesas = {};
    ord.slice(0, ix).forEach((x) => { feitas[x] = { dia: 1 }; acesas[x] = 1; });
    acesas[id] = 1;
    const R = { v: 1, id: F.id, tipo: F.tipo, inicio: 1, ultimoAvanco: 1, papeis, feitas, escolhas: {}, acesas, reviravoltas: [], consequencias: [], estado: "aberta" };
    const v = estadoDaQuest(F, R, { estado: ESTADO });
    /* a etapa que não chegou a ser a de agora (um ramo que fecha antes, a do tipo 2 por acender) não se julga aqui */
    if (!v || v.etapa !== id || v.estado !== "aberta") return;
    etapas++;
    const fs = v.faltaTexto || [];
    if (!fs.length) { mudos++; erros.push(`${F.id}/${id}: o passo não diz o que falta`); return; }
    for (const s of fs) if (typeof s !== "string" || !s.trim() || /\{\w+(:[^}]*)?\}/.test(s)) erros.push(`${F.id}/${id}: frase do «o que falta» vazia ou por encher: ${JSON.stringify(s)}`);
    const linha = aLinhaDoQueFalta(fs);
    if (!linha.startsWith(A_QUEST_ATE_O_FIM.falta.cabeca) || linha.length > A_QUEST_ATE_O_FIM.falta.teto) erros.push(`${F.id}/${id}: a linha da nota não nasce do «o que falta»: ${linha}`);
  });
}

console.log(`check-o-que-falta: ${BIBLIOTECA_DE_QUESTS.length} quests, ${condicoes} condições no vocabulário, ${etapas} passos julgados de ponta a ponta, ${mudos} mudos`);
if (etapas < 100) erros.push(`só ${etapas} passos chegaram a ser julgados — o varredor ficou cego`);
for (const e of erros.slice(0, 40)) console.log("  XX  " + e);
if (erros.length) { console.log(`${erros.length} falha(s)`); process.exit(1); }
console.log("  ok  todo passo da biblioteca diz o que falta, com frase de mundo");
