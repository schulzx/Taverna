/* A BANCADA DA SALA A DOIS (SA1 · 17/12/2026) — dois aparelhos, a rota de verdade, nenhuma IA paga.

   A suíte `teste-sala` prova o módulo puro; ninguém nunca tinha jogado a sala com
   dois aparelhos. Esta bancada joga: sobe
     · o Redis de mentira (`redis.mjs`, em memória, conta idas e comandos);
     · a API local (`api.mjs`): `/api/sala` é a ROTA DE VERDADE (`api/sala.js`, com
       o portão) contra esse Redis, e o resto de `/api` é o Narrador de mentira;
     · o `vite dev` com `TAVERNA_API` nela, e um Edge sem janela com um CONTEXTO por
       aparelho (`navegador.mjs`) — dois `localStorage`, dois `BroadcastChannel`:
       os dois só se falam pela rota, como dois celulares.
   E segue o roteiro (`roteiro.json`): criar, entrar, código errado, sala cheia, as
   fichas, os turnos (os dois, só um, o convidado primeiro, juntos), a luta, a
   compra do convidado, a mesa parada, vinte turnos, recarregar e sair.

   O QUE MEDE, a cada turno: os dois veem a MESMA narração (o Narrador de mentira
   devolve uma marca única por turno, «T<n>·<id>») e o MESMO estado (a ficha
   desenhada: nome, moedas, vida, bolsa, grupo); quanto o convidado espera, da
   frase dele à narração na tela dele; quantas idas à rota e comandos de Redis
   (parado e jogando, por minuto); o tamanho do mundo que viaja.

   Uso: node testes/bancada-da-sala/bancada.mjs [--quieto] [--json arquivo] [--roteiro arquivo]
        [--so id,id] [--porta-base 5600] [--cdp 9600]
   Sai com código 1 se algum momento falhar. As portas: vite = base, API = base+1,
   Narrador = base+2, Redis = base+3. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { subirApiLocal } from "./api.mjs";
import { subirNavegador, dorme } from "./navegador.mjs";
import { AJUDANTE, ABRIR_A_PORTA } from "./pagina.mjs";
import { aFrenteDaMesa } from "../../src/a-frente-da-mesa.js";
import { posseDe } from "../../src/quem-tem-o-que.js";
import { idDe } from "../../src/quem-e-quem.js";
import { elencoDaCena } from "../../src/cena.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const QUIETO = args.includes("--quieto");
const BASE = Number(opcao("--porta-base")) || 5600;
const CDP = Number(opcao("--cdp")) || 9600;
const ROTEIRO = JSON.parse(fs.readFileSync(opcao("--roteiro") || path.join(AQUI, "roteiro.json"), "utf8"));
const SO = opcao("--so") ? new Set(opcao("--so").split(",")) : null;
const diz = (...x) => { if (!QUIETO) console.log(...x); };
/* SA-A: `--fotos <pasta>` guarda a tela nos momentos da presença (jpg; a 1400 e a 375) */
const FOTOS = opcao("--fotos");
async function foto(p, nome, { celular = false } = {}) {
  if (!FOTOS) return;
  try {
    if (celular) { await p.cdp("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }); await dorme(1200); }
    await p.avaliar(`(()=>{const e=document.querySelector("[data-faixa-da-vez]");if(e)e.scrollIntoView({block:"center"});return 1})()`);
    await dorme(400);
    const r = await p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 72 });
    fs.writeFileSync(path.join(FOTOS, nome + ".jpg"), Buffer.from(r.data, "base64"));
  } catch (e) { diz("   foto " + nome + " falhou: " + String(e && e.message).slice(0, 120)); }
  if (celular) { try { await p.cdp("Emulation.setDeviceMetricsOverride", { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false }); await dorme(400);
    /* SA-H: a aba de trás só anuncia o tamanho novo quando desenha um quadro; sem estes dois ela ficava no arranjo do celular até a foto seguinte, e o momento lia outra tela */
    for (let i = 0; i < 2; i++) { await p.cdp("Page.captureScreenshot", { format: "jpeg", quality: 10 }); await dorme(300); } } catch { /* segue */ } }
}
const t0 = Date.now();

/* ---------------- os ajudantes ---------------- */
async function esperar(fn, { ms = 30000, passo = 400 } = {}) {
  const fim = Date.now() + ms;
  let v;
  while (Date.now() < fim) {
    try { v = await fn(); if (v) return v; } catch { /* a página pode estar a recarregar */ }
    await dorme(passo);
  }
  return v || null;
}
const B = (p, expr) => p.avaliar(`window.__B?(${expr}):null`);
const fase = (p) => B(p, "__B.fase()");
const clicar = (p, t, exato = false) => B(p, `__B.clicar(${JSON.stringify(t)},{exato:${exato}})`);
const texto = (p) => B(p, "__B.texto()");
/* SA-K (31/12): A FALA NA FOLHA, nos dois aparelhos: nenhuma marca de transporte no que está desenhado, e cada frase
   com o nome do herói. Sem frases (na luta, com a página recolhida), só a marca */
const asFalasNaPagina = async (ctx, falas = {}) => {
  const linhas = [falas.anfitriao && "Lia: " + falas.anfitriao, falas.convidado && "Bento: " + falas.convidado].filter(Boolean);
  const faltas = [];
  for (const [quem, p] of [["A", ctx.A], ["C", ctx.C]]) {
    const pagina = String((await p.avaliar("document.body.innerText")) || "").replace(/\s+/g, " ");
    const marca = /\[JOGADOR[^\]]*\]?/.exec(pagina);
    if (marca) faltas.push(quem + " mostra «" + marca[0] + "»");
    for (const l of linhas) if (!pagina.includes(l)) faltas.push(quem + " não mostra «" + l + "»");
  }
  return { ok: !faltas.length, diz: faltas.length ? faltas.join("; ") : "sem marca" + (linhas.length ? ", cada uma com o nome" : "") };
};
const ficha = (p) => B(p, "__B.ficha()");
const marcas = (p) => B(p, "__B.marcas()");

async function irAoMenu(p) {
  await p.avaliar(ABRIR_A_PORTA);
  /* SA-A (18/12): de 12 voltas para um minuto. Com o cache do Vite frio (node_modules/.vite é
     comum a todos os worktrees, e outro agente o refaz), o menu leva ~20 s a desenhar depois do
     toque, e a bancada desistia antes — 0 de 19 sem nada mudar no jogo. */
  for (let i = 0, fim = Date.now() + 60000; i < 12 || Date.now() < fim; i++) {
    const f = await fase(p);
    if (f === "menu") return true;
    /* a chegada leva ao menu pelo «arquivo»; a porta é aberta de novo antes de o menu desenhar */
    for (const t of ["Tenho uma campanha em arquivo", "A campanha em arquivo", "Arquivo", "Mais opções", "Menu", "Voltar ao menu", "voltar ao menu"]) { if ((await clicar(p, t)) === "clicou") break; }
    await dorme(700);
  }
  return (await fase(p)) === "menu";
}

async function abrirAparelho(nav, nome, { ls = null } = {}) {
  const p = await nav.aparelho(nome);
  await p.scriptNoCarregar(AJUDANTE);
  await p.navegar(`http://127.0.0.1:${BASE}/package.json`);
  await p.avaliar(`(()=>{localStorage.clear();sessionStorage.clear();const e=${JSON.stringify(ls || {})};for(const k of Object.keys(e))localStorage.setItem(k,e[k]);return 1})()`);
  await p.navegar(`http://127.0.0.1:${BASE}/`);
  await esperar(async () => (await fase(p)) !== null && (await texto(p)).length > 20, { ms: 90000 });
  await p.avaliar(ABRIR_A_PORTA);
  return p;
}

/* a ficha da criação: nome, sobrenome, conceito, sexo, e os pontos todos */
async function montarFicha(p, f) {
  await esperar(async () => (await fase(p)) === "personagem", { ms: 30000 });
  await B(p, `__B.preencher('input[placeholder="ex.: Ume"]',${JSON.stringify(f.nome)})`);
  await B(p, `__B.preencher('input[placeholder="ex.: das Fendas"]',${JSON.stringify(f.sobrenome)})`);
  await B(p, `__B.preencher('input[placeholder^="Escreva uma breve frase"]',${JSON.stringify(f.conceito)})`);
  await clicar(p, f.sexo, true);
  for (let i = 0; i < 60; i++) {
    const r = await p.avaliar(`(()=>{const b=Array.from(document.querySelectorAll("button")).find(b=>/ENTRAR NA TAVERNA/.test(b.innerText));if(b&&!b.disabled)return "pronto";const mais=Array.from(document.querySelectorAll("button")).filter(b=>b.innerText.trim()==="+"&&!b.disabled);if(!mais.length)return "sem +";mais[${i}%mais.length].click();return "mais"})()`);
    if (r === "pronto") break;
    await dorme(80);
  }
  return clicar(p, "ENTRAR NA TAVERNA");
}

/* ---------------- a medida ---------------- */
const contagem = { marca: 0 };
function novaMarca() { contagem.marca++; return `«T${contagem.marca}·${Math.random().toString(36).slice(2, 6)}»`; }

/* o estado comparável dos dois lados.
   SA-B (22/12) · ASSERÇÃO MOVIDA, e o motivo: até aqui o juiz comparava a ficha DESENHADA nos dois
   aparelhos, porque os dois desenhavam a mesma — a do herói de quem abriu a mesa, com o outro no
   grupo. Com a lente (src/a-frente-da-mesa.js), quem entrou vê o herói DELE à frente: a ficha
   desenhada difere de propósito, e compará-la acusaria a lente de quebrar a mesa. O que tem de ser
   igual é o MUNDO. O juiz tira a lente com a própria peça — ela é involução: a segunda volta, com o
   id que a marca da frente guarda, devolve o mundo de quem abriu — e só então compara, campo a
   campo, o mesmo recorte de antes (nome, moedas, vida, bolsa, grupo). A ficha à frente de cada um
   segue lida à parte (`frenteDoConvidado`), para o momento das fichas. */
