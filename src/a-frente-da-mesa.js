/* ============================================================
   A FRENTE DA MESA (SA-B, 22/12/2026) — a lente e a porta única do convidado

   Na sala a dois o mundo é um só, e quem o guarda é quem abriu a mesa: o
   save dele tem o herói dele à frente (`personagem`) e o herói de quem
   entrou no grupo, com a marca `deJogador` e o `dono` (o id do aparelho
   do outro). Até aqui o convidado vestia esse save como veio — e via à
   frente a ficha, a bolsa e a vida de OUTRA pessoa, com o próprio herói
   perdido no grupo como se fosse um companheiro do sistema.

   ---------------- A LENTE ----------------
   aFrenteDaMesa(save, meuId, quemAbriu?) → o mesmo mundo, com o MEU herói
   à frente. Troca só duas coisas:
     · a FICHA: o membro `deJogador && dono === meuId` sobe a `personagem`,
       e quem estava à frente desce ao grupo, no mesmo lugar, com
       `deJogador` e `dono` (o id de quem abriu, se se sabe);
     · a POSSE: as moedas de quem sobe se materializam pela posse
       (quem-tem-o-que.js#posseDe), que é onde a moeda de quem anda no
       grupo vive — a ficha de grupo não é a fonte dela.
   Quests, dívidas, laços, o quadro, o registro de posse: ficam do grupo,
   intocados (o modelo, §5: a lente engana se trocar demais).

   É uma INVOLUÇÃO: aFrenteDaMesa(aFrenteDaMesa(x, eu), eu) devolve x, por
   deepEqual. Para isso a troca deixa duas marcas, e só duas — a
   `lente` na ficha da frente (de quem ela é, e o que de quem subiu a
   frente não tem lugar para guardar: a moeda e o grupo da ficha de grupo)
   e o `desceu` em quem desceu. A segunda volta lê as marcas e desfaz.

   É IDENTIDADE (devolve o mesmo objeto) sem `deJogador` no grupo, com o
   save nulo, e com o `meuId` de quem abriu a mesa: no solo e no
   anfitrião, nada muda, byte a byte. Não muta a entrada.

   ---------------- A PORTA ÚNICA ----------------
   aPortaDoConvidado(conteudo) → { tipo: "acao", texto } | { tipo:
   "recusa", linha }. No aparelho de quem entrou, nada roda um turno: o
   motor é quem abriu a mesa. O que chegaria ao Narrador por um botão
   (viajar, dormir, o dado, um item) passa por aqui: se é uma frase de
   quem joga — prosa curta, de uma linha, sem a etiqueta entre colchetes
   que todo envelope do sistema leva —, vira a ação dele no turno da sala;
   o resto vira uma linha na tela que diz por que ali não dá. A decisão é
   pela FORMA do conteúdo (envelope ou frase), nunca por palavra.

   PURO E DETERMINÍSTICO: sem relógio, sem sorte, sem React.
   ============================================================ */
import { posseDe } from "./quem-tem-o-que.js";
import { idDe } from "./quem-e-quem.js";

/* as duas marcas da lente — os nomes dos campos que ela escreve, e só eles */
export const A_FRENTE_DA_MESA = Object.freeze({
  marcaDaFrente: "lente",
  marcaDeQuemDesceu: "desceu",
});

/* a porta do convidado: o tamanho de uma frase de quem joga, a etiqueta
   que marca um envelope do sistema, a linha que a tela mostra na recusa, e o
   intervalo mínimo entre duas voltas ao mundo da mesa (um toque que dispara
   dois envios não repinta a cena duas vezes, nem diz a recusa duas vezes) */
