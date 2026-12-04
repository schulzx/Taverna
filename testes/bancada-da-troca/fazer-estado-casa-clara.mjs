/* FAZ O ESTADO «casa-clara» (04/12/2026, Pacote V do lote da 21.ª: andar e procurar).
   O save real do fim da 25.ª sessão (Gareth em Casa clara, no Pátio do Cavalo, com Greta no grupo), byte a
   byte: as duas quests cumpridas, Cedric registado na Sepultura do Ogro, Quilla e Godfrey no Pátio, Orin no
   Punhal Magro (Rio escura), e as cinco cidades do mapa. É o mundo da sessão, sem semente no save (a do mundo
   é derivada do nome da campanha), onde a frase de ir a um lugar de outra cidade e a de procurar uma pessoa
   se mediram mal.
   Uso: node fazer-estado-casa-clara.mjs <save.json>   (o valor de localStorage.taverna_save_v1) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-casa-clara.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
if (sv.cidadeAtual !== "Casa clara") { console.error("o save não está em Casa clara"); process.exit(1); }
const nome = "casa-clara";
fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({
  nome,
  descricao: "Gareth em Casa clara, no Pátio do Cavalo (Quilla e Godfrey em cena), com Greta no grupo; Cedric na Sepultura do Ogro, Orin no Punhal Magro (Rio escura). O save real do fim da 25.ª sessão.",
  receita: "origem: save real da vigésima quinta sessão jogada (o fim)",
  ls: { taverna_save_v1: JSON.stringify(sv) },
}));
console.log("GRAVOU estados/" + nome + ".json");
