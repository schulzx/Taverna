/* ============================================================
   A QUEST MANDA — o passo ativo planta o que pede (11/11/2026, Fase MC · MC5)

   A 18.ª sessão, os defeitos 1 e 2 (mente/plano-o-mestre-chama-o-dado.md,
   §1.3 e §1.4):

     · o passo dizia «descobrir o que o Largo do Cereal esconde», o herói
       revistou o Largo, PASSOU, e o envelope disse «AQUI NÃO HÁ NADA
       ESCONDIDO» — e fechou o lugar para sempre. A busca pergunta ao mundo
       (`achavelAqui`, mundo-base.js) e o mundo só conhecia os segredos da
       base; o passo vivia na pauta do Narrador e nenhuma regra o lia. O
       sistema tornou impossível, por ele, o passo que ele próprio pediu;
     · o passo dizia «seguir o rasto até onde a besta dorme», e o oráculo,
       perguntado pelo próprio sistema, disse «não há rastro» (a cidade dá
       −25 a `haRastro`). Duas verdades do sistema a desmentir-se, e o
       Narrador a escolher uma delas.

   A régua da casa é a do Matt: o que a mesa pergunta tem resposta do
   sistema, e a resposta é a mesma de qualquer lado que se pergunte. Este
   módulo é o lado que faltava — as regras passam a LER o passo:

     osPassosDasQuests(estado, { mundo }) → os passos ativos, em dados (o
       lugar a descobrir, os lugares do passo, para onde a pista aponta), das
       mesmas quests que a pauta do Narrador vê (`aMesaDasQuests`);
     achadoDoPasso(passos, onde) → o segredo do passo, achável NO lugar do
       passo, com a forma de um achado (`achavelAqui`) e `especie: "passo"`;
     oPassoNoOraculo(pergunta, { passos, onde, contexto }) → a resposta do
       mundo quando o passo já a deu (no lugar do passo de rasto, há rasto);
     oLivroDoAchado(livro, achado, { dia, turno }) → o livro com
       `descobriu` escrito pelo SISTEMA, não pelo Cronista: a busca que acha o
       segredo do passo cumpre a condição sem depender de a prosa o dizer.

   A pista não é inventada: aponta para o resto do MESMO passo (o outro
   lugar, a pessoa, a coisa que as condições da etapa pedem), que o Diário
   já mostra ao jogador. Quem é do vilão não entra na pista pelo nome: o
   herói ainda não o sabe (a alcunha, plano-do-vilao.js).

   PURO E DETERMINÍSTICO. Nada de sorte nem relógio; o `null` e o lixo dão
   lista vazia, `null` ou o livro de antes — nunca lançam.
   ============================================================ */
import { questPorId, estadoDaQuest, oClimaxDaQuest, PAPEIS_DA_QUEST, aGenteDoPapel } from "./biblioteca-de-quests.js";
import { garantirQuestsDaEspinha } from "./motor/quests-do-turno.js";
import { garantirEsqueleto } from "./esqueleto.js";
import { garantirHistoria } from "./historia.js";
import { anotarTurno } from "./livro-de-factos.js";
import { perguntaDoSistemaPorId, grauPorId, chaveDoFato } from "./oraculo.js";
import { oCaminhoAlcancavel } from "./o-caminho-alcancavel.js";
import { povoNoGenero } from "./nomes.js";

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const semAc = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const semArtigo = (s) => semAc(s).replace(/^(o|a|os|as)\s+/, "").trim();
const encher = (molde, v) => String(molde).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? "" : String(v[k])));

/* ---------------- O PASSO NO ORÁCULO ----------------
   Como o passo ativo pesa nas perguntas que o sistema faz a si mesmo
   (oraculo.js, PERGUNTAS_DO_SISTEMA). Para cada pergunta: `rx`, o que no
   passo (o id da etapa e a frase dela, sem acento) diz que ele é DAQUELA
   espécie; `grau`, a resposta do mundo nos lugares desse passo; `porque`,
   o motivo, que vai ao registo do facto e nunca à tela.
   O rasto conta «barro» e «chão» porque há passos que leem o chão sem dizer
   a palavra («ler o barro de…», em As Pegadas no Barro). A escuta não tem
   ainda passo no catálogo: a linha existe para o dia em que tiver, e a
   suíte prova-a com um passo de mentira. */
