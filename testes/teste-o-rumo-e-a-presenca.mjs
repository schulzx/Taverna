/* O RUMO E A PRESENÇA (18/12/2026, Pacote AU do lote da 21.ª, a 34.ª sessão — AU1).
   O rumo dizia «já está ali / ali mesmo / já está em cena» de quem as últimas falas do Mestre nomearam, e «vem até
   mim» de quem a ficha sabe noutro lugar; a mesma pauta dizia «não estão aqui: …» dessa pessoa, e a prosa seguiu o
   rumo. Prova:
     1. escuta.js#linhaDoRumo com `mundo.presentes`/`mundo.fora` — a forma de quem está só com quem a presença põe aqui;
        quem ela sabe noutro lugar não chega (a notícia dele, a forma de longe); sem a presença, a régua de antes;
     2. a-pauta-que-nao-se-contradiz.js#aConferenciaDaPauta — a cena do rumo que diz aqui quem a presença não põe aqui
        sai do rumo (fica a primeira metade), e a que só cita (a forma de longe) fica: citar não é estar.
   Nomes e lugares inventados para a suíte; nenhum da sessão. Roda de dentro de testes/. */
import { linhaDoRumo, lerOPedido, degrauDaEscuta, DEGRAU_EM_CENA } from "../src/escuta.js";
import { aConferenciaDaPauta, O_RUMO_E_QUEM_ESTA, A_PAUTA_QUE_NAO_SE_CONTRADIZ } from "../src/a-pauta-que-nao-se-contradiz.js";
import { oVetoDaCena } from "../src/quem-esta-aqui.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const VEM = degrauDaEscuta(7);   // vem_buscar
const SINAL = degrauDaEscuta(4); // sinal
const fixo = (molde, k) => String(molde).split("{quem}")[1].split("{")[0];
const DIZ_AQUI = [...DEGRAU_EM_CENA.sinal.pessoaAqui, ...DEGRAU_EM_CENA.sinal.pessoaEmCena, DEGRAU_EM_CENA.vem_buscarEmCena].map(fixo).filter((x) => x.trim());
const DIZ_CHEGA = fixo(DEGRAU_EM_CENA.vem_buscar);
const poeAqui = (linha, nome) => DIZ_AQUI.some((f) => linha.includes(nome + f));
const traz = (linha, nome) => linha.includes(nome + DIZ_CHEGA);

/* um mundo inventado: a pista do fio é uma pessoa com sítio */
const rumo = ({ degrau = VEM, pista, local, aqui, mostrado = [], presentes, fora, frase = "Olho em volta da sala.", semente = 1 }) =>
  linhaDoRumo({ pedido: lerOPedido(frase), degrau, semente, mundo: { aqui, mostrado, ...(presentes ? { presentes } : {}), ...(fora ? { fora } : {}), abertura: { pista: { nome: pista, local } } } });

sec("1. a pessoa nomeada na fala anterior e deixada noutro sítio não está «ali mesmo» (vem_buscar)");
const CASOS_LONGE = [
  { pista: "Odalys Rocha-Funda", local: "O Poço Quebrado", aqui: "no Mercado das Lãs", mostrado: ["Odalys Rocha-Funda limpa o balcão."], presentes: ["Brennick"], fora: ["Odalys Rocha-Funda"] },
  { pista: "Tibério Sal-Velho", local: "A Doca Cinza", aqui: "na Capela do Vau", mostrado: ["Tibério Sal-Velho ri alto."], presentes: [], fora: ["Tibério Sal-Velho"] },
  { pista: "Maelis", local: "A Forja Rubra", aqui: "na Estalagem do Corvo", mostrado: ["Maelis bate o martelo."], presentes: ["Ansgar Pele-Dura", "Ilka"], fora: ["Maelis"] },
  { pista: "Corvina da Serra", local: "O Celeiro Alto", aqui: "na Ponte das Bruxas", mostrado: ["Corvina da Serra dá de ombros."], presentes: ["Hobb"], fora: ["Corvina da Serra"] },
  { pista: "Ezequias Brasa", local: "A Torre do Relógio", aqui: "no Pátio das Mulas", mostrado: ["— Volte amanhã — diz Ezequias Brasa."], presentes: ["Nadja Ferro-Frio"], fora: ["Ezequias Brasa"] },
];
for (const c of CASOS_LONGE) {
  const l = rumo(c);
  t(`${c.pista}: não «ali mesmo», não chega`, !poeAqui(l, c.pista) && !traz(l, c.pista), l);
  t(`${c.pista}: o rumo dá a notícia dele (com o nome, de longe)`, l.includes(c.pista) && !l.includes("já está em cena"), l);
  /* o PAR: sem a presença, a régua de antes (nomeado na fala → ali mesmo) — a mudança é só com a presença dita */
  const antes = rumo({ ...c, presentes: undefined, fora: undefined });
  t(`${c.pista}: sem a presença, a régua de antes`, poeAqui(antes, c.pista), antes);
}

