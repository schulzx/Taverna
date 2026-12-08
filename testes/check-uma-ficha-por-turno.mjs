/* A CATRACA DE «UMA FICHA POR TURNO» (05/12/2026, Pacote AB do lote da 21.ª — a 27.ª sessão, AB1: a ficha perde o
   que o sistema deu). Lê o código do App.jsx, e não texto: o mesmo @babel/parser que o Vite já traz.

   A CLASSE. Dentro de um turno há uma ficha, a viva (`personagemRef.current`, `fichaViva()`). Na 27.ª, a resposta
   do Narrador partia da ficha que o botão entregou por argumento (`let pers = persAtual || …`) e regravava-a por
   cima da paga que as quests já tinham escrito na viva. A forma do defeito no código é sempre a mesma: numa função
   que ESCREVE a ficha, um parâmetro dela é preferido à viva — `param || personagemRef.current` ou
   `param || fichaViva()` (o argumento ganha sempre que vem). A forma certa é `semearAViva(param)`: o argumento só
   semeia a viva na entrada, e só se é mais novo (src/uma-ficha-por-turno.js#aFichaDaEntrada).

   O MÉTODO (sem falso positivo, porque é a árvore e não uma regex):
   1. Toda função do App que escreve a ficha — atribui a `personagemRef.current`, ou chama `setPersonagem`,
      `mudarFicha` ou `aplicarResposta` no próprio corpo — não pode ter `P || <viva>` com P parâmetro DELA (o dono
      do nome é a função mais interna que o declara: um parâmetro homônimo de um callback não conta). A leitura
      que só lê (o mapa das missões, o cronista, o veredito do golpe) não escreve, e fica livre.
   2. `enviar` e `aplicarResposta` semeiam a viva com `semearAViva(persAtual)` — `enviar` antes da foto do turno —, e
      em `enviar` o argumento MORRE na semente: `persAtual = null` no mesmo trecho, e nenhuma outra atribuição a
      `persAtual` depois dela. Assim todo passo do turno que ainda o leia (os motores do prelúdio e do pedido o
      recebem pelo contrato ENTRADA_DO_PEDIDO e caem na viva quando ele vem vazio) lê null, e nenhum passo futuro o
      ressuscita. O que se guarda para o reenvio é `fichaDaEntrada`. Os callbacks aninhados que declaram o seu
      próprio `persAtual` não contam.
   3. O detector prova-se a si mesmo antes de julgar: a forma do defeito da 27.ª (escrita à mão aqui, num trecho
      mínimo) tem de ser achada, e o par certo (com `semearAViva`) não. Se o detector cegar, a catraca falha.
   4. (07/12, Pacote AF — a 28.ª, AF2: o turno que sai cedo grava o save sem a ficha viva.) UM ESCRITOR DO SAVE, UMA
      FICHA. Na 28.ª o save gravado numa pergunta, no mesmo clique da paga, guardou ◉ 75 com a tela em ◉ 127: `salvar`
      tirava a ficha do render (`retratoDoJogo()` lê o estado do React), e o render era o de antes da paga. A forma
      certa: em `salvar`, antes do objeto que se grava, o `extra` de quem chama é refeito com `personagem:
      aFichaDoSave({ …, viva: personagemRef.current, … })` como a ÚLTIMA propriedade (nada do que quem chama trouxe passa
      por cima dela), e `dados` fecha com `...extra` (o retrato não passa por cima dele). O literal do retrato,
      `{ ...retratoDoJogo(), ...extra }`, fica à letra como as suítes do save (MM15, MM8e) o leem. E todo `localStorage.setItem(chaveDoSave(), …)` do App mora em `salvar`, salvo os da lista
      `GRAVA_FORA` (com o porquê: nenhum deles é um retrato do jogo em curso). Provado em trecho mínimo também. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(AQUI, "..");
const require = createRequire(import.meta.url);
const { parse } = require("@babel/parser");

/* quão perto da semente o `persAtual = null` tem de estar (caracteres: o mesmo trecho, a mesma linha) */
const MORTE_PERTO = 120;
const ESCRITORES = ["setPersonagem", "mudarFicha", "aplicarResposta"];
const ehFn = (n) => n && (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression" || n.type === "FunctionDeclaration");
const ehViva = (n) => !!n && ((n.type === "MemberExpression" && n.object.type === "Identifier" && n.object.name === "personagemRef" && !n.computed && n.property.name === "current")
  || (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "fichaViva"));
const temViva = (n) => !!n && (ehViva(n) || (n.type === "LogicalExpression" && (temViva(n.left) || temViva(n.right))));
const filhos = (n) => { const r = []; for (const k of Object.keys(n)) { if (k === "loc" || k === "start" || k === "end" || k === "extra") continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === "string") r.push(c); } else if (v && typeof v.type === "string") r.push(v); } return r; };
const nomesDosParams = (fn) => fn.params.map((p) => (p.type === "Identifier" ? p.name : p.type === "AssignmentPattern" && p.left.type === "Identifier" ? p.left.name : null)).filter(Boolean);
/* escreve a ficha no próprio corpo (sem descer em funções aninhadas, que são julgadas por si) */
function escreve(fn) {
  let w = false;
  const ir = (n) => { if (w || !n) return; if (n !== fn && ehFn(n)) return; if (n.type === "AssignmentExpression" && ehViva(n.left)) w = true; if (n.type === "CallExpression" && n.callee.type === "Identifier" && ESCRITORES.includes(n.callee.name)) w = true; for (const c of filhos(n)) ir(c); };
  ir(fn.body);
  return w;
}

