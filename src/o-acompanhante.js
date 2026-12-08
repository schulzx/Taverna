/* ============================================================
   O ACOMPANHANTE — quem a quest manda levar anda com o herói, e não é recruta
   (03/12/2026, o lote da 21.ª sessão jogada · Pacote C) — src/o-acompanhante.js

   A 21.ª sessão (campanha B, T16): o passo era «Levar Astrid Sem-Medo de
   volta a Morgane» — um menino descalço que saía de noite com pão. O botão
   «Levar Astrid junto» chamou o convite, o convite chamou o recrutamento, e a
   tela disse «⚑ Astrid Sem-Medo se juntou ao grupo — ⚡ 105 de poder»: o
   menino virou companheiro «Engenheiro · nível 1», com vida, kit e lugar na
   luta. Quem é LEVADO não é quem LUTA ao lado.

   QUEM ACOMPANHA: a pessoa que o passo ativo de uma quest pede «ao seu lado»
   (`acompanha`) e cujo papel na ficha NÃO é do grupo (`de: "grupo"` é o
   companheiro da história do coração — esse sim é do grupo). Entra em
   `estado.personagem.acompanham` (campo NOVO e aditivo, que a versão antiga
   ignora: viaja com a ficha do herói no save), com a quest e o papel, e sai
   quando a quest dela fecha (a entrega feita, a quest perdida). Não tem
   nível, vida nem poder: não entra na grade nem na balança da luta.

     comOAcompanhante(personagem, { nome, quest, papel, dia }) → personagem
     semOsAcompanhantesDe(personagem, quests) → personagem (sem os das quests ditas)
     quemJaNaoEPedido(personagem, pedidos) → personagem (sem quem nenhum passo por fazer pede ao lado)
     quemOPassoMandaLevar(passos, nome, papelDe) → { nome, quest, papel } | null
     osQueAcompanham(personagem) → [nome]
     aLinhaDoAcompanhante(nome) → a linha da tela

   QUEM ANDA JUNTO (03/12, o terceiro passo do lote · Pacote L, a 23.ª sessão,
   B19). A escolta chegou ao destino com `acompanham = [Hilda]` na ficha, e o
   paradeiro, o balanço, a cena e a tela leram o `local` dela no registo — que
   ficou na taverna de onde se saiu: «🧭 Hilda não está aqui — está em Casa
   clara». Duas fontes para «onde está a pessoa». Agora há UMA: quem acompanha
   está onde o herói está, para todo leitor de presença, pela mesma conta que
   já punha o grupo «onde eu estou» (cena.js#elencoDaCena, «viaja com você»):

     aCompanhiaDe(personagem) → [entrada]  o grupo (como está) e, depois dele,
       quem acompanha ({ nome, id?, acompanha: true }) — a lista que todo
       leitor de «quem está onde eu estou» recebe no lugar de `grupo`. Sem
       ninguém acompanhando, devolve o MESMO grupo (byte a byte o de antes).
     quemOPassoPedeAoLado(passos, personagem) → [{ nome, passo, quest }]
       quem o passo aberto pede ao lado (`acompanha`) e não anda com o herói —
       o aviso do cartão de partir e a poda da prosa que o põe na estrada.
     aLinhaDeQuemFalta(falta) → a linha do cartão, antes do clique
     comOLugarDeQuemFica(npc, { cidade, lugar }) → npc  quem deixa de
       acompanhar fica onde o herói está (o `local` do registo, no formato
       «Sítio, em Cidade» que ele já usa).

   PURO E DETERMINÍSTICO. O personagem recebido nunca é mutado; o `null` e o
   lixo devolvem o que entrou, ou null — nunca lançam.
   ============================================================ */

/* `teto`: quantos acompanham de uma vez (uma quest leva um, raramente dois);
   `linha`: o que a tela diz quando a pessoa passa a acompanhar — o mundo, e
   não o mecanismo; `nome`: o comprimento máximo de um nome guardado. */