sec("2. o PAR: quem a presença põe aqui continua «ali mesmo», e quem já se apresentou não se apresenta de novo");
const CASOS_AQUI = [
  { pista: "Rufina Dedo-Leve", local: "A Lanterna Torta", aqui: "na Lanterna Torta", mostrado: ["Rufina Dedo-Leve conta moedas."], presentes: ["Rufina Dedo-Leve", "Ossian"] },
  { pista: "Galvão", local: "O Moinho Velho", aqui: "no Moinho Velho", mostrado: ["Galvão tosse."], presentes: ["Galvão Pé-de-Sal"] },
  { pista: "Ysolde Cardo", local: "A Casa de Banhos", aqui: "na Casa de Banhos", mostrado: [], presentes: ["Ysolde Cardo"] },
  { pista: "Bartolo Freixo", local: "O Arsenal", aqui: "no Arsenal", mostrado: ["Bartolo Freixo afia a faca."], presentes: ["Bartolo Freixo", "Teodora Cal"] },
];
for (const c of CASOS_AQUI) {
  const l = rumo(c);
  t(`${c.pista}: presente → ali mesmo`, poeAqui(l, c.pista), l);
  t(`${c.pista}: «já se apresentou» só se a fala o nomeou`, l.includes("já está em cena") === (c.mostrado.length > 0), l);
}

sec("3. a chegada continua a existir para quem a ficha não sabe noutro lugar (nunca «já está em cena»)");
const CHEGA = [
  { pista: "Leocádia Pó-de-Ferro", local: "A Granja Funda", aqui: "na Praça do Sal", mostrado: [], presentes: ["Hobb"], fora: [] },
  { pista: "Sigurd Quatro-Ventos", local: "O Farol", aqui: "na Taberna do Bode", mostrado: ["Sigurd Quatro-Ventos acena da janela."], presentes: ["Ilka"], fora: ["Outra Pessoa"] },
];
for (const c of CHEGA) {
  const l = rumo(c);
  t(`${c.pista}: chega, vindo de longe`, traz(l, c.pista) && !l.includes("já está em cena"), l);
}

sec("4. o sinal: a forma «está ali mesmo / está aqui» só com quem a presença põe aqui");
const SINAIS = [
  /* o sítio dele é este, mas a presença não o põe aqui: o nome chega, ele não */
  { degrau: SINAL, pista: "Hermínia Tojo", local: "A Adega do Monte", aqui: "na Adega do Monte", presentes: ["Brás"], fora: ["Hermínia Tojo"], espera: "fora" },
  { degrau: SINAL, pista: "Crispim Vala", local: "O Cais Norte", aqui: "no Cais Norte", mostrado: ["Crispim Vala grita."], presentes: [], fora: [], espera: "fora" },
  { degrau: SINAL, pista: "Hermínia Tojo", local: "A Adega do Monte", aqui: "na Adega do Monte", presentes: ["Hermínia Tojo"], espera: "aqui" },
  { degrau: SINAL, pista: "Crispim Vala", local: "O Cais Norte", aqui: "na Rua dos Tintureiros", presentes: ["Zuleica"], espera: "longe" },
  { degrau: SINAL, pista: "Crispim Vala", local: "O Cais Norte", aqui: "no Cais Norte", mostrado: ["Crispim Vala grita."], presentes: ["Crispim Vala"], espera: "emCena" },
];
for (const c of SINAIS) {
  const l = rumo(c);
  const fx = { fora: () => !poeAqui(l, c.pista) && l.includes("não está aqui agora"), aqui: () => poeAqui(l, c.pista) && !l.includes("já está em cena"), longe: () => !poeAqui(l, c.pista) && l.includes(c.pista), emCena: () => poeAqui(l, c.pista) && l.includes("já está em cena") };
  t(`sinal ${c.pista} em ${c.aqui} → ${c.espera}`, fx[c.espera](), l);
}

