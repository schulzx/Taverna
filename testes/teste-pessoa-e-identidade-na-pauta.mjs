/* PESSOA É IDENTIDADE, TAMBÉM NA CONFERÊNCIA DA PAUTA (13/12/2026, Pacote AN do lote da 21.ª, a 31.ª sessão).
   A 31.ª, num andar com dois de mesmo primeiro nome (o ausente de nome curto, o presente de nome longo), viu a
   conferência da pauta (src/a-pauta-que-nao-se-contradiz.js) tirar o ausente de DENTRO do nome do presente e colar o
   resto no vizinho; e viu a lista de quem está (quem-esta-aqui.js#oVetoDaCena) cortar pela cauda o guardião do andar.
   Prova as duas classes:
     AN1 — uma ocorrência pertence a UMA pessoa (a do nome mais longo que casa ali); o que é parte do nome de outra não
           é ocorrência desta; a conferência só reconhece o item INTEIRO de uma lista e só tira o item inteiro (com o
           rótulo); dois homônimos exatos dos dois lados são dúvida, e na dúvida não se tira;
     AN2 — quem a lei põe no lugar e quem está no chip «Em cena» (`fica`) nunca é o item cortado pelo teto.
   E a propriedade de todo caso: depois da conferência, todo item da lista «aqui estão só» é o nome inteiro de uma
   pessoa do catálogo (com o rótulo), «quem atende …» ou o «…» do corte — nunca um nome colado noutro.
   Nomes inventados para a suíte: nenhum da sessão. Roda de dentro de testes/. */
import { aConferenciaDaPauta } from "../src/a-pauta-que-nao-se-contradiz.js";
import { O_VETO_DA_CENA, oVetoDaCena, linhaDeQuemNaoEsta } from "../src/quem-esta-aqui.js";
import { textoDaPauta } from "../src/pauta.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const V = O_VETO_DA_CENA;
const veto = (aqui, naoEstao = [], bancas = [], fica) => oVetoDaCena({ aqui, bancas, naoEstao, ...(fica ? { fica } : {}) });
const tipos = (r) => r.contradicoes.map((c) => c.tipo);
const ABRE_AQUI = V.aqui.split("{")[0];
const ABRE_FORA = V.naoEstao.split("{")[0];
const ATENDE = V.atende.split("{")[0];

/* os itens da lista «aqui estão só» (vírgula fora dos parênteses) */
function itensDeAqui(linha) {
  const i = linha.indexOf(ABRE_AQUI);
  if (i < 0) return [];
  const a = i + ABRE_AQUI.length;
  const j = linha.indexOf(ABRE_FORA, a);
  const lista = linha.slice(a, j > 0 ? j : linha.length);
  const out = [];
  let fundo = 0, ini = 0;
  for (let k = 0; k < lista.length; k++) {
    const c = lista[k];
    if (c === "(") fundo++; else if (c === ")") fundo = Math.max(0, fundo - 1);
    else if (c === "," && fundo === 0 && lista[k + 1] === " ") { out.push(lista.slice(ini, k).trim()); ini = k + 2; }
  }
  out.push(lista.slice(ini).trim());
  return out.filter(Boolean);
}
/* a propriedade: todo item é um nome inteiro do catálogo (com o rótulo que o fecha), «quem atende …» ou «…» */
function soItensInteiros(linha, nomes) {
  const ruins = [];
  /* um nome com aposto («X, o Y») é um item só, ainda que tenha vírgula */
  const its = itensDeAqui(linha);
  for (let k = 0; k < its.length; k++) {
    let it = its[k];
    if (it === "…" || it.startsWith(ATENDE)) continue;
    const comAposto = nomes.find((n) => n.includes(",") && (it + ", " + (its[k + 1] || "")).startsWith(n));
    if (comAposto) { it = it + ", " + its[k + 1]; k++; }
    const nome = it.replace(/ \([^()]*\)$/, "");
    if (!nomes.includes(nome)) ruins.push(it);
  }
  return ruins;
}

