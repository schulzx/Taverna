/* O QUE O JOGO MOSTRA, O JOGO CONHECE (05/12/2026, Pacote Z do lote da 21.ª, a 26.ª sessão jogada)

   A 26.ª mediu quatro classes em que o sistema calou, mentiu ou deixou a prosa mentir:
     · Y2 — o nome de uma banca que o painel do Mercado mostra («A Bigorna de Ferro») ouviu «Você não conhece nenhum
       lugar chamado…»: a porta do lugar não conhecia as bancas;
     · Y3 — «Onde encontro Dagon? Quero ir falar com ele» e «vou atrás dele»: o pronome não chegava à pessoa, e o
       aviso «destino não reconhecido» disparava falso;
     · Y4 — «Vou ao Prego Amargo e digo ao dono: fico com a armadura…»: nem cartão, nem proposta, nem recusa;
     · Y7 — com a compra recusada, a fala «o senhor pagou a metade» passava pelo conferente.

   Os casos daqui são INÉDITOS (outro mundo, outros nomes, outras maneiras de dizer), com os pares que separam os
   dois lados: o nome que a tela mostra × o que ninguém tem; a pessoa na mesma frase × na anterior × no passo × em
   lugar nenhum; o pronome de pessoa × o de coisa; o lugar daqui × o de agora; o dinheiro que muda de mão × o de que
   só se fala.
   §1 as tabelas
   §2 Y2 — todo nome que a tela mostra é destino que a porta conhece (a prova por lista)
   §3 Y3 — o pronome chega à pessoa; o aviso de destino não é para gente
   §4 Y4 — ir e trocar: o outro pedido vale aqui, ou fica para depois, dito
   §5 Y7 — sob recusa, nenhum dinheiro muda de mão na prosa
   §6 os miúdos: a contração do paradeiro; quem está em cena não se procura
   §7 o determinismo e o lixo */
import { aPortaDoLugar, A_PORTA_DO_LUGAR, aBancaDaOracao, oPronomeDeDestino, aPessoaDoPronome, oPedidoQueValeAqui, osOutrosPedidosDaFrase,
  oDestinoQueNaoECidade, asLinhasDoOutroPedido } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase } from "../src/motor/a-proposta-da-frase.js";
import { oDinheiroQueMudaDeMao, podarAEntradaNaMao, O_CONFERENTE } from "../src/motor/o-conferente-da-prosa.js";
import { linhaDaProcura } from "../src/procura.js";
import { asPropostasDaAbertura } from "../src/propostas-da-abertura.js";
let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------------- um mundo que nenhuma sessão jogou ---------------- */
const MAPA = { cidades: [{ nome: "Pedra Alta", x: 10, y: 10 }, { nome: "Brejo Fundo", x: 60, y: 10 }, { nome: "Sal do Norte", x: 10, y: 70 }], rotas: [] };
const SITIOS = [
  { nome: "O Forno da Viúva", onde: "dentro", minutos: 4 },
  { nome: "A Ponte dos Enforcados", onde: "dentro", minutos: 6 },
  { nome: "A Capela do Musgo", onde: "dentro", minutos: 3 },
  { nome: "O Vau das Lontras", onde: "arredores", minutos: 25 },
];
const LONGE = [{ nome: "O Moinho das Corujas", cidade: "Brejo Fundo" }, { nome: "A Lanterna Rachada", cidade: "Sal do Norte" }];
const BANCAS = ["A Agulha Cega", "O Martelo Surdo", "A Botica do Corvo Branco"];
const ESTADO = { npcs: {
  i: { nome: "Iselda Mão-Fria", local: "A Ponte dos Enforcados" },
  b: { nome: "Bram Cinzento", local: "O Moinho das Corujas, Brejo Fundo" },
  r: { nome: "Rosalva", local: "O Forno da Viúva" },
}, passos: [] };
const L0 = {
  cidade: "Pedra Alta", lugar: { nome: "A Capela do Musgo", cidade: "Pedra Alta", distancia: "dentro" }, mapa: MAPA,
  sitios: SITIOS, longe: LONGE, bancas: BANCAS, bancasDaCidade: BANCAS,
  conhecidos: ["Iselda Mão-Fria", "Bram Cinzento", "Corvino", "Rosalva"], presentes: [], estado: ESTADO, anteriores: [],
};
const L = (mais) => ({ ...L0, ...(mais || {}) });
const porta = (frase, mais) => aPortaDoLugar({ frase, lugar: L(mais) });
const tipo = (r) => (r ? `${r.caminho}/${r.tipo}` : "null");

