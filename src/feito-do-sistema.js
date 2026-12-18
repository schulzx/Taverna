/* ============================================================
   O FEITO DADO PELO SISTEMA (13/11/2026, depois da Fase NE)

   A Fase NE fechou a porta `feito` (motor/portas-do-narrador.js): o
   Narrador já não escreve estado, e o `feito: "marco"` que ele mandava —
   o grau que `aplicarMudancas` convertia em XP (juiz.js, GRAUS) — deixou
   de chegar. O resultado medido foi o que se temia: fora da luta o herói
   quase não subia. A experiência de um turno sem espada era, inteira, uma
   decisão da IA, e a IA saiu.

   Os GRAUS ficam (pequeno 1/70, feito 1/20, marco 1/7 do vão do nível): a
   conta é boa e ninguém a questiona. O que muda é QUEM DÁ O GRAU — agora o
   sistema, a partir de factos que ele próprio escreveu:

     · o teste que passou (o desafio do catálogo, e o facto que comprou —
       facto-do-sucesso.js);
     · o segredo do passo da quest achado pela busca (a-quest-manda.js);
     · o livro de factos (livro-de-factos.js): o lugar e a terra onde nunca
       tinha estado, o segredo do lugar, a primeira conversa com alguém;
     · o marco da espinha cumprido, nos mundos sem esqueleto (nos de
       esqueleto o marco é da quest, e a quest paga — quests-do-turno.js).

   A promessa cumprida ficou de fora, e não por esquecimento: nenhum órgão
   sabe hoje se a palavra dada foi cumprida (palavra-dada.js di-lo no
   cabeçalho), e o Livro de Promessas pagava pela boca do Cronista, que a
   NE calou. Fonte que não existe não se inventa aqui.

   AS TRÊS RÉGUAS:
     1. UM GRAU POR TURNO, O MAIOR. Achar o segredo e pisar sala nova no
        mesmo turno é um feito, não um feito e uma miudez.
     2. O MESMO FACTO NÃO PAGA DUAS VEZES. Cada facto tem uma chave (a mesma
        tranca, o mesmo sítio, o mesmo segredo); a chave já vista não paga.
        Repetir a mesma Percepção no mesmo quarto rende uma vez.
     3. AS MIUDEZAS TÊM TETO POR DIA DE JOGO (`pequenosPorDia`). Quem moer
        Percepção de sala em sala sobe no máximo isso por dia — o herói não
        pode chegar ao nível seguinte a revistar gavetas.

   A MEMÓRIA vive na ficha (`personagem.memoriaDosFeitos`), campo NOVO e
   aditivo: a versão antiga não o lê, e a ficha já viaja no save, no load,
   na sala e no replay sem uma linha a mais. As chaves guardam-se como
   impressão curta (FNV-1a em base 36), para o save não engordar com
   nomes de sítios. A forma:
     { v, dia, pequenos, vistos: [impressão], testes: [impressão] }
   `vistos` — os factos do livro e da espinha (o tamanho do livro os
   limita); `testes` — os do teste e do passo (esses crescem com a
   campanha, e saem os mais velhos).

   A PRIMEIRA VEZ (memória ausente: toda campanha que já existe, e a ficha
   nova): o que o livro e a espinha já guardam é passado, e entra na
   memória CALADO — senão o primeiro turno pagaria a campanha inteira. Só o
   que o turno trouxe diretamente (o teste) paga.

   PURO E DETERMINÍSTICO. Nenhuma sorte, nenhum relógio: o dia entra por
   argumento. Nada recebido é mutado; `null` e lixo dão a lista vazia, o
   feito nulo e a memória limpa — nunca uma exceção.

   Provado em testes/teste-feito-do-sistema.mjs. Ligado em
   motor/aplicar.js (`ctx.doSistema`).
   ============================================================ */