export const O_PASSO_NO_ORACULO = Object.freeze({
  haRastro: Object.freeze({ rx: /\b(rastr?o|rastos|pegadas?|barro|chao)\b/, grau: "sim", porque: "o passo da história passa por aqui" }),
  haOQueOuvir: Object.freeze({ rx: /\b(escuta\w*|escutar|ouvir|ouve)\b/, grau: "sim", porque: "o passo da história manda escutar aqui" }),
});

/* ---------------- A PISTA DO PASSO ----------------
   O que o segredo do passo É, por espécie do passo e por aquilo para onde
   aponta (o resto da etapa). `{aqui}` é o lugar do segredo, `{0}` o alvo e
   `{passo}` a frase da etapa em minúscula. A espécie «rasto» é a de
   O_PASSO_NO_ORACULO.haRastro; a outra é «segredo».
   `prioridade`: para onde a pista aponta primeiro, quando a etapa tem mais
   de um caminho — o lugar leva o herói a andar, a pessoa a falar.
   `teto`: o comprimento máximo da frase (vai ao envelope do teste). */
export const PISTA_DO_PASSO = Object.freeze({
  rasto: Object.freeze({
    lugar: "um rasto fresco {emAqui}, que leva {a0}",
    pessoa: "um rasto fresco {emAqui}, que vai dar à porta {de0}",
    item: "um rasto fresco {emAqui}, e caído nele: {0}",
    nada: "um rasto fresco {emAqui}, que ninguém apagou",
  }),
  segredo: Object.freeze({
    lugar: "o que {aqui} escondia: uma pista que aponta {para0}",
    pessoa: "o que {aqui} escondia aponta para alguém: {0}",
    item: "o que {aqui} escondia: uma pista sobre {0}",
    nada: "o que {aqui} escondia, a peça que faltava para {passo}",
    /* S19 (12/11, defeito 2): o passo «Saber onde quem lê o livro à noite
       guarda o livro» não plantava o livro em lado nenhum — o lugar da
       etapa (o papel «casa») era só um sítio, e a busca lá dava uma pista
       para «a peça que faltava». O item que a quest faz nascer nesse lugar
       (`nasce`, biblioteca-de-quests) É o que lá se esconde: a busca com
       sucesso acha-o ali, pelo nome, e o passo seguinte (tirá-lo) começa. */
    guarda: "{g} está aqui: é {emAqui} que se guarda, escondido de quem não sabe onde procurar",
  }),
  prioridade: Object.freeze(["lugar", "pessoa", "item"]),
  /* os predicados de cada alvo da pista (condicoes-da-quest.js). `esta_com`
     (03/12, a 21.ª): a entrega da escolta aponta a casa de quem recebe */
  alvos: Object.freeze({
    lugar: Object.freeze(["esteve", "descobriu", "esta_em", "concluiu"]),
    pessoa: Object.freeze(["conversou", "consultou", "conheceu", "acompanha", "afeicao", "esta_com"]),
    item: Object.freeze(["tem"]),
  }),
  teto: 200,
});

/* ---------------- A FIGURA DA GENTE DA QUEST (pacote N, 03/12, a 23.ª) ----------------
   Antes de o herói a conhecer, a gente da quest chegava ao Narrador só pelo
   nome e pelo rótulo do papel — e a prosa inventou o corpo: «O gnomo?» de um
   rapaz, «Ele escuta tudo» da Runa, que é mulher. O sexo e a raça moram no
   save: no papel (`genero`, que o esqueleto põe a quem cria), no registo da
   gente (`npcs`) e na gente da base (genteDaCidade, refeita pela semente:
   `genero_pessoa`, `raca`) — a leitura é uma só, a da concordância dos
   textos (biblioteca-de-quests.js#aGenteDoPapel). A figura é a forma curta,
   «mulher, meio-orc»; vazia quando o save não sabe (nunca se adivinha).
     aFiguraDaGente(papel, estado, mundo) → "mulher, meio-orc" | "" */
export const FIGURA_DA_GENTE = Object.freeze({ mulher: "mulher", homem: "homem", juntar: ", " });
export function aFiguraDaGente(papel, estado, mundo) {
  try {
    const g = aGenteDoPapel(papel, estado, mundo);
    const F = FIGURA_DA_GENTE;
    const sexo = g.sexo === "f" ? F.mulher : g.sexo === "m" ? F.homem : "";
    /* 03/12 (Pacote Q): o povo concorda com o sexo («homem, anã» era o povo cru do léxico) */
    const raca = String(g.raca || "").trim();
    const povo = sexo ? povoNoGenero(raca, sexo) : raca;
    return [sexo, povo.toLowerCase()].filter(Boolean).join(F.juntar);
  } catch { return ""; }
}

