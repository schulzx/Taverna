/* ============================================================
   O BALANÇO DO TURNO (02/12/2026, Pacote B do lote da 21.ª sessão)
   src/motor/o-balanco-do-turno.js

   A lei da casa: «tudo pelo sistema; o Narrador só recebe fatos e narra».
   Para a TROCA isto está construído: a mão do turno (a-mao-do-turno.js)
   compara dois retratos da mão e põe na pauta «nada mais muda de mão», e o
   conferente (o-conferente-da-prosa.js) poda o que a prosa afirmou e o
   sistema não fez. Para o LUGAR, a GENTE e a QUEST não havia nada
   equivalente, e a 21.ª sessão jogada viu cinco vezes em 47 turnos a prosa
   executar o que o sistema não executou: chegar à cidade de onde a ficha
   não saiu, pôr a falar e a dar missão quem estava noutra cidade, entregar
   três vezes um menino que nunca saiu de onde estava, e responder com
   invenção onde andava a pessoa da quest (o save sabia).

   A CLASSE: a frase pede algo que muda o lugar, a companhia ou o passo da
   quest, o sistema não faz, e ninguém diz ao Narrador que não aconteceu.

   O ÓRGÃO: a rede por baixo de todas as portas. Dois retratos do mundo
   (oRetratoDoMundo) — antes da fase do sistema (a frase acabou de chegar) e
   depois dela (o Narrador vai ser chamado) — e a leitura da frase pelo
   ouvido (a família, as pessoas marcadas com o estado delas: aqui, longe,
   morta; o nome que ninguém conhece). Do que a frase pediu contra o que o
   estado mostra sai, numa secção de ferro da pauta de um turno («DE FATO»,
   na primeira pessoa como o resto da pauta):
     · LUGAR — pediu um lugar (um nome do mapa ou um sítio daqui, depois de
       uma preposição de rumo; ou «onde X está»), e o lugar não mudou nem é
       aquele: «quis ir para X e não fui: continuo …»;
     · GENTE — falou ou agiu com quem o estado diz noutro lugar, morto, ou
       com um nome que ninguém aqui tem: «X não está aqui (anda …): nada do
       que eu disse ou fiz chegou a X»;
     · COMPANHIA — quis levar W a V (uma pessoa por objeto, outra depois de
       uma preposição de rumo), e W não está comigo, ou V não está aqui;
     · PARADEIRO — falou ou perguntou por alguém que o sistema conhece e não
       está em cena: onde anda, PELO QUE O HERÓI SABE (a abertura, a quest,
       quem o conheceu onde: a-proposta-da-frase.js#oQueSeSabeDaPessoa), ou
       que ninguém aqui sabe;
   e os vetos (naoPode) que acompanham cada uma, a linha de tela em fala de
   mesa quando o sistema ficou calado neste turno, o que a conferência da
   prosa precisa (o-conferente-da-prosa.js#conferirOBalanco), e o livro do
   que continua a não ser verdade nos turnos seguintes (o veto vive `vida`
   turnos, pelo andarOsVetos do Juiz, e só enquanto o estado o confirma).

   A decisão sai da comparação de retratos e da ESTRUTURA da leitura: a
   família que o ouvido deu, o estado de cada pessoa marcada e a preposição
   que a antecede. NENHUMA lista de verbos ou de frases: as palavras desta
   tabela são preposições, artigos e as molduras que tiram o ato do agora
   (o plano, a lembrança). Se nada foi pedido que o estado desminta, a saída
   é vazia e a pauta não ganha uma linha.

   Nenhum bloco estático: é o canal de um turno (PAUTA_DE_UM_TURNO), dentro
   do TETO_DA_PAUTA. Nenhuma chamada de IA, nenhum estado escrito.
   PURO E DETERMINÍSTICO; nada que entra é mutado; `null` e lixo dão o vazio.
   Provado em testes/teste-o-balanco-do-turno.mjs.
   ============================================================ */
import { ligarACena, oOuvido } from "../o-ouvido.js";
import { aCenaDoOuvido } from "./a-cena-do-ouvido.js";
import { oQueSeSabeDaPessoa } from "./a-proposta-da-frase.js";
import { progressoDaViagem } from "../viagem.js";
import { emOLugar } from "../a-ficha-da-cena.js";
import { UMA_PORTA_SO } from "./uma-porta-so.js";
import { quemONomeDiz } from "../quem-esta-aqui.js";

/* ---------------- A TABELA ----------------
   `secao`: a secção da pauta de um turno (pauta.js, SECOES: «DE FATO», de
   ferro nas duas primeiras linhas). `teto`: as linhas da secção, o corte de
   cada uma (190: o pior caso de duas linhas de ferro é ~410 dos 1.400), os
   vetos novos por turno, a vida do veto no livro e quantos o livro guarda.
   `familias`: a família da leitura do ouvido que pode pedir cada coisa (a
   troca tem a porta única, e por isso não está em nenhuma). `rumo`: a
   preposição que faz do nome o destino; `endereco`: a que faz da pessoa a
   quem se fala ou com quem se age; `mencao`: a que faz dela assunto;
   `artigos`: o que se pula antes do nome; `adia`/`moldura`: o que tira o ato
   do agora (o plano, a lembrança, a hipótese). As linhas: {N} o nome, {D}
   o destino, {O} onde estou, {P} o paradeiro, {W}/{V} quem levo e a quem. */
