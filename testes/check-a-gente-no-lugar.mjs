/* ============================================================
   VARREDOR · A GENTE DA QUEST NO LUGAR (05/12, Pacote AC — a 27.ª sessão)

   O defeito que ele guarda: o texto de uma etapa manda o herói ter com uma
   pessoa num lugar («Falar com {acusado} pela grade de {cela}») e nada na
   quest põe a pessoa lá — o registo diz a casa dela, a cena não a mostra, o
   cartão de ir leva à casa, e a prosa inventa o encontro. Desde o Pacote AC o
   lugar sai da própria quest (biblioteca-de-quests.js, «A GENTE DA QUEST NO
   LUGAR»): o `onde` do papel, o `onde` da etapa, ou a estrutura da condição (o
   lugar `pisa` e o encontro `diante` no mesmo `todos`).

   A régua, por frase do texto de cada etapa (as da lista e as que uma
   reviravolta abre): a pessoa de que a etapa DEPENDE (um encontro `diante` na
   condição que a fecha) citada na mesma frase que um lugar da quest tem de
   estar posta num dos lugares que a frase cita — ou andar com o herói
   (`acompanha` na condição; A_GENTE_NO_LUGAR.aoLado). A pessoa só citada (a
   etapa não depende de a encontrar) não é posta em lado nenhum, e não se mede.
   Sai com 1 e a lista quando alguma etapa falha.
   ============================================================ */
import { BIBLIOTECA_DE_QUESTS, PAPEIS_DA_QUEST, osLugaresDaEstrutura, A_GENTE_NO_LUGAR } from "../src/biblioteca-de-quests.js";
import { CONDICOES, COMBINADORES } from "../src/condicoes-da-quest.js";

const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const C = A_GENTE_NO_LUGAR.campo;

/* os átomos de uma condição, pelos combinadores adentro (o veto `nenhum` fica de fora) */
function atomos(c, out = []) {
  if (!Array.isArray(c) || c[0] === "nenhum") return out;
  if (COMBINADORES[c[0]]) { c.slice(c[0] === "pelo_menos" ? 2 : 1).forEach((x) => atomos(x, out)); return out; }
  out.push(c);
  return out;
}
const papelDe = (a) => (typeof a[1] === "string" && a[1].startsWith("papel:") ? a[1].slice(6) : null);

const falhas = [];
let medidas = 0, frases = 0;
for (const F of BIBLIOTECA_DE_QUESTS) {
  const decl = obj(F.papeis) || {};
  const pessoa = (k) => !!decl[k] && PAPEIS_DA_QUEST[decl[k].de] && PAPEIS_DA_QUEST[decl[k].de].tipo === "pessoa" && decl[k].de !== "grupo";
  const lugar = (k) => !!decl[k] && A_GENTE_NO_LUGAR.lugar.includes(decl[k].de);
  const abertas = arr(F.reviravoltas).flatMap((r) => arr(r && r.efeitos)).filter((e) => obj(e) && e.tipo === "abre_etapa" && obj(e.etapa)).map((e) => e.etapa);
  /* onde a quest põe cada pessoa quando a etapa `e` está aberta: o papel, as etapas da lista até ela, a estrutura */
  const ondeEm = (e) => {
    const out = {};
    for (const k of Object.keys(decl)) if (pessoa(k) && lugar(decl[k][C])) out[k] = decl[k][C];
    const lista = arr(F.etapas);
    const ate = lista.includes(e) ? lista.slice(0, lista.indexOf(e) + 1) : [...lista, e];
    for (const x of ate) for (const [k, l] of Object.entries(obj(x[C]) || {})) if (pessoa(k) && lugar(l)) out[k] = l;
    Object.assign(out, osLugaresDaEstrutura(e.conclui, decl));
    return out;
  };
  for (const e of [...arr(F.etapas), ...abertas]) {
    const as = atomos(e.conclui);
    const depende = new Set(as.filter((a) => CONDICOES[a[0]] && CONDICOES[a[0]].diante).map(papelDe).filter((k) => k && pessoa(k)));
    const aoLado = new Set(as.filter((a) => a[0] === A_GENTE_NO_LUGAR.aoLado).map(papelDe).filter(Boolean));
    const onde = ondeEm(e);
    for (const f of String(e.texto || "").split(/(?<=[.!?;])\s+/)) {
      const cit = [...f.matchAll(/\{([a-z0-9_]+)/g)].map((m) => m[1]);
      const ls = cit.filter(lugar), ps = [...new Set(cit.filter((k) => depende.has(k)))];
      if (!ls.length || !ps.length) continue;
      frases++;
      for (const p of ps) {
        medidas++;
        if (aoLado.has(p) || (onde[p] && ls.includes(onde[p]))) continue;
        falhas.push(`${F.id} · ${e.id}: {${p}} citado com {${ls.join("}, {")}} e posto ${onde[p] ? "em {" + onde[p] + "}" : "em lado nenhum"} — «${f}»`);
      }
    }
  }
}
console.log(`a gente no lugar: ${BIBLIOTECA_DE_QUESTS.length} quests, ${frases} frases com a pessoa de que a etapa depende e um lugar, ${medidas} medidas`);
for (const f of falhas) console.log("  XX  " + f);
if (falhas.length) { console.log(`${falhas.length} etapa(s) mandam o herói ter com alguém onde a quest não o põe`); process.exit(1); }
console.log("a gente no lugar: 0 falhas");
