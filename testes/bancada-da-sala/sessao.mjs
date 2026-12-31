/* A SESSÃO JOGADA A DOIS (SA-J · 30/12/2026) — o arnês que deixa JOGAR a sala, e ler o que ela mostrou.

   A bancada (`bancada.mjs`) julga: um Narrador de mentira, uma marca por turno, passou ou não passou.
   Isto aqui não julga nada: monta a mesa (criar, entrar, as duas fichas, começar), joga uma lista de
   passos com os dois aparelhos, e REGISTRA, passo a passo, o que cada um mostrou. É para uma pessoa ler.

   COMO SUBIR (nada a ligar antes; sobe e derruba tudo sozinho):
     node testes/bancada-da-sala/sessao.mjs --sessao testes/bancada-da-sala/sessao-exemplo.json --saida <pasta>
   É a sessão de exemplo com o Narrador de mentira: nenhuma chamada sai de 127.0.0.1.

   OPÇÕES
     --sessao <arquivo.json>  a lista de passos (obrigatória)
     --saida <pasta>          onde fica o registro (obrigatória; criada se faltar)
     --narrador <url>         para onde vai o resto de /api. GASTA IA DE VERDADE se a URL for a do jogo no ar.
                              Só a raiz: https://endereco (sem /api). `/api/sala` continua sempre local.
     --porta-base 6100        vite = base, API = +1, Narrador de mentira = +2, Redis = +3, repasse = +4
     --cdp 10100              a porta de depuração do Edge
     --quieto                 sem o andamento no terminal

   O ARQUIVO DA SESSÃO: { mundo: { nome, genero }, fichas: { anfitriao, convidado }, passos: [...] }.
   Cada passo é um destes, e só destes:
     { "quem": "anfitriao" | "convidado", "frase": "…" }   escreve e envia
     { "quem": "…", "toque": "texto do botão" }            clica; o preço ao lado do rótulo não conta
                                                           («Comprar» acha «Comprar · ◉ 1»)
       com "opcional": true, o botão que não aparece não é falha (o dado que o Mestre talvez peça, o
       golpe final que talvez venha); com "ate": 8000, espera-se só esse tempo, em ms, e não os 90 s
     { "espera": "narracao" | "cartao" | 2500 }            a prosa nos dois aparelhos · um cartão em um deles · ms
     { "foto": "nome" }                                    os dois aparelhos, a 1440 e a 375
     { "recarrega": "anfitriao" | "convidado" }            recarrega a página e volta à cena
   O passo que não acontece em 90 s fica anotado («não aconteceu: …») e a sessão segue.

   O QUE O MUNDO SORTEIA, em frases e toques: {alvo} (alguém que está na cena), {pessoa} (com quem a tela
   diz que dá para falar), {perto} (o sítio que a tela oferece). `{alvo|o vigia}` traz o que usar se não
   houver. Em `toque`, `A|B` clica o primeiro dos dois que aparecer.
   «Seguir sem …» só é oferecido quando o outro aparelho não responde: se ainda não estiver à vista, este
   toque congela o outro aparelho, espera a oferta, clica e descongela (o registro diz que o fez).

   O REGISTRO, em <pasta>: `sessao.md` (escrito passo a passo: se a corrida cair, o que houve fica),
   `pedido-<n>.txt` e `resposta-<n>.txt` (cada ida ao Narrador, inteira) e `<foto>-<quem>-<largura>.jpg`.

   Sai com 0 se a sessão foi jogada, haja ou não passos que não aconteceram; com 2 se a mesa não se montou. */
import fs from "node:fs";
import path from "node:path";
import { subirApiLocal } from "./api.mjs";
import { subirNavegador, dorme } from "./navegador.mjs";
import { AJUDANTE, ABRIR_A_PORTA } from "./pagina.mjs";
import { subirRepasse } from "./repasse.mjs";
import { elencoDaCena } from "../../src/cena.js";

