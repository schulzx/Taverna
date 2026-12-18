/* A CASA EM NODE (pacote CT2a, 17/12/2026) — o molde das suítes das folhas
   da conta: empacota as peças e os quatro painéis com o esbuild (como a
   suíte da Sala do Mestre faz) e devolve o React, o desenho em HTML e o
   texto que a tela mostra. Não é suíte: as teste-painel-*.mjs da conta o
   importam. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.join(AQUI, "..", "src");
export const lerSrc = (f) => fs.readFileSync(path.join(SRC, f), "utf8");

const ENTRADA = `
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as PECAS from "./pecas-da-casa.jsx";
import * as ENTRAR from "./painel-entrar.jsx";
import * as CONTA from "./painel-conta.jsx";
import * as LIMITE from "./pe-fechado.jsx";
import * as DUAS from "./painel-duas-campanhas.jsx";
import { BotaoDaMesa } from "./painel-chegada.jsx";
export const html = (el) => renderToStaticMarkup(el);
export { React, PECAS, ENTRAR, CONTA, LIMITE, DUAS, BotaoDaMesa };
`;

export async function aCasaEmNode() {
  const saida = path.join(AQUI, `.tmp-casa-${process.pid}-${Date.now()}.mjs`);
  buildSync({
    stdin: { contents: ENTRADA, resolveDir: SRC, loader: "jsx", sourcefile: "entrada-casa.jsx" },
    bundle: true, format: "esm", platform: "node", outfile: saida, jsx: "automatic", logLevel: "silent", external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
    loader: { ".js": "jsx", ".webp": "file", ".png": "file" }, define: { "process.env.NODE_ENV": '"production"' },
  });
  const R = await import(pathToFileURL(saida).href);
  fs.rmSync(saida, { force: true });
  const h = R.React.createElement;
  /* o texto que a tela mostra: sem a folha de estilo, sem marcação, sem entidades */
  const texto = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return { R, h, html: R.html, texto, desenha: (el) => R.html(el), leia: (el) => texto(R.html(el)) };
}

/* o que nenhuma folha da conta pode ter no código: rede, armazenamento, provedor */
export const PROIBIDO_NA_FOLHA = Object.freeze([
  /\bfetch\s*\(/, /localStorage/, /sessionStorage/, /XMLHttpRequest/, /\/api\//, /process\.env/,
  /supabase|stripe|mercado ?pago|asaas|firebase|auth0|clerk|upstash/i,
]);
export const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
