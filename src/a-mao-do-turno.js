/* ============================================================
   A MÃO DO TURNO (27/11/2026, Lote A da 18.ª sessão do Mestre vivo)

   A lei da casa: «tudo pelo sistema; o Narrador só recebe fatos e narra;
   nada entra por ele». Na 18.ª sessão o Narrador narrou o que o sistema não
   decidiu (T21, T22, T30: «saem apertando cinco moedas frias. Ninguém vê.»,
   sem dado e sem ficha), desfez o que o sistema aplicou (T19: «Freya lhe
   passa ◉ 3. A dívida está paga.» e a prosa «Vai embora devendo a Freya») e
   nunca fez a vítima agir (o confronto do T31 só existiu no estado; a
   denúncia caiu no T39 «do nada»; a falta do Kael não foi dita).

   A CLASSE, medida na bancada (a pauta que o Narrador de mentira recebeu):
   a verdade da posse existia, e PERDIA O LUGAR. O fato da troca é de ferro e
   chegava; mas o veto da mão fechada (secção `maoFechada`, prio 2,41) e o
   veto que acompanha o fato (`vetoDoFato`, dentro do NÃO PODE, prio 2,0 +
   0,05 por linha) cortavam assim que a pauta enchia — e enche em toda cena
   com gente: nas quatro pautas da sonda, cheias a ~1.400 de 1.400, a mão
   fechada não entrou em nenhuma. A reação da vítima ia em ACABOU DE (prio
   3) e cortava sempre; e a reação que ESPERA (o confronto, a cobrança do
   silêncio) só era dita no turno em que nascia. Três peças, uma causa: o
   que mudou de mão e o que está pendente sobre a posse não tinha registro
   próprio, e disputava o teto com a decoração.

   O ÓRGÃO: um registro único, recalculado em todo turno em que o Mestre vivo
   fala, do que mudou de mão DESDE A ÚLTIMA VEZ QUE O NARRADOR FOI CHAMADO e
   do que está pendente — a comparação de dois retratos da mão (a bolsa do
   herói e o livro de dívidas e reações do registro de posse). Dele saem,
   juntos e numa secção só da pauta (`mao`, «A MÃO», de ferro):
     · a MÃO: o fecho — «nada mais muda de mão» quando há fato, ou «nada
       mudou de mão» quando não há; nas duas formas, nem promessa de pagar
       depois (não há fiado: decisão da pessoa, 25/11);
     · as DÍVIDAS que abriram ou fecharam neste turno (pelo id do registro);
     · as REAÇÕES PENDENTES da vítima que está em cena (quem, o que exige e a
       paciência que resta), enquanto a reação estiver aberta.
   O fato da troca continua na secção `fato` (é dele a primeira linha); a
   bolsa que mudou sem fato vira fato aqui, como no mundo fechado de E1.

   Nenhum bloco estático: é o canal de um turno (PAUTA_DE_UM_TURNO), dentro
   do TETO_DA_PAUTA (o prompt não cresce; o que cede é a decoração). Nenhuma
   regra por palavra, verbo, nome ou frase: tudo sai da forma dos retratos.
   PURO E DETERMINÍSTICO; nada que entra é mutado; `null` e lixo dão o vazio.
   ============================================================ */
import { aBolsaQueMudou, O_VEREDITO_DA_TROCA } from "./o-veredito-da-troca.js";
import { QUEM_TEM_O_QUE, garantirPosses } from "./quem-tem-o-que.js";
import { A_REACAO_DA_VITIMA, garantirReacoes } from "./a-reacao-da-vitima.js";
import { faltaO } from "./plural.js";

