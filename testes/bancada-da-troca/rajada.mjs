/* A RAJADA — a frase parte uma vez só (18/12, Pacote DE do lote da 21.ª).
   Na conferência de 18/12 a frase M02 partiu DUAS vezes numa corrida de `frases-da-mao`: o segundo clique em «Agir»
   chegou entre o turno partir (a volta da IA leitora chama o envio de novo) e o React pintar o turno — o `onClick`
   do render velho ainda via a frase na caixa e nada «preparando», e mandou-a outra vez. Esta bancada mede isso de
   propósito, no jogo de verdade e sem IA (o Narrador de mentira da bancada), em três jeitos de clicar:

     rajada   escreve a frase e clica «Agir» aos 0, 30, 80, 150, 300 e 700 ms (o jogador impaciente);
     colada   o instante em que o turno parte (o primeiro pedido ao Narrador, que nasce depois da volta da
              leitora) dispara cliques colados a ele: um no mesmo instante, outros em microtarefas e em tarefas
              logo a seguir — a janela do defeito, entre o turno partir e o React pintar;
     enter    o mesmo da colada, pelo Enter do campo em vez do botão (a outra porta da mesma caixa).

   Mede, por corrida: quantas vezes a frase do jogador entrou no registro, quantas chamadas `narrador` saíram e
   quantas vezes a página pediu a leitora. O certo é 1 frase, 1 narrador, em toda corrida.

   Uso: node testes/bancada-da-troca/rajada.mjs [--corridas N] [--modos rajada,colada,enter] [--porta-base N]
   É MEDIDA: sai com 0 quando tudo deu 1/1, e com 1 quando alguma corrida partiu a frase duas vezes. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { subir } from "./infra.mjs";
import { abrirPagina } from "./cdp.mjs";
import * as M from "./motorista.mjs";
import { A_LEITORA } from "../../src/a-leitora.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };

/* o caso da conferência: o estado e a frase de M02 (frases-da-mao.json), lidos de lá — nada copiado */
const M02 = JSON.parse(fs.readFileSync(path.join(AQUI, "frases-da-mao.json"), "utf8")).frases.find((f) => f.id === "M02");
const ESTADO = JSON.parse(fs.readFileSync(path.join(AQUI, "estados", M02.estado + ".json"), "utf8"));
const FRASE = M02.frase;
const CORRIDAS = Number(opcao("--corridas")) || 20;
const MODOS = (opcao("--modos") || "rajada,colada,enter").split(",");
const portaBase = Number(opcao("--porta-base")) || 5800;

/* os tempos da rajada (ms depois de a frase estar na caixa) e as colagens à volta da leitora */
const RAJADA_MS = [0, 30, 80, 150, 300, 700];
const COLADA = { microtarefas: [1, 3, 6, 10, 20, 40, 80], tarefas: [0, 0, 1, 2, 5, 10, 20, 40] };

/* o gatilho da página: escreve a frase e clica pela porta pedida. Envolve o fetch para contar, do lado da página,
   os pedidos ao Narrador que saíram (o turno que partiu); na «colada» e no «enter», o primeiro deles — o turno que
   acabou de partir — dispara os cliques colados (a janela do defeito) */
const GATILHO = (modo) => `(()=>{const ta=document.querySelector("textarea");if(!ta)return "sem campo";
window.__FR=${JSON.stringify(FRASE)};
const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;set.call(ta,${JSON.stringify(FRASE)});ta.dispatchEvent(new Event("input",{bubbles:true}));
const porta=${JSON.stringify(modo)}==="enter"?()=>{const t=document.querySelector("textarea");if(t)t.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true,cancelable:true}));}:()=>{const b=document.querySelector('button[aria-label="Agir"]');if(b)b.click();};
window.__CLIQUES=0;const clicar=()=>{window.__CLIQUES++;if(window.__DEP)console.log("[rajada] clique "+window.__CLIQUES+" caixa="+JSON.stringify((document.querySelector("textarea")||{}).value));try{porta()}catch(e){console.log("[rajada] erro "+e)}};
if(!window.__FETCH0)window.__FETCH0=window.fetch;const f0=window.__FETCH0;let armado=${JSON.stringify(modo)}!=="rajada";window.__NARR=0;
window.fetch=function(u,o){try{const b=JSON.parse((o&&o.body)||"{}");
const doNarrador=String(u).includes("/api/narrador")&&b.system!==${JSON.stringify(A_LEITORA.pedido.system)}&&b.tarefa==="narrador";
if(doNarrador)window.__NARR++;
if(window.__DEP)console.log("[rajada] fetch "+(b.tarefa||"?"));
if(armado&&doNarrador){armado=false;
clicar();
for(const n of ${JSON.stringify(COLADA.microtarefas)}){let p=Promise.resolve();for(let i=0;i<n;i++)p=p.then(()=>{});p.then(clicar);}
for(const ms of ${JSON.stringify(COLADA.tarefas)})setTimeout(clicar,ms);}}catch(e){}return f0.apply(this,arguments);};
if(${JSON.stringify(modo)}==="rajada"){for(const ms of ${JSON.stringify(RAJADA_MS)})setTimeout(clicar,ms);return "enviou";}
setTimeout(clicar,0);return "enviou"})()`;

