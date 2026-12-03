/* FAZ O ESTADO «estrada» (02/12/2026, a porta do lugar) a partir de estados/fenda.json, andando com os
   botões do próprio jogo — como fazer-estado-encontro.mjs, nada de campo de save escrito à mão:
     fenda  «viajo para <destino>» + confirmar o cartão → a estrada; segue-se pelos botões do jogo até a
            jornada ter estrada andada e nenhum encontro à frente (é aí que a meia-volta tem preço).
   Uso: node fazer-estado-estrada.mjs [--porta-base N] [--destino "Pedra do Rei"] [--passos 8]
   Sai sem gravar se não houver um ponto assim (a semente da bancada é fixa: o mesmo caminho dá o mesmo). */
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
const passos = Number(opcao("--passos")) || 8;
const lerEstado = (n) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", n + ".json"), "utf8"));
const BOTOES = `JSON.stringify(Array.from(document.querySelectorAll("button")).map(b=>(b.innerText||b.getAttribute("aria-label")||"").replace(/\\s+/g," ").trim()).filter(Boolean).slice(0,80))`;
const SINAL = `JSON.stringify(!!document.querySelector('[data-momento="sinal-na-estrada"]'))`;
const DIALOGO = `JSON.stringify(!!document.querySelector('section[role="dialog"][aria-label^="Na estrada"]'))`;
const LS = `(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`;
const aJornada = (ls) => { try { return JSON.parse(ls.taverna_save_v1 || "{}").jornada || null; } catch { return null; } };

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
    await M.dorme(2500); /* o autosave */
    const ls = JSON.parse(await pag.avaliar(LS));
    const j = aJornada(ls);
    const temSinal = JSON.parse(await pag.avaliar(SINAL));
    const temDialogo = JSON.parse(await pag.avaliar(DIALOGO));
    const bs = JSON.parse(await pag.avaliar(BOTOES));
    console.log(`passo ${k}: jornada=${j ? `${j.de}>${j.para} ${j.andadoMin}/${j.totalMin}` : "-"} sinal=${temSinal} encontro=${temDialogo} voltar=${bs.some((b) => /^Voltar para/.test(b))}`);
    if (j && Number(j.andadoMin) > 0 && Number(j.andadoMin) < Number(j.totalMin) && !temSinal && !temDialogo) {
      fs.writeFileSync(path.join(AQUI, "estados", "estrada.json"), JSON.stringify({ nome: "estrada", descricao: `Na estrada de ${j.de} para ${j.para}, com ${j.andadoMin} de ${j.totalMin} min andados e nenhum encontro à frente`, receita: `de «fenda»: digitar «viajo para ${destino}», confirmar o cartão e seguir pelos botões do jogo até haver estrada andada`, ls }));
      console.log("GRAVOU estados/estrada.json");
      gravou = true;
      break;
    }
    if (temSinal) { const r = await M.rolar(pag); console.log("  rolar:", r, r === "nenhum" ? await M.clicarBotao(pag, "Agora não") : ""); await M.esperarFim(pag); continue; }
    if (temDialogo) { console.log("  o encontro abriu: este caminho não serve"); break; }
    const seguir = bs.find((b) => /^Seguir para/i.test(b));
    if (seguir) { console.log("  clica:", seguir, await M.clicarBotao(pag, seguir)); await M.esperarFim(pag); continue; }
    console.log("  botões:", bs.join(" · ").slice(0, 600));
    break;
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "a estrada não ficou num ponto bom");
process.exit(0);
