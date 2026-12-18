/* ============================================================
   OS MODOS (v9.213) — a moldura das mesas

   O documento "As Duas Mesas" abre com a lei-mãe: um modo é uma LENTE
   sobre o motor que já existe — um preset de flags que diz o que liga,
   o que desliga, o que encurta. Nenhuma regra de jogo mora aqui; aqui
   mora só o catálogo do que cada mesa é.

   ---------------- OS TRÊS MODOS ----------------

     historia   Uma Vida — o jogo de sempre. Default absoluto: um save
                sem campo `modo` é historia, e o preset historia não
                muda UM BIT do jogo atual (a suíte inteira é a prova).
     rapida     Uma Noite — 20 a 30 minutos por contrato, dois pratos
                (o Capítulo e o Torneio). Nasce nas etapas M2–M6.
     duelo      O Duelo — jogador contra jogador nos trilhos da sala.
                Nasce nas etapas D2–D4.

   ---------------- SAVE É TERRITÓRIO ----------------

   Cada modo salva no seu espaço de localStorage. Uma partida rápida
   NUNCA encosta no save da campanha; apagar uma não risca a outra. O
   espaço da historia é EXATAMENTE a chave que sempre foi — trocar o
   nome dela apagaria meses de saga de todo jogador na primeira carga.
   O mesmo vale para a chave de backup da importação, que já existia
   com nome próprio antes dos modos.

   O modo viaja no save e NÃO muda depois de criado: `modoDoSave` lê,
   saneia e devolve — nunca há um "trocar de modo" em jogo.
   ============================================================ */

export const MODO_PADRAO = "historia";

export const MODOS = [
  {
    id: "historia",
    nome: "Uma Vida",
    diz: "Uma campanha inteira: um mundo que lembra, um herói que muda com ele.",
    espaco: "taverna_save_v1",
    /* legado: o backup da importação já se chamava assim antes dos modos */
    espacoAnterior: "taverna_save_anterior",
    botoes: {
      geracao: "plena",          // o mundo nasce inteiro
      ritmoDoEpisodio: "dia",    // marcos andam por dias (DIAS_ENTRE_MARCOS)
      tetoDeCenas: 0,            // sem orçamento: a vida não tem relógio
      pratos: [],                // a campanha não se divide em pratos
      dormentes: [],             // nada dorme
      fama: "plena",
      narrador: "pleno",
      conversao: false,          // não há para onde converter: já é a vida
    },
  },
  {
    id: "rapida",
    nome: "Uma Noite",
    diz: "20 a 30 minutos: um capítulo inteiro, ou o torneio até sobrar um.",
    espaco: "taverna_rapida_v1",
    espacoAnterior: "taverna_rapida_v1_anterior",
    botoes: {
      geracao: "minima",         // 1 região, 1 cidade + 2 lugares (M5)
      ritmoDoEpisodio: "cena",   // marcos andam por cenas resolvidas (M5)
      tetoDeCenas: 3,            // na cena-limite, o marco EMPURRA (lei ix)
      pratos: ["capitulo", "torneio"],
      /* o que dorme na Noite — e o que dorme fica OCULTO (lei iv):
         botão morto mente */
      dormentes: ["dominios", "guildas", "reino", "correio", "nemesisHeranca", "devocaoProfunda", "encalhe"],
      fama: "noite",             // o nome desta noite: morre com a partida
      narrador: "pleno",
      conversao: true,           // o pronto vitorioso pode nascer numa campanha
    },
  },
  {
    id: "duelo",
    nome: "Duelo",
    diz: "Dois jogadores, uma arena, melhor de três. O prêmio é a briga.",
    espaco: "taverna_duelo_v1",
    espacoAnterior: "taverna_duelo_v1_anterior",
    botoes: {
      geracao: "nenhuma",        // o duelo não tem mundo: tem arena
      ritmoDoEpisodio: "cena",
      tetoDeCenas: 0,
      pratos: [],
      dormentes: ["dominios", "guildas", "reino", "correio", "nemesisHeranca", "devocaoProfunda", "encalhe", "mapa", "mercado", "livro"],
      fama: "nenhuma",
      narrador: "seco",          // linhas dos bancos por padrão: zero IA
      conversao: false,          // o duelo não deixa cicatriz (lei vi)
    },
  },
];

/* ---------------- A PORTA DO BETA (MM0) ----------------
   Ordem da pessoa de 28/09: o beta tem um modo só. Uma Noite e o Duelo
   saem do MENU — sai a porta, não o código. Esta lista diz só o que o
   menu oferece; voltar um modo é pôr o id de volta aqui.
   Ela NÃO toca em MODOS, em garantirModo, em modoDoSave nem nos espaços
   de save: um save de rapida ou duelo continua válido, continua no seu
   espaço de localStorage, e nada o apaga. */
export const MODOS_DO_BETA = ["historia"];