sec("§1 as tabelas");
{
  const P = A_PORTA_DO_LUGAR;
  t("a banca tem as linhas (aqui e fora dos muros), com o nome e a cidade", /\{B\}/.test(P.banca.aqui) && /\{B\}/.test(P.banca.fora) && /\{C\}/.test(P.banca.fora));
  t("o pronome tem os destinos, o gênero e a pergunta", P.pronome.destino.length >= 4 && P.pronome.genero.ele === "m" && P.pronome.genero.dela === "f" && /quem/.test(P.pronome.pergunta));
  t("as linhas novas são PT-BR («você», nunca «tu»)", ![P.banca.aqui, P.banca.fora, P.pronome.pergunta].some((x) => /\btu\b|\bteu\b|\btua\b/i.test(x)) && /você/.test(P.pronome.pergunta));
  t("as linhas novas não falam do sistema", ![P.banca.aqui, P.banca.fora, P.pronome.pergunta].some((x) => /sistema|cart[aã]o|porta|pauta/i.test(x)));
  const D = O_CONFERENTE.dinheiroSobRecusa;
  t("o conferente tem a régua do dinheiro sob recusa (verbos, a parte, o particípio, a trava)", D.paga.includes("pagou") && D.parte.includes("metade") && D.pago instanceof RegExp && D.trava.includes("nao"));
}

sec("§2 Y2 — todo nome que a tela mostra é destino que a porta conhece (a prova por lista)");
{
  const naoDesconhecido = (r) => !(r && r.tipo === "desconhecido");
  const listas = {
    "sítios daqui": SITIOS.map((s) => s.nome),
    "bancas abertas": BANCAS,
    "sítios de outra cidade": LONGE.map((s) => s.nome),
    "cidades": MAPA.cidades.map((c) => c.nome).filter((c) => c !== "Pedra Alta"),
  };
  for (const [qual, nomes] of Object.entries(listas)) {
    const falhas = nomes.filter((n) => !naoDesconhecido(porta(`Vou até ${n.replace(/^(O|A) /, (m) => m.toLowerCase())}.`)));
    t(`${qual}: nenhum nome da lista ouve «não conhece»`, !falhas.length, falhas.join(", "));
  }
  /* sem artigo, e com outro verbo de ir */
  t("«Sigo até Martelo Surdo comprar pregos» (sem artigo) também conhece a banca", tipo(porta("Sigo até Martelo Surdo comprar pregos")) === "aqui/banca");
  const r = porta("Vamos à Agulha Cega ver as linhas de seda.");
  t("a banca aberta aqui: «aqui», com a linha que diz que ela atende onde o herói está", tipo(r) === "aqui/banca" && /A Agulha Cega atende aqui/.test(r.linha), J(r && r.linha));
  t("pela cabeça do nome, depois da preposição de rumo («vou até a Botica»)", tipo(porta("Vou até a Botica ver os unguentos")) === "aqui/banca");
  t("a cabeça que duas bancas teriam não se adivinha (aBancaDaOracao)", aBancaDaOracao("vou até a Agulha", ["A Agulha Cega", "A Agulha de Prata"]) === "");
  const fora = porta("Vou até o Martelo Surdo.", { bancas: [], foraDosMuros: true, lugar: { nome: "O Vau das Lontras", cidade: "Pedra Alta", distancia: "perto" } });
  t("fora dos muros, a banca da cidade é a recusa dita (onde atende), com o veto, e não «não conhece»", tipo(fora) === "recusa/banca" && /dentro dos muros de Pedra Alta/.test(fora.linha) && /não aconteceu/.test(fora.veto || ""), J(fora));
  t("o par: o nome que ninguém tem continua a recusa «não conhece»", porta("Vou até a Torre do Corvo Coxo.").tipo === "desconhecido");
  t("o par: a banca que só existe noutra campanha (fora das listas) não é banca", tipo(porta("Vou até a Bigorna de Ferro.", { bancas: [], bancasDaCidade: [] })) === "recusa/desconhecido");
  t("a banca que também é sítio: o sítio manda (o cartão de ir é das outras portas)", porta("Vou até o Forno da Viúva.", { bancas: ["O Forno da Viúva"] }) === null);
  t("o aviso de destino não reconhecido não é para banca", oDestinoQueNaoECidade("Vou até a Agulha Cega", L()) === "banca");
  t("nem para um sítio que o jogo mostra", oDestinoQueNaoECidade("Vou ao Forno da Viúva", L()) === "sitio");
  t("e continua a valer para o destino que não é nada disso", oDestinoQueNaoECidade("Vou para Ventania Seca", L()) === "");
}

