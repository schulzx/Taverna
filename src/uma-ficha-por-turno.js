/* UMA FICHA POR TURNO (05/12/2026, Pacote AB do lote da 21.ª — a 27.ª sessão, AB1: a ficha perde o que o
   sistema deu).

   O QUE ACONTECIA. Na 27.ª, o passo da quest que fechou num turno aberto por um botão disse «★ cumprida» e
   «✦ +100 XP · +37 moedas», a mesa mostrou as moedas enquanto o Narrador respondia, e depois da prosa a tela e
   o save voltaram ao que eram antes da paga, para sempre. A causa (App.jsx, `enviar` e `aplicarResposta`):
   quem abre o turno pode entregar a ficha por argumento (o cartão de ir, a volta do dado, o fim da luta, o
   reenvio); desde o Pacote W (04/12) as quests correm ANTES da pauta e escrevem a ficha viva no meio do turno;
   e a resposta do Narrador partia da ficha do argumento — de antes da paga — e regravava-a. Com a frase
   digitada o argumento vinha vazio e a ficha viva vencia: por isso só os turnos abertos por botão ou por dado
   perdiam.

   O SISTEMA QUE FICA (a classe, e não o botão da sessão):

   1. DENTRO DE UM TURNO EXISTE UMA FICHA: A VIVA. A ficha que chega por argumento só SEMEIA a viva na entrada
      do turno — `aFichaDaEntrada` — e daí em diante nenhum passo do turno a lê. A semente vale só se é mais
      nova do que a viva: uma ficha que JÁ FOI a viva e foi substituída é passado (o retrato que um botão tirou
      antes de o turno anterior gravar, a cópia que esperou na fila do envio), e o passado não volta por cima
      do presente. Quem sabe o que já foi a viva é a própria vista da ficha (`aVistaComPassado`): toda escrita
      em `personagemRef.current` guarda a ficha que saiu num WeakSet — sem cópia, sem campo novo na ficha, sem
      save. A catraca disto é `testes/check-uma-ficha-por-turno.mjs`.

   2. O CONFERENTE DA FICHA (a conta do turno, `aContaDoTurno`). Recebe a ficha do começo do turno, os
      lançamentos do turno — cada escrita da ficha viva, na ordem, com o antes e o depois, e a etiqueta de quem
      a fez quando o sistema a anunciou ao jogador (a paga e os achados da quest: o que já é estruturado; nunca
      texto de mensagem) — e a ficha do fim, e devolve o que não bate: o lançamento ANUNCIADO que uma escrita
      posterior SEM anúncio desfez (a escrita que devolve a ficha ao que era antes dele, nos campos que ele
      mexeu: a assinatura exata de quem regrava com uma cópia velha). Diz também quando a ficha do fim não é a
      do último lançamento (uma escrita que passou por fora da vista).

   O CRITÉRIO DO CONSERTO (escrito aqui porque é a parte perigosa). O conferente nunca fala na tela e nunca
   custa o turno; registra a divergência no console de depuração. CONSERTA SOZINHO SÓ ONDE A IDEMPOTÊNCIA É
   PROVADA, e isso é uma coisa só: a PAGA DA QUEST — o lançamento de origem `quest` (`REPARAVEIS`) com a chave
   da paga («espolio:<quest>») — quando (a) a chave mora em `aplicadas` do registo das quests (a paga foi de
   facto aplicada: reaplicar o que falta dela não paga duas vezes o que nunca se pagou), (b) a chave ainda não
   foi reposta neste turno (`repostas`: o conserto corre uma vez), e (c) a escrita que a desfez levou junto
   TODOS os campos que `EXIGE` (moedas E XP): nenhuma cobrança legítima do turno tira XP, e por isso «as moedas
   e o XP sumiram juntos» só tem uma leitura — a ficha velha por cima. O que se repõe é o que falta, e só isso
   (a diferença entre o que a paga deu e o que ficou), de modo que correr o conserto duas vezes dá zero na
   segunda. Item perdido, achado sem chave, ou qualquer outra divergência: SÓ se registra.

   Números e textos moram em `UMA_FICHA_POR_TURNO`. Puro: nenhum React, nenhum relógio, nenhum acaso. */
import { XP_POR_NIVEL } from "./constantes.js";
import { aplicarNivel } from "./regras-jogo.js";

