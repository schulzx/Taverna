/* FAZ O ESTADO «torre-andar-2» (08/12/2026, Pacote AI do lote da 21.ª: a presença é uma só, também na troca).
   A 29.ª sessão subiu do Andar 1 ao Andar 2 de um mundo-torre, e a pauta do primeiro turno lá em cima disse «aqui estão
   só: Gareth…, Troll a Viúva de Ferro…»: a fera da primeira quest, deixada no Andar 1, constava como presente no andar
   de cima. A causa é de forma (a Torre repete o nome da feira em todo andar, e o registo dela dizia só o sítio), e por
   isso o estado SAI DO SAVE DO FIM DA 29.ª, byte a byte: Cedric e Gareth na rua do Andar 2, o guardião do Andar 1
   vencido, a primeira quest fechada com a fera viva.
   Uso: node fazer-estado-torre-andar-2.mjs <save.json>   (o valor de localStorage.taverna_save_v1; reescreve o estado) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-torre-andar-2.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
if (!sv.mundo || sv.mundo.molde !== "torre") { console.error("o save não é de um mundo-torre"); process.exit(1); }
const andar = String(sv.cidadeAtual || "");
if (!/^Andar 2\b/.test(andar)) { console.error("o save não está no Andar 2"); process.exit(1); }

fs.writeFileSync(path.join(AQUI, "estados", "torre-andar-2.json"), JSON.stringify({
  nome: "torre-andar-2",
  descricao: `${sv.personagem.nome} na rua do ${andar}, no mundo-torre: o guardião do Andar 1 vencido, a primeira quest fechada com a fera viva no Andar 1 (o registo dela diz só o sítio, e a Torre repete o nome da feira em todo andar). O save real do fim da 29.ª sessão.`,
  receita: "origem: save real da vigésima nona sessão jogada (o fim, no Andar 2)",
  ls: { taverna_save_v1: JSON.stringify(sv) },
}));
console.log("GRAVOU estados/torre-andar-2.json");
