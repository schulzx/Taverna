/* A INFRAESTRUTURA DA BANCADA DA TROCA
   Sobe, na árvore do projeto e sem dependência nova:
     1. um «Narrador de mentira» (servidor local) que responde às rotas /api com
        uma narração fixa e neutra — é ELE o destino do proxy do Vite, então
        nenhuma chamada de IA sai para a internet;
     2. o dev-server do Vite, com TAVERNA_API apontando para o de mentira;
     3. o Edge headless, com a porta de depuração (CDP) e um perfil descartável.
   Tudo o que sobe é registrado por PID e morre pelo PID (nada de matar por nome). */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { A_LEITORA } from "../../src/a-leitora.js";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));

export const NARRACAO_FIXA = "O Mestre escuta em silêncio, e a cena segue.";

/* A IA LEITORA DE MENTIRA (25/11): o pedido da leitora (o `system` de A_LEITORA) é respondido
   REPRODUZINDO as respostas reais já gravadas pela medida (testes/medida-da-leitora/respostas-minima.jsonl,
   a frase sai de itens.json): a frase → o texto cru que o modelo devolveu. Frase sem gravação = sem
   resposta (texto vazio, e o jogo cai no recuo). Sem `leitora`, todo pedido dela recebe a narração fixa —
   fora da lista, o mesmo recuo: a bancada mede como antes. Nenhuma chamada paga. */
export function asGravacoesDaLeitora() {
  const D = path.join(RAIZ, "testes", "medida-da-leitora");
  const itens = JSON.parse(fs.readFileSync(path.join(D, "itens.json"), "utf8"));
  const fraseDe = new Map(itens.map((i) => [i.conjunto + "|" + i.id, i.frase]));
  const porFrase = new Map();
  for (const l of fs.readFileSync(path.join(D, "respostas-minima.jsonl"), "utf8").split("\n").filter(Boolean)) {
    let r; try { r = JSON.parse(l); } catch { continue; }
    const f = fraseDe.get(r.conjunto + "|" + r.id);
    if (f && r.status === 200 && typeof r.bruto === "string" && !porFrase.has(f)) porFrase.set(f, r.bruto);
  }
  return porFrase;
}
const fraseDoPedido = (j) => { const m = String((((j.messages || [])[0]) || {}).content || "").match(/Frase do jogador: «([\s\S]*)»\nResposta:$/); return m ? m[1] : null; };

/* O Narrador de mentira. Responde no formato do /api/narrador:
   { texto, provedor, uso }. `formato: "json"` pede o molde do Narrador
   ({ narrativa, ... }); a tarefa «leve» (Juiz, cronista…) recebe um objeto vazio. */
export function subirNarradorDeMentira(porta, { leitora = false } = {}) {
  const chamadas = [];
  /* 01/12 (Lote P da 19.ª): a narração de uma frase de preparo (`narracaoAntes` no lote) — a prosa que o
     Narrador de verdade teria escrito (o figurante que ele descreveu), servida uma vez, pela ordem; vazia,
     a narração fixa de sempre */
  const fila = [];
  const gravacoes = leitora ? asGravacoesDaLeitora() : null;
  const daLeitora = { pedidos: 0, gravadas: 0 };
  const servidor = http.createServer((req, res) => {
    let corpo = "";
    req.on("data", (d) => (corpo += d));
    req.on("end", () => {
      let j = {};
      try { j = JSON.parse(corpo || "{}"); } catch { /* corpo torto: registra assim mesmo */ }
      chamadas.push({ t: Date.now(), metodo: req.method, url: req.url, tarefa: j.tarefa || null, formato: j.formato || null, host: req.headers.host });
      /* 27/11 (Lote A da 18.ª): o pedido do Narrador fica guardado, para a bancada ler a PAUTA que ele
         recebeu (o fato da posse, o veto da mão fechada, a reação pendente) — só o do Narrador, e só o texto */
      if (j.system !== A_LEITORA.pedido.system && (!j.tarefa || j.tarefa === "narrador")) {
        try { chamadas[chamadas.length - 1].pedido = [String(j.system || ""), ...(Array.isArray(j.messages) ? j.messages : []).map((m) => (typeof (m && m.content) === "string" ? m.content : JSON.stringify((m && m.content) || "")))].join("\n"); } catch { /* corpo torto: sem pedido */ }
      }
      res.setHeader("content-type", "application/json");
      if (!/^\/api\/narrador/.test(req.url || "")) { res.statusCode = 404; res.end(JSON.stringify({ erro: "rota sem Narrador de mentira" })); return; }
      let texto;
      if (j.system === A_LEITORA.pedido.system) {
        daLeitora.pedidos++;
        const f = fraseDoPedido(j);
        const g = gravacoes && f != null ? gravacoes.get(f) : undefined;
        if (g !== undefined) daLeitora.gravadas++;
        texto = !gravacoes ? NARRACAO_FIXA : g !== undefined ? g : "";
        chamadas[chamadas.length - 1].leitora = { frase: f, resposta: texto };
      } else if (j.formato === "json") {
        /* 05/12 (Pacote AB do lote da 21.ª): «[calar]» na fila faz o Narrador de mentira cair (HTTP 500) nesse pedido — o
           turno guardado e o «Tentar de novo» (o reenvio) entram na bancada sem IA */
        if (!(j.tarefa && j.tarefa !== "narrador") && fila[0] === "[calar]") { fila.shift(); res.statusCode = 500; res.end(JSON.stringify({ erro: "a bancada calou o Narrador" })); return; }
        texto = j.tarefa && j.tarefa !== "narrador" ? "{}" : JSON.stringify({ narrativa: fila.length ? fila.shift() : NARRACAO_FIXA, mudancas: {} });
      }
      else texto = NARRACAO_FIXA;
      res.end(JSON.stringify({ texto, provedor: "bancada", uso: { entrada: 0, saida: 0, cache: 0 } }));
    });
  });
  return new Promise((ok, falha) => {
    servidor.once("error", falha);
    servidor.listen(porta, "127.0.0.1", () => ok({ chamadas, daLeitora, fila, parar: () => new Promise((r) => servidor.close(r)) }));
  });
}

