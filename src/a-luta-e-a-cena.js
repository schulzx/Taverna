/* ============================================================
   A LUTA É A CENA (Lote C2b, 29/11/2026) — src/a-luta-e-a-cena.js

   A 17.ª e a 18.ª sessões jogadas viram o mesmo defeito por quatro portas:
   a luta que o sistema abria não era a cena que a história contava.

     · S18 T33: a luta do confronto da quest na Roda dos Punhos (um «poço
       das brigas», com balcão e apostadores) abriu «na boca da caverna /
       atrás das estalagmites / no poço escuro»;
     · S18 T35: depois de POUPAR o golem, a linha do achado disse «as moedas
       sobre os olhos de um morto sem nome», e a essência, «o que sobra
       quando algo com poder morre»;
     · S18 T52: o cartão disse que o cultista «ainda não te viu» um turno
       depois de ele agarrar o pulso do herói (o herói tentou furtá-lo);
     · S17: a luta com o vilão da quest abriu em caverna em plena feira.

   A CLASSE: o que a luta usa para se situar não vinha da cena — vinha de
   um palpite. Três elos, e cada um tinha o mesmo vício:

   1. O TIPO DO LUGAR. O mundo dá a cada local um tipo (moldes.js: a
      taverna, o cais, o poço das brigas…), mas o chão da luta
      (grid.js#PLANTA_DO_LUGAR.porTipo) e o achado da etapa
      (espolios.js#sitioDe) só conheciam uns poucos, remendados sessão a
      sessão (o portal na 13.ª, a feira na 13.ª). O tipo que a tabela não
      conhecia caía num palpite: o «covil é caverna» do confronto, ou o
      primeiro `tipos` da ficha da quest (o cemitério). Mora UMA tabela
      (o-tipo-do-local.js),
      `O_TIPO_DO_LOCAL`, com TODO tipo que os moldes dão — o chão e o achado
      saem dela, e a suíte prova que nenhum tipo do mundo fica de fora (a
      catraca lê MOLDES). Tipo conhecido nunca cai no palpite.

   2. A SURPRESA. O encontro guarda `quemViu` no instante do sinal e nunca
      mais o relê — mas a cena continua: o herói fala com quem está à
      vista, mete-lhe a mão na bolsa. `oEncontroDianteDoTurno` relê o
      encontro pelo que o SISTEMA já sabe do turno, sem ler a frase de novo:
      o ALVO que o ouvido resolveu contra a presença (o id, ou o nome que a
      cena dá) e o desafio que o catálogo rola (desafios.js#lerAcao, pela
      perícia). O adversário que é alvo de uma ação já viu o herói — salvo a
      ação furtiva (a classe sai de `A_SURPRESA_DA_CENA.furtivas`, por id
      de perícia) cujo dado passou. Sem leitura, nada muda. O lado do
      Narrador (não o pôr a falar com o herói enquanto «ainda não me viu») é
      o veto da pauta do encontro (encontro-na-estrada.js#PAUTA_DO_ENCONTRO.naoViu).

   3. O DESFECHO. A linha da essência dizia «morre» para quem foi poupado:
      `aLinhaDaEssencia` escolhe a frase pelo como de cada caído (a régua de
      sempre, COMO_CAIU de livro-de-factos.js).

   Puro, sem React, determinístico (nenhum sorteio). Provado em
   testes/teste-a-luta-e-a-cena.mjs.
   ============================================================ */
import { COMO_CAIU } from "./livro-de-factos.js";
/* o tipo do local (o elo 1) mora em o-tipo-do-local.js, que não importa nada:
   o grid.js lê-o no topo, e daqui o caminho voltaria ao grid (livro-de-factos) */

const sem = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);

/* ---------------- 2. A SURPRESA QUE O TURNO DESFAZ ----------------
   `furtivas`: as perícias (ids de pericias.js) cujo dado, quando passa,
   deixa o herói por ver — esgueirar-se e a mão leve. Qualquer outra ação
   com o adversário por alvo (falar, empurrar, tomar) é feita à vista dele.
   `naCena`: o estado em que o ouvido dá o alvo por presente. */
export const A_SURPRESA_DA_CENA = Object.freeze({
  furtivas: Object.freeze(["furtividade", "prestidigitacao"]),
  naCena: "aqui",
  porque: "o adversário que é alvo de uma ação feita à vista já viu o herói: o turno desfaz a surpresa que o sinal deu",
});

/* Quem está do outro lado, como a mesa e a cena o conhecem: os ids e os
   nomes da luta (`inimigos`), o id do papel no confronto (`quest.alvo`)
   e, fora do confronto, a criatura (no confronto, a criatura é o rótulo —
   «o que desce ao anoitecer» — e não um nome que a cena dê). */
