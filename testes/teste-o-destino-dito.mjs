/* ============================================================
   O DESTINO DITO (08/12, Pacote AJ do lote da 21.ª — a 29.ª sessão)
   Todo destino que a frase diz acaba na tela, e o quadro diz onde a quest está. As classes:
   §1 (AJ1) a ida dita pelo TIPO de lugar (motor/a-porta-do-lugar.js#oTipoDito, A_PORTA_DO_LUGAR.tipoDito): o sítio
       do tipo existe → o cartão de sempre (a porta cala, o passo responde); o tipo existe aqui sem sítio (as bancas
       abertas) ou é o do sítio onde o herói está → «aqui», e o outro pedido vai à porta dele; nada disso → a recusa
       dita, com o fato ao Narrador e o outro pedido «para depois». Os pares: cada caso sozinho e com uma segunda ação;
       a palavra do tipo que não é para-onde, e a de nome próprio, não decidem;
   §2 (AJ2) a ida resolvida passa na frente da luta que a lei abre (a-luta-que-a-lei-abre.js#aIdaPassaNaFrente), e a
       luta da frase de ir fica «para depois» (A_PORTA_DO_LUGAR.outroPedido); ir ATÉ o inimigo é ir à luta;
   §3 (AJ3) o passo em outra cidade diz onde e a que distância (onde-esta-o-passo.js#ondeEstaOPasso), na Torre e fora;
   §4 (AJ4) o reenvio leva a ficha da frase decidida (a-frase-do-sistema.js#aFichaDoReenvio);
   §5 (AJ5) o pronome do golpe não acha quem caiu (agressao.js#QUEM_CAIU_NAO_E_ALVO, livro-de-factos.js#osCaidosDoLivro),
       e sem alvo de pé vai a quem a lei põe aqui (oInimigoQueAFraseEnfrenta, pronomeSemAlvo).
   Frases e lugares novos, nenhum da sessão.
   ============================================================ */
