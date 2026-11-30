/* mede a chegada como um celular medio: 375x812, CPU 4x mais lenta, rede 4G lenta (a do Lighthouse movel).
   uso: node medir-chegada.mjs <url> [rodadas] */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const url = process.argv[2];
const rodadas = Number(process.argv[3] || 3);
const porta = 9444;
const edge = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
if (!edge) { console.log("sem edge"); process.exit(1); }
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function umaRodada(i) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "chegada-"));
  const proc = spawn(edge, ["--headless=new", "--remote-debugging-port=" + porta, "--user-data-dir=" + perfil, "--no-first-run", "--disable-extensions", "about:blank"], { stdio: "ignore" });
  let pg = null;
  for (let t = 0; t < 40 && !pg; t++) {
    await espera(250);
    try { const l = await (await fetch("http://127.0.0.1:" + porta + "/json")).json(); pg = l.find((x) => x.type === "page"); } catch { /* ainda subindo */ }
  }
  const ws = new WebSocket(pg.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const cmd = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await cmd("Network.enable");
  await cmd("Page.enable");
  await cmd("Network.setCacheDisabled", { cacheDisabled: true });
  await cmd("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await cmd("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cmd("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cmd("Page.navigate", { url });
  await espera(28000);
  const expr = `(async () => {
    const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const paint = Object.fromEntries(performance.getEntriesByType('paint').map(p => [p.name, Math.round(p.startTime)]));
    let lcp = null, lcpEl = '';
    await new Promise(r => { try { new PerformanceObserver(l => { const e = l.getEntries(); const u = e[e.length-1]; lcp = Math.round(u.startTime); lcpEl = (u.element ? u.element.tagName : '') + ' ' + (u.url || '').split('/').pop().slice(0,40); }).observe({type:'largest-contentful-paint', buffered:true}); } catch(e){} setTimeout(r, 800); });
    const js = res.filter(r => /\\.js(\\?|$)/.test(r.name));
    const antesDoApp = js.filter(r => !/App-/.test(r.name) && !/pecas-da-mesa|ui-/.test(r.name));
    return { ttfb: Math.round(nav.responseStart), fcp: paint['first-contentful-paint'] ?? null, lcp, lcpEl,
      jsInicialKB: Math.round(antesDoApp.reduce((s,r)=>s+r.transferSize,0)/1024),
      jsTotalKB: Math.round(js.reduce((s,r)=>s+r.transferSize,0)/1024),
      fimDoUltimoJS: Math.round(Math.max(0, ...js.map(r => r.responseEnd))),
      botoes: [...document.querySelectorAll('button')].map(b => (b.innerText||'').trim().slice(0,30)).filter(Boolean).slice(0,8) };
  })()`;
  const r = await cmd("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  ws.close();
  try { proc.kill(); } catch { /* ja foi */ }
  await espera(800);
  try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* o edge ainda segura */ }
  const v = r.result && r.result.result ? r.result.result.value : { erro: JSON.stringify(r).slice(0, 300) };
  console.log("rodada", i, JSON.stringify(v));
  return v;
}
const todas = [];
for (let i = 1; i <= rodadas; i++) todas.push(await umaRodada(i));
const med = (k) => { const xs = todas.map((t) => t[k]).filter((x) => typeof x === "number").sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : null; };
console.log("MEDIANA", JSON.stringify({ fcp: med("fcp"), lcp: med("lcp"), jsInicialKB: med("jsInicialKB"), jsTotalKB: med("jsTotalKB"), fimDoUltimoJS: med("fimDoUltimoJS") }));
process.exit(0);
