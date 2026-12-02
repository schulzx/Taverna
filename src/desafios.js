/* ============================================================
   DESAFIOS (v9.59) — o obstáculo decide o teste, não o pedido

   O relato veio com quatro capturas de tela: o herói no quarto de
   cima do Corvo das Três Luas pedindo Percepção seis vezes seguidas.
   Duas primeiras pagaram 168 e 180 moedas. As quatro seguintes
   bateram contra dificuldade 17 e o Mestre teve de narrar o vazio,
   uma vez atrás da outra, cada vez com outras palavras.

   "Se eu ficar pedindo testes infinitamente ele vai me dar testes
   infinitamente, mesmo que não tenha nada nem lógica."

   Três coisas estavam trocadas, e as três são a mesma coisa vista de
   ângulos diferentes: O SISTEMA NÃO SABIA CONTRA O QUE SE ESTAVA
   ROLANDO.

   1) A DIFICULDADE ERA SOBRE O HERÓI. A conta antiga era
      `12 + combate + masmorra + ameaça + nível/6`. Isso descreve o
      patamar de quem rola, não o obstáculo. Por isso o quarto virou
      17 e ficou 17 para sempre, mesmo depois de esvaziado: o número
      nunca falou do quarto.

   2) NÃO HAVIA MEMÓRIA. Nada registrava que aquele quarto já tinha
      sido revirado. Numa mesa o mestre diz "você já vasculhou aqui" —
      e essa frase é meia regra do jogo.

   3) QUEM PEDIA ERA O JOGADOR. Numa mesa de verdade o jogador
      declara uma AÇÃO — "presto atenção na taverna", "tento abrir a
      porta à força" — e quem decide se aquilo pede dado é o mestre.
      Pedir "um teste de Percepção" é pedir o dado direto, pulando a
      parte em que se descobre se havia o que rolar.

   ESTE ARQUIVO INVERTE A ORDEM. A frase do jogador entra; sai um
   VEREDICTO sobre o que ela é:

     livre       — dá para fazer, e falhar não significaria nada.
                   Não se rola. Abrir uma porta destrancada é abrir.
     teste       — há chance real de falhar E falhar custa algo.
                   Estas são as duas condições da mesa, e as duas
                   precisam valer: sem risco não há dado, sem
                   consequência também não.
     impossivel  — não dá do jeito declarado. E o sistema DIZ o que
                   daria: sem gazua e sem força não se abre a porta,
                   mas com magia sim.
     jaTentou    — mesmo obstáculo, mesma abordagem, nada mudou.
     vasculhado  — este lugar já foi revirado até o fim.

   E o que reabre um obstáculo fechado está escrito, não é sentimento:
   outra ABORDAGEM (força no lugar da gazua), FERRAMENTA que não se
   tinha, AJUDA de alguém, ou TEMPO declarado de sobra. É a regra da
   mesa — "só se algo mudar" — com o "algo" enumerado.
   ============================================================ */

import { sorteDaCasa } from "./semente.js";
import { rngDe } from "./geografia.js";
import { periciaPorId } from "./pericias.js";
import { detectarPedidoDeTeste, semOPedidoDeTeste, nomeDoAtributo } from "./testes.js";
import { dificuldadeSocial, foraDaConversa, envelopeForaDaConversa, alvoDescrito, quemADescricaoAponta } from "./social.js";
import { NAO_E_AGRESSAO, RX_AGRESSAO } from "./agressao.js";
import { soODeclarado, emProclise, NAO_E_DECLARACAO } from "./peneira.js";
/* MM14: a pergunta de balcão não é performance — ver `impressionar` */
import { falaSoPergunta } from "./perguntas.js";
/* MM15 (4): o segredo que a espinha guarda — quem o arranca rola */
import { pressionaSegredo, pedidoDoSegredo, ARRANCAR } from "./segredo-guardado.js";
/* MC9: o cativeiro diz a CD de escapar/arrebentar — a do captor */
import { cdDaSaida } from "./cativeiro.js";
/* 21/11 (a nona sessão): o suborno, o de graça e o tomar da mão têm UMA leitura — a do veredito da troca */
import { oSubornoDaFrase, aIntencaoDaTroca } from "./o-veredito-da-troca.js";
import { oDesafioDaTrocaAoDado } from "./o-que-e-de-outro.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/* o nome (ou um pedaço dele) dito como palavra inteira na frase */
const PARTICULAS_DO_NOME = ["dos", "das", "del", "von"];
const ditoNaFrase = (txt, nome) => {
  const t = norm(txt);
  return norm(nome).split(/[^a-z]+/).some((p) => p.length >= 3 && !PARTICULAS_DO_NOME.includes(p) && new RegExp("(^|[^a-z])" + p + "([^a-z]|$)").test(t));
};

/* ============================================================
   OS TRÊS TIPOS DE ROLAGEM

   Numa mesa existem três, e a diferença entre elas não é de sabor:
   é de QUEM começa. O jogador declara a perícia e o ataque; a
   salvaguarda acontece CONTRA ele, e por isso ninguém a pede — o
   mundo é que a dispara. Confundir as duas primeiras com a terceira
   é como o jogador acaba "pedindo para resistir ao veneno".
   ============================================================ */
export const TIPOS_DE_ROLAGEM = [
  { id: "pericia", nome: "Teste de perícia", quem: "o herói tenta fazer algo", pede: "o jogador declara a ação; o sistema decide se pede dado" },
  { id: "salvaguarda", nome: "Salvaguarda", quem: "algo acontece contra o herói", pede: "SÓ o sistema dispara — veneno, queda, armadilha, encanto. Nunca se pede uma." },
  { id: "ataque", nome: "Jogada de ataque", quem: "o herói acerta ou erra", pede: "nasce da ação de combate, e mora no tabuleiro" },
];

/* ============================================================
   AS VIAS — o mesmo obstáculo, caminhos diferentes

   "Portas fechadas podem ser arrombadas tanto com magia quanto com
   ferramentas de ladrão ou força se tiver o suficiente."

   Cada via tem perícia própria, custo próprio e barulho próprio, e
   é isso que faz a escolha importar: o Ladino entra calado e o
   Guerreiro entra acordando a casa. Uma via que o herói não pode
   usar não vira teste difícil — vira "não dá, e olha o que daria".
   ============================================================ */
export const VIAS_DE_TRANCA = [
  {
    id: "ferramentas", nome: "com gazuas", comoSeDiz: "com gazuas", rx: /gazua|grampo|ferramenta|arame|agulha|destranc|abrir a fechadura|palito|picar a fechadura|arrombar a fechadura/,
    pericia: "prestidigitacao", ajuste: 0, minutos: 5, barulho: false,
    precisa: { tipo: "item", rx: /gazua|ferramenta de ladr|kit de arromb|gazuas/, comoSeChama: "ferramentas de ladrão" },
    falha: "a gazua escorrega e o pino volta ao lugar",
  },
  {
    id: "forca", nome: "no braço", comoSeDiz: "à força, no ombro", rx: /for[cç]a|ombro|chut|pontap|arromb|quebr|espatif|escancar|derrub|p[eé] na porta|no bra[cç]o/,
    pericia: "arrombamento", ajuste: 2, minutos: 2, barulho: true,
    precisa: null,
    falha: "a madeira range e aguenta",
  },
  {
    id: "magia", nome: "pela magia", comoSeDiz: "com uma magia de abrir", rx: /magia|feiti[cç]|conjur|encant|palavra de abrir|abrir m[aá]gic|arcan/,
    pericia: "arcanismo", ajuste: -2, minutos: 1, barulho: false,
    precisa: { tipo: "magia", rx: /abrir|destranc|passagem|chave|portal|telecin/, comoSeChama: "uma magia que abra o que está fechado" },
    falha: "o selo bebe a magia e não cede",
  },
  {
    id: "chave", nome: "com a chave", comoSeDiz: "com a chave", rx: /\bchave\b/,
    pericia: null, ajuste: 0, minutos: 1, barulho: false,
    precisa: { tipo: "item", rx: /chave/, comoSeChama: "a chave" },
    falha: "",
  },
];

export function viaPorId(id) { return VIAS_DE_TRANCA.find((v) => v.id === id) || null; }

/* O que o herói carrega, lido da ficha. Não pergunta ao Mestre e não
   acredita na ficção: se a gazua não está na bolsa, não existe. */
function temItem(pers, rx) {
  const inv = [...((pers && pers.inventario) || []), ...Object.values((pers && pers.equipados) || {})];
  return inv.some((it) => rx.test(norm(typeof it === "string" ? it : (it && it.nome) || "")));
}
function temMagia(pers, rx) {
  const habs = (pers && pers.habilidades) || [];
  return habs.some((h) => {
    const n = norm(typeof h === "string" ? h : `${(h && h.nome) || ""} ${(h && h.descricao) || ""}`);
    return rx.test(n);
  });
}

export function viasAbertas(pers) {
  return VIAS_DE_TRANCA.filter((v) => {
    if (!v.precisa) return true;
    if (v.precisa.tipo === "item") return temItem(pers, v.precisa.rx);
    if (v.precisa.tipo === "magia") return temMagia(pers, v.precisa.rx);
    return true;
  });
}

/* A via que a frase nomeia — ou nenhuma, quando o jogador só disse
   "tento abrir a porta" e cabe ao sistema escolher a que ele tem. */
/* 19/11 (o-mestre-vivo.md §19): «arrombo a arca sem ferramentas» lia a via
   das ferramentas e respondia «você não tem ferramentas de ladrão» — o
   jogador tinha dito justamente que ia sem elas. A via dita depois de «sem»
   não é a pedida. */
const VIA_NEGADA = /\bsem (a |as |o |os |minhas? |meus? |nenhuma? )?$/;
export function viaDeclarada(texto) {
  const t = norm(texto);
  for (const v of VIAS_DE_TRANCA) {
    const m = v.rx.exec(t);
    if (m && !VIA_NEGADA.test(t.slice(Math.max(0, m.index - 16), m.index))) return v;
  }
  return null;
}

/* ============================================================
   A TRANCA

   Uma porta trancada não é guardada em lugar nenhum: é DERIVADA do
   lugar e do que se está tentando abrir, como todo o resto deste
   jogo. Mesma semente, mesma porta, mesma dificuldade para sempre —
   e a fechadura de uma cadeia é pior que a de uma taverna, porque
   quem tranca decide o quanto tranca.
   ============================================================ */
const DUREZA_POR_LUGAR = [
  { rx: /cadeia|c[aá]rcere|cela|masmorra|enxovia|cofre|reserva|arsenal|guarita/, base: 18, nome: "ferro e duas voltas" },
  { rx: /templo|santu[aá]rio|cripta|sacristia|jazigo|ossu?[aá]rio|necr[oó]pole/, base: 16, nome: "carvalho velho com selo" },
  { rx: /guilda|bibliotec|arquiv|quartel|torre|forte|pal[aá]cio/, base: 16, nome: "boa fechadura" },
  { rx: /forja|ferraria|armaz[eé]m|dep[oó]sito|galp[aã]o|adega|por[aã]o/, base: 14, nome: "cadeado de oficina" },
  { rx: /taverna|estalagem|quarto|cozinha|casa|granja|moinho|choup/, base: 12, nome: "tranca simples de madeira" },
];

export function trancaDe(semente, lugar, alvo = "porta") {
  const chave = `${norm(lugar)}|${norm(alvo)}`;
  const perfil = DUREZA_POR_LUGAR.find((d) => d.rx.test(norm(lugar))) || { base: 14, nome: "fechadura comum" };
  const rnd = rngDe(`${semente}|tranca|${chave}`);
  /* uma variação pequena e determinística: duas portas do mesmo prédio
     não precisam ser idênticas, mas nenhuma pode mudar entre visitas */
  const dc = perfil.base + Math.floor(rnd() * 3) - 1;
  return { dc, nome: perfil.nome, chave };
}

/* ============================================================
   O CATÁLOGO DAS AÇÕES

   Cada entrada responde à mesma pergunta: esta frase é um obstáculo?
   E, sendo, qual perícia, contra que dificuldade, quanto tempo custa
   e se faz barulho.

   `alvo` é o que vai para o livro de tentativas — é ele que faz
   "vasculho o quarto" duas vezes ser a MESMA tentativa e "vasculho o
   quarto" e "escuto à porta" serem duas.
   ============================================================ */
/* ============================================================
   A RÉGUA (v9.67)

   Até aqui as dificuldades do catálogo eram 13, 14 e 15, e nenhuma
   delas sabia dizer por que era aquela. Um número sem nome não se
   discute e não se ajusta: quem for mexer daqui a um mês vai olhar
   um 14 e não ter como saber se ele quis dizer "isso é difícil" ou
   "alguém digitou 14".

   A régua dá nome a cada degrau, e o nome é a justificativa. É
   também o que permite ao sistema RESPONDER, e não só rolar: quando
   um obstáculo é `trivial`, não há teste — há uma pessoa competente
   fazendo o que sabe fazer.

   O que isto mudou nos números que já existiam: cinco entradas que
   marcavam 14 subiram para 15 (`incomum`), porque 14 não era degrau
   de nada. Um ponto em cada, e agora todas têm nome.
   ============================================================ */
export const DIFICULDADES = [
  { id: "trivial", dc: 5, nome: "trivial", diz: "qualquer um faz — e por isso não se rola" },
  { id: "facil", dc: 10, nome: "fácil", diz: "quem tem o mínimo de jeito consegue" },
  { id: "comum", dc: 13, nome: "comum", diz: "o obstáculo do dia a dia de quem vive assim" },
  { id: "incomum", dc: 15, nome: "incomum", diz: "exige atenção de verdade, e não perdoa distração" },
  { id: "dificil", dc: 18, nome: "difícil", diz: "só quem treinou passa com alguma frequência" },
  { id: "arduo", dc: 21, nome: "árduo", diz: "especialista, e ainda assim com sorte" },
  { id: "heroico", dc: 25, nome: "heroico", diz: "a história conta esse dia porque quase ninguém conseguiria" },
];
export function dificuldadePorId(id) { return DIFICULDADES.find((d) => d.id === id) || null; }
/* o degrau em que um número cai — para o sistema poder dizer "isto é
   difícil" em vez de "isto é 18", que é o que o jogador entende */
export function degrauDaDC(dc) {
  const n = Number(dc) || 0;
  return [...DIFICULDADES].reverse().find((d) => n >= d.dc) || DIFICULDADES[0];
}
const DC = (id) => (dificuldadePorId(id) || { dc: 13 }).dc;

/* ============================================================
   A CD PELA SITUAÇÃO (MC2, 10/11 — «o Mestre chama o dado»)

   O degrau diz o que o obstáculo é; a situação diz o que o mundo lhe
   soma. O +3 da luta era o único, e era número solto no meio de `lerAcao`
   desde a v9.64 — entra aqui com nome, ao lado dos dois que o Matt diria
   antes do dado: a chuva que lavou o rasto, o escuro de quem procura sem
   luz.

   `se` é a chave do contexto (`ctx` de `lerAcao`) que liga a linha;
   `alvos`, os alvos do catálogo a que ela pesa (sem lista, pesa a todos);
   `diz` entra na etiqueta e no chamado.

   A RÉGUA NÃO CAI ABAIXO DA DE HOJE (a prova da MC2). Sem nenhuma chave de
   contexto ligada, a CD é a de antes, número por número. Com elas, a soma
   das situações nunca passa do peso da luta — o pior caso que o jogo já
   tinha: nenhuma situação nova faz um teste mais duro do que ele já podia
   ser. A luta vem primeiro na tabela, e em luta nada mais se soma.
   ============================================================ */
export const SITUACAO_DA_CD = [
  { id: "luta", se: "emCombate", alvos: null, delta: 3, diz: "no meio da luta", quando: "em luta, num desafio que não é de luta" },
  { id: "chuva", se: "chove", alvos: ["rastro"], delta: 2, diz: "com a chuva", quando: "chuva, no rasto" },
  { id: "escuro", se: "escuro", alvos: ["busca", "investigacao", "rastro"], delta: 2, diz: "no escuro", quando: "noite sem luz, na busca e no rasto" },
];
function situacoesDaCD(d, ctx) {
  const c = ctx && typeof ctx === "object" ? ctx : {};
  const teto = (SITUACAO_DA_CD.find((l) => l.id === "luta") || { delta: 0 }).delta;
  const out = [];
  let soma = 0;
  for (const l of SITUACAO_DA_CD) {
    if (!c[l.se]) continue;
    if (l.alvos && !l.alvos.includes(d.alvo)) continue;
    /* o que vale dentro da luta (lembrar a fraqueza) não paga a luta */
    if (l.id === "luta" && d.valeEmCombate) continue;
    const delta = Math.min(l.delta, teto - soma);
    if (delta <= 0) continue;
    soma += delta;
    out.push({ id: l.id, delta, diz: l.diz });
  }
  return out;
}

/* ============================================================
   PROCURAR PARA IR (30/09, da prova jogada de MM13)

   "Procuro uma taverna" deu um teste de Percepção e um baú de 168
   moedas. A frase casou `procur` na primeira entrada do catálogo, e
   `buscar` fez o que sabe fazer: revirou o lugar onde o herói estava e
   pagou o que a base do mundo tinha escondido por perto. O herói só
   queria um sítio para dormir.

   PROCURAR TEM DOIS SENTIDOS EM PORTUGUÊS, e o objeto é que os separa:
     · procurar ALGO NUM SÍTIO — pistas, armadilhas, o fundo falso, a
       chave caída — é revirar, e rola;
     · procurar UM SÍTIO, ALGUÉM ou UM SERVIÇO — uma taverna, o
       mercado, um guia, trabalho, onde dormir — é ir até lá ou
       perguntar ao mundo, e não rola: ninguém falha em achar o mercado
       de uma cidade, e o mundo diz onde fica.

   A tabela é uma lista de DESTINOS, não de achados, e a razão é o lado
   do erro: um destino que falte devolve a frase ao `buscar` (o que
   sempre foi); um achado que faltasse aqui calaria uma busca a sério.
   Três travas mantêm a busca de pé mesmo com um destino na frase:
   o verbo de revirar ("vasculho a taverna" é busca), o sinal de coisa
   escondida ("a saída secreta") e o complemento de lugar antes do
   objeto ("procuro NA taverna o que for"), que o molde não aceita.
   ============================================================ */
export const PROCURAR_PARA_IR = {
  /* o verbo, em todas as formas que a mesa escreve — "procuro",
     "procurar por", "à procura de", "em busca de", "buscando" */
  verbo: "(?:procur\\w*|busc\\w*|a procura|em busca)",
  /* o que pode vir entre o verbo e o objeto: preposição do objeto
     ("procuro por", "à procura de", "procuro pela taverna" — ir, e não
     revirar, porque o lado seguro de uma frase ambígua é não rolar), o
     artigo e um adjetivo curto ("uma boa estalagem", "a mais próxima").
     Menos "pelo quarto", "pela sala", "pela casa": ali o "pelo" é o
     percurso da busca — procuro PELO quarto inteiro —, e o cômodo onde
     se está não é destino. "Pela casa DE Orin" continua a ser ir. */
  ligacao: "(?:(?:por|pel[oa]s?(?!\\s+(?:quarto|cama|comodo|sala|chao|casa(?!\\s+d)|cela|cabana|barraca|tenda|carroca|barco|navio)\\b)|de|d[oa]s?|dum|duma)\\s+)?(?:(?:um|uma|uns|umas|o|a|os|as|algum|alguma|alguns|algumas|outr[oa]s?|ess[ea]|est[ea]|aquel[ea]|meu|minha|seu|sua)\\s+)?(?:(?:bo[am]|melhor|barat[oa]|decente|tal|nov[oa]|velh[oa]|grande|pequen[oa]|mais proxim[oa])\\s+)?",
  /* os destinos: sítios da cidade e da estrada, serviços, gente por
     ofício (a lista antiga de `buscar` já barra taverneiro, ferreiro,
     guarda — estes são os que faltavam) e o que se procura sem ser
     objeto: trabalho, notícia, conselho, um jeito de */
  destinos: [
    /* sítios */
    "taverna", "estalage", "hospedar", "pousada", "albergue", "bodega", "botequim", "tasca", "cervejaria",
    "mercado", "feira", "praca", "porto", "cais", "doca", "templo", "santuario", "igreja",
    "ferraria", "forja", "loja", "armazem", "emporio", "bazar", "mercearia", "padaria", "acougue", "botica",
    "estabulo", "cocheira", "estrebaria", "quartel", "guarnicao", "prefeitura", "paco", "castelo", "palacio",
    "biblioteca", "academia", "guilda", "banco", "casa de", "casa d[oa]", "banhos", "bordel", "teatro", "arena",
    "portao", "portoes", "saida", "estrada", "rua", "bairro", "distrito", "avenida", "ponte", "farol",
    "moinho", "fazenda", "cidade", "vila", "aldeia", "vilarejo", "caravana", "barco", "navio", "embarcacao",
    "carona", "transporte", "diligencia", "lugar", "sitio", "canto para", "canto onde",
    /* 11/10 (MM11, 5.ª sessão, J6): o que está pregado à vista de todos. "Saio
       para a praça e procuro o mural" rolou Percepção DENTRO da taverna e
       deixou "o lugar remexido": procurar o mural é ir até ele, como se vai
       à forja — ninguém revira uma praça atrás de um quadro de avisos */
    "mural", "cartaz", "quadro de avisos", "quadro d[ae] edita",
    /* o pouso e a mesa */
    "quarto", "cama", "pouso", "pernoite", "estadia", "refeicao", "bebida", "comida",
    /* gente por ofício ou laço */
    "guia", "mercenari", "soldado", "sargento", "chefe", "lider", "prefeito", "alcaide", "burgomestre", "mestre",
    "aprendiz", "bardo", "alfaiate", "sapateiro", "padeiro", "acougueiro", "pescador", "cacador", "lenhador",
    "cavalarico", "boticario", "alquimista", "mago", "maga", "feiticeir", "bruxa", "sabio", "escriba", "erudito",
    "nobre", "lorde", "dama", "crianca", "menino", "menina", "garot", "mendigo", "viajante", "estrangeir",
    "peregrino", "monge", "freira", "clerigo", "druida", "patrulha", "parente", "irma", "pai", "mae", "filh",
    "esposa", "marido", "noiv", "mentor", "patrao", "contratante", "recrutador", "capataz", "carcereiro", "juiz",
    "escrivao", "cambista", "agiota", "joalheiro", "armeiro", "ourives", "carpinteiro", "cartografo",
    "marinheiro", "ladrao", "assassino", "culpado", "testemunha", "quem",
    /* o que se procura sem ser objeto */
    "trabalho", "emprego", "servico", "bico", "ocupacao", "informac", "noticia", "boato", "rumor", "conselho",
    "ajuda", "orientac", "direc", "indicac", "jeito de", "forma de", "maneira de", "modo de", "onde",
  ],
  /* o que diz que a frase É uma busca, mesmo com destino: o verbo de
     revirar e o sinal de coisa escondida */
  revirar: /\b(vasculh|revir|remex|fu[cç]|esquadrinh|inspecion|revist|dou (uma )?busca|pente fino)/,
  escondido: /\b(secret|escondid|ocult|disfar[cç]ad|fals[oa]s?\b|armadilh|pistas?\b|rastros?\b|vestigi|pegadas?\b|esconderij|compartiment|alcap)/,
};

const RX_VERBO_DE_PROCURAR = new RegExp(`\\b${PROCURAR_PARA_IR.verbo}\\b`, "g");
/* depois do verbo: o destino, ou um infinitivo ("procuro saber",
   "procuro me lembrar" — procurar é tentar, e o que se tenta é outro
   verbo, que o resto do catálogo e o improviso leem) */
const RX_PROCURA_DE_IR = new RegExp(
  `^${PROCURAR_PARA_IR.verbo}\\s+(?:${PROCURAR_PARA_IR.ligacao}(?:${PROCURAR_PARA_IR.destinos.join("|")})|(?:me\\s+|se\\s+|nao\\s+)?[a-z]+(?:ar|er|ir)\\b)`,
);

/* A frase procura para IR? Verdadeiro só quando TODA procura da frase é
   por um destino — "procuro uma taverna e vasculho o quarto dela"
   continua a ser busca. */
export function ehProcuraDeIr(texto) {
  const t = norm(texto);
  if (!t) return false;
  /* EM1 (o corpus da mesa): «saio da taverna, sem remexer em mais nada, e
     procuro o mural» — o revirar NEGADO não faz da procura uma busca */
  const semONegado = t.replace(/\bsem (?:mais )?(?:remex|revir|vasculh|mex)\w*/g, " ");
  if (PROCURAR_PARA_IR.revirar.test(semONegado) || PROCURAR_PARA_IR.escondido.test(semONegado)) return false;
  const verbos = [...t.matchAll(RX_VERBO_DE_PROCURAR)];
  if (!verbos.length) return false;
  return verbos.every((m) => RX_PROCURA_DE_IR.test(t.slice(m.index)));
}

/* ============================================================
   OLHAR À VOLTA, EXAMINAR À MÃO (Fase EM, EM1 · 10/11/2026)

   O estudo do Mestre (mente/estudo-do-mestre.md, L1) contou a busca numa
   mesa a sério: quase meio a meio, Percepção 42% e Investigação 40%. O que
   as separa é o gesto, não a palavra: OLHAR À VOLTA — o quarto, a rua, quem
   está de guarda — é Percepção; pegar na COISA e examiná-la — a moeda de
   perto, o esqueleto e a lança, a placa de mármore, as tiras de ferro do
   caixote — é Investigação. O nosso catálogo dava Percepção a quase tudo
   («examino o/a…» era a busca do LUGAR), e o corpus da mesa (439 frases
   reais, testes/corpus-da-mesa.json) achou seis exames de coisa lidos como
   revirar o cômodo.

   A tabela diz o verbo de examinar e o que NÃO é coisa: o lugar (examinar
   o quarto continua a ser revirá-lo, com a chave do lugar) e o que já é de
   outro desafio — o corpo (Medicina), o selo e a runa (o arcano), o brasão
   (a heráldica). `espolio`: «examino o que caiu no chão» depois da luta é
   apanhar o espólio, não vasculhar — nem busca, nem exame.
   ============================================================ */
export const EXAMINAR_A_COISA = {
  /* o gesto declarado, na primeira pessoa: «peço licença para examinar o
     cadeado» é pedir, não examinar */
  verbo: "(?:examino|examinando|inspeciono|inspecionando|analiso|analisando|folheio|folheando|observo de perto|olho de perto|(?:tento|vou|passo a|come[cç]o a|paro para) (?:examinar|inspecionar|analisar|folhear))",
  modo: "(?:(?:de perto|com cuidado|bem|atentamente|rapidamente)\\s+)?",
  determinante: "(?:o|a|os|as|esse|essa|esses|essas|este|esta|estes|estas|aquele|aquela|aqueles|aquelas|cada|um|uma)",
  lugar: ["lugar", "lugares", "sala", "salas", "quarto", "quartos", "salao", "comodo", "redor", "redores", "arredores", "ambiente", "area", "beco",
    "corredor", "cela", "chao", "parede", "paredes", "teto", "local", "cena", "terreno", "casa", "cabana", "tenda", "barraca", "celeiro",
    "armazem", "porao", "sotao", "patio", "jardim", "rua", "praca", "caverna", "gruta", "camara", "cripta", "galeria", "acampamento",
    "clareira", "margem", "ruina", "ruinas", "predio", "edificio", "loja", "taverna", "templo", "estabulo", "galpao", "salinha", "espaco"],
  deOutro: ["que", "corpo", "corpos", "cadaver", "cadaveres", "ferimento", "ferimentos", "ferido", "ferida", "morto", "morta", "doente", "pulso",
    "selo", "selos", "runa", "runas", "magia", "feitico", "encantamento", "brasao", "estandarte", "emblema", "rosto", "olhos", "cara", "expressao",
    /* CS (11/11, o corpus das situações): o sinete, o lacre, a insígnia e a
       bandeira são da heráldica; o glifo, o círculo, a barreira, o portal e
       a aura, do arcano */
    "sinete", "sinetes", "lacre", "lacres", "insignia", "insignias", "libre", "bandeira", "bandeiras", "glifo", "glifos", "circulo", "sigilo", "sigilos", "barreira", "portal", "aura", "ritual"],
  espolio: /\bexamin\w*\s+o que (?:caiu|ficou|sobrou|restou|deixaram|largaram|largou|deixou)\b/,
  /* e quando a frase PROCURA o escondido — «examino o poço: a corda, as
     bordas… procuro o que as Celas escondem», «examino as estantes,
     procurando um papel escondido» —, o exame é o meio e a busca é o fim:
     fica a busca do lugar */
  procuraOEscondido: /\b(procur\w*|busc\w*)\s+(o que|qualquer|algo|alguma|uma (porta|passagem|saida|entrada|alavanca)|um (papel|fundo|compartimento|alcapao))\b/,
};
const RX_EXAME_DA_COISA = new RegExp(
  `\\b${EXAMINAR_A_COISA.verbo}\\s+${EXAMINAR_A_COISA.modo}${EXAMINAR_A_COISA.determinante}\\s+(?!(?:${[...EXAMINAR_A_COISA.lugar, ...EXAMINAR_A_COISA.deOutro].join("|")})\\b)[a-z]{3,}`,
);
/* A frase examina uma COISA à mão (Investigação), e não o lugar? */
export function ehExameDaCoisa(texto) {
  const cru = String(texto || "");
  const t = norm(cru);
  if (!t) return false;
  /* o escondido que se PROCURA (não a «moeda falsa» que se tem na mão) */
  if (PROCURAR_PARA_IR.revirar.test(t) || EXAMINAR_A_COISA.procuraOEscondido.test(t) || /\b(escondid|secret|ocult)/.test(t)) return false;
  const m = t.match(RX_EXAME_DA_COISA);
  if (!m) return false;
  /* o nome próprio depois do verbo é um SÍTIO ou alguém («examino o
     Rossio Torto com cuidado»): olha-se a letra da frase como foi escrita */
  const ini = m.index + m[0].length - (m[0].match(/[a-z]+$/) || [""])[0].length;
  if (cru.length === t.length && /[A-ZÀ-Ý]/.test(cru.charAt(ini))) return false;
  return true;
}

/* ---------------- A PISTA MANDA NA PERÍCIA DO RASTRO (EM1) ----------------
   Seguir um rasto, na contagem do estudo, é Sobrevivência em 40% e
   Investigação em 33%: o chão é de quem sabe o mato (a pegada, a trilha, o
   capim pisado, a lama), e a marca deixada numa COISA é de quem lê
   vestígios (o sangue a pingar, os arranhões na porta, os fiapos no
   espinho). A primeira linha que casa decide; o chão vem primeiro, porque
   «as gotas de sangue na lama» ainda são lidas no chão. Sem pista dita, a
   perícia é a do desafio. A dificuldade, o custo e o aviso não mudam — muda
   quem rola. */
export const PISTA_DO_RASTRO = [
  { pista: "chão", pericia: "sobrevivencia", rx: /\b(pegadas?|pisadas?|trilhas?|trilhos?|chao|lama|lamacal|neve|terra|capim|mato|relva|erva pisada|galhos? partidos?|arrast\w*|cascos?|patas?|poças?|pocas?)\b/ },
  { pista: "coisa", pericia: "investigacao", rx: /\b(sangue|gotas?|pingos?|manchas?|arranh\w*|marcas?|sinais|vestigios?|fiapos?|fios?|retalhos?|cinzas?|fuligem|cera|tinta)\b/ },
];
function periciaDaPista(d, t) {
  if (!d || !d.pelaPista) return "";
  for (const p of PISTA_DO_RASTRO) if (p.rx.test(t)) return p.pericia;
  return "";
}

/* o investigar de sempre (MC1 e antes): os verbos de deduzir e o exame do
   VESTÍGIO; o exame da coisa (EM1) soma-se a ele no catálogo */
/* M3 (18/11, o exame do Mestre, metade A): a pergunta que é o gesto de olhar — «tem alguma armadilha
   nessa porta?», «tem algum gatilho no chão?». O jogador de mesa pergunta
   pelo vestígio em vez de dizer «examino»; o investigar lê a pergunta
   (lePergunta). Só o vestígio e o mecanismo: «tem alguém aí?» não entra. */
const RX_PERGUNTA_DO_VESTIGIO = /\b(tem|ha|existe) (alguma |algum |uma |um )?(armadilhas?|mecanismos?|gatilhos?|fundos? falsos?|compartimentos? secretos?)\b/;
const RX_INVESTIGAR_DE_SEMPRE = /\b(investig|deduzo|dedu[zç]|junto as pistas|analiso a cena|leio os vest[ií]gios|procuro pistas|o que aconteceu aqui|reconstruo|examin\w*\s+(o|a|os|as|esse|essa|este|esta|aquele|aquela)\s+(cortes?|feridas?|marcas?|carca[cç]as?|vest[ií]gios?|rasgos?|manchas?|sangue|pegadas?|rastr?os?|arranh[oõ]es|arranh[aã]o|garras?|mordidas?|dentadas?|ossos?|ossada|restos|cinzas?|fragmentos?|peda[cç]os?|pistas?|sinais|sinal|entalhes?|s[ií]mbolos?|inscri[cç][aã]o|inscri[cç][oõ]es|l[aâ]minas?|flechas?|setas?|cicatriz|cicatrizes)\b)/;

/* CS (11/11, o corpus das situações): os nomes comuns que três entradas
   novas precisam de reconhecer — a criatura (fraqueza), o bicho (acalmar o
   bicho) e a coisa da heráldica. Só palavras; nenhuma regra mora aqui. */
const CRIATURAS = "(criaturas?|monstros?|bichos?|feras?|bestas?|inimigos?|mortos?-vivos?|mortos? vivos?|demonios?|diabos?|espectros?|fantasmas?|espiritos?|trolls?|vampiros?|lobisomens?|dragoes|dragao|aranhas?|serpentes?|goblins?|esqueletos?|zumbis?|carnicais?|ogros?|orcs?|gigantes?|harpias?|basiliscos?|golens?|elementais?)";
const ANIMAIS = "(cavalos?|eguas?|caes|cao|cachorros?|mulas?|bois|boi|bichos?|animal|animais|feras?|bestas?|galinhas?|ovelhas?|cabras?|lobos?|ursos?|javalis?|falcao|falcoes|corvos?|burros?|gatos?|potros?|porcos?|touros?|vacas?)";
const HERALDICA = "(brasao|brasoes|estandartes?|emblemas?|insignias?|selos?|sinetes?|lacres?|libre|bandeiras?|divisas?|flamulas?|uniformes?|cores)";

