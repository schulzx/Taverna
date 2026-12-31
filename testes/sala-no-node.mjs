/* A SALA EM NODE (pacote ST, 18/12/2026) — o molde da suíte das telas da
   sala a dois: empacota as peças e o painel com o esbuild (como
   casa-no-node.mjs faz com as folhas da conta) e devolve o React, o desenho
   em HTML e o texto que a tela mostra. Não é suíte: teste-painel-sala.mjs o
   importa. */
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
import * as PECAS from "./pecas-da-sala.jsx";
import * as PAINEL from "./painel-sala.jsx";
import * as MESA from "./painel-mesa.jsx";
import { ColunaDoGrupoNaLuta } from "./painel-luta-mesa.jsx";
import { GridDeBatalha } from "./grade-de-batalha.jsx";
import { TelaDeBatalha } from "./painel-batalha.jsx";
export const html = (el) => renderToStaticMarkup(el);
export { React, PECAS, PAINEL, MESA, ColunaDoGrupoNaLuta, GridDeBatalha, TelaDeBatalha };
`;

export async function aSalaEmNode() {
  const saida = path.join(AQUI, `.tmp-sala-${process.pid}-${Date.now()}.mjs`);
  buildSync({
    stdin: { contents: ENTRADA, resolveDir: SRC, loader: "jsx", sourcefile: "entrada-sala.jsx" },
    bundle: true, format: "esm", platform: "node", outfile: saida, jsx: "automatic", logLevel: "silent", external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
    loader: { ".js": "jsx", ".webp": "file", ".png": "file" }, define: { "process.env.NODE_ENV": '"production"' },
  });
  const R = await import(pathToFileURL(saida).href);
  fs.rmSync(saida, { force: true });
  const h = R.React.createElement;
  const texto = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return { R, h, desenha: (el) => R.html(el), leia: (el) => texto(R.html(el)) };
}
