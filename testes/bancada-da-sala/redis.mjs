/* O REDIS DE MENTIRA DA BANCADA DA SALA (SA1 · 17/12/2026)

   Um servidor HTTP que fala o pouco do REST do Upstash que `api/sala.js` e
   `api/_portao.js` usam: um comando em `POST /` (corpo `["CMD", ...args]`) e
   vários em `POST /pipeline` (corpo `[[...], [...]]`). A resposta tem a forma
   do Upstash: `{ result }` para um, `[{ result }, ...]` para o pipeline.

   Guarda tudo em memória, e conta: cada IDA (requisição HTTP) e cada COMANDO,
   por tipo e pelo prefixo da chave — é a conta do Upstash, que cobra por
   comando, e é ela que diz quanto custa uma hora de sala. Nenhuma chamada sai
   de 127.0.0.1. */
import http from "node:http";

export const COMANDOS_DO_REDIS_DE_MENTIRA = Object.freeze(["RPUSH", "LRANGE", "LTRIM", "LLEN", "SET", "GET", "DEL", "EXPIRE", "INCR", "DECR", "EXISTS"]);

export function oRedisEmMemoria() {
  const kv = new Map(); /* chave → string | string[] */
  const conta = { idas: 0, comandos: 0, porComando: {}, porPrefixo: {}, bytesEntrada: 0, bytesSaida: 0 };
  const lista = (k) => { const v = kv.get(k); return Array.isArray(v) ? v : []; };
  const faixa = (n, i) => (i < 0 ? Math.max(0, n + i) : Math.min(n, i));
  const rodar = (c) => {
    const [cmd0, k, ...a] = Array.isArray(c) ? c : [];
    const cmd = String(cmd0 || "").toUpperCase();
    conta.comandos++;
    conta.porComando[cmd] = (conta.porComando[cmd] || 0) + 1;
    const pref = String(k || "").replace(/:[A-Z0-9]{4,12}:/, ":*:").replace(/^uso-sala:[0-9-]+:.*/, "uso-sala:*").replace(/^uso:[0-9-]+:.*/, "uso:*").replace(/^uso-do-dia:.*/, "uso-do-dia:*");
    conta.porPrefixo[pref] = (conta.porPrefixo[pref] || 0) + 1;
    switch (cmd) {
      case "RPUSH": { const l = lista(k).slice(); l.push(...a.map(String)); kv.set(k, l); return l.length; }
      case "LLEN": return lista(k).length;
      case "LRANGE": {
        const l = lista(k); const n = l.length;
        const ini = faixa(n, Number(a[0])); const fim = Number(a[1]) < 0 ? n + Number(a[1]) : Math.min(n - 1, Number(a[1]));
        return ini > fim ? [] : l.slice(ini, fim + 1);
      }
      case "LTRIM": {
        const l = lista(k); const n = l.length;
        const ini = faixa(n, Number(a[0])); const fim = Number(a[1]) < 0 ? n + Number(a[1]) : Math.min(n - 1, Number(a[1]));
        kv.set(k, ini > fim ? [] : l.slice(ini, fim + 1)); return "OK";
      }
      case "SET": kv.set(k, String(a[0])); return "OK";
      case "GET": { const v = kv.get(k); return typeof v === "string" ? v : null; }
      case "DEL": return kv.delete(k) ? 1 : 0;
      case "EXISTS": return kv.has(k) ? 1 : 0;
      case "EXPIRE": return kv.has(k) ? 1 : 0;
      case "INCR": case "DECR": { const n = (Number(kv.get(k)) || 0) + (cmd === "INCR" ? 1 : -1); kv.set(k, String(n)); return n; }
      default: throw new Error("ERR comando que o Redis de mentira não fala: " + cmd);
    }
  };
  return { kv, conta, rodar, zerar: () => { conta.idas = 0; conta.comandos = 0; conta.porComando = {}; conta.porPrefixo = {}; conta.bytesEntrada = 0; conta.bytesSaida = 0; } };
}

export function subirRedisDeMentira(porta, token = "bancada-da-sala") {
  const r = oRedisEmMemoria();
  const servidor = http.createServer((req, res) => {
    let corpo = "";
    req.on("data", (d) => (corpo += d));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      if (req.headers.authorization !== "Bearer " + token) { res.statusCode = 401; res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      r.conta.idas++;
      r.conta.bytesEntrada += corpo.length;
      let j; try { j = JSON.parse(corpo || "null"); } catch { res.statusCode = 400; res.end(JSON.stringify({ error: "ERR corpo" })); return; }
      let out;
      try {
        out = /\/pipeline\/?$/.test(req.url || "")
          ? (Array.isArray(j) ? j : []).map((c) => { try { return { result: r.rodar(c) }; } catch (e) { return { error: String(e.message) }; } })
          : { result: r.rodar(j) };
      } catch (e) { res.statusCode = 400; out = { error: String(e.message) }; }
      const s = JSON.stringify(out);
      r.conta.bytesSaida += s.length;
      res.end(s);
    });
  });
  return new Promise((ok, falha) => {
    servidor.once("error", falha);
    servidor.listen(porta, "127.0.0.1", () => ok({ ...r, url: "http://127.0.0.1:" + porta, token, parar: () => new Promise((x) => servidor.close(x)) }));
  });
}
