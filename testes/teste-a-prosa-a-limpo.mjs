/* teste-a-prosa-a-limpo.mjs — Lote L das correções da 19.ª sessão (01/12/2026)

   A classe: quem limpa a prosa age DEPOIS de ela ser publicada. A 19.ª
   sessão viu «Tu queres apertar» na tela com a suíte do trato verde: a
   peça funcionava, e a fiação a punha depois da tela.

   Por isso esta suíte prova duas coisas:
   §1–§3 a peça (src/a-prosa-a-limpo.js): a tabela, a limpeza, a porta das
         mensagens, a imutabilidade, o determinismo;
   §4    a FIAÇÃO, rodando o código do próprio App: a porta da tela
         (`pushMsgs`) e o soltar do portão (`liberarPortao`) são recortados
         do App.jsx e executados com refs de mentira — a fala do Mestre que
         entra crua sai limpa no relato, pelos dois caminhos;
   §5    a catraca: nenhuma fala do Mestre nasce fora da entrega do motor,
         ninguém escreve no relato por fora da porta (só as reposições de
         lista inteira, nomeadas), e o histórico lê o mesmo limpador. */
import fs from "node:fs";
import { OS_QUE_LIMPAM, AUTORES_DA_PROSA, aProsaALimpo, asFalasALimpo } from "../src/a-prosa-a-limpo.js";
import { oTratoPorVoce, asMarcasDoTrato } from "../src/o-trato-por-voce.js";
import { aEntrega } from "../src/motor/entrega-do-turno.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? "  → " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

/* casos que NÃO são os da sessão (as três falas da 19.ª ficam fora de propósito) */
const CRUAS = [
  "Tu sabes que a porta range. Se quiseres, a tua lanterna ainda tem óleo.",
  "— Não te preocupes — diz o ferreiro. — Tens o meu martelo contigo.",
  "Estás à beira do poço, e o teu fôlego embaça o ar frio.",
];

sec("§1 a tabela");
{
  t("há limpadores, cada um com nome e função", OS_QUE_LIMPAM.length >= 1 && OS_QUE_LIMPAM.every((l) => typeof l.nome === "string" && l.nome && typeof l.limpar === "function"));
  t("o trato por você é um deles", OS_QUE_LIMPAM.some((l) => l.limpar === oTratoPorVoce));
  t("a tabela é congelada", Object.isFrozen(OS_QUE_LIMPAM) && OS_QUE_LIMPAM.every((l) => Object.isFrozen(l)));
  t("o Mestre é autor de prosa; o sistema não", AUTORES_DA_PROSA.includes("mestre") && !AUTORES_DA_PROSA.includes("sistema") && !AUTORES_DA_PROSA.includes("jogador"));
}

sec("§2 a peça");
{
  for (const c of CRUAS) {
    const l = aProsaALimpo(c);
    t("sem marca de «tu»: " + c.slice(0, 32), asMarcasDoTrato(l).length === 0, l);
    t("idempotente: " + c.slice(0, 32), aProsaALimpo(l) === l);
  }
  t("o que não é string volta tal qual", aProsaALimpo(null) === null && aProsaALimpo(undefined) === undefined && aProsaALimpo(7) === 7 && aProsaALimpo("") === "");
  t("prosa já limpa não muda", aProsaALimpo("Você empurra a porta, e ela cede.") === "Você empurra a porta, e ela cede.");
  const r0 = aProsaALimpo(CRUAS[0]);
  t("mesma entrada, mesma saída", Array.from({ length: 200 }, () => aProsaALimpo(CRUAS[0])).every((x) => x === r0));
}

sec("§3 a porta das mensagens");
{
  const entra = [
    { autor: "jogador", texto: "tu sabes onde fica?" },
    { autor: "mestre", texto: CRUAS[1], onde: "a forja" },
    { autor: "sistema", texto: "🎲 Percepção 14" },
  ];
  const sai = asFalasALimpo(entra);
  t("a fala do Mestre sai limpa", asMarcasDoTrato(sai[1].texto).length === 0, sai[1].texto);
  t("os outros campos da mensagem ficam", sai[1].onde === "a forja" && sai[1].autor === "mestre");
  t("a frase do jogador não se toca (é dele)", sai[0] === entra[0]);
  t("a linha do sistema não se toca", sai[2] === entra[2]);
  t("imutável: a original continua crua", entra[1].texto === CRUAS[1] && sai[1] !== entra[1]);
  const limpas = [{ autor: "mestre", texto: "Você chega." }];
  t("sem troca, volta a mesma lista", asFalasALimpo(limpas) === limpas);
  t("lixo não lança", asFalasALimpo(null) === null && Array.isArray(asFalasALimpo([null, 3, { autor: "mestre" }])));
}

