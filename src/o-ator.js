/* ============================================================
   O ATOR (12/12/2026, etapa AT1 da planta
   mente/lancamento/os-atores-e-a-sala-do-mestre.md) — src/o-ator.js

   A ordem da pessoa, 12/12: «um ator para cada personagem… assim como o
   player diz o que faz, o ator também diz o que faz, e o narrador narra».
   E a decisão que fechou a conversa: O ATOR É CÓDIGO. Tabela e semente,
   nenhuma chamada de IA; o Narrador continua a ser a única chamada do turno.

   Fora da luta, só o vilão decidia por conta própria (antagonista.js). Este
   módulo é a cabeça do vilão GENERALIZADA para qualquer pessoa com ficha, em
   três partes, todas em dados:

     · O QUE ELE SABE — um livro-razão do que chegou até ele, com a FONTE de
       cada linha (viu, ouviu de alguém com quem tem laço, boato da cidade) e
       o dia. O ator só age e só fala sobre o que chegou até ele: a jogada que
       depende de saber não existe sem a linha no saber. O teto corta o mais
       velho, e nunca o que ele viu com os próprios olhos.
     · O QUE ELE QUER AGORA — um objetivo tirado do que já existe: a índole
       (traços e propósito, indole.js), os laços, a relação e o vínculo com o
       herói, o papel dele na quest em curso e o que ele sabe. Sem sorte: o
       mesmo estado dá o mesmo objetivo.
     · A JOGADA — quando tem a vez, o ator declara UMA ação de um catálogo
       fechado (AS_JOGADAS_DO_ATOR), e cada entrada fala a língua das portas
       que o sistema já julga para a frase do jogador (as famílias do ouvido:
       falar, trocar, mover, agir, lutar). Calar é jogada, e a mais comum.

   E A VEZ: no máximo UM ator por turno, entre os que estão em cena, e nenhum
   quando o turno é do jogador (ele declarou ação que muda a cena, o turno
   acaba em pergunta ou em cartão, há luta).

   ---------------- O QUE ESTE MÓDULO NÃO FAZ ----------------
   · Não escreve prosa: devolve dados (quem, o quê, a quem, sobre o quê, e a
     razão pelo objetivo). A voz é do Narrador.
   · Não lê nome, verbo nem palavra: decide por estrutura — ids de pessoa
     (quem-e-quem.js), ids de traço e de propósito (indole.js), tipos de laço
     (npcs.js), relação com o herói (RELACOES_NPC), marcos de vínculo
     (vinculos.js), o papel na quest e o efeito de cada feito sabido.
   · Não está ligado ao turno, à pauta nem à tela: isso é a AT2.

   O CAMPO DE SAVE é novo e aditivo: `atores`, por id de pessoa (o id é a
   chave, nunca o nome). A versão antiga ignora-o; nada que já exista muda.

   PURO E DETERMINÍSTICO. Estado substituído, nunca mutado; `null` e lixo dão
   o vazio, nunca uma exceção.
   ============================================================ */
import { dadoDo } from "./semente.js";
import { indoleDe, garantirIndole, tracoPorId } from "./indole.js";
import { MARCOS_VINCULO } from "./vinculos.js";

/* ---------------- A TABELA DA CASA ----------------
   `tetoDoSaber`: quantas linhas cabem no livro de um ator; passou disso, sai
   a mais velha que ele NÃO viu. `tetoDuro`: o limite de tudo, nem o visto
   passa dele (senão um ator de cem dias guardava cem linhas).
   `tetoDeAtores`: quantos atores o save guarda (a campanha conhece pouco mais
   de cem pessoas; age quem esteve perto há pouco). `repetir`: o peso de
   repetir no mesmo dia a jogada de antes. */
export const O_ATOR = Object.freeze({
  v: 1,
  id: 120,
  nome: 40,
  linha: 80,
  sobre: 60,
  tetoDoSaber: 10,
  tetoDuro: 16,
  tetoDeAtores: 60,
  repetir: 0.5,
  efeitos: Object.freeze([-1, 0, 1]),
});

/* ---------------- COMO A COISA CHEGOU ATÉ ELE ----------------
   As três portas da notícia. `certeza` decide quem fica quando a mesma
   coisa chega duas vezes; `protegida`: o teto nunca corta. */
export const FONTES_DO_SABER = Object.freeze([
  Object.freeze({ id: "viu", certeza: 3, protegida: true, o: "estava lá e viu" }),
  Object.freeze({ id: "ouviu", certeza: 2, protegida: false, o: "ouviu de alguém com quem tem laço" }),
  Object.freeze({ id: "boato", certeza: 1, protegida: false, o: "corre pela cidade" }),
]);
export function fonteDoSaber(id) { return FONTES_DO_SABER.find((f) => f.id === id) || null; }

/* COMO A NOTÍCIA CORRE: quem esteve na cena vê; quem tem laço com quem viu
   ouve (só os laços desta lista contam, um salto só); e o feito público vira
   boato na cidade onde aconteceu. A rivalidade conta de propósito: o rival é
   o primeiro a saber do tropeço do outro. */
export const COMO_A_NOTICIA_CORRE = Object.freeze({
  lacos: Object.freeze(["amizade", "amor", "familia", "divida", "aprendizado", "rivalidade"]),
  saltos: 1,
});

