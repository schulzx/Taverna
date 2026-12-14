/* ============================================================
   A GENTE DO PEDIDO TEM LUGAR (14/12/2026, Pacote AP, a 32.ª sessão) — testes/teste-a-gente-do-pedido-tem-lugar.mjs

   A 32.ª (mente/lancamento/mestre-vivo-sessao-32.md, «O que falhou», item 1): no Balcão do Degrau a pauta dizia
   «aqui estão só: Gareth…, Kolvar…, quem atende…», e a prosa pôs no balcão duas pessoas que o sistema tinha em Arco
   Pálido. O bloco «O QUE EXISTE EM …» do pedido (mundo-base.js#resumoDaqui) dava toda a gente da cidade, com ofício
   e desejo, sem o lugar de ninguém, e dizia «só crie alguém novo se a cena EXIGIR».

   Agora o bloco diz onde cada pessoa está, pela conta da presença (quem-esta-aqui.js#ondeEstaAGente, a mesma
   quemEstaAqui que a pauta usa para «aqui estão só»). Aqui se prova, em três mundos que nenhuma sessão jogou (terras
   abertas, um andar da Torre, um porto do arquipélago) e em quatro estados (num sítio, noutro sítio, na rua, fora
   dos muros):
     1. toda pessoa do bloco está num grupo só, e o lugar do grupo é o da presença (o posto, o registo, «aqui»);
     2. ninguém de outro lugar aparece sem o lugar;
     3. quem o bloco põe «aqui» é exatamente quem a pauta põe em «aqui estão só» (menos o grupo e o guardião, que a
        pauta acrescenta por lei);
     4. dois do mesmo primeiro nome em lugares diferentes saem cada um no seu grupo, com o nome inteiro;
     5. quem a presença não situa (fora da hora) vai «sem lugar certo», e quem o registo tem noutra cidade vai lá;
     6. a cabeça perdeu a doutrina de antes, a instrução estática diz o mesmo e não cresceu, e sem a presença o
        bloco é o de sempre, letra por letra;
     7. a pauta devolve a presença com que montou «aqui estão só» (é ela que o pedido lê).
   ============================================================ */
import { oQueExisteAqui, resumoDaqui, BASE_PROMPT, A_GENTE_TEM_LUGAR } from "../src/mundo-base.js";
import { quemEstaAqui, quemAgeAqui, ondeEstaAGente, ONDE_ESTA_A_GENTE, linhaDeQuemNaoEsta } from "../src/quem-esta-aqui.js";
import { comEm } from "../src/lugar.js";
import { aPautaDoTurno } from "../src/motor/pauta-do-turno.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const G = "Fantasia medieval";
const sem = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/* os três mundos: a semente de cada um foi escolhida por ter dois do mesmo primeiro nome em postos diferentes */
const MUNDOS = [
  { rotulo: "terras abertas", semente: "ap-homo|0", molde: null, cidade: "Vau das Garças", outra: "Ponte Funda", homonimo: "Dagon" },
  { rotulo: "um andar da Torre", semente: "ap-homo|4", molde: "torre", cidade: "Andar 1 — do Musgo", outra: "Andar 2 — das Correntes", homonimo: "Falk" },
  { rotulo: "um porto do arquipélago", semente: "ap-homo|2", molde: "arquipelago", cidade: "Porto Salgado", outra: "Ilha do Farol", homonimo: "Astrid" },
];
const mapaDe = (m) => ({ cidades: [{ nome: m.cidade, porte: "cidade", z: 1 }, { nome: m.outra, porte: "vila", z: 2 }], rotas: [] });
const GRUPO = [{ nome: "Ilsa Corvo" }];

