/* FAZ UM ESTADO «EM TRÂNSITO» (08/12/2026, Pacote AL do lote da 21.ª: a porta do lugar responde em todo estado de lugar).
   A 30.ª sessão, a caminho do Andar 2 da Torre, disse «vou até o mercado e compro um pão» e nada apareceu na tela: as
   bancadas provavam a porta na cidade e no andar, e nenhuma no meio de uma viagem. Este script põe o herói NO MEIO DE UMA
   VIAGEM a partir de um save real (ou de um estado que já saiu de um), andando com os botões do próprio jogo — como
   fazer-estado-estrada.mjs, nada de campo de save escrito à mão:
     origem  «Partir para <destino>» + confirmar o cartão → a estrada; segue-se pelos botões do jogo até a jornada ter
             estrada andada, faltar estrada e não haver encontro à frente.
   Uso:
     node fazer-estado-em-transito.mjs --nome torre-subida --de-estado guardiao-vencido --destino "Andar 2 — dos Ossos"
     node fazer-estado-em-transito.mjs --nome terras-estrada --de-save <save.json> --destino "Forte do Rei"
     opções: --porta-base N · --passos 8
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
const nome = opcao("--nome");
const destino = opcao("--destino");
const passos = Number(opcao("--passos")) || 8;
if (!nome || !destino || (!opcao("--de-estado") && !opcao("--de-save"))) {
  console.error("uso: node fazer-estado-em-transito.mjs --nome N --destino D (--de-estado E | --de-save save.json)");
  process.exit(1);
}
const origem = (() => {
  if (opcao("--de-estado")) return JSON.parse(fs.readFileSync(path.join(AQUI, "estados", opcao("--de-estado") + ".json"), "utf8"));
  let sv = JSON.parse(fs.readFileSync(opcao("--de-save"), "utf8"));
  if (typeof sv === "string") sv = JSON.parse(sv);
  return { ls: { taverna_save_v1: JSON.stringify(sv) } };
})();
const BOTOES = `JSON.stringify(Array.from(document.querySelectorAll("button")).map(b=>(b.innerText||b.getAttribute("aria-label")||"").replace(/\\s+/g," ").trim()).filter(Boolean).slice(0,80))`;
const SINAL = `JSON.stringify(!!document.querySelector('[data-momento="sinal-na-estrada"]'))`;
const DIALOGO = `JSON.stringify(!!document.querySelector('section[role="dialog"][aria-label^="Na estrada"]'))`;
const SAIDAS = (opcao("--saidas") || "Voltar atrás,Contornar,Esconder,Negociar").split(",");
const ESCOLHER_SAIDA = `(()=>{const rs=Array.from(document.querySelectorAll('section[role="dialog"] [role="radio"]'));const txt=(b)=>(b.innerText||b.getAttribute('aria-label')||'').replace(/\\s+/g,' ').trim();const vivos=rs.filter(b=>b.getAttribute('aria-disabled')!=='true'&&!b.disabled);for(const w of ${JSON.stringify(SAIDAS)}){const b=vivos.find(x=>txt(x).startsWith(w));if(b){b.click();return JSON.stringify({tocou:w,todas:rs.map(txt)})}}return JSON.stringify({tocou:null,todas:rs.map(txt)})})()`;
const CLICAR_COMECA = (w) => `(()=>{const b=Array.from(document.querySelectorAll('section[role="dialog"] button')).find(x=>(x.innerText||'').replace(/\\s+/g,' ').trim().startsWith(${JSON.stringify(w)}));if(!b)return 'sem botão';b.click();return 'clicou '+b.innerText.replace(/\\s+/g,' ').trim()})()`;
const LS = `(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`;
const aJornada = (ls) => { try { return JSON.parse(ls.taverna_save_v1 || "{}").jornada || null; } catch { return null; } };

const s = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), log: (m) => console.error(m) });
let gravou = false;
try {
  const pag = await abrirPagina(s.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  await M.restaurar(pag, s.portaVite, origem);
  await M.digitar(pag, "Partir para " + destino);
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
    console.log(`passo ${k}: jornada=${j ? `${j.de}>${j.para} ${j.andadoMin}/${j.totalMin} ${j.estado}` : "-"} sinal=${temSinal} encontro=${temDialogo}`);
    if (j && Number(j.andadoMin) > 0 && Number(j.andadoMin) < Number(j.totalMin) && j.estado !== "pausada" && !temSinal && !temDialogo) {
      fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao: `No meio da viagem de ${j.de} para ${j.para}, com ${j.andadoMin} de ${j.totalMin} min andados e nenhum encontro à frente (o lugar nulo: nem cidade, nem sítio)`, receita: `de ${opcao("--de-estado") ? "«" + opcao("--de-estado") + "»" : "um save real"}: digitar «Partir para ${destino}», confirmar o cartão e seguir pelos botões do jogo até haver estrada andada e estrada por andar`, ls }));
      console.log(`GRAVOU estados/${nome}.json`);
      gravou = true;
      break;
    }
    if (temSinal) { const r = await M.rolar(pag); console.log("  rolar:", r, r === "nenhum" ? await M.clicarBotao(pag, "Agora não") : ""); await M.esperarFim(pag); continue; }
    /* o encontro que abriu: escolhe pelo próprio cartão a saída que não é luta nem volta (contornar, esconder-se,
       negociar), como o jogador; sem nenhuma tocável, este caminho não serve */
    if (temDialogo) {
      const r = JSON.parse(await pag.avaliar(ESCOLHER_SAIDA));
      console.log("  o encontro abriu:", JSON.stringify(r));
      if (!r || !r.tocou) break;
      await M.dorme(400);
      console.log("  confirma:", await pag.avaliar(CLICAR_COMECA(r.tocou)));
      await M.esperarFim(pag);
      continue;
    }
    const seguir = bs.find((b) => /^Seguir para/i.test(b));
    if (seguir) { console.log("  clica:", seguir, await M.clicarBotao(pag, seguir)); await M.esperarFim(pag); continue; }
    console.log("  botões:", bs.join(" · ").slice(0, 600));
    break;
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "a viagem não ficou num ponto bom");
process.exit(0);