/* a preposição com o artigo do nome («em O Malho» → «no Malho») */
const CONTRAI = Object.freeze({
  em: Object.freeze({ o: "no", a: "na", os: "nos", as: "nas" }),
  de: Object.freeze({ o: "do", a: "da", os: "dos", as: "das" }),
  a: Object.freeze({ o: "ao", a: "à", os: "aos", as: "às" }),
  para: Object.freeze({ o: "para o", a: "para a", os: "para os", as: "para as" }),
});
function com(prep, nome) {
  const n = String(nome || "").trim();
  const m = n.match(/^(O|A|Os|As)\s+(.+)$/);
  if (m) return `${CONTRAI[prep][m[1].toLowerCase()]} ${m[2]}`;
  return `${prep} ${n}`;
}

/* os átomos de uma falta (julgarEtapa), pelos «algum» e «pelo_menos»
   adentro; o veto (`nenhum`) não é caminho e fica de fora */
function atomos(falta, out = []) {
  for (const f of arr(falta)) {
    const x = obj(f);
    if (!x) continue;
    if (x.predicado === "algum" || x.predicado === "pelo_menos") { for (const o of arr(x.opcoes)) atomos(o, out); continue; }
    if (x.predicado === "nenhum" || !x.predicado || x.invalida || x.reservado || x.desconhecido) continue;
    out.push(x);
  }
  return out;
}

/* ---------------- O PASSO DE UMA QUEST ----------------
   oPassoDaQuest(ficha, registo, contexto) → null | {
     quest, etapa, texto, especie: "rasto" | "segredo",
     descobrir: [{ id, nome, cidade }] — os lugares cujo segredo o passo pede
                                          e ainda não caiu;
     lugares:   [{ id, nome, cidade }] — todos os lugares do passo;
     aponta:    { tipo, nome } | null  — o resto do passo, pela prioridade
   }
   `contexto`: o de `estadoDaQuest` ({ estado, mundo, quests }). Só a quest
   aberta, visível e acesa tem passo — a mesma régua da pauta. */
