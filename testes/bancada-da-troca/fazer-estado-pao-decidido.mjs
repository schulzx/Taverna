/* FAZ O ESTADO «pao-decidido» (05/12/2026, Pacote AB do lote da 21.ª — a 27.ª sessão: a ficha perde o que o sistema
   deu). A partir de estados/decisao2.json («O Pão Que Sai de Noite» com a decisão aberta), andando com os botões do
   próprio jogo — nada de campo de save escrito à mão:
     decisao2  «Levo a Hilda para casa e nunca mais a deixo sair de noite.» (a frase marca a carta «Levar…»)
               + o botão «Escolher» do painel → o passo da decisão fecha, Hilda passa a acompanhar o herói, e o
               último passo («Levar Hilda de volta a Varek») fica a um passo: chegar onde Varek está.
   É o ponto em que o turno seguinte FECHA a quest e PAGA: o caso da 27.ª (o passo que fecha num turno aberto por um
   botão), sem nenhuma frase da sessão.
   Uso: node fazer-estado-pao-decidido.mjs [--porta-base N]   Reescreve estados/pao-decidido.json. */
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
const LS = `(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return JSON.stringify(o)})()`;
const s = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), log: (m) => console.error(m) });
let gravou = false;
try {
  const pag = await abrirPagina(s.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  await M.restaurar(pag, s.portaVite, JSON.parse(fs.readFileSync(path.join(AQUI, "estados", "decisao2.json"), "utf8")));
  await M.digitar(pag, "Levo a Hilda para casa e nunca mais a deixo sair de noite.");
  await M.esperarFim(pag);
  console.log("escolher:", await M.clicarBotao(pag, "Escolher"));
  await M.esperarFim(pag);
  await M.dorme(2500); /* o autosave */
  const ls = JSON.parse(await pag.avaliar(LS));
  const sv = JSON.parse(ls.taverna_save_v1 || "{}");
  const R = (((sv.espinha || {}).quests || {}).registos || []).find((r) => r && r.id === "o_pao_que_sai_de_noite");
  const acomp = ((sv.personagem || {}).acompanham || []).map((a) => a && a.nome).filter(Boolean);
  console.log("feitas:", R && Object.keys(R.feitas || {}).join(","), "· acompanham:", acomp.join(","));
  if (R && R.feitas && R.feitas.decisao && acomp.length) {
    fs.writeFileSync(path.join(AQUI, "estados", "pao-decidido.json"), JSON.stringify({ nome: "pao-decidido", descricao: `Gareth em O Trapiche de Ferro (Rio escura), «O Pão Que Sai de Noite» com a decisão tomada (levar ${acomp.join(", ")} para longe) e ${acomp.join(", ")} a acompanhar: falta só chegar onde Varek está (O Posto Perdido) para a quest fechar e pagar`, receita: "de «decisao2»: digitar «Levo a Hilda para casa e nunca mais a deixo sair de noite.», tocar «Escolher» (fazer-estado-pao-decidido.mjs)", ls }));
    console.log("GRAVOU estados/pao-decidido.json");
    gravou = true;
  }
  pag.fechar();
} finally { await s.parar(); }
console.log(gravou ? "ok" : "a decisão não ficou tomada");
process.exit(0);
