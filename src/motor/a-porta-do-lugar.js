/* ============================================================
   A PORTA DO LUGAR (02/12/2026) — src/motor/a-porta-do-lugar.js

   A troca tem «uma porta só» desde 23/11 (uma-porta-so.js): toda frase de
   troca acaba aplicada, num cartão ou numa recusa dita. A frase que MOVE o
   herói não tinha porta nenhuma, e a 21.ª sessão jogada mediu o custo:

     · «vou até as estacas da guilda na estrada do oeste» foi lida como outra
       cidade (o resolver achou «a oeste») e o herói PARTIU na hora — três
       dias de estrada, sem cartão e sem volta;
     · «dou meia-volta: volto para <a cidade de onde saiu>» no meio da
       estrada não fez nada (a cidade de origem era a «de agora», e o
       resolver a exclui), a jornada seguiu para a outra cidade e a prosa
       chegou onde a ficha não estava. Não havia botão de voltar;
     · «procuro um abrigo … e montamos acampamento para dormir» virou um dado
       de navegação: o botão «Montar acampamento» fazia tudo certo, e a frase
       não chegava nele;
     · «levo o menino de volta para a mãe dele» não levou ninguém a lugar
       nenhum, e a prosa levou.

   A CLASSE: a frase da família do movimento (ir, voltar, partir, seguir,
   parar para descansar) não tinha um leitor único com saída garantida. Esta
   peça é esse leitor. Toda frase de movimento acaba em UMA de três:

     1. «cartao» — propõe, pelo cartão que já existe (a-proposta-da-frase.js):
        a cidade achada por descrição («Partir para X», com os dias e o que
        o herói disse), a meia-volta na estrada («Voltar para X», com a
        estrada já andada como preço), o seguir dito pelo nome do destino, o
        descanso fora dos muros («Dormir» / «Descansar um pouco», pelo mesmo
        executor do botão do acampamento) e o ir aonde está quem se leva
        («Ir até L»). NUNCA parte pela leitura: só o clique parte.
     2. «recusa» — uma linha do sistema na tela, em fala de mesa, que diz por
        que não dá e o que dá (no meio da estrada o rumo não se troca: dá para
        seguir ou voltar), e o fato para o Narrador pelo canal da viagem
        (`fato`: a chave de `oEnvelopeDoCaminho` e os dados). A frase segue
        para o turno: a recusa não engole o turno (a lição de «O TURNO NÃO
        MORRE AQUI», App.jsx).
     2b. «pergunta» — (03/12, Pacote I) o destino de cidade que o mapa não
        decide: o empate da descrição ou a cidade que não se acha. A linha é a
        pergunta numerada (com as cidades que o herói conhece e os dias), e
        `escolha` ({ candidatos, oQueDisse }) é a escolha pendente que o App
        guarda: o turno é a pergunta, e nada vai ao Narrador.
     2c. «aqui» — (05/12, Pacote Z) o lugar pedido é onde o herói já está: a
        banca aberta que o mercado mostra (com a linha que o diz) ou o sítio de
        agora dito pelo nome (sem linha). A frase segue para o turno, e o outro
        pedido dela vale sozinho (oPedidoQueValeAqui). A recusa pode trazer
        `veto` (o NÃO PODE do turno), quando não há fato do caminho que a diga.
     2d. «faz» — (05/12, Pacote AD) levar alguém que está à vista, sem caminho
        a fazer (sem destino, ou a entrega é aqui): `leva` é quem vem, e o App
        o executa pelo convite de sempre (aPortaDoLevar, abaixo).
     3. null — não é movimento («volto ao assunto», «vou pensar», «sigo o
        conselho dela», virar-se para alguém): a cascata segue como se esta
        porta não existisse.

   A decisão sai do OUVIDO (a família de cada ação da frase, o-ouvido.js) e
   do ESTADO (há estrada em curso? de onde e para onde? o que o mapa conhece?
   onde o herói sabe que a pessoa anda?) — nunca de uma lista de frases. As
   palavras que esta peça lê são classes de verbo (as raízes do voltar, do
   levar, do sono), como as tabelas do próprio ouvido.

   A VOLTA NÃO MUDA O FORMATO DO SAVE (`aJornadaDeVolta`): a jornada de volta
   é a mesma jornada com `para` = `de` (a forma que a volta à cidade de
   origem já tinha desde a 8.ª sessão), o trecho do tamanho da estrada já
   andada, os trechos andados ao contrário, e o percurso (campo que já
   existe) de onde o herói está até a origem — o mapa desenha a volta
   desde o ponto certo. Nenhum campo novo, nenhum campo mudado de forma.

     aPortaDoLugar({ frase, lugar }) → null | {
       caminho: "cartao" | "recusa" | "pergunta" | "aqui",
       escolha: { candidatos, oQueDisse } | null,   // só na pergunta
       tipo: "viagem" | "volta" | "seguir" | "sono" | "ausente" | "rumo" | "fechado" | "banca" | "sitio" | "pessoa",
       leitura: { …a leitura do cartão (aPropostaDaFrase) } | null,
       linha: "…a linha da tela" | "",
       fato: { qual, dados } | null,   // para oEnvelopeDoCaminho
       porque }
     lugar (o retrato): { cidade, lugar, jornada, mapa, extra, emLuta,
       encontro, masmorra, acampado, cena, sitios[{nome,onde,minutos}],
       conhecidos[], presentes[], estado, sono: { longo, curto },
       bancas[], bancasDaCidade[], anteriores[],   // 05/12 (Pacote Z): as bancas abertas e as da cidade; as últimas frases do jogador
       fechadas[], travas[{ nome, lei, motivo, dica, guardiao }] }   // 03/12: o que a lei do mundo fecha daqui

   Puro, determinístico, sem React. Provado em testes/teste-a-porta-do-lugar.mjs.
   ============================================================ */
import { oOuvido, asAcoesDaFrase } from "../o-ouvido.js";
import { resolverLugar, DESTINO_NA_ORACAO, perguntaDeAmbiguidade, perguntaDeVaguidade, aPerguntaDoDestino } from "../resolver.js";
import { NAO_E_PARTIDA, VOLTA_TEM_DESTINO, cidadeEhDestino, cidadeDeOrigem, pontoDoHeroi } from "../rastro.js";
import { tempoDoAvanco, progressoDaViagem, ESTADOS, HORAS_MARCHA_POR_DIA } from "../viagem.js";
import { DESCANSO_DA_FRASE, descansoDaFrase } from "../descanso.js";
import { oQueSeSabeDaPessoa } from "./a-proposta-da-frase.js";
import { aCenaDoOuvido } from "./a-cena-do-ouvido.js";
import { falaDaTrava, proximoAndar, oAndarDito } from "../lei-da-forma.js";
import { oSitioPeloNome, PALAVRAS_DO_TIPO, lugarPedido, contrair, tiposPedidos } from "../lugar.js";
import { oLevarDaFrase, aEntregaDoPasso } from "../o-acompanhante.js";
import { osNomesEscondidos } from "./a-resolucao-a-vista.js";

const ehObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const limpo = (x) => str(x).replace(/\s+/g, " ").trim();
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[‐-―]/g, "-").trim();
const mesmoNome = (a, b) => !!sem(a) && sem(a).replace(/^(o|a|os|as)\s+/, "") === sem(b).replace(/^(o|a|os|as)\s+/, "");
const tpl = (s, v) => str(s).replace(/\{([A-Z])\}/g, (_, k) => (v[k] != null ? v[k] : ""));
const palavras = (t) => sem(t).split(/[^a-z0-9-]+/).filter(Boolean);

