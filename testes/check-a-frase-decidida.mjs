/* A CATRACA DA FRASE DECIDIDA (07/12/2026, Pacote AF do lote da 21.ª — a 28.ª sessão, AF1: a carta do sistema lida
   como frase livre). Lê o código do App.jsx, e não texto: o mesmo @babel/parser que o Vite já traz.

   A CLASSE. Na 28.ª a carta final de uma quest («Levar … até a praça») fechou e pagou a quest, e a frase dela partiu
   para o turno; a porta de levar alguém, nova no sétimo passo, leu-a como pedido e perguntou «Para onde?». A porta de
   levar não era o defeito: era a SEGUNDA porta a ler uma frase que o sistema já tinha decidido (a primeira foi a de
   troca, na 20.ª). Toda porta de frase livre nova repetia o erro, porque a regra estava espalhada: cada porta tinha
   (ou não) o seu `if` da ficha.

   A FORMA QUE FICA. Uma pergunta e uma porta, as duas em `agirInterno`:
     let decidida = …aFraseDecidida(fichaDoTurnoRef.current, acao)…   logo depois de a ficha do turno ser lida;
     if (decidida) { seguirAFraseDecidida(acao); return; }            logo depois do turno novo (as listas zeradas).
   Depois da porta, o turno é só de frase livre: porta nova que entra ali nunca vê frase decidida, sem `if` nenhum.

   AS REGRAS (cada uma falha com o lugar):
   1. A pergunta existe uma vez, vem do módulo puro, e vem depois da leitura da ficha do turno.
   2. A porta existe uma vez, no corpo de agirInterno, e só chama seguirAFraseDecidida(acao) e sai.
   3. ENTRE A PERGUNTA E A PORTA, quem recebe a frase (a `acao` num argumento) ou está na lista do que não a lê como
      pedido (`NAO_LEEM`, com o porquê), ou corre só com `!decidida` (no teste de um `if`, como primeiro termo de `&&`).
   4. A PORTA DA FRASE DECIDIDA (seguirAFraseDecidida) só chama o que está em `A_PORTA_DECIDIDA`: o eco, o relógio, o
      elenco, a narração. Porta de frase livre não entra nela.
   5. TODO LUGAR QUE PARTE UM TURNO (partirOTurno, agir, agirInterno) está em A_FRASE_DO_SISTEMA.familias
      (a-frase-do-sistema.js) pela chave `função:argumento`; a família decidida parte com a ficha do seu tipo
      (`fraseDoSistemaRef.current = aFichaDoSistema("<tipo>", …)` na mesma função, antes), e o tipo fecha a leitura.
      Um botão novo que parte um turno falha aqui até alguém dizer de quem é a frase.
   6. Em `enviar`, a cobrança da prosa não relê a frase decidida (`pedidoDaCobranca = ""` sob aFraseDecidida).
   7. O detector prova-se a si mesmo em trechos mínimos escritos aqui (a porta nova fora da guarda é achada; a de
      dentro, não). Se o detector cegar, a catraca falha. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { A_FRASE_DO_SISTEMA } from "../src/a-frase-do-sistema.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(AQUI, "..");
const require = createRequire(import.meta.url);
const { parse } = require("@babel/parser");

/* o que recebe a frase entre a pergunta e a porta sem a ler como pedido (o porquê de cada um) */
const NAO_LEEM = Object.freeze({
  aFraseDecidida: "é a própria pergunta",
  pushMsgs: "o eco da frase na mesa (o turno do caído) — mostrar não é ler",
  guardarDepoisDaFala: "guarda as linhas do outro pedido do cartão confirmado para depois da fala desta frase (a frase é a chave)",
});
/* o que a porta da frase decidida pode chamar */
const A_PORTA_DECIDIDA = Object.freeze([
  /* oRelogioDoTurno: o avanço do relógio que agirInterno também chama (oMundoAndaNoTurno → avancarMinutos), num lugar só */
  "calou", "oElencoFechadoDoTurno", "pilarDoTexto", "oRelogioDoTurno",
  "setEntrada", "apagarORascunho", "setHabAbertas", "pushMsgs", "fecharMeuTurno", "enviar", "fichaViva",
]);
const LANCADORES = ["partirOTurno", "agir", "agirInterno"];