/* ---------------- §4 a fiação, com o código do App ---------------- */
const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
/* recorta `const nome = <início>` até o fecho dado (a primeira ocorrência depois) */
function recortar(inicio, fecho) {
  const i = APP.indexOf(inicio);
  if (i < 0) throw new Error("nao achei: " + inicio);
  const f = APP.indexOf(fecho, i);
  if (f < 0) throw new Error("sem fecho: " + inicio);
  return APP.slice(i, f + fecho.length);
}

sec("§4 a fiação: a porta da tela e o portão, rodando o código do App");
{
  const corpoPush = recortar("const pushMsgs = useCallback((novas) => {", "}, []);");
  const corpoLib = recortar("const liberarPortao = (texto, extras = []) => {", "\n  };");
  const mundo = {
    mensagensRef: { current: [] }, seguraRef: { current: null }, entregaRef: { current: null }, portaoRef: { current: null },
    ultimaFraseDoJogadorRef: { current: "" }, estampaDaSessaoRef: { current: {} }, combateRef: { current: null }, fechoDaLutaRef: { current: null },
    /* 03/12 (Pacote M): o pushMsgs passou a ler a fala esperada (a linha do sistema que chega antes da fala de quem
       joga desce para depois dela) — o mundo do recorte ganha o ref, vazio: o caminho desta suíte não muda */
    falaEsperadaRef: { current: null },
    vistas: [],
  };
  const fabrica = new Function(
    "M", "asFalasALimpo",
    `const { mensagensRef, seguraRef, entregaRef, portaoRef, ultimaFraseDoJogadorRef, estampaDaSessaoRef, combateRef, fechoDaLutaRef, falaEsperadaRef } = M;
     const aFalaAntesDasLinhas = () => null;
     const useCallback = (f) => f;
     const calou = () => {};
     const noRegistro = () => {}; const anotarAJogada = () => {}; const guardarOFio = () => {}; const acompanharALuta = () => {};
     const carimbarALuta = (n) => n;
     const setMensagens = (l) => { M.vistas.push(l); };
     ${corpoPush.replace("}, []);", "}, []);")}
     ${corpoLib}
     return { pushMsgs, liberarPortao };`);
  const { pushMsgs, liberarPortao } = fabrica(mundo, asFalasALimpo);

  /* o caminho comum: a entrega do motor publica agora */
  const ent = aEntrega({ narrativa: CRUAS[2], msgs: ["Você ganhou 3 de XP."], portao: [] });
  t("a entrega não segura sem portão", ent.segurar === false);
  pushMsgs(ent.linhas);
  const naTela = mundo.vistas[mundo.vistas.length - 1] || [];
  const doMestre = naTela.find((m) => m.autor === "mestre");
  t("a fala do Mestre chega à tela limpa (caminho comum)", doMestre && asMarcasDoTrato(doMestre.texto).length === 0, doMestre && doMestre.texto);
  t("o relato guardado é o mesmo da tela", mundo.mensagensRef.current === naTela);

  /* o caminho do portão: a entrega segura, o conserto devolve um texto ainda com «tu» */
  mundo.mensagensRef.current = []; mundo.vistas.length = 0;
  const ent2 = aEntrega({ narrativa: CRUAS[0], msgs: [], portao: [{ regra: "x" }] });
  t("a entrega segura com portão", ent2.segurar === true);
  mundo.seguraRef.current = []; mundo.entregaRef.current = ent2.linhas; mundo.portaoRef.current = [{ regra: "x" }];
  pushMsgs([{ autor: "sistema", texto: "linha presa" }]);
  t("enquanto o portão segura, nada chega à tela", mundo.vistas.length === 0 && mundo.seguraRef.current.length === 1);
  liberarPortao("Tu vês a cripta, e a tua tocha treme. " + CRUAS[1]);
  const depois = mundo.mensagensRef.current;
  const m2 = depois.find((m) => m.autor === "mestre");
  t("o texto reescrito pelo portão chega à tela", m2 && /cripta/.test(m2.texto));
  t("e chega limpo", m2 && asMarcasDoTrato(m2.texto).length === 0, m2 && m2.texto);
  t("a linha presa sai depois da fala", depois[depois.length - 1].texto === "linha presa");
  /* desistência do portão: o original vai à tela, e vai limpo */
  mundo.mensagensRef.current = []; mundo.seguraRef.current = []; mundo.entregaRef.current = aEntrega({ narrativa: CRUAS[2], msgs: [], portao: [1] }).linhas; mundo.portaoRef.current = [1];
  liberarPortao(CRUAS[2], ["aviso"]);
  const m3 = mundo.mensagensRef.current.find((m) => m.autor === "mestre");
  t("a desistência do portão também chega limpa", m3 && asMarcasDoTrato(m3.texto).length === 0, m3 && m3.texto);
}

