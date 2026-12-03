/* ============================================================
   SOCIAL (v9.65) — a dificuldade sai da PESSOA e do PEDIDO

   Até aqui, convencer, intimidar e enganar rolavam contra um 14
   fixo. O mesmo 14 para arrancar uma fofoca de um bêbado e para
   convencer o capitão da guarda a abrir o portão da cidade. É
   exatamente o defeito que já foi consertado duas vezes neste
   projeto, com outras roupas:

     - a busca rolava contra um número que descrevia o herói, e não
       o quarto (v9.59);
     - a tranca rolava contra um número que não sabia se a porta era
       de taverna ou de cadeia (v9.59).

   O terceiro caso é este, e é o mais usado dos três fora da luta.

   E havia o outro lado, pior que a dificuldade: no SUCESSO, o
   quanto a pessoa cedia era inteiramente da IA. Ela concede o que a
   cena dela pede — o guarda que abre o portão porque a história
   quer o herói do outro lado, o mercador que dá o item de graça
   porque a conversa ficou bonita. Um sistema em que o dado decide
   SE e a IA decide QUANTO não é um sistema: é uma formalidade antes
   da improvisação.

   ------------------------------------------------------------
   A PEÇA CENTRAL É A ESCADA DO PEDIDO.

   Numa mesa, ninguém rola "Persuasão" no vazio: rola-se para
   arrancar UMA coisa de UMA pessoa, e todo mestre sabe, sem tabela
   nenhuma, que pedir uma informação é mais fácil que pedir um
   favor, que é mais fácil que pedir para quebrar uma regra, que é
   mais fácil que pedir para trair quem lhe paga. E que há coisas
   que conversa nenhuma compra.

   Essa escada é o que esta tabela escreve. Cada degrau diz três
   coisas, e a terceira é a que tira a decisão da IA:

     dc     — o quanto custa arrancar aquilo;
     cede   — o que o sucesso compra EXATAMENTE;
     nunca  — o que ele não compra, por mais alto que role o dado.

   O DEGRAU PADRÃO É `favor`, dc 14 — o número de antes. Quando o
   sistema não consegue ler o tamanho do pedido, o jogo se comporta
   como se comportava; a mudança só morde onde há informação. É a
   forma honesta de trocar uma régua por outra sem que ninguém
   descubra jogando que a conta virou outra.
   ============================================================ */

import { relacaoNPC } from "./npcs.js";
import { aQuantiaDita } from "./motor/o-pagamento-da-frase.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* ============================================================
   A ESCADA DO PEDIDO
   ============================================================ */