export const O_BALANCO_DO_TURNO = Object.freeze({
  v: 1,
  secao: "balanco",
  teto: Object.freeze({ linhas: 3, chars: 190, vetos: 3, nome: 40, vida: 3, guardados: 6, minPalavra: 3 }),
  familias: Object.freeze({
    lugar: Object.freeze(["mover", "agir"]),
    pessoa: Object.freeze(["falar", "convencer", "agir", "mover", "lutar", "usar"]),
    soEndereco: Object.freeze(["falar", "convencer"]),
    entrega: Object.freeze(["agir", "mover", "usar"]),
    paradeiro: Object.freeze(["falar", "convencer", "perguntar_ao_mestre"]),
    desconhecido: Object.freeze(["falar", "convencer"]),
  }),
  rumo: Object.freeze(["para", "pra", "pro", "ate", "rumo", "ao", "aos", "a", "as"]),
  endereco: Object.freeze(["com", "para", "pra", "pro", "ate", "contra", "ao", "aos"]),
  /* «a»/«as» antes de pessoa: preposição quando a frase fala com ela, artigo quando age sobre ela */
  aAmbigua: Object.freeze(["a", "as"]),
  mencao: Object.freeze(["de", "do", "da", "dos", "das", "sobre", "acerca", "por", "pelo", "pela", "pelos", "pelas", "em", "no", "na", "nos", "nas", "sem", "que", "como", "esta", "anda", "mora", "fica"]),
  artigos: Object.freeze(["o", "os", "um", "uma", "meu", "minha", "meus", "minhas", "seu", "sua", "nosso", "nossa"]),
  palavraOnde: "onde",
  adia: Object.freeze(["amanha", "mais tarde", "um dia", "outro dia", "logo mais", "semana que vem", "mais adiante", "qualquer dia", "quando puder"]),
  moldura: Object.freeze(["lembro", "lembrar", "recordo", "recordar", "imagino", "imaginar", "penso", "pensar", "planejo", "planejar", "pretendo", "pretender", "sonho", "sonhar", "talvez"]),
  pontuacao: Object.freeze([",", ".", "!", "?", ";", ":"]),
  aspas: Object.freeze(['"', "—"]),
  linhas: Object.freeze({
    lugar: "quis ir {D} e não fui: continuo {O}",
    lugarPessoa: "quis ir até onde {N} está e não fui: continuo {O}; {N} {P}",
    pessoa: "{N} não está aqui ({P}): nada do que eu disse ou fiz chegou a {M}",
    morto: "{N} morreu: ninguém me responde por {M}",
    desconhecido: "ninguém aqui se chama {N}, e eu não conheço ninguém com esse nome",
    entregaSemW: "quis levar {W} {V}: {W} não está comigo ({P}), e a entrega não aconteceu",
    entregaSemV: "quis levar {W} {V}: {N} não está aqui ({P}), e a entrega não aconteceu",
    paradeiro: "{N}: {P}",
    /* A-T30/31: a pergunta deixa cair O PASSO do MOMENTO (SECOES_QUE_CEDEM.pergunta), e a quest não
       chega ao envelope por MISSÕES (a quest da biblioteca só se projeta no Diário): o passo que nomeia
       a pessoa vai colado ao paradeiro, na mesma linha de ferro */
    paradeiroPasso: "{N}: {P}; o que tenho a fazer: {T}",
    paradeiroMorto: "{N} morreu",
    /* 03/12 (Pacote G): o nome que dois têm, e nenhum dos dois está aqui — os dois, pelo que os distingue */
    homonimos: "ninguém chamado {N} está aqui: conheço {Lista}",
  }),
  /* cada um dos homônimos, pelo que o herói sabe de onde anda */
  homonimo: Object.freeze({ sabe: "{Nome} ({L})", naoSabe: "{Nome} (não sei onde anda)", juntar: " e ", max: 3 }),
  paradeiro: Object.freeze({
    sabe: "pelo que sei, anda {L}",
    sabeLonge: "pelo que sei, anda {L}, em {C}",
    soCidade: "pelo que sei, anda em {C}",
    naoSabe: "ninguém aqui sabe onde anda agora",
  }),
  onde: Object.freeze({
    estrada: "na estrada de {A} para {B}",
    estradaFalta: "na estrada de {A} para {B}, a {F} de {B}",
    avanco: "{N} avanço",
    avancos: "{N} avanços",
    sitioCidade: "{S}, em {C}",
    aqui: "onde estava",
  }),
  vetos: Object.freeze({
    lugar: "narrar que cheguei {D}, ou qualquer cena de lá",
    lugarLivro: "narrar que cheguei {D}: não cheguei",
    pessoa: "{N} aparecer, falar ou agir nesta cena ({P})",
    morto: "{N} aparecer ou falar: morreu",
    desconhecido: "pôr alguém chamado {N} nesta cena",
    entrega: "narrar {W} comigo ou entregue {V}",
    paradeiro: "pôr {N} noutro lugar que não {L}",
    paradeiroNao: "inventar onde {N} está",
    passo: "dar por feito o passo «{T}»",
    homonimos: "alguém chamado {N} aparecer ou responder nesta cena: ninguém com esse nome está aqui",
  }),
  /* a linha de tela, só quando o sistema ficou calado neste turno: a família da troca («🤝 {Nome} não está aqui.») */
  tela: Object.freeze({
    pessoa: UMA_PORTA_SO.tela.ausente,
    morto: "🤝 {Nome} não está mais entre os vivos.",
    entrega: "🤝 {Nome} não está com você.",
    lugar: "🧭 Você continua {O}.",
    homonimos: "🤝 Ninguém chamado {Nome} está aqui ({Lista}).",
  }),
  /* o que a conferência põe no lugar da prosa que sai inteira (fala de mesa, sem mecanismo) */
  reposicao: Object.freeze({
    lugar: "Você continua {O}.",
    pessoa: "{N} não está aqui.",
    entrega: "{N} não está com você.",
  }),
  especie: "balanco",
});

