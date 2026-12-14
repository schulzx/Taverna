/* FAZ O ESTADO «mao-balanca» (13/12/2026, Pacote AM do lote da 21.ª: o que sai da mão se confirma).
   A bancada precisa de uma mochila com dois itens de nome próximo — o erro de leitura que a confirmação da entrega
   cobre é o do item errado entre dois parecidos, e nenhum estado gravado tem isso. Sai do estado «balanca» (o mercado
   de Rio do Martelo, Cornelius e Prudence em cena, Lavinia no grupo), com duas facas a mais na mochila do herói — o
   mesmo formato do item que já está lá (o nome como texto, a miudeza). Nada mais muda.
   Uso: node fazer-estado-o-que-sai-da-mao.mjs   (lê estados/balanca.json; escreve estados/mao-balanca.json) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (nome) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", nome + ".json"), "utf8"));
const base = ler("balanca");
const sv = JSON.parse(base.ls.taverna_save_v1);
const p = sv.personagem || {};
const MAIS = ["Faca de esfolar", "Faca de pão"];
const inventario = [...(Array.isArray(p.inventario) ? p.inventario : []), ...MAIS];
const save = { ...sv, personagem: { ...p, inventario } };
const nome = "mao-balanca";
fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({
  nome,
  descricao: `${base.descricao} Na mochila, além do que havia: ${MAIS.join(" e ")} (dois itens de nome próximo).`,
  receita: `de «balanca»: a mochila do herói com ${MAIS.join(" e ")} a mais (fazer-estado-o-que-sai-da-mao.mjs)`,
  ls: { ...base.ls, taverna_save_v1: JSON.stringify(save) },
}));
console.log("GRAVOU estados/" + nome + ".json");