/* o bloco da gente, lido de volta: [{ rotulo, nomes: [nome inteiro] }] — os nomes da base, achados pelo texto */
const linhaDaGente = (bloco) => (bloco.split("\n").find((l) => l.startsWith("- Gente (")) || "");
function osGrupos(bloco, gente) {
  const l = linhaDaGente(bloco);
  const corpo = l.slice(l.indexOf("): ") + 3);
  return corpo.replace(/\.$/, "").split(A_GENTE_TEM_LUGAR.grupos).map((g) => {
    const i = g.indexOf(": ");
    const rotulo = g.slice(0, i), resto = g.slice(i + 2);
    const pessoas = resto.split(A_GENTE_TEM_LUGAR.entre).map((x) => x.replace(/ ✓/, "").split(/ — | \(/)[0].trim());
    return { rotulo, pessoas: pessoas.filter((n) => gente.some((p) => p.nome === n)), cru: pessoas };
  });
}
/* «aqui estão só: …» da pauta, item a item, sem o grupo, o guardião, «quem atende» e o «…» */
function aquiDaPauta(linha) {
  const m = linha.match(/aqui estão só: ([^;]*)/);
  if (!m) return [];
  return m[1].split(", ").map((x) => x.trim()).filter((x) => x && x !== "…" && !x.startsWith("quem atende") && !/\(comigo\)$/.test(x)).map((x) => x.replace(/ \((?:[^()]|\([^()]*\))*\)$/, ""));
}

function cenario(m, { lugar = null, fora = false, npcs = {}, ausentes = [], extra = [] } = {}) {
  const mapa = mapaDe(m);
  const q0 = oQueExisteAqui(m.semente, mapa, m.cidade, null, G, m.molde);
  const est = { npcs, cidadeAtual: m.cidade, mapa, grupo: GRUPO, lugar: lugar ? { nome: lugar } : null, jornada: fora ? { de: m.cidade, para: m.outra } : null,
    lugares: q0.locais.map((l) => ({ nome: l.nome })), gente: q0.gente, ausentes, nomes: { semente: m.semente, genero: G } };
  const q = quemEstaAqui(est);
  const ctx = { aqui: extra, sitio: lugar || "", cidade: m.cidade };
  const onde = ondeEstaAGente(q0.gente, q, ctx);
  const bloco = resumoDaqui(m.semente, mapa, m.cidade, null, G, m.molde, null, { ondeEsta: (g) => ondeEstaAGente(g, q, ctx) });
  const pauta = linhaDeQuemNaoEsta(q, { unico: true, gente: q0.gente, cidade: m.cidade, sitio: lugar || "", mostrado: [], cena: { nomes: [...quemAgeAqui(q).map((x) => x.nome), ...extra.map((x) => x.nome || x)], fica: extra.map((x) => x.nome || x) } });
  return { mapa, q0, q, onde, bloco, pauta };
}

for (const m of MUNDOS) {
  sec(`${m.rotulo} (${m.cidade})`);
  const base = oQueExisteAqui(m.semente, mapaDe(m), m.cidade, null, G, m.molde);
  const homs = base.gente.filter((p) => p.nome.split(" ")[0] === m.homonimo);
  t(`o mundo tem dois ${m.homonimo} em postos diferentes (a semente da prova)`, homs.length >= 2 && new Set(homs.map((p) => p.local)).size >= 2, homs.map((p) => `${p.nome}@${p.local}`).join(" | "));
  const estados = [
    { rotulo: `no posto de ${homs[0].nome}`, lugar: homs[0].local },
    { rotulo: `no posto de ${homs[1].nome}`, lugar: homs[1].local },
    { rotulo: "na rua", lugar: null },
    { rotulo: "fora dos muros", lugar: null, fora: true },
  ];
  for (const e of estados) {
    const c = cenario(m, e);
    const grupos = osGrupos(c.bloco, c.q0.gente);
    const todos = grupos.flatMap((g) => g.pessoas);
    t(`${e.rotulo}: toda pessoa da base está no bloco, num grupo só (${c.q0.gente.length})`, c.q0.gente.every((p) => todos.filter((n) => n === p.nome).length === 1), JSON.stringify(grupos.map((g) => [g.rotulo, g.pessoas.length])));
    /* o lugar dito é o da presença: «aqui» = quem age aqui; senão o posto (fora dos muros, todos no posto) */
    const age = new Set([...quemAgeAqui(c.q).map((x) => sem(x.nome))]);
    const certo = c.q0.gente.every((p) => {
      const g = grupos.find((k) => k.pessoas.includes(p.nome));
      if (!g) return false;
      if (age.has(sem(p.nome)) && !e.fora) return g.rotulo === "aqui";
      if (e.lugar && sem(p.local) === sem(e.lugar)) return g.rotulo === "aqui" || g.rotulo === "sem lugar certo agora";
      return g.rotulo === comEm(p.local);
    });
    t(`${e.rotulo}: o lugar de cada um é o da presença (aqui, ou o posto)`, certo, grupos.map((g) => `${g.rotulo}: ${g.pessoas.join("/")}`).join(" · "));
    t(`${e.rotulo}: ninguém de outro lugar sem o lugar (todo grupo que não é «aqui» diz onde)`, grupos.every((g) => g.rotulo === "aqui" || g.rotulo === "sem lugar certo agora" || /^(em|no|na|nos|nas) /.test(g.rotulo)));
    /* o «aqui» do bloco é o «aqui estão só» da pauta */
    const doBloco = (grupos.find((g) => g.rotulo === "aqui") || { pessoas: [] }).pessoas.map(sem).sort();
    const daPauta = aquiDaPauta(c.pauta).map(sem).filter((n) => c.q0.gente.some((p) => sem(p.nome) === n)).sort();
    /* a lista da pauta tem teto (O_VETO_DA_CENA.max) e o corte se diz com «…»: cortada, o que ela diz está no bloco */
    const cortada = /aqui estão só: [^;]*…/.test(c.pauta);
    t(`${e.rotulo}: quem o bloco põe aqui é quem a pauta põe em «aqui estão só» (${doBloco.length}${cortada ? ", a lista da pauta cortada" : ""})`,
      cortada ? daPauta.every((n) => doBloco.includes(n)) : JSON.stringify(doBloco) === JSON.stringify(daPauta), `bloco ${doBloco} · pauta ${daPauta}`);
    if (e.fora) t(`${e.rotulo}: ninguém da cidade está aqui (o grupo dela fica, «aqui: ninguém daqui»)`, linhaDaGente(c.bloco).includes(A_GENTE_TEM_LUGAR.ninguem));
  }
  /* 4. os homônimos: cada um no seu grupo, com o nome inteiro */
  {
    const c = cenario(m, { lugar: homs[0].local });
    const grupos = osGrupos(c.bloco, c.q0.gente);
    const deCada = homs.map((h) => grupos.find((g) => g.pessoas.includes(h.nome)));
    t(`homônimos: ${homs.map((h) => h.nome).join(" e ")} saem cada um no seu grupo`, deCada.every(Boolean) && deCada[0].rotulo === "aqui" && deCada[1].rotulo === comEm(homs[1].local), deCada.map((g) => g && g.rotulo).join(" | "));
    t("homônimos: o nome inteiro de cada um está no bloco, sem pedaço cortado", homs.every((h) => grupos.some((g) => g.cru.includes(h.nome))));
  }
  /* 5. quem a presença não situa: o do posto daqui fora da hora (ausente pelo passo) */
  {
    const aqui = base.gente.filter((p) => p.local === homs[1].local);
    const ausente = aqui[0];
    const c = cenario(m, { lugar: homs[1].local, ausentes: [ausente.nome] });
    const g = osGrupos(c.bloco, c.q0.gente).find((k) => k.pessoas.includes(ausente.nome));
    t(`fora da hora: ${ausente.nome} (posto aqui, ausente) vai «sem lugar certo agora», sem lugar inventado`, g && g.rotulo === "sem lugar certo agora", g && g.rotulo);
    t("fora da hora: e não entra em «aqui estão só»", !aquiDaPauta(c.pauta).some((n) => sem(n) === sem(ausente.nome)));
  }
  /* e quem o registo tem noutra cidade vai lá, e não no posto */
  {
    const p = base.gente.find((x) => x.local !== homs[0].local && !homs.includes(x));
    const npcs = { [p.nome]: { nome: p.nome, local: m.outra, cidade: m.outra, status: "vivo", papel: p.papel } };
    const c = cenario(m, { lugar: homs[0].local, npcs });
    const g = osGrupos(c.bloco, c.q0.gente).find((k) => k.pessoas.includes(p.nome));
    t(`o registo: ${p.nome}, que o registo tem em ${m.outra}, vai «${comEm(m.outra)}»`, g && g.rotulo === comEm(m.outra), g && g.rotulo);
  }
  /* a presença única do App (quem o chip mostra) põe alguém aqui: o bloco segue */
  {
    const p = base.gente.find((x) => x.local !== homs[0].local && !homs.includes(x));
    const c = cenario(m, { lugar: homs[0].local, extra: [{ nome: p.nome }] });
    const g = osGrupos(c.bloco, c.q0.gente).find((k) => k.pessoas.includes(p.nome));
    t(`a presença única: ${p.nome}, que a tela mostra aqui, vai «aqui» no bloco e na pauta`, g && g.rotulo === "aqui" && aquiDaPauta(c.pauta).some((n) => sem(n) === sem(p.nome)), g && g.rotulo);
  }
}

sec("6. A cabeça, a instrução estática e o bloco de sempre");
{
  const m = MUNDOS[1];
  const c = cenario(m, { lugar: oQueExisteAqui(m.semente, mapaDe(m), m.cidade, null, G, m.molde).locais[0].nome });
  t("a cabeça nova diz onde cada um está e que quem está noutro lugar não entra na cena", linhaDaGente(c.bloco).startsWith(`- Gente (${A_GENTE_TEM_LUGAR.cabeca}): `) && /noutro lugar não aparece, não fala nem age/.test(A_GENTE_TEM_LUGAR.cabeca));
  t("a doutrina de antes saiu do bloco com lugar («só crie alguém novo se a cena EXIGIR»)", !/só crie alguém novo/.test(c.bloco));
  t("e da instrução estática («Só crie alguém quando a cena exigir»)", !/Só crie alguém/.test(BASE_PROMPT) && /figurante novo fica sem nome/.test(BASE_PROMPT));
  /* o saldo estático: BASE_PROMPT tinha 1.235 caracteres antes do Pacote AP; trocou-se uma frase, nada se somou */
  t(`a instrução estática não cresceu (${BASE_PROMPT.length} ≤ 1235)`, BASE_PROMPT.length <= 1235, String(BASE_PROMPT.length));
  const sempre = resumoDaqui(m.semente, mapaDe(m), m.cidade, null, G, m.molde);
  t("sem a presença, o bloco de sempre (a cabeça antiga, a gente numa lista só)", /só crie alguém novo se a cena EXIGIR/.test(sempre) && !sempre.includes(A_GENTE_TEM_LUGAR.cabeca));
  t("a presença que estoura não derruba o bloco: volta o de sempre", resumoDaqui(m.semente, mapaDe(m), m.cidade, null, G, m.molde, null, { ondeEsta: () => { throw new Error("x"); } }) === sempre);
  t("a presença torta (lista de outro tamanho) também", resumoDaqui(m.semente, mapaDe(m), m.cidade, null, G, m.molde, null, { ondeEsta: () => [{ estado: "aqui" }] }) === sempre);
  t("ondeEstaAGente com lixo: lista vazia, nunca estoura", Array.isArray(ondeEstaAGente(null, null, null)) && ondeEstaAGente(null, null, null).length === 0 && ondeEstaAGente([{ nome: "X", local: "Y" }], null, null)[0].estado === ONDE_ESTA_A_GENTE.longe);
  /* o custo: a maior diferença em 640 blocos medidos (5 moldes × 4 portes × 4 estados) foi +165 caracteres, numa
     metrópole com 14 pessoas, toda inteira (sem relevância); nos 287 pedidos dourados, +195 no máximo e +109 em média
     (o maior pedido: 66.342 → 66.528); aqui, o teto de 200 que o pacote se deu */
  let pior = 0;
  for (const mm of MUNDOS) for (const lugar of [null, ...oQueExisteAqui(mm.semente, mapaDe(mm), mm.cidade, null, G, mm.molde).locais.map((l) => l.nome)]) {
    const k = cenario(mm, { lugar });
    pior = Math.max(pior, k.bloco.length - resumoDaqui(mm.semente, mapaDe(mm), mm.cidade, null, G, mm.molde).length);
  }
  t(`o lugar custa pouco: o bloco cresce no máximo 200 caracteres (aqui: +${pior})`, pior <= 200, String(pior));
}

sec("7. A pauta devolve a presença com que disse «aqui estão só»");
{
  const m = MUNDOS[0];
  const mapa = mapaDe(m);
  const L = oQueExisteAqui(m.semente, mapa, m.cidade, null, G, m.molde).locais[0];
  const r = aPautaDoTurno({ semente: m.semente, mapa, cidadeAtual: m.cidade, lugar: { nome: L.nome }, npcs: {}, personagem: { nome: "Ilsa", grupo: [] }, porId: true }, { frase: "olho em volta" }, {});
  t("o retorno traz `presenca` com a conta de quem está (q) e o sítio", !!(r && r.presenca && r.presenca.q && Array.isArray(r.presenca.aqui) && r.presenca.sitio === L.nome), JSON.stringify(r && r.presenca && Object.keys(r.presenca)));
  t("e a pauta vem junto, como sempre", "pauta" in r && "escritas" in r);
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