sec("§3 Y3 — o pronome chega à pessoa");
{
  t("o pronome de destino: atrás dele, até ela, falar com ele, encontrá-la", !!oPronomeDeDestino("vou atrás dele") && !!oPronomeDeDestino("sigo até ela") && !!oPronomeDeDestino("quero ir falar com ele") && !!oPronomeDeDestino("preciso encontrá-la agora"));
  t("o par: «vou com ele até a ponte» não é pronome de destino (ele vai junto)", !oPronomeDeDestino("vou com ele até a ponte"));
  /* (1) a pessoa nomeada antes na mesma frase */
  const r1 = porta("Onde anda Iselda Mão-Fria? Quero ir falar com ela antes do anoitecer.");
  t("(1) a mesma frase: a pessoa nomeada antes — o cartão de ir até onde ela está", tipo(r1) === "cartao/ausente" && r1.leitura.ausente.nome === "Iselda Mão-Fria", tipo(r1));
  const r1b = porta("Ouvi falar de Bram Cinzento. Vou atrás dele.");
  t("(1) a pessoa de outra cidade: o cartão de partir, com onde ela anda", tipo(r1b) === "cartao/viagem" && r1b.leitura.viagem.destino === "Brejo Fundo", tipo(r1b));
  /* (2) a pessoa de quem a frase anterior perguntou */
  const r2 = porta("Vou atrás dele.", { anteriores: ["Onde está Bram Cinzento?"] });
  t("(2) a frase anterior: a única pessoa de quem ela falou", tipo(r2) === "cartao/viagem" && r2.leitura.viagem.destino === "Brejo Fundo", tipo(r2));
  const r2b = porta("Vou atrás dele.", { anteriores: ["Onde estão Bram Cinzento e Iselda Mão-Fria?"] });
  t("(2) duas pessoas na anterior: o gênero desempata («dele» → Bram)", tipo(r2b) === "cartao/viagem", tipo(r2b));
  t("(2) a anterior igual à frase de agora não conta (é a própria)", tipo(porta("Vou atrás dele.", { anteriores: ["Vou atrás dele."] })) === "pergunta/destino");
  /* (3) a pessoa do passo aberto */
  const passo = { candidatos: { pessoa: [{ nome: "Rosalva" }] } };
  const r3 = porta("Vou ao encontro dela.", { estado: { ...ESTADO, passos: [passo] } });
  t("(3) o passo aberto com uma pessoa só: é ela", tipo(r3) === "cartao/ausente" && r3.leitura.ausente.nome === "Rosalva", tipo(r3));
  const r3b = porta("Vou ao encontro dela.", { estado: { ...ESTADO, passos: [{ candidatos: { pessoa: [{ nome: "Rosalva" }, { nome: "Iselda Mão-Fria" }] } }] } });
  t("(3) duas pessoas no passo: ninguém se adivinha — a pergunta", tipo(r3b) === "pergunta/destino" && /Atrás de quem/.test(r3b.linha), tipo(r3b));
  /* nenhuma */
  const r4 = porta("Vou atrás dele.");
  t("nenhuma pessoa a quem chegar: a pergunta («atrás de quem?»), nunca o silêncio", tipo(r4) === "pergunta/destino" && r4.escolha === null);
  t("o par: com alguém em cena, o «ele» é da conversa (o ouvido decide): nada desta porta", porta("Vou atrás dele.", { presentes: ["Tobias"] }) === null);
  t("o par: o clítico sem pessoa pode ser uma coisa («deixei o mapa no forno; vou buscá-lo»): nada, nem pergunta", porta("Esqueci o mapa; vou buscá-lo.") === null);
  t("o pronome de coisa com a coisa antes, e uma pessoa citada antes dela, não é o «ele» da pessoa (sem verbo de ir até alguém)", porta("Iselda deixou o cesto aqui; vou levá-lo comigo.") === null);
  t("a pessoa já em cena: falar, sem cartão", porta("Onde está Tobias? Vou falar com ele.", { presentes: ["Tobias"], conhecidos: [...L0.conhecidos, "Tobias"] }) === null);
  t("a pessoa que ninguém sabe onde anda: nada desta porta (o balanço diz)", porta("Onde se meteu o Corvino? Vou atrás dele.") === null);
  /* o mesmo caminho de quem diz o nome */
  const nome = porta("Vou atrás de Iselda Mão-Fria.");
  t("pelo nome com a locução («atrás de X») é o mesmo cartão do pronome", tipo(nome) === "cartao/ausente" && nome.leitura.ausente.nome === "Iselda Mão-Fria");
  const falar = porta("Quero ir falar com Bram Cinzento.");
  t("«ir falar com X» noutra cidade é o mesmo cartão de partir", tipo(falar) === "cartao/viagem" && falar.leitura.viagem.destino === "Brejo Fundo");
  t("o lugar nomeado na mesma oração manda (não a pessoa)", porta("Vou à Ponte dos Enforcados falar com ele.", { anteriores: ["Onde está Bram Cinzento?"] }) === null);
  t("aPessoaDoPronome diz quem: a mesma frase", J(aPessoaDoPronome("vou atrás dela", "Rosalva sumiu; vou atrás dela", L())) === J({ nome: "Rosalva" }));
  t("o aviso de destino não reconhecido não é para gente (pronome e nome)", oDestinoQueNaoECidade("Quero ir falar com ele ainda hoje", L()) === "pessoa" && oDestinoQueNaoECidade("Vou atrás de Corvino", L()) === "pessoa");
  t("a pergunta continua pergunta: «Vamos à Ponte dos Enforcados?» não vira cartão nem recusa", porta("Vamos à Ponte dos Enforcados?") === null);
}

