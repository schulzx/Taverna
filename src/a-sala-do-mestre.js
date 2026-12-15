/* ============================================================
   A SALA DO MESTRE (SM2, 12/12/2026) — a conversa com o Mestre, fora da cena

   A ordem da pessoa (12/12): «um botão que quando selecionado abre um chat,
   nesse chat você fala com o mestre, daí sim consegue fazer perguntas e
   conversar com o mestre sem afetar a história, e o que mais der pra fazer
   com o mestre em um rpg de mesa.» A planta é a Parte B de
   mente/lancamento/os-atores-e-a-sala-do-mestre.md; a forma é a SM1
   (mente/formas.md, «## SM · a Sala do Mestre»). Para o jogador isto chama-se
   «O Mestre» e o lugar «Fora da cena»: «Sala do Mestre» é nome de bastidor e
   não vai à tela.

   ESTE MÓDULO É O MOTOR, E SÓ ELE: puro, sem React, sem relógio, sem sorte. A
   tela e a fiação são a SM3 (painel-sala-do-mestre.jsx, fora do App.jsx).

   O DESENHO, EM QUATRO PEÇAS

   1. A MESA DA SALA — `aMesaDaSala(entrada)`. A SM3 passa os refs e o que a
      tela já montou; esta função chama os DONOS de cada leitura do que o
      herói sabe (oQueSeSabeDoSitio, oQueSeSabeDaPessoa, oQuadroNaTela,
      genteDoLivro, osFatosDaUltimaVez, oFioMaisQuente, asPendencias…) e
      guarda SÓ a saída deles, campo a campo, pela tabela FONTES_DA_SALA. O
      que entrou cru (o registo inteiro das pessoas, a espinha, a verdade
      eleita, o segredo de um NPC, o passo que ainda não veio) não passa daqui:
      a mesa é a única coisa que as respostas e o pedido leve leem. Esta é A
      REGRA DO SEGREDO, num lugar só e por estrutura — o que não está na mesa
      não existe para o resto do módulo, e não há filtro de texto depois.

   2. A MÃO DE PERGUNTAS — `aMaoDePerguntas(mesa, familia)`: as perguntas
      prontas de cada uma das seis famílias (O dado · O que sei · Recapitular ·
      Este lugar · A cena · Minha ficha), com os tetos da forma (até quatro
      linhas, 48 letras antes das reticências, e a entrada livre). A pergunta
      pronta já leva a família e o alvo: não se relê texto.

   3. A LEITURA E A RESPOSTA — `lerAPergunta(texto, mesa)` e
      `responderNaSala(pergunta, mesa)`. A pergunta livre é lida pelo que o
      projeto já tem (perguntas.js: soPergunta, INTERROGATIVAS, assuntoDaFrase;
      o-mestre-chama.js: SABER_COMUM.raro; quem-esta-aqui.js: aFraseCita;
      cena-do-momento.js: coisasQueAFraseNomeia; a-cena-do-jogo.js:
      chamadoDoMomento) e pelos nomes que a mesa já mostra — nunca por lista
      nova de palavras. Cada família responde com um dos sete bilhetes da forma
      (§6), como dados. O número do dado é o do cartão: a MESMA chamada
      (chamadoDoMomento) com o MESMO contexto que o App passa ao chamado; as
      faces que passam são as do resultado da bandeja (`lancamento`), e o
      automático é o de `resolucaoAutomatica`. Nada se rola: nenhuma semente.

   4. O PEDIDO LEVE E A CONVERSA GUARDADA — `oPedidoLeve` monta, como dados, o
      pedido que a SM3 manda à fila leve quando o catálogo não cobre a
      pergunta: leva só a mesa, a pergunta e as instruções em tabela, com teto
      de letras. `aRespostaDoPedido` trata o que voltar (limpa, corta no teto
      de tela, «sem rede» e «teto de gasto»). A resposta leve é sempre Fala e
      nunca é lida de volta como fato. A conversa guarda-se num campo NOVO e
      aditivo do save (`salaDoMestre`), que a versão antiga ignora; nunca entra
      no histórico da cena nem no pedido do turno.

   SÓ LÊ. Toda função daqui recebe e devolve dados; nenhuma muda o que recebe,
   gasta semente, avança o tempo ou escreve na ficha (a suíte congela o estado
   até ao fundo e prova). Lixo e null não lançam.
   Provado em testes/teste-a-sala-do-mestre.mjs.
   ============================================================ */

import { soPergunta, INTERROGATIVAS, assuntoDaFrase, fraseDoJogador } from "./perguntas.js";
import { chamadoDoMomento, REGRAS_DA_CENA_DO_JOGO } from "./a-cena-do-jogo.js";
import { SABER_COMUM } from "./motor/o-mestre-chama.js";
import { resolucaoAutomatica, periciaPorId, bonusDePericia, PERICIAS } from "./pericias.js";
import { atributoEfetivo } from "./regras-jogo.js";
import { lancamento } from "./motor/a-bandeja.js";
import { oQueSeSabeDoSitio, oQueSeSabeDaPessoa } from "./motor/a-proposta-da-frase.js";
import { oQuadroNaTela } from "./quadro-da-quest.js";
import { genteDoLivro } from "./objetos-abertos.js";
import { oResumoDaSessao, aSessaoParaLembrar, osFatosDaUltimaVez, oFioMaisQuente } from "./registro-da-sessao.js";
import { linhasPesadas, linhaDoArquivo } from "./registro.js";
import { asPendencias } from "./pendencias-a-vista.js";
import { lerCena, coisasQueAFraseNomeia, estadoPorId } from "./cena-do-momento.js";
import { osPrecosDaPergunta, O_PRECO_PERGUNTADO } from "./a-ficha-da-cena.js";
import { aFraseCita } from "./quem-esta-aqui.js";
import { oOuvido, O_OUVIDO } from "./o-ouvido.js";
import { fichaDoItem } from "./itens.js";
import { PERIODO_DO_DIA } from "./motor/ficha-de-ator.js";
import { CARTAZ_DA_SOMBRA } from "./estilo.js";
import { ATRIBUTOS, XP_POR_NIVEL } from "./constantes.js";
/* SM4 (13/12): os donos do que a tela mostra e a Sala não lia — a viagem, a lei do mundo, o cartão aberto e a
   regra do jogo. A Sala só os lê; nenhum número nem texto de regra nasce aqui. */
import { progressoDaViagem, origemDaViagem, trechoAtual, ESTADOS as ESTADOS_DA_VIAGEM } from "./viagem.js";
import { asSaidasDaViagem } from "./motor/a-porta-do-lugar.js";
import { A_PROPOSTA_DA_FRASE } from "./motor/a-proposta-da-frase.js";
import { falta } from "./plural.js";
import { travaDaPartida, proximoAndar, falaDaTrava } from "./lei-da-forma.js";
import { moldePorId } from "./moldes.js";
import { O_LUGAR_DO_INIMIGO_DA_LEI } from "./a-luta-que-a-lei-abre.js";
import { escolhasDoEncontro } from "./encontro-na-estrada.js";
import { linhaDaEscolha, faixaDaAmeaca, chipDoAvistamento } from "./batalha-na-tela.js";
import { passivoDe } from "./pericias.js";
import { bonusProficiencia } from "./regras.js";
import { FAIXAS_DA_MARGEM } from "./desafios.js";
import { FRACAO_MANA_CURTO, VEREDITO_DO_DESCANSO, dadosDisponiveis } from "./descanso.js";
import { CONDICOES } from "./condicoes.js";
import { oNomeComArtigo } from "./fichas.js";

const obj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim() : typeof x === "number" && Number.isFinite(x) ? String(x) : "");
const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const norm = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const palavras = (s) => " " + norm(s).replace(/[^a-z0-9]+/g, " ").trim() + " ";
const semArtigo = (s) => norm(s).replace(/^(o|a|os|as)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
const encher = (molde, v) => String(molde || "").replace(/\{([\p{L}\w]+)\}/gu, (_, k) => (v && v[k] != null ? String(v[k]) : ""));
const sinal = (n) => { const m = Math.trunc(Number(n) || 0); return m < 0 ? `−${-m}` : `+${m}`; };
const unicos = (xs) => { const vistos = new Set(); return xs.filter((x) => { const k = norm(x); if (!k || vistos.has(k)) return false; vistos.add(k); return true; }); };
const congelar = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { for (const v of Object.values(x)) congelar(v); Object.freeze(x); } return x; };

/* ============================================================
   OS TEXTOS DE TELA — a tabela da forma (formas.md §SM 9), chave a chave.
   Nenhum diz «IA», «modelo», «fila», «sistema» ou «servidor».
   UMA DIFERENÇA, E O MOTIVO: §9 escreve «O que ele ainda não sabe,
   descobre-se jogando.» — ênclise depois de verbo conjugado, que a lei do
   PT-BR (ordem de 15/11) e a catraca check-pt-br.mjs recusam. Aqui vai em
   português do Brasil: «se descobre jogando». O resto, à letra.
   ============================================================ */
export const PALAVRAS_DA_SALA = Object.freeze({
  porta: Object.freeze({ rotulo: "O Mestre", nome: "Falar com o Mestre, fora da cena", comResposta: "O Mestre respondeu. Abrir a conversa." }),
  cabecalho: Object.freeze({ sobre: "Fora da cena", titulo: "Com o Mestre", aviso: "A história espera. Nada do que se diz aqui acontece no mundo." }),
  voltar: "Voltar à cena",
  atalhos: Object.freeze({ rotulo: "Perguntas prontas", nomes: Object.freeze(["O dado", "O que sei", "Recapitular", "Este lugar", "A cena", "Minha ficha"]), asSeis: "As seis" }),
  campo: Object.freeze({ convite: "O que você quer saber?", conviteDaCena: "A porta está trancada ou só fechada?", enviar: "Perguntar ao Mestre" }),
  boasVindas: Object.freeze({
    corpo: "Pergunte o que perguntaria a um mestre. A história espera: nada do que se diz aqui acontece no mundo, e o tempo não passa.",
    nota: "As respostas vêm do que o seu personagem sabe. O que ele ainda não sabe, se descobre jogando.",
  }),
  fala: Object.freeze({ cabecalho: "O Mestre" }),
  fato: Object.freeze({ cabecalho: "O Mestre responde", fontes: Object.freeze(["Quem contou", "Onde se lê", "Você viu"]) }),
  numero: Object.freeze({
    cabecalho: "O Mestre pediria um dado",
    para: "Para {ação}:",
    preco: "Se falhar, {preço}.",
    precisa: "Precisa de",
    faces: "{n} das 20 faces passam: de {de} a 20. Você soma {bônus} de {perícia}.",
    nenhuma: "Nenhuma das 20 faces passa.",
    todas: "Todas as 20 faces passam: o Mestre não pediria dado.",
    emSeco: "Nada foi rolado.",
  }),
  naoSabe: Object.freeze({ cabecalho: "Isso você ainda não sabe", onde: "Onde se descobre" }),
  folheando: "o Mestre folheia as notas…",
  naoOuviu: Object.freeze({ cabecalho: "O Mestre não ouviu", corpo: "A conexão caiu antes de a pergunta chegar.", nota: "O que está nas notas dele continua à mão, nos atalhos.", acao: "Perguntar de novo" }),
  naoChegou: "não chegou",
  soAsNotas: Object.freeze({ cabecalho: "O Mestre só tem as notas", corpo: "Por hoje ele responde pelo que está nas notas: use os atalhos." }),
  jogada: Object.freeze({ cabecalho: "Isso é jogada", corpo: "Jogada se diz na cena. Aqui nada acontece no mundo.", acao: "Levar para a cena", preco: "Troca a jogada que você tinha guardada." }),
  espera: Object.freeze({ comJogada: "A cena espera. Sua jogada fica guardada:", semJogada: "A cena espera por você." }),
});

/* ============================================================
   A REGRA DA SALA — o que o SM2 decidiu e a forma deixou para ele.
   `familias`: as seis, na ordem dos atalhos (`atalho` é o índice em
     PALAVRAS_DA_SALA.atalhos.nomes). `prontas`: quantas perguntas prontas a
     mão mostra no máximo; `livre`: a linha que termina em reticências e o
     começo de frase que ela deixa no bilhete em branco (formas.md §SM 5);
     `abreMao: false`: «A cena» não abre mão, põe o foco no campo.
   `mao`: os tetos da forma — quatro linhas, 48 letras antes das reticências.
   `fixas`: as perguntas prontas que não dependem da cena (as de Recapitular e
     de Este lugar), com o alvo de cada uma.
   `moldes`: o texto das perguntas prontas que dependem da cena.
   `ordemDaLeitura`: na pergunta livre, que nome da mesa se procura primeiro
     (quem está oculto primeiro, para que o segredo vença qualquer outro nome;
     depois a coisa da cena, a ficha, a busca, a pessoa, o lugar).
   `dadoNaoE`: os desafios do catálogo que, numa pergunta livre sem nome
     conhecido, não viram Número — «o que sei de…» é saber, e saber é da
     família O que sei (e do pedido leve), não do d20.
   ============================================================ */
