/* Função de servidor (Vercel) — O PULSO (P0-3 · 29/11/2026).

   POST /api/pulso recebe UM evento da tabela fechada de src/pulso.js e
   soma 1 no contador do dia, no Redis que a sala e o portão já usam. Não
   guarda endereço, não guarda nada que identifique quem mandou: o pedido
   vira +1 num hash `pulso:AAAA-MM-DD:<balde>` e é esquecido.

   POR QUE NÃO `deixarEntrar`. As outras rotas passam pelo portão inteiro
   (a origem e o teto diário por endereço). Esta passa só pela ORIGEM
   (`origemAceita`): o teto conta chamadas de IA, e um evento de contagem
   gastaria a cota do jogador sem ter gasto IA nenhuma — e contaria o
   endereço dele, que é justamente o que esta rota não deve olhar. O que
   barra o abuso aqui é o próprio formato: um evento é um id de tabela, o
   corpo tem teto de tamanho, e o hash do dia tem um campo por id.

   GET /api/pulso?dias=N devolve as contagens dos últimos N dias, SÓ com
   `authorization: Bearer <PULSO_CHAVE>`. Sem a variável de ambiente, a
   leitura não existe (404) — nem diz que existe.

   Sem Redis: o POST responde ok e não faz nada; o jogo nunca espera por
   esta rota.

   O QUE A PESSOA LIGA NA VERCEL:
   - KV_REST_API_URL / KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL /
     UPSTASH_REDIS_REST_TOKEN): as mesmas do portão e da sala.
   - PULSO_CHAVE: um segredo longo, só para ler (mente/ler-o-pulso.mjs). */
import { timingSafeEqual } from "node:crypto";
import { origemAceita } from "./_portao.js";
import { PULSO, eventoValido, lerOCorpo, baldeDaOrigem, comandosDoEvento, comandosDoErro, chaveDoDia, chaveDosErros, diasDaLeitura, hashDoRedis } from "../src/pulso.js";

const credenciais = () => ({
  url: String(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/+$/, ""),
  token: String(process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ""),
});

async function pipeline(cmds) {
  const { url, token } = credenciais();
  const r = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`upstash ${r.status}`);
  const dados = await r.json();
  return (Array.isArray(dados) ? dados : []).map((x) => (x && x.result !== undefined ? x.result : null));
}

const chaveCerta = (dada, certa) => {
  const a = Buffer.from(String(dada || ""));
  const b = Buffer.from(String(certa || ""));
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
};

async function ler(req, res) {
  const certa = process.env.PULSO_CHAVE;
  if (!certa) { res.status(404).json({ erro: "não encontrado" }); return; }
  const h = req.headers || {};
  const dada = String(h.authorization || "").replace(/^Bearer\s+/i, "");
  if (!chaveCerta(dada, certa)) { res.status(404).json({ erro: "não encontrado" }); return; }
  const { url, token } = credenciais();
  if (!url || !token) { res.status(503).json({ erro: "sem Redis configurado" }); return; }
  const q = (req.query && req.query.dias) || new URL(String(req.url || "/"), "http://x").searchParams.get("dias");
  const dias = diasDaLeitura(q, Date.now());
  const baldes = Object.values(PULSO.baldes);
  const cmds = [];
  for (const dia of dias) for (const b of baldes) cmds.push(["HGETALL", chaveDoDia(dia, b)], ["HGETALL", chaveDosErros(dia, b)]);
  try {
    const r = await pipeline(cmds);
    let i = 0;
    const out = dias.map((dia) => {
      const linha = { dia, erros: {} };
      for (const b of baldes) { linha[b] = hashDoRedis(r[i++]); linha.erros[b] = hashDoRedis(r[i++]); }
      return linha;
    });
    res.setHeader && res.setHeader("cache-control", "no-store");
    res.status(200).json({ dias: out });
  } catch {
    res.status(502).json({ erro: "o Redis não respondeu" });
  }
}

export default async function handler(req, res) {
  if (req.method === "GET") return ler(req, res);
  if (req.method !== "POST") { res.status(405).json({ erro: "Use POST" }); return; }
  const o = origemAceita(req);
  if (!o.ok) { res.status(403).json({ erro: "Este endereço só responde ao jogo.", motivo: o.motivo }); return; }
  const v = eventoValido(lerOCorpo(req.body));
  if (!v.ok) { res.status(400).json({ erro: "evento recusado", motivo: v.motivo }); return; }
  const { url, token } = credenciais();
  if (!url || !token) { res.status(200).json({ ok: true, medido: false }); return; }
  const dia = new Date().toISOString().slice(0, 10);
  const balde = baldeDaOrigem((req.headers || {}).origin);
  try {
    const r = await pipeline(comandosDoEvento(v.evento, dia, balde));
    if (v.evento.e === "erro") {
      const n = r.length;
      await pipeline(comandosDoErro(v.evento, dia, balde, { distintos: Number(r[n - 2]) || 0, existe: Number(r[n - 1]) === 1 }));
    }
    res.status(200).json({ ok: true, medido: true });
  } catch {
    /* Redis fora do ar: o evento se perde, e ninguém é incomodado por isso */
    res.status(200).json({ ok: true, medido: false });
  }
}