/* ---------------- utilidades ---------------- */
const ehObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpar = (s, m) => (typeof s === "string" || typeof s === "number" ? String(s).replace(/\s+/g, " ").trim().slice(0, m) : "");
const idValido = (x) => { const s = limpar(x, O_ATOR.id + 1); return s && s.length <= O_ATOR.id ? s : ""; };
const inteiro = (v, d = 0) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : d);
const efeitoValido = (v) => (O_ATOR.efeitos.includes(Number(v)) ? Number(v) : 0);
const certeza = (l) => (fonteDoSaber(l && l.fonte) || { certeza: 0 }).certeza;

/* A ESCOLHA POR PESO — a mesma régua que o vilão usa (antagonista.js lê-a
   daqui desde a AT1): um sorteio só, e a última entrada fica se a conta de
   ponto flutuante sobrar. */
export function porPeso(lista, sorte, medida = (x) => x.peso) {
  const l = arr(lista);
  if (!l.length || typeof sorte !== "function") return null;
  const total = l.reduce((a, x) => a + Math.max(0, Number(medida(x)) || 0), 0);
  if (!(total > 0)) return null;
  let r = sorte() * total;
  for (const x of l) { r -= Math.max(0, Number(medida(x)) || 0); if (r <= 0) return x; }
  return l[l.length - 1];
}

/* a sorte que a função recebeu: um gerador, ou uma semente que vira um preso
   ao evento (o padrão da casa, dadoDo) */
function aSorte(sorte, ...partes) {
  if (typeof sorte === "function") return sorte;
  return dadoDo(sorte == null ? "" : String(sorte), ...partes);
}

/* ============================================================
   O SABER
   ============================================================ */

/* uma linha: { o, fonte, dia, sobre, de, quem, efeito }
     o      — o que chegou, em texto curto (vem do sistema, nunca do ator)
     sobre  — o id do feito ou do assunto (a chave da linha: a mesma coisa
              que chega duas vezes é uma linha só)
     de     — de quem ouviu (id), na fonte «ouviu»
     quem   — a pessoa que o feito tocou (id), para o ator saber se foi um
              dos seus
     efeito — -1 (fez mal a quem), 0, 1 (fez bem) */
function linhaLimpa(x) {
  if (!ehObj(x)) return null;
  const o = limpar(x.o, O_ATOR.linha);
  const sobre = limpar(x.sobre, O_ATOR.sobre);
  if (!o && !sobre) return null;
  const out = { o: o || sobre, fonte: fonteDoSaber(x.fonte) ? x.fonte : "boato", dia: inteiro(x.dia), sobre };
  const de = idValido(x.de); if (de) out.de = de;
  const quem = idValido(x.quem); if (quem) out.quem = quem;
  const ef = efeitoValido(x.efeito); if (ef) out.efeito = ef;
  return out;
}
const chaveDaLinha = (l) => (l.sobre ? `s:${l.sobre}` : `o:${l.o.toLowerCase()}`);

/* O LIVRO DE UM ATOR. `regras` (opcional) troca as fontes e o teto — é a
   porta por onde a cabeça do vilão pode passar a usar este mesmo livro (a
   AT4), com as fontes dela. */
export function garantirSaber(s, regras) {
  const R = ehObj(regras) ? regras : {};
  const teto = Number.isFinite(R.teto) ? R.teto : O_ATOR.tetoDoSaber;
  const duro = Number.isFinite(R.tetoDuro) ? R.tetoDuro : O_ATOR.tetoDuro;
  const protegida = (l) => !!(fonteDoSaber(l.fonte) || {}).protegida;
  /* a mesma coisa duas vezes: fica a de maior certeza; com a mesma, a mais nova */
  const porChave = new Map();
  for (const x of arr(s)) {
    const l = linhaLimpa(x);
    if (!l) continue;
    const k = chaveDaLinha(l);
    const ja = porChave.get(k);
    if (!ja || certeza(l) > certeza(ja) || (certeza(l) === certeza(ja) && l.dia >= ja.dia)) porChave.set(k, l);
  }
  /* a ordem do livro é a do dia (a mais velha primeiro); empate pela chave */
  let l = [...porChave.values()].sort((a, b) => a.dia - b.dia || (chaveDaLinha(a) < chaveDaLinha(b) ? -1 : 1));
  /* o teto: sai a mais velha que ele não viu; só o teto duro corta o visto */
  while (l.length > teto) {
    const i = l.findIndex((x) => !protegida(x));
    if (i < 0) break;
    l = [...l.slice(0, i), ...l.slice(i + 1)];
  }
  if (l.length > duro) l = l.slice(-duro);
  return l;
}

/* o que chega até ele, por uma das três fontes */
export function chegaAoAtor(saber, linha) {
  const l = linhaLimpa(linha);
  if (!l) return garantirSaber(saber);
  return garantirSaber([...garantirSaber(saber), l]);
}

/* O QUE ELE NÃO SABE do que o herói fez: os feitos ({ id, o, dia }) que não
   chegaram até ele, pelo id. É derivado, como no vilão: o que separa um
   personagem de um dispositivo de enredo. */
export function oQueOAtorNaoSabe(saber, feitos) {
  const sabidos = new Set(garantirSaber(saber).map((l) => l.sobre).filter(Boolean));
  return arr(feitos)
    .filter(ehObj)
    .map((f) => ({ id: limpar(f.id, O_ATOR.sobre), o: limpar(f.o, O_ATOR.linha), dia: inteiro(f.dia) }))
    .filter((f) => f.id && !sabidos.has(f.id));
}