export const TAMANHOS_DO_PEDIDO = [
  {
    id: "cortesia", dc: 8, rotulo: "uma cortesia",
    rx: /\b(onde fica|como chego|que horas|quanto custa|qual o pre[cç]o|me indica|me aponta|o caminho para|quem é o dono|como se chama)\b/,
    cede: "a cortesia que qualquer pessoa faria: uma direção, um nome, um preço de tabela",
    nunca: "nada que a pessoa precise pensar duas vezes antes de dar",
  },
  {
    id: "conversa", dc: 11, rotulo: "uma informação que ela não guarda",
    rx: /\b(o que se (diz|comenta|fala)|que not[ií]cias|ouviu falar|soube de|algum boato|algum rumor|o que aconteceu|quem esteve|quem passou|me conta (sobre|o que)|fofoca|novidades)\b/,
    cede: "o que essa pessoa sabe e não tem motivo para esconder: boato, quem passou por aqui, o que se comenta na rua",
    nunca: "aquilo que ela ganharia calando ou perderia falando",
  },
  {
    /* ---------------- A SIMPATIA (v9.69) ----------------
       O degrau que faltava, e o mais usado de todos numa mesa de verdade:
       não se está pedindo COISA nenhuma. Está-se pedindo que a pessoa
       queira ficar. É o que acontece quando o herói se aproxima de alguém
       que acabou de passar e diz alguma coisa.

       Ele custa mais que arrancar uma fofoca porque fofoca é sobre o
       mundo e isto é sobre VOCÊ: quem conta um boato não arrisca nada,
       quem decide se gosta de um estranho arrisca a próxima meia hora. */
    id: "simpatia", dc: 12, rotulo: "a boa vontade de quem não te deve nada",
    /* sem `\b` no fim: `elogi\b` não casa "elogio", e o degrau caía no
       padrão sem ninguém notar — o número saía 16 em vez de 14 e parecia
       só uma conversa difícil */
    rx: /\b(cantada|elogi|flert|charme|gracejo|galanteio|quebr(o|ar) o gelo|puxo conversa|puxar conversa|dou em cima|chego junto|me fa[cç]o de|sorrio para|pisco para|impression|caiu do c[eé]u|um anjo)/,
    cede: "a atenção dela e o benefício da dúvida: a conversa continua, e ela quer ouvir a próxima frase",
    nunca: "afeto, confiança ou favor — isso não se ganha numa frase, se constrói em muitas",
  },
  {
    id: "favor", dc: 14, rotulo: "um favor que lhe custa pouco",
    rx: /\b(me d(ê|e|ar) um desconto|abaix(a|ar) o pre[cç]o|pechinch|barganh|me esper(a|ar)|guard(a|ar) (isto|isso|para mim)|lev(a|ar) (este|esse|um) recado|me empresta|me emprestar|me arrum|me apresent|fal(a|ar) bem de mim|me indic)\b/,
    cede: "um favor de quem não arrisca nada com ele: um desconto razoável, esperar, guardar algo, levar um recado, apresentar você a alguém",
    nunca: "qualquer coisa que ponha o emprego, o nome ou a pele dela em jogo",
  },
  {
    id: "risco", dc: 18, rotulo: "quebrar uma regra pequena",
    rx: /\b(vir(a|ar) (as costas|o rosto)|fing(e|ir) que n[aã]o (viu|vi|me viu)|me empresta(r)? a chave|abr(a|e|ir) (o|a) (port[aã]o|porta|cofre|arquivo|cela|jaula)|me deix(a|ar) (entrar|passar)|deix(a|ar) me (ver|olhar)|ment(e|ir) por mim|diz(er)? que eu estava|me escond(a|e|er)|n[aã]o cont(a|ar) a ningu[eé]m|deix(a|ar) passar|me d(ê|e|ar) a chave)\b/,
    cede: "que essa pessoa quebre uma regra pequena por você — e ela vai querer que isso não apareça",
    nunca: "que ela assuma a culpa depois, nem que repita o favor de graça",
  },
  {
    id: "traicao", dc: 22, rotulo: "trair quem lhe paga",
    rx: /\b(entreg(a|ar|ue) (o|a|seu|sua) (patr[aã]o|chefe|capit[aã]o|senhor|senhora|mestre|ordem|guilda|gente)|abandon(a|ar) o posto|desert(a|ar)|tra(i|ir|ia) (o|a|seu|sua)|se volt(a|ar) contra|testemunh(a|ar) contra|denunci(a|ar) (o|a|seu|sua)|mud(a|ar) de lado|roub(a|ar) para mim|entreg(a|ar|ue)-?(o|a|me))\b/,
    cede: "a traição pedida, e nada além dela — com medo, com preço e com data marcada para ela sumir da cidade",
    nunca: "lealdade nova: quem trai por você trai você, e o sistema conta com isso",
  },
];

/* O que conversa nenhuma compra. Não é um degrau mais caro: é a
   linha onde o teste deixa de existir, e o sistema DIZ o que
   mudaria — porque negar sem explicar é o mesmo que o Mestre
   improvisar um "não" e o jogador não ter o que fazer com ele. */
export const FORA_DA_CONVERSA = [
  {
    id: "vida", rx: /\b(se mat(a|e|ar)|tir(a|ar) a pr[oó]pria vida|morr(e|er) por mim|se sacrific|pul(a|ar) do|se entreg(a|ar) para morrer)\b/,
    porque: "ninguém entrega a própria vida porque a conversa foi boa",
    comoSeria: ["um vínculo construído ao longo de muitos dias", "uma dívida de vida", "uma fé que já era dela antes de você"],
  },
  {
    id: "familia", rx: /\b(entreg(a|ar|ue)\s+(o|a|os|as|seu|sua|meu|minha)?\s*(pr[oó]pri[ao]\s+)?(filh|m[aã]e|pai|irm[aã]|marido|esposa|mulher|fam[ií]lia)|mat(a|ar) (o|a) pr[oó]pri)/,
    porque: "não se convence alguém a entregar a própria família numa conversa",
    comoSeria: ["chantagem com algo maior que a família", "provar que já estão perdidos", "muito tempo e muito dano à pessoa"],
  },
  {
    id: "fe", rx: /\b(renega (a|sua) f[eé]|abandona (o|seu) deus|blasfem|cospe no altar|profana o pr[oó]prio)\b/,
    porque: "a fé de alguém não cai por argumento de estranho",
    comoSeria: ["um milagre contra ela", "anos de convivência", "provar a mentira do próprio templo"],
  },
];

export function tamanhoPorId(id) { return TAMANHOS_DO_PEDIDO.find((t) => t.id === id) || null; }
export function tamanhoPadrao() { return tamanhoPorId("favor"); }

/* Lê o TAMANHO do que está sendo pedido. Vai do mais caro para o mais
   barato: quem escreve "me deixa entrar e me diz o que se comenta" está
   pedindo as duas coisas, e o preço é o da mais cara. */
export function tamanhoDoPedido(texto) {
  const t = norm(texto);
  for (let i = TAMANHOS_DO_PEDIDO.length - 1; i >= 0; i--) {
    if (TAMANHOS_DO_PEDIDO[i].rx.test(t)) return TAMANHOS_DO_PEDIDO[i];
  }
  return tamanhoPadrao();
}