export const UMA_FICHA_POR_TURNO = Object.freeze({
  /* os campos que a conta confere — o que o sistema anuncia que dá e tira */
  campos: Object.freeze(["moedas", "xp", "itens"]),
  /* de onde o conserto é provado idempotente (a chave da paga em `aplicadas`) */
  reparaveis: Object.freeze(["quest"]),
  /* o que a escrita sem anúncio tem de ter levado junto para o conserto valer */
  exige: Object.freeze(["moedas", "xp"]),
  /* o começo da chave da paga (o mesmo de motor/quests-do-turno.js#ESPOLIO_NO_TURNO.chave) */
  chaveDaPaga: "espolio:",
  /* o teto de lançamentos guardados num turno (um turno torto não enche a memória) */
  tetoDoDiario: 200,
  /* o prefixo da linha de depuração (console; nunca a tela) */
  registro: "[a ficha do turno]",
});

const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const int = (x) => (Number.isFinite(Number(x)) ? Math.trunc(Number(x)) : 0);

/* ---------------- 1. A VISTA QUE SABE O QUE JÁ FOI ----------------
   Embrulha uma vista `{ current }` (no App, a de `estado.js#vistaDoCampo`): ler e escrever são os de sempre;
   toda escrita guarda a ficha que saiu (`jaFoiViva`) e entrega o par antes/depois aos diários abertos
   (`abrirODiario`). O diário é de um turno: nasce na entrada, fecha no fim; dois turnos sobrepostos têm dois
   diários. `etiquetar(de, chave, fn)` marca as escritas feitas dentro de `fn` como lançamento anunciado. */
export function aVistaComPassado(vista) {
  const base = obj(vista) ? vista : { current: undefined };
  const passadas = new WeakSet();
  const diarios = new Set();
  let etiqueta = null;
  const v = {};
  Object.defineProperty(v, "current", {
    enumerable: true,
    get: () => base.current,
    set: (novo) => {
      const antes = base.current;
      if (antes !== novo && obj(antes)) passadas.add(antes);
      base.current = novo;
      if (antes === novo || !diarios.size) return;
      const l = { de: etiqueta ? etiqueta.de : "", chave: etiqueta ? etiqueta.chave : "", anunciado: !!etiqueta, antes, depois: novo };
      for (const d of diarios) if (d.lancamentos.length < UMA_FICHA_POR_TURNO.tetoDoDiario) d.lancamentos.push(l);
    },
  });
  Object.defineProperty(v, "jaFoiViva", { value: (p) => obj(p) && passadas.has(p) });
  Object.defineProperty(v, "abrirODiario", {
    value: () => {
      const d = { inicio: base.current, lancamentos: [] };
      diarios.add(d);
      return { inicio: d.inicio, lancamentos: d.lancamentos, fechar: () => { diarios.delete(d); return d.lancamentos.slice(); } };
    },
  });
  Object.defineProperty(v, "etiquetar", {
    value: (de, chave, fn) => {
      const antes = etiqueta;
      etiqueta = { de: String(de || ""), chave: Array.isArray(chave) ? chave.filter((k) => typeof k === "string").join("|") : String(chave || "") };
      try { return typeof fn === "function" ? fn() : undefined; } finally { etiqueta = antes; }
    },
  });
  return v;
}

/* ---------------- 2. A FICHA DA ENTRADA ----------------
   A ficha que semeia a viva no começo do turno. O argumento vence só se é uma ficha, se não é a própria viva e
   se nunca foi a viva (então é nova: quem chamou montou-a agora — o convite com o companheiro dentro, o
   golpe da rodada, o reenvio de um turno guardado num save). Sem argumento, ou com um argumento que já foi a
   viva, a viva fica. Sem viva nenhuma, o argumento (se for ficha). Nunca devolve lixo: `null` se nada serve. */
export function aFichaDaEntrada({ argumento = null, viva = null, jaFoiViva = null } = {}) {
  const a = obj(argumento) ? argumento : null;
  const v = obj(viva) ? viva : null;
  if (!a) return v;
  if (!v) return a;
  if (a === v) return v;
  const passado = typeof jaFoiViva === "function" ? !!jaFoiViva(a) : false;
  return passado ? v : a;
}