/* ============================================================
   O ESTADO DO ATOR, e o campo de save `atores`
   ============================================================ */

/* A DISPOSIÇÃO para com o herói: um número de -2 a 2. */
export const DISPOSICOES = Object.freeze([
  Object.freeze({ id: "hostil", valor: -2 }),
  Object.freeze({ id: "desconfiada", valor: -1 }),
  Object.freeze({ id: "neutra", valor: 0 }),
  Object.freeze({ id: "amistosa", valor: 1 }),
  Object.freeze({ id: "leal", valor: 2 }),
]);
const DISP_MIN = Math.min(...DISPOSICOES.map((d) => d.valor));
const DISP_MAX = Math.max(...DISPOSICOES.map((d) => d.valor));
const prenderDisp = (v) => Math.max(DISP_MIN, Math.min(DISP_MAX, Math.round(Number(v) || 0)));

/* garantirAtor(x, id) → { v, id, saber, objetivo, disposicao, ultima }
   `disposicao` null = deriva-se da ficha (aDisposicaoDe); número = o que um
   feito já mudou. `ultima`: { jogada, dia, turno, a, sobre } | null. */
export function garantirAtor(x, id) {
  const o = ehObj(x) ? x : {};
  const meu = idValido(id) || idValido(o.id);
  const u = ehObj(o.ultima) ? o.ultima : null;
  const jogada = u && jogadaPorId(u.jogada) ? u.jogada : "";
  return {
    v: O_ATOR.v,
    id: meu,
    saber: garantirSaber(o.saber),
    objetivo: objetivoPorId(o.objetivo) ? o.objetivo : "",
    disposicao: o.disposicao == null || !Number.isFinite(Number(o.disposicao)) ? null : prenderDisp(o.disposicao),
    ultima: jogada ? { jogada, dia: inteiro(u.dia), turno: inteiro(u.turno), a: idValido(u.a) || (u.a === "heroi" ? "heroi" : ""), sobre: limpar(u.sobre, O_ATOR.sobre) } : null,
  };
}

/* o mais recente que o ator viveu: a última jogada ou a última notícia */
const recencia = (a) => Math.max(a.ultima ? a.ultima.dia : 0, ...a.saber.map((l) => l.dia), 0);

/* O CAMPO DE SAVE. Sem o campo (todo save de antes), o vazio e o lixo dão
   `{}`. Passou do teto, ficam os que viveram alguma coisa há menos tempo. */
export function garantirAtores(x) {
  const o = ehObj(x) ? x : {};
  const lista = [];
  for (const k of Object.keys(o)) {
    const id = idValido(k);
    if (!id || id === "heroi") continue;
    lista.push(garantirAtor(o[k], id));
  }
  lista.sort((a, b) => recencia(b) - recencia(a) || (a.id < b.id ? -1 : 1));
  const out = {};
  for (const a of lista.slice(0, O_ATOR.tetoDeAtores)) out[a.id] = a;
  return out;
}

/* o ator de um id, do save (o novo, vazio, se não houver) */
export function oAtorDoSave(atores, id) {
  const ats = garantirAtores(atores);
  const i = idValido(id);
  return i && ats[i] ? ats[i] : garantirAtor(null, i);
}

/* a jogada feita fica no save: um estado novo, o de antes intacto */
export function comAJogada(atores, jogada, dia, turno) {
  const ats = garantirAtores(atores);
  const j = ehObj(jogada) ? jogada : null;
  const id = j ? idValido(j.quem) : "";
  if (!id || !jogadaPorId(j.jogada)) return ats;
  const antes = ats[id] || garantirAtor(null, id);
  return garantirAtores({ ...ats, [id]: { ...antes, ultima: { jogada: j.jogada, dia: inteiro(dia), turno: inteiro(turno), a: j.a || "", sobre: j.sobre || "" } } });
}

/* ============================================================
   A NOTÍCIA CORRE — registrar o que chega, pelas três portas
   aNoticiaCorre(atores, feito, ctx) → atores novos
     feito: { id, o, dia, quem, efeito, publico }
     ctx:   { presentes: [id] (a presença única: quem estava aqui),
              lacos: [{ a, b, tipo }] (entre ids),
              cidade (onde aconteceu), cidadeDe: { id: cidade } }
   ============================================================ */