/* ---------------- A TABELA ----------------
   `secao`: a secção da pauta de um turno (pauta.js, SECOES: «A MÃO», de
   ferro). `teto`: quantas linhas cabem (a mão, as reações, as dívidas) e o
   corte de cada uma — três linhas curtas são o pior caso, ~480 dos 1.400.
   `mao`: o fecho, na voz do herói (a pauta é escrita na primeira pessoa).
   `divida`: o que abriu e o que fechou. `reacao`: a reação que espera, com a
   paciência; `paciencia`: os degraus da paciência pelos turnos que restam
   (o Narrador lê o tempo na ficção, nunca «turnos»). `ignora`: os prefixos
   de dívida que outra linha já diz (a restituição do furto é do fato do
   furto e da reação; o preço do silêncio, da cobrança). */
export const A_MAO_DO_TURNO = Object.freeze({
  v: 1,
  secao: "mao",
  teto: Object.freeze({ linhas: 3, reacoes: 2, dividas: 1, chars: 190, nome: 40 }),
  mao: Object.freeze({
    feita: "além do FATO DESTE TURNO, nada muda de mão: a prosa não desfaz o que foi feito, não dá o que foi negado, e ninguém promete pagar depois",
    fechada: "neste turno nada mudou de mão: ninguém dá, recebe, toma, acha ou perde moeda ou coisa, e ninguém promete pagar depois",
    /* 04/12 (Pacote T, a 25.ª, V1): o FATO DESTE TURNO é uma recusa — a mão está tão fechada quanto sem fato, e a
       prosa não narra o contrário (ninguém conta, paga, embolsa, guarda nem leva) */
    recusada: "além do FATO DESTE TURNO, nada muda de mão: o fato é uma recusa, e a prosa não faz ninguém pagar, receber, embolsar, guardar ou levar moeda ou coisa",
  }),
  /* 04/12 (Pacote T, V1): o selo que as tabelas do veredito põem no fato que RECUSA (a-cena-do-ouvido.js, o-veredito-
     da-troca.js, uma-porta-so.js): todo fato do turno com um destes é recusa. «nada mais muda de mão» é o fecho do
     fato FEITO, e não é selo de recusa. */
  seloDaRecusa: Object.freeze(["nada mudou de mão", "nada saiu da minha bolsa", "nada entrou na minha mochila", "não houve troca"]),
  moeda: "◉ {N}",
  divida: Object.freeze({
    abriuDevo: "devo {Coisa} a {Nome} desde agora",
    abriuMeDeve: "{Nome} me deve {Coisa} desde agora",
    fechou: "a dívida entre mim e {Nome} está quitada",
    /* pacote N: {Falta} é o verbo que concorda com o que falta (plural.js#faltaO) */
    resta: "entre mim e {Nome} ainda {Falta}",
  }),
  reacao: Object.freeze({
    confrontar: "{Nome} viu que lhe tomei {Coisa} e me cobra de volta, cara a cara; {Paciencia}, e se eu não devolver vai à guarda",
    cobrar: "{Nome} viu que lhe tomei {Coisa} e quer {Preco} para guardar segredo; {Paciencia}, e se eu não pagar conta o que viu",
  }),
  paciencia: Object.freeze([
    Object.freeze({ ate: 0, o: "a paciência acabou: é agora" }),
    Object.freeze({ ate: 2, o: "a paciência está curta" }),
    Object.freeze({ ate: Infinity, o: "ainda espera, mas não muito" }),
  ]),
  ignora: Object.freeze([QUEM_TEM_O_QUE.tomada.divida, A_REACAO_DA_VITIMA.divida.prefixo]),
});

const M = A_MAO_DO_TURNO;
const Q = QUEM_TEM_O_QUE;
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const obj = (x) => (x != null && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const inteiro = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : 0; };
const tpl = (s, m) => str(s).replace(/\{(\w+)\}/g, (_, k) => str(m[k]));
const semAposto = (n) => str(n).split(",")[0].trim().slice(0, M.teto.nome);
const nomeDoId = (id) => str(id).split("|").pop().split("~")[0];
const corta = (l) => (l.length > M.teto.chars ? l.slice(0, M.teto.chars - 1).replace(/[\s,;:]+\S*$/, "") + "…" : l);
const aCoisa = (o) => { const x = obj(o) || {}; return x.tipo === "moedas" ? tpl(M.moeda, { N: inteiro(x.quantos) }) : inteiro(x.quantos) > 1 ? `${inteiro(x.quantos)} ${str(x.nome)}` : str(x.nome); };

