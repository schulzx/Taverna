/* ============================================================
   O TRATO POR «VOCÊ» (Lote C1 das correções da 18.ª sessão · 28/11/2026)
   src/o-trato-por-voce.js — mente/lancamento/mestre-vivo-sessao-18.md §13

   A ordem da pessoa (15/11): PT-BR em tudo o que o jogador lê — «você»,
   nunca «tu». A 18.ª sessão jogada viu o Narrador tratar o jogador por
   «tu» em 20 de 59 falas («Tu amarra», «tu sabe», «na tua cara», «se
   dormires mal»); na 17.ª tinham sido 7. O prompt já pede «você» e
   «português brasileiro», e não bastou: o modelo derrapa, e o sistema
   ainda lhe semeava o «tu» por tabela (o «COMO SE FALA» do mundo de
   fantasia dizia que «tu» é como se fala aos iguais; o livro de factos
   dizia «estiveste lá», «falaste com»; as posturas, «teu nome»). As
   sementes saíram das tabelas, e a catraca de check-pt-br prende o
   tratamento a zero. Este órgão é a outra metade: a CHEGADA.

   A CLASSE: toda marca de tratamento por «tu» na prosa que chega à tela,
   venha de onde vier (narração ou fala de pessoa entre travessões):
     · o pronome sujeito e o oblíquo tônico: tu, ti, contigo;
     · o possessivo: teu, tua, teus, tuas;
     · o verbo na 2.ª pessoa do singular, conjugado ao lado do «tu» ou num
       contexto que só a 2.ª pessoa ocupa.

   O MECANISMO: puro, determinístico, idempotente, sem IA e sem chamada.
     · pronomes e possessivos por tabela (`O_TRATO.pronomes`/`possessivos`);
     · o verbo por REGRA MORFOLÓGICA — a terminação da 2.ª pessoa vira a da
       3.ª (`O_TRATO.terminacoes`, em ordem: -ões→-õe, -ais→-ai, -ês→-ê,
       -ás→-á, -zes→-z, -aste→-ou, -este→-eu, -iste→-iu, -es→-e, -as→-a),
       com a tabela de irregulares só para o que a morfologia não alcança
       (fizeste→fez, tens→tem, és→é);
     · o futuro do subjuntivo e o infinitivo pessoal («se dormires»,
       «quando chegares», «para tu fazeres») perdem o -es depois da
       conjunção que os pede (`O_TRATO.conjuncoesDoFuturo`).

   CONSERVADOR, por construção:
     · só se converte o verbo que tem SUJEITO «tu» (com advérbio, «não» e
       clítico de permeio — `O_TRATO.ponte`), ou que está numa forma que só
       a 2.ª pessoa usa (`O_TRATO.soltas`), ou num futuro do subjuntivo
       depois de «se/quando/enquanto/ao» (com os nomes que parecem verbo de
       fora: `O_TRATO.naoSaoVerbo`). O «tu sabe» (o tu do Brasil com o
       verbo já na 3.ª) só troca o pronome;
     · fronteira Unicode: «tudo», «atua», «tutano», «titia» não se tocam;
     · maiúscula no meio da frase é nome próprio («Tua», «Teu», «Ti»), e
       fica; no começo de frase é o pronome, e troca preservando a caixa;
     · palavra com hífen (ênclise, nome composto) não se toca;
     · o «te» oblíquo FICA: «Ingrid te empurra» é português do Brasil
       falado, e trocá-lo por «lhe»/«o» deixaria a prosa de livro de
       gramática — a ordem da pessoa é sobre o «tu».

   A FALA ENTRE TRAVESSÕES TAMBÉM SE CONVERTE. Medido na 18.ª: das 20
   falas com marca, a maioria das ocorrências está na boca de uma pessoa
   da cena dirigida ao herói. A ordem da pessoa diz «tudo o que o jogador
   lê», e o jogador lê a fala; um «tu» regional seria escolha de voz se o
   sistema a decidisse por personagem — não decide, é o modelo a derrapar.
   ============================================================ */