export function oPassoDaQuest(ficha, registo, contexto) {
  try {
    const F = typeof ficha === "string" ? questPorId(ficha) : obj(ficha);
    const R = obj(registo);
    if (!F || !R) return null;
    const v = estadoDaQuest(F, R, contexto);
    if (!v || v.estado !== "aberta" || !v.visivel || !v.acesa || !v.etapa || !v.etapaTexto) return null;
    const papeis = obj(R.papeis) || {};
    const doFio = (papel) => !!(obj(F.papeis) && obj(F.papeis[papel]) && F.papeis[papel].de === "fio");
    const lugarDe = (a) => {
      const p = obj(papeis[a.papel]) || {};
      const nome = String(a.nome || p.nome || "").trim();
      const id = String(a.id || p.id || "");
      if (!nome && !id) return null;
      return { id, nome, cidade: typeof p.cidade === "string" ? p.cidade : "", papel: String(a.papel || "") };
    };
    /* S19: o item que a quest faz nascer em cada papel de lugar (`nasce`) */
    const nascido = (papelDoLugar) => {
      if (!papelDoLugar || !obj(F.papeis)) return "";
      for (const [pid, def] of Object.entries(F.papeis)) {
        const d = obj(def);
        if (!d || d.de !== "item" || d.nasce !== papelDoLugar) continue;
        const nome = String((obj(papeis[pid]) && papeis[pid].nome) || d.nome || "").trim();
        if (nome) return nome;
      }
      return "";
    };
    const descobrir = [], lugares = [], vistos = new Set();
    const candidatos = { lugar: [], pessoa: [], item: [] };
    /* QUEM O PASSO PEDE (22/11, a décima sexta sessão do Mestre vivo, §1): «Tirar
       o livro das mãos de Thaddeus Crane» pede `derrotou(servo)` ou `tem(livro)`,
       e nenhum dos dois é pista de pessoa — o Thaddeus estava em cena desde a
       frase 13 e nem a ponte nem a tela o diziam; 6 turnos perdido. Aqui vai
       toda pessoa de que o passo depende, por qualquer predicado; a do vilão só
       depois de o herói a ter visto (a mesma régua do confronto, abaixo) */
    const quem = [];
    /* 03/12 (Pacote K): quem o herói não viu mas cujo nome uma escolha lhe revelou (`sabidos`) é sabido */
    const viuOPapel = (papel) => arr(v.gente).some((g) => obj(g) && g.papel === papel) || arr(v.sabidos).includes(papel);
    for (const at of atomos(v.falta)) {
      const a0 = obj(arr(at.args)[0]);
      if (!a0) continue;
      if (a0.tipo === "pessoa") {
        const n = String(a0.nome || "").trim();
        const pp = obj(papeis[a0.papel]) || {};
        /* etapa 4 da identidade: a pessoa leva o id do papel; duas homônimas com ids são duas */
        const idQ = String(a0.id || "");
        if (n && (!doFio(a0.papel) || viuOPapel(a0.papel)) && !quem.some((x) => (idQ && x.id ? x.id === idQ : semArtigo(x.nome) === semArtigo(n)))) {
          quem.push(Object.freeze({ nome: n, papel: String(a0.papel || ""), predicado: at.predicado, ...(idQ ? { id: idQ } : {}),
            ...(typeof pp.local === "string" && pp.local.trim() ? { onde: pp.local.trim() } : {}),
            ...(typeof pp.cidade === "string" && pp.cidade.trim() ? { cidade: pp.cidade.trim() } : {}) }));
        }
      }
      if (a0.tipo === "lugar") {
        const l = lugarDe(a0);
        if (!l) continue;
        const k = l.id || semArtigo(l.nome);
        const g = nascido(l.papel);
        if (g) l.guarda = g;
        if (!vistos.has(k)) { vistos.add(k); lugares.push(l); }
        if (at.predicado === "descobriu" && !descobrir.some((d) => (d.id || semArtigo(d.nome)) === k)) descobrir.push(l);
      }
      for (const tipo of PISTA_DO_PASSO.prioridade) {
        if (!PISTA_DO_PASSO.alvos[tipo].includes(at.predicado)) continue;
        if (tipo === "pessoa" && doFio(a0.papel)) continue;
        const nome = String(a0.nome || "").trim();
        if (!nome) continue;
        /* a pessoa leva a casa (13/11, a 20.ª sessão): o sítio onde o papel
           mora (`local`, esqueleto.js) e a cidade — é por eles que a pessoa
           do passo entra em cena (a-pessoa-do-passo.js) */
        const pp = tipo === "pessoa" ? (obj(papeis[a0.papel]) || {}) : {};
        /* …e o que a quest diz dela (a 21.ª sessão): o rótulo do papel em
           frase de mundo («quem tem um filho naquela barca») */
        const rot = tipo === "pessoa" && v.rotulos && typeof v.rotulos[a0.papel] === "string" ? v.rotulos[a0.papel].trim() : "";
        candidatos[tipo].push({ tipo, nome, id: String(a0.id || ""), papel: a0.papel || "", predicado: at.predicado,
          ...(typeof pp.local === "string" && pp.local.trim() ? { onde: pp.local.trim() } : {}),
          ...(rot ? { rotulo: rot } : {}),
          ...(tipo === "pessoa" && typeof pp.cidade === "string" && pp.cidade.trim() ? { cidade: pp.cidade.trim() } : {}) });
      }
    }
    /* O CAMINHO ALCANÇÁVEL (23/11, a décima sétima sessão): o alvo direto do
       passo é do vilão e o herói ainda não o viu — o passo aponta o ramo da
       condição que não passa por ele (quem consultar, onde vasculhar) */
    const caminho = oCaminhoAlcancavel(v.falta, {
      papeis,
      escondido: (at) => { const a = obj(arr(at.args)[0]); return !!(a && a.tipo === "pessoa" && doFio(a.papel) && !viuOPapel(a.papel)); },
    });
    const especie = O_PASSO_NO_ORACULO.haRastro.rx.test(semAc(`${v.etapa} ${v.etapaTexto}`)) ? "rasto" : "segredo";
    /* S7 · O CLÍMAX: a etapa de confronto que ainda pede a besta em cena (o
       «encontrou» por cumprir) diz quem é, como o herói o conhece (o nome só
       depois de o ver; antes, o rótulo), e o covil onde o encontro acontece */
    let confronto = null;
    try {
      const c = oClimaxDaQuest(F)[v.etapa];
      const pede = c && c.hostil && atomos(v.falta).some((a) => a.predicado === "encontrou");
      if (pede) {
        const p = obj(papeis[c.hostil]) || {};
        const cv = c.covil ? lugarDe({ papel: c.covil }) : null;
        const viu = viuOPapel(c.hostil);
        const nome = String(p.nome || "").trim();
        const quem = (viu && nome) || (v.rotulos && typeof v.rotulos[c.hostil] === "string" && v.rotulos[c.hostil].trim()) || nome;
        if (quem && cv) confronto = Object.freeze({ papel: c.hostil, id: String(p.id || ""), nome, quem, covil: Object.freeze(cv) });
      }
    } catch { confronto = null; }
    /* O ELENCO DA QUEST (03/12, Pacote H do lote da 21.ª, «o balanço conhece a quest»). Na 22.ª sessão,
       falando com o dono da quest sobre a criança do passo seguinte, o balanço disse «ninguém aqui se chama
       Nolan» — e o dono negou a quest. Toda a gente da quest (os papéis de pessoa de TODOS os passos, não só
       os do de agora) é gente que o sistema conhece; `sabido` diz se o herói já sabe dela (já a viu, ou o
       gancho e o passo de agora a nomeiam); `escondido`, a do vilão que ele ainda não viu (o nome dela não
       se diz ao Narrador: o gancho já leva a alcunha). E o que a quest conta (`gancho`, `primeira`): a
       premissa que vai à pauta quando se pergunta por ela ou se fala com a gente dela. */
    const lidas = new Set(semAc(`${v.gancho || ""} ${v.etapaTexto || ""}`).split(/[^a-z0-9-]+/).filter(Boolean));
    const elenco = [];
    for (const [papel, d0] of Object.entries(obj(F.papeis) || {})) {
      const d = obj(d0);
      const def = d ? PAPEIS_DA_QUEST[d.de] : null;
      if (!def || def.tipo !== "pessoa") continue;
      const pp = obj(papeis[papel]) || {};
      const nome = String(pp.nome || "").trim();
      if (!nome || elenco.some((x) => x.nome === nome)) continue;
      const escondido = doFio(papel) && !viuOPapel(papel);
      const prim = semAc(nome).split(/[\s,]+/)[0] || "";
      const rot = v.rotulos && typeof v.rotulos[papel] === "string" ? v.rotulos[papel].trim() : "";
      /* pacote N: o sexo e a raça que o save tem (aFiguraDaGente) — a do vilão escondido não vai */
      const fig = escondido ? "" : aFiguraDaGente(pp, obj(contexto) && contexto.estado, obj(contexto) && contexto.mundo);
      elenco.push(Object.freeze({ nome, papel, ...(pp.id ? { id: String(pp.id) } : {}), ...(rot ? { rotulo: rot } : {}), ...(fig ? { figura: fig } : {}),
        sabido: !escondido && (viuOPapel(papel) || (prim.length >= 3 && lidas.has(prim))), escondido,
        ...(typeof pp.local === "string" && pp.local.trim() ? { onde: pp.local.trim() } : {}),
        ...(typeof pp.cidade === "string" && pp.cidade.trim() ? { cidade: pp.cidade.trim() } : {}),
        /* 05/12 (Pacote AC): a quest pô-la neste «onde» (biblioteca-de-quests.js#aGenteNoLugar guarda a casa) —
           quem-esta-aqui.js põe-na lá a qualquer hora, conheça-a o herói ou não */
        ...(obj(pp.casa) ? { noLugar: true } : {}) }));
    }
    return Object.freeze({
      quest: F.id, etapa: v.etapa, texto: v.etapaTexto, especie,
      titulo: typeof v.titulo === "string" ? v.titulo : "",
      gancho: typeof v.gancho === "string" ? v.gancho : "",
      primeira: !arr(v.feitas).length,
      elenco: Object.freeze(elenco),
      /* o passo que vem depois deste (a 21.ª): o que quem o dá sabe */
      depois: typeof v.depoisTexto === "string" ? v.depoisTexto : "",
      /* 03/12 (Pacote K, S7): o que falta para o passo fechar, em frases de mundo (estadoDaQuest#faltaTexto) */
      falta: Object.freeze(arr(v.faltaTexto).filter((x) => typeof x === "string" && x.trim())),
      escuta: O_PASSO_NO_ORACULO.haOQueOuvir.rx.test(semAc(`${v.etapa} ${v.etapaTexto}`)),
      confronto,
      descobrir: Object.freeze(descobrir.map((l) => Object.freeze(l))),
      lugares: Object.freeze(lugares.map((l) => Object.freeze(l))),
      candidatos: Object.freeze(candidatos),
      quem: Object.freeze(quem),
      caminho,
      ouvidos: Object.freeze(quemDeuOPasso(F, v, papeis)),
    });
  } catch { return null; }
}

