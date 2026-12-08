/* FAZ OS ESTADOS «guardiao» E «guardiao-vencido» (07/12/2026, Pacote AG do lote da 21.ª: a luta que a lei do mundo abre).
   A 28.ª sessão foi a primeira num mundo-torre jogado até o guardião: o botão «Enfrentar {guardião}» e as frases que o
   atacavam davam prosa e nada — quem abria a luta era o Narrador, e desde que nada entra pela IA ninguém a abria. Estes
   dois estados SAEM DO SAVE DO FIM DA 28.ª (Cedric e Gareth no Andar 1, a primeira quest fechada, a segunda num andar de
   cima, o guardião do andar vivo), byte a byte; o segundo só escreve à mão o que o jogo escreveria quando o guardião cai
   (lei-da-forma.js#chaveDaMorte: o andar entra em `forma.vencidos`):
     guardiao          — o save do fim da 28.ª, como o jogo o gravou: o portal do Andar 1 fechado;
     guardiao-vencido  — o mesmo, com o guardião do Andar 1 já vencido: o portal aberto.
   Uso: node fazer-estado-guardiao.mjs <save.json>   (o valor de localStorage.taverna_save_v1; reescreve os dois) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-guardiao.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
if (!sv.mundo || sv.mundo.molde !== "torre") { console.error("o save não é de um mundo-torre"); process.exit(1); }
const andar = String(sv.cidadeAtual || "");
const chave = andar.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
if (!andar || (sv.forma && sv.forma.vencidos && sv.forma.vencidos[chave])) { console.error("o save não está num andar de guardião vivo"); process.exit(1); }

const gravar = (nome, save, descricao, receita) => {
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita, ls: { taverna_save_v1: JSON.stringify(save) } }));
  console.log("GRAVOU estados/" + nome + ".json");
};

gravar("guardiao", sv,
  `${sv.personagem.nome} no ${andar}, no mundo-torre (lei do guardião): o guardião do andar vivo, o portal fechado, a segunda quest num andar de cima. O save real do fim da 28.ª sessão.`,
  "origem: save real da vigésima oitava sessão jogada (o fim, no Andar 1)");

const vencido = { ...sv, forma: { ...(sv.forma || {}), v: 1, vencidos: { ...((sv.forma && sv.forma.vencidos) || {}), [chave]: true } } };
gravar("guardiao-vencido", vencido,
  `O mesmo ${andar} com o guardião já vencido: o portal para o andar de cima aberto`,
  "do estado «guardiao», com o andar escrito à mão em forma.vencidos (fazer-estado-guardiao.mjs diz porquê)");
