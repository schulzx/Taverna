/* ============================================================
   QUEM ESTÁ AQUI (S4 do lançamento, 16/11/2026) — uma só verdade

   Quatro provas jogadas (15–16/11) viram o mesmo defeito por quatro
   portas: Cedric e Runa, moradores de Monte Profundo, «em cena» na
   Paliçada de Sangue Velho, a 19 km da cidade; Isen e Ceridwen sentados à
   fogueira do grupo lá fora; o guarda-portão da cidade nas pedras e na
   estalagem; e, no mesmo turno, a tela a dizer «Em cena: Perrine e Isen»
   enquanto a pauta do Narrador dizia «Cedric · Runa».

   A CAUSA (cena.js#elencoDaCena): quem está aqui era decidido só pela
   CIDADE — «vive em Monte Profundo» é presente em Monte Profundo — e a
   boca de uma masmorra a 19 km, ou o arredor a uma hora de caminhada, não
   muda a cidade (`lugarRef` muda; `cidadeAtualRef` fica). A cidade inteira
   ia atrás do herói até à Paliçada. A fogueira (App#rodaDaFogueira) lia a
   mesma cidade para chamar o núcleo dela à roda, e a tela (App#
   contextoDoEmCena) montava a lista SEM a pessoa do passo que a pauta
   (motor/pauta-do-turno.js) já via — duas listas, duas verdades.

   A REGRA DE MESA, numa função só, que os três leitores chamam:
     · fora dos muros (a estrada, a boca da masmorra, um arredor que o
       sistema conhece) a gente da cidade fica LÁ: vai para o `longe` com
       `dias: 0` e `laFora` (a cidade), o balde que o Narrador já lê como
       «não aparece nesta cena» (o mesmo da masmorra, MM14 · 9). Ficam o
       grupo e quem a ficha põe NESTE sítio;
     · dentro da cidade, num sítio dela, quem a ficha põe NOUTRO sítio
       conhecido da cidade está no posto dele (o guarda no portão, não na
       estalagem). Quem não diz sítio nenhum continua plausível, como
       sempre: o portão morde só o necessário;
     · a pessoa do passo (a-pessoa-do-passo.js) e a pessoa de uma carta do
       quadro da quest, com o herói no sítio dela, ESTÃO aqui — as duas
       entram pela mesma porta (`doPasso` de em-cena.js);
     · o núcleo da cidade só conta como «daqui» dentro dos muros
       (`foraDaCidade`, lido em em-cena.js §3 e na fogueira).

   S4c (16/11, a prova jogada com a IA real): DENTRO da cidade a tela
   nunca disse «EM CENA» em quatro sítios, e a prosa pôs gente em cada um
   (Fenna na Roda dos Insones, Ivarr e Ceridwen no Mercado de Cordas). A
   causa: quem o sistema põe NUM sítio é a gente da base daquele local
   (mundo-base.js#genteDoLocal: o taverneiro, a serviçal) — e ela só
   entrava aqui pela carta do quadro; o registo de gente tem por paradeiro
   a cidade (fim-do-turno.js cria-a com «local: cidadeAtual»), e em-cena.js
   só a dá à vista com a prosa a mostrá-la. A cena ficava sem ninguém, a
   pauta oferecia «a quem não tem nome: …» e o Narrador inventava. Agora:
     · «doSitio»: num sítio da cidade, a gente da base daquele local e quem
       a ficha do registo põe ali ESTÃO em cena — a mesma lista na tela e na
       pauta (em-cena.js §1c);
     · «naoEstaoAqui»: quem a prosa recente citou e o sistema sabe noutro
       sítio (o longe, a gente da base de outro local) — o veto da pauta;
     · «quemAgeAqui»: a lista que o Intérprete (A GENTE) e quem pergunta
       «há gente aqui?» leem — num sítio, só quem está nele.

   Puro, sem React, determinístico (nenhum sorteio). Provado em
   testes/teste-quem-esta-aqui.mjs.
   ============================================================ */
import { elencoDaCena, masmorraAberta } from "./cena.js";
import { fichaDaPessoa } from "./gente-por-dentro.js";
import { quemAtende } from "./elenco-do-lugar.js";
import { oficioNoGenero } from "./nomes.js";
import { ESTADO_SEM_VOLTA } from "./npcs.js";
import { SO_DA_PROSA } from "./em-cena.js";
import { comEm } from "./lugar.js";
import { catalogoDasListas, oNomeDitoDiz, candidatos, catalogoDoElenco, idDe, idNaPresenca, idsDaGente, QUEM_E_QUEM_DITO, rotuloDe, palavrasDoNome, nomesSemRepetir } from "./quem-e-quem.js";

const ehObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const semArtigo = (x) => sem(x).replace(/^(o|a|os|as)\s+/, "");
const nomeDe = (x) => str(ehObj(x) ? x.nome : x).trim();
const mesmo = (a, b) => { const x = sem(a), y = sem(b); return !!x && !!y && (x === y || x.split(",")[0].trim() === y.split(",")[0].trim()); };

/* ---------------- A TABELA ----------------
   `distanciasFora`: os lugares (lugar.js, DISTANCIAS) que ficam sempre fora
   dos muros — «perto» é a boca da masmorra (boca.js, IDA_A_MASMORRA).
   `arredores`: o lugar «arredores» só conta como fora quando o sistema o
   conhece como arredor da cidade (a lista `lugares` com `onde: "arredores"`)
   — `distanciaPorTexto` dá «arredores» a todo nome que não reconhece, e a
   casa do moleiro que o Cronista registou não leva a cidade embora.
   `sitioMinimo`: um nome de sítio mais curto que isto casaria com pedaço de
   qualquer `local`. `daCarta`: como a carta do quadro entra na lista. */
export const QUEM_ESTA_AQUI_TABELA = Object.freeze({
  distanciasFora: Object.freeze(["perto"]),
  arredores: "arredores",
  ondeArredor: "arredores",
  sitioMinimo: 4,
  daCarta: Object.freeze({ deOnde: "carta", formas: Object.freeze(["pessoa"]), estados: Object.freeze(["costas"]) }),
  /* S4c: quem o posto põe neste sítio entra assim (em-cena.js §1c) */
  doSitio: Object.freeze({ deOnde: "sitio", max: 4 }),
  /* S4c: o veto de quem não está — quantas falas do Mestre se releem, quantos
     nomes cabem na linha, o primeiro nome que basta sozinho, o teto da linha */
  naoEstao: Object.freeze({ falas: 2, max: 3, primeiroMinimo: 4, letras: 200,
    /* 04/12 (Pacote R): «ficou em O Posto Perdido» → «ficou no Posto Perdido» (lugar.js#comEm) */
    linha: (nomes, onde, aqui) => "pôr a agir ou a falar quem não está nesta cena: " + nomes.join(", ") + (onde ? " (ficou " + comEm(onde) + ")" : "") + (aqui.length ? "; aqui estão " + aqui.join(", ") : "; aqui só está você") }),
  porque: "quem está aqui é quem está no lugar onde o herói está: a cidade não vai atrás dele para fora dos muros",
});

/* OS SÍTIOS DAS CIDADES CONHECIDAS (04/12, Pacote U, a 25.ª, V7): o que quem chama passa em «sitios» —
   [{ nome, cidade }] de cada cidade que o herói já descobriu (e da de agora). «sitiosDe(cidade)» devolve os
   sítios dela (no App: locaisDaCidade e arredoresDaCidade, pela semente). Puro: a mesma semente, a mesma
   lista. «max»: o teto de cidades lidas (o mapa de uma campanha longa não paga a conta inteira). */
export const OS_SITIOS_CONHECIDOS = Object.freeze({ max: 24 });
export function osSitiosConhecidos(mapa, sitiosDe, cidadeAtual) {
  try {
    const cs = arr(ehObj(mapa) ? mapa.cidades : []).filter((c) => ehObj(c) && nomeDe(c) && (c.descoberta || c.pisada || sem(c.nome) === sem(cidadeAtual)));
    const out = [];
    for (const c of cs.slice(0, OS_SITIOS_CONHECIDOS.max)) {
      let ls = [];
      try { ls = typeof sitiosDe === "function" ? arr(sitiosDe(c)) : []; } catch { ls = []; }
      for (const l of ls) if (ehObj(l) && nomeDe(l)) out.push({ nome: nomeDe(l), cidade: nomeDe(c) });
    }
    return out;
  } catch { return []; }
}

/* O LUGAR DA GENTE DA QUEST (08/12, Pacote AI do lote da 21.ª, a 29.ª, AI2) — quem a quest deixou num lugar fica lá.
   A fera da primeira quest da Torre entrou no registo pelo encontro (o-confronto-da-quest.js#aFichaDoEncontrado) com
   «local: Balcão do Degrau», e a Torre dá o mesmo nome à feira de todo andar: no Andar 2 ela «estava aqui». A quest
   sabe onde deixou cada um — o papel de pessoa com cidade e sítio, a casa dele, e a etapa que a põe num lugar
   (`onde: { fera: "toca" }`) com a cidade do lugar. → [{ nome (o sítio), cidade, quem: [nome da pessoa] }], a mesma
   forma de «sitios» (cena.js#cidadeDoSitio lê `quem` antes do empate). Puro: a mesma quest, a mesma lista.
     registos — os registos das quests (espinha.quests.registos: { id, papeis: { chave: { nome, tipo, cidade, local,
                casa } } }), abertos e fechados: quem a quest fechada deixou num lugar continua lá;
     etapasDe  — (id) → as etapas da quest na biblioteca (biblioteca-de-quests.js#questPorId), para o `onde`. */
export function osLugaresDaGenteDaQuest(registos, etapasDe) {
  const out = [];
  const por = (sitio, cidade, quem) => {
    const n = str(sitio).trim(), c = str(cidade).trim(), q = str(quem).trim();
    if (!n || !c || !q) return;
    const ja = out.find((x) => sem(x.nome) === sem(n) && sem(x.cidade) === sem(c));
    if (ja) { if (!ja.quem.some((y) => sem(y) === sem(q))) ja.quem.push(q); return; }
    out.push({ nome: n, cidade: c, quem: [q] });
  };
  try {
    const lista = Array.isArray(registos) ? registos : ehObj(registos) ? Object.values(registos) : [];
    for (const r of lista) {
      if (!ehObj(r) || !ehObj(r.papeis)) continue;
      const papeis = r.papeis;
      const ehLugar = (p) => ehObj(p) && p.tipo === "lugar";
      let etapas = [];
      try { etapas = typeof etapasDe === "function" ? arr(etapasDe(str(r.id))) : []; } catch { etapas = []; }
      for (const [chave, p] of Object.entries(papeis)) {
        if (!ehObj(p) || ehLugar(p) || !nomeDe(p)) continue;
        if (str(p.local).trim()) por(p.local, p.cidade, nomeDe(p));
        if (ehObj(p.casa)) por(p.casa.local, p.casa.cidade, nomeDe(p));
        for (const e of etapas) {
          const onde = ehObj(e) && ehObj(e.onde) ? e.onde : null;
          const L = onde && typeof onde[chave] === "string" ? papeis[onde[chave]] : null;
          if (ehObj(L) && nomeDe(L)) por(nomeDe(L), L.cidade, nomeDe(p));
        }
      }
    }
  } catch { /* sem quest legível, sem entrada */ }
  return out;
}

/* A LISTA QUE A TELA MOSTRA (08/12, Pacote AI do lote da 21.ª, a 29.ª, AI1) — uma só, para toda porta.
   T1 da 29.ª, no primeiro turno depois de recarregar o save: «Peço a Freya um quarto…» → «🤝 Freya Filho da Névoa
   não está aqui.», com o chip «Em cena: Freya Filho da Névoa» na tela. A presença lia «quem a tela mostra» de uma
   cópia que só a pauta do turno escrevia (App#emCenaRef): vazia até o primeiro turno depois de carregar, e de um
   turno atrás depois dele. O chip lê a lista das fichas (App#listaDasFichasRef, montada com a última fala do
   Mestre). Esta função diz qual vale: a das fichas, que é a que o jogador vê; sem ela (antes da primeira fala), a da
   pauta; sem nenhuma, ninguém. As duas são listas de em-cena.js#montarEmCena. → a lista (nunca null). */
/* 08/12 (Pacote AK do lote da 21.ª, a 30.ª B2): A LISTA É DE UM LUGAR. A lista das fichas é montada com a última fala
   do Mestre, no lugar onde ela foi dita; no turno em que o lugar muda (a partida, a chegada, a subida de andar), a
   presença ainda a lia antes da fala nova — na estrada para Forte Rasa a pauta disse «aqui estão só: Kolvar (comigo),
   Kael (moço da casa)…», gente d'O Arqueiro do Carvoeiro. A lista leva o lugar em que nasceu (`aListaDoLugar`, com
   quem-esta-aqui.js#ondeDaCena), e `onde` diz o lugar da cena agora: a lista de outro lugar não vale (ninguém dela
   está aqui). Sem `onde`, ou a lista sem carimbo, a regra de antes. */