sec("§1 AN1 — o prefixo: o ausente de nome curto, o presente de nome longo");
{
  /* 15/12 (Pacote AR, a 33.ª): ASSERÇÕES MOVIDAS. Diziam «nenhuma contradição, a linha volta intacta» com «não estão aqui:
     Bram» ao lado de «Bram do Vau» presente. O que AN provou continua de pé — «Bram» ausente nunca é ocorrência DENTRO
     de «Bram do Vau», e nada se corta no meio de um nome (3). Mudou a leitura do item «Bram» na lista de quem não está:
     pelo nome DITO, «Bram» responde por Bram do Vau, que está aqui, e para o mesmo nome dito quem está ganha de quem
     está longe (quemONomeDiz). A 33.ª mostrou o custo do outro lado: «Kolvar NÃO está aqui» ao lado de «aqui estão só:
     …, Kolvar Cinza-Antiga» e o Narrador sem saber de quem se falava. Agora a fonte (o veto da cena) já não escreve o
     item (1), e a conferência, se outra fonte o escrever, vê a contradição `ausenteQueOPresenteResponde` e tira o item
     inteiro de quem não está (2). */
  const daFonte = veto(["Odo (comigo)", "Hal o Mudo (trocador)", "Bram do Vau (barqueiro)"], [{ nome: "Bram", onde: "na Lanterna Fria" }], ["A Lanterna Fria"]);
  const linha = veto(["Odo (comigo)", "Hal o Mudo (trocador)", "Bram do Vau (barqueiro)"], [], ["A Lanterna Fria"]) + V.naoEstao.replace("{lista}", "Bram (na Lanterna Fria)");
  const ctx = { aqui: ["Odo", "Hal o Mudo", "Bram do Vau"], fora: ["Bram"] };
  const r = aConferenciaDaPauta({ naoPode: [linha] }, ctx);
  t("1. a fonte: o veto da cena não põe «Bram» em «não estão aqui» com «Bram do Vau» aqui, e o nome dele fica inteiro", !daFonte.includes(ABRE_FORA) && daFonte.includes("Bram do Vau (barqueiro)"), daFonte);
  t("2. a rede: «Bram» ausente não é ocorrência dentro de «Bram do Vau»; a única contradição é a do nome dito, e sai o item «Bram (na Lanterna Fria)» inteiro", tipos(r).length === 1 && tipos(r)[0] === "ausenteQueOPresenteResponde" && r.contradicoes[0].quem === "Bram" && !r.pauta.naoPode[0].includes("na Lanterna Fria") && r.pauta.naoPode[0].includes("Bram do Vau (barqueiro)"), JSON.stringify(r));
  t("3. …e todo item da lista é um nome inteiro", soItensInteiros(r.pauta.naoPode[0], ["Odo", "Hal o Mudo", "Bram do Vau"]).length === 0);
  /* o par: o ausente de nome curto como item próprio na lista de quem está — sai inteiro, com o rótulo */
  const comEle = veto(["Odo (comigo)", "Bram (pescador)", "Bram do Vau (barqueiro)"], [{ nome: "Bram", onde: "na Lanterna Fria" }]);
  const r2 = aConferenciaDaPauta({ naoPode: [comEle] }, { aqui: ["Odo", "Bram do Vau"], fora: ["Bram"] });
  const n2 = r2.pauta.naoPode[0];
  t("4. o par: «Bram (pescador)» na lista de quem está sai, item inteiro", tipos(r2).includes("foraNaListaDeAqui") && !n2.includes("Bram (pescador)") && !n2.includes("(pescador)") && n2.includes("Bram do Vau (barqueiro)"), n2);
  t("5. …e o presente de nome longo fica inteiro, com o rótulo", JSON.stringify(itensDeAqui(n2)) === JSON.stringify(["Odo (comigo)", "Bram do Vau (barqueiro)"]), JSON.stringify(itensDeAqui(n2)));
}

sec("§2 AN1 — o inverso: o presente de nome curto, o ausente de nome longo");
{
  const ctx = { aqui: ["Bram"], fora: ["Bram do Vau"] };
  const so = veto(["Bram (pescador)"], [{ nome: "Bram do Vau", onde: "no cais" }]);
  const r = aConferenciaDaPauta({ naoPode: [so] }, ctx);
  t("6. «Bram» presente não é tirado por «Bram do Vau» ausente, e o «não estão aqui» fica", r.contradicoes.length === 0 && r.pauta.naoPode[0] === so, JSON.stringify(r.contradicoes));
  const dois = veto(["Bram (pescador)", "Bram do Vau (barqueiro)"]);
  const r2 = aConferenciaDaPauta({ naoPode: [dois] }, ctx);
  t("7. o par: «Bram do Vau» ausente na lista de quem está sai inteiro, e «Bram» fica", tipos(r2).includes("foraNaListaDeAqui") && JSON.stringify(itensDeAqui(r2.pauta.naoPode[0])) === JSON.stringify(["Bram (pescador)"]), r2.pauta.naoPode[0]);
}