sec("§4 Y4 — ir e trocar na mesma frase");
{
  const v1 = oPedidoQueValeAqui("Vou à Agulha Cega e peço ao dono: fico com o carretel de linha pelo preço da tabuleta.", L());
  t("a banca aqui: o outro pedido vale sozinho (as orações que não são o ir)", v1.some((x) => /fico com o carretel/.test(x)) && !v1.some((x) => /^Vou/.test(x)), J(v1));
  const v2 = oPedidoQueValeAqui("Compro duas agulhas e depois vou até o Martelo Surdo.", L());
  t("na outra ordem também (a troca antes do ir)", v2.some((x) => /Compro duas agulhas/.test(x)), J(v2));
  const v3 = oPedidoQueValeAqui("Vou à Capela do Musgo e acendo uma vela.", L());
  t("o sítio onde o herói já está: o outro pedido vale sozinho", v3.some((x) => /acendo uma vela/.test(x)), J(v3));
  t("o par: o sítio daqui que não é o de agora não vale «aqui» (é caminho)", oPedidoQueValeAqui("Vou ao Forno da Viúva e compro um pão.", L()).length === 0);
  const ou = osOutrosPedidosDaFrase("Vou ao Forno da Viúva e compro um pão.", L());
  const linhas = asLinhasDoOutroPedido({ outros: ou });
  t("o sítio daqui: o outro pedido sai para o cartão, dito «fica para depois»", linhas.length === 1 && /compro um pão/.test(linhas[0]) && /fica para depois/.test(linhas[0]), J(linhas));
  t("e o veto do turno: não narrar como feito", /não aconteceu/.test(asLinhasDoOutroPedido({ outros: ou }, "veto")[0] || ""));
  t("a frase sem movimento não tem «outro pedido do ir»", osOutrosPedidosDaFrase("Compro um pão e como ali mesmo.", L()).length === 0);
  const p = aPropostaDaFrase({ frase: "Vou ao Forno da Viúva e compro um pão.", passo: { nome: "O Forno da Viúva", onde: "dentro", minutos: 4, quem: linhas }, outros: ou }, { cidadeAtual: "Pedra Alta" });
  t("o cartão do passo diz o outro pedido e o leva (para o clique o dizer na tela)", p && p.tipo === "passo" && p.linhas.some((x) => /fica para depois/.test(x)) && p.outros.length === 1, J(p && p.linhas));
  const pa = aPropostaDaFrase({ frase: "Vou atrás de Iselda e pago o que devo a ela.", ausente: { nome: "Iselda Mão-Fria", sitios: SITIOS, quem: ["⚑ «pago o que devo a ela» fica para depois: diga de novo quando quiser."] }, outros: [{ trecho: "pago o que devo a ela", familia: "trocar" }] }, { cidadeAtual: "Pedra Alta", npcs: ESTADO.npcs });
  t("o cartão de ir até a pessoa também", pa && pa.tipo === "ausente" && pa.linhas.some((x) => /fica para depois/.test(x)) && pa.outros.length === 1, J(pa && pa.linhas));
  t("o cartão sem outro pedido não leva nada", (aPropostaDaFrase({ frase: "Vou ao Forno da Viúva.", passo: { nome: "O Forno da Viúva", onde: "dentro", minutos: 4 } }, {}) || {}).outros.length === 0);
}