export function aNoticiaCorre(atores, feito, ctx) {
  const ats = garantirAtores(atores);
  const f = ehObj(feito) ? feito : null;
  const sobre = f ? limpar(f.id, O_ATOR.sobre) : "";
  if (!sobre) return ats;
  const c = ehObj(ctx) ? ctx : {};
  const base = { o: limpar(f.o, O_ATOR.linha) || sobre, sobre, dia: inteiro(f.dia), quem: idValido(f.quem), efeito: efeitoValido(f.efeito) };
  const novos = { ...ats };
  const dar = (id, fonte, de) => {
    const i = idValido(id);
    if (!i || i === "heroi") return;
    const a = novos[i] || garantirAtor(null, i);
    novos[i] = { ...a, saber: chegaAoAtor(a.saber, { ...base, fonte, ...(de ? { de } : {}) }) };
  };
  const presentes = arr(c.presentes).map(idValido).filter(Boolean);
  for (const p of presentes) dar(p, "viu");
  /* um salto pelos laços que contam: quem tem laço com quem viu, ouve */
  const contam = new Set(COMO_A_NOTICIA_CORRE.lacos);
  const viram = new Set(presentes);
  for (const l of arr(c.lacos)) {
    if (!ehObj(l) || !contam.has(l.tipo)) continue;
    const a = idValido(l.a), b = idValido(l.b);
    if (viram.has(a) && !viram.has(b)) dar(b, "ouviu", a);
    else if (viram.has(b) && !viram.has(a)) dar(a, "ouviu", b);
  }
  /* o feito público vira boato na cidade onde aconteceu */
  const cidade = limpar(c.cidade, O_ATOR.id).toLowerCase();
  if (f.publico && cidade && ehObj(c.cidadeDe)) {
    for (const id of Object.keys(c.cidadeDe)) {
      if (limpar(c.cidadeDe[id], O_ATOR.id).toLowerCase() === cidade) dar(id, "boato");
    }
  }
  return garantirAtores(novos);
}

/* ============================================================
   O QUERER
   ============================================================ */

/* A DISPOSIÇÃO PELA FICHA. A relação do registo (as chaves de RELACOES_NPC),
   o vínculo de quem anda no grupo (os marcos de vinculos.js) e a fonte do
   elenco (o chefe é a ameaça). Um feito que o ator sabe e que lhe fez mal,
   a ele ou aos seus, desce um degrau. */
export const DISPOSICAO_PELA_RELACAO = Object.freeze({
  inimigo: -2, rival: -1, neutro: 0, desconhecido: 0,
  aliado: 1, amigo: 1, companheiro: 1, familia: 2, romance: 2, conjuge: 2,
});
export const DISPOSICAO_PELA_FONTE = Object.freeze({ chefe: -2 });
/* o marco do vínculo (pelo nome que vinculos.js lhe dá) → a disposição mínima */
export const DISPOSICAO_PELO_VINCULO = Object.freeze({ "Confiança": 1, "Amizade": 1, "Lealdade": 2, "Vínculo Profundo": 2 });

/* OS PAPÉIS NA QUEST EM CURSO (o que a fiação lê do passo de agora) */
export const PAPEIS_NA_QUEST = Object.freeze([
  Object.freeze({ id: "da", o: "deu ao herói o passo de agora" }),
  Object.freeze({ id: "procurado", o: "é a pessoa que o passo manda procurar" }),
  Object.freeze({ id: "guarda", o: "guarda o que o passo manda achar" }),
  Object.freeze({ id: "alvo", o: "é o alvo do passo" }),
]);

/* O QUE SE ESCONDE: quem tem um segredo para proteger (pelo papel ou pelo
   propósito da índole) — a jogada de esconder ou mentir só existe para ele.
   `guardam`: os propósitos que SÃO guardar alguma coisa, e por isso fazem do
   guardar o objetivo (o traidor também tem segredo, mas o que ele quer é
   sondar quem vai trair). */
export const O_QUE_SE_ESCONDE = Object.freeze({
  papeis: Object.freeze(["guarda", "alvo"]),
  propositos: Object.freeze(["esconder_filho", "guardar_tumulo", "sabotar_de_dentro", "trair", "vinganca_silenciosa", "vender_o_que_sabe", "recuperar_nome"]),
  guardam: Object.freeze(["esconder_filho", "guardar_tumulo"]),
});

/* QUEM ANDA ARMADO a ponto de sacar: pela fonte do elenco, ou a ficha diz */
export const ARMADOS_POR_FONTE = Object.freeze(["chefe"]);

/* os laços que fazem de alguém «um dos seus» */
export const LACOS_PROXIMOS = Object.freeze(["amizade", "amor", "familia", "aprendizado"]);

/* os sinais que o objetivo lê: tudo estrutura, nada de texto */
function osSinais(a) {
  const proximos = new Set(a.lacos.filter((l) => LACOS_PROXIMOS.includes(l.tipo)).map((l) => l.com));
  const ferido = (l) => l.efeito === -1 && l.quem === a.id;
  return {
    fonte: a.fonte,
    proposito: a.indole.proposito,
    tracos: a.indole.tracos,
    disposicao: a.disposicao,
    noGrupo: a.noGrupo,
    vinculo: a.vinculo,
    papel: a.papel,
    sabe: a.saber.length,
    feridoPeloHeroi: a.saber.some(ferido),
    lacoFerido: a.saber.some((l) => l.efeito === -1 && proximos.has(l.quem)),
    lacoAjudado: a.saber.some((l) => l.efeito === 1 && (proximos.has(l.quem) || l.quem === a.id)),
  };
}
const tem = (lista, x) => arr(lista).includes(x);
const algum = (lista, xs) => arr(xs).some((x) => tem(lista, x));

/* OS OBJETIVOS, pela ordem em que mandam: o primeiro que vale é o de agora.
   `o` é o que ele quer, dito curto (pode chegar à pauta da AT2: PT-BR, e
   nunca o nome do mecanismo). `favorece`: o peso que soma a cada jogada. */
