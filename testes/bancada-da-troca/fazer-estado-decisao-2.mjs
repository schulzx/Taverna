/* FAZ O ESTADO «decisao2» (03/12/2026, Pacote P do lote da 21.ª — a 24.ª sessão: a decisão é do sistema).
   A bancada da decisão (frases-da-decisao.json, estado «decisao») dava 13 de 13 numa quest de cartas sobre uma
   COISA («O Livro dos Nomes»: queimar, devolver, trocar o livro), e a 24.ª falhou numa decisão de cartas sobre
   uma PESSOA, uma delas negativa: «levar Hilda para longe dali, e nunca mais a deixar sair de noite» × «deixar
   Hilda levar o pão mais uma noite, com uma rede à espera». Este estado é essa família.

   SAI DE UM SAVE JOGADO, e não de uma campanha da bancada: o save do começo da 24.ª (a mesma quest no primeiro
   passo; a semente do mundo é a do save, e não a da bancada). O registo da quest é escrito à mão, e é dito: os
   dois passos antes da decisão (ouvir Varek, seguir Hilda até o covil e dar com a fera) fecham-se com factos
   do livro e um confronto que o Narrador de mentira não escreve. O que se escreve é só o que o jogo escreveria
   ao fechá-los: as `feitas` e as `acesas` do registo, o id que o confronto dá à fera, os factos de quem o herói
   viu, ouviu e encontrou, e o herói no covil (onde a decisão se abriu na sessão). Hilda continua com a casa
   dela (O Posto Perdido), como na sessão — a frase que a leva tem de ir às cartas mesmo com ela fora de cena.
   Uso: node fazer-estado-decisao-2.mjs <save.json>   (o save cru do jogo: o objeto de taverna_save_v1)
   Reescreve estados/decisao2.json. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.log("uso: node fazer-estado-decisao-2.mjs <save.json>"); process.exit(1); }
const sv = JSON.parse(fs.readFileSync(path.resolve(origem), "utf8"));
const QUEST = "o_pao_que_sai_de_noite";
const r0 = sv.espinha.quests.registos.find((r) => r && r.id === QUEST);
if (!r0) { console.log("o save não tem a quest " + QUEST); process.exit(1); }
const p = r0.papeis;
const idFera = p.fera.id || "npc|" + p.fera.nome;
const registo = {
  ...r0,
  papeis: { ...p, fera: { ...p.fera, id: idFera } },
  feitas: { ouvir: { dia: 1, ramo: null, variante: null }, seguir: { dia: 1, ramo: null, variante: null } },
  acesas: { ouvir: 1, seguir: 1, decisao: 1 },
};
const viu = (nome, mais) => ({ nome, visto: { de: 1, ate: 1, vezes: 1, turno: 1 }, ...mais });
const pessoas = {
  ...((sv.factos && sv.factos.pessoas) || {}),
  ["npc|" + p.mae.nome]: viu(p.mae.nome, { nomeado: { de: 1 }, falou: { de: 1, ate: 1, vezes: 1, turno: 1 } }),
  [p.crianca.id]: viu(p.crianca.nome, { nomeado: { de: 1 } }),
  [idFera]: viu(p.fera.nome, { encontrado: { dia: 1, como: "espreitou" } }),
};
const novo = {
  ...sv,
  espinha: { ...sv.espinha, quests: { ...sv.espinha.quests, registos: sv.espinha.quests.registos.map((r) => (r && r.id === QUEST ? registo : r)) } },
  factos: { ...(sv.factos || { v: 1, lugares: {} }), pessoas },
  lugar: { nome: p.covil.nome, cidade: p.covil.cidade, dentroDe: "", distancia: "dentro", desde: 1 },
};
const base = JSON.parse(fs.readFileSync(path.join(AQUI, "estados", "decisao.json"), "utf8")).ls;
const ls = { taverna_pulso_dia: base.taverna_pulso_dia, taverna_cfg_golpe_final: base.taverna_cfg_golpe_final, taverna_cfg_rolagens: base.taverna_cfg_rolagens, taverna_save_v1: JSON.stringify(novo) };
fs.writeFileSync(path.join(AQUI, "estados", "decisao2.json"), JSON.stringify({
  nome: "decisao2",
  descricao: `${sv.personagem.nome} em ${p.covil.nome} (${p.covil.cidade}), com «O Pão Que Sai de Noite» na decisão: levar ${p.crianca.nome} para longe e nunca mais a deixar sair de noite, ou deixá-la levar o pão mais uma noite com uma rede à espera; ${p.crianca.nome} fora de cena (em ${p.crianca.local})`,
  receita: "do save do começo da 24.ª sessão jogada, com o registo da quest escrito à mão (fazer-estado-decisao-2.mjs diz porquê)",
  ls,
}));
console.log("GRAVOU estados/decisao2.json");