const B = O_BALANCO_DO_TURNO;
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const obj = (x) => (x != null && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const sem = (x) => str(x).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const palavras = (x) => sem(x).replace(/[^a-z0-9-]+/g, " ").trim().split(" ").filter(Boolean);
const semArtigo = (x) => palavras(x).filter((w, i) => !(i === 0 && ["o", "a", "os", "as"].includes(w)));
const tpl = (s, m) => str(s).replace(/\{(\w+)\}/g, (_, k) => str(m[k]));
const corta = (l, n = B.teto.chars) => (l.length > n ? l.slice(0, n - 1).replace(/[\s,;:]+\S*$/, "") + "…" : l);
const curto = (n) => str(n).split(",")[0].trim().slice(0, B.teto.nome);
const primeiro = (n) => palavras(curto(n))[0] || "";
/* o primeiro nome como foi escrito (a cauda da linha não repete o nome inteiro) */
const primeiroDito = (n) => curto(n).split(/\s+/)[0] || curto(n);
const inteiro = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : null; };
const mesmaPessoa = (a, b) => {
  const x = palavras(curto(a)).join(" "), y = palavras(curto(b)).join(" ");
  if (!x || !y) return false;
  if (x === y) return true;
  const px = x.split(" ")[0], py = y.split(" ")[0];
  return px === py && px.length >= 4 && (x.split(" ").length === 1 || y.split(" ").length === 1);
};
const mesmoLugar = (a, b) => { const x = semArtigo(a).join(" "), y = semArtigo(b).join(" "); return !!x && x === y; };
/* «a Ponta do Cão» → «a Ponta do Cão»; com artigo «para a Forja» → «para a Forja» (o destino dito como a frase o pôs) */
const comPrep = (prep, nome) => `${prep} ${curto(nome)}`.trim();

/* ============================================================
   oRetratoDoMundo(o) → { cidade, sitio, estrada, masmorra, cena, grupo, passos, chave } | null
   o: { cidade (cidadeAtual), lugar ({ nome } ou nome), jornada (viagem.js:
        de, para, totalMin, andadoMin), masmorra ({ nome, encerrada }),
        presentes ([nome] — quem está em cena: a presença única),
        grupo ([nome | { nome }]), passos (osPassosDasQuests: { quest, etapa, texto }) }
   Guarda só o que a comparação lê. `chave`: muda sempre que o lugar muda,
   inclusive um avanço na estrada.
   ============================================================ */
export function oRetratoDoMundo(o) {
  try {
    const x = obj(o);
    if (!x) return null;
    const j = obj(x.jornada);
    let estrada = null;
    if (j && str(j.para).trim() && j.estado !== "concluida") {
      let falta = null;
      try { const p = progressoDaViagem(j); falta = p && !p.chegou ? inteiro(p.turnosRestantes) : null; } catch { falta = null; }
      estrada = Object.freeze({ de: str(j.de).trim(), para: str(j.para).trim(), falta, andado: inteiro(j.andadoMin) || 0 });
    }
    const mm = obj(x.masmorra);
    const masmorra = mm && !mm.encerrada ? str(mm.nome).trim() : "";
    const lugar = obj(x.lugar) ? str(x.lugar.nome).trim() : str(x.lugar).trim();
    const nomes = (l) => arr(l).map((p) => (obj(p) ? str(p.nome) : str(p)).trim()).filter(Boolean);
    const passos = arr(x.passos).filter(obj).map((p) => Object.freeze({ chave: `${str(p.quest)}:${str(p.etapa)}`, texto: str(p.texto).trim() })).filter((p) => p.texto);
    /* na estrada a cidade de partida não é onde estou */
    const cidade = estrada ? "" : str(x.cidade).trim();
    const chave = [cidade, estrada ? "" : lugar, estrada ? `${estrada.de}>${estrada.para}:${estrada.andado}` : "", masmorra].map(sem).join("|");
    return Object.freeze({ cidade, sitio: estrada ? "" : lugar, estrada, masmorra, cena: Object.freeze(nomes(x.presentes)), grupo: Object.freeze(nomes(x.grupo)), passos: Object.freeze(passos), chave });
  } catch { return null; }
}

/* onde estou, dito para a pauta e para a tela */
function ondeEstou(r) {
  const O = B.onde;
  if (!r) return O.aqui;
  if (r.estrada) {
    const e = r.estrada;
    if (e.falta != null && e.falta > 0) return tpl(O.estradaFalta, { A: e.de || "?", B: e.para, F: tpl(e.falta === 1 ? O.avanco : O.avancos, { N: e.falta }) });
    return tpl(O.estrada, { A: e.de || "?", B: e.para });
  }
  if (r.masmorra) return emOLugar(r.masmorra);
  if (r.sitio && r.cidade && !mesmoLugar(r.sitio, r.cidade)) return emOLugar(tpl(O.sitioCidade, { S: r.sitio, C: r.cidade }));
  if (r.sitio) return emOLugar(r.sitio);
  if (r.cidade) return emOLugar(r.cidade);
  return O.aqui;
}
const presente = (r, nome) => !!r && [...arr(r.cena), ...arr(r.grupo)].some((n) => mesmaPessoa(n, nome));
const estaEm = (r, destino) => !!r && [r.cidade, r.sitio, r.masmorra, r.estrada && r.estrada.para].some((n) => n && mesmoLugar(n, destino));

