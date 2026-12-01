/* O PULSO NO NAVEGADOR (P0-3 · 29/11/2026) — a mão que toca a rede.

   A regra mora em `pulso.js` e é provada em Node; aqui só se liga o
   emissor ao mundo do navegador: o `fetch` com `keepalive` (ou o
   `sendBeacon`, onde não houver `fetch`), o localStorage da preferência e
   da data da última visita, e a versão do jogo. Um só pulso por página: a
   porta (main.jsx) e o jogo (App.jsx) dividem o mesmo módulo, e por isso o
   «uma vez só» vale para a visita inteira.

   Nenhum `await` no caminho do jogo: o envio parte e ninguém espera por
   ele. Desligado no escudo do Mestre, nada sai. */
import { PULSO, criarPulso } from "./pulso.js";
import { VERSAO } from "./constantes.js";

const lerLocal = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch { return null; } };
const gravarLocal = (k, v) => { try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); } catch { /* aparelho sem espaço: segue */ } };

/* a preferência do escudo: ligado por padrão, «0» desliga */
export const pulsoLigado = () => lerLocal(PULSO.chaveDaPreferencia) !== "0";
export function ligarPulso(v) {
  gravarLocal(PULSO.chaveDaPreferencia, v ? "1" : "0");
  return pulsoLigado();
}

function enviarDeVerdade(corpo) {
  try {
    const txt = JSON.stringify(corpo);
    if (typeof fetch === "function") {
      fetch(PULSO.rota, { method: "POST", body: txt, headers: { "content-type": "text/plain;charset=UTF-8" }, keepalive: true, credentials: "omit" }).catch(() => { /* silêncio */ });
    } else if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(PULSO.rota, new Blob([txt], { type: "text/plain;charset=UTF-8" }));
    }
  } catch { /* rede caída é silêncio */ }
}

export const pulsoDaCasa = criarPulso({
  enviar: enviarDeVerdade,
  ler: lerLocal,
  gravar: gravarLocal,
  agora: () => Date.now(),
  versao: VERSAO,
  ligado: pulsoLigado,
});

/* os erros que nenhum limite de React apanha: os da janela e as promessas
   rejeitadas sem dono. Instala-se uma vez. */
let escutando = false;
export function escutarErrosDaJanela() {
  try {
    if (escutando || typeof window === "undefined") return;
    escutando = true;
    window.addEventListener("error", (ev) => { try { pulsoDaCasa.erro("janela", (ev && (ev.error || ev.message)) || "erro"); } catch { /* segue */ } });
    window.addEventListener("unhandledrejection", (ev) => { try { pulsoDaCasa.erro("promessa", (ev && ev.reason) || "promessa"); } catch { /* segue */ } });
  } catch { /* segue */ }
}