/* ---------------- 2b. A FICHA DO SAVE (07/12, Pacote AF do lote da 21.ª — a 28.ª, AF2) ----------------
   Na 28.ª a carta final de uma quest pagou (a tela mostrou ◉ 127), o turno saiu cedo numa pergunta, e o save gravado
   ali guardava ◉ 75 e 65 XP com a quest já `concluida` e a paga marcada em `aplicadas`: recarregar perdia a paga
   para sempre. A causa (App.jsx, `salvar`): o save tirava a ficha do retrato do render (`personagem`, o estado do
   React), e o turno que corre dentro do mesmo clique da paga ainda tem na mão o render de antes dela; a paga já
   estava na ficha viva. Um escritor do save, uma ficha: a que se grava é a viva, sempre, com a mesma regra da
   entrada do turno — a ficha que quem grava entrega só vence se é nova (nunca foi a viva); a que já foi a viva e foi
   substituída é passado. Sem viva nenhuma (antes de haver herói), a do render. Nunca devolve lixo: `null`. */
export function aFichaDoSave({ dada = null, viva = null, jaFoiViva = null, doRender = null } = {}) {
  return aFichaDaEntrada({ argumento: dada, viva, jaFoiViva }) || (obj(doRender) ? doRender : null);
}

/* ---------------- 3. A CONTA DO TURNO ---------------- */
/* o XP de uma ficha contado desde o nível 1 (o XP volta a zero a cada nível: `aplicarNivel`) */
export function oXpTotal(p) {
  if (!obj(p)) return 0;
  const nivel = Math.max(1, int(p.nivel) || 1);
  let t = Math.max(0, int(p.xp));
  for (let n = 1; n < nivel && n < 400; n++) t += Math.max(0, int(XP_POR_NIVEL(n)));
  return t;
}
const nomeDoItem = (i) => (typeof i === "string" ? i : obj(i) && typeof i.nome === "string" ? i.nome : "");
const qtdDoItem = (i) => (obj(i) && Number.isFinite(Number(i.qtd)) && Number(i.qtd) > 1 ? Math.trunc(Number(i.qtd)) : 1);
/* o que a conta lê de uma ficha: moedas, XP total e os itens por nome (inventário, mochila e o vestido) */
export function oRetratoDaConta(p) {
  if (!obj(p)) return null;
  const itens = {};
  const somar = (l) => { for (const i of Array.isArray(l) ? l : []) { const n = nomeDoItem(i); if (n) itens[n] = (itens[n] || 0) + qtdDoItem(i); } };
  somar(p.inventario); somar(p.equipamento); somar(Object.values(obj(p.equipados) ? p.equipados : {}).filter(Boolean));
  return { moedas: Math.max(0, int(p.moedas)), xp: oXpTotal(p), itens };
}
/* a diferença entre dois retratos, só nos campos que mudaram */
export function aDiferenca(a, b) {
  const A = a || { moedas: 0, xp: 0, itens: {} }, B = b || { moedas: 0, xp: 0, itens: {} };
  const d = {};
  if (B.moedas !== A.moedas) d.moedas = B.moedas - A.moedas;
  if (B.xp !== A.xp) d.xp = B.xp - A.xp;
  const it = {};
  for (const n of new Set([...Object.keys(A.itens || {}), ...Object.keys(B.itens || {})])) { const x = (B.itens[n] || 0) - (A.itens[n] || 0); if (x) it[n] = x; }
  if (Object.keys(it).length) d.itens = it;
  return d;
}
/* a escrita `w` desfez o lançamento `d`? — em todo campo que `d` mexeu, `w` andou no sentido contrário e pelo
   menos o mesmo tanto (devolveu a ficha a antes de `d` nesse campo) */
function desfez(d, w) {
  const campos = [];
  for (const k of ["moedas", "xp"]) if (d[k]) { if (!w[k] || Math.sign(w[k]) === Math.sign(d[k]) || Math.abs(w[k]) < Math.abs(d[k])) return null; campos.push(k); }
  for (const [n, x] of Object.entries(d.itens || {})) { const y = (w.itens || {})[n] || 0; if (!y || Math.sign(y) === Math.sign(x) || Math.abs(y) < Math.abs(x)) return null; campos.push("itens"); }
  return campos.length ? [...new Set(campos)] : null;
}