/* REGRA 1: `P || <viva>` com P parâmetro de uma função que escreve a ficha */
function argumentoPorCimaDaViva(fonte) {
  const ast = parse(fonte, { sourceType: "module", plugins: ["jsx"], errorRecovery: true });
  const achados = [];
  const visita = (n, pilha) => {
    const p2 = ehFn(n) ? [...pilha, { fn: n, ps: nomesDosParams(n) }] : pilha;
    if (n.type === "LogicalExpression" && (n.operator === "||" || n.operator === "??") && n.left.type === "Identifier" && temViva(n.right)) {
      const dono = [...p2].reverse().find((f) => f.ps.includes(n.left.name));
      if (dono && escreve(dono.fn)) achados.push({ linha: n.loc.start.line, param: n.left.name, funcao: dono.fn.loc.start.line });
    }
    for (const c of filhos(n)) visita(c, p2);
  };
  visita(ast.program, []);
  return { ast, achados };
}

/* acha `const <nome> = useCallback(async (...) => {...})` ou `const <nome> = (...) => {...}` */
function aFuncao(ast, nome) {
  let achou = null;
  const ir = (n) => {
    if (achou) return;
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.id.name === nome && n.init) {
      const i = n.init;
      if (ehFn(i)) achou = i;
      else if (i.type === "CallExpression" && i.arguments[0] && ehFn(i.arguments[0])) achou = i.arguments[0];
      if (achou) return;
    }
    for (const c of filhos(n)) ir(c);
  };
  ir(ast.program);
  return achou;
}
const chamada = (n, nome) => n && n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === nome;

/* REGRA 2: a semente na entrada, e o argumento morto depois dela */
function aEntradaDoTurno(ast) {
  const faltas = [];
  for (const nome of ["enviar", "aplicarResposta"]) {
    const fn = aFuncao(ast, nome);
    if (!fn) { faltas.push(`${nome}: a função não foi achada`); continue; }
    let semente = null, foto = null;
    const atribuicoes = [];
    const ir = (n) => {
      if (n !== fn && ehFn(n)) { if (nomesDosParams(n).includes("persAtual")) return; }
      if (semente == null && chamada(n, "semearAViva") && n.arguments[0] && n.arguments[0].type === "Identifier" && n.arguments[0].name === "persAtual") semente = n.end;
      if (foto == null && chamada(n, "fotografarOTurno")) foto = n.start;
      if (n.type === "AssignmentExpression" && n.left.type === "Identifier" && n.left.name === "persAtual") atribuicoes.push(n);
      for (const c of filhos(n)) ir(c);
    };
    for (const c of filhos(fn.body)) ir(c);
    if (semente == null) { faltas.push(`${nome}: não semeia a viva com semearAViva(persAtual)`); continue; }
    if (nome === "enviar") {
      if (foto == null || foto < semente) faltas.push("enviar: a semente tem de vir antes da foto do turno (fotografarOTurno)");
      const depois = atribuicoes.filter((a) => a.start > semente);
      const morte = depois[0];
      const nulo = (x) => x && (x.type === "NullLiteral" || (x.type === "Identifier" && x.name === "undefined"));
      if (!morte || !nulo(morte.right) || morte.start - semente > MORTE_PERTO) faltas.push("enviar: o argumento não morre na semente (persAtual = null logo depois de semearAViva(persAtual))");
      for (const a of depois.slice(1)) faltas.push(`enviar: persAtual volta a ser atribuído depois da semente (linha ${a.loc.start.line})`);
    }
  }
  return faltas;
}

