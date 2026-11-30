/* soma o que entra no pacote inicial: fecho transitivo dos imports ESTATICOS a partir de src/main.jsx */
const fs = require("fs");
const path = require("path");
const raiz = path.resolve(__dirname, "../../src");
const visto = new Map();
const pais = new Map();
const resolver = (de, alvo) => {
  if (!alvo.startsWith(".")) return null;
  const base = path.resolve(path.dirname(de), alvo);
  for (const c of [base, base + ".js", base + ".jsx", base + ".json", path.join(base, "index.js")]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
};
const andar = (arq, pai) => {
  if (visto.has(arq)) return;
  const tam = fs.statSync(arq).size;
  visto.set(arq, tam);
  pais.set(arq, pai);
  if (!/\.(js|jsx)$/.test(arq)) return;
  const s = fs.readFileSync(arq, "utf8");
  const re = /^\s*(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm;
  let m;
  while ((m = re.exec(s))) {
    const alvo = resolver(arq, m[1] || m[2]);
    if (alvo) andar(alvo, arq);
  }
};
andar(path.resolve(raiz, "main.jsx"), null);
const lista = [...visto.entries()].filter(([a]) => /\.(js|jsx|json)$/.test(a)).sort((a, b) => b[1] - a[1]);
const total = lista.reduce((s, x) => s + x[1], 0);
console.log("modulos:", lista.length, "| fonte total KB:", Math.round(total / 1024));
const cadeia = (a) => { const out = []; let p = pais.get(a); while (p) { out.push(path.basename(p)); p = pais.get(p); } return out.slice(0, 5).join(" < "); };
for (const [a, t] of lista.slice(0, 30)) console.log(String(Math.round(t / 1024)).padStart(5), path.relative(raiz, a).padEnd(38), "<", cadeia(a));