/* A CONTA. `inicio`: a ficha do começo do turno (depois da semente); `lancamentos`: as escritas do turno, na
   ordem ({ de, chave, anunciado, antes, depois }); `fim`: a ficha do fim. → { bate, perdidos, fora } —
   `perdidos`: [{ de, chave, falta, por, campos }] o anunciado que uma escrita sem anúncio desfez (`falta`: o
   que ele deu, nos campos desfeitos; `por`: o índice da escrita que o desfez); `fora`: a ficha do fim não é a
   do último lançamento (a diferença entre os dois), ou null. Nada aqui muda nada. */
export function aContaDoTurno({ inicio = null, lancamentos = [], fim = null } = {}) {
  const ls = (Array.isArray(lancamentos) ? lancamentos : []).filter((l) => obj(l));
  const ds = ls.map((l) => aDiferenca(oRetratoDaConta(l.antes), oRetratoDaConta(l.depois)));
  const perdidos = [];
  for (let i = 0; i < ls.length; i++) {
    if (!ls[i].anunciado || !Object.keys(ds[i]).length) continue;
    for (let j = i + 1; j < ls.length; j++) {
      if (ls[j].anunciado) continue;
      const campos = desfez(ds[i], ds[j]);
      if (campos) {
        const falta = {};
        for (const k of campos) falta[k] = ds[i][k];
        perdidos.push({ de: ls[i].de, chave: ls[i].chave, falta, por: j, campos });
        break;
      }
    }
  }
  const ultimo = ls.length ? ls[ls.length - 1].depois : inicio;
  const dFora = obj(fim) && obj(ultimo) && fim !== ultimo ? aDiferenca(oRetratoDaConta(ultimo), oRetratoDaConta(fim)) : {};
  const fora = Object.keys(dFora).length ? dFora : null;
  return { bate: !perdidos.length && !fora, perdidos, fora };
}

/* O CONSERTO. → { ficha, repostas, repos: [{ chave, moedas, xp }] } — a ficha com o que falta das pagas que o
   critério do cabeçalho deixa repor (a mesma ficha, por identidade, se nada se repõe). `aplicadas`: o mapa do
   registo das quests; `repostas`: as chaves já repostas neste turno (nunca mutado: volta outro). */
export function oConsertoDaConta({ conta = null, ficha = null, aplicadas = null, repostas = null } = {}) {
  const T = UMA_FICHA_POR_TURNO;
  const ja = Array.isArray(repostas) ? repostas.filter((k) => typeof k === "string") : [];
  if (!obj(conta) || !obj(ficha) || !Array.isArray(conta.perdidos)) return { ficha, repostas: ja, repos: [] };
  const ap = obj(aplicadas) ? aplicadas : {};
  let p = ficha;
  const novas = [...ja], repos = [];
  for (const L of conta.perdidos) {
    if (!obj(L) || !T.reparaveis.includes(L.de)) continue;
    for (const chave of String(L.chave || "").split("|").filter((k) => k.startsWith(T.chaveDaPaga))) {
      if (!ap[chave] || novas.includes(chave)) continue;
      if (!T.exige.every((k) => Array.isArray(L.campos) && L.campos.includes(k))) continue;
      const moedas = Math.max(0, int(L.falta && L.falta.moedas));
      const xp = Math.max(0, int(L.falta && L.falta.xp));
      if (!moedas && !xp) continue;
      let q = { ...p, moedas: Math.max(0, int(p.moedas)) + moedas };
      if (xp) { q.xp = Math.max(0, int(p.xp)) + xp; if (int(q.nivel) >= 1) q = aplicarNivel(q); }
      p = q;
      novas.push(chave);
      repos.push({ chave, moedas, xp });
      break;
    }
  }
  return { ficha: repos.length ? p : ficha, repostas: novas, repos };
}

/* a linha de depuração (console, nunca a tela): curta, legível, sem nome de mecanismo para o jogador */
export function aLinhaDaConta(conta, repos) {
  if (!obj(conta) || conta.bate) return "";
  const T = UMA_FICHA_POR_TURNO;
  const ps = (conta.perdidos || []).map((l) => `${l.de}${l.chave ? " (" + l.chave + ")" : ""} desfeito: ${JSON.stringify(l.falta)}`);
  if (conta.fora) ps.push("a ficha do fim passou por fora: " + JSON.stringify(conta.fora));
  const rs = (Array.isArray(repos) ? repos : []).map((r) => `reposto ${r.chave}: +${r.moedas} moedas, +${r.xp} XP`);
  return `${T.registro} ${[...ps, ...rs].join(" · ")}`;
}
