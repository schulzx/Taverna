/* ============================================================
   O OUVIDO (22/11/2026) — um leitor único para a frase livre do jogador.

   A régua da dona do jogo: o Mestre «não precisa ser perfeito, porque não
   existe nenhum mestre perfeito, mas ele precisa reconhecer o que acontece».
   Até aqui a frase era lida por listas de palavras espalhadas (o veredito da
   troca, a bolsa da frase, os desafios, a mão da frase), e cada sessão jogada
   trazia o verbo que nenhuma lista previu: «empresto minha gazua a Rhogar»,
   «jogo uma moeda ao mendigo». A frase passava sem veredito e o Narrador
   preenchia o vazio. Consertar caso a caso não convergia.

   A ordem do leitor (a lição do classificador recusado em 10/11: o erro
   grande era de CONTEXTO — quem está em cena, a fala entre aspas —, e um
   classificador de texto puro não o vê):

     1. LIGAR A FRASE À CENA. A cena diz quem está, quem foi embora, quem
        morreu, o que o herói carrega, o que cada um vende, o que está solto
        e quanto há na bolsa. A frase é marcada com essas entidades (o nome
        inteiro, o primeiro nome, o ofício, o pronome que retoma o único
        candidato, a quantia em algarismo ou por extenso, «uma moeda») e sai
        com marcas no lugar dos nomes: <PESSOA>, <COISA_MINHA>, <COISA_DELE>,
        <COISA_SOLTA>, <MOEDA>, <N>. O nome é resolvido por `quemONomeDiz`
        (quem-esta-aqui.js): o nome inteiro decide, quem está ganha de quem
        não está, dois que estão com o mesmo nome → pergunta.
     2. DECIDIR FAMÍLIA E SUBTIPO SOBRE A FRASE MARCADA, por estrutura: a
        oração principal (a negada, a condicional, a fala entre aspas e o
        vocativo saem do caminho), o verbo dela (tabela VERBOS), e a direção
        das preposições — «a/para/pro X» entrega, «de/do X» tira, «por/pelo X»
        é o que vem em troca, «pra + infinitivo» com moeda é suborno.
     3. O VERBO QUE NINGUÉM PREVIU não vira silêncio: coisa conhecida +
        pessoa + direção de entrega é entrega; o resto que tem coisa e pessoa
        sai com confiança baixa, e a regra do improviso pergunta. Menção não
        é presença: «pergunto à Dorva pela espada» é falar.

   Tudo o que é palavra está em O_OUVIDO; tudo o que é número também.
   Módulo puro, determinístico, sem React. → oOuvido(frase, cena)
   ============================================================ */
import { quemONomeDiz } from "./quem-esta-aqui.js";
import { aFormaDaTroca, aDirecaoDaTroca } from "./a-forma-da-troca.js";
import { PESO_DO_PREFIXO } from "./afixos.js";

/* ---------------- a tabela ---------------- */
/* 03/12 (Pacote P do lote da 21.ª, a 24.ª sessão, U2): A PESSOA NÃO É COISA. «Pego a menina pela mão e a tiro
   deste cais» foi lido como troca com `coisa=menina`, e a tela disse «🎒 Você não tem menina.». O nome comum
   que diz o que uma pessoa é (a idade, o sexo, o parentesco) nunca é coisa que muda de mão: entra em
   `naoECoisa`, e o verbo de mão cujo objeto é gente (`gente` ou o nome de alguém da cena) não é troca
   (regra «a pessoa por objeto», mais abaixo). Sem «pequeno», «velho», «jovem»: são adjetivos de coisa também
   («um pequeno frasco»). Nenhum bicho: a montaria e o animal de carga podem ser mercadoria. */
const GENTE_DO_OUVIDO = Object.freeze(["menina", "meninas", "menino", "meninos", "crianca", "criancas", "garota", "garotas", "garoto", "garotos", "guria", "gurias", "guri", "guris", "moleque", "moleques", "mocinha", "mocinho", "miuda", "miudo", "bebe", "rapaz", "rapazes", "moca", "mocas", "moco", "mocos", "homem", "homens", "mulher", "mulheres", "senhor", "senhores", "senhora", "senhoras", "velhinho", "velhinha", "donzela", "pessoa", "pessoas", "sujeito", "filho", "filha", "filhos", "filhas", "mae", "pai", "irmao", "irma", "esposa", "marido", "viuva", "viuvo"]);
export const O_OUVIDO = Object.freeze({
  familias: Object.freeze(["falar", "convencer", "olhar", "mover", "trocar", "usar", "agir", "lutar", "esperar", "perguntar_ao_mestre"]),
  subtipos: Object.freeze(["comprar", "vender", "pagar", "dar", "pedir", "pegar", "furtar", "emprestar", "devolver", "subornar", "escambo", "cobrar"]),
  /* a confiança de cada caminho da leitura (0–1) */
  confianca: Object.freeze({ verbo: 0.9, contexto: 0.85, estrutura: 0.6, semVerbo: 0.35, falaOuPergunta: 0.8 }),
  /* a grafia de chat que vira a palavra (forma sem acento) */
  grafias: Object.freeze({
    oq: "o que", vc: "voce", vcs: "voces", qnto: "quanto", qto: "quanto", qnt: "quanto", q: "que", ta: "esta", to: "estou",
    tb: "tambem", tbm: "tambem", pq: "porque", cmg: "comigo", ngm: "ninguem", mt: "muito", blz: "beleza", flexa: "flecha", flexas: "flechas",
    ate: "ate", eh: "e", tô: "estou", pro: "pro", pra: "pra", pras: "pra", pros: "pro", p: "pra", dps: "depois", agr: "agora", n: "nao",
  }),
  /* palavras que nunca são o começo da ação na oração */
  enchimento: Object.freeze(["eu", "entao", "ai", "agora", "logo", "ja", "so", "rapidamente", "calmamente", "devagar", "depois", "primeiro", "tambem", "e", "bem", "ok", "certo", "beleza"]),
  saudacoes: Object.freeze(["oi", "ola", "ei", "opa", "salve", "bom dia", "boa tarde", "boa noite", "e ai", "fala", "eae", "eai", "hey"]),
  negacoes: Object.freeze(["nao", "nunca", "jamais", "nem"]),
  condicionais: Object.freeze(["se", "caso"]),
  /* o que torna a condicional uma pergunta ao Mestre (o resultado, não o pedido) */
  consequenciaAoMestre: Object.freeze(["dava certo", "daria certo", "da certo", "funciona", "funcionaria", "funcionava", "vale a pena", "valeria", "consigo", "conseguiria", "rola", "colaria", "cola", "da tempo", "daria tempo", "e seguro", "tem perigo", "eu morro", "eu caio", "alguem ve", "alguem percebe", "me veem", "percebem"]),
  segundaPessoa: Object.freeze(["voce", "voces", "senhor", "senhora", "tu", "te", "contigo"]),
  /* a pergunta de preço: falar, nunca troca */
  precoPergunta: Object.freeze(["quanto", "preco", "precos", "custa", "custam", "valor"]),
  precoVerbo: Object.freeze(["e", "custa", "custam", "cobra", "cobram", "fica", "sai", "esta", "vale", "da", "seria", "sao"]),
  /* a pergunta sobre o mundo (sem ninguém a quem se dirija) */
  interrogativos: Object.freeze(["quanto", "qual", "quais", "quem", "onde", "como", "cade", "o que", "que", "quando", "por que", "porque", "tem", "ha", "existe", "estou", "estamos"]),
  /* palavras modais: o verbo de verdade vem depois, no infinitivo */
  modais: Object.freeze(["tento", "tentamos", "quero", "queremos", "vou", "vamos", "resolvo", "decido", "preciso", "posso", "consigo", "prefiro", "aproveito", "comeco", "procuro", "busco", "ensaio", "arrisco"]),
  clitico: Object.freeze(["me", "te", "lhe", "se", "nos"]),
  artigos: Object.freeze(["o", "a", "os", "as", "um", "uma", "uns", "umas", "meu", "minha", "meus", "minhas", "seu", "sua", "seus", "suas", "esse", "essa", "este", "esta", "aquele", "aquela"]),
  /* as palavras que se ligam a quem: o que vem antes do ofício dito («o bardo», «pro mendigo») */
  antesDoOficio: Object.freeze(["o", "a", "ao", "aos", "pro", "pra", "do", "da", "no", "na", "pelo", "pela", "com", "para", "ate", "contra", "num", "numa", "seu", "sua"]),
  /* a preposição que entrega (para quem vai) e a que tira (de quem vem) */
  entrega: Object.freeze(["a", "ao", "aos", "as", "pro", "pra", "para", "pros", "pras"]),
  tira: Object.freeze(["de", "do", "da", "dos", "das"]),
  emTroca: Object.freeze(["por", "pelo", "pela", "pelos", "pelas"]),
  /* os pronomes que retomam alguém */
  pronomes: Object.freeze({ ele: "m", dele: "m", nele: "m", ela: "f", dela: "f", nela: "f", lhe: "?" }),
  /* o que se diz quando é dinheiro (a coisa vira «moeda») */
  moedas: Object.freeze(["moeda", "moedas", "prata", "pratas", "ouro", "ouros", "tostao", "tostoes", "grana", "graninha", "dinheiro", "trocado", "trocados", "esmola", "esmolas", "cobre", "cobres", "pecas", "dobrao", "dobroes", "troco", "pila", "pilas", "conto", "contos", "gorjeta", "gorjetas", "propina", "propinas", "tostoes"]),
  /* «uma moeda» conta 1; «uma cerveja» não */
  moedaDeUm: Object.freeze(["moeda", "prata", "peca", "dobrao", "pila"]),
  numeros: Object.freeze({
    um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
    treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30,
    quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, quinhentos: 500, mil: 1000,
  }),
  /* o jeito de dizer que vale mais que o verbo: o começo da oração (sem acento) → [família, lema do gesto].
     Desde a etapa 8 (a forma da troca) a locução de troca não diz o tipo: diz o gesto (o lema que ela vale,
     em gestoDoJeito), e a forma diz o tipo.
     A ordem importa: a primeira que casa vence («jogo conversa fora» antes de «jogo conversa»). */
  jeitosDeDizer: Object.freeze([
    /* a bancada da troca (B121, L16, X06, B122): pedir desculpas é falar, e «deixa pra lá» desiste — nenhum dos dois é troca */
    ["peco desculpa", "falar"], ["peco desculpas", "falar"], ["peco perdao", "falar"], ["peco licenca", "falar"], ["deixa pra la", "falar"], ["deixa para la", "falar"], ["deixo pra la", "falar"], ["deixe pra la", "falar"], ["esquece", "falar"], ["esqueca", "falar"],
    ["jogo conversa fora", "falar"], ["troco ideia", "falar"], ["troco uma ideia", "falar"], ["levo um papo", "falar"], ["puxo assunto", "falar"], ["puxo conversa", "falar"], ["dou um toque", "falar"], ["dou um alo", "falar"], ["mando a real", "falar"], ["bato um papo", "falar"], ["bato papo", "falar"],
    ["levo no papo", "convencer"], ["levo <p> no papo", "convencer"], ["levo <p> na conversa", "convencer"], ["levo <p> na labia", "convencer"], ["passo a perna em <p>", "convencer"], ["passo a perna no <p>", "convencer"], ["passo a perna na <p>", "convencer"], ["levo na conversa", "convencer"], ["levo na lábia", "convencer"], ["levo na labia", "convencer"], ["jogo um charme", "convencer"], ["jogo charme", "convencer"], ["jogo conversa", "convencer"], ["jogo um xaveco", "convencer"], ["dou uma cantada", "convencer"], ["passo a perna", "convencer"], ["passo uma conversa", "convencer"], ["dou um migue", "convencer"], ["dou uma enrolada", "convencer"], ["faco a cabeca", "convencer"], ["dou uma carteirada", "convencer"], ["falo grosso", "convencer"], ["dou uma prensa", "convencer"], ["dou uma dura", "convencer"], ["boto medo", "convencer"], ["boto pressao", "convencer"], ["ponho medo", "convencer"], ["ponho pressao", "convencer"], ["uso minha labia", "convencer"], ["uso meu charme", "convencer"], ["uso minha lábia", "convencer"], ["uso a labia", "convencer"], ["uso meu carisma", "convencer"], ["peco com jeitinho", "convencer"], ["puxo o saco", "convencer"], ["dou uma de", "convencer"], ["faco ameaca", "convencer"],
    ["saio no braco", "lutar"], ["saio na porrada", "lutar"], ["sento a mao", "lutar"], ["meto a porrada", "lutar"], ["meto a mao na cara", "lutar"], ["desco a porrada", "lutar"], ["desco o braco", "lutar"], ["desco a mao", "lutar"], ["desco o cacete", "lutar"], ["desco a lenha", "lutar"], ["quebro a cara", "lutar"], ["parto pra briga", "lutar"], ["parto pro pau", "lutar"], ["parto pra porrada", "lutar"], ["caio na porrada", "lutar"], ["caio de pau", "lutar"], ["caio em cima", "lutar"], ["dou uma voadora", "lutar"], ["dou uma rasteira", "lutar"], ["dou uma cabecada", "lutar"], ["dou uma surra", "lutar"], ["dou uma sova", "lutar"], ["dou porrada", "lutar"], ["vou pra cima", "lutar"], ["vou pro pau", "lutar"], ["pulo em cima", "lutar"], ["pulo no pescoco", "lutar"], ["avanco pra cima", "lutar"],
    ["dou no pe", "mover"], ["meto o pe", "mover"], ["pico a mula", "mover"], ["dou o fora", "mover"], ["caio fora", "mover"], ["me mando", "mover"], ["dou um perdido", "mover"], ["dou um role", "mover"], ["rapo fora", "mover"], ["me pico", "mover"], ["zarpo", "mover"], ["dou meia volta", "mover"], ["dou a volta", "mover"], ["sebo nas canelas", "mover"], ["me arranco", "mover"],
    ["dou uma sacada", "olhar"], ["fico de butuca", "olhar"], ["fico de olho", "olhar"], ["fico de vigia", "olhar"], ["fico de tocaia", "olhar"], ["fico de guarda", "olhar"], ["monto guarda", "olhar"], ["corro o olho", "olhar"], ["passo o olho", "olhar"], ["boto reparo", "olhar"], ["dou um confere", "olhar"], ["dou uma bisolhada", "olhar"], ["saco o movimento", "olhar"], ["manjo", "olhar"], ["presto atencao", "olhar"], ["fico atento", "olhar"],
    ["tiro um cochilo", "esperar"], ["tiro uma soneca", "esperar"], ["tiro um tempo", "esperar"], ["capoto", "esperar"], ["dou um tempo", "esperar"], ["fico de boa", "esperar"], ["fico na minha", "esperar"], ["fico quieto", "esperar"], ["fico parado", "esperar"], ["fico esperando", "esperar"], ["passo a noite", "esperar"], ["deixo o tempo passar", "esperar"], ["faco hora", "esperar"], ["recupero o folego", "esperar"], ["me recupero", "esperar"], ["recupero as forcas", "esperar"],
    ["bato a carteira", "trocar", "furtar"], ["meto a mao na bolsa", "trocar", "furtar"], ["meto a mao no bolso", "trocar", "furtar"], ["passo a mao", "trocar", "furtar"], ["molho a mao", "trocar", "subornar"], ["compro o silencio", "trocar", "subornar"], ["racho a conta", "trocar", "pagar"], ["acerto a conta", "trocar", "pagar"], ["acerto as contas", "trocar", "pagar"], ["fecho a conta", "trocar", "pagar"], ["quito a divida", "trocar", "pagar"],
  ]),
  /* o imperativo do pedido ao balcão («manda um ensopado aí»): compra do que se vende */
  pedidoAoBalcao: Object.freeze(["manda", "traz", "traga", "desce", "bota", "solta", "serve", "sirva", "sirvam", "mande"]),
  /* 03/12 (Pacote M, a 23.ª, T13): «Wren, espera. Essas botas…: onde arranjou?» foi lido como o herói a esperar. O
     verbo de ficar dito no imperativo (a forma que não é a do herói: nem «-o», nem «-mos», nem o infinitivo) a quem
     o vocativo chama é uma ordem AO OUTRO — o herói fala. As famílias em que o imperativo ao outro não é o gesto do herói: */
  imperativoAoOutro: Object.freeze({ familias: Object.freeze(["esperar"]), forma: /^[a-z]+(?:a|e|am|em)$/, doHeroi: /(?:o|mos|r)$/ }),
  /* a primeira pessoa do verbo (o herói fala de si): «-o», «-ei», «-i», «-ou», e os curtos */
  primeiraPessoa: /(o|ei|i|ou)$/,
  aMim: /\b(a mim|pra mim|para mim|pro mim)\b/,
  /* 18/12 (Pacote AU3, a 34.ª: P1-18 e P1-14): O PEDIDO AO OUVINTE. «Gareth, você me dá uma das suas cartas?», «você
     pode me emprestar o martelo?», «me deixa ficar com essa carta?» liam-se `falar` (ou sem verbo, 0,35): o sujeito
     dito ao ouvinte («você»), o modal dele («pode», «poderia») e a licença («me deixa») ficavam entre o vocativo e o
     verbo, e a leitura não chegava ao verbo de troca. Sem a leitura, nada chegava à posse, e quem respondia era o sim
     da conversa (ou o dado do oráculo). A forma é uma só, e é da estrutura: [sujeito do ouvinte] [modal do ouvinte]
     «me» [licença] VERBO — e o verbo (ou o da licença) é de troca, com o herói recebendo. Sem «me», o verbo de troca
     com o herói por destinatário («vende uma ração pra mim?»). As palavras são da gramática do pedido, não de caso:
     `sujeito` (o pronome do ouvinte; «o senhor»/«a senhora» pelo artigo), o modal do ouvinte (O_OUVIDO.modalDoOutro, o que já lia «pode me dar»),
     `licenca` (o ouvinte deixa: o verbo seguinte é do herói, e tem de ser de receber — a forma da troca diz quais) */
  pedidoAoOuvinte: Object.freeze({
    sujeito: Object.freeze(["voce", "voces", "tu"]),
    senhor: Object.freeze(["senhor", "senhora"]),
    licenca: Object.freeze(["deixa", "deixe", "deixaria", "permite", "permita", "permitiria"]),
  }),
  /* 22/12 (Pacote AV do lote da 21.ª, a 35.ª, P1-20): O INCISO ENTRE O NOME E O PEDIDO. «Gareth, pensando melhor, você me
     devolve aquela poção?» lia-se `agir` (a oração principal era o trecho entre as vírgulas), e sem ele a mesma frase era
     pedido. O trecho entre a vírgula do vocativo e a vírgula seguinte não muda o que a frase pede quando NÃO é oração com
     sujeito e verbo seu: ou abre por condicional (O_OUVIDO.condicionais: «se puder», «se não for incômodo» — a subordinada
     nunca é a ação), ou não tem sujeito dito (`sujeito`) e nenhum verbo conhecido fora da forma nominal (o gerúndio,
     `gerundio`, e o infinitivo: «pensando melhor», «por favor», «meu caro»). E só cai quando o que vem depois é o pedido
     ao ouvinte (O_OUVIDO.pedidoAoOuvinte). A regra é da estrutura: nenhuma expressão de rodeio mora aqui. Uma oração de
     verdade («Gareth, eu vou embora, você fica com a poção») fica, e continua a ser a principal. */
  inciso: Object.freeze({
    sujeito: Object.freeze(["eu", "ele", "ela", "nos", "eles", "elas", "voce", "voces", "tu"]),
    gerundio: /(?:ando|endo|indo|ondo)$/,
  }),
  /* o discurso que abre a fala e não é a ação («ouça», «escuta», «olha») */
  marcaDeDiscurso: Object.freeze(["ouca", "oucam", "escuta", "escute", "olha", "olhe", "veja", "vem ca", "presta atencao", "repara"]),
  /* tirar da mão de alguém é tomar (força contra quem segura: o dado) */
  daMao: /\b(da|das) maos?\b/,
  /* «fico devendo», «pendura», «fiado»: pagar depois é o fiado (o dado decide se fiam) */
  /* a bancada da troca (L03): «na minha conta» também é o fiado */
  fiado: /\b(fico devendo|ficar devendo|fica devendo|pendura|penduro|fiado|fiada|na conta|na minha conta|bota na conta|poe na conta|a credito|pago (amanha|depois|mais tarde|na volta))\b/,
  /* «fico com o troco»: receber moeda de quem devia o troco */
  troco: /\b(fico|ficar|guardo) com o troco\b/,
  /* guardar na bolsa o que não é meu é pegá-lo */
  naBolsa: /\b(na|dentro da|no|dentro do) (bolsa|mochila|alforje|bolso|sacola|saco|embornal)\b/,
  /* o Mestre chamado pelo nome: «mestre, …» é pergunta ao Mestre */
  oMestre: Object.freeze(["mestre", "narrador", "dm", "mestra", "gm"]),
  /* a pergunta em primeira pessoa é ao Mestre (o que eu tenho, o que eu sei, se eu consigo) */
  perguntaDeMim: /\b(eu tenho|tenho|temos|eu sei|sei|lembro|me lembro|consigo|posso|podemos|da pra|tem como|e possivel|estou|estamos|vejo|percebo|noto|reconheco|ouco|me resta|resta|sobrou|sobra|meu|minha|meus|minhas)\b/,
  /* a frase que começa por palavra de pergunta é pergunta, com ou sem «?» */
  comecoDePergunta: /^(o que|oq|qual|quais|quanto|quantos|quantas|quem|onde|cade|por que|porque|quando|como (e|esta|estao|faco|chego|sao|anda|vai|fica))\b/,
  /* o recipiente que embrulha a coisa: «um prato de ensopado» é ensopado */
  recipientes: Object.freeze(["prato", "pratos", "copo", "copos", "caneca", "canecas", "pedaco", "pedacos", "pouco", "garrafa", "garrafas", "saco", "sacos", "punhado", "tigela", "tigelas", "jarra", "frasco", "frascos", "fatia", "fatias", "porcao", "maco", "feixe", "rolo", "rodada", "dose", "gole", "bocado"]),
  /* o olhar de gíria: «dou uma geral», «dou uma conferida» */
  olharDeGiria: Object.freeze(["lida", "olhada", "espiada", "conferida", "checada", "vasculhada", "sondada", "bisbilhotada", "examinada", "investigada", "geral", "vistoria", "varrida", "sacada", "manjada", "boa olhada"]),
  /* o que tem forma de nome e não é coisa que muda de mão */
  naoECoisa: Object.freeze(["conta", "divida", "preco", "silencio", "nome", "jeito", "papo", "pulo", "salto", "lida", "olhada", "espiada", "conferida", "coisa", "outra", "isso", "isto", "aquilo", "mao", "bico", "informacao", "novidade", "novidades", "volta", "tempo", "favor", "lealdade", "vista", "absurdo", "que", "tudo", "nada", "algo", "noite", "dia", "lugar", "vez", "pouco", "mais", "menos", "desconto", "chance", "sorte", "ideia", "caminho", "estrada", "trilha", "gente", "homem", "mulher", "cara", "moco", "moca", "senhor", "senhora", "porrada", "soco", "chute", "tapa", "murro", "golpe", "charme", "conversa", "ajuda", "resto", "frente", "lado", "cima", "baixo", "canto", "chao", "hora", "minuto", "missa", "manha", "tarde", "amanha", "hoje", "bolso", "cinto", "costas", "olho", "olhos", "ombro", "mim", "ti", "si", "bem",
    /* a bancada da troca (B11, B121): o pedido de desculpa e o demonstrativo não mudam de mão — «uma dessas cordas» é a corda */
    "desculpa", "desculpas", "perdao", "licenca", "dos", "das", "dessa", "desse", "dessas", "desses", "desta", "deste", "destas", "destes", "daquela", "daquele", "daquelas", "daqueles", "disso", "disto", "daquilo", "nessa", "nesse",
    /* 03/12 (Pacote P, U2): o que diz o que uma pessoa é */
    ...GENTE_DO_OUVIDO]),
  /* 03/12 (Pacote P, U2): o nome comum que diz o que uma pessoa é — nunca coisa de troca */
  gente: GENTE_DO_OUVIDO,
  /* … e as classes do gesto (gestoDoLema) cujo objeto direto é o que muda de mão: com gente por objeto
     («pego a menina», «vendo o rapaz»), não há troca, há um gesto sobre alguém. Pagar, pedir, cobrar e
     subornar têm a pessoa por objeto e a troca de pé («pago o guarda»): não estão aqui. */
  maoQueMudaDeDono: Object.freeze(["tomar", "trocar", "oferecer"]),
  /* o demonstrativo com «de» que está no lugar do «de» depois do recipiente («um pedaço dessa corda») */
  deDemonstrativo: Object.freeze(["dessa", "desse", "dessas", "desses", "desta", "deste", "destas", "destes", "daquela", "daquele", "daquelas", "daqueles"]),
  /* o recipiente que diz uma PARTE da coisa, e não a porção que se serve: «um pedaço dessa corda» se pede, não se compra */
  parteDe: Object.freeze(["pedaco", "pedacos", "bocado", "pouco", "punhado", "naco", "lasca"]),
  /* o fim de palavra que é verbo (o resto da palavra depois do radical) */
  terminacoes: Object.freeze(["io", "o", "a", "as", "e", "es", "ar", "er", "ir", "amos", "emos", "imos", "am", "em", "ei", "i", "ou", "eu", "iu", "ando", "endo", "indo", "ava", "ia", "aria", "eria", "iria", "asse", "esse", "isse"]),
  infinitivo: /(?:ar|er|ir|or)$/,
  /* o fim de palavra que não é infinitivo apesar de parecer */
  naoInfinitivo: Object.freeze(["lugar", "bar", "mar", "jantar", "colher", "mulher", "par", "altar", "lar", "ar", "por", "favor", "senhor", "valor", "melhor", "pior", "maior", "menor", "flor", "dor", "amor", "calor", "cor", "interior", "exterior", "anterior", "redor"]),
  /* o pedido com a marca de que não se paga: «me dá… tô sem grana» é pedir (o dado), nunca o cartão de compra */
  semPagar: /\b(estou sem (moeda|moedas|grana|dinheiro|um tostao|nada)|sem (grana|dinheiro|um tostao|um centavo)|nao tenho (grana|dinheiro|moeda|moedas|como pagar)|de graca|por caridade|na amizade|na faixa|sem pagar|pelo amor de deus)\b/,
  /* o verbo de estado sobre a coisa, sem gesto do herói: «esse dente custa uma fortuna» é conversa
     (o «é» só com o acento escrito — sem ele é a conjunção de «a corda e o dente») */
  verbosDeEstado: Object.freeze(["custa", "custam", "custou", "custava", "vale", "valem", "valia", "valeu", "parece", "parecem", "pesa", "pesam", "é", "são", "era", "eram"]),
  /* a quantia sem número que a bolsa calcula: «todas as moedas», «tudo o que tenho», «metade» */
  quantiaDaBolsa: Object.freeze([
    Object.freeze({ rx: /\b(todas as (moedas|pratas)|todo o (dinheiro|ouro)|toda a (grana|prata)|todo meu dinheiro|todas minhas moedas|tudo (o )?que (eu )?tenho|o que (eu )?tenho|tudo que sobrou|o resto da bolsa)\b/, parte: 1 }),
    Object.freeze({ rx: /\bmetade\b/, parte: 0.5 }),
  ]),
  /* a moeda oferecida em troca de um favor condicionado («vinte moedas se você ficar calada»): suborno.
     O «se» de quem paga («se eu pagar…») não é favor de ninguém */
  favorCondicionado: Object.freeze({ naoSujeito: Object.freeze(["eu", "nos", "a gente"]), daMoeda: /\b(dou|te dou|lhe dou|pago|te pago|lhe pago|ganha|ganhas|sao suas|sao tuas|e sua|e seu|fica com)\b/ }),
  /* o mesmo verbo com mais de uma coisa («levo a corda e o dente»): todas vão à mesma resposta */
  maisCoisas: Object.freeze(["comprar", "vender"]),
  /* A FORMA DA TROCA (23/11, identidade e posse · etapa 8). O ouvido deixa de decidir o tipo da troca:
     entrega os traços (quem tem a coisa, o que volta em troca, a preposição, a dívida) e o GESTO — o
     verbo reduzido ao que ele diz de consentimento e direção —, e a tabela de a-forma-da-troca.js diz o
     tipo. O gesto de cada verbo da tabela VERBOS (pelo lema): a classe, e o que QUEM AGE faz com a
     coisa («da» ou «recebe»). O lema que não está aqui não tem gesto (a posse decide). */
  gestoDoLema: Object.freeze({
    dar: Object.freeze({ classe: "oferecer", sentido: "da" }),
    emprestar: Object.freeze({ classe: "oferecer", sentido: "da", prazo: true }),
    devolver: Object.freeze({ classe: "oferecer", sentido: "da", retorno: true }),
    pagar: Object.freeze({ classe: "divida", sentido: "da" }),
    rachar: Object.freeze({ classe: "divida", sentido: "da" }),
    cobrar: Object.freeze({ classe: "divida", sentido: "recebe" }),
    pedir: Object.freeze({ classe: "pedir", sentido: "recebe" }),
    /* querer é pedir, e o que tem preço se paga («quero o colar») */
    querer: Object.freeze({ classe: "pedir", sentido: "recebe", comPreco: true }),
    furtar: Object.freeze({ classe: "tomar", sentido: "recebe", forca: true }),
    pegar: Object.freeze({ classe: "tomar", sentido: "recebe" }),
    comprar: Object.freeze({ classe: "trocar", sentido: "recebe" }),
    vender: Object.freeze({ classe: "trocar", sentido: "da" }),
    /* «troco X por Y»: X sai de quem propõe — mas a posse vale mais (o sentido é fraco) */
    trocar: Object.freeze({ classe: "trocar", sentido: "da", fraco: true, contraImplicita: "item" }),
    subornar: Object.freeze({ classe: "trocar", sentido: "da", favor: true }),
  }),
  /* o verbo sem gesto que só diz um sentido (a coisa sai de quem age, ou vem para ele): vale depois da
     posse e da preposição. O imperativo do balcão («manda», «traz») é quem age dando. */
  sentidoSemGesto: Object.freeze([
    Object.freeze({ sentido: "da", formas: Object.freeze(["passo", "passar", "passa", "passe", "jogo", "jogar", "joga", "lanco", "lancar", "lanca", "atiro", "atirar", "arremesso", "deixo", "deixar", "deixa", "deixe", "boto", "botar", "bota", "ponho", "poe", "coloco", "colocar", "coloca", "traz", "traga", "desce", "serve", "sirva", "sirvam", "solta", "ve", "manda", "mande"]) }),
    Object.freeze({ sentido: "recebe", formas: Object.freeze(["levo", "levar", "leva", "leve", "tomo", "tomar", "tomamos", "toma", "tome", "segura", "segure", "aceito", "aceitar", "aceita", "aceite", "fico com", "fica com", "fique com", "ficar com"]) }),
  ]),
  /* o gesto dito por locução («bato a carteira», «molho a mão»): a classe do lema que ela equivale */
  gestoDoJeito: Object.freeze({ furtar: "furtar", subornar: "subornar", pagar: "pagar" }),
  /* a forma de um verbo sem lema de troca que tem gesto: tomar de alguém é tomar sem consentimento */
  gestoDaForma: Object.freeze({ quero: "querer", queremos: "querer" }),
  /* tomar DE alguém é sem consentimento; tomar o que se vende é consumir (o preço) */
  tomarDe: Object.freeze(["tomo", "tomar", "tomamos"]),
  /* o que tem forma de coisa e é um favor (o que se «compra» de alguém sem que nada mude de mão) */
  favores: Object.freeze(["silencio", "lealdade", "favor", "ajuda", "vista grossa", "boca", "bico", "protecao", "discricao", "cumplicidade"]),
  /* a coisa que volta depois (o prazo), dita sem o verbo de emprestar */
  prazo: /\b(emprestad[oa]s?|(eu |ja )?(te |lhe )?devolvo (ja|depois|amanha|logo|na volta)|por (um|uns) (instante|minuto|minutos|dia|dias)|ate (amanha|a volta|o fim do dia))\b/,
  /* tomar sem consentimento, dito pela maneira (a força ou a surdina) */
  aForca: /\b(sem (ele|ela|ninguem|que (ele|ela|ninguem)) (ver|perceber|notar)|escondid\w*|as escondidas|de fininho|na surdina|a forca|das? maos?)\b/,
  /* a preposição depois de «por» que não é contrapartida («por favor», «por bem») */
  porSemContra: Object.freeze(["favor", "bem", "aqui", "ali", "la", "enquanto", "isso", "que", "acaso", "sorte", "fim", "cima", "dentro", "fora", "perto", "baixo", "tras"]),
  /* 04/12 (Pacote T, a 25.ª sessão, V1): o nome do PRÓPRIO preço depois do «por» («pelo preço que combinamos»,
     «pelo valor de antes», «pelo combinado», «pelo mesmo preço») não é coisa que volta em troca: é a referência
     ao preço que o sistema já conhece daquela coisa naquela venda (o da banca, o pechinchado incluído). Lido
     como coisa, fazia da compra um escambo em que o herói «dava» o que queria receber. */
  precoReferido: Object.freeze(["preco", "precos", "valor", "valores", "combinado", "combinada", "acertado", "acertada", "ajustado", "ajustada", "tratado", "tratada", "quantia", "mesmo", "mesma", "custo"]),
  /* a coisa que volta a quem a tinha, dita sem o verbo de devolver */
  retorno: /\bde volta\b/,
  /* a contrapartida dita por locução (o mesmo papel do «por») */
  emTrocaDe: Object.freeze(["em troca de", "em troca do", "em troca da", "em troca dos", "em troca das", "a troco de"]),
  /* A DÍVIDA DITA (o gesto de apelar à dívida, em qualquer oração): quem deve a quem */
  dividaDita: Object.freeze({
    aoHeroi: /\b(me|nos) (deve|devem|devia|deviam|esta devendo|estao devendo|ta devendo)\b/,
    doHeroi: /\b(te|lhe|vos) (devo|devemos|estou devendo)\b|\bo que (eu )?devo\b/,
  }),
  /* a coisa que é a própria dívida («a conta», «o que devo»): quem a acerta entrega moeda */
  contas: Object.freeze(["conta", "contas", "divida", "dividas", "debito", "debitos"]),
  /* o lugar onde se põe a coisa («no chapéu da Dorva», «na mão do Pio»): o dono do lugar recebe */
  noLugar: Object.freeze(["no", "na", "nos", "nas", "em", "num", "numa", "dentro"]),
  /* o modal na terceira pessoa, dito ao outro («pode me dar», «poderia me vender»): quem age é o outro */
  modalDoOutro: Object.freeze(["pode", "podia", "poderia", "quer", "queria", "consegue", "conseguiria"]),
  /* a forma manda (e não o ouvido) nestes subtipos: a régua em sombra mediu, subtipo a subtipo, que a
     forma acerta tanto quanto o ouvido ou mais (veja a-forma-da-troca.js e a suíte) */
  aFormaManda: Object.freeze(["comprar", "vender", "pagar", "dar", "pedir", "pegar", "furtar", "emprestar", "devolver", "subornar", "escambo", "cobrar"]),
  /* 01/12 (Lote P, 19.ª sessão, T35): O ADVERSÁRIO É PRESENÇA. Com o cartão do encontro aberto, «disparo
     um raio da varinha nela» foi lido como luta contra a companheira: o adversário não estava na cena do
     ouvido, e o pronome retomou a única gente que havia. A cena do jogo traz agora quem está do outro lado
     (`cena.adversarios`: [{ id, nome, ditos }], a-luta-e-a-cena.js#osAdversariosDoEncontro); estas são as
     palavras comuns que o apontam (com o artigo que a frase der), e só valem quando há adversário em cena.
     O pronome de um ataque retoma o adversário, nunca um aliado. */
  adversario: Object.freeze({
    genericos: Object.freeze(["criatura", "criaturas", "besta", "bestas", "bicho", "bichos", "monstro", "monstros", "fera", "feras", "inimigo", "inimigos", "inimiga", "inimigas", "coisa"]),
  }),
  /* 03/12 (Pacote I do lote da 21.ª, a 22.ª sessão, T6): O CAMINHO POR OBJETO É MOVIMENTO. «Pego a estrada e
     vou para a cidade mais próxima» foi lido como pegar uma coisa (sem coisa nenhuma: «estrada» já não era
     coisa, `naoECoisa`), e a recusa «Não há isso aqui que se leve» fechou a frase de movimento. O verbo de mão
     (pegar, tomar, apanhar) cujo objeto direto é uma via não pega nada: anda. A regra é da estrutura — o objeto
     logo depois do verbo (e do artigo) é um destes nomes, e não é coisa da cena —, e não de frase nenhuma.
     «Pego a corda» continua a pegar a corda. */
  vias: Object.freeze(["estrada", "estradas", "caminho", "caminhos", "trilha", "trilhas", "trilho", "rumo", "rota", "direcao", "atalho", "atalhos", "picada", "senda", "vereda", "estradinha", "saida", "travessia"]),
  /* os verbos de mão que, com uma via por objeto, são o andar (as formas do pegar já vêm pelo lema) */
  maoQueAnda: Object.freeze(["tomo", "tomar", "tomamos", "tome", "apanho", "apanhar", "apanhamos", "sigo", "seguimos", "seguir"]),
  /* 03/12 (Pacote I, a 22.ª sessão, T13): A EXPRESSÃO NÃO É O VERBO. «Quero o Elixir, mas só pago cinco moedas
     por ele. É pegar ou largar.» foi lido como PEGAR: o «é» (enchimento quando é a conjunção «e») escondia a
     cópula, e o infinitivo do predicado virou a ação do herói. A oração que abre pela cópula seguida de um
     infinitivo («é pegar ou largar», «era isso ou nada», «é pegar ou sair») predica, não age: não é candidata
     a ação; a ação é a das outras orações. Sem acento, só conta o «e» que abre a oração depois do ponto e
     traz a alternativa de dois infinitivos («E pegar ou largar»). A cópula sem acento no meio da frase é a
     conjunção, e fica como estava («pego a corda e saio»). */
  copulas: Object.freeze(["é", "era", "seria", "será"]),
});

