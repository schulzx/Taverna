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
  /* o formato do `local` que o registo grava (npcs.js): «Sítio, em Cidade» */
  localComCidade: "{lugar}, em {cidade}",
  /* 03/12 (Pacote L, S13): O CHAMADO DENTRO DE OUTRO PEDIDO. «Levo a Hilda e partimos», «Hilda, vem com a
     gente: vamos embora» — a oração que leva ou chama uma pessoa à vista, dita junto de uma partida. As
     raízes do levar (as da porta do lugar, sem o «gui» e o «acompanh», que também são seguir alguém), o
     «vir com / vir junto» do chamado, o que NÃO é levar («levanto»), e a negação que desfaz a oração. */
  leva: Object.freeze({
    raizes: Object.freeze(["lev", "conduz", "escolt", "trag", "trouxe", "busc"]),
    naoE: Object.freeze(["levant", "leve", "leva-se", "levad", "levei", "levou", "busca-se"]),
    vir: /\b(?:vem|venha|venham|vir|vindo)\s+(?:com|junto)\b/,
    negacao: Object.freeze(["nao", "nunca", "nem", "jamais", "sem"]),
  }),
});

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