const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const QUIETO = args.includes("--quieto");
const BASE = Number(opcao("--porta-base")) || 6100;
const CDP = Number(opcao("--cdp")) || 10100;
const NARRADOR = opcao("--narrador");
const SAIDA = opcao("--saida");
if (!opcao("--sessao") || !SAIDA || (args.includes("--narrador") && !/^https?:\/\//.test(NARRADOR || ""))) {
  console.error("uso: node testes/bancada-da-sala/sessao.mjs --sessao <arquivo.json> --saida <pasta> [--narrador <url>] [--porta-base 6100] [--cdp 10100] [--quieto]");
  process.exit(2);
}
const SESSAO = JSON.parse(fs.readFileSync(opcao("--sessao"), "utf8"));
const LIMITE_DO_PASSO = 90000;
const LARGURAS = Object.freeze({ mesa: { width: 1440, height: 900, mobile: false }, celular: { width: 375, height: 812, mobile: true } });
const QUEM = ["anfitriao", "convidado"];
const OUTRO = { anfitriao: "convidado", convidado: "anfitriao" };
const NOME = { anfitriao: SESSAO.fichas.anfitriao.nome, convidado: SESSAO.fichas.convidado.nome };
const PAPEL = { anfitriao: `${NOME.anfitriao} (quem abriu)`, convidado: `${NOME.convidado} (quem entrou)` };

fs.mkdirSync(SAIDA, { recursive: true });
/* a pasta é de UMA corrida: o que sobrou de outra se misturaria com esta */
for (const f of fs.readdirSync(SAIDA)) if (/^(sessao\.md|(pedido|resposta)-\d+\.txt|.+-(anfitriao|convidado)-(1440|375)\.jpg)$/.test(f)) fs.unlinkSync(path.join(SAIDA, f));
const MD = path.join(SAIDA, "sessao.md");
const escreve = (...linhas) => fs.appendFileSync(MD, linhas.join("\n") + "\n", "utf8");
const diz = (...x) => { if (!QUIETO) console.log(...x); };

/* ---------------- os ajudantes (copiados de bancada.mjs, que outro pacote edita: o mínimo) ---------------- */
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
/* de bancada.mjs#irAoMenu */
async function irAoMenu(p) {
  await p.avaliar(ABRIR_A_PORTA);
  for (let i = 0, fim = Date.now() + 60000; i < 12 || Date.now() < fim; i++) {
    if ((await fase(p)) === "menu") return true;
    for (const t of ["Tenho uma campanha em arquivo", "A campanha em arquivo", "Arquivo", "Mais opções", "Menu", "Voltar ao menu", "voltar ao menu"]) { if ((await clicar(p, t)) === "clicou") break; }
    await dorme(700);
  }
  return (await fase(p)) === "menu";
}
/* de bancada.mjs#abrirAparelho */
async function abrirAparelho(nav, nome) {
  const p = await nav.aparelho(nome);
  await medida(p, LARGURAS.mesa);
  await p.scriptNoCarregar(AJUDANTE);
  await p.scriptNoCarregar(LEITOR);
  await p.navegar(`http://127.0.0.1:${BASE}/`);
  await esperar(async () => (await fase(p)) !== null && (await texto(p)).length > 20, { ms: 90000 });
  await p.avaliar(ABRIR_A_PORTA);
  return p;
}
/* de bancada.mjs#montarFicha */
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
/* de bancada.mjs, os momentos «criar», «entrar» e «fichas», sem os juízes. Devolve o que faltou, ou "" */
async function montarAMesa({ A, C }) {
  if (!(await irAoMenu(A))) return "quem abre não chegou ao menu";
  await clicar(A, "Criar uma sala");
  const codigo = await esperar(() => B(A, "__B.codigo()"), { ms: 15000 });
  if (!codigo) return "a sala não deu código";
  if (!(await irAoMenu(C))) return "quem entra não chegou ao menu";
  await clicar(C, "Entrar com código");
  await esperar(async () => (await fase(C)) === "entrar", { ms: 10000 });
  await B(C, `__B.preencher('input[placeholder="ABC123"]',${JSON.stringify(codigo)})`);
  await clicar(C, "ENTRAR", true);
  if (!(await esperar(async () => /Os dois sentaram/.test(await texto(A)), { ms: 30000 }))) return "os dois não sentaram: «" + String(await texto(C)).slice(0, 160) + "»";
  await clicar(A, "CRIAR O MUNDO");
  await esperar(async () => (await fase(A)) === "mundo", { ms: 15000 });
  await B(A, `__B.preencher('input[placeholder="A Maré de Ferro"]',${JSON.stringify(SESSAO.mundo.nome)})`);
  await clicar(A, SESSAO.mundo.genero);
  await dorme(300);
  await clicar(A, "FORJAR ESTE MUNDO");
  const aMontar = (p, ms) => esperar(async () => (await fase(p)) === "personagem" || (await clicar(p, "MONTAR O PERSONAGEM")) === "clicou", { ms, passo: 1000 });
  if (!(await aMontar(A, 180000))) return "quem abriu não chegou à ficha: «" + String(await texto(A)).slice(0, 160) + "»";
  await montarFicha(A, SESSAO.fichas.anfitriao);
  if (!(await aMontar(C, 90000))) return "quem entrou não chegou à ficha: «" + String(await texto(C)).slice(0, 160) + "»";
  await montarFicha(C, SESSAO.fichas.convidado);
  for (const p of [A, C]) if (!(await esperar(async () => (await fase(p)) === "jogo", { ms: 150000, passo: 800 }))) return `${p.nome} não chegou à cena: «${String(await texto(p)).slice(0, 160)}»`;
  return "";
}

/* ---------------- o que se lê em cada aparelho ---------------- */
/* Entra em toda página nova, ao lado do AJUDANTE (pagina.mjs não muda):
     pagina()  as linhas da folha, cada uma com o dono (Mestre, fala, sistema); na luta a folha sai da tela,
               e o que se lê é a tela da luta, sem os rótulos dos botões
     cartoes() o que pede uma decisão, com o texto e os botões
     tocar(t)  clica pelo texto do botão: primeiro dentro de um cartão */
const LEITOR = String.raw`(()=>{
const lim=(t)=>String(t||"").replace(/\s+/g," ").trim();
const aVista=(e)=>e.getClientRects().length>0;
const rotulo=(b)=>lim(b.innerText)||lim(b.getAttribute("aria-label")||b.getAttribute("title"));
const linhasDe=(e)=>{const so=Array.from(e.querySelectorAll('.sr-only,[data-horizonte],[aria-label="o que mudou"]'));const antes=so.map(x=>x.style.display);so.forEach(x=>{x.style.display="none"});try{return String(e.innerText||"").split("\n").map(lim).filter(Boolean)}finally{so.forEach((x,i)=>{x.style.display=antes[i]})}};
/* a cabeça do cartão aberto só o dobra: não decide nada */
const soDobra=(b)=>b.hasAttribute("aria-expanded")&&!!b.closest('[data-momento="proposta-aberta"]');
const OFERTA="O que o mundo oferece agora";
const S={
  pagina:()=>{
    const nos=Array.from(document.querySelectorAll('[data-msg],[data-fala="jogador"]')).filter(aVista);
    if(nos.length&&!document.querySelector('input[aria-label="Como você faz isso"]')){
      const out=[];let mestre=0;
      for(const e of nos[nos.length-1].parentElement.children){if(!aVista(e))continue;const dono=e.hasAttribute("data-msg")?"Mestre":e.getAttribute("data-fala")==="jogador"?"fala":"sistema";if(dono==="Mestre")mestre++;for(const l of linhasDe(e))if(!/^(O MESTRE|preparando…|lendo…)$/i.test(l))out.push([dono,l]);for(const r of e.querySelectorAll('[aria-label="o que mudou"] [role="listitem"]'))out.push(["recibo",lim(r.getAttribute("aria-label"))])}
      return {onde:"folha",mestre,linhas:out}}
    const rot=new Set(Array.from(document.querySelectorAll("button")).flatMap(b=>String(b.innerText||"").split("\n").map(lim)));
    const falas=Array.from(document.querySelectorAll("p[title]")).filter(aVista).map(p=>["Mestre",lim(p.getAttribute("title"))]).filter(x=>x[1]);
    const cortadas=new Set(Array.from(document.querySelectorAll("p[title]")).flatMap(p=>[...linhasDe(p),lim(p.innerText)]));
    return {onde:document.querySelector('input[aria-label="Como você faz isso"]')||/INICIATIVA|Rodada\s*[0-9]/i.test(document.body.innerText)?"tela da luta":"tela fora da folha",mestre:0,linhas:[...falas,...linhasDe(document.body).filter(l=>l.length>11&&!rot.has(l)&&!cortadas.has(l)).map(l=>["tela",l])]}},
  cartoes:()=>{
    let es=Array.from(document.querySelectorAll('[data-momento],[role="dialog"],[role="alertdialog"]')).filter(aVista);
    const golpe=Array.from(document.querySelectorAll("button")).find(b=>aVista(b)&&/^Poupar/.test(lim(b.innerText)));
    if(golpe&&golpe.closest(".tv-chamado-entra"))es.push(golpe.closest(".tv-chamado-entra"));
    es=es.filter(e=>!es.some(x=>x!==e&&x.contains(e)));
    return es.map(e=>{const nome=e.getAttribute("aria-label")||"";const t=lim(e.innerText);const m=e.getAttribute("data-momento")||(golpe&&e.contains(golpe)?"golpe final":"janela");
      return {tipo:m,nome,texto:t.slice(0,900),oferta:m==="outras-ofertas"||m==="sinal-na-estrada"||(m==="proposta"&&nome===OFERTA&&!t.includes("«")),
        fechado:m==="proposta"&&t.includes("«"),botoes:Array.from(e.querySelectorAll("button")).filter(b=>aVista(b)&&!soDobra(b)).map(b=>rotulo(b)+(b.disabled||b.getAttribute("aria-disabled")==="true"?" (impedido)":"")).filter(Boolean)}}).filter(c=>c.texto||c.botoes.length)},
  /* o cartão de quem abriu nasce fechado: o primeiro toque só o abre */
  abrirOFechado:()=>{const e=Array.from(document.querySelectorAll('[data-momento="proposta"]')).find(e=>aVista(e)&&e.innerText.includes("«"));const b=e&&e.querySelector("[data-momento-principal]");if(!b)return false;b.click();return true},
  pe:()=>{const e=document.querySelector("[data-tira-da-rodada]")||document.querySelector("[data-faixa-da-vez]");return e&&aVista(e)?lim(e.innerText):""},
  tocar:(quero)=>{const q=lim(quero).toLowerCase();const palavras=q.split(" ").length;
    const bs=Array.from(document.querySelectorAll('button,[role="button"]')).filter(b=>aVista(b)&&!soDobra(b));
    const grau=(b)=>{const s=rotulo(b).toLowerCase();const s1=lim(String(b.innerText||"").split("\n")[0]).toLowerCase();if(s===q)return 4;if(s1===q||s.split(/\s*[·—◉]/)[0].trim()===q)return 3;if(palavras>1&&s.startsWith(q))return 2;return 0};
    const dentro=(b)=>b.closest('[data-momento],[role="dialog"],[role="alertdialog"],.tv-chamado-entra')?0.5:0;
    const b=bs.map(b=>[grau(b),b]).filter(x=>x[0]).map(([g,b])=>[g+dentro(b),b]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])[0];
    if(!b)return {r:"nenhum"};if(b.disabled||b.getAttribute("aria-disabled")==="true")return {r:"impedido",texto:rotulo(b)};const t=rotulo(b);b.click();return {r:"clicou",texto:t}},
  ficha:()=>{const p=window.__TAVERNA_A_TELA__;if(!p||typeof p!=="object")return null;const um=(i)=>typeof i==="string"?i:i&&i.nome?i.nome+(i.qtd>1?" x"+i.qtd:""):"";
    const sup=p.suprimentos&&typeof p.suprimentos==="object"?(Array.isArray(p.suprimentos)?p.suprimentos.map(um):Object.entries(p.suprimentos).filter(([,v])=>v&&typeof v!=="object").map(([k,v])=>k+" "+v)):[];
    return {moedas:p.moedas,vida:p.vida,vidaMax:p.vidaMax,bolsa:[...(Array.isArray(p.inventario)?p.inventario:[]).map(um),...sup].filter(Boolean).sort()}},
  /* o save da sala neste aparelho (só quem abriu grava) */
  save:()=>{let m=null;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^taverna_save/.test(k))continue;try{const j=JSON.parse(localStorage.getItem(k));if(j&&j.personagem&&(j.personagem.grupo||[]).some(g=>g&&g.deJogador))m=j}catch{}}
    return m?{npcs:m.npcs,cidadeAtual:m.cidadeAtual,mapa:m.mapa,lugar:(m.lugar&&m.lugar.nome)||"",jornada:(m.jornada&&m.jornada.para)||"",mensagens:(m.mensagens||[]).map(x=>x&&{autor:x.autor,texto:x.texto})}:null},
};
window.__S=S;
})();`;
const S = (p, expr) => p.avaliar(`window.__S?(__S.${expr}):null`);
const medida = (p, m) => p.cdp("Emulation.setDeviceMetricsOverride", { width: m.width, height: m.height, deviceScaleFactor: 1, mobile: m.mobile });

/* quem entrou não grava: o que ele tem é o mundo que recebeu, e esse está no Redis de mentira
   (de bancada.mjs#luta-a-dois, doMundo e acharMensagens) */
function oMundoPublicado(redis) {
  let cru = ""; for (const [k, v] of redis.kv) if (/:mundo$/.test(k)) cru = String(v);
  const achar = (o, fundo = 0) => {
    if (typeof o === "string" && o[0] === "{") { try { o = JSON.parse(o); } catch { return null; } }
    if (!o || typeof o !== "object" || fundo > 6) return null;
    if (Array.isArray(o.mensagens)) return o;
    for (const v of Object.values(o)) { const r = achar(v, fundo + 1); if (r) return r; }
    return null;
  };
  const m = achar(cru);
  return m ? { cidadeAtual: m.cidadeAtual, lugar: (m.lugar && m.lugar.nome) || "", jornada: (m.jornada && m.jornada.para) || "", mensagens: m.mensagens } : null;
}
const oLugar = (s) => (s ? [s.cidadeAtual, s.lugar, s.jornada && "a caminho de " + s.jornada].filter(Boolean).join(", ") : "");
const doRegistro = (s) => (s && Array.isArray(s.mensagens) ? s.mensagens : []).filter((m) => m && m.texto)
  .flatMap((m) => String(m.texto).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).map((l) => [m.autor === "mestre" ? "Mestre" : m.autor === "jogador" ? "fala" : "sistema", l]));