const ehFn = (n) => n && (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression" || n.type === "FunctionDeclaration");
const filhos = (n) => { const r = []; for (const k of Object.keys(n)) { if (k === "loc" || k === "start" || k === "end" || k === "extra") continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === "string") r.push(c); } else if (v && typeof v.type === "string") r.push(v); } return r; };
const arvore = (fonte) => parse(fonte, { sourceType: "module", plugins: ["jsx"], errorRecovery: true });
const nomeDaChamada = (c) => (c.callee.type === "Identifier" ? c.callee.name : c.callee.type === "MemberExpression" && !c.callee.computed && c.callee.property.type === "Identifier" ? (c.callee.object.type === "Identifier" ? c.callee.object.name + "." : "") + c.callee.property.name : "");
function temIdent(n, nome) { if (!n) return false; if (n.type === "Identifier" && n.name === nome) return true; return filhos(n).some((c) => temIdent(c, nome)); }
const naoDecidida = (n) => !!n && n.type === "UnaryExpression" && n.operator === "!" && n.argument.type === "Identifier" && n.argument.name === "decidida";
/* o primeiro termo de uma cadeia de && */
const primeiroTermo = (n) => { let x = n; while (x && x.type === "LogicalExpression" && x.operator === "&&") x = x.left; return x; };

function aFuncao(ast, nome) {
  let achou = null;
  const ir = (n) => {
    if (achou) return;
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.id.name === nome && n.init) {
      const i = n.init;
      if (ehFn(i)) achou = i; else if (i.type === "CallExpression" && i.arguments[0] && ehFn(i.arguments[0])) achou = i.arguments[0];
      if (achou) return;
    }
    for (const c of filhos(n)) ir(c);
  };
  ir(ast.program);
  return achou;
}

