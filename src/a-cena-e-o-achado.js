/* ============================================================
   A CENA E O ACHADO (05/12/2026, Pacote AE do lote da 21.ª, a 27.ª sessão)

   Duas classes da 27.ª, e a mesma doença: duas fontes dizendo a mesma coisa
   de dois jeitos.

   AE2 — O DADO DIZ UMA COISA E O TURNO ACHA OUTRA. Uma busca com desastre
   pôs na tela, no mesmo turno, «↯ Você revira o que dá e não encontra» e
   «✓ Saber o que dizem as cartas», «✧ A bolsa de uma aposta… +22» e «+60 XP
   — um segredo arrancado ao lugar». Quem escreve cada linha:
     · a linha da falha: App (o bloco «O QUE A FALHA COBRA»), pelo catálogo
       (desafios.js#CUSTO_DE_FALHAR, `seca`), ANTES de a carta virar;
     · o ✓: a carta essencial do quadro vira SEMPRE (fase QQ: falha com
       preço) — quadro-da-quest.js#virarCarta — e a fiação escreve o
       «descobriu» do lugar (App#aplicarACartaVirada);
     · o ✧: o escondido da quest (espolios.js#achadoEscondido) acha-se pelo
       mesmo «descobriu» — e sai, falha ou não;
     · o +60: feito-do-sistema.js lê o «descobriu» do livro como segredo.
   A REGRA (a da fase QQ, agora cumprida): o resultado do dado é a entrada
   única. Na falha que vira a essencial, o que a tela diz é o preço da carta
   (⚖, a voz do «achou pagando»), não o «não encontra»; o tempo do catálogo
   não se soma ao da carta (um preço por dado); o escondido daquela quest
   fica perdido (o extra não sai na falha); e o segredo não paga XP
   (feito-do-sistema.js, `naFalha`). O envelope do Narrador diz o mesmo.

   AE1 (a roda da fogueira) — «Sentar-me com Morgane» sem Morgane em cena: a
   roda sentava toda a gente do núcleo que mora na cidade, e a pauta dizia
   dela «NA CIDADE … NÃO está nesta cena». A roda lê a presença da mesma
   fonte que a pauta e o chip (quem-esta-aqui.js): o grupo, e do núcleo só
   quem está aqui.
   ============================================================ */

const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const str = (x) => (x == null ? "" : String(x));
const sem = (s) => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const encher = (t, v) => str(t).replace(/\{(\w+)\}/g, (_, k) => str(v[k]));

export const A_CENA_E_O_ACHADO = Object.freeze({
  /* a linha da tela quando o dado falhou e a carta essencial virou: o preço da carta, na voz do «achou pagando» */
  linhaDoPreco: "⚖ {linha}",
  /* o envelope do Narrador: substitui o da falha («você NÃO revela nada»), que mentiria */
  envelope: "[TESTE — ROLADO PELO SISTEMA] {rotulo}: d20 deu {total} contra {dc}. Eu FALHEI no dado, e o sistema decidiu: EU ACHO, PAGANDO. O que veio: {face}. O preço, já cobrado: {linha}\nREGRA DESTE ENVELOPE (obrigatória): narre o achado E o preço, os dois, na mesma cena, em até três frases. NÃO transforme em sucesso limpo nem em fracasso, e NÃO diga que nada foi achado. Nenhum outro achado, item ou moeda. Devolva a palavra para mim, sem cena nova e sem fazer o tempo passar.",
  porque: Object.freeze({
    linha: "a falha que vira a essencial diz o preço da carta, não o «não encontra»: o sistema achou",
    tempo: "um preço por dado: o tempo do catálogo não se soma ao preço da carta",
    escondido: "o extra não sai na falha: o escondido da quest fica perdido quando a essencial vira pagando",
    roda: "à fogueira senta quem está em cena: o grupo, e do núcleo só quem a cena tem",
  }),
});

/* ---------------- AE2: o dado e a carta ----------------
   oDadoEAAchado({ passou, custo, vira, fala, rotulo, total, dc })
     passou — o veredito do dado (o `passou` do App: bateu, ou o por-um-fio);
     custo  — desafios.js#desfechoDaMargem (ou null);
     vira   — quadro-da-quest.js#virarCarta (ou null): a carta deste teste;
     fala   — a linha que o catálogo poria na tela (o App a calcula: falaDoCustoNaMesa/falaDoCusto).
   → { pagou, linha, minutos, envelope, semEscondido }
     pagou        — a falha virou a essencial (o sistema achou, com preço);
     linha        — a linha do custo na tela ("" = nenhuma);
     minutos      — os minutos do catálogo a cobrar (0 quando a carta paga o dela);
     envelope     — o envelope do teste a pôr no lugar do da falha ("" = o de sempre);
     semEscondido — o id da quest cujo escondido se perde ("" = nenhum). */
export function oDadoEAAchado(entrada) {
  const e = obj(entrada) || {};
  const custo = obj(e.custo);
  const v = obj(e.vira);
  const carta = v && obj(v.carta);
  const preco = v && obj(v.preco);
  const pagou = e.passou !== true && !!carta && carta.tipo === "essencial" && !!preco && !!str(preco.linha).trim();
  const padrao = { pagou: false, linha: custo ? str(e.fala) : "", minutos: custo ? Math.max(0, Number(custo.minutosExtra) || 0) : 0, envelope: "", semEscondido: "" };
  if (!pagou) return Object.freeze(padrao);
  const A = A_CENA_E_O_ACHADO;
  const linhaPreco = str(preco.linha).trim();
  const achado = obj(v.achado);
  const escreve = obj(v.escreve);
  const quest = achado && achado.especie === "passo" && (!escreve || escreve.predicado === "descobriu") ? str(achado.quest) : "";
  return Object.freeze({
    pagou: true,
    linha: encher(A.linhaDoPreco, { linha: linhaPreco }),
    minutos: 0,
    envelope: encher(A.envelope, { rotulo: str(e.rotulo) || "perícia", total: str(e.total), dc: str(e.dc), face: str(carta.face) || "o que eu vinha buscar", linha: linhaPreco }),
    semEscondido: quest,
  });
}

/* ---------------- AE1: quem se senta à fogueira ----------------
   osDaRoda({ grupo, nucleo, presentes }) → [nome]
     grupo     — quem viaja com o herói ([{ nome, invocada? }]);
     nucleo    — as pessoas do núcleo ([{ nome }]);
     presentes — quem a cena tem agora (nomes, ou { nome, nomeProprio? }), da mesma fonte da pauta e do chip.
   O grupo senta-se sempre (vai com o herói); do núcleo, só quem está na cena. */
export function osDaRoda(entrada) {
  const e = obj(entrada) || {};
  const out = [];
  const tem = (n) => out.some((x) => sem(x) === sem(n));
  for (const g of arr(e.grupo)) if (obj(g) && str(g.nome) && !g.invocada && !tem(g.nome)) out.push(str(g.nome));
  const aqui = new Set();
  for (const p of arr(e.presentes)) {
    const o = obj(p);
    for (const n of o ? [o.nome, o.nomeProprio] : [p]) if (str(n)) aqui.add(sem(n));
  }
  for (const p of arr(e.nucleo)) if (obj(p) && str(p.nome) && aqui.has(sem(p.nome)) && !tem(p.nome)) out.push(str(p.nome));
  return Object.freeze(out);
}