export function foraDaConversa(texto) {
  const t = norm(texto);
  return FORA_DA_CONVERSA.find((f) => f.rx.test(t)) || null;
}

/* ============================================================
   O TEMPERO DA PESSOA

   Dois eixos, e são diferentes: a RELAÇÃO é o que essa pessoa
   sente por você, e o PAPEL é o que ela tem a perder. Um amigo
   ferreiro empresta a forja; um amigo carcereiro ainda assim não
   abre a cela, porque o que segura a mão dele não é antipatia.
   ============================================================ */
export const PESO_DA_RELACAO = {
  conjuge: -6, romance: -5, familia: -5, aliado: -4, amigo: -4, companheiro: -4,
  neutro: 0, desconhecido: 2,
  rival: 4, inimigo: 8,
};

export const PESO_DO_PAPEL = [
  { rx: /guarda|soldad|capit[aã]|sentinela|milic|carcereir|xerife|patrulh/, delta: 3, diz: "gente de farda responde a outro dono" },
  { rx: /sacerdot|clerig|ac[oó]lito|monge|inquisid|orac|prior/, delta: 3, diz: "quem serve a um deus não negocia por você" },
  { rx: /nobre|bar[aã]o|conde|duque|senhor de|dama|principe|princesa|regente/, delta: 3, diz: "para a nobreza você é ninguém até provar o contrário" },
  { rx: /mercador|comerciant|vendedor|negociant|agiot|cambist|estalajadeir|taverneir/, delta: -1, diz: "quem vive de negociar está sempre meio aberto a negociar" },
  { rx: /ladr[aã]o|contraband|pirata|assassin|bandid|salteador|gatuno/, delta: -1, diz: "quem vive fora da lei não tem regra que o segure" },
  { rx: /mendig|servo|criad|camp[oô]nes|pescador|estribeir|moleque|aprendiz/, delta: -2, diz: "quem tem pouco tem pouco a perder ao ajudar" },
];

export function pesoDoPapel(papel) {
  const p = norm(papel);
  return PESO_DO_PAPEL.find((x) => x.rx.test(p)) || null;
}

/* ============================================================
   QUEM A FRASE DESCREVE (12/10, a prova viva da E4)

   "Tento convencer o guarda do portão a me deixar passar." rolou
   "🎯 convencer Lysa": Lysa era a única pessoa registada na cena, e quem
   resolve o alvo no App devolve a única quando a frase não diz nome. Mas a
   frase dizia QUEM — pelo ofício. O guarda do portão é um anónimo do
   mundo; Lysa é uma mercadora que estava ali. O teste, a conta e o
   envelope iam todos para a pessoa errada.

   A tabela reconhece o OFÍCIO dito com artigo ("o guarda", "da
   taverneira", "com o ferreiro"). Palavra que não é ofício — "o homem",
   "a elfa", "o velho" — não descreve ninguém o bastante para vetar: aí a
   única pessoa da cena continua a ser o alvo. Cada `rx` testa UMA palavra
   inteira, a da frase e cada uma do papel da pessoa.
   ============================================================ */
export const OFICIOS_DO_ALVO = [
  { id: "guarda", rx: /^(guardas?|sentinel\w*|soldad\w*|vigias?|patrulh\w*|milicia\w*|carcereir\w*|porteir\w*|xerife\w*|capitao|capita|capitaes|sargent\w*|alabardeir\w*)$/ },
  { id: "taverneiro", rx: /^(taverneir\w*|estalajadeir\w*|bodegueir\w*|hospedeir\w*)$/ },
  { id: "mercador", rx: /^(mercador\w*|comerciant\w*|vendedor\w*|vendedeir\w*|negociant\w*|lojist\w*|feirant\w*|mascates?|merceeir\w*|quitandeir\w*)$/ },
  { id: "ferreiro", rx: /^(ferreir\w*|armeir\w*)$/ },
  { id: "sacerdote", rx: /^(sacerdot\w*|padres?|clerig\w*|monges?|monja\w*|frei|freiras?|acolit\w*|prior\w*|abades?|abadessa\w*|bispos?|pregador\w*)$/ },
  { id: "nobre", rx: /^(nobres?|barao|baronesa\w*|condes?|condessa\w*|duques?|duquesa\w*|lordes?|principes?|princesa\w*|rei|reis|rainha\w*|regente\w*)$/ },
  { id: "barqueiro", rx: /^(barqueir\w*|marinheir\w*|marujo\w*|pescador\w*|balseir\w*)$/ },
  { id: "cocheiro", rx: /^(cocheir\w*|carroceir\w*|estribeir\w*|cavalari\w*)$/ },
  { id: "curandeiro", rx: /^(curandeir\w*|medic[oa]s?|boticari\w*|herbalist\w*|parteir\w*)$/ },
  { id: "sabio", rx: /^(magos?|magas?|feiticeir\w*|bruxa\w*|bruxos?|alquimist\w*|escribas?|escrivao|escrivaes|bibliotecari\w*)$/ },
  { id: "mendigo", rx: /^(mendig\w*|pedintes?)$/ },
  { id: "criado", rx: /^(criad[oa]s?|servos?|servas?|servica\w*|camareir\w*|cozinheir\w*)$/ },
  { id: "campones", rx: /^(campones\w*|fazendeir\w*|lavrador\w*|pastor\w*|lenhador\w*)$/ },
  { id: "bardo", rx: /^(bardos?|bardas?|menestre\w*|trovador\w*|saltimbanc\w*)$/ },
  { id: "fora_da_lei", rx: /^(ladra|ladrao|ladroes|bandid\w*|salteador\w*|contrabandist\w*|piratas?|capangas?|mercenari\w*|assassin[oa]s?)$/ },
  { id: "autoridade", rx: /^(prefeit\w*|burgomestre\w*|alcaide\w*|magistrad\w*|juiz|juiza|juizes|cobrador\w*|coletor\w*|fiscal|fiscais|meirinho\w*|conselheir\w*)$/ },
];