export const DESAFIOS = [
  {
    id: "buscar",
    /* v9.64: o jogador deixou de poder pedir teste, e a rede que sobrou
       tinha de ser mais larga — tirar a porta de trás e manter o funil
       seria piorar o jogo em nome da regra. Entram os verbos de conferir
       ("verifico o quarto" era o exemplo do próprio jogador e NÃO casava
       nada), de esquadrinhar e de passar os olhos. */
    /* 30/09 (MM13): `revist` — "revisto a taverna de cima a baixo" é o verbo
       mais seco que a língua tem para isto, e não casava nada. */
    /* S19 (12/11, defeito 3): «apalpo a fechadura atrás de alguma armadilha, agulha ou arame» é procurar a armadilha — sem isto a frase virou «Ir até as celas» e o resto perdeu-se. A alternativa nova está no fim da lista. */
    rx: /\b(vasculh|revir|revist|remexo|procur|busco|dou uma olhada|olho em volta com|examino o|examino a|examino esse|reviro|fu[cç]o|inspeciono|presto (bastante )?aten[cç][aã]o|reparo (n|em)|olho com aten[cç][aã]o|dou busca|verific|confiro|checo|esquadrinh|passo os olhos|dou uma vasculhada|dou uma geral|reviso o|corro os olhos|(dou|deito|lanco) uma vista de olhos|soa(m)? oco|rente ao ch[aã]o|(apalpo|tateio|examino|reviso|passo os dedos)\b[^.!?]{0,40}\b(atras de|a procura de|em busca de) (alguma |algum |uma |um |qualquer )?(armadilhas?|agulhas?|arames?|mecanismos?|gatilhos?)|(tateio|apalpo|remexo|esgaravato)\b[^.!?]{0,50}\b(em volta|ao redor|em redor|a volta|a minha volta|a nossa volta))/,
    /* 20.ª sessão (T3): «tateio o cascalho e a lama em volta… Pego o que achar»
       não deu dado — tatear o chão à volta é vasculhá-lo às cegas, e o «pego»
       que vem depois é o que se faz com o achado, não o gesto. A alternativa
       nova é a última da lista acima. */
    /* EM1 (o corpus da mesa): «dou uma vista de olhos» é o «dou uma olhada»
       de cá do mar; bater na parede «a ver se soa oco» e passar a tocha
       «rente ao chão» são revirar o lugar sem dizer o verbo. */
    /* PROCURAR UMA PESSOA NÃO É VASCULHAR UM LUGAR, e a diferença é cara: um
       falso positivo aqui marca o quarto como revirado por causa de "procuro
       o taverneiro". A lista é de gente porque é o caso real; o falso
       negativo apenas devolve o turno ao Mestre, que é o lado seguro. */
    /* v9.64: e com os verbos de conferir entrou um falso positivo novo —
       "verifico se a porta está trancada" é sobre a TRANCA, e `buscar` vem
       antes dela no catálogo, então roubaria a frase e marcaria o cômodo
       como revirado. Conferir se algo está fechado não é vasculhar. */
    /* v9.67: `buscar` é a PRIMEIRA entrada do catálogo, e por isso é a que
       mais precisa saber recuar. Cada leva nova de desafios devolve para
       cá uma palavra que ela roubaria: examinar um CORPO é Medicina,
       procurar ÁGUA no ermo é Sobrevivência, e nenhuma das duas é revirar
       um cômodo — mas as três dizem "examino" e "procuro". */
    naoSe: new RegExp([
      /\b(pessoa|gente|rosto|olhos del[ae]|taverneir|ferreir|mercador|guarda|capit[aã]|sacerdot|ac[oó]lito|estalajadeir|curandeir|algu[eé]m|homem|mulher|rapaz|mo[cç]a|velh[oa]|companheir|amig|aliad|informante|contato|comprador|vendedor|barqueir|cocheir|dono d|taverneira)|\b(verific|confiro|checo)\w*\s+(se\s+)?[^.]{0,24}\b(trancad|destrancad|fechad|abert|porta|fechadura|cadeado|tranca)\b|\b(corpo|cad[aá]ver|ferimento|ferido|morto|doente|pulso)\b|\b(procuro|acho|busco)\s+(a|o|um|uma)?\s*(agua|[aá]gua|abrigo|po[cç]o|comida|caminho|norte|rumo|lenha)\b|\b(memoria|lembrancas?)\b|\bexamin\w*\s+(o|a|os|as|esse|essa|este|esta|aquele|aquela)\s+(cortes?|feridas?|marcas?|carca[cç]as?|vest[ií]gios?|rasgos?|manchas?|sangue|pegadas?|rastr?os?|arranh[oõ]es|arranh[aã]o|garras?|mordidas?|dentadas?|ossos?|ossada|restos|cinzas?|fragmentos?|peda[cç]os?|pistas?|sinais|sinal|entalhes?|s[ií]mbolos?|inscri[cç][aã]o|inscri[cç][oõ]es|selos?|runas?|l[aâ]minas?|flechas?|setas?|cicatriz|cicatrizes)\b/.source,
      /* CS (11/11, o corpus das situações): procurar A trilha ou A saída do labirinto é não se perder («procuro uma saída escondida» fica aqui); ver se alguém foi envenenado é Medicina; examinar o sinete é heráldica, e o glifo, arcano */
      /\b(procuro|acho|busco) (a|o) (trilhas?|trilhos?|saida d[aoe]s?)\b/.source,
      /\b(envenenad\w*|febre|doenca|infec?cionad\w*|drogad\w*)\b/.source,
      /\bexamin\w*\s+(o|a|os|as|esse|essa|este|esta|aquele|aquela)\s+(sinetes?|lacres?|insignias?|bandeiras?|brasao|brasoes|estandartes?|emblemas?|glifos?|circulos?|sigilos?|barreira|portal|aura)\b/.source,
    ].join("|")),
    /* MC1 (10/11, a 18.ª sessão): e as duas últimas. EXAMINAR UM VESTÍGIO
       NÃO É REVIRAR O LUGAR. «Examino o corte na carcaça» caía aqui, com a
       chave do lugar (`|busca`) — e a oferta «Olhar à volta» do Mestre já a
       tinha queimado: o jogador escrevia o gesto certo e ouvia «já revirei».
       Ler um corte, uma marca, um rasgo é Investigação (`investigar`, logo
       abaixo, com a chave do objeto); o selo e a runa são do `arcano`.
       «Procuro rastros na lama» continua aqui (o corpus do primeiro dia
       manda): procurar é a busca, seguir é o rasto. */
    /* MM4: a última alternativa acima. A MEMÓRIA não é um cômodo: "vasculho
       a memória atrás do nome dele" casava `vasculh` e marcava o quarto como
       revirado — o corpus do improviso achou. Lembrar é Intelecto, e cai no
       improviso lá embaixo. */
    /* v9.130: e o guarda que FALTAVA. A lista acima conhece oficios; esta
       linha conhece gente — se a frase nomeia alguem que o jogo tem no
       elenco, na base ou na espinha, isto e uma PROCURA, e procurar alguem
       nunca foi revirar um comodo. */
    /* 30/09 (MM13): e o sítio, o serviço e o ofício, que também não são
       revirar um cômodo — `PROCURAR_PARA_IR`, logo antes do catálogo. */
    /* EM1: e o exame da COISA à mão (EXAMINAR_A_COISA), que é Investigação,
       e o espólio que se apanha do chão, que não é teste nenhum. */
    naoSeCom: (txt, ctx) => ehProcuraDeIr(txt) || ehExameDaCoisa(txt) || EXAMINAR_A_COISA.espolio.test(norm(txt))
      || !!(ctx && typeof ctx.ehPessoaConhecida === "function" && ctx.ehPessoaConhecida(txt)),
    pericia: "percepcao", alvo: "busca", minutos: 10, barulho: false,
    rotulo: "vasculhar o lugar",
    /* a dificuldade sai do que existe aqui; sem nada, o sistema ainda deixa
       procurar UMA vez — saber que não há nada é informação, e informação
       não sai de graça */
    dcPadrao: DC("comum"),
  },
  {
    id: "investigar",
    rx: new RegExp(RX_INVESTIGAR_DE_SEMPRE.source + "|" + RX_EXAME_DA_COISA.source + "|" + RX_PERGUNTA_DO_VESTIGIO.source),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): as manchas NA PELE, nos lábios, na língua são o corpo — ler o corpo */
      /\b(na|no|nos|nas) (pele|labios|lingua|ventre|garganta|unhas|gengivas)\b/.source,
    ].join("|")),
    /* EM1: e o exame da coisa à mão (EXAMINAR_A_COISA) — a metade da busca
       que é Investigação. A regex casa o verbo e o objeto; o que ela não vê
       (o nome próprio, a busca do escondido) devolve a frase à busca. */
    naoSeCom: (txt) => RX_EXAME_DA_COISA.test(norm(txt)) && !RX_INVESTIGAR_DE_SEMPRE.test(norm(txt)) && !ehExameDaCoisa(txt),
    pericia: "investigacao", alvo: "investigacao", minutos: 15, barulho: false,
    rotulo: "ler os vestígios", dcPadrao: DC("incomum"), lePergunta: true,
    /* MC1: o vestígio examinado tem a SUA tentativa. «Examino o corte na
       carcaça» e «investigo o que aconteceu aqui» são duas perguntas, e a
       primeira não pode fechar a segunda (nem a oferta do Mestre, que é
       busca, fecha nenhuma delas). A chave leva as palavras do objeto. */
    objetoDaChaveDe: new RegExp("\\b" + EXAMINAR_A_COISA.verbo + "\\s+" + EXAMINAR_A_COISA.modo + EXAMINAR_A_COISA.determinante + "\\s+([^.!?;:]{2,60})"),
  },
  {
    id: "escutar",
    /* "ouço passos" é narração, não perícia. Escutar como AÇÃO precisa de
       alvo ou de esforço declarado — sem isso, todo turno viraria teste. */
    rx: /\b(escuto (a\b|à\b|na\b|no\b|atr[aá]s|pela|pelo)|fico escutando|encosto o ouvido|presto o ouvido|apuro os ouvidos|escuto com aten|encosto a orelha|colo (o ouvido|a orelha))/,
    /* EM1 (o corpus da mesa): «encosto a orelha à porta» é o ouvido de cá do
       mar. E escutar a PROPOSTA, o pedido, a história de alguém é conversa —
       «digo a Halvard que depois escuto a proposta dele» não rola Percepção. */
    naoSe: new RegExp([
      /\bescuto (a|o|os|as) (proposta|propostas|pedido|conselho|conselhos|historia|relato|resto|desabafo|queixa|oferta)\b|\bdepois escuto\b/.source,
      /* CS (11/11, o corpus das situações): escutar a música, o bardo, é estar na taverna */
      /\bescuto (a|o|as|os) (musica|cancao|cantoria|melodia|bardo|banda|harpa|alaude|flauta|menestrel|coro)\b/.source,
    ].join("|")),
    pericia: "percepcao", alvo: "escuta", minutos: 2, barulho: false,
    rotulo: "escutar", dcPadrao: DC("comum"),
    /* v9.64: antes do dado, o mundo diz se HÁ o que ouvir. Sem isto, este
       teste rolava sempre — e a pergunta "havia mesmo alguém falando do
       outro lado?" sobrava para a IA, que responde pela cena que quer
       contar e não pelo lugar onde o herói está. */
    oportunidade: { pergunta: "haOQueOuvir", nada: "Não há o que escutar daqui — nem voz, nem passo, nem respiração." },
  },
  {
    id: "fraqueza",
    /* MC1: «o que sei sobre» só é a fraqueza quando o objeto é a criatura
       («…sobre essa criatura»). «O que eu sei sobre a Agulha de Sal?» rolava
       «lembrar o que se sabe da criatura» de um sítio — agora é `lembrar`. */
    rx: new RegExp([
      /\b(fraqueza|ponto fraco|vulnerab|identific\w* (o|a|esse|essa|aquele)?\s*(inimigo|criatura|monstro|bicho)|o que (eu )?sei sobre (esse|essa|este|esta|aquele|aquela|o|a)\s+(criatura|monstro|bicho|fera|besta|inimigo|coisa)|reconhe[cç]o (o|a|esse|essa))/.source,
      /* CS (11/11, o corpus das situações): o estudo conta 33 pedidos de saberes sobre a criatura, e a pergunta quase nunca diz «fraqueza»: diz o que a mata, o que a afasta, se teme a prata, o que se sabe DESSE bicho. A criatura tem de estar na frase; sem ela, é «lembrar» */
      /* a criatura APONTADA (o artigo ou o demonstrativo): «o que sei de
         bichos assim» é o bestiário em geral — `lembrar`, a 18.ª sessão */
      /\bo que (eu )?(sei|lembro|recordo) ((sobre|de) (esse|essa|este|esta|aquele|aquela|o|a|os|as) |(desse|dessa|desses|dessas|deste|desta|destes|destas|daquele|daquela|do|da|dos|das) )/.source + CRIATURAS,
      "(?=[^.!?]*\\b" + CRIATURAS + ")" + /\b(lembro|recordo|sei|lembrar|recordar|saber|puxo pela memoria|penso no que)\b[^.!?]{0,60}\b(o que (mata|afasta|fere|funciona contra|derrota|vence|espanta)|como (se )?(mata|vence|derrota|fere|afasta|espanta)|tem(em)? medo d|teme(m)?\b|resiste(m)? a|imunes? a|pode(m)? ser ferid)/.source,
      /* «sei se os lobisomens…»; e «sobre» só com a criatura apontada — «o que sei sobre bichos assim?» é `lembrar` (a planta da MC4) */
      /\b(lembro|recordo|sei|lembrar|recordar|saber)\b[^.!?]{0,40}\b(se (os |as |o |a |esse |essa |esses |essas )?|sobre (os|as|o|a|esse|essa|esses|essas|este|esta|aquele|aquela) )/.source + CRIATURAS,
    ].join("|")),
    /* v9.67: `reconheço esse ___` é largo demais, e a leva nova trouxe quem
       o disputa. Reconhecer a criatura é lembrar do bestiário; reconhecer
       um BRASÃO é lembrar de quem manda em quem — outra pergunta, outra
       cena, e as duas caem em Saberes, o que torna a confusão invisível no
       número e visível na ficção. */
    naoSe: new RegExp([
      /\b(bras[aã]o|estandarte|emblema|bandeira|sotaque|dialeto|casa (é|e|de)|reino|ordem|selo da casa)\b/.source,
      /* CS (11/11, o corpus das situações): reconhecer a libré, o sinete, a insígnia é heráldica; e perguntar a alguém é conversa */
      /\b(selos?|sinetes?|lacres?|libre|insignias?|uniformes?|flamulas?|divisas?|guildas?)\b/.source,
      /\bpergunt\w* (a|ao|as|aos|pra|pro|para)\b/.source,
    ].join("|")),
    pericia: "saberes", alvo: "fraqueza", minutos: 0, barulho: false,
    rotulo: "lembrar o que se sabe da criatura", dcBase: DC("incomum"), dispensavel: true, lePergunta: true,
    /* este é o único que vale DENTRO da luta sem penalidade de tempo: é
       exatamente para isto que a perícia de saberes existe */
    valeEmCombate: true,
  },
  {
    /* MC1 (10/11, a 18.ª sessão): «O que sei de Alto Negro, da Agulha, de
       bichos assim?» devolvia null — o catálogo tinha Saberes para a
       criatura e para o brasão, e nenhum para o LUGAR ou para a GENTE. É a
       pergunta que se faz ao Matt mais vezes que qualquer outra, e a
       resposta dele é «rola Saberes».

       Só a forma da pergunta («o que sei de/sobre…», «o que lembro de…»,
       «já ouvi falar de…»). O verbo solto fica onde estava: «tento lembrar
       onde vi esse brasão» é o improviso de Intelecto (MM4), e «lembro ao
       guarda que…» é fala, não memória. A chave leva o assunto: perguntar
       por Alto Negro não fecha a pergunta pela Agulha. `sobre` viaja no
       veredito para o facto do sucesso (MC4) achar a ficha certa — o lugar
       na base, a pessoa no livro, o bicho no bestiário. */
    id: "lembrar",
    /* 20.ª sessão (T38): «O que é que eu sei desta Muralha Quebrada de Prata
       Podre?» não deu Saberes — o «é que» da pergunta falada partia a forma.
       Entra como opcional, ao lado do «eu». */
    rx: /\b(o que (e que )?(eu )?(sei|lembro|recordo|ouvi( dizer| falar)?) (de|do|da|dos|das|dest[ae]s?|dess[ae]s?|daquel[ae]s?|sobre|a respeito d[aeo]s?)\b|j[aá] ouvi falar (de|do|da|dos|das|dest[ae]s?|dess[ae]s?|daquel[ae]s?|em|no|na|nos|nas)\b|\b(eu )?sei (alguma coisa|algo|quem|de onde|o que)\b[^.!?]{0,60}\?|\b(eu )?(conhe[cç]o|reconhe[cç]o) (esse|essa|esses|essas|este|esta|estes|estas|aquele|aquela|aqueles|aquelas) (?!(selos?|brasao|brasoes|sinetes?|lacres?|insignias?|estandartes?|emblemas?|bandeiras?|runas?|glifos?|sigilos?|criaturas?|bichos?|feras?|monstros?)\b)[^.!?]{0,50}\?|\bque eu (conhe[cç]a|saiba|lembre)\b)/,
    /* M3 (18/11, o exame do Mestre, metade A): as três formas de perguntar à memória que o jogador usa e o
       catálogo não ouvia — «eu conheço essa guilda?», «sei alguma coisa
       sobre esse olho?», «de algum culto que eu conheça?». As duas primeiras
       só com o ponto de interrogação: «conheço esse lugar» afirma, não
       pergunta. E «conheço este selo?» fica com a heráldica, a runa com o
       arcano, a criatura com a fraqueza (a 20.ª sessão, T9). */
    pericia: "saberes", alvo: "lembranca", minutos: 0, barulho: false,
    rotulo: "lembrar o que se sabe", dcPadrao: DC("comum"), dispensavel: true, lePergunta: true,
    valeEmCombate: true,
    /* M3 (18/11): o assunto também vem de «eu conheço essa guilda?» e de
       «sei alguma coisa sobre…?» — sem ele, a régua do saber comum
       (SABER_COMUM, o herói que cresceu no porto) não tinha o que comparar,
       e o herói rolava para lembrar a própria terra */
    objetoDaChaveDe: /\b(?:sei|lembro|recordo|ouvi(?: dizer| falar)?|falar|conhe[cç]o|reconhe[cç]o)\s+(?:(?:de|do|da|dos|das|dest[ae]s?|dess[ae]s?|daquel[ae]s?|sobre|a respeito d[aeo]s?|em|no|na|nos|nas)\s+)?([^.!?;:]{2,80})/,
  },
  {
    id: "mentira",
    rx: /\b(ele est[aá] mentindo|ela est[aá] mentindo|se ele mente|se ela mente|leio (as )?inten[cç]\w*|tento saber se|desconfio|sinto se|percebo se mente|(observo|estudo|vigio) (o rosto|a cara|a expressao|a rea[cç][aã]o|os olhos) d\w+|(perceber|ver|saber|notar|sentir) se (ele|ela|eles|elas|\w+) (esta |estao |me )?(mentindo|a mentir|mente|esconde|escondendo|engana|enganando)|como (ele|ela|eles|elas|[a-z]{3,}) reage|me mentir|me mente|me esta mentindo|esta(s)? a mentir|(ele|ela) (ta|t[aá]) mentindo|(outra|outras|segunda|segundas) inten[cç]\w*)\b/,
    /* M3 (18/11, o exame do Mestre, metade A): «ela tá mentindo?» (o «tá» do jogador) e «se ele tem outra
       intenção nisso» — ler a pessoa dito pelo que se suspeita */
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): «sinto se há magia», «tento saber se foi envenenado» são o arcano e a Medicina, não a intenção de ninguém */
      /\b(sinto|sentir|ver|saber) se (ha|tem|existe|resta|ainda tem) (magia|aura|encantamento)/.source,
      /\bse (e|esta|ha|tem|existe|ainda|foi|ficou) [^.!?]{0,20}(encantad|magic|amaldicoad|aura|envenenad|drogad|doente|grave|partid)/.source,
    ].join("|")),
    /* EM1 (o corpus da mesa, e o classificador que o farejou): ler alguém é
       Intuição em 78% na contagem do estudo, e quem o faz quase nunca diz
       «intuição» — diz «observo o rosto dele», «para perceber se está
       mentindo», «prestando atenção em como ele reage», «estás a mentir-me»
       (a ênclise chega desfeita: «me mentir»). */
    pericia: "intuicao", alvo: "intuicao", minutos: 0, barulho: false,
    rotulo: "ler a intenção", dcPadrao: DC("incomum"), lePergunta: true,
    /* v9.65: rolar Intuição sem o mundo ter decidido se HÁ mentira é
       rolar para saber se existe a coisa que a pergunta já supôs. Mas
       este é o único que exige um alvo NOMEADO: sem nome, o fato ficaria
       valendo para todas as pessoas da cena, e duas conversas diferentes
       no mesmo dia herdariam a mesma resposta. Sem nome, não pergunta —
       rola como sempre rolou, que é o comportamento seguro. */
    oportunidade: {
      pergunta: "estaMentindo", precisaDeAlvo: true,
      nada: "Não há mentira nenhuma aqui — o que essa pessoa disse, ela acredita.",
    },
    alvoNomeado: true,
  },
  {
    id: "tranca",
    /* `gazua` entra como alvo próprio: nomear a ferramenta já declara a
       ação, e "uso a gazua na porta" é como se diz na mesa. */
    rx: new RegExp([
      /\b(arromb|destranc|for[cç]o a porta|abro a porta|abrir a porta|abro o ba[uú]|abro o cofre|abro a fechadura|for[cç]o a fechadura|for[cç]o o ba[uú]|abro o cadeado|quebro a tranca|gazua|mexo na fechadura|trabalho a fechadura|tento a fechadura)/.source,
      /* CS (11/11, o corpus das situações): levantar o trinco com um arame pela fresta é abrir o trancado */
      /\babro o trinco\b[^.!?]{0,30}\b(arame|grampo|gazua|faca|lamina)/.source,
      /* e o pé e o ombro na porta, a tampa do baú forçada: a via da força
         (VIAS_DE_TRANCA já os conhecia — «chut», «ombro», «pé na porta» —,
         e a entrada é que não os ouvia) */
      /\bchuto a porta|\bpontap\w* na porta|\b(ponho|meto|jogo|dou) o ombro (na|no|contra a|contra o) (porta|portao|portinhola|grade|alcapao)|\bfor[cç]o a tampa d[oa] (ba[uú]|arca|caixa|cofre)/.source,
    ].join("|")),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): comprar a gazua não é usá-la; e a porta de enigma abre-se pela cabeça (o improviso de Intelecto) */
      /\b(compro|vendo|pago|guardo|entrego|dou|mostro|empresto|tenho|levo|peco)\b[^.!?]{0,20}\b(gazuas?|ferramentas)\b/.source,
      /\b(logica|enigma|charada|senha|quebra.?cabeca|combinacao)\b/.source,
    ].join("|")),
    pericia: "arrombamento", alvo: "tranca", minutos: 5, barulho: true,
    rotulo: "abrir o que está trancado", tranca: true,
    /* v9.64: ANTES da tentativa, o mundo diz se este lugar tem vigia. É o
       que faz a escolha entre a gazua silenciosa e o ombro barulhento
       significar alguma coisa — sem olhos por perto, o barulho é só
       barulho, e a via cara deixa de ser uma escolha para virar enfeite. */
    vigia: true,
  },
  {
    id: "escalar",
    rx: new RegExp([
      /\b(escal|trepo|subo (o\b|a\b|pel)|me i[cç](o|ar)|galgo|escalar)/.source,
      /* CS (11/11, o corpus das situações): descer pela corda ou pela parede é a mesma escalada, ao contrário */
      /\bdesco pel[ao]s? (corda|cordas|parede|muro|muralha|penhasco|falesia|encosta|rocha|rochas|calha|hera|corrente|fenda|ravina|mastro|arvore|tronco)\b/.source,
    ].join("|")),
    /* MM4: "subo a escada até o quarto" rolava Atletismo — o corpus do
       improviso achou. `SEM_DADO` já dizia que subir a escada é andar; o
       catálogo é que a roubava antes. "Subo PELA escadaria" (a ruína, a
       torre) continua sendo subida com queda — é o exemplo da suíte social. */
    /* EM1 (o corpus da mesa): «subo a ladeira pela rua da forja» é andar —
       a rua, os degraus, a rampa não se escalam. */
    naoSe: /\bsubo (a|as|o|os) (escada|escadas|ladeira|ladeiras|rua|ruas|degraus|rampa|estrada|caminho|trilha|colina|calcada|avenida)\b/,
    pericia: "atletismo", alvo: "escalada", minutos: 5, barulho: false,
    rotulo: "escalar", dcPadrao: DC("incomum"), corpo: true,
  },
  {
    id: "furtar_se",
    rx: /\b(me esgueiro|esgueir|na surdina|sem ser vist|sorrateir|em sil[eê]ncio at[eé]|me escond(o|er|erei)\b|fico (quiet[oa],? )?escondid[oa]\b|me encolho (atr[aá]s|detr[aá]s|no escuro|nas? sombras?)|fico na sombra|sigo sem que|me mistur(o|ar) (a|na|no|com a|entre a|entre o) (multid[aã]o|turba|gente|povo|plateia|prociss[aã]o|feira|romaria|fila)|me aproxim(o|ar) (sem (fazer )?(ru[ií]do|barulho)|em sil[eê]ncio|p[eé] ante p[eé]|na ponta dos p[eé]s|de mansinho)|me (agach|abaix)(o|ar) (atr[aá]s|detr[aá]s|nas? sombras?|entre|sob|debaixo|embaixo)|na ponta dos p[eé]s|sem fazer (barulho|ru[ií]do)|de fininho|de mansinho)/,
    /* M3 (18/11, o exame do Mestre, metade A): o jeito de andar é o verbo — «na ponta dos pés», «sem fazer barulho», «saio de fininho». Antes só valiam depois
       de «me aproximo»; o resto do catálogo (a tranca, a busca) vem antes
       na lista e continua com a frase dele. Se alguém pode notar, quem
       decide é a régua do momento, não a frase. */
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): seguir ALGUÉM sem ser visto é «seguir sem ser notado» (a mesma perícia, outra tentativa); seguir o corredor continua aqui */
      /\b(sigo|persigo|acompanho)\s+(o|a|os|as|ele|ela|eles|elas|esse|essa|aquele|aquela)\s+(?!(rua|ruas|estrada|caminho|corredor|corredores|trilha|beco|margem|rio|muro|parede|tunel|tuneis|passagem|escada)\b)/.source,
      /\b(vou|ando|fico) atras d(o|a|os|as|ele|ela|eles|elas|esse|essa|aquele|aquela)\b/.source,
    ].join("|")),
    /* Fase MM (a ênclise): "escondo-me" não rolava nada, e "tento me
       esconder" também não — a regra só conhecia "me escondo". A ênclise
       chega aqui já desfeita (emProclise, em lerAcao); o infinitivo é que
       faltava. E três jeitos de se esconder que a mesa usa e o catálogo não
       tinha: misturar-se na multidão, chegar sem ruído, agachar-se atrás de
       algo. Nenhum deles rola se for pergunta — o catálogo passou a ler a
       peneira.

       MM16 nº 6: "fico escondido na sombra" e "encolho-me no escuro atrás
       dos caixotes" (a primeira sessão, J35) também não rolavam — a frase
       caía na conversa e gastava a vez sem teste. "Fico escondido" é o
       particípio do mesmo verbo; "me encolho atrás/no escuro" é o agachar
       com outra palavra. "Continuo escondido" fica de fora de propósito:
       quem já está escondido não rola de novo para continuar. */
    pericia: "furtividade", alvo: "furtividade", minutos: 5, barulho: false, testemunha: true,
    rotulo: "passar sem ser visto", dcPadrao: DC("incomum"),
    /* 21/11 (o-mestre-vivo.md §20): A CHAVE LEVA O ESCONDERIJO. Na quarta
       sessão do Mestre vivo a Furtividade falha de um furto fechou o livro em
       «lugar|furtividade», e dois esconderijos novos, em outros cantos da
       feira («atrás dos caixotes», «atrás da banca caída»), ouviram «você já
       tentou passar sem ser visto aqui». A chave da furtividade era só o
       lugar: toda tentativa no mesmo lugar era a mesma. Agora o esconderijo
       ou o caminho que a frase diz entra na chave (como o objeto da busca e
       do peso); sem esconderijo dito, fica a chave do lugar.
       `objetoDaChaveFina`: só com `ctx.chaveFina` (o Mestre vivo ligado);
       sem ela, o livro é o de sempre — o jogo com a chave desligada não muda. */
    objetoDaChaveFina: /\b(?:atras|detras|por tras|debaixo|embaixo|dentro|entre|sob|ao lado|junto|perto|no meio|pel[oa]s?)\s+(?:d[aeo]s?\s+|de\s+)?([^.!?;:,]{2,40})/,
  },
  {
    id: "bater_carteira",
    rx: new RegExp([
      /\b(bato a carteira|surrupi|furto (a\b|o\b|dele|dela)|punguei|punho a bolsa|tiro do bolso dele|roubo a bolsa|planto)/.source,
      /* CS (11/11, o corpus das situações): a mão leve quase nunca diz «furto»: tira do bolso DELE, enfia no cinto DELA, sem que ninguém sinta — é o que o estudo conta (tirar ou plantar, 12 pedidos) */
      /\b(tiro|pego|surrupio|roubo|furto|enfio|meto|escondo|deixo cair|troco|coloco|ponho)\b[^.!?]{0,50}\bsem (que )?(ele|ela|eles|elas|ninguem|o dono|a dona)( \w+)? (sentir|sinta|perceber|perceba|notar|note|ver|veja|reparar|repare|desconfiar)/.source,
      /\b(tiro|pego|meto|enfio|ponho|coloco|deixo cair)\b[^.!?]{0,30}\b(do|no|na|da|pelo) (bolso|bolsa|cinto|algibeira|manga|capuz|alforge|avental) d(o|a|e)\b/.source,
      /* S19 (12/11, defeito 3): «tento aliviar a bolsa dele sem ele sentir» não deu dado nenhum, e o Narrador decidiu sozinho quem viu */
      /\balivi\w* (a|o) (bolsa|carteira|algibeira|bolso|cinto)\b/.source,
      /\bcorto a bolsa|\bempalm\w*|\bescamote\w*|\bescondo (o|a) \w+ na manga|\broubo (a|o) \w+ d[oa]\b|\bafan\w*/.source,
      /* M3 (18/11, o exame do Mestre, metade A): «afano», o verbo do jogador para a mão leve */
      /* 22/11 (a décima segunda sessão, T38): «pego a bolsa de moedas de Merek às escondidas» — sem dado, e a prosa furtou. Pegar a bolsa de alguém às escondidas é a mão leve (a mesma lista do veredito da troca: O_VEREDITO_DA_TROCA.furtoEscondido) */
      /\b(tiro|pego|surrupio|levo|apanho|puxo)\s+(a|o|as|os)\s+(bolsa|bolsinha|carteira|algibeira|moedas?|bolso)\b[^.!?]{0,60}\b(as escondidas|escondid[oa]|de fininho|discretamente|na surdina|sorrateiramente|furtivamente|sem ser vist[oa])\b/.source,
    ].join("|")),
    pericia: "prestidigitacao", alvo: "furto", minutos: 1, barulho: false, testemunha: true,
    rotulo: "mão leve", dcPadrao: DC("incomum"),
    /* 21/11 (o-mestre-vivo.md §20): A CHAVE LEVA A COISA. A chave da mão leve
       era só o lugar: o cantil que escorregou da banca de água fechava toda
       mão leve da feira, e a revista dos cestos debaixo dos olhos da dona —
       que a régua julga como mão leve — achava o livro fechado e caía na
       busca vazia, sem dado. Agora a coisa (e de quem) entra na chave
       (`objetoDaChaveFina`: só com `ctx.chaveFina`, como o esconderijo). */
    objetoDaChaveFina: /\b(?:furto|furtar|roubo|roubar|afano|afanar|surrupio|surrupiar|alivio|aliviar|tiro|pego|empalmo|corto)\s+((?:a|o|as|os|um|uma|uns|umas)\s+[^.!?;:,]{2,40})/,
  },
  {
    id: "convencer",
    /* Conversa não se rola — só o que a conversa TENTA arrancar contra
       resistência. "Peço uma cerveja" não é Persuasão; "tento convencer o
       guarda a me deixar passar" é. A régua é o verbo de esforço. */
    /* M3 (18/11, o exame do Mestre, metade A): o pedido que pede alguma coisa a alguém — «deixa a gente
       falar com o preso», «peço ao capitão pra liberar a cela», «peço pra
       ela me levar», «com uma boa lábia». Pedir uma cerveja continua de
       fora (não há a quem nem o quê). Se quem ouve tem motivo para negar,
       quem decide é a régua do momento. */
    rx: /\b(tento convencer|conven[cç]o|persuad|nego[cç]io com|argument|insisto com|tento negociar|barganho|pechinch|regate(?:io|ar|amos|ando|ei)\b|deix(a|e) (a gente|eu|nos|me) (entrar|passar|falar|ver|subir|ficar|sair)\b|pe[cç]o (a|ao|pra|pro|para|para o|para a) [^.!?,]{1,25}?\b(pra|para|que) (me |nos |a gente )?(liber|deix|abr|solt|lev|apresent|ajud|empres|mostr|guard|esper|fa[cç])\w*|pe[cç]o (pra|para|a|ao) (ele|ela|eles|elas) (me|nos) \w+|l[aá]bia\b|\b(dou|damos|ofere[cç]o|oferecemos|pago|pagamos|passo|estendo|entrego|ponho|deslizo|pe[cç]o|pedimos)\b[^.!?]{0,40}\b(ao|a|aos|as) (?!(c[aã]o|c[aã]es|cachorros?|cadelas?|lobos?|cavalos?|[eé]guas?|mulas?|burros?|bichos?|feras?|bestas?|ursos?|gatos?)\b)[a-z]{3,}\b[^.!?]{0,60}\b(pra|para) (ele |ela |eles |elas )?((me|nos|a gente) deixar (entrar|passar|subir|ver|falar|sair|ficar)\b|fechar os olhos|fazer vista grossa|olhar (para|pro) (o )?outro lado|fingir (que )?(n[aã]o )?(me |nos )?(viu|v[eê]|ver|vi|conhece|notou)|esquecer (que|o que)|n[aã]o (me |nos )?ver)\b)|\bpe[cç]o\b[^.!?]{0,60}\b(de gra[cç]a|gr[aá]tis|amostra|de presente)\b/,
    /* sétima sessão do Mestre vivo (21/11, T38 e T39): o suborno ao guarda —
       «dou duas moedas ao sargento para ele me deixar entrar na sala do
       capitão», «ofereço duas moedas ao sargento para fechar os olhos e me
       deixar passar». O «deixa eu passar» já rolava; o «para ele me deixar
       entrar», dito a alguém, e o «fechar os olhos» não: o 38 virou o passo
       até à sala (o passo só cede a um teste) e o 39 passou sem dado. */
    /* 21/11 (a oitava sessão do Mestre vivo, T48 e T15): «ofereço duas moedas a
       Freya para ela fingir que não me viu passar pelo portal» virava o cartão
       «Pagar» sem dado — o suborno que pede para fingir, esquecer ou não ver é
       o mesmo de fechar os olhos; e «peço ao tiefling uma amostra do que ele
       tem, de graça» passava sem dado e a prosa entregava — pedir de graça a
       quem vende é conversa contra quem tem motivo para negar (o veredito da
       troca dá a coisa só no sim, src/o-veredito-da-troca.js). */
    /* 19/11 (o-mestre-vivo.md §19): e REGATEAR, o verbo da feira — «regateio o
       frasco» caía em nada (sessão mv-3, T4 e T18), e a barganha só rolava
       quando dita como «barganho» */
    pericia: "persuasao", alvo: "persuasao", minutos: 10, barulho: false,
    rotulo: "convencer", dcPadrao: DC("incomum"), social: true,
  },
  {
    /* ---------------- FAZER FALAR (MM15 · 4) ----------------
       "Lina, ouve. Sou soldada, sei calar o que ouço — (…) Diz-me o que se
       passa no Fundo do Poço." (T10 da segunda sessão de prova). Nenhum
       verbo de `convencer` está ali, e a frase caiu em `livre`: o
       Narrador inventou o que o marco 2 da espinha esconde, e o Cronista
       gravou-o. Arrancar a alguém o que um lugar da espinha esconde é
       teste — e SÓ isso: o `naoSeCom` pergunta ao contexto se a oração
       pede o oculto de um segredo guardado (segredo-guardado.js). Sem
       espinha no contexto, este desafio não existe (regressão zero).

       O `rx` é o de `ARRANCAR` (o pedido e o esforço), e lê a frase COM a
       fala (`leFala`): o pedido mora no que a heroína diz em voz alta, e
       o catálogo lê o declarado, que já não tem a fala. Quem julga é o
       `naoSeCom`, que recebe a frase inteira e passa pela peneira dele
       (`pressionaSegredo`: a fala conta como dita; fora dela, a negação e
       a hipótese não pedem nada, e a pergunta é de graça). Não é
       `lePergunta`: este desafio não lê a pergunta — ela é balcão.
       Vem DEPOIS de `convencer` (que fica o primeiro da Persuasão, para
       `desafioPorPericia`) e ANTES de `impressionar` (que casaria "vou até
       o balcão e digo: «diz-me o que se passa…»" como cantada). E cede a
       vez a quem já tem verbo próprio — ameaçar é Intimidação, mentir é
       Enganação —, que levam o mesmo preço pela conta social abaixo. */
    id: "fazer_falar",
    rx: new RegExp(`${ARRANCAR.PEDE.source}|${ARRANCAR.ESFORCO.source}`),
    leFala: true,
    naoSe: /\b(intimid|amea[cç]|meto medo|minto|mentir|blef|engano|finjo ser|me pass(o|ar) por)/,
    naoSeCom: (t, ctx) => !pressionaSegredo(t, ctx && ctx.segredos),
    pericia: "persuasao", alvo: "segredo", minutos: 10, barulho: false,
    rotulo: "fazer falar", dcPadrao: DC("incomum"), social: true,
  },
  {
    /* ---------------- A APROXIMAÇÃO (v9.69) ----------------
       Relatado com a frase exata: "vou na elfa bonita que acabou de passar
       por mim e digo: você caiu do céu? porque você é um anjo". Hoje isso
       cai em `livre` — "digo" está na lista do que não se rola — e vira
       ficção pura: sem dado, sem torcida, sem prêmio nem consequência. É o
       momento mais comum de uma mesa e o sistema não tinha nada para ele.

       O GATILHO NÃO PODE SER A CANTADA. Nenhum regex separa com segurança
       um galanteio de uma conversa fiada pelo CONTEÚDO, e tentar isso
       faria o sistema pedir dado a cada frase — que é justamente o que
       cansa e o que o autor pediu para evitar.

       O gatilho é a ESTRUTURA: aproximar-se de alguém e dizer uma fala
       DIRIGIDA a essa pessoa. Quem escreve a própria fala está
       performando, e performar diante de um estranho é Presença. As duas
       condições precisam valer — há uma pessoa que o sistema sabe nomear,
       e há uma fala endereçada a ela.

       E o freio contra o teste a cada turno não é o regex: é o LIVRO DE
       TENTATIVAS. A chave social é pessoa + tamanho do pedido, então cada
       pessoa dá UMA primeira impressão. Insistir na mesma cantada com a
       mesma pessoa ouve "você já tentou isso". */
    id: "impressionar",
    /* SEM `\b` no fim, e isto é a TERCEIRA vez na mesma sessão de trabalho
       que esta armadilha aparece: `elogi\b` não casa "elogio" e
       `me aproximo d\b` não casa "dela", porque o que vem depois do
       radical é letra, não fronteira. O `\b` da esquerda basta — é ele que
       impede o radical de casar no meio de outra palavra. */
    /* MM14: SEM "e pergunto" na estrutura. "Vou até o balcão e pergunto a
       quem está a servir: «Quanto custa um quarto?»" (T5 da sessão de
       prova) virava "causar boa impressão", e o envelope social ia ao
       Narrador no lugar da frase — a pergunta nunca foi respondida. O
       comentário antigo dizia que o degrau da cortesia resolvia isto
       sozinho; resolvia o número, e perdia a pergunta. Uma pergunta não é
       teste. */
    rx: new RegExp([
      /\b(cantada|elogi|flert|charme|gracejo|galanteio|quebr(o|ar) o gelo|puxo conversa|dou em cima|chego junto|sorrio para|pisco para|tento impressionar|me apresent(o|ar) (a|ao|para))|\b(vou (n|at[eé] )(a|o|na|no)|chego (n|at[eé] )(a|o|na|no)|me aproxim(o|ar) d|paro d(o|a)|abordo)[^.!?]{0,60}\b(e (digo|falo|solto|comento)|dizendo|falando)\b/.source,
      /* CS (11/11, o corpus das situações): querer parecer digno, gabar-se, cair nas graças de alguém — a boa impressão dita pelo fim, não pela cantada */
      /\b(impression(o|ar)|causar (uma )?boa impress|boa impressao|cair nas gracas|ganh(o|ar) a simpatia|me gab(o|ar)|cont(o|ar) vantagem|com toda a pompa|parecer (digno|digna|nobre|importante|rico|rica|confiante|um nobre|uma dama|da corte))/.source,
    ].join("|")),
    naoSe: new RegExp([
      /\b(ataco|golpeio|saco a|puxo a (espada|faca|adaga)|avan[cç]o (n|sobre)|parto para cima)\b/.source,
      /* CS (11/11, o corpus das situações): elogiar o pão é conversa; só é a boa impressão quando a frase diz que procura a simpatia */
      /\belogio (o|a|os|as) (pao|vinho|comida|ensopado|cerveja|caldo|prato|sopa|bolo|queijo|estandarte|cavalo|espada|trabalho|servico)\b(?![^.!?]*(gracas|simpatia|impression))/.source,
    ].join("|")),
    /* e a fala que é só pergunta de quem quer saber ("digo: «onde fica o
       templo?»") também não: é balcão, não cantada */
    naoSeCom: (t) => falaSoPergunta(t),
    pericia: "persuasao", alvo: "impressao", minutos: 5, barulho: false,
    rotulo: "causar boa impressão", dcPadrao: DC("comum"), social: true,
  },
  {
    id: "intimidar",
    /* MM4: e o olhar que dobra alguém. "Encaro o guarda nos olhos até ele
       desviar" não casava nada; nesta casa Intimidação é da Força, e por isso
       o olhar mora aqui, e não numa família de Presença do improviso. */
    /* MM9: e ENVERGONHAR. Humilhar alguém diante dos seus para ele ceder é
       quebrar-lhe a coragem, não convencê-lo — a mesma perícia. */
    /* E A ORDEM DE SE RENDER, que é a frase mais natural da luta sem espada
       ("rendam-se!", "larguem as armas!") e não casava nada: ia ao Narrador
       sem dado. Só a ordem aos OUTROS — "me rendo" é o herói a render-se, e
       não entra. As duas formas, porque a ênclise chega desfeita. */
    rx: /\b(intimid|amea[cç]o|meto medo|na marra|no grito|ponho a m[ãa]o na espada para|envergonh|humilh|rendam-se|renda-se|rende-te|te rende(?! (nada|mais|menos|muito|pouco|bem|dinheiro|lucro|moedas))|se rendam|te rendas|larguem as armas|larga a arma|largue a arma|baixem as armas|abaixem as armas)|\bencaro (o|a|os|as|ele|ela|eles|elas|aquele|aquela|esse|essa)\b[^.!?]{0,30}\b(nos olhos|sem piscar|at[eé] (ele|ela|eles|elas) (desviar|baixar|recuar|desistir|ceder)|de cima a baixo)|\bmando (ele |ela )?(falar|abrir o bico|desembuchar|confessar)\b|\b(encosto|ponho|aponto|colo) (a|o|minha|meu) (faca|lamina|adaga|punhal|espada)\b[^.!?]{0,25}\b(pescoco|garganta|cara|peito)|\b(mostro|exibo|aponto|brando) (a|o|minha|meu) (faca|lamina|adaga|punhal|espada|machado)\b(?=[^.!?]{0,30}\b(pra|para|pro|ao|aos|contra|na cara|no rosto|diante|na frente)\b)(?![^.!?]{0,40}\b(avali|examin|consert|afi|vend|compr|limp|embainh|guard|atac))|\b(seguro|agarro|levanto|empurro|prenso|imprenso|arrasto|encurralo|encosto) (o|a) \w+\b[^.!?]{0,40}\b(com|de) (a|o|minha|meu) (faca|lamina|adaga|punhal|espada) (na mao|em punho|em riste|no pescoco|na garganta|apontad\w*)/,
    /* M3 (18/11, o exame do Mestre, metade A): «encosto a faca no pescoço dele e mando falar» — a ameaça
       dita pelo gesto, sem a palavra «ameaço» */
    /* 19/11 (o-mestre-vivo.md §19): e a arma à mostra diante de alguém
       («levanto o Doran pela gola com a adaga na mão», «mostro a adaga»): na
       sessão mv-3 (T22) a frase caiu no «vencer o peso» (forcar), rolou
       Atletismo, e a falha fechou o lugar para a busca seguinte. A ameaça é
       Intimidação, com a arma na mão ou não; mostrar a lâmina ao ferreiro
       para avaliar não é ameaça, nem erguer a espada em saudação (só conta a
       arma mostrada A alguém, ou na mão de quem agarra). Vem antes de forcar. */
    pericia: "intimidacao", alvo: "intimidacao", minutos: 5, barulho: true,
    rotulo: "intimidar", dcPadrao: DC("incomum"), social: true,
  },
  {
    id: "mentir",
    rx: new RegExp([
      /\b(minto|mentir|blefo|blefar|engano|finjo ser|me pass(o|ar) por|disfar[cç])/.source,
      /* CS (11/11, o corpus das situações): inventar que se é da guarda, contar uma história falsa — mentir sem o verbo */
      /\binvent(o|ar) (que|uma (historia|desculpa|mentira))|\bhistoria (falsa|inventada)|\bdesculpa (falsa|esfarrapada)|\b(conto|digo) uma mentira/.source,
    ].join("|")),
    /* EM1 (o corpus da mesa): «foi um engano» é o substantivo, e «chega de
       mentir: diga…» é arrancar a verdade a quem mente — não mentir. */
    naoSe: /\b(foi|era|houve|um|uma|por) engano\b|\b(chega|para|pare|basta) de mentir\b|\bn[aã]o (me )?(minta|mintas|mente)\b|\bsem mentir\b/,
    pericia: "enganacao", alvo: "enganacao", minutos: 5, barulho: false,
    rotulo: "enganar", dcPadrao: DC("incomum"), social: true,
  },
  {
    id: "rastrear",
    /* MC1 (10/11, a 18.ª sessão): «Sigo o rasto.» — a palavra do próprio
       passo da quest — devolvia null: o catálogo conhecia «rastro» e não
       «rasto», nem as marcas, nem «por onde foi». Perguntar por onde alguém
       foi a uma pessoa é conversa, e fica de fora. */
    rx: /\b(rastre|sigo (o|os|esse|este|aquele|aqueles|esses) (rastr?os?|trilhos?)|seguir (o|os) rastr?os?|sigo (a|as|essas|aquelas) (pegadas|marcas|pistas|trilha|trilhas)|sigo (as )?marcas no ch[aã]o|leio o ch[aã]o|leio (as|os|essas|esses|aquelas|aqueles) (marcas|sinais|pegadas|pisadas|rastr?os?|trilhas?) (no|do) ch[aã]o|leio (as|os|essas|esses|aquelas|aqueles) (pegadas|pisadas|rastr?os?)|farejo|por onde (ele|ela|eles|elas|o bicho|a besta|a fera|o animal|a coisa)?\s?(foi|fugiu|passou|seguiu)|sigo (a|as|o|os) (gotas|pingos|manchas|rasto|rastro) de sangue|sigo (os|as|esses|essas) (arranh\w*|riscos|sulcos|fiapos)|(vou|sigo|corro|parto) atr[aá]s d(as|os|essas|esses|o|a|esse|essa|este|esta) (pegadas|pisadas|rastr?os?|marcas|pistas|trilhas?)|at[eé] onde (as|os) (marcas|pegadas|pisadas|rastr?os?|trilhas?|gotas)( \w+)? (me |nos )?lev)/,
    /* EM1 (o corpus da mesa): «vou atrás das pegadas» e «avanço até onde as
       marcas me levam» — as palavras que o classificador treinado farejou
       e o catálogo não ouvia. E o rasto DA ESTRADA é a estrada: «sigo o
       rasto da estrada proibida» é ir, não ler o chão.
       MC8 (11/11, achado do outro backend): «Leio as marcas no chão.» dava
       null — o catálogo ouvia «leio o chão» e não as marcas NO chão. As
       marcas sem chão («leio as marcas na porta») ficam com o investigar. */
    naoSe: /\b(pergunt|quero saber|me diz|me conta|diga-me)|\brastr?os? d[aoe]s? (estrada|caminho|rio|costa|serra|calcada|via)\b/,
    pericia: "sobrevivencia", alvo: "rastro", minutos: 30, barulho: false,
    rotulo: "rastrear", dcPadrao: DC("incomum"),
    /* EM1: a pista diz quem rola — PISTA_DO_RASTRO (o chão, Sobrevivência;
       a marca numa coisa, Investigação) */
    pelaPista: true,
    /* meia hora de mundo por tentativa: rolar contra um chão que não tem
       pegada nenhuma custava caro e devolvia narração de consolo */
    oportunidade: { pergunta: "haRastro", nada: "Não há rastro aqui — o chão não guardou nada que se possa seguir." },
  },
  {
    id: "estancar",
    /* MC1 (10/11, a 18.ª sessão): «Cuido das feridas de Elowen», «faço um
       torniquete», «pressiono o ferimento», «enfaixo», «socorro a minha
       irmã» — as cinco davam null. O catálogo só conhecia «cuido DO
       ferimento». E com QUEM: a chave leva a pessoa (tratar Elowen não
       fecha tratar a irmã), e `quem` viaja no veredito. */
    rx: /\b(estanco|estancar|estabilizo|estabilizar|trato (o|a|os|as|do|da) (ferimento|ferida|corte|machucado)s?|cuido (do|da|dos|das) (ferimento|ferida|corte|machucado)s?|fa[cç]o um (curativo|torniquete|garrote)|aplico um (curativo|torniquete|garrote)|torniquete|garrote|enfaix(o|ar|ando)|pressiono (o|a|os|as) (ferimento|ferida|corte|sangramento)s?|fa[cç]o press[aã]o (no|na|sobre o|sobre a) (ferimento|ferida|corte)|socorr(o|er) (a|o|minha|meu|nossa|nosso|el[ae])|presto (os primeiros )?socorros?)\b/,
    pericia: "medicina", alvo: "medicina", minutos: 10, barulho: false,
    rotulo: "estancar", dcPadrao: DC("comum"),
    comQuem: true,
  },
  {
    id: "arcano",
    rx: new RegExp([
      /\b(identific\w* (a|o) (magia|feiti|selo|runa|encant)|reconhe[cç]o (a|o) (magia|selo|runa)|leio a runa|examin\w* (o|a) (selo|runa)|o que (é|e) esse feiti)\b/.source,
      /* M3 (18/11, o exame do Mestre, metade A): a pergunta pela magia da coisa («esse colar tem algum
         encantamento?») e o para-que-serve do objeto mágico */
      /\b(tem|ha|carrega|guarda) (algum |alguma |um |uma )?(encantamento|magia|feiti[cç]o|aura)\b|\b(pra|para) que serve (o|a|esse|essa|este|esta|aquele|aquela) (amuleto|anel|varinha|cajado|orbe|talisma|artefato|colar|pergaminho|pocao|pedra|cristal|bracelete|reliquia)\b/.source,
      /* CS (11/11, o corpus das situações): ler as runas, entender o ritual, o que o amuleto faz, que magia prende a porta — o estudo conta 104 pedidos de arcanismo, a runa e o feitiço à frente */
      /\b(leio|ler|decifr\w*|estud\w*|examin\w*|analis\w*|entend\w*|reconhe[cç]\w*|identific\w*|interpret\w*) (a|o|as|os|esse|essa|esses|essas|este|esta|aquele|aquela) (runas?|glifos?|circulos? (magicos?|arcanos?|de invocacao)|simbolos? arcanos?|sigilos?|ritual|feiticos?|encantamentos?|aura|barreira|portal|selo magico|magia)\b/.source,
      /\bo que (o|a|esse|essa|este|esta) (amuleto|anel|varinha|cajado|orbe|talisma|artefato|colar|pergaminho|pocao|pedra|cristal|espada|bracelete|reliquia)( \w+)? faz\b|\b(que|qual) (tipo de )?(magia|feitico|encantamento|ritual|aura)\b/.source,
      /* S19 (12/11, defeito 3): «Passo a mão espalmada por cima do alçapão. Sinto alguma magia aqui, algum resíduo de feitiço?» não deu dado, e o Narrador respondeu «nada de formigamento» */
      /\bsinto (alguma |algum |qualquer )?(magia|aura|encantamento|feitico|residuo (de )?(magia|feitico|encantamento))\b|\b(passo|corro|estendo|espalmo) a mao\b[^.!?]{0,60}\b(magia|feitico|aura|encant\w*)/.source,
      /\b(sinto|sentir|ver|saber) se (ha|tem|existe|resta|ainda tem) (magia|aura|encantamento)|\bse (e|esta|ainda e) (encantad[oa]|magic[oa]|amaldicoad[oa])\b|\bse ainda tem magia/.source,
    ].join("|")),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): perguntar ao mago é conversa */
      /\bpergunt\w* (a|ao|as|aos|pra|pro|para)\b/.source,
    ].join("|")),
    pericia: "arcanismo", alvo: "arcano", minutos: 10, barulho: false,
    rotulo: "ler o arcano", dcPadrao: DC("incomum"), lePergunta: true,
  },

  /* ============================================================
     A SEGUNDA LEVA (v9.67)

     O catálogo tinha quinze entradas e uma lacuna que dá para medir:
     QUATRO das dezoito perícias da ficha não tinham como aparecer no
     jogo. Acrobacia, Fortitude, Montaria e Atuação existiam na tela
     de personagem, custavam pontos para treinar, e não havia frase
     nenhuma no mundo que as convocasse. Um jogador podia gastar a
     especialização inteira em Acrobacia e nunca rolar uma.

     E dentro das perícias já cobertas faltavam os momentos mais
     comuns de uma mesa: desarmar a armadilha (numa masmorra cheia
     delas), atravessar a nado, saltar o vão, empurrar o que é
     pesado, escapar das cordas, orientar-se no ermo, dizer de que
     alguém morreu.

     A régua para entrar aqui é a mesma que sempre foi, e é o que
     protege isto de virar uma lista de gatilhos: VERBO DE ESFORÇO
     DECLARADO. "Olho o cavalo" não é Montaria; "domo o cavalo que
     empinou" é. O falso positivo custa uma chamada e uma cena; o
     falso negativo só devolve o turno ao Mestre, que é o lado
     seguro de errar.
     ============================================================ */
  {
    /* A armadilha existia na masmorra e não havia como declarar que se
       tenta desarmá-la: o jogador passava por cima e torcia. */
    /* 13/10 (MM11 · 10.ª sessão, M65): "…procuro a ferraria e compro uma
       arma boa, pois estou desarmada." rolou "desarmar a armadilha", dif.
       18, numa ferraria — o rx era a RAIZ "desarm", e "desarmada" tem a
       raiz. O composer sumiu (só "Rolar o dado"), o d20 deu 13 e a lâmina
       de um gatilho que não existia levou 11 de 22 PV. Duas portas fecham:
       o verbo na primeira pessoa (ou o infinitivo de quem tenta) COM o
       objeto ("desarmo a armadilha", "tento desativar o mecanismo") — nunca
       a raiz, nunca o particípio de estado (ESTADO_NAO_E_ACAO, abaixo) —, e
       `precisaDe`: só há o que desarmar quando há uma armadilha conhecida
       em cena (OBJETO_DO_TESTE). Sem ela, o catálogo segue para a próxima
       entrada, e a frase vai ao Mestre como sempre. */
    id: "desarmar",
    rx: new RegExp([
      /\b((desarmo|desarmar|desarmando|desativo|desativar|desativando|neutralizo|neutralizar|neutralizando)\s+(?:(?:a|o|as|os|essa|esse|esta|este|aquela|aquele|uma|um)\s+)?(armadilhas?|mecanismos?|gatilhos?|travas?|bombas?|dispositivos?|placas?|fios?|molas?|alcapao|disparador|engenhos?|runas?|selos?)\b|corto o fio|trav(o|ar) o mecanismo|prendo o gatilho|cal[cç]o a placa)/.source,
      /* CS (11/11, o corpus das situações): travar a placa, desmontar o mecanismo, encravar um prego no gatilho, cortar o fio esticado — o estudo conta 85 pedidos, quase todos diante do mecanismo */
      /\b(travo|calco|prendo|imobilizo|bloqueio|encravo) (a|o) (placa|gatilho|mola|mecanismo|alcapao|lamina|disparador)|\bdesmont(o|ar) (a|o) (mecanismo|armadilha|gatilho|disparador)|\b(enfio|meto|encaixo|ponho)\b[^.!?]{0,25}\bn[oa] (mecanismo|gatilho|engrenagem|mola|disparador)|\bfio esticado|\bcorto (o|a) (fio|arame|linha)\b/.source,
    ].join("|")),
    pericia: "prestidigitacao", alvo: "armadilha", minutos: 5, barulho: false,
    rotulo: "desarmar a armadilha", dcPadrao: DC("dificil"),
    precisaDe: "armadilha",
  },
  {
    id: "nadar",
    rx: new RegExp([
      /\b(nado|nadar|atravesso a nado|me jog(o|ar) n[oa] (agua|[aá]gua|rio|mar)|mergulho (n|at[eé]|para))/.source,
      /* CS (11/11, o corpus das situações): o gerúndio («atravesso o esgoto nadando») */
      /\bnadando\b/.source,
    ].join("|")),
    /* EM1 (o corpus da mesa): «pergunto a Hakon se ele sabe nadar» é conversa */
    naoSe: /\bsabe(s|m)? nadar\b|\bse (ele|ela|eles|elas|voce|tu) nada\b/,
    pericia: "atletismo", alvo: "nado", minutos: 10, barulho: false,
    rotulo: "atravessar a nado", dcPadrao: DC("comum"), corpo: true,
  },
  {
    id: "saltar",
    rx: new RegExp([
      /\b(salto (o\b|a\b|para|por cima|sobre)|pulo (o\b|a\b|para|por cima|sobre|do\b)|dou um salto|me atir(o|ar) (para|sobre|por))/.source,
      /* CS (11/11, o corpus das situações): de um telhado para o outro, pra dentro da carroça, de pedra em pedra — o vão dito pelos dois lados («salto da cama» não tem o outro lado). Só o vão: «salto do balcão para o lustre» continua a acrobacia do improviso (MM4) */
      /\b(salto|pulo) (pra|pro)\b|\b(salto|pulo) (de|do|da) (um |uma )?(telhado|muro|galho|rocha|pedra|barco|varanda|sacada|ponte|beiral|margem|penhasco)\b[^.!?]{0,30}\b(para|pra|pro) (o|a|um|uma) (outro|outra|telhado|muro|galho|rocha|margem|barco|ponte|beiral|monte|varanda|sacada)\b|\b(salto|pulo) de (pedra|telhado|galho|rocha|tronco|barco|viga) em\b/.source,
      /* 19/11 (o-mestre-vivo.md §19): o salto no gerúndio, que é como a fuga se diz — «atravesso o cais pulando por cima dos barcos» (sessão mv-2, T22) e «pulando de barco em barco» não casavam nada */
      /\b(pulando|saltando) (por cima d\w*|por sobre|sobre (o|a|os|as)|de (pedra|telhado|galho|rocha|tronco|barco|viga|barril|caixote|mastro) em)\b/.source,
    ].join("|")),
    pericia: "atletismo", alvo: "salto", minutos: 0, barulho: false,
    rotulo: "saltar o vão", dcPadrao: DC("incomum"), corpo: true, queda: true,
  },
  {
    /* vem DEPOIS da tranca de propósito: "forço a porta" é arrombamento, e
       a tranca está antes no catálogo. Aqui mora o resto do que é peso —
       a pedra, a grade, o que precisa ser segurado antes de cair. */
    id: "forcar",
    rx: /\b(empurro (a\b|o\b)|arrasto (a\b|o\b)|levanto (a\b|o\b|esse|essa)|movo (a\b|a pedra|o bloco)|seguro (a|o) (porta|port[aã]o|grade|pedra|viga|corda)|entorto|arranco (a|o) (grade|barra|tabua|t[aá]bua)|fa[cç]o alavanca|queda de bra[cç]o)/,
    /* M3 (18/11, o exame do Mestre, metade A): a alavanca na fresta e a queda de braço — força contra coisa
       ou contra alguém */
    /* MM4: "levanto a caneca e brindo" rolava Atletismo contra 15 — o corpus
       do improviso achou. O que se ergue com dois dedos não é peso; a lista é
       de coisas leves e de partes do próprio corpo, que é onde "levanto" e
       "arrasto" deixam de ser esforço e viram gesto. */
    naoSe: /\b(levanto|arrasto|empurro) (a|o) (caneca|copo|taca|mao|maos|braco|cabeca|olhar|voz|sobrancelha|vela|lanterna|tocha|chapeu|capuz|garrafa|bandeira|punho|cadeira|banco|banquinho|cortina|manga|gola|saia|capa|pe|tela|lona|tapete|tapecaria|pano|quadro|lencol|cobertor|biombo|esteira)\b|\b(seguro|empurro) a porta (para|e entro|e saio|e passo|devagar|aberta)\b|\bempurro a porta\b(?![^.!?]{0,40}\b(emperrad\w*|trancad\w*|pres[ao]|travad\w*|pesad\w*|ombro|for[cç]a|n[aã]o (abre|cede)|resist\w*|enferrujad\w*|inchad\w*))/,
    /* EM1 (o corpus da mesa): «empurro a porta do Escudo Rachado e procuro
       a Berengária» é entrar. Empurrar uma porta só é peso quando ela
       resiste — emperrada, trancada, inchada, ao ombro. */
    /* 19/11 (o-mestre-vivo.md §19): A TENTATIVA FECHA PELO OBJETO. A chave era
       «lugar|peso»: um Atletismo falho contra uma pessoa (sessão mv-3, T22)
       fechou, sete turnos depois, uma busca atrás de uma tela (T29 — «já
       tentou vencer o peso aqui»). Uma tentativa é ação+alvo: a pedra que
       não cedeu não fecha a grade do lado. E a tela, a lona, o tapete, o
       quadro não são peso (o naoSe, acima): afastá-los é procurar atrás. */
    /* 22/11 (a décima sessão do Mestre vivo, T34 e T44): «tomo o odre vazio da mão
       de Rhogar» falhou, e dez turnos depois «tomo a faca da mão da mulher de
       avental» ouviu «↺ você já tentou aqui» — o tomar (o veredito da troca o
       lê como força, desafios.js abaixo) não tinha objeto na chave, e a chave
       era a da feira inteira. A coisa e a mão de quem a segura vão na chave. */
    objetoDaChaveDe: /\b(?:empurro|arrasto|levanto|movo|seguro|entorto|arranco|tomo|arrebato|puxo|agarro)\s+((?:a|o|as|os|esse|essa|este|esta|aquele|aquela)\s+[^.!?;:,]{2,40})/,
    pericia: "atletismo", alvo: "peso", minutos: 5, barulho: true,
    rotulo: "vencer o peso", dcPadrao: DC("incomum"), corpo: true,
  },
  {
    id: "equilibrio",
    rx: new RegExp([
      /\b(me equilibr(o|ar)|atravesso (a|o) (viga|corda|tronco|parapeito|beiral|telhado)|ando pel[ao] (viga|corda|beiral|parapeito)|passo pel[ao] (peitoril|beiral|parapeito))/.source,
      /* CS (11/11, o corpus das situações): a borda, a viga, o gelo, a ponte que balança, o convés que joga, o chão que escorrega — o estudo conta 29 pedidos, e o verbo é andar: o que pede o dado é o chão */
      /\batravesso (a|o) (gelo|lago congelado|rio congelado|ponte de corda|ponte suspensa|ponte pensil|passarela|prancha|tabua|corda bamba)/.source,
      /\b(atravesso|passo|cruzo|vou|corro|ando)\b[^.!?]{0,30}\b(ponte (de corda|suspensa|pensil|que balanca|podre|bamba)|corda (esticada|bamba))/.source,
      /\b(caminho|ando|corro|vou|sigo|passo|avanco) (por cima |em cima )?(d?[ao]s? |pel[ao]s? )(viga|vigas|corda|beiral|parapeito|cumeeira|passarela|prancha|tabua|tronco|peitoril|ameias?|borda do telhado|beira do telhado|beira do precipicio|beira do abismo|muro estreito)\b/.source,
      /\b(me mantenho|fico|continuo|permaneco) (em|de) pe (no|na|em cima|sobre)\b/.source,
      /\b(ando|caminho|atravesso|passo|desco|corro|vou|sigo|avanco)\b[^.!?]{0,50}\bsem (escorregar|cair|perder o equilibrio|tropecar|olhar (pra|para) baixo)/.source,
      /\b(ando|caminho|atravesso|passo|desco|corro|vou|sigo|avanco)\b[^.!?]{0,40}\b(pedras?|cascalho|tabuas?|telhas?|chao|piso|rochas?|lajes?|seixos?|degraus) (escorregadi\w*|solt[oa]s?|podres?|molhad[oa]s?|encerad[oa]s?|gelad[oa]s?|congelad[oa]s?)/.source,
    ].join("|")),
    pericia: "acrobacia", alvo: "equilibrio", minutos: 2, barulho: false,
    rotulo: "atravessar sem cair", dcPadrao: DC("incomum"), corpo: true, queda: true,
  },
  {
    /* MC1 (10/11, a 18.ª sessão): a prisioneira de mãos atadas a raízes.
       «Forço os pulsos contra as raízes para arrebentá-las» só rolava pelo
       improviso (a família de Força, com a chave de um gesto qualquer); é
       a porta de saída do cativeiro pela força, e tem o seu lugar ao lado
       de `escapar`, que é a mesma porta pelo jeito (Acrobacia, «me
       contorço»). A tentativa é outra — falhar a torcer não fecha o puxar —
       e o preço também: a força rasga a pele que a contorção poupa.
       «Puxo a corda com toda a força» não está aqui: puxar uma corda é o
       improviso de Força (MM4), e só forçar O QUE PRENDE é sair dele. */
    id: "arrebentar",
    rx: /\b(arrebent\w*|rebent\w*|romp(o|er)|estouro|for[cç]o|tor[cç]o|fa[cç]o for[cç]a)\b[^.!?]{0,40}\b(amarras?|cordas?|ra[ií]zes|correntes?|grilh[oõ]es|grilh[aã]o|algemas?|n[oó]s|la[cç]os?|pulsos|cip[oó]s?|tiras?|correias?)\b/,
    naoSe: /\b(dele|dela|deles|delas|do guarda|do bandido|do inimigo|do sino)\b/,
    pericia: "atletismo", alvo: "arrebentar", minutos: 5, barulho: false,
    rotulo: "arrebentar o que prende", dcPadrao: DC("comum"), corpo: true,
  },
  {
    id: "escapar",
    rx: new RegExp([
      /\b(me solt(o|ar)\b|me desvencilh(o|ar)|escapo (da|das|do|dos) (corda|amarra|algema|n[oó]|la[cç]o|rede|teia|agarr)|solto os pulsos|me contor[cç](o|er)|escorrego pel[ao] (grade|abertura|fresta))/.source,
      /* CS (11/11, o corpus das situações): livrar-se da teia, desfazer o nó, tirar as mãos das correntes, passar apertado pela fresta */
      /\bme (livr|libert)(o|ar) d|\b(desfaco|desato|afrouxo) (o|os) nos? d[ao]s? (cordas?|amarras?)|\bescorrego (as maos|os pulsos|a mao|o pulso)/.source,
      /\b(tiro|tirar|solto|soltar|puxo|puxar) (as maos|a mao|os pulsos|o pulso|os bracos|o braco|a perna|o pe) d[ao]s? (cordas?|correntes?|algemas?|grilhoes|grilhao|amarras?|saco|rede|armadilha|teia)/.source,
      /\bme esprem(o|er)|\b(passo|saio|entro|me enfio|rastejo|deslizo)\b[^.!?]{0,40}\b(apertad[oa]|espremid[oa])/.source,
    ].join("|")),
    pericia: "acrobacia", alvo: "escapar", minutos: 5, barulho: false,
    rotulo: "escapar do que prende", dcPadrao: DC("incomum"), corpo: true,
  },
  {
    /* FORTITUDE COMO TESTE, NÃO COMO SALVAGUARDA, e a diferença é quem
       começa: quem segura o fôlego para atravessar o alagado está TENTANDO
       algo; quem é envenenado está sofrendo algo. A segunda ninguém pede —
       e por isso não há aqui nenhum "resisto ao veneno". */
    id: "aguentar",
    rx: new RegExp([
      /\b(seguro o f[oô]lego|prendo a respira[cç][aã]o|aguento (a\b|o\b|mais|firme|em p[eé])|suporto (a\b|o\b)|cerro os dentes|fico de p[eé]|marcho (a\b|sem|mais)|viro a noite|bebo com ele)/.source,
      /* CS (11/11, o corpus das situações): a marcha exausta, o fumo, a nevasca, o fedor sem vomitar — o que o herói TENTA aguentar (o estudo: frio, veneno, fôlego, cansaço) */
      /\bseguro a respiracao|\bprendo o folego/.source,
      /* «continuo a…» chega mascarado pelo estado (ESTADO_NAO_E_ACAO), e por isso a marcha conta pelo nome */
      /\b(sigo|marcho|caminho|ando|remo|avanco|marcha|caminhada|viagem|subida|jornada)\b[^.!?]{0,40}\b(mesmo|apesar d[aeo]s?) (exaust\w*|cansa\w*|ferid[oa]|febre|dor|fome|sede|frio)/.source,
      /\bsem (vomitar|desmaiar|cochilar|largar|cuspir)\b/.source,
      /* S19 (12/11, defeito 3): «…aguentando o frio sem bater os dentes» deu Furtividade (com o aviso «alguém na rua vê você», no ermo) */
      /\baguent\w* (o|a) (frio|fome|sede|dor|chuva|vento|cansaco|fedor|fumo|fumaca|calor|garoa|nevasca|neve|geada)\b|\bsem bater (os )?dentes\b/.source,
      /\b(caminho|ando|marcho|sigo|avanco|atravesso)\b[^.!?]{0,20}\b(debaixo|sob|contra|no meio) d[aeo]s? (tempestade|nevasca|neve|chuva|vento|granizo|temporal)/.source,
    ].join("|")),
    pericia: "fortitude", alvo: "aguentar", minutos: 5, barulho: false,
    rotulo: "aguentar", dcPadrao: DC("incomum"), corpo: true,
  },
  {
    id: "cavalgar",
    rx: new RegExp([
      /\b(esporeio|cavalgo|galopo|monto (no|na|o cavalo|a [eé]gua)|conduzo (a|o) (carro[cç]a|carreta|charrete|tren[oó]|barca)|guio (a|o) (carro[cç]a|carreta)|salto com o cavalo)/.source,
      /* CS (11/11, o corpus das situações): controlar o cavalo assustado, as rédeas, a carroça no beco, a mula no vau */
      /\b(controlo|domino|domo|contenho|freio) (o|a) (cavalo|egua|montaria|mula|potro|burro|garanhao)|\b(puxo|aperto|firmo) (as|a) redeas?/.source,
      /\b(guio|conduzo) (a|o) (carro de bois|carroca|carreta|charrete|carruagem|diligencia|treno)|\b(aperto|acelero|apresso|forco) (o passo d[oa] |o galope d[oa] )?(cavalo|egua|mula|montaria)\b|\bfaco (a|o) (carroca|cavalo|egua|mula|montaria|carro de bois|potro|carruagem|charrete)\b/.source,
    ].join("|")),
    pericia: "montaria", alvo: "montaria", minutos: 5, barulho: false,
    rotulo: "dominar a montaria", dcPadrao: DC("comum"), corpo: true, queda: true,
  },
  {
    id: "acalmar_bicho",
    rx: new RegExp([
      /\b(acalmo (o|a) (cavalo|[eé]gua|c[aã]o|cachorro|mula|boi|bicho|animal|fera|besta)|me aproxim(o|ar) devagar d|estendo a m[aã]o para (o|a) (bicho|animal|cavalo|c[aã]o)|falo baixo com (o|a) (bicho|animal|cavalo))/.source,
      /* CS (11/11, o corpus das situações): amansar, ganhar a confiança, deixar o cão vir, o osso para o cão de guarda — o bicho pelo nome comum (ANIMAIS) */
      "\\b(acalm|amans|seren|sosseg|tranquiliz)\\w* (o|a|os|as|meu|minha|meus|minhas) (\\w+ )?" + ANIMAIS + "\\b",
      /* M3 (18/11, o exame do Mestre, metade A): o bicho é muitas vezes o do herói («acalmo meu cavalo»), e
         acalmá-lo também se diz falando baixinho ou segurando a montaria */
      "\\bfalo (baixo|baixinho|manso|mansinho|com calma|com jeito) com (o|a|os|as|meu|minha) (\\w+ )?" + ANIMAIS,
      "\\b(seguro|controlo|contenho|domino|segurar|controlar|conter|dominar) (o|a|meu|minha) (\\w+ )?(cavalo|egua|mula|burro|potro|montaria)\\b",
      "\\bganh(o|ar) a confianca d(o|a|os|as) (\\w+ )?" + ANIMAIS + "|\\bamizade com (o|a|os|as) (\\w+ )?" + ANIMAIS,
      "\\bdeixo (o|a) (\\w+ )?" + ANIMAIS + " (vir|chegar|cheirar|se aproximar)",
      "\\b(afasto|distraio) (o|a|os|as) (\\w+ )?" + ANIMAIS + "\\b[^.!?]{0,30}\\bcom (um|uma|o|a) (osso|carne|pedaco|petisco|comida|pao)",
      "\\b(dou|ofereco|atiro|jogo)\\b[^.!?]{0,40}\\b(ao|a|aos|as) (\\w+ )?" + ANIMAIS + "\\b[^.!?]{0,40}\\b(para|pra) (ele |ela |eles |elas )?(me deixar|deixar|se acalmar|acalmar|ficar quiet|parar|nao latir|nao ladrar|confiar|andar|me seguir)",
    ].join("|")),
    pericia: "montaria", alvo: "bicho", minutos: 5, barulho: false,
    rotulo: "acalmar o bicho", dcPadrao: DC("incomum"),
  },
  {
    id: "atuar",
    rx: /\b(canto (para|na|no|uma)|toco (para|a|o|na|no) (m[uú]sica|ala[uú]de|flauta|harpa|tambor|sala|taverna|gente|mesa)|conto uma hist[oó]ria|declamo|recito|dan[cç]o (para|pra|pro)|fa[cç]o um n[uú]mero|subo no palco|puxo uma can[cç][aã]o)/,
    pericia: "atuacao", alvo: "atuacao", minutos: 15, barulho: true,
    rotulo: "prender a sala", dcPadrao: DC("incomum"),
    /* NÃO é `social`, e a suíte flagrou isto: `social` liga a escada do
       PEDIDO — quanto custa arrancar uma coisa de UMA pessoa —, e cantar
       para uma taverna não pede nada a ninguém. A plateia é uma sala, não
       um interlocutor: não há relação, não há alavanca, não há o que ela
       ceda. É um teste de perícia contra o ambiente, e o número é o do
       catálogo. */
  },
  {
    id: "orientar",
    rx: new RegExp([
      /\b(me orient(o|ar)|acho o (norte|caminho|rumo)|leio o c[eé]u|leio as estrelas|procuro (a|um)?\s*(um )?(po[cç]o|abrigo|[aá]gua|agua)|monto acampamento no|escolho onde acampar|ca[cç]o (algo|comida|bicho))/.source,
      /* M3 (18/11, o exame do Mestre, metade A): calcular a hora ou o rumo pelo que se vê */
      /\b(calcul|estim|adivinh|descobr)\w* (a hora|que horas sao|o rumo|a direcao)\b/.source,
      /* CS (11/11, o corpus das situações): o musgo, as estrelas, sem nos perdermos, a saída das catacumbas, o grupo pela neblina */
      /\b(onde fica|para que lado fica|pra que lado fica|que lado e) (o|a) (norte|sul|leste|oeste|nascente|poente|vila|aldeia|cidade|estrada|saida|costa|mar|rio)|\bsem (me|nos) perder|\bnao (me|nos) perder/.source,
      /\b(conduzo|guio|levo|atravesso|sigo|ando|vou)\b[^.!?]{0,40}\bsem (estrada|trilha|caminho|mapa|bussola)|\b(encontro|acho|busco|procuro|tento achar|reencontro) (o|a) (rumo|caminho de volta|caminho certo|trilhas?|trilhos?|saida d)/.source,
      /\b(sigo|escolho|guio|navego|me guio|me oriento|descubro|atravesso)\b[^.!?]{0,50}\b(pel[oa]s?|guiando-me pel[oa]s?|me guiando pel[oa]s?) (musgo|estrelas|sol|lua|vento|corrente de ar|dunas)/.source,
      /\b((guio|conduzo|levo) (o grupo|a caravana|o bando|os outros|todos)|nos (guio|conduzo|levo))\b[^.!?]{0,30}\b(pela|pelo|por|atraves d[ao]s?) (mata|floresta|neblina|nevoa|serra|montanha|montanhas|pantano|deserto|charneca|ermo|bosque|selva|tuneis|catacumbas|caverna|escuridao|tempestade|dunas)/.source,
    ].join("|")),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): perguntar o caminho a alguém é conversa */
      /\bpergunt\w* (a|ao|as|aos|pra|pro|para)\b/.source,
    ].join("|")),
    pericia: "sobrevivencia", alvo: "orientar", minutos: 40, barulho: false,
    rotulo: "não se perder", dcPadrao: DC("comum"), dispensavel: true,
  },
  {
    id: "diagnosticar",
    rx: new RegExp([
      /\b(examino o (corpo|cad[aá]ver|ferimento|ferido|morto|doente)|de que (ele|ela|isso) morreu|do que (ele|ela) (est[aá] doente|padece)|vejo o que (ele|ela) tem|abro o corpo|checo o pulso)/.source,
      /* CS (11/11, o corpus das situações): do que morreu, se foi envenenado, se a ferida é grave, se a perna está partida — o estudo conta 46 pedidos, a causa da morte à frente */
      /\b(vejo|verifico|confiro|checo|examino|olho|descubro|tento (ver|saber|descobrir|perceber)|percebo)\b[^.!?]{0,50}\bse\b[^.!?]{0,40}\b(drogad[oa]s?|envenenad[oa]s?|infec?cionad[oa]s?|desmaiad[oa]|doente|com febre|tem (a|uma) (febre|doenca|peste))\b/.source,
      /\b(ferida|ferimento|corte|mordida|queimadura|lesao)\b[^.!?]{0,40}\b(grave|graves|fundo|funda|infec?cionad\w*)\b|\b(perna|braco|costelas?|osso|mao|dedos?|nariz|clavicula|pulso|tornozelo|joelho)( d[oa] \w+)? (esta|estao|foi|foram) (partid|quebrad|desloc)/.source,
      /\b(de|do) que (doenca|mal|veneno|peste|febre)\b|\b(de|do) que [^.!?]{0,30}\bmorre(u|ram)\b|\b(ha|faz) quanto tempo (o|a) (corpo|cadaver|morto|morta)\b/.source,
      /\bexamin\w* (o|a|os|as) \w+ (na|no|nos|nas|da|do) (pele|labios|lingua|ventre|garganta|unhas|gengivas)\b|\bavalio (a|o) (ferida|ferimento|estado d|mordida|queimadura)|\bapalpo (o|a) (ventre|barriga|perna|braco|costela|peito|ferid)/.source,
    ].join("|")),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): perguntar à curandeira é conversa */
      /\bpergunt\w* (a|ao|as|aos|pra|pro|para)\b/.source,
    ].join("|")),
    pericia: "medicina", alvo: "diagnostico", minutos: 15, barulho: false,
    rotulo: "ler o corpo", dcPadrao: DC("incomum"), dispensavel: true, lePergunta: true,
  },
  {
    id: "heraldica",
    rx: new RegExp([
      /\b(de quem (é|e) (esse|este|aquele) (bras[aã]o|estandarte|s[ií]mbolo|emblema)|reconhe[cç]o (o|esse|este) (bras[aã]o|estandarte|emblema|sotaque|dialeto)|que casa (é|e)|de que reino|que ordem (é|e) essa)/.source,
      /* CS (11/11, o corpus das situações): reconhecer a libré, identificar a bandeira, a que família pertence o sinete */
      "\\b(reconhe[cç]\\w*|identific\\w*) (o|a|os|as|esse|essa|este|esta|aquele|aquela) " + HERALDICA,
      /* 20.ª sessão (T9): «examino o sinete contra a luz. Conheço este selo?»
         não rolou nada, e a resposta veio da imaginação — «conheço» é o
         reconhecer dito na primeira pessoa, à pergunta */
      "\\b(conhe[cç]o|ja vi) (o|a|os|as|esse|essa|este|esta|aquele|aquela) " + HERALDICA,
      HERALDICA + "\\b[^.!?]{0,50}\\b(de quem|de que (casa|familia|reino|ordem|guilda|cla))\\b|\\b(de quem|de que (casa|familia|reino|ordem|guilda|cla))\\b[^.!?]{0,40}\\b" + HERALDICA,
      /\b(a que|de que|qual) (casa|familia|ordem|guilda|cla|reino) (nobre )?(pertence|e|sao|vem)\b|\bque casa nobre (e|era|sera)\b/.source,
    ].join("|")),
    naoSe: new RegExp([
      /* CS (11/11, o corpus das situações): perguntar a alguém de que casa ele é é conversa, e a resposta é dele */
      /\bpergunt\w* (a|ao|as|aos|pra|pro|para)\b/.source,
      /\b(es tu|tu es|voce e|sois)\b/.source,
    ].join("|")),
    pericia: "saberes", alvo: "heraldica", minutos: 2, barulho: false,
    rotulo: "reconhecer de onde vem", dcPadrao: DC("incomum"), dispensavel: true, lePergunta: true,
  },
  {
    id: "falsificar",
    rx: new RegExp([
      /\b(falsific|forjo (a|o) (assinatura|documento|carta|ordem|salvo-conduto)|imito (a letra|a assinatura|o timbre)|adulter(o|ar) (o|a))/.source,
      /* CS (11/11, o corpus das situações): a licença falsa, a letra imitada, o carimbo, a data alterada — o estudo conta 15 pedidos de falsificação */
      /\bforj(o|ar) (a|o|um|uma) (assinatura|documento|carta|ordem|salvo-conduto|salvo conduto|selo|lacre|licenca|passe|mapa|bilhete|recibo|carimbo|registo|registro)|\bimit(o|ar) (a|o) (letra|assinatura|timbre|caligrafia|carimbo|selo|sinete|lacre)/.source,
      /\bcopio (o|a) (selo|sinete|lacre|assinatura|carimbo)\b[^.!?]{0,30}\b(cera|nova|novo|papel|falso|falsa)|\b(faco|escrevo|desenho|preparo|redijo) (um|uma) (licenca|carta|documento|bilhete|mapa|ordem|passe|salvo-conduto|salvo conduto|recibo|contrato|selo|copia) (falsa|falso|forjad[ao])/.source,
      /\b(faco|cunho) moedas falsas|\brasur(o|ar)\b|\baltero (a|o) (data|nome|valor|documento|registo|registro|salvo-conduto|contrato)/.source,
    ].join("|")),
    pericia: "enganacao", alvo: "falsificar", minutos: 40, barulho: false,
    rotulo: "falsificar", dcPadrao: DC("dificil"),
  },
  {
    /* seguir uma PESSOA agora não é ler um rastro no chão: rastrear vem
       antes no catálogo e cuida das pegadas; isto é a sombra atrás de
       alguém que ainda está andando, e falhar aqui é ser notado. */
    id: "seguir_alguem",
    rx: new RegExp([
      /\b(sigo (ele|ela|o|a|os|as)\s*\w*\s*(sem ser|de longe|a dist[aâ]ncia|discretamente)|vou atr[aá]s del|encal[cç]o|sigo os passos del|fico na cola)/.source,
      /* CS (11/11, o corpus das situações): ir atrás de alguém sem ele perceber, de longe, misturado na feira — a sombra que o estudo conta (23 pedidos) */
      /\b(sigo|persigo|acompanho|vou atras d\w*|ando atras d\w*|fico atras d\w*|vou na sombra d\w*|sigo na sombra d\w*)\b[^.!?]{0,50}\b(sem (ser (vist|notad|percebid)|que (ele|ela|eles|elas|ninguem) (perceb|not|me ve|veja|repare)|(ele|ela|eles|elas|ninguem) (perceber|notar|me ver|ver|reparar))|de longe|a distancia|discretamente|escondid[oa]|nas sombras|misturad[oa])/.source,
      /\bna sombra d(o|a|e)\b[^.!?]{0,40}\bsem\b/.source,
    ].join("|")),
    pericia: "furtividade", alvo: "perseguir", minutos: 20, barulho: false, testemunha: true,
    rotulo: "seguir sem ser notado", dcPadrao: DC("incomum"),
  },
];