export const A_SALA_DO_MESTRE = Object.freeze({
  familias: Object.freeze([
    Object.freeze({ id: "dado", atalho: 0, prontas: 3, livre: Object.freeze({ rotulo: "Outra coisa…", deixa: "Quanto preciso tirar para " }) }),
    Object.freeze({ id: "sabe", atalho: 1, prontas: 3, livre: Object.freeze({ rotulo: "Outro assunto…", deixa: "O que eu sei sobre " }) }),
    Object.freeze({ id: "recap", atalho: 2, prontas: 3, livre: null }),
    Object.freeze({ id: "lugar", atalho: 3, prontas: 3, livre: Object.freeze({ rotulo: "Quanto custa…", deixa: "Quanto custa " }) }),
    /* SM4 (13/12): «A cena» abria só o campo, e na 31.ª o atalho clicava e nada aparecia, nos dois mundos. Nenhuma
       família abre vazia: a cena tem sempre a linha do que está à frente, e as do cartão e das coisas que se veem */
    Object.freeze({ id: "cena", atalho: 4, prontas: 3, livre: null }),
    Object.freeze({ id: "ficha", atalho: 5, prontas: 3, livre: Object.freeze({ rotulo: "Outra coisa da ficha…", deixa: "Na minha ficha, " }) }),
  ]),
  mao: Object.freeze({ linhas: 4, letras: 48, reticencias: "…" }),
  fixas: Object.freeze({
    recap: Object.freeze([
      Object.freeze({ texto: "O que aconteceu até aqui?", alvo: Object.freeze({ qual: "aconteceu" }) }),
      Object.freeze({ texto: "O que ficou para depois?", alvo: Object.freeze({ qual: "depois" }) }),
      Object.freeze({ texto: "O que eu ia fazer?", alvo: Object.freeze({ qual: "ia" }) }),
    ]),
    lugar: Object.freeze([
      Object.freeze({ texto: "Quais são as saídas?", alvo: Object.freeze({ qual: "saidas" }) }),
      Object.freeze({ texto: "Quem está aqui?", alvo: Object.freeze({ qual: "quem" }) }),
      Object.freeze({ texto: "O que se vende aqui?", alvo: Object.freeze({ qual: "vende" }) }),
    ]),
    /* SM4: na estrada não há banca nem rua — o que se pergunta é quanto falta (e as saídas são as da estrada) */
    estrada: Object.freeze([
      Object.freeze({ texto: "Quais são as saídas?", alvo: Object.freeze({ qual: "saidas" }) }),
      Object.freeze({ texto: "Quanto falta para chegar?", alvo: Object.freeze({ qual: "falta" }) }),
      Object.freeze({ texto: "Quem está aqui?", alvo: Object.freeze({ qual: "quem" }) }),
    ]),
    /* SM4: a linha que a cena sempre tem, e as regras que O dado sempre tem (com ou sem dado na mesa) */
    frente: Object.freeze({ texto: "O que está à minha frente?", alvo: Object.freeze({ qual: "frente" }) }),
    regras: Object.freeze([
      Object.freeze({ texto: "Como o dado funciona aqui?", alvo: Object.freeze({ regra: "teste" }) }),
      Object.freeze({ texto: "O que é vantagem?", alvo: Object.freeze({ regra: "vantagem" }) }),
      Object.freeze({ texto: "O que eu noto sem rolar?", alvo: Object.freeze({ regra: "passivo" }) }),
    ]),
    numeros: Object.freeze({ texto: "Quanto de vida e de mana eu tenho?", alvo: Object.freeze({ tipo: "numeros", ids: Object.freeze(["pv", "mana", "moedas"]) }) }),
  }),
  moldes: Object.freeze({
    lugar: "Sobre este lugar: {L}",
    pessoa: "Sobre {N}",
    busca: "Sobre a busca: {T}",
    sombra: "Sobre {R}",
    ficha: "O que faz {X}?",
    /* SM4 */
    falhar: "E se eu falhar em {X}?",
    tirar: "Quanto preciso tirar para {X}?",
    coisa: "Como está {X}?",
    viagem: "Sobre a estrada para {P}",
    lei: "O que fecha o caminho para {A}?",
  }),
  /* SM4: o cartão aberto vem logo depois de quem está oculto (o que está na mesa vence qualquer nome); os números da
     ficha antes da pessoa (quem pergunta pela vida de alguém pergunta um número); a lei e a viagem antes do lugar; o
     que o herói acabou de ver e a regra do jogo por último */
  ordemDaLeitura: Object.freeze(["oculto", "cartao", "cena", "ficha", "numeros", "busca", "pessoa", "lei", "viagem", "mao", "lugar", "visto", "regra"]),
  dadoNaoE: Object.freeze(["lembrar"]),
  /* quantas palavras da moldura da pergunta caem, no máximo, antes da ação. SM4: eram 3, e «Que dado eu rolaria
     para escalar o muro?» tem cinco antes da ação — a pergunta de regra ia à fila leve, que respondeu como saber do
     personagem. Quem decide se sobrou ação continua sendo o catálogo */
  moldura: 7,
  /* SM4 · OS NÚMEROS DA FICHA — o nome de cada número como a ficha e a tela o escrevem (PV, mana, moedas, rações…),
     para a pergunta que o cita. `curtos`: as siglas, lidas só como palavra inteira. A pergunta é de número quando
     pede quantidade ou fala do próprio herói (`pede`: a interrogativa de quantidade, a primeira pessoa) */
  numeros: Object.freeze([
    Object.freeze({ id: "pv", nomes: Object.freeze(["pontos de vida", "vida", "saude"]), curtos: Object.freeze(["pv", "hp"]) }),
    Object.freeze({ id: "mana", nomes: Object.freeze(["pontos de mana", "mana"]), curtos: Object.freeze(["pm"]) }),
    Object.freeze({ id: "moedas", nomes: Object.freeze(["moedas", "moeda", "dinheiro"]), curtos: Object.freeze([]) }),
    Object.freeze({ id: "mantimentos", nomes: Object.freeze(["mantimentos", "suprimentos", "racoes", "racao", "agua", "tochas", "tocha", "comida"]), curtos: Object.freeze([]) }),
    Object.freeze({ id: "xp", nomes: Object.freeze(["experiencia", "nivel"]), curtos: Object.freeze(["xp"]) }),
    Object.freeze({ id: "dadosDeVida", nomes: Object.freeze(["dados de vida", "dado de vida"]), curtos: Object.freeze([]) }),
  ]),
  pedeNumero: /^(?:e |mas )?quant[oa]s?\b|\b(?:eu|meu|minha|meus|minhas|tenho|estou|nos|nossa|nosso)\b/,
  /* SM4 · A REGRA DO JOGO — cada regra que o jogo tem, pelo nome com que a tela a escreve; o texto e os números saem
     das tabelas donas (FALAS_DA_SALA.regra). `molde`: a pergunta que é sobre a regra do jogo, pela estrutura (fala de
     regra, de mecânica ou «deste jogo»); com o molde e sem nenhuma regra conhecida, o bilhete diz que o jogo não tem
     essa regra — nunca a inventa */
  regras: Object.freeze([
    Object.freeze({ id: "vantagem", nomes: Object.freeze(["vantagem", "desvantagem"]) }),
    Object.freeze({ id: "passivo", nomes: Object.freeze(["passiva", "passivo", "sem rolar"]) }),
    Object.freeze({ id: "descanso", nomes: Object.freeze(["descanso", "descansar", "dormir"]) }),
    Object.freeze({ id: "critico", nomes: Object.freeze(["critico", "desastre", "20 natural", "1 natural"]) }),
    Object.freeze({ id: "treino", nomes: Object.freeze(["treinada", "treinado", "treino", "especialista", "proficiencia"]) }),
    Object.freeze({ id: "teste", nomes: Object.freeze(["dado", "dados", "d20", "teste", "rolar", "rolagem", "dificuldade"]) }),
  ]),
  moldeDaRegra: /\b(?:regras?|mecanicas?)\b|\b(?:neste|nesse|deste|desse|este|esse) jogo\b/,
  /* SM4 · O ASSUNTO DA PERGUNTA — as palavras de ligação que não dizem assunto nenhum (artigo, preposição,
     pronome, interrogativa). O que sobra é o assunto: é por ele que «onde se descobre» aponta para a busca só
     quando a pergunta é da busca, e que o que o herói acabou de ver responde «o que eu sei sobre…» */
  ligacao: Object.freeze(["que", "quem", "qual", "quais", "como", "onde", "quando", "quanto", "quanta", "quantos", "quantas", "por", "para", "pra", "com", "sem", "sobre", "dos", "das", "nos", "nas", "num", "numa", "uma", "uns", "umas", "ele", "ela", "eles", "elas", "dele", "dela", "eu", "meu", "minha", "esta", "este", "isso", "isto", "aqui", "ali", "tem", "ter", "sei", "sabe", "mais", "muito", "agora", "ainda", "voce", "mestre", "diga", "conte", "fala"]),
  /* o mínimo de palavras do assunto em comum para que a pergunta seja «da busca» */
  assuntoDaBusca: 2,
  /* onde fica o lugar da planta, pela parte da cidade (lugaresDaqui: `onde`) */
  ondeFica: Object.freeze({ dentro: "dentro de {C}", arredores: "nos arredores de {C}" }),
  /* quantas linhas do que a tela acabou de mostrar (as linhas do sistema) a mesa guarda, e o tamanho de cada uma */
  vistos: Object.freeze({ linhas: 6, letras: 220 }),
  /* quantos botões da página a mesa guarda */
  botoes: 8,
  /* os verbos que acompanham um número sem dizer de quem ele é («quanto de mana resta?») */
  verbosDoNumero: Object.freeze(["tem", "tenho", "temos", "resta", "restam", "sobra", "sobram", "sobrou", "falta", "faltam", "estou", "esta", "ficou", "gastar", "gasto", "ganhar", "proximo"]),
  /* SM4 · AS PERGUNTAS DA MÃO ESCRITAS À MÃO: o mesmo assunto que a linha pronta, dito com as palavras de quem
     joga («Quais as saídas daqui?», «Falta muito?», «O que tem na minha frente?») — a palavra-chave leva à mesma
     resposta da linha pronta. Só vale na frase curta (até `ate` palavras de assunto), para não tomar a pergunta
     longa que só cita a palavra */
  aMao: Object.freeze({
    ate: 3,
    assuntos: Object.freeze([
      Object.freeze({ familia: "lugar", alvo: Object.freeze({ qual: "saidas" }), palavras: Object.freeze(["saidas", "saida", "caminhos"]) }),
      Object.freeze({ familia: "lugar", alvo: Object.freeze({ qual: "falta" }), palavras: Object.freeze(["falta", "faltam", "chegar", "chego", "chegamos", "longe"]), soNaEstrada: true }),
      Object.freeze({ familia: "cena", alvo: Object.freeze({ qual: "frente" }), palavras: Object.freeze(["frente", "diante"]) }),
    ]),
  }),
  /* quantas coisas cada resposta diz, no máximo */
  tetos: Object.freeze({ linhas: 4, fontes: 2, registro: 3, pendencias: 4, bancas: 3, itensPorBanca: 5, saidas: 6, presentes: 8 }),
  porque: "a conversa com o Mestre fora da cena responde pelo que o herói sabe e nunca mexe no mundo",
});

/* AS FALAS DO MESTRE NAS RESPOSTAS — o corpo de cada bilhete, em PT-BR, na
   voz de quem folheia as próprias notas. {N} pessoa, {L} lugar, {T} título da
   busca, {R} o rótulo de quem está oculto, {X} a coisa, {A} a ação. */
export const FALAS_DA_SALA = Object.freeze({
  fontes: Object.freeze({
    presente: Object.freeze({ rotulo: 2, frase: "{N}, aqui, agora" }),
    registro: Object.freeze({ rotulo: 2, frase: "você esteve com {N}" }),
    livro: Object.freeze({ rotulo: 1, frase: "o seu livro, na página de {N}" }),
    busca: Object.freeze({ rotulo: 0, frase: "a busca «{T}»" }),
    quadro: Object.freeze({ rotulo: 1, frase: "o quadro de «{T}»" }),
    diario: Object.freeze({ rotulo: 1, frase: "o seu diário" }),
    lugar: Object.freeze({ rotulo: 2, frase: "{L}, onde você está" }),
    cena: Object.freeze({ rotulo: 2, frase: "está diante de você" }),
    /* SM4 */
    ficha: Object.freeze({ rotulo: 1, frase: "a sua ficha" }),
    cartao: Object.freeze({ rotulo: 2, frase: "o que está na mesa agora" }),
    estrada: Object.freeze({ rotulo: 2, frase: "a estrada para {P}" }),
    lei: Object.freeze({ rotulo: 1, frase: "a lei deste mundo" }),
    regra: Object.freeze({ rotulo: 1, frase: "as regras do jogo" }),
    visto: Object.freeze({ rotulo: 2, frase: "o que acabou de acontecer" }),
  }),
  sabe: Object.freeze({
    presente: "{N} está aqui{P}.",
    livro: "{N}{P}. {M}",
    buscaAgora: "Agora: {A}.",
    viradas: "Você já sabe: {V}.",
    costas: "{K} ainda de costas no quadro.",
    lugarAqui: "Aqui é {L}.",
    nadaDoLugar: "Deste lugar, você só sabe o que vê.",
    sombra: "{Q}.",
  }),
  naoSabe: Object.freeze({
    oculto: "Quem é {R}, você ainda não sabe.",
    sombra: "Quem é {R}, você ainda não sabe.",
    pessoa: "Isso de {N} você ainda não sabe.",
    hora: "Quando {N} está em cada lugar só se sabe indo.",
    lugar: "O que {L} guarda, você ainda não sabe.",
    geral: "Isso você ainda não sabe.",
  }),
  onde: Object.freeze({
    presente: "Com {N}, na cena.",
    lugar: "Indo até {L}.",
    fio: "«{T}»: {A}",
    geral: "Na cena, jogando.",
    /* SM4: a pessoa que não está aqui, e quem a lei põe no andar */
    pessoa: "Encontrando {N}.",
    guardiao: "Frente a frente com {N}.",
  }),
  /* SM4: o que a tela mostra e a Sala passou a ler */
  lugarLonge: "{L} fica {O}.",
  botao: "Na mesa: {B}.",
  viagem: Object.freeze({
    rota: "De {D} para {P}: {F}",
    tempo: " (o próximo trecho, {T})",
    pausada: " — a estrada está parada: {M}",
    trecho: " Agora: {R}.",
    clima: " Tempo: {C}.",
    saidas: " Daqui dá para {S}.",
    saidasSo: "No meio da estrada para {P}, dá para {S}.",
    chegando: "De {D} para {P}: a estrada acabou, falta só chegar.",
  }),
  lei: Object.freeze({ mundo: "A lei deste mundo: {R}.", aberta: "A passagem para {A} está aberta." }),
  cartao: Object.freeze({
    opcao: "{X}: {D}.",
    falha: " Se falhar: {F}.",
    semFalha: " Não há dado: acontece.",
    frente: "{Q} · {A}{V}.",
    pode: " Na mesa: {O}.",
    proposta: "Na mesa: {X}{P}.",
    dado: "O Mestre pediu um dado: {X}.",
  }),
  frente: Object.freeze({ estrada: "Você está na estrada para {P}.", lugar: "Você está em {L}.", gente: " Em cena: {G}.", coisas: " À vista: {C}.", nada: " Nada mais chama a atenção." }),
  numeros: Object.freeze({
    pv: "PV {A} de {M}",
    mana: "mana {A} de {M}",
    moedas: "◉ {A} moedas",
    mantimentos: "{R} rações, {G} de água, {T} tochas",
    xp: "nível {N}, {X} XP{P}",
    xpProx: " (o nível {N} pede {M})",
    dadosDeVida: "{D} dados de vida para gastar",
    conjura: " Com {A} de mana, dá para: {H}.",
    semMana: " Nenhuma habilidade cabe na mana de agora.",
    deOutro: "{N}: PV {A} de {M}{P}.",
    deOutroMana: ", mana {A} de {M}",
  }),
  /* SM4 · A REGRA DO JOGO: o texto da regra, com os números das tabelas donas ({…}) */
  regra: Object.freeze({
    teste: "Fora da luta, quando o resultado é incerto e falhar custa alguma coisa, o Mestre pede um d20: você soma o bônus da perícia e precisa chegar ao número que ele diz. Se nem o pior dado falha, não se rola; se nem o melhor passa, também não. Em muitos testes, ficar a {Q} do número ainda passa, por um fio e pagando um preço. O cartão do dado mostra a perícia, o número a bater e o preço de falhar antes de você rolar.",
    critico: "No d20 de um teste, o 20 natural é crítico e o 1 natural é desastre. Em muitos testes, ficar a {Q} do número ainda passa, por um fio e pagando um preço.",
    vantagem: "Com vantagem você rola dois d20 e fica com o maior; com desvantagem, com o menor; as duas juntas se anulam. Dão desvantagem condições como {D}; dão vantagem condições como {V}.",
    passivo: "O que você nota sem rolar é 10 mais o bônus: {P}. Abaixo disso, você nota sem teste.",
    treino: "Cada perícia sai de um atributo. Treinada, soma o seu bônus de treino ({T} no nível {N}); especialista, o dobro ({E}).",
    descanso: "Descanso longo: {L}, uma vez por dia — {R}, para você e o grupo. Descanso curto: {C} — volta {M}% da mana, e PV só gastando dados de vida (você tem {D}).",
    naoTem: "Este jogo não tem essa regra. O que ele tem: o teste de d20 com o bônus da perícia, vantagem e desvantagem, o que se nota sem rolar, o treino das perícias e os dois descansos.",
    juntaQuase: " ou ",
  }),
  recap: Object.freeze({
    nadaAconteceu: "Ainda não aconteceu nada que pese.",
    nadaDepois: "Nada ficou em aberto.",
    ia: "«{T}»: {A}.",
    iaNada: "Nenhuma busca espera por você agora.",
    guardada: "Na cena, você ia dizer: «{J}».",
  }),
  lugar: Object.freeze({
    saidas: "Daqui se vai a: {S}.",
    semSaidas: "Daqui, nenhum caminho que você conheça além do que o trouxe.",
    quem: "Aqui estão: {Q}.",
    ninguem: "Aqui não há ninguém além de você.",
    banca: "{B}: {I}.",
    item: "{nome} ◉ {preco}",
    nadaAVenda: "Aqui ninguém vende nada à vista.",
    naoVende: "Ninguém aqui vende {X} à vista.",
  }),
  cena: Object.freeze({ coisa: "{X}: {E}.", semNada: "{X}: à primeira vista, nada de diferente." }),
  ficha: Object.freeze({
    habilidade: "{X}: {D}",
    custo: "Custa {C} de mana.",
    item: "{X}: {R}.",
    itemDiz: "{D}",
    itemDa: "Dá {V}.",
    pericia: "Seu bônus em {X} é {B}: {A} {AB} do atributo{T}.",
    treino: ", e {TB} do treino ({N})",
    resto: " O resto, {RB}, vem das suas dádivas e do ofício.",
    /* SM4: o que a perícia cobre, como o catálogo a descreve (PERICIAS.desc) */
    cobre: " {X} cobre: {D}.",
    atributo: "{X} {B}: {D}.",
  }),
  dado: Object.freeze({
    semDado: "Para {A}, o Mestre não pediria dado: acontece.",
    sorte: "Para {A}, quem decide é a sorte: um {D}.",
  }),
  nivel: Object.freeze({ treinada: "treinada", especialista: "especialista" }),
});

/* ============================================================
   AS FONTES DA SALA — o que o herói sabe, campo a campo da mesa, e o dono que
   o lê. É a lista fechada: aMesaDaSala só escreve estes campos, e tudo o que
   responde lê só a mesa. Uma fonte nova que nasça sem entrada aqui não chega
   a nenhuma resposta nem ao pedido leve.
   ============================================================ */
export const FONTES_DA_SALA = Object.freeze({
  heroi: "a ficha (nome, classe, nível, mana, atributos, perícias, habilidades e itens: o que a ficha mostra; SM4: e os números dela — PV, mana, moedas, rações, água, tochas, XP, dados de vida, os passivos — e os de quem anda com o herói)",
  onde: "o lugar e a parte do dia (lugarRef, cidadeAtualRef, jornadaRef, minutoRef; PERIODO_DO_DIA)",
  presentes: "quem a tela põe em cena (osPresentesDaCena sobre aListaQueATelaMostra)",
  saidas: "os lugares que a planta mostra daqui (a porta do lugar), com a parte da cidade onde ficam; nunca o lugar onde o herói já está, e nenhum na estrada (lá as saídas são as da viagem)",
  bancas: "as bancas da cena com o preço do herói (bancasDaCena)",
  propostas: "as propostas da página",
  doLugar: "o que o herói sabe deste lugar (a-proposta-da-frase.js#oQueSeSabeDoSitio)",
  pessoas: "o que o herói sabe de cada pessoa que conhece (oQueSeSabeDaPessoa, genteDoLivro, os passos das buscas)",
  buscas: "o quadro de cada busca como a tela o mostra (oQuadroNaTela) e o passo de agora (osPassosDasQuests), sem quem está oculto",
  ocultos: "quem a busca ainda esconde, só pelo rótulo (o elenco `escondido` ou sem nome sabido)",
  sombra: "a mão por trás, como o diário a mostra (oVilaoNoDiario)",
  recap: "os fatos da sessão (osFatosDaUltimaVez), o registro de peso (linhaDoArquivo), as pendências (asPendencias) e o fio (oFioMaisQuente)",
  cena: "a ficha da cena, só os estados que se veem (lerCena, sem os que escondem)",
  /* SM4 (13/12) — o que a tela mostra e a Sala não lia (a 31.ª: 11 de 26 perguntas, e as saídas da estrada enganosas) */
  viagem: "a estrada em curso, como a linha da viagem e o botão «Seguir» a mostram (jornadaRef: progressoDaViagem, origemDaViagem, trechoAtual, plural.js#falta; as saídas de a-porta-do-lugar.js#asSaidasDaViagem; o tempo do próximo trecho, o do botão da página; o clima da tela)",
  lei: "a lei do mundo e a que fecha a passagem daqui (moldes.js: o gatilho do molde; lei-da-forma.js: travaDaPartida + falaDaTrava, a linha que a recusa da partida mostra; o guardião pelo nome que a tela dá ao botão)",
  cartao: "o cartão aberto na mesa, como a tela o escreve: o encontro ou o frente a frente (escolhasDoEncontro + batalha-na-tela.js#linhaDaEscolha, faixaDaAmeaca, chipDoAvistamento), o dado pedido (o chamado: a perícia, o número, o «se falhar»), ou a proposta da frase (o verbo, o preço, as linhas)",
  botoes: "os botões da página (ofertasDaSoleira: o verbo, o preço e o retorno que a tela escreve)",
  vistos: "as últimas linhas do sistema na página (o encontro, o dado e o resultado, a recusa) — o que o herói acabou de ver",
  regras: "a regra do jogo, pelas tabelas donas (pericias.js, desafios.js#FAIXAS_DA_MARGEM, descanso.js, condicoes.js, regras.js#bonusProficiencia), com os números do herói (passivoDe)",
});

