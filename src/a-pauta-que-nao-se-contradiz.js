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

   PURO E DETERMINÍSTICO. Lixo e null não estouram (a pauta volta como veio). Provado em
   testes/teste-a-pauta-que-nao-se-contradiz.mjs; ligado no motor (motor/pauta-do-turno.js, no fim de
   aPautaDoTurno, dentro de calou) e conferido na bancada em todo turno de todo caso.
   ============================================================ */
import { O_VETO_DA_CENA } from "./quem-esta-aqui.js";
import { A_GENTE_DA_HISTORIA_LONGE, QUEM_NAO_ESTA } from "./a-ficha-da-cena.js";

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
  /* o rótulo de quem entra na lista exclusiva pelo reparo, quando quem chama não deu um */
  rotulo: "{nome} ({rotulo})",
  tipos: Object.freeze({
    presenteEAusente: "o mesmo nome numa lista de quem está e numa de quem não está",
    foraNaListaDeAqui: "na lista de quem está, quem a presença única sabe noutro lugar",
    aquiNaListaDeFora: "na lista de quem não está, quem a presença única põe aqui (ou a tela oferece)",
    faltaNaListaSo: "a lista de quem está só, inteira, sem quem a tela oferece aqui",
    negadoComOferta: "o preço, o vendedor ou a oferta de uma coisa cuja venda o fato do turno recusou",
  }),
});

/* ---------------- OS NOMES QUE O SISTEMA CONHECE ----------------
   Cada pessoa: as palavras do nome (antes da vírgula do aposto) e o primeiro nome, quando é de uma só. */
function catalogo(listas) {
  const pessoas = [];
  for (const [lado, lista] of listas) {
    for (const x of arr(lista)) {
      const nome = nomeDe(x);
      if (!nome) continue;
      const chave = plano(nome.split(",")[0]).trim().replace(/\s+/g, " ");
      if (!chave) continue;
      let p = pessoas.find((y) => y.chave === chave);
      if (!p) { p = { nome, chave, inteiro: plano(nome).trim(), primeiro: chave.split(" ")[0], lados: new Set(), rotulo: ehObj(x) ? str(x.rotulo).trim() : "" }; pessoas.push(p); }
      p.lados.add(lado);
    }
  }
  const conta = new Map();
  for (const p of pessoas) conta.set(p.primeiro, (conta.get(p.primeiro) || 0) + 1);
  for (const p of pessoas) p.soPrimeiro = p.primeiro.length >= A_PAUTA_QUE_NAO_SE_CONTRADIZ.primeiroMinimo && conta.get(p.primeiro) === 1 && p.primeiro !== p.chave;
  return pessoas;
}

/* onde a pessoa aparece no trecho [a, b) da linha: [{ s, e }] (índices do texto) */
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

/* as listas de gente de uma linha: [{ lado, a, b, exclusiva, cortada }] */
function listasDaLinha(secao, linha) {
  const T = A_PAUTA_QUE_NAO_SE_CONTRADIZ;
  const out = [];
  if (secao === T.veto.secao && linha.startsWith(T.veto.abre)) {
    const ia = linha.indexOf(T.veto.aqui), iF = linha.indexOf(T.veto.fora);
    if (ia >= 0) {
      const a = ia + T.veto.aqui.length, b = iF > ia ? iF : linha.length;
      out.push({ lado: "aqui", a, b, exclusiva: true, cortada: linha.slice(a, b).includes(T.veto.cortada) });
    } else if (linha.includes(T.veto.ninguem)) {
      const a = linha.indexOf(T.veto.ninguem);
      out.push({ lado: "aqui", a, b: a, exclusiva: true, cortada: false, ninguem: true });
    }
    if (iF >= 0) out.push({ lado: "fora", a: iF + T.veto.fora.length, b: linha.length });
    return out;
  }
  if (secao === T.ausentes.secao) {
    for (const m of T.ausentes.marcas) {
      const i = linha.indexOf(" " + m);
      if (i > 0) { out.push({ lado: "fora", a: 0, b: i, linhaInteira: true }); break; }
    }
    return out;
  }
  if (T.aqui.includes(secao)) out.push({ lado: "aqui", a: 0, b: linha.length });
  if (T.sujeito.includes(secao)) out.push({ lado: "aqui", a: 0, b: linha.length, soNoComeco: true, linhaInteira: true });
  return out;
}

/* tira [s, e) de uma lista separada por vírgula: o rótulo «(…)» que vem logo depois, e uma vírgula vizinha */
function tirarDaLista(linha, s, e, a, b, comRotulo) {
  let fim = e;
  if (comRotulo && linha[fim] === " " && linha[fim + 1] === "(") { const f = linha.indexOf(")", fim); if (f > 0 && f < b) fim = f + 1; }
  if (linha.slice(fim, fim + 2) === ", " && fim + 2 <= b) return linha.slice(0, s) + linha.slice(fim + 2);
  if (s - 2 >= a && linha.slice(s - 2, s) === ", ") return linha.slice(0, s - 2) + linha.slice(fim);
  return linha.slice(0, s) + linha.slice(fim);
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
          for (const L of listasDaLinha(sec, linha)) for (const pe of pessoas) for (const o of ondeAparece(linha, pe, L.a, L.b)) if (!L.soNoComeco || o.s === L.a) vistos.push({ sec, i, L, pe, ...o });
        });
      }
      return vistos;
    };
    const tirar = (v) => {
      const linha = p[v.sec][v.i];
      if (v.L.linhaInteira) { p[v.sec] = p[v.sec].filter((_, j) => j !== v.i); return; }
      let nova = tirarDaLista(linha, v.s, v.e, v.L.a, v.L.b, v.L.lado === "aqui");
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
        if (v.L.lado === "fora" && presente(pe)) { achados.push({ tipo: "aquiNaListaDeFora", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }
        if (v.L.lado === "aqui" && !presente(pe) && pe.lados.has("fora")) { achados.push({ tipo: "foraNaListaDeAqui", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }
        if (v.L.lado === "aqui" && aquiNaPauta.has(pe.chave) && foraNaPauta.has(pe.chave) && !presente(pe)) { achados.push({ tipo: "presenteEAusente", quem: pe.nome, secao: v.sec }); tirar(v); feito = true; break; }
      }
      if (feito) continue;
      /* o mesmo nome dos dois lados, sem a presença dizer de quem é: a lista de quem não está ganha (o mais seguro) */
      const dos2 = vistos.find((v) => v.L.lado === "aqui" && aquiNaPauta.has(v.pe.chave) && foraNaPauta.has(v.pe.chave));
      if (dos2) { achados.push({ tipo: "presenteEAusente", quem: dos2.pe.nome, secao: dos2.sec }); tirar(dos2); continue; }
      break;
    }
    /* 3. a lista exclusiva, inteira, com quem a presença única põe aqui e quem a tela oferece aqui */
    const ofertas = pessoas.filter((pe) => pe.lados.has("oferece") || (pe.lados.has("aqui") && !pe.lados.has("fora")));
    if (ofertas.length && Array.isArray(p[T.veto.secao])) {
      const i = p[T.veto.secao].findIndex((l) => typeof l === "string" && l.startsWith(T.veto.abre));
      if (i >= 0) {
        let linha = p[T.veto.secao][i];
        for (const pe of ofertas) {
          const L = listasDaLinha(T.veto.secao, linha).find((x) => x.lado === "aqui");
          if (!L || L.cortada || ondeAparece(linha, pe, L.a, L.b).length) continue;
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
