/* FAZ OS ESTADOS «vez-torre-35» E «vez-praca-35» (22/12/2026, Pacote AV do lote da 21.ª: a vez do ator responde a
   quem o jogador fala, P1-22). Na 35.ª sessão, nas duas campanhas, falar com o companheiro («Gareth, me conta de onde
   você veio…», «Kolvar, o que você acha desta praça…») dava «[a vez] porque: falouComOutro»: a pessoa com quem se falou
   não era achada entre quem está, e o ator perdia a vez justamente quando o jogador lhe dava a palavra. Estes dois
   estados SAEM DOS SAVES DO FIM DA 35.ª, byte a byte (só a chave do save; o resto do localStorage é do jogo):
     vez-torre-35  — Cedric no Balcão do Degrau (Andar 1), com Gareth Cinza-Antiga no grupo;
     vez-praca-35  — Falk na Praça da Viúva (Forte Rasa), com Kolvar no grupo.
   Uso: node fazer-estado-vez-35.mjs <save-torre-fim.json> <save-b-fim.json>
        (cada um é o localStorage inteiro, um objeto chave→texto; reescreve os dois estados) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [torre, praca] = process.argv.slice(2);
if (!torre || !praca) { console.error("uso: node fazer-estado-vez-35.mjs <save-torre-fim.json> <save-b-fim.json>"); process.exit(1); }

const oSave = (arquivo) => {
  const ls = JSON.parse(fs.readFileSync(arquivo, "utf8"));
  const sv = typeof ls.taverna_save_v1 === "string" ? JSON.parse(ls.taverna_save_v1) : null;
  if (!sv || !sv.personagem) { console.error("sem taverna_save_v1 em " + arquivo); process.exit(1); }
  if (!Array.isArray(sv.personagem.grupo) || !sv.personagem.grupo.length) { console.error("o save não tem companheiro: " + arquivo); process.exit(1); }
  return sv;
};
const gravar = (nome, sv, receita) => {
  const comp = sv.personagem.grupo.map((g) => g && g.nome).filter(Boolean).join(", ");
  const onde = (sv.lugar && sv.lugar.nome ? sv.lugar.nome + " (" + sv.cidadeAtual + ")" : sv.cidadeAtual) || "?";
  const descricao = `${sv.personagem.nome} em ${onde}, com ${comp} no grupo. O save real do fim da 35.ª sessão.`;
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita, ls: { taverna_save_v1: JSON.stringify(sv) } }));
  console.log("GRAVOU estados/" + nome + ".json");
};
gravar("vez-torre-35", oSave(torre), "origem: save real da trigésima quinta sessão jogada (campanha A, a Torre, o fim)");
gravar("vez-praca-35", oSave(praca), "origem: save real da trigésima quinta sessão jogada (campanha B, terras abertas, o fim)");
