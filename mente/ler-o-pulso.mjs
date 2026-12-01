/* LER O PULSO (P0-3 · 29/11/2026) — o funil do beta, em porcentagem.

   Chama GET /api/pulso com a chave de leitura e imprime o funil dos
   primeiros dez minutos e os alvos de mente/lancamento/plano-de-lancamento.md
   §L1. Não há .env local: a URL e a chave vêm por argumento ou ambiente.

     node mente/ler-o-pulso.mjs --url https://<o-jogo>.vercel.app --chave <PULSO_CHAVE> [--dias 14] [--prova]
     PULSO_URL=… PULSO_CHAVE=… node mente/ler-o-pulso.mjs

   --prova lê o balde da máquina de quem desenvolve em vez do jogo. */
import { PULSO, EVENTOS_DO_PULSO, funilDoPulso } from "../src/pulso.js";

const arg = (nome) => { const i = process.argv.indexOf(`--${nome}`); return i > 0 ? process.argv[i + 1] : undefined; };
const url = String(arg("url") || process.env.PULSO_URL || "").replace(/\/+$/, "");
const chave = String(arg("chave") || process.env.PULSO_CHAVE || "");
const dias = Number(arg("dias") || PULSO.diasDaLeitura.padrao);
const balde = process.argv.includes("--prova") ? PULSO.baldes.prova : PULSO.baldes.jogo;

if (!url || !chave) {
  console.error("Falta a URL ou a chave: --url https://… --chave … (ou PULSO_URL / PULSO_CHAVE)");
  process.exit(2);
}

const r = await fetch(`${url}${PULSO.rota}?dias=${encodeURIComponent(dias)}`, { headers: { authorization: `Bearer ${chave}` } });
if (!r.ok) {
  console.error(`A leitura respondeu ${r.status}${r.status === 404 ? " (sem PULSO_CHAVE no deploy, ou a chave não é essa)" : ""}.`);
  process.exit(1);
}
const { dias: lista = [] } = await r.json();
const f = funilDoPulso(lista, balde);
const pct = (x) => (x == null ? "  —  " : `${(x * 100).toFixed(1).padStart(5)} %`);

console.log(`\nO PULSO · ${lista.length} dias (${lista.length ? `${lista[lista.length - 1].dia} a ${lista[0].dia}` : "nenhum"}) · balde «${balde}»\n`);
console.log("O funil (sobre quem abriu a página):");
for (const linha of f.funil) console.log(`  ${pct(linha.fracao)}  ${String(linha.n).padStart(6)}  ${EVENTOS_DO_PULSO[linha.id].diz}`);

console.log("\nOs alvos do beta (§L1):");
for (const a of f.alvos) {
  const marca = a.bateu == null ? "  " : a.bateu ? "ok" : "XX";
  console.log(`  ${marca}  ${pct(a.fracao)}  ${a.diz}${a.alvo != null ? `  (alvo ≥ ${Math.round(a.alvo * 100)} %)` : ""}`);
}

const visitas = (f.soma.primeira_visita || 0) + (f.soma.voltou || 0);
console.log(`\nVisitas: ${f.soma.abriu || 0} aberturas · ${f.soma.primeira_visita || 0} primeiras · ${f.soma.voltou || 0} voltas (${visitas} com data)`);

const erros = {};
for (const d of lista) for (const [k, v] of Object.entries((d.erros && d.erros[balde]) || {})) erros[k] = (erros[k] || 0) + v;
const top = Object.entries(erros).sort((a, b) => b[1] - a[1]).slice(0, 15);
console.log(`\nErros (${f.soma.erro || 0} no período${top.length ? ", os mais frequentes" : ""}):`);
for (const [k, v] of top) console.log(`  ${String(v).padStart(5)}  ${k}`);
console.log("");