const fichaDe = (p) => {
  if (!p || typeof p !== "object") return null;
  const nome = (i) => (typeof i === "string" ? i : i && i.nome ? i.nome + (i.qtd > 1 ? " x" + i.qtd : "") : "?");
  return { nome: p.nome || "", moedas: p.moedas, vida: p.vida, xp: p.xp, inv: (Array.isArray(p.inventario) ? p.inventario : []).filter(Boolean).map(nome).sort(), grupo: (p.grupo || []).map((c) => ({ nome: c.nome, vida: c.vida, moedas: c.moedas, deJogador: !!c.deJogador })) };
};
const semLente = (p) => { const dono = p && p.lente && p.lente.dono; return dono ? aFrenteDaMesa({ personagem: p }, dono).personagem : p; };
async function estadoDosDois(A, C) {
  const [pa, pc] = await Promise.all([B(A, "__B.personagem()"), B(C, "__B.personagem()")]);
  const fa = fichaDe(semLente(pa)), fc = fichaDe(semLente(pc));
  const chave = (f) => (f ? JSON.stringify({ nome: f.nome, moedas: f.moedas, vida: f.vida, inv: f.inv, grupo: f.grupo }) : "sem ficha");
  return { iguais: !!fa && !!fc && chave(fa) === chave(fc), anfitriao: fa, convidado: fc, frenteDoAnfitriao: fichaDe(pa), frenteDoConvidado: fichaDe(pc), lenteNoConvidado: !!(pc && pc.lente) };
}

/* UM TURNO A DOIS: a marca entra na fila do Narrador de mentira, cada um escreve na
   ordem, e espera-se a marca na tela dos dois */
async function jogarTurno(ctx, { ordem = ["anfitriao", "convidado"], anfitriao = null, convidado = null, espera = 60000 } = {}) {
  const { A, C, api } = ctx;
  const marca = novaMarca();
  api.narrador.fila.push(`${marca} A cena anda um passo, e os dois a veem andar.`);
  const pag = { anfitriao: A, convidado: C };
  const frase = { anfitriao, convidado };
  const envio = {};
  const quem = ordem === "juntos" ? ["anfitriao", "convidado"] : ordem;
  if (ordem === "juntos") {
    await Promise.all(quem.filter((q) => frase[q]).map(async (q) => { envio[q] = { t: Date.now(), r: await B(pag[q], `__B.agir(${JSON.stringify(frase[q])})`) }; }));
  } else {
    for (const q of quem) {
      if (!frase[q]) continue;
      envio[q] = { t: Date.now(), r: await B(pag[q], `__B.agir(${JSON.stringify(frase[q])})`) };
      await dorme(1500);
    }
  }
  const viu = {};
  await Promise.all(["anfitriao", "convidado"].map(async (q) => {
    const ok = await esperar(async () => ((await marcas(pag[q])) || []).includes(marca), { ms: espera, passo: 300 });
    viu[q] = ok ? Date.now() : null;
  }));
  /* o turno ficou preso num cartão do anfitrião (a proposta da frase): anota-se, e larga-se como quem joga faria */
  let cartaoSegurou = "";
  if (!viu.anfitriao) { cartaoSegurou = (await cartoes(A)) || ""; if (cartaoSegurou) { cartaoSegurou += " → " + (await largarCartao(A)); await dorme(1500); } }
  /* a narração chegou; o estado assenta (o autosave e a publicação) */
  await dorme(2500);
  const est = await estadoDosDois(A, C);
  const esperaConvidado = envio.convidado && viu.convidado ? viu.convidado - envio.convidado.t : null;
  /* a marca ficou na fila (ninguém pediu ao Narrador): o turno não partiu */
  const sobrou = api.narrador.fila.indexOf(`${marca} A cena anda um passo, e os dois a veem andar.`);
  if (sobrou >= 0) api.narrador.fila.splice(sobrou, 1);
  return { cartaoSegurou, marca, envio, viuAnfitriao: !!viu.anfitriao, viuConvidado: !!viu.convidado, esperaConvidado, estado: est, partiu: sobrou < 0 };
}

function custoDesde(ctx, desde) {
  const idas = ctx.api.idas.filter((x) => x.t >= desde.t);
  const min = Math.max(1 / 60, (Date.now() - desde.t) / 60000);
  const porAcao = {};
  for (const x of idas) porAcao[x.acao] = (porAcao[x.acao] || 0) + 1;
  return {
    minutos: +min.toFixed(2),
    idasPorMinuto: +(idas.length / min).toFixed(1),
    comandosPorMinuto: +((ctx.api.redis.conta.comandos - desde.comandos) / min).toFixed(1),
    idasAoUpstashPorMinuto: +((ctx.api.redis.conta.idas - desde.idasRedis) / min).toFixed(1),
    porAcao,
    recusas: idas.filter((x) => x.status >= 400).map((x) => x.acao + ":" + x.status).slice(0, 8),
    bytesSaidaPorMinuto: Math.round(idas.reduce((s, x) => s + x.saida, 0) / min),
  };
}
const marco = (ctx) => ({ t: Date.now(), comandos: ctx.api.redis.conta.comandos, idasRedis: ctx.api.redis.conta.idas });
const tamanhoDoMundo = (ctx) => { for (const [k, v] of ctx.api.redis.kv) if (/:mundo$/.test(k)) return typeof v === "string" ? v.length : 0; return 0; };

const cartoes = async (p) => p.avaliar(`Array.from(document.querySelectorAll("[data-momento]")).filter(e=>!/^(dado|outras-ofertas|sinal-na-estrada)$/.test(e.getAttribute("data-momento"))).map(e=>e.getAttribute("data-momento")+":"+e.innerText.replace(/\\s+/g," ").slice(0,60)).join(" | ")`);
/* SA-B (22/12): o mesmo, com a forma de cada um (o aria-label que a soleira dá) — «o que o mundo oferece
   agora» é o convite que nasce do save, e não a proposta de uma frase */
const cartoesComForma = async (p) => p.avaliar(`Array.from(document.querySelectorAll("[data-momento]")).map(e=>e.getAttribute("data-momento")+"["+(e.getAttribute("aria-label")||"")+"]:"+e.innerText.replace(/\\s+/g," ").slice(0,50)).join(" | ")`);
/* o cartão que segura o turno (a proposta da frase) sai com «Reescrever», como faria quem joga, para o roteiro seguir */
/* SA-D (22/12): O ERRO ERA DA BANCADA. O convite «O que o mundo oferece agora» (o data-momento «proposta» que nasce do
   save, a mesma soleira) não é a proposta de uma frase — e largarCartao clicava o botão principal DELE («Ir até O
   Ossário do Corvo»), como se fosse o «Agora não» de um cartão: o grupo andava para outro sítio, e a luta e os vinte
   turnos seguiam num mundo que o roteiro não pediu. O convite fica fora (o aria-label da soleira o diz), e só se larga
   o cartão de uma frase. */
const OFERTA_DO_MUNDO = "O que o mundo oferece agora";
const largarCartao = async (p) => p.avaliar(`(async()=>{const daFrase=()=>Array.from(document.querySelectorAll("[data-momento]")).filter(e=>e.getAttribute("aria-label")!==${JSON.stringify(OFERTA_DO_MUNDO)});const pr=daFrase().filter(e=>e.getAttribute("data-momento")==="proposta").map(e=>e.querySelector("[data-momento-principal]")).find(Boolean);if(pr){pr.click();await new Promise(r=>setTimeout(r,500))}const b=daFrase().flatMap(e=>Array.from(e.querySelectorAll("button"))).find(b=>/^(Reescrever|Agora não|Não|Cancelar|Deixar)/i.test(b.innerText.trim()));const bs=daFrase().flatMap(e=>Array.from(e.querySelectorAll("button"))).map(b=>(b.innerText||b.getAttribute("aria-label")||"").trim().replace(/\\s+/g," ").slice(0,30));if(b){b.click();return "largou "+JSON.stringify(bs)}return "nada "+JSON.stringify(bs)})()`);

/* a bolsa dos dois, pela posse, no save de quem abriu; e onde a mesa está */
const bolsas = async (A) => {
    const save = await A.avaliar(`(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^taverna_save/.test(k))continue;try{const j=JSON.parse(localStorage.getItem(k));if(j.personagem&&String(j.personagem.nome||"").startsWith(${JSON.stringify(ROTEIRO.fichas.anfitriao.nome)}))return {personagem:j.personagem,posses:j.posses||null,jornada:j.jornada||null,cidade:j.cidadeAtual||"",mapa:j.mapa||null,lugar:(j.lugar&&j.lugar.nome)||""}}catch{}}return null})()`);
    if (!save) return { dela: null, dele: null, itens: "", onde: "", rota: "" };
    const g = (save.personagem.grupo || []).find((x) => x.deJogador) || {};
    const p = posseDe(idDe(g, "grupo"), save.posses, save.personagem, {});
    const rotas = (save.mapa && save.mapa.rotas) || [], /* só a cidade que o herói conhece: a outra o jogo não reconhece pelo nome */
    conhece = (n) => ((save.mapa && save.mapa.cidades) || []).some((c) => c.nome === n && c.descoberta !== false), r = rotas.find((x) => (x.de === save.cidade && conhece(x.para)) || (x.para === save.cidade && conhece(x.de)));
    return { onde: JSON.stringify([save.cidade, save.lugar, save.jornada && save.jornada.para]), rota: r ? (r.de === save.cidade ? r.para : r.de) : "", dela: save.personagem.moedas, dele: p.moedas, itens: JSON.stringify([p.itens, p.usos, g.inventario, g.suprimentos, save.personagem.suprimentos]) };
};
const cartaoAberto = (p) => p.avaliar(`Array.from(document.querySelectorAll('[data-momento="proposta-aberta"]')).map(e=>e.innerText.replace(/\\s+/g," ")).join(" | ")`);

