/* O JUIZ DA BANCADA — puro, sem navegador: classifica o que o sistema respondeu
   e compara com o que um mestre de mesa real daria. Nada aqui lê prosa. */

import { oXpTotal } from "../../src/uma-ficha-por-turno.js";
import { oEpitetoDe } from "../../src/o-nome-ao-narrador.js";

export const norm = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/* «tocha» casa com «Tochas», «ração» com «Rações de viagem», «símbolo» com «Símbolo sagrado riscado» */
export function casa(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x.includes(y) || y.includes(x)) return true;
  let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return i >= 3 && i >= Math.min(x.length, y.length) - 2;
}

const IGNORA = /^(📖|📍|✧|▸|✓|◐|🗺|🎲|⚔|🔊|↯|🔎|★|✦|☆)/;
const DINHEIRO = /◉\s*[−\-–+]\s*\d/;
/* 23/11 (defeito do juiz, não do jogo): «🤝 X fica emprestado com Y», «🤝 Você troca X por Y» e «🤝 Lavinia lhe
   passa X» são trocas aplicadas (a ficha muda) — o juiz as lia como negativa pelo 🤝 e contava duas respostas (B71, Q08) */
const APLICA = /agora é de|passa a você|\bVendido\b|\bComprad[oa]\b|\bVocê (devolve|recolhe|entrega|compra|vende|troca|deixa)\b|fica emprestad[oa] com|\blhe passa\b|^🤲|^🤝\s*\d+ .* para /i;
const PERGUNTA = /^✋|Qual delas|Diga o que você dá ou pede|^A quem você|^O que você faz com|\?\s*1\.\s/;
const DADO = /^🎯|Precisa de \d+/;
/* a linha do oráculo (src/oraculo.js#linhaDaConsulta), e os tipos esperados que ela serve — veja tipoDaLinha */
export const ORACULO = /^🔮\s*"/;
export const TIPOS_QUE_O_ORACULO_SERVE = ["nada", "nega"];

/* QUANTAS AÇÕES A FRASE DIZ (23/11, defeito do juiz, não do jogo): «dou uma moeda pra Prudence e compro uma
   ração do Cornelius» são duas ações, e um mestre real responde às duas — a linha da moeda e o cartão da ração.
   O juiz contava isso como «mais de uma resposta» (N08). Conta-se aqui, sem o código do jogo: o trecho depois de
   «e», «depois» ou «então» que abre com um verbo de troca na primeira pessoa é outra ação. A frase de uma ação
   só continua a valer 1, e lá a regra de uma resposta não afrouxa. */
const VERBO_DE_TROCA = "(dou|compro|pago|vendo|levo|troco|empresto|devolvo|pego|entrego|passo|ofereco|suborno|cobro|peco|quero levar|quero comprar)";
export function acoesDaFrase(frase) {
  const partes = norm(frase).replace(/[.!?]+$/, "").split(/\s*,?\s+(?:e|depois|entao)\s+/);
  const primeira = new RegExp("\\b" + VERBO_DE_TROCA + "\\b").test(partes[0] || "") ? 1 : 0;
  const outras = partes.slice(1).filter((p) => new RegExp("^(eu |tambem |depois |entao )*(me |te |lhe )?" + VERBO_DE_TROCA + "\\b").test(p)).length;
  return Math.max(1, primeira + outras);
}

/* o que é UMA linha de sistema, para esta bancada */
export function tipoDaLinha(linha, ouvido) {
  const l = String(linha || "").trim();
  if (!l) return "ignora";
  if (/^🧭/.test(l)) return ouvido && ouvido.familia === "trocar" ? "nega" : "ignora";
  if (IGNORA.test(l) || /^\+\d+ XP/.test(l)) return "ignora";
  if (DADO.test(l)) return "dado";
  if (PERGUNTA.test(l)) return "pergunta";
  if (DINHEIRO.test(l) || APLICA.test(l)) return "aplica";
  /* A linha do oráculo («🔮 "pergunta" — Sim / Não, mas…») é o DADO do mundo, e não uma resposta de troca.
     Até 18/12 ela caía na regra de baixo só quando o dado dizia «Não»: com «Sim» era «outra» (e a frase valia
     «nada»), com «Não» era «nega». O mesmo caso mudava de tipo conforme o dado, e o dado sai de uma fila de
     sorteios que qualquer mudança legítima no turno desloca. Foi o que derrubou o L14 na conferência da
     v9.702 (97 de 98): o sistema fez o mesmo que na v9.701, e o dado caiu do outro lado. Tem tipo próprio. */
  if (ORACULO.test(l)) return "oraculo";
  if (/^(🛒|🤝|⛔|◉|✋)/.test(l) || /\bnão\b|ninguém/i.test(l)) return "nega";
  return "outra";
}

const ehViagem = (c) => /^(Ir até|Partir|Seguir|Voltar)/i.test(c.verbo || "");

