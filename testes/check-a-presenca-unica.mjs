/* A CATRACA DA PRESENÇA ÚNICA (08/12/2026, Pacote AI do lote da 21.ª — a 29.ª sessão, AI1: a troca deu como ausente quem
   a tela mostra). Lê o código do App.jsx, e não texto: o mesmo @babel/parser que o Vite já traz.

   A CLASSE. Há uma presença só (quem-esta-aqui.js#aPresencaUnica, App#presencaAgora), e quem a tela mostra em cena
   nunca é ausente para porta nenhuma. Na 29.ª a troca respondeu «Freya… não está aqui» com o chip «Em cena: Freya»:
   a presença lia «quem a tela mostra» da cópia que só a pauta escreve (`emCenaRef`, vazia depois de carregar), e duas
   portas (a do lugar e a da proposta) contavam quem está à vista só por `quemAgeAqui`, sem a tela. As formas do
   defeito no código, cada uma uma regra:
   1. LER A TELA POR FORA. `emCenaRef.current` só se lê na lista que a tela mostra (`aListaQueATelaMostra(…)`, o motor
      decide qual lista vale) e no `antes:` do contexto da EM CENA (a própria pauta lê a lista anterior dela). E
      `quemATelaPoeEmCena(…)` só recebe `aListaDaTela()`.
   2. CONTAR QUEM ESTÁ À VISTA SEM A TELA. Toda função do App que enche uma lista `presentes` com `quemAgeAqui(…)`
      soma também `presentesDaTela()` no próprio corpo.
   3. A PORTA DO AUSENTE SEM A TELA. Toda chamada a `quemNaoEstaNaCena(…)` passa `presentes:` no terceiro argumento, e
      `pautaDosAusentesDaHistoria(…)` passa o quarto (quem está, para nenhum veto morder quem a tela mostra).
   4. O RETRATO DA TROCA SEM A TELA. `retratoDoOuvido` devolve `tela` e `lugares` (a cena do ouvido tira do «longe»
      quem a tela mostra, e nunca lê nome de lugar como pessoa: a-cena-do-ouvido.js#aCenaDoOuvido).
   6. A LISTA DE GENTE SEM A PRESENÇA (08/12, Pacote AK, a 30.ª: «contra quem?» punha à frente quem estava noutro sítio, e
      na partida a pauta dizia presentes os do sítio de onde se partiu). Quem escreve uma lista de gente para o Narrador
      recebe a presença: `lerAgressao(…)` passa `naCena:`; `oPedidoDoTurno(…)` passa `presencaUnica:`; a lista que a tela
      mostra é de um lugar — `aListaQueATelaMostra(…)` recebe o lugar de agora (o terceiro argumento) e
      `listaDasFichasRef.current` só se escreve por `aListaDoLugar(…)`.
   7. O detector prova-se a si mesmo antes de julgar: as formas do defeito, escritas à mão aqui em trechos mínimos,
      têm de ser achadas, e o par certo não. Se o detector cegar, a catraca falha. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(AQUI, "..");
const require = createRequire(import.meta.url);
const { parse } = require("@babel/parser");

const ehFn = (n) => n && (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression" || n.type === "FunctionDeclaration");
const filhos = (n) => { const r = []; for (const k of Object.keys(n)) { if (k === "loc" || k === "start" || k === "end" || k === "extra") continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === "string") r.push(c); } else if (v && typeof v.type === "string") r.push(v); } return r; };
const chamaA = (n, nome) => n && n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === nome;
const ehMembro = (n, obj, prop) => n && n.type === "MemberExpression" && !n.computed && n.object.type === "Identifier" && n.object.name === obj && n.property.type === "Identifier" && n.property.name === prop;
const temDentro = (raiz, pred, semFuncoes) => { let a = false; const ir = (n) => { if (a || !n) return; if (semFuncoes && n !== raiz && ehFn(n)) return; if (pred(n)) { a = true; return; } for (const c of filhos(n)) ir(c); }; ir(raiz); return a; };
const nomeDaProp = (p) => p && p.type === "ObjectProperty" ? (p.key.type === "Identifier" ? p.key.name : p.key.type === "StringLiteral" ? p.key.value : "") : "";

function julgar(fonte) {
  const ast = parse(fonte, { sourceType: "module", plugins: ["jsx"], errorRecovery: true });
  const achados = [];
  const visita = (n, pais) => {
    const pai = pais[pais.length - 1];
    /* regra 1 */
    if (ehMembro(n, "emCenaRef", "current") && !(pai && pai.type === "AssignmentExpression" && pai.left === n)) {
      const naLista = pais.some((p) => chamaA(p, "aListaQueATelaMostra"));
      const noAntes = pai && pai.type === "ObjectProperty" && nomeDaProp(pai) === "antes";
      if (!naLista && !noAntes) achados.push(`linha ${n.loc.start.line}: lê emCenaRef.current por fora da lista que a tela mostra (use aListaDaTela())`);
    }
    if (chamaA(n, "quemATelaPoeEmCena") && !(n.arguments[0] && chamaA(n.arguments[0], "aListaDaTela"))) achados.push(`linha ${n.loc.start.line}: quemATelaPoeEmCena sem aListaDaTela()`);
    /* regra 2 */
    if (ehFn(n)) {
      const encheComAge = temDentro(n.body, (x) => x.type === "ForOfStatement" && temDentro(x.right, (y) => chamaA(y, "quemAgeAqui")) && temDentro(x.body, (y) => y.type === "CallExpression" && ehMembro(y.callee, "presentes", "push")), true);
      if (encheComAge && !temDentro(n.body, (x) => chamaA(x, "presentesDaTela"), true)) achados.push(`linha ${n.loc.start.line}: a função enche «presentes» com quemAgeAqui e não soma presentesDaTela()`);
    }
    /* regra 3 */
    if (chamaA(n, "quemNaoEstaNaCena")) {
      const o = n.arguments[2];
      if (!o || o.type !== "ObjectExpression" || !o.properties.some((p) => nomeDaProp(p) === "presentes")) achados.push(`linha ${n.loc.start.line}: quemNaoEstaNaCena sem «presentes:»`);
    }
    if (chamaA(n, "pautaDosAusentesDaHistoria") && n.arguments.length < 4) achados.push(`linha ${n.loc.start.line}: pautaDosAusentesDaHistoria sem quem está (o quarto argumento)`);
    /* regra 4 */
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.id.name === "retratoDoOuvido" && ehFn(n.init)) {
      let ret = null;
      const ir = (x) => { if (!x || (x !== n.init && ehFn(x))) return; if (x.type === "ReturnStatement" && x.argument && x.argument.type === "ObjectExpression") ret = x.argument; for (const c of filhos(x)) ir(c); };
      ir(n.init.body);
      const props = ret ? ret.properties.map(nomeDaProp) : [];
      for (const k of ["tela", "lugares"]) if (!props.includes(k)) achados.push(`linha ${n.loc.start.line}: retratoDoOuvido não devolve «${k}»`);
    }
    /* regra 6 */
    const temProp = (o, k) => !!o && o.type === "ObjectExpression" && o.properties.some((p) => nomeDaProp(p) === k);
    if (chamaA(n, "lerAgressao") && !temProp(n.arguments[1], "naCena")) achados.push(`linha ${n.loc.start.line}: lerAgressao sem «naCena:» (quem a presença única põe aqui)`);
    if (chamaA(n, "oPedidoDoTurno") && !temProp(n.arguments[0], "presencaUnica")) achados.push(`linha ${n.loc.start.line}: oPedidoDoTurno sem «presencaUnica:»`);
    if (chamaA(n, "aListaQueATelaMostra") && n.arguments.length < 3) achados.push(`linha ${n.loc.start.line}: aListaQueATelaMostra sem o lugar de agora (o terceiro argumento)`);
    if (n.type === "AssignmentExpression" && ehMembro(n.left, "listaDasFichasRef", "current") && !chamaA(n.right, "aListaDoLugar")) achados.push(`linha ${n.loc.start.line}: listaDasFichasRef.current escrita sem aListaDoLugar(…)`);
    for (const c of filhos(n)) visita(c, [...pais, n]);
  };
  visita(ast.program, []);
  return achados;
}