/* ---------------- a parte do dia ---------------- */
function parteDoDia(minuto) {
  const m0 = num(minuto);
  if (m0 == null) return "";
  const m = ((m0 % 1440) + 1440) % 1440;
  const p = PERIODO_DO_DIA.find((x) => m < x.ate);
  return p ? p.o : "";
}

/* ============================================================
   A MESA DA SALA
   aMesaDaSala(entrada) → mesa (congelada). `entrada`, tudo opcional:
     personagem     personagemRef.current
     lugar, cidade, jornada, minuto, dia
     presentes      [{ nome, papel }] (osPresentesDaCena da lista que a tela mostra)
     saidas         [{ nome, linha? }] (os lugares da planta daqui)
     bancas         [{ nome, estoque: [{ nome, preco }] }] (bancasDaCena)
     propostas      [texto | { texto }] (as propostas da página)
     quadros        os quadros do motor (osQuadrosDoEstado)
     passos         osPassosDasQuests
     vilao          oVilaoNoDiario(...) | null
     npcs, abertura, missoes      para oQueSeSabeDoSitio / oQueSeSabeDaPessoa
     paginas        as páginas do Códice (genteDoLivro)
     registro, registroDaSessao, estadoDaSessao (o estado de agora, para oResumoDaSessao)
     posses, ctxDasPendencias     asPendencias
     cena           a ficha da cena do retrato de agora
     jogadaGuardada o texto que está na linha da pena
     dado           { leitura, retrato, ctx } — o contexto do chamado (ctxDesafio,
                    retratoAgora, ctxDoChamado com bonusDe): é com ele que o
                    número da Sala é o do cartão
   ============================================================ */
export function aMesaDaSala(entrada) {
  const e = obj(entrada) ? entrada : {};
  const T = A_SALA_DO_MESTRE.tetos;
  const p = obj(e.personagem) ? e.personagem : {};

  /* o herói, como a ficha o mostra */
  const itensDe = () => {
    const out = [];
    for (const [slot, it] of Object.entries(obj(p.equipados) ? p.equipados : {})) {
      if (obj(it) && txt(it.nome)) out.push({ nome: txt(it.nome), base: txt(it.base), tipo: txt(it.tipo) || slot, descricao: txt(it.descricao), atributos: obj(it.atributos) ? { ...it.atributos } : {} });
    }
    for (const it of [...arr(p.equipamento), ...arr(p.inventario)]) {
      if (typeof it === "string" && txt(it)) out.push({ nome: txt(it), base: "", tipo: "", descricao: "", atributos: {} });
      else if (obj(it) && txt(it.nome)) out.push({ nome: txt(it.nome), base: txt(it.base), tipo: txt(it.tipo), descricao: txt(it.descricao), atributos: obj(it.atributos) ? { ...it.atributos } : {} });
    }
    return unicosPor(out, (x) => x.nome);
  };
  const heroi = {
    nome: txt(p.nome), classe: txt(p.classe), nivel: num(p.nivel) || 1, mana: num(p.mana), manaMax: num(p.manaMax),
    habilidades: arr(p.habilidades).filter((h) => obj(h) && txt(h.nome)).map((h) => ({ nome: txt(h.nome), descricao: txt(h.descricao), custo: num(h.custo) })),
    itens: itensDe(),
    /* para os números da ficha (as perícias e os atributos): a ficha inteira vai
       só às contas donas (atributoEfetivo, bonusDePericia), nunca a uma resposta */
    grupo: arr(p.grupo).filter((g) => obj(g) && txt(g.nome) && !g.invocada).map((g) => txt(g.nome)),
    /* SM4: os números como a ficha os mostra (a 31.ª: «quanto de mana eu tenho?» → «sem números de mana… pergunte
       ao mestre na mesa») */
    pv: num(p.vida), pvMax: num(p.vidaMax), moedas: num(p.moedas), xp: num(p.xp),
    xpProx: (() => { try { return num(XP_POR_NIVEL(num(p.nivel) || 1)); } catch { return null; } })(),
    suprimentos: obj(p.suprimentos) ? { racoes: num(p.suprimentos.racoes), agua: num(p.suprimentos.agua), tochas: num(p.suprimentos.tochas) } : null,
    dadosDeVida: (() => { try { return obj(e.personagem) ? num(dadosDisponiveis(p)) : null; } catch { return null; } })(),
    companheiros: arr(p.grupo).filter((g) => obj(g) && txt(g.nome) && !g.invocada)
      .map((g) => ({ nome: txt(g.nome), pv: num(g.vida), pvMax: num(g.vidaMax), mana: num(g.mana), manaMax: num(g.manaMax) })),
    /* o que se nota sem rolar (pericias.js#passivoDe, com o atributo de atributoEfetivo — a conta da ficha) */
    passivos: obj(e.personagem) ? ["percepcao", "intuicao", "investigacao"].map((id) => {
      try { const per = periciaPorId(id); return { nome: per.nome, n: passivoDe(p, id, atributoEfetivo(p, per.atributo)) }; } catch { return null; }
    }).filter((x) => x && Number.isFinite(x.n)) : [],
  };

  /* onde */
  const L = obj(e.lugar) ? e.lugar : typeof e.lugar === "string" ? { nome: e.lugar } : null;
  const jornada = obj(e.jornada) ? e.jornada : null;
  const cidade = txt(e.cidade) || txt(L && L.cidade);
  const lugarNome = jornada ? "" : txt(L && L.nome) || cidade;
  const naEstrada = jornada ? `a caminho de ${txt(jornada.para)}`.trim() : "";
  const onde = { lugar: lugarNome || naEstrada, cidade: jornada ? "" : cidade, parte: parteDoDia(e.minuto), dia: num(e.dia) };

  /* quem está em cena: a lista da tela */
  const presentes = arr(e.presentes).filter((x) => obj(x) && txt(x.nome)).slice(0, T.presentes)
    .map((x) => ({ nome: txt(x.nome), papel: txt(x.papel || x.rotulo) }));

  /* SM4: na estrada as saídas são as da viagem (a 31.ª listou os seis lugares do andar de onde o herói saiu — enganoso),
     e nunca o lugar onde o herói já está; a linha diz onde o lugar fica (a parte da cidade, A_SALA_DO_MESTRE.ondeFica) */
  const ondeFica = (x) => { const m = A_SALA_DO_MESTRE.ondeFica[txt(x.onde)]; return m && cidade ? encher(m, { C: cidade }) : ""; };
  const saidas = jornada ? [] : arr(e.saidas).filter((x) => (obj(x) && txt(x.nome)) || typeof x === "string")
    .map((x) => (typeof x === "string" ? { nome: txt(x), linha: "" } : { nome: txt(x.nome), linha: txt(x.linha) || ondeFica(x) }))
    .filter((x) => !(lugarNome && norm(x.nome) === norm(lugarNome)))
    .slice(0, T.saidas);

  const bancas = arr(e.bancas).filter((b) => obj(b) && txt(b.nome))
    .map((b) => ({ nome: txt(b.nome), estoque: arr(b.estoque || b.itens).filter((i) => obj(i) && txt(i.nome) && Number.isFinite(Number(i.preco))).map((i) => ({ nome: txt(i.nome), preco: Math.round(Number(i.preco)) })) }))
    .filter((b) => b.estoque.length);

  const propostas = unicos(arr(e.propostas).map((x) => txt(obj(x) ? x.texto || x.verbo : x)).filter(Boolean));

  /* o que se sabe deste lugar e das pessoas: pelos donos, com o registo das
     pessoas reduzido ao que eles leem (nunca o segredo, nunca as notas cruas) */
  const npcsSabidos = {};
  for (const [k, n] of Object.entries(obj(e.npcs) ? e.npcs : {})) {
    if (!obj(n)) continue;
    npcsSabidos[k] = { nome: txt(n.nome) || k, papel: txt(n.papel), local: txt(n.local), morto: !!n.morto, status: txt(n.status), conhecidoEm: num(n.conhecidoEm), ultimaVez: num(n.ultimaVez), notas: txt(n.notas) };
  }
  const passos = arr(e.passos).filter(obj);
  const elencoSabido = (c) => obj(c) && txt(c.nome) && c.sabido !== false && !c.escondido;
  const passosSabidos = passos.map((ps) => ({
    quest: txt(ps.quest), texto: txt(ps.texto), titulo: txt(ps.titulo),
    candidatos: { pessoa: arr(obj(ps.candidatos) ? ps.candidatos.pessoa : []).filter(elencoSabido).map((c) => ({ nome: txt(c.nome), onde: txt(c.onde), cidade: txt(c.cidade) })) },
  }));
  const saber = { cidadeAtual: cidade, dia: num(e.dia), npcs: npcsSabidos, abertura: e.abertura, missoes: e.missoes, passos: passosSabidos };
  let doLugar = [];
  if (L && txt(L.nome) && !jornada) { try { doLugar = arr(oQueSeSabeDoSitio(saber, L)).map(txt).filter(Boolean); } catch { doLugar = []; } }

  /* as buscas: o quadro como a tela o mostra, e o passo de agora */
  const buscas = [];
  const ocultos = [];
  const quadros = arr(e.quadros).map((q) => { try { return oQuadroNaTela(q); } catch { return null; } }).filter(Boolean);
  const idsDasBuscas = unicos([...quadros.map((q) => q.quest), ...passos.map((x) => txt(x.quest))]);
  for (const id of idsDasBuscas) {
    const q = quadros.find((x) => x.quest === id) || null;
    const ps = passos.find((x) => txt(x.quest) === id) || null;
    const titulo = txt(q && q.titulo) || txt(ps && ps.titulo);
    if (!titulo) continue;
    const cartas = arr(q && q.cartas);
    const gente = [];
    for (const c of arr(ps && ps.elenco)) {
      if (!obj(c)) continue;
      if (elencoSabido(c)) gente.push({ nome: txt(c.nome), rotulo: txt(c.rotulo), onde: txt(c.onde), cidade: txt(c.cidade) });
      else if (txt(c.rotulo)) ocultos.push({ rotulo: txt(c.rotulo), busca: titulo });
    }
    buscas.push({
      quest: id, titulo,
      pergunta: txt(q && q.pergunta), falta: txt(q && q.falta),
      agora: txt(ps && ps.texto), gancho: txt(ps && ps.gancho),
      viradas: cartas.filter((c) => (c.estado === "virada" || c.estado === "preco") && txt(c.face)).map((c) => ({ face: txt(c.face), de: txt(c.de) })),
      costas: cartas.filter((c) => c.estado === "costas" && !c.futura).map((c) => ({ costas: txt(c.costas), sobre: txt(c.sobre), caminhos: arr(c.caminhos).map((k) => txt(k && k.diz)).filter(Boolean) })),
      gente,
    });
  }

  /* a sombra: o cartaz do diário */
  const v = obj(e.vilao) ? e.vilao : null;
  const sombra = v ? { nome: txt(v.nome) || null, rotulo: txt(CARTAZ_DA_SOMBRA.rotulo), quemE: txt(v.quemE), linhas: arr(v.linhas).map((l) => txt(obj(l) ? l.texto : l)).filter(Boolean) } : null;
  if (sombra && !sombra.nome && sombra.rotulo) ocultos.push({ rotulo: sombra.rotulo, busca: "", sombra: true });

  /* as pessoas que o herói conhece: a cena, o livro, as buscas, o grupo */
  let gentes = [];
  try { gentes = arr(genteDoLivro(e.paginas, npcsSabidos, "")); } catch { gentes = []; }
  const pessoas = [];
  const poePessoa = (nome, extra) => {
    const n = txt(nome);
    if (!n) return;
    let ja = pessoas.find((x) => norm(x.nome) === norm(n));
    if (!ja) {
      let linhas = [];
      try { linhas = arr(oQueSeSabeDaPessoa(saber, n)).map((l) => txt(obj(l) ? l.linha : l)).filter(Boolean); } catch { linhas = []; }
      ja = { nome: n, papel: "", lembra: "", aqui: false, doGrupo: false, linhas, busca: "" };
      pessoas.push(ja);
    }
    for (const [k, val] of Object.entries(extra || {})) if (val && !ja[k]) ja[k] = val;
  };
  for (const x of presentes) poePessoa(x.nome, { papel: x.papel, aqui: true });
  for (const g of heroi.grupo) poePessoa(g, { doGrupo: true, aqui: true });
  for (const b of buscas) for (const g of b.gente) poePessoa(g.nome, { papel: g.rotulo, busca: b.titulo });
  for (const g of gentes) poePessoa(g.nome, { papel: txt(g.papel), lembra: txt(g.lembra) });

  /* SM4 · A LEI DO MUNDO E A QUE FECHA A PASSAGEM DAQUI. A 31.ª: «Por que não posso subir para o Andar 2?» → «ainda
     não sabe o que barra a subida», com a pauta dizendo que a passagem está fechada até Kolvar cair e a tela com o
     botão «Enfrentar Kolvar». Os donos dizem: o gatilho do molde (a lei do mundo) e a trava da partida para o andar
     de cima (travaDaPartida), na linha que a recusa da partida mostra (falaDaTrava). Só o texto fica na mesa: o mapa,
     a semente e a forma entram e não saem daqui. Na estrada, nada (a lei já mordeu ou passou na partida). */
  let lei = null;
  try {
    const LC = obj(e.lei) ? e.lei : null;
    if (LC && !jornada) {
      const m = moldePorId(LC.molde && LC.molde.id ? LC.molde.id : LC.molde);
      const g = m && obj(m.gatilho) ? m.gatilho : null;
      const mundo = g && txt(g.regra) ? encher(FALAS_DA_SALA.lei.mundo, { R: `${txt(g.nome)}: ${txt(g.regra)}` }) : "";
      let acima = "", linha = "", guardiao = null, aberta = false;
      let prox = null;
      try { prox = cidade ? proximoAndar(LC.mapa, cidade) : null; } catch { prox = null; }
      if (prox && txt(prox.nome)) {
        acima = txt(prox.nome);
        let trava = null;
        try { trava = travaDaPartida({ ...LC, molde: m, de: cidade, para: acima }); } catch { trava = null; }
        if (trava) {
          linha = txt(falaDaTrava(trava)).replace(/^⚿\s*/, "");
          if (obj(trava.guardiao) && txt(trava.guardiao.nome)) guardiao = { nome: txt(trava.guardiao.nome), curto: txt(trava.guardiao.nomeCurto) };
        } else { aberta = true; linha = encher(FALAS_DA_SALA.lei.aberta, { A: acima }); }
      }
      if (mundo || linha) lei = { mundo, acima, cabeca: acima.split(/\s+[—–-]\s+/)[0] || "", linha, guardiao, aberta };
    }
  } catch { lei = null; }
  /* quem a lei põe no andar é gente que a tela nomeia (o botão «Enfrentar …»): entra como pessoa, com o papel da lei */
  if (lei && lei.guardiao) poePessoa(lei.guardiao.nome, { papel: txt(O_LUGAR_DO_INIMIGO_DA_LEI.rotulo), lei: true });

  /* recapitular: os donos da volta à mesa */
  let fatos = [];
  try { fatos = arr(osFatosDaUltimaVez(oResumoDaSessao(aSessaoParaLembrar(e.registroDaSessao), obj(e.estadoDaSessao) ? e.estadoDaSessao : null))).map(txt).filter(Boolean); } catch { fatos = []; }
  let registro = [];
  try { registro = linhasPesadas(e.registro, { quantas: T.registro, minimo: 1 }).map((l) => txt(linhaDoArquivo(l, { diaAtual: num(e.dia) || 0 }))).filter(Boolean); } catch { registro = []; }
  let pendencias = [];
  try { pendencias = arr(asPendencias(e.posses, obj(e.ctxDasPendencias) ? e.ctxDasPendencias : {})).map((x) => txt(obj(x) ? x.texto : x)).filter(Boolean).slice(0, T.pendencias); } catch { pendencias = []; }
  let fio = null;
  try {
    const f = oFioMaisQuente({ missoes: e.missoes }, { passos: passosSabidos.map((x) => ({ ...x })), vilao: sombra && sombra.nome ? { nome: sombra.nome } : null });
    fio = f ? { pergunta: txt(f.pergunta), passo: txt(f.passo) } : null;
  } catch { fio = null; }
  const recap = { fatos, registro, pendencias, fio, jogada: txt(e.jogadaGuardada) };

  /* a cena: o que se vê, sem os estados que escondem */
  let cena = null;
  try {
    const c = lerCena(e.cena);
    if (c) {
      const visiveis = (ids) => arr(ids).map((id) => estadoPorId(id)).filter((s) => s && !s.esconde).map((s) => s.efeito);
      /* 14/12 (Pacote AP, a 32.ª): o que o herói carrega (a mochila e o corpo: heroi.itens, e a marca «é seu» que a
         cena põe nelas — cena-do-momento.js, `proprio`) não está «à vista» na cena — «O que está à minha frente?»
         listava a Poção de Cura e o Couro Batido entre as coisas do lugar */
      const meu = new Set(heroi.itens.map((x) => palavras(x.nome).trim()));
      const doHeroi = (x) => meu.has(palavras(x.nome).trim()) || arr(x.estados).some((id) => { const s = estadoPorId(id); return !!(s && s.proprio); });
      /* Pacote AP: na estrada, «o lugar» — a coisa que a cena põe sempre (a-cena-do-jogo.js#REGRAS_DA_CENA_DO_JOGO,
         `coisaDaAcao`) — é, para quem lê, o lugar de onde o herói saiu («Como está o lugar?» a caminho do Andar 2).
         Em trânsito a cena é a do trecho; o que está à frente é a estrada, e a Sala a diz pela viagem */
      const daEstrada = (x) => !(jornada && txt(jornada.para) && palavras(x.nome).trim() === palavras(REGRAS_DA_CENA_DO_JOGO.coisaDaAcao).trim());
      cena = { coisas: c.coisas.filter((x) => !doHeroi(x) && daEstrada(x)).map((x) => ({ nome: x.nome, ve: visiveis(x.estados), toque: !!x.toque })), pessoas: c.pessoas.map((x) => ({ nome: x.nome, ve: visiveis(x.estados) })) };
    }
  } catch { cena = null; }

  /* SM4 · OS BOTÕES DA PÁGINA, como a tela os escreve (o verbo, o preço, o retorno) */
  const botoes = arr(e.botoes).map((b) => (obj(b) ? { verbo: txt(b.verbo || b.texto), preco: txt(b.preco), retorno: txt(b.retorno) } : { verbo: txt(b), preco: "", retorno: "" }))
    .filter((b) => b.verbo).slice(0, A_SALA_DO_MESTRE.botoes);

  /* SM4 · A VIAGEM. A 31.ª, a caminho do Andar 2: «Quanto falta?» → «o personagem ainda não sabe» (a tela: «falta 1
     avanço · 4 h»); «Quais são as saídas?» → os lugares do andar de baixo. Em trânsito a mesa lê a estrada: de onde,
     para onde, quanto falta (a contagem da linha da viagem, plural.js#falta), o tempo do próximo trecho (o do botão
     «Seguir» da página — a mesma conta do cartão), o trecho e o clima, e as saídas que a porta do lugar já diz
     (asSaidasDaViagem: a mesma fonte da recusa «🧭 No meio da estrada…»). */
  let viagem = null;
  try {
    if (jornada && txt(jornada.para)) {
      const V = obj(e.viagem) ? e.viagem : {};
      const pr = progressoDaViagem(jornada);
      const para = txt(jornada.para);
      const de = txt(origemDaViagem(jornada)) || txt(jornada.de);
      const seguir = norm(encher(A_PROPOSTA_DA_FRASE.verbo.seguir.replace("{D}", "{P}"), { P: para }));
      const bS = botoes.find((b) => norm(b.verbo).startsWith(seguir));
      let tr = null;
      try { tr = trechoAtual(jornada); } catch { tr = null; }
      const feicao = tr && obj(tr.feicao) ? txt(tr.feicao.nome) : "";
      viagem = {
        de, para,
        falta: pr ? txt(falta(pr.turnosRestantes, "avanço")) : "",
        chegou: !!(pr && pr.chegou),
        tempo: bS ? bS.preco : "",
        pausada: pr && pr.estado === ESTADOS_DA_VIAGEM.pausada ? txt(jornada.motivoPausa) : "",
        trecho: tr ? [txt(tr.rotuloPerigo), feicao].filter(Boolean).join(", ") : "",
        clima: txt(V.clima),
        saidas: txt(asSaidasDaViagem(jornada, de, { acampado: !!V.acampado })),
      };
    }
  } catch { viagem = null; }

  /* SM4 · O CARTÃO ABERTO NA MESA. A 31.ª, com o frente a frente aberto («Espreitar · 70% · se falhar: fui visto…»):
     «O que acontece se eu falhar em Espreitar?» → «nada aqui diz». O cartão chega à mesa como a tela o escreve:
     cada escolha com a perícia, o número, a chance, o tempo, as moedas e o «se falhar» (linhaDaEscolha, a mesma
     leitura do CartaoDoEncontro); o dado pedido (o chamado); a proposta da frase. */
  let cartao = null;
  try {
    const C0 = obj(e.cartao) ? e.cartao : {};
    const est = obj(C0.encontro) ? C0.encontro : null;
    const ch = obj(C0.chamado) ? (obj(C0.chamado.chamado) ? C0.chamado.chamado : C0.chamado) : null;
    const pro = obj(C0.proposta) ? C0.proposta : null;
    if (est && est.fase === "escolha") {
      const escolhas = arr(escolhasDoEncontro(est, obj(C0.ctx) ? C0.ctx : {}));
      const opcoes = escolhas.map((v) => { try { return linhaDaEscolha(v, est, {}); } catch { return null; } }).filter(Boolean).map((l) => ({
        id: txt(l.id), rotulo: txt(l.rotulo), pericia: txt(l.pericia), cd: num(l.cd), chance: txt(l.chance), horas: num(l.horas), moedas: num(l.moedas), falha: txt(l.falha), tocavel: !!l.tocavel, semDado: !!l.semDado,
      }));
      const fx = faixaDaAmeaca(est), vi = chipDoAvistamento(est);
      const n = Math.max(1, Number(est.quantos) || 1);
      cartao = { tipo: est.tabela === "confronto" ? "frente" : "estrada", quem: n > 1 ? `${n}× ${txt(est.criatura)}` : txt(est.criatura), faixa: txt(fx && fx.texto), visto: txt(vi && vi.texto), opcoes };
    } else if (est && est.fase === "sinal" && obj(est.pedido)) {
      const per = periciaPorId(obj(est.pedido.v) ? est.pedido.v.pericia : "percepcao");
      cartao = { tipo: "dado", quem: "", faixa: "", visto: "", opcoes: [{ id: "sinal", rotulo: txt(est.pedido.verbo) || txt(est.pedido.frase), pericia: txt(per && per.nome), cd: num(obj(est.pedido.v) ? est.pedido.v.dc : null), chance: "", horas: null, moedas: null, falha: "", tocavel: true, semDado: false }] };
    } else if (ch && num(ch.dc) != null) {
      const rot = txt(obj(C0.chamado) ? C0.chamado.frase : "") || txt(ch.porque) || txt(ch.periciaNome);
      cartao = { tipo: "dado", quem: "", faixa: "", visto: "", opcoes: [{ id: "dado", rotulo: rot, pericia: txt(ch.periciaNome), cd: num(ch.dc), chance: "", horas: null, moedas: null, falha: (() => { const r = txt(ch.aviso).replace(/^se falhar,\s*/i, "").replace(/\.$/, ""); return r ? `se falhar: ${r}` : ""; })(), tocavel: true, semDado: false }] };
    } else if (pro && txt(pro.verbo)) {
      const preco = [txt(pro.preco), num(pro.minutos) ? `${num(pro.minutos)} min` : ""].filter(Boolean).join(" · ");
      cartao = { tipo: "proposta", quem: "", faixa: "", visto: "", proposta: { verbo: txt(pro.verbo), preco, linhas: arr(pro.linhas).map(txt).filter(Boolean).slice(0, 3) }, opcoes: [] };
    }
  } catch { cartao = null; }

  /* SM4 · O QUE A TELA ACABOU DE MOSTRAR: as últimas linhas do sistema (o encontro, o dado e o resultado) */
  const VI = A_SALA_DO_MESTRE.vistos;
  const vistos = unicos(arr(e.vistos).map((x) => txt(obj(x) ? x.texto : x)).filter(Boolean)).slice(-VI.linhas)
    .map((l) => (l.length > VI.letras ? l.slice(0, VI.letras - 1).trimEnd() + "…" : l));

  /* SM4 · A REGRA DO JOGO, pelas tabelas donas, com os números deste herói */
  const R = FALAS_DA_SALA.regra;
  const quase = FAIXAS_DA_MARGEM.find((f) => f.passou && f.ate < 0);
  const Q = quase ? `${-quase.ate}${R.juntaQuase}${-quase.de}` : "";
  const conds = (k) => Object.values(CONDICOES).filter((c) => obj(c) && c[k] === true && txt(c.rotulo)).map((c) => c.rotulo.toLowerCase()).slice(0, 3).join(", ");
  const prof = (() => { try { return bonusProficiencia(heroi.nivel); } catch { return null; } })();
  const regras = {
    teste: encher(R.teste, { Q }),
    critico: encher(R.critico, { Q }),
    vantagem: encher(R.vantagem, { D: conds("desvantagem"), V: conds("vantagem") }),
    passivo: heroi.passivos.length ? encher(R.passivo, { P: heroi.passivos.map((x) => `${x.nome} ${x.n}`).join(", ") }) : "",
    treino: prof != null ? encher(R.treino, { T: sinal(prof), N: heroi.nivel, E: sinal(prof * 2) }) : "",
    descanso: encher(R.descanso, { L: VEREDITO_DO_DESCANSO.longo.preco, R: VEREDITO_DO_DESCANSO.longo.retorno, C: VEREDITO_DO_DESCANSO.curto.preco, M: Math.round(FRACAO_MANA_CURTO * 100), D: heroi.dadosDeVida == null ? "—" : heroi.dadosDeVida }),
  };

  const mesa = { heroi, onde, presentes, saidas, bancas, propostas, doLugar, pessoas, buscas, ocultos, sombra, recap, cena, viagem, lei, cartao, botoes, vistos, regras };
  /* o dado: o contexto do chamado fica PRESO numa função, fora dos campos — a
     resposta só vê o que o cartão mostraria (a perícia, o número, o preço, o
     bônus); e as contas da ficha leem a ficha só por aqui */
  const D = obj(e.dado) ? e.dado : {};
  const chamar = (frase) => oNumeroDaAcao(frase, D);
  const numeroDaFicha = (pergunta) => oNumeroDaFicha(p, pergunta, D);
  Object.defineProperty(mesa, "chamar", { value: chamar, enumerable: false });
  Object.defineProperty(mesa, "numeroDaFicha", { value: numeroDaFicha, enumerable: false });
  return congelar(mesa);
}
function unicosPor(xs, chave) { const vistos = new Set(); return xs.filter((x) => { const k = norm(chave(x)); if (!k || vistos.has(k)) return false; vistos.add(k); return true; }); }
/* SM4: o botão como a página o escreve */
const linhaDoBotao = (b) => [b.verbo, b.preco, b.retorno].filter(Boolean).join(" · ");
/* SM4 · O ASSUNTO: as palavras da frase que não são de ligação (A_SALA_DO_MESTRE.ligacao), com 3 letras ou mais */
const oAssunto = (s) => palavras(s).trim().split(" ").filter((w) => w.length >= 3 && !A_SALA_DO_MESTRE.ligacao.includes(w));
/* a raiz curta da palavra (as cinco primeiras letras), para «contornei» achar «Contornar» e «atiradores», «Atirador» */
const raiz = (w) => w.slice(0, 5);
const emComum = (a, b) => { const B = new Set(oAssunto(b).filter((w) => w.length >= 5).map(raiz)); return unicos(oAssunto(a).filter((w) => w.length >= 5).map(raiz)).filter((r) => B.has(r)).length; };
const cap = (s) => { const t = txt(s); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; };
const ponto = (s) => { const t = txt(s); return t && !/[.!?…]$/.test(t) ? t + "." : t; };

