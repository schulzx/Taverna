/* A API LOCAL DA BANCADA DA SALA (SA1 · 17/12/2026)

   O destino do proxy do Vite (`TAVERNA_API`). Duas portas numa só:
     · `/api/sala`  → a rota DE VERDADE (`api/sala.js`, com o portão dela),
       rodando aqui em Node contra o Redis de mentira (`redis.mjs`). É assim que
       a bancada pega defeito da rota, e não só do cliente.
     · o resto de `/api` → o Narrador de mentira da bancada da troca
       (`../bancada-da-troca/infra.mjs`), repassado como veio.
   Nenhuma chamada sai de 127.0.0.1: as credenciais do Redis são as do de
   mentira, postas no ambiente ANTES de a rota ser importada. */
import http from "node:http";
import { subirNarradorDeMentira } from "../bancada-da-troca/infra.mjs";
import { subirRedisDeMentira } from "./redis.mjs";

/* o objeto `res` que a Vercel entrega às funções: status(n).json(obj) */
function respostaDaVercel(res) {
  const r = {
    status(n) { res.statusCode = n; return r; },
    json(o) { res.setHeader("content-type", "application/json"); const s = JSON.stringify(o); r.bytes = s.length; res.end(s); return r; },
    setHeader(k, v) { res.setHeader(k, v); return r; },
    end(s) { res.end(s); return r; },
    bytes: 0,
  };
  return r;
}

export async function subirApiLocal({ porta = 5601, portaNarrador = 5602, portaRedis = 5603, log = () => {} } = {}) {
  const redis = await subirRedisDeMentira(portaRedis);
  process.env.KV_REST_API_URL = redis.url;
  process.env.KV_REST_API_TOKEN = redis.token;
  delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.VERCEL_URL; delete process.env.ORIGENS_EXTRA;
  const { default: rotaDaSala } = await import("../../api/sala.js");
  const narrador = await subirNarradorDeMentira(portaNarrador);
  /* cada ida à rota: quando, a ação, o status, os bytes que entraram e saíram */
  const idas = [];
  const servidor = http.createServer((req, res) => {
    let corpo = "";
    req.on("data", (d) => (corpo += d));
    req.on("end", async () => {
      if (/^\/api\/sala\b/.test(req.url || "")) {
        let body = null; try { body = JSON.parse(corpo || "null"); } catch { body = null; }
        const out = respostaDaVercel(res);
        const ida = { t: Date.now(), acao: (body && body.acao) || "?", tipo: (body && body.recado && body.recado.tipo) || "", entrada: corpo.length, status: 0, saida: 0, comandos: redis.conta.comandos };
        try { await rotaDaSala({ method: req.method, headers: req.headers, body, url: req.url }, out); }
        catch (e) { res.statusCode = 500; res.end(JSON.stringify({ erro: String(e && e.message) })); }
        ida.status = res.statusCode; ida.saida = out.bytes; ida.comandos = redis.conta.comandos - ida.comandos;
        idas.push(ida);
        return;
      }
      /* o resto vai ao Narrador de mentira, como veio */
      try {
        const r = await fetch("http://127.0.0.1:" + portaNarrador + req.url, { method: req.method, headers: { "content-type": req.headers["content-type"] || "application/json" }, body: req.method === "GET" || req.method === "HEAD" ? undefined : corpo });
        res.statusCode = r.status;
        res.setHeader("content-type", r.headers.get("content-type") || "application/json");
        res.end(await r.text());
      } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ erro: "narrador de mentira fora: " + String(e && e.message) })); }
    });
  });
  await new Promise((ok, falha) => { servidor.once("error", falha); servidor.listen(porta, "127.0.0.1", ok); });
  log("api local no ar (porta " + porta + "; sala de verdade contra o Redis de mentira em " + portaRedis + ")");
  return {
    url: "http://127.0.0.1:" + porta, redis, narrador, idas,
    parar: async () => { await new Promise((r) => servidor.close(r)); await narrador.parar().catch(() => {}); await redis.parar().catch(() => {}); },
  };
}