const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
async function esperarUrl(url, ms = 60000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { try { const r = await fetch(url); if (r.ok) return true; } catch { /* ainda não */ } await dorme(400); }
  throw new Error("não subiu a tempo: " + url);
}

export async function subir({ portaVite = 5391, portaCdp = 9391, portaNarrador = 5392, leitora = false, log = () => {} } = {}) {
  if (!EDGE) throw new Error("Edge não encontrado");
  const pids = [];
  const narrador = await subirNarradorDeMentira(portaNarrador, { leitora });
  const alvoApi = "http://127.0.0.1:" + portaNarrador;
  /* o Vite, direto pelo node (sem shell), com a API de mentira */
  const vite = spawn(process.execPath, [path.join(RAIZ, "node_modules", "vite", "bin", "vite.js"), "--port", String(portaVite), "--strictPort", "--host", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, TAVERNA_API: alvoApi }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  pids.push(vite.pid);
  let logVite = "";
  vite.stdout.on("data", (d) => (logVite += d));
  vite.stderr.on("data", (d) => (logVite += d));
  await esperarUrl("http://127.0.0.1:" + portaVite + "/");
  log("vite no ar (pid " + vite.pid + ", porta " + portaVite + ", TAVERNA_API=" + alvoApi + ")");
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "bancada-perfil-"));
  const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=" + portaCdp, "--user-data-dir=" + perfil, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--window-size=1400,1000", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore", windowsHide: true });
  pids.push(edge.pid);
  await esperarUrl("http://127.0.0.1:" + portaCdp + "/json/version");
  log("edge no ar (pid " + edge.pid + ", cdp " + portaCdp + ")");
  const matar = (pid) => { try { spawn("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true }); } catch { /* já morreu */ } };
  return {
    portaVite, portaCdp, alvoApi, narrador, pids, perfil,
    logVite: () => logVite,
    async parar() {
      /* o Edge se relança e o PID que o spawn devolve some: fecha-se pelo CDP e, se sobrar, pelos PIDs
         dos processos cuja linha de comando traz O MEU perfil (só os que esta bancada abriu) */
      try { const v = await (await fetch("http://127.0.0.1:" + portaCdp + "/json/version")).json(); const w = new WebSocket(v.webSocketDebuggerUrl); await new Promise((ok) => { w.onopen = ok; w.onerror = ok; }); w.send(JSON.stringify({ id: 1, method: "Browser.close" })); await dorme(800); } catch { /* já fechou */ }
      await new Promise((ok) => { const k = spawn("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*" + path.basename(perfil) + "*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"], { stdio: "ignore", windowsHide: true }); k.on("exit", ok); k.on("error", ok); });
      matar(vite.pid);
      await narrador.parar().catch(() => {});
      await dorme(1500);
      try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* o sistema limpa a pasta temporária */ }
    },
  };
}

/* uso solto: `node infra.mjs` sobe tudo e fica no ar (para explorar à mão) */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await subir({ log: (m) => console.log(m) });
  console.log("PIDS", s.pids.join(","), "perfil", s.perfil);
  process.on("SIGINT", async () => { await s.parar(); process.exit(0); });
  setInterval(() => {}, 1e6);
}