import { GRAUS } from "./juiz.js";
import { idDoLugar } from "./livro-de-factos.js";
import { SABER_DO_HEROI } from "./motor/o-mestre-chama.js";

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (typeof x === "string" ? x.trim() : "");
const semAc = (s) => txt(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

/* ---------------- A TABELA ----------------
   `fontes`: que facto do sistema vale que grau. `de`: de onde ele vem —
   "teste" (o que o turno trouxe, e paga mesmo na primeira vez), "livro" e
   "espinha" (o que fica escrito no estado, e na primeira vez é passado).
   `porque`: a linha que o jogador lê ao lado do XP — texto de MUNDO, nunca
   o nome de um mecanismo.
   A ORDEM DAS FONTES desempata dois factos do mesmo grau no mesmo turno (a
   primeira ganha): o que custou mais ao herói vem antes.
   `pequenosPorDia`: as miudezas que pagam num dia de jogo. Calibrado pela
   intenção de GRAUS (setenta miudezas por nível): quatro por dia são ~6% de
   um nível, e uma sessão típica fora da luta vive um ou dois dias. Com seis,
   a sessão da catraca dava um terço de nível só fora da luta, antes da paga
   das quests — rápido demais para quem ainda tem lutas e fechos a somar.
   A catraca de ritmo da suíte guarda a faixa.
   `memoria`: quantas impressões cada lista guarda (`vistos` cobre o livro
   cheio — LIVRO_DE_FACTOS.pessoas + lugares — com folga para os marcos). */
export const FEITO_DO_SISTEMA = Object.freeze({
  v: 1,
  fontes: Object.freeze({
    marco: Object.freeze({ grau: "marco", de: "espinha", porque: "a história mudou de lugar" }),
    passo: Object.freeze({ grau: "feito", de: "teste", porque: "o que o caminho escondia veio à luz" }),
    /* 05/12 (Pacote AE, a 27.ª, AE2): uma busca com desastre deu «↯ … não encontra» e «+60 XP — um segredo arrancado
       ao lugar» no mesmo turno: a carta essencial vira sempre (com preço), escreve o «descobriu», e o livro pagava o
       segredo como se o dado tivesse passado. naFalha "lembra": no turno de um teste que falhou, o segredo entra na
       memória (aconteceu, e não paga depois) e não paga — achar pagando não é arrancar */
    segredo: Object.freeze({ grau: "feito", de: "livro", porque: "um segredo arrancado ao lugar", naFalha: "lembra" }),
    cidade: Object.freeze({ grau: "feito", de: "livro", porque: "uma terra onde você nunca tinha posto o pé" }),
    /* 18/12 (Pacote AU, a 34.ª, P1-17): «Sento num banco, peço água e fico calado» passou SEM DADO pelo sim da conversa
       (o-mestre-vivo-no-jogo.js#oQueAconteceSemDado) e a ficha ganhou «+17 XP · um risco enfrentado, e vencido» — o que
       passa sem dado não teve risco. `pede: "dado"`: o teste do turno que veio com `semDado: true` (o que acontece sem
       rolar, o que o Mestre concede) não paga por esta fonte; o passo que ele achou continua a pagar pelo dele */
    teste: Object.freeze({ grau: "pequeno", de: "teste", porque: "um risco enfrentado, e vencido", pede: "dado" }),
    /* 19/11 (o-mestre-vivo.md §19): era «o que você tentou, conseguiu» — a
       sessão mv-3 o leu como o sistema contando o próprio resultado */
    lugar: Object.freeze({ grau: "pequeno", de: "livro", porque: "um lugar por onde você nunca tinha passado" }),
    /* 05/12 (Pacote AA do lote da 21.ª, a 26.ª, miúdo 2): «+17 XP · uma conversa que ficou» saía em frase de partir e de
       comprar. A causa: o «falou» do livro é escrito pelo Cronista DEPOIS da prosa, e o feito do turno é pago antes dele —
       a conversa do turno N era paga no N+1, fosse ele o que fosse. `pede: "fala"`: a conversa só paga num turno em que
       alguém falou com o herói (as bocas do turno, App#falasDoTurnoRef); noutro, fica no livro, sem entrar na memória, e
       paga na próxima conversa */
    conversa: Object.freeze({ grau: "pequeno", de: "livro", porque: "uma conversa que ficou", pede: "fala" }),
  }),
  pequenosPorDia: 4,
  /* O RISCO VENCIDO TEM TETO PRÓPRIO (22/11, a décima sexta sessão do Mestre
     vivo, §7). Na sessão 16 os quatro do dia foram-se nas frases 3 a 7 (duas
     conversas, dois sítios novos) e a sessão inteira coube num dia: o Espreitar
     diante da lenda, a subida da torre e a Enganação que passaram depois não
     renderam nada — 26 frases sem um ponto antes do fecho e 26 depois. Um mestre
     de mesa paga o risco vencido e não paga a conversa fiada: o teste que passou
     com algo em jogo (o desafio fora de `olhar`) conta noutro teto,
     `riscosPorDia`; olhar à volta, ler, lembrar e escutar continuam no teto das
     miudezas — moer Percepção de quarto em quarto não sobe ninguém. */
  riscosPorDia: 4,
  olhar: Object.freeze(["buscar", "investigar", "escutar", "lembrar", "fraqueza", "mentira", "rastrear", "arcano", "orientar", "diagnosticar", "heraldica"]),
  memoria: Object.freeze({ vistos: 300, testes: 120 }),
});

const F = FEITO_DO_SISTEMA.fontes;
const ORDEM = Object.keys(F);
const pesoDoGrau = (g) => (GRAUS[g] ? GRAUS[g].fracao : 0);
const listaDe = (fonte) => (F[fonte] && F[fonte].de === "teste" ? "testes" : "vistos");

/* a impressão curta de uma chave (FNV-1a de 32 bits, em base 36): a mesma
   em qualquer máquina, e ~7 caracteres no save em vez do nome do sítio */
function impressao(chave) {
  let h = 0x811c9dc5;
  const s = String(chave);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

/* S5 (15/11, os três primeiros minutos): a terra onde o herói nasce não
   paga. Na sessão de 15/11 o 1.º turno deu «+60 XP · uma terra onde nunca
   tinhas posto o pé» pela cidade onde a campanha começa — o herói é de lá,
   e a memória dele nasce com ela. O facto dela não entra na lista.
   O id do livro da terra natal (`cidade|<nome>`), ou "" — a entrada
   `terra`, senão os mesmos caminhos que o saber do herói usa
   (SABER_DO_HEROI.terraNaEspinha). */
function idDaTerraNatal(e) {
  let terra = txt(e.terra);
  const esp = obj(e.espinha);
  if (!terra && esp) {
    for (const cam of SABER_DO_HEROI.terraNaEspinha) {
      const v = cam.reduce((x, k) => (obj(x) ? x[k] : undefined), esp);
      if (txt(v)) { terra = txt(v); break; }
    }
  }
  if (!terra) return "";
  try { return idDoLugar(null, { cidade: terra }) || ""; } catch { return ""; }
}

/* ---------------- OS FACTOS DO TURNO ----------------
   osFactosDoTurno(entrada) → [{ fonte, chave }]
   `entrada` (tudo opcional):
     teste   — { desafio, sucesso, facto?, quem?, semDado? }: o teste do turno (o id do
               desafio no catálogo, se passou, e o que oFactoDoSucesso deu;
               `semDado: true` quando passou sem rolar — não paga como risco);
     factos  — o livro de factos (estado.factos);
     espinha — a espinha (os marcos feitos; nos mundos de esqueleto, nada);
     lugar   — onde o herói está (o nome, ou { nome, dentroDe });
     cidade  — a cidade;
     houveFala — alguém falou com o herói neste turno (false: a conversa espera; ausente: como antes).
   A lista diz o que É verdade agora; o que já pagou decide-o a memória. */
export function osFactosDoTurno(entrada) {
  const e = obj(entrada) || {};
  const out = [];
  const por = (fonte, chave) => { if (chave) out.push(Object.freeze({ fonte, chave })); };

  /* o teste que passou, e o passo que ele achou */
  const t = obj(e.teste);
  if (t && t.sucesso === true && txt(t.desafio)) {
    const f = obj(t.facto);
    const a = f && obj(f.achado);
    if (a && a.especie === "passo") por("passo", `passo|${semAc(a.quest)}|${semAc(a.etapa)}` + (a.quest ? "" : `|${semAc(a.id)}`));
    const l = obj(e.lugar);
    const sitio = semAc(l ? (l.nome || l.dentroDe) : e.lugar);
    const de = f && obj(f.de) ? Object.keys(f.de).sort().map((k) => `${k}=${semAc(String(f.de[k]))}`).join(",") : "";
    const semRisco = F.teste.pede === "dado" && t.semDado === true;
    if (!semRisco) {
      por("teste", `teste|${semAc(t.desafio)}|${semAc(e.cidade)}|${sitio}|${semAc(t.quem)}|${de}`);
      if (!FEITO_DO_SISTEMA.olhar.includes(semAc(t.desafio)) && out.length) out[out.length - 1] = Object.freeze({ ...out[out.length - 1], risco: true });
    }
  }

  /* o livro: os lugares (a terra, o sítio, o segredo) e a conversa */
  const lv = obj(e.factos);
  const lugares = obj(lv && lv.lugares) || {};
  const natal = idDaTerraNatal(e);
  for (const id of Object.keys(lugares).sort()) {
    const x = obj(lugares[id]);
    if (!x) continue;
    /* S5: a terra natal não é «uma terra onde nunca tinhas posto o pé» */
    if (obj(x.esteve) && id !== natal) por(id.startsWith("cidade|") ? "cidade" : "lugar", `esteve|${id}`);
    if (obj(x.descobriu)) por("segredo", `descobriu|${id}`);
    /* AE2: o segredo do turno de um teste que falhou fica só lembrado (FEITO_DO_SISTEMA.fontes.segredo.naFalha) */
    if (obj(x.descobriu) && t && t.sucesso === false && F.segredo.naFalha === "lembra") out[out.length - 1] = Object.freeze({ ...out[out.length - 1], semPaga: true });
  }
  const pessoas = obj(lv && lv.pessoas) || {};
  for (const id of Object.keys(pessoas).sort()) {
    const x = obj(pessoas[id]);
    if (x && obj(x.falou) && !(F.conversa.pede === "fala" && e.houveFala === false)) por("conversa", `falou|${id}`);
  }

  /* os marcos da espinha, só onde a quest não os paga (sem esqueleto) */
  const esp = obj(e.espinha);
  if (esp && !esp.esqueleto) {
    arr(esp.atos).forEach((at, ia) => {
      const nAto = at && Number.isFinite(at.ato) ? at.ato : ia;
      arr(at && at.marcos).forEach((m, im) => { if (m && m.feito === true) por("marco", `marco|${nAto}|${im}`); });
    });
  }
  return out;
}

/* ---------------- A MEMÓRIA ----------------
   garantirMemoriaDosFeitos(x) → a memória limpa, ou null quando não há
   (a primeira vez: ver o cabeçalho). Sempre um objeto novo. */
function garantirMemoriaDosFeitos(x) {
  const m = obj(x);
  if (!m) return null;
  const M = FEITO_DO_SISTEMA.memoria;
  const lista = (l, teto) => [...new Set(arr(l).filter((s) => typeof s === "string" && s && s.length <= 16))].slice(-teto);
  return {
    v: FEITO_DO_SISTEMA.v,
    dia: Number.isFinite(m.dia) ? m.dia : null,
    pequenos: Number.isInteger(m.pequenos) && m.pequenos > 0 ? m.pequenos : 0,
    /* 22/11: os riscos vencidos pagos hoje (campo novo e aditivo da memória) */
    riscos: Number.isInteger(m.riscos) && m.riscos > 0 ? m.riscos : 0,
    vistos: lista(m.vistos, M.vistos),
    testes: lista(m.testes, M.testes),
  };
}

const jaVisto = (mem, f) => !!mem && mem[listaDe(f.fonte)].includes(impressao(f.chave));
/* as miudezas pagas HOJE: noutro dia o contador recomeça */
const pequenosDeHoje = (mem, dia) => (!mem ? 0 : Number.isFinite(dia) && mem.dia !== dia ? 0 : mem.pequenos);
const riscosDeHoje = (mem, dia) => (!mem ? 0 : Number.isFinite(dia) && mem.dia !== dia ? 0 : mem.riscos || 0);

/* ---------------- O FEITO DO TURNO ----------------
   oFeitoDoTurno(factos, memoria, { dia }) → { grau, porque, chave, fonte } | null
   Os factos de osFactosDoTurno; a memória da ficha. Um grau, o maior, entre
   os factos que ainda não pagaram (e, sem memória, só os do teste); a
   miudez para no teto do dia. */
export function oFeitoDoTurno(factos, memoria, opcoes) {
  const mem = garantirMemoriaDosFeitos(memoria);
  const o = obj(opcoes) || {};
  const dia = Number.isFinite(o.dia) ? o.dia : null;
  const tetoDoDia = pequenosDeHoje(mem, dia) >= FEITO_DO_SISTEMA.pequenosPorDia;
  const tetoDosRiscos = riscosDeHoje(mem, dia) >= FEITO_DO_SISTEMA.riscosPorDia;
  let melhor = null;
  for (const f0 of arr(factos)) {
    const f = obj(f0);
    if (!f || !F[f.fonte] || !txt(f.chave)) continue;
    const linha = F[f.fonte];
    if (!mem && linha.de !== "teste") continue;
    if (jaVisto(mem, f)) continue;
    if (f.semPaga === true) continue; /* AE2: lembrado, não pago */
    /* o risco vencido conta no teto dele; esgotado, ainda cabe no das miudezas */
    if (linha.grau === "pequeno" && tetoDoDia && !(f.risco === true && !tetoDosRiscos)) continue;
    const ganha = !melhor
      || pesoDoGrau(linha.grau) > pesoDoGrau(melhor.grau)
      || (pesoDoGrau(linha.grau) === pesoDoGrau(melhor.grau) && ORDEM.indexOf(f.fonte) < ORDEM.indexOf(melhor.fonte));
    if (ganha) melhor = { grau: linha.grau, porque: linha.porque, chave: f.chave, fonte: f.fonte, ...(f.risco === true && linha.grau === "pequeno" && !tetoDosRiscos ? { risco: true } : {}) };
  }
  return melhor ? Object.freeze(melhor) : null;
}

/* lembrarOsFeitos(memoria, factos, pago, { dia }) → a memória nova
   TODOS os factos do turno entram (os que não pagaram também: aconteceram,
   e o grau do turno já foi dado ao maior); `pago` — o feito que o SISTEMA
   pagou neste turno (null se nenhum, ou se foi o do Narrador) — conta a
   miudez no dia. A memória recebida não é tocada. */
export function lembrarOsFeitos(memoria, factos, pago, opcoes) {
  const mem = garantirMemoriaDosFeitos(memoria) || { v: FEITO_DO_SISTEMA.v, dia: null, pequenos: 0, riscos: 0, vistos: [], testes: [] };
  const o = obj(opcoes) || {};
  const dia = Number.isFinite(o.dia) ? o.dia : mem.dia;
  const listas = { vistos: [...mem.vistos], testes: [...mem.testes] };
  for (const f0 of arr(factos)) {
    const f = obj(f0);
    if (!f || !F[f.fonte] || !txt(f.chave)) continue;
    const l = listas[listaDe(f.fonte)];
    const h = impressao(f.chave);
    if (!l.includes(h)) l.push(h);
  }
  const p = obj(pago);
  /* o risco vencido pago conta no teto dele; a miudez, no das miudezas */
  const ehRisco = !!(p && p.grau === "pequeno" && p.risco === true);
  const pequenos = pequenosDeHoje(mem, dia) + (p && p.grau === "pequeno" && !ehRisco ? 1 : 0);
  const riscos = riscosDeHoje(mem, dia) + (ehRisco ? 1 : 0);
  const M = FEITO_DO_SISTEMA.memoria;
  return {
    v: FEITO_DO_SISTEMA.v, dia, pequenos, ...(riscos ? { riscos } : {}),
    vistos: listas.vistos.slice(-M.vistos),
    testes: listas.testes.slice(-M.testes),
  };
}