export function aListaQueATelaMostra(fichas, pauta, onde) {
  const agora = typeof onde === "string" && onde ? onde : null;
  const doLugar = (l) => agora === null || typeof l.onde !== "string" || l.onde === agora;
  if (Array.isArray(fichas) && fichas.length) return doLugar(fichas) ? fichas : [];
  if (Array.isArray(pauta) && doLugar(pauta)) return pauta;
  return [];
}
export function aListaDoLugar(lista, onde) {
  const l = Array.isArray(lista) ? [...lista] : [];
  if (typeof onde === "string" && onde) l.onde = onde;
  return l;
}

/* O herói está fora dos muros? A estrada (jornada), a boca da masmorra, um
   arredor que o sistema conhece. A masmorra aberta é da cena.js. */
export function foraDosMuros(estado) {
  const e = ehObj(estado) ? estado : {};
  const T = QUEM_ESTA_AQUI_TABELA;
  if (ehObj(e.jornada)) return true;
  const L = ehObj(e.lugar) ? e.lugar : null;
  if (!L || !nomeDe(L)) return false;
  const d = str(L.distancia);
  if (T.distanciasFora.includes(d)) return true;
  if (d !== T.arredores) return false;
  return arr(e.lugares).some((l) => ehObj(l) && str(l.onde) === T.ondeArredor && semArtigo(l.nome) === semArtigo(L.nome));
}

/* o `local` da ficha nomeia este sítio? */
function nomeiaSitio(local, sitio) {
  const s = semArtigo(sitio);
  return s.length >= QUEM_ESTA_AQUI_TABELA.sitioMinimo && sem(local).includes(s);
}

/* As pessoas das cartas do quadro que esperam o herói: a essencial de forma
   «pessoa», ainda de costas, no passo de agora (não futura), com o sítio
   onde a ficha ou a gente da base a põe. → [{ nome, onde, rotulo }] */
export function pessoasDasCartas(quadros, ctx) {
  const c = ehObj(ctx) ? ctx : {};
  const npcs = ehObj(c.npcs) ? c.npcs : {};
  const gente = arr(c.gente);
  const D = QUEM_ESTA_AQUI_TABELA.daCarta;
  const out = [];
  for (const q of arr(quadros)) {
    for (const k of arr(ehObj(q) ? q.cartas : [])) {
      if (!ehObj(k) || k.tipo !== "essencial" || k.futura || !D.formas.includes(k.forma) || !D.estados.includes(k.estado)) continue;
      const nome = nomeDe(ehObj(k.escreve) ? k.escreve : null);
      if (!nome || out.some((x) => mesmo(x.nome, nome))) continue;
      const ficha = Object.values(npcs).find((n) => ehObj(n) && mesmo(n.nome, nome));
      const daBase = gente.find((p) => ehObj(p) && mesmo(p.nome, nome));
      const onde = str((ficha && ficha.local) || (daBase && daBase.local) || "").trim();
      if (!onde) continue;
      /* 23/11 (a décima sétima sessão): o ofício no gênero da pessoa — «sacerdote(isa)» cru não vai à tela */
      out.push({ nome, onde, rotulo: oficioNoGenero(str(daBase && (daBase.papel || daBase.oficio) || (ficha && ficha.papel) || "").trim(), str((daBase && (daBase.genero_pessoa || daBase.genero)) || (ficha && ficha.genero))) });
    }
  }
  return out;
}

/* ============================================================
   `quemEstaAqui(estado)` — `estado` (tudo opcional; lixo e null não estouram):
     npcs, cidadeAtual, mapa      — o registo e onde o herói está
     personagem | grupo           — quem anda com ele
     masmorra, jornada, lugar     — o sítio de agora
     lugares                      — os sítios daqui ([{ nome, onde }], App#lugaresDaqui)
     doPasso                      — quem o passo pôs aqui (aPessoaDoPasso, já filtrado)
     quadros, gente               — as cartas do quadro e a gente da base desta cidade
     sitios                       — [{ nome, cidade }], os sítios das cidades conhecidas (Pacote U, V7)
   → { aqui, longe, doPasso, fora, grupo }
     `aqui`/`longe`: o formato de `elencoDaCena` (o mesmo que todos já leem);
     `doPasso`: [{ nome, rotulo, sabe, aqui, deOnde }] para `montarEmCena`;
     `fora`: fora dos muros (o núcleo da cidade não é «daqui»).
   23/11 (identidade · etapa 2): toda entrada leva o `id` do catálogo
   (quem-e-quem.js) — aditivo: quem lê o nome continua a ler o nome. Com
   `porId: true` (o Mestre vivo), quem é igual a quem decide-se pelo id: o
   segundo homônimo no mesmo sítio fica, e não se funde no primeiro. Sem a
   chave, as listas de sempre, byte a byte (só com o `id` a mais).
   ============================================================ */