/* ---------------- os momentos ---------------- */
const MOMENTOS = {
  async criar(ctx) {
    const { A } = ctx;
    if (!(await irAoMenu(A))) return { ok: false, viu: "o anfitrião não chegou ao menu (" + (await fase(A)) + ")" };
    await clicar(A, "Criar uma sala");
    const cod = await esperar(() => B(A, "__B.codigo()"), { ms: 15000 });
    ctx.codigo = cod;
    const canal = await esperar(async () => /SALA NA INTERNET/.test(await texto(A)) ? "rede" : null, { ms: 15000 });
    return { ok: !!cod && canal === "rede", viu: `código ${cod || "—"}; canal ${canal || "não ligou à rede"}` };
  },
  async "codigo-errado"(ctx, m) {
    const { C } = ctx;
    if (!(await irAoMenu(C))) return { ok: false, viu: "o convidado não chegou ao menu" };
    await clicar(C, "Entrar com código");
    await esperar(async () => (await fase(C)) === "entrar", { ms: 10000 });
    await B(C, `__B.preencher('input[placeholder="ABC123"]',${JSON.stringify(m.codigo)})`);
    await clicar(C, "ENTRAR", true);
    await dorme(m.espera || 12000);
    const t = await texto(C);
    const linha = (t.match(/(Sentando à mesa…|[^.]*não existe[^.]*|[^.]*ninguém respondeu[^.]*|[^.]*não respondeu[^.]*|[^.]*nenhuma sala[^.]*)/i) || [""])[0];
    /* passou: a tela diz, em até ~12 s, que ninguém está do outro lado — e há saída */
    const preso = /Sentando à mesa…/.test(t) && !/não existe|ninguém|nenhuma sala|não respondeu/i.test(t.replace(/O ponto de encontro na internet não respondeu/, ""));
    const saida = (await clicar(C, "voltar ao menu")) === "clicou" || (await clicar(C, "sair")) === "clicou" || (await clicar(C, "Sair da sala")) === "clicou";
    await dorme(800);
    return { ok: !preso && saida, viu: `depois de ${Math.round((m.espera || 12000) / 1000)} s: «${linha || t.slice(0, 120)}»; saída ${saida ? "sim" : "não"}` };
  },
  async entrar(ctx) {
    const { A, C } = ctx;
    if ((await fase(C)) !== "menu" && !(await irAoMenu(C))) return { ok: false, viu: "o convidado não voltou ao menu" };
    await clicar(C, "Entrar com código");
    await esperar(async () => (await fase(C)) === "entrar", { ms: 10000 });
    await B(C, `__B.preencher('input[placeholder="ABC123"]',${JSON.stringify(ctx.codigo)})`);
    const ti = Date.now();
    await clicar(C, "ENTRAR", true);
    const naA = await esperar(async () => /Os dois sentaram/.test(await texto(A)), { ms: 30000 });
    const naC = await esperar(async () => /anfitrião está criando o mundo/.test(await texto(C)), { ms: 30000 });
    return { ok: !!naA && !!naC, viu: `o anfitrião vê os dois sentados: ${naA ? "sim" : "não"}; o convidado vê a espera do mundo: ${naC ? "sim" : "não"}`, espera: Date.now() - ti };
  },
  async terceiro(ctx, m) {
    const X = await abrirAparelho(ctx.nav, "terceiro");
    ctx.X = X;
    await irAoMenu(X);
    await clicar(X, "Entrar com código");
    await esperar(async () => (await fase(X)) === "entrar", { ms: 10000 });
    await B(X, `__B.preencher('input[placeholder="ABC123"]',${JSON.stringify(ctx.codigo)})`);
    await clicar(X, "ENTRAR", true);
    const cheia = await esperar(async () => /sala está cheia/i.test(await texto(X)), { ms: m.espera || 12000 });
    const t = await texto(X);
    /* e os dois de dentro continuam os dois */
    const aindaDois = /Os dois sentaram/.test(await texto(ctx.A));
    await X.fecharAba();
    return { ok: !!cheia && aindaDois, viu: cheia ? "o terceiro lê «a sala está cheia»" : `o terceiro vê: «${(t.match(/Sentando à mesa…|[^.]{0,80}cheia[^.]{0,40}/) || [t.slice(0, 100)])[0]}»; os dois de dentro seguem: ${aindaDois ? "sim" : "não"}` };
  },
  async fichas(ctx) {
    const { A, C } = ctx;
    const R = ROTEIRO;
    await clicar(A, "CRIAR O MUNDO");
    await esperar(async () => (await fase(A)) === "mundo", { ms: 15000 });
    await B(A, `__B.preencher('input[placeholder="A Maré de Ferro"]',${JSON.stringify(R.mundo.nome)})`);
    await clicar(A, R.mundo.genero);
    await dorme(300);
    await clicar(A, "FORJAR ESTE MUNDO");
    /* o léxico do Narrador de mentira não chega: a leitura desiste e o mundo segue genérico */
    const montarA = await esperar(async () => (await fase(A)) === "personagem" || (await clicar(A, "MONTAR O PERSONAGEM")) === "clicou", { ms: 120000, passo: 1000 });
    if (!montarA) return { ok: false, viu: "o anfitrião não chegou a montar o personagem: «" + (await texto(A)).slice(0, 160) + "»" };
    await montarFicha(A, R.fichas.anfitriao);
    const montarC = await esperar(async () => (await fase(C)) === "personagem" || (await clicar(C, "MONTAR O PERSONAGEM")) === "clicou", { ms: 60000, passo: 800 });
    if (!montarC) return { ok: false, viu: "o convidado não chegou a montar: «" + (await texto(C)).slice(0, 160) + "»" };
    const ti = Date.now();
    await montarFicha(C, R.fichas.convidado);
    const jogoA = await esperar(async () => (await fase(A)) === "jogo", { ms: 90000, passo: 800 });
    const jogoC = await esperar(async () => (await fase(C)) === "jogo", { ms: 90000, passo: 800 });
    await dorme(4000);
    if (!jogoA || !jogoC) {
      for (const p of [A, C]) diz("   [" + p.nome + "] fase " + (await fase(p)) + " · botões " + JSON.stringify(((await B(p, "__B.botoes()")) || []).slice(0, 14)) + " · «" + String(await texto(p)).slice(0, 300) + "»");
    }
    const est = await estadoDosDois(A, C);
    /* SA-B (22/12): a régua nova — cada um vê o SEU herói à frente: quem entrou vê o dele (e não o de
       quem abriu), com quem abriu no grupo como jogadora; quem abriu vê o dela, como sempre. E o mundo,
       tirada a lente, é um só (estadoDosDois). */
    const nomeC = est.frenteDoConvidado && est.frenteDoConvidado.nome;
    const nomeA = est.frenteDoAnfitriao && est.frenteDoAnfitriao.nome;
    const grupoA = est.frenteDoAnfitriao ? est.frenteDoAnfitriao.grupo.map((g) => g.nome).join(",") : "";
    const grupoC = est.frenteDoConvidado ? est.frenteDoConvidado.grupo.map((g) => g.nome + (g.deJogador ? "*" : "")).join(",") : "";
    const oDele = !!nomeC && nomeC.startsWith(R.fichas.convidado.nome);
    const oDela = !!nomeA && nomeA.startsWith(R.fichas.anfitriao.nome);
    const elaNoGrupo = !!est.frenteDoConvidado && est.frenteDoConvidado.grupo.some((g) => g.deJogador && g.nome.startsWith(R.fichas.anfitriao.nome));
    const [cmA, cmC] = await Promise.all([cartoesComForma(A), cartoesComForma(C)]);
    return {
      ok: !!jogoA && !!jogoC && est.iguais && oDele && oDela && elaNoGrupo,
      viu: `os dois na cena: anfitrião ${jogoA ? "sim" : "não"}, convidado ${jogoC ? "sim" : "não"} (${Math.round((Date.now() - ti) / 1000)} s); a ficha que o convidado vê como SUA é «${nomeC || "—"}» (${oDele ? "a DELE" : "NÃO é a dele"}), com o grupo ${grupoC || "—"}; quem abriu vê «${nomeA || "—"}», com o grupo ${grupoA || "—"}; o mundo sem a lente: ${est.iguais ? "igual" : "DIFERENTE"}`,
      estadoIgual: est.iguais,
      cartoes: { anfitriao: cmA || "", convidado: cmC || "" },
    };
  },
  async turno(ctx, m) {
    const r = await jogarTurno(ctx, m);
    ctx.turnos.push(r);
    /* SA-K: o momento também exige a fala com o nome do herói, sem a marca: a bancada passava com «[JOGADOR 2 — …]» à vista */
    const falas = await asFalasNaPagina(ctx, m);
    return { ok: r.viuAnfitriao && r.viuConvidado && r.estado.iguais && falas.ok, viu: `narração nos dois: ${r.viuAnfitriao ? "A" : "-"}${r.viuConvidado ? "C" : "-"}; estado igual: ${r.estado.iguais ? "sim" : "não"}; as falas na folha: ${falas.diz}; envio ${JSON.stringify(Object.fromEntries(Object.entries(r.envio).map(([k, v]) => [k, v.r])))}${r.cartaoSegurou ? `; o turno parou no cartão «${r.cartaoSegurou.slice(0, 80)}»` : ""}`, esperaConvidado: r.esperaConvidado };
  },
  async "so-um"(ctx, m) {
    const { A, C } = ctx;
    const pag = { anfitriao: A, convidado: C };
    const outro = m.quem === "anfitriao" ? "convidado" : "anfitriao";
    const marca = novaMarca();
    ctx.api.narrador.fila.push(`${marca} Só um falou, e a cena esperou o outro.`);
    await B(pag[m.quem], `__B.agir(${JSON.stringify(m.frase)})`);
    await dorme(m.espera || 15000);
    const partiu = !ctx.api.narrador.fila.includes(`${marca} Só um falou, e a cena esperou o outro.`);
    const tq = await texto(pag[m.quem]);
    const to = await texto(pag[outro]);
    /* o que cada um lê enquanto espera: a faixa da vez diz quem já escreveu */
    const faixa = /escrevendo|Esperando|esperando|ainda não escreveu|falta/i;
    const outroSabe = faixa.test(to) && to.includes(m.frase.slice(0, 20));
    const quemSabe = faixa.test(tq);
    /* e o turno se completa quando o outro escreve */
    await B(pag[outro], `__B.agir(${JSON.stringify(m.depois)})`);
    const chegou = await esperar(async () => ((await marcas(A)) || []).includes(marca) && ((await marcas(C)) || []).includes(marca), { ms: 60000 });
    return { ok: !partiu && outroSabe && quemSabe && !!chegou, viu: `em ${Math.round((m.espera || 15000) / 1000)} s o turno ${partiu ? "PARTIU sem o outro" : "esperou"}; quem escreveu vê a espera: ${quemSabe ? "sim" : "não"}; o outro lê a frase dele: ${outroSabe ? "sim" : "não"}; completou-se depois: ${chegou ? "sim" : "não"}. Não há saída se o outro não escrever (sem «passar a vez»).` };
  },
  async luta(ctx, m) {
    const r = await jogarTurno(ctx, { ordem: ["anfitriao", "convidado"], anfitriao: m.anfitriao, convidado: m.convidado });
    ctx.turnos.push(r);
    const emLuta = async (p) => p.avaliar(`!!document.querySelector('[data-batalha],[data-momento="rolagem"],[aria-label*="Iniciativa"],[aria-label*="iniciativa"]')||/INICIATIVA|Rodada [0-9]/.test(document.body.innerText)`);
    const [la, lc] = await Promise.all([emLuta(ctx.A), emLuta(ctx.C)]);
    const [ca, cc] = await Promise.all([cartoes(ctx.A), cartoes(ctx.C)]);
    ctx.numeros.cartaoNaLuta = { anfitriao: (await cartoesComForma(ctx.A)) || "", convidado: (await cartoesComForma(ctx.C)) || "" };
    return { ok: r.viuAnfitriao && r.viuConvidado && r.estado.iguais && la === lc, viu: `narração nos dois: ${r.viuAnfitriao ? "A" : "-"}${r.viuConvidado ? "C" : "-"} (o turno ${r.partiu ? "partiu" : "NÃO partiu"}); luta aberta: anfitrião ${la ? "sim" : "não"}, convidado ${lc ? "sim" : "não"}; cartão no anfitrião «${ca || "nenhum"}», no convidado «${cc || "nenhum"}»; estado igual: ${r.estado.iguais ? "sim" : "não"}`, esperaConvidado: r.esperaConvidado };
  },
  /* SA-E (24/12) · ASSERÇÃO MOVIDA, e o motivo: até aqui a compra passava se ninguém errado pagasse — e ninguém pagava,
     porque o cartão de quem entrou não existia. Agora a régua é a promessa inteira: o cartão aparece SÓ na tela de quem
     comprou; o outro lê que ele está decidindo, sem botão, e o turno espera; o clique aplica; e a moeda sai da bolsa de quem
     comprou (uma tocha, que o balcão da cidade sempre tem: a banca do mercador sai do mundo sorteado, e a corda de antes
     nem sempre estava à venda) — lida pela POSSE (posseDe, no save de quem abriu), porque `grupo[].moedas` é só a base desde o pacote C. */
  async compra(ctx, m) {
    const { A, C, api } = ctx;
    const cartao = cartaoAberto;
    const antes = await bolsas(A);
    const marca = novaMarca(), fala = `${marca} A banca fecha a conta, e a rua segue.`;
    api.narrador.fila.push(fala);
    await B(C, `__B.agir(${JSON.stringify(m.convidado)})`);
    await dorme(1500);
    await B(A, `__B.agir(${JSON.stringify(m.anfitriao)})`);
    const abriu = await esperar(() => cartao(C), { ms: 30000 });
    await dorme(2500);
    const [ca, cc, ta] = [await cartao(A), await cartao(C), await texto(A)];
    await foto(C, "compra-dono"); await foto(C, "compra-dono-375", { celular: true }); await foto(A, "compra-outro");
    const decide = /está decidindo/.test(ta);
    const esperou = api.narrador.fila.includes(fala);
    const meio = await bolsas(A);
    const clique = abriu ? await C.avaliar(`(()=>{const e=document.querySelector('[data-momento="proposta-aberta"]');const b=e&&Array.from(e.querySelectorAll("button")).filter(b=>!b.hasAttribute("aria-expanded")).find(b=>!/^(Reescrever|Agora não|Não dar)/i.test(b.innerText.trim()));if(!b)return "sem botão";if(b.disabled)return "impedido";b.click();return "clicou: "+b.innerText.trim()})()`) : "sem cartão";
    const chegou = await esperar(async () => ((await marcas(A)) || []).includes(marca) && ((await marcas(C)) || []).includes(marca), { ms: 60000 });
    await dorme(2500);
    const depois = await bolsas(A), est = await estadoDosDois(A, C);
    const i = api.narrador.fila.indexOf(fala); if (i >= 0) api.narrador.fila.splice(i, 1);
    ctx.numeros.cartaoDoDono = { noDono: cc || "", noOutro: ca || "", clique };
    const ok = !!abriu && !ca && decide && esperou && meio.dele === antes.dele && /^clicou/.test(clique) && !!chegou && depois.dele < antes.dele && depois.dela === antes.dela && depois.itens !== antes.itens && est.iguais;
    return { ok, viu: `cartão só em quem comprou: ${abriu && !ca ? "sim" : "NÃO"} («${String(cc || "nenhum").slice(0, 160)}»; no outro «${ca || "nenhum"}»); o outro lê «está decidindo»: ${decide ? "sim" : "não"}; o turno esperou: ${esperou ? "sim" : "não"}; ${clique}; narração nos dois: ${chegou ? "sim" : "não"}; bolsa de quem comprou ${antes.dele}→${meio.dele}→${depois.dele}; de quem abriu ${antes.dela}→${depois.dela}; a coisa chegou: ${depois.itens !== antes.itens ? "sim" : "não"}; estado igual: ${est.iguais ? "sim" : "não"}` };
  },
  /* SA-E: cada caminho do cartão (roteiro-cartoes.json) */
  async cartao(ctx, m) {
    const { A, C, api } = ctx;
    const pag = { anfitriao: A, convidado: C }, D = pag[m.dono], O = pag[m.dono === "convidado" ? "anfitriao" : "convidado"];
    const antes = await bolsas(A);
    const marca = novaMarca(), fala = `${marca} A rua segue.`;
    api.narrador.fila.push(fala);
    /* {perto}: o sítio que a própria soleira oferece («Ir até O Ossário do Corvo») */
    const perto = await C.avaliar(`((document.body.innerText.match(/Ir até ([^\\n]+)/)||[])[1]||"").trim()`);
    const pessoa = await C.avaliar(`((document.body.innerText.match(/(?:falar com|Ouvir) ([^\\n:.]+)/)||[])[1]||"").trim()`);
    const f = (x) => x.replace("{cidade}", antes.rota).replace("{perto}", perto).replace("{pessoa}", pessoa);
    await B(C, `__B.agir(${JSON.stringify(f(m.convidado))})`);
    await dorme(1500);
    await B(A, `__B.agir(${JSON.stringify(f(m.anfitriao))})`);
    /* o cartão de quem abriu é o de sempre: nasce fechado, e o primeiro toque abre-o */
    const abriu = await esperar(async () => { const c = await cartaoAberto(D); if (c) return c; await D.avaliar(`(()=>{const e=Array.from(document.querySelectorAll('[data-momento="proposta"]')).find(e=>e.innerText.includes("«"));const b=e&&e.querySelector("[data-momento-principal]");if(b)b.click();return 1})()`); return ""; }, { ms: 30000, passo: 900 });
    await dorme(2500);
    const noOutro = await cartaoAberto(O), decide = /está decidindo/.test(await texto(O)), esperou = api.narrador.fila.includes(fala);
    await foto(D, "cartao-" + m.id);
    /* SA-H (SA-2): o que o dono lê na tela dele enquanto decide */
    const peDoDono = await texto(D), erraNoDono = /O turno sai quando os dois escreverem/.test(peDoDono);
    /* SA-H (SA-5): o aparelho do dono recarrega com o cartão à frente, e o cartão volta antes do clique */
    let voltouOCartao = true;
    if (m.recarrega && abriu) {
      await D.recarregar();
      await dorme(3000);
      voltouOCartao = !!(await esperar(async () => { for (const x of ["Continuar", "CONTINUAR"]) if ((await fase(D)) !== "jogo" && (await clicar(D, x)) === "clicou") break; const c = await cartaoAberto(D); return c && c.slice(0, 60) === String(abriu).slice(0, 60) ? c : ""; }, { ms: 60000, passo: 900 }));
      await dorme(1500);
      await foto(D, "cartao-" + m.id + "-de-volta");
    }
    /* SA-H (SA-5): o dono some com o cartão à frente, e quem abriu segue sem ele: conta como «reescrever» */
    if (m.some && abriu) {
      await D.cdp("Page.setWebLifecycleState", { state: "frozen" });
      const nome = m.nomeDaDupla || "Bento";
      const oferta = !!(await esperar(async () => new RegExp("Seguir sem " + nome).test(await texto(O)), { ms: 45000, passo: 1000 }));
      await foto(O, "cartao-" + m.id + "-seguir-sem");
      const tocou = oferta ? await clicar(O, "Seguir sem " + nome) : "nenhum";
      const partiu = !!(await esperar(async () => ((await marcas(O)) || []).includes(marca), { ms: 60000 }));
      await D.cdp("Page.setWebLifecycleState", { state: "active" });
      const viu = !!(await esperar(async () => ((await marcas(D)) || []).includes(marca), { ms: 45000 }));
      await dorme(2500);
      const saiu = !(await cartaoAberto(D)), d = await bolsas(A), e2 = await estadoDosDois(A, C);
      const i2 = api.narrador.fila.indexOf(fala); if (i2 >= 0) api.narrador.fila.splice(i2, 1);
      const nada = d.dele === antes.dele && d.dela === antes.dela && d.onde === antes.onde;
      return { ok: !noOutro && decide && esperou && !erraNoDono && oferta && tocou === "clicou" && partiu && viu && saiu && nada && e2.iguais, viu: `cartão «${String(abriu).slice(0, 120)}»; decidindo ${decide}; esperou ${esperou}; «Seguir sem ${nome}» ${oferta} (${tocou}); o turno de quem ficou partiu ${partiu}; de volta, ele vê a narração ${viu} e o cartão saiu ${saiu}; nada mudou de mão ${nada}; estado igual ${e2.iguais}` };
    }
    const clique = await D.avaliar(`(()=>{const e=document.querySelector('[data-momento="proposta-aberta"]');const bs=e?Array.from(e.querySelectorAll("button")).filter(b=>!b.hasAttribute("aria-expanded")):[];const recuo=/^(Reescrever|Não dar)/i;const b=bs.find(b=>recuo.test(b.innerText.trim())===${m.resposta !== "sim"});if(!b)return "sem botão";if(b.disabled)return "impedido";b.click();return "clicou: "+b.innerText.trim()})()`);
    let voltou = true;
    if (m.depois) {
      await dorme(4000);
      voltou = api.narrador.fila.includes(fala) && (await D.avaliar(`(document.querySelector("textarea")||{}).value||""`)) === f(m[m.dono]);
      await B(D, `__B.agir(${JSON.stringify(m.depois)})`);
    }
    const chegou = await esperar(async () => ((await marcas(A)) || []).includes(marca) && ((await marcas(C)) || []).includes(marca), { ms: 60000 });
    await dorme(2500);
    const depois = await bolsas(A), est = await estadoDosDois(A, C), ta = await texto(A);
    const i = api.narrador.fila.indexOf(fala); if (i >= 0) api.narrador.fila.splice(i, 1);
    const bolsa = m.parte ? depois.onde !== antes.onde : depois.dele - antes.dele === m.dele && depois.dela - antes.dela === m.dela;
    const diz1 = (!m.linha || ta.includes(m.linha)) && (!m.nunca || !ta.includes(m.nunca)) && (!m.noCartao || String(abriu).includes(m.noCartao));
    return { ok: !!abriu && !noOutro && !erraNoDono && voltouOCartao && decide && esperou && /^clicou/.test(clique) && voltou && !!chegou && bolsa && diz1 && est.iguais, viu: `cartão «${String(abriu || "nenhum").slice(0, 230)}»; no outro «${noOutro || "nenhum"}»; decidindo ${decide}; o dono lê a espera dos dois ${erraNoDono}; ${m.recarrega ? `recarregou e o cartão voltou ${voltouOCartao}; ` : ""}esperou ${esperou}; ${clique}; a frase voltou ${voltou}; narração ${!!chegou}; dele ${antes.dele}→${depois.dele}, dela ${antes.dela}→${depois.dela}; lugar ${antes.onde}→${depois.onde}; as linhas ${diz1}; estado igual ${est.iguais}` };
  },
  async parado(ctx, m) {
    const ini = marco(ctx);
    await dorme(m.espera || 60000);
    const c = custoDesde(ctx, ini);
    ctx.numeros.parado = c;
    return { ok: true, viu: `parados ${c.minutos} min: ${c.idasPorMinuto} idas/min à rota, ${c.comandosPorMinuto} comandos/min no Redis (${c.idasAoUpstashPorMinuto} idas/min ao Upstash)`, custo: c };
  },
  async vinte(ctx, m) {
    const ini = marco(ctx);
    const res = [];
    const mundoAntes = tamanhoDoMundo(ctx);
    for (let i = 0; i < (m.n || 20); i++) {
      const r = await jogarTurno(ctx, { anfitriao: `${m.anfitriao} (${i + 1})`, convidado: `${m.convidado} (${i + 1})` });
      ctx.turnos.push(r);
      res.push(r);
      if (!r.viuAnfitriao && !r.viuConvidado) break;
    }
    const c = custoDesde(ctx, ini);
    ctx.numeros.jogando = c;
    const mundo = tamanhoDoMundo(ctx);
    const saveA = await B(ctx.A, "__B.saveTam()");
    const ok = res.length === (m.n || 20) && res.every((r) => r.viuAnfitriao && r.viuConvidado && r.estado.iguais) && mundo < 900 * 1024;
    const esperas = res.map((r) => r.esperaConvidado).filter((x) => x != null).sort((a, b) => a - b);
    ctx.numeros.mundo = { antes: mundoAntes, depois: mundo, porTurno: res.length ? Math.round((mundo - mundoAntes) / res.length) : 0, saveDoAnfitriao: saveA };
    return {
      ok,
      viu: `${res.filter((r) => r.viuAnfitriao && r.viuConvidado).length}/${res.length} turnos com a narração nos dois; estado igual em ${res.filter((r) => r.estado.iguais).length}; o mundo na rota ${Math.round(mundoAntes / 1024)}→${Math.round(mundo / 1024)} KB (teto 900); jogando: ${c.idasPorMinuto} idas/min, ${c.comandosPorMinuto} comandos/min; recusas: ${c.recusas.join(", ") || "nenhuma"}`,
      esperaMediana: esperas.length ? esperas[Math.floor(esperas.length / 2)] : null,
    };
  },
  async recarregar(ctx, m) {
    const p = m.quem === "anfitriao" ? ctx.A : ctx.C;
    await p.recarregar();
    await dorme(3000);
    for (const t of ["Continuar", "CONTINUAR"]) if ((await clicar(p, t)) === "clicou") break;
    const volta = await esperar(async () => (await fase(p)) === "jogo", { ms: 30000, passo: 800 });
    await dorme(2000);
    const r = await jogarTurno(ctx, { anfitriao: "Respiro fundo e sigo", convidado: "Sigo junto", espera: 45000 });
    ctx.turnos.push(r);
    const falas = await asFalasNaPagina(ctx, { anfitriao: "Respiro fundo e sigo", convidado: "Sigo junto" }); /* SA-K: também no histórico que voltou */
    return { ok: !!volta && r.viuAnfitriao && r.viuConvidado && r.estado.iguais && falas.ok, viu: `as falas na folha: ${falas.diz}; depois de recarregar, ${m.quem} ${volta ? "volta à cena" : "NÃO volta à cena (" + (await fase(p)) + ")"}; o turno seguinte chega aos dois: ${r.viuAnfitriao ? "A" : "-"}${r.viuConvidado ? "C" : "-"}; estado igual: ${r.estado.iguais ? "sim" : "não"}` };
  },
  async "sair-e-voltar"(ctx) {
    const { nav, A } = ctx;
    const ctxId = ctx.C.browserContextId;
    ctx.apiDoConvidadoAntes = [...(ctx.apiDoConvidadoAntes || []), ...(ctx.C.apiFora || [])]; /* SA-B: a aba que fecha leva as idas dela */
    await ctx.C.fecharAba();
    await dorme(8000);
    await foto(A, "sa-a-tela-dupla-saiu-1440");
    const tA = await texto(A);
    /* SA-A (18/12): a régua aceita «saiu da mesa» — a fala de sistema «O outro jogador
       saiu da sala.» foi trocada pela forma (formas.md §«SA» §10, decisão §8.7 do
       modelo): a faixa diz «Bento saiu da mesa há 5 s». O que se mede é o mesmo:
       quem ficou sabe, em segundos, que o outro foi. */
    const avisou = /saiu da sala|saiu da mesa|caiu|se desligou|perdeu a ligação/i.test(tA);
    /* volta: aba nova no MESMO aparelho (o mesmo localStorage), e o código de novo */
    const C2 = await nav.aparelhoNoContexto(ctxId, "convidado-de-volta");
    ctx.C = C2;
    await C2.scriptNoCarregar(AJUDANTE);
    await C2.navegar(`http://127.0.0.1:${BASE}/`);
    await esperar(async () => (await fase(C2)) !== null && (await texto(C2)).length > 20, { ms: 90000 });
    await irAoMenu(C2);
    await clicar(C2, "Entrar com código");
    await esperar(async () => (await fase(C2)) === "entrar", { ms: 10000 });
    await B(C2, `__B.preencher('input[placeholder="ABC123"]',${JSON.stringify(ctx.codigo)})`);
    await clicar(C2, "ENTRAR", true);
    const volta = await esperar(async () => (await fase(C2)) === "jogo", { ms: 40000, passo: 800 });
    const tC = volta ? "" : await texto(C2);
    let r = null;
    if (volta) { r = await jogarTurno(ctx, { anfitriao: "Espero o Bento voltar", convidado: "Voltei, sigo com a Lia", espera: 45000 }); ctx.turnos.push(r); }
    return { ok: avisou && !!volta && !!r && r.viuAnfitriao && r.viuConvidado, viu: `o anfitrião soube que ele saiu: ${avisou ? "sim" : "não"}; voltou à cena com o código: ${volta ? "sim" : "não — «" + (tC.match(/[^.]{0,60}cheia[^.]{0,30}|Sentando à mesa…/) || [tC.slice(0, 100)])[0] + "»"}${r ? `; turno depois: ${r.viuAnfitriao ? "A" : "-"}${r.viuConvidado ? "C" : "-"}` : ""}` };
  },
  async "anfitriao-sai"(ctx, m) {
    const { C } = ctx;
    const fechou = Date.now();
    await ctx.A.fecharAba();
    await dorme(m.espera || 30000);
    await foto(C, "sa-a-tela-mesa-parou-1440");
    const t = await texto(C);
    /* SA-A (18/12): a régua lê a forma — a tela nunca diz «anfitrião» (formas.md §«SA»
       §10, as palavras que a tela não usa): quem entrou lê «A MESA PAROU», com «Lia saiu
       da mesa» ou «Lia não responde há…». O que se mede é o mesmo: o convidado sabe
       que a mesa parou, e por quê. */
    const avisou = /anfitrião saiu|anfitrião caiu|anfitrião se desligou|perdeu a ligação|anfitrião não responde|A MESA PAROU|saiu da mesa|não responde há/i.test(t);
    /* SA-A: o que chegou à rota desde que a aba fechou (a despedida aparece como publicar:saiu) */
    const rota = ctx.api.idas.filter((x) => x.t >= fechou).map((x) => x.acao + (x.tipo ? ":" + x.tipo : "") + ":" + x.status);
    const despediu = rota.some((x) => /^publicar:saiu:200$/.test(x));
    return { despediu, ok: avisou, viu: (despediu ? "a despedida chegou à rota; " : "a despedida NÃO chegou à rota (" + rota.slice(0, 8).join(", ") + "); ") + (avisou ? "o convidado lê que o anfitrião saiu" : `em ${Math.round((m.espera || 30000) / 1000)} s o convidado não lê nada sobre o anfitrião; a tela segue «${(await fase(C))}»`) };
  },
  /* SA-A (18/12): «seguir sem». O convidado some SEM fechar a aba (o aparelho congela:
     nenhum pulso, nenhuma espia — o celular no bolso, a rede que caiu). Passa: quem abriu
     lê «Seguir sem Bento» COM o preço antes do toque; o turno não sai sozinho; o toque o
     solta; o convidado, de volta, vê a narração; e a dispensa foi de UM turno — o
     seguinte espera por ele outra vez. */
  async "seguir-sem"(ctx, m) {
    const { A, C, api } = ctx;
    const nome = m.nomeDaDupla || "Bento";
    await C.cdp("Page.setWebLifecycleState", { state: "frozen" });
    const marca = novaMarca();
    const linha = `${marca} Lia segue sozinha um instante, e a praça a acompanha.`;
    api.narrador.fila.push(linha);
    const ti = Date.now();
    await B(A, `__B.agir(${JSON.stringify(m.anfitriao)})`);
    const proposta = await esperar(async () => { const t = await texto(A); return new RegExp("Seguir sem " + nome).test(t) ? t : null; }, { ms: 45000, passo: 1000 });
    const emQuanto = Math.round((Date.now() - ti) / 1000);
    /* o nome na cadeira é o da ficha inteira («Bento Quatro-Ventos»): o preço é lido com ele */
    const preco = !!proposta && new RegExp(nome + "[^.]{0,40}? fica parad[oa] (neste turno|em todos os turnos)").test(proposta);
    const saiuSozinho = !api.narrador.fila.includes(linha);
    await foto(A, "sa-a-tela-seguir-sem-1440");
    await foto(A, "sa-a-tela-seguir-sem-375", { celular: true });
    const tocou = proposta ? await clicar(A, "Seguir sem " + nome) : "nenhum";
    const partiu = await esperar(async () => ((await marcas(A)) || []).includes(marca), { ms: 60000, passo: 500 });
    await C.cdp("Page.setWebLifecycleState", { state: "active" });
    const viuC = await esperar(async () => ((await marcas(C)) || []).includes(marca), { ms: 45000, passo: 500 });
    await dorme(2500);
    /* um turno só: o seguinte espera pelos dois */
    const marca2 = novaMarca();
    const linha2 = `${marca2} Os dois de novo na mesma cena.`;
    api.narrador.fila.push(linha2);
    await B(A, `__B.agir(${JSON.stringify(m.seguinte)})`);
    await dorme(8000);
    const seguinteSozinho = !api.narrador.fila.includes(linha2);
    await B(C, `__B.agir(${JSON.stringify(m.convidado)})`);
    const chegou2 = await esperar(async () => ((await marcas(A)) || []).includes(marca2) && ((await marcas(C)) || []).includes(marca2), { ms: 60000 });
    if (!chegou2) { const s2 = api.narrador.fila.indexOf(linha2); if (s2 >= 0) api.narrador.fila.splice(s2, 1); }
    const est = await estadoDosDois(A, C);
    const ok = !!proposta && preco && !saiuSozinho && tocou === "clicou" && !!partiu && !!viuC && !seguinteSozinho && !!chegou2 && est.iguais;
    return { ok, viu: `«Seguir sem ${nome}» em ${proposta ? emQuanto + " s" : "— (não apareceu)"}; o preço antes do toque: ${preco ? "sim" : "não"}; o turno saiu sozinho antes do toque: ${saiuSozinho ? "SIM" : "não"}; o toque (${tocou}) soltou o turno: ${partiu ? "sim" : "não"}; o convidado, de volta, vê a narração: ${viuC ? "sim" : "não"}; o turno seguinte saiu sem ele: ${seguinteSozinho ? "SIM" : "não"}; completou-se com os dois: ${chegou2 ? "sim" : "não"}; estado igual: ${est.iguais ? "sim" : "não"}` };
  },
  /* SA-F (30/12): A LUTA A DOIS, com a luta aberta de verdade.
     POR QUE ELA NÃO ABRIA, e o erro era da bancada: o momento «luta» ataca «o bandido que vem para cima de
     nós», e não há bandido — o jogo só abre luta contra quem existe (menção não é presença), e o Narrador de
     mentira não põe ninguém em cena. Este momento lê no save de quem abriu quem está AQUI
     (cena.js#elencoDaCena, a mesma lista que o jogo lê), ataca essa pessoa pelo nome, e confirma o cartão do
     preço («Atacar mesmo assim»), como faria quem joga.
     Depois, três provas: quem entrou não escreve (o aparelho congela, e quem abriu segue sem ele) e o herói
     dele GUARDA, com a linha que o diz; pede um frasco que não tem, e guarda com o motivo; escreve o
     golpe em quem está, e o registro mostra o herói dele a golpeá-lo — em até «rodadas» voltas, porque o
     alcance da arma é o do tabuleiro, e o que ele lê enquanto não alcança fica anotado. */
  async "luta-a-dois"(ctx, m) {
    const { A, C, api } = ctx;
    const nome = m.nomeDaDupla || "Bento";
    const lerSave = () => A.avaliar(`(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^taverna_save/.test(k))continue;try{const j=JSON.parse(localStorage.getItem(k));if(j&&j.personagem&&j.personagem.grupo&&j.personagem.grupo.some(g=>g&&g.deJogador))return {npcs:j.npcs,cidadeAtual:j.cidadeAtual,mapa:j.mapa,chaves:Object.keys(j).slice(0,60)}}catch{}}return null})()`);
    let save = null, alvo = null;
    for (let i = 0; i < 4 && !alvo; i++) { /* a praça pode começar vazia: quem joga olha em volta, e o mundo põe gente */
      if (i) ctx.turnos.push(await jogarTurno(ctx, { ordem: ["anfitriao", "convidado"], anfitriao: m.procura.anfitriao, convidado: m.procura.convidado }));
      save = await lerSave();
      alvo = save ? (elencoDaCena(save.npcs, save.cidadeAtual, save.mapa, {}).aqui.map((n) => n.nome))[0] : null;
    }
    if (!alvo) return { ok: false, viu: "ninguém em cena para a luta abrir (" + JSON.stringify(save && save.chaves).slice(0, 300) + ")" };
    /* O QUE SE LÊ, E DE ONDE: na luta a página não está na tela, e com ela o registro. Em quem abriu, as
       mensagens saem do save; em quem entrou (que não grava), do mundo publicado que ele recebe. O que está À
       VISTA em cada tela é lido à parte ("vista"). */
    const doMundo = () => { for (const [k, v] of api.redis.kv) if (/:mundo$/.test(k)) return String(v); return ""; };
    const soLinhas = (ms) => (Array.isArray(ms) ? ms : []).filter((x) => x && x.autor === "sistema").flatMap((x) => String(x.texto || "").split("\n")).map((x) => x.trim()).filter((x) => x.includes(nome) || /^(⚔|🛡|📏)/u.test(x));
    const acharMensagens = (o, fundo = 0) => { if (!o || typeof o !== "object" || fundo > 6) return null; if (Array.isArray(o.mensagens)) return o.mensagens; for (const v of Object.values(o)) { let w = v; if (typeof w === "string" && w[0] === "{") { try { w = JSON.parse(w); } catch { w = null; } } const r = acharMensagens(w, fundo + 1); if (r) return r; } return null; };
    const linhas = async (p) => {
      if (p === C) { try { return soLinhas(acharMensagens(JSON.parse(doMundo()))); } catch { return []; } }
      const ms = await p.avaliar(`(()=>{let m=null,q=-1;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^taverna_save/.test(k))continue;try{const j=JSON.parse(localStorage.getItem(k));if(j&&Array.isArray(j.mensagens)&&j.mensagens.length>q){q=j.mensagens.length;m=j.mensagens}}catch{}}return m||[]})()`);
      return soLinhas(ms);
    };
    const vista = async (p) => ((await p.avaliar("document.body.innerText")) || "").split("\n").map((x) => x.trim()).filter((x) => x && (x.includes(nome) || /^(⚔|🛡|📏|✦|🩶|🧪)/u.test(x)) && x.length < 260);
    const naLuta = async (p) => p.avaliar(`/INICIATIVA|Rodada\\s*[0-9]/i.test(document.body.innerText)||!!document.querySelector('[data-batalha]')`);
    /* SA-H: O QUE CADA TELA MOSTRA DA SALA, lido do que está desenhado — a casa de cada peça, as etiquetas, a guarda, a
       nota, a legenda da vez e a folha da rodada. A casa certa é a do mundo publicado (o de quem abriu, sem lente). */
    const doTapete = () => { const achar = (o, f = 0) => { if (!o || typeof o !== "object" || f > 6) return null; if (o.combate && o.combate.heroi && Array.isArray(o.combate.aliados)) return o.combate; for (const v of Object.values(o)) { let w = v; if (typeof w === "string" && w[0] === "{") { try { w = JSON.parse(w); } catch { w = null; } } const r = achar(w, f + 1); if (r) return r; } return null; }; try { const c = achar(JSON.parse(doMundo())); return c ? [c.heroi, ...c.aliados].filter(Boolean).map((x) => ({ nome: x.nome, x: x.x, y: x.y })) : []; } catch { return []; } };
    const aSalaNaTela = async (p) => p.avaliar(`(()=>{const q=(s)=>Array.from(document.querySelectorAll(s)),l=(e)=>e?e.innerText.replace(/\\s+/g," ").trim():"";const dono=(e)=>{const d=e.closest("[data-de]");return d?d.getAttribute("data-de"):""};return {pecas:q("[data-peca]").map(e=>({nome:e.getAttribute("data-peca"),casa:e.getAttribute("data-casa")})),etiquetas:q("[data-etiqueta]").map(e=>e.getAttribute("data-etiqueta")+":"+dono(e)),guarda:q("[data-em-guarda]").map(e=>e.getAttribute("data-em-guarda")),nota:l(document.querySelector("[data-nota-da-sala]")),registro:l(document.querySelector("[data-registro-da-rodada]"))}})()`);
    const naCasa = (v) => { const m0 = doTapete(); return m0.length > 1 && m0.every((c) => { const e = v.pecas.find((x) => x.nome === c.nome); if (!e) return false; const [x, y] = e.casa.split(",").map(Number); return x === c.x && Math.abs(y - c.y) < 0.75; }); };
    /* 1. abre */
    const marca = novaMarca();
    const l1 = marca + " O golpe abre a briga, e a praça se afasta.";
    api.narrador.fila.push(l1);
    await B(C, `__B.agir(${JSON.stringify(m.abre.convidado)})`);
    await dorme(1500);
    await B(A, `__B.agir(${JSON.stringify(m.abre.anfitriao.replace("{alvo}", alvo))})`);
    const cliques = [];
    const abriu = await esperar(async () => {
      if (await naLuta(A)) return true;
      for (const b of ["Atacar mesmo assim", "Atacar"]) { const r = await clicar(A, b, b === "Atacar"); if (r === "clicou") { cliques.push(b); break; } }
      return naLuta(A);
    }, { ms: 60000, passo: 1200 });
    const viuAbrir = await esperar(async () => ((await marcas(C)) || []).includes(marca), { ms: 60000 });
    await dorme(2500);
    const [la, lc] = [await naLuta(A), await naLuta(C)];
    if (!abriu) { const s0 = api.narrador.fila.indexOf(l1); if (s0 >= 0) api.narrador.fila.splice(s0, 1); return { ok: false, viu: `a luta não abriu contra «${alvo}» (cliques: ${cliques.join(",") || "nenhum"}); cartões «${await cartoesComForma(A)}»; linhas ${JSON.stringify((await linhas(A)).slice(-4))}` }; }
    await foto(A, "sa-f-luta-anfitriao"); await foto(C, "sa-f-luta-convidado");
    /* 2. ele não escreve: o aparelho congela, e quem abriu segue sem ele */
    await C.cdp("Page.setWebLifecycleState", { state: "frozen" });
    const marca2 = novaMarca();
    api.narrador.fila.push(marca2 + " Um só avança; o outro segura o lugar.");
    const mandou = async (p, frase) => { let r = ""; await esperar(async () => { r = await B(p, `__B.agir(${JSON.stringify(frase)})`); return r === "enviou"; }, { ms: 45000, passo: 1000 }); return r; };
    const pronta = async (p) => esperar(async () => p.avaliar(`(()=>{const e=__B.campoDaLuta();return !!e&&!e.disabled})()`), { ms: 45000, passo: 700 });
    const envioMudo = await mandou(A, m.espera);
    await dorme(1200);
    const tira = await A.avaliar(`(()=>{const e=document.querySelector("[data-tira-da-rodada]");return e?__B.lim(e.innerText):""})()`);
    await foto(A, "sa-f-tira-anfitriao");
    const proposta = await esperar(async () => new RegExp("Seguir sem " + nome).test(await texto(A)), { ms: 45000, passo: 1000 });
    if (proposta) await clicar(A, "Seguir sem " + nome);
    await esperar(async () => ((await marcas(A)) || []).includes(marca2), { ms: 60000 });
    await C.cdp("Page.setWebLifecycleState", { state: "active" });
    await esperar(async () => ((await marcas(C)) || []).includes(marca2), { ms: 45000 });
    await dorme(2500);
    const mudaA = await aSalaNaTela(A), mudaC = await aSalaNaTela(C);
    await foto(A, "sa-h-guarda-anfitriao"); await foto(C, "sa-h-guarda-convidado"); await foto(C, "sa-h-guarda-convidado-375", { celular: true });
    const vistaMuda = { A: (await vista(A)).slice(-8), C: (await vista(C)).slice(-8) };
    const reGuarda = new RegExp("🛡 " + nome + " fica em guarda: não disse");
    const guardou = { A: (await linhas(A)).some((x) => reGuarda.test(x)), C: (await linhas(C)).some((x) => reGuarda.test(x)) };
    /* 3. o frasco que ele não tem; e o golpe em quem está */
    const rodadas = [];
    let golpeou = null, recusa = null;
    const reGolpe = new RegExp("⚔ " + nome + "[^→\n]*→\\s*" + alvo.split(" ")[0]);
    for (let i = 0; i < (m.rodadas || 5) && !golpeou; i++) {
      if (!(await naLuta(A))) break;
      const fr = i === 0 ? m.semTer : m.golpe.replace("{alvo}", alvo);
      await pronta(A); await pronta(C);
      const antes = (await linhas(A)).length;
      const r = await jogarTurno(ctx, { ordem: ["convidado", "anfitriao"], convidado: fr, anfitriao: m.espera });
      ctx.turnos.push(r);
      const novasA = (await linhas(A)).slice(antes), todasC = await linhas(C);
      rodadas.push({ frase: fr, narracao: (r.viuAnfitriao ? "A" : "-") + (r.viuConvidado ? "C" : "-"), igual: r.estado.iguais, envio: r.envio, linhas: novasA.slice(0, 12), vistaA: (await vista(A)).slice(-6), vistaC: (await vista(C)).slice(-6) });
      if (i === 0) { const x = novasA.find((y) => /^🛡/u.test(y) && /na bolsa: fica em guarda/.test(y)); recusa = x || null; continue; }
      const g = novasA.find((x) => reGolpe.test(x));
      if (g) golpeou = { linha: g, rodada: i, noConvidado: todasC.some((x) => reGolpe.test(x)), tela: await aSalaNaTela(C), certa: naCasa(await aSalaNaTela(C)), mundo: doTapete() };
    }
    await foto(A, "sa-f-golpe-anfitriao"); await foto(C, "sa-f-golpe-convidado");
    /* o que ele fez sem que ninguém o escrevesse: na rodada muda e na do frasco que falta não pode haver golpe dele */
    const sozinho = (rodadas[0] ? rodadas[0].linhas : []).some((x) => reGolpe.test(x));
    /* 4. o toque em «Atacar», na tela de quem abriu, também espera a dupla (anota-se; não reprova o momento) */
    let toque = "não medido";
    if (await naLuta(A) && await pronta(A)) {
      const antesT = (await linhas(A)).length;
      const c1 = await clicar(A, "Atacar"); await dorme(500);
      const c2 = await A.avaliar(`(()=>{const b=Array.from(document.querySelectorAll("button,[role=button]")).filter(e=>(e.getAttribute("aria-label")||"").includes(${JSON.stringify(alvo)}));for(const e of b)e.dispatchEvent(new MouseEvent("click",{bubbles:true}));return b.map(e=>(e.getAttribute("aria-label")||"").slice(0,60))})()`); await dorme(500);
      const c3 = await A.avaliar(`(()=>{const b=Array.from(document.querySelectorAll("button")).find(b=>/^Agir/.test(b.getAttribute("aria-label")||""));if(!b)return "sem botao";const r=b.getAttribute("aria-label")+(b.getAttribute("aria-disabled")==="true"?" (impedido)":"");b.click();return r})()`); await dorme(2500);
      const espera = await A.avaliar(`!!document.querySelector("[data-tira-da-rodada]")`);
      toque = { c1, c2, c3, esperaADupla: espera, linhasNovas: (await linhas(A)).slice(antesT) };
      await foto(A, "sa-f-toque-anfitriao");
      if (espera) { const mk = novaMarca(); api.narrador.fila.push(mk + " Os dois golpes caem juntos."); toque.envioDele = await mandou(C, m.golpe.replace("{alvo}", alvo)); await dorme(4000); /* o último golpe pergunta (poupar ou matar), como no solo: quem joga responde */ toque.oUltimoGolpe = await clicar(A, "Poupar"); toque.partiuComAsDuas = !!(await esperar(async () => ((await marcas(A)) || []).includes(mk), { ms: 60000 })); await dorme(2500); toque.linhasDepois = (await linhas(A)).slice(antesT); const sobra = api.narrador.fila.findIndex((x) => String(x).startsWith(mk)); toque.pediuAoNarrador = sobra < 0; if (sobra >= 0) api.narrador.fila.splice(sobra, 1); }
    }
    const est = await estadoDosDois(A, C);
    /* SA-K: a marca de transporte também não aparece com a luta à frente; e a economia que cada tela desenha, para se ler */
    const falasNaLuta = await asFalasNaPagina(ctx);
    const aEconomia = (p) => p.avaliar(`Array.from(document.querySelectorAll('[role=group][aria-label]')).map((e)=>e.getAttribute("aria-label")).filter((x)=>/ (livre|gasta)/.test(x))`);
    ctx.numeros.aEconomiaNaLuta = { quemAbriu: await aEconomia(A), quemEntrou: await aEconomia(C), falas: falasNaLuta };
    /* SA-H: exigido na tela de quem entrou — a peça de cada um na casa dela, «VOCÊ» no herói dele e «SUA DUPLA» no outro, a
       guarda sob a peça dele, e o golpe dele na folha da rodada; na de quem abriu, a guarda e a nota */
    const v0 = golpeou && golpeou.tela, reFolha = new RegExp(nome + "[^→]{0,40}→[^→]*?(de dano|errou|cai)");
    const aSala = {
      casa: !!golpeou && golpeou.certa,
      etiquetas: !!v0 && v0.etiquetas.some((x) => x.startsWith("voce:" + nome)) && v0.etiquetas.some((x) => x.startsWith("dupla:") && !x.includes(nome)) && !v0.etiquetas.some((x) => x.startsWith("dupla:" + nome)),
      folha: !!v0 && reFolha.test(v0.registro),
      guarda: mudaC.guarda.some((x) => x.startsWith(nome)) && mudaA.guarda.some((x) => x.startsWith(nome)),
      nota: mudaA.nota === nome + " não escolheu nesta rodada: ficou em guarda." && !mudaC.nota,
      tira: /A VEZ DE BENTO/i.test(tira) && tira.includes(nome + " escolhe no aparelho dele. A rodada sai quando ele escolher."),
    };
    ctx.numeros.aSalaNaLuta = { aSala, mudaA, mudaC };
    ctx.numeros.lutaADois = { alvo, cliques, envioMudo, tira, vistaMuda, rodadas, guardou, recusa, golpeou, toque };
    return { ok: !!abriu && !!viuAbrir && la && lc && !!proposta && guardou.A && guardou.C && !!recusa && !sozinho && !!golpeou && golpeou.noConvidado && Object.values(aSala).every(Boolean) && falasNaLuta.ok && est.iguais,
      viu: `as falas: ${falasNaLuta.diz}; a luta abriu contra «${alvo}»: anfitrião ${la ? "sim" : "não"}, convidado ${lc ? "sim" : "não"}; sem frase, a guarda dita: anfitrião ${guardou.A ? "sim" : "não"}, convidado ${guardou.C ? "sim" : "não"}; o frasco que não tem: «${recusa || "—"}»; o golpe escrito: ${golpeou ? "«" + golpeou.linha + "» na " + golpeou.rodada + ".ª tentativa, no aparelho dele " + (golpeou.noConvidado ? "sim" : "não") : "não saiu"}; na tela: ${Object.entries(aSala).map(([k, x]) => k + " " + (x ? "sim" : "NÃO")).join(", ")}; estado igual: ${est.iguais ? "sim" : "não"}` };
  },
  /* SA-B (22/12): A PORTA ÚNICA DO CONVIDADO. Quem entrou toca os botões que, no solo, rodam um
     turno sem passar pelo campo (viajar, dormir, o dado, o encontro, os itens). Antes desta etapa,
     no aparelho dele, cada um rodava um turno SOLO — o Narrador chamado dali, pago pelo endereço
     dele, e um mundo que ninguém mais via. A bancada toca, um a um, os que estiverem à vista (a
     lista do roteiro, `botoes`, e os que um toque abre — um nível), e anota o que cada toque fez:
     as idas do aparelho dele a /api que não são a sala (o Narrador, a leitora, a voz), o que a porta
     única recebeu, e se o turno partiu. Passa: nenhum toque fez o aparelho dele chamar o Narrador,
     e ao menos um chegou à porta (o botão que rodava turno solo foi tocado e não rodou). */
  async "porta-do-convidado"(ctx, m) {
    const { C, A, api } = ctx;
    const candidatos = new RegExp(m.botoes || "^$", "i");
    const nunca = new RegExp(m.nunca || "^$", "i");
    const visiveisAntes = (await B(C, "__B.visiveis()")) || [];
    const toques = [];
    const tocados = new Set();
    const narradorAntes = api.narrador.chamadas ? api.narrador.chamadas.length : 0;
    const tocar = async (rotulo, nivel) => {
      if (tocados.has(rotulo) || toques.length >= (m.maximo || 14)) return [];
      tocados.add(rotulo);
      const ini = Date.now();
      const portaAntes = ((await B(C, "__B.porta()")) || []).length;
      const vis0 = new Set((await B(C, "__B.visiveis()")) || []);
      const r = await clicar(C, rotulo, true);
      await dorme(m.esperaMs || 3500);
      const apiC = C.apiFora.filter((x) => x.t >= ini).map((x) => x.metodo + " " + x.url.split("?")[0] + (x.tarefa ? ":" + x.tarefa : ""));
      const porta = ((await B(C, "__B.porta()")) || []).slice(portaAntes);
      const novos = ((await B(C, "__B.visiveis()")) || []).filter((b) => !vis0.has(b));
      toques.push({ rotulo, nivel, clique: r, apiDoConvidado: apiC, porta: porta.map((p) => p.tipo + ":" + String(p.inicio || "").slice(0, 40)), novos: novos.slice(0, 12), fase: await fase(C) });
      return novos;
    };
    for (const b of visiveisAntes) {
      if (!candidatos.test(b) || nunca.test(b)) continue;
      const novos = await tocar(b, 1);
      for (const n of novos) if (candidatos.test(n) && !nunca.test(n)) await tocar(n, 2);
      /* fecha o que o toque abriu, como quem joga faria */
      await C.avaliar(`document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))`);
      for (const f of ["Fechar", "Voltar", "Cancelar", "Agora não"]) if ((await clicar(C, f, true)) === "clicou") break;
      await dorme(600);
      if ((await fase(C)) !== "jogo") break;
    }
    const narradorDepois = api.narrador.chamadas ? api.narrador.chamadas.length : 0;
    const gastou = toques.filter((x) => x.apiDoConvidado.some((u) => /\/api\/(narrador|turno|voz)/.test(u) && !/^GET /.test(u)));
    const naPorta = toques.filter((x) => x.porta.length);
    ctx.numeros.portaDoConvidado = { visiveis: visiveisAntes, toques, chamadasAoNarradorNoPeriodo: narradorDepois - narradorAntes };
    /* o turno da sala não fica preso: a ação que a porta mandou (se mandou) aparece na faixa de quem abriu */
    const tA = await texto(A);
    const acoes = naPorta.filter((x) => x.porta.some((p) => p.startsWith("acao")));
    const ok = toques.length > 0 && gastou.length === 0 && naPorta.length > 0 && (await fase(C)) === "jogo";
    return { ok, viu: `${toques.length} toques no aparelho de quem entrou (${toques.map((x) => "«" + x.rotulo.slice(0, 24) + "»" + (x.porta.length ? "→" + x.porta[0].split(":")[0] : "") + (x.apiDoConvidado.length ? "[" + x.apiDoConvidado.join(",") + "]" : "")).join(" ")}); chamaram o Narrador dali: ${gastou.length}; chegaram à porta: ${naPorta.length} (${acoes.length} como ação, ${naPorta.length - acoes.length} como recusa); a faixa de quem abriu lê a ação: ${acoes.length ? (acoes.some((x) => tA.includes(String((x.porta[0] || "").split(":").slice(1).join(":")).slice(0, 20))) ? "sim" : "não") : "—"}` };
  },
  async "campanha-do-convidado"(ctx) {
    const antes = ctx.campanhaAntes;
    const depois = await B(ctx.C, "__B.saves()");
    const k = Object.keys(antes || {})[0];
    const a = antes && k ? antes[k] : null;
    const d = depois && k ? depois[k] : null;
    const ok = !!a && !!d && a.heroi === d.heroi && a.tam === d.tam;
    return { ok, viu: a ? `antes: «${a.heroi}» (${Math.round(a.tam / 1024)} KB); depois: «${d ? d.heroi : "—"}» (${d ? Math.round(d.tam / 1024) : 0} KB)` : "sem campanha de partida" };
  },
};