/* REGRA 4: o save leva a ficha viva, e só `salvar` grava o save do jogo em curso */
const GRAVA_FORA = Object.freeze({
  confirmarImportacao: "grava o arquivo que o jogador importou, byte a byte; o jogo carrega dele depois",
  desfazerImportacao: "devolve o save anterior à importação, byte a byte",
  exportarSave: "o carimbo da cópia de segurança sobre o último save gravado (do menu, com o jogo desmontado)",
});
const gravaOSave = (n) => n && n.type === "CallExpression" && n.callee.type === "MemberExpression" && n.callee.object.type === "Identifier" && n.callee.object.name === "localStorage"
  && n.callee.property.name === "setItem" && n.arguments[0] && n.arguments[0].type === "CallExpression" && n.arguments[0].callee.type === "Identifier" && n.arguments[0].callee.name === "chaveDoSave";
function oEscritorDoSave(ast) {
  const faltas = [];
  const sv = aFuncao(ast, "salvar");
  if (!sv) return ["salvar: a função não foi achada"];
  let dados = null;
  const ir = (n) => { if (dados || !n) return; if (n !== sv && ehFn(n)) return; if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.id.name === "dados") { dados = n.init; return; } for (const c of filhos(n)) ir(c); };
  ir(sv.body);
  const poeAViva = (o) => {
    const ult = o && o.type === "ObjectExpression" ? o.properties[o.properties.length - 1] : null;
    return !!(ult && ult.type === "ObjectProperty" && !ult.computed && (ult.key.name === "personagem" || ult.key.value === "personagem")
      && ult.value.type === "CallExpression" && ult.value.callee.type === "Identifier" && ult.value.callee.name === "aFichaDoSave"
      && ult.value.arguments[0] && ult.value.arguments[0].type === "ObjectExpression"
      && ult.value.arguments[0].properties.some((p) => p.type === "ObjectProperty" && p.key.name === "viva" && ehViva(p.value)));
  };
  if (!dados || dados.type !== "ObjectExpression") faltas.push("salvar: o objeto que se grava (`const dados = { … }`) não foi achado");
  else {
    /* a última atribuição a `extra` no corpo de salvar, antes de `dados`, tem de pôr a ficha viva por último */
    const corpo = sv.body.type === "BlockStatement" ? sv.body.body : [];
    const iDados = corpo.findIndex((st) => st.type === "VariableDeclaration" && st.declarations.some((d) => d.init === dados));
    let refeito = null;
    for (let i = 0; i < iDados; i++) {
      const st = corpo[i];
      if (st.type === "ExpressionStatement" && st.expression.type === "AssignmentExpression" && st.expression.operator === "="
        && st.expression.left.type === "Identifier" && st.expression.left.name === "extra") refeito = st.expression.right;
    }
    const ult = dados.properties[dados.properties.length - 1];
    const fechaComExtra = ult && ult.type === "SpreadElement" && ult.argument.type === "Identifier" && ult.argument.name === "extra";
    const ok = (poeAViva(dados)) || (fechaComExtra && poeAViva(refeito));
    if (!ok) faltas.push("salvar: a ficha do save não é a viva — `extra` tem de ser refeito com `personagem: aFichaDoSave({ …, viva: personagemRef.current, … })` por último, e `dados` fechar com `...extra` (ou `dados` fechar com essa mesma propriedade)");
  }
  /* quem grava o save: o dono do nome é a função mais externa com nome (as constantes do componente) */
  const visita = (n, dono) => {
    if (!n) return;
    let d = dono;
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.init && (ehFn(n.init) || (n.init.type === "CallExpression" && ehFn(n.init.arguments[0])))) d = dono && dono !== "App" ? dono : n.id.name;
    if (gravaOSave(n) && d !== "salvar" && !Object.prototype.hasOwnProperty.call(GRAVA_FORA, d)) faltas.push(`App.jsx:${n.loc.start.line}: \`${d || "?"}\` grava o save do jogo fora de salvar — o save leva a ficha viva só por lá (ou diga em GRAVA_FORA por que este não é um retrato do jogo)`);
    for (const c of filhos(n)) visita(c, d);
  };
  visita(ast.program, null);
  return faltas;
}