export const O_ACOMPANHANTE = Object.freeze({
  teto: 4,
  nome: 60,
  linha: "⚑ {nome} vem com você.",
  /* o que o herói diz ao chamar (a frase do rumo «Levar X junto»), e o porquê
     que vai ao envelope do convite — o sim é da história, não da balança */
  chamado: "{nome}, vem comigo.",
  porque: "quem leva {nome} é você, e {nome} sabe disso",
  /* o papel da ficha que é do grupo (biblioteca-de-quests.js, PAPEIS_DA_QUEST):
     quem o ocupa entra no grupo pelo convite de sempre */
  doGrupo: "grupo",
  /* o predicado do passo que pede alguém ao lado (condicoes-da-quest.js) */
  predicado: "acompanha",
  /* 03/12 (Pacote L): o aviso do cartão de partir quando o passo aberto pede
     alguém ao lado e a pessoa não vem — o veredito antes do clique */
  falta: "⚑ «{passo}»: {nome} não vem com você.",
  /* 05/12 (Pacote AD): o cartão de levar alguém que não é da quest diz, antes do clique, o veredito do convite de
     sempre (pesarConvite): ela vem, ou não vem e por quê (o porquê da ficha dela), ou quer alguma coisa */
  naoVem: "⚑ {nome} não vem com você{porque}.",
  quer: "⚑ {nome} quer {o}.",
  /* 08/12 (Pacote AH do lote da 21.ª, a 28.ª T4): O CONVITE CURTO. «Freya, venha comigo até o Balcão do Degrau» (cinco
     minutos a pé) dizia, no cartão e na tela, «⚑ Freya quer mais 13 dias de estrada juntos antes de decidir» — a
     linha de quem ainda não entra para o grupo, para um pedido de atravessar a rua. A regra é a mesma (o convite de
     sempre decide, e quem não aceita não vem); o texto passa a dizer o que acontece com o pedido que foi feito: a
     pessoa não vai com você até lá, e fica onde está. `curto`: o «Ir até» de um sítio daqui (sem estrada);
     {ate}: o lugar pedido, {onde}: onde a pessoa fica (já com a preposição). */
  curto: Object.freeze({
    naoVai: "⚑ {nome} não vai com você até {ate}{onde}.",
    onde: ": fica {onde}",
  }),
  /* o formato do `local` que o registo grava (npcs.js): «Sítio, em Cidade» */
  localComCidade: "{lugar}, em {cidade}",
  /* 03/12 (Pacote L, S13): O CHAMADO DENTRO DE OUTRO PEDIDO. «Levo a Hilda e partimos», «Hilda, vem com a
     gente: vamos embora» — a oração que leva ou chama uma pessoa à vista, dita junto de uma partida. As
     raízes do levar (as da porta do lugar, sem o «gui» e o «acompanh», que também são seguir alguém), o
     «vir com / vir junto» do chamado, o que NÃO é levar («levanto»), e a negação que desfaz a oração. */
  leva: Object.freeze({
    raizes: Object.freeze(["lev", "conduz", "escolt", "trag", "traz", "trouxe", "busc"]),
    naoE: Object.freeze(["levant", "leve", "leva-se", "levad", "levei", "levou", "busca-se"]),
    vir: /\b(?:vem|venha|venham|vir|vindo)\s+(?:com|junto)\b/,
    negacao: Object.freeze(["nao", "nunca", "nem", "jamais", "sem"]),
    /* as raízes do levar que são TRAZER («busco a Orla», «trago a Orla»): a pessoa longe é ir até ela, e não recusa */
    traz: Object.freeze(["busc", "trag", "traz", "trouxe"]),
  }),
  /* 05/12 (Pacote AD do lote da 21.ª, a 27.ª sessão, T7/T8/T10): LEVAR ALGUÉM POR FRASE. A estrutura da oração que
     leva uma pessoa (oLevarDaFrase), lida sem lista de frases: o verbo é o de `leva` (as raízes do levar, ou o «vir
     com» do chamado); quem vai é o objeto — o nome de gente entre o verbo e o destino, ou o pronome que o retoma; o
     destino é o que vem depois da preposição de rumo.
       · `destino`: as preposições que abrem o destino da oração (as da porta do lugar, sem o «a» e o «ao», que
         também são artigo e objeto: «levo a Orla a Nolan» lê-se pelo segundo nome);
       · `antes` / `depois`: o clítico antes do verbo («a levo», «te levo») e o colado a ele («levá-la», «levo-a»)
         — podem ser uma coisa («pego a espada e a levo»), e só valem para a pessoa nomeada antes na frase;
       · `pessoal`: o pronome que só pode ser gente («levar você», «quero que ela venha comigo») — este chega
         também à pessoa da frase anterior, à que o passo aberto pede ao lado, ou à única em cena;
       · `naoObjeto`: a palavra que, logo antes de um nome, o faz destino ou dono, e não quem vai;
       · `aqui`: o destino que é onde o herói já está;
       · `relacao`: o destino dito por relação, pela estrutura — o possessivo («o pai DELA», «a SUA casa»), a
         volta («DE VOLTA para…»), o relativo («para QUEM a espera») ou o nome sem artigo depois da preposição
         («para casa»): resolve pela ficha (aEntregaDoPasso), nunca por um lugar de nome parecido. */
  levarPessoa: Object.freeze({
    destino: /\b(?:de volta (?:a|ao|para|pra|pro)|para|pra|pro|ate|rumo a|rumo ao|junto (?:a|ao|de|do|da|dos|das))\b/,
    /* o chamado dito com o «comigo» (o `vir` de cima pede «com»/«junto» como palavra, e «comigo» não casava).
       08/12 (Pacote AH): e o «me acompanhe» — o pedido de companhia com o clítico do herói, ou o imperativo seguido do
       rumo («acompanhe até…»). «Greta, me acompanhe até o Posto Perdido» caía na troca («Greta não leva posto») e o
       ir se perdia. O «acompanho a Greta» (seguir alguém) segue fora: só o imperativo, e o «me acompanha» só com o rumo («Greta me acompanha desde ontem» é fato, não pedido). */
    chamado: /\b(?:(?:vem|venha|venham|vens|vir|vindo)\s+(?:comigo|conosco|connosco|com a gente|com nos|junto)|(?:me|nos)\s+acompanh(?:e|em)|(?:(?:me|nos)\s+acompanha|acompanh(?:e|em))\s+(?=(?:ate|para|pra|pro|rumo)\b))\b/,
    antes: Object.freeze(["a", "o", "as", "os", "te"]),
    depois: /-(?:la|lo|las|los|a|o)$/,
    pessoal: Object.freeze(["voce", "voces", "ela", "ele", "elas", "eles"]),
    naoObjeto: Object.freeze(["de", "da", "do", "das", "dos", "para", "pra", "pro", "ate", "com", "junto", "rumo", "sem"]),
    aqui: Object.freeze(["aqui", "ca", "comigo", "junto"]),
    relacao: Object.freeze({
      possessivo: Object.freeze(["dela", "dele", "delas", "deles", "sua", "seu", "suas", "seus"]),
      volta: /^de volta\b/,
      relativo: Object.freeze(["quem"]),
      artigos: Object.freeze(["o", "a", "os", "as", "um", "uma", "uns", "umas", "esse", "essa", "este", "esta", "aquele", "aquela"]),
    }),
  }),
});