export function quemEstaAqui(estado) {
  const e = ehObj(estado) ? estado : {};
  const porId = e.porId === true;
  const pers = ehObj(e.personagem) ? e.personagem : {};
  const grupo = arr(e.grupo || pers.grupo).filter((g) => ehObj(g) && nomeDe(g));
  const noGrupo = new Set(grupo.map((g) => sem(g.nome)));
  let el = { aqui: [], longe: [] };
  /* 04/12 (Pacote U, a 25.ª, V7): «sitios» — os sítios das cidades que o herói conhece; quem o registo põe num
     sítio de outra cidade fica lá (cena.js#cidadeDoSitio), e não vai atrás do herói pela estrada */
  try { el = elencoDaCena(ehObj(e.npcs) ? e.npcs : {}, str(e.cidadeAtual), e.mapa, { comGrupo: grupo, masmorra: e.masmorra, ...(Array.isArray(e.sitios) ? { sitios: e.sitios } : {}) }) || el; } catch { el = { aqui: [], longe: [] }; }
  const fora = !masmorraAberta(e.masmorra) && foraDosMuros(e);
  const L = ehObj(e.lugar) && nomeDe(e.lugar) ? e.lugar : null;
  const cidade = str(e.cidadeAtual).trim();
  /* os outros sítios conhecidos da cidade (não este, nem o prédio de que este é cômodo) */
  const outros = arr(e.lugares).filter((l) => ehObj(l) && nomeDe(l) && str(l.onde) !== QUEM_ESTA_AQUI_TABELA.ondeArredor
    && (!L || (semArtigo(l.nome) !== semArtigo(L.nome) && semArtigo(l.nome) !== semArtigo(L.dentroDe))));
  /* o catálogo desta cena: a gente da base, o registo, o grupo — os ids saem dele */
  let cat = null;
  /* 03/12 (Pacote L): quem ACOMPANHA (o-acompanhante.js#aCompanhiaDe, `acompanha: true`) está onde o herói
     está — entra no `noGrupo` e no elenco como «viaja com você» —, mas a ficha dele é a do registo, e não a de
     um companheiro: o catálogo de ids não o lê como do grupo */
  const grupoDeVerdade = grupo.filter((g) => g.acompanha !== true);
  try { cat = catalogoDoElenco({ gente: arr(e.gente), npcs: ehObj(e.npcs) ? e.npcs : {}, grupo: grupoDeVerdade, cidade, heroi: nomeDe(pers) }, e.pessoas); } catch { cat = null; }
  const fim = (id) => (id && cat && cat.alias && cat.alias[id]) || id;
  /* 01/12 (Lote P, 19.ª sessão, T24): UMA PESSOA, UM ID NA PRESENÇA. O chip disse «Wystan, Wystan, de O
     Posto Partido…»: a pessoa do passo chegou com um id que o catálogo não conhece (o do papel da quest),
     a mesma Wystan do posto e do registo entrou com o id do catálogo, e o rótulo do homônimo separou as
     duas. O id que a entrada traz vale se o catálogo o conhece (pelo alias, até ao fim); o que ele não
     conhece cede ao id do catálogo para o nome, quando o nome dá uma pessoa só. Sem catálogo, ou com o
     nome ambíguo, o id que veio. */
  const conhece = (id) => !!id && !!cat && (Object.prototype.hasOwnProperty.call(cat.porId || {}, id) || Object.prototype.hasOwnProperty.call(cat.alias || {}, id));
  const idCanonico = (x) => {
    const dado = ehObj(x) && typeof x.id === "string" ? x.id.trim() : "";
    if (dado && conhece(dado)) return fim(dado);
    if (!cat) return dado;
    let cs = [];
    try { cs = candidatos(nomeDe(x), cat).filter((c) => c.porque !== "heroi"); } catch { cs = []; }
    return cs.length === 1 ? fim(cs[0].id) : dado;
  };
  const canonico = (x) => { if (!ehObj(x) || typeof x.id !== "string" || !x.id) return x; const id = idCanonico(x); return id && id !== x.id ? { ...x, id } : x; };
  let idsG = [];
  try { idsG = idsDaGente(arr(e.gente).map((g) => (ehObj(g) ? g : { nome: g })), cidade); } catch { idsG = []; }
  const idDaGenteEm = (p) => { const i = arr(e.gente).indexOf(p); return i >= 0 ? fim(idsG[i] || "") : ""; };
  const idNaGente = (gid) => { const p = arr(e.gente).find((g) => ehObj(g) && g.id === gid); return p ? idDaGenteEm(p) : ""; };
  /* a chave do registo de quem elencoDaCena devolveu (a ficha espalhada): a ficha de
     mesmo nome que mais campos partilha — o homônimo do registo (Hilda e Hilda~2) dá
     cada um a sua */
  const npcsE = ehObj(e.npcs) ? e.npcs : {};
  const chaveCache = new Map(), chavesUsadas = new Set();
  const idDoRegisto = (n) => {
    if (!ehObj(n)) return "";
    if (chaveCache.has(n)) return chaveCache.get(n);
    const ks = Object.keys(npcsE).filter((k) => ehObj(npcsE[k]) && npcsE[k].nome === n.nome && !chavesUsadas.has(k));
    const nota = (k) => ["local", "cidade", "papel", "status", "semente", "genero"].filter((c) => str(npcsE[k][c]) === str(n[c])).length;
    const k = ks.sort((a, b) => nota(b) - nota(a))[0];
    let id = "";
    if (k) { chavesUsadas.add(k); id = fim(idDe({ chave: k, id: npcsE[k].id }, "registo")); }
    chaveCache.set(n, id);
    return id;
  };
  const aqui = [], longe = [...arr(el.longe)];
  /* 22/11 (a décima segunda sessão, «Quorin» em todo lugar): quem a base põe
     num posto tem a casa da base, diga o registo o que disser (aCasaNaBase);
     o companheiro do registo anda com o herói e fica fora desta regra */
  /* 05/12 (Pacote AC, a 27.ª sessão): QUEM A QUEST PÔS NUM LUGAR (o registo diz «daQuest», quests-do-turno.js
     4b) está lá: o lugar da quest vence a casa da base e a hora do ofício — o acusado está na cela de madrugada */
  /* …e quem o herói ainda não conhece vem no elenco do passo da quest (a-quest-manda.js, «noLugar»); a gente do
     vilão que ele ainda não viu («escondido») não entra por aqui */
  const postas = [];
  for (const p of arr(e.passos)) for (const c of arr(ehObj(p) ? p.elenco : [])) if (ehObj(c) && c.noLugar === true && !c.escondido && nomeDe(c) && str(c.onde).trim()) postas.push(c);
  const pelaQuest = new Set([...Object.values(ehObj(e.npcs) ? e.npcs : {}).filter((n) => ehObj(n) && typeof n.daQuest === "string" && n.daQuest && nomeDe(n)), ...postas].flatMap((n) => { let c = null; try { c = aCasaNaBase(nomeDe(n), e.gente); } catch { c = null; } return [sem(nomeDe(n)), ...(c && nomeDe(c) ? [sem(nomeDe(c))] : [])]; }));
  const casaDe = (n) => {
    if (/companheir/i.test(str(n.relacao))) return null;
    if (typeof n.daQuest === "string" && n.daQuest) return null;
    try { return aCasaNaBase(nomeDe(n), e.gente); } catch { return null; }
  };
  const localDe = (n) => { const c = casaDe(n); return c ? c.local : str(n.local || ""); };
  for (const n of arr(el.aqui)) {
    if (!ehObj(n)) continue;
    if (noGrupo.has(sem(n.nome))) { aqui.push(n); continue; }
    const casa = casaDe(n);
    const local = casa ? casa.local : str(n.local || "");
    if (fora) {
      if (L && nomeiaSitio(local, L.nome)) { aqui.push(n); continue; }
      longe.push({ ...n, onde: cidade, dias: 0, laFora: casa ? casa.local : cidade });
      continue;
    }
    if (L) {
      const posto = outros.find((l) => nomeiaSitio(local, l.nome));
      if (posto && !nomeiaSitio(local, L.nome)) { longe.push({ ...n, onde: cidade, dias: 0, laFora: nomeDe(posto) }); continue; }
      /* o posto da base vale mesmo que a planta não o liste entre os sítios conhecidos */
      if (casa && !nomeiaSitio(local, L.nome)) { longe.push({ ...n, onde: cidade, dias: 0, laFora: casa.local }); continue; }
    }
    aqui.push(n);
  }
  /* 23/11 (a décima sétima sessão): O PAPEL DA QUEST. Brannoc aparecia como
     «catador de espólios» (o papel da base) enquanto a quest e a prosa o tratavam
     por quem deixou as chaves da guarda. Quem o herói já conhece (está no
     registo) e tem papel numa quest aberta (`passos`, osPassosDasQuests: o
     rótulo do papel em frase de mundo) leva o rótulo da quest; os outros, o
     ofício no gênero da pessoa (oficioNoGenero). Sem `passos`, só o gênero. */
  const daQuest = (nome) => {
    for (const p of arr(e.passos)) for (const c of [...arr(ehObj(p) && ehObj(p.candidatos) ? p.candidatos.pessoa : []), ...arr(ehObj(p) ? p.quem : [])]) {
      if (ehObj(c) && str(c.rotulo).trim() && mesmo(c.nome, nome)) return str(c.rotulo).trim();
    }
    return "";
  };
  for (let i = 0; i < aqui.length; i++) {
    const n = aqui[i];
    if (!ehObj(n) || noGrupo.has(sem(n.nome))) continue;
    const r = daQuest(nomeDe(n)) || oficioNoGenero(str(n.papel), str(n.genero));
    if (r && r !== n.papel) aqui[i] = { ...n, papel: r };
  }
  /* a pessoa do passo, e a da carta com o herói no sítio dela */
  const doPasso = arr(e.doPasso).filter((x) => ehObj(x) && nomeDe(x)).map(canonico);
  if (L) {
    let cartas = [];
    try { cartas = pessoasDasCartas(e.quadros, { npcs: e.npcs, gente: e.gente }); } catch { cartas = []; }
    for (const k of cartas) {
      if (doPasso.some((x) => mesmo(x.nome, k.nome)) || noGrupo.has(sem(k.nome)) || !nomeiaSitio(k.onde, L.nome)) continue;
      doPasso.push({ nome: k.nome, rotulo: k.rotulo, aqui: true, deOnde: QUEM_ESTA_AQUI_TABELA.daCarta.deOnde });
    }
  }
  /* quem entra pelo passo ou pela carta não fica no longe */
  /* S4c: quem o posto põe NESTE sítio (a gente da base do local, e a ficha do
     registo que o nomeia) — dentro dos muros, fora da masmorra */
  const doSitio = [];
  const noSitio = !!L && !fora && !masmorraAberta(e.masmorra);
  if (noSitio) {
    const conhecido = arr(e.lugares).find((l) => ehObj(l) && nomeDe(l) && (semArtigo(l.nome) === semArtigo(L.nome) || (l.chamado && semArtigo(l.chamado) === semArtigo(L.nome))));
    const sitios = [L.nome, conhecido && conhecido.nome].filter(Boolean);
    const ali = (local) => sitios.some((x) => nomeiaSitio(local, x));
    /* S4d: o posto só põe quem está de turno — a rotina (gente-por-dentro.js)
       diz a hora dela; quem o passo já sabe fora (`ausentes`) também não está */
    const ausentes = arr(e.ausentes).map(nomeDe);
    const R = ehObj(e.relogio) ? e.relogio : null;
    const deTurno = (nome, rotulo, local) => {
      if (!R || pelaQuest.has(sem(nome))) return true;
      let rot = null;
      try { rot = fichaDaPessoa(R.semente, { nome, papel: str(rotulo), local: str(local) }, { ...R, grupo: grupo }).rotina; } catch { rot = null; }
      if (!rot || !str(rot.agora)) return true;
      return rot.agora !== "morreu" && !!rot.noTurno;
    };
    /* «Quorin» do registo e «Quorin Barba-Ruiva» da base são uma pessoa só (aCasaNaBase) */
    const ident = (nome) => { let c = null; try { c = aCasaNaBase(nome, e.gente); } catch { c = null; } return sem(c ? c.nome : nome); };
    const igual = (x, nome, id) => (porId && id && x.id ? x.id === id : mesmo(x.nome, nome) || ident(x.nome) === ident(nome));
    const por = (nome, rotulo, genero, local, id) => {
      if (!nome || noGrupo.has(sem(nome)) || doPasso.some((x) => igual(x, nome, id)) || doSitio.some((x) => igual(x, nome, id))) return;
      if (ausentes.some((a) => mesmo(a, nome)) || !deTurno(nome, rotulo, local)) return;
      if (doSitio.length >= QUEM_ESTA_AQUI_TABELA.doSitio.max) return;
      doSitio.push({ nome, rotulo: oficioNoGenero(str(rotulo).trim(), str(genero).trim()), genero: str(genero).trim(), aqui: true, deOnde: QUEM_ESTA_AQUI_TABELA.doSitio.deOnde, ...(id ? { id } : {}) });
    };
    for (const n of aqui) if (ehObj(n) && ali(localDe(n))) { const c = casaDe(n); por(c ? c.nome : nomeDe(n), n.papel, n.genero, localDe(n), (c && c.id && idNaGente(c.id)) || idDoRegisto(n)); }
    for (const p of arr(e.gente)) if (ehObj(p) && ali(p.local) && !/morto/i.test(str(p.status)) && !pelaQuest.has(sem(nomeDe(p)))) por(nomeDe(p), p.papel || p.oficio, p.genero_pessoa || p.genero, p.local, idDaGenteEm(p));
    for (const c of postas) if (ali(c.onde)) por(nomeDe(c), c.rotulo, "", c.onde, c.id ? idCanonico(c) : "");
    /* S4e: o posto vazio num lugar com função, à hora do expediente — o
       sistema escala quem o atende (elenco-do-lugar.js). Antes a estalagem
       antes das 11h e no dia da folga de todos ficava sem ninguém, e a prosa
       punha lá quem quisesse. */
    if (!doSitio.length) {
      const N = ehObj(e.nomes) ? e.nomes : {};
      let fig = [];
      try { fig = quemAtende(conhecido || L, { semente: R ? R.semente : str(N.semente), cidade, minuto: R ? R.minuto : undefined, genero: N.genero, lex: N.lex, gente: e.gente }); } catch { fig = []; }
      if (!fig.length && conhecido && conhecido !== L) { try { fig = quemAtende(L, { semente: R ? R.semente : str(N.semente), cidade, minuto: R ? R.minuto : undefined, genero: N.genero, lex: N.lex, gente: e.gente }); } catch { fig = []; } }
      for (const f of fig) if (!ausentes.some((a) => mesmo(a, f.nome)) && !noGrupo.has(sem(f.nome))) doSitio.push({ nome: f.nome, rotulo: oficioNoGenero(f.rotulo, f.genero), genero: f.genero, aqui: true, deOnde: f.deOnde });
    }
  }
  /* quem entra pelo passo, pela carta ou pelo posto não fica no longe */
  const longe2 = longe.filter((n) => !doPasso.some((x) => mesmo(x.nome, n && n.nome)) && !doSitio.some((x) => (porId && x.id && idDoRegisto(n) ? x.id === idDoRegisto(n) : mesmo(x.nome, n && n.nome))));
  /* 22/11 (a décima segunda sessão): a gente da base com posto NOUTRO sítio (com o
     herói num sítio ou fora dos muros) — o nome dela que a prosa trouxer não
     fica «em cena» (em-cena.js, ehLonge) */
  const postosLonge = (noSitio || fora) ? arr(e.gente).filter((p) => ehObj(p) && nomeDe(p) && str(p.local).trim() && !/morto/i.test(str(p.status)) && !pelaQuest.has(sem(nomeDe(p)))
    && !(L && nomeiaSitio(p.local, L.nome)) && !noGrupo.has(sem(p.nome)) && !doPasso.some((x) => mesmo(x.nome, p.nome)) && !doSitio.some((x) => mesmo(x.nome, p.nome)))
    .map((p) => ({ nome: nomeDe(p), onde: str(p.local).trim() })) : [];
  /* o id de quem ainda não o tem (o registo, o passo, a carta, o figurante): pelo
     catálogo; o homônimo que o catálogo não separa leva o primeiro id livre */
  const usados = new Set();
  const comId = (x, id0) => {
    if (!ehObj(x)) return x;
    if (typeof x.id === "string" && x.id) { const y = canonico(x); usados.add(y.id); return y; }
    const id = id0 || idNaPresenca(nomeDe(x), cat, { usados });
    usados.add(id);
    return { ...x, id };
  };
  const aquiI = aqui.map((n) => comId(n, idDoRegisto(n)));
  for (const n of aquiI) if (ehObj(n) && n.id) usados.add(n.id);
  return {
    aqui: aquiI, longe: longe2.map((n) => comId(n, idDoRegisto(n))), doPasso: doPasso.map((x) => comId(x)), doSitio: doSitio.map((x) => comId(x)),
    noSitio, fora, grupo: grupo.map((g) => nomeDe(g)), postosLonge, porId,
    gruposIds: grupo.map((g) => (g.acompanha === true ? (g.id ? fim(g.id) : idNaPresenca(nomeDe(g), cat, { usados: new Set() })) : fim(idDe(g, "grupo")))),
  };
}

/* QUEM ESTÁ NOUTRO SÍTIO DAQUI (23/11/2026, a décima sétima sessão, frases 1 a 4)
   quemEstaNoutroSitio(q, ctx) → [{ nome, onde }]
   O elenco CONHECIDO (o registo de gente, nesta cidade) que tem posto noutro
   sítio da mesma cidade. Com o herói num sítio, é o `longe` de `dias: 0` com o
   posto (`laFora`) — quemEstaAqui já o pôs lá. Sem sítio (a rua, a chegada),
   quemEstaAqui deixa toda a gente do registo «aqui» (o morador da cidade é
   plausível na rua); mas quem tem POSTO — a casa da base (aCasaNaBase), ou o
   `local` da ficha a nomear um sítio conhecido (`ctx.lugares`) — está no posto,
   e não na rua com o herói: nas frases 1 a 4 Brannoc falou sem estar ali. O
   grupo, o companheiro, quem o passo ou o sítio põem em cena, nunca.
   ctx: { gente (a base da cidade), lugares ([{ nome }], os sítios daqui) }.
   Não muda quemEstaAqui (a tela segue igual); quem lê é a poda do ausente e a
   linha da pauta, com o Mestre vivo. */
export function quemEstaNoutroSitio(q, ctx) {
  try {
    const x = ehObj(q) ? q : {};
    const c = ehObj(ctx) ? ctx : {};
    if (x.fora) return [];
    const grupo = new Set(arr(x.grupo).map((g) => sem(nomeDe(g))));
    const dentro = [...arr(x.doPasso), ...arr(x.doSitio)].filter((d) => nomeDe(d));
    /* etapa 3 (identidade): com a chave (`porId`), quem é igual a quem decide-se
       pelo id (oMesmoPorId) — a homônima que o sítio põe aqui não leva a outra,
       que tem posto noutro sítio; sem a chave, o nome de sempre */
    const porId = x.porId === true;
    const igual = oMesmoPorId(porId);
    const fica = (nome, id) => !nome || grupo.has(sem(nome)) || dentro.some((d) => igual(d, { nome, id }));
    const out = [];
    const por = (nome, onde, id) => {
      if (!fica(nome, id) && str(onde).trim() && !out.some((y) => igual(y, { nome, id }))) out.push(Object.freeze({ nome, onde: str(onde).trim(), ...(porId && id ? { id } : {}) }));
    };
    for (const n of arr(x.longe)) if (ehObj(n) && Number(n.dias) === 0 && str(n.laFora).trim() && !/morto/i.test(str(n.status))) por(nomeDe(n), n.laFora, str(n.id));
    if (!x.noSitio) {
      const sitios = arr(c.lugares).filter((l) => ehObj(l) && nomeDe(l) && str(l.onde) !== QUEM_ESTA_AQUI_TABELA.ondeArredor);
      const naBase = aGenteDoId(c.gente, c.cidade);
      for (const n of arr(x.aqui)) {
        if (!ehObj(n) || /companheir/i.test(str(n.relacao)) || /morto/i.test(str(n.status))) continue;
        /* a casa: pelo id da base, com a chave (o homônimo tem a dele); senão pelo nome */
        const daQuest = typeof n.daQuest === "string" && !!n.daQuest;
        let casa = porId && !daQuest ? naBase(str(n.id)) : null;
        if (!casa && !daQuest) { try { casa = aCasaNaBase(nomeDe(n), c.gente); } catch { casa = null; } }
        const posto = casa && str(casa.local).trim() ? casa.local : (sitios.find((l) => nomeiaSitio(n.local, l.nome)) || {}).nome;
        if (posto) por(nomeDe(n), posto, str(n.id));
      }
    }
    return out;
  } catch { return []; }
}

