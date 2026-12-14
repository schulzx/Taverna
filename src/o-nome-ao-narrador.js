/* ============================================================
   O NOME AO NARRADOR — uma pessoa, uma entrada (14/12, Pacote AP, a 32.ª sessão)

   O gerador cola o epíteto ao nome com vírgula: o guardião do andar
   (lei-da-forma.js, `${nome}, ${titulo}`), o chefe humanoide do mundo
   (mundo-base.js, idem), o bicho que guarda um andar («Lobo, o Primeiro
   Dente»). Na tela e no save o nome é esse, e é por ele (e pelo id) que o
   sistema casa a pessoa. Mas no pedido ao Narrador ele chega dentro de
   listas separadas por vírgula — «aqui estão só: Gareth (comigo), Kolvar
   Cinza-Antiga, a Chave Viva (guarda este andar), …» — e nas linhas da luta
   («Kolvar Cinza-Antiga, a Chave Viva → Gareth»). Em quatro prosas da 32.ª
   o Narrador escreveu dois seres: Kolvar e um bicho chamado Chave Viva.

   Aqui o nome é escrito PARA O NARRADOR de modo que não se leia como duas
   entradas: o epíteto entra no parêntese do papel, que já existe nas listas
   («Kolvar Cinza-Antiga (a Chave Viva; guarda este andar)»), ou num
   parêntese próprio («Kolvar Cinza-Antiga (a Chave Viva) → Gareth»). É uma
   reescrita do TEXTO que vai à rede, no fim — a pauta, as conferências, o
   registo e a tela continuam a ver o nome inteiro. Com o papel o texto não
   muda de tamanho; sem ele, cresce um caractere por nome.

   E, quando alguém com epíteto está na cena ou na luta, uma linha de um turno
   (no NÃO PODE) diz que os dois são um só.

   Módulo folha: não importa nada.
   ============================================================ */

export const O_NOME_AO_NARRADOR = Object.freeze({
  /* onde o gerador cola o epíteto ao nome (lei-da-forma.js, mundo-base.js) */
  separador: ", ",
  /* «Base (epíteto; papel)» e «Base (epíteto)» */
  abre: " (",
  junta: "; ",
  fecha: ")",
  /* um nome-base ou um epíteto mais curto que isto não é nome com epíteto */
  minimo: 2,
  /* a linha de um turno, no NÃO PODE; {nomes} = um par por pessoa, até `maxNaLinha`. O nome vai inteiro (é por ele
     que a conferência da pauta acha a pessoa); a mensagem à rede o reescreve como os outros */
  umaSo: "fazer do epíteto outro ser: {nomes} — uma pessoa só",
  par: "«{epiteto}» é o epíteto de {nome}",
  entrePares: "; ",
  maxNaLinha: 2,
});

const txt = (x) => (typeof x === "string" ? x.trim() : "");
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* «Kolvar Cinza-Antiga, a Chave Viva» → { base: "Kolvar Cinza-Antiga", epiteto: "a Chave Viva" }; sem epíteto, null */
export function oEpitetoDe(nome) {
  const s = txt(nome);
  const T = O_NOME_AO_NARRADOR;
  const k = s.indexOf(T.separador);
  if (k < 0) return null;
  const base = s.slice(0, k).trim(), epiteto = s.slice(k + T.separador.length).trim();
  if (base.length < T.minimo || epiteto.length < T.minimo) return null;
  if (/[()]/.test(base) || /[()]/.test(epiteto)) return null;
  return { base, epiteto };
}

/* o nome de uma pessoa como o Narrador o lê — com o papel no mesmo parêntese, se houver */
export function oNomeAoNarrador(nome, papel) {
  const T = O_NOME_AO_NARRADOR;
  const s = txt(nome);
  const e = oEpitetoDe(s);
  const p = txt(papel);
  if (!e) return p ? `${s}${T.abre}${p}${T.fecha}` : s;
  return `${e.base}${T.abre}${e.epiteto}${p ? T.junta + p : ""}${T.fecha}`;
}

/* dos nomes (strings ou { nome }), os que têm epíteto — sem repetir, o mais longo primeiro */
export function nomesComEpiteto(nomes) {
  const vistos = new Set();
  const out = [];
  for (const x of Array.isArray(nomes) ? nomes : []) {
    const s = txt(x && typeof x === "object" ? x.nome : x);
    if (!s || vistos.has(s) || !oEpitetoDe(s)) continue;
    vistos.add(s);
    out.push(s);
  }
  return out.sort((a, b) => b.length - a.length);
}

/* o texto com cada nome de epíteto reescrito: «Nome, Ep (papel)» → «Nome (Ep; papel)»; «Nome, Ep» → «Nome (Ep)».
   Idempotente: o nome inteiro deixa de aparecer. Lixo entra, o texto sai como veio. */
export function comOsNomesAoNarrador(texto, nomes) {
  if (typeof texto !== "string" || !texto) return typeof texto === "string" ? texto : "";
  let s = texto;
  const T = O_NOME_AO_NARRADOR;
  for (const nome of nomesComEpiteto(nomes)) {
    if (!s.includes(nome)) continue;
    const e = oEpitetoDe(nome);
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapar(nome)}(?![\\p{L}\\p{N}])(?: \\(([^()\\n]{1,80})\\))?`, "gu");
    s = s.replace(re, (m, papel) => `${e.base}${T.abre}${e.epiteto}${papel ? T.junta + papel : ""}${T.fecha}`);
  }
  return s;
}

/* a linha de um turno (NÃO PODE) quando alguém com epíteto está na cena ou na luta; ninguém, null */
export function aLinhaDoNomeUnico(nomes) {
  const T = O_NOME_AO_NARRADOR;
  const ns = nomesComEpiteto(nomes).slice(0, T.maxNaLinha);
  if (!ns.length) return null;
  const pares = ns.map((n) => { const e = oEpitetoDe(n); return T.par.replace("{epiteto}", e.epiteto).replace("{nome}", n); });
  return T.umaSo.replace("{nomes}", pares.join(T.entrePares));
}