/* REGRA 3: o detector prova-se a si mesmo */
const DEFEITO = `const aplicarResposta = useCallback((resp, persAtual) => { let pers = persAtual || personagemRef.current || personagem; setPersonagem({ ...pers, xp: 1 }); }, []);`;
const CERTO = `const aplicarResposta = useCallback((resp, persAtual) => { let pers = semearAViva(persAtual) || personagem; setPersonagem({ ...pers, xp: 1 }); }, []);`;
const SO_LE = `const mapa = (persAtual) => { const p = persAtual || fichaViva(); return p.nome; };`;
const ENVIAR_CERTO = `const enviar = useCallback(async (conteudo, persAtual) => { const f = semearAViva(persAtual); persAtual = null; fotografarOTurno(f); }, []); const aplicarResposta = (r, persAtual) => { let p = semearAViva(persAtual); setPersonagem(p); };`;
const ENVIAR_RESSUSCITA = `const enviar = useCallback(async (conteudo, persAtual) => { const f = semearAViva(persAtual); persAtual = null; fotografarOTurno(f); persAtual = f; }, []); const aplicarResposta = (r, persAtual) => { let p = semearAViva(persAtual); setPersonagem(p); };`;
const SOMBRA = `const escreveFora = (p) => { setPersonagem(p); const cb = (p) => p || fichaViva(); return cb; };`;

const erros = [];
if (argumentoPorCimaDaViva(DEFEITO).achados.length !== 1) erros.push("o detector não acha a forma do defeito da 27.ª (persAtual || personagemRef.current numa função que escreve)");
if (argumentoPorCimaDaViva(CERTO).achados.length !== 0) erros.push("o detector acusa a forma certa (semearAViva)");
if (argumentoPorCimaDaViva(SO_LE).achados.length !== 0) erros.push("o detector acusa uma leitura que não escreve");
if (argumentoPorCimaDaViva(SOMBRA).achados.length !== 0) erros.push("o detector confunde o parâmetro homônimo de um callback que não escreve");
if (aEntradaDoTurno(parse(CERTO, { sourceType: "module", plugins: ["jsx"] })).some((f) => f.startsWith("aplicarResposta"))) erros.push("a regra da entrada não reconhece a semente certa");
if (aEntradaDoTurno(parse(ENVIAR_CERTO, { sourceType: "module", plugins: ["jsx"] })).length) erros.push("a regra da entrada acusa a entrada certa de enviar");
if (!aEntradaDoTurno(parse(ENVIAR_RESSUSCITA, { sourceType: "module", plugins: ["jsx"] })).some((f) => f.includes("volta a ser atribuído"))) erros.push("a regra da entrada não vê o argumento ressuscitado");
if (!aEntradaDoTurno(parse(DEFEITO, { sourceType: "module", plugins: ["jsx"] })).some((f) => f.startsWith("aplicarResposta"))) erros.push("a regra da entrada não acusa a entrada sem semente");