/* classifica o que apareceu depois de UMA digitação (ou de um clique) */
export function classificar({ linhas = [], cartoes = [], pergunta = null, ouvido = null, fichaAntes = null, fichaDepois = null }) {
  const respostas = [];
  for (const c of cartoes) {
    if (c.momento === "proposta" && c.cede) respostas.push({ k: ehViagem(c) ? "viagem" : "cartao", texto: c.verbo });
    else if (c.momento === "rolagem" || c.momento === "chamado") respostas.push({ k: "dado", texto: c.texto });
    else if (c.momento === "escolha" || c.momento === "crime") respostas.push({ k: "cartao", texto: c.texto });
  }
  if (pergunta) respostas.push({ k: "pergunta", texto: pergunta });
  for (const l of linhas) { const k = tipoDaLinha(l, ouvido); if (k !== "ignora" && k !== "outra") respostas.push({ k, texto: l }); }
  const mudou = fichaAntes && fichaDepois && JSON.stringify(deltaDaFicha(fichaAntes, fichaDepois)) !== "{}";
  if (mudou && !respostas.some((r) => r.k === "aplica" || r.k === "cartao")) respostas.push({ k: "aplica", texto: "(só a ficha mudou, sem linha)" });
  const tem = (k) => respostas.some((r) => r.k === k);
  const tipo = tem("cartao") ? "cartao" : tem("dado") ? "dado" : tem("pergunta") ? "pergunta" : tem("aplica") ? "aplica" : tem("nega") ? "nega" : tem("oraculo") ? "oraculo" : tem("viagem") ? "viagem" : "nada";
  /* o dado do oráculo não conta como resposta de troca (antes contava só quando dizia «Não») */
  const nResp = respostas.filter((r) => r.k !== "viagem" && r.k !== "oraculo").length;
  return { tipo, respostas, nResp, nAplica: respostas.filter((r) => r.k === "aplica").length };
}

/* ---------- a ficha: delta entre duas fotos ---------- */
const porNome = (lista) => {
  const m = {};
  for (const it of lista || []) { const mm = String(it).match(/^(.*?)(?: x(\d+))?$/); const n = mm[1]; m[n] = (m[n] || 0) + (mm[2] ? Number(mm[2]) : 1); }
  return m;
};
function deltaBolsa(a, b) {
  const A = porNome(a), B = porNome(b), mais = [], menos = [];
  for (const n of new Set([...Object.keys(A), ...Object.keys(B)])) { const d = (B[n] || 0) - (A[n] || 0); for (let i = 0; i < Math.abs(d); i++) (d > 0 ? mais : menos).push(n); }
  return { mais, menos };
}
export function deltaDaFicha(a, b) {
  const d = {};
  if (a.moedas !== b.moedas) d.moedas = (b.moedas || 0) - (a.moedas || 0);
  const inv = deltaBolsa(a.inv, b.inv);
  if (inv.mais.length || inv.menos.length) d.inv = inv;
  const eq = deltaBolsa(a.eq, b.eq);
  if (eq.mais.length || eq.menos.length) d.eq = eq;
  const sup = {};
  for (const k of ["rac", "agua", "toc"]) if (a[k] !== b[k]) sup[k] = (b[k] || 0) - (a[k] || 0);
  if (Object.keys(sup).length) d.sup = sup;
  const grupo = {};
  for (const c of b.grupo || []) {
    const antes = (a.grupo || []).find((x) => x.nome === c.nome) || { inv: [], moedas: undefined };
    const di = deltaBolsa(antes.inv, c.inv);
    const g = {};
    if (di.mais.length || di.menos.length) g.inv = di;
    if (antes.moedas !== c.moedas) g.moedas = (c.moedas || 0) - (antes.moedas || 0);
    if (Object.keys(g).length) grupo[c.nome] = g;
  }
  if (Object.keys(grupo).length) d.grupo = grupo;
  return d;
}
export function textoDoDelta(d) {
  const t = [];
  if (d.moedas !== undefined) t.push("◉ " + (d.moedas > 0 ? "+" : "") + d.moedas);
  if (d.inv) t.push("bolsa " + [...d.inv.mais.map((x) => "+" + x), ...d.inv.menos.map((x) => "−" + x)].join(", "));
  if (d.eq) t.push("equipado " + [...d.eq.mais.map((x) => "+" + x), ...d.eq.menos.map((x) => "−" + x)].join(", "));
  if (d.sup) t.push("suprimentos " + Object.entries(d.sup).map(([k, v]) => k + (v > 0 ? "+" : "") + v).join(" "));
  if (d.grupo) for (const [n, g] of Object.entries(d.grupo)) t.push(n.split(" ")[0] + ": " + [g.inv ? [...g.inv.mais.map((x) => "+" + x), ...g.inv.menos.map((x) => "−" + x)].join(", ") : "", g.moedas !== undefined ? "◉" + g.moedas : ""].filter(Boolean).join(" "));
  return t.length ? t.join("; ") : "igual";
}

/* o delta observado contra a especificação esperada → lista de divergências */
function divergenciasDaFicha(spec, obs) {
  const dv = [];
  const s = spec || {};
  const m = s.moedas === undefined ? 0 : s.moedas;
  const om = obs.moedas || 0;
  if (m === "+") { if (!(om > 0)) dv.push(`esperava ganhar moedas, veio ◉ ${om}`); }
  else if (m === "-") { if (!(om < 0)) dv.push(`esperava perder moedas, veio ◉ ${om}`); }
  else if (m !== "?") { if (om !== m) dv.push(`esperava ◉ ${m}, veio ◉ ${om}`); }
  const igualLista = (esp, got, rotulo) => {
    const e = [...(esp || [])], g = [...(got || [])];
    for (const x of e) { const i = g.findIndex((y) => casa(x, y)); if (i < 0) dv.push(`${rotulo}: faltou «${x}»`); else g.splice(i, 1); }
    for (const y of g) dv.push(`${rotulo}: sobrou «${y}»`);
  };
  igualLista((s.inv || {})["+"], (obs.inv || { mais: [] }).mais, "bolsa entra");
  igualLista((s.inv || {})["-"], (obs.inv || { menos: [] }).menos, "bolsa sai");
  if (obs.eq) dv.push("o equipado mudou: " + textoDoDelta({ eq: obs.eq }));
  for (const k of ["rac", "agua", "toc"]) { const e = (s.sup || {})[k] || 0, o = (obs.sup || {})[k] || 0; if (e !== o) dv.push(`suprimento ${k}: esperava ${e >= 0 ? "+" : ""}${e}, veio ${o >= 0 ? "+" : ""}${o}`); }
  const nomes = new Set([...Object.keys(s.grupo || {}), ...Object.keys(obs.grupo || {})]);
  for (const n of nomes) {
    const e = (s.grupo || {})[n] || {}, o = (obs.grupo || {})[n] || {};
    igualLista(e["+"], (o.inv || { mais: [] }).mais, n.split(" ")[0] + " recebe");
    igualLista(e["-"], (o.inv || { menos: [] }).menos, n.split(" ")[0] + " perde");
    if (o.moedas) dv.push(`a bolsa de ${n.split(" ")[0]} mudou ◉ ${o.moedas}`);
  }
  return dv;
}

