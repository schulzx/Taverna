/* O SOCIAL SEM RISCO (18/12/2026, Pacote AU do lote da 21.ª, a 34.ª sessão — AU2, P1-17).
   «Sento num banco do balcão, peço água e fico um tempo calado» — o ouvido leu `esperar`, sem pessoa — e o pedido levou
   «[SOCIAL — RESOLVIDO PELO SISTEMA] … Falei com essa pessoa e CONSEGUI», a ficha ganhou «+17 XP · um risco
   enfrentado, e vencido», e a prosa abriu com «Se deixam convencer.». Três metades, três causas:
     1. o-mestre-vivo-no-jogo.js#oQueAconteceSemDado — o sim da conversa sem ninguém: agora só com alguém (a pessoa do
        elenco, `v.quem` ou o alvo do momento); sem ninguém, efeito "nenhum";
     2. feito-do-sistema.js (FEITO_DO_SISTEMA.fontes.teste.pede = "dado") — o teste do turno que veio sem dado
        (`semDado: true`, que o App marca no que acontece sem rolar e no concedido) não paga como risco vencido;
     3. motor/o-conferente-da-prosa.js — a linha do resultado não vai à frente sem teste de fato (`semDado`) nem, nas
        famílias que falam de alguém, sem alguém a quem atribuir.
   Cada classe com os pares: o teste com dado, com alguém, paga, julga e põe a linha como hoje.
   Nomes inventados para a suíte; nenhum da sessão. Roda de dentro de testes/. */
import { oQueAconteceSemDado } from "../src/o-mestre-vivo-no-jogo.js";
import { osFactosDoTurno, FEITO_DO_SISTEMA } from "../src/feito-do-sistema.js";
import { conferirAProsa, linhaDoResultado, O_CONFERENTE } from "../src/motor/o-conferente-da-prosa.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

sec("1. o sim da conversa é de alguém");
const PORQUES = ["dispostoCede", "medoCede", "alavanca"];
const SOCIAIS = ["convencer", "pedir_favor", "acalmar", "barganhar"];
let n = 0;
for (const porque of PORQUES) {
  for (const id of SOCIAIS) {
    const v = { tipo: "teste", id, social: { tamanho: "favor", cede: "um favor: abre a porta dos fundos", nunca: "nada além" }, dc: 12 };
    const sem = oQueAconteceSemDado(v, { porque }, { frase: "Fico encostado na parede, vendo a chuva cair" });
    t(`${id}/${porque} sem ninguém → narra-se, sem envelope, sem fechar`, sem.efeito === "nenhum" && !sem.envelope && sem.fecha === false, J(sem));
    if (n++ % 3 === 0) {
      /* os PARES: a mesma conta com alguém (pela pessoa, pelo quem, pelo alvo do momento) */
      const pP = oQueAconteceSemDado({ ...v, pessoa: { nome: "Tessaly Grão-Fino" } }, { porque });
      const pQ = oQueAconteceSemDado({ ...v, quem: "o barqueiro" }, { porque });
      const pA = oQueAconteceSemDado(v, { porque, alvo: "Dom Agenor" });
      t(`PAR ${id}/${porque}: com alguém, o sim da conversa, com o nome dele`, [pP, pQ, pA].every((x) => x.efeito === "social" && x.envelope.includes("CONSEGUI")) && pP.quem === "Tessaly Grão-Fino" && pA.quem === "Dom Agenor", J([pP.quem, pQ.quem, pA.quem]));
    }
  }
}
t("o curativo calmo não precisa de ninguém", oQueAconteceSemDado({ tipo: "teste", id: "estancar" }, { porque: "socorroCalmo" }).efeito === "socorro");
t("lixo não estoura", oQueAconteceSemDado(null, null).efeito === "nenhum" && oQueAconteceSemDado({ tipo: "teste", social: {}, dc: 3, pessoa: null }, { porque: "dispostoCede" }).efeito === "nenhum");

