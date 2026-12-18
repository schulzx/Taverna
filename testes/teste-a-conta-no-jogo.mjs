/* A CONTA NO JOGO — a fiação (pacote CT2b, etapa 4, 18/12/2026)

   A conta ligada ao jogo atrás de uma porta que nasce fechada. O que se
   prova aqui, em Node:
   · PORTA FECHADA, NENHUM PIXEL: a chegada e o escudo, desenhados com o
     código de hoje e com o código de antes do pacote (o `45d36944`, lido do
     git), dão o MESMO HTML; as portas e as folhas devolvem nada;
   · PORTA FECHADA, NENHUM PEDIDO: o pedido ao Narrador sai com os mesmos
     cabeçalhos; o hook não chama o adaptador; o fio não muda sozinho;
   · PORTA ABERTA (o ensaio): a chegada ganha o vínculo, o escudo ganha a
     linha da conta, as folhas abrem;
   · o fio da conta (a sessão e o direito, lidos sem confiar);
   · a fiação no App, por âncora: tudo em try/catch, nenhum componente
     definido dentro do render, a frase escrita que não se perde. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import * as R from "../src/a-conta-na-rede.js";
import { resumoDoDireito } from "../src/o-direito-de-jogar.js";
import { semComentarios } from "./casa-no-node.mjs";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(AQUI, "..", "src");
const RAIZ = path.join(AQUI, "..");
const APP = fs.readFileSync(path.join(SRC, "App.jsx"), "utf8");
const BASE = "45d36944";

/* empacota uma entrada com o esbuild, a partir de uma pasta de fontes */
const empacotar = async (entrada, resolveDir, nome) => {
  const saida = path.join(AQUI, `.tmp-conta-jogo-${nome}-${process.pid}-${Date.now()}.mjs`);
  buildSync({
    stdin: { contents: entrada, resolveDir, loader: "jsx", sourcefile: nome + ".jsx" },
    bundle: true, format: "esm", platform: "node", outfile: saida, jsx: "automatic", logLevel: "silent",
    external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
    /* dataurl: a arte entra no pacote e nenhum arquivo cai na pasta testes/ */ loader: { ".js": "jsx", ".webp": "dataurl", ".png": "dataurl", ".jpg": "dataurl", ".svg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"' },
  });
  try { return await import(pathToFileURL(saida).href); } finally { fs.rmSync(saida, { force: true }); for (const f of fs.readdirSync(AQUI)) if (f.startsWith(path.basename(saida, ".mjs")) || /^\.tmp-conta-jogo-.*\.(webp|png|jpg|svg)$/.test(f)) { try { fs.rmSync(path.join(AQUI, f), { force: true }); } catch (e) { /* segue */ } } }
};
const ENTRADA = `
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Chegada } from "./painel-chegada.jsx";
import { EscudoDoMestre } from "./painel-escudo.jsx";
export const html = (el) => renderToStaticMarkup(el);
export { React, Chegada, EscudoDoMestre };
`;
const ENTRADA_CONTA = ENTRADA + `
export * as JOGO from "./a-conta-no-jogo.jsx";
`;

/* a pasta de antes do pacote: as duas folhas tocadas, do git, ao lado das de hoje */
const ANTES = path.join(AQUI, `.tmp-antes-${process.pid}`);
let antes = null, hoje = null;
try {
  fs.rmSync(ANTES, { recursive: true, force: true });
  fs.cpSync(SRC, ANTES, { recursive: true, filter: (f) => !f.endsWith("App.jsx") });
  for (const f of ["painel-chegada.jsx", "painel-escudo.jsx"]) {
    fs.writeFileSync(path.join(ANTES, f), execFileSync("git", ["show", `${BASE}:src/${f}`], { cwd: RAIZ, encoding: "utf8" }));
  }
  antes = await empacotar(ENTRADA, ANTES, "antes");
  hoje = await empacotar(ENTRADA_CONTA, SRC, "hoje");
} finally { fs.rmSync(ANTES, { recursive: true, force: true }); }
const h = hoje.React.createElement;

/* ============================================================ */
sec("1 · porta fechada: a chegada e o escudo, pixel a pixel");
{
  globalThis.window = { innerWidth: 1440, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
  const RESUMO = { estado: "salvo", nome: "Lia Sombra", raca: "Elfa", classe: "Ladina", sexo: "f", nivel: 3, lugar: "Vale", campanha: "A jornada de Lia", salvoEm: Date.UTC(2026, 11, 10), recursos: { racoes: 2, agua: 1, tochas: 3, moedas: 40 } };
  for (const [nome, resumo] of [["a primeira visita", { estado: "nenhum" }], ["quem volta", RESUMO], ["a campanha que não abre", { estado: "naoAbre", motivo: "nova" }]]) {
    const de = antes.html(h(antes.Chegada, { resumo }));
    const agora = hoje.html(h(hoje.Chegada, { resumo }));
    const comNull = hoje.html(h(hoje.Chegada, { resumo, portaDaConta: null }));
    t(`a chegada, ${nome}: o mesmo HTML de antes do pacote`, de === agora && de === comNull && de.length > 500);
    /* a porta fechada: o App passa null — e a porta da conta, mesmo chamada, não desenha nada */
    const fechada = hoje.html(h(hoje.Chegada, { resumo, portaDaConta: ({ telefone, primeiraVisita }) => h(hoje.JOGO.PortaDaContaNaChegada, { casa: { existe: false }, telefone, primeiraVisita }) }));
    t(`a chegada, ${nome}: com a casa fechada a porta não desenha nada (nenhum «conta»)`, !/conta"|Já tenho conta|>Entrar</.test(fechada.replace(de, "")) && !/data-porta-da-conta/.test(fechada));
  }
  for (const telefone of [false, true]) {
    const props = { telefone, campanha: "A jornada de Lia · dia 4", aoGuardar: () => {}, aoSair: () => {}, aoVoltar: () => {} };
    const de = antes.html(h(antes.EscudoDoMestre, props));
    const agora = hoje.html(h(hoje.EscudoDoMestre, props));
    t(`o escudo ${telefone ? "no celular" : "na mesa"}: o mesmo HTML de antes do pacote`, de === agora && de.length > 500);
    const fechada = hoje.html(h(hoje.EscudoDoMestre, { ...props, conta: ({ telefone: tf }) => h(hoje.JOGO.ContaNoEscudo, { casa: { existe: false }, telefone: tf }) }));
    t(`o escudo ${telefone ? "no celular" : "na mesa"}: com a casa fechada, nada a mais`, fechada === de);
  }
  t("as folhas, com a casa fechada: nada", hoje.html(h(hoje.JOGO.FolhasDaCasa, { casa: { existe: false, folha: "entrar" } })) === "");
}

sec("2 · porta aberta (o ensaio): as portas aparecem");
{
  const sem = { existe: true, sessao: null, resumo: null, abrir: () => {} };
  const com = { existe: true, sessao: { token: "ensaio.x", email: "ana@exemplo.com" }, resumo: resumoDoDireito({ plano: "gratis", usadas: { hoje: 9 }, agora: Date.UTC(2027, 2, 10, 20) }), guardadaEm: null, abrir: () => {} };
  const leia = (el) => hoje.html(el).replace(/<style>[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  t("primeira visita, sem conta: «Já tenho conta»", leia(h(hoje.JOGO.PortaDaContaNaChegada, { casa: sem, primeiraVisita: true })) === "Já tenho conta");
  t("quem volta, sem conta: «Entrar»", leia(h(hoje.JOGO.PortaDaContaNaChegada, { casa: sem })) === "Entrar");
  t("com conta, na mesa: «A conta» e o e-mail por baixo", leia(h(hoje.JOGO.PortaDaContaNaChegada, { casa: com })) === "A conta ana@exemplo.com");
  t("com conta, no celular: «A conta» sem o e-mail", leia(h(hoje.JOGO.PortaDaContaNaChegada, { casa: com, telefone: true })) === "A conta");
  const chegada = hoje.html(h(hoje.Chegada, { resumo: { estado: "nenhum" }, portaDaConta: ({ telefone, primeiraVisita }) => h(hoje.JOGO.PortaDaContaNaChegada, { casa: sem, telefone, primeiraVisita }) }));
  t("na chegada da mesa, no canto de cima à direita (top 36, right 56)", /position:absolute;top:36px;right:56px/.test(chegada) && /Já tenho conta/.test(chegada));
  const escMesa = leia(h(hoje.EscudoDoMestre, { conta: ({ telefone }) => h(hoje.JOGO.ContaNoEscudo, { casa: com, telefone, agora: Date.UTC(2027, 2, 10, 20) }) }));
  t("o escudo na mesa, com conta: o e-mail e o plano, «Hoje … restam», «A conta»", /ana@exemplo\.com Grátis/.test(escMesa) && /Hoje restam \d+ de 15 turnos/.test(escMesa) && /A conta/.test(escMesa));
  const escSem = leia(h(hoje.EscudoDoMestre, { conta: ({ telefone }) => h(hoje.JOGO.ContaNoEscudo, { casa: sem, telefone }) }));
  t("o escudo na mesa, sem conta: «Mora só neste aparelho.», «Entrar» e a nota que não vende turno", /Mora só neste aparelho\./.test(escSem) && /Entrar/.test(escSem) && /Não muda quanto se joga por dia/.test(escSem));
  t("sem o resumo do servidor, o escudo não inventa «restam»", !/restam/.test(escSem));
  const escCel = hoje.html(h(hoje.EscudoDoMestre, { telefone: true, conta: ({ telefone }) => h(hoje.JOGO.ContaNoEscudo, { casa: com, telefone }) }));
  t("no celular: a linha logo abaixo do título, antes de «A casa»", escCel.indexOf("data-conta-no-escudo=\"celular\"") > escCel.indexOf("escudo-titulo") && escCel.indexOf("data-conta-no-escudo=\"celular\"") < escCel.indexOf(">A casa<"));
  t("a linha do celular é o alvo inteiro (um botão, 52 de altura)", /<button[^>]*data-conta-no-escudo="celular"[^>]*min-height:52px/.test(escCel));
}

sec("3 · o fio da conta");
{
  const fio = hoje.JOGO.criarFioDaConta();
  const vistos = [];
  const desligar = fio.ouvir((r) => vistos.push(r));
  t("nasce vazio", fio.sessao === null && fio.direito === null);
  fio.porASessao({ token: "tok", email: "a@b.co" });
  t("a sessão lida", fio.sessao && fio.sessao.token === "tok");
  t("e vai no cabeçalho", R.cabecalhosDaSessao(fio.sessao)["x-taverna-sessao"] === "tok");
  fio.porASessao({ token: "" });
  t("sessão torta: null (o pedido sai sem cabeçalho)", fio.sessao === null && JSON.stringify(R.cabecalhosDaSessao(fio.sessao)) === "{}");
  fio.porODireito({ plano: "rei" });
  t("direito torto não entra nem avisa", fio.direito === null && vistos.length === 0);
  const bom = resumoDoDireito({ plano: "visitante", usadas: { hoje: 19 }, agora: Date.UTC(2027, 2, 10, 20) });
  fio.porODireito(bom);
  t("direito bom entra e avisa quem ouve", fio.direito && fio.direito.momento === "perto" && vistos.length === 1);
  fio.porODireito(null);
  t("null limpa (a virada do dia)", fio.direito === null && vistos.length === 2);
  desligar();
  fio.porODireito(bom);
  t("desligado, ninguém mais ouve", vistos.length === 2);
}

sec("4 · o hook, com a porta fechada, não chama nada");
{
  const SRCJ = semComentarios(fs.readFileSync(path.join(SRC, "a-conta-no-jogo.jsx"), "utf8"));
  t("o hook só assina o adaptador com a porta aberta", /React\.useEffect\(\(\) => \{\s*if \(!existe\) return undefined;/.test(SRCJ));
  t("e só ouve o fio com a porta aberta", /existe && fio \? fio\.ouvir/.test(SRCJ));
  t("abrir uma folha com a porta fechada não faz nada", /const abrir = \(qual, extra\) => \{\s*if \(!existe\) return;/.test(SRCJ));
  t("as portas e as folhas devolvem null com a porta fechada", (SRCJ.match(/if \(!casa \|\| !casa\.existe/g) || []).length === 3);
  t("nenhum fetch, nenhum armazenamento, nenhum provedor no arquivo", !/\bfetch\s*\(|localStorage|sessionStorage|supabase|stripe|firebase|auth0|clerk/i.test(SRCJ));
}

sec("5 · a fiação no App");
{
  t("o App importa o adaptador, o fio, as portas e o pé", /from "\.\/a-conta-na-rede\.js";/.test(APP) && /from "\.\/a-conta-no-jogo\.jsx";/.test(APP) && /import \{ NotaDoDia, PeFechado \} from "\.\/pe-fechado\.jsx";/.test(APP));
  const iCM = APP.indexOf("async function chamarModelo(");
  const CM = APP.slice(iCM, APP.indexOf("\n}\n", iCM));
  t("o pedido ao Narrador: o mesmo Content-Type, mais só o cabeçalho da sessão", /headers: \{ "Content-Type": "application\/json", \.\.\.cabecalhosDaConta\(\) \}/.test(CM));
  t("o cabeçalho da sessão é {} sem sessão, e nunca lança", /const cabecalhosDaConta = \(\) => \{ try \{ return cabecalhosDaSessao\(fioDaConta\.sessao\); \} catch \(e\) \{ return \{\}; \} \};/.test(APP));
  t("a resposta: o direito do cabeçalho e a recusa pelo campo, dentro de try/calou", /try \{\s*const doDireito = direitoDaResposta\(response\.headers\);[\s\S]{0,300}recusaDoDireito\(response\.status, data\)[\s\S]{0,300}\} catch \(e\) \{ calou\("CT2b · o direito na resposta", e\); \}/.test(CM));
  t("o adaptador nasce pela porta, com o lado seguro no catch", /adaptadorDaCasa\(\{ host: [^\n]*lerChave: \(k\) => \{ try \{ return localStorage\.getItem\(k\); \}/.test(APP) && /calou\("CT2b · a porta da conta", e\); contaDaCasaRef\.current = comRede\(semProvedor\(\)\);/.test(APP));
  t("as folhas só se montam com a porta aberta", /\{casa\.existe \? <LimiteErro><FolhasDaCasa casa=\{casa\} \/><\/LimiteErro> : null\}/.test(APP));
  t("a porta na chegada só com a porta aberta (fechada: null)", /portaDaConta=\{casa\.existe \? \(\{ telefone, primeiraVisita \}\) => <PortaDaContaNaChegada /.test(APP));
  t("a conta no escudo só com a porta aberta (fechada: as props de hoje)", /try \{ if \(casa\.existe\) p\.conta = /.test(APP));
  t("o momento do dia só com a porta aberta", /return casa\.existe && casa\.resumo \? casa\.resumo\.momento : "";/.test(APP));
  t("o pé fechado no lugar das propostas e da pena (as duas escondidas, não apagadas)", /style=\{peFechadoAgora \? \{ display: "none" \} : \{ display: "contents" \}\}/.test(APP) && /style=\{salaDaMesa\.aberta \|\| peFechadoAgora \? \{ display: "none" \} : undefined\}/.test(APP));
  t("o campo não é desmontado nem limpo pelo pé fechado (a frase fica para amanhã)", !/peFechadoAgora[^\n]*setEntrada\(""\)/.test(APP) && /<textarea ref=\{campoRef\} value=\{entrada\}/.test(APP));
  /* o JSX da falha fica intacto (mm15-ligacao e check-guardado o leem por âncora): o pé fechado cala a falha pelo estado */
  t("a linha da ligação partida não repete o pé fechado", /if \(peFechadoAgora\) setFalha\(null\);/.test(APP) && APP.includes("{falha && !carregando && ("));
  t("a virada do dia devolve o foco à linha da pena", /aoDiaVirar: \(\) => \{ try \{ if \(campoRef\.current\) campoRef\.current\.focus\(\); \}/.test(APP));
  t("trazer da conta passa pela importação, com o jogo desmontado", /importPendenteRef\.current = sv; const r = confirmarImportacao\(\);/.test(APP) && /if \(fase !== "jogo"\) return gravar\(\);\s*irMenu\(\); setTimeout\(gravar, 0\);/.test(APP));
  /* componente nunca definido dentro do render: o App não declara função-componente nova da conta */
  t("nenhum componente da conta definido dentro do App (todos vêm de a-conta-no-jogo.jsx)", !/(?:function|const)\s+(PortaDaConta|ContaNoEscudo|FolhasDaCasa|PainelEntrar|PainelConta)\b/.test(APP));
  const JOGO = fs.readFileSync(path.join(SRC, "a-conta-no-jogo.jsx"), "utf8");
  t("o campo de e-mail mora numa folha definida no nível do módulo", /^export function FolhasDaCasa\(/m.test(JOGO) && /^export function PainelEntrar\(/m.test(fs.readFileSync(path.join(SRC, "painel-entrar.jsx"), "utf8")));
}

console.log(`\na conta no jogo: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