/* ---------------- O MESMO, POR ID (etapa 3) ----------------
   oMesmoPorId(porId) → (a, b) → boolean, para entradas { nome, id? }.
   Com a chave e os DOIS ids, o mesmo é o mesmo id; quando um deles não tem
   id, o nome de sempre (mesmo). Sem a chave, sempre o nome. */
export function oMesmoPorId(porId) {
  return (a, b) => {
    const ia = ehObj(a) ? str(a.id) : "", ib = ehObj(b) ? str(b.id) : "";
    if (porId === true && ia && ib) return ia === ib;
    return mesmo(nomeDe(a), nomeDe(b));
  };
}
/* a pessoa da base pelo id do catálogo (idsDaGente: o homônimo leva `~2`) */
function aGenteDoId(gente, cidade) {
  let ids = null;
  const g = arr(gente).map((p) => (ehObj(p) ? p : { nome: p }));
  return (id) => {
    if (!id) return null;
    if (!ids) { try { ids = idsDaGente(g, str(cidade)); } catch { ids = []; } }
    const i = ids.indexOf(id);
    return i >= 0 && ehObj(g[i]) ? g[i] : null;
  };
}

/* S4c · QUEM AGE AQUI: a lista que o Intérprete (A GENTE) lê. Num sítio da
   cidade, só quem o sistema põe nele (o grupo, o posto, o passo) — o
   morador de paradeiro «a cidade» é plausível na rua, mas não age na
   estalagem sem a prosa o trazer; na rua, a de sempre.
   → [{ nome, ... }] (o formato de elencoDaCena(...).aqui) */
export function quemAgeAqui(q) {
  const x = ehObj(q) ? q : {};
  const grupo = new Set(arr(x.grupo).map(sem));
  const base = x.noSitio ? arr(x.aqui).filter((n) => ehObj(n) && grupo.has(sem(n.nome))) : arr(x.aqui).filter(ehObj);
  const out = [...base];
  /* etapa 2: com a chave (`porId`), o mesmo é o mesmo id — o segundo homônimo fica; o id vai junto, sempre */
  const jaTem = (p) => (x.porId === true && p.id ? out.some((n) => n.id === p.id) : out.some((n) => mesmo(n.nome, p.nome)));
  for (const p of [...arr(x.doSitio), ...arr(x.doPasso)]) if (ehObj(p) && nomeDe(p) && !jaTem(p)) out.push({ nome: nomeDe(p), papel: oficioNoGenero(str(p.rotulo), str(p.genero)), deOnde: p.deOnde, ...(p.id ? { id: p.id } : {}) });
  return out;
}

/* ============================================================
   A PRESENÇA ÚNICA (23/11/2026, identidade · etapa 2)

   O App calculava «quem está em cena» de quatro jeitos (pessoasDaCena,
   presentesAgora, presentesDaTela, ausentesAgora), todos por nome, e o
   retrato do ouvido juntava os resultados à mão: «Mercy» lida como a
   homônima que estava longe com a outra à vista, a pessoa que a tela mostra
   e o leitor da frase não via, quem está noutro sítio a falar na cena.

   aPresencaUnica(q, ctx) → { aqui, age, tela, grupo, doPasso, doSitio,
     noutroSitio, longe, mortos, conhecidos, naCidade, ausentes, catalogo }
   UMA conta, toda por id (o do catálogo, quem-e-quem.js), com o nome como
   rótulo. Cada pessoa aparece num balde só, pela ordem: aqui (quem age aqui
   e quem a tela mostra), noutro sítio daqui, longe, morta; o resto do
   catálogo é «conhecido» (existe, e não está aqui).
     q   — o de quemEstaAqui (já com os ids);
     ctx — { npcs, gente (a base da cidade), grupo, cidade, heroi, pessoas
           (o campo do save), ausentes (osAusentes: [{ nome, onde, morto,
           sitio }]), tela ([nome | { nome, id }]: o «Em cena»), conhecidos
           ([nome]: quem mais o sistema nomeia — o passo da quest),
           naCidade ([nome]: o registo pela régua da cidade), factos (o livro:
           quem caiu morto, lido pelo alias do catálogo) }.
   `age` e `ausentes` são as listas de antes, intactas, para quem as lê. */
export function aPresencaUnica(q, ctx) {
  const x = ehObj(q) ? q : {};
  const c = ehObj(ctx) ? ctx : {};
  const grupoObj = arr(c.grupo).filter((g) => ehObj(g) && nomeDe(g) && !g.invocada);
  let cat;
  try { cat = catalogoDoElenco({ gente: arr(c.gente), npcs: ehObj(c.npcs) ? c.npcs : {}, grupo: grupoObj, cidade: str(c.cidade), heroi: nomeDe(c.heroi) }, c.pessoas); } catch { cat = catalogoDoElenco({}); }
  const conhece = (id) => !!id && (Object.prototype.hasOwnProperty.call(cat.porId, id) || Object.prototype.hasOwnProperty.call(cat.alias, id));
  const fim = (id) => (id && cat.alias[id]) || id;
  const usados = new Set();
  const vistos = new Set();
  const aquiIds = [];
  /* o id de uma entrada: o que ela traz (se é deste catálogo, ou veio de quemEstaAqui), senão o do nome */
  const idDaEntrada = (n, confia) => {
    const dado = ehObj(n) && typeof n.id === "string" ? n.id.trim() : "";
    const id = dado && (confia || conhece(dado)) ? fim(dado) : idNaPresenca(nomeDe(n), cat, { prefere: aquiIds, usados });
    usados.add(id);
    return id;
  };
  const balde = (lista, confia, extra) => {
    const out = [];
    for (const n of arr(lista)) {
      const nome = nomeDe(n);
      if (!nome) continue;
      const id = idDaEntrada(n, confia);
      if (!id || vistos.has(id)) continue;
      vistos.add(id);
      out.push(Object.freeze({ id, nome, ...(extra ? extra(n) : {}) }));
    }
    return out;
  };
  /* o morto é morto pelo id: o estado sem volta da ficha (ESTADO_SEM_VOLTA) e o morto de osAusentes —
     nunca entra no «aqui», ainda que uma lista de nomes o traga */
  const aus = arr(c.ausentes).filter(ehObj);
  const mortosCat = Object.keys(cat.porId).filter((id) => ESTADO_SEM_VOLTA.finais.includes(sem(cat.porId[id].status))).map((id) => ({ id, nome: cat.porId[id].nome }));
  /* e o livro de fatos (caiu morto), lido PELO ALIAS: o fato gravado como `npc|Nome` é da pessoa da base
     que o catálogo funde nele (`Cidade|gente|Nome`), e não se perde */
  const fp = ehObj(c.factos) && ehObj(c.factos.pessoas) ? c.factos.pessoas : {};
  const caiuMorto = (k) => ehObj(fp[k]) && ehObj(fp[k].derrotado) && fp[k].derrotado.como === "morto";
  const mortosDoLivro = arr(cat.entradas).filter((en) => caiuMorto(en.id) || caiuMorto(fim(en.id))).map((en) => ({ id: fim(en.id), nome: en.nome }));
  mortosCat.push(...mortosDoLivro.filter((m) => !mortosCat.some((y) => y.id === m.id)));
  const idsMortos = new Set([...mortosCat.map((m) => m.id), ...aus.filter((a) => a.morto).map((a) => idNaPresenca(nomeDe(a), cat))]);
  for (const id of idsMortos) vistos.add(id);
  let age = [];
  try { age = quemAgeAqui(x); } catch { age = []; }
  const aqui = balde(age, true, (n) => ({ papel: str(n.papel), deOnde: str(n.deOnde || "") }));
  for (const p of aqui) aquiIds.push(p.id);
  /* 01/12 (Lote P): o que só a prosa trouxe nunca é presença (quemATelaPoeEmCena), venha a tela de onde vier */
  /* 05/12 (Pacote AA, Y5): o nome que a tela mostra e que já está no «aqui» é dessa pessoa — sem um id que o
     catálogo conheça, ele não vira o homônimo de outro sítio (os dois Varek: o do passo à vista, e o «Varek~2» do
     Templo entrava no «aqui» pela tela, como «tela») */
  const jaAqui = (n) => !(ehObj(n) && typeof n.id === "string" && conhece(n.id.trim())) && aqui.some((p) => p.nome === nomeDe(n));
  const daTela = balde(arr(c.tela).filter((n) => !(ehObj(n) && SO_DA_PROSA.deOnde.includes(str(n.deOnde))) && !jaAqui(n)), false, (n) => ({ papel: str(ehObj(n) ? n.papel || n.rotulo : ""), deOnde: "tela" }));
  aqui.push(...daTela);
  for (const p of daTela) aquiIds.push(p.id);
  /* a tela inteira, também com quem já estava (a leitura de presentesDaTela) */
  const tela = arr(c.tela).filter((n) => !(ehObj(n) && SO_DA_PROSA.deOnde.includes(str(n.deOnde)))).map((n) => { const nome = nomeDe(n); const a = aqui.find((p) => p.nome === nome); return nome ? Object.freeze({ id: a ? a.id : idDaEntrada(n, false), nome }) : null; }).filter(Boolean);
  const grupo = grupoObj.map((g, i) => Object.freeze({ id: fim(arr(x.gruposIds)[i] || idDe(g, "grupo")), nome: nomeDe(g) }));
  for (const g of grupo) vistos.add(g.id);
  const comIdDe = (lista) => arr(lista).filter((n) => ehObj(n) && nomeDe(n)).map((n) => Object.freeze({ id: n.id ? fim(n.id) : idDaEntrada(n, false), nome: nomeDe(n) }));
  const noutroSitio = balde(aus.filter((a) => a.sitio && !a.morto), false, (a) => ({ onde: str(a.onde) }));
  const longe = balde(aus.filter((a) => !a.sitio && !a.morto), false, (a) => ({ onde: str(a.onde) }));
  for (const id of idsMortos) vistos.delete(id);
  const mortos = balde([...mortosCat, ...aus.filter((a) => a.morto).map((a) => ({ nome: nomeDe(a), id: idNaPresenca(nomeDe(a), cat) }))], true);
  /* o resto do catálogo existe e não está aqui: conhecido (o ouvido o lê como longe) */
  const conhecidos = [
    ...balde(Object.keys(cat.porId).filter((id) => id !== idDe({}, "heroi")).map((id) => ({ id, nome: cat.porId[id].nome })), true),
    ...balde(arr(c.conhecidos), false),
  ];
  const naCidade = arr(c.naCidade).map((n) => nomeDe(n)).filter(Boolean).map((nome) => Object.freeze({ id: idNaPresenca(nome, cat), nome }));
  return Object.freeze({
    aqui: Object.freeze(aqui), age, tela: Object.freeze(tela), grupo: Object.freeze(grupo),
    doPasso: Object.freeze(comIdDe(x.doPasso)), doSitio: Object.freeze(comIdDe(x.doSitio)),
    noutroSitio: Object.freeze(noutroSitio), longe: Object.freeze(longe), mortos: Object.freeze(mortos),
    conhecidos: Object.freeze(conhecidos), naCidade: Object.freeze(naCidade), ausentes: aus, catalogo: cat,
  });
}

/* S4c · QUEM NÃO ESTÁ E A PROSA CITOU: o longe do registo, e a gente da base
   da cidade que o posto põe noutro local (com o herói num sítio ou fora dos
   muros), cujo nome está nas últimas falas do Mestre — a menção basta para
   o veto existir, porque o veto não acusa: lembra. ctx: { mostrado: [texto],
   gente: a gente da base da cidade de onde o herói é }. → [{ nome, onde }] */