/* REGRAS 1–3: a pergunta, a porta e o trecho entre as duas */
function aGuardaDoTurno(ast, fonte) {
  const faltas = [];
  const ag = aFuncao(ast, "agirInterno");
  if (!ag || ag.body.type !== "BlockStatement") return ["agirInterno: a função não foi achada"];
  const corpo = ag.body.body;
  const iFicha = corpo.findIndex((st) => /fichaDoTurnoRef\.current = /.test(fonte.slice(st.start, st.end)));
  const iPergunta = corpo.findIndex((st) => st.type === "VariableDeclaration" && st.declarations.some((d) => d.id.type === "Identifier" && d.id.name === "decidida"));
  const perguntas = corpo.filter((st) => st.type === "VariableDeclaration" && st.declarations.some((d) => d.id.type === "Identifier" && d.id.name === "decidida"));
  if (iPergunta < 0) faltas.push("agirInterno: não há a pergunta `decidida`");
  if (perguntas.length > 1) faltas.push("agirInterno: a pergunta `decidida` aparece mais de uma vez");
  const daPergunta = iPergunta >= 0 ? corpo.slice(iPergunta, iPergunta + 2).map((st) => fonte.slice(st.start, st.end)).join("\n") : "";
  if (iPergunta >= 0 && !/decidida = aFraseDecidida\(fichaDoTurnoRef\.current, acao\)/.test(daPergunta)) faltas.push("agirInterno: a pergunta não vem de aFraseDecidida(fichaDoTurnoRef.current, acao)");
  if (iPergunta >= 0 && (iFicha < 0 || iFicha > iPergunta)) faltas.push("agirInterno: a pergunta tem de vir depois da leitura da ficha do turno");
  const ehPorta = (st) => st.type === "IfStatement" && st.test.type === "Identifier" && st.test.name === "decidida";
  const portas = corpo.map((st, i) => (ehPorta(st) ? i : -1)).filter((i) => i >= 0);
  if (portas.length !== 1) { faltas.push(`agirInterno: a porta \`if (decidida) …\` tem de existir uma vez no corpo (achadas ${portas.length})`); return faltas; }
  const iPorta = portas[0];
  const p = corpo[iPorta];
  const cons = p.consequent.type === "BlockStatement" ? p.consequent.body : [p.consequent];
  const chamaPorta = cons.length === 2 && cons[0].type === "ExpressionStatement" && cons[0].expression.type === "CallExpression" && nomeDaChamada(cons[0].expression) === "seguirAFraseDecidida"
    && cons[0].expression.arguments.length === 1 && cons[0].expression.arguments[0].type === "Identifier" && cons[0].expression.arguments[0].name === "acao" && cons[1].type === "ReturnStatement";
  if (!chamaPorta || p.alternate) faltas.push("agirInterno: a porta só chama seguirAFraseDecidida(acao) e sai");
  if (iPergunta >= 0 && iPorta < iPergunta) faltas.push("agirInterno: a porta vem antes da pergunta");
  /* REGRA 3 */
  for (let i = iPergunta + 1; i < iPorta; i++) {
    const ir = (n, guardado) => {
      if (!n) return;
      if (n.type === "IfStatement") {
        const g = guardado || naoDecidida(primeiroTermo(n.test));
        ir(n.test, guardado || false);
        if (naoDecidida(primeiroTermo(n.test))) { /* o resto do teste corre só com !decidida */ let x = n.test; while (x.type === "LogicalExpression" && x.operator === "&&") { ir(x.right, true); x = x.left; } }
        ir(n.consequent, g); ir(n.alternate, guardado);
        return;
      }
      if (n.type === "LogicalExpression" && n.operator === "&&" && naoDecidida(primeiroTermo(n))) { let x = n; while (x.type === "LogicalExpression" && x.operator === "&&") { ir(x.right, true); x = x.left; } return; }
      if (n.type === "CallExpression" && !guardado) {
        const nome = nomeDaChamada(n);
        const recebe = n.arguments.some((a) => temIdent(a, "acao"));
        const metodoDaFrase = n.callee.type === "MemberExpression" && n.callee.object.type === "Identifier" && n.callee.object.name === "acao";
        if (recebe && !metodoDaFrase && !Object.prototype.hasOwnProperty.call(NAO_LEEM, nome)) faltas.push(`App.jsx:${n.loc.start.line}: \`${nome || "?"}(…acao…)\` lê a frase entre a pergunta e a porta da frase decidida, sem \`!decidida\` — a frase que o sistema já decidiu passaria por ela`);
      }
      for (const c of filhos(n)) ir(c, guardado);
    };
    ir(corpo[i], false);
  }
  return faltas;
}

/* REGRA 4: a porta da frase decidida só chama o que está na lista */
function aPortaDecidida(ast) {
  const fn = aFuncao(ast, "seguirAFraseDecidida");
  if (!fn) return ["seguirAFraseDecidida: a função não foi achada"];
  const faltas = [];
  const ir = (n) => {
    if (!n) return;
    if (n.type === "CallExpression") {
      const nome = nomeDaChamada(n);
      if (n.callee.type === "Identifier" && !A_PORTA_DECIDIDA.includes(nome)) faltas.push(`App.jsx:${n.loc.start.line}: a porta da frase decidida chama \`${nome}\`, que não está na lista dela (A_PORTA_DECIDIDA) — porta de frase livre não entra aqui`);
    }
    for (const c of filhos(n)) ir(c);
  };
  ir(fn.body);
  return faltas;
}