/* As palavras e as regras, numa tabela só (a suíte lê-a de volta). */
export const O_TRATO = Object.freeze({
  pronomes: Object.freeze({ tu: "você", ti: "você", contigo: "com você" }),
  possessivos: Object.freeze({ teu: "seu", tua: "sua", teus: "seus", tuas: "suas" }),
  /* o reflexivo do «tu» («tu te lembras») é o «se» do «você» */
  reflexivo: "se",
  /* o que pode ficar entre o «tu» e o verbo dele sem mudar de sujeito */
  ponte: Object.freeze([
    "não", "já", "mesmo", "mesma", "também", "ainda", "nunca", "sempre", "só", "bem", "nem", "quase",
    "agora", "lá", "cá", "aqui", "aí", "logo", "talvez", "sequer", "apenas", "realmente", "inclusive",
    "me", "te", "se", "nos", "lhe", "lhes", "o", "a", "os", "as", "vos",
  ]),
  /* o clítico que cabe entre o «não» e o verbo da 2.ª («não me olhes») */
  cliticosDoNao: Object.freeze(["me", "te", "nos", "lhe", "lhes", "o", "a", "os", "as"]),
  /* até quantas palavras de ponte se atravessam */
  ponteMax: 3,
  /* as conjunções (e preposições) que pedem futuro do subjuntivo ou
     infinitivo pessoal: depois delas, -ares/-eres/-ires perdem o -es */
  conjuncoesDoFuturo: Object.freeze(["se", "quando", "enquanto", "ao", "assim que", "logo que", "sempre que", "depois que", "para", "sem", "até", "como", "onde", "conforme", "depois de", "antes de"]),
  /* sem «tu» à vista, o futuro só se lê depois destas (as outras — «para»,
     «sem», «até» — também vêm antes de nome no plural: «para lugares») */
  conjuncoesDoFuturoSemTu: Object.freeze(["se", "quando", "enquanto", "ao", "assim que", "logo que", "sempre que"]),
  /* o -erir faz o presente em -eres («preferes», «feres»): -ere, não -er */
  radicaisErir: Object.freeze(["fer", "suger", "diger", "inser", "ader"]),
  /* terminações, em ordem (a primeira que bate decide) */
  terminacoes: Object.freeze([
    Object.freeze(["ões", "õe"]),
    Object.freeze(["ais", "ai"]),
    Object.freeze(["óis", "ói"]),
    Object.freeze(["uis", "ui"]),
    Object.freeze(["ês", "ê"]),
    Object.freeze(["ás", "á"]),
    Object.freeze(["azes", "az"]),
    Object.freeze(["izes", "iz"]),
    Object.freeze(["uzes", "uz"]),
    Object.freeze(["aste", "ou"]),
    Object.freeze(["este", "eu"]),
    Object.freeze(["iste", "iu"]),
    Object.freeze(["es", "e"]),
    Object.freeze(["as", "a"]),
  ]),
  /* o que a morfologia não alcança: a forma da 2.ª → a da 3.ª */
  irregulares: Object.freeze({
    "és": "é", tens: "tem", vens: "vem", hás: "há", ris: "ri", queres: "quer", requeres: "requer",
    fizeste: "fez", disseste: "disse", trouxeste: "trouxe", foste: "foi", estiveste: "esteve", tiveste: "teve",
    pudeste: "pôde", quiseste: "quis", soubeste: "soube", vieste: "veio", viste: "viu", deste: "deu",
    puseste: "pôs", houveste: "houve", desfizeste: "desfez", refizeste: "refez", mantiveste: "manteve",
    detiveste: "deteve", obtiveste: "obteve", contiveste: "conteve", propuseste: "propôs", impuseste: "impôs",
    supuseste: "supôs", dispuseste: "dispôs", compuseste: "compôs", expuseste: "expôs",
    fores: "for", ias: "ia", vês: "vê", lês: "lê", crês: "crê", dás: "dá", "estás": "está", vais: "vai",
  }),
  /* as formas que só a 2.ª pessoa usa: trocam mesmo sem «tu» à vista
     (o português de Portugal larga o sujeito: «Tens cara de quem...») */
  soltas: Object.freeze([
    "tens", "estás", "és", "vais", "vens", "podes", "sabes", "queres", "deves", "fazes", "dizes", "trazes",
    "tinhas", "estavas", "podias", "sabias", "querias", "devias", "fazias", "dizias", "ias", "vinhas",
    "fizeste", "disseste", "trouxeste", "foste", "estiveste", "tiveste", "pudeste", "quiseste", "soubeste",
    "vieste", "puseste", "houveste",
    "farás", "dirás", "terás", "serás", "irás", "poderás", "saberás", "verás", "darás", "estarás", "virás",
    "fosses", "tivesses", "pudesses", "quisesses", "soubesses", "fizesses", "dissesses", "estivesses",
    "fores", "tenhas", "possas", "queiras", "faças", "digas", "vejas", "venhas", "saibas", "estejas", "sejas",
  ]),
  /* parecem futuro do subjuntivo e são nome: depois de «se/quando» ficam */
  naoSaoVerbo: Object.freeze([
    "mulheres", "colheres", "prazeres", "deveres", "poderes", "afazeres", "haveres", "saberes", "talheres",
    "lugares", "mares", "altares", "jantares", "pares", "bares", "lares", "militares", "milhares", "ares",
    "azares", "cantares", "pomares", "dólares", "familiares", "particulares", "populares", "colares",
    "palmares", "solares", "pilares", "patamares", "luares", "esgares", "vires", "elixires", "tapires",
    "faquires", "emires", "vizires", "satíres", "mártires",
    /* e as palavras de função que podem vir depois do «tu» sem serem o verbo dele */
    "mais", "menos", "antes", "apenas", "pelas", "pelos", "todas", "todos", "duas", "tantas", "muitas",
    "poucas", "vezes", "nas", "das", "mas", "ambas", "demais", "jamais", "atrás", "às", "aos", "nós", "eles", "elas",
  ]),
  /* parecem pretérito da 2.ª e são outra coisa («ele insiste», «a peste»): ficam */
  naoSaoPreterito: Object.freeze([
    "veste", "reveste", "investe", "traveste", "preste", "empreste", "deteste", "proteste", "conteste",
    "ateste", "teste", "manifeste", "infeste", "moleste", "agreste", "celeste", "peste", "leste", "oeste",
    "este", "neste", "deste", "nordeste", "sudeste", "noroeste", "sudoeste", "triste", "riste", "alpiste",
    "chiste", "haste", "contraste", "desgaste", "traste", "gaste", "afaste", "arraste", "baste", "devaste",
  ]),
});