/* ============================================================
   oRetratoDaMao(bolsa, posses) → { moedas, itens, usos, dividas, reacoes, tomadas } | null
   `bolsa`: a de aBolsaAgora (o-conferente-da-prosa.js); `posses`: o registro
   de posse (quem-tem-o-que.js). Guarda só o que a comparação lê: as dívidas
   abertas do herói (id, quem, a coisa, quanto) e as reações com o estado.
   ============================================================ */
export function oRetratoDaMao(bolsa, posses) {
  try {
    const b = obj(bolsa);
    const P = garantirPosses(posses);
    if (!b && !P) return null;
    const H = Q.lados.heroi;
    const dividas = (P ? P.dividas : [])
      .filter((d) => d.estado === Q.estados.aberta && (d.de === H || d.para === H))
      .map((d) => Object.freeze({ id: d.id, de: d.de, para: d.para, oQue: Object.freeze({ tipo: d.oQue.tipo, nome: d.oQue.nome }), quanto: inteiro(d.quanto) }));
    const R = garantirReacoes(P && P.reacoes);
    const tomadas = (P && Array.isArray(P.tomadas) ? P.tomadas : []).map((t) => Object.freeze({ id: t.id, oQue: Object.freeze({ ...(obj(t.oQue) || {}) }) }));
    return Object.freeze({
      moedas: b ? b.moedas : null, itens: b ? Object.freeze([...arr(b.itens)]) : Object.freeze([]), usos: b ? Object.freeze({ ...(obj(b.usos) || {}) }) : Object.freeze({}),
      dividas: Object.freeze(dividas), reacoes: Object.freeze({ ...((R && R.porChave) || {}) }), tomadas: Object.freeze(tomadas),
    });
  } catch { return null; }
}

/* a paciência que resta, pelos turnos (a tabela) */
export function aPaciencia(restam) {
  const n = inteiro(restam);
  return (M.paciencia.find((p) => n <= p.ate) || M.paciencia[M.paciencia.length - 1]).o;
}

/* as dívidas que abriram, fecharam ou abateram entre os dois retratos (o id do registro manda) */
function asDividasQueMudaram(antes, agora, nome, comFato) {
  const H = Q.lados.heroi;
  const fora = (d) => M.ignora.some((p) => str(d.id).startsWith(p));
  const A = arr(antes && antes.dividas).filter((d) => !fora(d)), D = arr(agora && agora.dividas).filter((d) => !fora(d));
  const out = [];
  for (const d of D) {
    const era = A.find((x) => x.id === d.id);
    const outro = d.de === H ? d.para : d.de;
    const m = { Nome: nome(outro), Coisa: aCoisa({ ...d.oQue, quantos: d.quanto }) };
    if (!era) out.push(tpl(d.de === H ? M.divida.abriuDevo : M.divida.abriuMeDeve, m));
    else if (era.quanto > d.quanto && !comFato) out.push(tpl(M.divida.resta, { ...m, Falta: faltaO(m.Coisa) }));
  }
  if (!comFato) for (const a of A) if (!D.some((x) => x.id === a.id)) out.push(tpl(M.divida.fechou, { Nome: nome(a.de === H ? a.para : a.de) }));
  return out;
}

/* as reações que esperam (o confronto, a cobrança do silêncio), com a vítima em cena; a que nasceu neste
   turno já foi dita pelo evento (asLinhasDaReacao), com a mesma secção */