const oficioDaPalavra = (w) => OFICIOS_DO_ALVO.find((o) => o.rx.test(w)) || null;
/* o artigo (ou a contração que o traz) diante do ofício, e um complemento
   curto ("do portão", "da ponte") que entra na descrição */
const ART_E_OFICIO = /(?:^|[^a-z])(o|a|os|as|do|da|dos|das|ao|aos|no|na|nos|nas|pelo|pela|pelos|pelas)\s+([a-z]+)((?:\s+(?:de|do|da|dos|das)\s+[a-z]+)?)/g;
const artigoDe = (w) => (w.endsWith("as") ? "as" : w.endsWith("os") ? "os" : w.endsWith("a") ? "a" : "o");

/* O ofício que a frase descreve com artigo — { oficio, descricao } ou null.
   A descrição sai com os acentos da frase ("o guarda do portão"). */
export function alvoDescrito(texto) {
  if (typeof texto !== "string" || !texto.trim()) return null;
  const t = norm(texto);
  /* o `norm` só tira acento: uma frase em NFC tem o mesmo comprimento e os
     índices batem; se não baterem, a descrição sai sem acento */
  const original = texto.normalize("NFC");
  const fonte = original.length === t.length ? original : t;
  for (const m of t.matchAll(ART_E_OFICIO)) {
    const of = oficioDaPalavra(m[2]);
    if (!of) continue;
    const ini = m.index + m[0].indexOf(m[1]) + m[1].length;
    const fim = m.index + m[0].length;
    const resto = fonte.slice(ini, fim).trim().toLowerCase();
    return { oficio: of.id, descricao: `${artigoDe(m[1])} ${resto}` };
  }
  return null;
}

/* A pessoa veste o ofício? Lê cada palavra do papel (e do título). */
function vesteOficio(pessoa, oficio) {
  const of = OFICIOS_DO_ALVO.find((o) => o.id === oficio);
  if (!of || !pessoa || typeof pessoa !== "object") return false;
  return norm(`${pessoa.papel || ""} ${pessoa.titulo || ""}`).split(/[^a-z]+/).some((w) => w && of.rx.test(w));
}

/* Entre os candidatos (as pessoas da cena), o ÚNICO que veste o ofício que
   a frase descreve; dois guardas, ou nenhum, é null — não se adivinha. */
export function quemADescricaoAponta(texto, candidatos) {
  const al = alvoDescrito(texto);
  if (!al || !Array.isArray(candidatos)) return null;
  const vestem = candidatos.filter((p) => vesteOficio(p, al.oficio));
  return vestem.length === 1 ? vestem[0] : null;
}

/* ============================================================
   QUEM VIVE DE CONTAR

   A tabela de cima diz o que a pessoa tem A PERDER. Esta diz outra
   coisa, que nenhuma linha de lá sabia dizer: que informação é o que
   essa pessoa VENDE. O guarda que conta um boato fez um favor; o
   informante que conta um boato fez o trabalho dele, e é a diferença
   entre uma conversa e uma relação que se repete.

   ELA NÃO ENTRA EM `PESO_DO_PAPEL`, de propósito. Uma linha a mais lá
   mudaria a dificuldade de toda conversa de toda campanha em curso —
   rebalancear a escada é outra conversa, e não esta. Aqui só se
   RECONHECE o papel; nada muda de preço.
   ============================================================ */
