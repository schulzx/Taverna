/* FAZ OS ESTADOS «levar», «levar-posto» E «levar-junto» (05/12/2026, Pacote AD do lote da 21.ª — a 27.ª sessão:
   levar alguém por frase). A 27.ª levou uma criança de volta a quem a esperava por três frases, e nenhuma fez nada;
   só o chip. Estes estados são essa família, no passo que pede a pessoa ao lado («Levar {crianca} de volta a
   {mae}»: acompanha + esta_com).

   SAEM DE estados/decisao2.json (o save da 24.ª, «O Pão Que Sai de Noite» na decisão, o herói no covil). O que se
   escreve à mão é só o que o jogo escreveria ao fechar a decisão: `feitas.decisao` e `acesas.manha`; e a gente no
   lugar que a quest diz (biblioteca-de-quests.js#aGenteNoLugar, a mesma conta do turno, com o ponto guardado em
   `lugarDaGente` para o primeiro turno não a mexer de novo):
     levar       — o herói no covil, com a criança ali (a etapa «seguir» pô-la lá, e dali em diante);
     levar-posto — o herói onde {mae} anda (O Posto Perdido), a criança no covil: longe dele;
     levar-junto — o herói onde {mae} anda, e a criança ali também (posta à mão no registo, com a casa guardada).
   Uso: node fazer-estado-levar.mjs   (reescreve os três) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aGenteNoLugar } from "../../src/biblioteca-de-quests.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const QUEST = "o_pao_que_sai_de_noite";
const base = JSON.parse(fs.readFileSync(path.join(AQUI, "estados", "decisao2.json"), "utf8"));
const sv = JSON.parse(base.ls.taverna_save_v1);
const r0 = sv.espinha.quests.registos.find((r) => r && r.id === QUEST);
if (!r0) { console.error("o estado decisao2 não tem a quest " + QUEST); process.exit(1); }
const ponto = (r) => [r.estado, Object.keys(r.feitas || {}).length, (r.reviravoltas || []).length, Object.keys(r.escolhas || {}).length].join("|");

let r1 = { ...r0, feitas: { ...r0.feitas, decisao: { dia: 1, ramo: null, variante: null } }, acesas: { ...r0.acesas, manha: 1 } };
const v = aGenteNoLugar(QUEST, r1, { estado: sv, comigo: ((sv.personagem || {}).grupo || []).map((g) => g && g.nome) });
r1 = { ...(v && v.registo ? v.registo : r1) };
r1.lugarDaGente = ponto(r1);
const P = r1.papeis;
if (!P.crianca.casa || P.crianca.local !== P.covil.nome) { console.error("a quest não pôs a criança no covil: " + JSON.stringify(P.crianca)); process.exit(1); }

const comRegisto = (save, reg) => ({ ...save, espinha: { ...save.espinha, quests: { ...save.espinha.quests, registos: save.espinha.quests.registos.map((r) => (r && r.id === QUEST ? reg : r)) } } });
const noLugar = (nome, cidade) => ({ nome, cidade, dentroDe: "", distancia: "dentro", desde: 1 });
const gravar = (nome, save, descricao) => {
  const ls = { ...base.ls, taverna_save_v1: JSON.stringify(save) };
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita: "de estados/decisao2.json por fazer-estado-levar.mjs (a decisão fechada, a gente no lugar pela conta do turno)", ls }));
  console.log("GRAVOU estados/" + nome + ".json");
};

const levar = { ...comRegisto(sv, r1), lugar: noLugar(P.covil.nome, P.covil.cidade) };
gravar("levar", levar, `${sv.personagem.nome} em ${P.covil.nome}, com «${P.crianca.nome}» ali e o passo «Levar ${P.crianca.nome} de volta a ${P.mae.nome}» aberto (${P.mae.nome} em ${P.mae.local})`);

const posto = { ...comRegisto(sv, r1), lugar: noLugar(P.mae.local, P.mae.cidade) };
gravar("levar-posto", posto, `${sv.personagem.nome} em ${P.mae.local}, onde ${P.mae.nome} anda; ${P.crianca.nome} longe, em ${P.covil.nome}; o passo de levá-la aberto`);

const rJ = { ...r1, papeis: { ...P, crianca: { ...P.crianca, local: P.mae.local, cidade: P.mae.cidade } } };
const junto = { ...comRegisto(sv, rJ), lugar: noLugar(P.mae.local, P.mae.cidade) };
gravar("levar-junto", junto, `${sv.personagem.nome} em ${P.mae.local}, com ${P.mae.nome} e ${P.crianca.nome} ali; o passo de levá-la aberto (falta só tê-la ao lado)`);