export const OS_OBJETIVOS = Object.freeze([
  Object.freeze({ id: "vingar", o: "cobrar o que você fez a ele ou aos dele",
    quando: (s) => s.feridoPeloHeroi || s.lacoFerido,
    favorece: Object.freeze({ recusar: 3, avisar: 4, barrar: 2, sacar_arma: 2, ir_embora: 1 }) }),
  Object.freeze({ id: "ameacar", o: "tirar você do caminho",
    quando: (s) => tem(ARMADOS_POR_FONTE, s.fonte) && s.disposicao <= -1,
    favorece: Object.freeze({ barrar: 3, sacar_arma: 3, falar: 1 }) }),
  Object.freeze({ id: "guardar", o: "que o que ele guarda continue guardado",
    quando: (s) => tem(O_QUE_SE_ESCONDE.papeis, s.papel) || (tem(O_QUE_SE_ESCONDE.guardam, s.proposito) && s.disposicao <= 0),
    favorece: Object.freeze({ esconder: 4, recusar: 2, barrar: 3, ir_embora: 1 }) }),
  Object.freeze({ id: "cumprir_o_passo", o: "que você faça o que a busca pede",
    quando: (s) => s.papel === "da" || s.papel === "procurado",
    favorece: Object.freeze({ falar: 3, pedir: 3, contar: 3, oferecer: 1 }) }),
  Object.freeze({ id: "proteger", o: "você inteiro até o fim",
    quando: (s) => (s.noGrupo && s.disposicao >= 1) || (tem(["proteger", "adotar"], s.proposito) && s.disposicao >= 1),
    favorece: Object.freeze({ avisar: 3, contar: 2, barrar: 1, seguir: 2 }) }),
  Object.freeze({ id: "retribuir", o: "pagar o bem que você fez a ele ou aos dele",
    quando: (s) => s.lacoAjudado,
    favorece: Object.freeze({ oferecer: 4, contar: 2, avisar: 1 }) }),
  Object.freeze({ id: "lucrar", o: "tirar proveito de você",
    quando: (s) => tem(s.tracos, "ganancioso") || tem(["vender_o_que_sabe", "comprar_liberdade"], s.proposito),
    favorece: Object.freeze({ oferecer: 3, pedir: 3, contar: 1 }) }),
  Object.freeze({ id: "sondar", o: "saber de que barro você é feito",
    quando: (s) => tem(["testar", "desafiar", "delatar", "trair", "usar", "sabotar_de_dentro"], s.proposito) || algum(s.tracos, ["desconfiado", "curioso", "invejoso"]),
    favorece: Object.freeze({ perguntar: 4, seguir: 2, falar: 1 }) }),
  Object.freeze({ id: "aproximar", o: "você por perto",
    quando: (s) => s.disposicao >= 1 || tem(["apaixonar", "seguir", "adotar", "herdar_o_oficio", "nao_ser_esquecido"], s.proposito),
    favorece: Object.freeze({ falar: 3, oferecer: 2, perguntar: 1, seguir: 1 }) }),
  Object.freeze({ id: "afastar", o: "você longe",
    quando: (s) => s.disposicao <= -1,
    favorece: Object.freeze({ recusar: 3, ir_embora: 3, barrar: 1 }) }),
  /* a rede: sem nada acima, a pessoa cuida da própria vida — e isso também
     é querer (o padeiro tem pão no forno) */
  Object.freeze({ id: "a_propria_vida", o: "cuidar da própria vida",
    quando: () => true,
    favorece: Object.freeze({ calar: 2, ir_embora: 1, falar: 1 }) }),
]);
export function objetivoPorId(id) { return OS_OBJETIVOS.find((o) => o.id === id) || null; }
export const OBJETIVO_DE_SEMPRE = "a_propria_vida";

/* aDisposicaoDe(pessoa, saber) → -2..2 */
export function aDisposicaoDe(pessoa, saber) {
  const p = ehObj(pessoa) ? pessoa : {};
  let d = 0;
  const rel = limpar(p.relacao, 20).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(DISPOSICAO_PELA_RELACAO, rel)) d = DISPOSICAO_PELA_RELACAO[rel];
  if (Object.prototype.hasOwnProperty.call(DISPOSICAO_PELA_FONTE, p.fonte)) d = Math.min(d, DISPOSICAO_PELA_FONTE[p.fonte]);
  if (p.vinculo != null && Number.isFinite(Number(p.vinculo))) {
    let marco = null;
    for (const m of MARCOS_VINCULO) if (Number(p.vinculo) >= m.valor) marco = m;
    if (marco && DISPOSICAO_PELO_VINCULO[marco.nome] != null) d = Math.max(d, DISPOSICAO_PELO_VINCULO[marco.nome]);
  }
  const id = idValido(p.id);
  if (id && garantirSaber(saber).some((l) => l.efeito === -1 && l.quem === id)) d -= 1;
  return prenderDisp(d);
}

/* montarAtor(estado, pessoa, ctx) → o ator pronto para a cena
     estado: o do save (garantirAtor)
     pessoa: { id, nome, fonte, indole?, morto, armado?, relacao?, vinculo? }
     ctx:    { semente, lacos: [{ com (id), tipo }], noGrupo, papel, segredo }
   A índole é a da ficha, ou a derivada do nome pela semente (indoleDe): a
   mesma regra que já dá a mesma pessoa em qualquer máquina. */
