/* FAZ O ESTADO «escolta» (03/12/2026, Pacote L do lote da 21.ª — a 23.ª sessão: quem acompanha anda junto)
   a partir de estados/monte.json (o save real do fim da 23.ª, campanha B: a Hilda a acompanhar), andando com
   os botões do próprio jogo, como fazer-estado-estrada.mjs — nada de campo de save escrito à mão:
     monte  «viajo para <destino>» + confirmar o cartão → a estrada, com a Hilda na ficha; segue-se pelos
            botões do jogo até a jornada ter estrada andada e nenhum encontro à frente.
   Uso: node fazer-estado-escolta.mjs [--porta-base N] [--destinos "Forte clara|Casa clara"] [--passos 8]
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
const destinos = String(opcao("--destinos") || "Forte clara|Casa clara").split("|").map((x) => x.trim()).filter(Boolean);
const passos = Number(opcao("--passos")) || 8;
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
  for (const destino of destinos) {
    if (gravou) break;
    await M.restaurar(pag, s.portaVite, lerEstado("monte"));
    await M.digitar(pag, "viajo para " + destino);
    await M.esperarFim(pag);
    const pr = await M.abrirProposta(pag);
    console.log(destino, "· proposta:", pr && pr.texto.slice(0, 160));
    console.log("confirmar:", await M.confirmarProposta(pag));
    await M.esperarFim(pag);
    for (let k = 0; k < passos && !gravou; k++) {
      await M.dorme(2500); /* o autosave */
      const ls = JSON.parse(await pag.avaliar(LS));
      const sv = oSave(ls);
      const j = sv.jornada || null;
      const acomp = ((sv.personagem || {}).acompanham || []).map((a) => a && a.nome).filter(Boolean);
      const temSinal = JSON.parse(await pag.avaliar(SINAL));
      const temDialogo = JSON.parse(await pag.avaliar(DIALOGO));
      const bs = JSON.parse(await pag.avaliar(BOTOES));
      console.log(`passo ${k}: jornada=${j ? `${j.de}>${j.para} ${j.andadoMin}/${j.totalMin}` : "-"} acompanham=${acomp.join(",") || "-"} sinal=${temSinal} encontro=${temDialogo}`);
      if (j && Number(j.andadoMin) > 0 && Number(j.andadoMin) < Number(j.totalMin) && !temSinal && !temDialogo && acomp.length) {
        fs.writeFileSync(path.join(AQUI, "estados", "escolta.json"), JSON.stringify({ nome: "escolta", descricao: `Na estrada de ${j.de} para ${j.para}, com ${j.andadoMin} de ${j.totalMin} min andados, nenhum encontro à frente, e ${acomp.join(", ")} a acompanhar`, receita: `de «monte»: digitar «viajo para ${destino}», confirmar o cartão e seguir pelos botões do jogo até haver estrada andada`, ls }));
        console.log("GRAVOU estados/escolta.json");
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
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "a estrada não ficou num ponto bom");
process.exit(0);