import { comEm } from "./lugar.js";

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x, n) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : "");
const chave = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/* a lista guardada, limpa: só entradas com nome, sem repetir */
function garantirAcompanham(x) {
  const out = [];
  for (const a0 of arr(x)) {
    const a = obj(a0);
    const nome = a ? limpo(a.nome, O_ACOMPANHANTE.nome) : "";
    if (!nome || out.some((y) => chave(y.nome) === chave(nome))) continue;
    out.push({ nome, quest: limpo(a.quest, 40), papel: limpo(a.papel, 40), ...(limpo(a.id, 120) ? { id: limpo(a.id, 120) } : {}), ...(Number.isInteger(a.desde) ? { desde: a.desde } : {}) });
  }
  return out.slice(0, O_ACOMPANHANTE.teto);
}

export function comOAcompanhante(personagem, entrada) {
  const p = obj(personagem);
  const e = obj(entrada);
  const nome = e ? limpo(e.nome, O_ACOMPANHANTE.nome) : "";
  if (!p || !nome) return personagem;
  const ja = garantirAcompanham(p.acompanham);
  if (ja.some((a) => chave(a.nome) === chave(nome))) return personagem;
  if (arr(p.grupo).some((g) => obj(g) && chave(g.nome) === chave(nome))) return personagem;
  if (ja.length >= O_ACOMPANHANTE.teto) return personagem;
  const novo = { nome, quest: limpo(e.quest, 40), papel: limpo(e.papel, 40), ...(limpo(e.id, 120) ? { id: limpo(e.id, 120) } : {}), ...(Number.isInteger(e.dia) ? { desde: e.dia } : {}) };
  return { ...p, acompanham: [...ja, novo] };
}

export function semOsAcompanhantesDe(personagem, quests) {
  const p = obj(personagem);
  if (!p || !Array.isArray(p.acompanham)) return personagem;
  const fora = new Set(arr(quests).filter((q) => typeof q === "string" && q));
  if (!fora.size) return personagem;
  const ja = garantirAcompanham(p.acompanham);
  const fica = ja.filter((a) => !fora.has(a.quest));
  if (fica.length === ja.length) return personagem;
  return { ...p, acompanham: fica };
}

/* quem o passo de uma quest manda levar: o candidato «pessoa» do passo com o
   predicado `acompanha`, cujo papel não é do grupo. `papelDe(quest, papel)`
   devolve a declaração do papel na ficha (questPorId(quest).papeis[papel]) —
   vem de fora para este módulo não importar a biblioteca inteira. */