/* ---------------- COMO SE DIZ (v9.64) ----------------
   O jogador deixou de pedir testes. Uma recusa seca ("não se pede teste")
   seria uma regra nova sem ensinar a gramática que ela exige — e quem
   escreve "peço um teste de Percepção" está tentando fazer algo, não
   quebrar a regra. Então a recusa vem com a frase que ELE teria escrito
   para conseguir aquilo, tirada do mesmo catálogo que a leria.

   Não está no catálogo acima de propósito: `rx` é o que o sistema LÊ, e
   isto é o que o sistema ENSINA. Misturar os dois faria alguém, um dia,
   ajustar a frase de exemplo e mexer sem querer na detecção. */
const COMO_SE_DIZ = {
  buscar: "reviro o quarto atrás de um esconderijo",
  investigar: "leio os vestígios para saber o que aconteceu aqui",
  escutar: "encosto o ouvido na porta",
  fraqueza: "tento lembrar o que sei sobre essa criatura",
  lembrar: "o que eu sei sobre a ponte velha?",
  mentira: "tento saber se ele está mentindo",
  tranca: "forço a fechadura com a gazua",
  escalar: "escalo o muro pelo lado da hera",
  furtar_se: "me esgueiro pela sombra até a porta dos fundos",
  bater_carteira: "surrupio a bolsa do cinto dele",
  convencer: "tento convencer o guarda a me deixar passar",
  /* sem segredo guardado na mesa, a frase é lida como convencer — e é isso
     mesmo: insistir só vira "fazer falar" quando há o que a cidade cala */
  fazer_falar: "insisto com a taverneira até ela me dizer o que se passa no velho poço",
  intimidar: "ameaço o taverneiro para ele falar",
  mentir: "minto dizendo que sou o novo estalajadeiro",
  rastrear: "sigo as pegadas na lama",
  estancar: "trato o ferimento antes que ele piore",
  arcano: "examino o selo para reconhecer a magia",
  impressionar: "chego junto dela e puxo conversa",
  desarmar: "desarmo a armadilha antes de pisar nela",
  nadar: "atravesso a nado até a outra margem",
  saltar: "salto o vão até o outro telhado",
  forcar: "empurro a pedra que trava a passagem",
  equilibrio: "atravesso a viga sem olhar para baixo",
  arrebentar: "forço os pulsos até arrebentar as cordas",
  escapar: "me solto das cordas torcendo os pulsos",
  aguentar: "seguro o fôlego e sigo em frente",
  cavalgar: "esporeio o cavalo por dentro do bosque",
  acalmar_bicho: "acalmo o cavalo que empinou",
  atuar: "canto para a taverna inteira",
  orientar: "leio o céu para achar o rumo",
  diagnosticar: "examino o corpo para saber de que ele morreu",
  heraldica: "reconheço esse brasão",
  falsificar: "falsifico o salvo-conduto",
  seguir_alguem: "sigo ele de longe, sem ser notado",
};
export function comoSeDiz(id) { return COMO_SE_DIZ[id] || ""; }