export const PAPEIS_DE_INFORMANTE = [
  /* quem tem a coisa no nome do ofício */
  { id: "informante", rx: /informante|informador|dedo-?duro|alcaguete|delator/ },
  /* quem é pago para estar onde não devia */
  { id: "espiao", rx: /espia|espion/ },
  /* o olho e o ouvido de alguém — e o alguém paga */
  { id: "olheiro", rx: /olheir|ouvidos? d|observador/ },
  /* quem vai na frente e volta com a palavra. O batedor DE CARTEIRAS
     e o DE MANIFESTOS são outra gente inteiramente — um furta, o outro
     confere papel —, e os dois moram no mundo deste jogo (nos moldes de
     cidade e de concourse), então a linha precisa recuar deles. */
  { id: "batedor", rx: /batedor(?!\s+de\s+(carteira|manifesto))/ },
  /* quem não sabe nada, mas conhece quem sabe */
  { id: "contato", rx: /contato|fixer|atravessador|intermediari/ },
];

export function ehInformante(papel) {
  const p = norm(papel);
  return !!p && PAPEIS_DE_INFORMANTE.some((x) => x.rx.test(p));
}

/* OS DEGRAUS QUE SÃO CONSULTA. Só os dois primeiros da escada: pedir
   uma direção e pedir o que se comenta é pedir INFORMAÇÃO, que é o que
   um informante entrega. Do favor para cima já se está pedindo que a
   pessoa FAÇA alguma coisa — e quem pede um favor ao informante não o
   está usando como informante, está usando como gente. */
export const PEDIDOS_QUE_SAO_CONSULTA = ["cortesia", "conversa"];

/* Esta conversa contou como ter ido buscar informação com quem vive de
   vendê-la? Três portas, e as três têm de abrir:

     o teste PASSOU     — perguntar e levar não é a mesma coisa;
     o pedido era de INFORMAÇÃO — pelo id do degrau que a conta já traz;
     e a pessoa VIVE DISSO.

   A função só julga; ela não escreve em lugar nenhum. Quem guarda o
   número é o registro, em `npcs.js`, e quem chama os dois no mesmo
   instante é o App — é ele que tem a conta, a ficha e o resultado do
   dado na mão quando o teste social se resolve. */
export function consultouInformante(dados) {
  /* `= {}` no destructuring não cobre `null` explícito, e um `null` aqui
     é o caso normal: o App chama isto com o que tiver. */
  const { conta = null, pessoa = null, passou = false } = dados || {};
  if (!passou || !conta || !pessoa) return false;
  if (!PEDIDOS_QUE_SAO_CONSULTA.includes(conta.tamanho)) return false;
  return ehInformante(pessoa.papel);
}

/* ============================================================
   AS ALAVANCAS

   O que o herói pode pôr na mesa, e que o CÓDIGO consegue
   conferir. É a diferença entre uma alavanca e uma bravata: dizer
   "ofereço ouro" sem ouro na bolsa não desconta nada, e prometer
   ouro que não se tem é um problema para depois.

   O `segredo` é a mais bonita das quatro. O registro de pessoas
   guarda um campo `segredo` desde sempre — "o que ele esconde" — e
   até aqui ele era só memória de enredo para o Mestre ler. Agora
   ele tem consequência mecânica: saber o que alguém esconde, e
   dizer que sabe, vale mais que qualquer discurso.
   ============================================================ */