export function quemOPassoMandaLevar(passos, nome, papelDe) {
  try {
    const k = chave(nome);
    if (!k) return null;
    for (const p0 of arr(passos)) {
      const p = obj(p0);
      if (!p) continue;
      const c = arr(obj(p.candidatos) && p.candidatos.pessoa).map(obj)
        .find((x) => x && x.predicado === O_ACOMPANHANTE.predicado && chave(x.nome) === k);
      if (!c) continue;
      let d = null;
      try { d = typeof papelDe === "function" ? obj(papelDe(p.quest, c.papel)) : null; } catch { d = null; }
      if (!d || d.de === O_ACOMPANHANTE.doGrupo) continue;
      return { nome: limpo(c.nome, O_ACOMPANHANTE.nome), quest: limpo(p.quest, 40), papel: limpo(c.papel, 40), ...(limpo(c.id, 120) ? { id: limpo(c.id, 120) } : {}) };
    }
    return null;
  } catch { return null; }
}

export function osQueAcompanham(personagem) {
  const p = obj(personagem);
  return p ? garantirAcompanham(p.acompanham).map((a) => a.nome) : [];
}

export function aLinhaDoAcompanhante(nome) {
  const n = limpo(nome, O_ACOMPANHANTE.nome);
  return n ? O_ACOMPANHANTE.linha.replace("{nome}", n) : "";
}

/* ---------------- QUEM ANDA JUNTO (Pacote L) ---------------- */
export function aCompanhiaDe(personagem) {
  try {
    const p = obj(personagem);
    if (!p) return [];
    const grupo = Array.isArray(p.grupo) ? p.grupo : [];
    const ja = garantirAcompanham(p.acompanham);
    if (!ja.length) return grupo;
    const doGrupo = new Set(grupo.map((g) => chave(obj(g) ? g.nome : "")).filter(Boolean));
    const mais = ja.filter((a) => !doGrupo.has(chave(a.nome))).map((a) => ({ nome: a.nome, ...(a.id ? { id: a.id } : {}), acompanha: true }));
    return mais.length ? [...grupo, ...mais] : grupo;
  } catch { return obj(personagem) && Array.isArray(personagem.grupo) ? personagem.grupo : []; }
}

/* quem o passo aberto pede ao lado e não anda com o herói: o candidato
   `acompanha` de cada passo, que não está no grupo nem acompanha */
export function quemOPassoPedeAoLado(passos, personagem) {
  try {
    const comigo = new Set(aCompanhiaDe(personagem).map((g) => chave(obj(g) ? g.nome : g)).filter(Boolean));
    const out = [];
    for (const p0 of arr(passos)) {
      const p = obj(p0);
      if (!p) continue;
      for (const c0 of arr(obj(p.candidatos) && p.candidatos.pessoa)) {
        const c = obj(c0);
        const nome = c ? limpo(c.nome, O_ACOMPANHANTE.nome) : "";
        if (!c || c.predicado !== O_ACOMPANHANTE.predicado || !nome || comigo.has(chave(nome)) || out.some((x) => chave(x.nome) === chave(nome))) continue;
        out.push({ nome, passo: limpo(p.texto, 120), quest: limpo(p.quest, 40) });
      }
    }
    return out;
  } catch { return []; }
}

export function aLinhaDeQuemFalta(falta) {
  const f = obj(falta);
  const nome = f ? limpo(f.nome, O_ACOMPANHANTE.nome) : "";
  if (!nome) return "";
  const passo = limpo(f.passo, 120);
  return passo ? O_ACOMPANHANTE.falta.replace("{passo}", passo).replace("{nome}", nome) : "";
}

/* 03/12 (Pacote L, S13): QUEM A FRASE LEVA OU CHAMA, numa frase de dois pedidos. A oração (cortada nos
   sinais) que tem o verbo de levar ou o «vir com», e nomeia uma pessoa à vista (o nome inteiro ou o
   primeiro): o nome dela. Quem já anda com o herói (`grupo`, a companhia inteira) não é chamado de novo.
   Sem verbo, sem pessoa à vista, ou negada: "". O convite de sempre (conviteNaFrase) vem antes, em quem chama. */