export function naoEstaoAqui(q, ctx) {
  const x = ehObj(q) ? q : {};
  const c = ehObj(ctx) ? ctx : {};
  const T = QUEM_ESTA_AQUI_TABELA.naoEstao;
  const textos = arr(c.mostrado).map(str).slice(-T.falas);
  if (!textos.length) return [];
  const naProsa = " " + sem(textos.join(" ")).replace(/[^a-z0-9]+/g, " ") + " ";
  /* etapa 3 (identidade): com a chave (`porId`), quem está decide-se pelo id —
     a homônima noutro sítio não «está» por ter o nome de quem está; o grupo
     entra com os ids dele (gruposIds) */
  const porId = x.porId === true;
  const igual = oMesmoPorId(porId);
  const gIds = arr(x.gruposIds);
  const presentesE = [...arr(x.aqui), ...arr(x.doSitio), ...arr(x.doPasso)].filter((n) => nomeDe(n))
    .concat(arr(x.grupo).map((g, i) => ({ nome: nomeDe(g), ...(str(gIds[i]) ? { id: str(gIds[i]) } : {}) })));
  const presentes = presentesE.map(nomeDe);
  const esta = (nome, id) => presentesE.some((p) => igual(p, { nome, id }));
  const cand = [];
  /* 04/12 (Pacote R, a 24.ª sessão): «Brigid (ficou em O Posto Perdido)» com a heroína NO Posto Perdido — quem a
     ficha põe no sítio onde o herói está não «ficou» lá: está aqui (ctx.sitio, o nome do sítio de agora) */
  const sitio = str(c.sitio).trim();
  const noSitioDeAgora = (onde) => !!sitio && !!str(onde).trim() && (nomeiaSitio(onde, sitio) || nomeiaSitio(sitio, onde));
  const por = (nome, onde, id) => { if (nome && !noSitioDeAgora(onde) && !esta(nome, id) && !cand.some((y) => igual(y, { nome, id }))) cand.push({ nome, onde: str(onde).trim(), ...(porId && id ? { id } : {}) }); };
  for (const n of arr(x.longe)) if (ehObj(n)) por(nomeDe(n), n.laFora || n.onde || n.local, str(n.id));
  if (x.noSitio || x.fora) {
    let idsG = [];
    if (porId) { try { idsG = idsDaGente(arr(c.gente).map((p) => (ehObj(p) ? p : { nome: p })), str(c.cidade)); } catch { idsG = []; } }
    arr(c.gente).forEach((p, i) => { if (ehObj(p)) por(nomeDe(p), p.local, str(idsG[i])); });
  }
  const palavrasDoNome = (nome) => sem(str(nome).split(",")[0]).replace(/[^a-z0-9]+/g, " ").trim();
  const primeiros = new Map();
  for (const n of [...cand.map((y) => y.nome), ...presentes]) { const p = palavrasDoNome(n).split(" ")[0]; if (p) primeiros.set(p, (primeiros.get(p) || 0) + 1); }
  /* com a chave, o nome que quem está tem INTEIRO é dele (a régua do dito: quem
     está ganha) — a homônima de fora não é citada por ele */
  const deQuemEsta = new Set(porId ? presentes.map(palavrasDoNome).filter(Boolean) : []);
  const citado = (nome) => {
    const ps = palavrasDoNome(nome);
    if (!ps || deQuemEsta.has(ps)) return false;
    if (naProsa.includes(" " + ps + " ")) return true;
    const p1 = ps.split(" ")[0];
    return p1.length >= T.primeiroMinimo && primeiros.get(p1) === 1 && naProsa.includes(" " + p1 + " ");
  };
  return cand.filter((y) => citado(y.nome)).slice(0, T.max);
}

/* ============================================================
   O VETO DA CENA (04/12, Pacote R, a 24.ª sessão, U5 e U7) — «quem está aqui» dito UMA vez

   T4 da 24.ª: «O que ainda preciso fazer para resolver o caso do pão?» e a pauta foi a 1357 de 1400
   sem uma linha do passo. Três órgãos diziam «quem está aqui», cada um à sua maneira, ~500 caracteres:
     · esta conta (linhaDeQuemNaoEsta): «pôr a agir ou a falar quem não está nesta cena: X (ficou em Y);
       aqui estão Z» — só quando a prosa citou alguém de fora;
     · o elenco fechado (motor/o-figurante.js): «dar nome a quem não é A ou B (quem mais aparecer fica sem
       nome), ou mudar a cena de lugar sem o sistema»;
     · a ficha da cena (a-ficha-da-cena.js): «pôr para falar, vender ou entregar quem não está aqui; aqui
       estão só: A (comigo), B (passante), quem atende C, …»;
   e a abertura ainda somava «ninguém oferece trabalho avulso ao herói nesta cena». Na estrada (T18–T19)
   nenhum deles ia, e a prosa inventou uma mulher que pedia escolta e lhe deu nome (U7).

   A REGRA, numa linha só, que cobre cada proibição das quatro (a prova, veto a veto, em
   testes/teste-a-pauta-cabe-o-que-importa.mjs, lê `cobre`): quem não está não age, não fala, não vende
   nem entrega; ninguém ganha nome nem oferece trabalho avulso sem o sistema (quem mais aparecer fica sem
   nome); a cena não muda de lugar sem o sistema; e a lista de quem está (só quem está no sítio do herói),
   e de quem a prosa citou e o sistema sabe noutro lugar.
   e: { aqui: [rótulo], bancas: [nome], naoEstao: [{ nome, onde }], fica: [nome] } → a linha (nunca cortada no meio de um nome).

   QUEM A LEI E A TELA PÕEM AQUI FICA (13/12/2026, Pacote AN do lote da 21.ª, a 31.ª sessão). No Balcão do Degrau a
   lista saiu «Gareth (comigo), Ulric (trocador), Ivarr da Urze (catador), …, quem atende …»: o teto cortou pela cauda,
   e a cauda era o guardião do andar (o botão «Enfrentar» na tela) — a prosa, perguntada quem guarda a subida,
   respondeu «ninguém». `fica`: os nomes que nunca são o item cortado — quem a lei põe no lugar (o primeiro) e quem o
   chip «Em cena» mostra —, e com eles quem anda comigo. Quem pesa menos sai antes: quem não está em `fica`, depois
   «quem atende», depois os rótulos deles (o nome fica). Sem `fica`, a regra de antes, igual. Medido na bancada
   frases-de-homonimos (o estado «homonimos-balcao»): a lista inteira da 31.ª cabe nas mesmas letras.
   ============================================================ */
export const O_VETO_DA_CENA = Object.freeze({
  abre: "pôr a agir, falar, vender ou entregar quem não está nesta cena; dar nome a quem o sistema não pôs aqui (quem mais aparecer fica sem nome); oferecer trabalho avulso, pedir ajuda ou mudar a cena de lugar sem o sistema",
  aqui: "; aqui estão só: {lista}",
  ninguem: "; aqui não há ninguém além de mim",
  naoEstao: "; não estão aqui: {lista}",
  fora: "{nomes} ({emOnde})",
  doGrupo: "comigo",
  /* as bancas abertas, num item só da lista: «quem atende O Cálice Torto…» (era «quem atende X» uma vez por banca,
     ~30 caracteres cada; a lista inteira está no painel do Mercado e na pergunta de preço, osPrecosDaPergunta).
     Medido na bancada frases-da-figura: com duas bancas, a linha «sexo e raça» de FG01 ficava 13 caracteres fora */
  atende: "quem atende {lista}", maxBancas: 1,
  max: 4, maxFora: 3, letras: 420,
  /* as proibições dos quatro vetos de antes, e o pedaço da linha nova que diz cada uma */
  cobre: Object.freeze({
    "agir (quem não está)": "pôr a agir",
    "falar (quem não está)": "falar",
    "vender (quem não está)": "vender",
    "entregar (quem não está)": "entregar",
    "dar nome a quem o sistema não pôs": "dar nome",
    "quem mais aparecer fica sem nome": "quem mais aparecer fica sem nome",
    "ninguém oferece trabalho avulso": "oferecer trabalho avulso",
    "ninguém inventado com pedido (a escolta da estrada)": "pedir ajuda",
    "mudar a cena de lugar sem o sistema": "mudar a cena de lugar sem o sistema",
    "a lista de quem está": "aqui estão só:",
    "ninguém além do herói": "aqui não há ninguém além de mim",
    "onde ficou quem não está": "não estão aqui:",
  }),
});
export function oVetoDaCena(e) {
  const x = ehObj(e) ? e : {};
  const V = O_VETO_DA_CENA;
  const bs = arr(x.bancas).map(str).map((s) => s.trim()).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  const atende = bs.length ? V.atende.replace("{lista}", bs.slice(0, V.maxBancas).join(", ") + (bs.length > V.maxBancas ? "…" : "")) : "";
  const aqui = arr(x.aqui).map(str).map((s) => s.trim()).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  /* 15/12 (Pacote AR, a 33.ª): quem não está e tem um nome pelo qual alguém daqui também responde não entra em «não
     estão aqui» — para o mesmo nome dito, quem está ganha (semONomeDeQuemEsta, abaixo) */
  const tiraRotulo0 = (r) => { const m = r.match(/^(.*?) \((?:[^()]|\([^()]*\))*\)$/); return m ? m[1] : r; };
  const fora = semONomeDeQuemEsta(arr(x.naoEstao).filter((y) => ehObj(y) && nomeDe(y)), arr(x.aqui).map(str).map((s) => tiraRotulo0(s.trim())).filter(Boolean)).slice(0, V.maxFora);
  /* quem ficou no mesmo lugar vai junto: «Ivarr, Ceridwen (no Mercado de Cordas)» */
  const grupos = [];
  for (const y of fora) {
    const onde = str(y.onde).trim();
    const g = grupos.find((k) => k.onde === onde);
    if (g) g.nomes.push(nomeDe(y)); else grupos.push({ onde, nomes: [nomeDe(y)] });
  }
  const foraTx = grupos.map((g) => (g.onde ? V.fora.replace("{nomes}", g.nomes.join(", ")).replace("{emOnde}", comEm(g.onde)) : g.nomes.join(", "))).join(", ");
  /* quem fica: o nome do item (sem o rótulo que o fecha) é um dos de `fica`, inteiro (ou sem o aposto); e, havendo
     `fica`, quem anda comigo também fica */
  /* o rótulo pode ter parênteses dentro («(mercador(a))») */
  const tiraRotulo = (r) => { const m = r.match(/^(.*?) \((?:[^()]|\([^()]*\))*\)$/); return m ? m[1] : r; };
  const formas = (n) => { const k = sem(n); return [k, k.split(",")[0].trim()].filter(Boolean); };
  const ficaL = arr(x.fica).map(nomeDe).filter(Boolean);
  const posto = (r) => { const fs = formas(tiraRotulo(r)); return ficaL.findIndex((y) => formas(y).some((k) => fs.includes(k))); };
  const rank = aqui.map((r) => (ficaL.length ? posto(r) : -1));
  const fixo = aqui.map((r, i) => rank[i] >= 0 || (ficaL.length > 0 && r.endsWith(` (${V.doGrupo})`)));
  const semRotulo = new Set();
  let comAtende = !!atende;
  const montar = (ks) => {
    const lista = aqui.map((r, i) => (semRotulo.has(i) ? tiraRotulo(r) : r)).filter((_, i) => ks.has(i));
    const cauda = [...(aqui.length > ks.size ? [...lista, "…"] : lista), ...(comAtende ? [atende] : [])];
    return V.abre + (cauda.length ? V.aqui.replace("{lista}", cauda.join(", ")) : V.ninguem) + (foraTx ? V.naoEstao.replace("{lista}", foraTx) : "");
  };
  /* o teto corta a lista pela cauda, nome a nome — nunca no meio de um. Com `fica`, pela ordem do peso: quem não está
     em `fica` (da cauda), depois «quem atende», depois o rótulo de quem está em `fica` (do último dela ao primeiro: o
     primeiro — quem a lei põe aqui — é o último a perder o rótulo), e só então um deles. Sem `fica`, só a cauda. */
  const ks = new Set();
  aqui.forEach((_, i) => { if (fixo[i]) ks.add(i); });
  let livres = Math.max(0, V.max - ks.size);
  aqui.forEach((_, i) => { if (!fixo[i] && livres > 0) { ks.add(i); livres--; } });
  const rotulaveis = () => [...ks].filter((k) => rank[k] >= 0 && !semRotulo.has(k) && tiraRotulo(aqui[k]) !== aqui[k]).sort((p, q) => rank[q] - rank[p]);
  const encolher = () => {
    const ord = [...ks].sort((p, q) => q - p);
    const solto = ord.find((k) => !fixo[k]);
    if (solto !== undefined) { ks.delete(solto); return true; }
    if (!ficaL.length) { ks.delete(ord[0]); return true; }
    if (comAtende) { comAtende = false; return true; }
    const r = rotulaveis();
    if (r.length) { semRotulo.add(r[0]); return true; }
    if (ks.size > 1) { ks.delete(ord[0]); return true; }
    return false;
  };
  let linha = montar(ks);
  while (linha.length > V.letras && (ks.size > 1 || ficaL.length) && encolher()) linha = montar(ks);
  return linha;
}

/* A FRASE CITA QUEM ESTÁ LONGE? (04/12, Pacote R, a 24.ª sessão, U5) — T18 e T20: dois vetos de distância
   («X está em Vau, a 1 dia daqui — não entra nesta cena sem 24h de estrada narradas», ~150 caracteres cada)
   de gente que ficou noutra cidade e que ninguém citou. O veto da cena já a deixa de fora; a distância só
   importa quando a frase a nomeia, fala dela ou tenta chegar a ela — o nome (inteiro, ou o primeiro com
   `primeiroMinimo` letras) ou o lugar onde ela está. → boolean */
export const A_FRASE_CITA = Object.freeze({ primeiroMinimo: 4, lugarMinimo: 4 });
export function aFraseCita(frase, pessoa) {
  const p = ehObj(pessoa) ? pessoa : { nome: str(pessoa) };
  const f = " " + sem(frase).replace(/[^a-z0-9]+/g, " ") + " ";
  if (!f.trim()) return false;
  const T = A_FRASE_CITA;
  const nome = sem(str(nomeDe(p)).split(",")[0]).replace(/[^a-z0-9]+/g, " ").trim();
  if (nome && f.includes(" " + nome + " ")) return true;
  const p1 = nome.split(" ")[0];
  if (p1 && p1.length >= T.primeiroMinimo && f.includes(" " + p1 + " ")) return true;
  const onde = semArtigo(p.laFora || p.onde || "").replace(/[^a-z0-9]+/g, " ").trim();
  return onde.length >= T.lugarMinimo && f.includes(" " + onde + " ");
}