function asReacoesQueEsperam(agora, turno, presentes, nome) {
  const out = [];
  const R = obj(agora && agora.reacoes) || {};
  const tomada = (k) => arr(agora && agora.tomadas).find((t) => t.id === k) || null;
  for (const k of Object.keys(R)) {
    const r = R[k];
    if (r.estado !== "pendente" || !M.reacao[r.tipo] || !presentes.has(r.id) || r.turno === turno) continue;
    const t = tomada(k);
    out.push(tpl(M.reacao[r.tipo], { Nome: semAposto(r.nome) || nome(r.id), Coisa: t ? aCoisa(t.oQue) : "", Preco: tpl(M.moeda, { N: inteiro(r.preco) }), Paciencia: aPaciencia(inteiro(r.ate) - turno) }));
  }
  return out.slice(0, M.teto.reacoes);
}

/* o fato do turno que só recusa: toda linha não vazia leva o selo da recusa da tabela */
function ehRecusa(fato) {
  const ls = arr(fato).map(str).filter((l) => l.trim());
  return ls.length > 0 && ls.every((l) => M.seloDaRecusa.some((s) => l.includes(s)));
}

/* ============================================================
   aMaoFechou(mf) → boolean
   (04/12, Pacote T) A mão do turno está fechada — sem fato, ou com o fato que
   só recusa: é quando a resposta passa pelo conferente da mão fechada (o App
   guarda o retrato da bolsa para ver se ela mexeu depois).
   ============================================================ */
export function aMaoFechou(mf) {
  try { const m = obj(mf) && arr(mf[M.secao]); return !!m && (m[0] === M.mao.fechada || m[0] === M.mao.recusada); } catch { return false; }
}

/* ============================================================
   aMaoDoTurno(ctx) → null | { fato?: [linha], mao: [linhas] }
   ctx: {
     um       — o canal de um turno como está agora (PAUTA_DE_UM_TURNO): o
                fato da troca, se a houve, já está nele;
     antes    — oRetratoDaMao da última vez que o Narrador foi chamado (null
                no primeiro turno: só a mão e as reações);
     agora    — oRetratoDaMao de agora;
     turno    — o turno de registro de agora (o prazo das reações conta nele);
     presentes— os ids de quem está em cena (a presença);
     nomes    — { id: nome } }
   O que sai vai a juntarNaPautaDeUmTurno, como os outros órgãos.
   ============================================================ */
export function aMaoDoTurno(ctx) {
  try {
    const c = obj(ctx) || {};
    const um = obj(c.um) || {};
    const antes = obj(c.antes), agora = obj(c.agora);
    if (!agora) return null;
    const turno = inteiro(c.turno);
    const presentes = new Set(arr(c.presentes).map(str).filter(Boolean));
    const nomes = obj(c.nomes) || {};
    const nome = (id) => semAposto(nomes[id]) || nomeDoId(id);
    const temFato = arr(um.fato).some((l) => str(l).trim());
    /* a bolsa que o sistema mudou sem fato de troca (o preço de uma carta, o espólio, a quest) vira o fato */
    const bolsa = !temFato && antes ? aBolsaQueMudou(antes, agora) : null;
    const fato = bolsa ? [`${tpl(O_VEREDITO_DA_TROCA.mundoFechado.fatoDaBolsa, { Partes: bolsa.partes.join("; ") })} ${O_VEREDITO_DA_TROCA.fatoFecho}`] : [];
    const dividas = antes ? asDividasQueMudaram(antes, agora, nome, temFato).slice(0, M.teto.dividas) : [];
    const reacoes = asReacoesQueEsperam(agora, turno, presentes, nome);
    const mudou = temFato || fato.length > 0 || dividas.length > 0;
    /* o fato que só recusa (todas as linhas com o selo), sem bolsa nem dívida que mudasse: a mão está fechada */
    const recusou = temFato && !fato.length && !dividas.length && ehRecusa(um.fato) && !(antes && aBolsaQueMudou(antes, agora));
    const mao = [recusou ? M.mao.recusada : mudou ? M.mao.feita : M.mao.fechada, ...reacoes, ...dividas].slice(0, M.teto.linhas).map(corta);
    return Object.freeze({ ...(fato.length ? { fato: Object.freeze(fato) } : {}), [M.secao]: Object.freeze(mao) });
  } catch { return null; }
}