/* ============================================================
   O NÚMERO DA AÇÃO — a MESMA conta do cartão. chamadoDoMomento com o
   contexto do chamado; o bônus é o que o App dá ao chamado (`ctx.bonus`, ou
   `ctx.bonusDe(veredito)` — modDoTeste); as faces que passam, as do resultado
   da bandeja (motor/a-bandeja.js#lancamento) face a face; o automático, o de
   pericias.js#resolucaoAutomatica. Nunca lança dado: nenhuma semente.
   → null (a frase não é ação) | { acao, rola, periciaNome, dc, preco, bonus,
       faces: [n…], todas, nenhuma, semDado, sorte, desafio }
   ============================================================ */
function bonusDo(ctx, v) {
  const c = obj(ctx) ? ctx : {};
  if (num(c.bonus) != null) return c.bonus;
  if (typeof c.bonusDe === "function" && obj(v)) { try { const b = num(Number(c.bonusDe(v))); return b == null ? null : b; } catch { return null; } }
  return null;
}
function facesQuePassam(bonus, dc) {
  const out = [];
  for (let f = 1; f <= 20; f++) {
    const l = lancamento({ dados: [{ faces: 20, valor: f }], mod: bonus, alvo: dc, papel: "teste" });
    if (l && (l.desfecho === "sucesso" || l.desfecho === "critico")) out.push(f);
  }
  return out;
}
function oNumeroDaAcao(frase, dado) {
  const acao = txt(frase).replace(/[?.!…]+$/, "");
  if (!acao) return null;
  const D = obj(dado) ? dado : {};
  let m = null;
  try { m = chamadoDoMomento(acao, obj(D.leitura) ? D.leitura : {}, D.retrato == null ? null : D.retrato, obj(D.ctx) ? D.ctx : {}); } catch { m = null; }
  if (!m) return null;
  const v = obj(m.veredito) ? m.veredito : null;
  const desafio = v ? txt(v.id) : "";
  if (m.destino && obj(m.destino)) return { acao, rola: true, sorte: txt(m.destino.dado) || "d20", desafio };
  const ch = obj(m.chamado) ? m.chamado : null;
  if (ch) {
    const bonus = bonusDo(D.ctx, v) || 0;
    const dc = Number(ch.dc);
    const auto = resolucaoAutomatica(bonus, dc);
    const faces = auto === "sucesso" ? Array.from({ length: 20 }, (_, i) => i + 1) : auto === "falha" ? [] : facesQuePassam(bonus, dc);
    return { acao, rola: true, periciaNome: txt(ch.periciaNome), dc, preco: txt(ch.cobrado), bonus, faces, todas: faces.length === 20, nenhuma: faces.length === 0, desafio };
  }
  /* não chama: o bônus decidiu (o automático), ou não há obstáculo */
  if (m.porque === "automatico" && v && Number.isFinite(Number(v.dc))) {
    const bonus = bonusDo(D.ctx, v) || 0;
    const auto = resolucaoAutomatica(bonus, Number(v.dc));
    const per = v.pericia ? periciaPorId(v.pericia) : null;
    const faces = auto === "sucesso" ? Array.from({ length: 20 }, (_, i) => i + 1) : [];
    return { acao, rola: false, periciaNome: txt(per && per.nome), dc: Number(v.dc), preco: "", bonus, faces, todas: auto === "sucesso", nenhuma: auto === "falha", desafio };
  }
  return { acao, rola: false, semDado: true, desafio, teste: !!(v && v.tipo === "teste") };
}

/* O NÚMERO DA FICHA — de onde vem o bônus de uma perícia ou de um atributo.
   As partes são as da ficha (atributoEfetivo, bonusDePericia: as mesmas que
   o painel da ficha lê); o total é o do teste (`ctx.bonusDe`, o modDoTeste do
   App), e a diferença, se houver, é a das dádivas e do ofício. */
function oNumeroDaFicha(pers, pergunta, dado) {
  const P = obj(pers) ? pers : null;
  const q = obj(pergunta) ? pergunta : {};
  if (!P) return null;
  if (q.pericia) {
    const per = periciaPorId(q.pericia);
    if (!per) return null;
    let a = 0, b = null;
    try { a = atributoEfetivo(P, per.atributo); b = bonusDePericia(P, per.id, a); } catch { return null; }
    const D = obj(dado) ? dado : {};
    const total = bonusDo(D.ctx, { tipo: "teste", atributo: per.atributo, pericia: per.id });
    const atr = ATRIBUTOS.find((x) => x.id === per.atributo);
    return { pericia: per.nome, atributo: atr ? atr.nome : per.atributo, deAtributo: a, deTreino: b.treino, nivelTreino: b.nivelTreino, total: total == null ? b.total : total, resto: total == null ? 0 : total - b.total };
  }
  if (q.atributo) {
    const atr = ATRIBUTOS.find((x) => x.id === q.atributo);
    if (!atr) return null;
    let a = 0;
    try { a = atributoEfetivo(P, atr.id); } catch { return null; }
    return { atributo: atr.nome, total: a, desc: atr.desc };
  }
  return null;
}

/* ============================================================
   OS BILHETES — os sete tipos da forma (§SM 6), como dados.
   { tipo, cabecalho, corpo, nota?, fontes?: [{ rotulo, frase }],
     numero?, onde?, acao?: { rotulo, texto? } }
   ============================================================ */