/* ============================================================
   O PARADEIRO — onde o herói SABE que a pessoa anda: a missão que a manda
   procurar, a abertura que disse onde trabalha, quem a conheceu onde, a casa
   que a quest lhe deu (oQueSeSabeDaPessoa, com os passos); senão o posto que
   a presença conhece (o ausente noutro sítio daqui); senão ninguém sabe.
   → { linha, lugar, cidade } (linha sem o nome)
   ============================================================ */
function oParadeiro(nome, saber, ausentes) {
  const P = B.paradeiro;
  let sabe = [];
  try { sabe = oQueSeSabeDaPessoa(obj(saber) || {}, curto(nome)); } catch { sabe = []; }
  const aqui = str(obj(saber) && saber.cidadeAtual).trim();
  const s = arr(sabe).find((x) => obj(x) && str(x.lugar).trim());
  if (s) {
    const longe = str(s.cidade).trim() && (!aqui || !mesmoLugar(s.cidade, aqui));
    return { linha: tpl(longe ? P.sabeLonge : P.sabe, { L: emOLugar(s.lugar), C: str(s.cidade).trim() }), lugar: str(s.lugar).trim(), cidade: str(s.cidade).trim() };
  }
  const a = arr(ausentes).find((x) => obj(x) && mesmaPessoa(x.nome, nome) && str(x.onde).trim());
  if (a) return { linha: tpl(P.sabe, { L: emOLugar(str(a.onde).trim()) }), lugar: str(a.onde).trim(), cidade: "" };
  return { linha: P.naoSabe, lugar: "", cidade: "" };
}

/* ============================================================
   A LEITURA DA FRASE PELA ESTRUTURA — as pessoas marcadas (ligarACena, a
   mesma do ouvido, sobre a cena do ouvido de quando a frase chegou), cada
   uma com o PAPEL que a preposição lhe dá: vocativo, endereço (com quem /
   para quem), objeto (sobre quem o ato cai), menção (de quem se fala). E os
   destinos: o nome de lugar depois de uma preposição de rumo, ou «onde X».
   ============================================================ */
function papelDe(toks, m, familia) {
  const s = (k) => (k >= 0 && k < toks.length ? toks[k].s : "");
  const antes = s(m.i - 1), antes2 = s(m.i - 2), depois = s(m.j);
  const ehInicio = m.i === 0 || B.aspas.includes(antes);
  if ((ehInicio && (!depois || B.pontuacao.includes(depois))) || (antes === "," && (!depois || [".", "!", "?"].includes(depois)))) return "vocativo";
  if (ehInicio || antes === ",") return "sujeito";
  if (B.endereco.includes(antes)) return "endereco";
  if (B.mencao.includes(antes)) return "mencao";
  if (B.artigos.includes(antes)) return B.endereco.includes(antes2) || B.aAmbigua.includes(antes2) ? "endereco" : B.mencao.includes(antes2) ? "mencao" : "objeto";
  if (B.aAmbigua.includes(antes)) {
    if (B.endereco.includes(antes2)) return "endereco";
    if (B.mencao.includes(antes2)) return "mencao";
    /* depois de outra pessoa ou de «volta» («levo Astrid a Morgane», «de volta a Morgane»): a preposição */
    const outra = m.i - 2 >= 0 && toks[m.i - 2] && toks[m.i - 2].marca;
    if (outra || antes2 === "volta") return "endereco";
    return B.familias.soEndereco.includes(familia) ? "endereco" : "objeto";
  }
  return "objeto";
}
function osDestinos(toks, lugares, marcas) {
  const out = [];
  const L = arr(lugares).map((l) => (obj(l) ? l : { nome: str(l) })).filter((l) => str(l.nome).trim())
    .map((l) => ({ nome: str(l.nome).trim(), w: semArtigo(l.nome) })).filter((l) => l.w.length)
    .sort((a, b) => b.w.length - a.w.length);
  for (let k = 0; k < toks.length; k++) {
    const p = toks[k].s;
    if (!B.rumo.includes(p)) continue;
    let i = k + 1;
    if (i < toks.length && ["o", "a", "os", "as"].includes(toks[i].s)) i++;
    /* «para onde X está» */
    if (i < toks.length && toks[i].s === B.palavraOnde) {
      const m = marcas.find((x) => x.i > i && x.i <= i + 3 && x.tipo === "PESSOA");
      if (m) { out.push({ tipo: "pessoa", nome: m.nome, estado: m.estado, prep: p, marca: m }); k = m.j; }
      continue;
    }
    const l = L.find((x) => x.w.every((w, n) => i + n < toks.length && toks[i + n].s === w));
    if (l) { out.push({ tipo: "lugar", nome: l.nome, prep: p }); k = i + l.w.length - 1; }
  }
  return out;
}
/* o nome que ninguém tem: a palavra com maiúscula (e as que a seguem, com «da/do/de» no meio), como vocativo ou depois de «com» */
function osDesconhecidos(toks, marcas, conhecidos, prosa) {
  const out = [];
  const marcado = (k) => marcas.some((m) => k >= m.i && k < m.j);
  const nomes = new Set(arr(conhecidos).flatMap((n) => palavras(obj(n) ? n.nome : n)));
  const lida = ` ${palavras(prosa).join(" ")} `;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (marcado(k) || !/^\p{Lu}/u.test(str(t.o)) || t.s.length < B.teto.minPalavra) continue;
    let j = k + 1;
    while (j < toks.length && (/^\p{Lu}/u.test(str(toks[j].o)) || (["da", "do", "de", "dos", "das"].includes(toks[j].s) && j + 1 < toks.length && /^\p{Lu}/u.test(str(toks[j + 1].o))))) j++;
    const antes = k > 0 ? toks[k - 1].s : "";
    const depois = j < toks.length ? toks[j].s : "";
    const inicio = k === 0 || B.aspas.includes(antes);
    const vocativo = (inicio && (!depois || B.pontuacao.includes(depois))) || (antes === "," && (!depois || [".", "!", "?"].includes(depois)));
    /* «com Bartolomeu», «com o Bartolomeu» */
    const comEle = antes === "com" || (["o", "a"].includes(antes) && k > 1 && toks[k - 2].s === "com");
    const ws = toks.slice(k, j).map((x) => x.s);
    if ((vocativo || comEle) && !ws.some((w) => nomes.has(w)) && !lida.includes(` ${ws[0]} `)) out.push({ nome: toks.slice(k, j).map((x) => x.o).join(" "), vocativo });
    k = j - 1;
  }
  return out;
}
/* 03/12 (Pacote G): o nome que responde por duas ou mais pessoas conhecidas e ausentes. O ouvido não marca
   ninguém (quem-esta-aqui.js#quemONomeDiz devolve «longe» com opções); aqui se lê a mesma régua, sobre a
   mesma cena, para a palavra com maiúscula que ficou sem marca e é a quem se fala (o vocativo, depois de uma
   preposição de endereço) — ou, numa família que pergunta pelo paradeiro, onde estiver. → [{ dito, opcoes }] */
