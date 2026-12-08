/* FAZ O ESTADO «andar-dois» (08/12/2026, Pacote AJ do lote da 21.ª: todo destino dito acaba na tela).
   A 29.ª sessão subiu do Andar 1 ao Andar 2 da Torre e achou ali o defeito da classe: o andar tem uma banca e não
   tem sítio de mercado, e a frase de ir a um tipo de lugar que o sistema não tem como sítio caiu no envelope que só o
   Narrador lê — nenhum cartão, nenhuma recusa na tela. Este estado SAI DO SAVE DO FIM DA 29.ª (Cedric e Gareth no
   Andar 2, na praça do andar, sem sítio aberto; o guardião do Andar 1 vencido e o do Andar 2 vivo; a segunda quest
   da espinha vinte andares acima), byte a byte, como o jogo o gravou.
   Uso: node fazer-estado-andar-dois.mjs <save.json>   (o valor de localStorage.taverna_save_v1; reescreve o estado) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const origem = process.argv[2];
if (!origem) { console.error("uso: node fazer-estado-andar-dois.mjs <save.json>"); process.exit(1); }
let sv = JSON.parse(fs.readFileSync(origem, "utf8"));
if (typeof sv === "string") sv = JSON.parse(sv);
if (!sv.mundo || sv.mundo.molde !== "torre") { console.error("o save não é de um mundo-torre"); process.exit(1); }
const andar = String(sv.cidadeAtual || "");
if (!andar || sv.jornada) { console.error("o save não está parado num andar"); process.exit(1); }

const nome = "andar-dois";
fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({
  nome,
  descricao: `${sv.personagem.nome} no ${andar}, no mundo-torre (lei do guardião), na praça do andar: há banca e não há sítio de mercado; o guardião do andar de baixo vencido, a segunda quest da espinha andares acima. O save real do fim da 29.ª sessão.`,
  receita: "origem: save real da vigésima nona sessão jogada (o fim, no Andar 2)",
  ls: { taverna_save_v1: JSON.stringify(sv) },
}));
console.log("GRAVOU estados/" + nome + ".json");
