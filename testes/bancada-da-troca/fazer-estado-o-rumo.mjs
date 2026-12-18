/* FAZ OS ESTADOS DO RUMO (18/12/2026, Pacote AU do lote da 21.ª, a 34.ª sessão: o rumo não traz à cena quem a ficha
   diz que está longe). Na 34.ª o rumo disse «Freya, ali mesmo, puxa o assunto… já está em cena» no turno em que o herói
   saiu da Última Brasa, e «Edric, que já está ali» num turno parado em terras abertas, com a mesma pauta a dizer que
   nenhum dos dois estava ali. O rumo só põe uma pessoa em cena no degrau da escuta (escuta.js#ESCADA_DA_ESCUTA), e o
   degrau depende de quantos turnos o herói anda sem tocar o fio: os estados saem de estados que já existem, só com
   `escuta.semAvanco` posto no degrau que se quer medir (o resto do save, tal e qual):
     rumo-brasa-vem   — «homonimos-brasa» (Última Brasa, com Freya — a pista do fio — aqui e nomeada na última fala),
                        no degrau «vem buscar» (7);
     rumo-brasa-sinal — o mesmo, no degrau «sinal» (4);
     rumo-balcao-vem  — «homonimos-balcao» (Balcão do Degrau; Freya na Última Brasa, nomeada na última fala), no «vem
                        buscar»: o turno parado;
     rumo-forte-sinal — «forte-do-rei» (terras abertas: Edric, o da abertura, na Oficina Alegre), no «sinal».
   Uso: node fazer-estado-o-rumo.mjs   (lê os três estados de origem; reescreve os quatro) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ler = (nome) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", nome + ".json"), "utf8"));
const noDegrau = (estado, semAvanco) => {
  const sv = JSON.parse(ler(estado).ls.taverna_save_v1);
  return { ...sv, escuta: { ...(sv.escuta || {}), semAvanco } };
};
const gravar = (nome, save, descricao, receita) => {
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita, ls: { taverna_save_v1: JSON.stringify(save) } }));
  console.log("GRAVOU estados/" + nome + ".json");
};

gravar("rumo-brasa-vem", noDegrau("homonimos-brasa", 7),
  "O herói na Última Brasa do Andar 1 (mundo-torre), com Gareth, às 10h: Freya Filho da Névoa (a pista do fio) aqui e nomeada na última fala; sete turnos sem tocar o fio (o rumo no degrau «vem buscar»).",
  "do estado «homonimos-brasa», com escuta.semAvanco = 7 por fazer-estado-o-rumo.mjs");
gravar("rumo-brasa-sinal", noDegrau("homonimos-brasa", 4),
  "O herói na Última Brasa do Andar 1 (mundo-torre), com Gareth, às 10h: Freya Filho da Névoa (a pista do fio) aqui e nomeada na última fala; quatro turnos sem tocar o fio (o rumo no degrau «sinal»).",
  "do estado «homonimos-brasa», com escuta.semAvanco = 4 por fazer-estado-o-rumo.mjs");
gravar("rumo-balcao-vem", noDegrau("homonimos-balcao", 7),
  "O herói no Balcão do Degrau do Andar 1 (mundo-torre), com Gareth: Freya Filho da Névoa (a pista do fio) na Última Brasa, nomeada na última fala; sete turnos sem tocar o fio (o rumo no degrau «vem buscar»).",
  "do estado «homonimos-balcao», com escuta.semAvanco = 7 por fazer-estado-o-rumo.mjs");
gravar("rumo-forte-sinal", noDegrau("forte-do-rei", 4),
  "Falk com Kolvar n'O Arqueiro do Carvoeiro, em Forte do Rei (terras abertas): Edric (o da abertura) na Oficina Alegre; quatro turnos sem tocar o fio (o rumo no degrau «sinal»).",
  "do estado «forte-do-rei», com escuta.semAvanco = 4 por fazer-estado-o-rumo.mjs");