export function montarAtor(estado, pessoa, ctx) {
  const p = ehObj(pessoa) ? pessoa : {};
  const c = ehObj(ctx) ? ctx : {};
  const id = idValido(p.id) || idValido(ehObj(estado) ? estado.id : "");
  const e = garantirAtor(estado, id);
  const nome = limpar(p.nome, O_ATOR.nome);
  const indole = ehObj(p.indole) ? garantirIndole(p.indole) : nome ? indoleDe(String(c.semente == null ? "" : c.semente), { nome }) : garantirIndole(null);
  const lacos = arr(c.lacos).filter(ehObj).map((l) => ({ com: idValido(l.com), tipo: limpar(l.tipo, 20) })).filter((l) => l.com && l.tipo);
  const papel = PAPEIS_NA_QUEST.some((x) => x.id === c.papel) ? c.papel : "";
  const fonte = limpar(p.fonte, 20);
  const vinculo = p.vinculo != null && Number.isFinite(Number(p.vinculo)) ? Number(p.vinculo) : null;
  const disposicao = e.disposicao != null ? e.disposicao : aDisposicaoDe({ ...p, id, fonte, vinculo }, e.saber);
  const base = {
    ...e, id, nome, fonte, indole, lacos, papel, vinculo, disposicao,
    noGrupo: !!c.noGrupo,
    morto: !!p.morto,
    armado: !!p.armado || tem(ARMADOS_POR_FONTE, fonte),
    segredo: !!c.segredo || tem(O_QUE_SE_ESCONDE.papeis, papel) || tem(O_QUE_SE_ESCONDE.propositos, indole.proposito),
  };
  return { ...base, objetivo: oQueOAtorQuer(base) };
}

/* oQueOAtorQuer(ator) → o id do objetivo de agora. Sem sorte: o mesmo ator,
   o mesmo objetivo. */
export function oQueOAtorQuer(ator) {
  const a = ehObj(ator) ? ator : {};
  const pronto = {
    id: idValido(a.id), fonte: limpar(a.fonte, 20),
    indole: garantirIndole(a.indole),
    disposicao: prenderDisp(a.disposicao),
    noGrupo: !!a.noGrupo, vinculo: a.vinculo == null ? null : Number(a.vinculo),
    papel: limpar(a.papel, 20),
    saber: garantirSaber(a.saber),
    lacos: arr(a.lacos).filter((l) => ehObj(l) && l.com && l.tipo),
  };
  const s = osSinais(pronto);
  for (const o of OS_OBJETIVOS) {
    let vale = false;
    try { vale = !!o.quando(s); } catch { vale = false; }
    if (vale) return o.id;
  }
  return OBJETIVO_DE_SEMPRE;
}

/* ============================================================
   O CATÁLOGO DE JOGADAS
   ============================================================ */

/* AS CONDIÇÕES: o que precisa ser verdade na cena e no saber do ator para a
   jogada existir. Cada uma lê o ator montado e a cena:
     cena: { presentes: [id], heroiPresente (padrão: sim), dia,
             pedido: { a: id } (o herói pediu algo a este ator, e espera),
             pergunta: { a: id } (o herói perguntou-lhe algo),
             guardas: [id] (quem guarda a passagem desta cena),
             semLuta (o lugar não admite arma) } */
const heroiAqui = (c) => c.heroiPresente !== false;
export const CONDICOES_DA_JOGADA = Object.freeze({
  heroiPresente: (a, c) => heroiAqui(c),
  sabeAlgo: (a) => a.saber.length > 0,
  pedidoAEle: (a, c) => ehObj(c.pedido) && c.pedido.a === a.id,
  perguntadoComSegredo: (a, c) => a.segredo && ehObj(c.pergunta) && c.pergunta.a === a.id,
  temAQuemAvisar: (a) => !!aQuemAvisar(a),
  foraDoGrupo: (a) => !a.noGrupo,
  guardaAPassagem: (a, c) => arr(c.guardas).includes(a.id) || a.papel === "guarda",
  armadoEHostil: (a, c) => a.armado && a.disposicao <= -2 && !c.semLuta,
  naoHostil: (a) => a.disposicao >= 0 || a.objetivo === "lucrar",
});

/* `gestos`: o vocabulário que a índole já fala (TRACOS.puxa e TRACOS.nunca):
   o traço que PUXA um gesto da jogada soma TEMPERAMENTO.puxa; a jogada cujos
   gestos o traço NUNCA faz — todos — não existe para essa pessoa.
   `porta`: a família (e o subtipo) do ouvido que a julga, como julgaria a
   frase do jogador. `a`: a quem ela se dirige. `o`: o que ela faz, curto. */