function oAdversario(estado) {
  const nomes = arr(estado.inimigos).map((x) => (obj(x) ? x.nome : x));
  if (estado.tabela !== "confronto") nomes.push(estado.criatura);
  const ids = arr(estado.inimigos).map((x) => (obj(x) ? x.id : "")).concat([obj(estado.quest) ? estado.quest.alvo : ""]);
  return { nomes: new Set(nomes.map(sem).filter(Boolean)), ids: new Set(ids.map((x) => String(x || "").trim()).filter(Boolean)) };
}

/* o alvo do turno é o adversário: pelo id, quando os dois lados o têm;
   senão pelo nome inteiro que a cena dá (o ouvido já o resolveu contra a
   presença — aqui só se confere a igualdade) */
function eOAdversario(estado, alvo) {
  const a = oAdversario(estado);
  const id = String(alvo.id || "").trim();
  if (id && a.ids.size) return a.ids.has(id);
  const n = sem(alvo.nome);
  return !!n && a.nomes.has(n);
}

/* oEncontroDianteDoTurno(estado, turno) → estado (o mesmo, se nada muda)
   `turno`: { alvo: { nome, id, estado } | null — o que o ouvido resolveu;
              pericia: a perícia do desafio que a ação rola, ou null (sem dado);
              passou: true | false | null (o dado ainda não caiu) }
   O encontro na escolha, com o herói ainda por ver, e o adversário como
   alvo presente da ação: a ação não furtiva desfaz a surpresa já; a
   furtiva só quando o dado falha (`passou: false`); a furtiva que passou,
   ou cujo dado ainda não caiu, mantém. `quemViu: "eles"` e
   `vistoPelaCena: true`; o cartão relê as escolhas pela régua de sempre. */
export function oEncontroDianteDoTurno(estado, turno) {
  try {
    if (!obj(estado) || estado.fase !== "escolha" || estado.quemViu !== "heroi") return estado;
    const T = obj(turno) ? turno : null;
    const alvo = T && obj(T.alvo) ? T.alvo : null;
    if (!alvo || (alvo.estado != null && alvo.estado !== A_SURPRESA_DA_CENA.naCena)) return estado;
    if (!eOAdversario(estado, alvo)) return estado;
    const furtiva = A_SURPRESA_DA_CENA.furtivas.includes(String(T.pericia || ""));
    if (furtiva && T.passou !== false) return estado;
    return { ...estado, quemViu: "eles", vistoPelaCena: true };
  } catch { return estado; }
}

/* o alvo do turno a partir da leitura do ouvido (o-ouvido.js: `quem`,
   `quemId`, `quemEstado`); sem quem resolvido, null */
export function oAlvoDaLeitura(leitura) {
  const l = obj(leitura) ? leitura : null;
  if (!l || !String(l.quem || "").trim()) return null;
  return { nome: String(l.quem).trim(), id: String(l.quemId || "").trim(), estado: l.quemEstado == null ? null : String(l.quemEstado) };
}

/* ---------------- 2b. O ADVERSÁRIO É PRESENÇA (Lote P, 01/12/2026) ----------------
   A 19.ª sessão (T35): com o cartão «Frente a frente · o que desce ao
   anoitecer · ainda não te viu» aberto, «Antes que a criatura me veja,
   disparo um raio da varinha nela» foi lido como luta contra a companheira,
   sem dado e sem luta — e a prosa narrou o raio acertando. A classe: o jogo
   tinha mais de uma resposta para «quem está aqui e pode ser alvo», e a do
   ouvido não tinha o adversário do encontro aberto. Duas peças:

   · `osAdversariosDoEncontro(estado)` — quem está do outro lado, como a
     presença o conhece: o id (o dos inimigos da luta, o do papel no
     confronto, ou um id estável pela criatura), o nome e as palavras que o
     dizem (o rótulo da mesa, os nomes de combate). O ouvido lê-os
     (`cena.adversarios`, o-ouvido.js) à parte da gente;
   · `aEscolhaDoAtaque(estado, leitura)` — a frase que ataca o adversário
     resolvido vai ao MESMO lugar que o cartão: a escolha do cartão que um
     ataque é. Com o herói ainda por ver, a escolha que o cartão oferece para
     atacar sem ser visto (`O_ATAQUE_AO_ENCONTRO.porVer`, com o dado e o preço
     que o cartão já mostra); visto, ou sem essa escolha, «Lutar». O App só
     a marca no cartão: o veredito vem antes do clique, como no toque. */
export const O_ATAQUE_AO_ENCONTRO = Object.freeze({
  /* a família do ouvido que é um ataque */
  familia: "lutar",
  /* a escolha do cartão quando o adversário ainda não viu o herói (se o cartão a oferecer) */
  porVer: "emboscar",
  /* a escolha de sempre */
  visto: "lutar",
  /* o id estável de quem não traz id (prefixo + a criatura) */
  prefixo: "encontro|",
  /* a linha que diz ao jogador onde o ataque espera ({N}: quem está do outro lado) */
  /* 05/12 (Pacote AA, miúdo 3): sem o nome do mecanismo — o preço já está à vista */
  linha: "⚔ Você mira {N} — falta só dar o golpe.",
  porque: "atacar o adversário por frase é a mesma escolha do cartão, com o mesmo dado e o mesmo preço à vista",
});