sec("§5 Y7 — sob recusa, nenhum dinheiro muda de mão na prosa");
{
  const paga = [
    "O vendedor sorri: «A senhora já pagou a metade, o resto fica para amanhã.»",
    "— Vosmecê adiantou um sinal, isso eu reconheço.",
    "Você paga as nove moedas e ele as conta duas vezes.",
    "Você pagou dezenove, e a balança aceita.",
    "Maelis paga o resto ao ferreiro.",
    "A ferreira embolsa a metade do preço sem olhar.",
    "Ele guarda as quatro pratas no avental.",
    "Pronto, está pago.",
    "O dono recebe o sinal e risca a dívida na lousa.",
    "O senhor já quitou a diferença, diz a mulher do balcão.",
  ];
  for (const x of paga) t(`muda de mão: «${x}»`, oDinheiroQueMudaDeMao(x, { heroi: "Maelis Corte-Fino" }) === "pagamento");
  const inocente = [
    "A capa custa trinta e duas. Metade disso não compra nem o capuz.",
    "Quando a senhora pagar o resto, a capa é sua.",
    "Se você paga a metade agora, eu separo a peça.",
    "A senhora não pagou nada ainda.",
    "Vai pagar a metade?",
    "O velho conta a metade da história e para.",
    "O carvoeiro pagou o carvão de ontem, resmunga ela.",
    "Ela guarda o resto do pão no cesto.",
    "Pague o que puder, e volte amanhã.",
    "Você tem nove moedas na bolsa.",
  ];
  for (const x of inocente) t(`só se fala de dinheiro: «${x}»`, oDinheiroQueMudaDeMao(x, { heroi: "Maelis Corte-Fino" }) === "");
  const r1 = podarAEntradaNaMao("O ferreiro cruza os braços. «Placas não se vendem fiado: o senhor pagou a metade. Metade não veste.»", { heroi: "Maelis", pessoas: ["Orm"] });
  t("na fala entre aspas: a frase do pagamento sai, e nenhuma aspa fica sozinha", r1.podadas.some((x) => x.motivo === "pagamento") && !/pagou/.test(r1.narrativa) && !/«\s*$/.test(r1.narrativa), J(r1.narrativa));
  const r2 = podarAEntradaNaMao("— Placas pela metade? A senhora pagou a metade. Metade não veste — diz Orm.", { heroi: "Maelis", pessoas: ["Orm"] });
  t("na linha de travessão: só a frase do pagamento sai, o resto da fala fica", !/pagou/.test(r2.narrativa) && /Metade não veste/.test(r2.narrativa) && /^—/.test(r2.narrativa), J(r2.narrativa));
  const r2b = podarAEntradaNaMao("Orm ri baixo.\n— Placas? O senhor adiantou um sinal ontem. Hoje não tem.\nEle volta à forja.", { heroi: "Maelis", pessoas: ["Orm"] });
  t("a frase que segue a linha de travessão que só perdeu o dinheiro não cai como órfã", /Ele volta à forja/.test(r2b.narrativa) && /Hoje não tem/.test(r2b.narrativa) && !/sinal/.test(r2b.narrativa), J(r2b.narrativa));
  const r3 = podarAEntradaNaMao("Maelis pagou dezesseis moedas pela capa. O vento sacode o toldo.", { heroi: "Maelis Corte-Fino" });
  t("pelo nome do herói (a narração em terceira pessoa)", !/pagou/.test(r3.narrativa) && /vento/.test(r3.narrativa), J(r3.narrativa));
  const r4 = podarAEntradaNaMao("A capa custa trinta e duas. Você tem dezesseis. O ferreiro dá de ombros.", { heroi: "Maelis" });
  t("a prosa inocente que fala de dinheiro sem ninguém pagar fica inteira", r4.podadas.length === 0);
}