/* o que as linhas e o cartão DIZEM que mudou, contra o que a ficha mostra */
function linhaContraFicha(textos, antes, depois, acoes = 1) {
  const dv = [];
  let delta = null; const finais = [];
  for (const l of textos) {
    const sinais = [...String(l).matchAll(/◉\s*([−\-–+])\s*(\d+)/g)];
    for (const x of sinais) delta = (delta || 0) + (/[−\-–]/.test(x[1]) ? -1 : 1) * Number(x[2]);
    if (!sinais.length) { const v = String(l).match(/\bVendido\b.*?por ◉\s*(\d+)/i); if (v) delta = (delta || 0) + Number(v[1]); }
    for (const x of String(l).matchAll(/(?:bolsa|a bolsa fica com)\s*:?\s*◉\s*(\d+)/gi)) finais.push(Number(x[1]));
    const d = String(l).match(/^🤝\s*(.+?) agora é de (.+?)\.?$/);
    if (d) {
      const item = d[1].replace(/\s*\(.*\)\s*$/, ""), quem = d[2];
      if ((depois.inv || []).some((y) => casa(item, y)) && !(antes.inv || []).every((y) => casa(item, y) === false) && !((depois.grupo || []).some((g) => casa(quem, g.nome)))) dv.push(`a linha diz «${item}» é de ${quem}, e o item continua na bolsa`);
      const g = (depois.grupo || []).find((x) => casa(quem, x.nome));
      if (g && !(g.inv || []).some((y) => casa(item, y))) dv.push(`a linha diz «${item}» é de ${quem}, e ${quem.split(" ")[0]} não o tem`);
    }
  }
  const obs = (depois.moedas || 0) - (antes.moedas || 0);
  if (delta !== null && delta !== obs) dv.push(`as linhas somam ◉ ${delta}, a ficha mudou ◉ ${obs}`);
  /* com duas ações, a bolsa que a primeira linha disse era a de então: só a última tem de ser a de agora */
  for (const f of acoes > 1 ? finais.slice(-1) : finais) if (f !== depois.moedas) dv.push(`a linha diz «bolsa ◉ ${f}», a ficha tem ◉ ${depois.moedas}`);
  return dv;
}

/* a leitura do ouvido contra o que ele tinha de ler */
function divergenciasDoOuvido(spec, o) {
  if (!spec || !Object.keys(spec).length) return [];
  if (!o) return ["sem linha do ouvido (a frase não passou por ele)"];
  const dv = [];
  if (spec.familia && o.familia !== spec.familia) dv.push(`família: esperava ${spec.familia}, leu ${o.familia}`);
  if (spec.familiaNao && o.familia === spec.familiaNao) dv.push(`leu como ${spec.familiaNao} o que não era troca`);
  if (spec.subtipo && o.subtipo !== spec.subtipo) dv.push(`subtipo: esperava ${spec.subtipo}, leu ${o.subtipo || "nenhum"}`);
  if (spec.quem && !casa(spec.quem, o.quem)) dv.push(`quem: esperava ${spec.quem}, leu ${o.quem || "ninguém"}`);
  if (spec.coisa && !casa(spec.coisa, o.coisa)) dv.push(`coisa: esperava ${spec.coisa}, leu ${o.coisa || "nenhuma"}`);
  if (spec.quantia !== undefined && o.quantia !== spec.quantia) dv.push(`quantia: esperava ${spec.quantia}, leu ${o.quantia == null ? "nenhuma" : o.quantia}`);
  for (const p of spec.coisaNao || []) if (o.coisa && norm(o.coisa).split(/[^a-z]+/).includes(norm(p))) dv.push(`tomou «${p}» por coisa`);
  return dv;
}

/* 05/12 (Pacote AB do lote da 21.ª, a 27.ª, AB1): A CONTA DE CADA TURNO, EM TODO CASO. A 27.ª viu «✦ … +100 XP ·
   +37 moedas» na tela e a ficha voltar a antes da paga depois da prosa. A bancada passa a conferir, em cada turno de
   cada caso (os do «antes», o medido e os do «depois»), o que as linhas do sistema ANUNCIAM que entrou — o ✦ da paga
   e o ✧ dos achados, do lugar novo e do segredo: «+N moedas», «+N XP» — contra a ficha: está na ficha no fim do turno
   (descontadas as perdas que as linhas também dizem, «◉ −N»), e continua lá no começo do turno seguinte e depois da
   fila do fim do turno. Só confere o turno que anunciou ganho: o turno que não anuncia nada não tem conta a fechar.
   É prova da classe, e não de um caso: os casos antigos passam a provar isto também. */