import { aPortaDoLugar, oTipoDito, oPedidoQueValeAqui, oDestinoQueNaoECidade, asLinhasDoOutroPedido, asAcoesDaFraseDeIr, osOutrosPedidosDaFrase, aIdaRecusadaFechaOPedido, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aIdaPassaNaFrente, oInimigoQueAFraseEnfrenta, A_LUTA_QUE_A_LEI_ABRE } from "../src/a-luta-que-a-lei-abre.js";
import { guardiaoDoAndar } from "../src/lei-da-forma.js";
import { ondeEstaOPasso, ONDE_ESTA_O_PASSO } from "../src/onde-esta-o-passo.js";
import { aFichaDoReenvio, aFichaDoSistema, aFraseDecidida } from "../src/a-frase-do-sistema.js";
import { lerAgressao, aLinhaDoPronomeSemAlvo, QUEM_CAIU_NAO_E_ALVO } from "../src/agressao.js";
import { osCaidosDoLivro } from "../src/livro-de-factos.js";
import { oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------- os retratos (nomes que nenhuma sessão jogou) ---------- */
/* um patamar da Torre: uma banca aberta, nenhum sítio dentro, um santuário nos arredores */
const PATAMAR = { cidade: "Andar 7 — do Sal", lugar: null, foraDosMuros: false,
  sitios: [{ nome: "a ermida do degrau partido", tipo: "capela", onde: "arredores" }],
  bancas: ["O Prego Torto"], bancasDaCidade: ["O Prego Torto"], mapa: { cidades: [{ nome: "Andar 7 — do Sal", z: 7 }] } };
/* o mesmo patamar sem banca nenhuma */
const VAZIO = { ...PATAMAR, bancas: [], bancasDaCidade: [] };
/* uma cidade de terras abertas: mercado, estalagem e cais com sítio; nada de arena */
const VILA = { cidade: "Vau das Garças", lugar: null, foraDosMuros: false,
  sitios: [{ nome: "Feira do Junco", tipo: "mercado", minutos: 5 }, { nome: "A Lontra Sonolenta", tipo: "taverna", minutos: 3 }, { nome: "Cais Velho", tipo: "docas", minutos: 7 }],
  bancas: [], bancasDaCidade: ["Tenda da Ruiva"], mapa: { cidades: [{ nome: "Vau das Garças" }] } };
const NA_TAVERNA = { ...VILA, lugar: { nome: "A Lontra Sonolenta", tipo: "taverna" } };
const FORA = { ...VILA, sitios: VILA.sitios.filter((s) => s.tipo !== "mercado"), foraDosMuros: true, lugar: { nome: "o moinho da curva", tipo: "moinho", distancia: "fora" } };
const porta = (f, L) => aPortaDoLugar({ frase: f, lugar: L }) || {};

sec("§1 a ida dita pelo tipo de lugar acaba na tela (a-porta-do-lugar.js#oTipoDito)");
/* o leitor do tipo */
t("«até a feira» é o tipo mercado, dito como o jogador escreveu", (oTipoDito("vou até a feira") || {}).tipos?.includes("mercado") && oTipoDito("vou até a feira").dita === "feira", oTipoDito("vou até a feira"));
t("o acento sobrevive na palavra dita («cemitério»)", (oTipoDito("sigo para o cemitério") || {}).dita === "cemitério", oTipoDito("sigo para o cemitério"));
/* o leitor do tipo lê só a oração de ir que a porta lhe dá (a família mover): a frase que só fala do lugar nunca chega
   a ele — por isso o par se prova na porta, e não no leitor solto («que a feira» parece «à feira» para a preposição) */
t("a palavra do tipo que não é ida não decide («a feira estava cheia», «a taverna fechou»)", aPortaDoLugar({ frase: "Lembro que a feira estava cheia.", lugar: VAZIO }) === null && aPortaDoLugar({ frase: "Conto a ele que a taverna fechou.", lugar: VAZIO }) === null);
t("a palavra do tipo em nome próprio é das outras portas («até a Forja Velha»)", oTipoDito("vou até a Forja Velha") === null);
t("a palavra mais longa ganha («casa de banhos» não é só «banhos»)", (oTipoDito("vou até a casa de banhos") || {}).palavra === "casa de banhos");
t("lixo não lança", oTipoDito(null) === null && oTipoDito("") === null && oTipoDito(42) === null);

/* o tipo que existe aqui sem sítio próprio */
const r1 = porta("Corro até o bazar e compro um odre.", PATAMAR);
t("bazar com banca aberta e sem sítio: «aqui», com a linha das bancas", r1.caminho === "aqui" && /O Prego Torto/.test(r1.linha) && /aqui mesmo/.test(r1.linha), r1);
t("…e o outro pedido vai à porta dele no mesmo turno (oPedidoQueValeAqui)", J(oPedidoQueValeAqui("Corro até o bazar e compro um odre.", PATAMAR)) === J(["compro um odre"]));
const r1b = porta("Vou ao mercado.", PATAMAR);
t("o mesmo tipo sozinho: «aqui», sem outro pedido", r1b.caminho === "aqui" && !(r1b.outros || []).length, r1b);
t("o envelope de cidade não dispara para o tipo dito", oDestinoQueNaoECidade("Corro até o bazar e compro um odre.", PATAMAR) === "tipo");

/* o tipo que não existe aqui: a recusa dita */
const r2 = porta("Vou até a estalagem e peço uma cama.", PATAMAR);
t("estalagem sem sítio nem presença: a recusa dita, com «Isto não aconteceu»", r2.caminho === "recusa" && /Não há estalagem/.test(r2.linha) && /Isto não aconteceu/.test(r2.linha), r2);
t("…com o fato de ferro ao Narrador (o lugar desconhecido, e o herói não se move)", r2.fato && r2.fato.qual === "lugarDesconhecido" && /NÃO me moveu/.test(oEnvelopeDoCaminho(r2.fato.qual, r2.fato.dados)), r2.fato);
t("…e o outro pedido «para depois», dito e vetado", J(asLinhasDoOutroPedido(r2)) === J([A_PORTA_DO_LUGAR.outroPedido.linha.replace("{X}", "peço uma cama")]) && /não aconteceu/.test(asLinhasDoOutroPedido(r2, "veto")[0]), asLinhasDoOutroPedido(r2));
t("a recusa não deixa o outro pedido ir à porta dele (nada a fazer aqui)", J(oPedidoQueValeAqui("Vou até a estalagem e peço uma cama.", PATAMAR)) === "[]");
t("…e fecha a troca da frase inteira (a porta da troca não o executa calada)", aIdaRecusadaFechaOPedido("Vou até a estalagem e peço uma cama.", PATAMAR) === true);
t("a ida recusada sem outro pedido não fecha nada; o «aqui» e o cartão também não", aIdaRecusadaFechaOPedido("Vou até a estalagem.", PATAMAR) === false
  && aIdaRecusadaFechaOPedido("Corro até o bazar e compro um odre.", PATAMAR) === false && aIdaRecusadaFechaOPedido("Vou até o mercado e compro sal.", VILA) === false && aIdaRecusadaFechaOPedido(null, null) === false);
t("o nome que ninguém tem, com outro pedido, fecha igual (a classe é a recusa, não o tipo)", aIdaRecusadaFechaOPedido("Vou até a Torre das Nove Gralhas e compro uma vela.", VAZIO) === true);
const r2b = porta("Vou até o mercado.", VAZIO);
t("o mercado sem banca nenhuma: a recusa", r2b.caminho === "recusa" && /Não há mercado/.test(r2b.linha), r2b);
t("a cidade sem nome no retrato recusa sem inventar um", /por aqui/.test(porta("Vou até o mercado.", { ...VAZIO, cidade: "" }).linha || ""), porta("Vou até o mercado.", { ...VAZIO, cidade: "" }));

/* o sítio do tipo existe: o cartão é do passo de sempre (a porta cala) */
t("o tipo com sítio aqui (a feira da vila): a porta cala, o passo responde", aPortaDoLugar({ frase: "Vou até o mercado e compro sal.", lugar: VILA }) === null);
t("o tipo com sítio nos arredores (o santuário do patamar): idem", aPortaDoLugar({ frase: "Vou ao templo e peço uma bênção.", lugar: PATAMAR }) === null);
const r3 = porta("Vou até a taverna e peço um caldo.", NA_TAVERNA);
t("o tipo do sítio onde o herói já está: «aqui», e o pedido vale sozinho", r3.caminho === "aqui" && J(oPedidoQueValeAqui("Vou até a taverna e peço um caldo.", NA_TAVERNA)) === J(["peço um caldo"]), r3);
const r4 = porta("Vou até a arena e aposto uma moeda.", VILA);
t("terras abertas, o tipo que a vila não tem (arena): a recusa", r4.caminho === "recusa" && /Não há arena que você conheça em Vau das Garças/.test(r4.linha), r4);
const r5 = porta("Vou até o mercado.", FORA);
t("fora dos muros, a banca da cidade não atende daqui: a recusa de sempre (banca.fora)", r5.caminho === "recusa" && /Tenda da Ruiva atende dentro dos muros/.test(r5.linha), r5);
/* o chão aberto do povoado */
t("«até a praça» fora de qualquer sítio é aqui (nunca a recusa)", porta("Vou até a praça.", VAZIO).caminho === "aqui");
t("«até a praça» de dentro de um sítio não se decide aqui (nunca a recusa)", porta("Vou até a praça.", { ...VAZIO, lugar: { nome: "o poço seco", tipo: "poco" } }).caminho !== "recusa");
/* os pares que não são desta regra */
t("a compra que diz onde («compro sal no mercado») não é ida", aPortaDoLugar({ frase: "Compro sal no mercado.", lugar: VAZIO }) === null);
t("o nome próprio que ninguém tem continua a recusa do nome (não a do tipo)", porta("Vou até a Torre das Nove Gralhas.", VAZIO).tipo === "desconhecido", porta("Vou até a Torre das Nove Gralhas.", VAZIO));
t("a banca dita pelo nome continua «atende aqui mesmo»", porta("Vou até o Prego Torto.", PATAMAR).tipo === "banca");
t("na estrada, nada disto (as portas da estrada mandam)", aPortaDoLugar({ frase: "Vou até o mercado.", lugar: { ...VAZIO, jornada: { de: "A", para: "B", estado: "concluida" } } }) === null);
t("a tabela diz a presença pela estrutura (o mercado, pelas bancas)", A_PORTA_DO_LUGAR.tipoDito.presenca.mercado.aqui === "bancas" && A_PORTA_DO_LUGAR.tipoDito.fato === "lugarDesconhecido");

sec("§2 a ida resolvida passa na frente da luta que a lei abre (a-luta-que-a-lei-abre.js#aIdaPassaNaFrente)");
const MAPA = { cidades: [{ nome: "Andar 1 — da Lama", z: 1 }, { nome: "Andar 2 — dos Sinos", z: 2 }, { nome: "Andar 3 — do Vidro", z: 3 }], rotas: [] };
const GENERO = "Fantasia medieval";
const SEM = (() => { for (let i = 0; i < 400; i++) { const s = `teste-aj|${i}`; const g = guardiaoDoAndar(s, MAPA, GENERO, "Andar 1 — da Lama"); if (g && g.nomeCurto !== g.especie) return s; } return "teste-aj|0"; })();
const W = { molde: "torre", semente: SEM, mapa: MAPA, forma: { v: 1, vencidos: {} }, lex: null, genero: GENERO };
const G = guardiaoDoAndar(SEM, MAPA, GENERO, "Andar 1 — da Lama");
const NOME = G.nomeCurto || G.nome.split(",")[0];
const AQUI = { cidade: "Andar 1 — da Lama" };
const achado = oInimigoQueAFraseEnfrenta(W, AQUI, { frase: `Volto para a estalagem e enfrento ${NOME}.` });
t("a frase de ir e lutar contra o guardião é lida como luta da lei", !!achado, NOME);
const acoes = asAcoesDaFraseDeIr(`Volto para a estalagem e enfrento ${NOME}.`, {});
t("as ações da frase com a família do ouvido (mover e lutar)", acoes.some((a) => a.familia === "mover") && acoes.some((a) => a.familia === "lutar"), acoes);
t("com a ida resolvida (cartão ou recusa), a ida passa na frente", !!aIdaPassaNaFrente(achado, acoes, { idaResolvida: true }));
t("sem a ida resolvida, a luta abre como sempre", aIdaPassaNaFrente(achado, acoes, { idaResolvida: false }) === null);
const acoesAte = asAcoesDaFraseDeIr(`Vou até ${NOME} e parto para cima dele.`, {});
t("ir ATÉ o próprio inimigo é ir à luta (a ida não passa na frente)", aIdaPassaNaFrente(achado, acoesAte, { idaResolvida: true }) === null, acoesAte);
t("a luta da frase de ir fica «para depois» (a família lutar está no outro pedido)", A_PORTA_DO_LUGAR.outroPedido.familias.includes("lutar")
  && asLinhasDoOutroPedido({ outros: osOutrosPedidosDaFrase(`Volto para a estalagem e enfrento ${NOME}.`, {}) }).some((l) => /fica para depois/.test(l) && new RegExp(NOME.split(" ")[0]).test(l)));
t("a luta que o ouvido não parte da oração de ir não fica para trás calada (abre como sempre)", aIdaPassaNaFrente(achado, [{ trecho: `Sigo para a estalagem e desafio ${NOME} para um duelo`, familia: "mover" }], { idaResolvida: true }) === null);
t("lixo não lança", aIdaPassaNaFrente(null, null, null) === null && aIdaPassaNaFrente(achado, "x", { idaResolvida: true }) === null);
t("a tabela diz a família da ida", A_LUTA_QUE_A_LEI_ABRE.move === "mover");

sec("§3 o passo em outra cidade diz onde e a que distância (onde-esta-o-passo.js)");
const MAPA_T = { cidades: [{ nome: "Andar 3 — do Vidro", z: 3 }, { nome: "Andar 31 — da Cinza", z: 31 }, { nome: "Andar 4 — do Fumo", z: 4 }, { nome: "Andar 1 — da Lama", z: 1 }] };
t("na Torre, a pessoa do passo vinte e oito andares acima", ondeEstaOPasso({ quem: [{ nome: "Odila", cidade: "Andar 31 — da Cinza" }] }, { cidade: "Andar 3 — do Vidro", mapa: MAPA_T }) === "Odila está em Andar 31 — da Cinza, 28 andares acima");
t("um andar acima, no singular", /1 andar acima$/.test(ondeEstaOPasso({ quem: [{ nome: "Odila", cidade: "Andar 4 — do Fumo" }] }, { cidade: "Andar 3 — do Vidro", mapa: MAPA_T })));
t("abaixo também se diz", /2 andares abaixo$/.test(ondeEstaOPasso({ lugares: [{ nome: "O Fosso Raso", cidade: "Andar 1 — da Lama" }] }, { cidade: "Andar 3 — do Vidro", mapa: MAPA_T })));
const MAPA_A = { cidades: [{ nome: "Vau das Garças" }, { nome: "Pedra Alta" }, { nome: "Cova Funda" }], rotas: [{ de: "Pedra Alta", para: "Vau das Garças", dias: 1.5 }] };
t("em terras abertas, os dias da estrada direta", ondeEstaOPasso({ lugares: [{ nome: "O Celeiro Torto", cidade: "Pedra Alta" }] }, { cidade: "Vau das Garças", mapa: MAPA_A }) === "O Celeiro Torto fica em Pedra Alta, a 1,5 dias de estrada");
t("sem estrada direta, só o lugar (nunca uma distância inventada)", ondeEstaOPasso({ quem: [{ nome: "Brandt", cidade: "Cova Funda" }] }, { cidade: "Vau das Garças", mapa: MAPA_A }) === "Brandt está em Cova Funda");
t("uma parte do passo aqui: o quadro não aponta para longe", ondeEstaOPasso({ quem: [{ nome: "Brandt", cidade: "Cova Funda" }], lugares: [{ nome: "O Celeiro", cidade: "Vau das Garças" }] }, { cidade: "Vau das Garças", mapa: MAPA_A }) === "");
t("parte sem cidade sabida: nada (o sistema não chuta)", ondeEstaOPasso({ quem: [{ nome: "Brandt" }] }, { cidade: "Vau das Garças", mapa: MAPA_A }) === "");
t("na estrada (sem cidade), nada; lixo não lança", ondeEstaOPasso({ quem: [{ nome: "Brandt", cidade: "Cova Funda" }] }, { cidade: "" }) === "" && ondeEstaOPasso(null, null) === "");
t("o texto sai da tabela", ONDE_ESTA_O_PASSO.pessoa.includes("{C}") && ONDE_ESTA_O_PASSO.andares.acima.includes("{K}"));

sec("§4 o reenvio leva a ficha da frase decidida (a-frase-do-sistema.js#aFichaDoReenvio)");
const fichaE = aFichaDoSistema("encruzilhada", "Entregar a lanterna ao velho do farol.");
t("a mesma frase volta com a mesma ficha (e segue decidida)", aFichaDoReenvio(fichaE, "Entregar a lanterna ao velho do farol.") === fichaE && aFraseDecidida(aFichaDoReenvio(fichaE, "Entregar a lanterna ao velho do farol."), "Entregar a lanterna ao velho do farol."));
t("a caixa e a pontuação não mudam a frase", aFichaDoReenvio(fichaE, "entregar a lanterna ao velho do farol") === fichaE);
t("outra frase escrita no lugar segue livre", aFichaDoReenvio(fichaE, "Vou embora.") === null);
t("sem ficha, sem frase ou lixo: null", aFichaDoReenvio(null, "x") === null && aFichaDoReenvio(fichaE, "") === null && aFichaDoReenvio("x", "x") === null);

sec("§5 o pronome do golpe não acha quem caiu (agressao.js#QUEM_CAIU_NAO_E_ALVO)");
const livro = { pessoas: { "npc|Lobo Cinzento": { nome: "Lobo Cinzento", derrotado: { dia: 1, como: "rendido" } }, "npc|Tia Nora": { nome: "Tia Nora", visto: { dia: 1 } }, "npc|Corvo": { nome: "Corvo", derrotado: { dia: 2, como: "morto" } } } };
const caidos = osCaidosDoLivro(livro);
t("quem caiu, pelo nome, com o como (morto ou poupado)", J(caidos.map((x) => [x.nome, x.como])) === J([["Lobo Cinzento", "rendido"], ["Corvo", "morto"]]), caidos);
t("o livro vazio ou lixo: []", J(osCaidosDoLivro(null)) === "[]" && J(osCaidosDoLivro({ pessoas: 3 })) === "[]");
const presentes = [{ nome: "Lobo Cinzento", relacao: "inimigo" }, { nome: "Tia Nora", relacao: "neutra" }];
const recentes = ["Olho para o Lobo Cinzento, caído no chão."];
const antes = lerAgressao("Ataco ele com a lança.", { presentes, grupo: [], recentes, mostrado: [] });
t("sem a lista de caídos, o pronome acha o último citado (o de sempre)", antes && antes.tipo === "agressao" && antes.nome === "Lobo Cinzento", antes);
const depois = lerAgressao("Ataco ele com a lança.", { presentes, grupo: [], recentes, mostrado: [], caidos: caidos.map((x) => x.nome) });
t("com quem caiu fora, o pronome não o acha: sem alvo, por pronome", depois && depois.tipo === "semAlvoConhecido" && depois.porPronome === true, depois);
t("…e a tela pergunta contra quem (há gente de pé: o nome)", aLinhaDoPronomeSemAlvo(depois) === QUEM_CAIU_NAO_E_ALVO.linhas.quem, aLinhaDoPronomeSemAlvo(depois));
const so = lerAgressao("Ataco ele com a lança.", { presentes: [presentes[0]], grupo: [], recentes, mostrado: [], caidos: ["Lobo Cinzento"] });
t("só o caído à vista: «não há ninguém de pé»", aLinhaDoPronomeSemAlvo(so) === QUEM_CAIU_NAO_E_ALVO.linhas.ninguem, so);
const peloNome = lerAgressao("Ataco o Lobo Cinzento com a lança.", { presentes, grupo: [], recentes, mostrado: [], caidos: ["Lobo Cinzento"] });
t("pelo nome nada muda (atacar quem se rendeu é escolha do jogador)", peloNome && peloNome.tipo === "agressao" && peloNome.nome === "Lobo Cinzento", peloNome);
const hostil = lerAgressao("Ataco ele.", { presentes: [{ nome: "Lobo Cinzento", relacao: "inimigo" }, { nome: "Javali Preto", relacao: "inimigo" }], grupo: [], recentes: [], mostrado: [], caidos: ["Lobo Cinzento"] });
t("o único hostil DE PÉ é o alvo do pronome", hostil && hostil.tipo === "agressao" && hostil.nome === "Javali Preto", hostil);
t("a linha só vale para o pronome sem alvo", aLinhaDoPronomeSemAlvo(peloNome) === "" && aLinhaDoPronomeSemAlvo(null) === "");
/* sem alvo de pé, o pronome vai a quem a lei põe aqui */
t("«ataco ele» sem alvo de pé: é quem a lei põe aqui", !!oInimigoQueAFraseEnfrenta(W, AQUI, { frase: "Ataco ele com a lança.", pronomeSemAlvo: true }));
t("…mas com alvo de pé na cena, não (o pronome é de quem se falava)", oInimigoQueAFraseEnfrenta(W, AQUI, { frase: "Ataco ele com a lança.", pronomeSemAlvo: false }) === null);
t("o pronome sem gesto de luta não abre («falo com ele»)", oInimigoQueAFraseEnfrenta(W, AQUI, { frase: "Falo com ele.", pronomeSemAlvo: true }) === null);
t("fora da Torre, ninguém", oInimigoQueAFraseEnfrenta({ ...W, molde: "terras" }, AQUI, { frase: "Ataco ele.", pronomeSemAlvo: true }) === null);

console.log(`\n${ok} ok, ${xx} falhas`);
if (xx) process.exit(1);