/* a regra 4 em trechos mínimos: o save do render (a forma da 28.ª), o extra por cima da viva, e quem grava fora */
const SAVE_DO_RENDER = `function App() { const salvar = useCallback((extra = {}) => { const dados = { ...retratoDoJogo(), ...extra }; localStorage.setItem(chaveDoSave(), JSON.stringify(dados)); }, []); }`;
const SAVE_EXTRA_POR_CIMA = `function App() { const salvar = useCallback((extra = {}) => { const dados = { ...retratoDoJogo(), personagem: aFichaDoSave({ dada: extra.personagem, viva: personagemRef.current }), ...extra }; localStorage.setItem(chaveDoSave(), JSON.stringify(dados)); }, []); }`;
const SAVE_VIVO = `function App() { const salvar = useCallback((extra = {}) => { const dados = { ...retratoDoJogo(), ...extra, personagem: aFichaDoSave({ dada: extra.personagem, viva: personagemRef.current }) }; const gravar = (d) => localStorage.setItem(chaveDoSave(), JSON.stringify(d)); gravar(dados); }, []); }`;
/* a forma do App: o extra refeito com a ficha viva por último, e o literal do retrato à letra */
const SAVE_VIVO_PELO_EXTRA = `function App() { const salvar = useCallback((extra = {}) => { extra = { ...(extra || {}), personagem: aFichaDoSave({ dada: extra ? extra.personagem : null, viva: personagemRef.current }) }; const dados = { ...retratoDoJogo(), ...extra }; localStorage.setItem(chaveDoSave(), JSON.stringify(dados)); }, []); }`;
/* o extra refeito com a ficha por baixo do que quem chama trouxe: a ficha dada passa por cima da viva */
const SAVE_EXTRA_REFEITO_POR_BAIXO = `function App() { const salvar = useCallback((extra = {}) => { extra = { personagem: aFichaDoSave({ viva: personagemRef.current }), ...(extra || {}) }; const dados = { ...retratoDoJogo(), ...extra }; localStorage.setItem(chaveDoSave(), JSON.stringify(dados)); }, []); }`;
/* o extra refeito e o retrato por cima dele: a ficha do render volta */
const SAVE_RETRATO_POR_CIMA = `function App() { const salvar = useCallback((extra = {}) => { extra = { ...(extra || {}), personagem: aFichaDoSave({ viva: personagemRef.current }) }; const dados = { ...extra, ...retratoDoJogo() }; localStorage.setItem(chaveDoSave(), JSON.stringify(dados)); }, []); }`;
const GRAVA_POR_FORA = SAVE_VIVO.replace(/\}$/, ` const perguntar = () => { localStorage.setItem(chaveDoSave(), JSON.stringify({ personagem })); }; }`);
const r4 = (src) => oEscritorDoSave(parse(src, { sourceType: "module", plugins: ["jsx"] }));
if (!r4(SAVE_DO_RENDER).some((f) => f.includes("não é a viva"))) erros.push("a regra 4 não acha o save que tira a ficha do render (a forma da 28.ª)");
if (!r4(SAVE_EXTRA_POR_CIMA).some((f) => f.includes("não é a viva"))) erros.push("a regra 4 não vê o extra de quem chama por cima da ficha viva");
if (r4(SAVE_VIVO).length) erros.push("a regra 4 acusa o save certo: " + r4(SAVE_VIVO).join(" | "));
if (r4(SAVE_VIVO_PELO_EXTRA).length) erros.push("a regra 4 acusa o save certo pelo extra: " + r4(SAVE_VIVO_PELO_EXTRA).join(" | "));
if (!r4(SAVE_EXTRA_REFEITO_POR_BAIXO).some((f) => f.includes("não é a viva"))) erros.push("a regra 4 não vê a ficha viva posta por baixo do extra");
if (!r4(SAVE_RETRATO_POR_CIMA).some((f) => f.includes("não é a viva"))) erros.push("a regra 4 não vê o retrato por cima do extra refeito");
if (!r4(GRAVA_POR_FORA).some((f) => f.includes("perguntar"))) erros.push("a regra 4 não vê quem grava o save fora de salvar");

const fonte = fs.readFileSync(path.join(RAIZ, "src", "App.jsx"), "utf8");
const { ast, achados } = argumentoPorCimaDaViva(fonte);
for (const f of oEscritorDoSave(ast)) erros.push("App.jsx: " + f);
for (const a of achados) erros.push(`App.jsx:${a.linha}: \`${a.param} || <ficha viva>\` numa função que escreve a ficha (linha ${a.funcao}) — o argumento passa por cima da viva; use semearAViva(${a.param})`);
for (const f of aEntradaDoTurno(ast)) erros.push("App.jsx: " + f);

if (erros.length) {
  console.log("uma ficha por turno — a catraca falhou:");
  for (const e of erros) console.log("  XX  " + e);
  process.exit(1);
}
console.log("uma ficha por turno: nenhuma função que escreve a ficha prefere o argumento à viva; enviar e aplicarResposta semeiam na entrada");
