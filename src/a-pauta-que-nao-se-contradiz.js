/* ============================================================
   A PAUTA QUE NÃO SE CONTRADIZ (08/12/2026, Pacote AK do lote da 21.ª, a 30.ª sessão)
   — src/a-pauta-que-nao-se-contradiz.js

   A 30.ª mostrou que a ficha parou de mentir (a tela igual ao save em todo turno) e que o defeito que sobrou é
   outro: a pauta que o sistema entrega ao Narrador diz duas coisas opostas no mesmo turno, e a prosa segue a
   metade errada. Quatro formas, todas da mesma classe:
     · na partida de Forte do Rei, «aqui estão só: Kolvar (comigo), Kael (moço da casa)…; não estão aqui: Kael…»
       — a mesma pessoa presente e ausente (a prosa: «Kael os alcança encharcado»);
     · com todos caídos no Balcão do Degrau, a lista do «contra quem?» punha à frente Freya, que a mesma pauta
       dizia estar na Última Brasa;
     · «Ninguém aqui vende pão: nada mudou de mão» no fato do turno e, ao lado, «o preço daqui: pão ◉ 1 moeda»
       (a prosa vendeu o pão);
     · o botão «Enfrentar Kolvar» na tela e a lista de quem está aqui sem ele (a prosa: «Não há Kolvar aqui»).
   Ninguém conferia a pauta: a contradição só aparecia quando a prosa escolhia o lado errado, numa sessão paga.

   A CONFERÊNCIA. Lê a pauta de um turno ainda em dados — o objeto { secção: [linhas] }, antes de virar texto — e
   acha a contradição pelas secções e pelos nomes que o SISTEMA conhece (a presença única e quem a tela oferece),
   nunca por palavra da prosa. As listas de gente da pauta são lidas pelos moldes dos donos (o veto da cena,
   quem-esta-aqui.js#O_VETO_DA_CENA; o veto de quem a história sabe longe, a-ficha-da-cena.js), e cada lista tem
   um lado: «aqui» ou «fora». As contradições:
     · `presenteEAusente` — o mesmo nome numa lista «aqui» e numa lista «fora» da mesma pauta;
     · `foraNaListaDeAqui` — numa lista «aqui», quem a presença única diz noutro lugar (e não aqui);
     · `aquiNaListaDeFora` — numa lista «fora», quem a presença única põe aqui ou a tela oferece;
     · `faltaNaListaSo` — a lista exclusiva («aqui estão só»), inteira (sem corte do teto), sem quem a presença
       única põe aqui ou a tela oferece aqui (o inimigo que a lei põe no andar, o botão «Enfrentar»);
     · `negadoComOferta` — uma linha de preço, vendedor ou oferta de uma coisa cuja venda o fato do turno recusou.

   O REPARO, CALADO: o fato do turno e a presença única ganham; o resto sai. O nome sai da lista errada (ou entra
   na lista exclusiva), a linha da oferta negada sai. A conferência nunca acrescenta linha nova à pauta, só tira
   ou corrige dentro da linha que já existe: a pauta de um turno não cresce por ela.

     aConferenciaDaPauta(pauta, ctx) → { contradicoes: [{ tipo, quem|coisa, secao }], pauta }
       pauta — o objeto da pauta (pauta.js#garantirPauta);
       ctx   — { aqui: [nome | { nome, id }]  (a presença única: quem está aqui, com o grupo),
                 fora: [nome | { nome, id }]  (quem ela sabe noutro lugar, longe ou morto),
                 oferece: [{ nome, rotulo }]  (quem a tela oferece aqui: o inimigo da lei),
                 conhecidos: [nome]           (o resto de quem o sistema conhece: o mesmo nome dos dois lados
                                               da pauta é contradição mesmo sem a presença dizer de que lado está),
                 nega: [coisa]                (as coisas cuja venda o fato do turno recusou) }.
     linhasSemACoisa(linhas, coisas) → as linhas sem as que dão preço, vendedor ou oferta de uma das coisas.

   PESSOA É IDENTIDADE (13/12/2026, Pacote AN do lote da 21.ª, a 31.ª sessão). Num andar com «Ivarr» (ausente, noutro
   sítio) e «Ivarr da Urze» (presente), a conferência achou «Ivarr» DENTRO de «Ivarr da Urze», tirou-o e colou o resto
   no vizinho: «Ulric o Silencioso (trocador) da Urze (catador de espólios)». A busca era por pedaço de texto. Fica:
     · uma ocorrência pertence a UMA pessoa — a do nome mais longo que casa ali; o que é parte do nome de outra pessoa
       catalogada não é ocorrência desta (o prefixo «Kael» × «Kael do Rio», o sufixo «Urze» × «Ivarr da Urze»);
     · as listas de gente são lidas em ITENS (`itensDe`: a vírgula fora dos parênteses, o aposto «X, o Título» junto do
       nome), e só conta a ocorrência que é o nome inteiro de um item (com ou sem o aposto) — o nome que o sistema não
       catalogou também não é mordido por um pedaço dele; o reparo tira o item inteiro, com o rótulo, ou não toca;
     · dois homônimos exatos dos dois lados da presença (ids diferentes; ou, sem id, o mesmo nome em «aqui» e em «fora»,
       que a presença única só faz com duas pessoas) são dúvida: o texto não diz de quem é a ocorrência, e na dúvida
       nada sai (o falso positivo custa a cena). A identidade (`id`), quando vem, separa e junta as pessoas.

   O MESMO FATO NÃO VAI DUAS VEZES (15/12/2026, Pacote AQ do lote da 21.ª, «a pauta que cabe»): aPautaSemRepeticao,
   lá embaixo, com o porquê e a medida.

   PURO E DETERMINÍSTICO. Lixo e null não estouram (a pauta volta como veio). Provado em
   testes/teste-a-pauta-que-nao-se-contradiz.mjs; ligado no motor (motor/pauta-do-turno.js, no fim de
   aPautaDoTurno, dentro de calou) e conferido na bancada em todo turno de todo caso.
   ============================================================ */
import { O_VETO_DA_CENA } from "./quem-esta-aqui.js";
import { A_GENTE_DA_HISTORIA_LONGE, QUEM_NAO_ESTA, A_FICHA_DA_CENA } from "./a-ficha-da-cena.js";
import { A_MAO_DO_TURNO } from "./a-mao-do-turno.js";
import { EM_CENA_TRATO } from "./em-cena.js";
import { oCorteDaPauta } from "./pauta.js";
/* 15/12 (Pacote AR): o nome dito e quem está aqui — a régua de quemONomeDiz, e o que a procura diz que não está */
import { quemONomeDiz } from "./quem-esta-aqui.js";
import { aProcuraDizQueNaoEsta } from "./procura.js";
/* 18/12 (Pacote AU, a 34.ª): as formas do rumo que põem uma pessoa aqui, lidas pelos moldes do dono */
import { DEGRAU_EM_CENA } from "./escuta.js";

const ehObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
/* a forma lida: minúscula, sem acento, e todo sinal vira espaço UM A UM — o índice da forma lida é o do texto */
const plano = (s) => str(s).normalize("NFC").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, " ");
const nomeDe = (x) => str(ehObj(x) ? x.nome : x).trim();

/* o pedaço fixo de um molde, antes ou depois do «{x}» */
const antesDe = (molde, x) => str(molde).split(x)[0];
const depoisDe = (molde, x) => { const p = str(molde).split(x); return p.length > 1 ? p[1] : ""; };
const ate = (s, c) => { const i = s.indexOf(c); return i >= 0 ? s.slice(0, i) : s; };

/* ---------------- A TABELA ----------------
   `listas`: as listas de gente da pauta, lidas pelos moldes dos donos — a secção, o lado e as marcas.
     · o veto da cena: a linha começa por O_VETO_DA_CENA.abre; «aqui estão só: …» é a lista «aqui», exclusiva;
       «não estão aqui: …» é a lista «fora»;
     · o veto de quem não está (a gente da história longe, quem a frase chamou e não está): os nomes antes de
       «aparecer ou falar» são «fora»;
     · a linha EM CENA: quem está à vista — «aqui»;
     · A GENTE: uma linha por pessoa, e a pessoa é a CABEÇA da linha («{nome} {o que faz}») — só ela é «aqui»; o
       resto da linha pode citar quem não está (o fio: «… sabe de {alguém}») e citar não é estar.
   `ofertas`: as secções em que uma coisa ganha preço, vendedor ou oferta (a linha da coisa negada sai delas).
   `primeiroMinimo`: o primeiro nome sozinho conta quando tem estas letras e é de uma pessoa só. */
export const A_PAUTA_QUE_NAO_SE_CONTRADIZ = Object.freeze({
  veto: Object.freeze({
    secao: "naoPode",
    abre: O_VETO_DA_CENA.abre,
    aqui: antesDe(O_VETO_DA_CENA.aqui, "{lista}"),
    fora: antesDe(O_VETO_DA_CENA.naoEstao, "{lista}"),
    ninguem: O_VETO_DA_CENA.ninguem,
    atende: antesDe(O_VETO_DA_CENA.atende, "{lista}"),
    cortada: "…",
  }),
  ausentes: Object.freeze({
    secao: "naoPode",
    marcas: Object.freeze([...new Set([
      ate(depoisDe(A_GENTE_DA_HISTORIA_LONGE.naoPode, "{lista}"), " aqui"),
      ate(depoisDe(A_GENTE_DA_HISTORIA_LONGE.naoPodeVarios, "{lista}"), " aqui"),
      depoisDe(QUEM_NAO_ESTA.naoPode, "{nome}"),
    ].map((m) => m.trim()).filter(Boolean))]),
  }),
  aqui: Object.freeze(["emCena"]),
  sujeito: Object.freeze(["gente"]),
  ofertas: Object.freeze(["pergunta", "preco", "emCena", "daqui", "cidade"]),
  primeiroMinimo: 4,
  /* 13/12 (Pacote AN): como cada lista de gente se divide em itens — os separadores fora dos parênteses. «virgula»: as
     listas do veto da cena; «ausentes»: os nomes antes de «aparecer ou falar»; «emCena»: a linha EM CENA */
  separadores: Object.freeze({
    virgula: Object.freeze([", "]),
    ausentes: Object.freeze([", ", " e "]),
    emCena: Object.freeze([" · ", "; ", ": ", ", "]),
  }),
  /* o aposto: depois da vírgula, o pedaço que abre com um destes artigos é do nome de antes («Varek da Foz, o Rei Sem Coroa») */
  aposto: Object.freeze(["o", "a", "os", "as"]),
  /* o rótulo de quem entra na lista exclusiva pelo reparo, quando quem chama não deu um */
  rotulo: "{nome} ({rotulo})",
  tipos: Object.freeze({
    presenteEAusente: "o mesmo nome numa lista de quem está e numa de quem não está",
    foraNaListaDeAqui: "na lista de quem está, quem a presença única sabe noutro lugar",
    aquiNaListaDeFora: "na lista de quem não está, quem a presença única põe aqui (ou a tela oferece)",
    faltaNaListaSo: "a lista de quem está só, inteira, sem quem a tela oferece aqui",
    negadoComOferta: "o preço, o vendedor ou a oferta de uma coisa cuja venda o fato do turno recusou",
    rumoComQuemNaoEsta: "o rumo diz aqui (ou trazendo para cá) quem a presença do turno não põe aqui",
  }),
});

/* ---------------- O RUMO AO LADO DE QUEM ESTÁ (18/12/2026, Pacote AU do lote da 21.ª, a 34.ª sessão) ----------------
   No turno em que o herói foi da Última Brasa ao Balcão do Degrau, a mesma pauta disse «não estão aqui: Freya (na
   Última Brasa)» e, no RUMO, «alguém vem até mim, aqui e agora: Freya, ali mesmo, puxa o assunto… já está em cena»; a
   prosa pôs Freya no Balcão. A conferência lia as listas de gente e não o rumo. Agora lê: a cena do rumo
   (escuta.js#DEGRAU_EM_CENA) diz uma pessoa AQUI quando o nome dela vem colado ao pedaço fixo de uma forma de quem
   está («{quem}, ali mesmo, puxa…», «{quem}, que já está ali…», «aponta {quem} ao herói — está ali mesmo…», «o nome
   de {quem} dito baixo…: está aqui») ou de quem CHEGA («{quem} vem ter com o herói…»). A presença ganha: a forma de
   quem está, com quem a presença não põe aqui; a de quem chega, com quem ela sabe noutro lugar (ou a lista de quem
   não está diz) — a cena sai do rumo, e fica a primeira metade (reagir, responder). A forma de quem está longe («um
   viajante conta que viu {quem}…») não é tocada: citar não é estar.
     `esta`  — as formas de quem está aqui; `chega` — as de quem chega; `cenas` — o começo da cena do rumo (o pedaço
     antes de «{cena}» em cada degrau), onde o corte começa; `junta` — o que liga as duas metades do rumo; `cola` —
     quantas letras do pedaço fixo bastam para o reconhecer (a forma inteira pode vir encurtada pelo teto). */
