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
     quemOPassoMandaLevar(passos, nome, papelDe) → { nome, quest, papel } | null
     osQueAcompanham(personagem) → [nome]
     aLinhaDoAcompanhante(nome) → a linha da tela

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