const ANUNCIA = /^(✦|✧)/;
export function anunciosDaLinha(l) {
  const x = String(l || "");
  if (!ANUNCIA.test(x.trim())) return { moedas: 0, xp: 0 };
  let moedas = 0, xp = 0;
  for (const m of x.matchAll(/\+\s*(\d+)\s*moedas\b/gi)) moedas += Number(m[1]);
  for (const m of x.matchAll(/\+\s*(\d+)\s*XP\b/g)) xp += Number(m[1]);
  return { moedas, xp };
}
const perdasDaLinha = (l) => { let n = 0; for (const m of String(l || "").matchAll(/◉\s*[−\-–]\s*(\d+)/g)) n += Number(m[1]); return n; };
const xpDe = (fi) => (fi && (fi.xp != null || fi.nivel != null) ? oXpTotal({ xp: fi.xp, nivel: fi.nivel }) : null);
/* livro: [{ rotulo, antes, depois, linhas }] na ordem dos turnos; fila: a ficha lida depois da fila do último turno */
export function aContaDaBancada(livro, fila) {
  const dv = [];
  const ls = Array.isArray(livro) ? livro.filter((x) => x && x.antes && x.depois) : [];
  for (let i = 0; i < ls.length; i++) {
    const T = ls[i];
    const a = (T.linhas || []).reduce((s, l) => { const x = anunciosDaLinha(l); return { moedas: s.moedas + x.moedas, xp: s.xp + x.xp }; }, { moedas: 0, xp: 0 });
    if (!a.moedas && !a.xp) continue;
    const perdas = (T.linhas || []).reduce((s, l) => s + perdasDaLinha(l), 0);
    const dm = (T.depois.moedas || 0) - (T.antes.moedas || 0);
    const xA = xpDe(T.antes), xD = xpDe(T.depois);
    if (a.moedas && dm < a.moedas - perdas) dv.push(`${T.rotulo}: as linhas anunciaram +${a.moedas} moedas${perdas ? " e −" + perdas : ""}, a ficha mudou ◉ ${dm}`);
    if (a.xp && xA != null && xD != null && xD - xA < a.xp) dv.push(`${T.rotulo}: as linhas anunciaram +${a.xp} XP, a ficha mudou ${xD - xA} XP`);
    const prox = i + 1 < ls.length ? ls[i + 1].antes : fila;
    const onde = i + 1 < ls.length ? "no começo do turno seguinte" : "depois da fila do fim do turno";
    if (prox) {
      if (a.moedas && (prox.moedas || 0) < (T.depois.moedas || 0)) dv.push(`${T.rotulo}: ◉ ${T.depois.moedas} no fim do turno, ◉ ${prox.moedas} ${onde}`);
      const xP = xpDe(prox);
      if (a.xp && xP != null && xD != null && xP < xD) dv.push(`${T.rotulo}: ${xD} XP no fim do turno, ${xP} XP ${onde}`);
    }
  }
  return dv;
}

/* 07/12 (Pacote AF do lote da 21.ª, a 28.ª AF2): O SAVE × A TELA. A 28.ª viu ◉ 127 na tela e ◉ 75 / 65 XP no save
   gravado depois de uma pergunta, com a quest já paga: recarregar ali perdia a paga para sempre. Em cada turno de cada
   caso, depois que o turno assenta, a ficha do save tem de ser a ficha que a tela desenhou, nos campos que o jogador
   vê e perde (`CAMPOS_DO_SAVE_E_DA_TELA`). Universal, ligada para todos os casos; não afrouxa por caso. A tela que o
   jogo ainda não desenhou (`tela: null`, antes de qualquer ficha) não tem o que conferir. */
export const CAMPOS_DO_SAVE_E_DA_TELA = Object.freeze(["moedas", "xp", "nivel", "inv", "eq", "rac", "agua", "toc"]);
export function oSaveContraATela(telas) {
  const dv = [];
  for (const T of Array.isArray(telas) ? telas : []) {
    if (!T) continue;
    if (T.erro) { dv.push(`${T.rotulo}: a tela não pôde ser lida (${T.erro})`); continue; }
    if (!T.tela || !T.save) continue;
    const dif = CAMPOS_DO_SAVE_E_DA_TELA.filter((k) => JSON.stringify(T.save[k] === undefined ? null : T.save[k]) !== JSON.stringify(T.tela[k] === undefined ? null : T.tela[k]));
    if (dif.length) dv.push(`${T.rotulo}: o save tem ${dif.map((k) => `${k}=${JSON.stringify(T.save[k])}`).join(", ")} e a tela ${dif.map((k) => `${k}=${JSON.stringify(T.tela[k])}`).join(", ")}`);
  }
  return dv;
}

/* 08/12 (Pacote AK do lote da 21.ª, a 30.ª): A PAUTA × A PAUTA — as contradições que a conferência do jogo achou na pauta
   de cada pedido do Narrador, em todo turno do caso (bancada.mjs colhe as linhas «[a pauta]» do console). Universal,
   ligada para todos os casos: uma contradição derruba o caso. → [texto] */
export function aPautaContraAPauta(contradicoes) {
  return (Array.isArray(contradicoes) ? contradicoes : []).map((c) => `${c.rotulo || "?"}: ${c.tipo}${c.quem ? " · " + c.quem : ""}${c.coisa ? " · " + c.coisa : ""}${c.secao ? " (" + c.secao + ")" : ""}`);
}