sec("§3 AN1 — o sufixo: um nome que é o fim de outro");
{
  const ctx = { aqui: ["Tilda do Corvo"], fora: ["Corvo"] };
  const l = veto(["Tilda do Corvo (tecelã)"], [{ nome: "Corvo", onde: "na pedreira" }]);
  const r = aConferenciaDaPauta({ naoPode: [l] }, ctx);
  t("8. «Corvo» ausente não morde o fim de «Tilda do Corvo»", r.contradicoes.length === 0 && r.pauta.naoPode[0] === l, JSON.stringify(r.contradicoes));
  const ctx2 = { aqui: ["Corvo"], fora: ["Tilda do Corvo"] };
  const l2 = veto(["Corvo (pedreiro)"], [{ nome: "Tilda do Corvo", onde: "no tear" }]);
  const r2 = aConferenciaDaPauta({ naoPode: [l2] }, ctx2);
  t("9. «Corvo» presente não é achado no fim de «Tilda do Corvo» na lista de quem não está", r2.contradicoes.length === 0 && r2.pauta.naoPode[0] === l2, JSON.stringify(r2.contradicoes));
}

sec("§4 AN1 — o aposto: o mesmo nome dito com e sem o título");
{
  const N = "Varn da Cinza, o Sem Terra";
  const ctx = { aqui: ["Odo", "Varn Pé-Leve"], fora: [N] };
  const l = veto(["Odo (comigo)", "Varn Pé-Leve (estudante)"], [{ nome: N, onde: "no forte" }]);
  const r = aConferenciaDaPauta({ naoPode: [l] }, ctx);
  t("10. «Varn Pé-Leve» presente não é o «Varn da Cinza» ausente (o primeiro nome é de dois)", r.contradicoes.length === 0 && r.pauta.naoPode[0] === l, JSON.stringify(r.contradicoes));
  const l2 = veto(["Odo (comigo)", `${N} (inimigo)`, "Varn Pé-Leve (estudante)"]);
  const r2 = aConferenciaDaPauta({ naoPode: [l2] }, ctx);
  const n2 = r2.pauta.naoPode[0];
  t("11. o par: o ausente com aposto sai inteiro (o nome, o título e o rótulo), e o homônimo fica", tipos(r2).includes("foraNaListaDeAqui") && !n2.includes("Sem Terra") && !n2.includes("(inimigo)") && JSON.stringify(itensDeAqui(n2)) === JSON.stringify(["Odo (comigo)", "Varn Pé-Leve (estudante)"]), n2);
  const l3 = veto(["Odo (comigo)", "Varn da Cinza (inimigo)", "Varn Pé-Leve (estudante)"]);
  const r3 = aConferenciaDaPauta({ naoPode: [l3] }, ctx);
  t("12. o ausente dito sem o título também é ele (o nome antes da vírgula)", tipos(r3).includes("foraNaListaDeAqui") && JSON.stringify(itensDeAqui(r3.pauta.naoPode[0])) === JSON.stringify(["Odo (comigo)", "Varn Pé-Leve (estudante)"]), r3.pauta.naoPode[0]);
}

sec("§5 AN1 — dois homônimos exatos, um aqui e outro longe: na dúvida, não se tira");
{
  const l = veto(["Ilka (ferreira)"], [{ nome: "Ilka", onde: "no porto" }]);
  const r = aConferenciaDaPauta({ naoPode: [l] }, { aqui: ["Ilka"], fora: ["Ilka"] });
  t("13. sem ids: a mesma palavra dos dois lados da presença é dúvida — nada sai", r.contradicoes.length === 0 && r.pauta.naoPode[0] === l, JSON.stringify(r));
  const r2 = aConferenciaDaPauta({ naoPode: [l] }, { aqui: [{ nome: "Ilka", id: "gente|Ilka|ferreira" }], fora: [{ nome: "Ilka", id: "gente|Ilka|porto" }] });
  t("14. com ids diferentes: duas pessoas, e nada sai", r2.contradicoes.length === 0 && r2.pauta.naoPode[0] === l, JSON.stringify(r2));
  const r3 = aConferenciaDaPauta({ naoPode: ["Ilka aparecer ou falar aqui: está noutro lugar"] }, { aqui: ["Ilka"], fora: ["Ilka"] });
  t("15. …nem a linha de quem não está, que fala da outra", r3.contradicoes.length === 0, JSON.stringify(r3));
  /* o par: o mesmo nome dos dois lados SEM a presença dizer de que lado está continua contradição (a regra do AK) */
  const r4 = aConferenciaDaPauta({ naoPode: [veto(["Hedda"], [{ nome: "Hedda", onde: "o moinho" }])] }, { conhecidos: ["Hedda"] });
  t("16. o par: só conhecida, dos dois lados da pauta — «não estão aqui» ganha (AK)", tipos(r4).includes("presenteEAusente"), JSON.stringify(r4));
}