/* REGRA 5: todo lugar que parte um turno tem família, e a decidida parte com a ficha */
function osLugaresDoTurno(ast, fonte) {
  const sitios = [];
  const ir = (n, nomes, fnAtual) => {
    let nn = nomes, fa = fnAtual;
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier") { nn = [...nomes, n.id.name]; if (ehFn(n.init) || (n.init && n.init.type === "CallExpression" && ehFn(n.init.arguments[0]))) fa = n; }
    if (n.type === "ObjectProperty" && n.key && (n.key.name || n.key.value)) { nn = [...nomes, n.key.name || n.key.value]; if (ehFn(n.value)) fa = n; }
    if (n.type === "JSXAttribute") nn = [...nomes, n.name.name];
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && LANCADORES.includes(n.callee.name)) {
      const arg = n.arguments[0] ? fonte.slice(n.arguments[0].start, n.arguments[0].end) : "";
      sitios.push({ chave: nn.slice(-2).join(">") + ":" + arg, chaveCurta: (nn[nn.length - 1] || "") + ":" + arg, linha: n.loc.start.line, no: n, fn: fa });
    }
    for (const c of filhos(n)) ir(c, nn, fa);
  };
  ir(ast.program, [], null);
  return sitios;
}
function asFamilias(ast, fonte, familias) {
  const faltas = [];
  const sitios = osLugaresDoTurno(ast, fonte);
  const porChave = new Map(familias.map((f) => [f.chave, f]));
  const usadas = new Set();
  for (const s of sitios) {
    const f = porChave.get(s.chave) || porChave.get(s.chaveCurta);
    if (!f) { faltas.push(`App.jsx:${s.linha}: um turno parte por \`${s.chaveCurta}\` sem família em A_FRASE_DO_SISTEMA.familias — diga se a frase é decidida (a ficha do tipo), atalho ou do jogador`); continue; }
    usadas.add(f.chave);
    if (f.familia === "decidida") {
      const T = A_FRASE_DO_SISTEMA.tipos[f.tipo];
      if (!T || !T.fechaLeitura) faltas.push(`a família decidida «${f.chave}» tem o tipo «${f.tipo}», que não fecha a leitura`);
      const corpoFn = s.fn ? fonte.slice(s.fn.start, s.no.start) : "";
      const re = new RegExp(`fraseDoSistemaRef\\.current = aFichaDoSistema\\("${f.tipo}", `);
      if (!re.test(corpoFn)) faltas.push(`App.jsx:${s.linha}: a frase decidida «${f.chave}» parte sem a ficha do tipo «${f.tipo}» antes (fraseDoSistemaRef.current = aFichaDoSistema("${f.tipo}", …))`);
    }
  }
  for (const f of familias) if (!usadas.has(f.chave)) faltas.push(`A_FRASE_DO_SISTEMA.familias: «${f.chave}» não parte turno nenhum no App (família velha: tire-a ou corrija a chave)`);
  return faltas;
}

/* REGRA 6: a cobrança da prosa em enviar */
function aCobranca(ast, fonte) {
  const fn = aFuncao(ast, "enviar");
  if (!fn) return ["enviar: a função não foi achada"];
  const corpo = fonte.slice(fn.start, fn.end);
  return /if \(aFraseDecidida\(fichaDoTurnoRef\.current, pedidoDaBolsa\)\) pedidoDaCobranca = "";/.test(corpo) ? [] : ["enviar: a cobrança da prosa relê a frase decidida (falta `if (aFraseDecidida(fichaDoTurnoRef.current, pedidoDaBolsa)) pedidoDaCobranca = \"\";`)"];
}

/* REGRA 7: o detector prova-se a si mesmo */
const TURNO = (meio, depois = "") => `const seguirAFraseDecidida = (acao) => { pushMsgs([{ texto: acao }]); enviar(acao, fichaViva()); };
const agirInterno = (texto) => { const acao = texto.trim(); fichaDoTurnoRef.current = null; let decidida = false; try { decidida = aFraseDecidida(fichaDoTurnoRef.current, acao); } catch (e) { decidida = false; }
${meio}
if (decidida) { seguirAFraseDecidida(acao); return; }
${depois} };`;
const PORTA_FORA = TURNO(`try { const r = aPortaNova(acao); if (r) return; } catch (e) {}`);
const PORTA_GUARDADA = TURNO(`try { if (!decidida && !acao.startsWith("/")) aPortaNova(acao); } catch (e) {}`);
const PORTA_NO_TESTE = TURNO(`if (!decidida && combateRef.current && soPergunta(acao).soPergunta) { return; }`);
const PORTA_DEPOIS = TURNO("", `const r = aPortaNova(acao); if (r) return;`);
const SEM_PORTA = `const agirInterno = (texto) => { const acao = texto.trim(); fichaDoTurnoRef.current = null; let decidida = false; try { decidida = aFraseDecidida(fichaDoTurnoRef.current, acao); } catch (e) {} aPortaNova(acao); };`;
const PORTA_INTRUSA = `const seguirAFraseDecidida = (acao) => { aPortaDoLevar(acao); enviar(acao, fichaViva()); };`;

