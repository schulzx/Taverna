/* FAZ OS ESTADOS «pao» E «pao-confronto» (03/12/2026, Pacote Q do lote da 21.ª: a figura e o texto da gente).
   A lição da 24.ª sessão: a figura da gente da quest passava na suíte e na bancada com `mundo.semente` no
   estado — e o save de verdade não guarda semente nenhuma (a do mundo é derivada do nome da campanha e do
   gênero). Estes dois estados SAEM DE UM SAVE JOGADO, o do turno 1 da 24.ª (Gareth em Rio escura, «O Pão Que
   Sai de Noite» no primeiro passo, os dois Varek da cidade), byte a byte; o segundo só escreve à mão o que o
   jogo escreveria ao fechar o passo «ouvir» e levar o herói ao covil (o confronto abre sozinho no load):
     pao           — o save do turno 1, como o jogo o gravou;
     pao-confronto — «ouvir» feito, «seguir» aceso, o herói no covil, a fera por encontrar.
   Uso: node fazer-estado-pao.mjs <save.json>   (o valor de localStorage.taverna_save_v1; reescreve os dois) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-pao.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
const QUEST = "o_pao_que_sai_de_noite";
const q = sv.espinha.quests.registos.find((r) => r && r.id === QUEST);
if (!q) { console.error("o save não tem a quest " + QUEST); process.exit(1); }
if (sv.mundo && sv.mundo.semente) { console.error("o save tem mundo.semente: não é o formato que a 24.ª jogou"); process.exit(1); }

const gravar = (nome, save, descricao, receita) => {
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita, ls: { taverna_save_v1: JSON.stringify(save) } }));
  console.log("GRAVOU estados/" + nome + ".json");
};

gravar("pao", sv,
  `Gareth em ${q.papeis.mae.cidade}, no primeiro passo de «O Pão Que Sai de Noite» (ouvir ${q.papeis.mae.nome}); dois Varek na cidade. O save real do turno 1 da 24.ª sessão, sem semente no mundo.`,
  "origem: save real da vigésima quarta sessão jogada (o turno 1)");

const covil = q.papeis.covil;
const regs = sv.espinha.quests.registos.map((r) => (r && r.id === QUEST ? { ...r, feitas: { ...r.feitas, ouvir: { dia: 1 } }, acesas: { ...r.acesas, ouvir: 1, seguir: 1 } } : r));
const conf = { ...sv, espinha: { ...sv.espinha, quests: { ...sv.espinha.quests, registos: regs } }, lugar: { nome: covil.nome, cidade: covil.cidade, dentroDe: "", distancia: "dentro", desde: 1 } };
gravar("pao-confronto", conf,
  `Gareth em ${covil.nome} (${covil.cidade}), o covil de ${q.papeis.fera.nome} (uma fera, que o herói ainda não viu): o cartão do confronto abre no load`,
  "do estado «pao», com o passo «ouvir» escrito à mão e o herói no covil (fazer-estado-pao.mjs diz porquê)");