/* QUEM DEU O PASSO FICA (08/12, Pacote AK do lote da 21.ª, a 30.ª B7). Em Forte Rasa, depois de «✓ Ouvir Thalia…», o
   chip «Em cena» passou de «Thalia, Rowena e Piotr» para «Rowena e Piotr», e a prosa do mesmo turno continuou com
   Thalia na praça. A causa: quem a quest põe em cena é a pessoa do passo DE AGORA (a-pessoa-do-passo.js), e o registo
   tinha a Thalia na Torre Negra (o papel dela noutra quest); cumprida a etapa, ela saía da cena no mesmo turno em que
   acabara de falar — a pauta (feita antes da etapa fechar) a tinha, a tela (feita depois) não. A regra que as missões
   já tinham (a 16.ª, «quem deu o passo não sai de cena») vale para a quest: a pessoa OUVIDA na etapa cumprida logo
   antes da de agora continua no sítio onde a quest a pôs, e é ela que sabe o passo de agora.
   → [{ nome, id?, papel, onde?, cidade? }] */
export const QUEM_DEU_O_PASSO_FICA = Object.freeze({ predicados: Object.freeze(["conversou", "consultou"]), papel: "papel:" });
function quemDeuOPasso(F, v, papeis) {
  try {
    const etapas = arr(obj(F) && F.etapas);
    const i = etapas.findIndex((e) => obj(e) && e.id === v.etapa);
    const antes = i > 0 ? obj(etapas[i - 1]) : null;
    if (!antes || !arr(v.feitas).some((f) => (obj(f) ? f.id : f) === antes.id)) return [];
    const Q = QUEM_DEU_O_PASSO_FICA;
    const ps = [];
    const ir = (c) => {
      if (!Array.isArray(c)) return;
      if (Q.predicados.includes(c[0]) && typeof c[1] === "string" && c[1].startsWith(Q.papel)) { ps.push(c[1].slice(Q.papel.length)); return; }
      for (const x of c) ir(x);
    };
    ir(antes.conclui);
    const out = [];
    for (const papel of ps) {
      const pp = obj(papeis[papel]) || {};
      const nome = String(pp.nome || "").trim();
      if (!nome || out.some((x) => x.nome === nome)) continue;
      out.push(Object.freeze({ nome, papel, ...(pp.id ? { id: String(pp.id) } : {}),
        ...(typeof pp.local === "string" && pp.local.trim() ? { onde: pp.local.trim() } : {}),
        ...(typeof pp.cidade === "string" && pp.cidade.trim() ? { cidade: pp.cidade.trim() } : {}) }));
    }
    return out;
  } catch { return []; }
}

