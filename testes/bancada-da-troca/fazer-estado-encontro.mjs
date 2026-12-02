/* FAZ O ESTADO «encontro» (01/12/2026, Lote P da 19.ª sessão) a partir de estados/fenda.json,
   andando com os botões do próprio jogo — como fazer-estados.mjs, nada de campo de save escrito à mão:
     fenda  «viajo para <destino>» + confirmar o cartão → a estrada; segue-se a viagem pelos botões do
            jogo até o cartão do encontro abrir na fase da escolha (o sinal lê-se com «Agora não»).
   Uso: node fazer-estado-encontro.mjs [--porta-base N] [--destino "Pedra do Rei"] [--passos 12]
   Sai sem gravar se o encontro não vier (a semente da bancada é fixa: o mesmo caminho dá o mesmo resultado). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { subir } from "./infra.mjs";
import { abrirPagina } from "./cdp.mjs";
import * as M from "./motorista.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const portaBase = Number(opcao("--porta-base")) || 0;
const destino = opcao("--destino") || "Pedra do Rei";
const passos = Number(opcao("--passos")) || 12;
const lerEstado = (n) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", n + ".json"), "utf8"));
const BOTOES = `JSON.stringify(Array.from(document.querySelectorAll("button")).map(b=>(b.innerText||b.getAttribute("aria-label")||"").replace(/\\s+/g," ").trim()).filter(Boolean).slice(0,80))`;
const SINAL = `JSON.stringify(!!document.querySelector('[data-momento="sinal-na-estrada"]'))`;

const s = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), log: (m) => console.error(m) });
let gravou = false;
try {
  const pag = await abrirPagina(s.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  await M.restaurar(pag, s.portaVite, lerEstado("fenda"));
  await M.digitar(pag, "viajo para " + destino);
  await M.esperarFim(pag);
  const pr = await M.abrirProposta(pag);
  console.log("proposta:", pr && pr.texto.slice(0, 160));
  console.log("confirmar:", await M.confirmarProposta(pag));
  await M.esperarFim(pag);
  for (let k = 0; k < passos && !gravou; k++) {
    const cartoes = (await M.cartao(pag)) || [];
    const temSinal = JSON.parse(await pag.avaliar(SINAL));
    /* o cartão do encontro é um diálogo «Na estrada: …» com as escolhas (painel-encontro.jsx) */
    const dialogo = JSON.parse(await pag.avaliar(`JSON.stringify((()=>{const d=document.querySelector('section[role="dialog"][aria-label^="Na estrada"]');return d?String(d.innerText).replace(/\\s+/g," ").trim():null})())`));
    const escolha = dialogo && /Lutar/.test(dialogo) ? { texto: dialogo } : null;
    console.log(`passo ${k}: sinal=${temSinal} cartões=${cartoes.map((c) => c.momento + ":" + c.texto.slice(0, 60)).join(" | ")}`);
    if (escolha) {
      await M.dorme(2500); /* o autosave */
      const ls = JSON.parse(await pag.avaliar(`(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`));
      fs.writeFileSync(path.join(AQUI, "estados", "encontro.json"), JSON.stringify({ nome: "encontro", descricao: `Na estrada de Rio do Martelo para ${destino}, com o cartão do encontro aberto na fase da escolha: ${escolha.texto.slice(0, 160)}`, receita: `de «fenda»: digitar «viajo para ${destino}», confirmar o cartão e seguir a viagem pelos botões do jogo até o encontro`, ls }));
      console.log("GRAVOU estados/encontro.json");
      gravou = true;
      break;
    }
    /* o sinal: rola-se a Percepção como o jogador rola (o d20 da bancada tem semente) — passou, o herói vê
       primeiro e a criatura «ainda não te viu»; sem o botão, «Agora não» (a passiva) */
    if (temSinal || cartoes.some((c) => c.momento === "rolagem" && /sinais da estrada/i.test(c.texto))) {
      const r = await M.rolar(pag);
      console.log("  rolar:", r, r === "nenhum" ? await M.clicarBotao(pag, "Agora não") : "");
      await M.esperarFim(pag); continue;
    }
    const bs = JSON.parse(await pag.avaliar(BOTOES));
    const seguir = bs.find((b) => /^(Seguir|Continuar a viagem|Seguir viagem|Avançar|Andar)/i.test(b));
    if (seguir) { console.log("  clica:", seguir, await M.clicarBotao(pag, seguir)); await M.esperarFim(pag); continue; }
    console.log("  botões:", bs.join(" · ").slice(0, 600));
    await M.digitar(pag, "sigo viagem");
    await M.esperarFim(pag);
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "o encontro não veio");
process.exit(0);
