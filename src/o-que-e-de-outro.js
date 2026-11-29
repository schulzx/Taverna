/* ============================================================
   O QUE É DE OUTRO (27/11/2026) — um caminho só para tomar o que é de outro.

   A décima oitava sessão jogada contou 12 tentativas de furto: 7 rolaram
   dado, e só 2 entraram na ficha, as duas de moeda. Cada uma morreu num elo
   diferente, e os elos tinham a mesma doença: decidir pelo TEXTO o que só a
   POSSE sabe.

     1. O dado da troca dependia de um segundo leitor. A porta única (o
        ouvido) decidia «furto, vai ao dado», e o dado só aparecia se o
        catálogo de frases (desafios.js) também casasse a frase com a lista
        de palavras dele — «furto a bolsa» casava, «furto as moedas» e
        «furto cinco moedas» não. Sem o catálogo, o furto saía «fora»: sem
        dado, sem linha, e a prosa narrava o furto feito (T21, T22, T30).
        Aqui: o desafio de cada intenção que a porta manda ao dado sai de
        UMA tabela (desafioDaIntencao); a porta decidiu, o dado existe.
     2. A vítima era achada pelo NOME dito. «Furto o mapa da Roda» chegava
        ao furto como «a roda», que não é o nome de banca nenhuma nem de
        pessoa nenhuma, e a posse dela vinha vazia: «a mão volta vazia»
        depois de um 16 (T23). Aqui: a vítima é QUEM TEM A COISA, entre os
        que estão (gente e bancas, por id) — a coisa da banca é da banca.
     3. O tomar («arranco a balança da mão do Cornelius») era julgado por
        uma lista de coisas «que se seguram na mão», e a Balança de bolso,
        que o Cornelius tem, não estava nela: «Não há balança na mão de
        Cornelius». Aqui: o que a posse da vítima tem, ela segura.

   Vale igual para moeda e objeto, barato e caro, pessoa e banca. PURO E
   DETERMINÍSTICO: nada se muta; o lixo e o null dão o vazio, nunca exceção.
   ============================================================ */
import { O_VEREDITO_DA_TROCA } from "./o-veredito-da-troca.js";

export const O_QUE_E_DE_OUTRO = Object.freeze({
  /* o desafio que rola cada intenção que a porta única manda ao dado (os ids de desafios.js):
     a mão leve, a força contra quem segura, a lábia de quem pede ou compra o favor */
  desafioDaIntencao: Object.freeze({ furto: "bater_carteira", tomar: "forcar", suborno: "convencer", deGraca: "convencer" }),
  /* os artigos que não fazem parte do nome («a roda» é «A Roda Silenciosa») */
  artigos: Object.freeze(["o", "a", "os", "as", "um", "uma"]),
});