/* ---------------- OS PASSOS DO ESTADO ----------------
   osPassosDasQuests(estado, { mundo }) → [passo]
   As quests que a pauta do Narrador vê (motor/quests-do-turno.js,
   `aMesaDasQuests`): a do ato, se o ato tem quest e ela não saiu, e as do
   coração (tipo 2) abertas. Campanha antiga (sem esqueleto): []. */
export function osPassosDasQuests(estado, opcoes) {
  try {
    const E = obj(estado);
    const esp = E && obj(E.espinha);
    const esq = esp ? garantirEsqueleto(esp.esqueleto) : null;
    if (!esq) return [];
    const mundo = obj(obj(opcoes) && opcoes.mundo);
    const h = garantirHistoria(E.historia);
    const Q = garantirQuestsDaEspinha(esp.quests);
    const ctx = { estado: E, mundo, quests: Q.registos };
    const doAto = arr(esq.atos).find((a) => a && a.ato === h.etapa) || null;
    const daVez = doAto && doAto.quest && !arr(Q.fora).some((f) => f && f.id === doAto.quest) ? doAto.quest : null;
    const regs = Q.registos.filter((r) => r && r.estado === "aberta" && (r.id === daVez || r.tipo === 2));
    return regs.map((r) => oPassoDaQuest(r.id, r, ctx)).filter(Boolean);
  } catch { return []; }
}