/* ---------------- a corrida ---------------- */
const api = await subirApiLocal({ porta: BASE + 1, portaNarrador: BASE + 2, portaRedis: BASE + 3, log: diz });
const nav = await subirNavegador({ portaVite: BASE, portaCdp: CDP, alvoApi: api.url, log: diz });
const notas = [];
const ctx = { api, nav, turnos: [], numeros: {} };
let codigoSaida = 0;
try {
  /* a campanha solo do convidado, de partida: um save real da bancada da troca */
  let lsConvidado = null;
  if (ROTEIRO.campanhaDoConvidado) {
    const e = JSON.parse(fs.readFileSync(path.join(AQUI, "..", "bancada-da-troca", "estados", ROTEIRO.campanhaDoConvidado + ".json"), "utf8"));
    lsConvidado = Object.fromEntries(Object.entries(e.ls || {}).filter(([k]) => /^taverna_save/.test(k)));
  }
  ctx.A = await abrirAparelho(nav, "anfitriao");
  ctx.C = await abrirAparelho(nav, "convidado", { ls: lsConvidado });
  ctx.campanhaAntes = await B(ctx.C, "__B.saves()");
  const inicio = marco(ctx);
  for (const m of ROTEIRO.momentos) {
    if (SO && !SO.has(m.id)) continue;
    const f = MOMENTOS[m.tipo];
    const ti = Date.now();
    let r;
    try { r = f ? await f(ctx, m) : { ok: false, viu: "tipo sem jogada: " + m.tipo }; }
    catch (e) { r = { ok: false, viu: "estourou: " + String(e && e.message).slice(0, 200) }; }
    const nota = { id: m.id, nome: m.nome, ok: !!r.ok, viu: r.viu, segundos: Math.round((Date.now() - ti) / 1000), ...Object.fromEntries(Object.entries(r).filter(([k]) => !["ok", "viu"].includes(k))) };
    notas.push(nota);
    diz(`${nota.ok ? "  ok " : "  XX "} ${m.id.padEnd(22)} ${nota.viu}`);
  }
  ctx.numeros.sessao = custoDesde(ctx, inicio);
  /* SA-B (22/12): a segunda pergunta — o aparelho de quem entrou chama alguma rota que gasta IA? */
  ctx.numeros.apiDoConvidado = [...(ctx.apiDoConvidadoAntes || []), ...(ctx.C && ctx.C.apiFora ? ctx.C.apiFora : [])].map((x) => x.metodo + " " + x.url.split("?")[0] + (x.tarefa ? ":" + x.tarefa : ""));
  ctx.numeros.apiDoAnfitriao = (ctx.A && ctx.A.apiFora ? ctx.A.apiFora : []).reduce((o, x) => { const k = x.metodo + " " + x.url.split("?")[0] + (x.tarefa ? ":" + x.tarefa : ""); o[k] = (o[k] || 0) + 1; return o; }, {});
  const erros = [ctx.A, ctx.C].filter(Boolean).flatMap((p) => p.consoleLog.filter((c) => c.tipo === "excecao" || c.tipo === "error").map((c) => p.nome + ": " + c.texto.slice(0, 160)));
  ctx.numeros.errosNoConsole = erros.length;
  ctx.numeros.primeirosErros = [...new Set(erros)].slice(0, 6);
} finally {
  await nav.parar().catch(() => {});
  await api.parar().catch(() => {});
}
const passou = notas.filter((n) => n.ok).length;
const turnos = ctx.turnos;
const esperas = turnos.map((r) => r.esperaConvidado).filter((x) => x != null).sort((a, b) => a - b);
const resumo = {
  quando: new Date().toISOString(), minutos: +((Date.now() - t0) / 60000).toFixed(1),
  notas: `${passou}/${notas.length}`,
  momentos: notas,
  numeros: {
    ...ctx.numeros,
    turnos: turnos.length,
    turnosComNarracaoNosDois: turnos.filter((r) => r.viuAnfitriao && r.viuConvidado).length,
    turnosComEstadoIgual: turnos.filter((r) => r.estado.iguais).length,
    esperaDoConvidadoMs: esperas.length ? { mediana: esperas[Math.floor(esperas.length / 2)], max: esperas[esperas.length - 1] } : null,
    redis: { comandos: api.redis.conta.comandos, idas: api.redis.conta.idas, porComando: api.redis.conta.porComando, porPrefixo: api.redis.conta.porPrefixo },
    /* quantas vezes o mundo subiu, e com que folga entre uma e outra: é o que diz se juntar as publicações vale */
    publicacoesDoMundo: (() => { const p = api.idas.filter((x) => x.acao === "publicar" && x.entrada > 8000).map((x) => x.t); const g = p.slice(1).map((t, i) => t - p[i]).sort((a, b) => a - b); return { vezes: p.length, porTurno: turnos.length ? +(p.length / turnos.length).toFixed(1) : 0, intervaloMs: { menor: g[0] ?? null, mediana: g.length ? g[Math.floor(g.length / 2)] : null } }; })(),
    bytesPorTurno: turnos.length ? Math.round(api.idas.reduce((s2, x) => s2 + (x.saida || 0) + (x.entrada || 0), 0) / turnos.length) : 0,
    rota: { idas: api.idas.length, porAcao: api.idas.reduce((o, x) => ((o[x.acao] = (o[x.acao] || 0) + 1), o), {}), recusas: api.idas.filter((x) => x.status >= 400).length },
  },
};
console.log(`\nbancada da sala: ${resumo.notas} momentos passaram · ${turnos.length} turnos · narração nos dois em ${resumo.numeros.turnosComNarracaoNosDois} · estado igual em ${resumo.numeros.turnosComEstadoIgual}`);
if (!QUIETO) console.log(JSON.stringify(resumo.numeros, null, 1));
if (opcao("--json")) fs.writeFileSync(opcao("--json"), JSON.stringify(resumo, null, 1));
if (passou < notas.length) codigoSaida = 1;
process.exit(codigoSaida);