export function quemAFraseLeva(frase, presentes, grupo) {
  try {
    const L = O_ACOMPANHANTE.leva;
    const ja = new Set(arr(grupo).map((g) => chave(obj(g) ? g.nome : g)).filter(Boolean));
    const nomes = arr(presentes).map((p) => limpo(obj(p) ? p.nome : p, O_ACOMPANHANTE.nome)).filter((n) => n.length >= 3 && !ja.has(chave(n)));
    if (!nomes.length) return "";
    for (const parte of String(frase || "").split(/[:;.!?]+/)) {
      const n = chave(parte);
      const ws = n.split(/[^a-z0-9-]+/).filter(Boolean);
      const i = ws.findIndex((w) => L.raizes.some((r) => w.startsWith(r)) && !L.naoE.some((r) => w.startsWith(r)));
      const iv = n.search(L.vir);
      if (i < 0 && iv < 0) continue;
      const ate = i >= 0 ? i : n.slice(0, iv).split(/[^a-z0-9-]+/).filter(Boolean).length;
      if (ws.slice(Math.max(0, ate - 3), ate).some((w) => L.negacao.includes(w))) continue;
      const achado = nomes
        .map((nm) => { const k = chave(nm); const p = k.split(/[^a-z0-9]+/)[0] || ""; const pos = n.indexOf(k) >= 0 ? n.indexOf(k) : p.length >= 3 ? ws.indexOf(p) >= 0 ? n.search(new RegExp(`(?:^|[^a-z0-9])${p}(?![a-z0-9])`)) : -1 : -1; return { nm, pos }; })
        .filter((x) => x.pos >= 0)
        .sort((a, b) => a.pos - b.pos)[0];
      if (achado) return achado.nm;
    }
    return "";
  } catch { return ""; }
}

/* QUEM JÁ FOI ENTREGUE (04/12, Pacote S do lote da 21.ª, a 24.ª sessão, T16). Hilda acompanhou o herói até
   Varek, o passo da entrega fechou, a quest foi cumprida — e Hilda continuava em `acompanham`. A régua da
   classe: quem acompanha por uma quest sai da companhia quando nada do que ainda falta nessa quest o pede ao
   lado — a quest que fecha (cumprida, falhada, abandonada: semOsAcompanhantesDe) e a quest aberta cujo passo
   que o trouxe fechou e nenhum passo por fazer volta a pedir o papel dele (o `acompanha` do vocabulário).
     quemJaNaoEPedido(personagem, pedidos) → personagem
       pedidos: { [quest]: [papel] } — das quests ABERTAS, os papéis que algum passo por fazer pede ao lado.
       Quem é de uma quest que não está em `pedidos`, ou não tem papel guardado, fica (não se sabe; na dúvida,
       ninguém é largado na estrada). O formato do campo não muda: só o que ele guarda. */
export function quemJaNaoEPedido(personagem, pedidos) {
  const p = obj(personagem);
  const pd = obj(pedidos);
  if (!p || !pd || !Array.isArray(p.acompanham)) return personagem;
  const ja = garantirAcompanham(p.acompanham);
  const fica = ja.filter((a) => {
    if (!a.quest || !a.papel || !Object.prototype.hasOwnProperty.call(pd, a.quest)) return true;
    return arr(pd[a.quest]).map(String).includes(a.papel);
  });
  if (fica.length === ja.length) return personagem;
  return { ...p, acompanham: fica };
}

/* quem deixa de acompanhar fica onde o herói está: o sítio dentro da cidade
   («O Monge Mudo, em Casa clara»), ou a cidade só. Sem cidade, o npc como veio. */
export function comOLugarDeQuemFica(npc, onde) {
  const n = obj(npc);
  const o = obj(onde) || {};
  const cidade = limpo(o.cidade, 80);
  if (!n || !cidade) return npc;
  const lugar = limpo(obj(o.lugar) ? o.lugar.nome : o.lugar, 80);
  const local = lugar && chave(lugar) !== chave(cidade) ? O_ACOMPANHANTE.localComCidade.replace("{lugar}", lugar).replace("{cidade}", cidade) : cidade;
  if (n.local === local && (!("cidade" in n) || n.cidade === cidade)) return npc;
  return { ...n, local, ...("cidade" in n ? { cidade } : {}) };
}

