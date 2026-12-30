/* OS PEDAÇOS QUE CORREM DENTRO DA PÁGINA (SA1 · 17/12/2026)
   `AJUDANTE` entra em toda página nova (Page.addScriptToEvaluateOnNewDocument)
   e deixa em `window.__B` o que a bancada chama: clicar por texto, preencher um
   campo controlado pelo React, ler a tela. Escrito com String.raw: a barra
   invertida chega à página como está. */
const R = String.raw;

export const AJUDANTE = R`(()=>{
const lim=(t)=>String(t||"").replace(/\s+/g," ").trim();
const botoes=()=>Array.from(document.querySelectorAll("button"));
const B={
  lim,
  texto:()=>lim(document.body?document.body.innerText:""),
  botoes:()=>botoes().map(b=>lim(b.innerText||b.getAttribute("aria-label")||b.getAttribute("title"))).filter(Boolean),
  clicar:(t,{exato=false}={})=>{const x=String(t).toLowerCase();const b=botoes().find(b=>{const s=lim(b.innerText||b.getAttribute("aria-label")||b.getAttribute("title")).toLowerCase();return exato?s===x:s.startsWith(x)});if(!b)return "nenhum";if(b.disabled)return "desativado";b.click();return "clicou"},
  preencher:(sel,v)=>{const e=document.querySelector(sel);if(!e)return "sem campo";const P=e.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:e.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(P,"value").set.call(e,v);e.dispatchEvent(new Event(e.tagName==="SELECT"?"change":"input",{bubbles:true}));return "ok"},
  /* a fase, lida pela tela: o campo de agir é o jogo */
  fase:()=>{if(document.querySelector('button[aria-label="Agir"]')||B.campoDaLuta()||Array.from(document.querySelectorAll("textarea[placeholder]")).some(e=>!/^O Mestre vai usar/.test(e.placeholder)&&!/Escreva livremente|O que NÃO entra/.test(e.placeholder)))return "jogo";const t=lim(document.body?document.body.innerText:"");
    if(/Entrar numa sala/.test(t))return "entrar";if(/Código da sala/i.test(t))return "sala";if(/FORJAR ESTE MUNDO/.test(t))return "mundo";if(/ENTRAR NA TAVERNA/.test(t))return "personagem";if(/Jogar em dois/.test(t))return "menu";return "outra"},
  codigo:()=>{const m=lim(document.body.innerText).match(/Código da sala:\s*([A-Z0-9]{6})/i);return m?m[1]:null},
  /* a ficha desenhada (só no dev-server) e o que a tela diz dela */
  ficha:()=>{const p=window.__TAVERNA_A_TELA__;if(!p||typeof p!=="object")return null;const nome=(i)=>typeof i==="string"?i:(i&&i.nome?i.nome+((i.qtd>1)?" x"+i.qtd:""):"?");
    return {nome:p.nome||"",moedas:p.moedas,vida:p.vida,xp:p.xp,inv:(Array.isArray(p.inventario)?p.inventario:[]).filter(Boolean).map(nome).sort(),grupo:(p.grupo||[]).map(c=>({nome:c.nome,vida:c.vida,moedas:c.moedas,deJogador:!!c.deJogador}))}},
  /* SA-B (22/12): a ficha desenhada inteira (o juiz tira a lente com a própria peça, que é involução) */
  personagem:()=>{const p=window.__TAVERNA_A_TELA__;if(!p||typeof p!=="object")return null;try{return JSON.parse(JSON.stringify(p))}catch{return null}},
  /* SA-B: o que a porta única do convidado recebeu (só no dev-server) e os botões à vista agora */
  porta:()=>Array.isArray(window.__TAVERNA_A_PORTA_DO_CONVIDADO__)?window.__TAVERNA_A_PORTA_DO_CONVIDADO__.slice():[],
  visiveis:()=>botoes().filter(b=>b.offsetParent!==null&&!b.disabled).map(b=>lim(b.innerText||b.getAttribute("aria-label")||b.getAttribute("title"))).filter(Boolean),
  /* as narrações que a tela mostra: os parágrafos que trazem a marca do turno */
  marcas:()=>{const t=document.body?document.body.innerText:"";return Array.from(new Set((t.match(/«T[0-9]+·[a-z0-9]+»/g)||[])))},
  temCampo:()=>!!document.querySelector("textarea"),
  /* SA-F (30/12): a tela da luta toma a página, e o campo dela é outro (um input, com o «Agir» ao lado, cujo
     nome traz o veredito: «Agir: escolha uma carta») */
  campoDaLuta:()=>document.querySelector('input[aria-label="Como você faz isso"]'),
  agirNaLuta:(frase)=>{const e=B.campoDaLuta();if(!e)return "sem campo";if(e.disabled)return "desativado";Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,frase);e.dispatchEvent(new Event("input",{bubbles:true}));const b=botoes().find(b=>/^Agir/.test(b.getAttribute("aria-label")||""));if(!b)return "sem botao";if(b.getAttribute("aria-disabled")==="true")return "impedido: "+b.getAttribute("aria-label");b.click();return "enviou"},
  agir:(frase)=>{if(B.campoDaLuta())return B.agirNaLuta(frase);const ta=document.querySelector("textarea");if(!ta)return "sem campo";Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(ta,frase);ta.dispatchEvent(new Event("input",{bubbles:true}));const b=document.querySelector('button[aria-label="Agir"]');if(!b)return "sem botao";if(b.disabled)return "desativado";b.click();return "enviou"},
  saveTam:()=>{let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^taverna_save/.test(k))n+=(localStorage.getItem(k)||"").length}return n},
  saves:()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^taverna_save/.test(k)){const s=localStorage.getItem(k)||"";let nome="";try{const j=JSON.parse(s);nome=(j.personagem&&j.personagem.nome)||""}catch{}o[k]={tam:s.length,heroi:nome}}}return o},
};
window.__B=B;
})();`;

/* abrir a porta da sala NESTA página, sem tocar no menu do beta: a lista do beta
   é um array exportado, e o Vite serve o mesmo módulo ao jogo e a este import */
export const ABRIR_A_PORTA = `(async()=>{const m=await import("/src/modos.js");if(!m.MODOS_DO_BETA.includes("sala"))m.MODOS_DO_BETA.push("sala");return m.modoNaPorta("sala")})()`;