const T = O_QUE_E_DE_OUTRO;
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const obj = (x) => (x != null && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const nomeDe = (r) => (typeof r === "string" ? r : (obj(r) && str(r.nome)) || "");
const semAposto = (n) => str(n).split(",")[0].trim();
const semArtigo = (n) => { const ps = sem(semAposto(n)).split(" ").filter(Boolean); if (ps.length > 1 && T.artigos.includes(ps[0])) ps.shift(); return ps.join(" "); };
/* dois nomes são o mesmo: iguais sem artigo, ou um é o começo do outro, palavra inteira */
const mesmoNome = (a, b) => { const x = semArtigo(a), y = semArtigo(b); return !!x && !!y && (x === y || y.startsWith(x + " ") || x.startsWith(y + " ")); };
/* a coisa dita casa com a coisa que alguém tem (o plural simples também) */
const casaACoisa = (dito, nome) => { const x = semArtigo(dito), y = semArtigo(nome); return !!x && !!y && (x === y || x.replace(/s$/, "") === y.replace(/s$/, "") || y.startsWith(x + " ") || y.startsWith(x.replace(/s$/, "") + " ") || x.startsWith(y + " ")); };

/* ============================================================
   oDesafioDaTrocaAoDado(intencao) → o id do desafio | ""
   intencao: o tipo («furto») ou a intenção ({ tipo }).
   ============================================================ */
export function oDesafioDaTrocaAoDado(intencao) {
  try {
    const tipo = typeof intencao === "string" ? intencao : str(obj(intencao) && intencao.tipo);
    return Object.prototype.hasOwnProperty.call(T.desafioDaIntencao, tipo) ? T.desafioDaIntencao[tipo] : "";
  } catch { return ""; }
}

/* ============================================================
   aCoisaNaPosse(coisa, posse) → o item que a posse tem com esse nome | null
   posse: a de posseDe ({ itens, emUso }). A coisa que é dinheiro (a bolsa,
   as moedas) não é item: null.
   ============================================================ */
export function aCoisaNaPosse(coisa, posse) {
  try {
    const c = str(coisa).trim();
    if (!c) return null;
    const p = obj(posse) || {};
    /* a posse primeiro: o que a vítima TEM com esse nome é a coisa, ainda que o nome fale de bolso
       («Balança de bolso»); só sem ela a coisa dita pode ser o dinheiro */
    return [...arr(p.itens), ...arr(p.emUso)].find((x) => nomeDe(x) && casaACoisa(c, nomeDe(x))) || null;
  } catch { return null; }
}
/* a coisa é o dinheiro quando a CABEÇA do nome é bolsa/moeda (a tabela do veredito da troca): «a bolsa
   de moedas» é dinheiro; «a balança de bolso» não — o bolso ali é o complemento, e não a coisa */
export function ehODinheiro(coisa) {
  try { const cab = semArtigo(coisa).split(" ")[0] || ""; return !!cab && O_VEREDITO_DA_TROCA.dinheiroDoBolso.test(cab); } catch { return false; }
}
const ehDinheiro = ehODinheiro;

/* ============================================================
   quemTemACoisa({ coisa, dito, candidatos }) →
     { id, nome, achada, pelaPosse } | null
   coisa: o que a frase disse que se toma («o mapa», «a balança», «moedas», "").
   dito: { id?, nomes: [nome, …] } — de quem a frase (ou o dado) disse que é.
   candidatos: [{ id, nome, posse }] — quem está (gente e bancas, cada um com a
     posse de agora).
   A régua: a coisa que é dinheiro (ou nada dito) é de quem foi dito. A coisa
   nomeada é de quem a TEM: o dito, se ele a tem; senão o único que a tem;
   senão o dito (e `achada` vem null: a mão volta sem ela). Sem dito e sem
   ninguém que a tenha: null.
   ============================================================ */
export function quemTemACoisa(o) {
  try {
    const c = obj(o) || {};
    const d = obj(c.dito) || {};
    const cands = arr(c.candidatos).filter((x) => obj(x) && str(x.id).trim());
    const nomes = arr(d.nomes).map(str).filter((n) => n.trim());
    const idDito = str(d.id).trim();
    const oDito = cands.find((x) => idDito && x.id === idDito) || cands.find((x) => nomes.some((n) => mesmoNome(n, x.nome))) || null;
    const coisa = str(c.coisa).trim();
    const sai = (x, achada, pelaPosse) => Object.freeze({ id: x.id, nome: semAposto(x.nome), achada: achada || null, pelaPosse: !!pelaPosse });
    if (!coisa || ehDinheiro(coisa)) return oDito ? sai(oDito, null, false) : null;
    const temNa = cands.map((x) => ({ x, achada: aCoisaNaPosse(coisa, x.posse) })).filter((y) => y.achada);
    const doDito = oDito ? temNa.find((y) => y.x.id === oDito.id) : null;
    if (doDito) return sai(doDito.x, doDito.achada, true);
    if (temNa.length === 1) return sai(temNa[0].x, temNa[0].achada, true);
    if (oDito) return sai(oDito, null, false);
    if (!idDito) return null;
    return Object.freeze({ id: idDito, nome: semAposto(nomes[0] || ""), achada: null, pelaPosse: false });
  } catch { return null; }
}