/* regra 7: o detector prova-se a si mesmo */
const erros = [];
const DEFEITO_EMCENA = "const tela = () => quemATelaPoeEmCena(emCenaRef.current);";
const CERTO_EMCENA = "const aListaDaTela = () => aListaQueATelaMostra(listaDasFichasRef.current, emCenaRef.current, onde()); const tela = () => quemATelaPoeEmCena(aListaDaTela()); const c = { antes: emCenaRef.current }; emCenaRef.current = [];";
const DEFEITO_PORTA = "const porta = () => { const presentes = []; for (const x of quemAgeAqui(quemAgora())) presentes.push(x.nome); return presentes; };";
const CERTO_PORTA = "const porta = () => { const presentes = []; for (const x of quemAgeAqui(quemAgora())) presentes.push(x.nome); for (const n of presentesDaTela()) presentes.push(n); return presentes; };";
const DEFEITO_AUSENTE = "quemNaoEstaNaCena(a, c, { ausentes: [] }); pautaDosAusentesDaHistoria(a, b, c);";
const CERTO_AUSENTE = "quemNaoEstaNaCena(a, c, { ausentes: [], presentes: presentesDaTela() }); pautaDosAusentesDaHistoria(a, b, c, d);";
const DEFEITO_RETRATO = "const retratoDoOuvido = () => { return { pessoas, ausentes }; };";
const CERTO_RETRATO = "const retratoDoOuvido = () => { const f = () => { return { x: 1 }; }; return { pessoas, ausentes, tela, lugares }; };";
if (julgar(DEFEITO_EMCENA).length < 2) erros.push("a regra 1 não acha a tela lida da cópia da pauta (a forma da 29.ª)");
if (julgar(CERTO_EMCENA).length) erros.push("a regra 1 acusa a forma certa: " + julgar(CERTO_EMCENA).join(" | "));
if (!julgar(DEFEITO_PORTA).length) erros.push("a regra 2 não acha a porta que conta quem está sem a tela");
if (julgar(CERTO_PORTA).length) erros.push("a regra 2 acusa a porta certa: " + julgar(CERTO_PORTA).join(" | "));
if (julgar(DEFEITO_AUSENTE).length < 2) erros.push("a regra 3 não acha a porta do ausente sem quem está");
if (julgar(CERTO_AUSENTE).length) erros.push("a regra 3 acusa a porta certa: " + julgar(CERTO_AUSENTE).join(" | "));
if (julgar(DEFEITO_RETRATO).length < 2) erros.push("a regra 4 não acha o retrato da troca sem a tela e sem os lugares");
if (julgar(CERTO_RETRATO).length) erros.push("a regra 4 acusa o retrato certo: " + julgar(CERTO_RETRATO).join(" | "));
const DEFEITO_LISTA = "lerAgressao(a, { presentes }); oPedidoDoTurno({ ...e, porId: true }, x); aListaQueATelaMostra(f, p); listaDasFichasRef.current = r.lista;";
const CERTO_LISTA = "lerAgressao(a, { presentes, naCena }); oPedidoDoTurno({ ...e, presencaUnica: pu() }, x); aListaQueATelaMostra(f, p, onde()); listaDasFichasRef.current = aListaDoLugar(r.lista, onde());";
if (julgar(DEFEITO_LISTA).length < 4) erros.push("a regra 6 não acha as listas de gente sem a presença");
if (julgar(CERTO_LISTA).length) erros.push("a regra 6 acusa a forma certa: " + julgar(CERTO_LISTA).join(" | "));

const fonte = fs.readFileSync(path.join(RAIZ, "src", "App.jsx"), "utf8");
for (const f of julgar(fonte)) erros.push("App.jsx: " + f);

if (erros.length) {
  console.log("a presença única — a catraca falhou:");
  for (const e of erros) console.log("  XX  " + e);
  process.exit(1);
}
console.log("a presença única: a tela é uma lista só, e nenhuma porta do App conta quem está (ou quem não está) sem ela");