export function osAdversariosDoEncontro(estado) {
  try {
    /* só com o adversário à vista (a escolha): no sinal ainda não se sabe o que é */
    if (!obj(estado) || estado.fase !== "escolha") return [];
    const criatura = String(estado.criatura || "").trim();
    const inimigos = arr(estado.inimigos).filter(obj);
    const nomes = [criatura, ...inimigos.map((x) => String(x.nome || "").trim())].filter(Boolean);
    if (!nomes.length) return [];
    const ids = [obj(estado.quest) ? estado.quest.alvo : "", ...inimigos.map((x) => x.id)].map((x) => String(x || "").trim()).filter(Boolean);
    const id = ids[0] || O_ATAQUE_AO_ENCONTRO.prefixo + sem(criatura || nomes[0]);
    const ditos = [...new Set(nomes)];
    return [Object.freeze({ id, nome: ditos[0], ditos: Object.freeze(ditos) })];
  } catch { return []; }
}

/* `escolhas`: o que escolhasDoEncontro(estado) devolve (o App já o calcula para
   o cartão) — é por ela que se sabe se a escolha de atacar sem ser visto está
   disponível. → o id da escolha, ou null (a frase não ataca o adversário) */
export function aEscolhaDoAtaque(estado, leitura, escolhas) {
  try {
    if (!obj(estado) || estado.fase !== "escolha") return null;
    const l = obj(leitura) ? leitura : null;
    if (!l || l.familia !== O_ATAQUE_AO_ENCONTRO.familia || l.negada || l.condicional || l.pergunta) return null;
    const alvo = oAlvoDaLeitura(l);
    if (!alvo || (alvo.estado != null && alvo.estado !== A_SURPRESA_DA_CENA.naCena)) return null;
    const adv = osAdversariosDoEncontro(estado)[0];
    if (!adv) return null;
    const ehEle = alvo.id && adv.id ? alvo.id === adv.id : adv.ditos.some((d) => sem(d) === sem(alvo.nome));
    if (!ehEle && !eOAdversario(estado, alvo)) return null;
    return aEscolhaDeAtacar(estado, escolhas);
  } catch { return null; }
}

/* aEscolhaDeAtacar(estado, escolhas) → o id da escolha do cartão que um ataque
   é: a de atacar sem ser visto, se o adversário ainda não viu o herói e o
   cartão a oferece; senão «Lutar» (se disponível, ou sem lista); senão null.
   01/12 (a 20.ª sessão): à parte, para o ataque reconhecido pelo que o herói
   empunha (o-confronto-da-quest.js#oCartaoDianteDaFrase) ir ao MESMO lugar. */
export function aEscolhaDeAtacar(estado, escolhas) {
  try {
    if (!obj(estado) || estado.fase !== "escolha") return null;
    const lista = arr(escolhas).filter(obj);
    const pode = (id) => lista.some((e) => e.id === id && e.disponivel !== false);
    if (estado.quemViu === "heroi" && pode(O_ATAQUE_AO_ENCONTRO.porVer)) return O_ATAQUE_AO_ENCONTRO.porVer;
    if (!lista.length || pode(O_ATAQUE_AO_ENCONTRO.visto)) return O_ATAQUE_AO_ENCONTRO.visto;
    return null;
  } catch { return null; }
}

/* a linha do ataque marcado no cartão */
export function aLinhaDoAtaque(estado) {
  const adv = osAdversariosDoEncontro(estado)[0];
  return O_ATAQUE_AO_ENCONTRO.linha.replace("{N}", adv ? adv.nome : "o adversário");
}

/* ---------------- 3. O DESFECHO NA LINHA ----------------
   A essência que sobra da luta, dita pelo como dos caídos: basta um morto
   para «morre»; todos poupados (desacordado, rendido, fugido —
   COMO_CAIU.poupado) e a frase não mata ninguém. */
export const LINHA_DA_ESSENCIA = Object.freeze({
  morto: "⚗ +{n} de essência — o que sobra quando algo com poder morre.",
  poupado: "⚗ +{n} de essência — o que se desprende de algo com poder, vencido e ainda vivo.",
});

export function aLinhaDaEssencia(n, caidos) {
  const q = Math.max(0, Math.floor(Number(n) || 0));
  const lista = arr(caidos).filter(obj);
  const poupados = lista.length > 0 && lista.every((e) => COMO_CAIU.poupado.some((f) => e[f]));
  return (poupados ? LINHA_DA_ESSENCIA.poupado : LINHA_DA_ESSENCIA.morto).replace("{n}", String(q));
}