const posQuem = (molde) => { const d = depoisDe(molde, "{quem}"); return ate(d, "{"); };
export const O_RUMO_E_QUEM_ESTA = Object.freeze({
  secao: "rumo",
  esta: Object.freeze([...DEGRAU_EM_CENA.sinal.pessoaAqui, ...DEGRAU_EM_CENA.sinal.pessoaEmCena, DEGRAU_EM_CENA.vem_buscarEmCena].map(posQuem).filter((x) => x.trim())),
  chega: Object.freeze([DEGRAU_EM_CENA.vem_buscar].map(posQuem).filter((x) => x.trim())),
  cenas: Object.freeze(Object.values(DEGRAU_EM_CENA.rumo).filter((x) => typeof x === "string" && x.includes("{cena}")).map((x) => antesDe(x, "{cena}"))),
  junta: "; ",
  cola: 16,
});

/* a pessoa `pe` está dita aqui (ou chegando) na linha do rumo? → "esta" | "chega" | "" */
function oRumoPoe(linha, pe) {
  const R = O_RUMO_E_QUEM_ESTA;
  const L = plano(linha);
  for (const o of ondeAparece(linha, pe, 0, linha.length)) {
    const resto = L.slice(o.e);
    const cola = (peca) => resto.startsWith(plano(peca).slice(0, R.cola));
    if (R.esta.some(cola)) return "esta";
    if (R.chega.some(cola)) return "chega";
  }
  return "";
}
/* a linha do rumo sem a cena: do começo da cena ao fim sai, e a junta de antes também; "" se nada fica */
function oRumoSemACena(linha) {
  const R = O_RUMO_E_QUEM_ESTA;
  const is = R.cenas.map((c) => linha.indexOf(c)).filter((i) => i >= 0);
  if (!is.length) return "";
  let a = Math.min(...is);
  let antes = linha.slice(0, a);
  if (antes.endsWith(R.junta)) antes = antes.slice(0, -R.junta.length);
  return antes.trim();
}

/* ---------------- OS NOMES QUE O SISTEMA CONHECE ----------------
   Cada pessoa: as palavras do nome (antes da vírgula do aposto), o nome inteiro, o primeiro nome (quando é de uma só),
   os lados em que a presença a pôs e os ids. A MESMA pessoa: o mesmo id; sem id de um dos lados, a mesma chave.
   `duvida`: o homônimo exato — outra pessoa com a mesma chave (outro id), ou, sem id, a mesma chave em «aqui» e em
   «fora» (a presença única põe cada identidade num balde só: os dois lados são duas pessoas). */
function catalogo(listas) {
  const pessoas = [];
  for (const [lado, lista] of listas) {
    for (const x of arr(lista)) {
      const nome = nomeDe(x);
      if (!nome) continue;
      const chave = plano(nome.split(",")[0]).trim().replace(/\s+/g, " ");
      if (!chave) continue;
      const id = ehObj(x) ? str(x.id).trim() : "";
      let p = pessoas.find((y) => y.chave === chave && (!id || !y.ids.size || y.ids.has(id)));
      if (!p) { p = { nome, chave, inteiro: plano(nome).trim(), primeiro: chave.split(" ")[0], lados: new Set(), ids: new Set(), rotulo: ehObj(x) ? str(x.rotulo).trim() : "" }; pessoas.push(p); }
      if (id) p.ids.add(id);
      p.lados.add(lado);
    }
  }
  const conta = new Map();
  for (const p of pessoas) conta.set(p.primeiro, (conta.get(p.primeiro) || 0) + 1);
  for (const p of pessoas) {
    p.soPrimeiro = p.primeiro.length >= A_PAUTA_QUE_NAO_SE_CONTRADIZ.primeiroMinimo && conta.get(p.primeiro) === 1 && p.primeiro !== p.chave;
    p.duvida = pessoas.some((y) => y !== p && y.chave === p.chave) || (p.lados.has("aqui") && p.lados.has("fora"));
  }
  return pessoas;
}

/* os ITENS de uma lista de gente, no trecho [a, b) da linha: [{ s, nomeFim, fim, fins }] — `s` o começo do item,
   `nomeFim` o fim do nome (antes do rótulo «(…)» e do «…»), `fim` o fim do item, `fins` onde um nome pode acabar
   (o nome inteiro, e o nome sem o aposto). Sem modo (A GENTE, a secção sem lista), null: a régua é outra. */
function itensDe(linha, a, b, modo) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  const seps = modo ? T.separadores[modo] : null;
  if (!seps) return null;
  const crus = [];
  let ini = a, fundo = 0;
  for (let k = a; k < b; k++) {
    const ch = linha[k];
    if (ch === "(") { fundo++; continue; }
    if (ch === ")") { fundo = Math.max(0, fundo - 1); continue; }
    if (fundo) continue;
    const sp = seps.find((x) => linha.startsWith(x, k) && k + x.length <= b);
    if (sp) { crus.push({ s: ini, fim: k, sep: sp }); ini = k + sp.length; k += sp.length - 1; }
  }
  crus.push({ s: ini, fim: b, sep: "" });
  /* o aposto vai com o nome de antes */
  const artigo = new RegExp("^(" + T.aposto.join("|") + ") ");
  const itens = [];
  for (const c of crus) {
    const ant = itens[itens.length - 1];
    if (ant && ant.sepDepois === ", " && artigo.test(linha.slice(c.s, c.fim)) && !ant.temRotulo) {
      ant.fins.push(ant.nomeFim);
      ant.fim = c.fim; ant.sepDepois = c.sep;
      const r = linha.slice(c.s, c.fim);
      const ip = r.indexOf(" (");
      ant.nomeFim = c.s + (ip >= 0 ? ip : r.replace(/[\s…]+$/, "").length);
      ant.temRotulo = ip >= 0;
      ant.fins.push(ant.nomeFim);
      continue;
    }
    let s0 = c.s;
    while (s0 < c.fim && linha[s0] === " ") s0++;
    const r = linha.slice(s0, c.fim);
    const ip = r.indexOf(" (");
    const nomeFim = s0 + (ip >= 0 ? ip : r.replace(/[\s…]+$/, "").length);
    itens.push({ s: s0, nomeFim, fim: c.fim, fins: [nomeFim], temRotulo: ip >= 0, sepDepois: c.sep });
  }
  return itens;
}