export function desafioPorId(id) { return DESAFIOS.find((d) => d.id === id) || null; }
/* O desafio que uma PERÍCIA nomeada resolve. Existe para o hábito antigo —
   "peço um teste de Percepção" — cair na mesma adjudicação de todo o resto,
   em vez de virar uma segunda porta com regras próprias. Toda regra deste
   jogo que mora num só dos dois caminhos vira bug. */
export function desafioPorPericia(id) { return DESAFIOS.find((d) => d.pericia === id) || null; }

/* ============================================================
   OS BOTÕES DO PAINEL

   Achado JOGANDO, e é o terceiro caso nesta mesma sessão do bug de
   sempre: "toda regra que mora num só dos dois caminhos vira bug".

   O painel de Ações tinha seis botões sob o título "Pedir um teste"
   que chamavam a rolagem DIRETO, pela dificuldade velha e sem passar
   pelo livro de tentativas. Toda a v9.59 tinha uma porta dos fundos,
   e por ela dava para farmar testes infinitos exatamente como antes.

   Agora cada botão DECLARA UMA AÇÃO, com a frase canônica que um
   jogador escreveria, e ela entra pela mesma porta de todo o resto.

   E um botão a menos: "Aguentar" era pedir uma salvaguarda, e
   salvaguarda ninguém pede — ela acontece com você. Um botão para ela
   contradizia o próprio sistema que ele deveria servir.
   ============================================================ */
export const ACOES_RAPIDAS = [
  { id: "buscar", icone: "👁", rotulo: "Vasculhar", frase: "vasculho o lugar com atenção", desc: "revirar o lugar atrás do que ele esconde" },
  { id: "investigar", icone: "🔎", rotulo: "Investigar", frase: "investigo os vestígios", desc: "ler o vestígio: quem esteve aqui, o que falta" },
  { id: "escutar", icone: "👂", rotulo: "Escutar", frase: "encosto o ouvido e escuto com atenção", desc: "o que se ouve daqui" },
  { id: "fraqueza", icone: "📖", rotulo: "Lembrar", frase: "tento lembrar o que sei sobre esta criatura, alguma fraqueza", desc: "o que os livros dizem da criatura à frente" },
  { id: "convencer", icone: "🗣", rotulo: "Convencer", frase: "tento convencer", desc: "dobrar uma vontade pela palavra" },
  { id: "intimidar", icone: "😤", rotulo: "Intimidar", frase: "intimido", desc: "impor pela ameaça" },
  { id: "furtar_se", icone: "🌑", rotulo: "Esgueirar", frase: "me esgueiro sem ser visto", desc: "passar sem ser visto nem ouvido" },
  /* a frase precisa casar a própria regex do catálogo — "abrir o que está
     trancado" não casava nada, e o botão caía fora do sistema em silêncio.
     Achado pelo teste que confere botão contra desafio. */
  { id: "tranca", icone: "🚪", rotulo: "Arrombar", frase: "tento arrombar a porta", desc: "a chave, a gazua, a magia ou o ombro" },
];

/* A frase que o botão declara. O motivo digitado pelo jogador entra colado,
   porque é ele que diz CONTRA O QUÊ — "tento convencer" e "tento convencer
   o guarda a nos deixar passar" são a mesma ação com alvos diferentes. */
export function fraseDaAcaoRapida(id, motivo = "") {
  const a = ACOES_RAPIDAS.find((x) => x.id === id);
  if (!a) return String(motivo || "").trim();
  const m = String(motivo || "").trim();
  return m ? `${a.frase} — ${m}` : a.frase;
}

/* ============================================================
   O QUE NÃO PEDE DADO

   Metade de um bom sistema de testes é a lista do que NÃO se rola.
   A régua da mesa tem duas condições, e as duas precisam valer:
   chance real de falhar E consequência por falhar. Andar até o
   balcão falha em quê? Perguntar o nome de alguém custa o quê?
   ============================================================ */
export const SEM_DADO = [
  { rx: /\b(pergunto|pe[cç]o (informa|not[ií]cia)|falo com|converso|cumprimento|saúdo|saudo|digo|respondo|comento|agrade[cç]o|me apresento|dou bom dia|me despe[cç]o|escuto o que ele diz)\b/, porque: "conversa não se rola — só o que a conversa TENTA arrancar" },
  { rx: /\b(ando|caminho|sigo (at[eé]|para)|entro|saio|sento|levanto|olho para|observo o|espero|aguardo|descanso|encosto na parede|me afasto|dou meia volta|volto por onde vim|subo a escada|des[cç]o a escada)\b/, porque: "deslocar-se e olhar não são obstáculos" },
  { rx: /\b(saco|puxo|desembainho|equipo|guardo|bebo|como|visto|acendo|apago a|embainho|abro a bolsa|pego (a|o|meu|minha)|solto a corda|amarro|cal[cç]o)\b/, porque: "usar o que se tem na mão não pede dado" },
  /* ---------------- A SEGUNDA LEVA (v9.67) ----------------
     Meia dúzia de coisas que a leva nova de desafios encostou perigosamente
     perto, e que continuam não sendo teste nenhum. Esta lista cresce JUNTO
     com o catálogo de propósito: cada verbo novo que o sistema aprende a
     reconhecer traz consigo um punhado de frases parecidas que ele não pode
     confundir com esforço. */
  /* O `s?` no fim de cada substantivo não é capricho: `\b` depois de
     "moeda" recusa "moedas", e esse detalhe já matou nove entradas de uma
     vez neste arquivo. É o bug que este projeto mais repete depois da regra
     sem código atrás — e ele reapareceu AQUI, no primeiro teste da leva. */
  { rx: /\b(conto (as|o|os) (moedas?|dinheiro|pratas?|ouro)|guardo o dinheiro|abro a bolsa|conto quanto|somo|divido (a|o|as|os))\b/, porque: "contar o que é seu não tem como dar errado" },
  { rx: /\b(leio (a|o|essa|esse) (placas?|tabuletas?|cartas?|bilhetes?|cartazes?|mural|nome)|escrevo|anoto|assino|desenho no)\b/, porque: "ler e escrever o que está à vista é saber ler, não um obstáculo" },
  { rx: /\b(monto (o|a) (acampamento|barraca|tenda)|acendo a fogueira|deito|durmo|tiro o sono|me cubro|como a ra[cç][aã]o)\b/, porque: "acampar em lugar seguro é rotina, e a rotina não pede dado" },
  { rx: /\b(pago|compro|vendo|entrego (a|o|as|os)|dou (a|o|as|os|para|de presente)|ofere[cç]o (a|o) (m[aã]os?|assentos?|bebidas?))\b/, porque: "o preço já é decidido pelo mercado; a mão que paga não erra" },
  { rx: /\b(rezo|oro|agrade[cç]o (ao|aos|a deusa|ao deus)|acendo (uma )?vela|fa[cç]o o sinal|benzo)\b/, porque: "a prece é do coração, e o que ela move não é decidido por dado de perícia" },
  { rx: /\b(monto no cavalo (parado|amarrado)|desmonto|apeio|amarro (o|os) (cavalos?|bichos?)|dou [aá]gua (ao|para o) (cavalos?|bichos?))\b/, porque: "montar num bicho parado e manso não é dominar montaria" },
  { rx: /\b(respiro fundo|penso|reflito|me lembro de|imagino|conto at[eé] (tr[eê]s|dez)|fecho os olhos)\b/, porque: "pensar não é uma perícia, e o herói sabe o que o jogador sabe" },
];

export function naoPedeDado(texto) {
  const t = norm(texto);
  return SEM_DADO.find((s) => s.rx.test(t)) || null;
}

/* ============================================================
   O IMPROVISO (Fase MM, etapa MM4) — toda ação ganha um dado

   "Atiro a cadeira", "salto do balcão para o lustre", "tento lembrar
   onde vi esse brasão": nenhuma casava o catálogo acima, e a frase que
   não casa virava ficção sem dado — o Narrador decidia sozinho se deu
   certo. O Matt Mercer nunca faz isso. Ele não diz "isso não dá" e não
   decide de cabeça: escolhe o atributo, diz a dificuldade e manda rolar.

   Esta seção é esse gesto, por tabela. Quando nenhum desafio do catálogo
   casa, a frase passa por três perguntas, nesta ordem:

   1. A PENEIRA — é uma ação DECLARADA? Hipótese, pergunta, figura de
      linguagem, passado, negação e fala ao Mestre não são. A peneira não
      foi escrita do zero: as travas de `agressao.js` (NAO_E_AGRESSAO) são
      as primeiras linhas dela, tais quais, e o que vem depois é a mesma
      régua estendida a todo verbo — a de lá só conhecia "atacar".
   2. O GOLPE É DO GOLPE — violência contra alguém não é teste de atributo.
      Fora da luta, "ataco" abre combate (`agressao.js`); dentro dela,
      "atiro a cadeira no bandido" é o golpe do tabuleiro. O improviso
      nunca rouba nenhum dos dois.
   3. A FAMÍLIA DO VERBO — o atributo mais próximo sai de uma tabela de
      verbos (FAMILIAS_DO_IMPROVISO). Sem verbo na tabela, sem dado: o
      falso negativo devolve a vez ao Narrador, que é o lado seguro; o
      falso positivo custa uma rolagem que ninguém pediu e quebra a cena.

   E FICA DE FORA DA LUTA, de propósito. Um desafio rolado no meio do
   combate hoje não gasta a ação do herói nem passa a vez — o catálogo já
   tem esse furo (escalar, saltar), e abrir o improviso lá dentro o
   alargaria para toda frase. Até a economia da ação cobrar o teste, o
   improviso é de fora do combate.

   O resultado tem a MESMA forma de um desafio do catálogo, e é por isso
   que o App não precisa saber que ele existe: `lerAcao` o devolve como
   `teste`, e ele rola, aparece e chega à pauta pelo mesmo caminho.
   ============================================================ */

/* ---------------- A PENEIRA ----------------
   Cada linha é um jeito de uma frase TER o verbo e não SER a ação. */
/* QUEM está do outro lado — gente, bicho, pronome. As duas linhas que
   devolvem o gesto à luta (o golpe improvisado e a disputa) leem a mesma
   lista, para não discordarem sobre o que é "alguém". */
const UM_SER = "(d?el[ea]s?\\b|bandid|guard|home[mn]|mulher|sujeit|bebad|ladr|inimig|criatura|monstr|bicho|lob[oa]|goblin|orc|cultist|soldad|capit|taverneir|mercador|velh|rapaz|moc[oa]|crianc|alguem|assassin|mercenari|brutamont|capang|cachorr|cao\\b)";
const ARTIGO = "(o\\s+|a\\s+|os\\s+|as\\s+|um\\s+|uma\\s+|aquel[ea]\\s+|ess[ea]\\s+)?";
export const NAO_E_IMPROVISO = [
  /* as travas da agressão, as mesmas: figura, hipótese, passado e treino
     de golpe — quem as decidiu para "atacar" já decidiu para o resto */
  ...NAO_E_AGRESSAO,
  {
    id: "golpe", rx: RX_AGRESSAO,
    porque: "declarar violência é abrir a luta ou dar o golpe — é da agressão e do tabuleiro, nunca de um teste de atributo",
  },
  {
    /* atirar, quebrar, bater COM ALGO EM ALGUÉM: é a arma improvisada, e
       arma improvisada é golpe. Sem ser (pessoa, bicho, pronome) do outro
       lado, o mesmo verbo volta a ser teste: "arremesso a corda para o
       outro lado" é Força; "arremesso a cadeira no bandido" não é. */
    id: "golpeImprovisado",
    rx: new RegExp("\\b(arremess|lanc|atir|jog|tac|quebr|bat|esmag|arrebent|derrub|tomb|vir|empurr)\\w*\\s[^.!?]{0,40}?\\b(em cima|na cabeca|na cara|contra|em|no|na|nos|nas|pro|pra)\\s+(d[eoa]s?\\s+)?" + ARTIGO + UM_SER),
    porque: "coisa atirada em alguém é arma improvisada, e arma é golpe — o dado dela é o do ataque",
  },
  {
    /* EMPURRAR OU DERRUBAR ALGUÉM é DISPUTA: dois corpos, dois dados, e a
       tabela é a de `disputa.js` (Fase Y), que existe justamente porque
       "empurrar e derrubar parecem duas regras e são UMA". Uma dificuldade
       fixa aqui seria a segunda régua para o mesmo empurrão — o bug que
       esta casa mais repete. A suíte das ações do jogador pegou isto no
       primeiro dia, com "Empurro com força o bandido". */
    id: "disputa",
    rx: new RegExp("\\b(empurr|derrub|agarr|imobiliz|rasteir|trombo|placo)\\w*\\b[^.!?]{0,30}?\\b" + ARTIGO + UM_SER),
    porque: "empurrar ou derrubar alguém é disputa de dois corpos, e quem a resolve é a tabela da disputa, não um número fixo",
  },
  /* A PERGUNTA, O PENSAR ALTO, A NEGAÇÃO, O JÁ FEITO E A FRASE FEITA
     moravam aqui até a peneira da agressão (Fase MM). Subiram para
     `peneira.js` e chegam por NAO_E_AGRESSAO, no topo desta lista: eram
     duas peneiras para a mesma pergunta, e a de lá deixava passar
     "posso atacar o guarda?". Agora são lidas ORAÇÃO A ORAÇÃO
     (`soODeclarado`), e por isso "Posso? Salto o balcão." ganha o dado
     que a pergunta de antes lhe calava. */
  {
    /* fica aqui, e não na peneira: "Mestre, ataco o guarda" é um ataque
       dito ao Mestre, e "ataco o mestre de armas" também. Para o dado de
       atributo, falar COM o Mestre continua sendo conversa. */
    id: "aoMestre", rx: /\b(mestre|narrador)\b/,
    porque: "falar COM o Mestre é conversa fora da cena, não gesto dentro dela",
  },
  {
    id: "rotina", rx: /^\s*(eu )?(treino|pratico|ensaio|exercito)\b/,
    porque: "treinar é rotina de quem tem tempo, e rotina não pede dado",
  },
  {
    /* O CATÁLOGO JÁ DISSE ISTO (TIPOS_DE_ROLAGEM): salvaguarda acontece
       CONTRA o herói, e ninguém a pede. "Resisto ao veneno" é o jogador
       pedindo para resistir — e é por isso que não há aqui família nenhuma
       com esse verbo. */
    id: "salvaguarda", rx: /\b(resisto|resistir)\b/,
    porque: "resistir é salvaguarda, e a salvaguarda é o mundo que dispara — nunca se pede",
  },
];

/* O que o sistema vê da frase é a AÇÃO, não a fala: "Digo: vou quebrar a
   sua cara" tem "quebrar" dentro da boca do herói, e é ameaça — não um
   teste de Força. Quem tira a fala é a peneira (`soODeclarado`), que
   mascara com espaços em vez de cortar; aqui fica só a máscara, que o
   improviso usa para procurar a ousadia fora do verbo. */
const mascarar = (m) => " ".repeat(m.length);

/* ---------------- A DIFICULDADE ----------------
   O padrão é o obstáculo comum da régua (13) — um desafio que o jogador
   inventou na hora não é, por ser inventado, nem fácil nem difícil. Só a
   OUSADIA declarada mexe no número, e mexe um degrau, uma vez: quem salta
   "de costas" pediu mais do que quem salta. Não se acumula, porque duas
   bravatas na mesma frase ainda são um salto só.

   Onde o verbo JÁ traz a palavra ("bebo de uma vez"), ela é o gesto e não
   a ousadia — a ousadia é procurada fora do trecho do verbo. */
export const CD_DO_IMPROVISO = {
  degrau: "comum",
  ousadia: {
    sobe: 1,
    rx: /\b(de uma vez( so)?|de uma so vez|de costas|no escuro|as cegas|de olhos (fechados|vendados)|vendado|com uma (so )?mao( so)?|sem (as|usar as) maos|de um so (golpe|puxao|salto|folego|gole)|num so (golpe|puxao|salto|folego)|correndo|a galope|em pleno (ar|voo|salto)|de ponta.cabeca|sem olhar)\b/,
  },
};

/* O degrau de cima na régua, sem sair dela. */
function degrauAcima(id, n) {
  const i = DIFICULDADES.findIndex((d) => d.id === id);
  const j = Math.max(0, Math.min(DIFICULDADES.length - 1, (i < 0 ? 2 : i) + (Number(n) || 0)));
  return DIFICULDADES[j];
}

/* ---------------- AS FAMÍLIAS DO VERBO ----------------
   O atributo mais próximo do que a frase FAZ. Cada verbo diz a perícia
   que o cobre (o treino conta, como no 5e: atributo + perícia), e o que
   ele vira no rótulo — "salto" vira "saltar", e é o infinitivo mais o
   resto da frase que o jogador lê na linha do dado.

   `consome`: a ousadia faz parte do gesto ("bebo DE UMA VEZ") e não sobe
   degrau nenhum.

   `nucleo` é o trecho trocado pelo infinitivo; `faz` é o infinitivo, ou
   um mapa quando o núcleo tem mais de uma forma. `faz: ""` quer dizer
   "o que vem depois já é o verbo" — "tento lembrar onde…" vira "lembrar
   onde…".

   A ORDEM IMPORTA: do mais específico ao mais largo. "Forço a memória" é
   Intelecto antes de ser Força; "forço a vista", Percepção.

   `gesto`: o sucesso é o gesto acontecendo (Força, Destreza, Vigor,
   Presença), e não uma informação revelada (Intelecto, Percepção). É o
   que o envelope do teste precisa saber para não mandar o Narrador
   "revelar uma coisa" quando o herói só pulou um balcão.

   `leve`: onde o objeto é leve demais para o verbo ser esforço — "quebro o
   pão", "ergo a caneca". Olhado só nas quatro palavras depois do verbo. */