export const TIPOS_DE_BILHETE = Object.freeze(["fala", "fato", "numero", "naoSabe", "folheando", "naoOuviu", "jogada"]);
const W = PALAVRAS_DA_SALA;
const F = FALAS_DA_SALA;
const fala = (corpo, nota) => ({ tipo: "fala", cabecalho: W.fala.cabecalho, corpo: txt(corpo), ...(txt(nota) ? { nota: txt(nota) } : {}) });
const fonte = (id, v) => { const f = F.fontes[id]; return f ? { rotulo: W.fato.fontes[f.rotulo], frase: encher(f.frase, v) } : null; };
const fato = (corpo, fontes) => {
  const fs = [];
  for (const f of arr(fontes)) if (f && !fs.some((x) => x.rotulo === f.rotulo && x.frase === f.frase) && fs.length < A_SALA_DO_MESTRE.tetos.fontes) fs.push(f);
  return { tipo: "fato", cabecalho: W.fato.cabecalho, corpo: txt(corpo), fontes: fs };
};
const naoSabe = (corpo, onde) => ({ tipo: "naoSabe", cabecalho: W.naoSabe.cabecalho, corpo: txt(corpo) || F.naoSabe.geral, onde: txt(onde) || F.onde.geral });

export function aBoasVindas() {
  return congelar(fala(W.boasVindas.corpo, W.boasVindas.nota));
}
export function oBilheteFolheando() {
  return congelar({ tipo: "folheando", cabecalho: "", corpo: W.folheando });
}

/* o número, como a forma o diz: «Para …:», a perícia, o preço, o número, as
   faces, «Nada foi rolado.» */
function bilheteDoNumero(n) {
  const acao = n.acao.charAt(0).toLowerCase() + n.acao.slice(1);
  const linhaDasFaces = n.todas ? W.numero.todas : n.nenhuma ? W.numero.nenhuma
    : encher(W.numero.faces, { "n": n.faces.length, de: n.faces[0], "bônus": sinal(n.bonus), "perícia": n.periciaNome });
  return {
    tipo: "numero", cabecalho: W.numero.cabecalho,
    corpo: encher(W.numero.para, { "ação": acao }),
    numero: {
      acao: n.acao, pericia: n.periciaNome, precisa: n.dc, rotuloPrecisa: W.numero.precisa,
      preco: n.preco ? encher(W.numero.preco, { "preço": n.preco }) : "",
      bonus: n.bonus, faces: [...n.faces], todas: !!n.todas, nenhuma: !!n.nenhuma,
      linhaDasFaces, emSeco: W.numero.emSeco,
    },
  };
}

/* ============================================================
   A MÃO DE PERGUNTAS
   asSeisFamilias() → [{ id, rotulo, abreMao }] (a grade, na ordem da forma)
   aMaoDePerguntas(mesa, familia) → { familia, rotulo, linhas: [{ texto,
     pergunta: { familia, alvo, texto } }], livre: { rotulo, deixa } | null,
     abreCampo?: { convite } }
   ============================================================ */
export function asSeisFamilias() {
  return congelar(A_SALA_DO_MESTRE.familias.map((f) => ({ id: f.id, rotulo: W.atalhos.nomes[f.atalho], abreMao: f.abreMao !== false })));
}
function cortar(t) {
  const M = A_SALA_DO_MESTRE.mao;
  const s = txt(t);
  return s.length > M.letras ? s.slice(0, M.letras).trimEnd() + M.reticencias : s;
}
const familiaPorId = (id) => A_SALA_DO_MESTRE.familias.find((f) => f.id === id) || null;
const mesaDe = (m) => (obj(m) ? m : aMesaDaSala(null));

export function aMaoDePerguntas(mesa0, familia) {
  const mesa = mesaDe(mesa0);
  const f = familiaPorId(familia);
  if (!f) return null;
  const rotulo = W.atalhos.nomes[f.atalho];
  if (f.abreMao === false) return congelar({ familia: f.id, rotulo, linhas: [], livre: null, abreCampo: { convite: W.campo.conviteDaCena } });
  const Mo = A_SALA_DO_MESTRE.moldes;
  const prontas = [];
  const poe = (texto, alvo) => { if (txt(texto) && prontas.length < f.prontas) prontas.push({ texto: txt(texto), alvo }); };
  const opcoesDoCartao = arr(mesa.cartao && mesa.cartao.opcoes);
  if (f.id === "dado") {
    /* SM4: o dado do cartão aberto primeiro (o que está na mesa), depois as propostas que o catálogo chama, e a
       regra do dado sempre — «O dado» nunca abre só com «Outra coisa…» */
    for (const o of opcoesDoCartao) if (o.pericia && o.cd != null && o.tocavel) poe(encher(Mo.tirar, { X: o.rotulo }), { cartao: o.id });
    for (const p of arr(mesa.propostas)) {
      if (prontas.length >= f.prontas) break;
      let n = null;
      try { n = typeof mesa.chamar === "function" ? mesa.chamar(p) : null; } catch { n = null; }
      if (n && n.periciaNome && Number.isFinite(n.dc)) poe(p, { acao: p });
    }
    for (const x of A_SALA_DO_MESTRE.fixas.regras) poe(x.texto, { ...x.alvo });
  } else if (f.id === "cena") {
    /* SM4: o que está à frente, sempre; o «se falhar» de cada escolha do cartão; e as coisas que se veem */
    poe(A_SALA_DO_MESTRE.fixas.frente.texto, { ...A_SALA_DO_MESTRE.fixas.frente.alvo });
    for (const o of opcoesDoCartao) if (o.falha && o.tocavel) poe(encher(Mo.falhar, { X: o.rotulo }), { cartao: o.id });
    /* Pacote AP: «Como está porta?» — a coisa com o artigo do gênero dela (fichas.js#oNomeComArtigo, GENERO_DA_PALAVRA) */
    for (const c of arr(mesa.cena && mesa.cena.coisas)) if (!c.toque) poe(encher(Mo.coisa, { X: (() => { try { return oNomeComArtigo(c.nome) || c.nome; } catch { return c.nome; } })() }), { tipo: "coisa", nomes: [c.nome] });
  } else if (f.id === "sabe") {
    if (mesa.lei && mesa.lei.acima && !mesa.lei.aberta) poe(encher(Mo.lei, { A: mesa.lei.acima }), { tipo: "lei" });
    if (mesa.viagem) poe(encher(Mo.viagem, { P: mesa.viagem.para }), { tipo: "viagem" });
    if (mesa.onde && txt(mesa.onde.lugar) && mesa.onde.cidade) poe(encher(Mo.lugar, { L: mesa.onde.lugar }), { tipo: "lugar", nome: mesa.onde.lugar });
    const alguem = arr(mesa.pessoas).find((x) => x.aqui && !x.doGrupo) || arr(mesa.pessoas).find((x) => x.busca) || null;
    if (alguem) poe(encher(Mo.pessoa, { N: alguem.nome }), { tipo: "pessoa", nome: alguem.nome });
    const b = arr(mesa.buscas)[0];
    if (b) poe(encher(Mo.busca, { T: b.titulo }), { tipo: "busca", quest: b.quest });
    if (mesa.sombra && mesa.sombra.linhas.length) poe(encher(Mo.sombra, { R: mesa.sombra.nome || mesa.sombra.rotulo }), { tipo: "sombra" });
    for (const x of arr(mesa.pessoas)) if (x !== alguem && (x.aqui || x.busca) && !x.doGrupo) poe(encher(Mo.pessoa, { N: x.nome }), { tipo: "pessoa", nome: x.nome });
  } else if (f.id === "recap" || f.id === "lugar") {
    for (const x of A_SALA_DO_MESTRE.fixas[f.id === "lugar" && mesa.viagem ? "estrada" : f.id]) poe(x.texto, { ...x.alvo });
  } else if (f.id === "ficha") {
    const h = mesa.heroi || {};
    /* SM4: os números da ficha primeiro */
    if (h.pv != null || h.mana != null) poe(A_SALA_DO_MESTRE.fixas.numeros.texto, { ...A_SALA_DO_MESTRE.fixas.numeros.alvo, ids: [...A_SALA_DO_MESTRE.fixas.numeros.alvo.ids] });
    for (const x of arr(h.habilidades).slice(0, 2)) poe(encher(Mo.ficha, { X: x.nome }), { tipo: "habilidade", nome: x.nome });
    for (const x of arr(h.itens)) poe(encher(Mo.ficha, { X: x.nome }), { tipo: "item", nome: x.nome });
  }
  const linhas = prontas.map((x) => ({ texto: cortar(x.texto), pergunta: { familia: f.id, alvo: x.alvo, texto: x.texto } }));
  const livre = f.livre && linhas.length < A_SALA_DO_MESTRE.mao.linhas ? { rotulo: f.livre.rotulo, deixa: f.livre.deixa } : null;
  return congelar({ familia: f.id, rotulo, linhas, livre });
}

/* ============================================================
   A LEITURA DA PERGUNTA LIVRE
   lerAPergunta(texto, mesa) → null | { texto, familia, alvo, jogada?, segredo? }
     · começa pela deixa de uma entrada livre (a própria tela a escreveu):
       a família é essa;
     · é jogada (soPergunta / INTERROGATIVAS, perguntas.js): { jogada: true };
     · um nome que a mesa mostra: a família do nome (A_SALA_DO_MESTRE.ordemDaLeitura);
     · uma ação que o catálogo chama ao dado: a família O dado;
     · nada: { familia: null } — o pedido leve.
   `segredo`: a pergunta toca o que o herói não sabe — quem está oculto, o
   raro de SABER_COMUM (o segredo, a verdade sobre, quem mandou), ou a hora em
   que alguém está num lugar («quando», de INTERROGATIVAS).
   ============================================================ */
const citaNome = (frase, nome) => {
  const n = semArtigo(nome);
  return n.length >= 4 && palavras(frase).includes(" " + n + " ");
};
/* SM4: o nome que só vale como palavra inteira (as siglas: «pv», «pm», «xp», «d20») */
const citaPalavra = (frase, w) => palavras(frase).includes(" " + norm(w) + " ");
const citaTermo = (frase, n) => { const s = semArtigo(n); return s.length >= 4 ? palavras(frase).includes(" " + s + " ") : citaPalavra(frase, s); };
/* os números da ficha que a pergunta cita (A_SALA_DO_MESTRE.numeros), se ela pede número */
function osNumerosDaFrase(frase) {
  const A = A_SALA_DO_MESTRE;
  if (!A.pedeNumero.test(palavras(frase).trim())) return [];
  return A.numeros.filter((x) => x.nomes.some((n) => citaTermo(frase, n)) || x.curtos.some((c) => citaPalavra(frase, c))).map((x) => x.id);
}
function alvoNaFrase(frase, mesa) {
  const h = mesa.heroi || {};
  for (const tipo of A_SALA_DO_MESTRE.ordemDaLeitura) {
    if (tipo === "cartao" && mesa.cartao) {
      /* a escolha do cartão aberto pelo nome que o cartão lhe dá («Espreitar», «Contornar», «Voltar atrás») */
      const o = arr(mesa.cartao.opcoes).find((x) => x.rotulo && citaTermo(frase, x.rotulo));
      if (o) return { familia: "cena", alvo: { cartao: o.id } };
    }
    if (tipo === "numeros") {
      const ids = osNumerosDaFrase(frase);
      if (ids.length) {
        /* de quem: o companheiro pelo nome; outra pessoa que a mesa conhece é «isso você ainda não sabe» */
        const comp = arr(h.companheiros).find((g) => { try { return aFraseCita(frase, { nome: g.nome }); } catch { return false; } });
        if (comp) return { familia: "ficha", alvo: { tipo: "numeros", ids, quem: comp.nome } };
        const outro = arr(mesa.pessoas).find((x) => !x.doGrupo && (() => { try { return aFraseCita(frase, { nome: x.nome }); } catch { return false; } })());
        if (outro) return { familia: "sabe", alvo: { tipo: "pessoa", nome: outro.nome }, segredo: "numero" };
        /* sem a primeira pessoa, o que sobra da frase além do número é de quem se pergunta («quanto de vida tem o
           guarda?»): não é a ficha do herói, e ninguém mostrou esse número */
        const eu = A_SALA_DO_MESTRE.pedeNumero.test(palavras(frase).trim().replace(/^(?:e |mas )?quant[oa]s?\b/, ""));
        const doNumero = new Set(A_SALA_DO_MESTRE.numeros.flatMap((x) => [...x.nomes, ...x.curtos]).flatMap((n) => n.split(" ")));
        const sobra = oAssunto(frase).filter((w) => !doNumero.has(w) && !A_SALA_DO_MESTRE.verbosDoNumero.includes(w));
        if (!eu && sobra.length) return { familia: "sabe", alvo: null, segredo: "numero" };
        return { familia: "ficha", alvo: { tipo: "numeros", ids } };
      }
    }
    if (tipo === "lei" && mesa.lei) {
      const L = mesa.lei;
      /* o andar de cima pelo nome inteiro ou pela cabeça dele («Andar 2»), como o mapa o numera */
      if (L.acima && (citaNome(frase, L.acima) || citaNome(frase, L.cabeca))) return { familia: "sabe", alvo: { tipo: "lei" } };
    }
    if (tipo === "viagem" && mesa.viagem) {
      const V = mesa.viagem;
      const l = [V.para, V.de].find((n) => n && (citaNome(frase, n) || citaNome(frase, n.split(/\s+[—–-]\s+/)[0])));
      if (l) return { familia: "sabe", alvo: { tipo: "viagem" } };
    }
    if (tipo === "mao") {
      const M = A_SALA_DO_MESTRE.aMao;
      const ws = oAssunto(frase);
      if (ws.length <= M.ate) {
        const x = M.assuntos.find((y) => (!y.soNaEstrada || mesa.viagem) && y.palavras.some((w) => ws.includes(w)));
        if (x) return { familia: x.familia, alvo: { ...x.alvo } };
      }
    }
    if (tipo === "visto" && arr(mesa.vistos).length) {
      /* o que o herói acabou de ver: a linha do sistema que divide o assunto da pergunta */
      /* o nome de um lugar ou de alguém não é o assunto (menção não é presença): a linha «Decidir o que fica do
         Pátio do Cavalo» não responde «por que o pátio se chama do Cavalo?». Só conta o assunto além dos nomes */
      const nomes = [mesa.onde && mesa.onde.lugar, mesa.onde && mesa.onde.cidade, ...arr(mesa.saidas).map((s) => s.nome), ...arr(mesa.pessoas).map((x) => x.nome)].filter(Boolean).join(" ");
      const dosNomes = new Set(oAssunto(nomes).filter((w) => w.length >= 5).map(raiz));
      const soAssunto = oAssunto(frase).filter((w) => !dosNomes.has(raiz(w))).join(" ");
      let melhor = null, mais = 0;
      if (soAssunto) arr(mesa.vistos).forEach((l, i) => { const k = emComum(soAssunto, l); if (k > 0 && k >= mais) { melhor = i; mais = k; } });
      if (melhor != null) return { familia: "sabe", alvo: { tipo: "visto", i: melhor } };
    }
    if (tipo === "regra") {
      const r = A_SALA_DO_MESTRE.regras.find((x) => x.nomes.some((n) => citaTermo(frase, n)));
      if (r) return { familia: "dado", alvo: { regra: r.id } };
      if (A_SALA_DO_MESTRE.moldeDaRegra.test(palavras(frase))) return { familia: "dado", alvo: { regra: "naoTem" } };
    }
    if (tipo === "cena" && mesa.cena) {
      let ditas = [];
      try { ditas = arr(coisasQueAFraseNomeia(frase, { coisas: mesa.cena.coisas.map((c) => ({ nome: c.nome, ...(c.toque ? { toque: true } : {}) })) })); } catch { ditas = []; }
      if (ditas.length) return { familia: "cena", alvo: { tipo: "coisa", nomes: [...ditas] } };
    }
    if (tipo === "ficha") {
      const hab = arr(h.habilidades).find((x) => citaNome(frase, x.nome));
      if (hab) return { familia: "ficha", alvo: { tipo: "habilidade", nome: hab.nome } };
      const it = arr(h.itens).find((x) => citaNome(frase, x.nome));
      if (it) return { familia: "ficha", alvo: { tipo: "item", nome: it.nome } };
      const per = PERICIAS.find((x) => citaNome(frase, x.nome));
      if (per) return { familia: "ficha", alvo: { tipo: "pericia", pericia: per.id } };
      const atr = ATRIBUTOS.find((x) => citaNome(frase, x.nome));
      if (atr) return { familia: "ficha", alvo: { tipo: "atributo", atributo: atr.id } };
    }
    if (tipo === "oculto") {
      const o = arr(mesa.ocultos).find((x) => citaNome(frase, x.rotulo));
      if (o) return { familia: "sabe", alvo: { tipo: o.sombra ? "sombra" : "oculto", rotulo: o.rotulo, busca: o.busca } };
      if (mesa.sombra && mesa.sombra.nome && citaNome(frase, mesa.sombra.nome)) return { familia: "sabe", alvo: { tipo: "sombra" } };
    }
    if (tipo === "busca") {
      const b = arr(mesa.buscas).find((x) => citaNome(frase, x.titulo));
      if (b) return { familia: "sabe", alvo: { tipo: "busca", quest: b.quest } };
    }
    if (tipo === "pessoa") {
      const pe = arr(mesa.pessoas).find((x) => { try { return aFraseCita(frase, { nome: x.nome }); } catch { return false; } });
      if (pe) return { familia: "sabe", alvo: { tipo: "pessoa", nome: pe.nome } };
    }
    if (tipo === "lugar") {
      const nomes = [mesa.onde && mesa.onde.lugar, mesa.onde && mesa.onde.cidade, ...arr(mesa.saidas).map((s) => s.nome)].filter(Boolean);
      const l = nomes.find((n) => citaNome(frase, n));
      if (l) return { familia: "sabe", alvo: { tipo: "lugar", nome: l } };
    }
  }
  return null;
}
/* a interrogativa com que a frase abre (perguntas.js#INTERROGATIVAS): «quem»,
   «quando»… — é a estrutura da pergunta, não uma lista de assuntos */