sec("§5 a catraca: nada publica por fora da porta");
{
  /* toda fala do Mestre nasce na entrega do motor — um publicador novo que
     montasse { autor: "mestre" } noutro sítio escaparia da porta */
  const ler = (d) => fs.readdirSync(new URL(d, import.meta.url)).filter((f) => /\.(js|jsx)$/.test(f)).map((f) => [d + f, fs.readFileSync(new URL(d + f, import.meta.url), "utf8")]);
  const fontes = [...ler("../src/"), ...ler("../src/motor/")];
  const nascem = fontes.flatMap(([f, s]) => (s.match(/autor:\s*["']mestre["']/g) || []).map(() => f));
  t("a fala do Mestre nasce num sítio só (aEntrega)", nascem.length === 1 && nascem[0] === "../src/motor/entrega-do-turno.js", JSON.stringify(nascem));
  /* no App, a lista do relato só se escreve pela porta (o append de pushMsgs)
     ou por REPOSIÇÃO de lista inteira, que não traz fala nova: o recibo que
     troca uma mensagem por cópia, o turno desfeito, a campanha nova, o save
     carregado. Uma escrita nova aqui tem de passar pela porta ou entrar
     nesta lista com o motivo. */
  const REPOSICOES = [
    "if (nova && nova !== mensagensRef.current) { mensagensRef.current = nova; setMensagens(nova); }",
    "mensagensRef.current = Array.isArray(r.mensagens) ? r.mensagens : mensagensRef.current; setMensagens(mensagensRef.current);",
    "mensagensRef.current = []; setMensagens([]);",
    "mensagensRef.current = Array.isArray(sv.mensagens) ? sv.mensagens : [];",
    /* 03/12 (Pacote M): a fala antes das linhas — dentro da porta, a linha do sistema que entrou antes da fala de
       quem joga sai do relato e volta nas novas, logo depois da fala; nada novo entra por aqui, e o append da porta
       publica a seguir */
    "if (r) { mensagensRef.current = r.lista; novas = r.novas; }",
  ];
  const escritas = (APP.match(/mensagensRef\.current = /g) || []).length;
  const daPorta = (APP.match(/mensagensRef\.current = \[\.\.\.mensagensRef\.current, \.\.\.novas\];/g) || []).length;
  t("cada reposição nomeada existe uma vez", REPOSICOES.every((r) => APP.split(r).length - 1 === 1), JSON.stringify(REPOSICOES.map((r) => APP.split(r).length - 1)));
  t("nenhuma escrita no relato fora da porta e das reposições", escritas === daPorta + REPOSICOES.length && daPorta === 1, JSON.stringify({ escritas, daPorta }));
  /* na porta, a limpeza vem antes de guardar (portão) e antes de desenhar */
  const corpo = recortar("const pushMsgs = useCallback((novas) => {", "}, []);");
  const iLimpa = corpo.indexOf("novas = asFalasALimpo(novas)");
  t("na porta, a limpeza antes do portão e da tela", iLimpa > 0 && iLimpa < corpo.indexOf("if (seguraRef.current)") && iLimpa < corpo.indexOf("mensagensRef.current = [...mensagensRef.current"));
  t("na porta, dentro de calou", /try \{ novas = asFalasALimpo\(novas\); \} catch \(e\) \{ calou\(/.test(corpo));
  /* o histórico lê o mesmo limpador, e antes de ser montado */
  const iHist = APP.indexOf("narrativaFinal = aProsaALimpo(narrativaFinal)");
  t("o histórico passa pelo mesmo limpador, antes de ser montado", iHist > 0 && iHist < APP.indexOf("const histFinal = [...base"));
  t("a crônica também", /textoDaCronica = aProsaALimpo\(textoDaCronica\)/.test(APP));
  t("o liberar do portão publica só pela porta", /pushMsgs\(\[\.\.\.linhas/.test(recortar("const liberarPortao = (texto, extras = []) => {", "\n  };")));
}

console.log(`\n${ok} ok, ${mal} falhas`);
if (mal) process.exit(1);
