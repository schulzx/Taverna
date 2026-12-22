/* O NAVEGADOR DA BANCADA DA SALA (SA1 · 17/12/2026)

   Sobe o `vite dev` (com `TAVERNA_API` na API local) e UM Edge sem janela, e
   dentro dele abre APARELHOS: cada um é um contexto de navegador próprio
   (`Target.createBrowserContext`), com o seu `localStorage`, os seus cookies e
   o seu `BroadcastChannel`. Duas páginas no mesmo contexto conversariam pelo
   canal da mesma máquina e esconderiam a rede; dois contextos só se falam pela
   rota — é o que dois celulares fariam.

   Tudo o que sobe morre pelo PID ou pelo perfil desta corrida (nada por nome). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { RAIZ } from "../bancada-da-troca/infra.mjs";

const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
export const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarUrl(url, ms = 90000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { try { const r = await fetch(url); if (r.ok) return true; } catch { /* ainda não */ } await dorme(400); }
  throw new Error("não subiu a tempo: " + url);
}

/* um cliente CDP sobre um WebSocket (o do navegador ou o de uma página) */
async function conectar(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, falha) => { ws.onopen = ok; ws.onerror = falha; });
  let id = 0;
  const pend = new Map();
  const ouvintes = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); return; }
    for (const f of ouvintes) { try { f(d); } catch { /* um ouvinte que quebra não derruba os outros */ } }
  };
  const enviar = (method, params = {}) => new Promise((ok, falha) => {
    const i = ++id;
    const timer = setTimeout(() => { pend.delete(i); falha(new Error("CDP sem resposta: " + method)); }, 90000);
    pend.set(i, (d) => { clearTimeout(timer); d.error ? falha(new Error(method + ": " + JSON.stringify(d.error))) : ok(d.result); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return { enviar, ouvir: (f) => ouvintes.push(f), fechar: () => { try { ws.close(); } catch { /* já fechado */ } } };
}

export async function subirNavegador({ portaVite = 5600, portaCdp = 9600, alvoApi, log = () => {} } = {}) {
  if (!EDGE) throw new Error("Edge não encontrado");
  const pids = [];
  const vite = spawn(process.execPath, [path.join(RAIZ, "node_modules", "vite", "bin", "vite.js"), "--port", String(portaVite), "--strictPort", "--host", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, TAVERNA_API: alvoApi }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  pids.push(vite.pid);
  let logVite = "";
  vite.stdout.on("data", (d) => (logVite += d));
  vite.stderr.on("data", (d) => (logVite += d));
  await esperarUrl("http://127.0.0.1:" + portaVite + "/");
  log("vite no ar (pid " + vite.pid + ", porta " + portaVite + ", TAVERNA_API=" + alvoApi + ")");
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "bancada-sala-perfil-"));
  const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=" + portaCdp, "--user-data-dir=" + perfil, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--window-size=1400,1000", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore", windowsHide: true });
  pids.push(edge.pid);
  await esperarUrl("http://127.0.0.1:" + portaCdp + "/json/version");
  log("edge no ar (cdp " + portaCdp + ")");
  const versao = await (await fetch("http://127.0.0.1:" + portaCdp + "/json/version")).json();
  const nav = await conectar(versao.webSocketDebuggerUrl);

  /* UM APARELHO: contexto próprio + uma página nele */
  /* `contexto` dado: uma aba nova no MESMO aparelho (o mesmo localStorage; sessionStorage novo, como uma aba nova) */
  const aparelho = async (nome, contexto = null) => {
    const browserContextId = contexto || (await nav.enviar("Target.createBrowserContext", { disposeOnDetach: false })).browserContextId;
    const { targetId } = await nav.enviar("Target.createTarget", { url: "about:blank", browserContextId });
    const pg = await conectar("ws://127.0.0.1:" + portaCdp + "/devtools/page/" + targetId);
    const consoleLog = [];
    const rede = []; /* { t, url, corpo, status, bytes } — só /api/sala */
    /* SA-B (22/12): e o resto de /api, por aparelho — a pergunta «o aparelho de quem entrou chama
       alguma rota que gasta IA?» (o Narrador, a leitora, o léxico, a voz) só se responde aqui */
    const apiFora = []; /* { t, url, metodo, tarefa } */
    const porId = new Map();
    const esperando = [];
    pg.ouvir((d) => {
      if (d.method === "Runtime.consoleAPICalled") {
        consoleLog.push({ tipo: d.params.type, texto: (d.params.args || []).map((a) => (a.value !== undefined ? String(a.value) : a.description || "")).join(" ").slice(0, 400), t: Date.now() });
      } else if (d.method === "Runtime.exceptionThrown") {
        consoleLog.push({ tipo: "excecao", texto: String((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text).slice(0, 400), t: Date.now() });
      } else if (d.method === "Network.requestWillBeSent" && /\/api\//.test(d.params.request.url) && !/\/api\/sala/.test(d.params.request.url)) {
        let tarefa = null; try { tarefa = JSON.parse(d.params.request.postData || "null").tarefa || null; } catch { tarefa = null; }
        apiFora.push({ t: Date.now(), url: String(d.params.request.url).replace(/^https?:\/\/[^/]+/, ""), metodo: d.params.request.method, tarefa });
      } else if (d.method === "Network.requestWillBeSent" && /\/api\/sala/.test(d.params.request.url)) {
        const e = { t: Date.now(), corpo: String(d.params.request.postData || ""), status: 0, bytes: 0 };
        rede.push(e); porId.set(d.params.requestId, e);
      } else if (d.method === "Network.responseReceived" && porId.has(d.params.requestId)) {
        porId.get(d.params.requestId).status = d.params.response.status;
      } else if (d.method === "Network.loadingFinished" && porId.has(d.params.requestId)) {
        porId.get(d.params.requestId).bytes = d.params.encodedDataLength; porId.delete(d.params.requestId);
      } else if (d.method === "Page.loadEventFired") {
        for (const f of esperando.splice(0)) f();
      }
    });
    await pg.enviar("Runtime.enable"); await pg.enviar("Page.enable"); await pg.enviar("Network.enable");
    await pg.enviar("Emulation.setDeviceMetricsOverride", { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
    const avaliar = async (expressao) => {
      const r = await pg.enviar("Runtime.evaluate", { expression: expressao, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error("JS: " + String((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text).slice(0, 300));
      return r.result.value;
    };
    const navegar = async (url) => {
      const carregou = new Promise((ok) => esperando.push(ok));
      await pg.enviar("Page.navigate", { url });
      await Promise.race([carregou, dorme(45000)]);
    };
    const recarregar = async () => {
      const carregou = new Promise((ok) => esperando.push(ok));
      await pg.enviar("Page.reload", { ignoreCache: false });
      await Promise.race([carregou, dorme(45000)]);
    };
    /* fechar a aba de vez (o «saiu sem se despedir»): a página some sem `beforeunload` garantido */
    const fecharAba = async () => { try { await nav.enviar("Target.closeTarget", { targetId }); } catch { /* já fechada */ } pg.fechar(); };
    const scriptNoCarregar = (fonte) => pg.enviar("Page.addScriptToEvaluateOnNewDocument", { source: fonte });
    /* SA-A: o CDP cru da página — o `seguir-sem` congela o aparelho (Page.setWebLifecycleState) */
    const cdp = (metodo, params = {}) => pg.enviar(metodo, params);
    return { nome, avaliar, navegar, recarregar, fecharAba, scriptNoCarregar, consoleLog, rede, apiFora, targetId, browserContextId, cdp };
  };

  return {
    portaVite, portaCdp, perfil, aparelho, aparelhoNoContexto: (ctx, nome) => aparelho(nome, ctx), logVite: () => logVite,
    async parar() {
      try { await nav.enviar("Browser.close"); } catch { /* já fechou */ }
      nav.fechar();
      await dorme(800);
      await new Promise((ok) => { const k = spawn("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*" + path.basename(perfil) + "*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"], { stdio: "ignore", windowsHide: true }); k.on("exit", ok); k.on("error", ok); });
      for (const pid of pids) { try { spawn("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true }); } catch { /* já morreu */ } }
      await dorme(1500);
      try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* o sistema limpa a pasta temporária */ }
    },
  };
}