export const ALAVANCAS = [
  {
    id: "moeda", delta: -3, rotulo: "ouro na mesa",
    /* O VERBO SOZINHO NÃO É OFERTA. A versão anterior aceitava o `dou`
       solto, e "dou uma cantada nela" passou a valer como suborno: a
       dificuldade caía três pontos porque o herói tinha moedas na bolsa.
       Só apareceu quando o degrau da simpatia trouxe frases com "dou".
       Agora o dinheiro precisa estar dito. */
    rx: /\b(suborn|gorjeta|(ofere[cç]o|pago|dou|deixo|ponho|pus|entrego)\s+(\w+\s+){0,3}(moedas?|pratas?|ouro|dinheiro|pe[cç]as?)|em troca de\s+(\w+\s+){0,2}(moedas?|ouro|prata|dinheiro))/,
    /* preço por degrau: um favor barato compra-se com trocado; uma
       traição, não. O número existe para o sistema poder COBRAR. */
    preco: { cortesia: 2, conversa: 10, favor: 30, risco: 120, traicao: 500 },
    confere: ({ pers, preco }) => (Number((pers || {}).moedas) || 0) >= preco,
    semIsso: "você não tem essa quantia na bolsa",
    /* 21/11 (a oitava sessão, T49): «tento subornar Freya com algum dinheiro» mostrou
       «Você não tem essa quantia na bolsa» com ◉ 20 na ficha — a quantia era a do
       degrau (que a frase não disse). A linha diz agora o número dos dois lados. */
    semIssoConta: "isso pede ◉ {P}, e a bolsa tem ◉ {B}",
    /* A QUANTIA DITA MANDA (21/11). «dou uma moeda ao vendedor de amêijoas e
       peço uma amêijoa» virou suborno de ◉ 30 (o degrau «favor»): o cartão
       cobrou ◉ 1 e o sim da conversa cobrou mais 30 (sessão mestre-vivo-5,
       T42: 34 → 3). Quando a frase diz quanto (aQuantiaDita, a mesma régua da
       proposta), o preço é o dito; e o dito abaixo do degrau não compra a
       alavanca: é pagar uma coisa, não comprar um favor. */
    dita: true,
    poucoParaIsso: "o que você pôs na mesa não paga o que está pedindo",
  },
  {
    id: "segredo", delta: -6, rotulo: "o que ela esconde",
    rx: /\b(eu sei (o que|que|sobre)|sei do seu|sei o que voc[eê]|seu segredo|conta comigo ou|todo mundo vai saber|posso contar a|se eu falar)\b/,
    /* 03/12 (Pacote M, a 23.ª, T17): o que a quest já contou ao herói sobre ela também é o que ela esconde
       («eu sei que é você quem paga o vinho» logo depois de a carta o dar) — `sabidoPelaQuest` (comOQueAQuestConta) */
    confere: ({ pessoa }) => !!(pessoa && (pessoa.segredo || pessoa.sabidoPelaQuest)),
    semIsso: "você não sabe nada que essa pessoa esconda",
    /* chantagem funciona e cobra: quem é chantageado passa a odiar */
    piora: 2,
  },
  {
    id: "divida", delta: -4, rotulo: "a dívida que ela tem com você",
    rx: /\b(voc[eê] me deve|eu te (ajudei|salvei|tirei)|depois do que fiz|lembra (do|de) que|por conta daquilo|estamos quites|me deve essa)\b/,
    confere: ({ pessoa }) => !!(pessoa && /d[ií]vida|devo|deve|salvou|salvei|ajudei|favor/.test(norm(pessoa.notas))),
    semIsso: "não há dívida nenhuma registrada entre vocês",
  },
  {
    id: "aco", delta: -2, rotulo: "o aço à vista",
    rx: /\b(m[aã]o na espada|encost(o|ando|ar) (a|o) (l[aâ]mina|faca|punhal|espada|a[cç]o)|sac(o|ando|ar) a (espada|arma)|apont(o|ando|ar) (a|o) (l[aâ]mina|arma|espada|besta|arco)|de arma em punho|ponta da l[aâ]mina|com a espada na m[aã]o)\b/,
    confere: ({ pers }) => {
      const eq = Object.values((pers || {}).equipado || {});
      return eq.some((it) => /espada|machado|lan[cç]a|adaga|punhal|maça|martelo|arco|besta|cajado|lamina|sabre|foice|alabarda/.test(norm(typeof it === "string" ? it : (it && it.nome) || "")));
    },
    semIsso: "você não tem uma arma à mão para tornar isso crível",
    /* a ameaça funciona e cobra o mesmo: ninguém perdoa a lâmina */
    piora: 2,
    /* e só serve para quem está intimidando — ameaçar enquanto se
       tenta convencer é uma contradição, não um bônus */
    so: "intimidacao",
  },
];

export function alavancaPorId(id) { return ALAVANCAS.find((a) => a.id === id) || null; }

/* O QUE A QUEST CONTA DELA (03/12, Pacote M). A pessoa da frase (`pessoa`, a
   ficha) ganha `sabidoPelaQuest` quando o elenco de um passo de quest
   (a-quest-manda.js#oPassoDaQuest, `elenco`) a tem como sabida pelo herói, não
   escondida, e com o que a quest diz dela (o rótulo). Uma cópia; a ficha não
   muda. Sem passos, ou sem a pessoa, volta a mesma. */
export function comOQueAQuestConta(pessoa, passos) {
  try {
    if (!pessoa || typeof pessoa !== "object" || !pessoa.nome) return pessoa || null;
    const prim = (n) => norm(String(n || "").split(",")[0]).trim();
    const k = prim(pessoa.nome);
    for (const p of Array.isArray(passos) ? passos : []) {
      for (const g of (p && Array.isArray(p.elenco) ? p.elenco : [])) {
        if (g && g.sabido && !g.escondido && typeof g.rotulo === "string" && g.rotulo.trim() && prim(g.nome) === k) return { ...pessoa, sabidoPelaQuest: g.rotulo.trim() };
      }
    }
    return pessoa;
  } catch { return pessoa || null; }
}

/* MM15 (4): `pedido` é um degrau que a FRASE não diz e o contexto sabe —
   hoje só o segredo guardado da espinha (`pedidoDoSegredo`,
   segredo-guardado.js). Sem ele, o degrau é o da frase, como sempre. O ouro
   desse degrau custa o `moedas` dele, quando a tabela do ouro não o tem. */
const degrauDe = (texto, pedido) => (pedido && typeof pedido === "object" && Number.isFinite(pedido.dc) && pedido.id ? pedido : tamanhoDoPedido(texto));