const t0 = Date.now();
const infra = await subir({ portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000, log: (m) => console.error("[infra] " + m) });
const linhas = [];
let falhou = 0;
try {
  const pag = await abrirPagina(infra.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  for (const modo of MODOS) {
    for (let c = 1; c <= CORRIDAS; c++) {
      let r;
      try {
        await M.restaurar(pag, infra.portaVite, ESTADO);
        for (const a of M02.antes || []) { await M.digitar(pag, a); await M.esperarFim(pag); }
        const nMsg = (await M.mensagens(pag)).length;
        const nCh = infra.narrador.chamadas.length;
        if (args.includes("--depurar")) await pag.avaliar("window.__DEP=1");
        const g = await pag.avaliar(GATILHO(modo));
        if (g !== "enviou") throw new Error("não enviou: " + g);
        /* o segundo turno, quando parte, espera a vez do primeiro (a fila do envio): espera-se as duas */
        await M.dorme(1500);
        await M.esperarFim(pag, { calmo: 5 });
        await M.dorme(4000);
        await M.esperarFim(pag, { calmo: 5 });
        const ms = (await M.mensagens(pag)).slice(nMsg);
        const ch = infra.narrador.chamadas.slice(nCh);
        const frases = ms.filter((m) => m.autor === "jogador" && m.texto.trim() === FRASE).length;
        /* o maior dos dois relatos: o que o Narrador de mentira recebeu e o que a página pediu */
        const narradores = Math.max(ch.filter((x) => !x.leitora && x.tarefa === "narrador").length, Number(await pag.avaliar("window.__NARR||0")));
        const leitoras = ch.filter((x) => x.leitora).length;
        const cliques = await pag.avaliar("window.__CLIQUES||0");
        const caixa = await pag.avaliar(`(()=>{const t=document.querySelector("textarea");return t?t.value:null})()`);
        if (args.includes("--depurar")) { console.error("   [cartao] "+JSON.stringify(await M.cartao(pag)).slice(0,400)); console.error("   [msgs] "+JSON.stringify(ms).slice(0,600)); console.error("   [ch] "+JSON.stringify(ch.map(x=>x.tarefa+"/"+(x.leitora?"L":"")))); }
        if (args.includes("--depurar")) for (const l of pag.consoleLog.slice(-40)) console.error("   [console] " + l.tipo + " " + String(l.texto).slice(0, 220));
        r = { modo, corrida: c, frases, narradores, leitoras, cliques, caixaVazia: caixa === "", ok: frases === 1 && narradores === 1 && caixa === "" };
      } catch (e) { r = { modo, corrida: c, erro: String(e.message || e), ok: false }; }
      if (!r.ok) falhou++;
      linhas.push(r);
      console.error(`${r.ok ? "ok " : "XX "} ${modo.padEnd(7)} #${String(c).padStart(2)} ` + (r.erro ? r.erro : `frase×${r.frases} narrador×${r.narradores} leitora×${r.leitoras} cliques ${r.cliques} caixa ${r.caixaVazia ? "vazia" : "COM TEXTO"}`));
    }
  }
  pag.fechar();
} finally { await infra.parar(); }

console.log("\nA RAJADA — a frase parte uma vez só (M02, «" + FRASE + "»)");
for (const modo of MODOS) {
  const L = linhas.filter((x) => x.modo === modo);
  const dupla = L.filter((x) => (x.frases || 0) > 1 || (x.narradores || 0) > 1).length;
  console.log(`  ${modo.padEnd(7)} ${L.filter((x) => x.ok).length}/${L.length} certas · ${dupla} com a frase partida duas vezes · ${L.filter((x) => x.erro).length} erros`);
}
console.log(`  (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(falhou ? 1 : 0);