sec("§6 os miúdos");
{
  t("o paradeiro contrai: «está na Ponte…», nunca «está em A Ponte…»", linhaDaProcura({ desfecho: "noutro_lugar", nome: "Iselda", onde: "A Ponte dos Enforcados" }) === "🧭 Iselda está na Ponte dos Enforcados.");
  t("e sem artigo fica «em»", linhaDaProcura({ desfecho: "noutro_lugar", nome: "Bram", onde: "Brejo Fundo" }) === "🧭 Bram está em Brejo Fundo.");
  const passos = [{ candidatos: { pessoa: [{ nome: "Rosalva Dedo-Torto" }] }, lugares: [] }];
  const comEla = asPropostasDaAbertura({ passos, emCena: [{ tipo: "pessoa", nome: "Rosalva Dedo-Torto" }], cidade: "Pedra Alta" });
  t("quem está em cena não se procura: sem «Procurar Rosalva», com «Falar com Rosalva»", !comEla.some((x) => /^Procurar/.test(x.verbo)) && comEla.some((x) => x.verbo === "Falar com Rosalva Dedo-Torto"), J(comEla.map((x) => x.verbo)));
  const semEla = asPropostasDaAbertura({ passos, emCena: [], cidade: "Pedra Alta" });
  t("o par: longe da cena, o «Procurar» continua", semEla.some((x) => x.verbo === "Procurar Rosalva Dedo-Torto"));
}

sec("§7 o determinismo e o lixo");
{
  const f = "Onde anda Iselda Mão-Fria? Quero ir falar com ela antes do anoitecer.";
  t("a mesma frase, o mesmo resultado", J(porta(f)) === J(porta(f)));
  t("lixo não estoura: a porta, o pronome, o outro pedido, o destino, o dinheiro", [aPessoaDoPronome(null, null, null), oPedidoQueValeAqui(null, null), osOutrosPedidosDaFrase(undefined, 3), oDestinoQueNaoECidade(null, null), oDinheiroQueMudaDeMao(null), aBancaDaOracao(null, null)]
    .every((x) => x === null || x === "" || (Array.isArray(x) && !x.length)));
  t("sem as listas novas no retrato, a porta segue como antes", ((r) => !r || r.tipo === "desconhecido")(porta("Vou até a Agulha Cega.", { bancas: undefined, bancasDaCidade: undefined })));
}

console.log(`\no que o jogo mostra: ${bons} ok · ${maus} falhas`);
process.exit(maus ? 1 : 0);