sec("5. a conferência lê o rumo ao lado de quem está");
const veto = (aqui, naoEstao) => oVetoDaCena({ aqui, bancas: [], naoEstao });
const comCena = (cena) => `reaja primeiro ao que eu fiz, na cara de quem está; ${DEGRAU_EM_CENA.rumo.vem_buscar.replace("{cena}", cena)}${DEGRAU_EM_CENA.rumo.fatoEmCena}`;
const CONF = [
  /* [cena do rumo, ctx, sai?] */
  [`Jacinta Moura, ali mesmo, puxa o assunto por conta própria: tem pressa`, { aqui: ["Lauro"], fora: ["Jacinta Moura"] }, true],
  [`no Beco do Sebo, Fabrício Lume, que já está ali, olha para o herói como quem tem mais a dizer`, { aqui: ["Lauro"], conhecidos: ["Fabrício Lume"] }, true],
  [`no Beco do Sebo, alguém aponta Fabrício Lume ao herói — está ali mesmo, a poucos passos, e ainda não o viu`, { aqui: ["Lauro"], fora: ["Fabrício Lume"] }, true],
  [`Jacinta Moura vem ter com o herói no Beco do Sebo, vindo da Feira: tem pressa`, { aqui: ["Lauro"], fora: ["Jacinta Moura"] }, true],
  /* os PARES: presente, fica; a chegada de quem ninguém sabe longe, fica; a notícia de longe, fica */
  [`Jacinta Moura, ali mesmo, puxa o assunto por conta própria: tem pressa`, { aqui: ["Lauro", "Jacinta Moura"] }, false],
  [`Jacinta Moura vem ter com o herói no Beco do Sebo, vindo da Feira: tem pressa`, { aqui: ["Lauro"], conhecidos: ["Jacinta Moura"] }, false],
  [`no Beco do Sebo, um viajante conta que viu Jacinta Moura na Feira, e que não era o único a procurá-lo`, { aqui: ["Lauro"], fora: ["Jacinta Moura"] }, false],
  /* sem presença nenhuma dita, nada se lê */
  [`Jacinta Moura, ali mesmo, puxa o assunto por conta própria: tem pressa`, { fora: ["Jacinta Moura"] }, false],
  /* o primeiro nome sozinho, de uma pessoa só, é ela */
  [`Fabrício, ali mesmo, puxa o assunto por conta própria: tem pressa`, { aqui: ["Lauro"], fora: ["Fabrício Lume"] }, true],
];
for (const [cena, ctx, sai] of CONF) {
  const linha = comCena(cena);
  const r = aConferenciaDaPauta({ rumo: [linha], onde: ["no Beco do Sebo"] }, ctx);
  const ficou = (r.pauta.rumo || [])[0] || "";
  t(`${sai ? "sai" : "fica"}: ${cena.slice(0, 60)}`, sai
    ? (r.contradicoes.some((x) => x.tipo === "rumoComQuemNaoEsta") && ficou === "reaja primeiro ao que eu fiz, na cara de quem está")
    : (!r.contradicoes.length && ficou === linha), JSON.stringify(r.contradicoes) + " | " + ficou);
}
/* a linha do rumo só com a cena (o degrau sem pedido do jogador): sai inteira */
{
  const linha = DEGRAU_EM_CENA.rumo.sinal.replace("{cena}", "na Feira, Jacinta Moura, que já está ali, olha para o herói") + DEGRAU_EM_CENA.rumo.fatoEmCena;
  const r = aConferenciaDaPauta({ rumo: [linha], onde: ["x"] }, { aqui: ["Lauro"], fora: ["Jacinta Moura"] });
  t("o rumo só de cena sai inteiro", !r.pauta.rumo && r.contradicoes.length === 1, JSON.stringify(r.pauta));
}
/* a lista de quem não está NA PAUTA (o veto da cena) também conta como longe, para a chegada */
{
  const linha = comCena("Jacinta Moura vem ter com o herói no Beco do Sebo, vindo da Feira: tem pressa");
  const r = aConferenciaDaPauta({ rumo: [linha], naoPode: [veto(["Lauro"], [{ nome: "Jacinta Moura", onde: "a Feira" }])] }, { aqui: ["Lauro"], conhecidos: ["Jacinta Moura"] });
  t("a chegada de quem o veto da cena diz «não está aqui» sai", r.contradicoes.some((x) => x.tipo === "rumoComQuemNaoEsta"), JSON.stringify(r.contradicoes));
}
/* lixo não estoura */
t("lixo: null", aConferenciaDaPauta({ rumo: [null, 3] }, { aqui: ["x"] }).contradicoes.length === 0);
t("a tabela tem o tipo", typeof A_PAUTA_QUE_NAO_SE_CONTRADIZ.tipos.rumoComQuemNaoEsta === "string" && O_RUMO_E_QUEM_ESTA.esta.length >= 3);

console.log(`\n${ok} ok, ${mal} mal`);
if (mal) process.exit(1);