/* ---------------- as contas do registro ---------------- */
const chave = (l) => l[0] + "\u0000" + l[1];
const contar = (ls) => ls.reduce((m, l) => m.set(chave(l), (m.get(chave(l)) || 0) + 1), new Map());
/* o que há em `agora` e não havia em `antes`, contando as repetidas, na ordem de `agora`, do fim para trás:
   de duas linhas iguais, a nova é a última */
function asNovas(antes, agora) {
  const conta = contar(agora); const velhas = contar(antes);
  const sobra = new Map([...conta].map(([k, n]) => [k, n - (velhas.get(k) || 0)]));
  return [...agora].reverse().filter((l) => { const n = sobra.get(chave(l)) || 0; if (n <= 0) return false; sobra.set(chave(l), n - 1); return true; }).reverse();
}
const emMd = (ls) => ls.map(([dono, t]) => `- [${dono}] ${t}`);

async function correr() {
  const api = await subirApiLocal({ porta: BASE + 1, portaNarrador: BASE + 2, portaRedis: BASE + 3, log: diz });
  derrubar.push(() => api.parar());
  const repasse = await subirRepasse({
    porta: BASE + 4, api: api.url, narrador: NARRADOR, log: diz,
    aoPedir: (c, t) => fs.writeFileSync(path.join(SAIDA, `pedido-${c.n}.txt`), t, "utf8"),
    aoResponder: (c) => fs.writeFileSync(path.join(SAIDA, `resposta-${c.n}.txt`), c.resposta || c.erro || "", "utf8"),
  });
  derrubar.push(() => repasse.parar());
  /* o Narrador de mentira diz uma prosa por turno, para que se veja qual chegou a quem */
  if (!NARRADOR) for (let i = 1; i <= 80; i++) api.narrador.fila.push(`A cena de número ${i} anda um passo, e os dois a veem andar.`);
  const nav = await subirNavegador({ portaVite: BASE, portaCdp: CDP, alvoApi: repasse.url, log: diz });
  derrubar.push(() => nav.parar());

  const t0 = Date.now();
  const pag = {}; /* anfitriao, convidado → o aparelho */
  const congelado = {};
  const visto = { anfitriao: null, convidado: null }; /* o último retrato de cada um */
  const naoAconteceram = [];
  let relatadas = 0; /* quantas idas ao Narrador já entraram no sessao.md */
  const jaRelatada = new Set();
  let cartoesNovos = [];
  let alvo = null;
  let marca = null; /* onde estava a prosa quando a última frase saiu */

  escreve(`# Sessão a dois — ${SESSAO.mundo.nome}`, "", `${new Date().toISOString()} · o Narrador: ${NARRADOR ? repasse.destino : "de mentira (local)"} · ${PAPEL.anfitriao} e ${PAPEL.convidado}`, "",
    "Cada linha traz o dono entre colchetes: [Mestre] a prosa, [fala] o que um jogador escreveu, [sistema] as linhas do jogo na folha, [recibo] o que a ficha ganhou ou perdeu, debaixo da prosa, [tela] o que a tela da luta mostra. As linhas são as que apareceram desde o passo anterior.", "");

  /* o cartão aparece e some entre dois retratos: colhe-se também durante as esperas */
  const cartoesVistos = { anfitriao: new Set(), convidado: new Set() };
  const ofertaDe = { anfitriao: {}, convidado: {} };
  const colher = async (q) => {
    if (congelado[q]) return [];
    const cs = (await S(pag[q], "cartoes()").catch(() => null)) || [];
    /* a oferta do mundo vai e volta com a mesma cara: só se diz quando o texto dela muda */
    const chaveDe = (c) => JSON.stringify(c.oferta ? [c.tipo, c.texto] : [c.tipo, c.nome, c.texto, c.botoes]);
    for (const c of cs) if (!cartoesVistos[q].has(chaveDe(c)) && !(c.oferta && ofertaDe[q][c.tipo] === c.texto)) cartoesNovos.push({ q, ...c });
    for (const c of cs) if (c.oferta) ofertaDe[q][c.tipo] = c.texto;
    cartoesVistos[q] = new Set(cs.map(chaveDe));
    return cs;
  };
  const retrato = async (q) => {
    if (congelado[q]) return null;
    const p = pag[q];
    const [pagina, ficha, pe, save] = await Promise.all([S(p, "pagina()"), S(p, "ficha()"), S(p, "pe()"), q === "anfitriao" ? S(p, "save()") : null]);
    const guardado = q === "anfitriao" ? save : oMundoPublicado(api.redis);
    return pagina ? { ...pagina, ficha: { ...(ficha || {}), lugar: oLugar(guardado) }, pe, registro: doRegistro(guardado), save } : null;
  };

  /* ------- o que mudou desde o último registro ------- */
  async function registrar() {
    const agora = {}, novas = {}, L = [];
    await Promise.all(QUEM.map(async (q) => { await colher(q); agora[q] = await retrato(q).catch(() => null); }));
    const parte = (titulo, ls) => { if (ls.length) L.push(`**${titulo}**`, "", ...emMd(ls), ""); };
    for (const q of QUEM) {
      const a = agora[q], v = visto[q];
      /* a folha e a tela da luta são páginas diferentes: ao trocar, compara-se com a última DO MESMO tipo */
      novas[q] = a ? asNovas((v && v.ultima && v.ultima[a.onde]) || [], a.linhas) : [];
    }
    const [A, C] = QUEM;
    if (agora[A] && agora[C] && agora[A].onde !== agora[C].onde) L.push(`**Os dois veem telas diferentes:** ${NOME[A]} vê a ${agora[A].onde}, ${NOME[C]} vê a ${agora[C].onde}.`, "");
    const nosDois = novas[A].filter((l) => asNovas(novas[C], [l]).length === 0);
    const soEm = (q) => asNovas(nosDois, novas[q]);
    /* só num deles AGORA: ou o outro já a tinha, ou não a tem */
    const tinha = (q, l) => !!agora[OUTRO[q]] && agora[OUTRO[q]].linhas.some((x) => chave(x) === chave(l));
    parte("Nos dois aparelhos", nosDois);
    for (const q of QUEM) {
      parte(`SÓ no aparelho de ${PAPEL[q]}`, soEm(q).filter((l) => !tinha(q, l)));
      parte(`Chegou agora a ${PAPEL[q]} (o outro já tinha)`, soEm(q).filter((l) => tinha(q, l)));
    }
    /* na luta a folha não está à vista: o que o jogo escreveu nela lê-se do que está guardado */
    const luta = (q) => (agora[q] && agora[q].onde === "tela da luta") || (visto[q] && visto[q].onde === "tela da luta");
    const reg = Object.fromEntries(QUEM.map((q) => [q, agora[q] && visto[q] && luta(q) ? asNovas(visto[q].registro, agora[q].registro) : []]));
    const regDois = reg[A].filter((l) => asNovas(reg[C], [l]).length === 0);
    parte("Escrito no relato durante a luta (guardado; a folha não está à vista), nos dois", regDois);
    for (const q of QUEM) parte(`Escrito no relato durante a luta, SÓ no de ${PAPEL[q]}`, asNovas(regDois, reg[q]));
    for (const c of cartoesNovos) {
      L.push(`**${c.oferta ? "O que o mundo oferece" : c.tipo === "dado" ? "O dado" : c.fechado ? "Cartão (fechado)" : "Cartão"} no aparelho de ${PAPEL[c.q]}** (${[c.tipo, c.nome].filter(Boolean).join(" · ")}): «${c.texto}»${c.botoes.length ? ` — botões: ${c.botoes.map((b) => `[${b}]`).join(" ")}` : " — sem botões"}`, "");
    }
    cartoesNovos = [];
    for (const q of QUEM) {
      if (!agora[q]) continue;
      if (agora[q].pe && agora[q].pe !== (visto[q] && visto[q].pe)) L.push(`**O pé da sala, em ${PAPEL[q]}:** «${agora[q].pe}»`, "");
      /* sem ficha na página (recarregando, fora da mesa): diz-se, e a comparação espera pela próxima */
      const temFicha = agora[q].ficha.moedas !== undefined;
      const f = temFicha ? agora[q].ficha : (visto[q] && visto[q].ficha), g = visto[q] && visto[q].ficha;
      if (!temFicha) L.push(`**A ficha de ${NOME[q]} não está no aparelho agora.**`, "");
      const vida = (x) => (x.vida == null ? "" : x.vida + (x.vidaMax != null ? "/" + x.vidaMax : ""));
      if (!f) { /* ainda sem ficha */ } else if (!g) L.push(`**A ficha de ${NOME[q]}:** ${f.moedas} moedas · vida ${vida(f)} · bolsa: ${(f.bolsa || []).join(", ") || "vazia"} · em ${f.lugar || "—"}`, "");
      else {
        const m = [];
        if (f.moedas !== g.moedas) m.push(`moedas ${g.moedas} → ${f.moedas}`);
        if (vida(f) !== vida(g)) m.push(`vida ${vida(g)} → ${vida(f)}`);
        if (JSON.stringify(f.bolsa) !== JSON.stringify(g.bolsa)) {
          const um = (ls) => (ls || []).map((x) => ["", x]);
          m.push(`bolsa: ${[...asNovas(um(f.bolsa), um(g.bolsa)).map((x) => "saiu " + x[1]), ...asNovas(um(g.bolsa), um(f.bolsa)).map((x) => "entrou " + x[1])].join(", ")}`);
        }
        if (f.lugar !== g.lugar) m.push(`lugar: ${g.lugar || "—"} → ${f.lugar || "—"}`);
        if (m.length) L.push(`**A ficha de ${NOME[q]} mudou:** ${m.join(" · ")}`, "");
      }
      visto[q] = { ...agora[q], ficha: f, ultima: { ...((visto[q] && visto[q].ultima) || {}), [agora[q].onde]: agora[q].linhas } };
    }
    for (const c of repasse.chamadas) {
      if (c.ms == null || jaRelatada.has(c.n)) continue;
      jaRelatada.add(c.n); relatadas++;
      L.push(`**Ida ao Narrador ${c.n}** (${c.tarefa}): ${c.caracteres.toLocaleString("pt-BR")} caracteres → ${c.status} em ${(c.ms / 1000).toFixed(1)} s · pedido-${c.n}.txt${c.erro ? " · " + c.erro : ""}`, "");
    }
    if (!L.length) L.push("Nada mudou em nenhum dos dois.", "");
    escreve(...L);
  }

  /* ------- os passos ------- */
  /* {alvo}, {pessoa}, {perto}: o mundo é sorteado, e só o jogo sabe quem está nele */
  async function preencher(q, t) {
    let falta = "";
    const achar = {
      alvo: async () => {
        const s = await S(pag.anfitriao, "save()");
        const nomes = s ? elencoDaCena(s.npcs, s.cidadeAtual, s.mapa, {}).aqui.map((n) => n.nome) : [];
        const emLuta = visto.anfitriao && visto.anfitriao.onde === "tela da luta";
        if (!(emLuta && alvo)) alvo = nomes[0] || null;
        return alvo;
      },
      pessoa: () => pag[q].avaliar(`((document.body.innerText.match(/(?:falar com|Ouvir) ([^\\n:.]+)/)||[])[1]||"").trim()`),
      perto: () => pag[q].avaliar(`((document.body.innerText.match(/Ir até ([^\\n]+)/)||[])[1]||"").trim()`),
    };
    const partes = [];
    let i = 0;
    for (const m of t.matchAll(/\{(alvo|pessoa|perto)(?:\|([^}]*))?\}/g)) {
      const v = (await achar[m[1]]()) || m[2] || "";
      if (!v) falta = m[0];
      partes.push(t.slice(i, m.index), v); i = m.index + m[0].length;
    }
    return { texto: partes.join("") + t.slice(i), falta };
  }
  const congelar = async (q, sim) => { await pag[q].cdp("Page.setWebLifecycleState", { state: sim ? "frozen" : "active" }); congelado[q] = sim; };
  const ondeEstaAProsa = async () => ({ t: Date.now(), mestre: Object.fromEntries(await Promise.all(QUEM.map(async (q) => [q, congelado[q] ? null : ((await S(pag[q], "pagina()").catch(() => null)) || {}).mestre || 0]))) });
  /* a prosa está na tela? Na folha conta-se a resposta nova; na luta, em que só o fim dela aparece, lê-se o texto */
  const frasesDaResposta = (c) => {
    let t = ""; try { t = JSON.parse(c.resposta).texto || ""; } catch { return []; }
    try { t = JSON.parse(t).narrativa || t; } catch { /* prosa solta */ }
    return String(t).split(/(?<=[.!?…»"])\s+|\n+/).map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x.length > 24);
  };
  const temAProsa = async (q) => {
    const g = await S(pag[q], "pagina()");
    if (!g) return false;
    if (g.onde === "folha" && marca.mestre[q] != null && g.mestre > marca.mestre[q]) return true;
    const tudo = g.linhas.filter((l) => l[0] === "Mestre").map((l) => l[1]).join(" ");
    return repasse.chamadas.filter((c) => c.t >= marca.t && c.tarefa === "narrador" && c.status === 200).some((c) => frasesDaResposta(c).some((f) => tudo.includes(f)));
  };

  const PASSOS = {
    async frase(s) {
      const { texto: t, falta } = await preencher(s.quem, s.frase);
      if (falta) return { titulo: `${PAPEL[s.quem]} escreveria: «${s.frase}»`, falhou: `não há ${falta} nesta cena` };
      const antes = await ondeEstaAProsa();
      let r = "";
      const foi = await esperar(async () => { r = await B(pag[s.quem], `__B.agir(${JSON.stringify(t)})`); return r === "enviou"; }, { ms: LIMITE_DO_PASSO, passo: 800 });
      if (foi) marca = antes;
      await dorme(2500);
      return { titulo: `${PAPEL[s.quem]} escreve: «${t}»`, falhou: foi ? "" : `o campo não aceitou a frase (${r || "sem resposta"})` };
    },
    async toque(s) {
      const q = s.quem, outro = OUTRO[q], notas = [];
      const { texto: t, falta } = await preencher(q, s.toque);
      const titulo = `${PAPEL[q]} toca «${t}»`;
      if (falta) return { titulo, falhou: `não há ${falta} nesta cena` };
      const opcoes = t.split("|").map((x) => x.trim()).filter(Boolean);
      const tentar = async () => { let pior = { r: "nenhum" }; for (const o of opcoes) { const r = await S(pag[q], `tocar(${JSON.stringify(o)})`); if (r && r.r === "clicou") return r; if (r && r.r !== "nenhum") pior = r; } return pior; };
      let r = await tentar();
      const seguirSem = opcoes.some((o) => /^Seguir sem /i.test(o));
      if (r.r === "nenhum" && seguirSem) { await congelar(outro, true); notas.push(`O aparelho de ${NOME[outro]} foi congelado para a oferta aparecer, e solto depois do toque.`); }
      if (r.r !== "clicou") {
        await esperar(async () => {
          await colher(q);
          r = await tentar();
          if (r.r === "nenhum" && !seguirSem && (await S(pag[q], "abrirOFechado()"))) notas.push("O cartão estava fechado; um toque o abriu.");
          return r.r === "clicou";
        }, { ms: Number(s.ate) > 0 ? Number(s.ate) : LIMITE_DO_PASSO, passo: 1000 });
      }
      /* o toque opcional que não achou o botão: diz-se, e não é falha (31/12, a 37.ª sessão: o dado e o
         golpe final seguravam o turno, e o roteiro não tinha como prever nenhum dos dois) */
      if (r.r !== "clicou" && s.opcional) { if (congelado[outro]) await congelar(outro, false); return { titulo, notas: [...notas, "Opcional: o botão não apareceu, e a sessão segue."] }; }
      await dorme(3000);
      if (congelado[outro]) { await congelar(outro, false); await dorme(2500); }
      if (r.r === "clicou" && r.texto !== t) notas.push(`O botão dizia: «${r.texto}».`);
      return { titulo, notas, falhou: r.r === "clicou" ? "" : r.r === "impedido" ? `o botão «${r.texto}» está impedido` : "esse botão não apareceu" };
    },
    async espera(s) {
      if (typeof s.espera === "number") { await dorme(s.espera); return { titulo: `Espera de ${s.espera} ms` }; }
      const ti = Date.now();
      if (s.espera === "cartao") {
        const onde = await esperar(async () => {
          for (const q of QUEM) {
            const cs = (await colher(q)).filter((c) => !c.oferta && c.tipo !== "dado");
            if (cs.some((c) => c.fechado)) { await S(pag[q], "abrirOFechado()"); await dorme(700); await colher(q); }
            if (cs.length) return q;
          }
          return null;
        }, { ms: LIMITE_DO_PASSO, passo: 900 });
        await dorme(1500);
        return { titulo: "Espera de um cartão", notas: onde ? [`Abriu no aparelho de ${PAPEL[onde]}, em ${((Date.now() - ti) / 1000).toFixed(0)} s.`] : [], falhou: onde ? "" : "nenhum cartão abriu" };
      }
      if (s.espera === "narracao") {
        if (!marca) return { titulo: "Espera da narração", falhou: "nenhuma frase foi enviada antes" };
        const chegou = {};
        await esperar(async () => {
          for (const q of QUEM) { await colher(q); if (!chegou[q] && (await temAProsa(q))) chegou[q] = Date.now(); }
          return QUEM.every((q) => chegou[q]);
        }, { ms: LIMITE_DO_PASSO, passo: 700 });
        await dorme(3500);
        const faltou = QUEM.filter((q) => !chegou[q]);
        return { titulo: "Espera da narração", notas: QUEM.filter((q) => chegou[q]).map((q) => `Na tela de ${NOME[q]} ${((chegou[q] - marca.t) / 1000).toFixed(1)} s depois da última frase.`), falhou: faltou.length ? `a narração não chegou a ${faltou.map((q) => PAPEL[q]).join(" nem a ")}` : "" };
      }
      return { titulo: `Espera «${s.espera}»`, falhou: "espera desconhecida (narracao, cartao ou um número de ms)" };
    },
    async foto(s) {
      const feitas = [], falhas = [];
      for (const q of QUEM) for (const m of [LARGURAS.mesa, LARGURAS.celular]) {
        const nome = `${s.foto}-${q}-${m.width}.jpg`;
        try {
          await medida(pag[q], m); await dorme(m.mobile ? 1200 : 700);
          const r = await pag[q].cdp("Page.captureScreenshot", { format: "jpeg", quality: 72 });
          fs.writeFileSync(path.join(SAIDA, nome), Buffer.from(r.data, "base64"));
          feitas.push(nome);
        } catch (e) { falhas.push(nome + ": " + String(e && e.message).slice(0, 80)); }
        if (m.mobile) { await medida(pag[q], LARGURAS.mesa).catch(() => {}); await dorme(800); }
      }
      return { titulo: `Foto «${s.foto}»`, notas: feitas.map((n) => `![${n}](${n})`), falhou: falhas.join("; ") };
    },
    async recarrega(s) {
      const p = pag[s.recarrega];
      await p.recarregar();
      await dorme(3000);
      /* de bancada.mjs#recarregar: a chegada pode pedir o «Continuar» */
      let volta = await esperar(async () => { if ((await fase(p)) === "jogo") return true; for (const t of ["Continuar", "CONTINUAR"]) if ((await clicar(p, t)) === "clicou") break; return false; }, { ms: LIMITE_DO_PASSO - 3000, passo: 900 });
      await dorme(3000);
      return { titulo: `${PAPEL[s.recarrega]} recarrega a página`, falhou: volta ? "" : `não voltou à cena (${await fase(p).catch(() => "?")})` };
    },
  };

  /* ------- a sessão ------- */
  try {
    pag.anfitriao = await abrirAparelho(nav, "anfitriao");
    pag.convidado = await abrirAparelho(nav, "convidado");
    const faltou = await montarAMesa({ A: pag.anfitriao, C: pag.convidado });
    escreve("## A mesa se monta", "");
    if (faltou) { escreve(`A mesa não se montou: ${faltou}`, ""); diz("a mesa não se montou: " + faltou); return 2; }
    await dorme(6000);
    await registrar();
    for (const [i, s] of (SESSAO.passos || []).entries()) {
      const tipo = Object.keys(PASSOS).find((k) => s && s[k] != null);
      let r;
      const semQuem = (tipo === "frase" || tipo === "toque") ? !QUEM.includes(s.quem) : tipo === "recarrega" ? !QUEM.includes(s.recarrega) : false;
      if (!tipo || semQuem) r = { titulo: "Passo desconhecido", falhou: "não é um dos passos da sessão: " + JSON.stringify(s) };
      else { try { r = await PASSOS[tipo](s); } catch (e) { r = { titulo: `${tipo} ${JSON.stringify(s)}`, falhou: "estourou: " + String(e && e.message).slice(0, 200) }; } }
      for (const q of QUEM) if (congelado[q]) await congelar(q, false).catch(() => {});
      escreve(`## ${i + 1} · ${r.titulo}`, "", ...(r.notas || []).flatMap((n) => [n, ""]));
      if (r.falhou) { naoAconteceram.push(`${i + 1} · ${r.titulo}: ${r.falhou}`); escreve(`**Não aconteceu:** ${r.falhou}`, ""); }
      diz(`${r.falhou ? "  -- " : "  ok "} ${i + 1} · ${r.titulo}${r.falhou ? " — não aconteceu: " + r.falhou : ""}`);
      try { await registrar(); } catch (e) { escreve(`(o registro deste passo falhou: ${String(e && e.message).slice(0, 200)})`, ""); }
    }
    return 0;
  } finally {
    /* o fecho escreve-se mesmo que a sessão caia no meio */
    const cs = repasse.chamadas, maior = cs.reduce((m, c) => (!m || c.caracteres > m.caracteres ? c : m), null);
    const porTarefa = cs.reduce((o, c) => ((o[c.tarefa] = (o[c.tarefa] || 0) + 1), o), {});
    escreve("## O fecho", "", `- Tempo: ${((Date.now() - t0) / 60000).toFixed(1)} min.`,
      `- Idas ao Narrador: ${cs.length}${cs.length ? ` (${Object.entries(porTarefa).map(([k, n]) => `${k} ${n}`).join(", ")})` : ""}${cs.length > relatadas ? `; ${cs.length - relatadas} sem resposta até o fim` : ""}.`,
      `- O maior pedido: ${maior ? `${maior.caracteres.toLocaleString("pt-BR")} caracteres (pedido-${maior.n}.txt)` : "—"}.`,
      `- Idas que não voltaram com 200: ${cs.filter((c) => c.status !== 200).map((c) => `${c.n} (${c.status || "sem resposta"})`).join(", ") || "nenhuma"}.`,
      `- Outras rotas: ${Object.entries(repasse.outras).map(([k, n]) => `${k} ${n}`).join(", ") || "nenhuma"}. Idas à sala: ${api.idas.length}, recusadas: ${api.idas.filter((x) => x.status >= 400).length}.`);
    for (const q of QUEM) {
      if (!pag[q]) continue;
      const doAparelho = pag[q].apiFora.filter((x) => /^\/api\/narrador/.test(x.url) && x.metodo === "POST").length;
      const erros = pag[q].consoleLog.filter((c) => c.tipo === "excecao" || c.tipo === "error").reduce((m, c) => m.set(c.texto, (m.get(c.texto) || 0) + 1), new Map());
      escreve(`- ${PAPEL[q]}: ${doAparelho} idas ao Narrador saíram do aparelho; erros de console: ${erros.size ? "" : "nenhum."}`, ...[...erros].map(([t, n]) => `  - ${n > 1 ? n + "× " : ""}${t.replace(/\s+/g, " ")}`));
    }
    escreve(`- Passos que não aconteceram: ${naoAconteceram.length ? "" : "nenhum."}`, ...naoAconteceram.map((x) => `  - ${x}`));
    diz(`\nsessão a dois: ${(SESSAO.passos || []).length} passos, ${naoAconteceram.length} não aconteceram · ${cs.length} idas ao Narrador · ${path.resolve(MD)}`);
  }
}

const derrubar = [];
let caindo = false;
const derrubarTudo = async () => { if (caindo) return; caindo = true; for (const f of derrubar.reverse()) await Promise.resolve().then(f).catch(() => {}); };
process.on("SIGINT", async () => { await derrubarTudo(); process.exit(130); });
if (NARRADOR && !/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(NARRADOR)) console.log(`ATENÇÃO: o Narrador é ${NARRADOR} — esta sessão gasta IA de verdade.`);
let codigo = 1;
try { codigo = await correr(); }
catch (e) { console.error("a sessão caiu: " + String((e && e.stack) || e)); try { escreve("", `**A sessão caiu:** ${String((e && e.message) || e)}`); } catch { /* sem disco, sem registro */ } }
finally { await derrubarTudo(); }
process.exit(codigo);