/* ---------------- a tabela ---------------- */
export const A_PORTA_DO_LUGAR = Object.freeze({
  /* as três saídas (a terceira é null: não é movimento) */
  caminhos: Object.freeze(["cartao", "recusa", "pergunta"]),
  /* a família do ouvido que move, e a que para no lugar */
  familiaQueMove: "mover",
  familiaQueFica: "esperar",
  /* O VOLTAR: as raízes do verbo de dar meia-volta e a locução que o diz sem
     o verbo («dou meia-volta», «damos a volta»). Lidas sobre a ação que o
     ouvido já leu como movimento. */
  volta: Object.freeze({
    raizes: Object.freeze(["volt", "regress", "retorn", "retroced", "recu"]),
    locucoes: Object.freeze(["meia volta", "meia-volta", "a volta", "o caminho de volta", "de volta", "o mesmo caminho"]),
    /* a negação que, até três palavras antes, desfaz a volta («não vou voltar agora») */
    negacao: Object.freeze(["nao", "nunca", "nem", "jamais"]),
    /* 03/12 (Pacote L): as formas do voltar que são do herói (a primeira pessoa, o infinitivo, o «vamos») */
    doHeroi: Object.freeze(["volto", "voltamos", "voltar", "voltemos", "voltando", "regresso", "regressamos", "regressar", "regressemos", "regressando", "retorno", "retornamos", "retornar", "retornemos", "retornando",
      "recuo", "recuamos", "recuar", "recuemos", "recuando", "retrocedo", "retrocedemos", "retroceder", "retrocedamos"]),
    /* a volta com finalidade: o verbo de voltar, «para»/«pra», e a palavra seguinte inteira */
    paraFinalidade: /\b(?:volto|voltamos|voltar|voltemos|voltando|regresso|regressamos|regressar|retorno|retornamos|retornar)\s+(?:para|pra)\s+([a-z]+(?:-[a-z]+)?)/,
    /* a palavra depois do «para» que é verbo: o infinitivo, ou a forma com o pronome («busca-la») */
    finalidade: Object.freeze([/^[a-z]{2,}(ar|er|ir|or)$/, /^[a-z]{2,}-(lo|la|los|las|me|te|nos|lhe|lhes)$/]),
    /* 03/12 (Pacote L): a dúvida que, antes do voltar na mesma ação, faz dele pergunta e não decisão
       («pergunto à Lavinia SE devemos voltar», «SERÁ que voltamos?») — e a ação que termina em «?» */
    duvida: Object.freeze(["se", "sera"]),
  }),
  /* O LEVAR: o verbo de ir com alguém até um sítio ou uma pessoa (o ouvido o
     lê como «agir», porque levar também é carregar uma coisa — aqui só vale
     com uma pessoa conhecida como para-onde) */
  levar: Object.freeze({ raizes: Object.freeze(["lev", "conduz", "acompanh", "escolt", "gui", "trag", "trouxe"]) }),
  /* a preposição que diz o para-onde de uma pessoa («para a Morgane», «até o Kael») */
  paraOnde: Object.freeze(["para", "pra", "pro", "a", "ao", "ate", "junto a", "junto de", "de volta a", "de volta para", "de volta pra"]),
  /* O SONO FORA DOS MUROS: as raízes que fazem da ação de ficar um descanso
     (e não uma espera). As de `longo` são a noite; as de `curto`, a pausa.
     O que é noite e o que é breve sai da tabela do descanso (descanso.js). */
  sono: Object.freeze({
    longo: Object.freeze(["dorm", "durm", "adormec", "pernoit", "acamp", "bivaque", "acampamento"]),
    curto: Object.freeze(["descans", "cochil", "repous", "folego", "pausa"]),
    /* o verbo de parar que abre a ação («paramos para recuperar o fôlego»): com uma raiz de sono, é descanso */
    parar: Object.freeze(["paro", "paramos", "parar", "parada", "paremos"]),
  }),
  /* o que o resolver diz de cada pista, dito como mesa (o cartão mostra o
     que o herói descreveu; o «pelo nome» não se diz) */
  porqueDito: Object.freeze({
    capital: "é a capital", porto: "é um porto", fortaleza: "é uma fortaleza", aldeia: "é uma aldeia", grande: "é a maior cidade",
    montanha: "fica nas montanhas", floresta: "fica na floresta", deserto: "fica no deserto", pantano: "fica no pântano", gelo: "fica no gelo",
    minha: "é sua", visitada: "você já esteve lá", aliada: "é aliada", inimiga: "é inimiga",
    norte: "fica ao norte", sul: "fica ao sul", leste: "fica a leste", oeste: "fica a oeste",
  }),
  porqueCalado: Object.freeze(["pelo nome"]),
  /* 03/12 (Pacote N, a 23.ª A-T23 e «Partir para Andar 11»): O DESTINO QUE EXISTE E NÃO SE ALCANÇA AGORA.
     A cidade que a lei do mundo fecha daqui (o retrato traz `travas`, a trava da forma de cada uma, e
     `fechadas`, os nomes) não vira cartão com um «Partir» que não parte: vira a recusa dita — a linha
     da trava (falaDaTrava: o motivo de mundo e o que abre, se o sistema sabe) e o fato do caminho para
     o Narrador. O andar de cima dito sem nome («subo para o próximo andar», «atravesso o portal») é o
     andar que a lei do guardião dá (proximoAndar), e não «a cidade mais perto» do mapa. */
  fechado: Object.freeze({
    fato: "destinoFechado",
    lei: "guardiao",
    /* a cidade fechada de que o retrato não trouxe a trava (só o nome): a recusa sem motivo inventado */
    semMotivo: "⚿ Daqui não há caminho até {X} agora.",
    /* o motivo de mundo do andar de cima, quando a trava da cidade pedida só diz que não há caminho direto */
    junta: " ",
    acima: /\b(?:(?:proxim[oa]|outro)\s+andar|andar\s+(?:de\s+cima|seguinte|acima|superior)|sub[a-z]*\s+(?:(?:de|o|um|para\s+o|pro|ao)\s+)?andar|(?:sub|atravess|pass|cruz|entr)[a-z]*\s+(?:(?:pel[oa]|n[oa]|o|a|para\s+o|pro|ao)\s+)?portal)\b/,
  }),
  /* 03/12 (Pacote I): o para-onde da oração é um povoado («para a cidade…», «até uma vila», «para outra
     aldeia») — o movimento que precisa de uma cidade e, sem ela achada, pergunta. «Para a taverna da
     cidade» não: o para-onde é a taverna (um sítio daqui, das outras portas). */
  destinoDeCidade: /\b(?:para|pra|ate|a|ao|rumo a)\s+(?:(?:a|o|uma|um|outra|outro|alguma|algum|qualquer|essa|esta|aquela|nossa|minha)\s+)?(?:outra\s+)?(?:cidade|vila|aldeia|povoado|vilarejo|burgo|cidadela|lugarejo)\b/,
  /* as linhas da tela e do cartão — {D} a origem, {P} o destino da estrada,
     {X} o lugar que a frase pediu, {H} a estrada andada, {N} quem se leva */
  linhas: Object.freeze({
    rumoNaoMuda: "🧭 No meio da estrada para {P}, {X} fica para depois: dá para seguir até {P} ou voltar para {D}.",
    rumoNaoMudaNaVolta: "🧭 No caminho de volta a {P}, {X} fica para depois: termine a volta e parta de lá.",
    descrito: "{R} — foi o que você descreveu",
    deVolta: "{H} de marcha de volta",
    leva: "{N} vai com você",
  }),
  /* a estrada já andada, dita em horas ou dias de marcha */
  horas: Object.freeze({ umaHora: "1 h", horas: "{N} h", menosDeUma: "menos de 1 h", umDia: "1 dia", dias: "{N} dias" }),
  /* o fato ao Narrador: a chave do envelope do caminho (envelopes-do-turno.js) */
  fato: Object.freeze({ recusa: "rumoQueNaoMuda", volta: "meiaVolta" }),
  /* o ponto de partida da volta no mapa, sem nome (a origem da linha é a cidade) */
  pontoDaVolta: "",
  /* 03/12 (Pacote L, S13): O OUTRO PEDIDO DA FRASE. As famílias do ouvido que têm porta própria e que o cartão
     de movimento não faz (a troca, a espera): ditas junto de uma partida, ficam por fazer — e a tela diz. O
     convite («venha comigo») não está aqui: quem chama o faz antes do cartão. */
  outroPedido: Object.freeze({
    /* 08/12 (Pacote AJ, a 29.ª A-T4): e a luta — «volto para o Balcão e enfrento Kolvar»: a ida a outro sítio não leva a
       luta junto, e a luta não some calada; fica para depois, dita na tela */
    familias: Object.freeze(["trocar", "esperar", "lutar"]),
    linha: "⚑ «{X}» fica para depois: diga de novo quando quiser.",
    /* o veto do turno (NÃO PODE): a prosa não faz o que o sistema não fez */
    veto: "narrar «{X}» como feito: não aconteceu neste turno",
  }),
  /* 04/12 (Pacote V do lote da 21.ª, a 25.ª sessão, V3): O SÍTIO DE OUTRA CIDADE. «Vamos ao Touro do Rio Baixo»
     (o lugar da quest, em Ponto do Sul; o herói em Casa clara) não fez nada: nenhum cartão, nenhuma recusa, e a
     prosa pôs o grupo na rua. O retrato traz `longe` ([{ nome, cidade }], os sítios das outras cidades que o
     herói conhece no mapa): o que a frase de ir diz pelo nome vira o cartão «Partir para» a cidade dele, com a
     linha de onde fica. O nome próprio de lugar que ninguém tem (nem aqui, nem lá, nem pessoa, nem covil) é a
     recusa dita, com o fato de ferro ao Narrador (o sistema NÃO moveu). */
  longe: Object.freeze({
    linha: "{L} fica em {C}",
    desconhecido: "🧭 Você não conhece nenhum lugar chamado {X} — nem aqui, nem nas cidades que você conhece. Isto não aconteceu.",
    fato: "lugarDesconhecido",
    /* o nome próprio depois da preposição de rumo (no texto cru: a maiúscula diz o nome) */
    nome: /(?:^|[\s,])(?:a|ao|aos|à|às|até(?:\s+(?:a|o|à|ao|os|as))?|para(?:\s+(?:a|o|os|as))?|pra|pro|rumo\s+(?:a|ao|à))\s+((?:\p{Lu}[\p{Ll}\p{M}'’-]+)(?:\s+(?:(?:d[aeo]s?|de)\s+)?\p{Lu}[\p{Ll}\p{M}'’-]+)*)/gu,
    /* o nome é de LUGAR quando liga palavras («do», «da») ou abre por uma palavra de sítio */
    liga: /\s(?:d[aeo]s?|de)\s/,
    sitio: Object.freeze(["torre", "casa", "ponte", "poco", "porto", "castelo", "forte", "mina", "vale", "monte", "serra", "rio", "bosque", "floresta", "gruta", "caverna",
      "ruina", "ruinas", "salao", "palacio", "ermida", "abadia", "mosteiro", "convento", "estalagem", "taverna", "mercado", "praca", "templo", "cripta", "cemiterio", "farol",
      "moinho", "fazenda", "quinta", "solar", "pateo", "patio", "beco", "rua", "largo", "feira", "arena", "forja", "guilda", "biblioteca", "alfandega", "porta", "portao"]),
    minimo: 3,
  }),
  /* 04/12 (Pacote V, V5): A ESTRADA DE UMA CIDADE É IDA A ELA. «…pela estrada de Casa clara» não é a casa de muda
     nem nada: é a estrada para Casa clara (o cartão «Partir para Casa clara»). A via e a ligação, antes do nome. */
  estrada: /\b(?:estrada|caminho|trilha|rota)\s+(?:de|da|do|para|pra|que vai (?:a|ao|para|pra)|que leva (?:a|ao|para|pra))\s+$/,
  /* 04/12 (Pacote V, V5): VOCATIVO E PERGUNTA É FALA. «Ceridwen, chegamos a Casa clara. O que ainda falta…?»: a
     frase chama alguém da cena e pergunta-lhe — o verbo de chegar conta onde se está, não manda andar. Anda só
     quem, numa oração que não é a pergunta, PROPÕE ir (`propoe`: «vamos», «venha comigo»). */
  fala: Object.freeze({
    vocativo: /^\s*([^,:;.!?«»"“”]{2,48}?)\s*,/,
    propoe: /\b(vou|vamos|venha|venham|vem|sigamos|partamos|siga-me|sigam-me|me siga|me sigam|acompanhe|acompanhem|me acompanhe|bora|anda|andem)\b/,
  }),
  /* 04/12 (Pacote V, V9): PROCURAR UMA PESSOA É PARADEIRO E CAMINHO. «…procurar Quilla Passo-de-Gato e falar com
     ela» virou a busca no chão (o dado de Percepção e ◉ 72). A ação cujo verbo é procurar e cujo objeto é uma
     pessoa conhecida: aqui, é falar com ela (sem cartão); num sítio daqui, o cartão de ir; noutra cidade, o de
     partir; onde ninguém sabe, das outras portas (a procura de gente diz). */
  procura: Object.freeze({ raizes: Object.freeze(["procur", "busc"]), linhaLonge: "{N} anda {L}, em {C}" }),
  /* 05/12 (Pacote Z do lote da 21.ª, a 26.ª sessão, Y2): O QUE O JOGO MOSTRA, O JOGO CONHECE. O painel do Mercado
     mostrava «A BIGORNA DE FERRO · Armazém · Vila Serena», a pauta dizia «aqui estão só: …, quem atende A Bigorna de
     Ferro», e «Vou até a Bigorna de Ferro ver as ataduras» ouviu «Você não conhece nenhum lugar chamado Bigorna de
     Ferro» — a porta não conhecia o nome das bancas. O retrato traz `bancas` (as abertas de onde o herói está,
     mercado.js#asBancasAbertas: a mesma conta do painel) e `bancasDaCidade` (as da cidade, abertas ou não). A banca
     aberta atende onde o herói já está: não há caminho a fazer, e a frase segue (o outro pedido dela vale sozinho);
     a da cidade que daqui não atende (fora dos muros) é a recusa dita. Nunca «não conhece» para um nome da tela. */
  banca: Object.freeze({
    aqui: "🛒 {B} atende aqui mesmo: não é preciso ir a lugar nenhum.",
    fora: "🛒 {B} atende dentro dos muros de {C}: daqui de fora, não.",
    /* o nome dito pela cabeça só («vou até a Bigorna»): a palavra mais longa do nome, com a preposição de rumo antes */
    cabeca: 5,
    rumo: Object.freeze(["a", "ao", "aos", "as", "ate", "para", "pra", "pro", "na", "no"]),
  }),
  /* 05/12 (Pacote Z, a 26.ª, Y3): O PRONOME CHEGA À PESSOA. «Onde encontro Dagon Lâmina-Rápida? Quero ir falar com ele
     ainda hoje.» deu o paradeiro sem cartão, e o aviso falso de destino não reconhecido; «vou atrás dele», logo depois
     de perguntar onde estava Falk, não abriu nada. O pronome de pessoa que é o PARA-ONDE da oração (atrás dele, ao
     encontro dela, até ele, falar com ele, encontrá-lo) resolve, pela estrutura e pelo estado, para: (1) a pessoa
     nomeada antes na mesma frase; (2) a única de quem a frase anterior falou; (3) a única do passo aberto. Resolvido,
     é o mesmo caminho de quem diz o nome. Sem ninguém, a pergunta («atrás de quem?»), nunca o silêncio — salvo o
     clítico («encontrá-lo»), que pode ser uma coisa, e quem está em cena, de quem o ouvido cuida. */
  pronome: Object.freeze({
    destino: Object.freeze([
      Object.freeze({ rx: /\b(?:atras|em busca|a procura|ao encontro|no encalco|na pista)\s+(dele|dela)\b/, clitico: false }),
      Object.freeze({ rx: /\b(?:ate|junto|perto)\s+(?:de\s+)?(ele|ela|dele|dela)\b/, clitico: false }),
      Object.freeze({ rx: /\b(?:falar|conversar|ter|tratar|acertar as contas)\s+com\s+(ele|ela)\b/, clitico: false }),
      Object.freeze({ rx: /\b(?:procur|busc|encontr|ach|visit)[a-z]*-(lo|la)\b/, clitico: true }),
    ]),
    genero: Object.freeze({ ele: "m", dele: "m", lo: "m", ela: "f", dela: "f", la: "f" }),
    pergunta: "🧭 Atrás de quem? Diga o nome de quem você quer encontrar.",
  }),
  /* 05/12 (Pacote Z, Y3): e o mesmo para-onde dito pelo NOME, numa oração de ir («vou atrás de Falk», «quero ir falar
     com Dagon»): o que vem antes do nome da pessoa conhecida. O sítio ou a cidade nomeados na mesma oração mandam. */
  paraPessoa: Object.freeze(["atras de", "atras do", "atras da", "em busca de", "a procura de", "ao encontro de", "ao encontro do", "ao encontro da",
    "falar com", "falar com o", "falar com a", "conversar com", "conversar com o", "conversar com a", "ter com", "ter com o", "ter com a"]),
  /* 05/12 (Pacote AD do lote da 21.ª, a 27.ª T7/T8/T10): LEVAR ALGUÉM É UMA PORTA. A oração que leva uma pessoa
     (o-acompanhante.js#oLevarDaFrase) acaba em uma de quatro: «faz» (ela vem — o convite de sempre, que aceita quem
     o passo pede ao lado —, quando não há destino ou o destino é onde o herói já está); «cartao» (o «Ir até» ou o
     «Partir» de sempre, com quem vem); «pergunta» (o destino que nada liga: o sistema pergunta, não chuta um lugar);
     «recusa» (ela não está aqui, e onde anda, com o «isto não aconteceu» na tela e o veto na prosa). */
  levarAlguem: Object.freeze({
    ausente: "🤝 {N} não está aqui{O}. Isto não aconteceu.",
    onde: " (pelo que você sabe, anda {L})",
    veto: "narrar que {N} veio comigo ou foi entregue: {N} não está aqui",
    paraOnde: "🧭 Para onde você quer levar {N}? Diga o lugar ou a pessoa.",
    naoSabe: "🧭 Você não sabe onde {P} anda: diga para onde levar {N}.",
  }),
  /* 08/12 (Pacote AJ do lote da 21.ª, a 29.ª A-T9): TODO DESTINO DITO ACABA NA TELA. No Andar 2 da Torre (uma banca
     aberta, nenhum sítio de mercado) «vou até o mercado e compro um pão» não deu cartão, recusa nem linha: o tipo de
     lugar dito (PALAVRAS_DO_TIPO) não casava sítio nenhum, e a frase caía no envelope que só o Narrador lê — a prosa
     narrou a compra que não aconteceu. A oração de ir cujo para-onde é um TIPO de lugar (a palavra do tipo logo depois
     da preposição de rumo, em minúscula: o nome próprio é das outras portas) acaba em uma de três:
       · há um sítio desse tipo aqui: o cartão «Ir até» de sempre (o passo) — ou, se é o sítio onde o herói já está,
         «aqui» (o outro pedido da frase vale sozinho, oPedidoQueValeAqui);
       · o tipo existe aqui sem sítio próprio (`presenca`: o campo do retrato que o prova — o mercado, pelas bancas
         abertas que o painel mostra) ou é o tipo do sítio onde o herói está: «aqui», com a linha;
       · nada disso: a recusa dita («isto não aconteceu»), com o fato de ferro ao Narrador e o outro pedido da frase
         dito «fica para depois». As bancas da cidade fechadas daqui (fora dos muros) são a recusa de sempre (banca.fora).
     `aberto`: a palavra do tipo que nomeia o chão aberto do povoado («a praça»): fora de qualquer sítio, é onde o herói
     já está; dentro de um, não se decide aqui (nunca a recusa). */
  tipoDito: Object.freeze({
    rumo: /(?:^|\s)(?:ate(?:\s+(?:a|o|as|os))?|para(?:\s+(?:a|o|as|os))?|pra|pro|pras|pros|ao|aos|a|as|na|no|nas|nos|rumo\s+(?:a|ao|as|aos))\s+(?:(?:a|o|as|os|um|uma|algum|alguma|alguns|algumas|outro|outra|outros|outras|qualquer)\s+)?$/,
    presenca: Object.freeze({ mercado: Object.freeze({ aqui: "bancas", naCidade: "bancasDaCidade" }) }),
    aberto: Object.freeze(["praca"]),
    aquiBancas: "🛒 Há quem venda aqui mesmo ({B}): não é preciso ir a lugar nenhum.",
    aquiLugar: "🧭 Você já está {E}: não é preciso ir a lugar nenhum.",
    fora: "🧭 Não há {X} que você conheça em {C}. Isto não aconteceu.",
    semCidade: "🧭 Não há {X} que você conheça por aqui. Isto não aconteceu.",
    fato: "lugarDesconhecido",
    juntaBancas: ", ",
  }),
  /* 08/12 (Pacote AL do lote da 21.ª, a 30.ª A-T8): A PORTA RESPONDE EM TODO ESTADO DE LUGAR. A caminho do Andar 2 (o
     lugar nulo, a viagem em curso) «vou até o mercado e compro…» não deu cartão, recusa nem linha: a regra do AJ só
     corria dentro de uma cidade ou de um andar, e na estrada a porta só lia cidades — a prosa pôs o herói na banca do
     andar de baixo. No meio de uma viagem, o destino dito (o sítio pelo nome, a pessoa, o tipo de lugar, o nome que
     ninguém tem) acaba em uma de três: é da cidade para onde se vai (seguir), da cidade de onde se saiu (voltar), ou a
     recusa dita, com as saídas que a viagem oferece daqui e «isto não aconteceu», o fato do rumo ao Narrador e o veto
     na pauta. A outra ação da frase fica «para depois» (outroPedido), como na ida recusada do AJ. O que a própria
     estrada tem (a feição de um trecho da jornada) não se recusa: é onde o herói já está. */
  emTransito: Object.freeze({
    tipo: "🧭 No meio da estrada para {P} não há {X}: dá para {S}. Isto não aconteceu.",
    longe: "🧭 {X} fica em {C}, e você está no meio da estrada para {P}: dá para {S}. Isto não aconteceu.",
    nome: "🧭 No meio da estrada para {P}, {X} não está ao seu alcance: dá para {S}. Isto não aconteceu.",
    /* as saídas que a viagem já oferece (os botões de sempre): seguir, voltar (fora da volta) e acampar (fora do acampamento) */
    saidas: Object.freeze({ seguir: "seguir até {P}", voltar: "voltar para {D}", acampar: "acampar" }),
    junta: ", ",
    ultima: " ou ",
    veto: "narrar que saí da estrada ou cheguei a outro lugar: estou a caminho de {P}, e isto não aconteceu",
    /* o artigo que a preposição de rumo traz contraído («ao mercado», «na feira»), para o fato dizer «o mercado» */
    artigo: Object.freeze({ a: "a", as: "as", o: "o", os: "os", um: "um", uma: "uma", ao: "o", aos: "os", no: "o", nos: "os", pro: "o", pros: "os", na: "a", nas: "as", pra: "a", pras: "as" }),
  }),
});

/* ---------------- leituras ---------------- */
const P = A_PORTA_DO_LUGAR;
const temRaiz = (t, raizes) => palavras(t).some((w) => raizes.some((r) => w.startsWith(r)));
const temLocucao = (t, locs) => { const n = ` ${sem(t).replace(/[^a-z0-9-]+/g, " ")} `; return locs.some((l) => n.includes(` ${l} `)); };
/* a volta negada dentro da oração que o ouvido leu por outro verbo («não vou voltar agora, seguimos sem
   pressa»: o ouvido lê o «seguimos», e o «não» é do voltar) — até duas palavras entre a negação e a volta */
const voltaNegada = (t) => {
  const w = palavras(t);
  return w.some((x, i) => (P.volta.raizes.some((r) => x.startsWith(r)) || (x === "volta" && w[i - 1] === "de")) && w.slice(Math.max(0, i - 3), i).some((y) => P.volta.negacao.includes(y)));
};
const ehVolta = (t) => (temRaiz(t, P.volta.raizes) || temLocucao(t, P.volta.locucoes)) && !voltaNegada(t);

/* a estrada andada, dita como mesa */
export function aEstradaDita(minutos) {
  const m = Math.max(0, Number(minutos) || 0);
  const H = P.horas;
  const dias = m / (HORAS_MARCHA_POR_DIA * 60);
  if (dias >= 1) { const d = Math.round(dias * 2) / 2; return d === 1 ? H.umDia : tpl(H.dias, { N: String(d).replace(".", ",") }); }
  if (m < 60) return H.menosDeUma;
  const h = Math.round(m / 60);
  return h === 1 ? H.umaHora : tpl(H.horas, { N: h });
}

/* ---------------- A JORNADA DE VOLTA ----------------
   A mesma jornada, voltada para a cidade de onde saiu: `para` = `de`, o
   trecho do tamanho do que já se andou (andado zero), os trechos andados ao
   contrário, e o percurso de onde o herói está agora até a origem. Sem
   estrada andada, não há volta a fazer (devolve null: quem chama fecha a
   jornada). A jornada sem destino, a de volta (de = para) e a que não é
   objeto também devolvem null. */
export function aJornadaDeVolta(jornada, ctx) {
  if (!ehObj(jornada)) return null;
  const de = limpo(jornada.de);
  if (!de || de === "a última parada" || !limpo(jornada.para) || mesmoNome(de, jornada.para)) return null;
  const total = Math.max(1, Number(jornada.totalMin) || 0);
  const andado = Math.max(0, Math.min(total, Number(jornada.andadoMin) || 0));
  if (andado <= 0) return null;
  const f = andado / total;
  const c = ehObj(ctx) ? ctx : {};
  const { alvo: _alvo, percurso: _percurso, encontro: _encontro, trechos: _trechos, semDestino: _sd, ...resto } = jornada;
  const trechos = arr(jornada.trechos);
  const andados = trechos.length ? trechos.slice(0, Math.max(1, Math.ceil(f * trechos.length))).reverse() : null;
  const volta = {
    ...resto,
    para: de,
    km: Math.round((Number(jornada.km) || 0) * f),
    dias: Math.max(0.1, Math.round((andado / (HORAS_MARCHA_POR_DIA * 60)) * 10) / 10),
    totalMin: Math.round(andado),
    andadoMin: 0,
    estado: ESTADOS.emCurso,
    motivoPausa: "",
    ...(andados ? { trechos: andados } : {}),
  };
  /* o percurso: de onde o herói está (o ponto da jornada de ida) até a origem */
  try {
    const aqui = pontoDoHeroi({ cidadeAtual: de, jornada, mapa: c.mapa });
    const cid = arr(ehObj(c.mapa) ? c.mapa.cidades : []).find((x) => ehObj(x) && mesmoNome(x.nome, de));
    const origem = ehObj(jornada.alvo) && ehObj(jornada.alvo.origem) && Number.isFinite(Number(jornada.alvo.origem.x)) ? jornada.alvo.origem : cid;
    if (aqui && origem && Number.isFinite(Number(aqui.x)) && Number.isFinite(Number(origem.x))) {
      const h = Math.round((andado / 60) * 100) / 100;
      volta.percurso = [
        { nome: P.pontoDaVolta, x: Number(aqui.x), y: Number(aqui.y), h: 0 },
        { nome: de, x: Number(origem.x), y: Number(origem.y), h },
      ];
    }
  } catch { /* o percurso é o desenho: sem ele, o mapa liga as duas pontas */ }
  return volta;
}

/* a leitura do cartão da volta: o destino, o tempo de um avanço, os avanços e a estrada andada */
export function aLeituraDaVolta(jornada, ctx) {
  const v = aJornadaDeVolta(jornada, ctx);
  if (!v) return null;
  const p = progressoDaViagem(v);
  /* Pacote E (03/12): o tempo é o que o relógio cobra pelo avanço da volta (tempoDoAvanco), não só o passo */
  const c = ehObj(ctx) ? ctx : {};
  return { para: v.para, minutos: tempoDoAvanco(v, c.ritmo), faltam: p ? p.turnosRestantes : null, estrada: aEstradaDita(v.totalMin) };
}

/* a jornada em curso, com destino (a sem destino é das portas de sempre) */
const estradaEmCurso = (j) => ehObj(j) && !!limpo(j.para) && !!limpo(j.de) && j.estado !== ESTADOS.concluida;
const deVolta = (j) => ehObj(j) && mesmoNome(j.de, j.para);

/* a cidade que a oração nomeia como para-onde (CIDADE_COMO_DESTINO, rastro.js) */
function cidadeNomeada(oracao, mapa) {
  const n = sem(oracao);
  let melhor = null;
  for (const c of arr(ehObj(mapa) ? mapa.cidades : [])) {
    if (!ehObj(c) || !limpo(c.nome)) continue;
    const k = sem(c.nome);
    if (k.length >= 3 && cidadeEhDestino(n, k) && (!melhor || k.length > sem(melhor).length)) melhor = c.nome;
  }
  return melhor;
}

/* o que vem depois da volta aponta OUTRO sítio que não a cidade? («volto ao
   assunto», «volto para a carroça»: não é dar meia-volta na estrada) */
function voltaParaOutraCoisa(oracao) {
  const n = sem(oracao);
  const m = n.match(VOLTA_TEM_DESTINO.outroSitio);
  if (!m || VOLTA_TEM_DESTINO.aCidade.includes(m[2])) return false;
  /* 03/12 (Pacote L): a oração de finalidade («voltar para buscá-la», «volto pra avisar») diz POR QUE se volta,
     e não PARA ONDE — a palavra depois do «para» é um verbo (o infinitivo, ou a forma com o pronome). O
     «voltar a falar» não: é o fazer de novo, e continua outra coisa. */
  const fin = n.match(P.volta.paraFinalidade);
  return !(fin && P.volta.finalidade.some((rx) => rx.test(fin[1])));
}
/* a volta do herói: o verbo de voltar na primeira pessoa ou no infinitivo («volto», «voltamos», «melhor
   voltar»), e não o de outra pessoa («Halvard volta para a fogueira») */
const voltaDoHeroi = (t) => !/\?/.test(String(t || "")) && palavras(t).some((w, i, ws) => P.volta.doHeroi.includes(w)
  && !voltaNegada(ws.slice(Math.max(0, i - 3), i + 1).join(" ")) && !ws.slice(0, i).some((x) => P.volta.duvida.includes(x)));

/* a volta que aponta um lugar («retornamos à capital»), e não outro verbo («volto a falar com…») */
function voltaAUmLugar(oracao) {
  const m = sem(oracao).match(VOLTA_TEM_DESTINO.outroSitio);
  return !!m && !/^[a-z]+(ar|er|ir)$/.test(m[2]);
}

/* o descanso que a ação pede: a tabela do descanso primeiro; senão a ação
   que o ouvido leu como «ficar» com uma raiz de sono */
function oSonoDaAcao(trecho, familia) {
  let d = null;
  try { d = descansoDaFrase(trecho, {}); } catch { d = null; }
  if (d && (d.tipo === "longo" || d.tipo === "curto")) return d.tipo;
  const n = sem(trecho);
  const abre = palavras(n).filter((w) => !["eu", "nos", "entao", "e", "ai", "agora", "aqui", "um", "uma", "pouco", "fazemos", "faco"].includes(w))[0] || "";
  if (familia !== P.familiaQueFica && !temRaiz(n, ["acampamento", "bivaque"]) && !P.sono.parar.includes(abre)) return null;
  if (DESCANSO_DA_FRASE.naoE.test(n)) return null;
  const longo = temRaiz(n, P.sono.longo), curto = temRaiz(n, P.sono.curto);
  if (!longo && !curto) return null;
  const rx = (l) => new RegExp(`\\b(?:${l.map((x) => x.replace(/ /g, "\\s+")).join("|")})\\b`);
  if (rx(DESCANSO_DA_FRASE.breve).test(n)) return "curto";
  return longo || rx(DESCANSO_DA_FRASE.daNoite).test(n) ? "longo" : "curto";
}

/* a pessoa conhecida que a oração põe como para-onde («levo X para a Morgane») */
function aPessoaParaOnde(oracao, conhecidos) {
  const n = ` ${sem(oracao).replace(/[^a-z0-9-]+/g, " ")} `;
  let achou = null;
  for (const nome of arr(conhecidos).map(limpo).filter(Boolean)) {
    const inteiro = sem(nome).replace(/[^a-z0-9-]+/g, " ").trim();
    const primeiro = inteiro.split(" ")[0];
    for (const alvo of [inteiro, primeiro.length >= 4 ? primeiro : null].filter(Boolean)) {
      for (const pr of P.paraOnde) {
        const i = n.indexOf(` ${pr} ${alvo} `), j = n.indexOf(` ${pr} o ${alvo} `), k = n.indexOf(` ${pr} a ${alvo} `);
        const onde = Math.max(i, j, k);
        if (onde >= 0 && (!achou || onde < achou.onde)) achou = { nome, onde };
      }
    }
  }
  return achou ? achou.nome : null;
}

/* o registo grava «Sítio, Cidade» num campo só: a cidade que o mapa conhece sai para o lado dela */
function aMoradaComCidade(x, mapa) {
  if (!ehObj(x) || limpo(x.cidade)) return x;
  const partes = limpo(x.lugar).split(",").map(limpo);
  if (partes.length < 2) return x;
  const cid = partes[partes.length - 1];
  if (!arr(ehObj(mapa) ? mapa.cidades : []).some((c) => ehObj(c) && mesmoNome(c.nome, cid))) return x;
  return { ...x, lugar: partes.slice(0, -1).join(", "), cidade: cid };
}

/* as ações da frase, cada uma com a leitura do ouvido (a negada, a pergunta,
   a hipótese e a fala não movem ninguém) */
function asAcoes(frase, cena) {
  const out = [];
  for (const trecho of asAcoesDaFrase(frase)) {
    /* 05/12 (Pacote Z, Y3): a pergunta é uma oração — «Onde encontro Dagon? Quero ir falar com ele» tem a pergunta (que
       não move) e a ida (que move). O «?» fica com a oração dele: «Vamos à praça?» continua pergunta. */
    for (const parte of trecho.split(/[:;.!]+|(?<=\?)/).map(limpo).filter(Boolean)) {
      let o = null;
      try { o = oOuvido(parte, ehObj(cena) ? cena : {}); } catch { o = null; }
      if (!o || o.negada || o.condicional || o.fala || o.pergunta) continue;
      if (NAO_E_PARTIDA.rx.test(sem(parte))) continue;
      out.push({ trecho: parte, familia: o.familia, quem: o.quem || null, quemEstado: o.quemEstado || null });
    }
  }
  return out;
}

/* 08/12 (Pacote AJ): as ações da frase como a porta as lê ([{ trecho, familia }]) — a luta que a lei abre pergunta se
   uma delas é ida (a-luta-que-a-lei-abre.js#aIdaPassaNaFrente) */
export function asAcoesDaFraseDeIr(frase, lugar) {
  try {
    const L = ehObj(lugar) ? lugar : {};
    let cena = ehObj(L.cena) ? L.cena : null;
    if (!cena && ehObj(L.retratoDoOuvido)) { try { cena = aCenaDoOuvido(L.retratoDoOuvido); } catch { cena = null; } }
    return asAcoes(limpo(frase), cena).map((a) => ({ trecho: a.trecho, familia: a.familia }));
  } catch { return []; }
}

/* ---------------- 04/12 (Pacote V): andar e procurar ---------------- */
const nomeDe = (x) => limpo(typeof x === "string" ? x : ehObj(x) ? x.nome : "");
const primeiroNome = (n) => sem(n).split(/[\s,]+/)[0] || "";
const asCidades = (L) => arr(ehObj(L) && ehObj(L.mapa) ? L.mapa.cidades : []).map(nomeDe).filter(Boolean);

/* VOCATIVO E PERGUNTA É FALA (A_PORTA_DO_LUGAR.fala): a frase abre chamando alguém que o herói conhece pelo
   nome, tem pergunta, e nenhuma oração que não seja a pergunta propõe ir. `pessoas`: os nomes (ou { nome }). */
export function aFalaQueNaoAnda(frase, ctx) {
  try {
    const cru = limpo(frase);
    if (!cru.includes("?")) return false;
    const m = cru.match(P.fala.vocativo);
    if (!m) return false;
    const voc = sem(m[1]).replace(/^(o|a|seu|dona|senhor|senhora)\s+/, "");
    if (voc.length < 3) return false;
    const pessoas = arr(ehObj(ctx) ? ctx.pessoas : []).map(nomeDe).filter(Boolean);
    if (!pessoas.some((p) => sem(p) === voc || primeiroNome(p) === voc || primeiroNome(p) === primeiroNome(voc) && primeiroNome(voc).length >= 3)) return false;
    const declaradas = cru.split(/(?<=[.!?])\s+/).filter((o) => o && !/\?\s*$/.test(o));
    return !declaradas.some((o) => P.fala.propoe.test(sem(o)));
  } catch { return false; }
}

/* a cidade cuja ESTRADA a oração toma («pela estrada de Casa clara», «pego o caminho para Rio Rasa») */
function aCidadeDaEstrada(oracao, L) {
  const n = sem(oracao);
  let melhor = null;
  for (const c of asCidades(L)) {
    const k = sem(c);
    if (k.length < 3) continue;
    let i = n.indexOf(k);
    while (i >= 0) {
      const inteiro = !/[a-z0-9]/.test(n.charAt(i - 1) || "") && !/[a-z0-9]/.test(n.charAt(i + k.length) || "");
      if (inteiro && P.estrada.test(n.slice(0, i)) && (!melhor || k.length > sem(melhor).length)) melhor = c;
      i = n.indexOf(k, i + 1);
    }
  }
  return melhor;
}

/* o nome próprio de LUGAR que a oração pede e que ninguém tem: nem um sítio (daqui ou de lá), nem uma cidade,
   nem uma pessoa, nem um covil que o herói conheça (`masmorras`), nem uma pista do cânone (`extra`) */
function oLugarQueNinguemTem(oracao, L) {
  const D = P.longe;
  const tipos = new Set(Object.values(PALAVRAS_DO_TIPO).flat().filter((p) => !p.includes(" ")));
  const conhecidos = [...arr(L.conhecidos), ...arr(L.presentes), ...asCidades(L), ...arr(L.masmorras),
    ...arr(L.sitios), ...arr(L.longe), ...arr(L.extra), ...asBancas(L), ...arr(L.bancasDaCidade)].map(nomeDe).filter(Boolean).map((x) => sem(x).replace(/^(o|a|os|as)\s+/, ""));
  const rx = new RegExp(D.nome.source, "gu");
  let m;
  while ((m = rx.exec(str(oracao)))) {
    const X = limpo(m[1]);
    const x = sem(X);
    if (x.length < D.minimo) continue;
    const primeira = x.split(/\s+/)[0];
    const deLugar = D.liga.test(` ${x} `) || D.sitio.includes(primeira) || tipos.has(primeira);
    if (!deLugar) continue;
    /* quem o herói conhece pelo nome, ou o sítio que já existe, não é «ninguém tem» */
    if (conhecidos.some((k) => k === x || k.includes(x) || (x.includes(k) && k.length >= 4) || k.split(/[\s,]+/)[0] === primeira && primeira.length >= 4 && !D.sitio.includes(primeira) && !tipos.has(primeira))) continue;
    return X;
  }
  return null;
}
export function oLugarDesconhecido(nome, L) {
  const X = limpo(nome);
  if (!X) return null;
  return {
    caminho: "recusa", tipo: "desconhecido", leitura: null,
    linha: tpl(P.longe.desconhecido, { X }),
    fato: { qual: P.longe.fato, dados: { nome: X, de: limpo(ehObj(L) ? L.cidade : "") } },
    porque: "o lugar que ninguém conhece é a recusa dita, nunca o silêncio nem a prosa a inventá-lo",
  };
}

/* ---------------- 05/12 (Pacote Z): o que o jogo mostra, o jogo conhece ---------------- */
const asBancas = (L) => arr(ehObj(L) ? L.bancas : []).map(nomeDe).filter(Boolean);
const semArt = (x) => sem(x).replace(/^(o|a|os|as)\s+/, "");
const naOracao = (n, alvo) => !!alvo && new RegExp(`(?:^|[^a-z0-9-])${alvo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9-])`).test(n);

/* a banca que a oração nomeia: o nome inteiro (sem o artigo), ou a cabeça dele depois da preposição de rumo, se só
   uma banca a tem → o nome, ou "" */
export function aBancaDaOracao(oracao, nomes) {
  const n = ` ${sem(oracao).replace(/[^a-z0-9-]+/g, " ")} `;
  const lista = arr(nomes).map(nomeDe).filter(Boolean);
  const inteiro = lista.filter((b) => semArt(b).length >= 4 && naOracao(n, semArt(b).replace(/[^a-z0-9-]+/g, " ").trim()))
    .sort((a, b) => semArt(b).length - semArt(a).length)[0];
  if (inteiro) return inteiro;
  const B = P.banca;
  const cabecaDe = (b) => palavras(semArt(b)).filter((w) => w.length >= B.cabeca).sort((x, y) => y.length - x.length)[0] || "";
  const porCabeca = lista.filter((b) => { const c = cabecaDe(b); return c && B.rumo.some((r) => n.includes(` ${r} ${c} `) || n.includes(` ${r} o ${c} `) || n.includes(` ${r} a ${c} `)); });
  return porCabeca.length === 1 ? porCabeca[0] : "";
}

/* a saída da banca nomeada: aberta aqui, a frase segue (caminho «aqui», com a linha); da cidade e fechada daqui, a
   recusa dita; de nenhuma das duas listas, null */
function aBancaPedida(a, L) {
  const aberta = aBancaDaOracao(a.trecho, asBancas(L));
  if (aberta) return { caminho: "aqui", tipo: "banca", leitura: null, linha: tpl(P.banca.aqui, { B: aberta }), fato: null, porque: "a banca que o mercado mostra atende onde o herói já está" };
  const daCidade = aBancaDaOracao(a.trecho, arr(L.bancasDaCidade));
  if (daCidade && limpo(L.cidade)) {
    return { caminho: "recusa", tipo: "banca", leitura: null, linha: tpl(P.banca.fora, { B: daCidade, C: limpo(L.cidade) }), fato: null,
      veto: tpl(P.outroPedido.veto, { X: limpo(a.trecho) }), porque: "a banca da cidade não atende fora dos muros: a recusa dita, nunca «não conhece»" };
  }
  return null;
}

/* a gente que a frase pode querer encontrar: quem o herói conhece, quem está à vista e quem o passo pede — menos o
   nome que a quest esconde (quem o herói ainda não conhece não se acha pelo nome) */
function aGenteDaFrase(L) {
  const passos = arr(ehObj(L.estado) ? L.estado.passos : []);
  const escondidos = osNomesEscondidos(passos).map((x) => primeiroNome(x.nome));
  const doPasso = passos.flatMap((p) => arr(ehObj(p) && ehObj(p.candidatos) ? p.candidatos.pessoa : []).map(nomeDe)).filter(Boolean);
  const todos = [...arr(L.conhecidos), ...arr(L.presentes), ...doPasso].map(nomeDe).filter(Boolean);
  const vale = (n) => !escondidos.includes(primeiroNome(n));
  const uniq = (l) => l.filter((x, i) => vale(x) && l.findIndex((y) => sem(y) === sem(x)) === i);
  return { todos: uniq(todos), doPasso: uniq(doPasso) };
}
/* os nomes de gente que um texto diz (o inteiro, ou o primeiro nome de quatro letras ou mais), com a posição */
function osNomesDitos(texto, pessoas) {
  const n = ` ${sem(texto).replace(/[^a-z0-9-]+/g, " ")} `;
  const out = [];
  for (const nome of arr(pessoas)) {
    const inteiro = sem(nome).replace(/[^a-z0-9-]+/g, " ").trim();
    const p1 = inteiro.split(" ")[0];
    let i = -1;
    for (const alvo of [inteiro, p1.length >= 4 ? p1 : null].filter(Boolean)) i = Math.max(i, n.lastIndexOf(` ${alvo} `));
    if (i >= 0) out.push({ nome, i });
  }
  return out.sort((x, y) => x.i - y.i);
}
const femDe = (nome) => /a$/.test(primeiroNome(nome));
const concorda = (nome, g) => !g || (g === "f" ? femDe(nome) : !femDe(nome));

/* O PRONOME DE DESTINO (P.pronome): a oração diz ir até alguém por pronome → { i, genero, clitico } | null */
export function oPronomeDeDestino(oracao) {
  const n = sem(oracao);
  for (const d of P.pronome.destino) { const m = n.match(d.rx); if (m) return { i: m.index, genero: P.pronome.genero[m[1]] || "", clitico: !!d.clitico }; }
  return null;
}
/* a quem o pronome de destino chega → null (não há pronome de destino, ou ele é de quem está aqui/de uma coisa)
   | { nome } | { pergunta: true }. `L.anteriores`: as últimas frases do jogador (a mais recente por último). */
export function aPessoaDoPronome(oracao, frase, L0) {
  try {
    const L = ehObj(L0) ? L0 : {};
    const pr = oPronomeDeDestino(oracao);
    if (!pr) return null;
    const { todos, doPasso } = aGenteDaFrase(L);
    /* 1. a pessoa nomeada antes, na mesma frase (a mais perto do pronome; o gênero desempata) */
    const nf = sem(frase), nt = sem(oracao);
    const i0 = Math.max(0, nf.indexOf(nt));
    const ditos = osNomesDitos(nf.slice(0, i0 + pr.i), todos);
    if (ditos.length) { const c = ditos.filter((x) => concorda(x.nome, pr.genero)); return { nome: (c.length ? c : ditos)[(c.length ? c : ditos).length - 1].nome }; }
    /* 2. a única pessoa de quem a frase anterior falou */
    const ant = arr(L.anteriores).map(limpo).filter((x) => x && sem(x) !== sem(frase));
    if (ant.length) {
      const u = [...new Set(osNomesDitos(ant[ant.length - 1], todos).map((x) => x.nome))];
      const c = u.filter((x) => concorda(x, pr.genero));
      if (u.length === 1) return { nome: u[0] };
      if (c.length === 1) return { nome: c[0] };
    }
    /* quem está em cena é o «ele» da conversa: o ouvido decide (o pronome não é para-onde de quem já está aqui) */
    if (arr(L.presentes).length) return null;
    /* 3. a única pessoa do passo aberto */
    if (doPasso.length === 1) return { nome: doPasso[0] };
    return pr.clitico ? null : { pergunta: true };
  } catch { return null; }
}
/* a pessoa conhecida que a oração de ir põe como para-onde pelo nome, com a locução antes («atrás de Falk», «falar
   com Dagon») → o nome, ou null */
function aPessoaPeloRumo(oracao, pessoas) {
  const n = ` ${sem(oracao).replace(/[^a-z0-9-]+/g, " ")} `;
  let achou = null;
  for (const nome of arr(pessoas)) {
    const inteiro = sem(nome).replace(/[^a-z0-9-]+/g, " ").trim();
    const p1 = inteiro.split(" ")[0];
    for (const alvo of [inteiro, p1.length >= 4 ? p1 : null].filter(Boolean)) {
      for (const pr of P.paraPessoa) {
        const i = n.indexOf(` ${pr} ${alvo} `);
        if (i >= 0 && (!achou || i < achou.i)) achou = { nome, i };
      }
    }
  }
  return achou ? achou.nome : null;
}
/* a oração nomeia um lugar (um sítio daqui ou de lá, uma cidade, uma banca)? — então o lugar manda, e não a pessoa */
function nomeiaUmLugar(oracao, L) {
  const cidades = asCidades(L);
  try { const s = oSitioPeloNome(oracao, [...arr(L.sitios), ...arr(L.longe)], { cidades }); if (s && s.inteiro) return true; } catch { /* segue */ }
  if (cidadeNomeada(oracao, L.mapa)) return true;
  return !!aBancaDaOracao(oracao, [...asBancas(L), ...arr(L.bancasDaCidade)]);
}

/* O OUTRO PEDIDO QUE VALE AQUI (05/12, Pacote Z, Y4). «Vou ao Prego Amargo e digo ao dono: fico com a armadura…»
   — a banca atende onde o herói já está, e o «ir» não tem o que fazer: o outro pedido da frase vale sozinho (a
   compra propõe ou recusa de verdade). → as orações da frase que não são o movimento, pela ordem, quando a porta diz
   que o lugar pedido é onde o herói já está; senão []. Quem chama as lê pela porta da troca. */
export function oPedidoQueValeAqui(frase, lugar) {
  try {
    const r = aPortaDoLugar({ frase, lugar });
    if (!r || r.caminho !== "aqui") return [];
    return arr(r.outros).filter((x) => ehObj(x) && x.familia !== P.familiaQueMove && limpo(x.trecho)).map((x) => limpo(x.trecho));
  } catch { return []; }
}
/* A IDA RECUSADA FECHA O OUTRO PEDIDO (08/12, Pacote AJ, a 29.ª A-T9): a frase de ir com outra ação, e a ida recusada
   (o lugar que você não conhece, o tipo que a cidade não tem, a estrada que não muda) → true: o outro pedido «fica para
   depois» (asLinhasDoOutroPedido), e a porta da troca não o executa calada como se o herói tivesse chegado. Decide pela
   saída da porta (caminho e outros), nunca pela palavra */
export function aIdaRecusadaFechaOPedido(frase, lugar) {
  try {
    const r = aPortaDoLugar({ frase, lugar });
    return !!(r && r.caminho === "recusa" && arr(r.outros).some((x) => ehObj(x) && x.familia !== P.familiaQueMove && limpo(x.trecho)));
  } catch { return false; }
}
/* OS OUTROS PEDIDOS DA FRASE DE IR (05/12, Pacote Z, Y4): a frase que tem um movimento e outras ações → as outras
   ({ trecho, familia }), para o cartão do passo dizer «fica para depois» (asLinhasDoOutroPedido); sem movimento, [] */
export function osOutrosPedidosDaFrase(frase, lugar) {
  try {
    const L = ehObj(lugar) ? lugar : {};
    let cena = ehObj(L.cena) ? L.cena : null;
    if (!cena && ehObj(L.retratoDoOuvido)) { try { cena = aCenaDoOuvido(L.retratoDoOuvido); } catch { cena = null; } }
    const acoes = asAcoes(limpo(frase), cena);
    if (!acoes.some((a) => a.familia === P.familiaQueMove)) return [];
    /* 08/12 (Pacote AH): o sono da frase de ir a pé não fica para depois — o passo anda no topo do turno e o sono escrito
       dorme no lugar de chegada (a-proposta-da-frase.js: o cartão leva «e dormir»); dizer «fica para depois» seria mentir */
    const dorme = (a) => { try { return !!descansoDaFrase(a.trecho, { sitios: arr(L.sitios) }); } catch { return false; } };
    return acoes.filter((a) => a.familia !== P.familiaQueMove && !dorme(a)).map((a) => ({ trecho: a.trecho, familia: a.familia, quem: a.quem }));
  } catch { return []; }
}
/* O DESTINO QUE NÃO É CIDADE (05/12, Pacote Z, Y3): o aviso «destino não reconhecido» é sobre cidades do mapa; ele
   nunca dispara quando o para-onde da frase é uma pessoa (pelo nome ou por pronome), uma banca ou um sítio que o jogo
   mostra → "pessoa" | "banca" | "sitio" | "" */
export function oDestinoQueNaoECidade(frase, lugar) {
  try {
    const L = ehObj(lugar) ? lugar : {};
    const f = limpo(frase);
    const { todos } = aGenteDaFrase(L);
    for (const parte of f.split(/[:;.!]+|(?<=\?)/).map(limpo).filter(Boolean)) {
      if (oPronomeDeDestino(parte) || aPessoaPeloRumo(parte, todos) || aPessoaParaOnde(parte, todos) || aPessoaProcurada(parte, todos)) return "pessoa";
      if (aBancaDaOracao(parte, [...asBancas(L), ...arr(L.bancasDaCidade)])) return "banca";
      try { const s = oSitioPeloNome(parte, [...arr(L.sitios), ...arr(L.longe)], { cidades: asCidades(L) }); if (s && s.inteiro) return "sitio"; } catch { /* segue */ }
      /* 08/12 (Pacote AJ): o tipo de lugar dito («até o mercado») é da porta do lugar (oDestinoDoTipo), nunca cidade */
      if (oTipoDito(parte)) return "tipo";
    }
    return "";
  } catch { return ""; }
}

/* ---------------- 08/12 (Pacote AJ): o destino dito pelo tipo ----------------
   oTipoDito(oracao) → { palavra, dita, tipos } | null — a palavra de PALAVRAS_DO_TIPO que a oração põe como para-onde
   (logo depois da preposição de rumo, P.tipoDito.rumo), em minúscula no texto cru (a maiúscula é nome próprio: o sítio
   de alguém, das outras portas). `dita`: a palavra como o jogador a escreveu; `tipos`: os tipos que ela pede. */
export function oTipoDito(oracao) {
  try {
    const cru = str(oracao).trim();
    const n = sem(cru);
    if (!n || n.length !== cru.normalize("NFD").replace(/[̀-ͯ]/g, "").length) return null;
    const todas = [...new Set(Object.values(PALAVRAS_DO_TIPO).flat())].sort((a, b) => b.length - a.length);
    for (const p of todas) {
      const rx = new RegExp(`(?:^|[^a-z0-9-])(${p.replace(/\s+/g, "\\s+")})s?(?![a-z0-9-])`, "g");
      let m;
      while ((m = rx.exec(n))) {
        const ini = m.index + m[0].indexOf(m[1]);
        if (!P.tipoDito.rumo.test(n.slice(0, ini))) continue;
        /* o texto cru e o normalizado têm o mesmo tamanho (só caem os acentos combinados): a palavra como foi escrita */
        const cruN = cru.normalize("NFD");
        const semMarcas = [];
        for (let i = 0; i < cruN.length; i++) if (!/[̀-ͯ]/.test(cruN[i])) semMarcas.push(i);
        const i0 = semMarcas[ini], i1 = semMarcas[ini + m[1].length - 1];
        const dita = i0 == null || i1 == null ? p : cruN.slice(i0, i1 + 1).normalize("NFC");
        if (/^\p{Lu}/u.test(dita)) continue;
        const tipos = tiposPedidos(p);
        /* 08/12 (Pacote AL): e o artigo que a preposição de rumo trouxe («ao mercado» → «o»), para o fato do rumo */
        const ult = n.slice(0, ini).trim().split(/\s+/).pop() || "";
        const artigo = P.emTransito.artigo[ult] || "";
        if (tipos.length) return { palavra: p, dita, tipos, artigo };
      }
    }
    return null;
  } catch { return null; }
}
/* oDestinoDoTipo(acao, L) → a saída da porta para a oração de ir dita pelo tipo, ou null (não é desta regra, ou o sítio
   do tipo existe e é do cartão de sempre: o passo) */
function oDestinoDoTipo(a, L) {
  const D = P.tipoDito;
  const td = oTipoDito(a.trecho);
  if (!td) return null;
  const sitios = arr(L.sitios);
  let s = null;
  try { s = lugarPedido(a.trecho, sitios, { cidades: asCidades(L), outros: arr(L.longe) }); } catch { s = null; }
  const aquiNoSitio = ehObj(L.lugar) && limpo(L.lugar.nome);
  if (s && !s.saida) {
    if (aquiNoSitio && mesmoNome(L.lugar.nome, s.nome)) return { caminho: "aqui", tipo: "sitio", leitura: null, linha: "", fato: null, porque: "o lugar do tipo dito é onde o herói já está" };
    return null;
  }
  const E = aquiNoSitio ? contrair(`em ${limpo(L.lugar.nome).replace(/^(O|A|Os|As)\s/, (m) => m.toLowerCase())}`) : "";
  /* o tipo do sítio onde o herói está */
  if (aquiNoSitio && td.tipos.some((t) => sem(L.lugar.tipo) === sem(t))) {
    return { caminho: "aqui", tipo: "sitio", leitura: null, linha: tpl(D.aquiLugar, { E }), fato: null, porque: "o tipo dito é o do lugar onde o herói já está" };
  }
  /* o chão aberto do povoado («a praça»): fora de qualquer sítio, é aqui; dentro de um, não é desta regra */
  if (D.aberto.includes(td.palavra)) {
    return !aquiNoSitio && limpo(L.cidade) && !L.foraDosMuros ? { caminho: "aqui", tipo: "aberto", leitura: null, linha: "", fato: null, porque: "o chão aberto do povoado é onde o herói já está" } : null;
  }
  /* o tipo que existe aqui sem sítio próprio, pelo campo do retrato que o prova */
  for (const t of td.tipos) {
    const pr = D.presenca[t];
    if (!pr) continue;
    const aqui = arr(L[pr.aqui]).map(nomeDe).filter(Boolean);
    if (aqui.length) return { caminho: "aqui", tipo: "presenca", leitura: null, linha: tpl(D.aquiBancas, { B: aqui.join(D.juntaBancas) }), fato: null, porque: "o tipo dito existe aqui sem lugar próprio: o herói já está onde ele está" };
    const naCidade = arr(L[pr.naCidade]).map(nomeDe).filter(Boolean);
    if (naCidade.length && limpo(L.cidade)) {
      return { caminho: "recusa", tipo: "banca", leitura: null, linha: tpl(P.banca.fora, { B: naCidade[0], C: limpo(L.cidade) }), fato: null,
        veto: tpl(P.outroPedido.veto, { X: limpo(a.trecho) }), porque: "o que a cidade tem dentro dos muros não atende fora deles" };
    }
  }
  const C = limpo(L.cidade);
  return {
    caminho: "recusa", tipo: "tipo", leitura: null,
    linha: tpl(C ? D.fora : D.semCidade, { X: td.dita, C }),
    fato: { qual: D.fato, dados: { nome: td.dita, de: C } },
    porque: "o tipo de lugar dito que não existe aqui é a recusa dita, nunca o envelope que só o Narrador lê",
  };
}

/* a pessoa conhecida que a oração PROCURA (o primeiro nome depois do verbo de procurar) */
function aPessoaProcurada(oracao, conhecidos) {
  const ws = palavras(oracao);
  const iv = ws.findIndex((w) => P.procura.raizes.some((r) => w.startsWith(r)));
  if (iv < 0) return null;
  const depois = ` ${ws.slice(iv + 1).join(" ")} `;
  let achou = null;
  for (const nome of arr(conhecidos).map(nomeDe).filter(Boolean)) {
    const inteiro = sem(nome).replace(/[^a-z0-9-]+/g, " ").trim();
    const p1 = inteiro.split(" ")[0];
    for (const alvo of [inteiro, p1.length >= 4 ? p1 : null].filter(Boolean)) {
      const i = depois.indexOf(` ${alvo} `);
      if (i >= 0 && (!achou || i < achou.i)) achou = { nome, i };
    }
  }
  return achou ? achou.nome : null;
}

/* ---------------- 05/12 (Pacote AD): A PORTA DO LEVAR ----------------
   aPortaDoLevar(frase, lugar, acoes?, com?) → null | a saída da porta (tipo "levar" ou o cartão de sempre, com `leva`)
   A oração que leva uma pessoa (oLevarDaFrase) e o estado decidem, sem lista de frases:
     · quem vai não está à vista: a recusa dita, com onde o herói sabe que ela anda — salvo o trazer/buscar,
       que é ir até ela (a procura de gente, abaixo);
     · sem destino (ou «aqui», «comigo»): ela vem — `faz`, pelo convite de sempre (quem chama o executa);
       quem já anda com o herói não é chamado de novo;
     · o destino é uma pessoa (pelo nome, pela casa dela, ou pela relação que a ficha liga: aEntregaDoPasso):
       à vista, `faz` (a entrega é aqui); num sítio daqui, o cartão «Ir até»; noutra cidade, o «Partir»; onde
       ninguém sabe, a pergunta;
     · o destino é um sítio daqui (pelo nome, ou pelo tipo — nunca pelo núcleo genérico só: lugar.js#soONucleoGenerico):
       o de agora, `faz`; outro, o cartão «Ir até» esse sítio; uma cidade ou um sítio de lá, o «Partir»;
     · o destino que nada liga: a pergunta, nunca um lugar chutado. */
const artigoMin = (nome) => limpo(nome).replace(/^(O|A|Os|As)\s/, (m) => m.toLowerCase());
export function aPortaDoLevar(frase, lugar, acoes0, com0) {
  try {
    const L = ehObj(lugar) ? lugar : {};
    const T = P.levarAlguem;
    const passos = arr(ehObj(L.estado) ? L.estado.passos : []);
    const { todos } = aGenteDaFrase(L);
    const lv = oLevarDaFrase(frase, { presentes: L.presentes, conhecidos: todos, companhia: L.companhia, anteriores: L.anteriores, passos });
    if (!lv || !lv.quem) return null;
    const N = lv.quem;
    if (osNomesEscondidos(passos).some((x) => primeiroNome(x.nome) === primeiroNome(N))) return null;
    const acoes = arr(acoes0);
    const a = acoes.find((x) => primeiroNome(x.trecho) && sem(x.trecho).includes(primeiroNome(N))) || acoes[0] || null;
    const com = typeof com0 === "function" ? com0 : (_x, r) => r;
    /* quem já anda com o herói e não tem caminho a fazer: nada a fazer aqui (a frase segue pelas outras portas) */
    const faz = (porque) => (lv.jaVem ? null : com(a, { caminho: "faz", tipo: "levar", leitura: null, linha: "", fato: null, leva: N, porque }));
    const doisNomes = (x, y) => mesmoNome(x, y) || (!!primeiroNome(x) && primeiroNome(x) === primeiroNome(y));
    if (!lv.presente) {
      if (lv.traz) return null;
      let sabe = [];
      try { sabe = oQueSeSabeDaPessoa(L.estado, N).map((x) => aMoradaComCidade(x, L.mapa)); } catch { sabe = []; }
      const s = sabe.find((x) => limpo(x.lugar));
      const O = s ? tpl(T.onde, { L: contrair(`em ${artigoMin(s.lugar)}`) + (limpo(s.cidade) && L.cidade && !mesmoNome(s.cidade, L.cidade) ? `, em ${limpo(s.cidade)}` : "") }) : "";
      return com(a, { caminho: "recusa", tipo: "levar", leitura: null, linha: tpl(T.ausente, { N, O }), fato: null, veto: tpl(T.veto, { N }), leva: N, porque: "quem não está à vista não vem: o sistema diz onde ela anda, e nada aconteceu" });
    }
    /* a frase de dois pedidos («Greta, venha comigo: vamos sair pela estrada de…»): o andar da outra oração é o cartão,
       e ela vai nele (comQuemVai lê o chamado) — o levar sem destino não toma a frase */
    if (!lv.destino && acoes.some((x) => x !== a && x.familia === P.familiaQueMove)) return null;
    if (!lv.destino) return faz("chamar quem está à vista é o convite de sempre, e quem o passo pede ao lado vem");
    const cidades = asCidades(L);
    const sitios = arr(L.sitios);
    const longe = arr(L.longe).filter((q) => ehObj(q) && limpo(q.cidade) && !mesmoNome(q.cidade, L.cidade));
    const partir = (C, linhas) => {
      if (asFechadas(L).has(sem(C))) return com(a, { ...fechado(C, aTravaDe(L, C), L), leva: N });
      return com(a, { caminho: "cartao", tipo: "viagem", leitura: { frase, viagem: { destino: C, linhas: arr(linhas).filter(Boolean), pelaPorta: true } }, linha: "", fato: null, leva: N, porque: "levar alguém a outra cidade é a estrada, e só o clique parte" });
    };
    const irAte = (ausente) => com(a, { caminho: "cartao", tipo: "ausente", leitura: { frase, ausente: { ...ausente, sitios, pelaPorta: true, leva: N } }, linha: "", fato: null, leva: N, porque: "levar alguém a outro lugar é ir até lá com ela" });
    let pessoa = lv.pessoaDestino || "";
    let sitio = null;
    if (!pessoa) {
      try { sitio = lugarPedido(`vou para ${lv.destino}`, sitios, { cidades, outros: longe }); } catch { sitio = null; }
      if (sitio && (sitio.saida || !sitios.some((q) => ehObj(q) && mesmoNome(q.nome, sitio.nome)))) sitio = null;
      if (!sitio) {
        const cid = cidadeNomeada(`para ${lv.destino}`, L.mapa);
        if (cid) return mesmoNome(cid, L.cidade) ? faz("levar alguém à cidade onde já se está é tê-la ao lado") : partir(cid, []);
        let la = null;
        try { la = oSitioPeloNome(lv.destino, longe, { cidades }); } catch { la = null; }
        if (la && la.inteiro) return partir(limpo(la.cidade), [tpl(P.longe.linha, { L: limpo(la.nome), C: limpo(la.cidade) })]);
      }
    }
    if (!pessoa && !sitio && lv.relacao) {
      const e = aEntregaDoPasso(passos, N);
      if (e && e.pessoa) pessoa = e.pessoa;
      else if (e && e.lugar) sitio = sitios.find((q) => ehObj(q) && mesmoNome(q.nome, e.lugar)) || null;
    }
    if (!pessoa && !sitio) return com(a, aPergunta(tpl(T.paraOnde, { N }), null, frase, "o destino que nada liga: o sistema pergunta, e não chuta um lugar"));
    if (sitio) {
      if (ehObj(L.lugar) && mesmoNome(L.lugar.nome, sitio.nome)) return faz("o destino é onde o herói já está: ela vem, e a entrega é aqui");
      return irAte({ nome: "", lugar: limpo(sitio.nome) });
    }
    if (arr(L.presentes).some((x) => doisNomes(x, pessoa))) return faz("quem recebe está à vista: ela vem, e a entrega é aqui");
    let sabe = [];
    try { sabe = oQueSeSabeDaPessoa(L.estado, pessoa).map((x) => aMoradaComCidade(x, L.mapa)); } catch { sabe = []; }
    sabe = sabe.map((x) => {
      if (limpo(x.cidade) || sitios.some((q) => ehObj(q) && mesmoNome(q.nome, x.lugar))) return x;
      const la = longe.find((q) => mesmoNome(q.nome, x.lugar));
      return la ? { ...x, cidade: limpo(la.cidade), linha: tpl(P.procura.linhaLonge, { N: pessoa, L: x.lugar, C: limpo(la.cidade) }) } : x;
    });
    const daqui = sabe.find((x) => !x.cidade || !L.cidade || mesmoNome(x.cidade, L.cidade));
    if (daqui && ehObj(L.lugar) && mesmoNome(L.lugar.nome, daqui.lugar)) return faz("quem recebe mora onde o herói já está: a entrega é aqui");
    if (daqui && sitios.some((q) => ehObj(q) && mesmoNome(q.nome, daqui.lugar))) return irAte({ nome: pessoa });
    const fora = sabe.find((x) => limpo(x.cidade) && L.cidade && !mesmoNome(x.cidade, L.cidade));
    if (fora) return partir(limpo(fora.cidade), [fora.linha]);
    return com(a, aPergunta(tpl(T.naoSabe, { P: pessoa, N }), null, frase, "quem recebe e ninguém sabe onde anda: o sistema pergunta"));
  } catch { return null; }
}

/* ---------------- a porta ---------------- */
export function aPortaDoLugar(entrada) {
  try {
    const e = ehObj(entrada) ? entrada : {};
    const frase = limpo(e.frase);
    if (!frase || frase.startsWith("/") || frase.startsWith("[")) return null;
    const L = ehObj(e.lugar) ? e.lugar : {};
    /* o encontro à frente, a luta e o covil têm portas próprias */
    if (L.emLuta || L.encontro || L.masmorra) return null;
    /* 04/12 (Pacote V, V5): vocativo e pergunta é fala — nenhuma porta de andar abre */
    if (aFalaQueNaoAnda(frase, { pessoas: [...arr(L.presentes), ...arr(L.conhecidos)] })) return null;
    let cena = ehObj(L.cena) ? L.cena : null;
    if (!cena && ehObj(L.retratoDoOuvido)) { try { cena = aCenaDoOuvido(L.retratoDoOuvido); } catch { cena = null; } }
    const acoes = asAcoes(frase, cena);
    /* 05/12 (Pacote AD): levar alguém lê a oração pela estrutura (o ouvido dá «agir», ou cala o chamado como fala):
       antes do «nenhuma ação», e só fora da estrada */
    if (!ehObj(L.jornada)) {
      const comL = (a, r) => (ehObj(r) ? { ...r, trecho: a ? a.trecho : "", outros: acoes.filter((x) => x !== a).map((x) => ({ trecho: x.trecho, familia: x.familia, quem: x.quem })) } : r);
      const lv = aPortaDoLevar(frase, L, acoes, comL);
      if (lv) return lv;
    }
    if (!acoes.length) return null;
    const j = ehObj(L.jornada) ? L.jornada : null;
    const move = acoes.filter((a) => a.familia === P.familiaQueMove);
    /* 03/12 (Pacote L, S13): a saída leva o trecho que a decidiu e AS OUTRAS ações da frase — a frase de dois
       pedidos («Hilda, venha comigo: partimos agora») não perde o segundo em silêncio: quem chama faz o outro,
       ou diz na tela que ficou por fazer */
    const com = (a, r) => (ehObj(r) ? { ...r, trecho: a ? a.trecho : "", outros: acoes.filter((x) => x !== a).map((x) => ({ trecho: x.trecho, familia: x.familia, quem: x.quem })) } : r);

    /* 1. NA ESTRADA: o rumo é seguir ou voltar */
    if (estradaEmCurso(j)) {
      const origem = cidadeDeOrigem({ jornada: j, lugar: L.lugar, cidadeAtual: L.cidade }) || limpo(j.de);
      for (const a of move) {
        const nomeada = cidadeNomeada(a.trecho, L.mapa);
        /* 08/12 (Pacote AL): o destino ou a origem da viagem nomeado em qualquer ponto da oração de ir («o mercado de
           <destino>») é seguir ou voltar — antes a descrição do resolver chegava primeiro e trocava o rumo */
        if (!nomeada) {
          const nx = sem(a.trecho);
          const dv = naOracao(nx, semArt(j.para)), dor = !!limpo(origem) && naOracao(nx, semArt(origem));
          if (dv && !dor) return com(a, seguir(j, frase));
          if (dor && !dv) { const v = deVolta(j) ? seguir(j, frase) : volta(j, frase, L); if (v) return com(a, v); }
        }
        if (nomeada && mesmoNome(nomeada, j.para)) return com(a, seguir(j, frase));
        if (nomeada && mesmoNome(nomeada, origem) && !deVolta(j)) return com(a, volta(j, frase, L));
        if (nomeada) return com(a, recusa(j, nomeada, origem));
        /* a cidade por descrição, no meio da estrada: também não troca o rumo. Na estrada
           nada se exclui — a origem é destino possível («retornamos à capital» é a volta) */
        if (DESTINO_NA_ORACAO.verbo.test(sem(a.trecho)) || voltaAUmLugar(a.trecho)) {
          let r = null;
          try { r = resolverLugar(a.trecho, L.mapa, { extra: arr(L.extra), excluir: "" }); } catch { r = null; }
          if (r && r.tipo === "achei" && !r.naoParte) {
            const nome = r.escolha.cidade.nome;
            if (mesmoNome(nome, j.para)) return com(a, seguir(j, frase));
            if (mesmoNome(nome, origem)) return com(a, deVolta(j) ? seguir(j, frase) : volta(j, frase, L));
            return com(a, recusa(j, nome, origem));
          }
        }
        /* 03/12 (Pacote L): a volta é a do HERÓI (a primeira pessoa, o infinitivo, a locução «meia-volta») —
           «Halvard volta para perto da fogueira» é o Halvard, e virava a meia-volta da estrada inteira */
        if (ehVolta(a.trecho) && !voltaParaOutraCoisa(a.trecho) && (voltaDoHeroi(a.trecho) || temLocucao(a.trecho, P.volta.locucoes))) return com(a, deVolta(j) ? seguir(j, frase) : volta(j, frase, L));
      }
      /* 03/12 (Pacote L, a 23.ª B9): A VOLTA DITA SEM SER O VERBO DA ORAÇÃO. «Melhor a gente voltar para buscá-la»
         na estrada é lida como «agir» (o «melhor» abre a oração), e a meia-volta só vinha com «Volto para…». A
         ação que diz o voltar na primeira pessoa ou no infinitivo (o herói, e não «Halvard volta»), com a volta
         a apontar a cidade ou uma finalidade («para buscá-la»), é a meia-volta: o cartão, nunca a partida. */
      for (const a of acoes) {
        if (move.includes(a) || !voltaDoHeroi(a.trecho) || voltaParaOutraCoisa(a.trecho)) continue;
        if (!deVolta(j)) { const v = volta(j, frase, L); if (v) return com(a, v); }
      }
    }

    /* 2. O DESCANSO FORA DOS MUROS: o cartão do acampamento */
    if ((j || L.foraDosMuros) && !L.acampado) {
      for (const a of acoes) {
        const tipo = oSonoDaAcao(a.trecho, a.familia);
        if (!tipo) continue;
        const s = ehObj(L.sono) ? L.sono : {};
        /* sem longo hoje (já dormiu: a oferta do acampamento não o dá), a noite vira o curto */
        const t = tipo === "longo" && ehObj(s.curto) && s.longo === null ? "curto" : tipo;
        const o = ehObj(s[t]) ? s[t] : null;
        return com(a, { caminho: "cartao", tipo: "sono", leitura: { frase, sono: { tipo: t, preco: limpo(o && o.preco), retorno: limpo(o && o.retorno), pelaPorta: true } }, linha: "", fato: null, porque: "descansar fora dos muros é o acampamento" });
      }
    }
    /* 08/12 (Pacote AL, a 30.ª A-T8): NO MEIO DA VIAGEM, todo destino dito acaba na tela — seguir, voltar ou a recusa
       dita (oDestinoEmTransito); o que não é destino nenhum segue para o turno, como antes */
    if (estradaEmCurso(j)) {
      for (const a of move) {
        const r = oDestinoEmTransito(a, L, j, frase);
        if (r) return com(a, r);
      }
    }
    if (j) return null;

    /* 3. NA CIDADE: levar alguém até onde está quem se procura */
    const conhecidos = arr(L.conhecidos);
    for (const a of acoes) {
      /* o levar é o verbo da ação (a primeira palavra dela, sem o «eu»), não uma palavra qualquer */
      const primeira = palavras(a.trecho).find((w) => !["eu", "nos", "entao", "e", "ai", "agora", "logo"].includes(w)) || "";
      const leva = P.levar.raizes.some((r) => primeira.startsWith(r));
      /* 04/12 (Pacote V, V9): procurar uma pessoa conhecida é o mesmo paradeiro do levar */
      const procurada = aPessoaProcurada(a.trecho, [...conhecidos, ...arr(L.presentes)]);
      const pron = oPronomeDeDestino(a.trecho);
      if (!leva && !procurada && a.familia !== P.familiaQueMove && !(pron && pron.clitico)) continue;
      let pessoa = aPessoaParaOnde(a.trecho, conhecidos) || procurada;
      /* 05/12 (Pacote Z, Y3): «vou atrás de Falk», «quero ir falar com ele» — a pessoa pelo nome com a locução de
         rumo, ou o pronome que chega a ela; o lugar nomeado na mesma oração manda */
      if (!pessoa && !leva && !nomeiaUmLugar(a.trecho, L)) {
        pessoa = aPessoaPeloRumo(a.trecho, aGenteDaFrase(L).todos);
        if (!pessoa && pron) {
          const rp = aPessoaDoPronome(a.trecho, frase, L);
          if (rp && rp.pergunta) return com(a, aPergunta(P.pronome.pergunta, null, frase, "o pronome sem ninguém a quem chegar: o sistema pergunta, nunca o silêncio"));
          pessoa = rp && rp.nome ? rp.nome : null;
        }
      }
      if (!pessoa) continue;
      /* 04/12 (Pacote X, o resíduo do V9): a pessoa de um papel da quest sem registro (a criança que mora num lugar
         da quest) tem paradeiro pelos passos (`L.estado.passos`, lidos por oQueSeSabeDaPessoa) — mas o nome que a
         quest esconde (a-resolucao-a-vista.js#osNomesEscondidos) não tem: quem o herói ainda não conhece não se
         acha pelo nome, e a porta não diz onde ele está */
      const primeiroDe = (x) => sem(x).split(/[\s,]+/)[0];
      if (osNomesEscondidos(arr(ehObj(L.estado) ? L.estado.passos : [])).some((x) => mesmoNome(x.nome, pessoa) || primeiroDe(x.nome) === primeiroDe(pessoa))) continue;
      if (arr(L.presentes).some((x) => mesmoNome(x, pessoa) || sem(x).split(/[\s,]+/)[0] === sem(pessoa).split(/[\s,]+/)[0])) return null;
      let sabe = [];
      try { sabe = oQueSeSabeDaPessoa(L.estado, pessoa).map((x) => aMoradaComCidade(x, L.mapa)); } catch { sabe = []; }
      /* 04/12 (Pacote V): o sítio sem cidade no registo que é de outra cidade do mapa (`longe`) é de lá */
      sabe = sabe.map((x) => {
        if (limpo(x.cidade) || arr(L.sitios).some((q) => ehObj(q) && mesmoNome(q.nome, x.lugar))) return x;
        const la = arr(L.longe).find((q) => ehObj(q) && mesmoNome(q.nome, x.lugar) && limpo(q.cidade));
        return la ? { ...x, cidade: limpo(la.cidade), linha: tpl(P.procura.linhaLonge, { N: pessoa, L: x.lugar, C: limpo(la.cidade) }) } : x;
      });
      const daqui = sabe.find((x) => !x.cidade || !L.cidade || mesmoNome(x.cidade, L.cidade));
      /* 04/12 (Pacote V, V9): quem mora no sítio onde o herói já está não pede caminho — procurá-la é falar
         com ela, mesmo quando a lista de quem está à vista não a trouxe (a 25.ª: «Ir até o Pátio do Cavalo»
         dito a quem estava no Pátio do Cavalo) */
      if (daqui && ehObj(L.lugar) && mesmoNome(L.lugar.nome, daqui.lugar) && (!L.lugar.cidade || !L.cidade || mesmoNome(L.lugar.cidade, L.cidade))) return null;
      const sitio = daqui ? arr(L.sitios).find((q) => ehObj(q) && mesmoNome(q.nome, daqui.lugar)) : null;
      if (sitio) {
        return com(a, { caminho: "cartao", tipo: "ausente", leitura: { frase, ausente: { nome: pessoa, sitios: arr(L.sitios), pelaPorta: true } }, linha: "", fato: null, porque: "levar alguém até quem está em outro lugar é ir até lá" });
      }
      const longe = sabe.find((x) => limpo(x.cidade) && L.cidade && !mesmoNome(x.cidade, L.cidade));
      if (longe && asFechadas(L).has(sem(longe.cidade))) return com(a, fechado(longe.cidade, aTravaDe(L, longe.cidade), L));
      if (longe) return com(a, { caminho: "cartao", tipo: "viagem", leitura: { frase, viagem: { destino: longe.cidade, linhas: [longe.linha], pelaPorta: true } }, linha: "", fato: null, porque: "quem se procura anda noutra cidade" });
      /* quem se procura e ninguém sabe onde anda: a procura de gente diz (outra porta) */
      if (procurada && !leva) continue;
      /* onde a pessoa anda, o herói não sabe: não é desta porta (o balanço do turno o diz) */
      return null;
    }

    /* 4. NA CIDADE: a cidade por descrição vira o cartão «Partir para X» */
    /* 03/12 (Pacote I, a 22.ª sessão, T7): e a descrição relativa («a mais perto», «a vizinha») se resolve
       pelo mapa (DESTINO_RELATIVO, resolver.js); o empate é a pergunta numerada de sempre; e o destino de
       cidade que o resolver não acha pergunta, com as cidades que o herói conhece e os dias (o turno é a
       pergunta, e nada vai ao Narrador). O sítio daqui, a pessoa e o resto ficam com as outras portas. */
    /* 07/12 (Pacote AG, a 28.ª T11): O ANDAR DITO PELO NÚMERO. «Subo a escada rumo ao Andar 22…» não chegava à trava:
       o resolver só acha o andar pelo nome inteiro, e o verbo da subida não é dos de destino (DESTINO_NA_ORACAO). Na
       Torre, o andar que a ação de andar diz (o nome inteiro ou a cabeça dele, lei-da-forma.js#oAndarDito) é o destino:
       fechado daqui, a recusa dita com o motivo e o caminho (o guardião); aberto, o cartão de partir */
    if (oAndarDeCima(L) || asTravas(L).some((t) => t.lei === P.fechado.lei)) {
      for (const a of move) {
        let dito = null;
        try { dito = oAndarDito(L.mapa, a.trecho); } catch { dito = null; }
        if (!dito || mesmoNome(dito.nome, L.cidade)) continue;
        if (asFechadas(L).has(sem(dito.nome))) return com(a, fechado(dito.nome, aTravaDe(L, dito.nome), L));
        return com(a, { caminho: "cartao", tipo: "viagem", leitura: { frase, viagem: { destino: dito.nome, linhas: [], pelaPorta: true } }, linha: "", fato: null, porque: "o andar dito é o destino, e só o clique parte" });
      }
    }
    /* 03/12 (Pacote N): o andar de cima dito sem nome é o andar que a lei dá — aberto, o cartão; fechado, a recusa */
    for (const a of move) {
      if (!P.fechado.acima.test(sem(a.trecho))) continue;
      const acima = oAndarDeCima(L);
      if (!acima) break;
      return com(a, acima.trava ? fechado(acima.nome, acima.trava, L) : { caminho: "cartao", tipo: "viagem", leitura: { frase, viagem: { destino: acima.nome, linhas: [], pelaPorta: true } }, linha: "", fato: null, porque: "o andar de cima é o que o portal deste andar dá" });
    }
    /* 04/12 (Pacote V, V3 e V5): o sítio daqui pelo nome (das outras portas, e o resolver não o troca por uma
       cidade de nome parecido), a estrada de uma cidade, o sítio de outra cidade, e o lugar que ninguém tem */
    const cidades = asCidades(L);
    const peloNomeAqui = new Set();
    let semDono = null;
    for (const a of move) {
      let aqui = null;
      try { aqui = oSitioPeloNome(a.trecho, arr(L.sitios), { cidades }); } catch { aqui = null; }
      /* 05/12 (Pacote Z, Y4): o sítio onde o herói já está, dito pelo nome inteiro, não é caminho: a frase segue, e o
         outro pedido dela vale sozinho (oPedidoQueValeAqui) */
      if (aqui && aqui.inteiro && ehObj(L.lugar) && mesmoNome(L.lugar.nome, aqui.nome)) return com(a, { caminho: "aqui", tipo: "sitio", leitura: null, linha: "", fato: null, porque: "o lugar onde o herói já está não é caminho" });
      if (aqui && aqui.inteiro) { peloNomeAqui.add(a); continue; }
      /* 05/12 (Pacote Z, Y2): a banca que o mercado mostra (depois do sítio: a banca que tem sítio é o sítio) */
      const banca = aBancaPedida(a, L);
      if (banca) return com(a, banca);
      const via = aCidadeDaEstrada(a.trecho, L);
      if (via && !mesmoNome(via, L.cidade)) {
        if (asFechadas(L).has(sem(via))) return com(a, fechado(via, aTravaDe(L, via), L));
        return com(a, oCartaoDaPartidaInferida({ tipo: "achei", escolha: { cidade: { nome: via }, porque: ["pelo nome"] } }, frase));
      }
      let la = null;
      try { la = oSitioPeloNome(a.trecho, arr(L.longe).filter((q) => ehObj(q) && limpo(q.cidade) && !mesmoNome(q.cidade, L.cidade)), { cidades }); } catch { la = null; }
      if (la && !(aqui && !la.inteiro)) {
        const C = limpo(la.cidade);
        if (asFechadas(L).has(sem(C))) return com(a, fechado(C, aTravaDe(L, C), L));
        return com(a, { caminho: "cartao", tipo: "viagem", leitura: { frase, viagem: { destino: C, linhas: [tpl(P.longe.linha, { L: limpo(la.nome), C })], pelaPorta: true, sitio: limpo(la.nome) } }, linha: "", fato: null, porque: "o lugar de outra cidade é a estrada até ela, e só o clique parte" });
      }
      if (aqui) continue;
      /* o lugar que ninguém tem só se recusa depois de o resolver também não o achar (abaixo) */
      if (!semDono) { const x = oLugarQueNinguemTem(a.trecho, L); if (x) semDono = { a, x }; }
    }
    for (const a of move) {
      if (peloNomeAqui.has(a)) continue;
      if (!DESTINO_NA_ORACAO.verbo.test(sem(a.trecho))) continue;
      let r = null;
      try { r = resolverLugar(a.trecho, L.mapa, { extra: arr(L.extra), excluir: L.cidade }); } catch { r = null; }
      /* 03/12 (Pacote L, a 23.ª A-T23): A MAIS PERTO É A QUE SE ALCANÇA. No mundo-torre «a cidade mais próxima»
         saía da distância no mapa e dava um andar que o portal não alcança. A cidade que a lei do mundo fecha
         (`L.fechadas`, a trava da forma) só vale quando a frase a NOMEIA; achada por descrição, o mapa resolve
         de novo entre as que se alcançam. */
      const fechadas = asFechadas(L);
      if (r && r.tipo === "achei" && fechadas.has(sem(r.escolha.cidade.nome)) && !arr(r.escolha.porque).some((x) => P.porqueCalado.includes(x))) {
        let r2 = null;
        try { r2 = resolverLugar(a.trecho, oMapaAberto(L), { extra: arr(L.extra), excluir: L.cidade }); } catch { r2 = null; }
        r = r2 && (r2.tipo === "achei" || r2.tipo === "ambiguo") ? r2 : r;
      }
      if (!r || r.naoParte) continue;
      /* 03/12 (Pacote N): a cidade achada (pelo nome, ou a única que a descrição dá) que a lei fecha daqui é a recusa dita, nunca o cartão */
      if (r.tipo === "achei" && fechadas.has(sem(r.escolha.cidade.nome))) return com(a, fechado(r.escolha.cidade.nome, aTravaDe(L, r.escolha.cidade.nome), L));
      if (r.tipo === "achei") return com(a, oCartaoDaPartidaInferida(r, frase));
      if (r.tipo === "ambiguo") return aPergunta(perguntaDeAmbiguidade(r, frase), r.candidatos, frase, "a descrição serve a mais de uma cidade: escolher é do jogador");
      if (!P.destinoDeCidade.test(sem(a.trecho))) continue;
      if (r.tipo === "vago") return aPergunta(perguntaDeVaguidade(r, frase), null, frase, "a descrição é vaga demais para uma lista");
      let pq = null;
      /* 03/12 (Pacote N): a lista só tem as que se alcançam daqui; nenhuma, a recusa dita com o motivo de mundo */
      try { pq = aPerguntaDoDestino(L.mapa, L.cidade, { fora: [...arr(L.fechadas).map(limpo), ...asTravas(L).map((t) => limpo(t.nome))] }); } catch { pq = null; }
      if (pq) return aPergunta(pq.texto, pq.candidatos, frase, "o destino de cidade que o mapa não acha: o sistema pergunta, nunca o silêncio");
      const porQue = aTravaQueExplica(L);
      if (porQue) return com(a, fechado(porQue.nome, porQue.trava, L));
    }
    /* 04/12 (Pacote V, V3): o nome de lugar que ninguém tem — a recusa dita, nunca o silêncio */
    if (semDono) return com(semDono.a, oLugarDesconhecido(semDono.x, L));
    /* 08/12 (Pacote AJ, a 29.ª A-T9): o destino dito pelo tipo acaba na tela — o cartão de sempre (null: o passo), o
       «aqui» (o outro pedido vale sozinho) ou a recusa dita */
    for (const a of move) {
      if (peloNomeAqui.has(a)) continue;
      const t = oDestinoDoTipo(a, L);
      if (t) return com(a, t);
    }
    return null;
  } catch {
    return null;
  }
}

/* O CARTÃO DA CIDADE ACHADA POR DESCRIÇÃO — também o que a cascata do turno
   mostra quando a frase chega a ela sem ter passado pelo cartão (a resposta
   do resolver, «achei», nunca parte sozinha) */
export function oCartaoDaPartidaInferida(r, frase) {
  if (!ehObj(r) || r.tipo !== "achei" || !ehObj(r.escolha) || !ehObj(r.escolha.cidade) || !limpo(r.escolha.cidade.nome)) return null;
  const ditos = arr(r.escolha.porque).filter((x) => !P.porqueCalado.includes(x)).map((x) => P.porqueDito[x] || limpo(x)).filter(Boolean);
  const linhas = ditos.length ? [tpl(P.linhas.descrito, { R: [...new Set(ditos)].join(", ") })] : [];
  return { caminho: "cartao", tipo: "viagem", leitura: { frase: limpo(frase), viagem: { destino: r.escolha.cidade.nome, linhas, inferida: true, pelaPorta: true } }, linha: "", fato: null, porque: "a cidade achada por descrição não parte sem o clique" };
}

/* 03/12 (Pacote L, S13): O OUTRO PEDIDO DA FRASE, dito na tela. A saída da porta leva `outros` (as demais
   ações da frase); a que é de uma família com porta própria que o cartão não faz (P.outroPedido) vira uma
   linha «fica para depois» — nunca o silêncio. O convite e a fala não entram: o convite quem chama já fez. */
export function asLinhasDoOutroPedido(saida, qual) {
  if (!ehObj(saida)) return [];
  const F = P.outroPedido;
  const molde = qual === "veto" ? F.veto : F.linha;
  return arr(saida.outros)
    .filter((x) => ehObj(x) && F.familias.includes(x.familia) && limpo(x.trecho))
    .map((x) => molde.replace("{X}", limpo(x.trecho).replace(/^(e|eu|depois|antes|entao|então)\s+/i, "")));
}

/* a pergunta do destino: a linha da tela e a escolha pendente (o App a guarda; a resposta é respostaDaEscolha) */
function aPergunta(linha, candidatos, frase, porque) {
  if (!limpo(linha)) return null;
  return { caminho: "pergunta", tipo: "destino", leitura: null, linha, escolha: arr(candidatos).length ? { candidatos: arr(candidatos), oQueDisse: limpo(frase) } : null, fato: null, porque };
}

/* ---------------- O DESTINO FECHADO (03/12, Pacote N) ----------------
   O retrato traz `fechadas` (os nomes que a trava da forma fecha daqui) e
   `travas` ([{ nome, lei, motivo, dica, guardiao }], a trava de cada uma).
   As duas listas são do App (travaDaFormaDaqui); a porta só as lê. */
const asTravas = (L) => arr(ehObj(L) ? L.travas : []).filter((t) => ehObj(t) && limpo(t.nome) && limpo(t.motivo));
const asFechadas = (L) => new Set([...arr(ehObj(L) ? L.fechadas : []).map(sem), ...asTravas(L).map((t) => sem(t.nome))].filter(Boolean));
const aTravaDe = (L, nome) => asTravas(L).find((t) => mesmoNome(t.nome, nome)) || null;
const oMapaAberto = (L) => {
  const fechadas = asFechadas(L);
  const m = ehObj(L.mapa) ? L.mapa : {};
  return { ...m, cidades: arr(m.cidades).filter((c) => !(ehObj(c) && fechadas.has(sem(c.nome)))) };
};
/* o andar de cima que a lei do guardião dá daqui: { nome, trava } (trava null: o portal está aberto) — fora da Torre, null */
export function oAndarDeCima(L) {
  if (!ehObj(L) || !limpo(L.cidade)) return null;
  const daTorre = L.lei === P.fechado.lei || asTravas(L).some((t) => t.lei === P.fechado.lei);
  if (!daTorre) return null;
  let prox = null;
  try { prox = proximoAndar(L.mapa, L.cidade); } catch { prox = null; }
  if (!ehObj(prox) || !limpo(prox.nome)) return null;
  return { nome: prox.nome, trava: aTravaDe(L, prox.nome) };
}
/* a trava que diz por que nenhuma das conhecidas se alcança: a do andar de cima, se há; senão a da mais perto */
function aTravaQueExplica(L) {
  const acima = oAndarDeCima(L);
  if (acima && acima.trava) return acima;
  const t = asTravas(L)[0];
  return t ? { nome: t.nome, trava: t } : null;
}
/* a recusa dita: a linha da trava (o motivo de mundo e o que abre) e o fato do caminho para o Narrador */
export function oDestinoFechado(nome, trava, L) {
  const F = P.fechado;
  const X = limpo(nome);
  if (!X) return null;
  const t = ehObj(trava) && limpo(trava.motivo) ? trava : null;
  let linha = t ? falaDaTrava(t) : tpl(F.semMotivo, { X });
  let motivo = t ? limpo(t.motivo) : "", dica = t ? limpo(t.dica) : "";
  /* «não há caminho direto até o Andar 11» diz só a metade: o andar de cima também fechado é o motivo de mundo */
  const acima = t && !t.guardiao ? oAndarDeCima(L) : null;
  if (acima && acima.trava && acima.trava.guardiao && !mesmoNome(acima.nome, X)) {
    const a = falaDaTrava(acima.trava).replace(/^⚿\s*/, "");
    linha = `${linha}${F.junta}${a}`;
    motivo = `${motivo}; e ${limpo(acima.trava.motivo)}`;
    dica = limpo(acima.trava.dica) || dica;
  }
  return {
    caminho: "recusa", tipo: "fechado", leitura: null, linha,
    fato: { qual: F.fato, dados: { de: limpo(ehObj(L) ? L.cidade : ""), para: X, motivo, dica } },
    porque: "o destino que existe e não se alcança agora é a recusa dita, nunca um botão que não parte",
  };
}
const fechado = (nome, trava, L) => oDestinoFechado(nome, trava, L);

function seguir(j, frase) {
  const p = progressoDaViagem(j);
  return { caminho: "cartao", tipo: "seguir", leitura: { frase, seguir: { para: limpo(j.para), minutos: tempoDoAvanco(j), faltam: p ? p.turnosRestantes : null } }, linha: "", fato: null, porque: "o destino da estrada é seguir nela" };
}
function volta(j, frase, L) {
  const v = aLeituraDaVolta(j, { mapa: L.mapa });
  if (!v) return null;
  return { caminho: "cartao", tipo: "volta", leitura: { frase, volta: { ...v, pelaPorta: true } }, linha: "", fato: null, porque: "a meia-volta na estrada custa a estrada já andada" };
}
function recusa(j, outro, origem) {
  const D = limpo(origem) || limpo(j.de), Pp = limpo(j.para);
  return {
    caminho: "recusa", tipo: "rumo", leitura: null,
    linha: tpl(deVolta(j) ? P.linhas.rumoNaoMudaNaVolta : P.linhas.rumoNaoMuda, { P: Pp, X: limpo(outro), D }),
    fato: { qual: P.fato.recusa, dados: { para: Pp, de: D, outro: limpo(outro) } },
    porque: "no meio da estrada o rumo não se troca: ou se segue, ou se volta",
  };
}

/* ---------------- 08/12 (Pacote AL): O DESTINO DITO NO MEIO DA VIAGEM ----------------
   oDestinoEmTransito(acao, L, jornada, frase) → a saída da porta para a oração de ir dita na estrada, ou null (não é
   destino nenhum: a frase segue para o turno). Pela estrutura e pelo estado, nunca pela palavra da sessão:
     · o sítio pelo nome: os do retrato são da cidade onde o herói estava (L.cidade), os de `longe` dizem a cidade —
       a cidade da viagem é seguir, a de origem é voltar, outra é a recusa que diz onde ele fica;
     · a pessoa conhecida como para-onde, que não está à vista: a recusa (quem está aqui não pede caminho);
     · o tipo de lugar (oTipoDito) e o nome de lugar que ninguém tem: a recusa;
     · o que a própria estrada tem (a feição de um trecho da jornada): null, é onde o herói já está.
   A recusa leva as saídas que a viagem oferece (asSaidasDaViagem), o fato do rumo ao Narrador (rumoQueNaoMuda) e o
   veto da pauta. */
export function asSaidasDaViagem(j, origem, L) {
  const T = P.emTransito;
  const Pp = limpo(ehObj(j) ? j.para : ""), D = limpo(origem) || limpo(ehObj(j) ? j.de : "");
  const ss = [tpl(T.saidas.seguir, { P: Pp })];
  if (!deVolta(j) && D && !mesmoNome(D, Pp)) ss.push(tpl(T.saidas.voltar, { D }));
  if (!(ehObj(L) && L.acampado)) ss.push(T.saidas.acampar);
  return ss.length === 1 ? ss[0] : `${ss.slice(0, -1).join(T.junta)}${T.ultima}${ss[ss.length - 1]}`;
}
function oDestinoEmTransito(a, L, j, frase) {
  const T = P.emTransito;
  const origem = cidadeDeOrigem({ jornada: j, lugar: L.lugar, cidadeAtual: L.cidade }) || limpo(j.de);
  const Pp = limpo(j.para), S = asSaidasDaViagem(j, origem, L);
  const n = ` ${sem(a.trecho).replace(/[^a-z0-9-]+/g, " ")} `;
  /* o que a própria estrada tem não é destino a recusar */
  const naEstrada = arr(j.trechos).map((t) => (ehObj(t) && ehObj(t.feicao) ? semArt(t.feicao.nome).replace(/[^a-z0-9-]+/g, " ").trim() : "")).filter((x) => x.length >= 4);
  if (naEstrada.some((x) => n.includes(` ${x} `))) return null;
  const nega = (linha, outro) => ({
    caminho: "recusa", tipo: "rumo", leitura: null, linha,
    fato: { qual: P.fato.recusa, dados: { para: Pp, de: limpo(origem) || limpo(j.de), outro: limpo(outro) } },
    veto: tpl(T.veto, { P: Pp }),
    porque: "no meio da viagem o destino dito acaba na tela: seguir, voltar, ou a recusa com as saídas da estrada",
  });
  const longe = (C, X) => nega(tpl(T.longe, { X: limpo(X), C: limpo(C), P: Pp, S }), X);
  const pelaCidade = (C, X) => {
    if (mesmoNome(C, Pp)) return seguir(j, frase);
    if (mesmoNome(C, origem)) return (deVolta(j) ? seguir(j, frase) : volta(j, frase, L)) || longe(C, X);
    return longe(C, X);
  };
  const cidades = asCidades(L);
  let s = null;
  try { s = oSitioPeloNome(a.trecho, arr(L.sitios), { cidades }); } catch { s = null; }
  if (s && s.inteiro && limpo(L.cidade)) return pelaCidade(L.cidade, s.nome);
  let la = null;
  try { la = oSitioPeloNome(a.trecho, arr(L.longe).filter((q) => ehObj(q) && limpo(q.cidade)), { cidades }); } catch { la = null; }
  if (la && la.inteiro) return pelaCidade(la.cidade, la.nome);
  const { todos } = aGenteDaFrase(L);
  const pessoa = aPessoaParaOnde(a.trecho, todos) || aPessoaPeloRumo(a.trecho, todos);
  if (pessoa) {
    if (arr(L.presentes).some((x) => mesmoNome(x, pessoa) || primeiroNome(x) === primeiroNome(pessoa))) return null;
    return nega(tpl(T.nome, { P: Pp, X: limpo(pessoa), S }), pessoa);
  }
  const td = oTipoDito(a.trecho);
  if (td) return nega(tpl(T.tipo, { P: Pp, X: td.dita, S }), [td.artigo, td.dita].filter(Boolean).join(" "));
  const x = oLugarQueNinguemTem(a.trecho, L);
  if (x) return nega(tpl(T.nome, { P: Pp, X: x, S }), x);
  return null;
}