sec("§6 AN1 — as outras listas de gente: quem não está, A GENTE, EM CENA");
{
  const ctx = { aqui: ["Bram"], fora: ["Bram do Vau"] };
  const r = aConferenciaDaPauta({ naoPode: ["Bram do Vau aparecer ou falar aqui: está noutro lugar"] }, ctx);
  t("17. «Bram» presente não tira a linha que proíbe «Bram do Vau»", r.contradicoes.length === 0 && r.pauta.naoPode.length === 1, JSON.stringify(r));
  const r2 = aConferenciaDaPauta({ naoPode: ["Bram aparecer ou falar aqui: está noutro lugar"] }, ctx);
  t("18. o par: a linha que proíbe o próprio «Bram» presente sai", tipos(r2).includes("aquiNaListaDeFora") && !(r2.pauta.naoPode || []).length, JSON.stringify(r2));
  const ctxB = { aqui: ["Bram do Vau"], fora: ["Bram"] };
  const g = aConferenciaDaPauta({ gente: ["Bram do Vau conserta a rede sem pressa"] }, ctxB);
  t("19. A GENTE: a linha de «Bram do Vau» fica com «Bram» ausente", g.contradicoes.length === 0 && g.pauta.gente.length === 1, JSON.stringify(g));
  const g2 = aConferenciaDaPauta({ gente: ["Bram conserta a rede sem pressa", "Bram do Vau conserta a rede sem pressa"] }, ctxB);
  t("20. o par: a linha cuja cabeça é «Bram» ausente sai, a do homônimo fica", tipos(g2).includes("foraNaListaDeAqui") && g2.pauta.gente.length === 1 && g2.pauta.gente[0].startsWith("Bram do Vau"), JSON.stringify(g2));
  const e = aConferenciaDaPauta({ emCena: ["Bram do Vau (barqueiro) · Tilda (tecelã)"] }, ctxB);
  t("21. EM CENA: «Bram do Vau (barqueiro)» fica com «Bram» ausente", e.contradicoes.length === 0 && e.pauta.emCena[0] === "Bram do Vau (barqueiro) · Tilda (tecelã)", JSON.stringify(e));
  const f = aConferenciaDaPauta({ naoPode: [veto(["Odo (comigo)"], [{ nome: "Ilse", onde: "o moinho" }, { nome: "Bram", onde: "o moinho" }])] }, { aqui: ["Odo", "Bram"], fora: ["Ilse"] });
  const nf = f.pauta.naoPode[0];
  t("22. no grupo de quem não está («Ilse, Bram (no moinho)»), quem está sai e o lugar fica com o outro", tipos(f).includes("aquiNaListaDeFora") && /não estão aqui: Ilse \([^()]*moinho\)$/.test(nf), nf);
}

sec("§7 AN1 — o nome que o sistema não catalogou: só o item inteiro conta");
{
  const l = veto(["Odo (comigo)", "Bram do Vau (barqueiro)"]);
  const r = aConferenciaDaPauta({ naoPode: [l] }, { aqui: ["Odo"], fora: ["Bram"] });
  t("23. «Bram» ausente não corta «Bram do Vau», ainda que este não esteja no catálogo", r.contradicoes.length === 0 && r.pauta.naoPode[0] === l, JSON.stringify(r.contradicoes));
  const e = aConferenciaDaPauta({ emCena: ["Bram do Vau (barqueiro)"] }, { fora: ["Bram"] });
  t("24. …nem na EM CENA", e.contradicoes.length === 0, JSON.stringify(e));
}

