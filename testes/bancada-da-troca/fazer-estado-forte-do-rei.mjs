/* FAZ O ESTADO «forte-do-rei» (08/12/2026, Pacote AK do lote da 21.ª: a pauta de um turno não se contradiz).
   A 30.ª sessão partiu de Forte do Rei para Forte Rasa (terras abertas), e a pauta do turno da partida disse, na mesma
   linha, «aqui estão só: Kolvar (comigo), Kael (moço da casa), Varek da Foz…; não estão aqui: Kael, Varek da Foz…»: a
   lista que a tela mostra ainda era a do lugar que ficou para trás. O estado SAI DO SAVE DO FIM DA 29.ª, byte a byte:
   Falk com Kolvar n'O Arqueiro do Carvoeiro, em Forte do Rei, com Kael e Varek da Foz no mesmo sítio (o chip «Em cena»),
   e a segunda quest pedindo Thalia em Forte Rasa, a um dia de estrada.
   Uso: node fazer-estado-forte-do-rei.mjs <save.json>   (o valor de localStorage.taverna_save_v1; reescreve o estado) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-forte-do-rei.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
if (!sv.mundo || sv.mundo.molde === "torre") { console.error("o save não é de terras abertas"); process.exit(1); }
if (String(sv.cidadeAtual || "") !== "Forte do Rei" || sv.jornada) { console.error("o save não está parado em Forte do Rei"); process.exit(1); }

fs.writeFileSync(path.join(AQUI, "estados", "forte-do-rei.json"), JSON.stringify({
  nome: "forte-do-rei",
  descricao: `${sv.personagem.nome} com Kolvar em ${(sv.lugar && sv.lugar.nome) || "Forte do Rei"}, em Forte do Rei (terras abertas), antes de partir: Kael e Varek da Foz no mesmo sítio, a segunda quest pedindo Thalia em Forte Rasa, a um dia de estrada. O save real do fim da 29.ª sessão.`,
  receita: "origem: save real da vigésima nona sessão jogada (o fim, em Forte do Rei)",
  ls: { taverna_save_v1: JSON.stringify(sv) },
}));
console.log("GRAVOU estados/forte-do-rei.json");