sec("2. o que passa sem dado não paga como risco vencido");
t("a tabela diz que o teste pede dado", FEITO_DO_SISTEMA.fontes.teste.pede === "dado");
const TESTES = [
  { desafio: "convencer", quem: "Tessaly" }, { desafio: "intimidar", quem: "o carcereiro" }, { desafio: "escalar" },
  { desafio: "pedir_favor", quem: "Dom Agenor" }, { desafio: "buscar" }, { desafio: "acalmar", quem: "a mula" },
];
for (const x of TESTES) {
  const semDado = osFactosDoTurno({ teste: { ...x, sucesso: true, semDado: true }, cidade: "Vau Baixo", lugar: "O Moinho" });
  const comDado = osFactosDoTurno({ teste: { ...x, sucesso: true }, cidade: "Vau Baixo", lugar: "O Moinho" });
  t(`${x.desafio}: sem dado, nada da fonte «teste»`, !semDado.some((f) => f.fonte === "teste"), J(semDado));
  t(`PAR ${x.desafio}: com dado, paga como hoje`, comDado.some((f) => f.fonte === "teste"), J(comDado));
}
{
  /* o passo que o teste sem dado achou continua a pagar pelo dele */
  const facto = { achado: { especie: "passo", quest: "a-ponte-cai", etapa: "saber-quem", id: "p1" } };
  const fs = osFactosDoTurno({ teste: { desafio: "buscar", sucesso: true, semDado: true, facto } });
  t("o passo achado sem dado ainda é passo", fs.some((f) => f.fonte === "passo") && !fs.some((f) => f.fonte === "teste"), J(fs));
}

sec("3. a frase pronta da conferência: só com teste de fato e alguém a quem atribuir");
const base = (x) => ({ cena: { pessoas: [{ nome: "Tessaly Grão-Fino", papel: "moleira" }] }, heroi: "Brann", turno: 12, posses: [], estado: { personagem: { nome: "Brann", inventario: [], equipado: {} } }, pagou: null, falas: {}, ...x });
const PROSA = "A chuva bate no telhado. Você fica onde está, e o barulho da sala sobe e desce.";
const FAMILIAS = ["convencer", "intimidar", "enganar", "ler_pessoa"];
for (const fam of FAMILIAS) {
  t(`${fam}: sem ninguém a quem atribuir, nenhuma linha pronta`, linhaDoResultado(fam, true, "") === "" && linhaDoResultado(fam, false, "") === "");
  t(`PAR ${fam}: com alvo sem nome, a forma impessoal de hoje`, linhaDoResultado(fam, true, "o barqueiro") === O_CONFERENTE.resultado[fam].okSem);
  t(`PAR ${fam}: com nome, o nome`, linhaDoResultado(fam, true, "Tessaly").includes("Tessaly"));
  const r = conferirAProsa(PROSA, base({ frase: "Sento e fico calado, olhando o fogo", teste: { sucesso: true, desafio: "convencer", semDado: true }, familia: fam }));
  t(`${fam}: o teste sem dado não põe linha à frente, e a prosa fica como veio`, r.frente === "" && r.narrativa === PROSA, J([r.frente, r.narrativa]));
}
{
  /* PAR: o teste com dado, com alguém, que a prosa não trata — a linha vem à frente, como hoje */
  const r = conferirAProsa(PROSA, base({ frase: "Convenço a Tessaly a me deixar dormir no celeiro", alvo: "Tessaly Grão-Fino", teste: { sucesso: true, desafio: "convencer" }, familia: "convencer" }));
  t("PAR: o teste rolado, com alvo, põe «… se deixa convencer.» à frente", r.frente === "Tessaly Grão-Fino se deixa convencer." && r.narrativa.startsWith(r.frente), J(r.frente));
  /* as famílias que não falam de alguém (a busca, a escalada) continuam a pôr a linha sem alvo */
  const b = conferirAProsa(PROSA, base({ frase: "Reviro os sacos de farinha", teste: { sucesso: false, desafio: "buscar" }, familia: "procurar" }));
  t("PAR: a busca rolada sem alvo diz o resultado", b.frente === O_CONFERENTE.resultado.procurar.falha, J(b.frente));
  const bs = conferirAProsa(PROSA, base({ frase: "Reviro os sacos de farinha", teste: { sucesso: true, desafio: "buscar", semDado: true }, familia: "procurar" }));
  t("a busca que passou sem dado também não ganha linha pronta", bs.frente === "", J(bs.frente));
}

console.log(`\n${ok} ok, ${mal} mal`);
if (mal) process.exit(1);