sec("§8 AN1 — a lista exclusiva com o inimigo da lei: o homônimo não o substitui");
{
  const ofer = { nome: "Bram do Vau", rotulo: "guarda este andar" };
  const r = aConferenciaDaPauta({ naoPode: [veto(["Odo (comigo)", "Bram (pescador)"])] }, { aqui: ["Odo", "Bram"], oferece: [ofer] });
  const n = r.pauta.naoPode[0];
  t("25. «Bram (pescador)» na lista não conta como o guardião «Bram do Vau»: ele entra", tipos(r).includes("faltaNaListaSo") && n.includes("Bram do Vau (guarda este andar)") && n.includes("Bram (pescador)"), n);
  const r2 = aConferenciaDaPauta({ naoPode: [veto(["Odo (comigo)", "Bram do Vau (guarda este andar)"])] }, { aqui: ["Odo"], oferece: [ofer] });
  t("26. o par: com o guardião já na lista, nada muda", r2.contradicoes.length === 0, JSON.stringify(r2.contradicoes));
}

sec("§9 AN2 — o teto corta quem pesa menos; quem a lei e o chip põem aqui fica");
{
  const gente = ["Odo (comigo)", "Hal o Mudo (trocador)", "Bram do Vau (catador de espólios)", "Ceridwen Mão-Leve (vendedora de água)", "Tobiah (passante)", "Mordo Pele-de-Cinza (guarda este andar)"];
  const sem = veto(gente, [{ nome: "Bram", onde: "na Lanterna Fria" }], ["A Âncora Torta"]);
  t("27. sem `fica`, a regra de antes: o teto corta pela cauda (o último sai)", !sem.includes("Mordo Pele-de-Cinza") && sem.includes("…"), sem);
  const com = veto(gente, [{ nome: "Bram", onde: "na Lanterna Fria" }], ["A Âncora Torta"], ["Mordo Pele-de-Cinza"]);
  t("28. com o guardião em `fica`: ele fica na lista, com o rótulo", com.includes("Mordo Pele-de-Cinza (guarda este andar)"), com);
  t("29. …o corte ainda é dito («…») e a linha não passa das letras", com.includes("…") && com.length <= V.letras, com.length + "");
  t("30. …e quem sai é quem não está em `fica`", itensDeAqui(com).filter((x) => x !== "…" && !x.startsWith(ATENDE)).length <= Math.max(V.max, 1) && itensDeAqui(com).includes("Odo (comigo)"), JSON.stringify(itensDeAqui(com)));
  const chip = veto(gente, [], ["A Âncora Torta"], ["Mordo Pele-de-Cinza", "Ceridwen Mão-Leve", "Bram do Vau"]);
  t("31. quem o chip mostra e o guardião: nenhum é cortado", ["Mordo Pele-de-Cinza (guarda este andar)", "Ceridwen Mão-Leve (vendedora de água)", "Bram do Vau (catador de espólios)"].every((x) => itensDeAqui(chip).includes(x)), JSON.stringify(itensDeAqui(chip)));
  t("32. …e a ordem da lista se mantém entre os que ficam", (() => { const its = itensDeAqui(chip).filter((x) => x !== "…" && !x.startsWith(ATENDE)); const idx = its.map((x) => gente.indexOf(x)); return idx.every((v, i) => i === 0 || v > idx[i - 1]); })(), JSON.stringify(itensDeAqui(chip)));
  const cauda = ["Odo (comigo)", "Hal o Mudo (trocador)", "Ceridwen Mão-Leve (vendedora de água)", "Tobiah (passante)", "Bram do Vau (catador de espólios)"];
  const pref = veto(cauda, [], [], ["Bram"]);
  t("33. `fica` é o nome inteiro: «Bram» não protege «Bram do Vau», que o teto corta", !itensDeAqui(pref).includes("Bram do Vau (catador de espólios)") && itensDeAqui(pref).includes("…"), JSON.stringify(itensDeAqui(pref)));
  const inteiro = veto(cauda, [], [], ["Bram do Vau"]);
  t("33b. o par: «Bram do Vau» em `fica` fica, e quem sai é outro", itensDeAqui(inteiro).includes("Bram do Vau (catador de espólios)") && itensDeAqui(inteiro).includes("…"), JSON.stringify(itensDeAqui(inteiro)));
  const aninhado = veto(["Odo (comigo)", "Hal o Mudo (trocador)", "Tobiah (passante)", "Ceridwen Mão-Leve (vendedora de água)", "Ulla Fio-Torto (vigia)", "Cornelius (mercador(a))"], [], [], ["Cornelius"]);
  t("34a. o rótulo com parênteses dentro («(mercador(a))») não impede `fica`", itensDeAqui(aninhado).includes("Cornelius (mercador(a))") && itensDeAqui(aninhado).includes("…"), JSON.stringify(itensDeAqui(aninhado)));
  const curto = veto(["Odo (comigo)", "Mordo (guarda este andar)"], [], [], ["Mordo"]);
  t("34. o par: a lista curta não corta ninguém, com ou sem `fica`", curto === veto(["Odo (comigo)", "Mordo (guarda este andar)"]) && !curto.includes("…"), curto);
}

