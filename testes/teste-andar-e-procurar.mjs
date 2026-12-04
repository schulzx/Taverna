/* ANDAR E PROCURAR (04/12/2026, Pacote V do lote da 21.ª, a 25.ª sessão jogada)

   A 25.ª mediu quatro portas de andar que acabavam no silêncio ou no lugar errado:
     · V3 — «Vamos ao Touro do Rio Baixo» (um sítio de outra cidade) não fez nada;
     · V5 — o nome de uma cidade casou com um sítio por uma palavra comum («Casa clara» → «a casa de muda»),
       a cidade onde o herói já está contou como destino, e o vocativo com pergunta abriu cartão de ir; e o
       «sigo pela praça» (o por onde) abriu um cartão para o mercado;
     · V6 — 59 min «fora dos muros» e a quest a dizer «falta sair de Rio escura»;
     · V9 — «procurar [pessoa]» virou a busca no chão;
     · e o miúdo: dois cartões para o mesmo passo.

   Os casos daqui são INÉDITOS (outro mundo, outros nomes, outras maneiras de dizer), com os pares que separam
   os dois lados: a cidade × o sítio de nome parecido; a cidade de agora × outra; a ordem de andar × a fala com
   vocativo e pergunta; procurar pessoa × procurar coisa; o sítio de outra cidade conhecido × desconhecido.
   §1 as tabelas e o fato
   §2 o nome da cidade não é pedaço de sítio (lugarPedido, o resolver)
   §3 o por onde não é para onde
   §4 o sítio de outra cidade: o cartão de partir, a trava, o desconhecido
   §5 a estrada de uma cidade
   §6 vocativo e pergunta é fala
   §7 procurar uma pessoa é paradeiro e caminho
   §8 fora dos muros é fora da cidade (a condição da quest)
   §9 um cartão por movimento
   §10 o determinismo e o lixo */