const erros = [];
const g = (src) => aGuardaDoTurno(arvore(src), src);
if (!g(PORTA_FORA).some((f) => f.includes("aPortaNova"))) erros.push("o detector não acha a porta nova de frase livre entre a pergunta e a porta");
if (g(PORTA_GUARDADA).length) erros.push("o detector acusa a porta guardada por !decidida: " + g(PORTA_GUARDADA).join(" | "));
if (g(PORTA_NO_TESTE).length) erros.push("o detector acusa a leitura no teste guardado por !decidida: " + g(PORTA_NO_TESTE).join(" | "));
if (g(PORTA_DEPOIS).length) erros.push("o detector acusa a porta depois da porta da frase decidida: " + g(PORTA_DEPOIS).join(" | "));
if (!g(SEM_PORTA).some((f) => f.includes("a porta `if (decidida)"))) erros.push("o detector não vê o turno sem a porta da frase decidida");
if (!aPortaDecidida(arvore(PORTA_INTRUSA)).some((f) => f.includes("aPortaDoLevar"))) erros.push("o detector não vê a porta de frase livre dentro da porta da frase decidida");
if (aPortaDecidida(arvore(TURNO(""))).length) erros.push("o detector acusa a porta da frase decidida mínima");
{
  const FAM = [{ chave: "confirmar:frase", familia: "decidida", tipo: "encruzilhada" }, { chave: "campo:entrada", familia: "jogador" }];
  const BOM = `const confirmar = () => { fraseDoSistemaRef.current = aFichaDoSistema("encruzilhada", frase); partirOTurno(frase); }; const campo = () => { partirOTurno(entrada); };`;
  const SEM_FICHA = `const confirmar = () => { partirOTurno(frase); }; const campo = () => { partirOTurno(entrada); };`;
  const NOVO = BOM + ` const botaoNovo = () => { partirOTurno("Vou embora."); };`;
  if (asFamilias(arvore(BOM), BOM, FAM).length) erros.push("o detector das famílias acusa o inventário certo: " + asFamilias(arvore(BOM), BOM, FAM).join(" | "));
  if (!asFamilias(arvore(SEM_FICHA), SEM_FICHA, FAM).some((f) => f.includes("sem a ficha"))) erros.push("o detector das famílias não vê a decidida que parte sem a ficha");
  if (!asFamilias(arvore(NOVO), NOVO, FAM).some((f) => f.includes("botaoNovo"))) erros.push("o detector das famílias não vê o botão novo que parte um turno");
}

const fonte = fs.readFileSync(path.join(RAIZ, "src", "App.jsx"), "utf8");
const ast = arvore(fonte);
for (const f of aGuardaDoTurno(ast, fonte)) erros.push(f);
for (const f of aPortaDecidida(ast)) erros.push(f);
for (const f of asFamilias(ast, fonte, A_FRASE_DO_SISTEMA.familias)) erros.push(f);
for (const f of aCobranca(ast, fonte)) erros.push(f);

if (erros.length) {
  console.log("a frase decidida — a catraca falhou:");
  for (const e of erros) console.log("  XX  " + e);
  process.exit(1);
}
const lugares = osLugaresDoTurno(ast, fonte).length;
console.log(`a frase decidida: uma pergunta e uma porta em agirInterno; nenhuma porta de frase livre entre as duas; ${lugares} lugares que partem um turno, todos com família (${A_FRASE_DO_SISTEMA.familias.filter((f) => f.familia === "decidida").length} famílias decididas, com a ficha)`);
