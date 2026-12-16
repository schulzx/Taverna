/* teste-a-pauta-que-cabe.mjs (15/12/2026, Pacote AQ do lote da 21.ª — «a pauta que cabe»)

   A pauta de um turno calmo chegava cheia só com o que tem prio até 2,25, e ficava de fora, todo turno, o que conduz
   a história (o rumo, o fecho, o coração). Esta suíte prova:
     1. O CORTE EM DADOS (pauta.js#oCorteDaPauta): o que ele diz que entrou é, linha a linha, o que o texto leva — a
        medida conta pelo mesmo corte que vai ao Narrador;
     2. A MEDIDA (testes/medir-o-corte-da-pauta.mjs) corre em Node sobre os estados da bancada e diz, por secção, o
        que ficou de fora. */
import { oCorteDaPauta, textoDaPauta, TETO_DA_PAUTA, CUSTO_POR_LINHA, garantirPauta } from "../src/pauta.js";
import { aPautaCalma, aMedidaDoCorte, aFolga, osTurnos, osEstadosDaBancada, A_MEDIDA_DA_PAUTA } from "./medir-o-corte-da-pauta.mjs";

let ok = 0, mal = 0;
const t = (nome, cond, info) => { let v = false; try { v = typeof cond === "function" ? !!cond() : !!cond; } catch (e) { v = false; info = String(e && e.message); } if (v) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (info !== undefined ? "  → " + (typeof info === "string" ? info : JSON.stringify(info)) : "")); } };
const sec = (s) => console.log("\n" + s);
/* o que a medida imprime de passagem (a conferência da pauta deixa o registro dela no console) não suja a saída */
const _info = console.info; console.info = () => {};

sec("1. O corte em dados é o corte do texto");
{
  /* uma pauta inventada que passa do teto: o lugar, cinco vetos, o rumo, o fecho e a decoração */
  const p = garantirPauta({
    onde: ["na Forja Velha, dentro de Vau Alto", "⌖ C4 12,0 · 40,0", "comporta: correr, cercar, gritar por socorro"],
    naoPode: ["a".repeat(300), "b".repeat(250), "c".repeat(200), "d".repeat(120)],
    rumo: ["reaja primeiro ao que eu fiz, na cara de quem está"], fecho: ["termine numa pergunta de alguém em cena"],
    economia: ["e".repeat(290)], antes: ["f".repeat(140)],
  });
  const c = oCorteDaPauta(p, { turno: 7 });
  const tx = textoDaPauta(p, { turno: 7 });
  t("a cabeça do corte é a do texto", tx.startsWith(c.cabeca));
  t("toda linha que o corte diz dentro está no texto, e toda que diz fora não está", c.cand.every((x) => x.dentro === tx.includes(x.texto)));
  t("o gasto é a cabeça mais o custo de quem entrou, e não passa do teto", c.gasto === c.cabeca.length + c.cand.filter((x) => x.dentro).reduce((a, x) => a + x.custo, 0) && c.gasto <= TETO_DA_PAUTA);
  t("o custo de uma linha é o texto mais CUSTO_POR_LINHA", c.cand.every((x) => x.custo === x.texto.length + CUSTO_POR_LINHA) && CUSTO_POR_LINHA === 14);
  t("a pauta passa do teto (o corte morde)", c.cand.some((x) => !x.dentro));
  t("o teto vem do TETO_DA_PAUTA, e um teto menor corta mais", oCorteDaPauta(p, { teto: 900 }).cand.filter((x) => x.dentro).length < c.cand.filter((x) => x.dentro).length);
  t("a pauta vazia dá o texto vazio", textoDaPauta({}) === "" && textoDaPauta(null) === "");
  const folga = aFolga(p, 7, 2.42);
  t("a folga antes do rumo é o teto menos a cabeça e o que corta antes dele", folga === TETO_DA_PAUTA - c.cabeca.length - c.cand.filter((x) => x.prio < 2.42 && x.dentro).reduce((a, x) => a + x.custo, 0));
}

sec("2. A medida corre em Node sobre os estados da bancada");
const turnos = await osTurnos("bancada");
const M = aMedidaDoCorte(turnos);
{
  const nEst = osEstadosDaBancada().length;
  t(`os ${nEst} estados da bancada dão ${A_MEDIDA_DA_PAUTA.frases.length} turnos calmos cada`, turnos.length === nEst * A_MEDIDA_DA_PAUTA.frases.length && nEst >= 30, turnos.length);
  t("todo turno calmo leva A MÃO (o fecho sem troca) e o NÃO PODE", M.porSecao.mao.candidata === M.n && M.porSecao.mao.fora === 0 && M.porSecao.naoPode.candidata === M.n);
  t("a medida é determinística (duas corridas, a mesma tabela)", JSON.stringify(aMedidaDoCorte(turnos)) === JSON.stringify(M));
  const torre = aPautaCalma(A_MEDIDA_DA_PAUTA.torre, A_MEDIDA_DA_PAUTA.frases[0]);
  t("o turno calmo da Torre é montado e passa do teto (é o caso medido três vezes)", torre && oCorteDaPauta(torre, { turno: 20 }).cand.some((x) => !x.dentro));
  t("as secções que conduzem a história são candidatas e a medida conta quantas entram", A_MEDIDA_DA_PAUTA.conduzem.every((id) => M.porSecao[id] && Number.isFinite(M.conduzem[id])));
  /* 15/12 (etapa B, pauta.js#A_HISTORIA_RESGATADA): a meta do orçamento da história — rumo, fecho e coração em
     ≥ 90% dos turnos calmos em que são candidatos (antes do orçamento: 57/96, 54/96, 3/42) */
  t("rumo, fecho e coração entram em ≥ 90% dos turnos calmos em que são candidatos", A_MEDIDA_DA_PAUTA.conduzem.every((id) => M.conduzem[id] >= 0.9 * M.porSecao[id].candidata), M.conduzem);
}

console.info = _info;
console.log(`\na pauta que cabe: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