/* a linha do veto (pauta, NÃO PODE): "" quando ninguém de fora foi citado.
   04/12 (Pacote R): com `ctx.unico` (o Mestre vivo, fora da luta), é O VETO DA CENA — sempre, em toda cena,
   também na estrada e à beira da masmorra (U7) —, com quem está (o grupo e quem age aqui, mais os rótulos
   que a ficha e o elenco da cena trazem em `ctx.cena`: «Eira (passante)», «quem atende O Cálice Torto»).
   Sem a chave, a linha de sempre. */
export function linhaDeQuemNaoEsta(q, ctx) {
  const c = ehObj(ctx) ? ctx : {};
  /* 15/12 (Pacote AR): sem quem tem o nome de alguém daqui (o grupo, quem age aqui) — o veto da cena confere de novo
     com os rótulos e quem a lei põe aqui */
  const nao = semONomeDeQuemEsta(naoEstaoAqui(q, ctx), [...arr(ehObj(q) ? q.grupo : []), ...quemAgeAqui(q)].map(nomeDe).filter(Boolean));
  if (!nao.length && !c.unico) return "";
  const T = QUEM_ESTA_AQUI_TABELA.naoEstao;
  const ondes = [...new Set(nao.map((y) => y.onde).filter(Boolean))];
  /* o grupo anda com o herói (e só entra em quemAgeAqui quando o registo o tem) */
  const grupoQ = arr(ehObj(q) ? q.grupo : []).map(nomeDe).filter(Boolean);
  const aqui = nomesSemRepetir([...grupoQ, ...quemAgeAqui(q).map((n) => nomeDe(n))].filter(Boolean)).slice(0, T.max);
  /* 03/12 (Pacote Q, a 24.ª): dois do mesmo nome (os dois Varek de Rio escura) não saem «Varek, Varek» — o ofício
     da gente da base os separa (quem-e-quem.js#nomesSemRepetir) */
  const gente = arr(c.gente);
  const comOficio = nao.map((y) => {
    const g = gente.find((p) => ehObj(p) && sem(p.nome) === sem(y.nome) && sem(p.local) === sem(y.onde)) || null;
    const gen = g ? str(g.genero_pessoa || g.genero) : "";
    return { nome: y.nome, oficio: g ? oficioNoGenero(str(g.papel || g.oficio).trim(), gen) : "", genero: gen };
  });
  const nomesFora = nomesSemRepetir(comOficio);
  if (c.unico) {
    const V = O_VETO_DA_CENA;
    const cena = ehObj(c.cena) ? c.cena : {};
    /* os rótulos da ficha primeiro («Greta (comigo)»); quem só o registo ou o elenco põe aqui entra pelo nome,
       se nenhum rótulo já o diz */
    const rotulos = arr(cena.aqui).map(str).filter(Boolean);
    const jaDito = (n) => rotulos.some((r) => sem(r) === sem(n) || sem(r).startsWith(sem(n) + " ("));
    const doGrupo = new Set(grupoQ.map(sem));
    const nomes = [...aqui, ...arr(cena.nomes).map(str)].filter(Boolean).filter((n, i, a) => a.findIndex((m) => sem(m) === sem(n)) === i)
      .filter((n) => !jaDito(n)).map((n) => (doGrupo.has(sem(n)) ? `${n} (${V.doGrupo})` : n));
    const bancas = arr(cena.bancas).map(str).filter(Boolean);
    const inteiros = nomesFora.length === nao.length;
    /* 13/12 (Pacote AN): `cena.fica` — quem a lei põe aqui e quem o chip mostra nunca é o item cortado */
    return oVetoDaCena({ aqui: [...rotulos, ...nomes], bancas, naoEstao: nao.map((y, i) => ({ nome: inteiros ? nomesFora[i] : y.nome, onde: y.onde })), fica: arr(cena.fica) });
  }
  const linha = T.linha(nomesFora, ondes.length === 1 ? ondes[0] : "", aqui);
  return linha.length > T.letras ? linha.slice(0, T.letras - 1) + "…" : linha;
}

/* ============================================================
   ONDE ESTÁ A GENTE DA CIDADE (14/12/2026, Pacote AP, a 32.ª sessão, item 1)

   No Balcão do Degrau a pauta dizia «aqui estão só: Gareth…, Kolvar…, quem atende A Âncora do Vigia», e a prosa
   pôs no balcão Ulric o Silencioso e Dagon Sem-Medo, que o sistema tinha em Arco Pálido. A causa não era a pauta:
   era o bloco «O QUE EXISTE EM …» do pedido (mundo-base.js#resumoDaqui), que dava toda a gente da cidade com
   ofício, jeito e desejo, e o lugar de ninguém — o elenco mais rico que o Narrador recebe, sem dizer quem está.

   A regra: cada pessoa da base desta cidade vai ao bloco com ONDE ESTÁ AGORA, pela mesma conta que a pauta usa
   (quemEstaAqui, e a presença única do App em `ctx.aqui`) — as duas listas não podem discordar:
     · «aqui»: quem a presença põe onde o herói está (quem age aqui, o posto, o passo, e quem a presença única
       e a lei põem aqui) — casado pela identidade: o id da base, o nome inteiro, ou a casa da base
       (aCasaNaBase); dois do mesmo nome inteiro, o do posto deste sítio;
     · «longe»: o posto da base (o `local`), ou o lugar que o registo dá a quem a presença tem noutro lugar
       (o `longe`, com `laFora`/`onde`). Fora dos muros, toda a gente da cidade fica no posto dela;
     · «incerto»: quem tem posto AQUI e a presença não põe aqui agora (fora da hora, ausente pelo passo), e quem
       não tem posto nem paradeiro — vai dito como tal, sem lugar inventado.
   gente — a base da cidade (oQueExisteAqui(...).gente); q — o de quemEstaAqui; ctx — { aqui: [nome | { nome,
   id? }] (a presença única, quem a lei põe aqui), sitio: o nome do sítio de agora, dentroDe, cidade }.
   → [{ estado, onde }], alinhada com `gente` (nunca null; lixo dá lista vazia). Puro. */
export const ONDE_ESTA_A_GENTE = Object.freeze({
  aqui: "aqui", longe: "longe", incerto: "incerto",
  porque: "a gente que o pedido descreve vai com o lugar onde a presença a tem: quem está noutro lugar não aparece na cena",
});
export function ondeEstaAGente(gente, q, ctx) {
  try {
    const G = arr(gente);
    const x = ehObj(q) ? q : {};
    const c = ehObj(ctx) ? ctx : {};
    const T = ONDE_ESTA_A_GENTE;
    const sitios = [str(c.sitio).trim(), str(c.dentroDe).trim()].filter(Boolean);
    const ehDaqui = (local) => sitios.some((s) => nomeiaSitio(local, s));
    let idsG = [];
    try { idsG = idsDaGente(G.map((p) => (ehObj(p) ? p : { nome: p })), str(c.cidade)); } catch { idsG = []; }
    /* a pessoa da base de uma entrada da presença: o id, o nome inteiro (dois iguais: o do posto daqui), a casa */
    const daBase = (en) => {
      const nome = nomeDe(en);
      if (!nome) return [];
      const id = ehObj(en) ? str(en.id).trim() : "";
      if (id) { const i = idsG.indexOf(id); if (i >= 0) return [i]; }
      let is = G.map((p, i) => (ehObj(p) && sem(p.nome) === sem(nome) ? i : -1)).filter((i) => i >= 0);
      if (!is.length) { let k = null; try { k = aCasaNaBase(nome, G); } catch { k = null; } if (k) is = G.map((p, i) => (ehObj(p) && sem(p.nome) === sem(k.nome) && sem(p.local) === sem(k.local) ? i : -1)).filter((i) => i >= 0); }
      if (is.length > 1) { const aqui = is.filter((i) => ehDaqui(G[i].local)); if (aqui.length) is = aqui.slice(0, 1); else is = is.slice(0, 1); }
      return is;
    };
    let age = [];
    try { age = quemAgeAqui(x); } catch { age = []; }
    const presentes = [...age, ...arr(x.grupo).map((g) => ({ nome: nomeDe(g) })), ...arr(c.aqui).map((n) => (ehObj(n) ? n : { nome: str(n) }))];
    const aquiIdx = new Set(presentes.flatMap(daBase));
    /* quem a presença tem noutro lugar pelo registo (o longe): o lugar que ela dá */
    const doRegisto = new Map();
    for (const n of arr(x.longe)) {
      if (!ehObj(n) || /morto/i.test(str(n.status))) continue;
      const onde = str(n.laFora || n.onde || n.local).trim();
      if (!onde) continue;
      for (const i of daBase(n)) if (!doRegisto.has(i)) doRegisto.set(i, onde);
    }
    return G.map((p, i) => {
      if (aquiIdx.has(i)) return Object.freeze({ estado: T.aqui, onde: "" });
      const posto = ehObj(p) ? str(p.local).trim() : "";
      const longe = (onde) => Object.freeze({ estado: T.longe, onde });
      if (x.fora) return posto ? longe(posto) : Object.freeze({ estado: T.incerto, onde: "" });
      if (doRegisto.has(i)) return longe(doRegisto.get(i));
      if (posto && ehDaqui(posto)) return Object.freeze({ estado: T.incerto, onde: "" });
      return posto ? longe(posto) : Object.freeze({ estado: T.incerto, onde: "" });
    });
  } catch { return []; }
}

/* O pedaço do contexto de `montarEmCena` que é desta conta — o MESMO para a
   pauta (motor/pauta-do-turno.js) e para a tela (App#contextoDoEmCena). */
export function contextoDeQuemEsta(q) {
  const x = ehObj(q) ? q : {};
  return { presentes: arr(x.aqui), longe: arr(x.longe), doPasso: arr(x.doPasso), doSitio: arr(x.doSitio), foraDaCidade: !!x.fora, postosLonge: arr(x.postosLonge) };
}

/* QUEM A TELA PÕE EM CENA (01/12/2026, Lote P, 19.ª sessão, T5)
   «De quem você pede a caneca? 1. Ivarr · 2. Bjorn · 3. Mulher do balcão
   secando · 4. Homem»: a gente sem nome que o Narrador descreveu entrou na
   presença com o texto cortado, e virou candidata de troca. A lista da cena
   (em-cena.js#montarEmCena) guarda o que só a prosa trouxe (`deOnde:
   "prosa"`, SO_DA_PROSA) para a frase poder apontá-lo — mas a lei de 13/11 é
   «nada entra pela IA»: o figurante da prosa não tem id, não é presença, não
   é candidato de troca nem testemunha. Esta é a leitura que a presença faz
   da lista: a gente à vista, sem o que só a prosa trouxe.
   lista: [{ tipo, nome, aqui, deOnde, id? }] → [{ nome, id? }] */
export function quemATelaPoeEmCena(lista) {
  return arr(lista).filter((x) => ehObj(x) && x.tipo === "pessoa" && x.aqui && nomeDe(x) && !SO_DA_PROSA.deOnde.includes(str(x.deOnde)))
    .map((x) => ({ nome: nomeDe(x) }));
}

/* ============================================================
   UMA LISTA DE PRESENTES (05/12/2026, Pacote AA do lote da 21.ª, a 26.ª sessão, Y5)

   T2 da 26.ª: a tela dizia «Em cena: Astrid Sem-Medo e Loras», o passo aberto era «Ouvir Astrid», e a MESMA
   pauta do turno trazia «DE FATO Astrid me conta agora…», «NÃO PODE Astrid aparecer ou falar aqui: está
   noutro lugar» e, no bloco QUEM ESTÁ EM CENA, «PRESENTES em Forte valente: Quilla · Loras — e mais ninguém
   do registro». Três leitores de presença, três fontes: o bloco lia o registo (cena.js#resumoCenaPrompt: o
   prédio do `local`, ou o nome citado pela narração), o veto da gente da história lia `osAusentes`
   (a-ficha-da-cena.js#pautaDosAusentesDaHistoria, sem saber quem a tela mostra), e só o veto da cena lia a
   conta única. Na bancada (Rio escura, os dois Varek): a pessoa do passo à vista, e o homônimo dela noutro
   sítio dava «Varek aparecer ou falar aqui: está noutro lugar» — pelo primeiro nome, o veto mordia quem
   está aqui.

   A FONTE ÚNICA é a lista que a tela usa para «Em cena» (a EM CENA que a pauta monta, em-cena.js#
   montarEmCena), sem o que só a prosa trouxe: `osPresentesDaCena`. Os leitores:
     · o bloco PRESENTES (cena.js#resumoCenaPrompt, `presentes`) — quem a tela mostra está nele, e quem o
       registo punha no prédio mas a tela não mostra, não;
     · o veto de quem está noutro lugar (`foraDeQuemEsta`): o ausente que tem o id, o nome ou o PRIMEIRO
       nome de quem está não vira veto — o veto fala pelo primeiro nome, e morderia quem está;
     · o veto da cena («aqui estão só»), que já lia a conta única.
   lista: [{ tipo, nome, papel, aqui, deOnde, id? }] → [{ nome, papel, id? }] */