import { lugarPedido, oSitioPeloNome, O_NOME_NAO_E_PEDACO } from "../src/lugar.js";
import { resolverLugar, PEDACO_DE_OUTRO_NOME } from "../src/resolver.js";
import { aPortaDoLugar, aFalaQueNaoAnda, oLugarDesconhecido, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
import { ENVELOPES_DO_CAMINHO, oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";
import { avaliarCondicao, FORA_DOS_MUROS_E_FORA } from "../src/condicoes-da-quest.js";
import { verificarAFicha } from "../src/motor/ficha-de-ator.js";
let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const tpl = (x, v) => String(x).replace(/\{([A-Z])\}/g, (_, k) => (v[k] != null ? v[k] : ""));

/* ---------------- um mundo que nenhuma sessão jogou ---------------- */
const MAPA = { cidades: [
  { nome: "Vale Torto", x: 50, y: 50 },
  { nome: "Casa Alta", x: 70, y: 40 },
  { nome: "Pedra Funda", x: 20, y: 60 },
  { nome: "Rocha Negra", x: 30, y: 20 },
], rotas: [{ de: "Vale Torto", para: "Casa Alta", dias: 1 }, { de: "Vale Torto", para: "Pedra Funda", dias: 2 }] };
const CIDADES = MAPA.cidades.map((c) => c.nome);
/* os sítios de Vale Torto (onde o herói está) */
const DAQUI = [
  { nome: "O Javali Cego", tipo: "taverna", onde: "dentro" },
  { nome: "A Feira do Sino", tipo: "mercado", onde: "dentro" },
  { nome: "A Forja Rubra", tipo: "forja", onde: "dentro" },
  { nome: "O Celeiro dos Monges", tipo: "templo", onde: "dentro" },
  { nome: "a casa do moleiro", tipo: "cabana", onde: "arredores" },
];
const SITIOS = DAQUI.filter((l) => l.onde !== "comodo").map((l) => ({ ...l, minutos: l.onde === "dentro" ? 5 : 50 }));
/* os de outras cidades */
const LONGE = [
  { nome: "A Taverna do Javali Torto", cidade: "Casa Alta" },
  { nome: "O Mirante das Gralhas", cidade: "Casa Alta" },
  { nome: "A Ermida da Raposa", cidade: "Pedra Funda" },
  { nome: "O Cais das Lontras", cidade: "Rocha Negra" },
];
const ESTADO = {
  cidadeAtual: "Vale Torto", dia: 3,
  npcs: {
    Bento: { nome: "Bento", local: "A Forja Rubra" },
    Odete: { nome: "Odete", local: "A Ermida da Raposa" },
    Silvano: { nome: "Silvano", local: "" },
    Marta: { nome: "Marta", local: "O Javali Cego" },
  },
};
const RETRATO = {
  cidade: "Vale Torto", lugar: { nome: "A Feira do Sino", cidade: "Vale Torto", distancia: "dentro" }, jornada: null, mapa: MAPA,
  sitios: SITIOS, longe: LONGE, conhecidos: ["Bento", "Odete", "Silvano", "Marta", "Greta"], presentes: ["Greta", "Marta"],
  estado: ESTADO, masmorras: ["A Cripta do Vigia Cego"], fechadas: [], travas: [], extra: [],
};
const porta = (frase, extra) => aPortaDoLugar({ frase, lugar: { ...RETRATO, ...(extra || {}) } });
const tipo = (r) => (r ? `${r.caminho}/${r.tipo}` : "null");
const destino = (r) => (r && r.leitura && r.leitura.viagem ? r.leitura.viagem.destino : "");
const nome = (l) => (l ? l.nome : null);
const P = A_PORTA_DO_LUGAR;

sec("§1 as tabelas e o fato");
{
  const linhas = [tpl(P.longe.linha, { L: "O Mirante das Gralhas", C: "Casa Alta" }), tpl(P.longe.desconhecido, { X: "Torre do Lobo Manco" }), tpl(P.procura.linhaLonge, { N: "Odete", L: "A Ermida da Raposa", C: "Pedra Funda" })];
  const ruins = linhas.filter((x) => { try { const v = verificarAFicha(x); return v && v.ok === false; } catch { return false; } });
  t("as linhas novas passam no verificador da ficha (PT-BR, sem «tu»)", !ruins.length && linhas.every((x) => !/\btu\b|\bteu\b|\btua\b/i.test(x)), J(ruins));
  t("o fato do lugar desconhecido tem envelope no caminho", typeof ENVELOPES_DO_CAMINHO[P.longe.fato] === "function");
  const env = oEnvelopeDoCaminho(P.longe.fato, { nome: "Torre do Lobo Manco", de: "Vale Torto" });
  t("o envelope é de ferro: «NÃO me moveu», «não invente», o nome e onde continuo", /NÃO me moveu/.test(env) && /não invente/.test(env) && /Torre do Lobo Manco/.test(env) && /Vale Torto/.test(env), env);
  const r = oLugarDesconhecido("Torre do Lobo Manco", RETRATO);
  t("a recusa do desconhecido traz a linha, o fato e diz «Isto não aconteceu»", r.caminho === "recusa" && /Torre do Lobo Manco/.test(r.linha) && /não aconteceu/.test(r.linha) && r.fato.qual === P.longe.fato);
  t("as tabelas novas estão de pé (o por onde, o pedaço de outro nome, um cartão só, a orla)",
    O_NOME_NAO_E_PEDACO.porOnde instanceof RegExp && typeof PEDACO_DE_OUTRO_NOME.liga === "string" && A_PROPOSTA_DA_FRASE.umCartaoSo.includes("passo") && FORA_DOS_MUROS_E_FORA.dentro.includes("dentro"));
}

sec("§2 o nome da cidade não é pedaço de sítio");
{
  const ctx = { cidades: CIDADES, outros: LONGE };
  const f1 = "vamos sair de Vale Torto agora, pela estrada de Casa Alta";
  t("«pela estrada de Casa Alta» não é «a casa do moleiro» (a cidade sai da disputa)", lugarPedido(f1, DAQUI, ctx) === null, nome(lugarPedido(f1, DAQUI, ctx)));
  /* a prova inicial pedia que, sem a lista, a regra velha casasse «casa»; ela não casa nem sem a lista (o
     «chegamos» não manda andar), e a intenção que fica é a do par: com a lista, o nome da cidade nunca vira sítio */
  t("«vamos para Casa Alta» não vai à casa do moleiro", nome(lugarPedido("vamos para Casa Alta", DAQUI, ctx)) !== "a casa do moleiro");
  t("par: «vou até a casa do moleiro» continua a ir à casa do moleiro", nome(lugarPedido("vou até a casa do moleiro", DAQUI, ctx)) === "a casa do moleiro");
  t("a cidade onde se está não é destino: «chegamos a Vale Torto» não abre passo", lugarPedido("chegamos a Vale Torto", DAQUI, ctx) === null);
  t("«vou à forja de Vale Torto» continua a ir à forja (a cidade sai, o tipo fica)", nome(lugarPedido("vou à forja de Vale Torto", DAQUI, ctx)) === "A Forja Rubra");
  const rc = resolverLugar("vou até a casa do moleiro", MAPA, { excluir: "Vale Torto" });
  t("o resolver: «a casa do moleiro» não é a cidade «Casa Alta» (o pedaço é cabeça de outro nome)", !(rc.tipo === "achei" && rc.escolha.cidade.nome === "Casa Alta"), rc.tipo);
  const ra = resolverLugar("vou para Casa Alta", MAPA, { excluir: "Vale Torto" });
  t("par: «vou para Casa Alta» acha Casa Alta", ra.tipo === "achei" && ra.escolha.cidade.nome === "Casa Alta");
  t("a porta: «vou até a casa do moleiro» não vira «Partir para Casa Alta»", destino(porta("Vou até a casa do moleiro, fora dos muros")) !== "Casa Alta", tipo(porta("Vou até a casa do moleiro, fora dos muros")));
}

sec("§3 o por onde não é para onde");
{
  const ctx = { cidades: CIDADES };
  t("«lembro do que a Marta disse e sigo pela feira» não abre passo", lugarPedido("lembro do que a Marta disse e sigo pela feira", DAQUI, ctx) === null);
  t("«ando pela rua da forja, de olho em quem passa» não abre passo", lugarPedido("ando pela rua da forja, de olho em quem passa", DAQUI, ctx) === null);
  t("par: «vou à forja pela rua dos fundos» vai à forja", nome(lugarPedido("vou à forja pela rua dos fundos", DAQUI, ctx)) === "A Forja Rubra");
  t("par: «entro pela porta do Javali Cego» entra no Javali Cego", nome(lugarPedido("entro pela porta do Javali Cego", DAQUI, ctx)) === "O Javali Cego");
  t("par: «procuro pelo ferreiro» é a forja (o «pelo» é o objeto)", nome(lugarPedido("procuro pelo ferreiro", DAQUI, ctx)) === "A Forja Rubra");
}

sec("§4 o sítio de outra cidade");
{
  const r1 = porta("Vamos ao Mirante das Gralhas, Greta.");
  t("«Vamos ao Mirante das Gralhas» → cartão de partir para Casa Alta", tipo(r1) === "cartao/viagem" && destino(r1) === "Casa Alta", tipo(r1));
  t("o cartão diz onde o sítio fica", r1 && r1.leitura.viagem.linhas.some((x) => /Mirante das Gralhas fica em Casa Alta/.test(x)));
  const p1 = r1 ? aPropostaDaFrase({ frase: "Vamos ao Mirante das Gralhas, Greta.", ...r1.leitura }, ESTADO) : null;
  t("a proposta é «Partir para Casa Alta», com a linha, e nunca parte sem o clique (não é direta)", p1 && p1.verbo === "Partir para Casa Alta" && p1.linhas.some((x) => /fica em Casa Alta/.test(x)) && !p1.direto);
  t("o cartão FECHADO já diz onde o sítio fica (`diz`, que a tela põe depois da frase)", p1 && p1.diz === "O Mirante das Gralhas fica em Casa Alta", p1 && p1.diz);
  const pPorNome = aPropostaDaFrase({ frase: "Vou para Casa Alta", viagem: { destino: "Casa Alta", dias: 1 } }, ESTADO);
  t("par: a partida pelo nome da cidade não ganha linha no cartão fechado", pPorNome && !pPorNome.diz);
  const r2 = porta("Sigo até a Ermida da Raposa para rezar");
  t("outro jeito, outra cidade: «Sigo até a Ermida da Raposa» → Pedra Funda", destino(r2) === "Pedra Funda", tipo(r2));
  const r3 = porta("Vou à Taverna do Javali Torto");
  t("o sítio de lá dito inteiro ganha do daqui que só casa por um pedaço («Javali»)", destino(r3) === "Casa Alta", tipo(r3));
  t("e o passo daqui também não o toma (lugarPedido com os de lá)", lugarPedido("vou à Taverna do Javali Torto", DAQUI, { cidades: CIDADES, outros: LONGE }) === null);
  t("par: «vou ao Javali Cego» é o daqui (nenhum cartão de partir)", destino(porta("Vou ao Javali Cego")) === "");
  t("par: «vou à taverna» (pelo tipo) nunca é a de outra cidade", destino(porta("Vou à taverna beber alguma coisa")) === "");
  const r4 = porta("Vamos ao Cais das Lontras", { fechadas: ["Rocha Negra"], travas: [{ nome: "Rocha Negra", lei: "", motivo: "a ponte caiu", dica: "", guardiao: false }] });
  t("o sítio numa cidade que a lei fecha: a recusa dita com o motivo, nunca o cartão", tipo(r4) === "recusa/fechado" && /a ponte caiu/.test(J(r4)), tipo(r4));
  const r5 = porta("Vamos à Torre do Lobo Manco, Greta.");
  t("o lugar que ninguém tem: a recusa dita («Torre do Lobo Manco»)", tipo(r5) === "recusa/desconhecido" && /Torre do Lobo Manco/.test(r5.linha), tipo(r5));
  t("par: o covil que o herói conhece não é «desconhecido»", tipo(porta("Vou até a Cripta do Vigia Cego")) !== "recusa/desconhecido");
  t("par: a pessoa conhecida não é lugar («vou até o Bento»)", tipo(porta("Vou até o Bento")) !== "recusa/desconhecido");
  t("par: o nome de gente que ninguém tem não vira «lugar» («vou até o Joaquim Pedreira»)", tipo(porta("Vou até o Joaquim Pedreira")) !== "recusa/desconhecido");
  t("par: a cidade conhecida pelo nome segue a régua de sempre («vou para Pedra Funda»)", destino(porta("Vou para Pedra Funda")) === "Pedra Funda");
}

sec("§5 a estrada de uma cidade");
{
  const r1 = porta("Greta, venha comigo: vamos sair de Vale Torto agora, pela estrada de Casa Alta.");
  t("«…pela estrada de Casa Alta» → «Partir para Casa Alta»", destino(r1) === "Casa Alta", tipo(r1));
  const r2 = porta("Pego o caminho para Pedra Funda antes da chuva");
  t("«pego o caminho para Pedra Funda» → Pedra Funda", destino(r2) === "Pedra Funda", tipo(r2));
  t("par: a estrada da cidade onde se está não é partida («ando pela estrada de Vale Torto»)", destino(porta("Ando pela estrada de Vale Torto")) === "");
}

sec("§6 vocativo e pergunta é fala");
{
  const pessoas = ["Greta", "Marta"];
  t("«Greta, chegamos a Casa Alta. O que ainda falta…?» é fala", aFalaQueNaoAnda("Greta, chegamos a Casa Alta. O que ainda falta para você descansar?", { pessoas }));
  t("«Marta, entramos na Forja Rubra. O que você vê?» é fala", aFalaQueNaoAnda("Marta, entramos na Forja Rubra. O que você vê?", { pessoas }));
  t("par: «Greta, venha comigo: vamos à feira. Você tem moedas?» propõe ir — anda", !aFalaQueNaoAnda("Greta, venha comigo: vamos à feira. Você tem moedas?", { pessoas }));
  t("par: sem pergunta não é esta régua («Greta, vamos à feira.»)", !aFalaQueNaoAnda("Greta, vamos à feira.", { pessoas }));
  t("par: o «vocativo» que não é ninguém não conta («Depois, entramos na forja. Quanto custa?»)", !aFalaQueNaoAnda("Depois, entramos na forja. Quanto custa?", { pessoas }));
  t("a porta não abre nada para a fala com vocativo e pergunta", porta("Greta, chegamos a Pedra Funda. O que ainda falta?") === null);
  t("par: a mesma ida sem a pergunta parte («Greta, vamos para Pedra Funda.»)", destino(porta("Greta, vamos para Pedra Funda.")) === "Pedra Funda");
}

sec("§7 procurar uma pessoa é paradeiro e caminho");
{
  const r1 = porta("Procuro o Bento para conversar sobre a encomenda");
  t("«Procuro o Bento…» (na Forja Rubra) → o cartão de ir até lá", tipo(r1) === "cartao/ausente", tipo(r1));
  const p1 = r1 ? aPropostaDaFrase({ frase: "Procuro o Bento para conversar", ...r1.leitura }, ESTADO) : null;
  t("a proposta é «Ir até a Forja Rubra», um cartão só (direto)", p1 && /Ir até a Forja Rubra/.test(p1.verbo) && p1.direto === true, p1 && p1.verbo);
  const r2 = porta("Procuro a Odete, preciso falar com ela");
  t("«Procuro a Odete» (na Ermida da Raposa, em Pedra Funda) → partir para Pedra Funda", destino(r2) === "Pedra Funda", tipo(r2));
  t("e o cartão diz onde ela anda", r2 && r2.leitura.viagem.linhas.some((x) => /Odete anda A Ermida da Raposa, em Pedra Funda/.test(x)), r2 && J(r2.leitura.viagem.linhas));
  t("quem está aqui: procurar é falar com ela, sem cartão («Procuro a Marta»)", porta("Procuro a Marta aqui na feira") === null);
  const noJavali = { lugar: { nome: "O Javali Cego", cidade: "Vale Torto", distancia: "dentro" }, presentes: ["Greta"] };
  t("quem mora no sítio onde o herói já está, sem estar na lista à vista: nenhum «Ir até» ao próprio sítio", porta("Procuro a Marta aqui dentro", noJavali) === null, tipo(porta("Procuro a Marta aqui dentro", noJavali)));
  t("par: a mesma Marta, com o herói na feira, é o cartão de ir ao Javali", tipo(porta("Procuro a Marta", { presentes: ["Greta"] })) === "cartao/ausente");
  t("quem ninguém sabe onde anda: não é desta porta («Procuro o Silvano»)", porta("Procuro o Silvano") === null);
  t("par: procurar COISA não é pessoa («Procuro ervas raras pelo chão da feira»)", porta("Procuro ervas raras pelo chão da feira") === null);
  const r3 = porta("Vou até a Forja Rubra procurar o Bento e falar com ele.");
  t("ir e procurar quem está lá: o cartão é o de ir até lá (nunca a busca)", r3 === null || tipo(r3) === "cartao/ausente", tipo(r3));
}

sec("§8 fora dos muros é fora da cidade");
{
  const papeis = { origem: { tipo: "lugar", cidade: "Vale Torto" } };
  const em = (lugar) => avaliarCondicao(["esta_em", "lugar:origem"], { estado: { cidadeAtual: "Vale Torto", lugar, jornada: null }, papeis });
  t("dentro dos muros, está na cidade", em({ nome: "A Forja Rubra", cidade: "Vale Torto", distancia: "dentro" }));
  t("fora dos muros (a orla), não está — «sair de Vale Torto» fecha", !em({ nome: "a casa do moleiro", cidade: "Vale Torto", distancia: "arredores" }));
  t("o lugar sem distância (o save antigo) continua dentro", em({ nome: "A Feira do Sino", cidade: "Vale Torto" }));
  t("sem lugar nenhum (as ruas), está na cidade", em(null));
  t("o sítio da orla continua a ser ele mesmo (estar na casa do moleiro)", avaliarCondicao(["esta_em", "lugar:moinho"], { estado: { cidadeAtual: "Vale Torto", lugar: { nome: "a casa do moleiro", cidade: "Vale Torto", distancia: "arredores" }, jornada: null }, papeis: { moinho: { tipo: "lugar", nome: "a casa do moleiro", cidade: "Vale Torto" } } }));
}

sec("§9 um cartão por movimento");
{
  const pP = aPropostaDaFrase({ frase: "Vou até a Forja Rubra", passo: { nome: "A Forja Rubra", onde: "dentro", minutos: 5, cidade: "Vale Torto" } }, ESTADO);
  t("o passo a pé é direto: o primeiro cartão já traz a distância", pP && pP.direto === true && pP.linhas.some((x) => /a pé/.test(x)), J(pP && pP.linhas));
  const pV = aPropostaDaFrase({ frase: "Vou para Casa Alta", viagem: { destino: "Casa Alta", dias: 1 } }, ESTADO);
  t("par: a estrada abre o veredito por extenso (não é direta)", pV && !pV.direto);
  const pC = aPropostaDaFrase({ frase: "compro a corda", compras: [{ fecha: true, total: 5, bolsa: 9, itens: [{ nome: "Corda", quantos: 1 }] }] }, ESTADO);
  t("par: a compra mostra o preço antes do clique (não é direta)", pC && !pC.direto);
  const pJ = aPropostaDaFrase({ frase: "vou à forja e compro a corda", passo: { nome: "A Forja Rubra", onde: "dentro", minutos: 5 }, compras: [{ fecha: true, total: 5, bolsa: 9, itens: [{ nome: "Corda", quantos: 1 }] }] }, ESTADO);
  t("par: o passo com outro efeito junto não é direto", pJ && !pJ.direto);
}

sec("§10 o determinismo e o lixo");
{
  t("a mesma frase dá a mesma saída", J(porta("Vamos ao Mirante das Gralhas")) === J(porta("Vamos ao Mirante das Gralhas")));
  t("o lixo não estoura", aPortaDoLugar(null) === null && aFalaQueNaoAnda(null) === false && oSitioPeloNome(null, null) === null && lugarPedido("", null, null) === null);
  t("sem `longe` no retrato, a porta segue como antes", destino(porta("Vamos ao Mirante das Gralhas", { longe: undefined })) === "");
}

console.log(`\nandar e procurar: ${bons} ok · ${maus} falhas`);
process.exit(maus ? 1 : 0);
