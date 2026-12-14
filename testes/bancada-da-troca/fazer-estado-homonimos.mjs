/* FAZ OS ESTADOS «homonimos-balcao», «homonimos-brasa» E «homonimos-escritorio» (13/12/2026, Pacote AN do lote da 21.ª, a 31.ª sessão:
   pessoa é identidade, também na conferência da pauta; e a lista do lugar não corta quem a lei pôs lá).
   A 31.ª, no Balcão do Degrau do Andar 1 (mundo-torre), tinha duas pessoas de mesmo primeiro nome no andar: «Ivarr»
   (escalador ferido, na Última Brasa) e «Ivarr da Urze» (catador de espólios, no Balcão do Degrau). A conferência da
   pauta tirou o ausente da lista de quem está cortando o começo do nome do presente («Ulric o Silencioso (trocador) da
   Urze (catador de espólios)»), e a lista cortou pela cauda o guardião do andar (Kolvar Cinza-Antiga, a Chave Viva).
   Os três estados saem de estados que já existem, com o herói mudado de sítio no mesmo andar/cidade — só o `lugar`
   (lugar.js#definirLugar, a mesma conta do jogo), o `sitio` do pouso de antes (o abrigo era o do sítio que ficou) e, na
   Torre, a hora: o save da 28.ª parou às 7h05, antes do turno de quem tem posto no andar (gente-por-dentro.js, a
   rotina), e às 10h a gente do posto está nele, como na 31.ª:
     homonimos-balcao     — do estado «guardiao» (o mundo da 31.ª): o herói no Balcão do Degrau, com Ivarr da Urze e
                            Ulric o Silencioso aqui, Ivarr na Última Brasa, e o guardião do andar de pé, às 10h;
     homonimos-brasa      — o mesmo andar e a mesma hora, com o herói na Última Brasa: o lado inverso (Ivarr aqui,
                            Ivarr da Urze no Balcão do Degrau);
     homonimos-escritorio — do estado «forte-do-rei» (terras abertas): o herói n'O Escritório Solitário, com Varek
                            Barba-Ruiva aqui e Varek da Foz, o Rei Sem Coroa n'O Arqueiro do Carvoeiro.
   Uso: node fazer-estado-homonimos.mjs   (lê estados/guardiao.json e estados/forte-do-rei.json; reescreve os três) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { definirLugar } = await import(pathToFileURL(path.join(AQUI, "..", "..", "src", "lugar.js")).href);

const ler = (nome) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", nome + ".json"), "utf8"));
const gravar = (nome, save, descricao, receita) => {
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita, ls: { taverna_save_v1: JSON.stringify(save) } }));
  console.log("GRAVOU estados/" + nome + ".json");
};
/* o herói muda de sítio dentro da mesma cidade/andar: o lugar novo, a mesma conta do jogo; o abrigo de antes fica para trás */
const noSitio = (estado, sitio, minuto) => {
  const sv = JSON.parse(ler(estado).ls.taverna_save_v1);
  const cidade = String(sv.cidadeAtual || "");
  if (!cidade || sv.jornada) throw new Error(`o estado «${estado}» não está parado numa cidade`);
  return { ...sv, lugar: definirLugar(sitio, { cidade, dia: Number(sv.dia) || 1, distancia: "dentro" }), sitio: null, ...(Number.isFinite(minuto) ? { minuto } : {}) };
};

const DEZ_HORAS = 600;
gravar("homonimos-balcao", noSitio("guardiao", "Balcão do Degrau", DEZ_HORAS),
  "O herói no Balcão do Degrau do Andar 1 (mundo-torre), com Gareth: Ivarr da Urze (catador de espólios) e Ulric o Silencioso aqui, Ivarr (escalador ferido) na Última Brasa, Dagon e Dagon Sem-Medo no Arco Pálido, e o guardião do andar (Kolvar Cinza-Antiga, a Chave Viva) de pé.",
  "do estado «guardiao» (o save real do fim da 28.ª), com o herói posto no Balcão do Degrau por fazer-estado-homonimos.mjs");
gravar("homonimos-brasa", noSitio("guardiao", "A Última Brasa", DEZ_HORAS),
  "O herói na Última Brasa do Andar 1 (mundo-torre), com Gareth, às 10h: Ivarr (escalador ferido) e Freya Filho da Névoa aqui, Ivarr da Urze no Balcão do Degrau, e o guardião do andar (Kolvar Cinza-Antiga, a Chave Viva) de pé.",
  "do estado «guardiao» (o save real do fim da 28.ª), com a hora posta nas 10h por fazer-estado-homonimos.mjs");
gravar("homonimos-escritorio", noSitio("forte-do-rei", "O Escritório Solitário"),
  "O herói com Kolvar n'O Escritório Solitário, em Forte do Rei (terras abertas): Varek Barba-Ruiva e Quilla o Silencioso aqui, Varek da Foz, o Rei Sem Coroa e Kael n'O Arqueiro do Carvoeiro, Jora e Jora Punho-de-Pedra na Ermida da Bigorna.",
  "do estado «forte-do-rei» (o save real do fim da 29.ª), com o herói posto n'O Escritório Solitário por fazer-estado-homonimos.mjs");