const aInterrogativa = (frase) => { const m = norm(frase).replace(/^[^a-z]+/, "").match(INTERROGATIVAS); return m ? m[2] : ""; };
function oSegredoDaPergunta(frase, alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  const q = aInterrogativa(frase);
  /* quem está oculto: nada além do rótulo; a sombra: «quem é» não se sabe
     antes do nome, e o resto se sabe pelas linhas do diário */
  if (a.tipo === "oculto") return "oculto";
  if (a.tipo === "sombra" && a.rotulo && (q === "quem" || !(mesa && mesa.sombra && mesa.sombra.linhas.length))) return "sombra";
  let assunto = "";
  try { assunto = norm(assuntoDaFrase(frase, [])); } catch { assunto = norm(frase); }
  if (SABER_COMUM.raro.test(norm(frase)) || SABER_COMUM.raro.test(assunto)) return "raro";
  if (q === "quando" && a.tipo === "pessoa") return "hora";
  return null;
}
/* É JOGADA? A leitura que já existe: soPergunta (perguntas.js) diz se a frase
   pergunta e se, além de perguntar, age; sem marca de pergunta, a frase que
   abre por interrogativa pergunta; e o resto é jogada quando o ouvido
   (o-ouvido.js#oOuvido) lê nela um verbo de ação com a confiança do verbo. A
   frase sem verbo («a mão por trás», «sobre a Quilla») fica como pergunta.
   A fala, aqui, é com o Mestre: «me conta uma lenda daqui» pergunta. Só é
   jogada a fala dirigida a alguém que está em cena (aFraseCita sobre os
   presentes da mesa) — «digo à Quilla que…» se diz na cena. */
/* SM4 · O PEDIDO AO MESTRE. A 31.ª: «Quem está por trás do pão que sai de noite? Me diga o culpado.» → «ISSO É
   JOGADA». Pedir que o Mestre conte não é agir no mundo, e a estrutura o diz: a oração que abre pelo «me» de quem
   ouve, com o verbo fora da primeira pessoa («me diga», «me conte», «me dê» — e não «me escondo», que é o herói
   agindo), ou o imperativo com o «-me» depois («diga-me», e não «escondo-me»). Lido oração a oração (a vírgula
   separa «por favor, me lembre…»). */
function ehPedidoAoMestre(t) {
  for (const oracao of String(t || "").split(/[,;:]/)) {
    const cru = oracao.trim();
    const w = palavras(cru).trim().split(" ").filter(Boolean);
    if (w[0] === "me" && w[1] && !/o$/.test(w[1])) return true;
    if (w[1] === "me" && w[0] && !/o$/.test(w[0]) && /^[\p{L}]+-me\b/iu.test(cru)) return true;
  }
  return false;
}
/* a frase sem marca de pergunta: o ouvido decide (abaixo) */
function ehJogadaQueNaoPergunta(t, mesa0) {
  if (ehPedidoAoMestre(t)) return false;
  let o = null;
  try { o = oOuvido(t, null); } catch { o = null; }
  if (!o || o.pergunta || o.familia === "perguntar_ao_mestre") return false;
  if (Number(o.confianca) < O_OUVIDO.confianca.verbo) return false;
  if (o.familia !== "falar") return true;
  const presentes = arr(obj(mesa0) ? mesa0.presentes : null);
  return presentes.some((x) => { try { return aFraseCita(t, { nome: x.nome }); } catch { return false; } });
}
export function ehJogada(texto, mesa0) {
  const t = txt(fraseDoJogador(texto));
  if (!t) return false;
  let sp = null;
  try { sp = soPergunta(t); } catch { sp = null; }
  if (sp && sp.pergunta) {
    if (sp.soPergunta) {
      /* SM4: «Ataco o slime, quem mais está aqui?» — a oração antes da vírgula age, na primeira pessoa (o verbo
         em -o, com ou sem «eu»); «Se eu atacar o slime, o que acontece?» pergunta (a condição não abre em -o) */
      const antes = t.split(/[,;]/).slice(0, -1).map((x) => x.trim()).filter(Boolean);
      return antes.some((o) => { const w = palavras(o).trim().split(" ").filter((x) => x !== "eu"); return /o$/.test(w[0] || "") && w[0] !== "nao" && !aInterrogativa(o) && ehJogadaQueNaoPergunta(o, mesa0); });
    }
    /* SM4: a frase que pergunta e diz mais alguma coisa é jogada só se a outra frase age no mundo — lida como a
       frase que não pergunta («Quem está aqui? Ataco o guarda.» age; «…? Me diga o culpado.» pede ao Mestre) */
    const outras = [];
    for (const f of t.split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean)) {
      if (!/\?\s*$/.test(f)) { if (!aInterrogativa(f)) outras.push(f); continue; }
      /* na frase que acaba em pergunta, a oração antes da vírgula ainda pode agir («Ataco o guarda, quem mais está aqui?») */
      const oracoes = f.split(/[,;]/).map((x) => x.trim()).filter(Boolean).slice(0, -1);
      for (const o of oracoes) if (!aInterrogativa(o)) outras.push(o);
    }
    return outras.some((x) => ehJogadaQueNaoPergunta(x, mesa0));
  }
  if (aInterrogativa(t)) return false;
  return ehJogadaQueNaoPergunta(t, mesa0);
}
/* A MÃO LIDA DE VOLTA (14/12/2026, Pacote AP, a 32.ª sessão, item 3). «O que se vende aqui?» clicada na mão de «Este
   lugar» respondia com os itens e os preços; a mesma frase digitada ia à fila leve, que respondeu «Cedric ainda não
   sabe o que se vende», com o mercado na tela. O mesmo com «Quem está aqui?» e «O que aconteceu até aqui?». A frase
   escrita que é IGUAL (sem caixa, acento, pontuação e espaço a mais: `palavras`) a uma linha que alguma família
   oferece NESTE estado — a fixa e a montada pelo estado («O que faz Tiro Preciso?», «Sobre Freya…», «E se eu falhar
   em Espreitar?») — é o clique nessa linha: a mesma pergunta pronta, a mesma resposta. Não é lista de frases: é a
   mão do estado (aMaoDePerguntas), lida de volta. → a pergunta pronta { familia, alvo, texto } | null */
export function aLinhaDaMao(texto, mesa0) {
  const mesa = mesaDe(mesa0);
  const k = palavras(txt(fraseDoJogador(texto))).trim();
  if (!k) return null;
  for (const f of asSeisFamilias()) {
    if (!f.abreMao) continue;
    let mao = null;
    try { mao = aMaoDePerguntas(mesa, f.id); } catch { mao = null; }
    const l = arr(mao && mao.linhas).find((x) => x && x.pergunta && palavras(x.pergunta.texto).trim() === k);
    if (l) return l.pergunta;
  }
  return null;
}
export function lerAPergunta(texto, mesa0) {
  const mesa = mesaDe(mesa0);
  const t = txt(fraseDoJogador(texto));
  if (!t) return null;
  const nt = norm(t);
  /* Pacote AP: a frase igual a uma linha da mão é o clique nessa linha — depois do que reconhece jogada: a mão de
     «O dado» oferece as ações da página («Escalar o muro do pátio»: quanto eu precisaria tirar?), e a mesma ação
     DIGITADA é o herói agindo, que se leva para a cena (ehJogada). Antes da deixa e do resto da leitura, que dão a
     uma linha pronta outro alvo que o do clique */
  const daMao = aLinhaDaMao(t, mesa);
  if (daMao && !ehJogada(t, mesa)) return congelar({ texto: t, familia: daMao.familia, alvo: daMao.alvo || null });
  /* a deixa de uma entrada livre: a família é a dela */
  for (const f of A_SALA_DO_MESTRE.familias) {
    if (!f.livre) continue;
    const d = norm(f.livre.deixa).trim();
    if (!nt.startsWith(d)) continue;
    const resto = t.slice(d.length).trim().replace(/[?.!…]+$/, "");
    if (!resto) return congelar({ texto: t, familia: null, alvo: null });
    if (f.id === "dado") {
      /* SM4: a escolha do cartão aberto responde pelo cartão (a perícia e o número que a tela mostra) */
      const op = mesa.cartao ? arr(mesa.cartao.opcoes).find((x) => x.rotulo && citaTermo(resto, x.rotulo)) : null;
      return congelar({ texto: t, familia: "dado", alvo: op ? { cartao: op.id } : { acao: resto } });
    }
    if (f.id === "lugar") return congelar({ texto: t, familia: "lugar", alvo: { qual: "custa", coisa: resto } });
    const a = alvoNaFrase(resto, mesa);
    if (f.id === "ficha") return congelar({ texto: t, familia: a && a.familia === "ficha" ? "ficha" : null, alvo: a && a.familia === "ficha" ? a.alvo : null });
    const segredo = (a && a.segredo) || oSegredoDaPergunta(resto, a && a.alvo, mesa);
    return congelar({ texto: t, familia: a ? a.familia : segredo ? "sabe" : null, alvo: a ? a.alvo : null, ...(segredo ? { segredo } : {}) });
  }
  if (ehJogada(t, mesa)) return congelar({ texto: t, familia: null, alvo: null, jogada: true });
  const a = alvoNaFrase(t, mesa);
  /* SM4: o número de alguém que não anda com o herói é «isso você ainda não sabe» (alvoNaFrase o marca) */
  const segredo = (a && a.segredo) || oSegredoDaPergunta(t, a && a.alvo, mesa);
  /* a coisa da cena com uma ação que se mede («consigo arrombar a porta?»)
     é pergunta de dado; só a coisa («a porta está trancada?») é da cena. SM4: e a
     regra do dado com uma ação («que dado eu rolaria para escalar o muro?») é o
     número dessa ação; a escolha do cartão aberto responde pelo cartão */
  const regraOuCena = !a || (a.familia === "cena" && !(a.alvo && (a.alvo.cartao || a.alvo.qual))) || (a.familia === "dado" && a.alvo && a.alvo.regra);
  const dado = regraOuCena && !segredo ? aAcaoQueSeMede(t, mesa) : null;
  if (dado) return congelar({ texto: t, familia: "dado", alvo: { acao: dado } });
  if (a) return congelar({ texto: t, familia: a.familia, alvo: a.alvo, ...(segredo ? { segredo } : {}) });
  if (segredo) return congelar({ texto: t, familia: "sabe", alvo: null, segredo });
  return congelar({ texto: t, familia: null, alvo: null });
}
/* uma ação que o catálogo leva ao dado («dá para escalar o muro?»). O
   catálogo não chama dado para pergunta; a moldura da pergunta («dá para»,
   «consigo», «será que») cai palavra a palavra do começo, até
   A_SALA_DO_MESTRE.moldura palavras, e o que sobra é a ação que se mede —
   sem lista de molduras: quem decide se sobrou ação é o catálogo */
function aAcaoQueSeMede(t, mesa) {
  const corpo = t.replace(/[?!…]+\s*$/, "").split(/\s+/);
  /* SM4: a moldura mais longa que o catálogo ainda lê como a MESMA perícia — «que dado eu rolaria para escalar o
     muro» e «escalar o muro» dão Atletismo os dois, e a ação que o bilhete mostra é a segunda */
  let primeira = null, acao = null;
  for (let k = 0; k <= Math.min(A_SALA_DO_MESTRE.moldura, corpo.length - 2); k++) {
    let n = null;
    try { n = typeof mesa.chamar === "function" ? mesa.chamar(corpo.slice(k).join(" ")) : null; } catch { n = null; }
    if (!(n && n.periciaNome && !A_SALA_DO_MESTRE.dadoNaoE.includes(n.desafio))) continue;
    if (!primeira) primeira = n.periciaNome;
    if (n.periciaNome === primeira) acao = n.acao;
  }
  return acao;
}

/* ============================================================
   AS RESPOSTAS, UMA POR FAMÍLIA — todas leem só a mesa.
   ============================================================ */
/* SM4 · ONDE SE DESCOBRE APONTA PARA O ASSUNTO PERGUNTADO. A 31.ª: o ponto fraco de Kolvar → «onde se descobre:
   falta falar com Fenna» (o passo da busca, sem relação com Kolvar). A pessoa aponta para a pessoa (aqui, a cena; o
   guardião, o frente a frente; longe, encontrá-la), o lugar para o lugar, e o passo da busca só quando a pergunta é
   da busca — pelo alvo, ou pelo assunto que ela divide com o título ou a pergunta da busca (A_SALA_DO_MESTRE.assuntoDaBusca) */
function ondeSeDescobre(alvo, mesa, frase) {
  const a = obj(alvo) ? alvo : {};
  const busca = (titulo) => arr(mesa.buscas).find((b) => b.titulo === titulo) || null;
  const daBusca = (b) => (b ? b.falta || (b.agora ? encher(F.onde.fio, { T: b.titulo, A: b.agora }) : "") : "");
  if (a.tipo === "oculto") { const s = daBusca(busca(a.busca)); if (s) return s; }
  if (a.tipo === "pessoa") {
    const p = arr(mesa.pessoas).find((x) => x.nome === a.nome);
    if (p && p.lei) return encher(F.onde.guardiao, { N: p.nome });
    if (p && p.aqui) return encher(F.onde.presente, { N: p.nome });
    if (p && p.linhas.length) return p.linhas[0];
    return encher(F.onde.pessoa, { N: a.nome });
  }
  if (a.tipo === "lugar" && a.nome) return encher(F.onde.lugar, { L: a.nome });
  if (a.tipo === "busca") { const s = daBusca(arr(mesa.buscas).find((b) => b.quest === a.quest)); if (s) return s; }
  const q = txt(frase);
  if (q) {
    const b = arr(mesa.buscas).find((x) => (x.falta || x.agora) && emComumCurto(q, `${x.titulo} ${x.pergunta}`) >= A_SALA_DO_MESTRE.assuntoDaBusca);
    if (b) return daBusca(b);
    /* o fio mais quente, pela mesma régua do assunto */
    const fio = mesa.recap && mesa.recap.fio;
    if (fio && fio.passo && emComumCurto(q, `${fio.pergunta} ${fio.passo}`) >= A_SALA_DO_MESTRE.assuntoDaBusca) return encher(F.onde.fio, { T: fio.pergunta, A: fio.passo });
  }
  return F.onde.geral;
}
/* o assunto em comum, palavra inteira (as palavras curtas da busca contam: «pão», «vau») */
const emComumCurto = (a, b) => { const B = new Set(oAssunto(b)); return unicos(oAssunto(a)).filter((w) => B.has(w)).length; };
function respostaDoSegredo(segredo, alvo, mesa, frase) {
  const a = obj(alvo) ? alvo : {};
  const onde = () => ondeSeDescobre(a, mesa, frase);
  if (segredo === "oculto" || segredo === "sombra") return naoSabe(encher(F.naoSabe[segredo], { R: a.rotulo || (mesa.sombra && mesa.sombra.rotulo) || "" }), onde());
  if (segredo === "hora") return naoSabe(encher(F.naoSabe.hora, { N: a.nome }), onde());
  if (a.tipo === "pessoa") return naoSabe(encher(F.naoSabe.pessoa, { N: a.nome }), onde());
  if (a.tipo === "lugar") return naoSabe(encher(F.naoSabe.lugar, { L: a.nome }), onde());
  return naoSabe(F.naoSabe.geral, onde());
}

/* SM4 · A ESCOLHA DO CARTÃO ABERTO, como a tela a escreve: «Espreitar: Furtividade, precisa de 12 · 70% · 1 h. Se
   falhar: fui visto, e a luta vem direto para cima de mim.» */
function respostaDoCartao(id, mesa) {
  const c = mesa.cartao;
  const o = c ? arr(c.opcoes).find((x) => x.id === id) : null;
  if (!o) return null;
  const C = F.cartao;
  const partes = [o.pericia ? (o.cd != null ? `${o.pericia}, ${W.numero.precisa.toLowerCase()} ${o.cd}` : o.pericia) : "", o.chance === "—" ? "" : o.chance, o.horas ? `${String(o.horas).replace(".", ",")} h` : "", o.moedas ? `${o.moedas} moedas` : ""].filter(Boolean);
  const corpo = encher(C.opcao, { X: o.rotulo, D: partes.join(" · ") || o.chance || "" }).replace(/:\s*\.$/, ".")
    + (o.falha ? (/^se falhar:\s*/i.test(o.falha) ? encher(C.falha, { F: o.falha.replace(/^se falhar:\s*/i, "").replace(/\.$/, "") }) : " " + ponto(cap(o.falha)))
      : o.semDado ? C.semFalha : "");
  return fato(corpo, [fonte("cartao", {})]);
}
/* SM4 · A REGRA DO JOGO: o texto que a mesa montou das tabelas donas; a regra que o jogo não tem é dita como tal */
function respostaDaRegra(id, mesa) {
  const R = mesa.regras || {};
  if (id === "naoTem") return fala(F.regra.naoTem);
  const s = txt(R[id]);
  return s ? fato(s, [fonte("regra", {})]) : null;
}
function responderDado(alvo, mesa) {
  if (obj(alvo) && alvo.cartao) return respostaDoCartao(alvo.cartao, mesa);
  if (obj(alvo) && alvo.regra) return respostaDaRegra(alvo.regra, mesa);
  const acao = txt(obj(alvo) ? alvo.acao : alvo);
  let n = null;
  try { n = typeof mesa.chamar === "function" ? mesa.chamar(acao) : null; } catch { n = null; }
  if (!n) return null;
  const a = n.acao.charAt(0).toLowerCase() + n.acao.slice(1);
  if (n.sorte) return fala(encher(F.dado.sorte, { A: a, D: n.sorte }));
  if (n.semDado || !n.periciaNome) return fala(encher(F.dado.semDado, { A: a }));
  return bilheteDoNumero(n);
}