function osHomonimosLonge(toks, marcas, cena, familia) {
  const out = [];
  try {
    const cn = obj(cena) || {};
    const idsA = arr(obj(cn.ids) && cn.ids.ausentes);
    const longe = arr(cn.ausentes).map((n, i) => ({ nome: str(n), ...(str(idsA[i]) ? { id: str(idsA[i]) } : {}) })).filter((x) => x.nome.trim());
    if (longe.length < 2) return out;
    const aqui = [...arr(cn.pessoas).filter(obj).map((p) => (p.id ? { nome: str(p.nome), id: str(p.id) } : str(p.nome))), ...(obj(cn.heroi) && str(cn.heroi.companheiro).trim() ? [str(cn.heroi.companheiro)] : [])];
    const marcado = (k) => arr(marcas).some((m) => k >= m.i && k < m.j);
    const qualquerPapel = B.familias.paradeiro.includes(familia);
    for (let k = 0; k < toks.length; k++) {
      const t0 = toks[k];
      if (marcado(k) || !/^\p{Lu}/u.test(str(t0.o)) || t0.s.length < B.teto.minPalavra) continue;
      let j = k + 1;
      while (j < toks.length && /^\p{Lu}/u.test(str(toks[j].o)) && !marcado(j)) j++;
      const antes = k > 0 ? toks[k - 1].s : "", antes2 = k > 1 ? toks[k - 2].s : "";
      const depois = j < toks.length ? toks[j].s : "";
      const inicio = k === 0 || B.aspas.includes(antes);
      const vocativo = (inicio && (!depois || B.pontuacao.includes(depois))) || (antes === "," && (!depois || [".", "!", "?"].includes(depois)));
      const endereco = B.endereco.includes(antes) || B.aAmbigua.includes(antes) || (["o", "a"].includes(antes) && B.endereco.includes(antes2));
      if (vocativo || endereco || qualquerPapel) {
        const dito = toks.slice(k, j).map((x) => str(x.o)).join(" ");
        const r = quemONomeDiz(dito, { aqui, longe });
        if (r && r.estado === "longe" && arr(r.opcoes).length >= 2) out.push({ dito, opcoes: [...r.opcoes] });
      }
      k = j - 1;
    }
  } catch { return out; }
  return out;
}
const fraseForaDoAgora = (toks, leitura) => {
  const l = obj(leitura) || {};
  if (l.pergunta || l.negada || l.condicional) return true;
  const t = ` ${toks.map((x) => x.s).join(" ")} `;
  return B.adia.some((w) => t.includes(` ${w} `)) || B.moldura.some((w) => t.includes(` ${w} `));
};

/* o livro: uma entrada no formato do Juiz (correcao-do-juiz.js#andarOsVetos) */
const entrada = (alvo, linha, turno, balanco) => Object.freeze({ especie: B.especie, alvo, linha: corta(linha, 160), toques: Object.freeze([]), turno, ate: turno == null ? null : turno + B.teto.vida, cidade: "", balanco: Object.freeze(balanco) });

/* ============================================================
   oQueAindaVale(vivos, turno, depois) → [entrada]
   O livro do balanço nos turnos seguintes: a entrada nascida antes deste
   turno, dentro da vida, cujo estado ainda a confirma (o lugar a que não
   cheguei, a pessoa que continua longe, a entrega que não houve).
   ============================================================ */
export function oQueAindaVale(vivos, turno, depois) {
  try {
    const t = inteiro(turno);
    return arr(vivos).filter((x) => {
      if (!obj(x) || x.especie !== B.especie || !str(x.linha).trim() || !obj(x.balanco)) return false;
      if (t != null && x.turno != null && !(t > x.turno && (x.ate == null || t <= x.ate))) return false;
      const b = x.balanco;
      if (b.tipo === "lugar") return !estaEm(depois, b.destino) && !(b.pessoa && presente(depois, b.pessoa));
      if (b.tipo === "pessoa") return !presente(depois, b.nome);
      if (b.tipo === "entrega") return !(presente(depois, b.w) && presente(depois, b.v));
      return false;
    });
  } catch { return []; }
}