/* As alavancas que estão MESMO na mesa: a frase invoca, a ficha confirma.
   Devolve também as invocadas e não confirmadas, porque o jogador merece
   ouvir por que o blefe dele não contou. */
export function alavancasNaMesa(texto, { pessoa = null, pers = null, pericia = "", pedido = null } = {}) {
  const t = norm(texto);
  const tamanho = degrauDe(texto, pedido);
  const valem = [], vazias = [];
  for (const a of ALAVANCAS) {
    if (!a.rx.test(t)) continue;
    if (a.so && a.so !== pericia) continue;
    const doDegrau = a.preco ? (a.preco[tamanho.id] || Number(tamanho.moedas) || 0) : 0;
    const dito = a.dita ? aQuantiaDita(texto) : 0;
    if (dito > 0 && dito < doDegrau) { vazias.push({ ...a, preco: dito, semIsso: a.poucoParaIsso || a.semIsso }); continue; }
    const preco = dito > 0 ? dito : doDegrau;
    let ok = true;
    try { ok = a.confere({ pessoa, pers, preco }); } catch { ok = false; }
    if (ok) valem.push({ ...a, preco });
    else vazias.push({ ...a, preco, ...(a.semIssoConta ? { semIsso: a.semIssoConta.replace("{P}", String(preco)).replace("{B}", String(Math.max(0, Number((pers || {}).moedas) || 0))) } : {}) });
  }
  return { valem, vazias };
}

/* ============================================================
   A CONTA

   Devolve dificuldade, de onde ela veio, o que o sucesso compra e
   o que ele não compra. Nada aqui é sorteado: tudo sai da ficha da
   pessoa, do registro e da bolsa do herói.
   ============================================================ */
export function dificuldadeSocial({ texto = "", pessoa = null, pers = null, pericia = "", fama = 0, pedido = null } = {}) {
  const tamanho = degrauDe(texto, pedido);
  const partes = [];
  let dc = tamanho.dc;
  partes.push(tamanho.rotulo);

  if (pessoa) {
    const rel = (pessoa.relacao || "desconhecido").toLowerCase();
    const pr = PESO_DA_RELACAO[rel];
    /* S6 (15/11): «(um favor que lhe custa pouco, desconhecido (+2))» — o
       modificador ia à tela entre parêntesis dentro de parêntesis. O porquê
       diz-se em palavras; o número já está na dificuldade, que é a conta */
    if (pr) { dc += pr; partes.push(relacaoNPC(rel).rotulo.toLowerCase()); }
    const pp = pesoDoPapel(pessoa.papel);
    if (pp) { dc += pp.delta; partes.push(pp.diz); }
  }

  /* o nome do herói só pesa quando já existe. Fama alta abre porta e fama
     nenhuma não fecha nada — por isso a escada é assimétrica. */
  const f = Math.max(0, Math.min(100, Number(fama) || 0));
  if (f >= 70) { dc -= 3; partes.push("seu nome chega antes de você"); }
  else if (f >= 40) { dc -= 1; partes.push("já ouviram falar de você"); }

  const { valem, vazias } = alavancasNaMesa(texto, { pessoa, pers, pericia, pedido });
  for (const a of valem) { dc += a.delta; partes.push(a.rotulo); }

  return {
    dc: Math.max(5, dc),
    deOnde: partes.join(", "),
    tamanho: tamanho.id,
    rotuloDoPedido: tamanho.rotulo,
    cede: tamanho.cede,
    nunca: tamanho.nunca,
    alavancas: valem.map((a) => ({ id: a.id, rotulo: a.rotulo, preco: a.preco, piora: a.piora || 0 })),
    blefes: vazias.map((a) => ({ id: a.id, rotulo: a.rotulo, porque: a.semIsso })),
    custoEmMoedas: valem.reduce((s, a) => s + (a.preco || 0), 0),
  };
}

/* O QUE A CONTA AINDA COBRA (21/11). O ouro da alavanca e o cartão «Pagar» da
   proposta leem a mesma quantia dita, e os dois tiravam-na da bolsa: «dou dez
   moedas ao guarda…» saía ◉ 10 no cartão e mais ◉ 10 no sim. `pagoNaProposta`
   ({ frase, total }) é o que o cartão já tirou NESTE turno; só conta quando é
   da mesma frase. Devolve o que falta tirar (nunca negativo). O total da conta
   não muda: o envelope «Já paguei N moedas» continua verdade. */
export function oQueAContaAindaCobra(conta, frase, pagoNaProposta) {
  const custo = Math.max(0, Number(conta && conta.custoEmMoedas) || 0);
  const p = pagoNaProposta && typeof pagoNaProposta === "object" ? pagoNaProposta : null;
  const f = String(frase == null ? "" : frase).trim();
  const ja = p && f && String(p.frase == null ? "" : p.frase).trim() === f ? Math.max(0, Number(p.total) || 0) : 0;
  return Math.max(0, custo - ja);
}