/* ---------------- LEVAR ALGUÉM POR FRASE (05/12, Pacote AD do lote da 21.ª) ----------------
   A 27.ª sessão: «Pego Orla pela mão e a levo de volta para o pai dela», «Orla, venha comigo: vou levar você para
   casa», «Quero que ela venha comigo» — três formas de levar uma pessoa, e nenhuma executada: a prosa narrou a
   entrega e o passo seguiu a dizer «falta ter Orla ao seu lado». O chip «Levar Orla junto» fazia tudo num clique:
   a escolta só tinha a porta do botão. O ouvido lia «agir», porque levar também é carregar uma coisa.

   oLevarDaFrase(frase, ctx) → null | { quem, presente, jaVem, traz, chamado, destino, pessoaDestino, relacao }
     ctx: { presentes[], conhecidos[], companhia[], anteriores[], passos[] }   (nomes, ou { nome })
     A ORAÇÃO QUE LEVA UMA PESSOA (O_ACOMPANHANTE.levarPessoa), oração a oração (a pergunta e a negada não levam):
       · o verbo do levar (`leva.raizes`) com uma pessoa por objeto — o nome entre o verbo e o destino, que não
         seja destino nem dono («a casa DE Nolan»), ou o pronome que a retoma; ou o chamado (`leva.vir`) dito a
         alguém (o nome na oração, ou o sujeito pessoal: «quero que ela venha comigo»);
       · levar uma COISA («levo a carta para Morgane») não é levar ninguém: null;
       · o destino é o texto depois da preposição de rumo, da oração do levar ou de outra oração da frase que
         retome a mesma pessoa («Orla, venha comigo: vou levar você para casa»); «aqui», «comigo», vazio;
       · `pessoaDestino`: a gente conhecida que o destino nomeia («até Nolan», «para a casa de Nolan»);
       · `relacao`: o destino dito por relação (o possessivo, a volta, o relativo, o nome sem artigo).
     O pronome chega a: (1) a pessoa nomeada antes na frase; e, só o pessoal, (2) a única da frase anterior,
     (3) a única que um passo aberto pede ao lado, (4) a única em cena fora da companhia.

   aEntregaDoPasso(passos, quem) → null | { pessoa } | { lugar }
     O DESTINO POR RELAÇÃO RESOLVE PELA FICHA: o passo aberto que pede `quem` ao lado (`acompanha`) diz também
     onde a entrega se faz — a outra pessoa do mesmo passo («Levar {crianca} de volta a {mae}»: esta_com mae), ou
     o lugar dele. Sem passo que a ligue: null (quem chama pergunta, e não chuta um lugar). */
const P_LEVAR = () => O_ACOMPANHANTE.levarPessoa;
const nomeDeX = (x) => limpo(obj(x) ? x.nome : x, O_ACOMPANHANTE.nome);
const palavrasDe = (s) => chave(s).split(/[^a-z0-9-]+/).filter(Boolean);
/* onde o nome (inteiro, ou o primeiro de 3 letras ou mais) está na lista de palavras, a partir de `de` → índice | -1 */
function ondeONome(ws, nome, de = 0, ate = ws.length) {
  const nm = palavrasDe(nome).filter((w) => w.length >= 1);
  if (!nm.length) return -1;
  for (let i = Math.max(0, de); i < Math.min(ate, ws.length); i++) {
    if (nm.every((w, k) => ws[i + k] === w)) return i;
    if (nm[0].length >= 3 && ws[i] === nm[0]) return i;
  }
  return -1;
}
const mesmaGente = (a, b) => { const x = palavrasDe(a), y = palavrasDe(b); return !!x.length && !!y.length && (x.join(" ") === y.join(" ") || x[0] === y[0]); };

/* a linha do cartão sobre quem a frase leva e não é da quest, pelo veredito do convite de sempre (pesarConvite:
   { resposta, porques, exigencia }) → "" (vem: a linha de quem vai é a de sempre) | a linha de quem não vem */
export function aLinhaDeQuemNaoVem(nome, veredito, curto) {
  const n = limpo(nome, O_ACOMPANHANTE.nome);
  const v = obj(veredito);
  if (!n || !v || v.resposta === "aceita") return "";
  /* 08/12 (Pacote AH): o convite curto (curto: { ate, onde }) diz o pedido que foi feito, e não o preço de entrar para o grupo */
  const c = obj(curto);
  if (c && limpo(c.ate, 120)) {
    const C = O_ACOMPANHANTE.curto;
    const onde = limpo(c.onde, 120) ? C.onde.replace("{onde}", limpo(c.onde, 120)) : "";
    return C.naoVai.replace("{nome}", n).replace("{ate}", limpo(c.ate, 120)).replace("{onde}", onde);
  }
  if (v.resposta === "exige" && obj(v.exigencia) && limpo(v.exigencia.o, 120)) return O_ACOMPANHANTE.quer.replace("{nome}", n).replace("{o}", limpo(v.exigencia.o, 120));
  const pq = limpo(arr(v.porques)[0], 120);
  return O_ACOMPANHANTE.naoVem.replace("{nome}", n).replace("{porque}", pq ? `: ${pq}` : "");
}

/* 08/12 (Pacote AH): o convite curto dito pelo lugar pedido e por onde a pessoa está → { ate, onde } (o artigo do nome em
   minúscula, «onde» já com a preposição: «na Última Brasa») | null sem lugar pedido */
export function oConviteCurto(ate, onde) {
  const a = limpo(typeof ate === "string" ? ate : obj(ate) ? ate.nome : "", 120);
  if (!a) return null;
  const minus = (x) => x.replace(/^(O|A|Os|As)\s/, (m) => m.toLowerCase());
  const o = limpo(typeof onde === "string" ? onde : obj(onde) ? onde.nome : "", 120);
  return { ate: minus(a), onde: o ? comEm(minus(o)) : "" };
}