export const UMA_LISTA_DE_PRESENTES = Object.freeze({
  /* o papel que vai ao lado do nome, no bloco PRESENTES: o curto (sem o aposto) e com teto de letras */
  papelLetras: 40,
});
export function osPresentesDaCena(lista) {
  const out = [], doGrupoP = new Set();
  for (const x of arr(lista)) {
    if (!ehObj(x) || x.tipo !== "pessoa" || !x.aqui || !nomeDe(x) || SO_DA_PROSA.deOnde.includes(str(x.deOnde))) continue;
    /* AE1: a mesma pessoa é o mesmo id; sem id dos dois lados, o mesmo nome; e quem viaja com você é um só, venha
       com que id vier de outra fonte (o do grupo e o do registo da cidade natal são a mesma companheira) */
    if (out.some((p) => (x.id && p.id ? p.id === str(x.id) || ((doGrupoP.has(p) || doGrupo(x)) && sem(p.nome) === sem(nomeDe(x))) : sem(p.nome) === sem(nomeDe(x))))) continue;
    const papel = str(x.papel).trim();
    out.push(Object.freeze({ nome: nomeDe(x), papel: papel.length > UMA_LISTA_DE_PRESENTES.papelLetras ? "" : papel, ...(x.id ? { id: str(x.id) } : {}) }));
    if (doGrupo(x)) doGrupoP.add(out[out.length - 1]);
  }
  return Object.freeze(out);
}
/* ausentes: [{ nome, onde, id? }] (osAusentes); presentes: [nome | { nome, id? }] → os ausentes que podem virar veto */
export function foraDeQuemEsta(ausentes, presentes) {
  const ps = arr(presentes).map((p) => ({ nome: nomeDe(p), id: ehObj(p) ? str(p.id) : "" })).filter((p) => p.nome);
  const primeiro = (n) => sem(str(n).split(",")[0]).replace(/[^a-z0-9]+/g, " ").trim().split(" ")[0] || "";
  const ids = new Set(ps.map((p) => p.id).filter(Boolean));
  const nomes = new Set(ps.map((p) => sem(p.nome)));
  const primeiros = new Set(ps.map((p) => primeiro(p.nome)).filter(Boolean));
  return arr(ausentes).filter((a) => {
    if (!ehObj(a) || !nomeDe(a)) return false;
    if (a.id && ids.has(str(a.id))) return false;
    return !nomes.has(sem(nomeDe(a))) && !primeiros.has(primeiro(nomeDe(a)));
  });
}

/* ============================================================
   O RÓTULO DO HOMÔNIMO (23/11/2026, identidade · etapa 3)

   Duas «Tabitha» em cena — a taverneira e a recruta — chegavam à pergunta
   do jogador como «Tabitha / Tabitha» e à pauta como uma só (em-cena.js
   junta a gente pelo nome). O id já as separava (etapa 2); faltava DIZER a
   diferença. Uma régua só (rotuloDe, quem-e-quem.js), três leitores:
     · rotulosDosHomonimos(lista) → Map(id → rótulo): para quem, na lista,
       tem o primeiro nome de outro de id diferente — e só para esses. O
       rótulo é o de rotuloDe: o ofício, depois o lugar, depois o nome
       inteiro, depois o número do homônimo; dois que nada distingue levam
       o número da ordem (ROTULO_DO_HOMONIMO.ordem), e o rótulo nunca se
       repete;
     · comRotuloDoHomonimo(q) → o q de quemEstaAqui com o rótulo NO LUGAR
       do nome (só com a chave, `q.porId`): é o que a pauta entrega ao EM
       CENA, sem linha nova;
     · oQualComRotulos(opcoes, pessoas) e aEscolhaDoQual(texto, opcoes): as
       opções do «qual» com o rótulo, e a resposta — o número, o nome
       inteiro, o rótulo, ou uma palavra que só um rótulo tem — devolve a
       opção inteira, com o id.
   Lista sem homônimo: tudo sai como entrou.
   ============================================================ */
export const ROTULO_DO_HOMONIMO = Object.freeze({
  /* nada distingue dois rótulos: o número da ordem, assim */
  ordem: (rotulo, n) => `${rotulo} (${n})`,
  /* as palavras da resposta que não escolhem ninguém («a da praça», «o ferreiro») */
  vazias: Object.freeze(["a", "o", "as", "os", "da", "do", "de", "das", "dos", "que", "e", "um", "uma"]),
  porque: "dois de mesmo primeiro nome em cena são ditos pelo que os distingue — o ofício, o lugar, o nome inteiro —, e a escolha leva o id",
  /* 05/12 (Pacote AE, AE1): quem viaja com você nunca leva rótulo. A 27.ª tinha a companheira «Lysa Sombravinda» e uma
     serviçal «Lysa» na mesma taverna; o rótulo trocava o nome da companheira por «Lysa Sombravinda, mestra de ofício»,
     o nome deixava de bater com o grupo, e ela entrava na cena DUAS vezes (a do grupo e a da gente do lugar). O do
     grupo é dito pelo nome — é o nome que o jogador conhece —; ele conta para a colisão (o outro leva o rótulo), mas
     não recebe nenhum. O motivo é o que cena.js#elencoDaCena escreve a quem viaja junto. */
  motivoDoGrupo: "viaja com você",
});
const doGrupo = (x) => ehObj(x) && (x.comVoce === true || x.comigo === true || str(x.deOnde) === "grupo" || str(x.motivo) === ROTULO_DO_HOMONIMO.motivoDoGrupo);
const primeiroDe = (nome) => palavrasDoNomeQ(nome)[0] || "";
export function rotulosDosHomonimos(lista) {
  const out = new Map();
  try {
    const L = arr(lista).filter((x) => ehObj(x) && str(x.id) && nomeDe(x));
    const porPrimeiro = new Map();
    for (const x of L) { const p = primeiroDe(nomeDe(x)); if (!p) continue; const g = porPrimeiro.get(p) || []; if (!g.some((y) => y.id === x.id)) g.push(x); porPrimeiro.set(p, g); }
    for (const g of porPrimeiro.values()) {
      if (g.length < 2) continue;
      const cat = catalogoDasListas({ aqui: g.map((x) => ({ id: str(x.id), nome: nomeDe(x), oficio: str(x.oficio || x.rotulo || x.papel), local: str(x.local || x.onde) })) });
      const ids = g.map((x) => str(x.id));
      const rots = ids.map((id) => rotuloDe(id, cat, ids) || nomeDe(g.find((x) => x.id === id)));
      const vistos = new Map();
      rots.forEach((r) => vistos.set(sem(r), (vistos.get(sem(r)) || 0) + 1));
      const conta = new Map();
      ids.forEach((id, i) => {
        const r = rots[i];
        if (doGrupo(g[i])) return; /* AE1: quem viaja com você conta para a colisão, e fica com o nome */
        if (vistos.get(sem(r)) > 1) { const n = (conta.get(sem(r)) || 0) + 1; conta.set(sem(r), n); out.set(id, ROTULO_DO_HOMONIMO.ordem(r, n)); } else out.set(id, r);
      });
    }
  } catch { /* o rótulo nunca derruba a cena: sem ele, o nome */ }
  return out;
}
/* as palavras de um nome, sem o aposto (a régua do catálogo) */
function palavrasDoNomeQ(nome) { try { return palavrasDoNome(nome); } catch { return []; } }

export function comRotuloDoHomonimo(q) {
  const x = ehObj(q) ? q : null;
  if (!x || x.porId !== true) return q;
  try {
    const presentes = [...arr(x.aqui), ...arr(x.doSitio), ...arr(x.doPasso)].filter((n) => ehObj(n) && str(n.id) && nomeDe(n));
    const rots = rotulosDosHomonimos(presentes.map((n) => ({ id: n.id, nome: nomeDe(n), papel: str(n.rotulo || n.papel), local: str(n.local), ...(doGrupo(n) ? { comVoce: true } : {}) })));
    if (!rots.size) return q;
    const troca = (n) => {
      if (!ehObj(n) || !rots.has(str(n.id))) return n;
      const r = rots.get(str(n.id));
      /* o rótulo que já diz o ofício não o repete entre parênteses (em-cena.js mostra o papel ao lado do nome) */
      const papel = str(n.rotulo || n.papel).trim();
      const jaDiz = !!papel && sem(r).includes(sem(papel.split(",")[0]));
      return jaDiz ? { ...n, nome: r, papel: "", rotulo: "", genero: "", nomeProprio: nomeDe(n) } : { ...n, nome: r, nomeProprio: nomeDe(n) };
    };
    return { ...x, aqui: arr(x.aqui).map(troca), doSitio: arr(x.doSitio).map(troca), doPasso: arr(x.doPasso).map(troca) };
  } catch { return q; }
}

export function oQualComRotulos(opcoes, pessoas) {
  const ops = arr(opcoes);
  try {
    const P = arr(pessoas).filter(ehObj);
    const daCena = (o) => P.find((p) => str(p.id) && str(p.id) === str(o.id)) || {};
    const rots = rotulosDosHomonimos(ops.filter((o) => ehObj(o) && str(o.id)).map((o) => {
      const p = daCena(o);
      return { id: str(o.id), nome: str(o.valor || o.rotulo || p.nome), papel: str(p.papel || p.rotulo), local: str(p.local || p.onde) };
    }));
    if (!rots.size) return ops;
    const maiuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
    return ops.map((o) => (ehObj(o) && rots.has(str(o.id)) ? Object.freeze({ ...o, rotulo: maiuscula(rots.get(str(o.id))) }) : o));
  } catch { return ops; }
}

export function aEscolhaDoQual(texto, opcoes) {
  try {
    const ops = arr(opcoes).filter(ehObj);
    const t = sem(texto).replace(/[.!?]+$/, "").trim();
    if (!ops.length || !t) return null;
    if (/^\d+$/.test(t)) return ops[Number(t) - 1] || null;
    const umSo = (l) => (l.length === 1 ? l[0] : null);
    const porId = umSo(ops.filter((o) => str(o.id) && sem(o.id) === t));
    if (porId) return porId;
    const exato = umSo(ops.filter((o) => sem(o.rotulo) === t || sem(o.valor) === t));
    if (exato) return exato;
    /* as palavras ditas (sem as vazias) estão todas no rótulo de UMA opção */
    const pal = (s) => sem(s).replace(/[^a-z0-9-]+/g, " ").split(" ").filter((w) => w && !ROTULO_DO_HOMONIMO.vazias.includes(w));
    const W = pal(t);
    if (!W.length) return null;
    return umSo(ops.filter((o) => { const R = pal(`${str(o.rotulo)} ${str(o.valor)}`); return W.every((w) => R.includes(w)); }));
  } catch { return null; }
}

/* ============================================================
   QUEM O NOME DIZ (22/11/2026, a décima segunda sessão do Mestre vivo)

   A sessão (T3, T4, T9): «pergunto a Ulric Coração-de-Ferro…», «furto a bolsa
   de Ulric Coração-de-Ferro…», «dou 3 moedas a Ulric Coração-de-Ferro…» — e as
   três linhas disseram «🧭 Ulric Olho-de-Corvo não está aqui». O primeiro nome
   casava com o primeiro ausente que o tinha, e o resto do nome, que a frase
   dizia, não era lido: o furto não rolou, o pagamento foi negado com o nome de
   outro e o conferente cortou a fala de quem estava.

   A regra de mesa, numa função que toda leitura de «quem a frase diz» chama:
     · o nome dito é lido INTEIRO (o primeiro nome e o que vem colado a ele: o
       sobrenome, «Coração-de-Ferro», «da Foz», «o Exilado»);
     · quem tem as palavras ditas é candidato; com o sobrenome dito, quem não o
       tem não é;
     · um nome que casa com quem está e com quem não está é QUEM ESTÁ;
     · dois que estão e a frase não os separa: a linha pergunta qual;
     · só o ausente casa: está noutro lugar (com onde, se o sistema sabe);
     · ninguém que o sistema conheça: nada se afirma.
   ============================================================ */
