/* ============================================================
   O MESMO NOME — quem só partilha o nome com a gente da quest não é parente
   dela (03/12/2026, o lote da 21.ª sessão jogada · Pacote C) — src/o-mesmo-nome.js

   A 21.ª sessão (campanha A, T30): a quest procurava Brigid da Urze, em
   Ponta do Cão; em Cabo do Contrabando, o taverneiro da base chamava-se Kael
   da Urze. O gerador de nomes repete sobrenomes (a lista é curta, e o mundo é
   grande), e os dois entraram no mesmo envelope. O jogador perguntou se eram
   parentes; o Narrador disse que sim («Brigid é minha irmã… volta ao
   trapiche») e mandou-o esperar num cais onde ela nunca vai estar. O sistema
   não tinha laço nenhum entre os dois — e não disse nada.

   A CLASSE: dois nomes iguais por acaso, no mesmo envelope, viram um laço
   que ninguém decidiu. Mudar o gerador mudaria o nome de gente que já está
   nos saves; o conserto é no envelope: quando quem está em cena partilha o
   sobrenome (ou o primeiro nome) com alguém da quest e não é essa pessoa, o
   NÃO PODE ganha o veto — o laço não existe, e a coincidência não é pista.

     osNomesQueSeCruzam(emCena, daQuest) → [{ a, b, por: "sobrenome"|"nome" }]
     vetosDoMesmoNome(emCena, daQuest) → [linha de NÃO PODE] (≤ teto)

   PURO E DETERMINÍSTICO; o null e o lixo dão [].
   ============================================================ */
import { EPITETO } from "./npcs.js";

/* `minimo`: letras que um pedaço de nome precisa para contar (um «Bo» não é
   sobrenome de ninguém); `teto`: vetos por turno (o NÃO PODE é de todos);
   `veto`: a linha, por âncora — {A} quem está aqui, {B} a pessoa da quest. */
export const O_MESMO_NOME = Object.freeze({
  minimo: 3,
  teto: 2,
  veto: Object.freeze({
    sobrenome: "dar a {A} parentesco ou laço com {B}: o sobrenome igual é acaso, e {A} não sabe de {B} mais do que qualquer um",
    nome: "confundir {A} com {B}: são duas pessoas, e só o nome é igual",
  }),
});

const sem = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const nomeDe = (x) => (typeof x === "string" ? x : x && typeof x === "object" && typeof x.nome === "string" ? x.nome : "");
const PARTICULAS = new Set(EPITETO.abre);

/* o primeiro nome e o sobrenome (o resto, sem as partículas): «Kael da Urze» → kael, urze */
function partes(nome) {
  const ws = sem(nome).split(" ").filter(Boolean);
  if (ws.length < 1) return null;
  const resto = ws.slice(1).filter((w) => !PARTICULAS.has(w)).join(" ");
  return { inteiro: ws.join(" "), primeiro: ws[0], sobrenome: resto };
}

export function osNomesQueSeCruzam(emCena, daQuest) {
  try {
    const A = (Array.isArray(emCena) ? emCena : []).map(nomeDe).filter((n) => n.trim());
    const B = (Array.isArray(daQuest) ? daQuest : []).map(nomeDe).filter((n) => n.trim());
    const out = [];
    const visto = new Set();
    for (const a of A) {
      const pa = partes(a);
      if (!pa) continue;
      for (const b of B) {
        const pb = partes(b);
        if (!pb || pa.inteiro === pb.inteiro) continue;
        /* o nome curto de quem está na quest («Brigid» por «Brigid da Urze») é a mesma pessoa */
        if (!pa.sobrenome || !pb.sobrenome) continue;
        const por = pa.sobrenome === pb.sobrenome && pa.sobrenome.length >= O_MESMO_NOME.minimo ? "sobrenome"
          : pa.primeiro === pb.primeiro && pa.primeiro.length >= O_MESMO_NOME.minimo ? "nome" : "";
        if (!por) continue;
        const k = `${pa.inteiro}|${pb.inteiro}`;
        if (visto.has(k)) continue;
        visto.add(k);
        out.push(Object.freeze({ a: a.trim(), b: b.trim(), por }));
      }
    }
    return out;
  } catch { return []; }
}

export function vetosDoMesmoNome(emCena, daQuest) {
  return osNomesQueSeCruzam(emCena, daQuest).slice(0, O_MESMO_NOME.teto)
    .map((x) => O_MESMO_NOME.veto[x.por].replace(/\{A\}/g, x.a).replace(/\{B\}/g, x.b));
}