/* onde a pessoa aparece no trecho [a, b) da linha, palavra inteira: [{ s, e }] (índices do texto) */
function ondeAparece(linha, p, a, b) {
  const L = plano(linha);
  const out = [];
  const busca = (k) => {
    let i = L.indexOf(k, a);
    while (i >= 0 && i + k.length <= b) {
      const antes = i === 0 ? " " : L[i - 1], depois = i + k.length >= L.length ? " " : L[i + k.length];
      if (antes === " " && depois === " " && !out.some((o) => i < o.e && i + k.length > o.s)) out.push({ s: i, e: i + k.length });
      i = L.indexOf(k, i + 1);
    }
  };
  /* o nome inteiro primeiro (com o aposto: «Varek da Foz, o Rei Sem Coroa»), depois sem ele, depois o primeiro */
  if (p.inteiro && p.inteiro !== p.chave) busca(p.inteiro);
  busca(p.chave);
  if (p.soPrimeiro) busca(p.primeiro);
  return out.sort((x, y) => x.s - y.s);
}

/* QUEM APARECE numa lista da linha: [{ pe, s, e, item }]. Uma ocorrência é de UMA pessoa — a do nome mais longo que
   casa ali (o pedaço do nome de outra pessoa catalogada não é ocorrência); numa lista com itens, só vale o nome
   inteiro de um item (do começo do item a um fim de nome); dois homônimos exatos ficam os dois (e são dúvida). */
function quemApareceNaLista(linha, L, pessoas) {
  const itens = itensDe(linha, L.a, L.b, L.modo);
  const cands = [];
  for (const pe of pessoas) {
    for (const o of ondeAparece(linha, pe, L.a, L.b)) {
      if (L.soNoComeco && o.s !== L.a) continue;
      let item = null;
      if (itens) { item = itens.find((it) => it.s === o.s && it.fins.includes(o.e)); if (!item) continue; }
      cands.push({ pe, ...o, item });
    }
  }
  cands.sort((x, y) => (y.e - y.s) - (x.e - x.s) || x.s - y.s);
  const aceitas = [];
  for (const c of cands) {
    if (aceitas.some((o) => c.s < o.e && c.e > o.s && !(o.s === c.s && o.e === c.e))) continue;
    aceitas.push(c);
  }
  return aceitas.sort((x, y) => x.s - y.s);
}

/* as listas de gente de uma linha: [{ lado, a, b, modo, exclusiva, cortada }] */
function listasDaLinha(secao, linha) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  const out = [];
  if (secao === T.veto.secao && linha.startsWith(T.veto.abre)) {
    const ia = linha.indexOf(T.veto.aqui), iF = linha.indexOf(T.veto.fora);
    if (ia >= 0) {
      const a = ia + T.veto.aqui.length, b = iF > ia ? iF : linha.length;
      out.push({ lado: "aqui", a, b, modo: "virgula", exclusiva: true, cortada: linha.slice(a, b).includes(T.veto.cortada) });
    } else if (linha.includes(T.veto.ninguem)) {
      const a = linha.indexOf(T.veto.ninguem);
      out.push({ lado: "aqui", a, b: a, exclusiva: true, cortada: false, ninguem: true });
    }
    if (iF >= 0) out.push({ lado: "fora", a: iF + T.veto.fora.length, b: linha.length, modo: "virgula" });
    return out;
  }
  if (secao === T.ausentes.secao) {
    for (const m of T.ausentes.marcas) {
      const i = linha.indexOf(" " + m);
      if (i > 0) { out.push({ lado: "fora", a: 0, b: i, modo: "ausentes", linhaInteira: true }); break; }
    }
    return out;
  }
  if (T.aqui.includes(secao)) out.push({ lado: "aqui", a: 0, b: linha.length, modo: "emCena" });
  if (T.sujeito.includes(secao)) out.push({ lado: "aqui", a: 0, b: linha.length, soNoComeco: true, linhaInteira: true });
  return out;
}

/* tira um ITEM inteiro de uma lista (o nome, o aposto, o rótulo) e um separador vizinho; nunca corta dentro dele.
   Na lista de quem não está, o lugar dito uma vez para um grupo («Ilse, Odo (no moinho)») fica com quem sobra. */
function tirarOItem(linha, L, item) {
  const itens = itensDe(linha, L.a, L.b, L.modo) || [];
  const k = itens.findIndex((it) => it.s === item.s);
  if (k < 0) return linha;
  const it = itens[k], ant = itens[k - 1], prox = itens[k + 1];
  if (L.lado === "fora" && it.temRotulo && ant && !ant.temRotulo) return linha.slice(0, ant.nomeFim) + linha.slice(it.nomeFim);
  if (prox) return linha.slice(0, it.s) + linha.slice(prox.s);
  if (ant) return linha.slice(0, ant.fim) + linha.slice(it.fim);
  return linha.slice(0, it.s) + linha.slice(it.fim);
}

/* as palavras de uma coisa, para achá-la numa linha de oferta (a grafia da tabela e a dita: «pão», «pães») */
function palavrasDaCoisa(coisa) {
  const k = plano(coisa).trim().replace(/\s+/g, " ").replace(/^(o|a|os|as|um|uma|uns|umas) /, "");
  if (!k) return [];
  const raiz = k.length > 3 ? k.replace(/(oes|aes|ens|s)$/, "") : k;
  return [...new Set([k, raiz].filter((x) => x.length >= 2))];
}
function nomeiaACoisa(linha, coisa) {
  const L = " " + plano(linha).replace(/\s+/g, " ") + " ";
  return palavrasDaCoisa(coisa).some((w) => new RegExp(`\\s${w}(s|es|oes|aes|ens)?\\s`).test(L));
}
export function linhasSemACoisa(linhas, coisas) {
  const cs = arr(coisas).map(str).map((c) => c.trim()).filter(Boolean);
  return arr(linhas).filter((l) => !cs.some((c) => nomeiaACoisa(l, c)));
}

/* o registro do console («[a pauta] {…}»), como o do ouvido: é por ele que a bancada conta as contradições de cada
   turno. `marca` é a cabeça da linha, que a bancada procura. */
export const O_REGISTRO_DA_PAUTA = Object.freeze({ marca: "[a pauta]" });
export function oRegistroDaPauta(contradicoes) {
  try { return `${O_REGISTRO_DA_PAUTA.marca} ${JSON.stringify({ contradicoes: arr(contradicoes) })}`; } catch { return `${O_REGISTRO_DA_PAUTA.marca} {"contradicoes":[]}`; }
}