/* ---------------- os verbos (a forma-base sem acento → família e subtipo) ----------------
   Cada verbo regular é escrito pelo radical e a classe (ar/er/ir); as formas
   irregulares e curtas vão em `formas`. O que depende da frase («passo a mão»,
   «dou um papo», «jogo uma moeda») é decidido pelas regras de contexto. */
const V = (fam, sub, raizes, formas) => Object.freeze({ fam, sub: sub || null, raizes: Object.freeze(raizes || []), formas: Object.freeze(formas || []) });
export const VERBOS_DO_OUVIDO = Object.freeze({
  comprar: V("trocar", "comprar", ["compr", "adquir", "arremat", "encomend", "reserv", "alug", "pechinch", "regate"]),
  vender: V("trocar", "vender", ["vend", "revend"]),
  pagar: V("trocar", "pagar", ["pag", "quit", "sald"], ["pague", "paguei"]),
  rachar: V("trocar", "pagar", ["rach", "divid"]),
  dar: V("trocar", "dar", ["entreg", "deposit", "doa", "presente", "ofert", "estend", "repass"], ["dou", "dar", "damos", "dei", "doo", "dando", "deslizo", "deslizar", "ofereco", "oferecer", "oferece", "oferecemos", "ofereci", "entregue", "entreguem"]),
  pedir: V("trocar", "pedir", ["implor", "suplic", "solicit", "mendig", "rog"], ["peco", "pedir", "pede", "pedimos", "pedi", "pecam", "peca"]),
  pegar: V("trocar", "pegar", ["peg", "recolh", "apanh", "cat", "junt", "saque", "colet", "agarr", "embols", "arrecad", "colh"], ["pego", "pegar", "pegamos", "peguei"]),
  furtar: V("trocar", "furtar", ["furt", "roub", "surrupi", "rapin", "afan", "larapi", "subtrai", "gatun", "garf", "pung"], ["abafo", "bifo", "subtraio"]),
  emprestar: V("trocar", "emprestar", ["emprest"]),
  devolver: V("trocar", "devolver", ["devolv", "restitu"]),
  subornar: V("trocar", "subornar", ["suborn"], ["peito", "molho"]),
  trocar: V("trocar", "escambo", ["troc", "permut", "barganh", "camb"]),
  cobrar: V("trocar", "cobrar", ["cobr"], ["exijo", "exigir"]),
  usar: V("usar", null, ["us", "utiliz", "ench", "enrol", "segur", "ativ", "inger", "devor", "lustr", "poli", "unt", "engol", "prend", "acend", "beb", "equip", "empunh", "amarr", "pendur", "aplic", "guard", "calc", "consum", "mastig", "enfaix", "acion", "apag", "afi"], ["como", "comer", "comemos", "visto", "vestir", "veste", "saco", "sacar", "calco", "calcar", "tomo", "tomar", "ponho", "poe", "boto", "botar", "coloco", "colocar"]),
  olhar: V("olhar", null, ["olh", "observ", "examin", "investig", "vasculh", "revist", "procur", "busc", "escut", "espi", "repar", "inspecion", "analis", "folhe", "contempl", "farej", "vigi", "espreit", "chec", "confer", "estud", "sond", "rastre", "averigu", "fuc", "fuxic", "explor", "estud", "apalp", "cheir", "tate", "admir", "mir", "fit", "perscrut", "esquadrinh", "bisbilhot"], ["leio", "ler", "le", "lemos", "ouco", "ouvir", "ouve", "vejo", "ver", "vemos", "ve"]),
  mover: V("mover", null, ["camin", "entr", "and", "volt", "corr", "viaj", "atravess", "vaz", "avanc", "aproxim", "afast", "retorn", "rum", "cavalg", "naveg", "adentr", "recu", "march", "percorr", "desc", "sub", "atalh", "passe", "galop", "trot", "escap", "retir", "regress"], ["caminho", "caminhar", "caminhamos", "vou", "ir", "vamos", "fui", "sigo", "seguir", "segue", "seguimos", "saio", "sair", "sai", "saimos", "fujo", "fugir", "foge", "subo", "subir", "desco", "descer", "chego", "chegar", "chegamos", "parto", "partir", "partimos", "dirijo", "mando", "sumo", "sumir"]),
  agir: V("agir", null, ["arranc", "arrebat", "acert", "escal", "esgueir", "escond", "arromb", "pul", "salt", "empurr", "abr", "fech", "quebr", "escav", "cav", "nad", "rastej", "trep", "forc", "destrav", "pux", "levant", "arrast", "mont", "consert", "equilibr", "gir", "tranc", "acocor", "agach", "abaix", "escor", "esfreg", "limp", "arrum", "constru", "cozinh", "pesc", "cac", "rabisc", "desenh", "escrev", "arremess", "desarm", "empilh", "rasg", "solt", "acord", "toc", "bat"], ["faco", "fazer", "faz", "abro", "abrir", "corto", "cortar", "monto", "trago", "trazer", "jogo", "jogar", "lanco", "lancar", "atiro", "atirar", "levo", "levar", "tiro", "tirar", "passo", "passar", "deixo", "deixar"]),
  lutar: V("lutar", null, ["atac", "soc", "dispar", "golpe", "chut", "esfaque", "lut", "apunhal", "flech", "mat", "invest", "espanc", "estrangul", "agred", "estoc", "desfer", "enfrent", "esmurr", "estap", "degol", "derrub", "arrebent", "mord", "trucid", "decapit", "apedrej", "espet", "perfur", "fustig", "chicote", "pisote", "aleij", "trespass", "estraçalh", "esgan", "sufoc"], ["firo", "ferir", "fere"]),
  esperar: V("esperar", null, ["medit", "descans", "esper", "aguard", "acamp", "pernoit", "rez", "cochil", "repous", "relax", "deit"], ["durmo", "dormir", "dorme", "dormimos", "oro", "orar", "deito", "armo", "fico", "ficar", "ficamos", "sento", "sentar", "sentamos", "sentado"]),
  convencer: V("convencer", null, ["convenc", "persuad", "intimid", "amea", "adul", "bajul", "engan", "blef", "seduz", "chantage", "pression", "lisonje", "ilud", "provoc", "negoci", "argument", "insist", "desenrol", "encar", "tranquiliz", "acalm", "ludibri", "encant", "lison", "xavec", "flert", "tape", "promet", "jur", "coag", "subjug", "aterroriz", "assust", "humilh", "embroma"], ["minto", "mentir", "mente", "convenco", "finjo", "fingir", "finge", "ameaco", "ameacar", "ameaca", "ameacamos"]),
  /* 03/12 (Pacote G do lote da 21.ª): O VERBO DE MENTE. «lembro do anel de ouro que minha mãe usava» não
     tinha verbo nenhum na tabela, caía na estrutura sem verbo, e a coisa conhecida arrastava a leitura para
     a troca («Comprar · Pedir · Furtar»). Lembrar, pensar, imaginar, sonhar: a coisa é o ASSUNTO da oração,
     e não o objeto de um gesto (menção não é presença). A oração de mente situa e não age — a regra é a da
     oração-moldura (abaixo, `ler`): a ação é a oração seguinte que abre por verbo («lembro que devo três
     moedas e pago» paga); sem ela, a frase é do herói consigo, e nada muda de mão. «esquecer» fica fora:
     «esqueço a adaga na mesa» é deixar, um gesto. */
  lembrar: V("agir", null, ["lembr", "record", "rememor", "pens", "imagin", "sonh", "devane", "matut", "reflet", "reflit", "cogit"]),
  falar: V("falar", null, ["fal", "convers", "pergunt", "cont", "cumpriment", "cham", "grit", "explic", "avis", "agradec", "respond", "coment", "sussurr", "saud", "cochich", "question", "indag", "elogi", "brind", "desabaf", "confess", "apresent", "anunci", "cant", "conte", "narr", "relat"], ["digo", "dizer", "diz", "dizemos", "disse", "conto", "contar"]),
});

