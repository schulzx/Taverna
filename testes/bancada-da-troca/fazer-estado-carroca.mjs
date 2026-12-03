/* FAZ O ESTADO «carroca» (03/12/2026, Pacote I do lote da 21.ª — a 22.ª sessão) a partir de estados/fenda.json,
   andando com os botões do próprio jogo, como fazer-estado-estrada.mjs — nada de campo de save escrito à mão:
     fenda  «viajo para <destino>» + confirmar o cartão → a estrada; segue-se pelos botões do jogo até a carroça
            do ambulante cruzar o caminho (mercado.ambulante com o trecho desta jornada) e nenhum encontro à frente.
   A carroça sai da semente do mundo, do trecho e do já andado (mercado.js#talvezAmbulante): o mesmo caminho dá
   a mesma carroça. Tenta os destinos pela ordem até um servir.
   Uso: node fazer-estado-carroca.mjs [--porta-base N] [--destinos "Pedra do Rei|Outra"] [--passos 14] [--dias "0|1|2"] */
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
const destinos = String(opcao("--destinos") || "Pedra do Rei").split("|").map((x) => x.trim()).filter(Boolean);
const passos = Number(opcao("--passos")) || 14;
/* --dias "0|1|2": os dias a mais (o comando /dia do próprio jogo) a tentar, um de cada vez, antes da viagem —
   a carroça sai da semente do dia, do trecho e do já andado */
const diasMais = String(opcao("--dias") || "0").split("|").map((x) => Math.max(0, Math.floor(Number(x) || 0)));
const lerEstado = (n) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", n + ".json"), "utf8"));
const BOTOES = `JSON.stringify(Array.from(document.querySelectorAll("button")).map(b=>(b.innerText||b.getAttribute("aria-label")||"").replace(/\\s+/g," ").trim()).filter(Boolean).slice(0,80))`;
const SINAL = `JSON.stringify(!!document.querySelector('[data-momento="sinal-na-estrada"]'))`;
const DIALOGO = `JSON.stringify(!!document.querySelector('section[role="dialog"][aria-label^="Na estrada"]'))`;
const LS = `(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`;
const oSave = (ls) => { try { return JSON.parse(ls.taverna_save_v1 || "{}"); } catch { return {}; } };

const s = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), log: (m) => console.error(m) });
let gravou = false;
try {
  const pag = await abrirPagina(s.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  for (const diaMais of diasMais) for (const destino of destinos) {
    if (gravou) break;
    await M.restaurar(pag, s.portaVite, lerEstado("fenda"));
    if (diaMais) { await M.digitar(pag, "/dia +" + diaMais); await M.esperarFim(pag); }
    await M.digitar(pag, "viajo para " + destino);
    await M.esperarFim(pag);
    const pr = await M.abrirProposta(pag);
    console.log(`[${destino}] proposta:`, pr && pr.texto.slice(0, 120));
    console.log("confirmar:", await M.confirmarProposta(pag));
    await M.esperarFim(pag);
    for (let k = 0; k < passos && !gravou; k++) {
      await M.dorme(2500); /* o autosave */
      const ls = JSON.parse(await pag.avaliar(LS));
      const sv = oSave(ls);
      const j = sv.jornada || null;
      const amb = sv.mercado && sv.mercado.ambulante;
      const naCarroca = !!(j && amb && amb.trecho === `${j.de}>${j.para}`);
      const temSinal = JSON.parse(await pag.avaliar(SINAL));
      const temDialogo = JSON.parse(await pag.avaliar(DIALOGO));
      const bs = JSON.parse(await pag.avaliar(BOTOES));
      console.log(`passo ${k}: jornada=${j ? `${j.de}>${j.para} ${j.andadoMin}/${j.totalMin}` : "-"} carroça=${naCarroca ? amb.nome : "-"} sinal=${temSinal} encontro=${temDialogo}`);
      if (naCarroca && !temSinal && !temDialogo) {
        const itens = (amb.estoque || []).map((x) => `${x.nome} ◉ ${x.preco}`).join(", ");
        fs.writeFileSync(path.join(AQUI, "estados", "carroca.json"), JSON.stringify({ nome: "carroca", descricao: `Na estrada de ${j.de} para ${j.para}, com a carroça de ${amb.nome} à vista (${itens})`, receita: `de «fenda»: ${diaMais ? "«/dia +" + diaMais + "», " : ""}digitar «viajo para ${destino}», confirmar o cartão e seguir pelos botões do jogo até a carroça cruzar o caminho`, ls }));
        console.log("GRAVOU estados/carroca.json —", amb.nome, "·", itens);
        gravou = true;
        break;
      }
      if (!j) { console.log("  chegou sem carroça"); break; }
      if (temSinal) { const r = await M.rolar(pag); console.log("  rolar:", r, r === "nenhum" ? await M.clicarBotao(pag, "Agora não") : ""); await M.esperarFim(pag); continue; }
      if (temDialogo) { console.log("  o encontro abriu: este caminho não serve"); break; }
      const seguir = bs.find((b) => /^Seguir para/i.test(b));
      if (seguir) { console.log("  clica:", seguir, await M.clicarBotao(pag, seguir)); await M.esperarFim(pag); continue; }
      console.log("  botões:", bs.join(" · ").slice(0, 600));
      break;
    }
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "a carroça não cruzou nenhum destes caminhos");
process.exit(0);