/* SM4 · A VIAGEM, como a linha da viagem e o botão «Seguir» a mostram */
function respostaDaViagem(mesa, soSaidas) {
  const V = mesa.viagem;
  if (!V) return null;
  const C = F.viagem;
  const fontes = [fonte("estrada", { P: V.para })];
  if (soSaidas) return V.saidas ? fato(encher(C.saidasSo, { P: V.para, S: V.saidas }), fontes) : null;
  const corpo = (V.chegou ? encher(C.chegando, { D: V.de, P: V.para })
    : encher(C.rota, { D: V.de, P: V.para, F: V.falta }) + (V.tempo ? encher(C.tempo, { T: V.tempo }) : "") + (V.pausada ? encher(C.pausada, { M: V.pausada }) : "") + ".")
    + (V.trecho ? encher(C.trecho, { R: V.trecho }) : "") + (V.clima ? encher(C.clima, { C: V.clima }) : "") + (V.saidas ? encher(C.saidas, { S: V.saidas }) : "");
  return fato(corpo.replace(/\.\./g, "."), fontes);
}
/* SM4 · A LEI DO MUNDO E A DA PASSAGEM */
function respostaDaLei(mesa) {
  const L = mesa.lei;
  if (!L) return null;
  return fato([L.linha ? ponto(cap(L.linha)) : "", L.mundo].filter(Boolean).join(" "), [fonte("lei", {})]);
}
function responderSabe(alvo, mesa, texto) {
  const a = obj(alvo) ? alvo : {};
  const S = F.sabe;
  if (a.tipo === "viagem") return respostaDaViagem(mesa, false);
  if (a.tipo === "lei") return respostaDaLei(mesa);
  if (a.tipo === "visto") {
    /* a linha que fala do assunto e a seguinte (o encontro e o dado que o resolveu, como a página os pôs) */
    const ls = arr(mesa.vistos).slice(a.i, a.i + 2);
    return ls.length ? fato(ls.join(" "), [fonte("visto", {})]) : null;
  }
  if (a.tipo === "lugar") {
    const aqui = mesa.onde && norm(mesa.onde.lugar) === norm(a.nome);
    if (!aqui) {
      const s = arr(mesa.saidas).find((x) => norm(x.nome) === norm(a.nome));
      /* SM4: o lugar que a planta mostra diz onde fica, e o botão da página que leva até ele diz quanto custa ir
         (a 31.ª: «onde fica a Lança e quanto tempo levo?» → «o que a Lança guarda, você ainda não sabe») */
      const b = arr(mesa.botoes).find((x) => citaNome(x.verbo, a.nome));
      if (s || b) {
        const partes = [s && s.linha ? encher(F.lugarLonge, { L: s.nome, O: s.linha }) : "", b ? encher(F.botao, { B: linhaDoBotao(b) }) : ""].filter(Boolean);
        if (partes.length) return fato(partes.join(" "), [fonte("lugar", { L: mesa.onde.lugar })]);
      }
      return respostaDoSegredo(null, a, mesa, texto);
    }
    const linhas = arr(mesa.doLugar).slice(0, A_SALA_DO_MESTRE.tetos.linhas);
    const corpo = [encher(S.lugarAqui, { L: a.nome }), ...(linhas.length ? linhas.map((l) => l.charAt(0).toUpperCase() + l.slice(1) + ".") : [S.nadaDoLugar])].join(" ");
    return fato(corpo, [fonte("lugar", { L: a.nome }), ...(arr(mesa.buscas).some((b) => linhas.some((l) => l.includes(b.titulo))) ? [fonte("busca", { T: arr(mesa.buscas).find((b) => linhas.some((l) => l.includes(b.titulo))).titulo })] : [])]);
  }
  if (a.tipo === "pessoa") {
    const p = arr(mesa.pessoas).find((x) => norm(x.nome) === norm(a.nome));
    if (!p) return respostaDoSegredo(null, a, mesa);
    const partes = [];
    const fontes = [];
    if (p.aqui) { partes.push(encher(S.presente, { N: p.nome, P: p.papel ? `, ${p.papel}` : "" })); fontes.push(fonte("presente", { N: p.nome })); }
    if (p.lembra || (!p.aqui && p.papel)) { partes.push(encher(S.livro, { N: p.nome, P: p.papel ? `, ${p.papel}` : "", M: p.lembra }).trim()); fontes.push(fonte("livro", { N: p.nome })); }
    for (const l of p.linhas.slice(0, 2)) { partes.push(l.charAt(0).toUpperCase() + l.slice(1) + "."); fontes.push(p.busca ? fonte("busca", { T: p.busca }) : fonte("registro", { N: p.nome })); }
    if (p.busca) fontes.push(fonte("busca", { T: p.busca }));
    if (!partes.length) return respostaDoSegredo(null, a, mesa);
    return fato(unicos(partes).join(" "), fontes);
  }
  if (a.tipo === "busca") {
    const b = arr(mesa.buscas).find((x) => x.quest === a.quest);
    if (!b) return null;
    const partes = [b.pergunta ? b.pergunta + "." : "", b.agora && b.agora !== b.pergunta ? encher(S.buscaAgora, { A: b.agora }) : "", b.falta ? b.falta + "." : "",
      b.viradas.length ? encher(S.viradas, { V: b.viradas.map((c) => c.face).join("; ") }) : "",
      b.costas.length ? encher(S.costas, { K: b.costas.length === 1 ? "Uma carta" : `${b.costas.length} cartas` }) : ""].filter(Boolean);
    const fontes = [fonte("quadro", { T: b.titulo }), ...b.viradas.filter((c) => c.de).map((c) => ({ rotulo: W.fato.fontes[0], frase: c.de }))];
    return fato(partes.join(" ").replace(/\.\./g, "."), fontes);
  }
  if (a.tipo === "sombra") {
    const s = mesa.sombra;
    if (!s) return respostaDoSegredo(null, a, mesa);
    if (!s.linhas.length) return respostaDoSegredo("sombra", { ...a, rotulo: s.rotulo }, mesa);
    const corpo = [s.nome ? `${s.nome}: ${s.quemE}.` : encher(S.sombra, { Q: (s.quemE || "").charAt(0).toUpperCase() + (s.quemE || "").slice(1) }), ...s.linhas.slice(0, A_SALA_DO_MESTRE.tetos.linhas)].join(" ");
    return fato(corpo, [fonte("diario", {})]);
  }
  return null;
}

function responderRecap(alvo, mesa) {
  const q = obj(alvo) ? alvo.qual : alvo;
  const R = mesa.recap || {};
  const C = F.recap;
  if (q === "aconteceu") {
    const linhas = [...arr(R.fatos), ...arr(R.registro).map((l) => l.charAt(0).toUpperCase() + l.slice(1) + (/[.!?…]$/.test(l) ? "" : "."))];
    return fala(linhas.length ? linhas.join(" ") : C.nadaAconteceu);
  }
  if (q === "depois") {
    const linhas = unicos([...arr(R.pendencias), ...arr(mesa.buscas).map((b) => (b.falta ? `«${b.titulo}»: ${b.falta.charAt(0).toLowerCase()}${b.falta.slice(1)}` : ""))].filter(Boolean)).slice(0, A_SALA_DO_MESTRE.tetos.linhas);
    return fala(linhas.length ? linhas.map((l) => (/[.!?…]$/.test(l) ? l : l + ".")).join(" ") : C.nadaDepois);
  }
  if (q === "ia") {
    const corpo = R.fio && R.fio.passo ? encher(C.ia, { T: R.fio.pergunta, A: R.fio.passo }) : C.iaNada;
    return fala(corpo, R.jogada ? encher(C.guardada, { J: R.jogada }) : "");
  }
  return null;
}

function responderLugar(alvo, mesa, texto) {
  const a = obj(alvo) ? alvo : {};
  const C = F.lugar;
  const T = A_SALA_DO_MESTRE.tetos;
  const aqui = [fonte("lugar", { L: (mesa.onde && mesa.onde.lugar) || "" })];
  /* SM4: na estrada, as saídas e o quanto falta são os da viagem */
  if (a.qual === "falta") return respostaDaViagem(mesa, false) || fala(C.semSaidas);
  if (a.qual === "saidas" && mesa.viagem) return respostaDaViagem(mesa, true) || respostaDaViagem(mesa, false);
  if (a.qual === "saidas") {
    const s = arr(mesa.saidas);
    return s.length ? fato(encher(C.saidas, { S: s.map((x) => (x.linha ? `${x.nome} (${x.linha})` : x.nome)).join("; ") }), aqui) : fala(C.semSaidas);
  }
  if (a.qual === "quem") {
    const p = arr(mesa.presentes);
    return p.length ? fato(encher(C.quem, { Q: p.map((x) => (x.papel ? `${x.nome} (${x.papel})` : x.nome)).join(", ") }), p.slice(0, 1).map((x) => fonte("presente", { N: x.nome }))) : fala(C.ninguem);
  }
  const linhaDaBanca = (b, itens) => encher(C.banca, { B: b.nome, I: itens.slice(0, T.itensPorBanca).map((i) => encher(C.item, i)).join(", ") });
  if (a.qual === "vende") {
    const bs = arr(mesa.bancas).slice(0, T.bancas);
    return bs.length ? fato(bs.map((b) => linhaDaBanca(b, b.estoque)).join(" "), aqui) : fala(C.nadaAVenda);
  }
  if (a.qual === "custa") {
    const coisa = txt(a.coisa);
    /* o preço perguntado: a leitura dona (a-ficha-da-cena.js), sobre as bancas da mesa */
    let r = null;
    try { r = osPrecosDaPergunta(`quanto custa ${coisa}`, mesa.bancas); } catch { r = null; }
    if (r && arr(r.acabou)[0]) {
      const molde = O_PRECO_PERGUNTADO.acabou;
      const ini = molde.indexOf("{banca}"), meio = molde.slice(ini + 7, molde.indexOf("{lista}")), fim = molde.slice(molde.indexOf("{lista}") + 7);
      const s = arr(r.acabou)[0];
      const corpo = s.slice(ini, s.length - fim.length);
      const k = corpo.indexOf(meio);
      return fato(k > 0 ? encher(C.banca, { B: corpo.slice(0, k), I: corpo.slice(k + meio.length) }) : corpo, aqui);
    }
    return fala(encher(C.naoVende, { X: coisa || txt(texto) }));
  }
  return null;
}

/* SM4 · O QUE ESTÁ À FRENTE: o cartão aberto (quem, a ameaça, se viu você, as escolhas), ou onde o herói está,
   quem está em cena e o que se vê — a linha que «A cena» sempre tem */
function respostaDaFrente(mesa) {
  const Fr = F.frente, C = F.cartao;
  const c = mesa.cartao;
  if (c && (c.tipo === "frente" || c.tipo === "estrada")) {
    const ops = arr(c.opcoes).filter((o) => o.tocavel).map((o) => o.rotulo + (o.chance ? ` (${o.chance})` : ""));
    return fato(encher(C.frente, { Q: cap(c.quem), A: c.faixa, V: c.visto ? `, ${c.visto}` : "" }) + (ops.length ? encher(C.pode, { O: ops.join(", ") }) : ""), [fonte("cartao", {})]);
  }
  if (c && c.tipo === "dado" && c.opcoes[0]) {
    const o = c.opcoes[0];
    return fato(encher(C.dado, { X: [o.rotulo, o.pericia, o.cd != null ? `${W.numero.precisa.toLowerCase()} ${o.cd}` : ""].filter(Boolean).join(" · ") }) + (o.falha ? " " + ponto(cap(o.falha)) : ""), [fonte("cartao", {})]);
  }
  if (c && c.tipo === "proposta" && c.proposta) return fato(encher(C.proposta, { X: c.proposta.verbo, P: c.proposta.preco ? ` (${c.proposta.preco})` : "" }) + (c.proposta.linhas.length ? " " + c.proposta.linhas.map(ponto).join(" ") : ""), [fonte("cartao", {})]);
  const onde = mesa.viagem ? encher(Fr.estrada, { P: mesa.viagem.para }) : encher(Fr.lugar, { L: (mesa.onde && (mesa.onde.lugar || mesa.onde.cidade)) || "—" });
  const gente = arr(mesa.presentes).map((x) => x.nome);
  const coisas = arr(mesa.cena && mesa.cena.coisas).map((x) => x.nome);
  const corpo = onde + (gente.length ? encher(Fr.gente, { G: gente.join(", ") }) : "") + (coisas.length ? encher(Fr.coisas, { C: coisas.join(", ") }) : "") + (!gente.length && !coisas.length ? Fr.nada : "");
  return fato(corpo, [mesa.viagem ? fonte("estrada", { P: mesa.viagem.para }) : fonte("lugar", { L: (mesa.onde && mesa.onde.lugar) || "" })]);
}
function responderCena(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  if (a.qual === "frente") return respostaDaFrente(mesa);
  if (a.cartao) return respostaDoCartao(a.cartao, mesa);
  if (!mesa.cena) return null;
  const nomes = arr(a.nomes);
  const linhas = [];
  for (const n of nomes) {
    const c = mesa.cena.coisas.find((x) => x.nome === n);
    if (!c) continue;
    linhas.push(c.ve.length ? encher(F.cena.coisa, { X: c.nome.charAt(0).toUpperCase() + c.nome.slice(1), E: c.ve.join("; ") }) : encher(F.cena.semNada, { X: c.nome.charAt(0).toUpperCase() + c.nome.slice(1) }));
  }
  return linhas.length ? fato(linhas.join(" "), [fonte("cena", {})]) : null;
}

/* SM4 · OS NÚMEROS DA FICHA, como a ficha os mostra; a mana diz o que cabe nela (o custo de cada habilidade, a mesma
   linha da ficha); o companheiro, pelos números dele */
function respostaDosNumeros(a, mesa) {
  const h = mesa.heroi || {};
  const N = F.numeros;
  const ids = arr(a.ids);
  if (a.quem) {
    const g = arr(h.companheiros).find((x) => norm(x.nome) === norm(a.quem));
    if (!g || g.pv == null) return null;
    return fato(encher(N.deOutro, { N: g.nome, A: g.pv, M: g.pvMax ?? "—", P: g.manaMax ? encher(N.deOutroMana, { A: g.mana ?? 0, M: g.manaMax }) : "" }), [fonte("ficha", {})]);
  }
  const partes = [];
  for (const id of ids) {
    if (id === "pv" && h.pv != null) partes.push(encher(N.pv, { A: h.pv, M: h.pvMax ?? "—" }));
    if (id === "mana" && h.manaMax) partes.push(encher(N.mana, { A: h.mana ?? 0, M: h.manaMax }));
    if (id === "moedas" && h.moedas != null) partes.push(encher(N.moedas, { A: h.moedas }));
    if (id === "mantimentos" && h.suprimentos) partes.push(encher(N.mantimentos, { R: h.suprimentos.racoes ?? 0, G: h.suprimentos.agua ?? 0, T: h.suprimentos.tochas ?? 0 }));
    if (id === "xp" && h.xp != null) partes.push(encher(N.xp, { N: h.nivel ?? "—", X: h.xp, P: h.xpProx ? encher(N.xpProx, { N: (h.nivel || 1) + 1, M: h.xpProx }) : "" }));
    if (id === "dadosDeVida" && h.dadosDeVida != null) partes.push(encher(N.dadosDeVida, { D: h.dadosDeVida }));
  }
  if (!partes.length) return null;
  let corpo = cap(partes.join("; ")) + ".";
  if (ids.includes("mana") && h.manaMax) {
    const cabe = arr(h.habilidades).filter((x) => x.custo != null && x.custo <= (h.mana ?? 0)).map((x) => x.nome);
    if (arr(h.habilidades).some((x) => x.custo != null)) corpo += cabe.length ? encher(N.conjura, { A: h.mana ?? 0, H: cabe.join(", ") }) : N.semMana;
  }
  return fato(corpo, [fonte("ficha", {})]);
}
function responderFicha(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  const h = mesa.heroi || {};
  const C = F.ficha;
  if (a.tipo === "numeros") return respostaDosNumeros(a, mesa);
  if (a.tipo === "habilidade") {
    const x = arr(h.habilidades).find((y) => norm(y.nome) === norm(a.nome));
    if (!x) return null;
    return fala([encher(C.habilidade, { X: x.nome, D: x.descricao || "" }).replace(/:\s*$/, "."), x.custo ? encher(C.custo, { C: x.custo }) : ""].filter(Boolean).join(" "));
  }
  if (a.tipo === "item") {
    const x = arr(h.itens).find((y) => norm(y.nome) === norm(a.nome));
    if (!x) return null;
    let f = null;
    try { f = fichaDoItem(x.tipo ? { nome: x.nome, base: x.base || x.nome, tipo: x.tipo } : x.nome); } catch { f = null; }
    const da = Object.entries(x.atributos || {}).filter(([, v]) => Number.isFinite(Number(v)) && Number(v) !== 0).map(([k, v]) => `${sinal(v)} de ${k}`);
    const partes = [f && f.rotulo ? encher(C.item, { X: x.nome, R: f.rotulo }) : `${x.nome}.`, x.descricao ? encher(C.itemDiz, { D: x.descricao }) : "", da.length ? encher(C.itemDa, { V: da.join(", ") }) : ""];
    return fala(partes.filter(Boolean).join(" "));
  }
  if (a.tipo === "pericia" || a.tipo === "atributo") {
    let n = null;
    try { n = typeof mesa.numeroDaFicha === "function" ? mesa.numeroDaFicha(a.tipo === "pericia" ? { pericia: a.pericia } : { atributo: a.atributo }) : null; } catch { n = null; }
    if (!n) return null;
    if (a.tipo === "atributo") return fala(encher(C.atributo, { X: n.atributo, B: sinal(n.total), D: n.desc }));
    const treino = n.deTreino ? encher(C.treino, { TB: sinal(n.deTreino), N: F.nivel[n.nivelTreino] || n.nivelTreino }) : "";
    return fala(encher(C.pericia, { X: n.pericia, B: sinal(n.total), A: n.atributo, AB: sinal(n.deAtributo), T: treino }) + (n.resto ? encher(C.resto, { RB: sinal(n.resto) }) : ""));
  }
  return null;
}