/* ---------------- a leitura ---------------- */
const PALAVRA = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;
const SET_PONTE = new Set(O_TRATO.ponte);
const SET_SOLTAS = new Set(O_TRATO.soltas);
const SET_NAO_VERBO = new Set(O_TRATO.naoSaoVerbo);
const SET_NAO_PRETERITO = new Set(O_TRATO.naoSaoPreterito);

/* a caixa do original vai para a troca: «Tu»→«Você», «TU»→«VOCÊ» */
function naCaixaDe(orig, troca) {
  if (orig.length > 1 && orig === orig.toUpperCase() && orig !== orig.toLowerCase()) return troca.toUpperCase();
  if (orig[0] !== orig[0].toLowerCase()) return troca[0].toUpperCase() + troca.slice(1);
  return troca;
}

/* começo de frase: o texto até aqui acaba em pontuação de fecho, travessão,
   aspas, parêntese ou quebra de linha (ou não há texto) */
function comecoDeFrase(antes) {
  return /(?:^|[.!?…:;—–«"“(\n])[\s«"“'‘(—–-]*$/u.test(antes);
}

/* entre duas palavras só há espaço (nenhuma vírgula, ponto, travessão) */
const soEspaco = (s) => /^[ \t]+$/.test(s);

/* a 2.ª pessoa → a 3.ª, pela forma. `futuro`: há conjunção que pede o
   futuro do subjuntivo / infinitivo pessoal; `comTu`: o sujeito é «tu» */
function a3aPessoa(w, futuro, comTu) {
  const irr = O_TRATO.irregulares[w];
  if (irr) return irr;
  if (/[aei]res$/.test(w) && !/rres$/.test(w)) {
    const radical = w.slice(0, -2);
    if (O_TRATO.radicaisErir.some((r) => radical.endsWith(r)) && /eres$/.test(w)) return radical + "e";
    if (futuro) return radical;
  }
  for (const [de, para] of O_TRATO.terminacoes) {
    if (!w.endsWith(de) || w.length <= de.length + 1) continue;
    if (/ste$/.test(de)) {
      if (!comTu || SET_NAO_PRETERITO.has(w) || /[sx]iste$/.test(w)) return null;
    }
    return w.slice(0, -de.length) + para;
  }
  return null;
}

/* as palavras do texto, com o que vem antes de cada uma */
function palavrasDe(texto) {
  const out = [];
  for (const m of texto.matchAll(PALAVRA)) out.push({ w: m[0], i: m.index, f: m.index + m[0].length });
  return out;
}

/* há conjunção do futuro logo antes da palavra k (uma ou duas palavras, só espaço entre) */
function futuroAntes(ps, k, texto, lista) {
  for (const conj of lista) {
    const partes = conj.split(" ");
    const ini = k - partes.length;
    if (ini < 0) continue;
    let bate = true;
    for (let j = 0; j < partes.length; j++) {
      const p = ps[ini + j];
      if (p.w.toLowerCase() !== partes[j]) { bate = false; break; }
      const proxIni = j + 1 < partes.length ? ps[ini + j + 1].i : ps[k].i;
      if (!soEspaco(texto.slice(p.f, proxIni))) { bate = false; break; }
    }
    if (bate) return true;
  }
  return false;
}

/* A PEÇA: passa o tratamento a limpo. String entra, string sai; o que não é
   string (null, undefined, número) volta tal qual. Idempotente. */
export function oTratoPorVoce(texto) {
  if (typeof texto !== "string" || !texto) return texto;
  const ps = palavrasDe(texto);
  const troca = new Map(); /* índice da palavra → texto novo */
  for (let k = 0; k < ps.length; k++) {
    const p = ps[k];
    if (p.w.includes("-")) continue;
    const lw = p.w.toLowerCase();
    const minuscula = p.w === lw;
    /* o começo de frase só se calcula para a maiúscula (a minúscula não precisa dele) */
    const inicio = !minuscula && comecoDeFrase(texto.slice(0, p.i));
    const pronome = O_TRATO.pronomes[lw] || O_TRATO.possessivos[lw];
    if (pronome) {
      /* maiúscula fora do começo de frase é nome próprio; «ti» só minúsculo */
      if (!minuscula && !(inicio && lw !== "ti")) continue;
      troca.set(k, naCaixaDe(p.w, pronome));
      if (lw !== "tu") continue;
      /* o verbo do «tu»: atravessa a ponte e converte o primeiro que vier */
      const futuro = futuroAntes(ps, k, texto, O_TRATO.conjuncoesDoFuturo);
      let j = k + 1, pontes = 0;
      while (j < ps.length && soEspaco(texto.slice(ps[j - 1].f, ps[j].i))) {
        const q = ps[j], lq = q.w.toLowerCase();
        if (q.w !== lq) break;
        /* a ênclise do reflexivo («tu lembras-te»): com «você», o «se» vai antes («você se lembra») */
        if (q.w.includes("-")) {
          const h = lq.lastIndexOf("-"), raiz = lq.slice(0, h);
          const v = lq.slice(h + 1) === "te" && !raiz.includes("-") ? a3aPessoa(raiz, futuro, true) : null;
          if (v) troca.set(j, O_TRATO.reflexivo + " " + v);
          break;
        }
        /* o «te» entre o «tu» e o verbo dele só pode ser o reflexivo: vira «se» */
        if (lq === "te" && pontes < O_TRATO.ponteMax) { troca.set(j, O_TRATO.reflexivo); pontes++; j++; continue; }
        if (SET_PONTE.has(lq) && pontes < O_TRATO.ponteMax) { pontes++; j++; continue; }
        if (SET_NAO_VERBO.has(lq)) break;
        const v = a3aPessoa(lq, futuro, true);
        if (v && v !== lq) troca.set(j, v);
        break;
      }
      continue;
    }
    if (troca.has(k)) continue;
    /* depois do «não», a palavra em -as/-es é verbo na 2.ª (o sujeito largado
       do «não sabes», o imperativo negativo do «não faças»): nenhuma outra
       pessoa do verbo acaba assim. O «te» de permeio é o reflexivo («não te
       preocupes» → «não se preocupe»), e só troca se o verbo trocar. */
    if (lw === "não" && (minuscula || inicio)) {
      let j = k + 1, te = -1;
      if (j < ps.length && soEspaco(texto.slice(p.f, ps[j].i)) && O_TRATO.cliticosDoNao.includes(ps[j].w)) { if (ps[j].w === "te") te = j; j++; }
      const q = ps[j];
      if (q && soEspaco(texto.slice(ps[j - 1].f, q.i)) && q.w === q.w.toLowerCase() && !q.w.includes("-")
        && /(?:as|es|ás|ês)$/.test(q.w) && q.w.length > 3 && !SET_NAO_VERBO.has(q.w)) {
        const v = a3aPessoa(q.w, false, false);
        if (v && v !== q.w) { troca.set(j, v); if (te >= 0) troca.set(te, O_TRATO.reflexivo); }
      }
      continue;
    }
    /* sem «tu» à vista: só as formas que só a 2.ª usa, e o futuro do subjuntivo */
    if (SET_SOLTAS.has(lw) && (minuscula || inicio)) {
      const v = a3aPessoa(lw, futuroAntes(ps, k, texto, O_TRATO.conjuncoesDoFuturo), true);
      if (v) troca.set(k, naCaixaDe(p.w, v));
      continue;
    }
    if (minuscula && /[aei]res$/.test(lw) && !/rres$/.test(lw) && !SET_NAO_VERBO.has(lw) && lw.length > 5
      && futuroAntes(ps, k, texto, O_TRATO.conjuncoesDoFuturoSemTu)) {
      const v = a3aPessoa(lw, true, false);
      if (v) troca.set(k, v);
    }
  }
  if (!troca.size) return texto;
  let out = "", pos = 0;
  for (const k of [...troca.keys()].sort((a, b) => a - b)) {
    const p = ps[k];
    out += texto.slice(pos, p.i) + troca.get(k);
    pos = p.f;
  }
  return out + texto.slice(pos);
}

/* as marcas que sobram num texto (para a medida e para a suíte): a mesma
   classe, contada — o pronome e o possessivo minúsculos (ou no começo de
   frase) e as formas soltas da 2.ª */
export function asMarcasDoTrato(texto) {
  if (typeof texto !== "string" || !texto) return [];
  const out = [];
  for (const p of palavrasDe(texto)) {
    if (p.w.includes("-")) continue;
    const lw = p.w.toLowerCase();
    const ok = p.w === lw || comecoDeFrase(texto.slice(0, p.i));
    if (!ok) continue;
    if (O_TRATO.pronomes[lw] || O_TRATO.possessivos[lw] || SET_SOLTAS.has(lw)) out.push(p.w);
  }
  return out;
}