export const AS_JOGADAS_DO_ATOR = Object.freeze([
  Object.freeze({ id: "calar", porta: null, a: "ninguem", peso: 5, precisa: Object.freeze([]), gestos: Object.freeze(["cala", "observa"]), o: "fica calado e observa" }),
  Object.freeze({ id: "falar", porta: Object.freeze({ familia: "falar" }), a: "heroi", peso: 2, precisa: Object.freeze(["heroiPresente"]), gestos: Object.freeze(["aproxima"]), o: "puxa conversa" }),
  Object.freeze({ id: "perguntar", porta: Object.freeze({ familia: "falar", pergunta: true }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente"]), gestos: Object.freeze(["testa"]), o: "faz uma pergunta" }),
  Object.freeze({ id: "contar", porta: Object.freeze({ familia: "falar" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente", "sabeAlgo"]), gestos: Object.freeze(["entrega"]), o: "conta o que sabe" }),
  Object.freeze({ id: "pedir", porta: Object.freeze({ familia: "trocar", subtipo: "pedir" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente"]), gestos: Object.freeze(["cobra"]), o: "pede uma coisa" }),
  Object.freeze({ id: "oferecer", porta: Object.freeze({ familia: "trocar", subtipo: "escambo" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente", "naoHostil"]), gestos: Object.freeze(["oferece"]), o: "oferece uma troca" }),
  Object.freeze({ id: "recusar", porta: Object.freeze({ familia: "falar", negada: true }), a: "heroi", peso: 3, precisa: Object.freeze(["heroiPresente", "pedidoAEle"]), gestos: Object.freeze(["esquiva", "cobra"]), o: "recusa o que você pediu" }),
  Object.freeze({ id: "esconder", porta: Object.freeze({ familia: "falar", engano: true }), a: "heroi", peso: 3, precisa: Object.freeze(["heroiPresente", "perguntadoComSegredo"]), gestos: Object.freeze(["esquiva"]), o: "esconde o que sabe, ou mente" }),
  Object.freeze({ id: "avisar", porta: Object.freeze({ familia: "falar" }), a: "outro", peso: 1, precisa: Object.freeze(["sabeAlgo", "temAQuemAvisar"]), gestos: Object.freeze(["protege", "entrega"]), o: "avisa alguém dos seus" }),
  Object.freeze({ id: "ir_embora", porta: Object.freeze({ familia: "mover" }), a: "ninguem", peso: 1, precisa: Object.freeze(["foraDoGrupo"]), gestos: Object.freeze(["recua", "esquiva"]), o: "vai embora" }),
  Object.freeze({ id: "seguir", porta: Object.freeze({ familia: "mover" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente", "foraDoGrupo"]), gestos: Object.freeze(["observa", "aproxima"]), o: "passa a seguir você" }),
  Object.freeze({ id: "barrar", porta: Object.freeze({ familia: "agir" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente", "guardaAPassagem"]), gestos: Object.freeze(["ameaca", "protege"]), o: "barra a passagem" }),
  Object.freeze({ id: "sacar_arma", porta: Object.freeze({ familia: "lutar" }), a: "heroi", peso: 1, precisa: Object.freeze(["heroiPresente", "armadoEHostil"]), gestos: Object.freeze(["ameaca"]), abreEncontro: true, o: "saca a arma" }),
]);
export function jogadaPorId(id) { return AS_JOGADAS_DO_ATOR.find((j) => j.id === id) || null; }

/* o temperamento: o que soma o traço que puxa um gesto da jogada */
export const TEMPERAMENTO = Object.freeze({ puxa: 2 });

/* A QUEM AVISAR: alguém dos seus (os laços próximos) que um feito sabido
   tocou. O mais recente primeiro; empate pelo id. */
function aQuemAvisar(a) {
  const proximos = new Set(arr(a.lacos).filter((l) => LACOS_PROXIMOS.includes(l.tipo)).map((l) => l.com));
  const tocados = arr(a.saber).filter((l) => l.quem && l.quem !== a.id && proximos.has(l.quem));
  if (!tocados.length) return null;
  const l = [...tocados].sort((x, y) => y.dia - x.dia || (x.quem < y.quem ? -1 : 1))[0];
  return { a: l.quem, sobre: l.sobre || l.o };
}
/* SOBRE O QUÊ ELE CONTA: a linha mais certa, e entre as mais certas a mais nova */
function oQueConta(a) {
  const l = [...arr(a.saber)].sort((x, y) => certeza(y) - certeza(x) || y.dia - x.dia || (chaveDaLinha(x) < chaveDaLinha(y) ? -1 : 1))[0];
  return l ? (l.sobre || l.o) : "";
}

const prontoParaJogar = (ator) => {
  const a = ehObj(ator) ? ator : {};
  return {
    ...a,
    id: idValido(a.id),
    saber: garantirSaber(a.saber),
    indole: garantirIndole(a.indole),
    lacos: arr(a.lacos).filter((l) => ehObj(l) && l.com && l.tipo),
    disposicao: prenderDisp(a.disposicao),
    objetivo: objetivoPorId(a.objetivo) ? a.objetivo : OBJETIVO_DE_SEMPRE,
  };
};

/* AS JOGADAS POSSÍVEIS de um ator numa cena, com o peso de cada uma:
   [{ id, peso }]. Calar está sempre aqui. */
export function asJogadasPossiveis(ator, cena) {
  const a = prontoParaJogar(ator);
  if (!a.id || a.morto) return [];
  const c = ehObj(cena) ? cena : {};
  const obj = objetivoPorId(a.objetivo);
  const tracos = a.indole.tracos.map(tracoPorId).filter(Boolean);
  const out = [];
  for (const j of AS_JOGADAS_DO_ATOR) {
    let vale = true;
    for (const p of j.precisa) {
      const f = CONDICOES_DA_JOGADA[p];
      let ok = false;
      try { ok = !!(f && f(a, c)); } catch { ok = false; }
      if (!ok) { vale = false; break; }
    }
    if (!vale) continue;
    /* o traço que nunca faz nenhum dos gestos desta jogada: ela não existe */
    if (j.gestos.length && j.gestos.every((g) => tracos.some((t) => t.nunca.includes(g)))) continue;
    let peso = j.peso + ((obj && obj.favorece[j.id]) || 0);
    if (j.gestos.some((g) => tracos.some((t) => t.puxa.includes(g)))) peso += TEMPERAMENTO.puxa;
    if (a.ultima && a.ultima.jogada === j.id && j.id !== "calar" && c.dia != null && a.ultima.dia === inteiro(c.dia)) peso *= O_ATOR.repetir;
    if (peso > 0) out.push({ id: j.id, peso });
  }
  return out;
}

/* aJogadaDoAtor(ator, cena, sorte) → { quem, jogada, porta, a, sobre,
   abreEncontro, razao: { objetivo, quer } } | null
   `sorte`: um gerador, ou a semente (presa ao ator e ao dia). Dados, nunca
   prosa: a voz é do Narrador. */
export function aJogadaDoAtor(ator, cena, sorte) {
  const a = prontoParaJogar(ator);
  if (!a.id || a.morto) return null;
  const c = ehObj(cena) ? cena : {};
  const possiveis = asJogadasPossiveis(a, c);
  const r = aSorte(sorte, "ator", a.id, inteiro(c.dia), inteiro(c.turno));
  const esc = porPeso(possiveis, r);
  if (!esc) return null;
  const j = jogadaPorId(esc.id);
  let alvo = j.a === "heroi" ? "heroi" : "";
  let sobre = "";
  if (j.id === "avisar") { const q = aQuemAvisar(a); alvo = q ? q.a : ""; sobre = q ? q.sobre : ""; }
  if (j.id === "contar") sobre = oQueConta(a);
  if (j.id === "esconder" && ehObj(c.pergunta)) sobre = limpar(c.pergunta.sobre, O_ATOR.sobre);
  if (j.id === "recusar" && ehObj(c.pedido)) sobre = limpar(c.pedido.sobre, O_ATOR.sobre);
  const obj = objetivoPorId(a.objetivo);
  return Object.freeze({
    quem: a.id,
    jogada: j.id,
    porta: j.porta,
    a: alvo,
    /* avisar quem não está aqui é sair para avisar */
    sai: j.id === "ir_embora" || (j.id === "avisar" && !!alvo && !arr(c.presentes).includes(alvo)),
    sobre,
    abreEncontro: !!j.abreEncontro,
    razao: Object.freeze({ objetivo: obj.id, quer: obj.o }),
  });
}

/* ============================================================
   A VEZ
   ============================================================ */

/* QUANDO NINGUÉM TEM A VEZ: o turno é do jogador. `campo` é o do turno. */
export const A_VEZ = Object.freeze({
  ninguem: Object.freeze([
    Object.freeze({ id: "acao_do_jogador", campo: "mudaACena", o: "o jogador declarou uma ação que muda a cena" }),
    Object.freeze({ id: "pergunta", campo: "acabaEmPergunta", o: "o turno acaba numa pergunta ao jogador" }),
    Object.freeze({ id: "cartao", campo: "cartao", o: "o turno acaba num cartão" }),
    Object.freeze({ id: "luta", campo: "luta", o: "há luta" }),
  ]),
  /* o peso de cada presente para ter a vez */
  peso: Object.freeze({ base: 2, falouCom: 4, querAlgo: 2, doGrupo: 1 }),
  /* quem agiu no turno anterior: o peso multiplica-se por isto */
  logoDepois: 0.25,
});

/* porQueNinguem(turno) → o id da condição que dá o turno ao jogador | "" */
export function porQueNinguem(turno) {
  const t = ehObj(turno) ? turno : {};
  const n = A_VEZ.ninguem.find((x) => !!t[x.campo]);
  return n ? n.id : "";
}

/* quemTemAVez(atores, cena, turno, sorte) → { quem, peso } | null
   No máximo UM, entre os presentes (cena.presentes, a presença única), vivo.
   turno: { numero, mudaACena, acabaEmPergunta, cartao, luta, falouCom (id) } */
export function quemTemAVez(atores, cena, turno, sorte) {
  const t = ehObj(turno) ? turno : {};
  if (porQueNinguem(t)) return null;
  const c = ehObj(cena) ? cena : {};
  const aqui = new Set(arr(c.presentes).map(idValido).filter(Boolean));
  const lista = (Array.isArray(atores) ? atores : ehObj(atores) ? Object.values(atores) : [])
    .filter(ehObj)
    .map(prontoParaJogar)
    .filter((a) => a.id && !a.morto && aqui.has(a.id))
    .sort((x, y) => (x.id < y.id ? -1 : 1));
  if (!lista.length) return null;
  const numero = inteiro(t.numero);
  const P = A_VEZ.peso;
  const pesos = lista.map((a) => {
    let p = P.base;
    if (t.falouCom && t.falouCom === a.id) p += P.falouCom;
    if (a.objetivo !== OBJETIVO_DE_SEMPRE) p += P.querAlgo;
    if (a.noGrupo) p += P.doGrupo;
    if (a.ultima && numero > 0 && a.ultima.turno === numero - 1) p *= A_VEZ.logoDepois;
    return { quem: a.id, peso: p };
  });
  const r = aSorte(sorte, "vez", inteiro(c.dia), numero);
  const esc = porPeso(pesos, r);
  return esc ? Object.freeze({ ...esc }) : null;
}