/* ============================================================
   A RELAÇÃO SE MEXE

   Nenhum sistema social é honesto se a conversa não deixa marca.
   Ameaçar funciona — e custa. Chantagear funciona — e custa mais.
   Isto é o que faz o jogador escolher entre resolver a cena e
   resolver a campanha, que é a escolha interessante.
   ============================================================ */
export const ESCADA_DA_RELACAO = ["conjuge", "romance", "familia", "aliado", "amigo", "companheiro", "neutro", "desconhecido", "rival", "inimigo"];

export function moverRelacao(relacao, degraus) {
  const r = (relacao || "desconhecido").toLowerCase();
  /* as quatro do começo são laços, não temperatura: um cônjuge irritado
     não vira "aliado", vira um cônjuge irritado. A escada só mexe do
     neutro para baixo, que é onde ela descreve mesmo uma disposição. */
  const i = ESCADA_DA_RELACAO.indexOf(r);
  if (i < 0) return r;
  if (i < ESCADA_DA_RELACAO.indexOf("neutro") && degraus > 0) return r;
  const j = Math.max(0, Math.min(ESCADA_DA_RELACAO.length - 1, i + degraus));
  return ESCADA_DA_RELACAO[j];
}

/* ============================================================
   O ENVELOPE

   O ponto inteiro do módulo. O Mestre recebe o que foi comprado e
   o que NÃO foi, com a mesma força das outras regras: sem margem
   para a generosidade que a cena pediria.
   ============================================================ */
export function envelopeSocial(conta, { passou, quem = "essa pessoa", oQueEuDisse = "", rotulo = "convencer" }) {
  const disse = oQueEuDisse ? ` Eu disse: "${String(oQueEuDisse).trim()}".` : "";
  if (!passou) {
    return `[SOCIAL — RESOLVIDO PELO SISTEMA]${disse} Tentei ${rotulo} ${quem} e NÃO consegui. O que eu pedia era ${conta.rotuloDoPedido}, e a resposta é não.
REGRA DESTE ENVELOPE (obrigatória): a recusa é firme e vale a cena inteira. NÃO me dê metade do que pedi, NÃO deixe a pessoa "quase" aceitar, NÃO invente um terceiro que faça o favor no lugar dela. Mostre a recusa na voz e na postura dela, com o motivo DELA — o que ela tem a perder —, e devolva a palavra para mim.`;
  }
  const pago = conta.custoEmMoedas > 0 ? ` Já paguei ${conta.custoEmMoedas} moedas por isto, e o sistema já as tirou da minha bolsa.` : "";
  const alav = conta.alavancas.length ? ` O que pesou: ${conta.alavancas.map((a) => a.rotulo).join(", ")}.` : "";
  return `[SOCIAL — RESOLVIDO PELO SISTEMA]${disse} Tentei ${rotulo} ${quem} e CONSEGUI.${pago}${alav}
O QUE O SUCESSO COMPROU, exatamente: ${conta.cede}.
O QUE ELE NÃO COMPROU: ${conta.nunca}.
REGRA DESTE ENVELOPE (obrigatória): entregue o que está na primeira linha, inteiro, sem fazer a pessoa hesitar de novo — o teste já foi. E não entregue NADA da segunda: um sucesso não escala para o favor seguinte, e a pessoa continua sendo quem era, com os interesses que tinha.`;
}

/* Quando o pedido está fora do que qualquer conversa alcança. */
export function envelopeForaDaConversa(f, quem = "essa pessoa") {
  return `[SEM TESTE — DECISÃO DO SISTEMA] Eu pedi a ${quem} algo que conversa nenhuma compra: ${f.porque}. Não houve rolagem porque não havia teste — isto não é uma dificuldade alta, é outra categoria de coisa.
REGRA DESTE ENVELOPE (obrigatória): narre a recusa como a pessoa recusaria — assombro, riso, ofensa, medo, o que couber nela —, e NÃO abra uma fresta. Você PODE deixar claro pela cena o que um dia mudaria isso (${f.comoSeria.join(", ")}), mas nada disso acontece agora e nada disso se resolve nesta conversa.`;
}

/* A linha do blefe, e SÓ ela. A conta em si já sai na linha do teste, com o
   nome de quem está na frente — repeti-la aqui era o sistema falando duas
   vezes a mesma coisa, que na tela lê como ruído.

   O que esta linha diz não está em lugar nenhum: que o jogador ofereceu uma
   alavanca que não tinha. Sem ela, prometer ouro sem ouro falhava em
   silêncio, e ele passava a partida achando que a oferta pesava. */
export function falaDosBlefes(conta) {
  if (!conta || !conta.blefes.length) return "";
  return `🗣 Não contou: ${conta.blefes.map((x) => `${x.rotulo} — ${x.porque}`).join("; ")}.`;
}