const LEVE_DEMAIS = /\b(pao|folhas?|paginas?|papel|bilhetes?|cartas?|fio|flor|flores|erva|graveto|galho seco|penas?|casca|lacre|ovos?|noz|caneca|copo|taca|colher|garfo|vela|chave|moedas?|dados?|pedrinhas?|seixo|maos?|bracos?|olhos?|olhar|voz|sobrancelhas?|cabeca|dedos?|queixo|chapeu|capuz|punho)\b/;

export const FAMILIAS_DO_IMPROVISO = [
  {
    id: "intelecto", atributo: "intelecto", pericia: "saberes", minutos: 5,
    corpo: false, dispensavel: true, gesto: false, custo: "improviso_intelecto",
    verbos: [
      { rx: /\b(tento|procuro|busco|vou|preciso) (me )?(lembrar|recordar)\b/, nucleo: /\b(tento|procuro|busco|vou|preciso) (me )?/, faz: "" },
      { rx: /\b(puxo pela|puxo da|forco a|vasculho a|reviro a|busco na) memoria\b/, nucleo: /\b(puxo pela|puxo da|forco a|vasculho a|reviro a|busco na) memoria\b/, faz: "buscar na memória" },
      { rx: /\brecordo\b/, nucleo: /\brecordo\b/, faz: "recordar" },
      { rx: /\b(decifro|decifrar)\b/, nucleo: /\b(decifro|decifrar)\b/, faz: "decifrar", pericia: "investigacao" },
      /* CS (11/11, o corpus das situações): o enigma, a charada, a senha, a lógica das alavancas — a cabeça crua, sem saber guardado (o estudo: 145 pedidos de Inteligência) */
      { rx: /\b(resolvo|resolver|desvendo|desvendar)\s+(o|a|os|as|esse|essa|este|esta|aquele|aquela)\s+(enigma|charada|quebra-cabeca|quebra cabeca|adivinha|adivinhacao|cifra|codigo|problema)/, nucleo: /\b(resolvo|resolver|desvendo|desvendar)\b/, faz: { resolvo: "resolver", resolver: "resolver", desvendo: "desvendar", desvendar: "desvendar" } },
      { rx: /\b(entender|entendo|perceber|percebo|descobrir|descubro|achar|acho|adivinhar|adivinho|deduzir|deduzo|encontrar|encontro)\s+(a|o)\s+(logica|truque|segredo|padrao|sequencia|ordem certa|resposta|senha|combinacao)\b/, nucleo: /\b(entender|entendo|perceber|percebo|descobrir|descubro|achar|acho|adivinhar|adivinho|deduzir|deduzo|encontrar|encontro)\b/, faz: { entendo: "entender", percebo: "perceber", descubro: "descobrir", acho: "achar", adivinho: "adivinhar", deduzo: "deduzir", encontro: "encontrar" } },
      { rx: /\bfaco as contas d[oa] (livro|registo|registro|caderno|contabilidade)/, nucleo: /\bfaco\b/, faz: "fazer" },
      { rx: /\b(traduzo|traduzir)\b/, nucleo: /\b(traduzo|traduzir)\b/, faz: "traduzir" },
      { rx: /\b(calculo|estimo) (a|o) (distancia|altura|trajetoria|angulo|profundidade|queda)/, nucleo: /\b(calculo|estimo)\b/, faz: { calculo: "calcular", estimo: "estimar" }, pericia: "investigacao" },
      { rx: /\b(tento|procuro|vou) (entender|descobrir|compreender|deduzir|adivinhar) (como|o que|de onde|quem|por que|porque|qual|quais|onde|quando|se)\b/, nucleo: /\b(tento|procuro|vou) /, faz: "", pericia: "investigacao" },
      { rx: /\bavalio (a|o|essa|esse|aquela|aquele|esta|este) (joia|peca|espada|pedra|gema|anel|colar|quadro|obra|arma|armadura|moeda|tapecaria|estatua|reliquia)/, nucleo: /\bavalio\b/, faz: "avaliar", pericia: "investigacao" },
      { rx: /\bestudo (o|a|esse|essa|este|esta) (mapa|mecanismo|engrenagem|planta|diagrama|livro|pergaminho|inscricao|simbolo|desenho|codigo|enigma)/, nucleo: /\bestudo\b/, faz: "estudar", pericia: "investigacao" },
      { rx: /\bidentifico (a|o|essa|esse|aquela|aquele|esta|este) (planta|erva|veneno|cogumelo|flor|raiz|fruta|bebida|po|liquido|metal|minerio|pedra|tecido|cheiro)/, nucleo: /\bidentifico\b/, faz: "identificar" },
    ],
  },
  {
    id: "percepcao", atributo: "percepcao", pericia: "percepcao", minutos: 5,
    corpo: false, dispensavel: true, gesto: false, custo: "improviso_percepcao",
    verbos: [
      { rx: /\b(tento|procuro|busco|vou) (perceber|notar|reparar|distinguir|enxergar|avistar|ouvir|captar|flagrar)\b/, nucleo: /\b(tento|procuro|busco|vou) /, faz: "" },
      { rx: /\b(fico|me mantenho|permaneco|continuo) (atento|alerta|de olho|de vigia|de sentinela|vigiando|de guarda)\b/, nucleo: /\b(fico|me mantenho|permaneco|continuo)\b/, faz: "ficar", minutos: 10 },
      { rx: /\bvigio (a|o|as|os) \w+/, nucleo: /\bvigio\b/, faz: "vigiar", minutos: 10 },
      /* EM1 (o corpus da mesa): Percepção sem verbo de procurar — o olhar de
         quem chega e mede o sítio («paro e olho: quem está de guarda,
         quantas saídas há, se alguém me segue»), o espreitar, o olhar sobre
         o que alguém traz nas mãos. O estudo: «olho em volta / à espreita»
         é Percepção; pegar na coisa e examiná-la é Investigação
         (EXAMINAR_A_COISA). */
      { rx: /\bespreito (pela|pelo|por|atraves|entre|para|la|o|a|os|as|de)\b/, nucleo: /\bespreito\b/, faz: "espreitar" },
      { rx: /\b(olho|observo|reparo)\b[^.!?;]{0,24}\b(quem (esta de guarda|esta de vigia|esta a vigiar|vigia|guarda|entra|sai)|quant[oa]s \w+|se alguem (me )?(segue|vigia|observa|olha)|o lugar e quem|os arredores|o que (ele|ela|eles|elas|[a-z]{3,}) (traz|tem|carrega|leva|segura|esconde))/, nucleo: /\b(olho|observo|reparo)\b/, faz: { olho: "olhar", observo: "observar", reparo: "reparar" } },
      { rx: /\b(forco|apuro|aguco) (a vista|os olhos|o olhar|o faro|o olfato)\b/, nucleo: /\b(forco|apuro|aguco)\b/, faz: "apurar" },
      { rx: /\b(cheiro|provo|fungo) (a|o|esse|essa|este|esta) \w+ (para|pra) (ver|saber|sentir|descobrir|notar) se\b/, nucleo: /\b(cheiro|provo|fungo)\b/, faz: { cheiro: "cheirar", provo: "provar", fungo: "cheirar" } },
      { rx: /\b(pressinto|tento pressentir|sigo (o )?meu instinto|confio no meu instinto|tento sentir se)\b/, nucleo: /\b(pressinto|tento pressentir|tento sentir)\b/, faz: "pressentir", pericia: "intuicao" },
      { rx: /\bleio (o rosto|a expressao|a cara|os olhos|o olhar|a linguagem do corpo) d/, nucleo: /\bleio\b/, faz: "ler", pericia: "intuicao" },
    ],
  },
  {
    id: "presenca", atributo: "presenca", pericia: "persuasao", minutos: 5,
    corpo: false, dispensavel: false, gesto: true, custo: "improviso_presenca",
    verbos: [
      /* social: a conta é a de `social.js` — QUEM está na frente e o quanto se
         pede —, e o livro de tentativas chaveia pela pessoa, como o catálogo */
      { rx: /\b(seduzo|tento seduzir)\b/, nucleo: /\b(seduzo|tento seduzir)\b/, faz: "seduzir", social: true },
      { rx: /\bdistraio (o|a|os|as|ele|ela|eles|elas|aquele|aquela|esse|essa|um|uma)\b|\btento distrair\b/, nucleo: /\b(distraio|tento distrair)\b/, faz: "distrair", pericia: "enganacao", social: true },
      { rx: /\b(animo|encanto|entretenho|inflamo|inspiro) (a|o|os|as) (taverna|sala|multidao|grupo|tropa|gente|povo|homens|plateia|publico|mesa)\b/, nucleo: /\b(animo|encanto|entretenho|inflamo|inspiro)\b/, faz: { animo: "animar", encanto: "encantar", entretenho: "entreter", inflamo: "inflamar", inspiro: "inspirar" }, pericia: "atuacao" },
      { rx: /\b(faco|dou) (um|uma) (discurso|sermao|cena|escandalo|espetaculo|show)\b/, nucleo: /\b(faco|dou)\b/, faz: { faco: "fazer", dou: "dar" }, pericia: "atuacao", barulho: true },
      { rx: /\b(conto (uma|um) (piada|causo|anedota)|improviso (uma|um) (cancao|verso|poema|rima|melodia|discurso))\b/, nucleo: /\b(conto|improviso)\b/, faz: { conto: "contar", improviso: "improvisar" }, pericia: "atuacao" },
      { rx: /\b(finjo|tento fingir) (um|uma) (desmaio|ataque|mal estar|morte|ferimento|convulsao)\b|\b(finjo|tento fingir) (estar|que estou|que sou|ser) (morto|morta|bebado|bebada|doente|ferido|ferida|dormindo|desmaiado|desmaiada|cego|cega|surdo|surda|louco|louca)\b|\b(finjo|tento fingir) (dormir|desmaiar|morrer)\b/, nucleo: /\b(finjo|tento fingir)\b/, faz: "fingir", pericia: "enganacao" },
      { rx: /\bimito (a voz|o sotaque|o canto|o grito|o uivo|o piado|a fala|o chamado)\b/, nucleo: /\bimito\b/, faz: "imitar", pericia: "enganacao" },
      /* CS (11/11, o corpus das situações): impor-se à turba, manter a autoridade, chamar a atenção da praça — o carisma cru (o estudo: 18 pedidos) */
      { rx: /\btento que\b[^.!?]{0,40}\bme (oucam|escutem|sigam|aceitem|respeitem|levem a serio|obedecam|deem ouvidos)\b/, nucleo: /\btento\b/, faz: "tentar" },
      { rx: /\bme (levem|levarem) a serio\b/, nucleo: /\bme (levem|levarem) a serio\b/, faz: "fazer-se levar a sério" },
      { rx: /\b(mantenho|manter|imponho|impor|mostro) (a|minha|a minha) (calma e a )?(autoridade|compostura|presenca|postura|pose)\b/, nucleo: /\b(mantenho|manter|imponho|impor|mostro)\b/, faz: { mantenho: "manter", manter: "manter", imponho: "impor", impor: "impor", mostro: "mostrar" } },
      { rx: /\b(chamo|chamar|prendo|prender) a atencao d(a|o|e) (praca|sala|taverna|multidao|turba|gente|todos|plateia|mesa|rua)/, nucleo: /\b(chamo|chamar|prendo|prender)\b/, faz: { chamo: "chamar", chamar: "chamar", prendo: "prender", prender: "prender" } },
      { rx: /\b(comando|lidero|organizo) (os|as) (homens|guardas|soldados|refugiados|multidao|camponeses|aldeoes|marinheiros|mercenarios|voluntarios|criancas)\b/, nucleo: /\b(comando|lidero|organizo)\b/, faz: { comando: "comandar", lidero: "liderar", organizo: "organizar" } },
    ],
  },
  {
    id: "vigor", atributo: "vigor", pericia: "fortitude", minutos: 10,
    corpo: true, dispensavel: false, gesto: true, custo: "improviso_vigor",
    verbos: [
      { rx: /\bcorro\b[^.!?]{0,30}\b(sem parar|a noite (toda|inteira)|o dia (todo|inteiro)|ate (perder o folego|nao aguentar|cair|o limite)|com todas as forcas|o mais rapido que (posso|consigo)|por (uma|duas|tres|meia|varias) (leguas?|milhas?|horas?))/, nucleo: /\bcorro\b/, faz: "correr" },
      { rx: /\b(bebo|viro|entorno|tomo)\b[^.!?]{0,30}\b(de uma vez|num gole|num so gole|de um gole|de um so gole|sem respirar|ate a ultima gota|de um trago|num trago|de um so trago)/, nucleo: /\b(bebo|viro|entorno|tomo)\b/, faz: "beber", consome: true },
      { rx: /\b(encaro|enfrento|atravesso|suporto) (o frio|a nevasca|a neve|a chuva|o vento|a tempestade|o calor|o sol|a fumaca|o fedor|o gelo|o pantano|o deserto|a febre|a dor)\b/, nucleo: /\b(encaro|enfrento|atravesso|suporto)\b/, faz: { encaro: "encarar", enfrento: "enfrentar", atravesso: "atravessar", suporto: "suportar" } },
      { rx: /\b(mergulho fundo|fico (debaixo|embaixo) d.?agua|fico submerso|fico no fundo)\b/, nucleo: /\b(mergulho|fico)\b/, faz: { mergulho: "mergulhar", fico: "ficar" } },
      { rx: /\bfico acordado\b[^.!?]{0,20}\b(a noite|ate|o turno|de vigia)/, nucleo: /\bfico\b/, faz: "ficar" },
      /* CS (11/11, o corpus das situações): a aposta de quem bebe mais, a pimenta sem pestanejar, carregar a noite toda, correr por uma légua (beber de um trago, acima) */
      { rx: /\b(como|engulo|mastigo|provo)\b[^.!?]{0,40}\bsem (pestanejar|piscar|fazer careta|careta|chorar|reclamar|tossir)\b/, nucleo: /\b(como|engulo|mastigo|provo)\b/, faz: { como: "comer", engulo: "engolir", mastigo: "mastigar", provo: "provar" } },
      { rx: /\b(entro|aceito|topo)\b[^.!?]{0,15}\b(disputa|aposta|competicao|concurso|desafio) de quem (bebe|come|aguenta|corre|nada|rema)\b/, nucleo: /\b(entro|aceito|topo)\b/, faz: { entro: "entrar", aceito: "aceitar", topo: "topar" } },
      { rx: /\b(carrego|remo|cavo|pedalo|trabalho)\b[^.!?]{0,50}\b(sem (descansar|parar|pausa)|(pela|a|durante a) noite (toda|inteira)|o dia (todo|inteiro)|(ate|antes d)o amanhecer)/, nucleo: /\b(carrego|remo|cavo|pedalo|trabalho)\b/, faz: { carrego: "carregar", remo: "remar", cavo: "cavar", pedalo: "pedalar", trabalho: "trabalhar" } },
    ],
  },
  {
    id: "destreza", atributo: "destreza", pericia: "acrobacia", minutos: 0,
    corpo: true, dispensavel: false, gesto: true, custo: "improviso_destreza",
    verbos: [
      { rx: /\b(salto|pulo|saltar|pular)\b[^.!?]{0,40}\b((para|pra) (o|a|os|as|um|uma|outro|outra|dentro|fora|cima|baixo|tras|frente|o lado)|ate (o|a|os|as)|sobre|por cima|em (movimento|disparada|pleno)|no (lustre|rio|poco|lago|mar|abismo|vao|telhado|lombo|dorso)|na (carroca|corda|agua|viga|janela|sacada|borda)|entre (os|as))\b/, nucleo: /\b(salto|pulo|saltar|pular)\b/, faz: { salto: "saltar", pulo: "pular", saltar: "saltar", pular: "pular" } },
      { rx: /\bme (balanc(o|ar)|pendur(o|ar)|dependur(o|ar)|esquiv(o|ar)|jog(o|ar) (para o lado|no chao|atras|para tras|por baixo|por cima|para fora|de lado))\b/, nucleo: /\bme (balanc(o|ar)|pendur(o|ar)|dependur(o|ar)|esquiv(o|ar)|jog(o|ar))\b/, faz: { "me balanco": "balançar-me", "me penduro": "pendurar-me", "me dependuro": "pendurar-me", "me esquivo": "esquivar-me", "me jogo": "jogar-me", "me balancar": "balançar-me", "me pendurar": "pendurar-me", "me dependurar": "pendurar-me", "me esquivar": "esquivar-me", "me jogar": "jogar-me" } },
      { rx: /\bdesvio (d[aoe]s?|para o lado d[aoe]s?) [^.!?]{0,20}\b(flecha|dardo|lamina|faca|pedra|carroca|cavalo|galho|viga|armadilha|machado|garra|jato|chama|fogo|raio|tiro|pedregulho|destrocos|escombros|tronco|barril)/, nucleo: /\bdesvio\b/, faz: "desviar" },
      { rx: /\b(agarro|pego|apanho|seguro)\b[^.!?]{0,30}\b(no ar|antes (que|de) (caia|cair|toque|tocar|bata|bater|chegue|chegar|quebre|quebrar|parta|partir|se espatife|se espatifar|incendeie|pegue fogo)|em pleno voo)/, nucleo: /\b(agarro|pego|apanho|seguro)\b/, faz: "apanhar" },
      /* CS (11/11, o corpus das situações): desviar-se do balde, atirar a coisa à mão de quem a apanha (para o outro lado de um vão é a Força, MM4), o gancho na ameia, cortar a corda com uma flechada — a destreza crua (o estudo: 89 pedidos) */
      { rx: /\bme desvi(o|ar) d/, nucleo: /\bme desvi(o|ar)\b/, faz: "desviar-me" },
      { rx: /\b(atiro|jogo|lanco|arremesso)\b[^.!?]{0,40}\b((para|pra) (o|a) \w+ (apanhar|pegar|agarrar)|ate a mao d|pela (grade|janela|fresta|seteira))/, nucleo: /\b(atiro|jogo|lanco|arremesso)\b/, faz: { atiro: "atirar", jogo: "jogar", lanco: "lançar", arremesso: "arremessar" } },
      { rx: /\batiro (o|a) (gancho|arpeu|laco)\b/, nucleo: /\batiro\b/, faz: "atirar" },
      { rx: /\b(acerto|corto|apago|derrubo)\b[^.!?]{0,40}\bcom (uma|um) (flechada|pedrada|dardo|tiro)\b/, nucleo: /\b(acerto|corto|apago|derrubo)\b/, faz: { acerto: "acertar", corto: "cortar", apago: "apagar", derrubo: "derrubar" } },
      { rx: /\b(rolo|deslizo) (por baixo|por cima|pelo|pela|ate|para|entre)\b/, nucleo: /\b(rolo|deslizo)\b/, faz: { rolo: "rolar", deslizo: "deslizar" } },
      { rx: /\b(faco|dou) (um|uma) (malabarismo|pirueta|cambalhota|acrobacia|mortal|estrela|rolamento)\b/, nucleo: /\b(faco|dou)\b/, faz: { faco: "fazer", dou: "dar" } },
      { rx: /\bpasso (por|entre|pelo|pela|pelos|pelas) [^.!?]{0,30}\bsem (tocar|esbarrar|encostar|derrubar)\b/, nucleo: /\bpasso\b/, faz: "passar" },
    ],
  },
  {
    id: "forca", atributo: "forca", pericia: "atletismo", minutos: 1,
    corpo: true, dispensavel: false, gesto: true, custo: "improviso_forca", leve: LEVE_DEMAIS,
    verbos: [
      /* CS (11/11, o corpus das situações): a força dita antes do verbo («com toda a força puxo a alavanca») */
      { rx: /\bcom (toda a |toda |muita )?forca,? (puxo|empurro|arrasto|ergo|levanto|giro|rodo|seguro)\b/, nucleo: /\b(puxo|empurro|arrasto|ergo|levanto|giro|rodo|seguro)\b/, faz: { puxo: "puxar", empurro: "empurrar", arrasto: "arrastar", ergo: "erguer", levanto: "levantar", giro: "girar", rodo: "rodar", seguro: "segurar" } },
      { rx: /\b(arremesso|lanco|arremessar|lancar)\b/, nucleo: /\b(arremesso|lanco|arremessar|lancar)\b/, faz: { arremesso: "arremessar", lanco: "lançar", arremessar: "arremessar", lancar: "lançar" }, barulho: true },
      { rx: /\b(ergo|erguer|ico|icar)\b[^.!?]{0,25}\b(bau|portao|porta|pedra|rocha|viga|tronco|barril|carroca|carro|grade|laje|tampa|pedregulho|bigorna|estatua|caixote|arca|armario|cavalo|homem|corpo|ferido|ferida|companheiro|companheira|mesa|sino|ancora|balde|rede|sozinho|com (toda|muita) forca|acima da cabeca|do chao|nas costas|com uma mao)\b/, nucleo: /\b(ergo|erguer|ico|icar)\b/, faz: { ergo: "erguer", erguer: "erguer", ico: "içar", icar: "içar" } },
      { rx: /\b(quebro|quebrar|arrebento|arrebentar|estilhaco|esmago|despedaco|parto ao meio)\b/, nucleo: /\b(quebro|quebrar|arrebento|arrebentar|estilhaco|esmago|despedaco|parto)\b/, faz: { quebro: "quebrar", quebrar: "quebrar", arrebento: "arrebentar", arrebentar: "arrebentar", estilhaco: "estilhaçar", esmago: "esmagar", despedaco: "despedaçar", parto: "partir" }, barulho: true },
      { rx: /\b(derrubo|derrubar)\b|\b(tombo|viro) (a|o|uma|um) (mesa|banco|carroca|estante|barril|armario|balcao|pipa|tonel|carro|bau|cama|carrinho)\b/, nucleo: /\b(derrubo|derrubar|tombo|viro)\b/, faz: { derrubo: "derrubar", derrubar: "derrubar", tombo: "tombar", viro: "virar" }, barulho: true },
      { rx: /\b(arranco|arrancar|desencravo)\b/, nucleo: /\b(arranco|arrancar|desencravo)\b/, faz: { arranco: "arrancar", arrancar: "arrancar", desencravo: "desencravar" }, barulho: true },
      { rx: /\b(forco|forcar) (a|o|as|os) (janela|grade|tampa|gaveta|portinhola|alcapao|arca|corrente|correntes|algema|algemas|barra|tranca da janela)\b/, nucleo: /\b(forco|forcar)\b/, faz: "forçar", pericia: "arrombamento", barulho: true },
      { rx: /\b(puxo|empurro|arrasto|seguro|carrego|sustento|escoro|travo)\b[^.!?]{0,40}\b(com (toda a|todas as|toda|muita) forca|com forca|com o ombro|com o corpo todo|sozinho|ate (ceder|abrir|soltar|cair|romper)|antes que (caia|desabe|feche|escorregue|role|despenque|afunde)|com as duas maos)/, nucleo: /\b(puxo|empurro|arrasto|seguro|carrego|sustento|escoro|travo)\b/, faz: { puxo: "puxar", empurro: "empurrar", arrasto: "arrastar", seguro: "segurar", carrego: "carregar", sustento: "sustentar", escoro: "escorar", travo: "travar" } },
    ],
  },
];

/* ---------------- O ROTULO ----------------
   O infinitivo mais o resto da oração, até a vírgula ou o "e" seguinte, e
   no tamanho de uma linha — com os acentos do jogador sempre que o texto
   normalizado ainda bate com o original posição por posição. */
const FIM_DA_ORACAO = /[.!?;,:]| e | mas | enquanto | porem | depois /;
const TETO_DO_ROTULO = 50;
function rotuloDoImproviso(cru, s, fimDoNucleo, faz) {
  const resto = s.slice(fimDoNucleo);
  const corte = resto.search(FIM_DA_ORACAO);
  const trecho = corte >= 0 ? resto.slice(0, corte) : resto;
  const original = norm(cru).length === cru.length ? cru.slice(fimDoNucleo, fimDoNucleo + trecho.length) : trecho;
  let r = `${faz ? faz + " " : ""}${original.replace(/\s+/g, " ").trim()}`.trim();
  if (r.length > TETO_DO_ROTULO) r = r.slice(0, r.lastIndexOf(" ", TETO_DO_ROTULO) > 20 ? r.lastIndexOf(" ", TETO_DO_ROTULO) : TETO_DO_ROTULO);
  return r || faz || "tentar";
}

/* A chave do livro de tentativas: família + as palavras de conteúdo do que
   se tentou. "Salto do balcão para o lustre" duas vezes é a MESMA tentativa;
   "salto do balcão" e "salto da janela" são duas. */
const VAZIAS_DA_CHAVE = new Set(["o", "a", "os", "as", "um", "uma", "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas", "para", "pra", "pro", "por", "pelo", "pela", "com", "que", "se", "me", "eu", "ate", "sobre", "esse", "essa", "este", "esta", "aquele", "aquela"]);
function objetoDaChave(rotulo) {
  return norm(rotulo).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((p) => p.length > 1 && !VAZIAS_DA_CHAVE.has(p)).slice(1, 5).join("-") || "gesto";
}

/* A peneira, lida por quem quiser saber POR QUE uma frase não ganhou dado. */
function peneiraDoImproviso(t) {
  for (const n of NAO_E_IMPROVISO) {
    try { if (n.rx.test(t)) return n; } catch { /* nunca custa o turno */ }
  }
  return null;
}

/* A frase vira um desafio do mesmo formato do catálogo, ou nada. Não rola
   e não sorteia: é pura, e quem rola é o App, pela semente de sempre. */
function improvisoDe(cru, ctx) {
  if (ctx && ctx.emCombate) return null;
  const t = norm(cru);
  /* a peneira lê a AÇÃO, não a fala: 'digo "e se ele fugir?" e salto o
     balcão' não é pergunta nem hipótese do jogador. E lê oração a
     oração: o que foi pergunta, hipótese ou negação vira espaço, e o
     resto — o que o herói declarou — é o que passa adiante */
  const s0 = soODeclarado(t, NAO_E_AGRESSAO);
  if (!s0.trim()) return null;
  if (peneiraDoImproviso(s0)) return null;
  /* a ênclise desfeita (Fase MM): "penduro-me no lustre" é "me penduro no
     lustre", e é nesta forma que as famílias leem. A peneira olha as DUAS —
     "atiro-a no bandido" só mostra o bandido do outro lado da cadeira
     depois de o hífen sair ("atiro a no bandido"). O rótulo copia a frase
     do jogador trocada do mesmo jeito, no mesmo tamanho, e os acentos dele
     continuam onde estavam. */
  const s = emProclise(s0);
  if (peneiraDoImproviso(s)) return null;
  const cruP = emProclise(String(cru));
  const mesmoTamanho = t.length === cruP.length;
  for (const fam of FAMILIAS_DO_IMPROVISO) {
    for (const v of fam.verbos) {
      const m = s.match(v.rx);
      if (!m) continue;
      const nuc = s.slice(m.index).match(v.nucleo);
      const ini = m.index + (nuc ? nuc.index : 0);
      const fim = ini + (nuc ? nuc[0].length : m[0].length);
      if (fam.leve && fam.leve.test(s.slice(fim).trim().split(/\s+/).slice(0, 4).join(" "))) continue;
      const chaveFaz = nuc ? nuc[0].trim().replace(/\s+/g, " ") : "";
      const faz = typeof v.faz === "string" ? v.faz : ((v.faz || {})[chaveFaz] || (v.faz || {})[chaveFaz.split(" ")[0]] || chaveFaz);
      const rotulo = rotuloDoImproviso(cruP, s, fim, faz);
      /* a ousadia é procurada FORA do núcleo do verbo — e, onde a palavra é
         o próprio gesto ("bebo de uma vez", `consome`), fora do trecho
         inteiro que o casou: ali ela é o gesto, e não a bravata */
      const [de, ate] = v.consome ? [m.index, m.index + m[0].length] : [ini, fim];
      const foraDoVerbo = s.slice(0, de) + mascarar(s.slice(de, ate)) + s.slice(ate);
      const ous = foraDoVerbo.match(CD_DO_IMPROVISO.ousadia.rx);
      const degrau = degrauAcima(CD_DO_IMPROVISO.degrau, ous ? CD_DO_IMPROVISO.ousadia.sobe : 0);
      const pericia = v.pericia || fam.pericia;
      return {
        id: "improviso", improviso: true,
        alvo: `improviso|${fam.id}|${objetoDaChave(rotulo)}`,
        alvoDoCusto: v.social ? "" : fam.custo,
        rotulo, atributo: fam.atributo, pericia,
        minutos: v.minutos != null ? v.minutos : fam.minutos,
        barulho: !!v.barulho, corpo: !!fam.corpo, social: !!v.social,
        dispensavel: !!fam.dispensavel && !v.social,
        gesto: !!fam.gesto,
        dcPadrao: degrau.dc,
        deOnde: `${nomeDoAtributo(fam.atributo)}, obstáculo ${degrau.nome}${ous ? ` — ${(mesmoTamanho ? cruP.slice(ous.index, ous.index + ous[0].length) : ous[0]).trim()}` : ""}`,
      };
    }
  }
  return null;
}

/* ============================================================
   O LIVRO DE TENTATIVAS

   A memória que faltava. Chave = onde + o quê, e é ela que separa
   "vasculho o quarto" de "escuto à porta" no mesmo quarto.
   ============================================================ */
export function garantirTentativas(t) {
  const o = t && typeof t === "object" ? t : {};
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (!v || typeof v !== "object") continue;
    out[k] = {
      vias: Array.isArray(v.vias) ? v.vias.slice(0, 8) : [],
      dia: Number(v.dia) || 0,
      resultado: v.resultado === "sucesso" ? "sucesso" : "falha",
      limpo: !!v.limpo,      // o lugar não tem mais nada a dar
      vezes: Number(v.vezes) || 1,
      /* v9.72: a chave é normalizada (minúscula, sem acento) porque ela
         precisa casar; estas duas guardam como a coisa se ESCREVE, para o
         fracasso poder virar frase depois. Sem elas o livro sabia que o
         herói tinha falhado e não sabia dizer em quê — que é a razão de
         `tentativaFalha` ter nascido sem fonte em `mestria.js`. */
      rotulo: typeof v.rotulo === "string" ? v.rotulo.slice(0, 60) : "",
      onde: typeof v.onde === "string" ? v.onde.slice(0, 60) : "",
    };
  }
  return out;
}

export function chaveDaTentativa(lugar, alvo) {
  return `${norm(lugar) || "aqui"}|${norm(alvo) || "acao"}`;
}

export function registrarTentativa(reg, chave, { via = "", resultado = "falha", dia = 0, limpo = false, rotulo = "", onde = "" } = {}) {
  const base = garantirTentativas(reg);
  const antes = base[chave] || { vias: [], dia, resultado: "falha", limpo: false, vezes: 0, rotulo: "", onde: "" };
  return {
    ...base,
    [chave]: {
      vias: via && !antes.vias.includes(via) ? [...antes.vias, via].slice(0, 8) : antes.vias,
      dia, resultado,
      limpo: limpo || antes.limpo,
      vezes: (antes.vezes || 0) + 1,
      /* o primeiro registro manda no texto: é o rótulo de quando a coisa
         ainda era nova, e reescrevê-lo a cada insistência trocaria a
         lembrança pela última tentativa */
      rotulo: antes.rotulo || String(rotulo || "").slice(0, 60),
      onde: antes.onde || String(onde || "").slice(0, 60),
    },
  };
}

/* ============================================================
   O FRACASSO QUE FICOU PARA TRÁS (v9.72)

   "Falhar tem de mover a história" — e a falha que não move nada é a que
   ensina o jogador a não arriscar. O livro de tentativas já guardava
   tudo: o que foi tentado, onde, em que dia, quantas vezes. O que
   faltava era a leitura de VOLTA — alguém perguntando ao livro "em que
   este herói falhou e nunca mais voltou?".

   TRÊS FILTROS, e cada um tira um jeito de a lembrança sair errada:

   1. Só falha. Sucesso não é fio pendente.
   2. Nada de `limpo`: um lugar que já se sabe vazio não tem o que cobrar.
   3. Nada de HOJE. O que aconteceu neste mesmo dia ainda está na cena —
      trazê-lo de volta como memória seria o mundo lembrando de algo que
      o jogador acabou de fazer, que é a cara de um sistema mal ajustado.

   Vence o MAIS ANTIGO, que é o mais esquecido, e é essa a graça.
   ============================================================ */
export function fracassoEsquecido(reg, { dia = 0 } = {}) {
  const base = garantirTentativas(reg);
  let melhor = null;
  for (const [chave, v] of Object.entries(base)) {
    if (v.resultado !== "falha" || v.limpo) continue;
    if (!v.rotulo) continue;                       // sem texto não vira frase
    if (Number(dia) - Number(v.dia || 0) < 1) continue;
    if (!melhor || v.dia < melhor.dia) melhor = { chave, ...v };
  }
  if (!melhor) return null;
  return {
    chave: melhor.chave, rotulo: melhor.rotulo, onde: melhor.onde, dia: melhor.dia,
    vezes: melhor.vezes,
    frase: `${melhor.rotulo}${melhor.onde ? ` — ${melhor.onde}` : ""}, no dia ${melhor.dia}${melhor.vezes > 1 ? `, e você tentou ${melhor.vezes} vezes` : ""}`,
  };
}

export function marcarLimpo(reg, chave) {
  const base = garantirTentativas(reg);
  const antes = base[chave] || { vias: [], dia: 0, resultado: "falha", vezes: 1 };
  return { ...base, [chave]: { ...antes, limpo: true } };
}

/* ============================================================
   O QUE REABRE UM OBSTÁCULO

   "Só se algo mudar" — com o "algo" enumerado, porque uma regra que
   depende do humor de quem julga não é regra. Quatro coisas mudam
   uma tentativa: outra ABORDAGEM, uma FERRAMENTA nova, AJUDA de
   alguém, e TEMPO declarado de sobra.
   ============================================================ */
const RX_AJUDA = /\b(com a ajuda|ajudad|juntos|me ajuda|com (o|a) \w+ segurando|entre os dois|n[oó]s dois|o grupo (me )?ajuda)\b/;
const RX_TEMPO = /\b(com calma|sem pressa|uma hora|duas horas|a tarde inteira|a manh[aã] inteira|o tempo que for|demoradamente|palmo a palmo|com todo o cuidado|minuciosa)\b/;
const RX_FERRAMENTA = /\b(com (a|as|o|os) (gazua|ferramenta|p[eé] de cabra|alavanca|marreta|machado|corda|escada|lanterna|tocha|lupa)|usando (a|o|as|os) \w+)\b/;

export function oQueMudou(texto, { viaNova = "", viasJaUsadas = [], houveTentativa = false } = {}) {
  const t = norm(texto);
  const mudou = [];
  /* `houveTentativa` existe porque sem ele a PRIMEIRA tentativa numa porta
     anunciava "conta a favor: por outro caminho" — outro caminho que quê?
     Só é OUTRO caminho se já houve um. Apareceu na tela no primeiro teste
     de navegador, e é o tipo de frase errada que faz o jogador desconfiar
     do painel inteiro. */
  if (houveTentativa && viaNova && !viasJaUsadas.includes(viaNova)) mudou.push({ id: "via", diz: "por outro caminho" });
  if (RX_AJUDA.test(t)) mudou.push({ id: "ajuda", diz: "com ajuda" });
  if (RX_TEMPO.test(t)) mudou.push({ id: "tempo", diz: "com tempo de sobra" });
  if (RX_FERRAMENTA.test(t)) mudou.push({ id: "ferramenta", diz: "com outra ferramenta" });
  return mudou;
}

