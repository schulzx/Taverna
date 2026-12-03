/* FAZ O ESTADO «quest» (03/12/2026, Pacote H do lote da 21.ª: o balanço conhece a quest).
   A 22.ª sessão achou três defeitos que nenhuma frase da bancada mostrava, porque todo estado de partida
   era a mesma campanha antiga, com o primeiro passo da quest já dado: o balanço que nega a gente da quest
   ativa, a premissa que não chega ao Narrador e o passo «Ouvir X» que fecha sem ninguém ouvir. Este estado
   é uma campanha NOVA, nascida pelos botões do próprio jogo — «Sentar à mesa» e «Começar» na ficha
   sorteada (o d20 e o sorteio têm a semente da bancada: o mesmo caminho dá o mesmo mundo) —, com a quest
   da biblioteca no primeiro passo. Nada de campo de save escrito à mão.

   Uso: node fazer-estado-quest.mjs [--porta-base N]   (reescreve estados/quest.json) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { subir } from "./infra.mjs";
import { abrirPagina } from "./cdp.mjs";
import * as M from "./motorista.mjs";
import { CAMPO_PRONTO } from "./pagina.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const portaBase = Number(opcao("--porta-base")) || 0;
const LS = `(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`;
const TEM_BOTAO = (t) => `JSON.stringify(Array.from(document.querySelectorAll("button")).some(b=>b.innerText.trim().replace(/\\s+/g," ").toLowerCase().startsWith(${JSON.stringify(t.toLowerCase())})))`;

const s = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), log: (m) => console.error(m) });
let gravou = false;
try {
  const pag = await abrirPagina(s.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  await pag.navegar(`http://127.0.0.1:${s.portaVite}/package.json`);
  await pag.avaliar(`(()=>{localStorage.clear();sessionStorage.clear();return 1})()`);
  await pag.navegar(`http://127.0.0.1:${s.portaVite}/`);
  for (const passo of ["Sentar à mesa", "Começar"]) {
    let ok = false;
    for (let t = 0; t < 60 && !ok; t++) { ok = JSON.parse(await pag.avaliar(TEM_BOTAO(passo))); if (!ok) await M.dorme(500); }
    console.log(passo, ok ? await M.clicarBotao(pag, passo) : "não apareceu");
    await M.dorme(1200);
  }
  for (let t = 0; t < 120; t++) { if ((await pag.avaliar(CAMPO_PRONTO)) === "campo") break; await M.dorme(500); }
  await M.esperarFim(pag, { limite: 40000 });
  await M.dorme(2500); /* o autosave */
  const ls = JSON.parse(await pag.avaliar(LS));
  const sv = JSON.parse(ls.taverna_save_v1 || "{}");
  const regs = (((sv.espinha || {}).quests || {}).registos) || [];
  const q = regs.find((r) => r && r.estado === "aberta" && !Object.keys(r.feitas || {}).length) || null;
  console.log("herói:", (sv.personagem || {}).nome, "· cidade:", sv.cidadeAtual, "· lugar:", (sv.lugar || {}).nome || "-");
  for (const r of regs) console.log("quest:", r.id, r.estado, "feitas:", Object.keys(r.feitas || {}).join(",") || "-", "papéis:", Object.entries(r.papeis || {}).map(([k, v]) => `${k}=${(v && v.nome) || "?"}${v && v.local ? " @" + v.local : ""}`).join(" · "));
  if (q) {
    fs.writeFileSync(path.join(AQUI, "estados", "quest.json"), JSON.stringify({ nome: "quest", descricao: `Campanha nova, no primeiro turno: ${(sv.personagem || {}).nome} em ${sv.cidadeAtual}, com a quest «${q.id}» no primeiro passo (${Object.entries(q.papeis || {}).filter(([, v]) => v && v.tipo === "pessoa").map(([k, v]) => `${k}: ${v.nome}`).join("; ")})`, receita: "do zero: «Sentar à mesa» e «Começar» na ficha sorteada (a semente da bancada)", ls }));
    console.log("GRAVOU estados/quest.json");
    gravou = true;
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "nenhuma quest no primeiro passo: estado não gravado");
process.exit(0);