/* ============================================================
   oBalancoDoTurno(ctx) → null | {
     pauta:    { balanco: [linha], naoPode: [veto] }  — ao canal de um turno;
     tela:     [linha]  — só com o sistema calado neste turno;
     conferir: { chegadas: [{ nome, onde }], ausentes: [{ nome, onde, morto }],
                 companhia: [{ nome, onde }], reposicao } | null — à conferência da prosa;
     vetos:    [entrada] — ao livro (andarOsVetos), para os turnos seguintes }
   ctx: {
     frase    — a do jogador neste turno ("" num turno de clique: só o livro);
     leitura  — a do ouvido (familia, quem, quemEstado, pergunta, negada, condicional);
     ouvido   — o retrato do ouvido de quando a frase chegou (aCenaDoOuvido o lê:
                pessoas, ausentes com onde, conhecidos, grupo, anteriores);
     antes    — oRetratoDoMundo de quando a frase chegou;
     depois   — oRetratoDoMundo de agora (o Narrador vai ser chamado);
     abriu    — { dado, cartao }: o turno resolveu por dado, ou parou num cartão;
     lugares  — [{ nome }]: as cidades do mapa e os sítios daqui;
     saber    — o estado para o paradeiro (abertura, missoes, npcs, cidadeAtual, passos);
     conhecidos — os nomes que existem no mundo (quem nunca é «desconhecido»);
     calado   — o sistema não escreveu nenhuma linha desde a frase;
     um       — o canal de um turno como está (o veto que já lá está não se repete);
     turno, vivos — o turno de registro de agora e o livro do balanço }
   ============================================================ */
