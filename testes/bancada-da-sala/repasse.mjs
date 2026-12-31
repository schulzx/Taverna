/* O REPASSE DA SESSÃO A DOIS (SA-J · 30/12/2026)

   Fica entre o Vite e a API local, só no modo de sessão (`sessao.mjs`); a bancada
   (`bancada.mjs`) continua a falar direto com `api.mjs`, que não mudou.
     · `/api/sala`  → sempre a API local (`api.mjs`): a rota de verdade contra o
       Redis de mentira. Nunca sai de 127.0.0.1, haja ou não `--narrador`.
     · o resto de `/api` → `narrador` (a URL de `--narrador`) ou, sem ela, a mesma
       API local, que o entrega ao Narrador de mentira.
   E guarda cada ida ao `/api/narrador`: o pedido como foi, o status, o tempo e a
   resposta. Os cabeçalhos passam como vieram (o portão de produção lê `Origin`). */
import http from "node:http";

const NAO_PASSAM = new Set(["host", "connection", "content-length", "accept-encoding", "transfer-encoding"]);
const NAO_VOLTAM = new Set(["content-encoding", "content-length", "transfer-encoding", "connection"]);

/* o texto que o Narrador recebe: o system e as mensagens, por extenso e na ordem */
export function oPedidoPorExtenso(corpo) {
  let j; try { j = JSON.parse(corpo || "{}") || {}; } catch { return { tarefa: "?", texto: String(corpo || "") }; }
  const texto = (c) => (typeof c === "string" ? c : JSON.stringify(c == null ? "" : c, null, 1));
  const partes = [];
  if (j.system) partes.push("===== system =====\n" + texto(j.system));
  for (const m of Array.isArray(j.messages) ? j.messages : []) partes.push(`===== ${(m && m.role) || "?"} =====\n` + texto(m && m.content));
  return { tarefa: j.tarefa || "narrador", texto: partes.join("\n\n"), caracteres: [j.system, ...(Array.isArray(j.messages) ? j.messages : []).map((m) => m && m.content)].reduce((s, c) => s + (c ? texto(c).length : 0), 0) };
}

export async function subirRepasse({ porta, api, narrador = null, aoPedir = () => {}, aoResponder = () => {}, log = () => {} }) {
  const doNarrador = String(narrador || api).replace(/\/+$/, "").replace(/\/api$/, "");
  const chamadas = []; /* { n, t, tarefa, caracteres, status, ms, resposta, erro } */
  const outras = {}; /* «MÉTODO /api/voz» → vezes */
  const servidor = http.createServer((req, res) => {
    const pedacos = [];
    req.on("data", (d) => pedacos.push(d));
    req.on("end", async () => {
      const corpo = Buffer.concat(pedacos);
      const rota = String(req.url || "").split("?")[0];
      const daSala = /^\/api\/sala(\/|$)/.test(rota);
      let c = null;
      if (rota === "/api/narrador" && req.method === "POST") {
        const p = oPedidoPorExtenso(corpo.toString("utf8"));
        c = { n: chamadas.length + 1, t: Date.now(), tarefa: p.tarefa, caracteres: p.caracteres || p.texto.length, status: 0, ms: null, resposta: "" };
        chamadas.push(c);
        aoPedir(c, p.texto);
      } else if (!daSala) outras[req.method + " " + rota] = (outras[req.method + " " + rota] || 0) + 1;
      try {
        const cabecalhos = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !NAO_PASSAM.has(k)));
        const r = await fetch((daSala ? api : doNarrador) + req.url, { method: req.method, headers: cabecalhos, body: /^(GET|HEAD)$/.test(req.method) ? undefined : corpo });
        const volta = Buffer.from(await r.arrayBuffer());
        res.statusCode = r.status;
        r.headers.forEach((v, k) => { if (!NAO_VOLTAM.has(k)) res.setHeader(k, v); });
        res.end(volta);
        if (c) { c.status = r.status; c.resposta = volta.toString("utf8"); }
      } catch (e) {
        res.statusCode = 502; res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ erro: "o repasse não alcançou o destino: " + String((e && e.message) || e) }));
        if (c) { c.status = 502; c.erro = String((e && e.cause && e.cause.message) || (e && e.message) || e); }
      }
      if (c) { c.ms = Date.now() - c.t; aoResponder(c); }
    });
  });
  await new Promise((ok, falha) => { servidor.once("error", falha); servidor.listen(porta, "127.0.0.1", ok); });
  log(`repasse no ar (porta ${porta}; /api/sala → ${api}; o resto de /api → ${doNarrador})`);
  return { url: "http://127.0.0.1:" + porta, chamadas, outras, destino: doNarrador, parar: () => new Promise((r) => { servidor.close(r); servidor.closeAllConnections?.(); }) };
}