/* As portas do menu que não são um modo de save (C3, 15/11): a sala a
   dois («Jogar em dois») nunca foi provada a dois e ficava incondicional
   no menu. Ela passa pela mesma porta que Uma Noite e o Duelo — fechada
   no beta, porque "sala" não está em MODOS_DO_BETA. Sai a porta, não o
   código: sala.js, api/sala e a tela da sala ficam onde estão, e voltar
   é pôr "sala" em MODOS_DO_BETA.
   CT2b (18/12): «conta» é a segunda porta sem modo — a entrada, a conta e o
   limite do dia (a-conta-na-rede.js#contaNaPorta). Nasce FECHADA pelo mesmo
   costume: não está em MODOS_DO_BETA. Abrir é pôr "conta" lá, no dia em que
   houver provedor de contas; até lá só a chave de ensaio, num host local,
   mostra as telas a quem desenvolve. */
const PORTAS_SEM_MODO = ["sala", "conta"];

/* o modo (ou a porta sem modo) é oferecido no menu? Tem de existir em
   MODOS ou em PORTAS_SEM_MODO e estar na porta do beta; lixo é false
   (nunca saneia para o padrão — aqui não se carrega nada, só se pergunta
   se a porta está aberta). */
export function modoNaPorta(id) {
  if (typeof id !== "string") return false;
  const existe = MODOS.some((m) => m.id === id) || PORTAS_SEM_MODO.includes(id);
  return existe && MODOS_DO_BETA.includes(id);
}

/* ---------------- A PORTA DA CONTA ----------------
   CT2b nasceu em a-conta-na-rede.js; CT2c (18/12) mudou-a para cá, ao lado
   da porta que ela segue, porque a chegada de quem chega pela primeira vez
   (main.jsx) precisa perguntar se a porta está aberta SEM carregar a conta:
   com a porta fechada, a primeira tela não importa nada a mais. A conta
   re-exporta os três nomes — uma verdade só, lida dos dois lados.
   «conta» está em PORTAS_SEM_MODO e fora de MODOS_DO_BETA: fechada. Abrir
   para todo mundo é pôr «conta» na porta do beta (e ter um provedor). Para
   ver as telas no desenvolvimento, a CHAVE DE ENSAIO:
   `localStorage[chave.armazem] === chave.valor`, e só num host local — num
   endereço público ela não abre nada. */
export const PORTA_DA_CONTA = Object.freeze({
  porta: "conta",
  chave: Object.freeze({ armazem: "taverna_conta_ensaio", valor: "1" }),
  hostsLocais: Object.freeze(["localhost", "127.0.0.1", "[::1]", "::1"]),
});

export function hostLocal(host) {
  const h = typeof host === "string" ? host.trim().toLowerCase() : "";
  return PORTA_DA_CONTA.hostsLocais.includes(h) || h.endsWith(".localhost");
}

/* { aberta, ensaio }: aberta para todos (a tabela), ou só para quem
   desenvolve (a chave de ensaio num host local). `lerChave()` lê o
   armazenamento; quem chama a passa (o módulo não conhece `window`). */
export function contaNaPorta(ambiente) {
  const a = ambiente && typeof ambiente === "object" && !Array.isArray(ambiente) ? ambiente : {};
  if (modoNaPorta(PORTA_DA_CONTA.porta)) return { aberta: true, ensaio: false };
  if (!hostLocal(a.host)) return { aberta: false, ensaio: false };
  let chave = "";
  try { chave = typeof a.lerChave === "function" ? a.lerChave(PORTA_DA_CONTA.chave.armazem) : ""; } catch (e) { chave = ""; }
  const ensaio = typeof chave === "string" && chave === PORTA_DA_CONTA.chave.valor;
  return { aberta: ensaio, ensaio };
}

export function modoPorId(id) {
  return MODOS.find((m) => m.id === id) || MODOS[0];
}

/* saneia qualquer coisa para um id de modo válido — lixo vira historia,
   porque todo save anterior aos modos É historia */
export function garantirModo(id) {
  return MODOS.some((m) => m.id === id) ? id : MODO_PADRAO;
}

/* o modo de um save: lê o campo, saneia, devolve. Imutável por desenho —
   quem carrega um save entra no modo dele, sempre. */
export function modoDoSave(sv) {
  return garantirModo(sv && typeof sv === "object" ? sv.modo : null);
}

/* ---------------- SAVE É TERRITÓRIO ---------------- */
export function espacoDoSave(id) {
  return modoPorId(garantirModo(id)).espaco;
}
export function espacoAnterior(id) {
  return modoPorId(garantirModo(id)).espacoAnterior;
}

/* ---------------- OS BOTÕES DO PRESET ---------------- */
export function botoesDoModo(id) {
  return { ...modoPorId(garantirModo(id)).botoes };
}
/* um sistema dorme neste modo? Quem pergunta são as abas e os handlers
   dos sistemas de fôlego longo, a partir do M5. */
export function dorme(id, sistema) {
  return modoPorId(garantirModo(id)).botoes.dormentes.includes(sistema);
}