/* Tempo e ajuda não abrem a porta de graça: facilitam. É a vantagem
   da mesa, e ela é a razão de o jogador procurar outro jeito. */
export function bonusDoQueMudou(mudou) {
  let b = 0;
  for (const m of mudou) {
    if (m.id === "ajuda") b += 2;
    if (m.id === "tempo") b += 2;
    if (m.id === "ferramenta") b += 2;
  }
  return Math.min(4, b);
}

/* ============================================================
   O VEREDICTO

   A função que este arquivo existe para ter. Entra a frase e o que o
   sistema sabe da cena; sai o que fazer. Nunca "talvez".
   ============================================================ */
/* As travas da peneira que o catálogo lê (Fase MM): todas menos a frase
   feita — o porquê está em lerAcao, junto de onde elas entram. */
const TRAVAS_DO_CATALOGO = NAO_E_DECLARACAO.filter((n) => n && n.id !== "fraseFeita");

/* ---------------- A NEGAÇÃO COLADA AO GESTO (13/11, a 20.ª sessão, defeito 3) ----------------
   «Não arrombo porta de viúva» ofereceu Arrombamento 16. A peneira já tira
   a oração que ABRE pela negação («Não arrombo…», a trava `negacao`), mas
   não a negação que chega a meio: a resposta antes dela («Não, não
   arrombo…» — o «Não,» de resposta é de propósito deixado passar pela
   trava) e a fala que o herói diz a alguém («— Não arrombo porta de viúva
   — digo à Fenna», «Digo à Fenna: não arrombo…»). Em todos o verbo que o
   catálogo casou vem logo depois de um «não», e o herói disse que NÃO o
   faz. O padrão é o de `detectarEntradaEmMasmorra` (rastro.js): só o que o
   herói declarou abre a porta.
   `antes`: o que, imediatamente antes do verbo casado, o nega — a
   partícula, com um pronome átono ou o auxiliar da intenção pelo meio
   («não o arrombo», «não vou arrombar», «nunca te minto»).
   Um gesto só fica negado quando TODAS as vezes que ele casa na frase vêm
   negadas: «não arrombo a porta, arrombo a janela» continua a rolar. */
export const NEGACAO_DO_GESTO = Object.freeze({
  antes: /(?:^|[^a-z0-9])(?:nao|nunca|jamais|nem)\s+(?:(?:me|te|se|lhe|lhes|o|a|os|as|vou|vamos|irei|quero|pretendo|ouso|tento|devo|posso|consigo)\s+)?$/,
});
function gestoNegado(rx, texto) {
  const t = String(texto || "");
  if (!(rx instanceof RegExp)) return false;
  const todas = new RegExp(rx.source, rx.flags.includes("g") ? rx.flags : rx.flags + "g");
  let m, viu = false;
  while ((m = todas.exec(t))) {
    viu = true;
    if (!NEGACAO_DO_GESTO.antes.test(t.slice(0, m.index))) return false;
    if (m[0] === "") todas.lastIndex++;
  }
  return viu;
}

/* ---------------- ESTADO NÃO É AÇÃO (13/10, MM11 · 10.ª sessão, M65) ----------------
   "pois estou desarmada", "estou cansado", "sou cuidadosa", "continuo
   escondida": o herói diz COMO está, não o que faz. Nenhum teste nasce
   daí. O verbo de estado e a palavra que o completa (até três advérbios no
   meio: "estou muito cansado") saem da frase antes do catálogo, com o mesmo
   tamanho. O gerúndio fica — "estou forçando a porta" é a ação, dita no
   progressivo. */
export const ESTADO_NAO_E_ACAO = {
  verbos: ["estou", "estava", "estamos", "estavamos", "sou", "somos", "era", "eramos", "continuo", "continuamos", "permaneco", "me sinto", "me sentia", "nos sentimos"],
  modificadores: ["muito", "meio", "bem", "ainda", "ja", "tao", "completamente", "totalmente", "todo", "toda", "um pouco", "quase", "nada", "mais"],
  naoMascara: /ndo$/,
  porque: "dizer como se está não é tentar coisa nenhuma — não há dado para um estado",
};
const RX_ESTADO = new RegExp(`\\b(?:${ESTADO_NAO_E_ACAO.verbos.join("|")})\\s+(?:(?:${ESTADO_NAO_E_ACAO.modificadores.join("|")})\\s+){0,3}([a-z]+)\\b`, "g");
function semEstado(t) {
  return String(t || "").replace(RX_ESTADO, (m, w) => (ESTADO_NAO_E_ACAO.naoMascara.test(w) ? m : " ".repeat(m.length)));
}

/* ---------------- O OBJETO DO TESTE (13/10, MM11 · 10.ª sessão, M65) ----------------
   Há testes que só existem diante de uma coisa do mundo: desarmar pede uma
   armadilha. Quem diz se ela está em cena é o App (a sala armadilhada da
   masmorra, a que o sistema pôs à vista), por `ctx.objetoEmCena(tipo)`;
   sem ela, o desafio não concorre — a frase vai ao Mestre, que é o lado
   seguro de errar (o falso negativo devolve o turno; o positivo custou 11
   PV). */
export const OBJETO_DO_TESTE = {
  armadilha: "uma armadilha conhecida em cena (a sala armadilhada da masmorra, ou a que o sistema pôs à vista)",
};
function temOObjeto(tipo, ctx) {
  if (!tipo) return true;
  if (!OBJETO_DO_TESTE[tipo]) return false;
  try { return !!(ctx && typeof ctx.objetoEmCena === "function" && ctx.objetoEmCena(tipo) === true); } catch { return false; }
}

/* ---------------- O VEREDITO ANTES DO DADO (13/10, MM11 · 10.ª sessão, M65) ----------------
   O teste que o sistema leu da frase pode ser um teste que o jogador não
   pediu — e a M65 mostrou o preço: o campo de escrever sumiu, só restou
   "Rolar o dado", e a falha cobrou metade da vida. A lei da casa é o
   veredito antes do clique: o teste chega com o que o App precisa para
   mostrar a ESCOLHA — rolar, ou dizer que não era isso (cancela sem rolar
   e devolve o turno à frase) — e o risco em pele dito antes, pela mesma
   tabela que o cobra depois (CUSTO_DE_FALHAR, MORDIDA_POR_DEGRAU, a queda:
   1d6 por cada 3 m). */
/* 13/10 (MM11 · 11.ª sessão, M52): o cartão dizia "falhar fere: até 6
   PV", o dado deu 15 contra 15 — o sucesso exato, a faixa "mas" — e o
   herói pagou 3 PV. A faixa do meio (FAIXAS_DA_MARGEM: passar por 0 ou +1,
   falhar por 1 ou 2) cobra a pele `pelePorPouco`, e o risco só falava da
   falha: o veredito antes do clique escondia o preço do raspão. Agora,
   quando a linha aceita o meio e o meio custa pele, o risco diz "falhar ou
   passar por um fio" (`quando.fio`); e quando o raspão custa uma coisa de
   outra espécie que a falha (cair contra ficar enfraquecido), di-lo ao lado
   (`noFio`). Se o meio não custa nada, a frase fica como era. */
export const ESCOLHA_DO_TESTE = {
  rolar: "Rolar o dado",
  desistir: "Não era isso",
  fere: "{quando} fere: até {n} PV",
  cai: "{quando} é cair {m} m: até {n} PV",
  condicao: "{quando} deixa o corpo {c}",
  /* quem paga: só a falha seca, só o raspão (a faixa do meio inteira —
     passar por 0 ou +1 e o "quase" que vira sim), ou os dois */
  quando: { falha: "falhar", fio: "passar por um fio", ambos: "falhar ou passar por um fio" },
  noFio: { fere: "passar por um fio fere: até {n} PV", condicao: "passar por um fio deixa o corpo {c}" },
  facesDaQueda: 6,
};
export function escolhaDoTeste(v) {
  if (!v || typeof v !== "object" || v.tipo !== "teste") return null;
  const E = ESCOLHA_DO_TESTE;
  const c = custoPorAlvo(v.alvoDoCusto);
  /* o raspão cobra? só quando a linha aceita o meio (desfechoDaMargem);
     sem o meio aceite, o "quase" cai na falha seca — e cobra a pele seca */
  const fio = c && c.porPouco && !v.fechaDepois && c.pelePorPouco ? c.pelePorPouco : null;
  const seca = c && c.peleSeca ? c.peleSeca : null;
  let danoMax = 0, condicao = "";
  for (const p of [seca, fio]) {
    if (!p) continue;
    if (p.mordida) danoMax = Math.max(danoMax, p.mordida * mordidaDoDegrau(v.dc).faces);
    if (p.condicao && !condicao) condicao = String(p.condicao);
  }
  const cai = !!([seca, fio].some((p) => p && p.queda) && v.queda);
  const danoDaQueda = cai ? Math.max(1, Number(v.queda.dados) || 1) * E.facesDaQueda : 0;
  const q = (k) => {
    const naFalha = !!(seca && seca[k]), noRaspao = !!(fio && fio[k]);
    return naFalha && noRaspao ? E.quando.ambos : noRaspao ? E.quando.fio : E.quando.falha;
  };
  const principal = cai ? "queda" : danoMax ? "mordida" : condicao ? "condicao" : "";
  let risco = principal === "queda" ? E.cai.replace("{quando}", q("queda")).replace("{m}", String(v.queda.metros)).replace("{n}", String(danoDaQueda))
    : principal === "mordida" ? E.fere.replace("{quando}", q("mordida")).replace("{n}", String(danoMax))
    : principal === "condicao" ? E.condicao.replace("{quando}", q("condicao")).replace("{c}", condicao) : "";
  /* o raspão de outra espécie que a falha: dito ao lado */
  if (fio && principal === "queda" && !fio.queda) {
    if (fio.mordida) risco += ` · ${E.noFio.fere.replace("{n}", String(fio.mordida * mordidaDoDegrau(v.dc).faces))}`;
    else if (fio.condicao) risco += ` · ${E.noFio.condicao.replace("{c}", String(fio.condicao))}`;
  } else if (fio && principal === "mordida" && !fio.mordida && fio.condicao) {
    risco += ` · ${E.noFio.condicao.replace("{c}", String(fio.condicao))}`;
  } else if (principal === "mordida" && seca && !seca.mordida && seca.condicao) {
    risco += ` · ${E.condicao.replace("{quando}", E.quando.falha).replace("{c}", String(seca.condicao))}`;
  }
  return { rolar: E.rolar, desistir: E.desistir, podeDesistir: true, risco, danoMax: Math.max(danoMax, danoDaQueda), cai, condicao, custaNoFio: !!fio };
}

/* 21/11 (o-mestre-vivo.md §20): A QUEM A CONVERSA SE DIRIGE, NA CHAVE. A
   chave da conversa é «este pedido a esta pessoa»; quando o elenco não acha
   a pessoa (o companheiro fora do registro, o velho que o painel não tem),
   ela virava «quem quer que seja» — e todas as conversas do lugar sem pessoa
   achada eram a mesma. Na quarta sessão do Mestre vivo, a mentira que passou
   ao velho fez a mentira a Perrin e a mentira à mulher da criança ouvirem
   «isso você já conseguiu aqui»: sem dado, sem custo, e a linha da régua que
   rola a mentira ao companheiro nem chegou a ser lida. Agora a chave leva
   quem a frase nomeia: a palavra depois da preposição da fala («pro Perrin»,
   «ao velho», «com a Isolde»), ou o objeto direto do verbo da fala («minto a
   Perrin», «ameaço o velho»). Sem ninguém dito, fica «quem quer que seja».
   `preposicao`: a preposição da fala; `verboDireto`: o verbo e o artigo;
   `naoEPessoa`: as palavras que vêm ali e não são gente; `naoEInfinitivo`:
   os nomes de gente que acabam como verbo («mulher»).
   21/11 (a sexta sessão): `pedidoA` — «peço à meio-orc da banca que me dê…»:
   o «à» vira «a» sem acento, e o «a» sozinho não é preposição de fala
   («vou a pé»). Só depois de um verbo de pedir ou de dar, e só quando a fala
   vem logo a seguir (que, dois pontos, vírgula). E os lugares da cena entram
   no que não é gente («pra taverna»). */