export function aEntregaDoPasso(passos, quem) {
  try {
    if (!limpo(quem, 80)) return null;
    for (const p0 of arr(passos)) {
      const p = obj(p0);
      if (!p) continue;
      const gente = arr(obj(p.candidatos) && p.candidatos.pessoa).map(obj).filter(Boolean);
      const leva = gente.find((c) => c.predicado === O_ACOMPANHANTE.predicado && mesmaGente(c.nome, quem));
      if (!leva) continue;
      const outra = gente.find((c) => c !== leva && limpo(c.nome, 80) && !mesmaGente(c.nome, quem));
      if (outra) return { pessoa: limpo(outra.nome, O_ACOMPANHANTE.nome) };
      const lugar = arr(p.lugares).map(obj).find((l) => l && limpo(l.nome, 80)) || arr(obj(p.candidatos) && p.candidatos.lugar).map(obj).find((l) => l && limpo(l.nome, 80));
      if (lugar) return { lugar: limpo(lugar.nome, 80) };
    }
    return null;
  } catch { return null; }
}

export function oLevarDaFrase(frase, ctx) {
  try {
    const T = P_LEVAR(), L = O_ACOMPANHANTE.leva;
    const c = obj(ctx) || {};
    const companhia = arr(c.companhia).map(nomeDeX).filter(Boolean);
    const presentes = arr(c.presentes).map(nomeDeX).filter(Boolean);
    const gente = [...new Map([...presentes, ...arr(c.conhecidos).map(nomeDeX), ...companhia].filter((n) => n.length >= 3).map((n) => [chave(n), n])).values()];
    if (!gente.length) return null;
    const cru = String(frase || "");
    if (!cru.trim() || cru.trimStart().startsWith("/") || cru.trimStart().startsWith("[")) return null;
    /* as orações, com a pergunta marcada (a pergunta é uma oração: «Onde está ela? Quero que ela venha comigo») */
    const oracoes = cru.split(/(?<=[:;.!?])/).map((s) => ({ texto: s.trim(), pergunta: /\?\s*$/.test(s) })).filter((o) => o.texto);
    const todas = palavrasDe(cru);
    /* a gente nomeada nas palavras da frase toda, com a posição (para o pronome chegar à mais perto antes dele) */
    const ditosAntes = (ate) => gente.map((n) => {
      let ult = -1;
      for (let i = ondeONome(todas, n); i >= 0 && i < ate; i = ondeONome(todas, n, i + 1)) ult = i;
      return { n, i: ult };
    }).filter((x) => x.i >= 0).sort((a, b) => b.i - a.i);
    const pessoal = (genero) => {
      const ant = arr(c.anteriores).map((x) => String(x || "")).filter((x) => x.trim() && chave(x) !== chave(cru));
      if (ant.length) {
        const wa = palavrasDe(ant[ant.length - 1]);
        const u = gente.filter((n) => ondeONome(wa, n) >= 0);
        if (u.length === 1) return u[0];
      }
      const pede = quemOPassoPedeAoLado(c.passos, { grupo: companhia.map((nome) => ({ nome })) }).map((x) => x.nome);
      if (pede.length === 1) return gente.find((n) => mesmaGente(n, pede[0])) || pede[0];
      const soltos = presentes.filter((n) => !companhia.some((g) => mesmaGente(g, n)));
      const unicos = [...new Map(soltos.map((n) => [palavrasDe(n)[0], n])).values()];
      return unicos.length === 1 ? unicos[0] : "";
    };
    let achado = null;
    let base = 0;
    for (const o of oracoes) {
      const ws = palavrasDe(o.texto);
      const ini = base;
      base += ws.length;
      if (o.pergunta || !ws.length) continue;
      const n = ws.join(" ");
      let iv = ws.findIndex((w) => L.raizes.some((r) => w.startsWith(r)) && !L.naoE.some((r) => w.startsWith(r)));
      const mv = n.match(T.chamado) || n.match(L.vir);
      const ivir = mv ? n.slice(0, mv.index).split(" ").filter(Boolean).length : -1;
      const chamado = iv < 0 && ivir >= 0;
      if (iv < 0) iv = ivir;
      if (iv < 0) continue;
      if (ws.slice(0, iv).some((w) => L.negacao.includes(w))) continue;
      const traz = !chamado && L.traz.some((r) => ws[iv].startsWith(r));
      /* o destino: depois do verbo, a primeira preposição de rumo */
      const resto = ws.slice(iv + 1).join(" ");
      const md = resto.match(T.destino);
      const idest = md ? iv + 1 + resto.slice(0, md.index).split(" ").filter(Boolean).length : ws.length;
      const destino = md ? resto.slice(md.index).trim() : "";
      const destinoSemPrep = md ? resto.slice(md.index + md[0].length).trim() : "";
      /* quem vai */
      let quem = "", porPronome = false;
      if (chamado) {
        /* o chamado: o nome dito na oração (o vocativo, antes ou depois) ou o sujeito pessoal antes do verbo */
        const nomes = gente.map((g) => ({ g, i: ondeONome(ws, g) })).filter((x) => x.i >= 0 && !T.naoObjeto.includes(ws[x.i - 1] || "")).sort((a, b) => a.i - b.i);
        if (nomes.length) quem = nomes[0].g;
        else if (ws.slice(Math.max(0, iv - 2), iv).some((w) => T.pessoal.includes(w))) { quem = pessoal(); porPronome = true; }
      } else {
        const objeto = gente.map((g) => ({ g, i: ondeONome(ws, g, iv + 1, idest) })).filter((x) => x.i >= 0 && !T.naoObjeto.includes(ws[x.i - 1] || "")).sort((a, b) => a.i - b.i);
        const depois = T.depois.test(ws[iv]);
        const antes = iv > 0 && T.antes.includes(ws[iv - 1]);
        const pes = T.pessoal.includes(ws[iv + 1] || "") || (iv > 0 && ws[iv - 1] === "te");
        if (objeto.length) quem = objeto[0].g;
        else if (pes) { const d = ditosAntes(ini + iv)[0]; quem = d ? d.n : pessoal(); porPronome = true; }
        else if (depois || antes) {
          /* o clítico retoma o mais perto antes dele: se entre a pessoa e o verbo há uma coisa com artigo («Iselda deixou
             o cesto aqui; vou levá-lo»), é a coisa — e levar coisa não é levar ninguém */
          const d = ditosAntes(ini + iv)[0];
          const fim = antes ? ini + iv - 1 : ini + iv;
          const meio = d ? todas.slice(d.i + palavrasDe(d.n).length, fim) : [];
          const coisaNoMeio = meio.some((w, k) => T.relacao.artigos.includes(w) && meio[k + 1] && !gente.some((g) => palavrasDe(g).includes(meio[k + 1])));
          quem = d && !coisaNoMeio ? d.n : ""; porPronome = true;
        }
        /* levar uma coisa: o objeto não é gente */
        if (!quem) continue;
      }
      if (!quem) { if (!achado) achado = { quem: "", chamado, porPronome: true }; continue; }
      const daqui = (x) => !x || T.aqui.includes(palavrasDe(x)[0] || "");
      const dest = daqui(destinoSemPrep) ? "" : destinoSemPrep;
      const wd = palavrasDe(dest);
      const pessoaDestino = dest ? (gente.map((g) => ({ g, i: ondeONome(wd, g) })).filter((x) => x.i >= 0 && !mesmaGente(x.g, quem)).sort((a, b) => a.i - b.i)[0] || {}).g || "" : "";
      const R = T.relacao;
      /* o nome sem artigo é relação só quando é UMA palavra comum («para casa»): a maiúscula é nome próprio («para Torre Alta») */
      const comum = wd.length === 1 && !R.artigos.includes(wd[0]) && cru.split(/[^\p{L}-]+/u).some((w) => chave(w) === wd[0] && w.charAt(0) === w.charAt(0).toLowerCase());
      const relacao = !!dest && !pessoaDestino && (R.volta.test(chave(destino)) || wd.some((w) => R.possessivo.includes(w) || R.relativo.includes(w)) || comum);
      const este = { quem, chamado, traz, destino: dest, pessoaDestino, relacao, porPronome };
      if (!achado || !achado.quem) achado = este;
      else if (mesmaGente(achado.quem, quem) && !achado.destino && dest) achado = { ...achado, destino: dest, pessoaDestino, relacao, traz: achado.traz || traz };
    }
    if (!achado) return null;
    if (!achado.quem) return { quem: "", presente: false, jaVem: false, traz: false, chamado: !!achado.chamado, destino: "", pessoaDestino: "", relacao: false };
    const q = achado.quem;
    const jaVem = companhia.some((g) => mesmaGente(g, q));
    const presente = jaVem || presentes.some((p) => mesmaGente(p, q));
    return { quem: q, presente, jaVem, traz: !!achado.traz, chamado: !!achado.chamado, destino: achado.destino, pessoaDestino: achado.pessoaDestino, relacao: !!achado.relacao };
  } catch { return null; }
}