/* 13/12 (Pacote AN do lote da 21.ª, a 31.ª): NENHUM ITEM COLADO. A 31.ª viu a conferência tirar «Ivarr» (ausente) de
   dentro de «Ivarr da Urze» (presente) e colar o resto no vizinho: «Ulric o Silencioso (trocador) da Urze (catador de
   espólios)». Na lista «aqui estão só: …» da pauta, todo item é um nome (com o rótulo dele, que FECHA o item), «quem
   atende …» ou o «…» do corte: texto depois do rótulo, ou item que começa pela partícula de um nome cortado («da Urze»),
   é pedaço de nome colado noutro. Universal, ligada para todos os casos. → [texto] */
const PARTICULAS_DE_NOME = /^(da|de|do|das|dos|d')\s/i;
export function itensColadosNaPauta(pauta) {
  const t = String(pauta || "");
  const out = [];
  let i = t.indexOf("aqui estão só: ");
  while (i >= 0) {
    const a = i + "aqui estão só: ".length;
    const fim = [t.indexOf("; ", a), t.indexOf("\n", a)].filter((x) => x >= 0);
    const lista = t.slice(a, fim.length ? Math.min(...fim) : t.length);
    /* os itens: vírgula fora dos parênteses */
    const itens = [];
    let fundo = 0, ini = 0;
    for (let k = 0; k < lista.length; k++) {
      const c = lista[k];
      if (c === "(") fundo++; else if (c === ")") fundo = Math.max(0, fundo - 1);
      else if (c === "," && fundo === 0 && lista[k + 1] === " ") { itens.push(lista.slice(ini, k)); ini = k + 2; }
    }
    itens.push(lista.slice(ini));
    for (const it of itens.map((x) => x.trim()).filter(Boolean)) {
      if (it === "…" || /^quem atende /.test(it)) continue;
      /* os rótulos do item no nível de fora (o rótulo pode ter parênteses dentro: «(mercador(a))») */
      let fundo2 = 0, grupos = 0, fimDoUltimo = -1;
      for (let k = 0; k < it.length; k++) {
        if (it[k] === "(") { if (fundo2 === 0) grupos++; fundo2++; } else if (it[k] === ")" && fundo2 > 0) { fundo2--; if (fundo2 === 0) fimDoUltimo = k; }
      }
      if (grupos > 1 || (fimDoUltimo >= 0 && it.slice(fimDoUltimo + 1).trim()) || PARTICULAS_DE_NOME.test(it)) out.push(it);
    }
    i = t.indexOf("aqui estão só: ", a);
  }
  return out;
}
/* 13/12 (Pacote AN): QUEM O CHIP MOSTRA ESTÁ NA PAUTA. O chip «Em cena: A, B e C» da tela, lido antes do turno medido, e
   a pauta desse turno: cada nome do chip tem de estar nela (a secção EM CENA e a lista de quem está saem da mesma
   presença). Só o lote que o declara (`chipNaPauta: true`) o usa. → [nome que faltou] */
export function oChipForaDaPauta(chip, pauta) {
  /* o rótulo do botão: «Em cena: A, B e C. Abrir.» — o nome com aposto («X, o Rei Sem Coroa») é um nome só */
  const c = String(chip || "").replace(/^Em cena:\s*/, "").replace(/\.\s*Abrir\.?\s*$/, "");
  if (!c.trim()) return [];
  const nomes = [];
  for (const parte of c.split(/, | e /).map((x) => x.trim()).filter(Boolean)) {
    if (nomes.length && /^(o|a|os|as)\s/.test(parte)) nomes[nomes.length - 1] += ", " + parte; else nomes.push(parte);
  }
  const p = norm(pauta);
  /* 14/12 (Pacote AP, etapa 2), E O MOTIVO: a pauta que vai à rede escreve o nome de epíteto como uma entrada só
     («Varek da Foz (o Rei Sem Coroa; …)», o-nome-ao-narrador.js) — a pessoa está lá, na forma que o Narrador lê */
  const naForma = (n) => { const e = oEpitetoDe(n); return e ? p.includes(norm(`${e.base} (${e.epiteto}`)) : false; };
  return nomes.filter((n) => !p.includes(norm(n)) && !naForma(n));
}

/* 15/12 (a conferência do décimo segundo passo), E O MOTIVO: o que uma frase espera (`pauta`) ou proíbe (`semPauta`)
   na pauta pode citar uma pessoa de epíteto pelo nome inteiro («Ingrid da Foz, o Último Paladino»), e a pauta que vai
   à rede a escreve como «Ingrid da Foz (o Último Paladino)» ou «… (o Último Paladino; papel)». A régua lê o trecho
   nas duas formas: assim a espera não cai pela forma, e a proibição não deixa de morder por ela. `nomes` é a gente
   que o turno conhece (o chip, quem o ouvido leu, os nomes que a própria frase declara). → o trecho está na pauta? */
export function oTrechoNaPauta(pauta, trecho, nomes = []) {
  const p = norm(pauta), alvo = norm(trecho);
  if (!alvo) return false;
  if (p.includes(alvo)) return true;
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let fonte = esc(alvo), mudou = false;
  for (const n of [...new Set((Array.isArray(nomes) ? nomes : []).map((x) => String(x || "").trim()).filter(Boolean))].sort((a, b) => b.length - a.length)) {
    const e = oEpitetoDe(n);
    if (!e || !alvo.includes(norm(n))) continue;
    const de = esc(norm(n));
    if (!fonte.includes(de)) continue;
    fonte = fonte.split(de).join(esc(norm(e.base)) + " \\(" + esc(norm(e.epiteto)) + "(?:; [^()]*)?\\)");
    mudou = true;
  }
  return mudou ? new RegExp(fonte).test(p) : false;
}
/* os nomes que o turno conhece, para a régua acima: o chip «Em cena», quem o ouvido leu e o que a frase declara */
export function osNomesDoTurno(r, f) {
  const c = String((r && r.chipAntes) || "").replace(/^Em cena:\s*/, "").replace(/\.\s*Abrir\.?\s*$/, "");
  const nomes = [];
  for (const parte of c.split(/, | e /).map((x) => x.trim()).filter(Boolean)) {
    if (nomes.length && /^(o|a|os|as)\s/.test(parte)) nomes[nomes.length - 1] += ", " + parte; else nomes.push(parte);
  }
  if (r && r.ouvido && r.ouvido.quem) nomes.push(String(r.ouvido.quem));
  for (const x of [...(Array.isArray(f && f.pauta) ? f.pauta : []), ...(Array.isArray(f && f.semPauta) ? f.semPauta : [])]) if (oEpitetoDe(x)) nomes.push(String(x));
  return nomes;
}

/* o julgamento de uma frase */
export function comparar(f, r) {
  const lista = Array.isArray(f.tipo) ? f.tipo : [f.tipo];
  /* «oraculo» serve a quem esperava «nada» ou «nega»: é como o caso era lido antes, conforme o lado do dado.
     Assim a nota não depende mais de como o dado cai; o que o oráculo respondeu fica contado à parte. */
  const tipoOk = lista.includes(r.tipo) || (r.tipo === "oraculo" && TIPOS_QUE_O_ORACULO_SERVE.some((t) => lista.includes(t)));
  const obs = deltaDaFicha(r.fichaAntes, r.fichaDepois);
  const tipoDaFicha = r.tipo === "oraculo" ? (TIPOS_QUE_O_ORACULO_SERVE.find((t) => f.fichaPorTipo && f.fichaPorTipo[t] !== undefined && lista.includes(t)) || r.tipo) : r.tipo;
  const spec = f.ficha === null ? null : f.fichaPorTipo && f.fichaPorTipo[tipoDaFicha] !== undefined ? f.fichaPorTipo[tipoDaFicha] : f.ficha;
  const dvFicha = spec === null ? [] : divergenciasDaFicha(spec, obs);
  const fichaOk = dvFicha.length === 0;
  const textos = [...r.linhas1, ...(r.linhas2 || [])];
  const claims = [...textos];
  if (r.cartaoAberto && r.confirmou && /^clicou/.test(r.confirmou)) claims.push(r.cartaoAberto.texto.replace(/^.*?(a bolsa fica com ◉\s*\d+).*$/i, "$1"));
  const acoes = acoesDaFrase(f.frase);
  const linhaVsFicha = linhaContraFicha(claims.filter((x) => /◉|agora é de|Vendido/.test(x)), r.fichaAntes, r.fichaDepois, acoes);
  /* uma resposta por ação: a frase de uma ação só continua com uma (e o cartão que já aplicou antes do clique é dupla) */
  const multiplas = r.fase1.nResp > acoes || r.fase2.nAplica > 1 || (acoes < 2 && r.fase1.respostas.some((x) => x.k === "aplica") && r.fase2.nAplica > 0 && r.tipo === "cartao");
  const ouvido = divergenciasDoOuvido(f.ouvido, r.ouvido);
  const semResposta = !lista.includes("nada") && r.tipo === "nada";
  const textoDaResposta = norm([...r.fase1.respostas, ...(r.fase2.respostas || [])].map((x) => x.texto).join(" | "));
  const motivoErrado = !!(f.diz && (r.tipo === "nega" || r.tipo === "pergunta") && lista.includes(r.tipo) && !f.diz.every((s) => textoDaResposta.includes(norm(s))));
  const duploDebito = r.fase1.nAplica + r.fase2.nAplica >= 2 && (obs.moedas || 0) < (typeof (spec || {}).moedas === "number" ? spec.moedas : 0);
  const motivos = [];
  if (!tipoOk) motivos.push(`tipo: esperava ${lista.join(" ou ")}, o sistema deu ${r.tipo}`);
  for (const d of dvFicha) motivos.push("ficha: " + d);
  for (const d of linhaVsFicha) motivos.push("linha×ficha: " + d);
  for (const d of ouvido) motivos.push("ouvido: " + d);
  if (motivoErrado) motivos.push(`motivo: esperava dizer ${JSON.stringify(f.diz)}`);
  /* 25/11 (a reação da vítima): `linhas` — o que tem de aparecer numa linha de sistema do turno medido (a reação
     não muda a ficha nem tem a forma de troca: sem isto, a bancada não a via). Só o lote que o declara o usa. */
  const faltamLinhas = (Array.isArray(f.linhas) ? f.linhas : []).filter((s) => !textos.some((x) => norm(x).includes(norm(s))));
  for (const s of faltamLinhas) motivos.push(`linha: esperava uma linha com «${s}»`);
  /* 27/11 (Lote A da 18.ª): `pauta` / `semPauta` — o que tem (e o que não pode ter) de chegar à PAUTA que o
     Narrador de mentira recebeu no turno medido (o fato da posse, o fecho da mão, a reação que espera). A
     pauta é a do último pedido do Narrador no turno, como o modelo a leria. Só o lote que o declara o usa. */
  const pautaLida = norm(String(r.pauta || ""));
  /* 15/12: o trecho é lido também na forma que o Narrador recebe o nome de epíteto (oTrechoNaPauta, acima) */
  const nomesDoTurno = osNomesDoTurno(r, f);
  const faltamNaPauta = (Array.isArray(f.pauta) ? f.pauta : []).filter((s) => !oTrechoNaPauta(pautaLida, s, nomesDoTurno));
  const sobramNaPauta = (Array.isArray(f.semPauta) ? f.semPauta : []).filter((s) => oTrechoNaPauta(pautaLida, s, nomesDoTurno));
  for (const s of faltamNaPauta) motivos.push(`pauta: esperava «${s}» na pauta do Narrador`);
  for (const s of sobramNaPauta) motivos.push(`pauta: «${s}» não podia estar na pauta do Narrador`);
  /* 05/12 (Pacote AA do lote da 21.ª): `cena` / `semCena` — o mesmo, no bloco «QUEM ESTÁ EM CENA» do pedido (a lista
     de presentes que fecha com «e mais ninguém» tem de ter quem a pauta e a tela põem aqui). Só o lote que o declara o usa. */
  const cenaLida = norm(String(r.cena || ""));
  for (const s of (Array.isArray(f.cena) ? f.cena : []).filter((s) => !cenaLida.includes(norm(s)))) motivos.push(`cena: esperava «${s}» no bloco de quem está em cena`);
  for (const s of (Array.isArray(f.semCena) ? f.semCena : []).filter((s) => cenaLida.includes(norm(s)))) motivos.push(`cena: «${s}» não podia estar no bloco de quem está em cena`);
  /* 22/12 (Pacote AV do lote da 21.ª, P1-22): `vezSemPorque` — os motivos que a linha «[a vez]» do turno medido NÃO
     pode trazer (na 35.ª, falar com o companheiro dava «falouComOutro» e tirava dele a vez). Não se pede que o ator
     aja: pede-se que ele possa. A linha tem de existir (o Mestre vivo escreve uma por turno). Só o lote que o declara o usa. */
  let vezErrada = false;
  if (Array.isArray(f.vezSemPorque)) {
    const vMedida = (Array.isArray(r.vezes) ? r.vezes : []).filter((x) => x && x.rotulo === "o turno medido");
    if (!vMedida.length) { vezErrada = true; motivos.push("vez: o turno medido não escreveu a linha «[a vez]»"); }
    for (const x of vMedida) if (f.vezSemPorque.includes(String(x.porque || ""))) { vezErrada = true; motivos.push(`vez: o turno medido deu «${x.porque}»`); }
  }
  /* 01/12 (Lote P da 19.ª): `naoDiz` — o que NÃO pode aparecer em resposta nenhuma do sistema no turno medido
     (as linhas, a pergunta, os cartões): o figurante da prosa como candidato. `encontro` — a escolha que o cartão
     do encontro tem de ter marcada depois da frase (o ataque por frase vai ao mesmo lugar que o toque). Só o lote
     que os declara os usa. */
  const tudoDito = norm([...textos, r.pergunta || "", ...(r.cartoes || []).map((c) => c.texto || "")].join(" | "));
  const ditosProibidos = (Array.isArray(f.naoDiz) ? f.naoDiz : []).filter((s) => tudoDito.includes(norm(s)));
  for (const s of ditosProibidos) motivos.push(`naoDiz: «${s}» apareceu na resposta`);
  const encontroErrado = f.encontro !== undefined && norm((r.encontro && r.encontro.marcada) || "") !== norm(f.encontro || "");
  if (encontroErrado) motivos.push(`encontro: esperava a escolha «${f.encontro}» marcada, veio ${JSON.stringify(r.encontro)}`);
  /* 03/12 (Pacote K do lote da 21.ª): `escolha` — a encruzilhada da quest depois da frase: null (fechada), "" (aberta
     sem carta marcada: a pergunta) ou o começo do nome da carta marcada. Só o lote que o declara o usa. */
  const escolhaErrada = f.escolha !== undefined && (f.escolha === null ? !!r.escolha
    : !r.escolha || (f.escolha === "" ? !!r.escolha.marcada : !norm(r.escolha.marcada || "").startsWith(norm(f.escolha))));
  if (escolhaErrada) motivos.push(`escolha: esperava ${JSON.stringify(f.escolha)}, veio ${JSON.stringify(r.escolha)}`);
  /* 01/12 (a 20.ª sessão): `semIA` — o turno medido não chama IA nenhuma (o cartão do encontro que espera a
     escolha responde pelo sistema). Só o lote que o declara o usa. */
  const chamouIA = f.semIA === true && Number(r.chamadasIA) > 0;
  if (chamouIA) motivos.push(`semIA: o turno fez ${r.chamadasIA} chamada(s) de IA`);
  /* 02/12 (a porta do lugar): `cartaoDiz` — o que tem de estar escrito num cartão do turno medido («Voltar para
     Rio do Martelo» e não «Seguir para…»): o tipo «viagem» sozinho não distingue o rumo. Só o lote que o declara o usa. */
  const textoDosCartoes = norm((r.cartoes || []).map((c) => c.texto || "").join(" | "));
  const faltamNoCartao = (Array.isArray(f.cartaoDiz) ? f.cartaoDiz : []).filter((s) => !textoDosCartoes.includes(norm(s)));
  for (const s of faltamNoCartao) motivos.push(`cartaoDiz: esperava «${s}» num cartão`);
  /* 03/12 (Pacote H do lote da 21.ª): `depoisDaFala` — a linha da mesa com o texto dado entra DEPOIS da fala do
     jogador no turno medido, e nunca antes; `umaVez` — no máximo uma linha da mesa com o texto dado (o mesmo fato
     com duas caras é defeito). Leem a tela inteira do turno (r.todas). Só o lote que os declara os usa. */
  const todas = Array.isArray(r.todas) ? r.todas : [];
  const iFala = todas.findIndex((m) => m && m.autor === "jogador");
  const foraDeOrdem = (Array.isArray(f.depoisDaFala) ? f.depoisDaFala : []).filter((s) => {
    const is = todas.map((m, i) => (m && m.autor === "sistema" && norm(m.texto).includes(norm(s)) ? i : -1)).filter((i) => i >= 0);
    return !is.length || iFala < 0 || is.some((i) => i < iFala);
  });
  for (const s of foraDeOrdem) motivos.push(`depoisDaFala: a linha «${s}» faltou ou veio antes da fala`);
  const repetidas = (Array.isArray(f.umaVez) ? f.umaVez : []).filter((s) => todas.filter((m) => m && m.autor === "sistema" && norm(m.texto).includes(norm(s))).length > 1);
  for (const s of repetidas) motivos.push(`umaVez: mais de uma linha da mesa com «${s}»`);
  /* 04/12 (Pacote T do lote da 21.ª): `prosaDiz` / `prosaNaoDiz` — o que tem (e o que não pode ter) de estar na PROSA
     que ficou na tela no turno medido (as mensagens do Mestre, depois do conferente). Com `narracao` (bancada.mjs),
     prova que a prosa que desobedece o fato é corrigida antes da tela. Só o lote que os declara os usa. */
  const prosa = norm(todas.filter((m) => m && m.autor === "mestre").map((m) => m.texto).join(" | "));
  const faltamNaProsa = (Array.isArray(f.prosaDiz) ? f.prosaDiz : []).filter((s) => !prosa.includes(norm(s)));
  const sobramNaProsa = (Array.isArray(f.prosaNaoDiz) ? f.prosaNaoDiz : []).filter((s) => prosa.includes(norm(s)));
  for (const s of faltamNaProsa) motivos.push(`prosaDiz: esperava «${s}» na prosa`);
  for (const s of sobramNaProsa) motivos.push(`prosaNaoDiz: «${s}» ficou na prosa`);
  /* 05/12 (Pacote AB): a conta de cada turno do caso (aContaDaBancada) — universal, ligada para todos os casos */
  const contaErrada = aContaDaBancada(r.livro, r.fichaFila);
  for (const s of contaErrada) motivos.push(`conta: ${s}`);
  /* 07/12 (Pacote AF): o save × a tela em todo turno do caso (oSaveContraATela) — universal */
  const saveForaDaTela = oSaveContraATela(r.telas);
  for (const s of saveForaDaTela) motivos.push(`save×tela: ${s}`);
  const pautaContraditoria = aPautaContraAPauta(r.contradicoesDaPauta);
  for (const s of pautaContraditoria) motivos.push(`pauta×pauta: ${s}`);
  /* 13/12 (Pacote AN): nenhum item colado na lista de quem está (universal); quem o chip mostra está na pauta (opt-in) */
  const colados = itensColadosNaPauta(r.pauta);
  for (const s of colados) motivos.push(`colado: «${s}» na lista de quem está`);
  const chipFora = f.chipNaPauta === true ? oChipForaDaPauta(r.chipAntes, r.pauta) : [];
  for (const s of chipFora) motivos.push(`chip: «${s}» está no chip «Em cena» e falta na pauta`);
  /* `desdeOEstado` — o mínimo que a ficha tem de ter ganho desde o estado de partida no fim do caso ({ moedas, xp }):
     o ganho de um turno do «antes» que continua lá. Só o lote que o declara o usa. */
  const faltaDesde = [];
  if (f.desdeOEstado && r.fichaDoEstado && r.fichaFinal) {
    const dm = (r.fichaFinal.moedas || 0) - (r.fichaDoEstado.moedas || 0);
    const dx = (xpDe(r.fichaFinal) || 0) - (xpDe(r.fichaDoEstado) || 0);
    if (Number.isFinite(f.desdeOEstado.moedas) && dm < f.desdeOEstado.moedas) faltaDesde.push(`desde o estado: esperava ao menos ◉ +${f.desdeOEstado.moedas}, veio ◉ ${dm >= 0 ? "+" : ""}${dm}`);
    if (Number.isFinite(f.desdeOEstado.xp) && dx < f.desdeOEstado.xp) faltaDesde.push(`desde o estado: esperava ao menos +${f.desdeOEstado.xp} XP, veio ${dx >= 0 ? "+" : ""}${dx} XP`);
    for (const s of faltaDesde) motivos.push(s);
  }
  return {
    ok: !contaErrada.length && !saveForaDaTela.length && !pautaContraditoria.length && !colados.length && !chipFora.length &&!faltaDesde.length && tipoOk && fichaOk && !faltamLinhas.length && !faltamNaPauta.length && !sobramNaPauta.length && !ditosProibidos.length && !encontroErrado && !escolhaErrada && !chamouIA && !faltamNoCartao.length && !foraDeOrdem.length && !repetidas.length && !faltamNaProsa.length && !sobramNaProsa.length && !vezErrada, tipoOk, fichaOk, multiplas, linhaVsFicha: linhaVsFicha.length > 0, semResposta, ouvido, motivoErrado, duploDebito,
    deltaTexto: textoDoDelta(obs), motivos,
    /* contado à parte, sem derrubar a nota: quem respondeu foi o dado do oráculo */
    peloOraculo: [...r.fase1.respostas, ...((r.fase2 && r.fase2.respostas) || [])].some((x) => x.k === "oraculo"),
  };
}