export function oBalancoDoTurno(ctx) {
  try {
    const c = obj(ctx) || {};
    const turno = inteiro(c.turno);
    const antes = obj(c.antes), depois = obj(c.depois);
    const um = obj(c.um) || {};
    const jaVetado = (n) => arr(um.naoPode).some((l) => palavras(l).includes(primeiro(n)));
    const linhas = [], naoPode = [], tela = [], vetos = [];
    const conf = { chegadas: [], ausentes: [], companhia: [], reposicao: "" };
    const ditos = new Set();
    const onde = ondeEstou(depois);
    const ausentesDoOuvido = arr(obj(c.ouvido) && c.ouvido.ausentes);
    const P = (n) => oParadeiro(n, c.saber, ausentesDoOuvido);
    const poeAusente = (nome, morto, pp, soFala) => { if (!conf.ausentes.some((a) => mesmaPessoa(a.nome, nome))) conf.ausentes.push({ nome: curto(nome), onde: pp ? pp.lugar : "", morto: !!morto, ...(soFala ? { soFala: true } : {}) }); };
    const vetoDoPasso = (nome) => {
      const p = arr(depois && depois.passos).find((x) => palavras(x.texto).includes(primeiro(nome)) && primeiro(nome).length >= 4);
      if (p) { const v = tpl(B.vetos.passo, { T: corta(p.texto, 70) }); if (!naoPode.includes(v)) naoPode.push(v); }
    };
    const frase = str(c.frase).trim();
    if (frase && depois && !(obj(c.abriu) && c.abriu.cartao)) {
      const cena = (() => { try { return aCenaDoOuvido(obj(c.ouvido) || {}); } catch { return {}; } })();
      /* sem a leitura do turno (o ouvido não correu, ou leu outra frase), o próprio ouvido sobre a mesma cena */
      const l = obj(c.leitura) || (() => { try { return obj(oOuvido(frase, cena)) || {}; } catch { return {}; } })();
      const familia = str(l.familia);
      const L = ligarACena(frase, cena);
      const toks = L.toks || [];
      const marcas = arr(L.marcas).filter((m) => m.tipo === "PESSOA" && str(m.nome).trim());
      for (const m of marcas) for (let k = m.i; k < m.j; k++) if (toks[k]) toks[k] = { ...toks[k], marca: true };
      const fora = fraseForaDoAgora(toks, l);
      const dado = !!(obj(c.abriu) && c.abriu.dado);
      const usadas = new Set();

      /* 1. O LUGAR — o destino dito e o mundo que não mudou nem é ele */
      if (!fora && !dado && B.familias.lugar.includes(familia)) {
        const mudou = !!(antes && antes.chave !== depois.chave);
        const ds = osDestinos(toks, c.lugares, marcas);
        const d = ds[0];
        if (d && !mudou) {
          if (d.tipo === "lugar" && !estaEm(depois, d.nome)) {
            const D = comPrep(d.prep, d.nome);
            linhas.push(tpl(B.linhas.lugar, { D, O: onde }));
            naoPode.push(tpl(B.vetos.lugar, { D: comPrep(["a", "as", "ao", "aos"].includes(d.prep) ? d.prep : "a", d.nome), O: onde }));
            conf.chegadas.push({ nome: d.nome, onde });
            conf.reposicao = conf.reposicao || tpl(B.reposicao.lugar, { O: onde });
            if (c.calado) tela.push(tpl(B.tela.lugar, { O: onde }));
            vetos.push(entrada(`lugar:${sem(d.nome)}`, tpl(B.vetos.lugarLivro, { D: comPrep("a", d.nome) }), turno, { tipo: "lugar", destino: d.nome }));
          } else if (d.tipo === "pessoa" && d.estado !== "aqui" && !presente(depois, d.nome)) {
            const pp = P(d.nome);
            linhas.push(tpl(B.linhas.lugarPessoa, { N: curto(d.nome), O: onde, P: pp.linha }));
            naoPode.push(tpl(B.vetos.lugar, { D: `onde ${curto(d.nome)} está`, O: onde }));
            poeAusente(d.nome, d.estado === "morto", pp);
            conf.reposicao = conf.reposicao || tpl(B.reposicao.lugar, { O: onde });
            if (c.calado) tela.push(tpl(B.tela.lugar, { O: onde }));
            vetoDoPasso(d.nome);
            vetos.push(entrada(`lugar:${sem(d.nome)}`, tpl(B.vetos.lugarLivro, { D: `onde ${curto(d.nome)} está` }), turno, { tipo: "lugar", destino: "", pessoa: curto(d.nome) }));
            usadas.add(sem(d.nome)); ditos.add(sem(d.nome));
          }
        }
        for (const x of ds) if (x.tipo === "pessoa") usadas.add(sem(x.nome));
      }

      /* 2. A COMPANHIA — levar W a V: uma pessoa por objeto, outra depois de uma preposição de rumo */
      const papeis = marcas.map((m) => ({ m, papel: papelDe(toks, m, familia) }));
      if (!fora && !dado && B.familias.entrega.includes(familia)) {
        const w = papeis.find((x) => x.papel === "objeto" && !usadas.has(sem(x.m.nome)));
        const v = w ? papeis.find((x) => x.m.i > w.m.i && x.papel === "endereco" && !usadas.has(sem(x.m.nome))) : null;
        if (w && v) {
          const W = curto(w.m.nome), V = curto(v.m.nome);
          const comW = presente(depois, W), comV = presente(depois, V);
          if (!comW || !comV) {
            const falta = !comW ? W : V;
            const pp = P(falta);
            const Vd = comPrep(["a", "as", "ao", "aos"].includes(toks[v.m.i - 1] && toks[v.m.i - 1].s) ? "a" : (toks[v.m.i - 1] ? toks[v.m.i - 1].s : "a"), V);
            linhas.push(tpl(!comW ? B.linhas.entregaSemW : B.linhas.entregaSemV, { W, V: Vd, N: falta, P: pp.linha }));
            naoPode.push(tpl(B.vetos.entrega, { W, V: Vd }));
            poeAusente(falta, false, pp);
            if (!comV && falta !== V) poeAusente(V, false, P(V));
            if (!comW) conf.companhia.push({ nome: W, onde: pp.lugar });
            conf.reposicao = conf.reposicao || tpl(!comW ? B.reposicao.entrega : B.reposicao.pessoa, { N: falta });
            if (c.calado) tela.push(tpl(!comW ? B.tela.entrega : B.tela.pessoa, { Nome: falta }));
            vetoDoPasso(W); vetoDoPasso(V);
            vetos.push(entrada(`entrega:${sem(W)}>${sem(V)}`, tpl(B.vetos.entrega, { W, V: Vd }), turno, { tipo: "entrega", w: W, v: V }));
          }
          usadas.add(sem(w.m.nome)); usadas.add(sem(v.m.nome));
          ditos.add(sem(w.m.nome)); ditos.add(sem(v.m.nome));
        }
      }

      /* 3. A GENTE — falar ou agir com quem o estado diz longe ou morto */
      if (!fora && B.familias.pessoa.includes(familia)) {
        const valem = B.familias.soEndereco.includes(familia) ? ["vocativo", "endereco"] : ["vocativo", "endereco", "objeto"];
        for (const { m, papel } of papeis) {
          if (usadas.has(sem(m.nome)) || !valem.includes(papel) || !["longe", "morto"].includes(m.estado) || presente(depois, m.nome)) continue;
          usadas.add(sem(m.nome)); ditos.add(sem(m.nome));
          const N = curto(m.nome);
          if (m.estado === "morto") {
            linhas.push(tpl(B.linhas.morto, { N, M: primeiroDito(N) }));
            if (!jaVetado(N)) naoPode.push(tpl(B.vetos.morto, { N }));
            poeAusente(N, true, null);
            conf.reposicao = conf.reposicao || tpl(B.reposicao.pessoa, { N });
            if (c.calado) tela.push(tpl(B.tela.morto, { Nome: N }));
            continue;
          }
          const pp = P(N);
          linhas.push(tpl(B.linhas.pessoa, { N, M: primeiroDito(N), P: pp.linha }));
          if (!jaVetado(N)) naoPode.push(tpl(B.vetos.pessoa, { N, P: pp.lugar ? `está ${emOLugar(pp.lugar)}` : "está noutro lugar" }));
          poeAusente(N, false, pp);
          conf.reposicao = conf.reposicao || tpl(B.reposicao.pessoa, { N });
          if (c.calado) tela.push(tpl(B.tela.pessoa, { Nome: N }));
          vetoDoPasso(N);
          vetos.push(entrada(`pessoa:${sem(N)}`, tpl(B.vetos.pessoa, { N, P: pp.lugar ? `está ${emOLugar(pp.lugar)}` : "está noutro lugar" }), turno, { tipo: "pessoa", nome: N }));
        }
      }
      /* o nome que ninguém tem: só a quem se FALA (a família da fala). O vocativo sozinho não basta —
         «Deuses, que dia!», «Taverneiro, mais uma!» seriam gente inventada pela própria pauta (o portão
         morde só o necessário: menção não é presença) */
      if (!fora && B.familias.desconhecido.includes(familia)) {
        {
          const conhecidos = [...arr(c.conhecidos), ...arr(c.lugares), ...arr(obj(c.ouvido) && c.ouvido.conhecidos), ...arr(obj(c.ouvido) && c.ouvido.pessoas), ...arr(obj(c.ouvido) && c.ouvido.ausentes), ...arr(obj(c.ouvido) && c.ouvido.grupo), ...arr(depois.cena), ...arr(depois.grupo)];
          const anteriores = obj(obj(c.ouvido) && c.ouvido.anteriores) || {};
          for (const d of osDesconhecidos(toks, arr(L.marcas), conhecidos, `${str(anteriores.mestre)} ${str(anteriores.jogador)}`)) {
            if (ditos.has(sem(d.nome))) continue;
            ditos.add(sem(d.nome));
            linhas.push(tpl(B.linhas.desconhecido, { N: curto(d.nome) }));
            naoPode.push(tpl(B.vetos.desconhecido, { N: curto(d.nome) }));
            poeAusente(d.nome, false, null);
            conf.reposicao = conf.reposicao || tpl(B.reposicao.pessoa, { N: curto(d.nome) });
          }
        }
      }

      /* 3b. O NOME QUE DOIS TÊM (03/12, Pacote G do lote da 21.ª) — «Mercy, me conte…» com duas Mercy
         conhecidas e nenhuma em cena ficava sem resposta nenhuma. Quem está ganha de quem não está (a régua do
         nome: com uma das duas em cena o ouvido já a marca, e nada aqui se diz). Sem nenhuma, a linha DE
         FATO diz as duas pelo que as distingue — onde cada uma anda, pelo que o herói sabe —, sem secção nova. */
      if ((!fora && B.familias.pessoa.includes(familia)) || (B.familias.paradeiro.includes(familia) && !l.negada)) {
        for (const h of osHomonimosLonge(toks, arr(L.marcas), cena, familia)) {
          const ops = h.opcoes.filter((n) => !presente(depois, n));
          if (ditos.has(sem(h.dito)) || ops.length < h.opcoes.length) continue;
          ditos.add(sem(h.dito));
          const H = B.homonimo;
          const N = curto(h.dito);
          const Lista = ops.slice(0, H.max).map((n) => { const pp = P(n); return tpl(pp.lugar ? H.sabe : H.naoSabe, { Nome: curto(n), L: pp.lugar ? emOLugar(pp.lugar) : "" }); }).join(H.juntar);
          linhas.push(tpl(B.linhas.homonimos, { N, Lista }));
          if (!jaVetado(N)) naoPode.push(tpl(B.vetos.homonimos, { N }));
          for (const n of ops) poeAusente(n, false, P(n), !B.familias.pessoa.includes(familia));
          conf.reposicao = conf.reposicao || tpl(B.reposicao.pessoa, { N });
          if (c.calado) tela.push(tpl(B.tela.homonimos, { Nome: N, Lista: ops.slice(0, H.max).map(curto).join(H.juntar) }));
        }
      }

      /* 4. O PARADEIRO — falou ou perguntou por alguém que o sistema conhece e não está aqui */
      if (B.familias.paradeiro.includes(familia) && !l.negada) {
        for (const m of marcas) {
          if (ditos.has(sem(m.nome)) || !["longe", "morto"].includes(m.estado) || presente(depois, m.nome)) continue;
          ditos.add(sem(m.nome));
          const N = curto(m.nome);
          if (m.estado === "morto") { linhas.push(tpl(B.linhas.paradeiroMorto, { N })); continue; }
          const pp = P(N);
          const ps = arr(depois && depois.passos).find((x) => primeiro(N).length >= 4 && palavras(x.texto).includes(primeiro(N)));
          linhas.push(ps ? tpl(B.linhas.paradeiroPasso, { N, P: pp.linha, T: corta(ps.texto, 80) }) : tpl(B.linhas.paradeiro, { N, P: pp.linha }));
          naoPode.push(pp.lugar ? tpl(B.vetos.paradeiro, { N, L: emOLugar(pp.lugar) }) : tpl(B.vetos.paradeiroNao, { N }));
          /* quem a frase nomeia numa pergunta não age aqui: a fala dele sai da prosa */
          poeAusente(N, false, pp, true);
        }
      }
    }

    /* 5. O LIVRO — o que continua a não ser verdade (nascido antes deste turno) */
    const novos = new Set(vetos.map((v) => v.alvo));
    const valem = oQueAindaVale(c.vivos, turno, depois).filter((x) => !novos.has(x.alvo));
    for (const x of valem) if (!naoPode.includes(x.linha)) naoPode.push(x.linha);

    const pauta = {};
    const ls = linhas.slice(0, B.teto.linhas).map((x) => corta(x));
    if (ls.length) pauta[B.secao] = Object.freeze(ls);
    const vs = naoPode.slice(0, B.teto.vetos + valem.length).map((x) => corta(x, 160));
    if (vs.length) pauta.naoPode = Object.freeze(vs);
    const temConf = conf.chegadas.length || conf.ausentes.length || conf.companhia.length;
    if (!ls.length && !vs.length && !tela.length && !temConf) return null;
    return Object.freeze({
      pauta: Object.freeze(pauta),
      tela: Object.freeze([...new Set(tela)].slice(0, 2)),
      conferir: temConf ? Object.freeze({ chegadas: Object.freeze(conf.chegadas), ausentes: Object.freeze(conf.ausentes), companhia: Object.freeze(conf.companhia), reposicao: conf.reposicao }) : null,
      vetos: Object.freeze(vetos.slice(0, B.teto.vetos)),
    });
  } catch { return null; }
}
