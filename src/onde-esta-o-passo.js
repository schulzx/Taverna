/* ============================================================
   ONDE ESTÁ O PASSO (08/12/2026, Pacote AJ do lote da 21.ª, a 29.ª sessão, AJ3)
   — src/onde-esta-o-passo.js

   Na Torre da 29.ª a espinha pôs as seis quests nos andares 1, 22, 38, 54, 75
   e 83. O quadro da mesa dizia «Ouvir Fenna · Falta: falar com Fenna», e não
   dizia que Fenna estava vinte andares acima: só a pergunta ao Mestre revelava.
   O sistema sabia (o papel da quest guarda a cidade de cada um) e não dizia.

   A CLASSE: o passo aberto que está em outra cidade. Quando toda a gente e
   todo lugar de que o passo depende (a-quest-manda.js#oPassoDaQuest: `quem` e
   `lugares`, cada um com a cidade que a quest lhe deu) estão longe da cidade
   onde o herói está, o quadro diz onde e a que distância, em qualquer forma de
   mundo:
     · na Torre (as cidades são andares, com a altura `z` no mapa): quantos
       andares acima ou abaixo;
     · fora dela: os dias da estrada que o mapa liga direto (`rotas`), e sem
       estrada direta só o nome da cidade — nunca uma distância inventada.
   Se uma parte do passo está aqui, o quadro não diz nada: há o que fazer aqui.

     ondeEstaOPasso(passo, { cidade, mapa }) → linha | ""

   É linha de tela (vai na linha do «Falta» do quadro), nunca bloco de prompt.
   Não muda onde as quests nascem: só lê.
   PURO E DETERMINÍSTICO; lixo dá ""; nunca lança.
   ============================================================ */

/* {N} quem ou o quê, {C} a cidade, {D} a distância (já com o separador) */
export const ONDE_ESTA_O_PASSO = Object.freeze({
  pessoa: "{N} está em {C}{D}",
  lugar: "{N} fica em {C}{D}",
  separa: ", ",
  andares: Object.freeze({ acima: "{K} andares acima", umAcima: "1 andar acima", abaixo: "{K} andares abaixo", umAbaixo: "1 andar abaixo" }),
  dias: Object.freeze({ um: "a 1 dia de estrada", varios: "a {K} dias de estrada", menos: "a menos de 1 dia de estrada" }),
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
const sem = (x) => limpo(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/^(o|a|os|as)\s+/, "");
const tpl = (s, v) => String(s).replace(/\{([A-Z])\}/g, (_, k) => (v[k] != null ? String(v[k]) : ""));
const mesma = (a, b) => !!sem(a) && sem(a) === sem(b);

function aDistancia(mapa, de, para) {
  const M = obj(mapa) || {};
  const cidades = arr(M.cidades).filter(obj);
  const cDe = cidades.find((c) => mesma(c.nome, de));
  const cPara = cidades.find((c) => mesma(c.nome, para));
  const A = ONDE_ESTA_O_PASSO.andares;
  if (cDe && cPara && Number.isFinite(Number(cDe.z)) && Number.isFinite(Number(cPara.z)) && cDe.z !== null && cPara.z !== null) {
    const k = Math.round(Number(cPara.z) - Number(cDe.z));
    if (k === 1) return A.umAcima;
    if (k > 1) return tpl(A.acima, { K: k });
    if (k === -1) return A.umAbaixo;
    if (k < -1) return tpl(A.abaixo, { K: -k });
  }
  const r = arr(M.rotas).filter(obj).find((x) => (mesma(x.de, de) && mesma(x.para, para)) || (mesma(x.de, para) && mesma(x.para, de)));
  const d = r ? Number(r.dias) : NaN;
  if (Number.isFinite(d) && d > 0) {
    const D = ONDE_ESTA_O_PASSO.dias;
    if (d < 1) return D.menos;
    const k = Math.round(d * 2) / 2;
    return k === 1 ? D.um : tpl(D.varios, { K: String(k).replace(".", ",") });
  }
  return "";
}

export function ondeEstaOPasso(passo, ctx) {
  try {
    const p = obj(passo);
    const c = obj(ctx) || {};
    const aqui = limpo(c.cidade);
    if (!p || !aqui) return "";
    const partes = [
      ...arr(p.quem).filter(obj).map((q) => ({ forma: "pessoa", nome: limpo(q.nome), cidade: limpo(q.cidade) })),
      ...arr(p.lugares).filter(obj).map((l) => ({ forma: "lugar", nome: limpo(l.nome), cidade: limpo(l.cidade) })),
    ].filter((x) => x.nome);
    if (!partes.length) return "";
    /* parte sem cidade sabida, ou aqui: há o que fazer aqui, e o quadro não aponta para longe */
    if (partes.some((x) => !x.cidade || mesma(x.cidade, aqui))) return "";
    const alvo = partes[0];
    const dist = aDistancia(c.mapa, aqui, alvo.cidade);
    const T = ONDE_ESTA_O_PASSO;
    return tpl(alvo.forma === "pessoa" ? T.pessoa : T.lugar, { N: alvo.nome, C: alvo.cidade, D: dist ? T.separa + dist : "" });
  } catch { return ""; }
}