export const QUEM_O_NOME_DIZ = Object.freeze({
  /* as partículas que vivem dentro de um nome («Falk da Foz», «Merek o Exilado») */
  particulas: Object.freeze(["de", "do", "da", "dos", "das", "o", "a"]),
  primeiroMinimo: 3,
  /* a linha da mesa quando dois que estão aqui respondem pelo mesmo nome */
  qual: "✋ Qual {deles}: {Lista}? Diga o nome inteiro.",
  deles: "deles",
  porque: "o nome dito inteiro decide; o primeiro nome que casa com quem está e com quem não está é de quem está",
});
const palavrasDoNomeDito = (nome) => sem(str(nome).split(",")[0]).replace(/[^a-z0-9-]+/g, " ").trim().split(" ").filter((w) => w && !QUEM_O_NOME_DIZ.particulas.includes(w));
/* o nome como a frase o diz, a partir do primeiro nome (com a caixa original):
   «Ulric Coração-de-Ferro», «Merek o Exilado», «Quorin» → "" se não há */
export function oNomeDito(frase, primeiro) {
  try {
    const f = str(frase);
    const p = sem(primeiro);
    if (!f || p.length < QUEM_O_NOME_DIZ.primeiroMinimo) return "";
    const toks = [...f.matchAll(/[\p{L}][\p{L}'-]*/gu)];
    for (let i = 0; i < toks.length; i++) {
      if (sem(toks[i][0]) !== p || !/^\p{Lu}/u.test(toks[i][0])) continue;
      const out = [toks[i][0]];
      let j = i + 1;
      while (j < toks.length) {
        const entre = f.slice(toks[j - 1].index + toks[j - 1][0].length, toks[j].index);
        if (!/^\s+$/.test(entre)) break;
        const w = toks[j][0];
        if (/^\p{Lu}/u.test(w)) { out.push(w); j++; continue; }
        /* a partícula só entra com um nome maiúsculo logo depois («da Foz»; «de Ulric» não) */
        const prox = toks[j + 1];
        if (QUEM_O_NOME_DIZ.particulas.includes(sem(w)) && prox && /^\s+$/.test(f.slice(toks[j].index + w.length, prox.index)) && /^\p{Lu}/u.test(prox[0])) { out.push(w, prox[0]); j += 2; continue; }
        break;
      }
      return out.join(" ");
    }
    return "";
  } catch { return ""; }
}
/* quemONomeDiz(dito, { aqui, longe, conhecidos }) →
     { estado: "aqui" | "qual" | "longe" | "ninguem", nome, onde, morto, opcoes }
   `aqui`: os nomes de quem está (a cena, o grupo); `longe`: [{ nome, onde, morto }]
   (osAusentes); `conhecidos`: os nomes que o sistema sabe que existem (sem onde). */
export function quemONomeDiz(dito, quem) {
  const nada = Object.freeze({ estado: "ninguem", nome: "", onde: "", morto: false, opcoes: Object.freeze([]) });
  try {
    const W = palavrasDoNomeDito(dito);
    if (!W.length || W[0].length < QUEM_O_NOME_DIZ.primeiroMinimo) return nada;
    const q = ehObj(quem) ? quem : {};
    /* 23/11 (identidade · etapa 2): a régua mora no catálogo (quem-e-quem.js). As
       listas viram um catálogo — quem traz `id` é uma pessoa, e dois homônimos com
       dois ids são dois —, o nome dito vira candidatos uma vez, e aReguaDoDito
       escolhe: o nome inteiro, quem está, a cidade, o único. Daqui só sai a forma
       de sempre, agora com o `id` (e `ids` das opções). */
    const cat = catalogoDasListas({ aqui: q.aqui, longe: arr(q.longe).filter(ehObj), conhecidos: q.conhecidos });
    const r = oNomeDitoDiz(dito, cat);
    const ent = (c) => cat.porId[c.id] || {};
    const fz = (o) => Object.freeze({ ...o, opcoes: Object.freeze(o.opcoes || []), ids: Object.freeze(o.ids || []) });
    if (r.estado === "aqui") return fz({ estado: "aqui", nome: r.um.nome, id: r.um.id, onde: "", morto: false });
    if (r.estado === "qual") return fz({ estado: "qual", nome: "", id: "", onde: "", morto: false, opcoes: r.opcoes.map((c) => c.nome.split(",")[0].trim()), ids: r.opcoes.map((c) => c.id) });
    if (r.estado === "longe") {
      const doLonge = (c) => arr(q.longe).find((x) => ehObj(x) && ((x.id && x.id === c.id) || (!x.id && cat.origem[c.id] === "longe" && palavrasDoNomeDito(nomeDe(x)).join(" ") === palavrasDoNomeDito(c.nome).join(" ")))) || null;
      if (r.um) {
        const x = cat.origem[r.um.id] === "longe" ? doLonge(r.um) : null;
        const morto = !!(x && x.morto);
        return fz({ estado: "longe", nome: r.um.nome, id: r.um.id, onde: morto || !x ? "" : str(x.onde).trim(), morto });
      }
      return fz({ estado: "longe", nome: str(dito).trim(), id: "", onde: "", morto: false, opcoes: r.opcoes.map((c) => ent(c).nome || c.nome), ids: r.opcoes.map((c) => c.id) });
    }
    return nada;
  } catch { return nada; }
}
/* a linha da mesa quando dois que estão respondem pelo nome dito */
export function linhaDeQual(opcoes) {
  const l = arr(opcoes).map(str).filter(Boolean);
  if (l.length < 2) return "";
  const Lista = `${l.slice(0, -1).join(", ")} ou ${l[l.length - 1]}`;
  return QUEM_O_NOME_DIZ.qual.replace("{deles}", QUEM_O_NOME_DIZ.deles).replace("{Lista}", Lista);
}

/* ============================================================
   A CASA DE QUEM TEM POSTO (22/11/2026, a décima segunda sessão)

   «Em cena: Quorin» na Casa do Calafate, no Molhe Velho e no Pátio das Trocas,
   e «Quorin Barba-Ruiva, Quorin» no Gabinete do Prático, onde ele trabalha. O
   registo guardava um «Quorin» de primeiro nome só, com paradeiro escrito pela
   cena (a cidade, ou o sítio onde a prosa o mostrou), e a base do mundo sabe
   que Quorin Barba-Ruiva tem posto no Gabinete. Dois registos, duas verdades,
   e o de primeiro nome ia atrás do herói.

   A regra: a gente da base que tem posto (o `local` da base) é ESTA pessoa em
   qualquer registo que diga o nome dela inteiro, ou só o primeiro nome quando
   nenhum outro da base o partilha — e a casa dela é a da base. O registo e a
   prosa não mudam o posto de quem tem posto. → { nome, local } | null */
export function aCasaNaBase(nome, gente) {
  try {
    const W = palavrasDoNomeDito(nome);
    if (!W.length || W[0].length < QUEM_O_NOME_DIZ.primeiroMinimo) return null;
    /* 23/11 (identidade · etapa 2): os candidatos saem do catálogo. Cada pessoa da
       base é uma (o id que a base lhe dá, ou a posição na lista): dois homônimos
       com posto nunca viram um só, e o nome que não separa ninguém não dá casa */
    const toda = arr(gente).map((p, i) => (ehObj(p) && nomeDe(p) ? { p, id: str(p.id).trim() || `gente#${i}` } : null)).filter(Boolean);
    const comPosto = toda.filter(({ p }) => str(p.local).trim() && !/morto/i.test(str(p.status)));
    const casa = (x) => ({ nome: nomeDe(x.p), local: str(x.p.local).trim(), id: x.id });
    const catPosto = catalogoDasListas({ conhecidos: comPosto.map(({ p, id }) => ({ nome: nomeDe(p), id })) });
    const inteiro = candidatos(nome, catPosto, null, { niveis: QUEM_E_QUEM_DITO.niveis }).filter((c) => palavrasDoNomeDito(c.nome).join(" ") === W.join(" "));
    if (inteiro.length === 1) return casa(comPosto.find((x) => x.id === inteiro[0].id));
    if (W.length !== 1) return null;
    const catToda = catalogoDasListas({ conhecidos: toda.map(({ p, id }) => ({ nome: nomeDe(p), id })) });
    const mesmoPrimeiro = candidatos(nome, catToda, null, { niveis: ["primeiro"] });
    const um = mesmoPrimeiro.length === 1 ? toda.find((x) => x.id === mesmoPrimeiro[0].id) : null;
    if (!um || !str(um.p.local).trim()) return null;
    return casa(um);
  } catch { return null; }
}

/* ============================================================
   S7b · O RETRATO PRESO (17/11/2026). A prova de 16/11 viu o retrato de
   Merek — com quem o jogador falara na oficina — preso em «EM CENA» no
   mercado, depois de o herói mudar de lugar, sem aparecer na prosa. A
   causa: o registo fica «à vista» pela prosa (em-cena.js §2,
   `aVistaPelaProsa`), e a prosa lida era a das últimas falas do Mestre —
   as da oficina. Agora cada fala do Mestre leva o sítio onde foi dita
   (entrega-do-turno.js#aEntrega, campo novo `onde`, que a versão antiga
   ignora), e o «à vista» só lê as falas DESTE sítio. Fala sem `onde` (o
   save de antes) conta como sempre contou.
   ============================================================ */
/* o sítio da cena numa chave: a cidade, o lugar, a masmorra, a estrada */
export function ondeDaCena(estado) {
  const e = ehObj(estado) ? estado : {};
  const j = ehObj(e.jornada) ? `${str(e.jornada.de)}>${str(e.jornada.para)}` : "";
  const m = ehObj(e.masmorra) && !e.masmorra.encerrada ? str(e.masmorra.nome || e.masmorra.id) : "";
  return [sem(e.cidadeAtual), semArtigo(nomeDe(e.lugar)), sem(m), sem(j)].join("|");
}

/* as últimas `n` falas do Mestre ditas NESTE sítio (as sem sítio contam) */
export function falasDoMestreAqui(msgs, onde, n = 2) {
  const aqui = str(onde);
  return arr(msgs).filter((m) => ehObj(m) && m.autor === "mestre" && typeof m.texto === "string" && m.texto.trim())
    .slice(-n).filter((m) => !aqui || typeof m.onde !== "string" || m.onde === aqui).map((m) => m.texto);
}

/* ============================================================
   QUEM A LEI PÕE AQUI É PRESENÇA PARA QUEM LÊ A FRASE (15/12/2026, Pacote AR, a 33.ª sessão)

   No Balcão do Degrau, com o guardião do andar na sala, «Procuro Kolvar…» deu «🧭 Kolvar está na Boca, em Andar 55
   — 1250 km ao norte»: o mundo tinha um «Kolvar» longe (da espinha) e «Kolvar Cinza-Antiga, a Chave Viva» aqui. A
   pauta punha o guardião em «aqui estão só» (motor/pauta-do-turno.js, oLugarDoInimigoDaLei) e a Sala do Mestre
   também; a procura, o ouvido e a linha de quem não está liam a presença do App, que não o tinha. A regra de mesa
   (quemONomeDiz: para o mesmo nome dito, quem está ganha de quem não está) só vale se quem está estiver na lista.

     aPresencaComALei(lista, lei) → a lista com quem a lei põe aqui ({ nome, rotulo }, a-luta-que-a-lei-abre.js#
       oLugarDoInimigoDaLei), uma vez só: quem já está na lista com o mesmo nome (com ou sem o aposto) não entra de
       novo. Entra como { nome, papel: o rótulo, deOnde: "lei" }. Sem lei, a lista como veio.
   ============================================================ */
export const A_PRESENCA_COM_A_LEI = Object.freeze({ deOnde: "lei" });
export function aPresencaComALei(lista, lei) {
  const L = arr(lista);
  try {
    const nome = ehObj(lei) ? str(lei.nome).trim() : "";
    if (!nome) return L;
    if (L.some((x) => mesmo(nomeDe(x), nome))) return L;
    return [...L, Object.freeze({ nome, papel: str(lei.rotulo).trim(), deOnde: A_PRESENCA_COM_A_LEI.deOnde })];
  } catch { return L; }
}

/* semONomeDeQuemEsta(fora, presentes) → `fora` sem quem tem um nome pelo qual alguém de `presentes` também responde
   (quemONomeDiz: «Mercy» longe com «Mercy Quintus» aqui; «Kolvar» longe com «Kolvar Cinza-Antiga, a Chave Viva» aqui).
   O homônimo EXATO (as mesmas palavras dos dois lados) fica: o texto não diz qual dos dois é, e na dúvida nada sai
   (13/12, Pacote AN). O nome que só o de longe tem («Kolvar do Cais») também fica. Lixo: a lista como veio. */
export function semONomeDeQuemEsta(fora, presentes) {
  const F = arr(fora);
  try {
    const abreAtende = O_VETO_DA_CENA.atende.split("{")[0];
    const P = arr(presentes).map(nomeDe).map((s) => s.trim()).filter((s) => s && !s.startsWith(abreAtende));
    if (!P.length || !F.length) return F;
    const chave = (n) => palavrasDoNomeDito(n).join(" ");
    const chaves = new Set(P.map(chave));
    return F.filter((y) => {
      const n = nomeDe(y);
      if (!n || chaves.has(chave(n))) return true;
      const r = quemONomeDiz(n, { aqui: P });
      return !(r.estado === "aqui" || r.estado === "qual");
    });
  } catch { return F; }
}