/* ---------------- ONDE O HERÓI ESTÁ ----------------
   `onde`: { lugar, dentroDe, cidade, foraDosMuros } — a mesma forma de
   `ondeSeProcura` (App.jsx), com a cidade. O herói está no lugar do passo
   quando o sítio (ou o prédio de que o cómodo faz parte) tem o nome dele;
   o lugar que é a própria cidade casa em qualquer sítio dela, dentro dos
   muros. A cidade dita dos dois lados tem de ser a mesma. */
export function noLugarDoPasso(lugar, onde) {
  const l = obj(lugar), o = obj(onde);
  if (!l || !o) return false;
  const cidO = semArtigo(o.cidade), cidL = semArtigo(l.cidade);
  if (cidO && cidL && cidO !== cidL) return false;
  const nome = semArtigo(l.nome);
  const aqui = [o.lugar, o.dentroDe].map(semArtigo).filter(Boolean);
  if (nome && aqui.includes(nome)) return true;
  if (cidO && !o.foraDosMuros && (nome === cidO || l.id === `cidade|${cidO}`)) return true;
  return false;
}

/* a frase da pista: a espécie, o alvo pela prioridade (nunca o próprio
   lugar), e o teto */
function pistaDe(passo, lugar) {
  const P = PISTA_DO_PASSO[passo.especie] || PISTA_DO_PASSO.segredo;
  const k = lugar.id || semArtigo(lugar.nome);
  let alvo = null;
  for (const tipo of PISTA_DO_PASSO.prioridade) {
    alvo = arr(obj(passo.candidatos) && passo.candidatos[tipo]).find((c) => tipo !== "lugar" || (c.id || semArtigo(c.nome)) !== k) || null;
    if (alvo) break;
  }
  const passoTxt = String(passo.texto || "").replace(/^./, (c) => c.toLowerCase());
  /* S19: o segredo do lugar é o item que lá nasce — antes de apontar para
     outro sítio, o passo de «saber onde» acha a coisa onde ela está */
  const guarda = passo.especie !== "rasto" && P.guarda && typeof lugar.guarda === "string" && lugar.guarda.trim() ? lugar.guarda.trim() : "";
  if (guarda) {
    const g = encher(P.guarda, { g: guarda.replace(/^./, (c) => c.toUpperCase()), emAqui: com("em", lugar.nome) }).replace(/\s+/g, " ").trim();
    return { texto: g.length > PISTA_DO_PASSO.teto ? `${g.slice(0, PISTA_DO_PASSO.teto - 1).trimEnd()}…` : g, aponta: { tipo: "item", nome: guarda } };
  }
  const nome = alvo ? alvo.nome : "";
  const texto = encher(alvo ? P[alvo.tipo] : P.nada, {
    aqui: lugar.nome, emAqui: com("em", lugar.nome), passo: passoTxt,
    0: nome, a0: com("a", nome), de0: com("de", nome), para0: com("para", nome),
  }).replace(/\s+/g, " ").trim();
  return { texto: texto.length > PISTA_DO_PASSO.teto ? `${texto.slice(0, PISTA_DO_PASSO.teto - 1).trimEnd()}…` : texto, aponta: alvo ? { tipo: alvo.tipo, nome: alvo.nome } : null };
}

/* ---------------- O SEGREDO DO PASSO, ACHÁVEL ----------------
   achadoDoPasso(passos, onde) → null | achado
   A forma é a de `achavelAqui` (o, onde, local, acha, id), com
   `especie: "passo"` — o App distingue-o do baú (não paga moedas, não
   saqueia a base) e escreve `descobriu` (oLivroDoAchado). Acha-se com a
   vista e com a cabeça: `acha` diz «qualquer». Sem CD própria de propósito:
   a CD de uma busca é a do lugar, com e sem achado (MC2, §2.6 da planta —
   o número não denuncia o segredo). */
export function achadoDoPasso(passos, onde) {
  for (const p of arr(passos)) {
    const passo = obj(p);
    if (!passo) continue;
    for (const l of arr(passo.descobrir)) {
      if (!noLugarDoPasso(l, onde)) continue;
      const pista = pistaDe(passo, l);
      return Object.freeze({
        id: `passo|${passo.quest}|${passo.etapa}|${l.id || semArtigo(l.nome)}`,
        especie: "passo", acha: "qualquer",
        o: pista.texto, onde: com("em", l.nome), local: l.nome,
        lugar: Object.freeze({ id: l.id, nome: l.nome, cidade: l.cidade }),
        quest: passo.quest, etapa: passo.etapa, aponta: pista.aponta,
      });
    }
  }
  return null;
}