export const A_PORTA_DO_CONVIDADO = Object.freeze({
  tetoDaFrase: 400,
  intervaloMs: 1500,
  etiqueta: /\[[^\]\n]{2,}\]/,
  comando: "/",
  recusa: "✋ Daqui isso não acontece sozinho: escreva no campo o que você faz, e vale na vez de vocês dois.",
  /* o que gasta IA (a voz, a conversa com o Mestre, a crônica) fica com quem abriu a mesa */
  semIA: "✋ Nesta mesa, o Mestre fala pela voz de quem a abriu: daqui, escreva no campo o que você faz.",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sem = (o, chaves) => { const r = { ...o }; for (const k of chaves) delete r[k]; return r; };

/* quem do grupo é meu: o primeiro membro com a marca e o meu id */
const oMeuNoGrupo = (grupo, meuId) => grupo.findIndex((g) => obj(g) && g.deJogador === true && g.dono === meuId);

export function aFrenteDaMesa(save, meuId, quemAbriu = null) {
  const S = obj(save);
  if (!S || meuId == null || meuId === "") return save;
  const P = obj(S.personagem);
  if (!P || !Array.isArray(P.grupo)) return save;
  const L = A_FRENTE_DA_MESA;
  const lente = obj(P[L.marcaDaFrente]);

  /* a SEGUNDA volta: a lente é minha — quem desceu sobe de novo, e eu volto ao grupo como era */
  if (lente && lente.dono === meuId) {
    const j = P.grupo.findIndex((g) => obj(g) && g[L.marcaDeQuemDesceu] === true);
    if (j < 0) return save;
    const desceu = P.grupo[j];
    const eu = {
      ...sem(P, [L.marcaDaFrente, "grupo", "moedas"]),
      ...(lente.temMoedas ? { moedas: lente.moedas } : {}),
      ...(lente.temGrupo ? { grupo: lente.grupo } : {}),
      deJogador: true, dono: meuId,
    };
    const frente = {
      ...sem(desceu, [L.marcaDeQuemDesceu, "deJogador", "dono"]),
      grupo: P.grupo.map((g, k) => (k === j ? eu : g)),
    };
    return { ...S, personagem: frente };
  }
  /* a frente já é de um jogador (outra lente, outro dono): não se mexe */
  /* e uma frente que já traz os campos que a troca escreve não se troca: a volta não saberia desfazer */
  if (lente || tem(P, "deJogador") || tem(P, "dono") || tem(P, L.marcaDeQuemDesceu)) return save;

  /* a PRIMEIRA volta: o meu herói sobe, quem abriu desce para o lugar dele */
  const i = oMeuNoGrupo(P.grupo, meuId);
  if (i < 0) return save;
  const meu = P.grupo[i];
  let moedas = 0;
  try { moedas = posseDe(idDe(meu, "grupo"), S.posses, P, { catalogo: S.pessoas }).moedas; } catch { moedas = 0; }
  const desce = {
    ...sem(P, ["grupo"]),
    deJogador: true, dono: quemAbriu == null ? "" : quemAbriu,
    [L.marcaDeQuemDesceu]: true,
  };
  const frente = {
    ...sem(meu, ["deJogador", "dono", "moedas", "grupo"]),
    moedas: Number.isFinite(moedas) ? Math.max(0, moedas) : 0,
    grupo: P.grupo.map((g, k) => (k === i ? desce : g)),
    [L.marcaDaFrente]: {
      dono: meuId,
      temMoedas: tem(meu, "moedas"), ...(tem(meu, "moedas") ? { moedas: meu.moedas } : {}),
      temGrupo: tem(meu, "grupo"), ...(tem(meu, "grupo") ? { grupo: meu.grupo } : {}),
    },
  };
  return { ...S, personagem: frente };
}

/* a porta única do convidado: a frase de quem joga vira a ação dele; o resto, a recusa dita */
export function aPortaDoConvidado(conteudo) {
  const C = A_PORTA_DO_CONVIDADO;
  const recusa = { tipo: "recusa", linha: C.recusa };
  if (typeof conteudo !== "string") return recusa;
  const t = conteudo.trim();
  if (!t || t.length > C.tetoDaFrase || /[\r\n]/.test(t)) return recusa;
  if (t.startsWith(C.comando) || C.etiqueta.test(t)) return recusa;
  return { tipo: "acao", texto: t };
}