/* ============================================================ */
export function aConferenciaDaPauta(pauta, ctx) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  const vazio = { contradicoes: [], pauta };
  try {
    if (!ehObj(pauta)) return vazio;
    const c = ehObj(ctx) ? ctx : {};
    const pessoas = catalogo([["aqui", c.aqui], ["fora", c.fora], ["oferece", c.oferece], ["conhecido", c.conhecidos]]);
    const nega = arr(c.nega).map(str).map((x) => x.trim()).filter(Boolean);
    const achados = [];
    const p = {};
    for (const [k, v] of Object.entries(pauta)) p[k] = Array.isArray(v) ? [...v] : v;
    /* 1. a coisa negada: nenhuma secção de oferta a nomeia */
    if (nega.length) {
      for (const sec of T.ofertas) {
        if (!Array.isArray(p[sec])) continue;
        const ficam = [];
        for (const l of p[sec]) {
          const coisa = nega.find((x) => nomeiaACoisa(l, x));
          if (coisa) achados.push({ tipo: "negadoComOferta", coisa, secao: sec }); else ficam.push(l);
        }
        if (ficam.length) p[sec] = ficam; else delete p[sec];
      }
    }
    if (!pessoas.length) return { contradicoes: achados, pauta: p };
    /* 2. as listas de gente: quem aparece em cada lado */
    const ler = () => {
      const vistos = [];
      for (const [sec, linhas] of Object.entries(p)) {
        if (!Array.isArray(linhas)) continue;
        linhas.forEach((linha, i) => {
          if (typeof linha !== "string") return;
          for (const L of listasDaLinha(sec, linha)) for (const o of quemApareceNaLista(linha, L, pessoas)) vistos.push({ sec, i, L, ...o });
        });
      }
      return vistos;
    };
    const tirar = (v) => {
      const linha = p[v.sec][v.i];
      if (v.L.linhaInteira) { p[v.sec] = p[v.sec].filter((_, j) => j !== v.i); return; }
      let nova = tirarOItem(linha, v.L, v.item);
      if (v.sec === T.veto.secao && nova.startsWith(T.veto.abre)) {
        /* a lista que ficou vazia: «aqui estão só:» vira «aqui não há ninguém além de mim»; «não estão aqui:» sai */
        const ia = nova.indexOf(T.veto.aqui), iF = nova.indexOf(T.veto.fora);
        if (iF >= 0 && !nova.slice(iF + T.veto.fora.length).trim()) nova = nova.slice(0, iF);
        if (ia >= 0) { const b = nova.indexOf(T.veto.fora) > ia ? nova.indexOf(T.veto.fora) : nova.length; if (!nova.slice(ia + T.veto.aqui.length, b).replace(/[,\s]/g, "")) nova = nova.slice(0, ia) + T.veto.ninguem + nova.slice(b); }
      }
      p[v.sec] = p[v.sec].map((l, j) => (j === v.i ? nova : l)).filter((l) => str(l).trim());
    };
    /* os reparos tiram um nome de cada vez e releem (os índices mudam) */
    for (let volta = 0; volta < 40; volta++) {
      const vistos = ler();
      const aquiNaPauta = new Set(vistos.filter((v) => v.L.lado === "aqui").map((v) => v.pe.chave));
      const foraNaPauta = new Set(vistos.filter((v) => v.L.lado === "fora").map((v) => v.pe.chave));
      const presente = (pe) => pe.lados.has("aqui") || pe.lados.has("oferece");
      let feito = false;
      for (const v of vistos) {
        const pe = v.pe;
        /* 13/12 (Pacote AN): o homônimo exato é dúvida — o texto não diz de qual dos dois é a ocorrência */
        if (pe.duvida) continue;
        if (v.L.lado === "fora" && presente(pe)) { achados.push({ tipo: "aquiNaListaDeFora", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }
        if (v.L.lado === "aqui" && !presente(pe) && pe.lados.has("fora")) { achados.push({ tipo: "foraNaListaDeAqui", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }
        if (v.L.lado === "aqui" && aquiNaPauta.has(pe.chave) && foraNaPauta.has(pe.chave) && !presente(pe)) { achados.push({ tipo: "presenteEAusente", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }      }
      if (feito) continue;
      /* o mesmo nome dos dois lados, sem a presença dizer de quem é: a lista de quem não está ganha (o mais seguro) */
      const dos2 = vistos.find((v) => !v.pe.duvida && v.L.lado === "aqui" && aquiNaPauta.has(v.pe.chave) && foraNaPauta.has(v.pe.chave));
      if (dos2) { achados.push({ tipo: "presenteEAusente", quem: dos2.pe.nome, secao: dos2.sec }); tirar(dos2); continue; }
      /* 15/12 (Pacote AR): na lista de quem não está, o nome pelo qual quem está aqui também responde */
      const ar = oAusenteQueOPresenteResponde(p, pessoas);
      if (ar) { achados.push({ tipo: O_NOME_DITO_E_QUEM_ESTA.tipo, quem: ar.quem, secao: ar.sec }); tirar(ar); continue; }
      break;
    }
    /* 2b. (Pacote AU) o rumo ao lado de quem está: a cena que diz aqui quem a presença não põe aqui sai do rumo */
    /* só com a presença dita (quem está aqui): sem ela, não há contra o que ler o rumo */
    if (Array.isArray(p[O_RUMO_E_QUEM_ESTA.secao]) && arr(c.aqui).length + arr(c.oferece).length > 0) {
      const foraNaPauta = new Set(ler().filter((v) => v.L.lado === "fora").map((v) => v.pe.chave));
      const presenteR = (pe) => pe.lados.has("aqui") || pe.lados.has("oferece");
      const ficam = [];
      for (const linha of p[O_RUMO_E_QUEM_ESTA.secao]) {
        if (typeof linha !== "string") { ficam.push(linha); continue; }
        let nova = linha;
        for (const pe of pessoas) {
          if (pe.duvida || presenteR(pe)) continue;
          const poe = oRumoPoe(nova, pe);
          const longe = pe.lados.has("fora") || foraNaPauta.has(pe.chave);
          if (!poe || (poe === "chega" && !longe)) continue;
          achados.push({ tipo: "rumoComQuemNaoEsta", quem: pe.nome, secao: O_RUMO_E_QUEM_ESTA.secao });
          nova = oRumoSemACena(nova);
          if (!nova) break;
        }
        if (nova) ficam.push(nova);
      }
      if (ficam.length) p[O_RUMO_E_QUEM_ESTA.secao] = ficam; else delete p[O_RUMO_E_QUEM_ESTA.secao];
    }
    /* 3. a lista exclusiva, inteira, com quem a presença única põe aqui e quem a tela oferece aqui */
    const ofertas = pessoas.filter((pe) => pe.lados.has("oferece") || (pe.lados.has("aqui") && !pe.lados.has("fora")));
    if (ofertas.length && Array.isArray(p[T.veto.secao])) {
      const i = p[T.veto.secao].findIndex((l) => typeof l === "string" && l.startsWith(T.veto.abre));
      if (i >= 0) {
        let linha = p[T.veto.secao][i];
        for (const pe of ofertas) {
          const L = listasDaLinha(T.veto.secao, linha).find((x) => x.lado === "aqui");
          if (!L || L.cortada || quemApareceNaLista(linha, L, pessoas).some((o) => o.pe === pe || o.pe.chave === pe.chave)) continue;
          achados.push({ tipo: "faltaNaListaSo", quem: pe.nome, secao: T.veto.secao });
          const dito = pe.rotulo ? T.rotulo.replace("{nome}", pe.nome).replace("{rotulo}", pe.rotulo) : pe.nome;
          linha = L.ninguem
            ? linha.slice(0, L.a) + T.veto.aqui + dito + linha.slice(L.a + T.veto.ninguem.length)
            : (() => {
              /* antes de «quem atende …», que fecha a lista no molde do veto */
              const ia = linha.indexOf(T.veto.atende, L.a);
              const em = ia >= L.a && ia < L.b ? ia : L.b;
              return em < L.b ? linha.slice(0, em) + dito + ", " + linha.slice(em) : linha.slice(0, em) + (linha.slice(L.a, em).trim() ? ", " : "") + dito + linha.slice(em);
            })();
        }
        p[T.veto.secao] = p[T.veto.secao].map((l, j) => (j === i ? linha : l));
      }
    }
    return { contradicoes: achados, pauta: achados.length ? p : pauta };
  } catch { return vazio; }
}

/* ============================================================
   A PAUTA NÃO DIZ O MESMO FATO DUAS VEZES (15/12/2026, Pacote AQ do lote da 21.ª, «a pauta que cabe»)

   A pauta de um turno tem teto (pauta.js, TETO_DA_PAUTA) e corta pela prio. Num turno calmo de conversa ela chegava
   cheia só com o que tem prio até ~2,25, e ficava de fora o que conduz a história. Medido em Node sobre os 32 estados
   da bancada, três turnos calmos cada (testes/medir-o-corte-da-pauta.mjs), o rumo ficava de fora em 45 de 96 turnos e
   o fecho em 39, o coração em todos os 42 que o tinham; e a pauta dizia o mesmo fato duas vezes, por órgãos
   diferentes, todo turno com o Mestre vivo:
     · `mao` — A MÃO (de ferro: a-mao-do-turno.js) abre por «nada mudou de mão» (ou «além do FATO, nada muda de
       mão»), e o NÃO PODE da ficha da cena (a-ficha-da-cena.js#A_FICHA_DA_CENA.mao) dizia de novo «dar-me coisa,
       tirar-me moedas … além do que já foi registrado»: 96 de 96 turnos calmos, 88 caracteres. O que o fecho da mão
       não diz é o preço, e é só isso que fica (`maoSemAMao`);
     · `emCena` — a linha EM CENA (2,477) punha quem está à vista, e o veto da cena (quem-esta-aqui.js#O_VETO_DA_CENA,
       no NÃO PODE) já dizia «aqui estão só: …» com as mesmas pessoas e os mesmos rótulos («Kael (moço da casa)»; «com
       você» é o «comigo» da lista). Sai da EM CENA o item que a lista diz igual (ou com mais); o resto da linha (o
       bicho, o que está à venda, o chão, os nomes à mão) fica;
     · `ausente` — a linha «Freya aparecer ou falar aqui: está noutro lugar» (a gente da história longe; quem a frase
       chamou e não está) e, no mesmo NÃO PODE, «…; não estão aqui: Freya Filho da Névoa (em Andar 1)». Em 109 das
       5.579 pautas gravadas pelas bancadas até hoje as duas vinham juntas. Sai a linha que só repete, quando toda a
       gente dela está na lista de quem não está e ela não diz lugar que a lista não diga.

   A REGRA DA DECISÃO (da pessoa, 15/12): nenhum veto perde conteúdo — o que sai é a repetição; se duas linhas dizem o
   mesmo, fica uma, na prio da mais alta (o fecho da mão é de ferro; o veto da cena vem antes da EM CENA e antes da
   linha dos ausentes no NÃO PODE). E a linha que fica tem de CHEGAR: a EM CENA e a linha dos ausentes só cedem o
   item se o veto da cena entra no texto mesmo com a cabeça mais longa (turno 99999, a régua de pauta.js#cederNaCena);
   se o veto da cena não entra, nada sai. A decisão é da estrutura do turno (o fecho da mão na secção dela, as listas
   pelos moldes dos donos, a pessoa pela identidade do catálogo de cima), nunca de palavra da sessão. A linha do veto
   da cena não é tocada.

     aPautaSemRepeticao(pauta, ctx) → { repetidos: [{ tipo, secao, ... }], pauta }
       ctx — o mesmo da conferência (aqui, fora, conhecidos), para a pessoa da linha dos ausentes ser a da lista.
   ============================================================ */
export const A_PAUTA_SEM_REPETICAO = Object.freeze({
  mao: Object.freeze({ secao: "mao", fechos: Object.freeze(Object.values(A_MAO_DO_TURNO.mao)), veto: A_FICHA_DA_CENA.mao, fica: A_FICHA_DA_CENA.maoSemAMao }),
  emCena: Object.freeze({
    secao: "emCena",
    /* os separadores da linha (em-cena.js#linhaDe): os grupos por «; », os itens por « · », nunca dentro de parênteses;
       o grupo com «: » fora dos parênteses tem cabeça («à venda…:», «no chão:», «a quem não tem nome:») e não é gente */
    grupos: "; ", itens: " · ", cabeca: ": ",
    /* o trato de quem anda comigo: a EM CENA diz «com você», a lista do veto diz «comigo» */
    trato: Object.freeze([` (${EM_CENA_TRATO.comigo})`, ` (${O_VETO_DA_CENA.doGrupo})`]),
  }),
  ausente: Object.freeze({ semLugar: "noutro lugar", esta: Object.freeze(["está ", "estão "]) }),
  /* a cabeça mais longa que o turno pode ter: a linha que fica tem de entrar com ela */
  turnoMaisLongo: 99999,
  tipos: Object.freeze({
    maoDuasVezes: "o fecho da mão e o veto da ficha da cena dizem que nada muda de mão",
    emCenaNaLista: "a pessoa da EM CENA já está, igual, na lista de quem está do veto da cena",
    ausenteNaLista: "a linha de quem não está repete a lista de quem não está do veto da cena",
  }),
});

/* corta em partes no separador, fora dos parênteses */
function partesFora(linha, sep) {
  const out = [];
  let ini = 0, fundo = 0;
  for (let k = 0; k < linha.length; k++) {
    const ch = linha[k];
    if (ch === "(") fundo++;
    else if (ch === ")") fundo = Math.max(0, fundo - 1);
    else if (!fundo && linha.startsWith(sep, k)) { out.push(linha.slice(ini, k)); ini = k + sep.length; k += sep.length - 1; }
  }
  out.push(linha.slice(ini));
  return out;
}

/* a linha do veto da cena e o índice dela no NÃO PODE, ou null */
function oVetoDaCenaNa(p) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  const ls = Array.isArray(p[T.veto.secao]) ? p[T.veto.secao] : [];
  const i = ls.findIndex((l) => typeof l === "string" && l.startsWith(T.veto.abre));
  return i >= 0 ? { i, linha: ls[i] } : null;
}

/* o veto da cena entra no texto com a cabeça mais longa? */
function oVetoChega(p, linha) {
  try {
    const c = oCorteDaPauta(p, { turno: A_PAUTA_SEM_REPETICAO.turnoMaisLongo });
    return c.cand.some((x) => x.secao === A_PAUTA_QUE_NAO_SE_CONTRADIZ.veto.secao && x.texto === linha && x.dentro);
  } catch { return false; }
}

export function aPautaSemRepeticao(pauta, ctx) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ, R = A_PAUTA_SEM_REPETICAO;
  const vazio = { repetidos: [], pauta };
  try {
    if (!ehObj(pauta)) return vazio;
    const c = ehObj(ctx) ? ctx : {};
    const achados = [];
    const p = {};
    for (const [k, v] of Object.entries(pauta)) p[k] = Array.isArray(v) ? [...v] : v;

    /* 1. a mão: o fecho de ferro já diz que nada muda de mão — do veto da ficha fica o preço */
    const fecho = Array.isArray(p[R.mao.secao]) ? p[R.mao.secao][0] : null;
    if (typeof fecho === "string" && R.mao.fechos.includes(fecho) && Array.isArray(p[T.veto.secao]) && p[T.veto.secao].includes(R.mao.veto)) {
      p[T.veto.secao] = p[T.veto.secao].map((l) => (l === R.mao.veto ? R.mao.fica : l)).filter((l, i, a) => a.indexOf(l) === i);
      achados.push({ tipo: "maoDuasVezes", secao: T.veto.secao });
    }

    /* o veto da cena, e só se ele chega ao texto */
    const veto = oVetoDaCenaNa(p);
    if (!veto || !oVetoChega(p, veto.linha)) return { repetidos: achados, pauta: achados.length ? p : pauta };
    const listas = listasDaLinha(T.veto.secao, veto.linha);

    /* 2. a EM CENA: sai o item que a lista de quem está diz igual */
    const aqui = listas.find((L) => L.lado === "aqui" && !L.ninguem);
    const itensAqui = aqui ? (itensDe(veto.linha, aqui.a, aqui.b, aqui.modo) || []).map((it) => veto.linha.slice(it.s, it.fim).trim()).filter(Boolean) : [];
    const comTrato = (x) => (x.endsWith(R.emCena.trato[0]) ? x.slice(0, -R.emCena.trato[0].length) + R.emCena.trato[1] : x);
    if (itensAqui.length && Array.isArray(p[R.emCena.secao])) {
      const nova = [];
      for (const linha of p[R.emCena.secao]) {
        if (typeof linha !== "string") { nova.push(linha); continue; }
        const grupos = partesFora(linha, R.emCena.grupos).map((g) => {
          if (partesFora(g, R.emCena.cabeca).length > 1) return g;
          const fica = partesFora(g, R.emCena.itens).filter((it) => {
            const ja = itensAqui.includes(comTrato(it.trim()));
            if (ja) achados.push({ tipo: "emCenaNaLista", secao: R.emCena.secao, item: it.trim() });
            return !ja;
          });
          return fica.join(R.emCena.itens);
        }).filter((g) => g.trim());
        const l = grupos.join(R.emCena.grupos);
        if (l.trim()) nova.push(l);
      }
      if (nova.length) p[R.emCena.secao] = nova; else delete p[R.emCena.secao];
    }

    /* 3. a linha dos ausentes: sai se toda a gente dela está na lista de quem não está, e ela não diz lugar a mais */
    const fora = listas.find((L) => L.lado === "fora");
    const pessoas = catalogo([["aqui", c.aqui], ["fora", c.fora], ["conhecido", c.conhecidos]]);
    if (fora && pessoas.length) {
      const naLista = quemApareceNaLista(veto.linha, fora, pessoas).filter((o) => !o.pe.duvida).map((o) => o.pe);
      const trechoFora = plano(veto.linha.slice(fora.a, fora.b));
      p[T.veto.secao] = p[T.veto.secao].filter((linha, j) => {
        if (j <= veto.i || typeof linha !== "string") return true;
        const L = listasDaLinha(T.veto.secao, linha).find((x) => x.lado === "fora" && x.linhaInteira);
        if (!L) return true;
        const itens = itensDe(linha, L.a, L.b, L.modo) || [];
        const quem = quemApareceNaLista(linha, L, pessoas);
        if (!itens.length || quem.length !== itens.length || quem.some((o) => o.pe.duvida || !naLista.includes(o.pe))) return true;
        /* o lugar que a linha diz: «está noutro lugar» não diz nenhum; «está na Forja» tem de estar na lista */
        const cauda = linha.slice(L.b);
        const dois = cauda.indexOf(": ");
        const onde = dois >= 0 ? cauda.slice(dois + 2).trim() : "";
        const semEsta = R.ausente.esta.reduce((a, e) => (a.startsWith(e) ? a.slice(e.length) : a), onde);
        const diz = !onde || onde.includes(R.ausente.semLugar) || trechoFora.includes(plano(semEsta).trim());
        if (!diz) return true;
        achados.push({ tipo: "ausenteNaLista", secao: T.veto.secao, quem: quem.map((o) => o.pe.nome) });
        return false;
      });
    }
    return { repetidos: achados, pauta: achados.length ? p : pauta };
  } catch { return vazio; }
}

/* ============================================================
   O NOME DITO E QUEM ESTÁ AQUI (15/12/2026, Pacote AR do lote da 21.ª, a 33.ª sessão)

   No Balcão do Degrau, com o guardião na sala, o mesmo pedido levou ao Narrador «aqui estão só: …, Kolvar Cinza-Antiga
   (a Chave Viva; guarda este andar)» e «[PROCURA — RESOLVIDA PELO SISTEMA] Kolvar NÃO está aqui…». Pela identidade
   eram duas pessoas (o «Kolvar» da espinha estava mesmo longe); pelo nome DITO eram uma só — e a regra de mesa
   (quem-esta-aqui.js#quemONomeDiz) diz que, para o mesmo nome dito, quem está ganha de quem não está. O Narrador lê
   «Kolvar» e vê o guardião. Duas metades:
     · numa lista de quem não está (o veto da cena, a linha de quem não está), o ITEM cujo nome dito responde por
       alguém que a presença única põe aqui (ou a tela oferece) sai — o presente ganha. O homônimo EXATO (a mesma
       chave dos dois lados) continua a ser dúvida e não sai (13/12, Pacote AN);
     · o envelope da procura não é secção da pauta (vai na nota do turno): aProcuraNaConferencia o confere contra a
       mesma presença, e tira-o da nota quando o nome que ele diz não estar aqui responde por quem está.

     aProcuraNaConferencia(procura, nota, ctx) → { contradicoes, nota }
       procura — { nome, desfecho, outroSitio?, envelope } (o resultado de procura.js#procurarPessoa, com o envelope
                 que foi à nota); ctx — { aqui: [nome | { nome }], oferece: [{ nome }] }.
   Puro; lixo e null devolvem a nota como veio. Provado em testes/teste-o-nome-dito-e-quem-esta-aqui.mjs.
   ============================================================ */
export const O_NOME_DITO_E_QUEM_ESTA = Object.freeze({
  tipo: "ausenteQueOPresenteResponde",
  rotulo: "na lista de quem não está (ou no envelope da procura), um nome pelo qual quem está aqui também responde",
  secaoDaProcura: "procura",
});
/* quem, dos presentes, responde pelo nome dito — "" se ninguém (dois presentes: o primeiro deles, a dúvida é «qual?») */
function oPresenteQueResponde(dito, presentes) {
  try {
    const nomes = arr(presentes).map(nomeDe).filter(Boolean);
    if (!str(dito).trim() || !nomes.length) return "";
    const r = quemONomeDiz(str(dito), { aqui: nomes });
    if (r.estado === "aqui") return str(r.nome);
    if (r.estado === "qual") return str(arr(r.opcoes)[0]);
    return "";
  } catch { return ""; }
}
/* o primeiro item de uma lista «fora» da pauta cujo nome dito responde por um presente (e não é o nome de um presente) */
function oAusenteQueOPresenteResponde(p, pessoas) {
  const presentes = arr(pessoas).filter((pe) => !pe.duvida && !pe.lados.has("fora") && (pe.lados.has("aqui") || pe.lados.has("oferece")));
  if (!presentes.length) return null;
  const chaves = new Set(presentes.map((pe) => pe.chave));
  for (const [sec, linhas] of Object.entries(p)) {
    if (!Array.isArray(linhas)) continue;
    for (let i = 0; i < linhas.length; i++) {
      const linha = linhas[i];
      if (typeof linha !== "string") continue;
      for (const L of listasDaLinha(sec, linha)) {
        if (L.lado !== "fora") continue;
        for (const item of itensDe(linha, L.a, L.b, L.modo) || []) {
          const dito = linha.slice(item.s, item.nomeFim).trim();
          const chave = plano(dito.split(",")[0]).trim().replace(/\s+/g, " ");
          if (!chave || chaves.has(chave)) continue;
          if (oPresenteQueResponde(dito, presentes.map((pe) => pe.nome))) return { sec, i, L, item, quem: dito };
        }
      }
    }
  }
  return null;
}
export function aProcuraNaConferencia(procura, nota, ctx) {
  const n = str(nota);
  const vazio = { contradicoes: [], nota: n };
  try {
    const r = ehObj(procura) ? procura : null;
    const env = r ? str(r.envelope) : "";
    if (!r || !env || !n.includes(env) || !aProcuraDizQueNaoEsta(r)) return vazio;
    const c = ehObj(ctx) ? ctx : {};
    const quem = oPresenteQueResponde(str(r.nome), [...arr(c.aqui), ...arr(c.oferece)]);
    if (!quem) return vazio;
    const k = n.indexOf(env);
    /* o envelope sai com a quebra de linha que o juntava aos vizinhos; o resto da nota fica como estava */
    const limpa = [n.slice(0, k).replace(/\n$/, ""), n.slice(k + env.length).replace(/^\n/, "")].filter(Boolean).join("\n");
    return { contradicoes: [{ tipo: O_NOME_DITO_E_QUEM_ESTA.tipo, quem: str(r.nome), presente: quem, secao: O_NOME_DITO_E_QUEM_ESTA.secaoDaProcura }], nota: limpa };
  } catch { return vazio; }
}

/* A LINHA DE UM TURNO E A PRESENÇA DE AGORA (15/12, Pacote AR). O canal de um turno (motor/pauta-do-turno.js,
   PAUTA_DE_UM_TURNO) guarda linhas escritas ANTES do passo — a gente da história que estava longe quando a frase foi
   lida na estrada («Mercy aparecer ou falar aqui: está noutro lugar») chegava à pauta da chegada, onde «Mercy Quintus»
   está. A linha é conferida com a presença de AGORA: o item de quem não está cujo nome dito responde por quem está sai
   (a linha inteira, se era dele só). O mesmo critério da conferência (oAusenteQueOPresenteResponde).
     semQuemEstaAquiNasLinhas(linhas, ctx) → as linhas; ctx — { aqui: [nome | { nome }], oferece: [{ nome }] } */
export function semQuemEstaAquiNasLinhas(linhas, ctx) {
  const L0 = arr(linhas);
  try {
    const c = ehObj(ctx) ? ctx : {};
    const pessoas = catalogo([["aqui", c.aqui], ["oferece", c.oferece]]);
    if (!pessoas.length || !L0.length) return L0;
    const sec = A_PAUTA_QUE_NAO_SE_CONTRADIZ.veto.secao;
    let p = { [sec]: [...L0] };
    for (let volta = 0; volta < 40; volta++) {
      const ar = oAusenteQueOPresenteResponde(p, pessoas);
      if (!ar) break;
      const linha = p[sec][ar.i];
      const nova = ar.L.linhaInteira ? "" : tirarOItem(linha, ar.L, ar.item);
      p = { [sec]: p[sec].map((l, j) => (j === ar.i ? nova : l)).filter((l) => str(l).trim()) };
    }
    return p[sec].length === L0.length && p[sec].every((l, j) => l === L0[j]) ? L0 : p[sec];
  } catch { return L0; }
}