/* a pista do passo num lugar dele que não é de descobrir (o rasto na toca:
   o passo de rasto tem rasto em todos os seus lugares) — para o facto do
   sucesso (facto-do-sucesso.js) */
export function pistaDoPassoAqui(passos, onde) {
  const a = achadoDoPasso(passos, onde);
  if (a) return a;
  for (const p of arr(passos)) {
    const passo = obj(p);
    if (!passo || passo.especie !== "rasto") continue;
    const l = arr(passo.lugares).find((x) => noLugarDoPasso(x, onde));
    if (!l) continue;
    const pista = pistaDe(passo, l);
    return Object.freeze({ id: `passo|${passo.quest}|${passo.etapa}|${l.id || semArtigo(l.nome)}|rasto`, especie: "passo", acha: "qualquer", o: pista.texto, onde: com("em", l.nome), local: l.nome, lugar: Object.freeze({ id: l.id, nome: l.nome, cidade: l.cidade }), quest: passo.quest, etapa: passo.etapa, aponta: pista.aponta, semDescobrir: true });
  }
  return null;
}

/* ---------------- O ORÁCULO LÊ O PASSO ----------------
   oPassoNoOraculo(pergunta, { passos, onde, contexto }) → null | resposta
   `pergunta`: o id da pergunta do sistema (`v.oportunidade.pergunta`);
   `contexto`: o mesmo que o App passa a `perguntarPeloSistema` (o `onde`
   da frase, o `lugar` da chave do facto). Quando o herói está num lugar de
   um passo da espécie da pergunta, a resposta é a de O_PASSO_NO_ORACULO, e
   vem na forma de `perguntarPeloSistema` — `reusado: true`, porque a
   história já a tinha dado: o envelope diz «o mundo já tinha respondido
   isto», e não «rolou 84». O App regista-a no livro de factos do oráculo
   como qualquer outra (a resposta do passo substitui um NÃO de antes).
   Sem passo aqui, `null`: pergunta-se ao mundo como sempre. */
export function oPassoNoOraculo(pergunta, opcoes) {
  try {
    const regra = O_PASSO_NO_ORACULO[pergunta];
    const q = perguntaDoSistemaPorId(pergunta);
    if (!regra || !q) return null;
    const o = obj(opcoes) || {};
    const campo = pergunta === "haRastro" ? "especie" : "escuta";
    const daEspecie = (p) => (campo === "especie" ? p.especie === "rasto" : p.escuta === true);
    const passo = arr(o.passos).map(obj).filter(Boolean).find((p) => daEspecie(p) && arr(p.lugares).some((l) => noLugarDoPasso(l, o.onde)));
    if (!passo) return null;
    const c = obj(o.contexto) || {};
    const texto = q.pergunta(c);
    return Object.freeze({
      pergunta: String(texto || "").trim(), chance: 100, tipo: q.tipo,
      porque: Object.freeze([Object.freeze({ delta: 0, motivo: regra.porque })]), faixa: null,
      rolo: 0, sim: true, grau: grauPorId(regra.grau), reusado: true,
      chave: chaveDoFato(texto, c.lugar), deQuem: pergunta, seSim: q.seSim, seNao: q.seNao,
      doPasso: Object.freeze({ quest: passo.quest, etapa: passo.etapa }),
    });
  } catch { return null; }
}

/* ---------------- O SISTEMA ESCREVE «DESCOBRIU» ----------------
   oLivroDoAchado(livro, achado, { dia, turno }) → o livro (estado.factos)
   Com o achado do passo (`especie: "passo"`, de achadoDoPasso), o lugar
   dele fica `descobriu` no livro de factos, pelo id do PAPEL da quest — o
   mesmo id que a condição lê. É a porta do sistema da condição `descobriu`
   (condicoes-da-quest.js): a busca que acha o segredo do passo fecha o
   passo, diga a prosa o que disser. Outro achado, lixo, ou a pista de rasto
   que não é de descobrir: o livro como veio. */
export function oLivroDoAchado(livro, achado, opcoes) {
  const a = obj(achado);
  if (!a || a.especie !== "passo" || a.semDescobrir || !obj(a.lugar)) return livro;
  const o = obj(opcoes) || {};
  try {
    const l = a.lugar;
    const r = anotarTurno(livro, { dia: o.dia, turno: o.turno, segredos: [{ id: l.id || undefined, nome: l.nome, cidade: l.cidade || undefined }] });
    return r && r.factos ? r.factos : livro;
  } catch { return livro; }
}