/* ---------------- utilidades ---------------- */
const str = (x) => (x == null ? "" : String(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const sem = (s) => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const PART = ["de", "do", "da", "dos", "das", "o", "a"];
const TITULOS = ["barao", "baronesa", "irma", "irmao", "frei", "dona", "dom", "velho", "velha", "lorde", "lady", "capitao", "capita", "padre", "abade", "abadessa", "prior", "madame", "mestre", "mestra", "senhor", "senhora", "seu", "sir", "sor", "conde", "condessa", "duque", "duquesa", "rei", "rainha", "principe", "princesa", "tio", "tia", "vovo", "doutor", "doutora", "sargento", "tenente", "cabo"];
const palavrasDoNome = (nome) => sem(nome).replace(/[^a-z0-9-]+/g, " ").trim().split(" ").filter((w) => w && !PART.includes(w));
/* a raiz de um ofício ou nome comum: «capitão»/«capitã» → «capit», «mendigo»/«mendiga» → «mendig» */
const raiz = (w) => sem(w).replace(/(oes|aes|aos|ao|ns|as|os|es|a|o|e|s)$/, "");
/* o singular de um nome comum (com os acentos de quem escreveu) */
const singular = (w) => {
  const s = str(w);
  if (/ões$|ães$/i.test(s)) return s.replace(/ões$|ães$/i, "ão");
  if (/oes$/i.test(s)) return s.replace(/oes$/i, "ao");
  if (/aes$/i.test(s)) return s.replace(/aes$/i, "ao");
  if (/ns$/i.test(s)) return s.replace(/ns$/i, "m");
  if (/(r|z)es$/i.test(s)) return s.slice(0, -2);
  /* a vogal com acento também («maçãs» → «maçã», a sessão 16) */
  if (/[aeiouáéíóúâêôãõ]s$/i.test(s) && s.length > 3) return s.slice(0, -1);
  return s;
};
const dist1 = (a, b) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
};
const FUNCAO = new Set(["quanto", "quando", "porque", "depois", "contra", "dentro", "embora", "sobre", "minhas", "nenhum", "nenhuma", "alguem", "alguma", "algum", "tambem", "aquele", "aquela", "aquilo", "estou", "esta", "estamos"]);
/* duas palavras são a mesma coisa: igual, plural, ou um erro de digitação em palavra longa */
const mesmaPalavra = (t, w) => {
  if (!t || !w) return false;
  if (t === w || t === w + "s" || t + "s" === w || t === w + "es" || w === t + "es") return true;
  if (sem(singular(t)) === sem(singular(w))) return true;
  if (FUNCAO.has(t) || FUNCAO.has(w)) return false;
  return t.length >= 5 && w.length >= 5 && t[0] === w[0] && dist1(t, w);
};

/* ---------------- 1. as palavras da frase ---------------- */
function palavrasDaFrase(frase) {
  const f = str(frase);
  const toks = [];
  const rx = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[,.;:!?"“”«»—–]|(?<=^|\s)-(?=\s)/gu;
  for (const m of f.matchAll(rx)) {
    const o = m[0];
    let s = sem(o);
    if (/^[“”«»]$/.test(o)) s = '"';
    if (o === "–" || o === "-") s = "—";
    if (Object.prototype.hasOwnProperty.call(O_OUVIDO.grafias, s) && !/\s/.test(O_OUVIDO.grafias[s])) s = O_OUVIDO.grafias[s];
    if (Object.prototype.hasOwnProperty.call(O_OUVIDO.grafias, s) && /\s/.test(O_OUVIDO.grafias[s])) {
      for (const p of O_OUVIDO.grafias[s].split(" ")) toks.push({ o: p, s: p, idx: m.index });
      continue;
    }
    toks.push({ o, s, idx: m.index });
  }
  return toks;
}

/* ---------------- 2. a cena, arrumada para ler ---------------- */
function arrumarCena(cena) {
  const c = cena && typeof cena === "object" ? cena : {};
  const h = c.heroi && typeof c.heroi === "object" ? c.heroi : {};
  /* 23/11 (identidade · etapa 2): a cena do jogo traz o `id` de quem está (`pessoas[].id`) e os de
     quem não está (`ids.ausentes`, `ids.mortos`, paralelos aos nomes). Com eles, dois homônimos são
     dois, e o estado (aqui, longe, morto) é o do id. A cena de exame não os traz: nada muda nela. */
  const ids = c.ids && typeof c.ids === "object" ? c.ids : {};
  const pessoas = arr(c.pessoas).filter((p) => p && str(p.nome).trim()).map((p) => ({ nome: str(p.nome), ...(p.id ? { id: str(p.id) } : {}), oficio: str(p.oficio), vende: arr(p.vende).filter((v) => v && str(v.item).trim()).map((v) => ({ item: str(v.item), preco: Number(v.preco) || 0 })) }));
  const companheiro = str(h.companheiro).trim() || null;
  const ausentes = arr(c.ausentes).map(str).filter(Boolean);
  const mortos = arr(c.mortos).map(str).filter(Boolean);
  const idsAusentes = arr(c.ausentes).map((_, i) => str(arr(ids.ausentes)[i])).filter((_, i) => str(arr(c.ausentes)[i]));
  const idsMortos = arr(c.mortos).map((_, i) => str(arr(ids.mortos)[i])).filter((_, i) => str(arr(c.mortos)[i]));
  const carrega = arr(h.carrega).map(str).filter(Boolean);
  const coisas = arr(c.coisas).map(str).filter(Boolean);
  const moeda = Number.isFinite(Number(h.moeda)) ? Math.max(0, Number(h.moeda)) : 0;
  /* o catálogo das coisas: a minha (o herói carrega), a dele (alguém vende), a solta (a cena) */
  const catalogo = [];
  for (const n of carrega) catalogo.push({ nome: n, w: palavrasDoNome2(n), tipo: "minha", dono: null, preco: null });
  for (const p of pessoas) for (const v of p.vende) catalogo.push({ nome: v.item, w: palavrasDoNome2(v.item), tipo: "dele", dono: p.nome, preco: v.preco });
  for (const n of coisas) catalogo.push({ nome: n, w: palavrasDoNome2(n), tipo: "solta", dono: null, preco: null });
  /* 23/11 (a décima sexta sessão): A BANCA VENDE E NÃO É GENTE. «A Âncora do Sul» e o «Balcão»
     entravam como pessoas — nas opções de «a quem», e um «dela» virava a loja. A cena do jogo traz
     as bancas à parte (`cena.bancas`): o estoque entra no catálogo como coisa DELE (o dono é a
     banca), e a banca nunca é marcada como pessoa. A cena de exame não traz bancas: nada muda nela. */
  const bancas = arr(c.bancas).filter((b) => b && str(b.nome).trim()).map((b) => ({ nome: str(b.nome), vende: arr(b.vende).filter((v) => v && str(v.item).trim()).map((v) => ({ item: str(v.item), preco: Number(v.preco) || 0 })) }));
  for (const b of bancas) for (const v of b.vende) catalogo.push({ nome: v.item, w: palavrasDoNome2(v.item), tipo: "dele", dono: b.nome, preco: v.preco, banca: true });
  /* O FOCO (23/11): a quem a frase anterior foi dita, ou quem falou por último — o «ele/ela» de uma
     mesa. A cena do jogo sempre traz o campo (`foco`, nome ou null); a de exame não o traz, e lá o
     pronome segue a regra de antes (o primeiro do gênero). Com o campo e sem foco, dois candidatos
     não se adivinham: pergunta-se. */
  const temFoco = Object.prototype.hasOwnProperty.call(c, "foco");
  const foco = temFoco ? str(c.foco).trim() || null : null;
  const doCompanheiro = arr(h.companheiroCarrega).map(str).filter(Boolean);
  /* 23/11 (etapa 8): quem deve a quem, pelo registro de posse — a cena do jogo o traz (`dividas`:
     [{ nome, id?, deveAoHeroi: [{ tipo, nome }], heroiDeve: [...] }]); a de exame não o traz */
  const dividas = arr(c.dividas).filter((d) => d && str(d.nome).trim());
  /* 01/12 (Lote P): quem está do outro lado de um encontro aberto — presença por id, à parte da gente
     (nunca candidato de troca); cada um com as palavras que o dizem (o nome de combate, o rótulo da mesa) */
  const adversarios = arr(c.adversarios).filter((a) => a && str(a.nome).trim()).map((a) => ({
    nome: str(a.nome).trim(), ...(a.id ? { id: str(a.id) } : {}),
    ditos: [...new Set([a.nome, ...arr(a.ditos)].map((d) => palavrasDoNome(d)).filter((w) => w.length).map((w) => w.join(" ")))].map((d) => d.split(" ")),
  }));
  return { dividas, adversarios, pessoas, companheiro, ausentes, mortos, idsAusentes, idsMortos, carrega, coisas, moeda, catalogo, tipo: str(c.tipo), lugar: str(c.lugar), bancas, temFoco, foco, doCompanheiro };
}
/* os prefixos de raridade (afixos.js), na forma das palavras do nome */
const PREFIXOS_DO_NOME = new Set(Object.keys(PESO_DO_PREFIXO).map((p) => sem(p)));
const palavrasDoNome2 = (n) => sem(n).replace(/[^a-z0-9-]+/g, " ").trim().split(" ").filter(Boolean);

/* ---------------- 3. ligar a frase à cena (as marcas) ---------------- */
const ehNumero = (s) => /^\d+$/.test(s) || Object.prototype.hasOwnProperty.call(O_OUVIDO.numeros, s);
const valorDe = (s) => (/^\d+$/.test(s) ? Number(s) : O_OUVIDO.numeros[s] || 0);

/* 01/12 (Lote P): o adversário dito a partir da palavra i — por uma das palavras que o dizem (o nome de
   combate, o rótulo da mesa: «o que desce ao anoitecer»), com as partículas da frase de permeio, ou pela
   palavra comum que aponta quem está do outro lado («a criatura»). Sem adversário em cena, nada.
   → { j, estado: "aqui", nome, id?, adversario: true } | null */
function adversarioEm(toks, i, cn) {
  if (!arr(cn.adversarios).length) return null;
  let melhor = null;
  for (const a of cn.adversarios) {
    for (const w of a.ditos) {
      if (!w.length || toks[i].s !== w[0]) continue;
      let j = i + 1, k = 1;
      while (k < w.length && j < toks.length) {
        if (toks[j].s === w[k]) { j++; k++; continue; }
        if (PART.includes(toks[j].s)) { j++; continue; }
        break;
      }
      /* o nome inteiro, ou a cabeça dele sozinha («o lobo» é o Lobo Cinzento), se ela não é palavra de função */
      const cabeca = k === 1 && w.length > 1 && w[0].length >= 3 && !O_OUVIDO.interrogativos.includes(w[0]) && !O_OUVIDO.artigos.includes(w[0]) && !O_OUVIDO.enchimento.includes(w[0]);
      if ((k === w.length || cabeca) && (!melhor || j > melhor.j)) melhor = { j, a };
    }
  }
  const a = melhor ? melhor.a : O_OUVIDO.adversario.genericos.includes(toks[i].s) ? cn.adversarios[0] : null;
  if (!a) return null;
  return { j: melhor ? melhor.j : i + 1, estado: "aqui", nome: a.nome, opcoes: [], adversario: true, ...(a.id ? { id: a.id } : {}) };
}

/* a pessoa dita a partir da palavra i: { j (fim exclusivo), estado, nome, opcoes, morto } | null */
function pessoaEm(toks, i, cn) {
  const t = toks[i].s;
  if (t.length < 3 && !Object.prototype.hasOwnProperty.call(O_OUVIDO.pronomes, t)) return null;
  const todos = [
    ...cn.pessoas.map((p) => ({ nome: p.nome, onde: "aqui", id: p.id || "" })),
    ...(cn.companheiro ? [{ nome: cn.companheiro, onde: "aqui", companheiro: true, id: "" }] : []),
    ...cn.ausentes.map((n, k) => ({ nome: n, onde: "longe", id: (cn.idsAusentes || [])[k] || "" })),
    ...cn.mortos.map((n, k) => ({ nome: n, onde: "morto", id: (cn.idsMortos || [])[k] || "" })),
  ];
  /* o nome: a palavra é o primeiro nome (ou o nome depois do título) de alguém */
  let melhor = null;
  for (const x of todos) {
    const W = palavrasDoNome(x.nome);
    if (!W.length) continue;
    const k = W[0] === t ? 0 : (TITULOS.includes(W[0]) && W[1] === t ? 1 : -1);
    if (k < 0) continue;
    let j = i + 1;
    while (j < toks.length && (W.includes(toks[j].s) || (PART.includes(toks[j].s) && j + 1 < toks.length && W.includes(toks[j + 1].s)))) j++;
    if (!melhor || j > melhor.j) melhor = { j, k, W };
  }
  if (melhor) {
    const ditas = toks.slice(i, melhor.j).map((x) => x.s).filter((w) => !PART.includes(w));
    const dito = (melhor.k === 1 ? [melhor.W[0], ...ditas] : ditas).join(" ");
    const r = quemONomeDiz(dito, {
      aqui: todos.filter((x) => x.onde === "aqui").map((x) => (x.id ? { nome: x.nome, id: x.id } : x.nome)),
      longe: todos.filter((x) => x.onde !== "aqui").map((x) => ({ nome: x.nome, morto: x.onde === "morto", ...(x.id ? { id: x.id } : {}) })),
    });
    /* quem está ganha também pelo ofício («o capitão» do navio e não o Capitão Sorrel ausente) */
    if (r.estado === "longe" && i > 0) {
      const of = oficioEm(toks, i, cn);
      if (of) return of;
    }
    const comId = (o, id) => (id && todos.some((x) => x.id) ? { ...o, id } : o);
    if (r.estado === "aqui") return comId({ j: melhor.j, estado: "aqui", nome: r.nome, opcoes: [] }, r.id);
    if (r.estado === "qual") return { j: melhor.j, estado: "qual", nome: null, opcoes: [...r.opcoes], ...(todos.some((x) => x.id) ? { ids: [...(r.ids || [])] } : {}) };
    if (r.estado === "longe" && !r.opcoes.length) return comId({ j: melhor.j, estado: r.morto ? "morto" : "longe", nome: r.nome, opcoes: [] }, r.id);
  }
  const of = oficioEm(toks, i, cn);
  if (of) return of;
  return null;
}
function oficioEm(toks, i, cn) {
  const t = toks[i].s;
  const antes = i > 0 ? toks[i - 1].s : "";
  const sozinho = (i === 0 || /^[,"—]$/.test(antes)) && (i + 1 >= toks.length || /^[,?!.]$/.test(toks[i + 1].s));
  if (!O_OUVIDO.antesDoOficio.includes(antes) && !sozinho) return null;
  const r = raiz(t);
  if (r.length < 3) return null;
  const achados = cn.pessoas.filter((p) => { const w = palavrasDoNome2(p.oficio); return w.length && raiz(w[0]) === r; });
  if (achados.length === 1) return { j: i + 1, estado: "aqui", nome: achados[0].nome, opcoes: [] };
  if (achados.length > 1) return { j: i + 1, estado: "qual", nome: null, opcoes: achados.map((p) => p.nome) };
  return null;
}

/* a coisa dita a partir da palavra i: [{ j, nome, tipo, dono, preco, inteira }] (todas as leituras) */
function coisasEm(toks, i, cn) {
  const out = [];
  for (const e0 of cn.catalogo) {
    if (!e0.w.length) continue;
    /* 03/12 (Pacote I, a 22.ª sessão): o nome que o gerador enfeita com o prefixo de raridade (afixos.js,
       PESO_DO_PREFIXO: «Feroz Machado de Guerra», «Rúnico Arco Longo») também se diz sem ele — quem joga
       pede «o machado de guerra», e a banca respondia «ninguém aqui vende machado». O prefixo é tabela, e
       não lista de palavras daqui: o nome sem ele é o mesmo item, a mesma leitura. */
    const semPrefixo = e0.w.length > 1 && PREFIXOS_DO_NOME.has(e0.w[0]);
    const e = semPrefixo && !mesmaPalavra(toks[i].s, e0.w[0]) ? { ...e0, w: e0.w.slice(1) } : e0;
    /* inteira: todas as palavras do nome, na ordem */
    let ok = true, j = i;
    for (let k = 0; k < e.w.length; k++) {
      if (j >= toks.length || !mesmaPalavra(toks[j].s, e.w[k])) { ok = false; break; }
      j++;
    }
    if (ok) { out.push({ j, nome: e.nome, tipo: e.tipo, dono: e.dono, preco: e.preco, inteira: true, n: e.w.length }); continue; }
    /* pela cabeça: «o anel» é o «anel de cobre» que carrego. 23/11 (a décima sexta sessão, frase 24):
       «ninguém aqui sai ferido» virou «Sais Aromáticos» do estoque de uma banca — a cabeça curta só
       vale igual («sai» não é «sais»), e o verbo da frase nunca é a cabeça de uma coisa */
    const cabecaOk = toks[i].s === e.w[0] || (toks[i].s.length >= 4 && e.w[0].length >= 4 && !verboDe(toks[i].s));
    if (e.w.length > 1 && cabecaOk && mesmaPalavra(toks[i].s, e.w[0]) && toks[i].s.length >= 3) out.push({ j: i + 1, nome: e.nome, tipo: e.tipo, dono: e.dono, preco: e.preco, inteira: false, n: 1 });
  }
  return out;
}

/* ligarACena(frase, cena) → { marcada, marcas: [{ i, j, tipo, ... }], toks }
   A frase com as entidades da cena marcadas; `marcada` é o texto com as
   marcas no lugar dos nomes — é sobre ele que a estrutura decide. */
export function ligarACena(frase, cena) {
  const toks = palavrasDaFrase(frase);
  const cn = arrumarCena(cena);
  const marcas = [];
  let i = 0;
  while (i < toks.length) {
    const t = toks[i].s;
    /* a quantia: algarismo ou por extenso («vinte e cinco») */
    if (ehNumero(t)) {
      let v = valorDe(t), j = i + 1;
      while (j + 1 < toks.length && toks[j].s === "e" && ehNumero(toks[j + 1].s) && valorDe(toks[j + 1].s) < v) { v += valorDe(toks[j + 1].s); j += 2; }
      const seg = j < toks.length ? toks[j].s : "";
      const umSo = (t === "um" || t === "uma");
      /* «um/uma» só conta diante da moeda («uma moeda»), e não diante de coisa («uma cerveja») */
      if (!umSo || O_OUVIDO.moedaDeUm.includes(seg.replace(/s$/, ""))) { marcas.push({ i, j, tipo: "N", valor: v }); i = j; continue; }
    }
    if (O_OUVIDO.moedas.includes(t)) {
      /* «cobre» e «conto» só são dinheiro quando não fazem parte de coisa nem de verbo */
      const cs = coisasEm(toks, i, cn).filter((c) => c.inteira);
      const ehVerbo = (t === "conto" || t === "contos" || t === "cobre" || t === "troco") && (i === 0 || O_OUVIDO.enchimento.includes(toks[i - 1].s) || O_OUVIDO.clitico.includes(toks[i - 1].s) || O_OUVIDO.negacoes.includes(toks[i - 1].s) || /^[,"—]$/.test(toks[i - 1].s));
      if (!cs.length && !ehVerbo) { marcas.push({ i, j: i + 1, tipo: "MOEDA" }); i++; continue; }
    }
    const p = Object.prototype.hasOwnProperty.call(O_OUVIDO.pronomes, t) ? null : (adversarioEm(toks, i, cn) || pessoaEm(toks, i, cn));
    if (p) { marcas.push({ i, j: p.j, tipo: "PESSOA", estado: p.estado, nome: p.nome, opcoes: p.opcoes, ...(p.id ? { id: p.id } : {}), ...(p.ids ? { ids: p.ids } : {}), ...(p.adversario ? { adversario: true } : {}) }); i = p.j; continue; }
    if (Object.prototype.hasOwnProperty.call(O_OUVIDO.pronomes, t)) { marcas.push({ i, j: i + 1, tipo: "PRONOME", genero: O_OUVIDO.pronomes[t] }); i++; continue; }
    const cs = coisasEm(toks, i, cn);
    if (cs.length) {
      const maior = Math.max(...cs.map((c) => (c.inteira ? 100 : 0) + c.n));
      const j = Math.max(...cs.filter((c) => (c.inteira ? 100 : 0) + c.n === maior).map((c) => c.j));
      marcas.push({ i, j, tipo: "COISA", leituras: cs });
      i = j;
      continue;
    }
    i++;
  }
  const rotulo = (m) => (m.tipo === "COISA" ? "<COISA_" + ({ minha: "MINHA", dele: "DELE", solta: "SOLTA" }[escolherLeitura(m, null).tipo]) + ">" : "<" + m.tipo + ">");
  const partes = [];
  for (let k = 0; k < toks.length;) {
    const m = marcas.find((x) => x.i === k);
    if (m) { partes.push(m.tipo === "PRONOME" ? "<PESSOA>" : rotulo(m)); k = m.j; } else { partes.push(toks[k].s); k++; }
  }
  return { marcada: partes.join(" "), marcas, toks, cena: cn };
}

/* qual leitura da coisa vale: quem compra quer a DELE; quem dá, vende, usa, quer a MINHA */
function escolherLeitura(m, prefere) {
  const ls = m.leituras;
  const ordem = prefere === "dele" ? ["dele", "solta", "minha"] : prefere === "minha" ? ["minha", "dele", "solta"] : ["minha", "dele", "solta"];
  const inteiras = ls.filter((l) => l.inteira);
  /* 13/12 (Pacote AM do lote da 21.ª): «dou o anel de prata» com o Anel de cobre e o Anel de prata na mochila lia o
     de cobre — a primeira leitura MINHA, e não a dita inteira. Como na DELE (abaixo), a inteira ganha */
  if (prefere === "minha") { const mi = inteiras.find((l) => l.tipo === "minha") || ls.find((l) => l.tipo === "minha"); if (mi) return mi; }
  /* 23/11 (a décima sexta sessão, frases 43 e 44): «compro uma ração» com rações na mochila e a
     «Ração de viagem» no balcão lia a MINHA (a inteira) — e o balcão «não vendia ração». Quem compra,
     pede ou pergunta o preço quer a coisa de quem vende, inteira ou pela cabeça */
  if (prefere === "dele") { const de = inteiras.find((l) => l.tipo === "dele") || ls.find((l) => l.tipo === "dele"); if (de) return de; }
  const pool = inteiras.length ? inteiras : ls;
  for (const t of ordem) { const l = pool.find((x) => x.tipo === t); if (l) return l; }
  return pool[0];
}

/* ---------------- 4. as orações ---------------- */
function verboDe(s) {
  for (const [lema, v] of Object.entries(VERBOS_DO_OUVIDO)) {
    if (v.formas.includes(s)) return { lema, ...v };
  }
  for (const [lema, v] of Object.entries(VERBOS_DO_OUVIDO)) {
    for (const r0 of v.raizes) {
      if (s.startsWith(r0) && O_OUVIDO.terminacoes.includes(s.slice(r0.length)) && s.length - r0.length <= 4) return { lema, ...v };
    }
  }
  return null;
}
/* 03/12 (Pacote G): a palavra (já sem acento, minúscula) é verbo de mente (VERBOS_DO_OUVIDO.lembrar)? —
   a porta única lê a mesma régua para não dar preço à coisa que só se lembra (uma-porta-so.js#oPrecoDaFrase) */
export function ehDeMente(s) {
  const v = verboDe(str(s));
  return !!(v && v.lema === "lembrar");
}
const ehInfinitivo = (s) => O_OUVIDO.infinitivo.test(s) && !O_OUVIDO.naoInfinitivo.includes(s) && s.length > 3;

function oracoesDe(toks) {
  /* corta em pontuação, e em «e/mas/depois» quando o que vem é verbo */
  const out = [];
  let cur = [];
  let aspas = false;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.s === '"') { aspas = !aspas; cur.push(k); continue; }
    if (!aspas && /^[,.;:!]$/.test(t.s)) { if (cur.length) out.push(cur); cur = []; continue; }
    /* 23/11 (a décima sexta sessão, frase 14): «empresta a vassoura, Mordecai? Eu devolvo já» —
       o «?» no meio fecha a oração (e fica nela); o do fim continua como sempre */
    if (!aspas && t.s === "?" && k + 1 < toks.length) { cur.push(k); out.push(cur); cur = []; continue; }
    if (!aspas && (t.s === "e" || t.s === "mas" || t.s === "depois" || t.s === "entao") && cur.length && k + 1 < toks.length) {
      const prox = toks[k + 1].s;
      const prox2 = k + 2 < toks.length ? toks[k + 2].s : "";
      if (verboDe(prox) || O_OUVIDO.negacoes.includes(prox) || (O_OUVIDO.clitico.includes(prox) && verboDe(prox2))) { out.push(cur); cur = []; continue; }
    }
    cur.push(k);
  }
  if (cur.length) out.push(cur);
  return out;
}

/* asAcoesDaFrase(frase) → [trecho]
   23/11 (as frases novas da bancada, N08): «dou uma moeda pra Prudence e compro uma ração do Cornelius»
   são DUAS ações, e um mestre real trata as duas. O corte é o mesmo das orações (o «e», o «depois», o
   «então» seguidos de verbo, com o «eu» ou o clítico no meio), e devolve os trechos da frase como o
   jogador os escreveu. Uma ação só: um trecho. */
export function asAcoesDaFrase(frase) {
  try {
    const f = str(frase);
    const toks = palavrasDaFrase(f);
    const out = [];
    let ini = 0;
    for (let k = 1; k + 1 < toks.length; k++) {
      if (!["e", "depois", "entao"].includes(toks[k].s) || (toks[k].s === "e" && toks[k].o.toLowerCase() !== "e")) continue;
      let j = k + 1;
      while (j < toks.length && ["eu", "tambem", "depois", "entao", "ai", "logo"].includes(toks[j].s)) j++;
      if (j + 1 < toks.length && O_OUVIDO.clitico.includes(toks[j].s)) j++;
      if (j >= toks.length || !(verboDe(toks[j].s) || O_OUVIDO.modais.includes(toks[j].s))) continue;
      out.push(f.slice(ini, toks[k].idx).replace(/[\s,;]+$/, "").trim());
      ini = toks[k + 1].idx;
    }
    out.push(f.slice(ini).trim());
    return out.filter(Boolean);
  } catch { return [str(frase)]; }
}

/* ---------------- 5. a leitura ---------------- */
const VAZIA = Object.freeze({ familia: "agir", subtipo: null, quem: null, coisa: null, quantia: null, confianca: 0, marcada: "", fala: false, pergunta: false, negada: false, condicional: false });

/* oOuvido(frase, cena) → a leitura:
   { familia, subtipo, quem, coisa, quantia, confianca, marcada,
     quemEstado ("aqui"|"qual"|"longe"|"morto"|null), opcoesDeQuem, quemDito,
     coisaTipo ("minha"|"dele"|"solta"|"moeda"|"livre"|null), dono, preco,
     direcao ("recebe" | null), regateio, fala, pergunta, negada, condicional,
     propostaDeEmTroca ({ nome, dono, preco } | null) }
   opcoes.pedeTroca (25/11, a IA leitora · a-leitora.js): a frase já foi julgada «pede troca» por quem
   desempata, e o ouvido a RELÊ como troca pelo caminho que tem — a fala entre aspas e a pergunta não o
   desviam, o verbo de troca da frase (onde estiver) é a ação, e a forma da troca diz o tipo. Sem tipo
   que a forma diga, a leitura sai troca sem subtipo, e a regra do improviso pergunta ao jogador. Sem a
   opção, nada muda (a leitura é a de sempre, byte a byte). */
export function oOuvido(frase, cena, opcoes) {
  try {
    if (!str(frase).trim()) return VAZIA;
    const L = ligarACena(frase, cena);
    return ler(L, str(frase), !!(opcoes && typeof opcoes === "object" && opcoes.pedeTroca));
  } catch {
    return VAZIA;
  }
}

function ler(L, frase, pedeTroca, forcada) {
  const { toks, marcas, cena: cn } = L;
  const C = O_OUVIDO.confianca;
  const marcaEm = (k) => marcas.find((m) => m.i <= k && k < m.j) || null;
  const comecoSem = toks.filter((x) => !/^["—]$/.test(x.s)).slice(0, 4).map((x) => x.s).join(" ");
  /* a releitura da oração-moldura (`forcada`, abaixo) sem «?» na frase não é pergunta: o começo era a moldura */
  const pergunta = /\?\s*$/.test(frase) || (O_OUVIDO.comecoDePergunta.test(comecoSem) && !/^como (o|a|os|as|um|uma|meu|minha)\b/.test(comecoSem) && !(forcada && !/\?/.test(frase)));
  const aoMestre = toks.length > 1 && O_OUVIDO.oMestre.includes(toks[0].s) && /^[,:!?]$/.test(toks[1].s) || /\b(pergunto|digo|falo) (ao|pro|para o) (mestre|narrador)\b/.test(toks.map((x) => x.s).join(" "));
  const fala = toks.length > 0 && (toks[0].s === '"' || toks[0].s === "—");
  const ors = oracoesDe(toks);

  /* o vocativo: a oração que é só uma pessoa («Marta», «capitão») */
  const soPessoa = (o) => {
    const ks = o.filter((k) => !/^["—?!]$/.test(toks[k].s));
    if (!ks.length) return null;
    const m = marcaEm(ks[0]);
    if (m && m.tipo === "PESSOA" && ks.every((k) => k >= m.i && k < m.j)) return m;
    return null;
  };
  let vocativo = null;
  const resto = [];
  for (const o of ors) { const v = soPessoa(o); if (v) { if (!vocativo) vocativo = v; } else resto.push(o); }
  const saudacao = (o) => { const s = o.map((k) => toks[k].s).filter((w) => !/^["—]$/.test(w)).join(" "); return O_OUVIDO.saudacoes.some((x) => s === x || s.startsWith(x + " ")) || O_OUVIDO.marcaDeDiscurso.includes(s); };

  /* 27/11 (a décima oitava sessão): `posseDita` — a frase nomeia moeda ou coisa da cena (de alguém, do
     herói, do chão), onde quer que esteja. É o traço que a IA leitora lê para saber se uma leitura fraca
     é DÚVIDA (a-leitora.js, A_LEITORA.duvida): o ouvido não achou o gesto, mas a frase fala de posse */
  const base = { marcada: L.marcada, fala, pergunta, negada: false, condicional: false, direcao: null, regateio: false, propostaDeEmTroca: null, posseDita: marcas.some((m) => m.tipo === "MOEDA" || m.tipo === "COISA") };
  const todasPessoas = marcas.filter((m) => m.tipo === "PESSOA");
  /* 23/11 (identidade · etapa 2): o `quemId` vai com o `quem` quando a cena traz ids — é por ele que
     a porta única confere presença, ausência e morte dali em diante */
  const quemDe = (m) => (m ? { quem: m.estado === "qual" ? null : m.nome, quemEstado: m.estado, opcoesDeQuem: m.opcoes || [], quemDito: true, ...(m.id && m.estado !== "qual" ? { quemId: m.id } : {}), ...(m.ids ? { opcoesIdsDeQuem: m.ids } : {}) } : { quem: null, quemEstado: null, opcoesDeQuem: [], quemDito: false });
  const primeiraPessoa = (ks) => { for (const k of ks) { const m = marcaEm(k); if (m && m.tipo === "PESSOA" && m.i === k) return m; } return null; };

  /* o pronome: o único candidato, o mesmo gênero, ou quem vende a coisa dita */
  const resolverPronome = (ks, coisaLeitura, rigido, subtipoDaTroca) => {
    const pr = ks.map(marcaEm).find((m) => m && m.tipo === "PRONOME");
    if (!pr) return null;
    const antes = marcas.find((m) => m.tipo === "PESSOA" && m.estado === "aqui" && m.i < pr.i);
    if (antes) return antes;
    if (coisaLeitura && coisaLeitura.tipo === "dele" && coisaLeitura.dono) return { tipo: "PESSOA", estado: "aqui", nome: coisaLeitura.dono, opcoes: [] };
    /* 23/11 (a décima sexta sessão, frase 58): «peço a poção de volta pra ela» — quem tem a coisa
       é quem o pronome retoma (a poção está na bolsa do companheiro) */
    if (coisaLeitura && cn.companheiro && cn.doCompanheiro.some((n) => mesmaPalavra(sem(n).split(" ")[0], sem(coisaLeitura.nome).split(" ")[0]))) return { tipo: "PESSOA", estado: "aqui", nome: cn.companheiro, opcoes: [] };
    /* o foco: a quem a frase anterior foi dita, ou quem falou por último (só a cena do jogo o traz) */
    if (cn.temFoco) {
      const presentes = [...cn.pessoas.map((p) => p.nome), ...(cn.companheiro ? [cn.companheiro] : [])];
      if (cn.foco && presentes.some((n) => sem(n) === sem(cn.foco))) return { tipo: "PESSOA", estado: "aqui", nome: presentes.find((n) => sem(n) === sem(cn.foco)), opcoes: [] };
      /* a banca de quem a frase anterior comprou («compro duas tochas do balcão… vendo o símbolo pra ela») */
      /* a bancada da troca (Q10): «dou a ela a corda» não entrega à loja — a banca só é o «ela» de quem negocia com ela */
      if (cn.foco && ["vender", "comprar", "escambo", "pagar"].includes(subtipoDaTroca) && cn.bancas.some((b) => sem(b.nome) === sem(cn.foco))) return { tipo: "PESSOA", estado: "aqui", nome: cn.bancas.find((b) => sem(b.nome) === sem(cn.foco)).nome, opcoes: [] };
      /* o único do gênero dito não é adivinhar */
      const fem0 = (n) => /a$/.test(palavrasDoNome(n).filter((w) => !TITULOS.includes(w))[0] || "");
      const doGenero0 = cn.pessoas.filter((p) => (pr.genero === "f" ? fem0(p.nome) : pr.genero === "m" ? !fem0(p.nome) : false));
      if (doGenero0.length === 1) return { tipo: "PESSOA", estado: "aqui", nome: doGenero0[0].nome, opcoes: [], ...(doGenero0[0].id ? { id: doGenero0[0].id } : {}) };
      /* sem foco e com mais de um candidato, ninguém se adivinha (a frase 19 deu o símbolo ao Mordecai) */
      if (cn.pessoas.length === 1) return { tipo: "PESSOA", estado: "aqui", nome: cn.pessoas[0].nome, opcoes: [], ...(cn.pessoas[0].id ? { id: cn.pessoas[0].id } : {}) };
      return null;
    }
    const gente = cn.pessoas;
    if (gente.length === 1) return { tipo: "PESSOA", estado: "aqui", nome: gente[0].nome, opcoes: [], ...(gente[0].id ? { id: gente[0].id } : {}) };
    const fem = (n) => /a$/.test(palavrasDoNome(n).filter((w) => !TITULOS.includes(w))[0] || "");
    const doGenero = gente.filter((p) => (pr.genero === "f" ? fem(p.nome) : pr.genero === "m" ? !fem(p.nome) : true));
    /* quem tira (pegar, furtar) só retoma o único candidato: «pego o que ele deixou» com dois em cena → pergunta.
       Nas outras trocas o pronome retoma como numa mesa: o primeiro do gênero dito.
       (Em 22/11 o rígido valeu para toda troca por uma corrida, e o selado o desmentiu em agregado:
       o veredito da armadilha «pronome» caiu de 71% para 43%. Voltou a ser só de quem tira.) */
    if (rigido) return null;
    if (doGenero.length >= 1) return { tipo: "PESSOA", estado: "aqui", nome: doGenero[0].nome, opcoes: [], ...(doGenero[0].id ? { id: doGenero[0].id } : {}) };
    return null;
  };

  /* a coisa da oração: a primeira coisa/moeda depois de `de`; senão o nome comum depois do artigo */
  const coisaDe = (ks, desde, prefere, livre = true) => {
    for (const k of ks) {
      if (k < desde) continue;
      const m = marcaEm(k);
      if (!m || m.i !== k) {
        /* o nome comum logo depois do artigo, se vem antes de qualquer coisa marcada */
        if (livre && O_OUVIDO.artigos.includes(toks[k].s) && k + 1 < toks.length && ks.includes(k + 1) && !marcaEm(k + 1)) {
          const w = toks[k + 1].s;
          if (O_OUVIDO.recipientes.includes(w) && k + 3 < toks.length && O_OUVIDO.tira.includes(toks[k + 2].s)) {
            const r = marcaEm(k + 3);
            if (r && r.tipo === "COISA") return { ...escolherLeitura(r, prefere), k: k + 3, parte: O_OUVIDO.parteDe.includes(w) };
          }
          /* «um pedaço dessa corda»: o demonstrativo já traz o «de», e a coisa é a seguinte */
          if ((O_OUVIDO.recipientes.includes(w) || O_OUVIDO.parteDe.includes(w)) && k + 3 < toks.length && O_OUVIDO.deDemonstrativo.includes(toks[k + 2].s)) {
            const r = marcaEm(k + 3);
            if (r && r.tipo === "COISA") return { ...escolherLeitura(r, prefere), k: k + 3, parte: O_OUVIDO.parteDe.includes(w) };
            const w3 = toks[k + 3].s;
            if (!r && w3.length >= 3 && !O_OUVIDO.naoECoisa.includes(w3) && !ehInfinitivo(w3)) return { nome: singular(toks[k + 3].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k: k + 3, parte: O_OUVIDO.parteDe.includes(w) };
          }
          if (w.length >= 3 && !O_OUVIDO.naoECoisa.includes(w) && !O_OUVIDO.naoECoisa.includes(sem(singular(w))) && !ehInfinitivo(w) && !ehNumero(w) && !O_OUVIDO.artigos.includes(w) && !["que", "qual", "quem"].includes(w)) {
            return { nome: singular(toks[k + 1].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k: k + 1 };
          }
        }
        continue;
      }
      if (m.tipo === "COISA") {
        const l = escolherLeitura(m, prefere);
        /* «o livro» não é o «livro emprestado» que carrego, para quem pega: é um livro */
        if (!l.inteira && prefere && l.tipo !== prefere && l.tipo === "minha") return { nome: singular(toks[k].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k };
        return { ...l, k };
      }
      if (m.tipo === "MOEDA") return { nome: "moeda", tipo: "moeda", dono: null, preco: null, k };
      if (m.tipo === "N") {
        const prox = m.j < toks.length ? marcaEm(m.j) : null;
        if (prox && prox.tipo === "COISA") { const l = escolherLeitura(prox, prefere); return { ...l, k: m.j }; }
        if (prox && prox.tipo === "MOEDA") return { nome: "moeda", tipo: "moeda", dono: null, preco: null, k: m.j };
        /* 23/11 (a décima sexta sessão, frase 55): «dou três poções de mana» — a coisa contada que
           o sistema não conhece é a coisa dita (e a regra responde «você não tem»), não uma pergunta */
        if (!prox && livre && ks.includes(m.j) && m.j < toks.length) {
          const w = toks[m.j].s;
          /* a bancada da troca (B44): «dou três flechas» — depois do número vem um nome, ainda que tenha cara de verbo («flech-») */
          if (w.length >= 3 && !O_OUVIDO.naoECoisa.includes(w) && !O_OUVIDO.naoECoisa.includes(sem(singular(w))) && !ehInfinitivo(w) && (!verboDe(w) || /s$/.test(w)) && !O_OUVIDO.artigos.includes(w) && !O_OUVIDO.entrega.includes(w) && !O_OUVIDO.tira.includes(w) && !O_OUVIDO.emTroca.includes(w) && !O_OUVIDO.antesDoOficio.includes(w) && !O_OUVIDO.recipientes.includes(w)) return { nome: singular(toks[m.j].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k: m.j };
        }
      }
    }
    return null;
  };
  /* qualquer coisa marcada da oração (para quem só olha, anda, fala) */
  const coisaMarcada = (ks, prefere) => {
    for (const k of ks) { const m = marcaEm(k); if (m && m.i === k && m.tipo === "COISA") return { ...escolherLeitura(m, prefere), k }; }
    for (const k of ks) { const m = marcaEm(k); if (m && m.i === k && m.tipo === "MOEDA") return { nome: "moeda", tipo: "moeda", k }; }
    return null;
  };
  const quantiaDeQue = () => {
    const n = marcas.find((x) => x.tipo === "N");
    if (!n) return null;
    const prox = marcaEm(n.j);
    if (prox && prox.i === n.j && prox.tipo === "COISA") return "coisa";
    if (prox && prox.i === n.j && prox.tipo === "MOEDA") return "moeda";
    const seg = n.j < toks.length ? toks[n.j].s : "";
    if (O_OUVIDO.recipientes.includes(seg)) return "coisa";
    return "solta";
  };
  const quantiaDe = (ks) => { for (const k of ks) { const m = marcaEm(k); if (m && m.i === k && m.tipo === "N") return m.valor; } return null; };

  const sai = (o) => {
    const coisa = o.coisa ? (o.coisa.tipo === "livre" ? o.coisa.nome : o.coisa.nome) : null;
    const ehComp = !!(cn.companheiro && o.quem && o.quem === cn.companheiro);
    return Object.freeze({
      ...base, ...o,
      quem: ehComp ? null : o.quem || null,
      companheiro: ehComp ? cn.companheiro : null,
      coisa,
      coisaTipo: o.coisa ? o.coisa.tipo : null,
      dono: o.coisa ? o.coisa.dono || null : null,
      preco: o.coisa ? o.coisa.preco || null : null,
      subtipo: o.familia === "trocar" ? o.subtipo || null : null,
      quantia: o.quantia == null ? null : o.quantia,
      opcoesDeQuem: Object.freeze([...(o.opcoesDeQuem || [])]),
    });
  };

  /* o Mestre chamado: «mestre, tem alguém vigiando?» */
  if (aoMestre) {
    const ks = toks.map((_, k) => k);
    return sai({ familia: "perguntar_ao_mestre", quem: null, quemEstado: null, opcoesDeQuem: [], quemDito: false, coisa: coisaMarcada(ks, null), quantia: null, confianca: C.falaOuPergunta });
  }
  /* a fala entre aspas ou travessão: falar, com quem o vocativo diz (relida como troca, segue adiante) */
  if (fala && !pedeTroca) {
    const ks = toks.map((_, k) => k);
    const m = vocativo || primeiraPessoa(ks);
    return sai({ familia: "falar", ...quemDe(m), coisa: coisaMarcada(ks, null), quantia: quantiaDe(ks), confianca: C.falaOuPergunta });
  }

  /* a oração principal: a primeira que não é negada (se houver outra), nem saudação */
  let principal = null, negada = false, condicional = false;
  const comeca = (o) => { let k = 0; while (k < o.length && O_OUVIDO.enchimento.includes(toks[o[k]].s)) k++; return k; };
  const afirmadas = resto.filter((o) => { const k = comeca(o); return k < o.length && !O_OUVIDO.negacoes.includes(toks[o[k]].s); });
  if (resto.length && resto.every((o) => saudacao(o) || o.every((k) => toks[k].s === "?"))) {
    const ks = toks.map((_, k) => k);
    return sai({ familia: "falar", ...quemDe(vocativo || primeiraPessoa(ks)), coisa: null, quantia: null, confianca: C.falaOuPergunta });
  }
  /* 03/12 (Pacote I, a 22.ª sessão, T13): a oração de predicado (O_OUVIDO.copulas + infinitivo) não é candidata a ação */
  const ehPredicado = (o) => {
    const ks0 = o.filter((k) => !/^["—]$/.test(toks[k].s));
    if (ks0.length < 2) return false;
    const c = str(toks[ks0[0]].o).toLowerCase();
    if (O_OUVIDO.copulas.includes(c)) return ehInfinitivo(toks[ks0[1]].s);
    if (c !== "e" || !(ks0[0] === 0 || /^[.!?]$/.test(toks[ks0[0] - 1].s)) || !ehInfinitivo(toks[ks0[1]].s)) return false;
    const iOu = ks0.findIndex((k, i) => i > 1 && toks[k].s === "ou");
    return iOu > 1 && iOu + 1 < ks0.length && ehInfinitivo(toks[ks0[iOu + 1]].s);
  };
  /* 18/12 (Pacote AU3; 22/12, Pacote AV: subiu para cá, porque o inciso abaixo o lê antes da escolha da principal): o pedido ao ouvinte (O_OUVIDO.pedidoAoOuvinte) → { k (o índice do verbo em `o`), clitico,
     inicio (onde a leitura recomeça: depois do sujeito do ouvinte), licenca } ou null. Só com alguém a quem se fala (o vocativo, ou o sujeito do ouvinte dito) */
  const oPedidoAoOuvinte = (o) => {
    try {
      const P = O_OUVIDO.pedidoAoOuvinte;
      const w = (j) => (j < o.length ? toks[o[j]].s : "");
      const livre = (j) => j < o.length && !marcaEm(o[j]);
      let k = comeca(o), sujeito = false;
      if (P.sujeito.includes(w(k))) { k++; sujeito = true; }
      else if (["o", "a"].includes(w(k)) && P.senhor.includes(w(k + 1))) { k += 2; sujeito = true; }
      if (!vocativo && !sujeito) return null;
      const inicio = k;
      const modal = O_OUVIDO.modalDoOutro.includes(w(k)) && livre(k);
      if (modal) k++;
      /* o verbo de troca, ou a forma do «dar» que a tabela não guarda («me dá», «me dê»), o pedido ao balcão, ou o
         verbo que só diz o sentido da coisa (O_OUVIDO.sentidoSemGesto: «me passa», «me joga») */
      const deTroca = (j) => { const vv = verboDe(w(j)); return livre(j) && ((vv && vv.fam === "trocar") || ["da", "de", "dar"].includes(w(j)) || O_OUVIDO.pedidoAoBalcao.includes(w(j)) || O_OUVIDO.sentidoSemGesto.some((x) => x.formas.includes(w(j)))); };
      const recebe = (j) => {
        const v0 = verboDe(w(j));
        const g = v0 ? O_OUVIDO.gestoDoLema[v0.lema] : null;
        if (g && g.sentido === "recebe" && livre(j)) return true;
        const doisJ = w(j) + " " + w(j + 1);
        return O_OUVIDO.sentidoSemGesto.some((x) => x.sentido === "recebe" && (x.formas.includes(w(j)) || x.formas.includes(doisJ)));
      };
      if (w(k) === "me") {
        const kv = k + 1;
        if (P.licenca.includes(w(kv)) && livre(kv)) {
          let ki = kv + 1;
          if (w(ki) === "eu") ki++;
          return recebe(ki) ? { k: ki, inicio, licenca: true } : null;
        }
        return deTroca(kv) ? { k: kv, inicio, licenca: false, modal } : null;
      }
      if (modal) return null;
      const resto = o.slice(k + 1).map((j) => toks[j].s).join(" ");
      return deTroca(k) && O_OUVIDO.aMim.test(resto) ? { k, inicio, licenca: false } : null;
    } catch { return null; }
  };
  /* 22/12 (Pacote AV, P1-20): O INCISO ENTRE O NOME E O PEDIDO (O_OUVIDO.inciso). Logo depois do vocativo, os trechos
     entre vírgulas que não são oração com sujeito e verbo seus caem quando o que vem depois é o pedido ao ouvinte: o pedido
     passa a ser a primeira candidata, como seria sem o rodeio. Qualquer outro caso fica como estava. */
  const ehInciso = (o) => {
    const I = O_OUVIDO.inciso;
    const ws = o.map((k) => toks[k].s).filter((w) => !/^["—?!]$/.test(w));
    if (!ws.length) return false;
    const pos = o[0] - 1, dep = o[o.length - 1] + 1;
    if (!(pos >= 0 && toks[pos].s === ",") || !(dep < toks.length && toks[dep].s === ",")) return false;
    if (O_OUVIDO.condicionais.includes(ws[0])) return true;
    if (ws.some((w) => I.sujeito.includes(w))) return false;
    return o.every((k) => { const w = toks[k].s; return marcaEm(k) || !verboDe(w) || I.gerundio.test(w) || ehInfinitivo(w); });
  };
  const semOInciso = (lista) => {
    if (!vocativo) return lista;
    const iVoc = ors.findIndex((o) => o.includes(vocativo.i));
    let j = 0;
    while (j < lista.length && ors.indexOf(lista[j]) === iVoc + 1 + j && (saudacao(lista[j]) || ehInciso(lista[j]))) j++;
    return j > 0 && j < lista.length && ors.indexOf(lista[j]) === iVoc + 1 + j && oPedidoAoOuvinte(lista[j]) ? lista.slice(j) : lista;
  };
  const semSaudacao = semOInciso(resto).filter((o) => !saudacao(o) && !ehPredicado(o));
  const cand = semSaudacao.length ? semSaudacao : resto;
  const primeiraOr = cand[0] || [];
  const k0 = comeca(primeiraOr);
  if (primeiraOr.length && O_OUVIDO.condicionais.includes(toks[primeiraOr[k0]].s)) condicional = true;
  if (primeiraOr.length && O_OUVIDO.negacoes.includes(toks[primeiraOr[k0]].s)) {
    const outra = afirmadas.find((o) => o !== primeiraOr && !saudacao(o) && o.some((k) => verboDe(toks[k].s) && !marcaEm(k)));
    if (outra) principal = outra; else { principal = primeiraOr; negada = true; }
  } else principal = primeiraOr;
  /* 23/11 (a décima sexta sessão, frase 24): «esse livro não é seu. Entregue ele a mim» — a oração
     sem verbo nenhum comenta, não age; a ação é a primeira seguinte que abre com verbo de troca */
  if (principal && principal.length && !negada && !condicional && !principal.some((k) => verboDe(toks[k].s) && !marcaEm(k))) {
    const abreComTroca = (o) => { let k = comeca(o); if (k < o.length && O_OUVIDO.clitico.includes(toks[o[k]].s)) k++; const vv = k < o.length ? verboDe(toks[o[k]].s) : null; return !!(vv && vv.fam === "trocar" && !marcaEm(o[k])); };
    const outra = cand.find((o) => o !== principal && abreComTroca(o));
    if (outra) principal = outra;
  }
  /* a oração que é só o verbo («Lavinia, toma, fica com doze moedas») não é a ação quando a seguinte traz a
     coisa: a ação continua nela */
  if (principal && principal.length === 1 && !negada && !condicional) {
    const i0 = cand.indexOf(principal);
    const prox = i0 >= 0 ? cand[i0 + 1] : null;
    if (prox && prox.some((k) => { const x = marcaEm(k); return x && x.i === k && ["COISA", "MOEDA", "N"].includes(x.tipo); })) principal = prox;
  }
  /* relida como troca: a oração que traz o verbo de troca é a ação («Cornelius, topa trocar…», «vê se me paga…») */
  const temVerboDeTroca = (o) => arr(o).some((k) => { const vv = verboDe(toks[k].s); return !!(vv && vv.fam === "trocar" && !marcaEm(k)); });
  if (pedeTroca && !negada && !condicional && !temVerboDeTroca(principal)) { const outra = cand.find(temVerboDeTroca); if (outra) principal = outra; }
  /* a oração-moldura (abaixo): a releitura com a oração da ação já escolhida */
  if (forcada) principal = forcada;
  if (!principal || !principal.length) principal = toks.map((_, k) => k);
  const todos = toks.map((_, k) => k);
  const ks = principal;
  const txt = ks.map((k) => toks[k].s).join(" ");
  const txtTudo = toks.map((t) => t.s).join(" ");
  const quemDaOracao = () => vocativo || primeiraPessoa(ks) || primeiraPessoa(todos);
  const temSegunda = O_OUVIDO.segundaPessoa.some((w) => new RegExp("\\b" + w + "\\b").test(txtTudo)) || !!vocativo;

  /* a negada: «não aceito dinheiro sujo, Rato» — fala, não troca */
  if (negada) {
    const m = quemDaOracao();
    const vk = ks.find((k) => verboDe(toks[k].s));
    return sai({ familia: "falar", negada: true, ...quemDe(m), coisa: coisaDe(ks, vk == null ? 0 : vk + 1, null) || null, quantia: quantiaDe(ks), confianca: C.contexto });
  }

  /* a condicional: «se eu pagar, você me anuncia?» */
  if (condicional) {
    const m = quemDaOracao();
    /* 23/11 (as frases novas da bancada): «se você ficar calada, te dou vinte moedas» — a moeda dita em troca do
       favor de quem está é suborno (o dado), e não conversa */
    {
      const kSe = primeiraOr[k0];
      const sujeito = toks[kSe + 1] ? toks[kSe + 1].s : "";
      const moedaDita = marcas.some((x) => x.tipo === "N" && marcaEm(x.j) && marcaEm(x.j).tipo === "MOEDA");
      if (moedaDita && m && m.estado === "aqui" && !O_OUVIDO.favorCondicionado.naoSujeito.includes(sujeito) && O_OUVIDO.favorCondicionado.daMoeda.test(txtTudo)) {
        return sai({ familia: "trocar", subtipo: "subornar", condicional: true, ...quemDe(m), coisa: { nome: "moeda", tipo: "moeda" }, quantia: quantiaDe(todos), confianca: C.contexto });
      }
    }
    const conseq = O_OUVIDO.consequenciaAoMestre.some((x) => txtTudo.includes(x));
    const preco = /\b(quanto|preco|desconto)\b/.test(txtTudo);
    const segunda = temSegunda && /\b(voce|senhor|senhora|vc|me|faz|leva|conta|deixa|anuncia)\b/.test(txtTudo);
    let familia = "falar";
    if (conseq && !vocativo) familia = "perguntar_ao_mestre";
    else if (preco) familia = "falar";
    /* o pedido a quem se fala, com a segunda pessoa dita, é convencer. (Em 22/11 o vocativo sozinho
       bastou por uma corrida, e o selado o desmentiu em agregado: a condicional caiu de 65% para 53%.) */
    else if (segunda && (vocativo || /\b(voce|senhor|senhora)\b/.test(txtTudo))) familia = "convencer";
    const vk = ks.findIndex((k) => verboDe(toks[k].s) && !O_OUVIDO.condicionais.includes(toks[k].s));
    const vkk = vk >= 0 ? ks[vk] : 0;
    let coisa = coisaDe(todos, vkk + 1, "dele") || null;
    if (!coisa && /\b(pagar|pago|pagasse|der|dou|desse|tivesse)\b/.test(txtTudo)) coisa = { nome: "moeda", tipo: "moeda" };
    return sai({ familia, condicional: true, ...quemDe(m), coisa, quantia: quantiaDe(todos), confianca: C.contexto });
  }

  /* a bancada da troca (B08): «quanto custa uma corda? Se for menos de cinquenta, eu compro» — a compra
     condicionada ao preço perguntado ainda é a pergunta do preço (o Mestre diz quanto; nada muda de mão) */
  if (pergunta && O_OUVIDO.precoPergunta.some((w) => new RegExp("\\b" + w + "\\b").test(txtTudo)) && cand.some((o) => o.length && O_OUVIDO.condicionais.includes(toks[o[comeca(o)]] ? toks[o[comeca(o)]].s : ""))) {
    const mP = vocativo || primeiraPessoa(todos);
    return sai({ familia: "falar", ...quemDe(mP), coisa: coisaDe(todos, 0, "dele"), quantia: quantiaDe(todos), confianca: C.falaOuPergunta });
  }
  /* A ORAÇÃO-MOLDURA (27/11, a décima oitava sessão: T20, T31, T39, T51). A oração que não abre por
     verbo — a de tempo («quando», «enquanto», «antes de»), a do modal com «que», a que termina em
     dois-pontos — situa a ação e não é ela: «Antes de subir o monte, compro duas tochas», «Agora tenho
     como pagar: compro a corda», «Aproveito que todos olham e furto a bolsa», «Enquanto ele fala, furto
     a bolsa dele». A leitura caía em `agir` sem verbo (0,35), e nada respondia; e a que abre por
     «quando», sem «?», lia-se pergunta. A ação é a primeira oração seguinte que ABRE por verbo (depois
     do enchimento, do clítico e do modal), seja qual for a família: a regra é da estrutura, e não de
     palavra nenhuma. Só quando a principal não abre por verbo e, se nomeia posse (moeda, coisa,
     quantia), tem verbo dentro (é oração, e não a ação dita sem verbo: «duas tochas, por favor» segue
     pela estrutura de sempre). A negada, a condicional e a relida ficam. */
  const abrePorVerbo = (o) => {
    let k = comeca(o);
    if (k < o.length && O_OUVIDO.clitico.includes(toks[o[k]].s)) k++;
    if (k < o.length && O_OUVIDO.modais.includes(toks[o[k]].s) && k + 1 < o.length) { let j = k + 1; if (O_OUVIDO.clitico.includes(toks[o[j]].s) && j + 1 < o.length) j++; const vi = verboDe(toks[o[j]].s); if (vi && !marcaEm(o[j]) && (ehInfinitivo(toks[o[j]].s) || vi.formas.includes(toks[o[j]].s))) return true; }
    return k < o.length && !!verboDe(toks[o[k]].s) && !marcaEm(o[k]);
  };
  const temPosseNa = (o) => o.some((k) => { const m = marcaEm(k); return m && ["MOEDA", "COISA", "N"].includes(m.tipo); });
  const temVerboNa = (o) => o.some((k) => verboDe(toks[k].s) && !marcaEm(k));
  const aAcaoDepoisDaMoldura = () => {
    if (negada || condicional || pedeTroca || forcada || !ks.length || abrePorVerbo(ks)) return null;
    if (temPosseNa(ks) && !temVerboNa(ks)) return null;
    const i0 = cand.indexOf(ks);
    return i0 >= 0 ? cand.slice(i0 + 1).find(abrePorVerbo) || null : null;
  };
  /* a pergunta: de preço (falar), a alguém (falar), ao mundo (Mestre) */
  const principalAcao = !ks.some((k) => toks[k].s === "?") && (() => { const k1 = ks[comeca(ks)]; const vv = k1 != null ? verboDe(toks[k1].s) : null; return !!(vv && !marcaEm(k1)); })();
  /* a moldura que abre por palavra de pergunta, sem «?» na frase, não é pergunta («Quando ele dormir, furto…») */
  const molduraSemInterrogacao = pergunta && !/\?/.test(frase) && !!aAcaoDepoisDaMoldura();
  if (pergunta && !principalAcao && !pedeTroca && !molduraSemInterrogacao) {
    const ehPreco = O_OUVIDO.precoPergunta.some((w) => new RegExp("\\b" + w + "\\b").test(txtTudo)) && !/\bquanto (falta|tempo|demora|dura|anda)\b/.test(txtTudo) && !(!vocativo && /\b(eu tenho|tenho|me resta|resta|sobrou|sobra|tenho de|de vida)\b/.test(txtTudo));
    const pedido = /\b(me (vende|empresta|da|de|passa|arruma|ve)|pode me|poderia me|vende pra mim)\b/.test(txtTudo) || !!oPedidoAoOuvinte(ks);
    const m = vocativo || primeiraPessoa(todos);
    if (!pedido) {
      const pede = ks.find((k) => { const v = verboDe(toks[k].s); return v && v.fam === "trocar" && k === ks[comeca(ks)] && /o$/.test(toks[k].s); });
      if (ehPreco) {
        let coisa = coisaDe(todos, 0, "dele");
        if (!coisa && m && m.estado === "aqui") { const p = cn.pessoas.find((x) => (m.id && x.id ? x.id === m.id : x.nome === m.nome)); if (p && p.vende.length === 1) coisa = { nome: p.vende[0].item, tipo: "dele", dono: p.nome, preco: p.vende[0].preco }; }
        return sai({ familia: "falar", ...quemDe(m), coisa, quantia: quantiaDe(todos), confianca: C.falaOuPergunta });
      }
      if (pede == null) {
        const deMim = O_OUVIDO.perguntaDeMim.test(txtTudo) && !/\b(voce|vc|senhor|senhora)\b/.test(txtTudo);
        const aoMundo = !vocativo && (deMim || (!temSegunda && !(m && m.estado === "aqui" && m.i > 0 && O_OUVIDO.entrega.includes(toks[m.i - 1].s))));
        const m2 = aoMundo ? (m && toks[m.i] && m.nome && palavrasDoNome(m.nome)[0] === toks[m.i].s ? m : null) : m;
        return sai({ familia: aoMundo ? "perguntar_ao_mestre" : "falar", ...quemDe(m2), coisa: coisaMarcada(todos, null), quantia: null, confianca: C.falaOuPergunta });
      }
    }
  }

  /* o verbo da oração principal */
  let i = comeca(ks);
  let clitico = null;
  if (i < ks.length && O_OUVIDO.clitico.includes(toks[ks[i]].s) && i + 1 < ks.length) { clitico = toks[ks[i]].s; i++; }
  let vk = i < ks.length ? ks[i] : null;
  let v = vk != null ? verboDe(toks[vk].s) : null;
  let modal = null;
  /* 18/12 (Pacote AU3): o pedido ao ouvinte — a licença («me deixa ficar com essa carta?») é o herói a receber, com o
     consentimento de quem tem: pedido, com a coisa que vem depois; o resto, o verbo depois do sujeito e do modal */
  const pao = !negada && !condicional && !forcada ? oPedidoAoOuvinte(ks) : null;
  if (pao && (pao.licenca || pao.modal)) {
    /* o modal do ouvinte («pode me dar», «poderia me vender»): quem age é o ouvinte, e o herói recebe — o tipo é o
       do gesto do infinitivo (O_OUVIDO.gestoDoLema): o que se vende ao herói é compra, o que se empresta é o
       empréstimo a quem recebe, e o resto é pedido (compra, se a coisa é de quem vende) */
    const coisaL = coisaDe(ks.slice(pao.k + 1), 0, "dele");
    const vI = verboDe(toks[ks[pao.k]].s);
    const gI = vI ? O_OUVIDO.gestoDoLema[vI.lema] : null;
    const subL = pao.licenca ? "pedir" : gI && gI.prazo ? "emprestar" : gI && gI.classe === "trocar" && gI.sentido === "da" ? "comprar" : coisaL && coisaL.tipo === "dele" && !coisaL.parte ? "comprar" : "pedir";
    if (coisaL && coisaL.tipo !== "moeda") return sai({ familia: "trocar", subtipo: subL, ...(subL === "emprestar" ? { direcao: "recebe" } : {}), ...quemDe(vocativo || primeiraPessoa(ks)), coisa: coisaL, quantia: quantiaDe(ks), confianca: C.contexto });
  } else if (pao && pao.inicio !== i) {
    /* a leitura recomeça depois do sujeito do ouvinte: o modal dele e o clítico, como sempre */
    i = pao.inicio; clitico = null;
    if (i < ks.length && O_OUVIDO.clitico.includes(toks[ks[i]].s) && i + 1 < ks.length) { clitico = toks[ks[i]].s; i++; }
    vk = ks[i]; v = verboDe(toks[vk].s);
  }
  /* o modal: «tento persuadir», «quero levar», «vou subornar» — o verbo é o infinitivo */
  if (vk != null && O_OUVIDO.modais.includes(toks[vk].s) && i + 1 < ks.length) {
    let j = i + 1;
    if (O_OUVIDO.clitico.includes(toks[ks[j]].s) && j + 1 < ks.length) { clitico = toks[ks[j]].s; j++; }
    const inf = toks[ks[j]].s;
    const vi = verboDe(inf);
    if (vi && (ehInfinitivo(inf) || vi.formas.includes(inf))) { modal = toks[vk].s; vk = ks[j]; v = vi; i = j; }
  }
  /* sem verbo no começo: procura o primeiro verbo da oração (a frase começa por um nome, «Rhogar, …») */
  if (!v && i < ks.length && marcaEm(ks[i]) && marcaEm(ks[i]).tipo === "PESSOA") {
    for (let j = i; j < ks.length; j++) { const vv = verboDe(toks[ks[j]].s); if (vv && !marcaEm(ks[j])) { vk = ks[j]; v = vv; i = j; break; } }
  }
  if (!v) { const outra = aAcaoDepoisDaMoldura(); if (outra) return ler(L, frase, pedeTroca, outra); }
  /* 03/12 (Pacote G): a oração de mente (VERBOS_DO_OUVIDO.lembrar) é moldura — a ação é a seguinte que abre
     por verbo; sem ela, o herói pensa, e a coisa dita é assunto: nenhuma coisa, nenhuma troca */
  if (v && v.lema === "lembrar" && !negada && !condicional && !pedeTroca) {
    const i0 = cand.indexOf(ks);
    const outra = i0 >= 0 ? cand.slice(i0 + 1).find(abrePorVerbo) : null;
    if (outra) return ler(L, frase, pedeTroca, outra);
    return sai({ familia: "agir", mente: true, ...quemDe(null), coisa: null, quantia: null, confianca: C.verbo });
  }
  /* relida como troca: o verbo de troca da oração é a ação, ainda que outro venha antes («topa trocar») */
  if (pedeTroca && !(v && v.fam === "trocar")) {
    for (let j = 0; j < ks.length; j++) {
      const vv = verboDe(toks[ks[j]].s);
      if (!vv || vv.fam !== "trocar" || marcaEm(ks[j])) continue;
      if (j > 0 && O_OUVIDO.clitico.includes(toks[ks[j - 1]].s)) clitico = toks[ks[j - 1]].s;
      vk = ks[j]; v = vv; i = j; modal = null;
      break;
    }
  }
  const depois = vk == null ? ks : ks.filter((k) => k > vk);
  const dps = depois.map((k) => toks[k].s);
  const txtDps = dps.join(" ");
  const pessoaDepois = primeiraPessoa(depois);
  const temMoeda = depois.some((k) => { const m = marcaEm(k); return m && (m.tipo === "MOEDA" || m.tipo === "N"); });
  const temN = quantiaDe(ks);
  /* a bancada da troca (B91): «para ela me deixar passar» — o propósito pode ter dois pronomes antes do verbo */
  const propositoRx = /\b(pra|para|pro)\s+(?:(?:<p>|ele|ela|eles|elas|o|a|me|eu|nos|lhe)\s+){0,2}([a-z]+(?:ar|er|ir))\b/;
  const txtDpsP = depois.map((k) => { const m = marcaEm(k); return m && m.tipo === "PESSOA" ? (m.i === k ? "<p>" : "") : toks[k].s; }).filter(Boolean).join(" ");
  const proposito = (() => { const m = txtDpsP.match(propositoRx); return !!(m && ehInfinitivo(m[2]) && !["ver", "comer", "beber", "dormir"].includes(m[2])); })();
  const destino = () => {
    /* a pessoa depois de uma preposição de entrega */
    for (const k of depois) {
      const m = marcaEm(k);
      if (m && m.i === k && (m.tipo === "PESSOA" || m.tipo === "PRONOME")) {
        const antes = toks[k - 1] ? toks[k - 1].s : "";
        if (O_OUVIDO.entrega.includes(antes) || antes === "com" || antes === "no" || antes === "na") return m;
      }
    }
    return null;
  };
  const origem = () => {
    for (const k of depois) {
      const m = marcaEm(k);
      if (m && m.i === k && (m.tipo === "PESSOA" || m.tipo === "PRONOME")) {
        const antes = toks[k - 1] ? toks[k - 1].s : "";
        if (O_OUVIDO.tira.includes(antes)) return m;
      }
    }
    return null;
  };

  /* a família pelo verbo, e o contexto que muda o verbo */
  let familia = v ? v.fam : null, subtipo = v ? v.sub : null;
  let confianca = v ? C.verbo : C.semVerbo;
  let direcao = null, regateio = false;
  const lema = v ? v.lema : null;
  const vs = vk != null ? toks[vk].s : "";
  const ctx = (f, s) => { familia = f; subtipo = s || null; confianca = C.contexto; };
  const objDepois = coisaDe(depois, 0, null);
  const objEhMoeda = objDepois && objDepois.tipo === "moeda";
  const objEhMinha = objDepois && (objDepois.tipo === "minha" || objDepois.tipo === "moeda");

  /* 03/12 (Pacote I, a 22.ª sessão, T6): o objeto direto é uma via (O_OUVIDO.vias) e não coisa da cena? */
  const aViaDepois = () => {
    let j = 0;
    while (j < depois.length && O_OUVIDO.artigos.includes(toks[depois[j]].s)) j++;
    const k = depois[j];
    return k != null && O_OUVIDO.vias.includes(toks[k].s) && !marcaEm(k);
  };
  /* 03/12 (Pacote P, a 24.ª sessão, U2): A PESSOA POR OBJETO. O objeto direto do verbo de mão (logo depois
     dele e do artigo) é gente — o nome comum de `gente`, ou alguém da cena pelo nome — e nenhuma coisa vem
     depois dela: o gesto é sobre a pessoa («pego a menina pela mão»), não uma troca. Com uma coisa depois
     («dou à menina o pão»), a pessoa é a quem se dá, e a troca fica. */
  const aPessoaPorObjeto = () => {
    const g = v && O_OUVIDO.gestoDoLema[lema];
    if (!g || g.favor || !O_OUVIDO.maoQueMudaDeDono.includes(g.classe)) return false;
    let j = 0;
    while (j < depois.length && O_OUVIDO.artigos.includes(toks[depois[j]].s)) j++;
    const k = depois[j];
    if (k == null) return false;
    const m = marcaEm(k);
    const pessoa = m ? (m.i === k && m.tipo === "PESSOA" && !m.adversario) : O_OUVIDO.gente.includes(toks[k].s);
    if (!pessoa) return false;
    const fim = m ? m.j : k + 1;
    const resto = depois.filter((x) => x >= fim);
    /* a coisa depois: a da cena (marcada), ou o nome comum com artigo que não é verbo nem «não é coisa» */
    return !resto.some((x, i) => {
      const mm = marcaEm(x);
      if (mm) return ["COISA", "MOEDA", "N"].includes(mm.tipo);
      const w = toks[x].s, antes = i > 0 ? toks[resto[i - 1]].s : "";
      return O_OUVIDO.artigos.includes(antes) && w.length >= 3 && !O_OUVIDO.naoECoisa.includes(w) && !verboDe(w) && !ehInfinitivo(w);
    });
  };
  if (v) {
    /* os verbos de muitos sentidos */
    if ((lema === "pegar" || O_OUVIDO.maoQueAnda.includes(vs)) && clitico !== "me" && aViaDepois()) ctx("mover");
    else if (clitico !== "me" && aPessoaPorObjeto()) ctx("agir");
    else if (["passar", "passo"].includes(vs) || (lema === "agir" && /^pass/.test(vs))) {
      if (/^a mao\b/.test(txtDps) || /^(a )?mao (no|na|em)\b/.test(txtDps)) ctx("trocar", "furtar");
      else if (/^(a noite|o dia|o tempo|a tarde|a manha|horas)\b/.test(txtDps)) ctx("esperar");
      else if (/^(pela|pelo|por|perto|entre|ao lado|atras)\b/.test(txtDps)) ctx("mover");
      else if (objDepois && (destino() || pessoaDepois)) {
        if (/\bquanto\b/.test(txtTudo)) ctx("trocar", "vender");
        else if (objEhMoeda && proposito) ctx("trocar", "subornar");
        else ctx("trocar", "dar");
      } else ctx("agir");
    } else if (["jogo", "jogar", "lanco", "lancar", "atiro", "atirar", "arremesso", "arremessar"].includes(vs)) {
      const dst = destino();
      if (objEhMoeda) ctx("trocar", "dar");
      else if (/^(em|no|na|contra|nele|nela)\b/.test(txtDps) && pessoaDepois) ctx("lutar");
      else if (pessoaDepois && /\b(em|no|na|contra)\s+<p>/.test(txtDpsP)) ctx("lutar");
      /* 01/12 (Lote P): com adversário em cena, o que se atira «nele/nela» vai contra ele (o pronome é dele) */
      else if (arr(cn.adversarios).length && /\b(nele|nela)\b/.test(txtDps)) ctx("lutar");
      else if (objDepois && objDepois.tipo === "minha" && dst) ctx("trocar", "dar");
      else if (objDepois && objDepois.tipo === "minha") ctx("usar");
      else ctx("agir");
    } else if (["deixo", "deixar"].includes(vs)) {
      if (objEhMinha && (/\b(no|na|em|pra|pro|para|com|ao|a)\b/.test(txtDps))) ctx("trocar", "dar");
      else if (/^(pra la|quieto|estar)\b/.test(txtDps)) ctx("esperar");
      else ctx("agir");
    } else if (["boto", "botar", "ponho", "poe", "coloco", "colocar"].includes(vs)) {
      if (objEhMoeda && proposito) ctx("trocar", "subornar");
      else if (objEhMoeda) ctx("trocar", "dar");
      else if (objDepois && objDepois.tipo === "minha") ctx("usar");
      else ctx("agir");
    } else if (["levo", "levar"].includes(vs)) {
      const od = coisaDe(depois, 0, "dele");
      if (od && od.tipo === "dele") ctx("trocar", "comprar");
      else if (od && od.tipo === "minha" && destino()) ctx("trocar", "dar");
      else if (/escondid|sem (ele|ela|ninguem|que)/.test(txtTudo)) ctx("trocar", "furtar");
      else if (od && od.tipo === "solta") ctx("trocar", "pegar");
      else ctx("agir");
    } else if (["tiro", "tirar"].includes(vs)) {
      if (/\b(do|da) (bolso|bolsa|cinto|algibeira)\b/.test(txtDps) && (origem() || pessoaDepois || /\bdele|dela\b/.test(txtDps))) ctx("trocar", "furtar");
      else if (objDepois && objDepois.tipo === "minha") ctx("usar");
      else if (objDepois && (origem() || objDepois.tipo === "dele")) ctx("trocar", "furtar");
      else if (objDepois && objDepois.tipo === "solta") ctx("trocar", "pegar");
      else ctx("agir");
    } else if (["tomo", "tomar"].includes(vs)) {
      if (origem() || /\b(da mao|das maos)\b/.test(txtDps)) ctx("trocar", "furtar");
      else if (objDepois && objDepois.tipo === "minha") ctx("usar");
      else if (objDepois && objDepois.tipo === "dele") ctx("trocar", "comprar");
      else if (/^(um|uma|o|a)\s+(gole|banho|ar|folego|cuidado|coragem)/.test(txtDps)) ctx("agir");
      else ctx("usar");
    } else if (lema === "falar" && /^cont/.test(vs)) {
      if (/^(minhas|meus|as|os) (moedas|racoes|coisas|flechas|pratas)/.test(txtDps) || /^(quanto|quantas|quantos)/.test(txtDps) || (dps[0] && (dps[0] === "minhas" || dps[0] === "meus"))) ctx("perguntar_ao_mestre");
    } else if (["dou", "dar", "damos", "dei", "dando"].includes(vs) && clitico !== "me") {
      if (/^(um|uma) (papo|ideia|toque|lero|cantada|xaveco|sermao)\b/.test(txtDps)) ctx("convencer");
      else if (/^(um|uma) (jeito|pulo|salto|empurrao|chute na porta)\b/.test(txtDps)) ctx("agir");
      else if (/^(uma|um) /.test(txtDps) && O_OUVIDO.olharDeGiria.includes(dps[1])) ctx("olhar");
      else if (/^(um|uma) (soco|chute|tapa|murro|golpe|cabecada|joelhada|cotovelada|facada|espadada|rasteira|bofetada|porrada|tiro|flechada)\b/.test(txtDps)) ctx("lutar");
      /* 02/12 (a 21.ª sessão, a porta do lugar): «dou/damos meia-volta» é movimento em toda pessoa do verbo
         (o jeito «dou meia volta» só pegava a primeira do singular, e o hífen nunca) */
      else if (/^((uma|um) (volta|corrida|passeio|caminhada)|meia-volta|meia volta)\b/.test(txtDps)) ctx("mover");
      else if (/^(um|uma) (tempo|cochilo|descanso)\b/.test(txtDps)) ctx("esperar");
      else if (objEhMoeda && /\b(por|pelo|pela|pelos|pelas)\b/.test(txtDps) && coisaDepoisDe(depois, toks, marcaEm, O_OUVIDO.emTroca)) ctx("trocar", "comprar");
      else if (objEhMoeda && proposito) ctx("trocar", "subornar");
      else ctx("trocar", "dar");
    } else if (["ofereco", "oferecer", "oferece", "ofereci", "oferecemos"].includes(vs)) {
      if (objEhMoeda && proposito) ctx("trocar", "subornar");
      else if (objEhMoeda && coisaDepoisDe(depois, toks, marcaEm, O_OUVIDO.emTroca)) ctx("trocar", "comprar");
      else if (objDepois && objDepois.tipo === "minha" && (/\bquanto\b/.test(txtTudo) || (temN && /\b(por|pelo|pela)\b/.test(txtDps)))) ctx("trocar", "vender");
      else ctx("trocar", "dar");
    } else if (["pago", "pagar", "pagamos", "paguei"].includes(vs) && coisaDepoisDe(depois, toks, marcaEm, O_OUVIDO.emTroca)) {
      /* «pago trinta pela espada», «pago o Rato pela informação»: compra */
      ctx("trocar", "comprar");
    } else if (O_OUVIDO.pedidoAoBalcao.includes(vs) && coisaDe(depois, 0, "dele") && coisaDe(depois, 0, "dele").tipo === "dele") {
      /* «manda um ensopado aí, Marta»: o pedido ao balcão */
      ctx("trocar", "comprar");
    } else if (["bato", "bater", "puxo", "puxar", "levo", "levar", "troco", "trocar"].includes(vs) && /^(um )?(papo|ideia|conversa|lero)\b/.test(txtDps)) {
      ctx("falar");
    } else if (/^acert/.test(vs) || /^fech/.test(vs)) {
      /* «acerto a conta», «fecho a conta»: pagar; «acerto o Kragg»: lutar */
      if (/^(a|as|minha|minhas) (conta|contas|divida|dividas)\b/.test(txtDps) || /^o que (eu )?devo\b/.test(txtDps)) ctx("trocar", "pagar");
      else if (/^acert/.test(vs) && pessoaDepois) ctx("lutar");
      else ctx("agir");
    } else if (lema === "pegar" && clitico === "me") {
      /* «me agarro no mastro»: o corpo, não a coisa */
      ctx("agir");
    } else if (lema === "pegar" && coisaDe(depois, 0, "dele") && coisaDe(depois, 0, "dele").tipo === "dele" && /\bcom\s+(?:(?:o|a)\s+)?<p>/.test(txtDpsP)) {
      /* «pego um quarto com o Hugo»: com quem vende, é compra */
      ctx("trocar", "comprar");
    } else if (["subo", "subir"].includes(vs) && /^(no|na|em|nos|nas)\b/.test(txtDps) && objDepois && objDepois.tipo === "solta") {
      ctx("agir");
    } else if (lema === "comprar") {
      if (/^(o|a|seu|sua) (silencio|lealdade|favor|ajuda|vista grossa|boca|bico)\b/.test(txtDps)) ctx("trocar", "subornar");
    } else if (lema === "subornar" && vs === "molho") {
      if (!/\bmao\b/.test(txtDps)) ctx("agir");
    } else if (["chego", "chegar"].includes(vs) && /^chegando\b/.test(txtDps)) ctx("lutar");
    else if (["parto", "partir"].includes(vs) && /^(pra|para) cima\b/.test(txtDps)) ctx("lutar");
    else if (["vou", "vamos", "ir"].includes(vs) && /^(pra|para) cima\b/.test(txtDps)) ctx("lutar");
    else if (["avanco", "avancar", "avancamos", "invisto", "investir"].includes(vs) && /^(contra|sobre|pra cima)\b/.test(txtDps)) ctx("lutar");
    else if (lema === "usar" && /^pendur/.test(vs) && clitico === "me") ctx("agir");
    /* 23/11 (a décima sexta sessão, frase 23): «guardo o livro na bolsa» — guardar o que está solto
       na cena, ou o que não é meu dentro da bolsa, é pegar (a regra e a ficha dizem se há o que pegar) */
    else if (lema === "usar" && /^guard/.test(vs) && objDepois && objDepois.tipo === "solta") ctx("trocar", "pegar");
    else if (lema === "usar" && /^guard/.test(vs) && objDepois && objDepois.tipo === "livre" && O_OUVIDO.naBolsa.test(txtDps)) ctx("trocar", "pegar");
    else if (lema === "usar" && /^guard/.test(vs) && objDepois && objDepois.tipo !== "minha" && objDepois.tipo !== "moeda") ctx("agir");
    else if (lema === "usar" && !["como", "comer", "comemos"].includes(vs) && objDepois && objDepois.tipo === "solta") ctx("agir");
    else if (lema === "usar" && ["como", "comer"].includes(vs) && !objDepois) { familia = null; subtipo = null; }
    else if (lema === "trocar" && !/\b(por|pelo|pela|pelos|pelas)\b/.test(txtDps)) { if (/^de\b/.test(txtDps)) ctx("agir"); }
    else if (lema === "emprestar" && (clitico === "me" || /\b(me empresta|me empreste|emprestado)\b/.test(txtTudo))) { direcao = "recebe"; }
    else if (lema === "pedir" && /^(ao|a|pro|pra|para)\s+<p>\s+([a-z]+)\b/.test(txtDpsP) && ehInfinitivo(txtDpsP.match(/^(?:ao|a|pro|pra|para)\s+<p>\s+([a-z]+)\b/)[1])) ctx("convencer");
    else if (lema === "pedir" && (/^(pra|para|que)\s/.test(txtDps) || /^(ao|a|pro|pra|para)\s+<p>\s+(que|pra|para)\b/.test(txtDpsP))) {
      if (!objDepois || (objDepois.k > (depois.find((k) => /^(que|pra|para)$/.test(toks[k].s) && k > depois[0]) || 1e9))) ctx("convencer");
    } else if (lema === "pedir" && /^implor/.test(vs) && !objDepois) ctx("convencer");
    else if (lema === "cobrar" && /^exij/.test(vs) && !/\b(deve|devendo|dinheiro|moeda|pagamento|divida)\b/.test(txtTudo)) ctx("convencer");
    else if (lema === "convencer" && /^desenrol/.test(vs)) {
      if (/\b(desconto|preco|abatimento)\b/.test(txtDps) || (objDepois && objDepois.tipo === "dele")) { ctx("trocar", "comprar"); regateio = true; }
    } else if (lema === "pegar" && /^peg/.test(vs) && origem() && /\b(da mao|das maos|a forca)\b/.test(txtDps)) ctx("trocar", "furtar");
    else if (lema === "olhar" && ["vejo", "ver", "ve"].includes(vs) && clitico === "me" && objDepois) ctx("trocar", "comprar");
    else if (lema === "esperar" && ["fico", "ficar", "ficamos"].includes(vs) && /^(de olho|de vigia|de guarda|de tocaia|de butuca|atento|observando|espiando|escutando|vigiando)\b/.test(txtDps)) ctx("olhar");
    else if (lema === "esperar" && ["fico", "ficar", "ficamos"].includes(vs) && /^(escondid|atras|agachad|abaixad)/.test(txtDps)) ctx("agir");
    else if (lema === "esperar" && vs === "armo" && !/\b(acampamento|barraca|tenda|bivaque)\b/.test(txtDps)) ctx("agir");
    else if (lema === "agir" && /^bat/.test(vs) && /\b(carteira|bolsa)\b/.test(txtDps)) ctx("trocar", "furtar");
    else if (lema === "agir" && /^bat/.test(vs) && pessoaDepois && !/\b(porta|na porta)\b/.test(txtDps)) ctx("lutar");
    else if (lema === "agir" && /^cort/.test(vs) && pessoaDepois) ctx("lutar");
    else if (lema === "lutar" && !pessoaDepois && objDepois && objDepois.tipo === "solta") ctx("agir");
    else if (lema === "lutar" && /^chut/.test(vs) && !pessoaDepois && /\b(porta|portao|caixote|barril|grade)\b/.test(txtDps)) ctx("agir");
    /* 02/12 (a 21.ª sessão, a porta do lugar): montar o acampamento é o mesmo que fazê-lo — ficar, não agir */
    else if (lema === "agir" && (["faco", "fazer", "faz"].includes(vs) || /^mont/.test(vs)) && /\b(acampamento|fogueira)\b/.test(txtDps)) ctx(/acampamento/.test(txtDps) ? "esperar" : "agir");
    /* 02/12 (a porta do lugar): «faço o caminho de volta», «fazemos o trajeto» — fazer o caminho é andar */
    else if (lema === "agir" && ["faco", "fazer", "faz", "fazemos"].includes(vs) && /^(o|um|todo o|esse|este|aquele) (caminho|trajeto|percurso|trecho)\b/.test(txtDps)) ctx("mover");

    /* o pedido a quem está: «me dá», «me vende», «me passa», «me empresta» */
    if (clitico === "me" && lema === "vender") ctx("trocar", "comprar");
    if (clitico === "me" && (["passa", "passe"].includes(vs))) { const od = coisaDe(depois, 0, "dele"); ctx("trocar", od && od.tipo === "dele" ? "comprar" : "pedir"); }
    if (lema === "agir" && /^(esgueir|escond)/.test(vs)) { familia = "agir"; }
    /* 03/12 (Pacote M): o imperativo dito a quem o vocativo chama não é o gesto do herói — é fala */
    { const IA = O_OUVIDO.imperativoAoOutro; if (vocativo && IA.familias.includes(familia) && IA.forma.test(vs) && !IA.doHeroi.test(vs)) ctx("falar"); }
  } else if (vk != null && ["quero", "queremos"].includes(toks[vk].s)) {
    const od = coisaDe(depois, 0, "dele");
    if (/\b(meu dinheiro|o que (me )?deve|meu pagamento|minhas moedas de volta)\b/.test(txtDps)) ctx("trocar", "cobrar");
    else if (od && od.tipo === "dele") ctx("trocar", "comprar");
    else if (od) ctx("trocar", "pedir");
    else ctx("falar");
  }
  /* «me dá/me dê» */
  if (vk != null && clitico === "me" && ["da", "de", "dou"].includes(toks[vk].s)) {
    const od = coisaDe(depois, 0, "dele");
    ctx("trocar", od && od.tipo === "dele" && !od.parte ? "comprar" : "pedir");
  }
  if (!v && vk != null && clitico === "me" && ["da", "de", "ve"].includes(toks[vk].s)) {
    const od = coisaDe(depois, 0, "dele");
    ctx("trocar", od && od.tipo === "dele" && !od.parte ? "comprar" : "pedir");
  }
  /* 23/11 (a décima sexta sessão, frase 48): «Charity, me serve uma sopa» — o pedido ao balcão sem
     verbo da tabela, dito a alguém: compra do que se vende, pedido do resto */
  if (!v && vk != null && O_OUVIDO.pedidoAoBalcao.includes(toks[vk].s) && (clitico === "me" || vocativo)) {
    const od = coisaDe(depois, 0, "dele");
    ctx("trocar", od && od.tipo === "dele" ? "comprar" : "pedir");
  }
  /* O PEDIDO DIRIGIDO (23/11, frases 14, 18, 24): o verbo de troca fora da primeira pessoa, dito a
     alguém, é o outro agindo. Até a etapa 8 um mapa dizia o tipo pelo lema («empresta» → emprestar na
     direção de quem recebe, «devolve» → pedir); hoje quem age entra na forma da troca (o gesto do outro),
     e aqui fica só a marca de que o pedido foi dirigido (a porta a lê) */
  {
    const dirigido = !!vocativo || clitico === "me" || O_OUVIDO.aMim.test(txtTudo);
    if (v && O_OUVIDO.gestoDoLema[lema] && familia === "trocar" && !modal && vk != null && dirigido && !O_OUVIDO.primeiraPessoa.test(vs) && !ehInfinitivo(vs) && !destino()) base.pedidoDirigido = true;
  }
  /* TOMAR (23/11, frase 22): «arranco o livro da mão dele» — tirar da mão de alguém é força contra
     quem segura: vai ao dado, como o furto */
  if (v && familia !== "lutar" && ["agir", "pegar", "usar"].includes(lema) && O_OUVIDO.daMao.test(txtDps) && (origem() || /\b(dele|dela)\b/.test(txtDps) || pessoaDepois)) { ctx("trocar", "furtar"); base.tomar = true; }
  /* «fico com o troco»: receber de volta a moeda (sem troco devido, a regra da mesa diz que não há) */
  if (O_OUVIDO.troco.test(txtTudo)) { ctx("trocar", "cobrar"); base.troco = true; }

  if (familia === "agir") {
    const kc = depois.find((k) => toks[k].s === "com");
    const inst = kc != null ? coisaDe(depois, kc + 1, "minha", false) : null;
    if (inst && inst.tipo === "minha") { ctx("usar"); base.instrumento = inst; }
  }
  /* o jeito de dizer (gíria, locução) vale mais que o verbo solto */
  {
    const k1 = comeca(ks);
    const ini = ks.slice(k1).map((k) => toks[k].s).join(" ");
    /* a mesma oração com a pessoa como <p> (e sem o artigo diante dela) */
    const iniP = (() => { const out = []; for (let j = k1; j < ks.length; j++) { const k = ks[j]; const m = marcaEm(k); if (m && m.tipo === "PESSOA") { if (m.i === k) { if (["o", "a"].includes(out[out.length - 1])) out.pop(); out.push("<p>"); } continue; } out.push(toks[k].s); } return out.join(" "); })();
    const casa = (p, x) => x === sem(p) || x.startsWith(sem(p) + " ");
    const jd = O_OUVIDO.jeitosDeDizer.find(([p]) => casa(p, ini) || casa(p, iniP));
    /* a locução de troca («bato a carteira», «racho a conta») diz a família e o GESTO (o lema que ela vale);
       o tipo é da forma */
    if (jd) { ctx(jd[1], null); base.jeito = true; base.jeitoSub = jd[2] || null; }
  }
  if (!base.jeito) {
    const objPrim = coisaDe(depois, 0, "minha", false);
    const pessoaAlvo = (() => { for (const k of depois) { const m = marcaEm(k); if (m && m.i === k && m.tipo === "PESSOA" && m.estado !== "morto") { const a = toks[k - 1] ? toks[k - 1].s : ""; const a2 = toks[k - 2] ? toks[k - 2].s : ""; if (["em", "no", "na", "contra", "nele", "nela"].includes(a) || (["o", "a"].includes(a) && ["em", "contra"].includes(a2))) return m; } } return null; })();
    /* a arma que vai na pessoa: «enfio a faca no guarda» é luta */
    if ((familia === "agir" || familia === "usar" || !v) && objPrim && objPrim.tipo === "minha" && pessoaAlvo) ctx("lutar");
    /* a coisa que carrego, sem ninguém do outro lado: é uso («lustro a espada», «escondo a gazua na bota») */
    else if (familia === "agir" && objPrim && objPrim.tipo === "minha" && !pessoaDepois && objPrim.k === depois.find((k) => marcaEm(k) && marcaEm(k).i === k)) ctx("usar");
    /* agarrar alguém vivo é luta, não pegar */
    else if (familia === "trocar" && ["pegar", "furtar"].includes(subtipo) && pessoaDepois && pessoaDepois.estado === "aqui" && depois[0] != null && (marcaEm(depois[0]) === pessoaDepois || (O_OUVIDO.artigos.includes(toks[depois[0]].s) && marcaEm(depois[1]) === pessoaDepois)) && !coisaDe(depois, 0, "dele")) ctx("lutar");
    /* enrolar alguém é convencer; enrolar a coisa é usar */
    if (lema === "usar" && /^enrol/.test(vs) && pessoaDepois) ctx("convencer");
    if (/^apert/.test(vs) && pessoaDepois) ctx("convencer");
    if (lema === "convencer" && /^enrol/.test(vs) && objPrim && objPrim.tipo === "minha") ctx("usar");
  }
  /* furto declarado pela maneira: «sem ele ver», «escondido» */
  if (familia === "trocar" && subtipo === "pegar" && /\b(sem (ele|ela|ninguem|que (ele|ela|ninguem)) (ver|perceber|notar)|escondid\w*|as escondidas|de fininho|na surdina)\b/.test(txtTudo)) ctx("trocar", "furtar");
  /* o regateio: «desconto», «por menos», «nem um a menos», preço dito na venda */
  if (familia === "trocar" && /\b(desconto|abatimento|mais barato|por menos|nem um a menos|nem uma a menos|pechinch\w*|regate\w*|chorar o preco)\b/.test(txtTudo)) regateio = true;
  /* 23/11 (a décima sexta sessão, frase 48): «fico devendo até amanhã» — o fiado vai ao dado */
  if (familia === "trocar" && ["comprar", "pagar", "pedir"].includes(subtipo) && O_OUVIDO.fiado.test(txtTudo)) base.fiado = true;

  /* AS REGRAS DE ESTRUTURA (23/11, as 50 frases novas da bancada). Uma frase só não as decide: cada
     uma lê uma FORMA (quem, o quê, a quantia, a preposição), e a tabela diz as palavras. */
  const pessoaAquiDe = () => { const p = vocativo || primeiraPessoa(todos); return p && p.estado === "aqui" ? p : null; };
  /* a quantia de moeda dita («doze moedas») a partir da palavra `desde` e antes de `ate` */
  const moedaDitaEm = (desde, ate = 1e9) => { for (const x of marcas) { if (x.tipo !== "N" || x.i < desde || x.i >= ate) continue; const p = marcaEm(x.j); if (p && p.i === x.j && p.tipo === "MOEDA") return x.valor; } return null; };
  /* b) a moeda dita por um favor condicionado de quem está: «Lavinia, vinte moedas se você ficar calada» */
  if (familia !== "trocar" || !subtipo) {
    const kSe = todos.find((k) => k > 0 && O_OUVIDO.condicionais.includes(toks[k].s));
    const pAqui = kSe != null ? pessoaAquiDe() : null;
    const suj = kSe != null && toks[kSe + 1] ? toks[kSe + 1].s : "";
    if (pAqui && moedaDitaEm(0, kSe) && !O_OUVIDO.favorCondicionado.naoSujeito.includes(suj)) { ctx("trocar", "subornar"); base.oferta = { nome: "moeda", tipo: "moeda", dono: null, preco: null }; }
  }
  /* A FORMA DA TROCA (etapa 8): os traços da frase, sem decidir o tipo — o gesto (a classe do verbo e
     quem age), a coisa e quem a tem, o que volta em troca, a preposição, a dívida, o prazo, a força.
     A tabela de a-forma-da-troca.js diz o tipo; onde a forma manda (O_OUVIDO.aFormaManda), é ele que
     vai na leitura, e sempre vai à parte (`forma`) para a régua em sombra. */
  const osTracosDaForma = () => {
    const G = O_OUVIDO.gestoDoLema;
    const lemaJ = base.jeitoSub ? O_OUVIDO.gestoDoJeito[base.jeitoSub] : null;
    let g = (lemaJ && G[lemaJ]) || (vk != null && O_OUVIDO.gestoDaForma[vs] && G[O_OUVIDO.gestoDaForma[vs]]) || (lema && G[lema]) || null;
    if (!g && !v && vk != null && clitico === "me" && ["da", "de"].includes(vs)) g = G.dar;
    /* o modal na terceira pessoa («pode me dar»): o gesto é o do infinitivo, e quem age é o outro */
    let modalDoOutro = false;
    if (!g && vk != null && O_OUVIDO.modalDoOutro.includes(vs)) {
      for (const k of depois.slice(0, 3)) { const vi = verboDe(toks[k].s); if (vi && G[vi.lema] && (ehInfinitivo(toks[k].s) || vi.formas.includes(toks[k].s))) { g = G[vi.lema]; modalDoOutro = true; break; } }
    }
    let sentidoFraco = null;
    if (!g && vk != null) {
      const vs2 = vk + 1 < toks.length ? vs + " " + toks[vk + 1].s : "";
      const s = O_OUVIDO.sentidoSemGesto.find((x) => x.formas.includes(vs) || x.formas.includes(vs2));
      if (s) sentidoFraco = s.sentido;
    }
    /* quem age: o herói narra na primeira pessoa; o verbo fora dela, dito a alguém, é o outro agindo */
    const aMim = O_OUVIDO.aMim.test(txtTudo);
    const dirigido = !!vocativo || clitico === "me" || aMim || /\b(voce|senhor|senhora)\b/.test(txtTudo);
    const primeira = !!modal || (vk != null && (O_OUVIDO.primeiraPessoa.test(vs) || ehInfinitivo(vs)));
    const agente = (modalDoOutro || !primeira) && dirigido ? "outro" : "heroi";
    /* o verbo que ninguém previu com o «me» de quem recebe, dito ao outro («Olga, me cede um pão») */
    if (!g && !v && clitico === "me" && agente === "outro" && !sentidoFraco) g = { ...G.dar, fraco: true };
    /* a dívida dita: «ele me deve» é o outro devendo; «o que devo», o herói */
    const dDita = O_OUVIDO.dividaDita.aoHeroi.test(txtTudo) ? "outroDeve" : O_OUVIDO.dividaDita.doHeroi.test(txtTudo) ? "heroiDeve" : null;
    /* o «por» que é contrapartida (e não «por favor», «por bem») */
    const kLoc = depois.find((k) => O_OUVIDO.emTrocaDe.some((x) => { const w = x.split(" "); return w.every((p, d) => toks[k + d] && toks[k + d].s === p); }));
    const kPor = kLoc != null ? kLoc + (O_OUVIDO.emTrocaDe.find((x) => x.split(" ").every((p, d) => toks[kLoc + d] && toks[kLoc + d].s === p)).split(" ").length - 1) : depois.find((k) => O_OUVIDO.emTroca.includes(toks[k].s) && k + 1 < toks.length && !O_OUVIDO.porSemContra.includes(toks[k + 1].s));
    const antes = kPor != null ? depois.filter((k) => k < (kLoc != null ? kLoc : kPor)) : depois;
    /* a coisa que anda: o favor, a coisa marcada, a moeda, o nome comum */
    let oQue = null, posse = {}, aVenda = false, nomeDaCoisa = null;
    const kFavor = antes.find((k) => O_OUVIDO.favores.includes(toks[k].s) || (k + 1 < toks.length && O_OUVIDO.favores.includes(toks[k].s + " " + toks[k + 1].s)));
    let kObj = null, mObj = null;
    for (const k of antes) { const m = marcaEm(k); if (m && m.i === k && ["COISA", "MOEDA", "N"].includes(m.tipo)) { kObj = k; mObj = m; break; } }
    const kConta = antes.find((k) => O_OUVIDO.contas.includes(toks[k].s));
    let contaDita = false;
    /* o favor só se compra com o gesto de troca ou com moeda dita; pedido, é só o que se pede */
    const moedaNaOracao = ks.some((k) => { const x = marcaEm(k); return x && x.i === k && (x.tipo === "MOEDA" || x.tipo === "N"); });
    if (kFavor != null && (kObj == null || kFavor < kObj) && !marcaEm(kFavor) && ((g && g.classe === "trocar") || moedaNaOracao)) oQue = { tipo: "favor" };
    else if (kConta != null && (kObj == null || kConta < kObj)) { oQue = { tipo: "moedas" }; posse = { heroi: true, outro: true }; contaDita = true; }
    else if (mObj) {
      let m = mObj;
      if (m.tipo === "N") { const p = marcaEm(m.j); m = p && p.i === m.j && (p.tipo === "COISA" || p.tipo === "MOEDA") ? p : { tipo: "MOEDA" }; }
      if (m.tipo === "MOEDA") { oQue = { tipo: "moedas" }; posse = { heroi: true, outro: true }; }
      else { const ls0 = m.leituras.some((l) => l.inteira) ? m.leituras.filter((l) => l.inteira) : m.leituras; const ts = new Set(ls0.map((l) => l.tipo)); oQue = { tipo: "item" }; posse = { heroi: ts.has("minha"), outro: ts.has("dele"), chao: ts.has("solta") }; aVenda = m.leituras.some((l) => l.tipo === "dele"); nomeDaCoisa = escolherLeitura(m, null).nome; }
    } else {
      const c0 = coisaDe(antes, 0, null);
      if (c0) { oQue = { tipo: c0.tipo === "moeda" ? "moedas" : "item" }; nomeDaCoisa = c0.nome; if (c0.tipo === "moeda") posse = { heroi: true, outro: true }; }
    }
    /* a parte da coisa («um pedaço dessa corda») não é a peça que se vende: pede-se, não se compra */
    { const c1 = coisaDe(antes, 0, null); if (c1 && c1.parte) aVenda = false; }
    /* quem paga ou suborna entrega moeda: a coisa dita é o que se paga («pago a cerveja») */
    if (g && (g.classe === "divida" || g.favor) && (!oQue || oQue.tipo !== "moedas")) { oQue = { tipo: "moedas" }; posse = { heroi: true, outro: true }; aVenda = false; }
    /* a preposição: «de/do X» tira, «me»/«a mim» traz, «a/pra X» entrega; «com X» é o parceiro */
    const pessoaCom = (preps) => { for (const k of depois) { const m = marcaEm(k); if (m && m.i === k && (m.tipo === "PESSOA" || m.tipo === "PRONOME") && toks[k - 1] && (preps.includes(toks[k - 1].s) || (["o", "a"].includes(toks[k - 1].s) && toks[k - 2] && preps.includes(toks[k - 2].s)))) return m; } return null; };
    const noLugarDe = (m) => { let j = m.i - 2; if (j >= 0 && marcaEm(j) && marcaEm(j).tipo === "COISA") j = marcaEm(j).i; while (j >= 0 && !O_OUVIDO.noLugar.includes(toks[j].s) && !marcaEm(j) && j > m.i - 5 && !O_OUVIDO.entrega.includes(toks[j].s) && !O_OUVIDO.tira.includes(toks[j].s)) j--; return j >= 0 && O_OUVIDO.noLugar.includes(toks[j].s); };
    let pTira = pessoaCom(O_OUVIDO.tira), pEntrega = pessoaCom(O_OUVIDO.entrega);
    const parceiro = pessoaCom(["com"]);
    if (pTira && noLugarDe(pTira)) { pEntrega = pEntrega || pTira; pTira = null; }
    /* a pessoa objeto direto e a coisa depois do «com» («recompenso o Ledo com duas moedas»): a coisa vai a ela */
    const kCom = antes.find((k) => toks[k].s === "com" && marcaEm(k + 1) && ["COISA", "MOEDA", "N"].includes(marcaEm(k + 1).tipo));
    const pDireto = depois.length ? (() => { const k0 = depois[0], k1 = depois[1]; const m0 = marcaEm(k0); if (m0 && m0.i === k0 && m0.tipo === "PESSOA") return m0; const m1 = k1 != null ? marcaEm(k1) : null; return O_OUVIDO.artigos.includes(toks[k0].s) && m1 && m1.i === k1 && m1.tipo === "PESSOA" ? m1 : null; })() : null;
    if (!pEntrega && pDireto && kCom != null && kCom > pDireto.i) pEntrega = pDireto;
    const texto = { de: pTira ? (pTira.estado === "morto" ? "chao" : "outro") : null, para: (clitico === "me" && agente === "outro") || aMim ? "heroi" : pEntrega ? "outro" : null };
    if (pTira && pTira.estado === "morto") posse = { ...posse, chao: true, outro: false };
    /* o que volta em troca: a coisa ou a moeda depois do «por», o favor do «pra + infinitivo», o fiado */
    let contra = null;
    if (kPor != null) {
      for (let j = kPor + 1; j <= kPor + 3 && j < toks.length && !contra; j++) {
        const m = marcaEm(j);
        if (!m || m.i !== j) continue;
        /* a coisa solta da cena depois do «por» é por onde («pela grade»), e não o que volta — salvo na troca proposta */
        if (m.tipo === "COISA") { if (g && g.classe === "trocar" || m.leituras.some((l) => l.tipo !== "solta")) contra = { tipo: "item" }; else break; }
        else if (m.tipo === "MOEDA") contra = { tipo: "moedas" };
        else if (m.tipo === "N") { const p = marcaEm(m.j); const w2 = m.j < toks.length ? toks[m.j].s : ""; const nomeComum = !p && w2.length >= 3 && !O_OUVIDO.naoECoisa.includes(w2) && !O_OUVIDO.artigos.includes(w2) && !O_OUVIDO.entrega.includes(w2) && !O_OUVIDO.tira.includes(w2) && w2 !== "cada"; contra = { tipo: (p && p.i === m.j && p.tipo === "COISA") || nomeComum ? "item" : "moedas" }; }
      }
      if (!contra) {
        let j = kPor + 1;
        if (j < toks.length && O_OUVIDO.artigos.includes(toks[j].s)) j++;
        const w = j < toks.length ? toks[j].s : "";
        /* o nome comum: na troca proposta ou no pagamento é o que volta; nos outros gestos, só o indefinido ou
           o nu («por um quarto», «por lenha») — o definido é por onde («pela janela») */
        const indefinido = j === kPor + 1 || ["um", "uma", "uns", "umas"].includes(toks[kPor + 1].s);
        const vale = (g && ["trocar", "divida"].includes(g.classe)) || indefinido;
        /* o preço referido (O_OUVIDO.precoReferido): volta moeda, a do preço vigente — nunca coisa */
        if (O_OUVIDO.precoReferido.includes(w)) { contra = { tipo: "moedas", referido: true }; base.precoReferido = true; }
        else if (vale && w.length >= 3 && !O_OUVIDO.porSemContra.includes(w) && !ehInfinitivo(w) && !marcaEm(j)) contra = { tipo: oQue && oQue.tipo === "moedas" ? "servico" : "item" };
      }
    }
    /* o «pra + infinitivo» é um favor comprado quando quem age é o outro («pra ele esquecer») e o herói
       entrega; o do próprio herói («pra eu comer») ou o de quem pede é só o motivo */
    const recebendo = g && (g.sentido === "recebe" ? agente === "heroi" : agente === "outro");
    const propositoDoHeroi = /\b(pra|para) (eu|mim|me)\b/.test(txtTudo);
    if (!contra && oQue && oQue.tipo === "moedas" && proposito && !recebendo && !propositoDoHeroi) contra = { tipo: "favor" };
    if (!contra && g && g.favor) contra = { tipo: "favor" };
    /* a condição posta ao outro («dez moedas se você esquecer o meu rosto») é o favor que a moeda compra */
    {
      const kSe = todos.find((k) => k > 0 && O_OUVIDO.condicionais.includes(toks[k].s));
      const suj = kSe != null && toks[kSe + 1] ? toks[kSe + 1].s : "";
      if (!contra && oQue && oQue.tipo === "moedas" && kSe != null && suj && !O_OUVIDO.favorCondicionado.naoSujeito.includes(suj) && !recebendo) contra = { tipo: "favor" };
    }
    /* a outra oração em que o OUTRO entrega ao herói com gesto de pagar ou trocar («ela me paga amanhã»): é o que
       volta em troca da coisa que o herói dá */
    if (!contra && oQue && oQue.tipo === "item") {
      for (const k of todos) {
        if (ks.includes(k)) continue;
        const vo = verboDe(toks[k].s);
        const go = vo && G[vo.lema];
        if (!go || !["divida", "trocar"].includes(go.classe) || go.sentido !== "da" || O_OUVIDO.primeiraPessoa.test(toks[k].s) || ehInfinitivo(toks[k].s)) continue;
        if (toks[k - 1] && ["me", "nos"].includes(toks[k - 1].s)) { contra = { tipo: go.classe === "divida" ? "moedas" : "item" }; break; }
      }
    }
    if (!contra && O_OUVIDO.fiado.test(txtTudo)) contra = { tipo: "moedas" };
    /* quem deve a quem (a cena do jogo traz o registro) */
    const outroP = pTira || pEntrega || parceiro || pessoaDepois || vocativo;
    let divida = null;
    if (outroP && cn.dividas.length) {
      const e = cn.dividas.find((d) => (outroP.id && d.id ? d.id === outroP.id : sem(d.nome) === sem(outroP.nome || "")));
      const casaD = (x) => x && (!oQue || (oQue.tipo === "moedas" ? x.tipo === "moedas" : x.tipo !== "moedas" && (!nomeDaCoisa || mesmaPalavra(sem(str(x.nome)).split(" ")[0], sem(nomeDaCoisa).split(" ")[0]))));
      if (e && arr(e.deveAoHeroi).some(casaD)) divida = "outroDeve";
      else if (e && arr(e.heroiDeve).some(casaD)) divida = "heroiDeve";
    }
    if (!g && (dDita || contaDita)) g = { classe: "divida", sentido: dDita === "outroDeve" ? (agente === "outro" ? "da" : "recebe") : "da", fraco: !dDita };
    const forca = !!(g && g.forca) || O_OUVIDO.aForca.test(txtTudo) || (vk != null && O_OUVIDO.tomarDe.includes(vs) && !!pTira && pTira.estado !== "morto");
    /* «com X» é o parceiro do negócio: há consentimento, e o pegar vira receber (o preço, se houver) */
    if (g && g.classe === "tomar" && !forca && parceiro) { g = null; sentidoFraco = "recebe"; }
    /* a pergunta do preço de quem entrega uma coisa sua («passo o mapa pro Cado, quanto ele dá?»): a moeda volta */
    if (!contra && oQue && oQue.tipo === "item" && O_OUVIDO.precoPergunta.some((w) => new RegExp("\\b" + w + "\\b").test(txtTudo))) contra = { tipo: "moedas", implicita: true, seEntrega: true };
    /* a frase que é só o nome da coisa («uma cerveja, por favor», «Marta, mais uma cerveja»): o pedido sem verbo */
    const k1 = ks[comeca(ks)];
    const soNome = !v && k1 != null && (O_OUVIDO.artigos.includes(toks[k1].s) || toks[k1].s === "mais" || (marcaEm(k1) && ["COISA", "N"].includes(marcaEm(k1).tipo)));
    if (soNome && !g && !sentidoFraco) g = { ...G.querer, fraco: true };
    /* o verbo que só diz «dá», dito ao outro no imperativo («me traz», «manda»), é o outro oferecendo */
    if (!g && sentidoFraco === "da" && agente === "outro") g = { ...O_OUVIDO.gestoDoLema.dar, fraco: true };
    if (!contra && regateio) contra = { tipo: "moedas", implicita: true };
    let gesto = g ? g.classe : forca ? "tomar" : null;
    const sentido = g ? g.sentido : forca ? "recebe" : sentidoFraco;
    const dir = aDirecaoDaTroca({ gesto, agente, sentido, fraco: (!g && !forca) || !!(g && g.fraco), posse, texto: { ...texto, paraMim: texto.para === "heroi" }, contra });
    /* o outro que age para o herói («Cornelius, pega a corda pra mim») age a pedido dele: é ele oferecendo */
    if (dir && dir.para === "heroi" && agente === "outro" && gesto === "tomar" && !forca) gesto = "oferecer";
    if (contra && contra.seEntrega && !(dir && dir.de === "heroi")) contra = null;
    let de = dir ? dir.de : null;
    /* o que está solto na cena só vem para o herói com um gesto de pegar (ou o «pra mim»): sem ele, mexer na
       coisa da cena não é troca («ajudo o Osk a consertar a carroça») */
    if (de === "chao" && !gesto && !sentido && !aMim) de = null;
    /* o outro de quem a coisa vem é o chão quando ela está solta ou o dono morreu */
    if (de === "outro" && (!gesto || gesto === "tomar" || (g && g.fraco && !(gesto === "oferecer" && agente === "outro"))) && ((posse.chao && !posse.outro && !posse.heroi) || (pTira && pTira.estado === "morto"))) de = "chao";
    const f = aFormaDaTroca({ gesto, agente, sentido, de, para: dir ? dir.para : null, oQue: oQue ? { tipo: oQue.tipo, aVenda: aVenda && de === "outro" } : null, contra, divida, prazo: !!(g && g.prazo) || O_OUVIDO.prazo.test(txtTudo), retorno: !!(g && g.retorno) || O_OUVIDO.retorno.test(txtTudo), forca, contraImplicita: (g && g.contraImplicita) || null, comPreco: !!(g && g.comPreco), semPagar: O_OUVIDO.semPagar.test(txtTudo), pedidoSemVerbo: soNome });
    return Object.freeze({ subtipo: f.subtipo, consentimento: f.consentimento, porque: f.porque, oQue: f.oQue || (oQue ? oQue.tipo : null), gesto, agente, de: f.de || de, para: f.para || (dir ? dir.para : null), direcao: dir ? dir.porque : null, divida, contraDita: !!(contra && !contra.implicita), temCoisa: !!oQue, temGesto: !!(g || sentidoFraco || aMim) });
  };
  /* sem verbo reconhecido: a estrutura decide */
  /* e) o verbo de estado sobre a coisa, sem gesto do herói: «esse dente custa uma fortuna, hein» é conversa */
  if (!familia) {
    const estado = ks.some((k) => { const x = marcaEm(k); return x && x.i === k && (x.tipo === "COISA" || x.tipo === "MOEDA") && x.j < toks.length && ks.includes(x.j) && O_OUVIDO.verbosDeEstado.includes(toks[x.j].o.toLowerCase()); });
    if (estado) ctx("falar");
  }
  /* A FORMA SEM VERBO (etapa 8): o verbo que ninguém previu não tem gesto, e a forma decide pela posse,
     pela preposição e pela contrapartida — quando há coisa que anda e alguém do outro lado */
  let formaSemVerbo = null;
  /* 18/12 (Pacote AU3): a pergunta que é pedido ao ouvinte («me passa a corda?») lê a forma como a afirmação */
  if (!familia && (!pergunta || pao)) {
    try { formaSemVerbo = osTracosDaForma(); } catch { formaSemVerbo = null; }
    const temCoisa = marcas.some((x) => ["COISA", "MOEDA", "N"].includes(x.tipo) && ks.includes(x.i)) || !!(formaSemVerbo && formaSemVerbo.temCoisa);
    const temOutro = !!(vocativo || primeiraPessoa(todos)) || (formaSemVerbo && formaSemVerbo.contraDita);
    if (formaSemVerbo && formaSemVerbo.subtipo && temCoisa && temOutro && O_OUVIDO.aFormaManda.includes(formaSemVerbo.subtipo)) { ctx("trocar", formaSemVerbo.subtipo); confianca = C.estrutura; }
    if (formaSemVerbo && !(temCoisa && temOutro)) formaSemVerbo = null;
  }
  if (!familia) {
    const cMarc0 = coisaDe(ks, 0, "dele", false);
    const cMarc = cMarc0 && cMarc0.tipo === "dele" && (primeiraPessoa(todos) || vocativo) ? coisaDe(ks, 0, null, false) : cMarc0;
    const dst = destino();
    const org = origem();
    const pAny = primeiraPessoa(todos) || vocativo;
    const kEmTroca = ks.find((k) => O_OUVIDO.emTroca.includes(toks[k].s));
    const cAntes = kEmTroca != null ? coisaDe(ks.filter((k) => k < kEmTroca), 0, "minha", false) : null;
    const cDepois = kEmTroca != null ? coisaDepoisDe(ks.filter((k) => k >= kEmTroca), toks, marcaEm, O_OUVIDO.emTroca) : null;
    if (cAntes && cAntes.tipo === "minha" && cDepois && cDepois.leituras.some((l) => l.tipo === "dele")) {
      ctx("trocar", "escambo"); confianca = C.estrutura;
    } else if (cMarc0 && cMarc0.tipo === "minha" && !dst && !pAny && (/\b(no|na|nos|nas|em|dentro)\b/.test(txt) || (vk != null && depois.length && (marcaEm(depois[0]) || (O_OUVIDO.artigos.includes(toks[depois[0]].s) && marcaEm(depois[1])))))) {
      /* «enfio a gazua na fechadura»: a coisa que carrego posta num lugar é uso */
      ctx("usar"); confianca = C.estrutura;
    } else if (cMarc && cMarc.tipo === "dele" && !pAny && (temN || /^(um|uma|uns|umas|o|a|duas|dois)\b/.test(txt) || ks.length <= 3)) {
      ctx("trocar", "comprar"); confianca = C.estrutura;
    } else if (cMarc && (cMarc.tipo === "minha" || cMarc.tipo === "moeda") && dst && dst.tipo === "PESSOA") {
      /* o verbo que ninguém previu, com a coisa minha indo a alguém: é entrega */
      ctx("trocar", cMarc.tipo === "moeda" && proposito ? "subornar" : "dar"); confianca = C.estrutura;
    } else if (vocativo && cMarc && cMarc.tipo === "dele") {
      ctx("trocar", "comprar"); confianca = C.estrutura;
    } else if (cMarc && cMarc.tipo === "dele" && (org || pAny) && vk != null && ks.indexOf(vk) === comeca(ks) && !O_OUVIDO.artigos.includes(toks[vk].s)) {
      ctx("trocar", null); confianca = C.semVerbo;
    } else if (pergunta) {
      ctx(temSegunda || pAny ? "falar" : "perguntar_ao_mestre"); confianca = C.semVerbo;
    } else if (pAny && vocativo) {
      ctx("falar"); confianca = C.semVerbo;
    } else {
      ctx("agir"); confianca = C.semVerbo;
    }
  }

  let forma = formaSemVerbo && formaSemVerbo.subtipo ? formaSemVerbo : null;
  if (!forma && ["agir", "usar", "esperar"].includes(familia) && !base.jeito && !pergunta) {
    let fv = null;
    try { fv = osTracosDaForma(); } catch { fv = null; }
    const temOutro = !!(vocativo || primeiraPessoa(todos)) || O_OUVIDO.aMim.test(txtTudo);
    const temCoisa = marcas.some((x) => ["COISA", "MOEDA", "N"].includes(x.tipo) && ks.includes(x.i));
    /* 04/12 (Pacote T, V1): ou a coisa à venda que vem ao herói contra a moeda DITA (a quantia, ou o preço referido:
       «fico com o escudo pelo mesmo preço») — a forma é compra mesmo sem gesto de troca nem pessoa nomeada */
    const compraDita = !!(fv && fv.subtipo === "comprar" && fv.contraDita && fv.oQue === "item");
    if (fv && fv.subtipo && temCoisa && ((fv.temGesto && temOutro) || compraDita)) {
      forma = fv;
      if (O_OUVIDO.aFormaManda.includes(fv.subtipo)) { familia = "trocar"; subtipo = fv.subtipo; confianca = C.estrutura; }
    }
  }
  /* relida como troca: a família é troca; o tipo é o do verbo, ou o que a forma disser logo abaixo, ou nenhum (a pergunta) */
  if (pedeTroca && familia !== "trocar") { familia = "trocar"; subtipo = v && v.fam === "trocar" ? v.sub : null; confianca = C.estrutura; }
  if (familia === "trocar") {
    try { forma = osTracosDaForma(); } catch { forma = null; }
    if (forma && forma.subtipo && O_OUVIDO.aFormaManda.includes(forma.subtipo)) {
      subtipo = forma.subtipo;
      /* o empréstimo na direção de quem recebe («me empresta», «empresta o mapa, Dona Ruth?») */
      direcao = forma.subtipo === "emprestar" ? (forma.para === "heroi" ? "recebe" : null) : direcao;
    }
  }
  /* quem, coisa e quantia, segundo a família */
  let m = null, coisa = null, pessoaDepoisEscambo = null;
  const prefereDe = { comprar: "dele", pedir: "dele", furtar: "dele", pegar: "dele", cobrar: null, subornar: null, vender: "minha", dar: "minha", emprestar: direcao === "recebe" ? "dele" : "minha", devolver: "minha", escambo: "minha", pagar: "dele" };
  if (familia === "trocar") {
    const pref = prefereDe[subtipo] || null;
    coisa = coisaDe(depois.length ? depois : ks, 0, pref);
    if (subtipo === "escambo" && coisa && coisa.tipo !== "minha") { const cm = coisaDe(ks, 0, "minha", false); if (cm && cm.tipo === "minha") coisa = cm; }
    /* a oferta no imperativo e o favor condicionado já disseram a coisa (a moeda dita, ou a coisa minha) */
    if (base.oferta) coisa = base.oferta;
    if (!coisa && depois.length && !marcaEm(depois[0])) {
      const w = toks[depois[0]].s;
      if (w.length >= 4 && !O_OUVIDO.naoECoisa.includes(w) && !ehInfinitivo(w) && !verboDe(w) && !O_OUVIDO.artigos.includes(w) && !O_OUVIDO.entrega.includes(w) && !O_OUVIDO.tira.includes(w) && !O_OUVIDO.emTroca.includes(w) && !["isso", "isto", "aquilo", "tudo", "algo", "nada", "mais", "menos", "aqui", "agora"].includes(w)) coisa = { nome: singular(toks[depois[0]].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k: depois[0] };
    }
    /* a compra paga com moeda «pela erva»: a coisa é o que vem em troca */
    if (subtipo === "comprar" && coisa && coisa.tipo === "moeda") {
      const cTroca = coisaDepoisDe(depois, toks, marcaEm, O_OUVIDO.emTroca);
      if (cTroca) coisa = { ...escolherLeitura(cTroca, "dele") };
    }
    if (subtipo === "escambo") {
      const cTroca = coisaDepoisDe(depois, toks, marcaEm, O_OUVIDO.emTroca);
      base.propostaDeEmTroca = cTroca ? escolherLeitura(cTroca, "dele") : null;
      if (!base.propostaDeEmTroca) {
        /* o nome comum depois do «por»: «por um quarto» */
        const kp = depois.find((k) => O_OUVIDO.emTroca.includes(toks[k].s));
        if (kp != null) {
          const c2 = coisaDe(depois, kp + 1, "dele");
          if (c2) base.propostaDeEmTroca = c2;
          else if (kp + 1 < toks.length && !marcaEm(kp + 1) && toks[kp + 1].s.length >= 3 && !O_OUVIDO.naoECoisa.includes(toks[kp + 1].s)) base.propostaDeEmTroca = { nome: singular(toks[kp + 1].o.toLowerCase()), tipo: "livre", dono: null, preco: null, k: kp + 1 };
        }
      }
      if (coisa && base.propostaDeEmTroca && coisa.k != null && base.propostaDeEmTroca.k != null && coisa.k === base.propostaDeEmTroca.k) coisa = null;
      if (coisa && ["outra", "coisa"].includes(sem(coisa.nome))) coisa = null;
      /* 04/12 (Pacote T, V1): A DIREÇÃO DA POSSE SAI DO ESTADO. No escambo, `coisa` é o que o herói DÁ; a coisa
         que é do outro (à venda na cena, e não na bolsa do herói) é o que ele quer RECEBER, e nunca vai para o
         lado de dar. Sem outra coisa do herói na frase, é compra (o preço é o vigente); com uma coisa que não é
         dele do outro lado («pelo cavalo», sem cavalo na bolsa), os lados trocam de lugar e o veredito diz a
         verdade sobre o que ele não tem. */
      if (coisa && coisa.tipo === "dele") {
        const outra = base.propostaDeEmTroca;
        if (!outra || (outra.k != null && outra.k === coisa.k)) { subtipo = "comprar"; base.propostaDeEmTroca = null; }
        else if (outra.tipo !== "dele") { base.propostaDeEmTroca = coisa; coisa = outra; }
      }
    }
    if (subtipo === "subornar" && coisa && coisa.tipo !== "moeda") { const cm = depois.map(marcaEm).find((x) => x && x.tipo === "MOEDA"); coisa = cm ? { nome: "moeda", tipo: "moeda" } : (temN ? { nome: "moeda", tipo: "moeda" } : null); }
    if (["cobrar", "pagar"].includes(subtipo) && !coisa && temN) coisa = { nome: "moeda", tipo: "moeda" };
    /* a cobrança de moeda não tem coisa; a de uma coisa emprestada («me devolve o símbolo») guarda o nome dela */
    if (subtipo === "cobrar" && coisa && coisa.tipo === "livre" && !(forma && forma.oQue === "item")) coisa = null;
    if (subtipo === "pagar" && coisa && coisa.tipo === "minha") coisa = null;
    /* a pessoa: a quem vai (entrega), de quem vem (tira), ou a dita; senão o vocativo */
    if (subtipo === "escambo" && !pessoaDepois && !vocativo && !destino() && !origem()) { const pe = primeiraPessoa(ks); if (pe) pessoaDepoisEscambo = pe; }
    const quemOrdem = ["dar", "vender", "emprestar", "devolver", "pagar", "subornar"].includes(subtipo) && direcao !== "recebe" ? [destino(), pessoaDepois, vocativo, origem()] : [origem(), pessoaDepois, vocativo, destino(), pessoaDepoisEscambo];
    m = quemOrdem.find(Boolean) || null;
    if (!m && depois.some((k) => { const x = marcaEm(k); return x && x.tipo === "PRONOME"; })) m = depois.map(marcaEm).find((x) => x && x.tipo === "PRONOME");
    if (m && m.tipo === "PRONOME") {
      const vemDeOutro = ["pedir", "cobrar", "furtar", "pegar", "comprar"].includes(subtipo) || direcao === "recebe";
      const r = resolverPronome(ks, coisa && (coisa.tipo === "dele" || vemDeOutro) ? coisa : null, ["pegar", "furtar"].includes(subtipo), subtipo);
      m = r;
      if (!r) base.quemPronomeSemDono = true;
    }
    if (subtipo === "escambo" && m && base.propostaDeEmTroca && base.propostaDeEmTroca.tipo === "dele" && m.nome && base.propostaDeEmTroca.dono && base.propostaDeEmTroca.dono !== m.nome) {
      const p = cn.pessoas.find((x) => (m.id && x.id ? x.id === m.id : x.nome === m.nome));
      if (p) { const it = p.vende.find((x) => sem(x.item) === sem(base.propostaDeEmTroca.nome)); if (it) base.propostaDeEmTroca = { nome: it.item, tipo: "dele", dono: p.nome, preco: it.preco }; }
    }
  } else {
    m = vocativo || primeiraPessoa(ks) || null;
    if (!m) {
      const pr = ks.map(marcaEm).find((x) => x && x.tipo === "PRONOME");
      /* 01/12 (Lote P): o pronome de um ataque com adversário em cena é o adversário — nunca o aliado que
         o foco ou o «único candidato» dariam (T35: o raio «nela» foi para a companheira) */
      const adv = familia === "lutar" && arr(cn.adversarios).length ? cn.adversarios[0] : null;
      if (pr && adv) m = { tipo: "PESSOA", estado: "aqui", nome: adv.nome, opcoes: [], adversario: true, ...(adv.id ? { id: adv.id } : {}) };
      else if (pr && ["convencer", "falar", "lutar"].includes(familia)) m = resolverPronome(ks, null, false);
    }
    /* e o aliado nunca é o alvo de um ataque quando há adversário em cena: o nome do companheiro numa
       frase de luta («com a Lysa, disparo na criatura») não leva o golpe */
    if (familia === "lutar" && arr(cn.adversarios).length && m && !m.adversario && m.tipo !== "PRONOME" && cn.companheiro && sem(m.nome) === sem(cn.companheiro)) {
      const adv = marcas.find((x) => x.tipo === "PESSOA" && x.adversario);
      if (adv) m = adv;
    }
    if (familia === "perguntar_ao_mestre" && m && m.estado === "aqui" && !vocativo) m = null;
    const desde = vk == null ? 0 : vk + 1;
    if (familia === "usar") coisa = base.instrumento || coisaDe(depois.length ? depois : ks, 0, "minha");
    else if (familia === "lutar") {
      const kc = ks.find((k) => toks[k].s === "com" && k > desde);
      coisa = kc != null ? coisaDe(ks, kc + 1, "minha") : null;
      if (!coisa) { const c0 = coisaDe(depois, 0, "minha", false); if (c0 && c0.tipo === "minha" && depois.indexOf(c0.k) <= 1) coisa = c0; }
    } else if (["olhar", "mover", "agir", "esperar"].includes(familia)) {
      coisa = coisaMarcada(depois.length ? depois : ks, null);
    } else if (familia === "convencer") {
      coisa = coisaMarcada(todos, null);
    } else {
      coisa = coisaMarcada(todos, null);
      if (!coisa) { const kp = depois.find((k) => ["minha", "meu", "minhas", "meus"].includes(toks[k].s)); if (kp != null) coisa = coisaDe(depois, kp, null); }
    }
  }
  const q = quemDe(m && m.tipo !== "PRONOME" ? m : null);
  let quantia = quantiaDe(familia === "trocar" || familia === "convencer" || familia === "falar" ? todos : ks);
  /* a bancada da troca (B13): «compro a corda e duas tochas» — o «duas» é das tochas, não da corda */
  {
    const nM = marcas.find((x) => x.tipo === "N");
    const aSeguir = nM ? marcaEm(nM.j) : null;
    if (familia === "trocar" && coisa && coisa.tipo !== "moeda" && coisa.k != null && nM && aSeguir && aSeguir.i === nM.j && aSeguir.tipo === "COISA" && nM.j !== coisa.k) quantia = null;
  }
  /* f) a quantia sem número que a bolsa calcula («dou todas as moedas que tenho»): o valor sai da bolsa
     de agora, e é dito como se o jogador o tivesse dito. «umas moedas», «uns trocados» não têm valor:
     a quantia fica vazia, e quem entrega pergunta quanto (nunca 1 calado) */
  if (familia === "trocar" && coisa && coisa.tipo === "moeda" && quantia == null) {
    const qb = O_OUVIDO.quantiaDaBolsa.find((x) => x.rx.test(txtTudo));
    if (qb && cn.moeda > 0) { quantia = Math.max(1, Math.floor(cn.moeda * qb.parte)); base.quantiaDaBolsa = true; }
  }
  /* g) o mesmo verbo com mais de uma coisa («quero levar a corda e o dente», «vendo a corda e o símbolo»):
     as outras vão junto, cada uma com a quantia dita antes dela — nenhuma some calada */
  let outrasCoisas = null;
  if (familia === "trocar" && O_OUVIDO.maisCoisas.includes(subtipo) && coisa && coisa.k != null && coisa.tipo !== "moeda") {
    const pref = subtipo === "comprar" ? "dele" : "minha";
    const achadas = [];
    for (const k of ks) {
      if (k <= coisa.k) continue;
      const x = marcaEm(k);
      if (!x || x.i !== k || x.tipo !== "COISA") continue;
      /* só a coisa ligada à anterior por «e» ou vírgula (com o artigo ou o número entre eles) */
      let j = k - 1, n = null;
      while (j > coisa.k && (O_OUVIDO.artigos.includes(toks[j].s) || (marcaEm(j) && marcaEm(j).tipo === "N"))) { if (marcaEm(j) && marcaEm(j).tipo === "N") n = marcaEm(j).valor; j--; }
      if (!(toks[j] && (toks[j].s === "e" || toks[j].s === ","))) continue;
      const l2 = escolherLeitura(x, pref);
      if (l2.tipo !== pref || sem(l2.nome) === sem(coisa.nome) || achadas.some((a) => sem(a.nome) === sem(l2.nome))) continue;
      achadas.push(Object.freeze({ nome: l2.nome, tipo: l2.tipo, dono: l2.dono || null, preco: l2.preco == null ? null : l2.preco, quantos: n && n > 1 ? n : 1 }));
    }
    if (achadas.length) outrasCoisas = Object.freeze(achadas);
  }
  return sai({ familia, subtipo, ...q, coisa, quantia, quantiaDe: base.quantiaDaBolsa ? "moeda" : quantiaDeQue(), confianca, direcao, regateio, quemPronomeSemDono: !!base.quemPronomeSemDono, ...(outrasCoisas ? { outrasCoisas } : {}), ...(forma ? { forma } : {}) });
}

/* a coisa que vem depois de uma preposição de «em troca» («pela erva», «pelo rum do Pio») */
function coisaDepoisDe(depois, toks, marcaEm, preps) {
  for (const k of depois) {
    if (!preps.includes(toks[k].s)) continue;
    for (let j = k + 1; j < Math.min(k + 4, toks.length); j++) {
      const m = marcaEm(j);
      if (m && m.tipo === "COISA") return m;
    }
  }
  return null;
}