sec("§10 AN2 — a linha do turno leva o `fica` da cena, e a conferência não acusa a lista cortada");
{
  const q = { aqui: [], grupo: [{ nome: "Odo" }], longe: [] };
  const cena = { aqui: ["Hal o Mudo (trocador)", "Bram do Vau (catador de espólios)", "Ceridwen Mão-Leve (vendedora de água)", "Tobiah (passante)", "Ulla Fio-Torto (vigia)", "Mordo Pele-de-Cinza (guarda este andar)"], bancas: ["A Âncora Torta"], fica: ["Mordo Pele-de-Cinza"] };
  const l = linhaDeQuemNaoEsta(q, { unico: true, cena, mostrado: [] });
  t("35. linhaDeQuemNaoEsta: o guardião de `cena.fica` está na lista do turno", l.includes("Mordo Pele-de-Cinza (guarda este andar)"), l);
  const r = aConferenciaDaPauta({ naoPode: [l] }, { aqui: ["Odo", "Hal o Mudo", "Bram do Vau"], fora: ["Bram"], oferece: [{ nome: "Mordo Pele-de-Cinza", rotulo: "guarda este andar" }] });
  t("36. …e a conferência dessa linha não acha contradição nem cola nome", r.contradicoes.length === 0 && soItensInteiros(r.pauta.naoPode[0], ["Odo", "Odo (comigo)".replace(/ \(.*/, ""), "Hal o Mudo", "Bram do Vau", "Ceridwen Mão-Leve", "Tobiah", "Ulla Fio-Torto", "Mordo Pele-de-Cinza"]).length === 0, JSON.stringify(r.contradicoes) + " " + r.pauta.naoPode[0]);
}

sec("§11 a propriedade, numa bateria: nunca um nome colado noutro");
{
  const NOMES = ["Bram", "Bram do Vau", "Tilda do Corvo", "Corvo", "Varn da Cinza, o Sem Terra", "Varn Pé-Leve", "Odo", "Hal o Mudo"];
  let ruins = [], casos = 0;
  /* toda partição dos nomes em «aqui» e «fora», com a lista de quem está trazendo todos (rótulos inventados) */
  for (let m = 0; m < 1 << NOMES.length; m++) {
    const aqui = NOMES.filter((_, i) => m & (1 << i));
    const fora = NOMES.filter((_, i) => !(m & (1 << i)));
    const l = veto(NOMES.map((n, i) => `${n} (r${i})`), fora.slice(0, 3).map((n) => ({ nome: n, onde: "no cais" })));
    const r = aConferenciaDaPauta({ naoPode: [l], emCena: [NOMES.map((n, i) => `${n} (r${i})`).join(" · ")] }, { aqui, fora });
    casos++;
    const linha = (r.pauta.naoPode || []).find((x) => x.startsWith(V.abre)) || "";
    const ruim = soItensInteiros(linha, NOMES);
    if (ruim.length) ruins.push(`${JSON.stringify(aqui)} → ${ruim.join(" | ")}`);
    /* e quem está aqui pela presença nunca sai da lista de quem está */
    const its = itensDeAqui(linha).map((x) => x.replace(/ \([^()]*\)$/, ""));
    const antes = itensDeAqui(l).map((x) => x.replace(/ \([^()]*\)$/, ""));
    const sumiu = aqui.filter((n) => !n.includes(",") && antes.includes(n) && !its.includes(n));
    if (sumiu.length) ruins.push(`${JSON.stringify(aqui)} → sumiu ${sumiu.join(",")}`);
    if (textoDaPauta(r.pauta).length > textoDaPauta({ naoPode: [l], emCena: [NOMES.map((n, i) => `${n} (r${i})`).join(" · ")] }).length) ruins.push("cresceu");
  }
  t(`37. ${casos} partições: todo item é um nome inteiro, quem está fica, e a pauta não cresce`, !ruins.length, ruins.slice(0, 4).join(" ;; "));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