/* ============================================================
   O BILHETE «ISSO É JOGADA»
   ============================================================ */
export function oBilheteDaJogada(texto, jogadaGuardada) {
  const guardada = txt(jogadaGuardada);
  return congelar({ tipo: "jogada", cabecalho: W.jogada.cabecalho, corpo: W.jogada.corpo, acao: { rotulo: W.jogada.acao, texto: txt(fraseDoJogador(texto)) }, ...(guardada ? { nota: W.jogada.preco } : {}) });
}

/* ============================================================
   O PEDIDO LEVE — o que o catálogo não cobre
   oPedidoLeve(pergunta, mesa) → { pedido, leva: { pergunta, linhas }, letras }
   Leva SÓ a mesa (o que o herói sabe), a pergunta e as instruções da tabela,
   dentro de `teto` letras (as linhas do que se sabe entram por ordem e param
   no teto). Não tem porta de estado: a resposta é Fala e não volta como fato.
   ============================================================ */
export const O_PEDIDO_LEVE = Object.freeze({
  /* o teto do pedido inteiro, em caracteres: o pedido do turno tem no pior caso
     ~82 mil; este fica abaixo de 2 500 — uma ordem e meia de grandeza */
  teto: 2400,
  /* o teto da pergunta que vai dentro dele */
  pergunta: 300,
  /* a resposta na tela: o corte, e onde se corta */
  tetoDaResposta: 480,
  instrucoes: Object.freeze([
    "Você é o Mestre de uma mesa de RPG, conversando com o jogador fora da cena, entre uma jogada e outra.",
    "Responda curto, em até três frases, em português do Brasil, tratando o jogador por «você».",
    "Use só o que está em O QUE O PERSONAGEM SABE. Não invente fato do mundo, nome, lugar, preço nem número.",
    "Se a resposta não está ali, diga que o personagem ainda não sabe isso e onde ele poderia descobrir, pelo que está ali.",
    "Nada do que se diz aqui acontece no mundo: não narre ação, não role dado, não prometa nada.",
  ]),
  cabecalhoDoQueSabe: "O QUE O PERSONAGEM SABE:",
  cabecalhoDaPergunta: "A PERGUNTA DO JOGADOR:",
  /* a ordem em que o que se sabe entra, até ao teto. SM4: o cartão aberto, a estrada e a lei logo depois de onde
     e de quem; o que acabou de acontecer antes do resto; e, à frente de tudo, a categoria cujo assunto a pergunta
     divide (oPedidoLeve: as linhas que respondem à pergunta não ficam de fora do teto) */
  ordem: Object.freeze(["onde", "cartao", "viagem", "heroi", "lei", "presentes", "vistos", "buscas", "sombra", "doLugar", "pessoas", "recap", "bancas", "saidas", "cena", "botoes", "regras"]),
});
function linhasDoQueSabe(mesa) {
  const m = mesa;
  const out = { onde: [], heroi: [], presentes: [], buscas: [], sombra: [], doLugar: [], pessoas: [], recap: [], bancas: [], saidas: [], cena: [], cartao: [], viagem: [], lei: [], vistos: [], botoes: [], regras: [] };
  if (m.onde && m.onde.lugar) out.onde.push(`- Onde: ${m.onde.lugar}${m.onde.cidade && m.onde.cidade !== m.onde.lugar ? `, ${m.onde.cidade}` : ""}${m.onde.parte ? `, ${m.onde.parte}` : ""}.`);
  const h = m.heroi || {};
  if (h.nome) out.heroi.push(`- O personagem: ${h.nome}${h.classe ? `, ${h.classe}` : ""}, nível ${h.nivel}.${h.habilidades.length ? ` Sabe: ${h.habilidades.map((x) => x.nome).join(", ")}.` : ""}${h.itens.length ? ` Leva: ${h.itens.map((x) => x.nome).join(", ")}.` : ""}`);
  /* SM4: os números da ficha, a viagem, a lei, o cartão, o que se acabou de ver, os botões e a regra do jogo */
  const nums = respostaDosNumeros({ ids: A_SALA_DO_MESTRE.numeros.map((x) => x.id) }, m);
  if (nums) out.heroi.push(`- Na ficha: ${nums.corpo}`);
  for (const g of arr(h.companheiros)) if (g.pv != null) out.heroi.push(`- ${g.nome} (com o personagem): PV ${g.pv} de ${g.pvMax ?? "—"}.`);
  const V = respostaDaViagem(m, false);
  if (V) out.viagem.push(`- A estrada: ${V.corpo}`);
  const L = respostaDaLei(m);
  if (L) out.lei.push(`- A lei: ${L.corpo}`);
  if (m.cartao) {
    const fr = respostaDaFrente(m);
    if (fr) out.cartao.push(`- Na mesa: ${fr.corpo}`);
    for (const o of arr(m.cartao.opcoes)) { const r = respostaDoCartao(o.id, m); if (r) out.cartao.push(`- ${r.corpo}`); }
  }
  for (const l of arr(m.vistos)) out.vistos.push(`- Acabou de ver: ${l}`);
  for (const b of arr(m.botoes)) out.botoes.push(`- Pode: ${linhaDoBotao(b)}.`);
  for (const r of A_SALA_DO_MESTRE.regras) if (txt(obj(m.regras) ? m.regras[r.id] : "")) out.regras.push(`- Regra (${r.nomes[0]}): ${m.regras[r.id]}`);
  if (arr(m.presentes).length) out.presentes.push(`- Em cena: ${m.presentes.map((x) => (x.papel ? `${x.nome} (${x.papel})` : x.nome)).join(", ")}.`);
  for (const b of arr(m.buscas)) out.buscas.push(`- A busca «${b.titulo}»: ${[b.agora, b.falta, b.viradas.length ? `já sabe: ${b.viradas.map((c) => c.face).join("; ")}` : ""].filter(Boolean).join(" · ")}.`);
  for (const o of arr(m.ocultos)) out.buscas.push(`- Ainda não sabe quem é ${o.rotulo}.`);
  if (m.sombra && m.sombra.linhas.length) out.sombra.push(`- ${m.sombra.nome || m.sombra.rotulo}: ${m.sombra.linhas.join(" ")}`);
  if (arr(m.doLugar).length) out.doLugar.push(`- Deste lugar: ${m.doLugar.join("; ")}.`);
  for (const p of arr(m.pessoas)) { const s = [p.papel, p.lembra, ...p.linhas].filter(Boolean).join("; "); if (s) out.pessoas.push(`- ${p.nome}: ${s}.`); }
  const R = m.recap || {};
  if (arr(R.fatos).length || arr(R.registro).length) out.recap.push(`- Aconteceu: ${[...arr(R.fatos), ...arr(R.registro)].join(" ")}`);
  if (arr(R.pendencias).length) out.recap.push(`- Em aberto: ${R.pendencias.join(" ")}`);
  for (const b of arr(m.bancas)) out.bancas.push(`- ${b.nome}: ${b.estoque.map((i) => `${i.nome} ◉ ${i.preco}`).join(", ")}.`);
  if (arr(m.saidas).length) out.saidas.push(`- Daqui se vai a: ${m.saidas.map((s) => s.nome).join(", ")}.`);
  if (m.cena) for (const c of m.cena.coisas) if (!c.toque) out.cena.push(`- ${c.nome}${c.ve.length ? `: ${c.ve.join("; ")}` : ""}.`);
  return out;
}
export function oPedidoLeve(pergunta, mesa0) {
  const mesa = mesaDe(mesa0);
  const P = O_PEDIDO_LEVE;
  const q = txt(obj(pergunta) ? pergunta.texto : pergunta).slice(0, P.pergunta);
  const cabeca = [...P.instrucoes, "", P.cabecalhoDoQueSabe].join("\n");
  const pe = ["", P.cabecalhoDaPergunta, q].join("\n");
  let resta = P.teto - cabeca.length - pe.length - 1;
  const linhas = [];
  const por = linhasDoQueSabe(mesa);
  /* SM4: as linhas que dividem o assunto da pergunta entram primeiro (a ordem da tabela desempata); as outras, depois */
  const todas = P.ordem.flatMap((k) => arr(por[k]));
  const daPergunta = q ? todas.filter((l) => emComum(q, l) > 0) : [];
  const primeiro = arr(por.onde);
  const ordenadas = unicos([...primeiro, ...daPergunta, ...todas]);
  for (const l of ordenadas) {
    if (l.length > resta - 1) continue;
    linhas.push(l);
    resta -= l.length + 1;
  }
  const pedido = [cabeca, ...linhas].join("\n") + "\n" + pe;
  return congelar({ pedido, leva: { pergunta: q, linhas }, letras: pedido.length });
}

/* ============================================================
   A RESPOSTA DO PEDIDO — o que volta da fila leve
   aRespostaDoPedido(r) — `r`: o texto | { texto } | { semRede: true } |
   { tetoDeGasto: true }. → o bilhete: Fala (limpa, cortada no teto de tela,
   marcada `leve`), Não ouviu (com «Perguntar de novo»), ou o das notas.
   ============================================================ */
export function aRespostaDoPedido(r) {
  const o = obj(r) ? r : { texto: r };
  if (o.tetoDeGasto) return congelar({ tipo: "naoOuviu", variante: "soAsNotas", cabecalho: W.soAsNotas.cabecalho, corpo: W.soAsNotas.corpo });
  const bruto = typeof o.texto === "string" ? o.texto : "";
  if (o.semRede || !bruto.trim()) return congelar({ tipo: "naoOuviu", cabecalho: W.naoOuviu.cabecalho, corpo: W.naoOuviu.corpo, nota: W.naoOuviu.nota, acao: { rotulo: W.naoOuviu.acao } });
  let s = bruto.replace(/```[\s\S]*?```/g, " ").replace(/[*_#`>]+/g, "").replace(/^\s*["“«]|["”»]\s*$/g, "").replace(/\s+/g, " ").trim();
  const T = O_PEDIDO_LEVE.tetoDaResposta;
  if (s.length > T) {
    const corte = s.slice(0, T);
    const fimDeFrase = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf("! "), corte.lastIndexOf("? "));
    s = fimDeFrase > T / 2 ? corte.slice(0, fimDeFrase + 1) : corte.slice(0, corte.lastIndexOf(" ") > 0 ? corte.lastIndexOf(" ") : T).trimEnd() + "…";
  }
  return congelar({ ...fala(s), leve: true });
}

/* ============================================================
   RESPONDER NA SALA — a porta única
   responderNaSala(pergunta, mesa) → { leitura, resposta, pedido }
     `pergunta`: a pronta da mão ({ familia, alvo, texto }) ou o texto livre.
     `resposta`: o bilhete (o «folheando» quando a pergunta vai à fila leve);
     `pedido`: o pedido leve, ou null. Nada aqui chama rede nem muda estado.
   ============================================================ */
export function responderNaSala(pergunta, mesa0) {
  const mesa = mesaDe(mesa0);
  const pronta = obj(pergunta) && pergunta.familia ? pergunta : null;
  const leitura = pronta ? { texto: txt(pronta.texto), familia: pronta.familia, alvo: pronta.alvo || null } : lerAPergunta(obj(pergunta) ? pergunta.texto : pergunta, mesa);
  if (!leitura) return congelar({ leitura: null, resposta: null, pedido: null });
  if (leitura.jogada) return congelar({ leitura, resposta: oBilheteDaJogada(leitura.texto, mesa.recap && mesa.recap.jogada), pedido: null });
  if (leitura.segredo) return congelar({ leitura, resposta: congelar(respostaDoSegredo(leitura.segredo, leitura.alvo, mesa, leitura.texto)), pedido: null });
  let r = null;
  try {
    if (leitura.familia === "dado") r = responderDado(leitura.alvo, mesa);
    else if (leitura.familia === "sabe") r = responderSabe(leitura.alvo, mesa, leitura.texto);
    else if (leitura.familia === "recap") r = responderRecap(leitura.alvo, mesa);
    else if (leitura.familia === "lugar") r = responderLugar(leitura.alvo, mesa, leitura.texto);
    else if (leitura.familia === "cena") r = responderCena(leitura.alvo, mesa);
    else if (leitura.familia === "ficha") r = responderFicha(leitura.alvo, mesa);
  } catch { r = null; }
  if (r) return congelar({ leitura, resposta: congelar(r), pedido: null });
  return congelar({ leitura, resposta: oBilheteFolheando(), pedido: oPedidoLeve(leitura.texto, mesa) });
}

/* ============================================================
   A CONVERSA GUARDADA — o campo NOVO e aditivo do save, `salaDoMestre`
   { v: 1, trocas: [{ pergunta, resposta, onde: { lugar, parte } }] }
   A versão antiga não o lê; a conversa não vai ao histórico da cena nem ao
   pedido do turno. `trocas`: quantas ficam (as mais novas); `letras`: o teto
   de cada texto guardado.
   ============================================================ */
export const A_CONVERSA_GUARDADA = Object.freeze({ v: 1, trocas: 30, letras: 900, campo: "salaDoMestre" });
const CAMPOS_DO_BILHETE = Object.freeze(["tipo", "variante", "cabecalho", "corpo", "nota", "onde", "leve"]);
function bilheteGuardado(b) {
  if (!obj(b) || !TIPOS_DE_BILHETE.includes(b.tipo) || b.tipo === "folheando") return null;
  const L = A_CONVERSA_GUARDADA.letras;
  const out = {};
  for (const k of CAMPOS_DO_BILHETE) {
    if (k === "leve") { if (b.leve === true) out.leve = true; continue; }
    const s = txt(b[k]);
    if (s) out[k] = s.slice(0, L);
  }
  if (arr(b.fontes).length) out.fontes = arr(b.fontes).filter((f) => obj(f) && txt(f.rotulo) && txt(f.frase)).slice(0, A_SALA_DO_MESTRE.tetos.fontes).map((f) => ({ rotulo: txt(f.rotulo).slice(0, L), frase: txt(f.frase).slice(0, L) }));
  if (obj(b.numero)) {
    const n = b.numero;
    out.numero = { acao: txt(n.acao).slice(0, L), pericia: txt(n.pericia).slice(0, L), precisa: num(n.precisa), preco: txt(n.preco).slice(0, L), bonus: num(n.bonus), faces: arr(n.faces).filter((x) => Number.isInteger(x) && x >= 1 && x <= 20), todas: !!n.todas, nenhuma: !!n.nenhuma, linhaDasFaces: txt(n.linhaDasFaces).slice(0, L) };
  }
  if (obj(b.acao) && txt(b.acao.rotulo)) out.acao = { rotulo: txt(b.acao.rotulo), ...(txt(b.acao.texto) ? { texto: txt(b.acao.texto).slice(0, L) } : {}) };
  return out;
}
export function garantirSalaDoMestre(x) {
  const o = obj(x) ? x : {};
  const C = A_CONVERSA_GUARDADA;
  const trocas = arr(o.trocas).map((t) => {
    if (!obj(t)) return null;
    const pergunta = txt(t.pergunta).slice(0, C.letras);
    const resposta = bilheteGuardado(t.resposta);
    if (!pergunta && !resposta) return null;
    const onde = obj(t.onde) ? { lugar: txt(t.onde.lugar).slice(0, C.letras), parte: txt(t.onde.parte).slice(0, C.letras) } : { lugar: "", parte: "" };
    return { pergunta, resposta, onde };
  }).filter(Boolean).slice(-C.trocas);
  return { v: C.v, trocas };
}
export function comATroca(sala, troca) {
  const s = garantirSalaDoMestre(sala);
  const t = obj(troca) ? troca : {};
  const nova = garantirSalaDoMestre({ trocas: [{ pergunta: t.pergunta, resposta: t.resposta, onde: t.onde }] }).trocas[0];
  if (!nova) return s;
  return { v: s.v, trocas: [...s.trocas, nova].slice(-A_CONVERSA_GUARDADA.trocas) };
}
/* onde a pergunta foi feita, para a divisória: o lugar e a parte do dia da mesa */
export function ondeDaPergunta(mesa0) {
  const m = mesaDe(mesa0);
  return { lugar: txt(m.onde && m.onde.lugar), parte: txt(m.onde && m.onde.parte) };
}
/* a conversa como a folha a desenha: uma divisória abre cada bloco de
   perguntas feitas no mesmo lugar e na mesma parte do dia (formas.md §SM 6) */
export function aConversaNaTela(sala) {
  const s = garantirSalaDoMestre(sala);
  const out = [];
  let antes = null;
  for (const t of s.trocas) {
    const chave = `${norm(t.onde.lugar)}|${norm(t.onde.parte)}`;
    if (chave !== antes && (t.onde.lugar || t.onde.parte)) out.push({ tipo: "divisoria", texto: [t.onde.lugar, t.onde.parte].filter(Boolean).join(" · ") });
    antes = chave;
    if (t.pergunta) out.push({ tipo: "pergunta", texto: t.pergunta });
    if (t.resposta) out.push({ tipo: "resposta", bilhete: t.resposta });
  }
  return out;
}