const OUVINTE_DA_CHAVE = Object.freeze({
  preposicao: /(?:^|[^a-z])(?:pro|pra|pros|pras|ao|aos|para o|para a|para os|para as|com o|com a|com os|com as)\s+(?:seu |sua |esse |essa |este |esta |aquele |aquela |tal )?([a-z][a-z'-]{2,})/g,
  verboDireto: /\b(?:minto|digo|falo|conto|juro|explico|garanto|ameaco|convenco|engano|intimido|enrolo|suborno|persuado|pressiono|imploro|suplico)\s+(?:a|o|as|os)\s+([a-z][a-z'-]{2,})/,
  pedidoA: /\b(?:peco|pedimos|pergunto|ofereco|dou|pago|entrego|mostro|devolvo|regateio|pechincho|negocio)\s+(?:a|as)\s+([a-z][a-z'-]{2,})(?:\s+d[aeo]s?\s+[a-z'-]+)?\s*(?:que\b|:|,)/,
  naoEPessoa: Object.freeze(["ele", "ela", "eles", "elas", "mim", "voce", "voces", "gente", "dentro", "fora", "frente", "tras", "cima", "baixo", "lado",
    "cidade", "rua", "porta", "casa", "chao", "mesa", "ali", "aqui", "onde", "quem", "isso", "isto", "aquilo", "todo", "toda", "todos", "todas",
    "mais", "menos", "nada", "tudo", "outro", "outra", "meu", "minha", "nosso", "nossa", "verdade", "mentira", "historia", "mesma", "mesmo",
    "vez", "preco", "metade", "dinheiro", "moeda", "moedas", "faca", "adaga", "espada", "mao", "bolsa",
    "taverna", "feira", "praca", "mercado", "cais", "porto", "banca", "balcao", "estrada", "rio", "barco", "navio", "cama", "conta", "palavra"]),
  naoEInfinitivo: Object.freeze(["mulher", "colher"]),
});
function ouvinteDaChave(cru) {
  const t = norm(cru);
  const O = OUVINTE_DA_CHAVE;
  const serve = (w) => !!w && !O.naoEPessoa.includes(w) && (O.naoEInfinitivo.includes(w) || !/(ar|er|ir)$/.test(w));
  for (const m of t.matchAll(O.preposicao)) if (serve(m[1])) return m[1];
  const d = t.match(O.verboDireto);
  if (d && serve(d[1])) return d[1];
  const p = t.match(O.pedidoA);
  return p && serve(p[1]) ? p[1] : "";
}
/* 21/11 (o-mestre-vivo.md §21): O ALVO NA CHAVE DE TODA FAMÍLIA. A §20 deu
   objeto à chave do esconderijo e da mão leve; as outras famílias que caem
   sobre UMA coisa ou UMA pessoa ainda chaveavam pelo lugar — a tranca da arca,
   falha, fechava a porta («você já tentou isso aqui»); a escalada do muro
   fechava a calha; ler a mentira de uma pessoa fechava a de outra. Com o
   Mestre vivo ligado (`ctx.chaveFina`), a chave leva o alvo que a frase
   nomeia; sem nenhum, a de sempre.
     `ids`: as famílias de uma coisa — a chave leva o primeiro sintagma com
       artigo da parte declarada da frase (`objeto`), cortado onde começa o
       modo, o motivo ou o ato seguinte («arrombo o cadeado da arca, sem
       ferramentas» → cadeado-arca);
     `pessoa`: as de uma pessoa sem conversa (ler a intenção): a chave leva
       a pessoa achada ou a que a frase descreve.
   Fora daqui de propósito: a busca e a investigação (o «vasculhado» é do
   lugar inteiro: chavear pela coisa deixaria revirar o lugar limpo de novo
   e pagar o achado duas vezes), a escuta e o orientar-se (são do lugar). */
export const CHAVE_FINA_PELO_ALVO = Object.freeze({
  ids: Object.freeze(["tranca", "escalar", "saltar", "equilibrio", "arrebentar", "desarmar", "acalmar_bicho", "seguir_alguem", "nadar", "escapar",
    "cavalgar", "fraqueza", "heraldica", "arcano", "falsificar", "diagnosticar"]),
  objeto: /(?:^|\s)(?:o|a|os|as|no|na|nos|nas|pelo|pela|pelos|pelas|ao|aos|um|uma)\s+([a-z][^.!?;:,]{1,40}?)(?=\s+(?:com|sem|usando|pra|para|e|que|antes|enquanto|ate|ou|mas|depois|porque|se)\b|[.!?;:,]|$)/,
  pessoa: Object.freeze(["mentira"]),
});
/* 22/11 (a décima primeira sessão, T7 e T9): «o boticário do Martelo do Sul» e
   «o boticário» são a mesma pessoa — o «do <Nome>» que diz de onde ela é (o
   nome próprio, com maiúscula na frase do jogador) sai da chave. «O homem de
   capa» continua «homem-capa». */
function semOLugarDoQuem(desc, cru) {
  const d = norm(desc);
  const m = d.match(/\s+d[aeo]s?\s+([a-z]+)/);
  if (!m) return desc;
  const orig = norm(String(cru || "").replace(/\b(d[aeo]s?\s+)(\p{Lu})/gu, (_, de, L) => `${de}\u0001${L}`));
  const maiuscula = orig.includes(`\u0001${m[1]}`);
  return maiuscula ? d.slice(0, m.index) : desc;
}
/* MC1: as palavras de conteúdo de um objeto ou de uma pessoa, para a chave
   do livro de tentativas — as mesmas vazias da chave do improviso */
function palavrasDaChave(s) {
  return norm(s).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((p) => p.length > 1 && !VAZIAS_DA_CHAVE.has(p)).slice(0, 4).join("-") || "isto";
}
/* MC1: quem é tratado — «as feridas DE Elowen», «socorro A minha irmã».
   Pronome («dela») não é nome: sem nome, a chave é a do lugar, como antes. */
const RX_QUEM_SE_TRATA = [
  /\b(?:feridas?|ferimentos?|cortes?|machucados?|bra[cç]o|perna|cabe[cç]a|ombro|peito|ventre|barriga|flanco|m[aã]o|sangramento) d(?:e|o|a)\s+([a-z][a-z'-]+(?:\s+(?:d[aeo]s?\s+)?[a-z][a-z'-]+)?)/,
  /\bsocorr\w*\s+(?:a|o)\s+((?:minha|meu|nossa|nosso)\s+[a-z]+|[a-z][a-z'-]+)/,
];
function quemDoCuidado(cru) {
  const c = String(cru || "");
  const n = norm(c);
  for (const rx of RX_QUEM_SE_TRATA) {
    const m = n.match(rx);
    if (!m) continue;
    const ini = m.index + m[0].length - m[1].length;
    const nome = n.length === c.length ? c.slice(ini, ini + m[1].length) : m[1];
    return nome.replace(/[.,;:!?]+$/, "").trim();
  }
  return "";
}

export function lerAcao(texto, ctx = {}) {
  const cru = String(texto || "");
  if (!cru.trim() || cru.trimStart().startsWith("[")) return null;
  /* `= {}` não cobre null, e o improviso lê o contexto antes de tudo */
  if (!ctx || typeof ctx !== "object") ctx = {};
  const t = norm(cru);
  const {
    personagem = {}, semente = "", lugar = "", emCombate = false,
    tentativas = {}, dia = 0,
  } = ctx;
  /* fora do destructuring de propósito: o conferidor de referências lê
     `achadoDe(...)` como chamada a uma função global e acusa falso positivo.
     Uma linha a mais vale menos que um conferidor que ninguém lê. */
  const achadoDe = typeof ctx.achadoDe === "function" ? ctx.achadoDe : null;

  /* só a frase manda. Até a v9.63 havia uma segunda porta: nomear a perícia
     ("peço um teste de Percepção") convocava o desafio correspondente e o
     dado saía. Ela morreu na v9.64, e o motivo está logo abaixo.

     Quando a frase É um pedido de rolagem, o catálogo lê o que SOBRA dela
     depois de tirados a moldura do pedido e o nome da perícia. Sem isso a
     regra teria buracos com nome próprio: metade das perícias carrega no
     nome o verbo da ação que cobre — "Arrombamento" tem "arromb" —, e o
     desafio casaria pelo rótulo da perícia, que é justamente o caminho que
     esta versão fecha. */
  const pedido = detectarPedidoDeTeste(cru);
  const daAcao = pedido ? norm(semOPedidoDeTeste(cru)) : t;
  /* ---------------- O GUARDA QUE PERGUNTA (v9.130) ----------------
     `naoSe` e uma lista de palavras, e lista de palavras nao reconhece nome
     proprio: "procuro por sinais de Ione" nao tem taverneiro nem alguem, e
     por isso `buscar` ganhou a frase e pagou um tesouro. `naoSeCom` pergunta
     ao CONTEXTO em vez de adivinhar pelo texto — que e o que esta casa faz
     em todo o resto. */
  /* ---------------- A ÊNCLISE E A PENEIRA (Fase MM) ----------------
     Duas coisas que o catálogo não fazia, e as duas vistas a jogar MM6.

     1. "Escondo-me atrás do barril" não rolava nada: o catálogo foi escrito
        em próclise ("me escondo"). A frase chega com a ênclise desfeita
        (emProclise, da peneira), no mesmo tamanho — uma troca, em vez de
        cada rx aprender as duas formas.
     2. O catálogo era a única porta que age pelo jogador SEM a peneira:
        "posso me esgueirar até a porta?" rolava Furtividade, e "não me
        escondo" também. A agressão e o improviso já liam só o que o herói
        DECLAROU (soODeclarado); agora o catálogo lê igual. Sem isto, o
        infinitivo que o item pediu ("tento me esconder") faria "posso me
        esconder?" rolar.

     lePergunta: os seis desafios de SABER, em que a pergunta é o próprio
     gesto — "de quem é esse brasão?", "o que sei sobre essa criatura?",
     "ele está mentindo?" — continuam a ler a frase inteira. Perguntar-se o
     que se sabe é tentar lembrar, e é assim que eles sempre rolaram.

     O naoSe lê a frase INTEIRA, de propósito: é um veto, e um veto que some
     porque a oração dele foi apagada deixaria passar o que ele barrava. O
     pedido de teste ("peço Furtividade para...") não passa pela peneira: a
     porta dele é outra, e o que sobra dele é lido como sempre foi.

     A frase feita (a trava "fraseFeita") fica de fora, e a suíte do
     improviso é que o disse: "quebro o gelo com uma piada" é figura para o
     teste de Força e é o GATILHO de "impressionar" aqui. O catálogo guarda
     as figuras dele nos próprios naoSe. */
  /* 10.ª sessão: o estado ("estou desarmada") sai antes de tudo */
  const inteira = semEstado(emProclise(daAcao));
  let declarada = inteira;
  if (!pedido) { try { declarada = semEstado(emProclise(soODeclarado(daAcao, TRAVAS_DO_CATALOGO))); } catch { declarada = inteira; } }
  /* MM15 (4): `leFala` — o rx lê a frase COM a fala (o pedido mora no que a
     heroína diz em voz alta), e a peneira fica com o `naoSeCom` do desafio,
     que devolve a fala e tira o resto. Não é `lePergunta`: ali a pergunta é
     o gesto; aqui ela é de graça. */
  /* 20.ª sessão: e o gesto que casou não pode vir negado (NEGACAO_DO_GESTO) */
  /* 01/12 (lote Q, a 19.ª sessão): A JOGADA OFERECIDA. O jeito que o quadro da
     quest ofereceu («Apertar Wystan até falar — Intimidação») chega aqui com o
     desafio que anunciou (`ctx.desafioDaOferta`, a-jogada-oferecida.js): a
     decisão é da oferta, e o catálogo não relê a frase à procura de outro
     («sem ser visto» puxava Furtividade de uma oferta de Saberes). O resto da
     leitura (com quem, o livro de tentativas, a dificuldade) corre como sempre. */
  let d = ctx.desafioDaOferta && !pedido ? (DESAFIOS.find((x) => x.id === ctx.desafioDaOferta) || null) : null;
  if (!d) d = DESAFIOS.find((x) => x.rx.test(x.lePergunta || x.leFala ? inteira : declarada) && !(x.naoSe && x.naoSe.test(inteira)) && !(x.naoSeCom && x.naoSeCom(daAcao, ctx)) && temOObjeto(x.precisaDe, ctx)
    && !gestoNegado(x.rx, x.lePergunta || x.leFala ? inteira : declarada));
  /* 21/11 (a nona sessão do Mestre vivo): três frases de troca com risco que o
     catálogo não ouvia, e que por isso passavam sem dado — e a prosa fechava:
     o suborno com quantia («ofereço 5 moedas à Gwynn para ela esquecer», T33–T35:
     a lista do suborno é a de oSubornoDaFrase, uma só), o pedir de graça a quem
     não é do grupo («peço emprestado à vendedora um odre», T22) e o tomar da mão
     de alguém («tomo a faca de peixe da mão do estivador», T28: força contra quem
     segura). A leitura é a do veredito da troca; o dado decide o veredito. */
  /* 27/11 (a décima oitava sessão, T21 T22 T30): A TROCA QUE A PORTA MANDOU AO DADO. A porta única leu
     «furto», «tomar», «suborno» ou «de graça» e decidiu que o dado julga; o catálogo acima só casa as
     frases da lista dele («furto a bolsa» sim, «furto as moedas» não), e sem ele o furto saía sem dado
     nenhum. Com `ctx.intencaoDaPorta` (o App o põe só quando a porta decidiu), o desafio sai da tabela
     de o-que-e-de-outro.js: a decisão é da porta, e o catálogo não precisa ouvir a frase. */
  if (!d && !pedido && ctx.intencaoDaPorta) {
    const idP = oDesafioDaTrocaAoDado(ctx.intencaoDaPorta);
    if (idP) d = DESAFIOS.find((x) => x.id === idP) || null;
  }
  if (!d && !pedido) {
    try {
      /* o pedido ao companheiro é da bolsa do grupo (sem dado): a intenção lê o grupo da ficha, e a frase dita a alguém pelo nome, na vírgula, fica com ele */
      const grupoT = (personagem && Array.isArray(personagem.grupo)) ? personagem.grupo : [];
      const itT = oSubornoDaFrase(cru) ? { tipo: "suborno" } : aIntencaoDaTroca(cru, { grupo: grupoT });
      const aAlguem = /^\s*[a-z]+(?:\s+[a-z-]+)?\s*,/.test(t);
      const idT = itT && (itT.tipo === "suborno" || (itT.tipo === "deGraca" && !aAlguem)) ? "convencer" : itT && itT.tipo === "tomar" ? "forcar" : "";
      if (idT) d = DESAFIOS.find((x) => x.id === idT) || null;
    } catch { d = null; }
  }
  /* MM4: o que o catálogo não conhece, a família do verbo conhece. Vem
     DEPOIS do pedido de teste (pedir continua não sendo declarar) e ANTES do
     "sem dado" — "pego a cadeira e arremesso" tem um verbo de usar o que se
     tem na mão, e o que manda é o outro. */
  if (!d && !pedido) d = improvisoDe(cru, ctx);
  if (!d) {
    /* ---------------- TESTE NÃO SE PEDE (v9.64) ----------------
       O prompt já dizia isto ao Mestre desde a v9.59 — "o jogador NÃO pede
       testes: ele declara uma AÇÃO" — e o código fazia o contrário. Regra
       escrita sem código atrás é o bug que este projeto mais repete; aqui
       era pior, porque havia código, e ele contradizia a regra.

       Por que a regra é essa, e não conforto de mesa: quem pede o teste
       escolhe a perícia, e escolher a perícia é escolher o que existe.
       "Peço Percepção" já afirma que há algo para ver; "peço Intuição" já
       afirma que há mentira. O dado então decide se o herói alcança uma
       coisa que a pergunta plantou. Declarar a AÇÃO devolve essa decisão a
       quem é dela: o mundo diz se há, e só depois o dado diz se você pega.

       A recusa vem com a frase que teria funcionado. Uma regra nova que só
       nega é uma regra que o jogador vai testar três vezes e desistir. */
    if (pedido) {
      const alvo = pedido.pericia ? desafioPorPericia(pedido.pericia) : null;
      const per = pedido.pericia ? periciaPorId(pedido.pericia) : null;
      return {
        tipo: "naoSePede",
        pericia: pedido.pericia || "",
        periciaNome: (per && per.nome) || "",
        rotulo: alvo ? alvo.rotulo : "",
        comoSeDiz: alvo ? comoSeDiz(alvo.id) : "",
        motivo: pedido.motivo || "",
      };
    }
    const livre = naoPedeDado(emProclise(cru));
    return livre ? { tipo: "livre", porque: livre.porque } : null;
  }

  /* ---------------- COM QUEM SE ESTÁ FALANDO (v9.65) ----------------
     Vai como FUNÇÃO, pelo mesmo motivo do `achadoDe`: só aqui se sabe que
     este desafio é social, e resolver a pessoa em todo turno — inclusive
     nos que só perguntam "isto é desafio?" — seria varrer o elenco da cena
     à toa dezenas de vezes por partida. */
  const pessoaDe = typeof ctx.pessoaDe === "function" ? ctx.pessoaDe : null;
  const achada = (d.social || d.alvoNomeado) && pessoaDe ? pessoaDe(cru) : null;
  /* 12/10 (a prova viva da E4): "Tento convencer o guarda do portão…" rolou
     "convencer Lysa" — a única registada na cena ganhava o teste mesmo com
     a frase a descrever outra pelo ofício. Quem a frase DESCREVE (o guarda)
     e que a achada não veste não é ela; o nome dito na frase vence sempre.
     Sem ninguém, a conta é a de quem não está no registo — a mesma de uma
     cena vazia —, e o teste chama-se pelo que a frase disse. */
  const descrito = (d.social || d.alvoNomeado) ? alvoDescrito(cru) : null;
  /* 21/11 (a sexta sessão do Mestre vivo, T8–T10, T28, T33–T37): O PALPITE
     NÃO GANHA DE QUEM A FRASE NOMEIA. Sem nome dito, o App adivinha a pessoa
     (a única viva da cena, ou a única de fora do grupo) — e na Feira a única
     viva era a companheira. «Peço ao estivador…», «minto ao ceifador…»,
     «regateio com a meio-orc…»: nenhum destes ofícios está na tabela do alvo
     descrito (social.js), e todos viraram conversa com a Dagny — a mesma
     chave no livro de tentativas. O sim sem dado do primeiro pedido fechou-a
     como conseguida, e o regateio, a mentira e a ameaça seguintes ouviram
     «isso você já conseguiu aqui», sem dado. Com o Mestre vivo, quando a
     pessoa achada não foi dita e a frase nomeia OUTRO ouvinte (a palavra que
     a chave da conversa já lê, `ouvinteDaChave`), o palpite cai: a conversa é
     com quem a frase diz, e a chave leva esse ouvinte. Sem a chave, nada muda. */
  let pessoa = achada && descrito && !ditoNaFrase(cru, achada.nome) && !quemADescricaoAponta(cru, [achada]) ? null : achada;
  if (pessoa && ctx.chaveFina === true && !ditoNaFrase(cru, pessoa.nome) && !(descrito && quemADescricaoAponta(cru, [pessoa]))) {
    const ouvinte = ouvinteDaChave(cru);
    if (ouvinte && !ditoNaFrase(ouvinte, `${pessoa.nome || ""} ${pessoa.papel || ""} ${pessoa.titulo || ""}`)) pessoa = null;
  }
  /* 21/11 (a sétima sessão do Mestre vivo, T29): «o que Brigid acha da mulher
     de lenço? e regateio com o freguês dela: um frasco de graça» — o nome da
     companheira estava na PERGUNTA, e o regateio, que vem depois dela, foi
     com ela (o «está do meu lado» fechou sem dado). A pergunta é balcão; o ato
     é o que vem depois do «?». Quando esse resto nomeia outro ouvinte e não a
     pessoa achada, a conversa do ato é com ele. */
  if (pessoa && ctx.chaveFina === true) {
    const iP = String(cru || "").lastIndexOf("?");
    const oAto = iP >= 0 ? String(cru).slice(iP + 1).trim() : "";
    if (oAto && !ditoNaFrase(oAto, pessoa.nome)) {
      const ouvinteDoAto = ouvinteDaChave(oAto);
      if (ouvinteDoAto && !ditoNaFrase(ouvinteDoAto, `${pessoa.nome || ""} ${pessoa.papel || ""} ${pessoa.titulo || ""}`)) pessoa = null;
    }
  }
  const quemDescrito = !pessoa && descrito ? descrito.descricao : "";
  /* MC1: quem se trata (`comQuem`) — lido da frase, nunca do elenco: com
     uma só pessoa de fora na cena, `pessoaDe` devolveria ela, e quem sangra
     é a irmã do grupo */
  const quemCuidado = d.comQuem ? quemDoCuidado(cru) : "";
  /* 21/11 (§20): a chave fina (o esconderijo, a coisa furtada, quem a frase
     nomeia) só com o Mestre vivo ligado — `ctx.chaveFina`, que o App põe no
     contexto do desafio atrás da chave */
  const chaveFina = ctx.chaveFina === true;
  const rxDoObjeto = d.objetoDaChaveDe || (chaveFina ? d.objetoDaChaveFina : null);
  let doObjeto = rxDoObjeto ? (daAcao.match(rxDoObjeto) || [])[1] || "" : "";
  /* 21/11 (§21): o alvo na chave de toda família (CHAVE_FINA_PELO_ALVO) */
  if (!doObjeto && chaveFina && CHAVE_FINA_PELO_ALVO.pessoa.includes(d.id)) doObjeto = (pessoa && pessoa.nome) || quemDescrito || "";
  if (!doObjeto && chaveFina && CHAVE_FINA_PELO_ALVO.ids.includes(d.id)) doObjeto = (declarada.match(CHAVE_FINA_PELO_ALVO.objeto) || [])[1] || "";
  /* 21/11 (o-mestre-vivo.md §23): A BUSCA NUMA COISA AO TOQUE. A busca
     continua a chavear pelo lugar (o «vasculhado» é do lugar inteiro) — salvo
     quando a frase nomeia uma coisa ao toque da cena (o cesto, as telhas:
     o-que-ha-nas-coisas.js), que guarda o seu próprio achado e fica revirada
     sozinha: `ctx.coisaDaBusca(frase)` devolve o nome dela, e só o App com o
     Mestre vivo o passa. Sem ele, a chave de sempre. */
  if (!doObjeto && chaveFina && (d.alvo === "busca" || d.alvo === "investigacao") && typeof ctx.coisaDaBusca === "function") {
    try { doObjeto = String(ctx.coisaDaBusca(cru) || ""); } catch { doObjeto = ""; }
  }

  /* ---------------- O QUE CONVERSA NENHUMA COMPRA ----------------
     Antes do livro de tentativas de propósito: pedir a alguém que se mate
     por você não é uma tentativa que possa ser repetida com ajuda ou com
     mais tempo. Não é dificuldade alta — é outra categoria de coisa, e
     registrá-la como tentativa fingiria que um dia ela abre. */
  if (d.social) {
    const fora = foraDaConversa(cru);
    if (fora) {
      return {
        tipo: "foraDaConversa", rotulo: d.rotulo,
        porque: fora.porque, comoSeria: fora.comoSeria,
        quem: (pessoa && pessoa.nome) || quemDescrito,
      };
    }
  }

  /* A conta social é feita AQUI, antes do livro de tentativas, porque é ela
     que diz qual é a chave. Um obstáculo social não é "persuasão neste
     lugar": é ESTE pedido a ESTA pessoa. Chavear pelo lugar faria o segundo
     pedido ao mesmo taverneiro — outro assunto, outro tamanho — ouvir "você
     já tentou isso aqui", que é falso e trava a conversa inteira. */
  /* MM15 (4): o pedido que arranca um segredo guardado custa o degrau do
     segredo, qualquer que seja o verbo (convencer, fazer falar, ameaçar,
     mentir) — e o que o sucesso compra é a verdade da BASE sobre o lugar,
     nunca o que ele esconde. Sem espinha no contexto, nada muda. */
  let segredo = null;
  if (d.social) { try { segredo = pressionaSegredo(cru, ctx.segredos); } catch { segredo = null; } }
  const conta = d.social ? dificuldadeSocial({ texto: cru, pessoa, pers: personagem, pericia: d.pericia, fama: ctx.fama, pedido: segredo ? pedidoDoSegredo(segredo) : null }) : null;

  const reg = garantirTentativas(tentativas);
  /* 22/11 (a décima sessão do Mestre vivo, T28 e T29): «peço emprestado a Rhogar
     um odre» falhou, e «peço de graça a Rhogar uma amostra das ervas» — outro
     pedido — ouviu «↺ você já tentou aqui»: a chave social era «esta pessoa,
     este tamanho», e os dois pedidos têm o mesmo tamanho. No pedido de uma
     coisa (o de graça e o emprestado do veredito da troca), a coisa vai na
     chave. Só com a chave fina (o Mestre vivo). */
  let coisaDoPedidoNaChave = "";
  if (conta && chaveFina) {
    try {
      const itP = aIntencaoDaTroca(cru, { grupo: (personagem && Array.isArray(personagem.grupo)) ? personagem.grupo : [] });
      /* 22/11 (a décima primeira sessão, T7 e T9): «uma amostra do antídoto» e «uma
         amostra» eram duas chaves — e o mesmo pedido com outras palavras rolou de
         novo. A coisa entra pela palavra-cabeça (a primeira com corpo) */
      if (itP && itP.tipo === "deGraca" && itP.coisa) coisaDoPedidoNaChave = `|${palavrasDaChave(itP.coisa).split("-")[0]}`;
    } catch { coisaDoPedidoNaChave = ""; }
  }
  const chave = chaveDaTentativa(lugar, conta
    ? `${d.alvo}|${(pessoa && pessoa.nome) || (chaveFina && ((quemDescrito && palavrasDaChave(semOLugarDoQuem(quemDescrito, cru))) || ouvinteDaChave(cru))) || "quem quer que seja"}|${conta.tamanho}${coisaDoPedidoNaChave}`
    : quemCuidado ? `${d.alvo}|${palavrasDaChave(quemCuidado)}`
      : doObjeto ? `${d.alvo}|${palavrasDaChave(doObjeto)}` : d.alvo);
  const feito = reg[chave] || null;

  /* ---------------- A TRANCA E AS SUAS VIAS ---------------- */
  let via = null, viasPossiveis = null;
  if (d.tranca) {
    viasPossiveis = viasAbertas(personagem);
    const pedida = viaDeclarada(cru);
    if (pedida && !viasPossiveis.some((v) => v.id === pedida.id)) {
      return {
        tipo: "impossivel",
        porque: `você não tem ${pedida.precisa.comoSeChama}`,
        comoSeria: viasPossiveis.map((v) => v.comoSeDiz || v.nome),
        rotulo: d.rotulo,
      };
    }
    /* sem via declarada, o sistema escolhe a que o herói tem — e prefere a
       silenciosa, porque é o que um personagem competente faria */
    via = pedida || viasPossiveis[0] || null;
    if (!via) {
      return { tipo: "impossivel", porque: "você não tem como abrir isto", comoSeria: ["a chave", "ferramentas de ladrão", "uma magia que abra", "força bruta"], rotulo: d.rotulo };
    }
  }

  const mudou = oQueMudou(cru, {
    viaNova: via ? via.id : "",
    viasJaUsadas: feito ? feito.vias : [],
    houveTentativa: !!feito,
  });

  /* ---------------- JÁ ACABOU ----------------
     O lugar foi revirado até o fim. Não se rola, não se gasta turno, e o
     Mestre não precisa inventar o vazio pela quinta vez. */
  if (feito && feito.limpo && !mudou.length) {
    return { tipo: "vasculhado", rotulo: d.rotulo, vezes: feito.vezes, chave };
  }

  /* ---------------- MESMA COISA, MESMO JEITO ---------------- */
  if (feito && !mudou.length && feito.resultado === "falha") {
    return {
      tipo: "jaTentou", rotulo: d.rotulo, chave, vezes: feito.vezes,
      comoReabrir: ["por outro caminho", "com ajuda de alguém", "com uma ferramenta que você não usou", "dedicando bem mais tempo"],
    };
  }
  /* já deu certo e nada mudou. Duas respostas diferentes, e a diferença
     apareceu jogando:

     PROCURAR não é CONSEGUIR. Uma busca bem-sucedida achou o que achou, e
     dizer "você já conseguiu isso aqui" na segunda vez está errado de duas
     maneiras — soa como se não houvesse mais nada (e pode haver, mais fundo
     e mais difícil) e trata revirar um quarto como uma tarefa que se conclui.
     A resposta certa é a mesma da falha: você já revistou assim, e para achar
     o que passou despercebido é preciso mudar alguma coisa.

     Já uma porta aberta está aberta, e um guarda convencido está convencido:
     ali repetir é refazer o que já está feito. */
  if (feito && !mudou.length && feito.resultado === "sucesso") {
    if (d.alvo === "busca" || d.alvo === "investigacao") {
      return {
        tipo: "jaTentou", rotulo: d.rotulo, chave, vezes: feito.vezes, apósSucesso: true,
        comoReabrir: ["com ajuda de alguém", "com uma ferramenta que você não usou", "dedicando bem mais tempo"],
      };
    }
    if (d.id !== "tranca") return { tipo: "livre", porque: "Isso você já conseguiu aqui", rotulo: d.rotulo, chave };
  }

  /* ---------------- A DIFICULDADE, QUE VEM DO OBSTÁCULO ----------------
     O achado só é consultado DEPOIS de o desafio ser conhecido, porque é
     o desafio que diz qual atributo procura o quê: quem escuta à porta não
     acha o alçapão que a vista acharia. */
  /* A VIA MANDA NA PERÍCIA. Abrir a mesma porta no ombro é Arrombamento e
     na gazua é Prestidigitação — se o desafio impusesse a sua, o Ladino
     rolaria força para usar a ferramenta dele, e a escolha entre as vias
     (que é o ponto todo) deixaria de significar alguma coisa. */
  /* EM1: e a PISTA manda na perícia do rasto (PISTA_DO_RASTRO) — o chão é
     Sobrevivência, a marca numa coisa é Investigação */
  const periciaDaVez = (via && via.pericia) || periciaDaPista(d, declarada) || d.pericia;
  /* o improviso diz o atributo pela família; o catálogo, pela perícia */
  const atributoDoDesafio = d.atributo || (periciaPorId(periciaDaVez) || {}).atributo || "percepcao";
  /* 21/11 (§23): a frase vai junto — o achado de uma coisa ao toque é o da
     coisa que ela nomeia; quem não lê o segundo argumento responde como antes */
  const achado = (typeof achadoDe === "function" && (d.alvo === "busca" || d.alvo === "investigacao"))
    ? achadoDe(atributoDoDesafio, cru) : null;
  let dc, deOnde;
  const social = conta;
  if (social) {
    /* v9.65: o 14 fixo morreu. A dificuldade sai de QUEM está na frente e
       do TAMANHO do que se pede — e quando o sistema não consegue ler o
       tamanho, o degrau padrão é justamente 14, para que o jogo só mude
       onde há informação de verdade. */
    dc = social.dc;
    deOnde = social.deOnde;
  } else if (d.tranca) {
    const tr = trancaDe(semente, lugar, "porta");
    dc = tr.dc + (via ? via.ajuste : 0);
    deOnde = `${tr.nome}, ${via ? via.nome : "no braço"}`;
  } else if (cdDaSaida(ctx.cativeiro, d.alvo)) {
    /* MC9 (11/11, sessão 18, defeito 4): preso, a CD de escapar e de
       arrebentar é a do captor (cativeiro.js) — o nó que ele atou, não o
       degrau genérico do catálogo. Sem `ctx.cativeiro`, como sempre. */
    const doCativeiro = cdDaSaida(ctx.cativeiro, d.alvo);
    dc = doCativeiro.dc;
    deOnde = doCativeiro.deOnde;
  } else {
    /* MC2 (§2.6 da planta): O NÚMERO NÃO DENUNCIA O SEGREDO. Até aqui a CD
       de uma busca com achado era a do achado, e a etiqueta dizia «há algo
       escondido aqui, e esta é a dificuldade dele» — o número contava o
       segredo antes do dado, e o chamado do Mestre (motor/o-mestre-chama.js)
       mostraria isso na tela. A busca e a investigação têm a CD do lugar,
       com e sem achado; o achado só decide o que o sucesso dá. */
    dc = d.dcBase || d.dcPadrao || DC("comum");
    /* v9.67: dizia "obstáculo comum" para tudo, inclusive para um 18. O
       jogador lia o número e a etiqueta discordando dele. Agora a etiqueta
       sai da régua, que é para isso que ela existe: o sistema passa a saber
       DIZER o que decidiu, e não só decidir. */
    /* MM4: o improviso já traz a etiqueta pronta — o atributo e o degrau
       ("Destreza, obstáculo comum"), que é o que o Matt diz antes do dado */
    deOnde = d.deOnde || `obstáculo ${degrauDaDC(dc).nome}`;
  }
  const alivio = bonusDoQueMudou(mudou);
  if (alivio) { dc -= alivio; deOnde += `, ${mudou.map((m) => m.diz).join(" e ")} (−${alivio})`; }
  /* MC2: a luta (o +3 que era solto aqui), a chuva e o escuro — SITUACAO_DA_CD */
  const situacoes = situacoesDaCD(d, ctx);
  for (const s of situacoes) { dc += s.delta; deOnde += `, ${s.diz} (+${s.delta})`; }

  const teste = {
    tipo: "teste",
    id: d.id, pericia: periciaDaVez, atributo: atributoDoDesafio,
    rotulo: d.rotulo, dc, deOnde, chave,
    minutos: (via ? via.minutos : d.minutos) || 0,
    barulho: via ? via.barulho : !!d.barulho,
    corpo: !!d.corpo, social: !!d.social,
    /* v9.71: falhar aqui significa APENAS não saber — nada quebra, ninguém
       ouve, nada sangra. É a marca que autoriza o mestre a conceder o teste
       quando a mesa já rolou dado demais (`mestria.js`), e ela é POSITIVA de
       propósito: a primeira versão daquele governador inferia "inofensivo"
       da ausência de uma linha em CUSTO_DE_FALHAR, e assim falsificar um
       documento entrava na lista de dispensáveis só porque ninguém tinha
       escrito ainda o que a falha dele custa. O que ninguém marcou, rola. */
    dispensavel: !!d.dispensavel,
    /* v9.62: falhar em silêncio não é falhar em segredo. Quando esta ação
       falha, QUEM viu é fato do mundo, e o sistema pergunta em vez de
       deixar a IA escolher a testemunha que a cena dela pedia. */
    testemunha: !!d.testemunha,
    /* v9.64: o que o mundo precisa responder ANTES de o dado sair da mão.
       Vai como dado, não resolvido: `lerAcao` é pura, e o oráculo precisa
       de sorteio e do livro de fatos — quem pergunta é o App. */
    /* a pergunta que exige alvo nomeado só existe quando há nome. Resolvido
       aqui, e não no App, para que quem consumir o veredicto não precise
       conhecer a exceção — a regra viaja junto com o dado. */
    oportunidade: (d.oportunidade && d.oportunidade.precisaDeAlvo && !pessoa) ? null : (d.oportunidade || null),
    vigia: !!d.vigia,
    /* v9.65: a conta social inteira viaja junto — o que o sucesso compra,
       o que ele não compra, o que foi pago e o blefe que não colou. */
    social,
    quem: (pessoa && pessoa.nome) || quemDescrito || quemCuidado,
    pessoa: pessoa || null,
    /* MC1: o assunto da memória (`lembrar`), para o facto do sucesso */
    sobre: d.id === "lembrar" ? doObjeto.trim() : "",
    /* MC2: as situações que pesaram na CD, para o chamado dizê-las */
    situacoes,
    /* v9.65: o que a falha cobra. Sai do ALVO e não do id, porque é o alvo
       que diz a natureza da coisa — e os alvos sociais não estão na tabela
       de propósito: ali "consegui, mas caro" já é um degrau do pedido. */
    /* MM4: no improviso a chave (família + objeto) e o custo (família) são
       coisas diferentes — cada salto tem a sua tentativa, e todos os saltos
       improvisados custam o mesmo tipo de coisa */
    alvoDoCusto: d.alvoDoCusto != null ? d.alvoDoCusto : d.alvo,
    /* MM4: o sucesso é o gesto acontecendo, e não uma coisa revelada — é o
       que `envelopeDoTeste` precisa saber para não mandar o Narrador
       "revelar" o salto por cima do balcão. Só o improviso marca. */
    gesto: !!d.gesto,
    /* v9.66: de que altura se cai daqui. Derivada da semente e do lugar,
       como a dureza da tranca — a mesma parede tem sempre a mesma altura. */
    queda: (d.alvo === "escalada" || d.queda) ? quedaDe(semente, lugar, cru) : null,
    via: via ? via.id : "", viaNome: via ? via.nome : "",
    falaDaVia: via ? via.falha : "",
    achado: achado || null,
    /* NADA AQUI PARA ACHAR. Deixa rolar UMA vez e depois fecha o lugar —
       saber que não há nada é informação, e informação não sai de graça.
       Foi esta a escolha entre "sempre deixa rolar" (que obriga o Mestre a
       narrar o vazio para sempre) e "avisa de cara" (que entrega ao jogador
       o que o personagem não teria como saber). */
    fechaDepois: (d.alvo === "busca" || d.alvo === "investigacao") && !achado,
    mudou: mudou.map((m) => m.diz),
  };
  /* 10.ª sessão: rolar ou "não era isso", e o risco dito antes */
  return { ...teste, escolha: escolhaDoTeste(teste) };
}

/* ============================================================
   O QUE O JOGADOR LÊ
   ============================================================ */
export function falaDoVeredicto(v) {
  if (!v) return "";
  if (v.tipo === "vasculhado") return `🔍 Você já revirou isto — não há mais o que achar aqui. Outro lugar, outro alvo, ou uma abordagem diferente.`;
  if (v.tipo === "jaTentou") {
    return v.apósSucesso
      ? `↺ Você já revistou isto assim, e tirou daqui o que os seus olhos alcançaram. Para achar o que passou despercebido, algo tem de mudar — ${v.comoReabrir.join(", ")}.`
      : `↺ Você já tentou ${v.rotulo} aqui, do mesmo jeito, e não deu. Insistir igual não muda nada — ${v.comoReabrir.join(", ")}.`;
  }
  /* 19/11 (§19): fala de mesa, não o mecanismo («O que abriria: no braço») */
  if (v.tipo === "impossivel") return `⛔ Assim não dá: ${v.porque}. Outro jeito: ${v.comoSeria.join(", ")}.`;
  if (v.tipo === "foraDaConversa") return `⛔ Isso não é dificuldade, é outra categoria de coisa: ${v.porque}. O que um dia mudaria: ${v.comoSeria.join(", ")}.`;
  if (v.tipo === "livre") return `✓ ${v.porque} — sem dado.`;
  if (v.tipo === "naoSePede") {
    const qual = v.periciaNome ? ` de ${v.periciaNome}` : "";
    return `🎲 Teste${qual} não se pede — quem decide se há dado é o sistema, e para isso ele precisa saber o que você FAZ.${v.comoSeDiz ? ` Diga assim: "${v.comoSeDiz}".` : ""}`;
  }
  return "";
}

/* ============================================================
   OS ENVELOPES

   O Mestre nunca decide se houve teste, nem qual foi o resultado.
   Recebe o fato e a regra do fato.
   ============================================================ */
export function envelopeDeVeredicto(v, oQueEuDisse = "") {
  if (!v) return "";
  const disse = oQueEuDisse ? ` Eu disse: "${String(oQueEuDisse).trim()}".` : "";
  if (v.tipo === "vasculhado") {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Este lugar JÁ FOI vasculhado até o fim e não tem mais nada a dar. O sistema não rolou nada e não vai rolar. Diga isso na voz da cena, em UMA frase — que aqui já foi revirado e não há mais o que achar — e devolva a palavra para mim. NÃO invente um achado novo, NÃO ofereça uma pista de consolo e NÃO deixe a cena parecer que ainda esconde algo.`;
  }
  if (v.tipo === "jaTentou" && v.apósSucesso) {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Eu já revistei este lugar assim, e já tirei daqui o que os meus olhos alcançaram. Procurar de novo do mesmo jeito não é uma nova chance: o sistema não rola. Em UMA frase, mostre o lugar já revirado — e NÃO ofereça um achado novo para preencher a cena. Se eu voltar com ajuda, com uma ferramenta ou com muito mais tempo, aí sim há o que rever.`;
  }
  if (v.tipo === "jaTentou") {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Eu já tentei ${v.rotulo} aqui, exatamente assim, e falhei. Repetir a mesma coisa do mesmo jeito não é uma nova chance: o sistema não rola de novo. Em UMA ou DUAS frases, mostre a mesma parede em que eu já bati — sem novidade, sem meia-pista — e lembre que outra abordagem, ajuda ou muito mais tempo mudariam o quadro. NÃO resolva o obstáculo por generosidade.`;
  }
  if (v.tipo === "impossivel") {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Do jeito que declarei, isto não é possível: ${v.porque}. Não houve rolagem porque não havia o que rolar. Narre a tentativa esbarrando no impossível em UMA ou DUAS frases. Você PODE deixar claro, pela cena, o que resolveria (${v.comoSeria.join(", ")}) — mas NÃO faça acontecer, NÃO me dê a ferramenta que falta e NÃO abra por outro caminho sem que eu peça.`;
  }
  /* 22/11 (a décima primeira sessão, T43 e T44): a troca que o sistema já negou
     (o-mestre-vivo-no-jogo.js#oMomentoDaTrocaNegada) não «acontece» — o porquê é
     o fato, e a cena fica como estava */
  if (v.tipo === "livre" && v.negado) {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Isto não pede dado, e não acontece: ${String(v.porque || "").trim()} Em UMA ou DUAS frases, mostre a cena como ficou, sem fazer acontecer o que foi negado, e devolva a palavra para mim.`;
  }
  if (v.tipo === "livre") {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Isto não pede dado: ${v.porque}. Narre acontecendo, com naturalidade e sem tensão falsa, e devolva a palavra para mim.`;
  }
  if (v.tipo === "foraDaConversa") return envelopeForaDaConversa(v, v.quem || "essa pessoa");
  if (v.tipo === "naoSePede") {
    return `[SEM TESTE — DECISÃO DO SISTEMA]${disse} Eu pedi uma rolagem, e rolagem não se pede: quem decide se há dado é o sistema, a partir do que eu FAÇO. Não houve teste e não vai haver por este pedido.
REGRA DESTE ENVELOPE (obrigatória): NÃO role, NÃO peça rolagem, NÃO invente um resultado e NÃO me entregue por narração aquilo que o teste teria dado. Em UMA frase, devolva a cena ao ponto em que ela estava e deixe claro que estou parado esperando decidir o que fazer${v.comoSeDiz ? ` — algo como "${v.comoSeDiz}"` : ""}. Não trate isto como fracasso meu nem como recusa sua: é só a vez voltando para mim.`;
  }
  return "";
}

/* ============================================================
   O CUSTO DA FALHA (v9.65)

   Falhar, até aqui, era não acontecer nada. O herói tentava, o dado
   dizia não, e o Mestre ficava com a tarefa de narrar uma parede —
   o que ele faz do jeito que a improvisação permite: às vezes com
   uma consequência inventada e cara demais, às vezes com nada.

   Numa mesa boa a falha quase nunca é um beco. Ela custa: tempo,
   posição, barulho, um ferimento, uma ferramenta. É isso que faz o
   jogo andar mesmo quando o dado é ruim, e é a improvisação mais
   frequente que ainda sobrava para a IA.

   DUAS REGRAS, e a segunda é a que muda o jogo:

   1) TODA falha cobra o custo do seu tipo. Está na tabela, o código
      aplica o que dá para aplicar (minutos, barulho, o livro de
      tentativas) e o envelope entrega o resto pronto.

   2) FALHAR POR POUCO — um ou dois abaixo da dificuldade — não é
      falhar: é conseguir e pagar. É a "vitória a um preço" da mesa,
      e ela só existe onde a ficção tem um preço claro que o CÓDIGO
      consegue cobrar. Onde não tem, a falha é seca, porque um preço
      que só a narração aplica é um preço que não existe.

      O que o código cobra hoje, e é por isso que a lista de
      `porPouco` é curta: MINUTOS (o relógio do mundo anda de
      verdade), BARULHO (que vira pergunta ao oráculo, e a resposta
      é fato) e o LIVRO DE TENTATIVAS. Um preço em PELE — sangue,
      um osso — está de fora porque exigiria o pipeline de dano
      fora de combate, com queda a 0 PV e tudo o que vem junto;
      prometê-lo aqui e deixá-lo só no texto do envelope seria
      escrever a regra sem código atrás outra vez.

   O QUE ISSO CUSTA EM EQUILÍBRIO, dito sem maquiagem: onde o
   `porPouco` vale, a chance efetiva de conseguir sobe cerca de dez
   pontos. É o preço de trocar becos por decisões, e é cobrado de
   volta em minutos, em ruído e em pele. Por isso ele NÃO vale para
   o social (onde "consegui, mas caro" já é um degrau da escada do
   pedido) nem dentro da luta (onde o turno já é o preço).

   MM5: a regra 2 ganhou o lado de cima. `porPouco` passou a querer dizer
   "esta linha aceita o MEIO" — o sim pago —, e o meio vale tanto para quem
   falhou por um fio como para quem passou por um. A tabela das faixas e
   a conta que as justifica moram em FAIXAS_DA_MARGEM, mais abaixo.
   ============================================================ */
/* ---------------- O QUE A FALHA COBRA, EM ETIQUETA (MC2, 10/11) ----------------
   O chamado do Mestre (motor/o-mestre-chama.js) diz o preço ANTES do dado —
   «Se falhar, a chuva apaga a trilha» —, e a lei é que o preço dito seja o
   preço cobrado. Cada linha de CUSTO_DE_FALHAR ganhou:
     · `aviso`: a frase do chamado, ≤ `O_CHAMADO.tetoDoAviso` caracteres;
       um objeto quando muda com o contexto (`chuva`, `noite`, `cidade`,
       e `base` para o resto);
     · `efeito`: a etiqueta do que a FALHA SECA cobra — a que o jogador
       entende por falhar. O «quase» (falhar por 1 ou 2 numa linha com
       `porPouco`) é um SIM pago, e o preço dele é outro (`preco`).
   Cada etiqueta sabe dizer, de um desfecho e do veredito, se foi cobrada; a
   suíte rola dez mil falhas por linha e confere. `fecha` é o preço que
   toda falha tem — o livro de tentativas fecha a mesma via — e só pode ser
   a etiqueta de uma linha cuja falha não cobra mais nada. */
export const EFEITOS_DA_FALHA = [
  { id: "pele", diz: "fere ou derruba", cobrado: (des) => !!(des && des.pele) },
  { id: "barulho", diz: "faz barulho", cobrado: (des, v) => !!((des && des.barulhoExtra) || (v && v.barulho)) },
  { id: "alerta", diz: "alguém pode ver", cobrado: (des, v) => !!(v && v.testemunha) },
  { id: "tempo", diz: "custa tempo", cobrado: (des) => !!(des && Number(des.minutosExtra) > 0) },
  { id: "fecha", diz: "a mesma via não volta a rolar", cobrado: () => true },
];
/* as etiquetas que um desfecho de falha cobrou, pela ordem da tabela */
export function efeitosCobrados(des, v) {
  if (!des) return [];
  return EFEITOS_DA_FALHA.filter((e) => { try { return e.cobrado(des, v || null); } catch { return false; } }).map((e) => e.id);
}

export const CUSTO_DE_FALHAR = [
  {
    alvo: "tranca", porPouco: true,
    aviso: "Se falhar, a fechadura emperra e o tempo corre.", efeito: "tempo",
    seca: "a fechadura emperra com a tentativa malfeita",
    preco: "ela cede, mas cede errado: com estrondo, e a porta fica marcada de quem passou",
    minutosExtra: 5, barulhoExtra: true,
    /* v9.66: o ombro que arromba paga. Era um 2 fixo — "o preço de uma
       vitória que o dado não deu, não um golpe de inimigo". MM5: continua
       pequeno, mas passa a sair de MORDIDA_POR_DEGRAU (um dado pelo degrau
       do obstáculo; 1d4 no comum, média 2,5 — ao lado do 2 antigo): a porta
       de uma cripta morde mais que a de um celeiro. */
    pelePorPouco: { mordida: 1, diz: "o ombro bate na madeira que só cede depois" },
  },
  {
    alvo: "escalada", porPouco: true,
    aviso: "Se falhar, você despenca lá de cima.", efeito: "pele",
    seca: "você escorrega e volta ao chão, com as mãos em carne viva",
    preco: "você chega em cima, mas chega machucado e sem fôlego",
    minutosExtra: 5,
    /* A QUEDA (v9.66). A falha seca aqui não é "não subiu": é ter subido o
       suficiente para cair. Este é o único preço em pele que não é um
       número fixo — ele passa por uma SALVAGUARDA, porque cair é a coisa
       que acontece CONTRA o herói, e é a definição da segunda rolagem da
       mesa. Era também a pendência mais antiga da tabela de salvaguardas:
       `FONTES_DE_SALVAGUARDA` conhecia a queda e nada a disparava. */
    peleSeca: { queda: true, diz: "o corpo despenca antes de a mão achar onde segurar" },
    pelePorPouco: { condicao: "enfraquecido", diz: "as mãos em carne viva e os braços tremendo" },
  },
  {
    alvo: "busca", porPouco: true,
    aviso: { base: "Se falhar, o tempo se vai e o lugar fica remexido.", noite: "Se falhar, o escuro esconde e o tempo se vai." }, efeito: "tempo",
    seca: "você revira o que dá e não encontra — e o lugar fica remexido, o que qualquer um nota",
    preco: "você acha, mas o dobro do tempo se foi e ficou tudo fora do lugar",
    minutosExtra: 15,
  },
  {
    alvo: "investigacao", porPouco: true,
    aviso: "Se falhar, os vestígios não fecham e a hora se vai.", efeito: "tempo",
    seca: "os vestígios não fecham numa história; ficam pedaços soltos",
    preco: "a história fecha, mas custou o triplo do tempo debruçado ali",
    minutosExtra: 20,
  },
  {
    alvo: "rastro", porPouco: true,
    aviso: { base: "Se falhar, a trilha se perde e meia hora com ela.", chuva: "Se falhar, a chuva apaga a trilha e meia hora se vai.", noite: "Se falhar, a trilha some no escuro e meia hora se vai." }, efeito: "tempo",
    seca: "a trilha se perde e você volta ao ponto em que ela era clara",
    preco: "você reencontra a trilha, mas perdeu meia manhã e terreno para quem vai à frente",
    minutosExtra: 30,
  },
  {
    alvo: "escuta", porPouco: false,
    aviso: "Se falhar, só ouve pedaços, e o tempo passa ali.", efeito: "tempo",
    seca: "você ouve pedaços sem sentido, e encostar ali por tanto tempo é arriscado",
    minutosExtra: 2,
  },
  {
    /* MM5: o meio da furtividade é o som. Passar por um fio é passar e
       deixar um ruído para trás — e o ruído é um preço que o código cobra:
       vira a pergunta ao oráculo ("alguém ouviu?"), cuja resposta é fato. */
    alvo: "furtividade", porPouco: true,
    aviso: { base: "Se falhar, o corpo aparece onde não devia.", cidade: "Se falhar, alguém na rua vê você onde não devia." }, efeito: "alerta",
    seca: "o passo sai errado e o corpo aparece onde não devia",
    preco: "você passa, mas não em silêncio — um som fica para trás, e alguém pode tê-lo ouvido",
    minutosExtra: 0, barulhoExtra: true,
  },
  {
    alvo: "furto", porPouco: true,
    aviso: "Se falhar, a mão é vista onde não devia tocar.", efeito: "alerta",
    seca: "a mão erra o tempo e toca onde não devia tocar",
    preco: "a coisa vem para a sua mão, mas vem tilintando — e o tilintar tem ouvidos à volta",
    minutosExtra: 0, barulhoExtra: true,
  },
  {
    alvo: "medicina", porPouco: false,
    aviso: "Se falhar, o sangue volta e as suas mãos se esgotam.", efeito: "pele",
    seca: "o curativo não segura e a hemorragia recomeça pior",
    minutosExtra: 10,
    /* quem trata mal se esgota tentando: o preço é a reserva, não o sangue.
       Ferir o PACIENTE seria mais bonito e é o que a mesa faria — mas o
       desafio não sabe QUEM está sendo tratado, e cobrar de um alvo que o
       sistema não identificou é inventar uma vítima. Fica anotado. */
    peleSeca: { condicao: "enfraquecido", diz: "as mãos tremem de tanto tentar segurar o que não segura" },
  },
  {
    alvo: "fraqueza", porPouco: false,
    aviso: "Se falhar, nada do que você sabe encaixa nela.", efeito: "fecha",
    seca: "nada do que você sabe encaixa nesta criatura",
    minutosExtra: 0,
  },
  {
    /* MC1: lembrar o que se sabe de um lugar, de alguém, de um bicho. Como
       a fraqueza: falhar é só não saber — e não saber deste jeito, que a
       mesma pergunta não volta a rolar (o livro de tentativas fecha-a). */
    alvo: "lembranca", porPouco: false,
    aviso: "Se falhar, a memória não devolve nada sobre isto.", efeito: "fecha",
    seca: "o nome não acende nada — o que você sabe disto é pouco, ou é errado",
    minutosExtra: 0,
  },
  {
    /* ler a intenção de alguém: falhar não fere e não custa tempo, mas
       custa o pior dos preços numa mesa — você fica achando que sabe */
    alvo: "intuicao", porPouco: false,
    aviso: "Se falhar, o rosto não entrega nada, e a dúvida fica.", efeito: "fecha",
    seca: "o rosto dela não entrega nada, e você fica com a sua própria desconfiança nas mãos",
    minutosExtra: 0,
  },
  /* ---------------- OS CUSTOS DA SEGUNDA LEVA (v9.67) ----------------
     Cada desafio novo precisa saber o que a falha dele cobra, ou o custo
     da falha vira uma regra que só vale para as quinze primeiras entradas
     — e uma regra que vale para parte do catálogo é a pior espécie de
     regra, porque parece que vale para tudo. */
  {
    /* MM5: é o exemplo do Matt — a runa de C1E1, onde um 15 foi "recuas a
       tempo, mas levas 8". Desarmar por um fio é desarmar E ser mordido;
       falhar é a armadilha inteira. Por isso a seca morde com DOIS dados do
       degrau e o meio com UM: quem passou raspando nunca paga mais do que
       quem falhou (era 2 fixo na seca, e nenhum meio). */
    alvo: "armadilha", porPouco: true,
    aviso: "Se falhar, o mecanismo salta e morde a sua mão.", efeito: "pele",
    seca: "o mecanismo salta sob os seus dedos",
    preco: "o mecanismo trava, mas não antes de morder — você recua a tempo, e não inteiro",
    minutosExtra: 5,
    /* desarmar mal é a única falha desta leva que fere sem cair: a
       armadilha dispara no dedo de quem a estava desarmando */
    peleSeca: { mordida: 2, diz: "a lâmina do gatilho acha a mão antes do fio" },
    pelePorPouco: { mordida: 1, diz: "o gatilho morde a ponta dos dedos antes de travar" },
  },
  {
    alvo: "nado", porPouco: true,
    aviso: "Se falhar, a correnteza devolve você à margem.", efeito: "tempo",
    seca: "a correnteza vence e devolve você à margem de onde saiu",
    preco: "você chega do outro lado, e chega sem ar",
    minutosExtra: 10,
    pelePorPouco: { condicao: "enfraquecido", diz: "os braços não obedecem mais" },
  },
  {
    alvo: "salto", porPouco: true,
    aviso: "Se falhar, o pé sai antes da borda, e você cai.", efeito: "pele",
    seca: "o pé sai antes da borda",
    preco: "a mão alcança a beira e o resto do corpo bate contra ela",
    minutosExtra: 0,
    peleSeca: { queda: true, diz: "não havia como parar no meio do salto" },
    pelePorPouco: { mordida: 1, diz: "as costelas encontram a quina da borda" },
  },
  {
    alvo: "peso", porPouco: true,
    aviso: "Se falhar, não cede, e o estrondo chega longe.", efeito: "barulho",
    seca: "não cede — e você sente onde vai doer amanhã",
    preco: "cede, e as suas costas pagam a diferença",
    minutosExtra: 5,
    pelePorPouco: { mordida: 1, diz: "alguma coisa estala nas costas" },
  },
  {
    alvo: "equilibrio", porPouco: true,
    aviso: "Se falhar, o pé escorrega e não há onde segurar.", efeito: "pele",
    seca: "o pé escorrega e não há onde segurar",
    preco: "você chega do outro lado de joelhos, e não de pé",
    minutosExtra: 2,
    peleSeca: { queda: true, diz: "de cima não dá para escolher onde cair" },
  },
  {
    alvo: "escapar", porPouco: true,
    aviso: "Se falhar, o nó aperta mais e o tempo corre.", efeito: "tempo",
    seca: "o nó aperta mais a cada tentativa",
    preco: "você sai, deixando pele no caminho",
    minutosExtra: 10,
    pelePorPouco: { mordida: 1, diz: "os pulsos saem em carne viva" },
  },
  {
    /* MC1: a força contra o que prende. O meio é o do escapar com a pele
       pela força: cede, e leva os pulsos junto. */
    alvo: "arrebentar", porPouco: true,
    aviso: "Se falhar, não cede, e o esforço só aperta o nó.", efeito: "tempo",
    seca: "o que prende não cede, e cada puxão só aperta mais",
    preco: "cede, mas leva a pele dos pulsos junto",
    minutosExtra: 5,
    pelePorPouco: { mordida: 1, diz: "os pulsos saem em sangue" },
  },
  {
    alvo: "aguentar", porPouco: false,
    aviso: "Se falhar, o corpo cede e você sai enfraquecido.", efeito: "pele",
    seca: "o corpo tem um limite e ele acabou de aparecer",
    minutosExtra: 5,
    peleSeca: { condicao: "enfraquecido", diz: "as pernas avisam que não vão longe" },
  },
  {
    alvo: "montaria", porPouco: true,
    aviso: "Se falhar, o bicho ganha e você vai ao chão.", efeito: "pele",
    seca: "o bicho ganha a discussão e você vai ao chão",
    preco: "você se segura, mas perde as rédeas por um trecho",
    minutosExtra: 5,
    peleSeca: { queda: true, diz: "cair de um cavalo em movimento é cair duas vezes" },
  },
  {
    /* MM5: o bicho aceita a mão, e marca-a antes — o meio é uma mordida de
       verdade, do tamanho do degrau (um lobo acuado é "difícil", 1d6) */
    alvo: "bicho", porPouco: true,
    aviso: "Se falhar, o bicho recua e não deixa mais chegar.", efeito: "tempo",
    seca: "o bicho recua, mostra os dentes e não deixa mais ninguém chegar perto",
    preco: "o bicho aceita a sua mão, mas não antes de marcá-la",
    minutosExtra: 10,
    pelePorPouco: { mordida: 1, diz: "os dentes chegam antes da calma" },
  },
  {
    alvo: "atuacao", porPouco: true,
    aviso: "Se falhar, a sala repara em você do jeito errado.", efeito: "barulho",
    seca: "a sala não presta atenção, e agora presta atenção no jeito errado",
    preco: "você prende a sala, mas paga com a voz",
    minutosExtra: 15,
  },
  {
    alvo: "orientar", porPouco: true,
    aviso: { base: "Se falhar, o rumo se perde e a estrada cobra o dobro.", noite: "Se falhar, o escuro engole o rumo e a estrada cobra." }, efeito: "tempo",
    seca: "o rumo se perde e a estrada cobra o dobro",
    preco: "você acha o caminho, mas depois de andar em falso",
    minutosExtra: 60,
  },
  {
    alvo: "diagnostico", porPouco: true,
    aviso: "Se falhar, o corpo não conta nada e a manhã se vai.", efeito: "tempo",
    seca: "o corpo não conta nada que você saiba ler",
    preco: "você entende, mas leva metade da manhã debruçado sobre ele",
    minutosExtra: 20,
  },
  {
    alvo: "heraldica", porPouco: false,
    aviso: "Se falhar, o símbolo não diz nada, ou diz errado.", efeito: "fecha",
    seca: "o símbolo não diz nada — ou diz algo que você aprendeu errado",
    minutosExtra: 0,
  },
  {
    alvo: "falsificar", porPouco: false,
    aviso: "Se falhar, o papel sai falso demais para passar.", efeito: "tempo",
    seca: "o papel fica bom demais para ser verdade e falso demais para passar",
    minutosExtra: 30,
  },
  {
    /* S19 (12/11, EM4): «vou atrás do Anselmo de longe, colada às paredes»
       falhou por 1 e foi a falha seca — a única linha de seguir-sem-ser-visto
       sem o «por um fio», ao lado da furtividade e da mão leve que o têm.
       Por pouco, segue-se — e paga-se com o que a linha avisa: ser notado. */
    alvo: "perseguir", porPouco: true,
    aviso: { base: "Se falhar, você chega perto demais e é notado.", cidade: "Se falhar, a multidão se abre e ele vê você." }, efeito: "alerta",
    seca: "a distância certa é fácil de errar, e você errou para o lado de perto",
    preco: "você não o perde, mas ele olha para trás uma vez — e alguém pode ter reparado em quem vinha atrás",
    minutosExtra: 10,
  },
  {
    alvo: "arcano", porPouco: true,
    aviso: "Se falhar, os símbolos não se deixam ler e cansam.", efeito: "tempo",
    seca: "os símbolos não se deixam ler, e olhar demais para eles cansa",
    preco: "você lê o selo, mas a leitura cobra: a cabeça lateja o resto do dia",
    minutosExtra: 10,
    pelePorPouco: { condicao: "enfraquecido", diz: "o selo devolve o olhar, e a cabeça paga" },
  },
  /* ---------------- OS CUSTOS DO IMPROVISO (MM4 · MM5) ----------------
     Um por família, porque o improviso não sabe mais do que isso: sabe que
     foi Força, não que foi a cadeira. No MM4 a falha era SECA em todos, à
     espera da margem; no MM5 cinco das seis ganham o MEIO, cada uma com um
     preço que o código cobra — nunca só narrado:

       Força      → barulho  (o esforço cede, e cede alto: pergunta ao oráculo)
       Destreza   → mordida  (chega, mas torto: o corpo bate onde não devia)
       Vigor      → condição (aguenta até o fim, e sai enfraquecido)
       Intelecto  → tempo    (a resposta vem, mas vem tarde: minutos no relógio)
       Presença   → barulho  (o gesto pega, e pega alto: alguém reparou)
       Percepção  → SEM MEIO. Perceber é instantâneo — ou se vê, ou não se
                    vê —, como a escuta e a intuição da mesma tabela. Um
                    "notou, mas…" seria meia-informação, que é exatamente o
                    que o envelope da falha proíbe ao Narrador.

     A queda continua fora: o improviso não sabe de que altura se cai. */
  {
    alvo: "improviso_forca", porPouco: true,
    aviso: "Se falhar, não cede, e o esforço fica nos braços.", efeito: "fecha",
    seca: "não cede — o peso ganha, e o esforço fica nos braços",
    preco: "cede, mas cede alto: o estalo e o baque chegam longe",
    minutosExtra: 0, barulhoExtra: true,
  },
  {
    alvo: "improviso_destreza", porPouco: true,
    aviso: "Se falhar, o corpo chega atrasado e o gesto sai torto.", efeito: "fecha",
    seca: "o corpo chega um instante atrasado, e o gesto sai torto",
    preco: "você chega, mas chega torto — o corpo bate onde não devia",
    minutosExtra: 0,
    pelePorPouco: { mordida: 1, diz: "o corpo bate onde não devia" },
  },
  {
    alvo: "improviso_vigor", porPouco: true,
    aviso: "Se falhar, o corpo para antes de chegar lá.", efeito: "tempo",
    seca: "o corpo avisa antes do fim, e você para antes de chegar lá",
    preco: "você aguenta até o fim, e o fim cobra: o corpo sai vazio",
    minutosExtra: 5,
    pelePorPouco: { condicao: "enfraquecido", diz: "o corpo aguentou e agora cobra" },
  },
  {
    /* o tempo do meio é só dele: a falha seca daqui não custa minuto
       nenhum (a resposta não vem, e pronto), e por isso o meio precisa de
       um número próprio — senão "veio, mas tarde" custaria o mesmo zero */
    alvo: "improviso_intelecto", porPouco: true,
    aviso: "Se falhar, a resposta não vem, por mais que procure.", efeito: "fecha",
    seca: "a resposta não vem, por mais que você a procure",
    preco: "a resposta vem, mas vem tarde — depois de um bom tempo de cabeça baixa",
    minutosExtra: 0, minutosPorPouco: 15,
  },
  {
    alvo: "improviso_percepcao", porPouco: false,
    aviso: "Se falhar, se havia algo ali, passou por você.", efeito: "fecha",
    seca: "nada se destaca — se havia algo ali, passou por você",
    minutosExtra: 0,
  },
  {
    alvo: "improviso_presenca", porPouco: true,
    aviso: "Se falhar, o gesto não pega, e quem viu lembra.", efeito: "fecha",
    seca: "o gesto não pega, e quem viu vai lembrar dele do jeito errado",
    preco: "o gesto pega, mas pega alto demais — quem estava por perto reparou",
    minutosExtra: 0, barulhoExtra: true,
  },
];

export function custoPorAlvo(alvo) { return CUSTO_DE_FALHAR.find((c) => c.alvo === alvo) || null; }

/* ============================================================
   A ALTURA (v9.66)

   De quanto se cai depende de onde se estava subindo, e isso não
   se guarda em lugar nenhum: é DERIVADO, como a dureza da tranca.
   O mesmo muro é o mesmo muro para sempre, e o penhasco dos
   arredores machuca mais que a parede do celeiro — porque quem
   escala escolhe o que escala.

   A regra da mesa é 1d6 por 3 metros. Mantida, com um teto: um
   herói de nível 3 não pode morrer de uma queda de escadaria
   porque o dado foi generoso com a altura.
   ============================================================ */
const ALTURA_POR_LUGAR = [
  { rx: /penhasc|abismo|precip[ií]cio|despenhadeir|falesia|encosta|monte|serra|pico/, base: 9, nome: "o penhasco" },
  { rx: /torre|campan[aá]rio|farol|mastro|muralha|torre[aã]o|atalaia/, base: 7, nome: "a torre" },
  { rx: /telhad|cumeeira|beiral|sacada|varanda|andaime/, base: 5, nome: "o telhado" },
  { rx: /muro|paliçad|palissad|cerca|port[aã]o|parede|fachada|janela/, base: 4, nome: "o muro" },
  { rx: /po[cç]o|fosso|escada|escadaria|corda|arvore|[aá]rvore|pilha/, base: 3, nome: "a subida" },
];

export function quedaDe(semente, lugar, texto = "") {
  const t = norm(texto);
  const l = norm(lugar);
  /* o que a FRASE nomeia ganha do lugar: quem diz "escalo o penhasco" está
     no penhasco, mesmo que o sistema registre a cidade ao lado dele */
  const achou = ALTURA_POR_LUGAR.find((a) => a.rx.test(t)) || ALTURA_POR_LUGAR.find((a) => a.rx.test(l)) || ALTURA_POR_LUGAR[3];
  /* a variação é do LUGAR, não do momento: a mesma parede tem sempre a
     mesma altura, e é isso que separa um mundo de um gerador */
  const r = rngDe(`queda|${semente}|${lugar}|${achou.nome}`);
  const metros = Math.max(2, achou.base + Math.round((r() - 0.5) * 4));
  return { metros, nome: achou.nome, dados: Math.max(1, Math.min(8, Math.round(metros / 3))) };
}

/* A DIFICULDADE DE NÃO SE ESPATIFAR, e ela é só da ALTURA.

   Achado jogando, e é o mesmo bug pela quarta vez neste projeto. A primeira
   versão passava por `dcDaFonte`, que soma nível/3 — o que faz todo sentido
   para o que uma CRIATURA dispara (o veneno do que se caça no nível 12 é
   pior que o do nível 1) e nenhum para um penhasco, que não fica mais alto
   porque o herói subiu de nível. Na tela: 10 metros viraram dificuldade 19
   para um herói de nível 12, e um alpinista experiente errava a salvaguarda
   que um recruta passaria.

   Mora aqui, e não no App, exatamente por isso: uma conta que já voltou
   quatro vezes precisa de uma asserção, e o App não tem onde ter uma. */
export function dcDaQueda(metros) {
  const m = Math.max(1, Number(metros) || 3);
  return Math.max(10, Math.min(20, 10 + Math.round(m / 1.5)));
}

/* Rola a queda. A sorte entra por parâmetro para o teste poder fixá-la —
   e para que ninguém, um dia, sorteie isto com `Math.random` escondido no
   meio de outra função. */
export function rolarQueda(q, { sorte = sorteDaCasa } = {}) {
  const n = Math.max(1, Number(q && q.dados) || 1);
  let total = 0;
  for (let i = 0; i < n; i++) total += 1 + Math.floor(sorte() * 6);
  return { total, dados: n, metros: (q && q.metros) || 3, nome: (q && q.nome) || "a queda" };
}

/* ============================================================
   A MARGEM (MM5) — o sucesso com preço

   Até aqui o dado tinha duas saídas e meia: passou (limpo), falhou (seco)
   e, só do lado de baixo, "falhou por um ou dois, e consegue pagando"
   (v9.65). O Matt usa três, e usa-as dos DOIS lados da linha: na runa de
   C1E1, um 15 é "recuas a tempo, mas levas 8" — nem o sim limpo nem o não.

   A margem é `total − dc`. A tabela a corta em quatro faixas, e as duas
   do meio são UMA faixa só, simétrica em torno da linha da dificuldade:
   dois pontos abaixo dela (−2, −1) e dois acima (0, +1). O que as separa
   é a VOZ, não o preço — o preço é um só, o da linha de CUSTO_DE_FALHAR:

     margem  ≥ +2   limpo   o sim, sem custo escondido
     0 · +1         mas     "consegue, mas…"          (passou por um fio)
     −1 · −2        quase   "por um fio, e paga"      (falhou por um fio)
     ≤ −3           falha   o não, com o custo seco da linha

   PORQUE ASSIM, EM NÚMERO. Num d20, cada ponto de margem é UMA face — a
   conta não depende do modificador nem da CD, só de onde a linha cai no
   dado. Então o meio é sempre 4 faces em 20: 20% das rolagens (10% de cada
   lado), e o resto se reparte pela distância. O caso típico da casa — CD
   13, o obstáculo comum, contra +3 — dá, face a face (o 1 e o 20 incluídos):

     limpo 45% · mas 10% · quase 10% · falha 35%

   É a faixa do "sucesso a um custo" do Dungeon Master's Guide de D&D 5e
   (2014, cap. 8, p. 242, "Success at a Cost": falhar por 1 ou 2 pode
   virar sucesso com complicação), que a casa já seguia desde a
   v9.65, espelhada para cima da linha — que é o que a mesa do Matt faz. A
   simetria mata um degrau absurdo que existia: falhar por 1 custava e
   passar por 0 era de graça, e um ponto no dado separava "pagou" de "não
   pagou" exatamente onde a sorte menos devia pesar. Agora o degrau mora na
   borda da faixa, entre o raspão e a folga.

   Os dois lados da conta, sem maquiagem: onde a linha aceita o meio, a
   chance de conseguir sobe 10 pontos (o "quase" vira sim) e 10 pontos de
   sucessos que eram limpos passam a pagar (o "mas"). A maioria dos
   sucessos continua limpa — 45 contra 20 no caso típico.

   QUEM NUNCA É O MEIO:
   - o 20 natural é limpo e o 1 natural é falha, caia a margem onde cair
     (com um +10 contra CD 13, o 1 natural daria margem −2: continua falha);
   - a luta: dentro dela o turno já é o preço (a mesma regra de v9.65);
   - a linha sem `porPouco` (o que só revela informação: escuta, intuição,
     heráldica, perceber) — ali o raspão de cima é limpo e o de baixo é seco;
   - a busca que não tem nada para achar (`fechaDepois`): o preço do meio
     da busca diz "você acha", e ali não há o que achar. Passar por um fio
     num quarto vazio é a certeza limpa; falhar por um fio é não ter certeza.
   ============================================================ */
export const FAIXAS_DA_MARGEM = [
  { id: "limpo", de: 2, ate: Infinity, passou: true, meio: false, semMeio: "limpo", voz: "consegue" },
  { id: "mas", de: 0, ate: 1, passou: true, meio: true, semMeio: "limpo", voz: "consegue, mas…" },
  { id: "quase", de: -2, ate: -1, passou: true, meio: true, semMeio: "falha", voz: "por um fio — e paga" },
  { id: "falha", de: -Infinity, ate: -3, passou: false, meio: false, semMeio: "falha", voz: "não consegue" },
];
function faixaDaMargemPorId(id) { return FAIXAS_DA_MARGEM.find((f) => f.id === id) || null; }

/* A faixa em que uma margem cai. O crítico e o desastre mandam antes da
   conta — é o dado natural, não a soma, que decide esses dois. Margem que
   não é número não cai em faixa nenhuma: quem chamou não tinha teste. */
export function faixaDaMargem(margem, { critico = false, desastre = false } = {}) {
  if (critico) return faixaDaMargemPorId("limpo");
  if (desastre) return faixaDaMargemPorId("falha");
  const m = margem == null || margem === "" ? NaN : Number(margem);
  if (!Number.isFinite(m)) return null;
  return FAIXAS_DA_MARGEM.find((f) => m >= f.de && m <= f.ate) || null;
}

/* ---------------- A MORDIDA ----------------
   Quando o preço é pele, o número sai daqui: UM dado, e as faces dele são
   o degrau do obstáculo. A porta da cripta morde mais que a do celeiro, e
   quem escolhe o obstáculo escolhe a mordida.

   Pequeno de propósito. Um herói de nível 1 tem por volta de 16 de vida;
   1d4 no obstáculo comum (média 2,5) é um sexto dela — sente-se, não
   derruba. É o preço de um SIM, não um golpe de inimigo; a queda, que é o
   golpe do chão, continua sendo 1d6 por três metros. O antigo 2 fixo (v9.66)
   fica ao lado da média do comum, e é por isso que ele pôde sair.

   O topo é contido de propósito: a primeira versão dava 1d8 ao difícil, e
   a sonda achou o arrombamento de ombro a 19 (difícil) mordendo 8 num
   herói de nível 1 — metade da vida por um SIM. O difícil e o incomum
   ficam em 1d6 (média 3,5, um quinto da vida de nível 1); só o que a régua
   chama de árduo e heroico passa disso, e ali quem tenta já é outro herói. */
export const MORDIDA_POR_DEGRAU = [
  { degrau: "trivial", faces: 4 },
  { degrau: "facil", faces: 4 },
  { degrau: "comum", faces: 4 },
  { degrau: "incomum", faces: 6 },
  { degrau: "dificil", faces: 6 },
  { degrau: "arduo", faces: 8 },
  { degrau: "heroico", faces: 10 },
];

export function mordidaDoDegrau(dc) {
  const d = degrauDaDC(dc);
  return MORDIDA_POR_DEGRAU.find((m) => m.degrau === d.id) || MORDIDA_POR_DEGRAU[2];
}

/* Rola `n` dados da mordida. A sorte entra por parâmetro; sem ela, sai de
   uma SEMENTE — a tentativa (a chave), o total e a dificuldade —, e então
   o mesmo raspão na mesma porta morde sempre o mesmo tanto, em qualquer
   máquina. Nada de Math.random aqui dentro. */
function rolarMordida(n, dc, { sorte = null, semente = "" } = {}) {
  const { faces } = mordidaDoDegrau(dc);
  const r = typeof sorte === "function" ? sorte : rngDe(`mordida|${semente}`);
  const k = Math.max(1, Math.min(4, Math.round(Number(n) || 1)));
  let total = 0;
  for (let i = 0; i < k; i++) total += 1 + Math.floor(r() * faces);
  return { dano: total, dado: `${k}d${faces}` };
}

/* O preço em pele de um lado, já com o número. `mordida` vira dano rolado;
   o resto (a queda, a condição) passa como estava — quem as resolve é o
   App, pelas portas que já existem. */
function peleResolvida(p, dc, opcoes) {
  if (!p) return null;
  if (!p.mordida) return p;
  const { mordida, ...resto } = p;
  const m = rolarMordida(mordida, dc, opcoes);
  return { ...resto, dano: m.dano, dado: m.dado };
}

/* ============================================================
   A FALHA POR POUCO DÁ MEIA-VERDADE (Fase EM, EM4 · 10/11/2026)

   O estudo do Mestre (mente/estudo-do-mestre.md, L6) contou o que vem
   depois de um resultado baixo numa mesa a sério: «nada» explícito em 7%,
   meia-verdade em 23%, mordida em 11%, e em 59% a cena simplesmente segue
   sem o que se queria. Morder sempre é mais do que se morde lá; e «nada
   acontece» é o desfecho que ensina o jogador a não arriscar.

   A casa já tinha o lado dos GESTOS: falhar por 1 ou 2 numa linha com
   `porPouco` é o «quase» — consegue, e paga (FAIXAS_DA_MARGEM). Faltava o
   lado do SABER: a escuta, a intuição, a memória, a heráldica, a criatura
   — linhas sem `porPouco` porque o que se procura é um facto, e um facto
   não se paga em minutos. Ali, até hoje, falhar por 1 era o mesmo «não
   revela nada» que falhar por 15.

   A REGRA: numa linha de saber, falhar por 1 a `ate` dá MEIA-VERDADE —
   um pedaço verdadeiro do que existia, e o resto em falta (ou uma dúvida
   que só outro caminho tira). Falhar por mais cobra o preço avisado, o da
   linha (o chamado do MC2 disse-o antes do dado, e é esse que se cobra).
   Nas linhas de saber que já aceitam o meio, o «quase» (−1, −2) continua a
   ser o facto com custo; a meia-verdade fica com o −3. Os gestos não mudam.

   QUEM NUNCA É MEIA-VERDADE: o 1 natural (o dado manda antes da conta), a
   luta (o turno é o preço), e a busca sem nada para achar (`fechaDepois`:
   meia-verdade de um quarto vazio seria ordem para inventar).

   A meia-verdade NÃO cobra o efeito avisado — não é a falha que o aviso
   descreve. Cobra só o que toda tentativa cobra (a via fecha no livro de
   tentativas: repetir do mesmo jeito não traz a outra metade).

   `saber`: os alvos de CUSTO_DE_FALHAR em que o que se tenta é saber.
   Opt-in: `desfechoDaMargem(v, { comMeiaVerdade:
   true })`; sem a opção, o desfecho é o de antes, letra por letra — o App
   liga-a junto do envelope (a nota ao oficial). */
export const MARGEM_DA_FALHA = Object.freeze({
  ate: 3,
  saber: Object.freeze(["busca", "investigacao", "rastro", "escuta", "fraqueza", "lembranca", "intuicao", "heraldica", "diagnostico", "arcano", "orientar", "improviso_percepcao", "improviso_intelecto"]),
  diz: "vem pela metade: um pedaço verdadeiro do que existia, e o resto em falta",
});

/* A falha desta margem, nesta linha, é meia-verdade? */
function eMeiaVerdade(c, v, margem, { emCombate = false, desastre = false, critico = false } = {}) {
  if (!c || !MARGEM_DA_FALHA.saber.includes(c.alvo)) return false;
  if (emCombate || desastre || critico || (v && v.fechaDepois)) return false;
  return margem < 0 && margem >= -MARGEM_DA_FALHA.ate;
}

/* O DESFECHO DA MARGEM — o que uma rolagem de desafio custa, dos dois
   lados da linha. Devolve:
   - null  quando não há o que cobrar: o sim limpo, o teste sem custo de
           tabela (o social), ou o lixo (sem dificuldade, sem total) — e
           então quem chama faz exatamente o que fazia antes do MM5;
   - o desfecho, na MESMA forma do de v9.65 (`porPouco`, `diz`, `faltou`,
     `minutosExtra`, `barulhoExtra`, `pele`) mais `faixa` e `margem`. É a
     forma de antes de propósito: tudo o que o App já faz com um "por
     pouco" (a fala, o relógio, o barulho, a pele) serve ao "mas" sem uma
     linha nova de fiação. `porPouco` quer dizer "é o meio": o sim, pago. */
/* 19/11 (o-mestre-vivo.md §17): `semMeio` — opt-in, desligado por omissão (o
   desfecho de sempre, letra por letra). Ligado, a margem não tem meio: o
   «quase» é falha e o «mas» é limpo. É o «falha nunca paga» do Mestre vivo
   (o-mestre-vivo-no-jogo.js#semFioNoMomento), onde o sucesso é achar. */
export function desfechoDaMargem(v, { total = null, dc = null, critico = false, desastre = false, emCombate = false, sorte = null, comMeiaVerdade = false, semMeio = false } = {}) {
  if (!v || !v.alvoDoCusto) return null;
  const c = custoPorAlvo(v.alvoDoCusto);
  if (!c) return null;
  if (total == null || dc == null || total === "" || dc === "") return null;
  const t = Number(total), d = Number(dc);
  if (!Number.isFinite(t) || !Number.isFinite(d)) return null;
  const margem = t - d;
  let f = faixaDaMargem(margem, { critico: !!critico, desastre: !!desastre });
  if (!f) return null;
  const aceitaMeio = !!c.porPouco && !emCombate && !v.fechaDepois && !semMeio;
  if (f.meio && !aceitaMeio) f = faixaDaMargemPorId(f.semMeio);
  if (f.passou && !f.meio) return null;
  /* EM4: a falha por pouco numa linha de saber — MARGEM_DA_FALHA */
  if (!f.passou && comMeiaVerdade && eMeiaVerdade(c, v, margem, { emCombate, desastre, critico })) {
    return {
      porPouco: false, meiaVerdade: true, faixa: "meiaVerdade", margem, faltou: d - t, alvo: c.alvo,
      diz: MARGEM_DA_FALHA.diz, minutosExtra: 0, barulhoExtra: false, pele: null,
    };
  }
  const meio = f.meio;
  const opcoes = { sorte, semente: `${v.chave || v.id || c.alvo}|${t}|${d}` };
  const minutos = meio && c.minutosPorPouco != null ? c.minutosPorPouco : c.minutosExtra;
  return {
    porPouco: meio, faixa: f.id, margem, faltou: d - t, alvo: c.alvo,
    /* 19/11 (§19): o preço que a cena sabe (secaDoMomento: quem vê) vence o genérico */
    diz: meio ? c.preco : (typeof v.secaDoMomento === "string" && v.secaDoMomento.trim() ? v.secaDoMomento.trim() : c.seca),
    minutosExtra: Math.max(0, Number(minutos) || 0),
    barulhoExtra: !!c.barulhoExtra && meio,
    /* v9.66: o preço em PELE, e ele é diferente nos dois lados. Quem falha
       por pouco e sobe machucado não é quem falha e despenca — juntar os
       dois num campo só faria a vitória paga e o tombo custarem igual. */
    pele: peleResolvida(meio ? c.pelePorPouco : c.peleSeca, d, opcoes),
  };
}

/* O desfecho de uma rolagem que NÃO bateu a dificuldade — a metade de
   baixo de `desfechoDaMargem`, com a assinatura de sempre (v9.65). Passar
   continua não tendo "desfecho de falha", nem quando o passar é pago. */
export function desfechoDaFalha(v, total, dc, { emCombate = false, desastre = false, sorte = null, comMeiaVerdade = false } = {}) {
  if (!(Number(dc) - Number(total) > 0)) return null;
  return desfechoDaMargem(v, { total, dc, emCombate, desastre, sorte, comMeiaVerdade });
}

/* O que o sistema já cobrou, em palavras de mesa — para o Narrador não
   ter de adivinhar se "o preço" foi um minuto ou um osso. */
function oQueFoiCobrado(des) {
  const partes = [];
  if (des.minutosExtra) partes.push(`${des.minutosExtra} minutos no relógio`);
  if (des.barulhoExtra) partes.push("o barulho, que o mundo já está a julgar");
  const p = des.pele;
  if (p && p.dano) partes.push(`${p.dano} de vida`);
  if (p && p.condicao) partes.push(`a condição ${p.condicao}`);
  if (p && p.queda) partes.push("a queda");
  return partes.length ? partes.join(", ") : "o que está escrito acima";
}

export function falaDoCusto(des) {
  if (!des) return "";
  if (des.meiaVerdade) return `⚖ Faltaram ${des.faltou} — e fica meio caminho: ${des.diz}.`;
  /* 19/11 (o-mestre-vivo.md §19): fala de mesa, não o mecanismo. «Passou por
     1 — e por um fio o mundo cobra» e «por tão pouco o mundo negocia» eram o
     sistema explicando a margem (a sessão mv-3 listou a primeira como texto de
     regra na tela). Fica o que aconteceu: por um fio, e o preço. */
  if (des.porPouco && des.faixa === "mas") return `⚖ Por um fio: ${des.diz}.`;
  return des.porPouco
    ? `⚖ Faltaram ${des.faltou}, e ainda assim: ${des.diz}.`
    : `↯ ${des.diz.charAt(0).toUpperCase()}${des.diz.slice(1)}.`;
}

export function envelopeDoCusto(des, rotulo) {
  if (!des) return "";
  /* EM4: a meia-verdade não cobrou preço — quem a diz ao Narrador é o
     envelope do teste (testes.js, `meio` com a faixa), numa voz só */
  if (des.meiaVerdade) return "";
  if (des.porPouco) {
    const como = des.faixa === "mas"
      ? `Eu passei no teste de ${rotulo || "perícia"} por um fio (${des.margem > 0 ? `sobrou ${des.margem}` : "bati a dificuldade exata"}), e por tão pouco o sistema decidiu que EU CONSIGO — mas pago.`
      : `Eu falhei por ${des.faltou} no teste de ${rotulo || "perícia"}, e por tão pouco o sistema decidiu que EU CONSIGO — pagando.`;
    return `[CUSTO — DECIDIDO PELO SISTEMA] ${como} O que aconteceu: ${des.diz}. O sistema já cobrou o preço (${oQueFoiCobrado(des)}).
REGRA DESTE ENVELOPE (obrigatória): narre o sucesso E o preço, os dois, na mesma cena — o preço não é enfeite, é o que eu paguei para ter isto. NÃO transforme em sucesso limpo e NÃO transforme em fracasso. E não invente um custo maior que este: o que custou está escrito aqui.`;
  }
  /* 19/11 (§19): «já cobrou o tempo» só quando houve tempo a cobrar (a furtividade não gasta minuto: o preço é ser visto) */
  return `[CUSTO — DECIDIDO PELO SISTEMA] Eu falhei no teste de ${rotulo || "perícia"}, e falhar aqui não é só não conseguir: ${des.diz}.${des.minutosExtra ? " O sistema já cobrou o tempo." : ""}
REGRA DESTE ENVELOPE (obrigatória): mostre a falha COM esta consequência, em uma ou duas frases — não como um "nada acontece". NÃO me dê o resultado por generosidade, NÃO ofereça meia-vitória e NÃO invente uma consequência pior que esta.`;
}

/* ---------------- NÃO HAVIA O QUE TESTAR (v9.64) ----------------
   O oráculo respondeu que não há o que ouvir, ou rastro nenhum. Não é
   falha do herói e não é castigo: é o mundo respondendo antes do dado.

   Este envelope existe separado do de busca vazia porque a diferença
   importa na narração. Lá o herói ROLOU e o sucesso comprou a certeza
   ("procurei bem, não há nada"). Aqui não houve dado nenhum — ele
   encostou o ouvido e o silêncio respondeu na hora. */
export function envelopeSemOportunidade(v, oQueEuDisse = "") {
  const disse = oQueEuDisse ? ` Eu disse: "${String(oQueEuDisse).trim()}".` : "";
  const nada = (v && v.oportunidade && v.oportunidade.nada) || "Não há aqui aquilo que se procurava.";
  return `[SEM TESTE — O MUNDO RESPONDEU ANTES DO DADO]${disse} O sistema perguntou ao mundo se havia o que ${v && v.rotulo ? v.rotulo : "encontrar"} aqui, e a resposta foi NÃO. ${nada} Não houve rolagem porque não havia obstáculo — não se rola contra o que não existe.
REGRA DESTE ENVELOPE (obrigatória): narre em UMA ou DUAS frases o gesto acontecendo e encontrando o vazio, e devolva a palavra para mim. NÃO invente meia-pista, NÃO diga que "algo ainda escapa", NÃO plante um som distante nem uma marca no chão para salvar a cena. O vazio é a resposta verdadeira e ele é uma informação que eu ganhei.`;
}

/* ---------------- PROCUREI BEM, E NÃO HÁ NADA ----------------
   O caso que o envelope de teste comum erra feio. Ele manda "revele UMA
   coisa concreta" no sucesso — e num quarto vazio isso é uma ordem para
   inventar. Passar num teste de busca onde não há nada NÃO é achar: é
   saber que não há. É uma informação legítima, é o que o dado comprou, e
   é ela que fecha o lugar para sempre. */
export function envelopeDeBuscaVazia(rotulo) {
  return `[BUSCA CONCLUÍDA — RESOLVIDO PELO SISTEMA] Passei no teste de ${rotulo || "busca"}: revistei este lugar com competência, do chão ao teto. E o resultado do sucesso é este: AQUI NÃO HÁ NADA ESCONDIDO. Não é falha minha, é a verdade do lugar — o sistema conhece o que existe em cada canto deste mundo e não há nada aqui.
REGRA DESTE ENVELOPE (obrigatória): NÃO invente um achado, NÃO plante uma pista, NÃO sugira que "algo ainda escapa". Narre em duas frases a busca bem-feita e a certeza tranquila de que não há o que achar, e devolva a palavra para mim. Este lugar está encerrado para busca: se eu procurar de novo, diga que já revirei tudo.`;
}

/* ---------------- O BARULHO ----------------
   A força abre e acorda. Sem isto, arrombar seria estritamente melhor que
   a gazua — e a escolha entre as vias, que é o coração da coisa, não
   existiria. */
export function envelopeDoBarulho(rotulo, passou) {
  return `[BARULHO — REGISTRADO PELO SISTEMA] O jeito que usei para ${rotulo} FAZ RUÍDO, e ${passou ? "o que cedeu cedeu com estrondo" : "a pancada ecoou sem resultado"}. Se houver alguém por perto — dono, guarda, morador, o que dorme no andar de baixo, o que caça neste corredor —, ELE OUVIU. Isto é seu para narrar e tem consequência real: alguém acorda, alguém vem ver, alguém passa a saber. NÃO ignore o ruído e NÃO o transforme em nada; se de fato não houver ninguém ao alcance do ouvido, diga isso em uma frase, e o silêncio vira parte da cena.`;
}

/* A linha do prompt que explica a arquitetura ao Mestre. Enxuta porque sobe
   em TODO turno — este bloco não tem porta, já que o jogador pode declarar
   uma ação em qualquer cena. Cada frase aqui custa em toda a campanha. */
export const DESAFIOS_PROMPT = `TESTES — QUEM DECIDE É O SISTEMA (v9.64):
- TRÊS rolagens existem, e só três: TESTE DE PERÍCIA (o herói tenta algo), SALVAGUARDA (algo acontece CONTRA ele) e JOGADA DE ATAQUE (na luta, pelo tabuleiro).
- O jogador NÃO pede testes: ele declara uma AÇÃO ("presto atenção na taverna", "forço a porta"), e quem decide se aquilo pede dado é o SISTEMA. Se ele pedir rolagem, o sistema recusa e devolve a vez — não entregue por narração o que o dado daria.
- ANTES DO DADO, O MUNDO DIZ SE HÁ: o sistema pergunta primeiro se existe o que ouvir, seguir ou achar. Resposta não, teste nenhum — e o vazio é verdade, nunca convite a meia-pista.
- VOCÊ NUNCA ROLA E NUNCA PEDE ROLAGEM. Se havia teste, o envelope já chegou com o resultado; se não chegou envelope, não era teste — narre e siga.
- DUAS CONDIÇÕES para haver dado, e as duas precisam valer: chance real de falhar E custo real por falhar. Sem elas o sistema resolve sem rolar, e competência se narra como competência, nunca como sorte.
- MESMO OBSTÁCULO, MESMA ABORDAGEM, UMA VEZ SÓ. Insistir igual não rola de novo; reabre com outra abordagem, ajuda, ferramenta nova ou muito mais tempo, e o sistema avisa.
- LUGAR VASCULHADO FICA VASCULHADO: não invente achado novo para preencher a cena.
- O QUE ESTÁ TRANCADO abre de quatro jeitos — a chave, ferramentas de ladrão, uma magia que abra, ou força bruta —, cada um com dificuldade e barulho próprios, e o sistema já escolheu qual foi. Força faz BARULHO, e quem ouviu já chega decidido no envelope.`;
