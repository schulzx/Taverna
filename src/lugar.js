/* ============================================================
   ONDE EU ESTOU (v9.39) — o terceiro lugar

   O sistema conhecia dois lugares e só dois: DENTRO de uma cidade
   (`cidadeAtual`) ou EM VIAGEM entre cidades (`jornada`). Tudo o que
   a ficção inventasse no meio — a fazenda de Jessa a quarenta minutos
   a pé, a caverna atrás da colina, o acampamento onde a arapuca está
   armada — não existia para o código.

   E aí acontecia o pior tipo de bug, o que parece má-fé da IA e não é.
   O rodapé do sistema afirma, em TODO turno: "Local: em Baixo
   Brumoso". Depois de o herói caminhar até a fazenda, essa linha
   virava mentira — e o Mestre, que foi construído para obedecer o
   sistema acima da própria memória, fazia a única coisa coerente que
   podia fazer: narrava o herói de volta à cidade, para que a frase
   voltasse a ser verdade. O jogador armava a armadilha, mandava passar
   doze horas e era teletransportado para a cidade. Insistia, e o
   Mestre inventava três dias de marcha para um lugar que ficava a uma
   caminhada — porque nada, em lugar nenhum, dizia onde aquilo era.

   Não era desobediência. Era obediência a uma mentira.

   Este módulo é a verdade que faltava: um lugar NOMEADO, ancorado a
   uma cidade, que o sistema guarda entre turnos e defende.

   DUAS REGRAS:

   1) O LUGAR É DA FICÇÃO, A MEMÓRIA É DO SISTEMA. Quem diz que o herói
      chegou à fazenda é o Mestre (ou o Cronista, lendo o que foi
      narrado) — é um fato da história, e fatos da história são dele.
      Mas quem LEMBRA, turno após turno, e quem impede que ele seja
      desfeito por descuido, é o código.

   2) ESTAR FORA NÃO É ESTAR LONGE. Um lugar nos arredores é uma
      caminhada, não uma expedição: ir e voltar custa horas. Sem isso
      escrito, o Mestre arbitra a distância cena a cena — e arbitra
      sempre a favor da cena que ele já tem na cabeça, que é a cidade.
   ============================================================ */

import { coordDe, garantirCoord, deslocar, kmAPe } from "./coordenadas.js";
import { rngDe } from "./geografia.js";
/* MM14: a peneira da declaração — "dizer que vai" não é ir */
import { soODeclarado, NAO_E_DECLARACAO } from "./peneira.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/* Quanto custa ir e voltar. Um lugar do dia a dia da região não vira
   viagem: viagem tem sistema próprio (`jornada`) e mapa próprio. */
/* v9.54: `dentro` é a terceira distância, e ela existia como buraco. Um
   andar de torre, um porão, a sala do trono — tudo isso caía em "arredores"
   e vinha com a régua de HORAS colada: o Mestre lia "ir e voltar leva horas"
   para descer uma escada. A distância mais curta do jogo estava sendo
   descrita como a do meio, e a consequência era pior do que parece: o herói
   que subia à torre para pegar um livro perdia a tarde. */
export const DISTANCIAS = {
  dentro: { id: "dentro", rotulo: "dentro", dentro: true, volta: "sair daqui leva MINUTOS — é uma escada, um corredor, uma porta" },
  arredores: { id: "arredores", rotulo: "nos arredores", volta: "ir e voltar leva HORAS, não dias" },
  perto: { id: "perto", rotulo: "a meio dia daqui", volta: "ir e voltar leva a maior parte de um dia" },
};
export function distanciaDe(id) { return DISTANCIAS[id] || DISTANCIAS.arredores; }

/* De que distância é este lugar, lido do NOME. A lista é curta e literal de
   propósito: só palavras que só podem significar interior. "de cima" não
   entra — "o moinho de cima" fica nos arredores, e é ali que ele fica. Na
   dúvida, arredores, que é o comportamento de sempre. */
const RX_DENTRO = /\b(andar|piso|sobrado|porao|porão|subsolo|sotao|sótão|adega|cripta|catacumba|cela|calabouco|calabouço|corredor|escadaria|escada|salao|salão|sala|saguao|saguão|atrio|átrio|nave|campanario|campanário|cozinha|despensa|quarto|alcova|biblioteca|arquivo|oficina|forja|adro interno|topo da torre|alto da torre|cume da torre|dentro d[aeo])\b/;

export function distanciaPorTexto(nome) {
  const n = norm(nome);
  if (!n) return "arredores";
  return RX_DENTRO.test(n) ? "dentro" : "arredores";
}

/* ============================================================
   O LUGAR PASSA A TER PONTO (v9.118)

   As três distâncias acima são boas para dizer QUANTO custa a volta, e
   é para isso que elas nasceram. Elas não servem para dizer ONDE: dois
   lugares "nos arredores" podem estar em lados opostos da cidade, e o
   sistema não tinha como saber que a fazenda fica ao norte e o moinho
   ao sul — nem, portanto, que ir de um ao outro custa alguma coisa.

   O ponto sai do NOME e da âncora, e por isso é o mesmo para sempre: a
   fazenda de Jessa não muda de lado da cidade entre um turno e outro.

   A escala muda com a distância, e tem de mudar. Um cômodo mora em
   METROS a partir do centro do assentamento — o pergaminho de cem por
   cem não enxerga um corredor, e fingir que enxerga é perder o
   corredor. Um arredor mora em unidades do pergaminho, como tudo mais.
   ============================================================ */

/* Quantos minutos de caminhada cada distância representa. É o mesmo
   número que o texto da volta promete, agora servindo também de régua
   para o ponto — uma verdade só. */
export const MINUTOS_DA_DISTANCIA = { dentro: 2, arredores: 40, perto: 240 };

export function pontoDoLugar(nome, ancora, distancia = "arredores") {
  const base = coordDe(ancora);
  if (!base || !nome) return null;
  const rnd = rngDe(`lugar|${norm(nome)}|${norm((ancora && ancora.nome) || "")}`);
  const graus = rnd() * 360;
  const min = MINUTOS_DA_DISTANCIA[distancia] || MINUTOS_DA_DISTANCIA.arredores;
  const km = kmAPe(min) * (0.7 + rnd() * 0.6);
  if (distancia === "dentro") {
    const m = km * 1000, r = graus * Math.PI / 180;
    return garantirCoord({ ...base, mx: base.mx + Math.sin(r) * m, my: base.my - Math.cos(r) * m });
  }
  return deslocar(base, graus, km);
}

/* ============================================================
   IR A UM LUGAR DA CIDADE (v9.55)

   Achado jogando: "Vou até o Javali Cambaleante". O Mestre narrou a
   travessia da praça e a porta da taverna — perfeito — e o sistema
   continuou com o herói no centro, porque ninguém registrou nada. O
   marcador do mapa não saiu do lugar.

   E o Mestre estava CERTO em não registrar: o prompt lhe diz, desde a
   v9.39, que `lugar_atual` é para o que fica FORA da cidade, e que voltar
   à cidade é `lugar_atual: null`. A taverna não é fora da cidade. O
   sistema tinha um modelo com dois estados — "na cidade" e "fora dela" —
   e a cidade inteira cabia no primeiro.

   Então quem move é o CÓDIGO, e move antes de o Mestre responder: o
   jogador escreveu o nome de um lugar que o sistema conhece, com um verbo
   de deslocamento. Não há o que interpretar, e é exatamente o tipo de
   coisa que esta casa não delega.

   A RÉGUA É ESTREITA DE PROPÓSITO. Falar de um lugar não é ir até ele:
   "pergunto ao taberneiro sobre a forja" tem o nome e não tem a viagem.
   Exige-se o verbo E o nome, e um falso positivo aqui teleporta o herói —
   que é o erro que este arquivo inteiro existe para impedir.
   ============================================================ */

/* S19 (12/11, defeito 3): «Seguimos para a Cadeia do Pelourinho» deu
   DESTINO NÃO RECONHECIDO com a Cadeia na lista de locais — o verbo só se
   conhecia no singular («sigo»), e quem joga com companheiros diz «nós».
   As formas do plural entram ao lado das do singular. */
const RX_VOU = /\b(vou|vamos|sigo|segui|seguimos|caminho|caminhamos|ando|andamos|marcho|marchamos|me dirijo|dirijo-?me|nos dirigimos|entro|entramos|entrar|adentro|adentramos|rumo a|rumo ao|chego|chegamos|chegar|visito|visitamos|visitar|passo n[ao]|passamos n[ao]|passar n[ao]|procuro|procurar|subo|subimos|desco|descemos|volto para|voltamos para|retorno a|retornamos a|me encaminho|nos encaminhamos|encaminho-?me|parto para|partimos para|atravesso ate|atravessamos ate|atravesso para|atravessamos para)\b/;
/* "até X" sozinho já é deslocamento em português falado ("até a forja!") */
const RX_ATE = /\bat[eé]\s+[ao]?\s*\w/;

/* ---------------- DIZER QUE VAI NÃO É IR (30/09, MM14) ----------------
   Na sessão de prova a heroína disse ao Teodoro, entre aspas, "Eu vou à
   torre caída buscar a Branca… Venha comigo" — um convite — e o sistema
   registou a viagem: 08:35 → 09:59, "AGORA estou na torre caída", a missão
   de chegar lá fechada, e o Mestre a narrar a taverna. A régua desta
   função pedia o verbo e o nome, e a frase tinha os dois — dentro da boca.

   A peneira da casa (`peneira.js`) já sabe a diferença entre declarar e
   falar, perguntar, supor, negar ou contar: esta função passa a ler só o
   que o herói DECLAROU. E acrescenta-lhe a trava que só a viagem precisa,
   o FUTURO dito com todas as letras ("amanhã vou à forja", "irei à
   torre"): é um plano, e um plano não se registra como chegada. O "vou"
   sozinho continua a ser ida — é assim que o português anda. */
export const NAO_E_IDA = [
  ...NAO_E_DECLARACAO,
  {
    id: "futuro",
    /* 08/12 (Pacote AH do lote da 21.ª, a 28.ª T13): «até amanhã» é quanto dura o que se faz agora («durmo até
       amanhã»), e não um plano — o «amanhã» depois do «até» não é futuro. E o plano só vale para a AÇÃO em que está
       (oDeclaradoDaIda, abaixo): o «amanhã» do sono não apaga a ida da mesma frase. */
    rx: /\b((?<!\bate )amanha|depois de amanha|mais tarde|logo mais|outro dia|um dia destes|na proxima|semana que vem|daqui a (pouco|nada|uma hora|um dia|dois dias)|a noite (vou|irei)|irei|iremos|irao|hei de ir|havemos de ir|pretendo|planejo|tenciono)\b/,
    porque: "o que o herói vai fazer depois é um plano, e um plano não o põe lá",
  },
  {
    /* a fala com destinatário: a peneira da casa tira o que vem depois de
       "digo:", mas não o de "digo ao Teodoro: vou até a torre" nem o de
       "conto-lhe que vou à forja" — e nos dois o herói só disse que ia */
    id: "falaDita",
    rx: /\b(digo|falo|conto|explico|aviso|prometo|juro|anuncio|respondo|sussurro|murmuro|grito|garanto)(-lhes?|-os|-as)?\b[^:—"“«]{0,40}?(:|—|\bque\b)/,
    porque: "contar a alguém que se vai não é ir",
  },
  {
    /* MM15 (30/09): "Pego na chave mas NÃO SAIO do balcão" (a segunda
       sessão de prova, T10) contou como pedir para sair — a negação da
       peneira só conhece o "não" no começo da oração ou antes de "vou",
       "tento", "quero"; e "saio d…" estava lá, inteiro. Com o Cronista a
       dizer "cidade", passou a saída falsa: "De volta a Runa do Poço — O
       Último Gomo fica para trás", com a heroína ao balcão. */
    /* S19 (12/11, defeito 3): «examino a guarita com cuidado: a mesa, as
       gavetas…» deu o chip «Ir até a guarita · 1 min». A oração que abre
       por um verbo de examinar olha para o que está à mão — o nome do
       cómodo está nela como OBJETO do exame, e um «procuro» noutra oração
       da mesma frase casava-o como destino. Quem examina não vai. */
    id: "exame",
    rx: /^\s*(eu\s+)?(examino|reviro|vasculho|inspeciono|revisto|apalpo|analiso|esquadrinho|remexo|estudo|observo|investigo)\b/,
    porque: "examinar o que está à mão não é ir a outro sítio",
  },
  {
    id: "negaSaida",
    rx: /\b(nao|nunca|jamais|nem)\s+(me\s+)?(saio|saimos|vou embora|vamos embora|volto|voltamos|retorno|regresso|deixo|deixamos|arredo|mexo|movo)\b/,
    porque: "dizer que não sai é ficar",
  },
];

/* ============================================================
   O PLANO É DA AÇÃO EM QUE ESTÁ (08/12, Pacote AH do lote da 21.ª, a 28.ª T13)

   «Volto para a Última Brasa e alugo um quarto para dormir até amanhã.» deu
   nada: nenhum cartão, nenhum fato, nenhuma recusa — e a prosa narrou a
   chegada. A trava `futuro` lia a ORAÇÃO inteira (a peneira corta só no ponto),
   e o «amanhã» da segunda ação apagava a ida da primeira: a frase deixava de
   ser ida para o cartão, para o passo do envio e para a partida. A mesma ida
   sozinha dava o cartão de sempre.

   A CLASSE: a ida nunca se perde por causa do que vem junto. A trava do plano
   vale só para a ação em que o marcador de tempo está; as outras travas (a
   pergunta, a hipótese, a negação, a fala) continuam a ler a oração inteira,
   como sempre. A ação começa no «e» / «depois» / «então» que abre outro verbo
   do herói (a primeira pessoa: «e alugo», «e depois procuro»), contando o
   marcador de tempo logo depois da conjunção como da ação seguinte («e amanhã
   cedo procuro Fenna»).
     oDeclaradoDaIda(texto) → o texto normalizado, com o mesmo tamanho, só com
       o que o herói declarou como ida à mostra (o resto em espaços)
   ============================================================ */
export const O_PLANO_DA_ACAO = Object.freeze({
  trava: "futuro",
  /* a conjunção que abre outra ação, e o que pode vir entre ela e o verbo */
  liga: /(?:,\s*|\s+)(?:e|depois|entao)\s+/g,
  entre: Object.freeze(["eu", "tambem", "logo", "ai", "depois", "entao", "amanha", "cedo", "de", "manha", "mais", "tarde", "a", "noite", "hoje", "agora"]),
  /* o verbo do herói que abre a ação: a primeira pessoa do presente («alugo», «durmo», «voltamos»), o futuro
     («irei», «comprarei») e os irregulares curtos */
  verbo: /^(?:[a-z]{2,}(?:o|amos|emos|imos)|[a-z]{2,}(?:arei|erei|irei|aremos|eremos|iremos)|irei|iremos|vou|vamos|dou|damos|sou|somos|estou|estamos|faco|fazemos|peco|pecamos)$/,
  /* o que acaba em «o» e não é verbo */
  naoVerbo: Object.freeze(["outro", "todo", "tudo", "como", "pelo", "mesmo", "pouco", "muito", "novo", "isso", "isto", "aquilo", "quando", "logo", "cedo", "nao", "nosso", "meu", "seu", "teu", "esse", "este", "aquele", "do", "no", "ao", "pro", "dentro", "fora", "perto", "longo", "lado"]),
});
const normSemCorte = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/* os cortes de ação do texto normalizado: as posições onde começa cada ação depois da primeira */
function osCortesDeAcao(n) {
  const P = O_PLANO_DA_ACAO;
  const cortes = [];
  const rx = new RegExp(P.liga.source, "g");
  let m;
  while ((m = rx.exec(n))) {
    const resto = n.slice(m.index + m[0].length).split(/[^a-z0-9-]+/).filter(Boolean);
    let k = 0;
    while (k < resto.length && P.entre.includes(resto[k])) k++;
    const w = resto[k] || "";
    if (w && P.verbo.test(w) && !P.naoVerbo.includes(w)) cortes.push(m.index);
    if (rx.lastIndex <= m.index) rx.lastIndex = m.index + 1;
  }
  return cortes;
}
export function oDeclaradoDaIda(texto) {
  const P = O_PLANO_DA_ACAO;
  const travas = NAO_E_IDA.filter((t) => t && t.id !== P.trava);
  const plano = NAO_E_IDA.find((t) => t && t.id === P.trava);
  const s = soODeclarado(texto, travas);
  try {
    if (!plano) return s;
    const n = normSemCorte(texto);
    /* o texto normalizado da peneira e o daqui têm o mesmo tamanho (a mesma normalização, sem cortar as pontas) */
    if (n.length !== s.length) return soODeclarado(texto, NAO_E_IDA);
    const marcos = [0, ...osCortesDeAcao(n), n.length];
    let out = s;
    for (let i = 0; i + 1 < marcos.length; i++) {
      const pedaco = n.slice(marcos[i], marcos[i + 1]);
      if (!plano.rx.test(pedaco)) continue;
      out = out.slice(0, marcos[i]) + out.slice(marcos[i], marcos[i + 1]).replace(/[^\n]/g, " ") + out.slice(marcos[i + 1]);
    }
    return out;
  } catch { return soODeclarado(texto, NAO_E_IDA); }
}

/* Palavras que não distinguem nada e por isso não podem casar sozinhas. */
const VAZIAS = new Set(["a", "o", "as", "os", "da", "do", "das", "dos", "de", "e", "em", "na", "no", "um", "uma", "the"]);
const pedacos = (s) => norm(s).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !VAZIAS.has(p));

/* Quanto do NOME do lugar aparece no que o jogador escreveu. Um nome de
   duas palavras casa com uma delas ("javali" → "O Javali Cambaleante");
   um nome de uma palavra precisa dela inteira. */
/* v9.58: a palavra tem que acabar onde acaba. Era `\b${p}` sem fim, e com os
   cômodos isso virou erro de verdade: "desço para o salão" casava com "a
   SALA dos fundos", porque "sala" é prefixo de "salao". O sufixo aceito é o
   plural do português — a forja e as forjas são o mesmo lugar.

   E vale nos DOIS sentidos: o cômodo se chama "os quartos do sótão" e o
   jogador escreve "subo para o quarto". Só -os e -as viram singular, que são
   os plurais que os nomes deste jogo usam; "cais" e "país" não são plurais
   de nada e não podem ser desmanchados. */
const singular = (p) => (/(os|as)$/.test(p) && p.length > 4 ? p.slice(0, -1) : p);
const RX_PEDACO = (p) => new RegExp(`\\b${singular(p)}(s|es)?\\b`);

/* `onde`: o nome é o do lugar onde o herói JÁ está (sair dele, ou falar dele) — ali o núcleo basta («as Celas» é
   o sítio de agora); o núcleo genérico só não escolhe um destino */
function casaNome(texto, nome, onde) {
  const t = norm(texto);
  const ps = pedacos(nome);
  if (!ps.length) return false;
  if (t.includes(norm(nome))) return true;
  if (!onde && soONucleoGenerico(t, nome)) return false;
  const achados = ps.filter((p) => RX_PEDACO(p).test(t)).length;
  return ps.length === 1 ? achados === 1 : achados >= Math.min(2, ps.length - 0) || achados / ps.length >= 0.5;
}

/* O NÚCLEO GENÉRICO NÃO CASA SOZINHO (05/12, Pacote AD do lote da 21.ª, a 27.ª sessão, T8). «Orla, venha
   comigo: vou levar você para casa» abriu o cartão «Ir até a casa de muda · fora dos muros, 58 min»: o nome
   de duas palavras casava com uma delas (a regra do «javali» → «O Javali Cambaleante»), e a que casou era o
   núcleo genérico do nome, a palavra que diz o que o lugar É («casa», «forja», «ringue»), e não a que o
   distingue («de muda», «Velha», «do Monge»). A estrutura do nome decide, para todo sítio de toda cidade
   gerada: os núcleos são a primeira palavra de cada termo de PALAVRAS_DO_TIPO (o vocabulário do que um lugar
   é, que o gerador e o pedido pelo tipo já usam); quando tudo o que a frase diz do nome é núcleo e o nome
   tem um qualificador que a frase não diz, o nome não casa. A outra leitura fica de pé: o pedido pelo tipo
   («vou ao ringue» acha a arena da cidade), e a frase que não diz lugar nenhum («para casa») não vira um.
     soONucleoGenerico(texto, nome) → true quando o texto só diz o núcleo de um nome que tem qualificador */
const NUCLEOS_DO_LUGAR = () => {
  if (!NUCLEOS_DO_LUGAR.feito) NUCLEOS_DO_LUGAR.feito = new Set(Object.values(PALAVRAS_DO_TIPO).flat().map((p) => norm(p).split(/[^a-z0-9]+/).filter(Boolean)[0]).filter(Boolean));
  return NUCLEOS_DO_LUGAR.feito;
};
export function soONucleoGenerico(texto, nome) {
  try {
    const t = norm(texto);
    const ps = pedacos(nome);
    if (ps.length < 2 || t.includes(norm(nome))) return false;
    const N = NUCLEOS_DO_LUGAR();
    const ditos = ps.filter((p) => RX_PEDACO(p).test(t));
    if (!ditos.length || !ditos.every((p) => N.has(singular(p)) || N.has(p))) return false;
    return ps.some((p) => !N.has(p) && !N.has(singular(p)) && !ditos.includes(p));
  } catch { return false; }
}

/* Devolve o lugar que o jogador pediu, ou null. `lugares` é a lista de
   candidatos — os locais de dentro da cidade e o cinturão de fora —, e
   cada um precisa de `nome`; o resto vem junto para quem chama usar. */
/* ============================================================
   O LUGAR TAMBÉM SE PEDE PELO TIPO (v9.76)

   "Cada lugar tem seu nome, mas também tem seu tipo — mercado, templo,
   taverna. Se eu digo 'vou até o mercado' ele identifica o mercado
   daquela cidade e me leva até lá."

   E não identificava. A busca era só por NOME, e os nomes são gerados
   pela toponímia: o templo de uma cidade se chama "Santuário das
   Cinzas" e o de outra "Ermida do Vau". Ninguém decora isso, e ninguém
   deveria — o jogador diz o que a coisa É.

   O estrago era maior do que parecia. "Vou até o templo" casa
   `querPartir` ("vou ate"), então, não encontrando lugar local, a frase
   caía no resolver de CIDADES, que procurava um assentamento chamado
   "templo", não achava, e respondia "Não encontrei 'vou até o templo' no
   que você conhece do mundo" — o sistema negando um lugar que ele mesmo
   desenhou na planta da cidade, três metros à frente do herói.

   As palavras são as que um jogador usa, não as que a toponímia usa
   para BATIZAR: quem escreve "vou à igreja" quer o templo, mesmo que
   "igreja" nunca apareça em nome nenhum. E o NOME continua ganhando do
   tipo — quem escreveu "Santuário das Cinzas" já disse qual é.
   ============================================================ */
export const PALAVRAS_DO_TIPO = {
  /* dentro da cidade */
  taverna: ["taverna", "estalagem", "hospedaria", "albergue", "pousada", "bar", "botequim"],
  mercado: ["mercado", "feira", "praca", "bazar", "comercio", "entreposto", "pregao"],
  templo: ["templo", "igreja", "santuario", "capela", "altar", "oratorio", "ermida", "basilica"],
  forja: ["forja", "ferraria", "ferreiro", "bigorna", "fundicao"],
  quartel: ["quartel", "guarnicao", "casa da guarda", "baluarte", "bastiao"],
  cadeia: ["cadeia", "carcere", "prisao", "calabouco", "enxovia", "celas"],
  biblioteca: ["biblioteca", "arquivo", "livraria", "cartorio"],
  docas: ["docas", "cais", "porto", "ancoradouro", "pier", "estaleiro"],
  arena: ["arena", "coliseu", "ringue", "rinha"],
  "cemitério": ["cemiterio", "necropole", "jazigo", "campo santo", "ossario", "sepultura"],
  guilda: ["guilda", "confraria"],
  "casa de banhos": ["casa de banhos", "banhos", "termas", "cisterna"],
  torre: ["torre"],
  forte: ["forte", "fortaleza", "castelo"],
  /* e o cinturão de fora, que tem tipos próprios (arredores.js) */
  capela: ["templo", "igreja", "santuario", "capela", "ermida"],
  fazenda: ["fazenda", "granja", "roca", "courela", "terras baixas"],
  moinho: ["moinho", "azenha"],
  ponte: ["ponte", "passagem estreita"],
  "ruína": ["ruina", "ruinas", "pedras antigas", "casarao vazio", "torre caida"],
  mina: ["mina", "galeria", "poco fundo"],
  pedreira: ["pedreira", "lavra", "corte de pedra"],
  pomar: ["pomar", "figueiras", "olival"],
  cabana: ["cabana", "choca", "casa de muda"],
  embarcadouro: ["embarcadouro", "atracadouro"],
  salinas: ["salinas", "marinha de sal"],
  posto: ["posto", "posto da guarda", "guarita"],
  "cemitério de fora": ["cemiterio", "campo santo", "vala"],
};

/* OS TIPOS que a frase pede — plural de propósito. Uma palavra pode
   apontar para mais de um tipo, e isso não é ambiguidade: é o mundo. O
   templo DENTRO da cidade e a capela do cinturão de FORA são tipos
   diferentes no gerador e a mesma coisa para quem escreve "vou à igreja".
   Foi exatamente isso que fez a primeira versão desta função falhar em
   jogo: a cidade da prova não tinha templo dentro, tinha "o santuário à
   beira do caminho" fora, e o pedido não achava nada.

   A palavra mais longa ganha — "casa de banhos" contém "casa", e "banhos"
   sozinho não pode roubar dela. */
export function tiposPedidos(texto) {
  const t = norm(texto);
  if (!t.trim()) return [];
  let melhores = [], tamanho = 0;
  for (const [tipo, palavras] of Object.entries(PALAVRAS_DO_TIPO)) {
    let meu = 0;
    for (const p of palavras) {
      if (p.length <= meu) continue;
      if (new RegExp(`\\b${p}s?\\b`).test(t)) meu = p.length;
    }
    if (!meu) continue;
    if (meu > tamanho) { tamanho = meu; melhores = [tipo]; }
    else if (meu === tamanho) melhores.push(tipo);
  }
  return melhores;
}

/* Compatibilidade com quem só quer um: o primeiro da lista. */
export function tipoPedido(texto) { return tiposPedidos(texto)[0] || null; }

/* ============================================================
   "SAIO PELO PORTÃO" SAI (30/09, MM14 · o lugar)

   É o gesto mais comum de uma mesa, e nesta casa não levava a lado
   nenhum. Na sessão de prova (T18) a heroína escreveu "Saio pelo portão
   e vou a pé até ao Poço de Sal": esta função não conhecia "saio" (o
   RX_VOU não o tem), o Poço de Sal não é um lugar a pé da lista, e o que
   sobrou foi "sal" — meio nome do Cais do Sal, onde ela já estava. Nada
   se registou; o Mestre tirou-a do cais, e o sistema recusou-lho ("sem
   que eu tenha dito que saio"), porque `pediuParaVoltar` só conhecia
   "saio d…". Ela ficou "LÁ", no cais, a ver a cidade tocar a rebate.

   A regra: quem declara que sai dos muros sai. Se nomeou um lugar lá
   fora (um arredor), vai a ele; se não, fica do lado de fora dos
   portões — um lugar real, nos arredores, a poucos minutos. Os lugares
   de DENTRO deixam de concorrer na frase de saída: quem sai pelo portão
   não está a pedir o cais. E se a frase pede estrada ("rumo a", "parto
   para"), quem decide é a estrada (`rastro.js`), não esta função. */
export const SAIDA_DOS_MUROS = {
  nome: "o lado de fora dos portões", tipo: "portao", minutos: 5,
  rx: /\b(saio|saimos|sair|deixo|deixamos|atravesso|atravessamos|cruzo|cruzamos|passo|passamos)\b[^.!?;]{0,24}?\b(pel[oa]s? (portao|portoes|portas? da (cidade|vila)|muralhas?)|d[aoe]s? (cidade|vila|muros|muralhas|portoes)|(os|o) portoes?|(as|a) muralhas?|os muros)\b|\bpara fora d[oa]s? (muros|muralhas|portoes|portao|cidade|vila)\b|\bportoes afora\b/,
  /* a estrada é de outra porta: com isto na frase, a saída não é um passo */
  /* (e as direções que `detectarPartida`, em rastro.js, já trata como
     estrada: "portões afora", "cruzo os portões", "para fora dos muros",
     "ao norte" — se a estrada abre, este passo não se soma a ela) */
  estrada: /\b(rumo a|rumo ao|sigo para|seguimos para|parto para|partimos para|viajo para|viajamos para|vou para|vamos para|sigo viagem|pego a estrada|tomo a estrada|estrada afora|pela estrada|para a estrada|portoes afora|cruzo (os |as |o |a )?(portoes|portao|muralhas?)|para fora d[aeo]s? (cidade|vila|muralhas?|portoes|portao|povoado|muros?|aldeia)|para o (norte|sul|leste|oeste)|ao (norte|sul|leste|oeste))\b/,
};

/* ============================================================
   DE ONDE SE SAI NÃO É PARA ONDE SE VAI (30/09, MM15 · o lugar)

   Na segunda sessão de prova (T11) a heroína escreveu "saio do Último
   Gomo e vou direita ao Fundo do Poço", e o sistema registou "AGORA estou
   no Último Gomo": o destino foi o sítio de onde ela saía. A frase tinha
   os DOIS nomes inteiros, cada um valia 100 + 2 pedaços, e no empate
   ganhava o que vinha primeiro na lista da cidade. A régua nunca soube
   que "saio de X" diz de onde, e não para onde.

   A regra: o que vem logo depois de um verbo de saída ("saio de",
   "deixo", "largo"), de uma proveniência ("desde", "vindo de") ou de um
   "de/do/da" que abre a oração ("Do Último Gomo, vou…") é a ORIGEM, e
   sai da disputa — nome e tipo. A origem acaba onde a frase muda de rumo:
   no "e", na vírgula, no "para", no verbo de ir, ou ao fim de `palavras`.
   E, havendo uma origem dita, "para o X"/"rumo a X" também é ir: "saio
   da forja para a taverna" leva à taverna. */
export const ORIGEM_DO_PASSO = {
  marcas: [
    /\b(saio|saimos|sair|saindo|deixo|deixamos|deixar|deixando|largo|largamos|abandono|abandonamos)\s+(de\s+|d[oa]s?\s+|[oa]s?\s+)?/g,
    /\b(desde|vindo|vinda|vindos|vindas|venho|vimos)\s+(de\s+|d[oa]s?\s+|[oa]s?\s+)?/g,
    /(^|[.!?;]\s*)(de|d[oa]s?)\s+/g,
  ],
  /* onde a origem acaba: a palavra que muda de rumo */
  fim: new Set(["e", "ou", "para", "pra", "rumo", "ate", "ao", "aos", "pelo", "pela", "pelos", "pelas", "com", "em", "que", "quando", "enquanto", "onde", "volta", "direita", "direto", "direitinho"]),
  palavras: 5,
  /* com uma origem dita, o rumo sem verbo de ir também é ir — mas só
     quando o que vem depois do "para" é um lugar: "saio da forja para o
     Limiar de Ferro" vai; "saio do quarto para falar com o ferreiro" não
     (a palavra depois do "para" não é lugar nenhum, e "ferreiro" três
     palavras adiante também não é para onde ela vai) */
  rumo: /\b(para|pra|rumo a|rumo ao|em direcao a|em direcao ao)\s+((o|a|os|as)\s+)?/g,
};
/* Há um "para <lugar>" no texto? `nomes` são os nomes dos candidatos; o
   lugar pode vir pelo nome (sem artigo, a primeira palavra dele basta) ou
   pela palavra do tipo ("para a forja"). */
function rumoA(texto, nomes) {
  const rx = new RegExp(ORIGEM_DO_PASSO.rumo.source, "g");
  const cabecas = (Array.isArray(nomes) ? nomes : []).map((n) => semArtigoL(n)).filter(Boolean)
    .map((n) => n.split(/[^a-z0-9]+/).filter(Boolean)[0]).filter((p) => p && p.length > 2);
  const tipos = Object.values(PALAVRAS_DO_TIPO).flat();
  let m;
  while ((m = rx.exec(texto))) {
    const resto = texto.slice(m.index + m[0].length);
    const primeira = (resto.match(/^[a-z0-9]+/) || [""])[0];
    if (primeira && (cabecas.includes(primeira) || cabecas.includes(singular(primeira)))) return true;
    if (tipos.some((p) => new RegExp(`^${p}s?\\b`).test(resto))) return true;
    if (rx.lastIndex <= m.index) rx.lastIndex = m.index + 1;
  }
  return false;
}
function semAOrigem(t) {
  let s = String(t || "");
  for (const marca of ORIGEM_DO_PASSO.marcas) {
    const rx = new RegExp(marca.source, "g");
    let m;
    while ((m = rx.exec(s))) {
      const ini = m.index + m[0].length;
      const palavra = /\s*([a-z0-9]+)/y;
      palavra.lastIndex = ini;
      let fim = ini, n = 0, p;
      while (n < ORIGEM_DO_PASSO.palavras && (p = palavra.exec(s))) {
        if (ORIGEM_DO_PASSO.fim.has(p[1]) || RX_VOU.test(p[1])) break;
        fim = palavra.lastIndex; n++;
      }
      if (fim > ini) s = s.slice(0, ini) + s.slice(ini, fim).replace(/[^\n]/g, " ") + s.slice(fim);
      if (rx.lastIndex <= m.index) rx.lastIndex = m.index + 1;
    }
  }
  return s;
}

/* ---------------- O SÍTIO DE AGORA NÃO É DESTINO (13/11, a 20.ª sessão, T13) ----------------
   «procuro com cuidado, laje por laje e prateleira por prateleira, qualquer
   papel ou objeto escondido nesta sala», dentro do Arquivo Dourado, virou o
   cartão «Ir até a sala de leitura · 1 min»: o «procuro» é verbo de ir
   (RX_VOU), e «sala» casou o cômodo. O cartão do passo tomou o lugar do
   dado — e, com a busca dali já feita, também do «já revistaste» —, e a
   busca perdeu-se. «Nesta sala», «deste quarto», «aqui nesta cave» dizem o
   sítio ONDE o herói já está: o demonstrativo de perto aponta para aqui, e
   aqui não é para onde se vai. O que ele nomeia sai da disputa, com o
   mesmo tamanho, como a origem (semAOrigem): «a forja desta cidade»
   continua a ir à forja — sai só «desta cidade».
   `rx`: o demonstrativo, e o nome que ele aponta (uma palavra, e o «de X»
   que a complete: «nesta sala de leitura»). */
export const SITIO_DE_AGORA = Object.freeze({
  rx: /\b(?:aqui\s+)?(?:nest[ae]s?|dest[ae]s?|nisto|nisso)\s+[a-z0-9]+(?:\s+(?:de|do|da|dos|das)\s+[a-z0-9]+)?/g,
});
function semOSitioDeAgora(t) {
  return String(t || "").replace(new RegExp(SITIO_DE_AGORA.rx.source, "g"), (m) => m.replace(/[^\n]/g, " "));
}

/* A palavra do tipo `tipo` aparece, no texto CRU (com as maiúsculas), como
   cabeça de um nome próprio? Sem acento, com caixa. */
export const NOME_PROPRIO_DO_SITIO = { ligas: ["da", "do", "de", "das", "dos"] };
function tipoEmNomeProprio(texto, tipo) {
  const cru = String(texto == null ? "" : texto).normalize("NFD").replace(/[̀-ͯ]/g, "");
  const palavras = PALAVRAS_DO_TIPO[tipo] || [];
  const ligas = NOME_PROPRIO_DO_SITIO.ligas.join("|");
  return palavras.some((p) => {
    const cap = p.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return new RegExp(`(^|[^A-Za-z])${cap}s?\\s+(?:(?:${ligas})\\s+)?[A-Z]`).test(cru);
  });
}

/* Os nomes próprios de duas palavras ou mais no texto cru ("Posto da Baixa",
   "Serra do Bode"), cada um como a lista das suas palavras sem acento. Um
   pedaço do nome `nome` que casou só dentro de um destes, que tem palavra
   que o `nome` não tem, é o pedaço de outro sítio. */
function pedacoDeOutroNome(texto, nome) {
  const cru = String(texto == null ? "" : texto).normalize("NFD").replace(/[̀-ͯ]/g, "");
  const ligas = NOME_PROPRIO_DO_SITIO.ligas.join("|");
  const spans = cru.match(new RegExp(`[A-Z][a-z]+(?:\\s+(?:(?:${ligas})\\s+)?[A-Z][a-z]+)+`, "g")) || [];
  if (!spans.length) return false;
  const meus = new Set(pedacos(nome).map(singular));
  const t = norm(texto);
  const achados = pedacos(nome).filter((p) => RX_PEDACO(p).test(t)).map(singular);
  if (!achados.length) return false;
  const deOutro = spans.map((s) => pedacos(s).map(singular)).filter((ws) => ws.some((w) => !meus.has(w)));
  /* todo pedaço achado mora num nome de outro sítio, e não fora dele */
  return achados.every((p) => deOutro.some((ws) => ws.includes(p)) && !foraDosNomes(cru, p, spans));
}
/* o pedaço aparece também solto, fora de qualquer nome próprio? */
function foraDosNomes(cru, p, spans) {
  let resto = norm(cru);
  for (const s of spans) resto = resto.split(norm(s)).join(" ");
  return RX_PEDACO(p).test(resto);
}

/* ============================================================
   O QUE É PARTE DO LUGAR NÃO É OUTRO LUGAR (12/10, MM11 · 8.ª sessão, M21–M23)

   Nas Celas Trêmulas, a heroína desceu "a escada dos fundos … até onde dá
   para ver o poço", e o Cronista devolveu `lugar: "Poço de Silêncio"` — a
   masmorra a quatro horas dali, cujo nome tem a palavra "poço". No turno
   seguinte ("Examino o poço … Procuro o que as Celas escondem") disse
   "Alicerces de Silêncio", e o cabeçalho pôs a heroína noutra masmorra
   enquanto ela estava no subsolo da cadeia. Depois, "subo a escada de volta
   até a guarita" achou o TIPO `posto` pela palavra "guarita", e o sistema
   registou "AGORA estou no posto da estrada" — um arredor a 1,3 h da cidade.
   Dali em diante o ONDE, os preços e a economia da pauta foram do sítio
   errado (a chegada recusada, a viagem que não fechou, a cama sem preço).

   A regra: um SUBSTANTIVO COMUM que é parte de um lugar (`palavras`: o poço,
   a guarita, a cela, a porta, o balcão, a escada…) é parte do lugar onde o
   herói está, nunca outro sítio do mapa. Só um NOME de lugar — ou o lugar
   pedido pelo jogador com verbo de ir, pelo nome ou pelo tipo do prédio —
   muda o `lugar`. Em duas portas:
     · `lugarPedido` — a palavra de parte não é tipo de destino ("até a
       guarita" não é o posto da estrada);
     · `lerLugarDito` (`fontes`) — com o herói num lugar, o nome dito que
       só casa com o pedido por uma palavra de parte (o resto do nome nem
       está no pedido nem é do lugar onde ele está) é a IA a promover o
       substantivo a nome: `porque`. E o pedido que fala do lugar onde o
       herói está, sem dizer que sai dele nem nomear o sítio dito, deixa-o
       lá: `fica`. Os dois são "ignora": não move e não acusa. */
export const PARTE_DO_LUGAR = {
  palavras: ["poco", "pocos", "guarita", "guaritas", "cela", "porta", "portas", "portinhola", "balcao", "escada", "escadas", "degrau", "degraus",
    "corredor", "patio", "porao", "fundos", "parede", "paredes", "chao", "janela", "telhado", "umbral", "alcapao", "corda", "borda", "bordas", "fresta", "grade", "grades"],
  fontes: ["cronista", "mestre"],
  porque: "parteDoLugar",
  fica: "ficaAqui",
};
const RX_PARTE_DO_LUGAR = new RegExp(`\\b(${PARTE_DO_LUGAR.palavras.join("|")})\\b`, "g");
/* os pedaços do nome que casaram na frase são todos palavras de parte, e cada um
   vem na frase seguido de «de/do/da X» com X fora do nome (a parte de outro sítio) */
function parteDeOutro(alvo, nome) {
  const t = norm(alvo);
  const meus = pedacos(nome);
  const achados = meus.filter((p) => RX_PEDACO(p).test(t));
  if (!achados.length || !achados.every((p) => PARTE_DO_LUGAR.palavras.includes(p))) return false;
  return achados.every((p) => {
    const m = t.match(new RegExp(`\\b${singular(p)}s?\\s+d[aeo]s?\\s+([a-z]{3,})`));
    return !!m && !meus.includes(m[1]) && !meus.includes(singular(m[1]));
  });
}
const semAsPartes = (t) => String(t || "").replace(RX_PARTE_DO_LUGAR, (m) => " ".repeat(m.length));

/* VOLTAR TAMBÉM É IR (04/11, a 17.ª sessão, defeito 6). «Volto ao templo à
   procura do Godfrey» e «Volto à estalagem onde trabalha o Godfrey» ficaram
   em «Só a intenção»: RX_VOU só conhecia «volto para» e «retorno a», e a
   língua diz «volto ao», «volto à», «regresso à». O verbo de voltar seguido
   da preposição do destino é ir; o sítio ainda tem de casar pelo nome ou
   pelo tipo, como em qualquer ida. Só aqui, no passo a pé: as outras portas
   que leem RX_VOU (a estrada, o marco) ficam como estavam. Serve aos dois
   modos: é o leitor da frase. */
export const VOLTAR_A = Object.freeze({
  rx: /\b(volto|voltamos|regresso|regressamos|retorno|retornamos|torno|tornamos)\s+(a|ao|aos|as|para|pra)\b/,
  porque: "voltar a um sítio é ir a ele — o herói que «volta ao templo» sai daqui",
});
/* A IDA DECLARADA DO MESTRE VIVO (21/11, a quinta sessão jogada,
   o-mestre-vivo.md §25). Com a chave do Mestre vivo, a frase só é ordem de
   ir quando diz o verbo de ir (o de sempre, RX_VOU, a volta e a saída dos
   muros, mais os de `verbos`) — e nunca quando pergunta o caminho. A sessão
   viu «escalo a calha da casa ao lado até o telhado» virar «Ir até Casa do
   Calafate» (o «até» sozinho e o pedaço «casa») e «pergunto ao vendedor qual
   é o caminho para o posto da estrada» virar uma caminhada de 56 minutos (o
   «caminho» lido como verbo). Um mestre real responde à pergunta e deixa a
   escalada acontecer; quem anda é quem disse que vai. Sem a chave, nada
   disto é lido: lugarPedido segue igual.
   `pergunta`: a forma de perguntar o caminho (o «onde fica» de uma oração
   relativa — «vou até a praça onde fica o mercado» — não é pergunta, por
   isso o «onde» só conta com o ponto de interrogação, `interrogacao`). */
export const A_IDA_DECLARADA = Object.freeze({
  verbos: /\b(corro|corremos|viajo|viajamos|parto|partimos|saio para|saimos para|sigo para|seguimos para|vou-me|apresso-me|me apresso|disparo para)\b/,
  /* 04/12 (Pacote R, U8): o perguntar que cancela a ida é o do CAMINHO («pergunto qual é o caminho para o posto»),
     a mesma régua do prelúdio (PERGUNTA_DO_CAMINHO). «Vou até a Roda e pergunto ao Isen quem levou o livro» é ida: o
     verbo solto «pergunto» a cancelava aqui e não no envio, e o herói andava sem cartão (as duas portas divergiam) */
  pergunta: /\b((pergunt\w*|indag\w*)[^.!?]{0,40}\b(o caminho|como (se )?chega|onde fica)|qual (e|eh) o caminho|que caminho (eu )?(pego|tomo|sigo)|como (eu )?(chego|se chega|faco pra chegar|faco para chegar)|(me )?(indica|indique|ensina|ensine|mostra|mostre|diz|diga|aponta|aponte) o caminho)\b/,
  interrogacao: /\b(onde|aonde|como|qual)\b[^?]*\?/,
});
/* UMA PORTA PARA ANDAR (04/12, Pacote R, a 24.ª sessão, U8 e U9) — lida pelo prelúdio do envio
   (motor/preludio-do-turno.js#talvezAndarNaCidade):
   `aMesmaRegua`: com o Mestre vivo, o envio só anda com a régua do cartão (o verbo de ir declarado, aFraseMandaIr):
   a frase que o App não lê como ida («levo você até a Roda») não ganha cartão e não pode andar pela porta do envio;
   a que ele lê («Vou até a Roda e pergunto ao Isen…») anda nas duas, pela mesma régua;
   `naChegadaNaoAnda`: no turno em que a estrada acaba, a frase que pôs o herói nela não o leva outra vez
   para fora dos muros da cidade a que acabou de chegar (a chegada diz uma coisa só). */
export const UMA_PORTA_PARA_ANDAR = Object.freeze({ aMesmaRegua: true, naChegadaNaoAnda: true });
export function aFraseMandaIr(texto) {
  try {
    const cru = String(texto || "");
    const t = oDeclaradoDaIda(cru);
    if (!t.trim()) return false;
    const n = norm(cru);
    if (A_IDA_DECLARADA.pergunta.test(n) || A_IDA_DECLARADA.interrogacao.test(n)) return false;
    return SAIDA_DOS_MUROS.rx.test(t) || RX_VOU.test(t) || VOLTAR_A.rx.test(t) || A_IDA_DECLARADA.verbos.test(t);
  } catch { return false; }
}
/* ============================================================
   O NOME DA CIDADE NÃO É PEDAÇO DE SÍTIO; O POR ONDE NÃO É PARA ONDE
   (04/12, Pacote V do lote da 21.ª, a 25.ª sessão, V5)

   «…vamos sair de Rio escura agora, pela estrada de Casa clara» abriu «Ir
   até a casa de muda · 59 min», e «Ceridwen, chegamos a Casa clara. O que
   ainda falta…?», já em Casa clara, abriu o mesmo cartão: o nome de uma
   CIDADE casava com um SÍTIO por uma palavra comum («casa»). E «Lembro do que
   a Ondine me disse… e sigo pela praça» abriu um cartão para o mercado: o
   «pela praça» é por onde se anda, e não para onde.

   `cidades` (lugarPedido, o terceiro argumento): o nome inteiro de uma cidade
   que o mapa conhece sai da disputa, como a origem — quem nomeia a cidade fala
   da cidade (a de agora não é destino; outra é a estrada, das outras portas).
   `porOnde`: o que vem depois de «pelo/pela/por» é o caminho, e sai da
   disputa até a palavra que muda de rumo (a mesma `ORIGEM_DO_PASSO.fim`) —
   menos depois do verbo de passar e de entrar («passo pela forja», «entro
   pela porta da taverna») e do de procurar («procuro pelo ferreiro»), em que
   o «por» é o próprio objeto.
   `outros` (o terceiro argumento): os nomes dos sítios de OUTRAS cidades — o
   que a frase diz inteiro e só casa aqui por um pedaço é o de lá (a porta do
   lugar o leva a «Partir para» a cidade dele). */
export const O_NOME_NAO_E_PEDACO = Object.freeze({
  porOnde: /\b(?:pel[oa]s?|por)\s+/g,
  /* o verbo logo antes do «por» que faz dele o objeto, e não o caminho */
  porObjeto: /\b(?:passo|passamos|passar|passando|entro|entramos|entrar|entrando|procuro|procuramos|procurar|procurando|busco|buscamos|buscar|pergunto|perguntamos|perguntar|chamo|chamamos|chamar|espero|esperamos|esperar)\s*$/,
  palavras: 5,
  minimoDaCidade: 3,
});
const escRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function semAsCidades(t, cidades) {
  let s = String(t || "");
  for (const c of Array.isArray(cidades) ? cidades : []) {
    const n = norm(typeof c === "string" ? c : c && c.nome);
    if (n.length < O_NOME_NAO_E_PEDACO.minimoDaCidade) continue;
    s = s.replace(new RegExp(`\\b${escRx(n)}\\b`, "g"), (m) => m.replace(/[^\n]/g, " "));
  }
  return s;
}
function semOPorOnde(t) {
  let s = String(t || "");
  const rx = new RegExp(O_NOME_NAO_E_PEDACO.porOnde.source, "g");
  let m;
  while ((m = rx.exec(s))) {
    if (O_NOME_NAO_E_PEDACO.porObjeto.test(s.slice(0, m.index))) continue;
    const ini = m.index + m[0].length;
    const palavra = /[ \t]*([a-z0-9]+)/y;
    palavra.lastIndex = ini;
    let fim = ini, n = 0, p;
    while (n < O_NOME_NAO_E_PEDACO.palavras && (p = palavra.exec(s))) {
      if (ORIGEM_DO_PASSO.fim.has(p[1]) && n > 0) break;
      fim = palavra.lastIndex; n++;
    }
    if (fim > ini) s = s.slice(0, m.index) + s.slice(m.index, fim).replace(/[^\n]/g, " ") + s.slice(fim);
    if (rx.lastIndex <= m.index) rx.lastIndex = m.index + 1;
  }
  return s;
}
/* O SÍTIO PELO NOME, nunca pelo tipo (04/12, Pacote V, V3): entre os `lugares`
   (os de outras cidades: { nome, cidade }), o que a frase diz pelo NOME inteiro
   (sem o artigo) ou por dois pedaços dele. Uma palavra só nunca basta: «a
   taverna» de outra cidade não é pedida por quem diz «vou à taverna». */
export function oSitioPeloNome(texto, lugares = [], ctx = {}) {
  const c = ctx && typeof ctx === "object" ? ctx : {};
  const t = semAsCidades(norm(texto), c.cidades);
  let melhor = null, pontos = 0;
  for (const l0 of Array.isArray(lugares) ? lugares : []) {
    const l = typeof l0 === "string" ? { nome: l0 } : l0;
    if (!l || !l.nome) continue;
    const n = norm(l.nome).replace(/^(o|a|os|as)\s+/, "");
    const ps = pedacos(l.nome);
    const inteiro = n.length >= 4 && new RegExp(`\\b${escRx(n)}\\b`).test(t);
    const achados = ps.filter((p) => RX_PEDACO(p).test(t)).length;
    if (!inteiro && !(ps.length >= 2 && achados >= 2)) continue;
    const p = (inteiro ? 100 : 0) + achados;
    if (p > pontos) { pontos = p; melhor = l; }
  }
  return melhor ? { ...melhor, inteiro: pontos >= 100 } : null;
}
export function lugarPedido(texto, lugares = [], ctx = {}) {
  const cx = ctx && typeof ctx === "object" ? ctx : {};
  /* MM14: só o que o herói declarou (ver `NAO_E_IDA`, acima) */
  const t = oDeclaradoDaIda(texto);
  if (!t.trim()) return null;
  const sai = SAIDA_DOS_MUROS.rx.test(t);
  /* MM15: a origem sai da disputa (ver `ORIGEM_DO_PASSO`, acima); 20.ª
     sessão: e o sítio de agora também (`SITIO_DE_AGORA`) */
  const alvo0 = semOSitioDeAgora(semAOrigem(t));
  const vai = RX_VOU.test(alvo0) || RX_ATE.test(alvo0) || VOLTAR_A.rx.test(alvo0) || (alvo0 !== t && rumoA(alvo0, (Array.isArray(lugares) ? lugares : []).map((l) => l && l.nome)));
  if (!sai && !vai) return null;
  /* 04/12 (Pacote V, V5): a cidade nomeada e o por onde saem da disputa (O_NOME_NAO_E_PEDACO) */
  const alvo = sai ? alvo0 : semOPorOnde(semAsCidades(alvo0, cx.cidades));
  /* MM14: na frase de saída só concorre o que fica lá fora */
  lugares = (Array.isArray(lugares) ? lugares : []).filter((l) => !sai || (l && l.onde === "arredores"));
  if (sai) {
    const fora = lugarPedido(t.replace(SAIDA_DOS_MUROS.rx, (m) => m.replace(/./g, " ")), lugares, cx);
    if (fora) return fora;
    if (SAIDA_DOS_MUROS.estrada.test(t)) return null;
    return { nome: SAIDA_DOS_MUROS.nome, tipo: SAIDA_DOS_MUROS.tipo, onde: "arredores", minutos: SAIDA_DOS_MUROS.minutos, saida: true };
  }
  /* o mais específico ganha: entre "a Forja" e "a Forja Velha", casa a que
     tem mais pedaços reconhecidos no texto.

     v9.58: MAS O NOME INTEIRO GANHA DE TUDO. Sem este degrau, "desço para o
     salão" perdia para "a sala dos fundos" — dois pedaços contra um, e o
     jogador que escreveu o nome exato de um lugar ia parar noutro. Quem
     escreveu o nome todo já disse qual é; contar pedaços ali é discutir com
     o jogador sobre o que ele acabou de dizer. */
  let melhor = null, pontos = 0;
  for (const l of lugares) {
    if (!l || !l.nome || !casaNome(alvo, l.nome)) continue;
    const inteiro = alvo.includes(norm(l.nome)) ? 100 : 0;
    /* E1: o pedaço que casou está dentro do nome próprio de OUTRO sítio
       ("Posto da Baixa" não é "o posto da estrada") — ver o tipo, abaixo */
    if (!inteiro && pedacoDeOutroNome(texto, l.nome)) continue;
    /* 22/11 (a décima terceira sessão do Mestre vivo, T13): «vou até o degrau da
       capela com Thalia» virou «Ir até Balcão do Degrau». O pedaço que casou é
       palavra de parte (PARTE_DO_LUGAR) e a frase diz de QUEM é a parte («o degrau
       DA CAPELA»), com uma palavra que o nome não tem: é a parte de outro sítio */
    if (!inteiro && parteDeOutro(alvo, l.nome)) continue;
    const p = inteiro + pedacos(l.nome).length;
    if (p > pontos) { pontos = p; melhor = l; }
  }
  /* 04/12 (Pacote V, V3): o sítio de outra cidade dito inteiro ganha do daqui que só casou por um pedaço */
  const deLa = () => { try { const o = oSitioPeloNome(alvo, cx.outros, { cidades: cx.cidades }); return !!(o && o.inteiro); } catch { return false; } };
  if (melhor && pontos < 100 && deLa()) return null;
  if (melhor) return melhor;
  if (deLa()) return null;
  /* O NOME GANHA DO TIPO, sempre: quem escreveu "Santuário das Cinzas" já
     disse qual é, e discutir com ele seria o mesmo erro do "salão" contra a
     "sala dos fundos". O tipo só entra quando nome nenhum casou. */
  /* E1 (12/10): O NOME PRÓPRIO DE OUTRO SÍTIO NÃO É TIPO. "Quando chegamos a
     Serra do Bode, vou direto ao Posto da Baixa" (6.ª sessão, M30): o Posto
     da Baixa é o local de outra cidade, nenhum lugar daqui casou pelo nome,
     e a palavra "posto" achou o arredor daqui — "o posto da estrada", com
     duas irmãs que ninguém pediu. Dois postos do mesmo sistema, e o herói no
     errado. A palavra de tipo que vem DENTRO de um nome próprio ("Posto da
     Baixa": maiúscula, e outra maiúscula logo a seguir, com ou sem "da/do")
     é esse sítio, não o tipo; aqui não há nada com esse nome. */
  /* 8.ª sessão (M23): a palavra de parte de um lugar não é tipo de destino
     (ver PARTE_DO_LUGAR, acima) */
  const tipos = tiposPedidos(semAsPartes(alvo)).filter((tp) => !tipoEmNomeProprio(texto, tp));
  if (!tipos.length) return null;
  const doTipo = lugares.filter((l) => l && tipos.includes(l.tipo));
  if (!doTipo.length) return null;
  /* DENTRO GANHA DE FORA, e é a regra que faz "vou à igreja" servir nas
     duas cidades: onde há templo, o templo; onde não há, a capela da
     encruzilhada, a quarenta minutos de caminhada. Quem diz "vou ao
     mercado" quer o da praça, não o entreposto do cinturão. */
  return doTipo.find((l) => l.onde === "comodo")
    || doTipo.find((l) => l.onde === "dentro")
    || doTipo[0];
}

export function garantirLugar(l) {
  if (!l || !l.nome) return null;
  return {
    nome: String(l.nome).slice(0, 60).trim(),
    cidade: String(l.cidade || "").slice(0, 60).trim(),
    /* v9.58: DE QUE PRÉDIO este lugar é um cômodo. Vazio quando o lugar é o
       prédio inteiro — que é o caso de quase tudo. Sem este campo o quarto de
       cima da taverna e a taverna eram o mesmo tipo de coisa, e "desço para o
       salão" não tinha para onde descer. */
    dentroDe: String(l.dentroDe || "").slice(0, 60).trim(),
    distancia: DISTANCIAS[l.distancia] ? l.distancia : "arredores",
    desde: Number.isFinite(l.desde) ? l.desde : 0,
    /* v9.118: onde este lugar fica, de verdade. `null` num save antigo é o
       normal e é honesto — o lugar existe, o ponto ainda não foi ancorado. */
    coord: garantirCoord(l.coord),
  };
}

export function definirLugar(nome, { cidade = "", dia = 0, distancia = null, dentroDe = "", ancora = null, coord = null } = {}) {
  /* sem distância declarada, o NOME decide — quem chama não deveria precisar
     saber se "o segundo andar da torre" é uma escada ou uma caminhada */
  const d = distancia || distanciaPorTexto(nome);
  /* a coordenada pronta ganha da âncora: quem já sabe o ponto exato — o
     arredor que o jogador nomeou — não deve receber um sorteado por cima */
  return garantirLugar({ nome, cidade, dia, dentroDe, distancia: d, desde: dia, coord: garantirCoord(coord) || pontoDoLugar(nome, ancora, d) });
}

/* O mesmo lugar de novo não é um lugar novo: evita reanunciar a cada
   turno em que o Mestre repete o nome. */
/* MM14 (30/09): SEM O ARTIGO. Na sessão de prova (T42) o sistema pôs a
   heroína "n'O Sino Calado" e o Mestre, no mesmo turno, mandou
   `lugar_atual: "Sino Calado"` — o mesmo lugar, dito sem artigo. Aqui eram
   dois lugares, e o segundo, sem casar com os locais da cidade, caiu na
   régua do texto e virou "FORA DA CIDADE, nos arredores de Foz do Meio":
   a taverna saiu dos muros por um turno e voltou no seguinte. */
const semArtigoL = (s) => norm(s).replace(/^(o|a|os|as)\s+/, "").trim();
export function ehOMesmoLugar(a, b) {
  if (!a || !b) return !a && !b;
  return semArtigoL(a.nome) === semArtigoL(b.nome);
}

/* ============================================================
   "ARREDORES" SÓ FORA DOS MUROS (30/09, MM14 · o lugar)

   Quando o Mestre nomeia um lugar (`lugar_atual`), o App só sabia dizer
   "dentro" se o nome fosse, letra a letra e com o artigo, um local da
   cidade; tudo o resto caía em `distanciaPorTexto`, que na dúvida diz
   arredores. Na sessão de prova "o galpão do cais" — dentro dos muros, a
   dez minutos da taverna — virou "nos arredores (ir e voltar leva
   HORAS)", e "Sino Calado" sem artigo virou "FORA DA CIDADE". E o
   crime da MM10 e o baú do ermo leem essa distância.

   A régua passa a ser do SÍTIO e não da palavra: o nome é comparado sem
   artigo com os locais e os cômodos daqui (dentro), com os arredores e as
   masmorras do mundo (arredores); depois a palavra que só pode ser
   interior (`RX_DENTRO`) ou só pode ser campo (`RX_FORA_DOS_MUROS`); e na
   dúvida, o lado dos muros em que o herói JÁ está. Um lugar sem nome
   conhecido, nomeado por quem narra enquanto o herói anda pela cidade, é
   da cidade. `ctx`: { locais, comodos, arredores, masmorras, foraDosMuros }
   — listas de nomes ou de objetos com `nome`. */
export const RX_FORA_DOS_MUROS = /\b(fazenda|sitio|quinta|granja|moinho|azenha|bosque|floresta|mata|matagal|estrada|trilha|gruta|caverna|colina|monte|serra|rio|riacho|lago|lagoa|pantano|charco|ponte|acampamento|ruina|ruinas|torre caida|mina|minas|pedreira|salinas|pomar|olival|vinha|vinhedo|charneca|vale|clareira|ermo|arredores|fora dos muros|lado de fora)\b/;
export function distanciaNaCidade(nome, ctx = {}) {
  const o = ctx && typeof ctx === "object" ? ctx : {};
  const n = semArtigoL(nome);
  if (!n) return o.foraDosMuros ? "arredores" : "dentro";
  const palavrasL = (s) => ` ${norm(s).replace(/[^a-z0-9]+/g, " ").trim()} `;
  const nomeDe = (x) => semArtigoL(x && typeof x === "object" ? x.nome : x);
  const casa = (lista) => (Array.isArray(lista) ? lista : []).some((x) => {
    const k = nomeDe(x);
    return !!k && (k === n || (k.length > 3 && palavrasL(n).includes(palavrasL(k))));
  });
  if (casa(o.locais) || casa(o.comodos)) return "dentro";
  if (casa(o.arredores) || casa(o.masmorras)) return "arredores";
  if (RX_DENTRO.test(norm(nome))) return "dentro";
  if (RX_FORA_DOS_MUROS.test(norm(nome))) return "arredores";
  return o.foraDosMuros ? "arredores" : "dentro";
}

/* ============================================================
   UMA VERSÃO DO LUGAR POR TURNO (30/09, MM14 · o lugar)

   Na sessão de prova (T42) a mesma mensagem ao Narrador levou "[LUGAR —
   RECUSADO] … continuo LÁ [no galpão]" e "[MOVIMENTO — REGISTRADO] …
   AGORA estou no Sino Calado". A recusa nasceu no fim do turno anterior
   (o Mestre tirou-a do galpão ao fugir da masmorra) e ficou na nota à
   espera do turno seguinte; o movimento deste turno juntou-se-lhe. Duas
   verdades sobre onde se está, e o Narrador escolhe a que lhe apetece.

   Os envelopes de lugar dizem todos a mesma coisa — onde eu estou agora —
   e por isso só o ÚLTIMO vale: o que o sistema decidiu depois é o que o
   sistema decidiu. Os outros saem da nota antes de ela subir. */
export const ENVELOPES_DE_LUGAR = [
  "[LUGAR — RECUSADO PELO SISTEMA]",
  "[MOVIMENTO — REGISTRADO PELO SISTEMA]",
  "[CORREÇÃO DE LUGAR — REGISTRO DO SISTEMA]",
];
export function umSoLugar(nota) {
  const s = String(nota == null ? "" : nota);
  const linhas = s.split("\n");
  const deLugar = linhas.map((l, i) => (ENVELOPES_DE_LUGAR.some((e) => l.trimStart().startsWith(e)) ? i : -1)).filter((i) => i >= 0);
  if (deLugar.length <= 1) return s;
  const fica = deLugar[deLugar.length - 1];
  return linhas.filter((_, i) => i === fica || !deLugar.includes(i)).join("\n");
}

/* Um "lugar" que na verdade é a própria cidade não é sublocal nenhum —
   é o herói em casa, e registrar isso criaria um fantasma que o rodapé
   passaria a defender contra a realidade. */
export function ehAPropriaCidade(nome, cidade) {
  const n = norm(nome), c = norm(cidade);
  if (!n || !c) return false;
  if (n === c) return true;
  /* "em Baixo Brumoso", "a cidade de Baixo Brumoso": não acrescentam lugar
     nenhum ao que já é a cidade. Já "a fazenda de Jessa" acrescenta. */
  return n.replace(/^(em|na|no|a cidade de|a vila de|o povoado de|o vilarejo de)\s+/, "").trim() === c;
}

/* Os nomes vêm da ficção com artigo colado ("a fazenda de Jessa"), e
   "em a fazenda" saiu feio na tela no primeiro teste. A contração é
   burra de propósito: só resolve o artigo inicial, que é o caso real. */
/* v9.100: e o INDEFINIDO também. "Você monta acampamento uma estalagem em
   Forte do Vigia" foi o que apareceu na tela quando o sítio do
   acampamento passou por aqui: o mapa devolve "uma estalagem em X", "um
   refúgio aliado em X", e a contração só conhecia "a" e "o". A regra do
   português é a mesma dos dois lados — em+uma=numa, em+um=num —, e as
   quatro linhas de baixo são a mesma burrice deliberada das quatro de
   cima. Ordem importa: "as" antes de "a", "uma" antes de "um", senão o
   prefixo curto casa primeiro e come a palavra errada. */
export function comEm(nome) {
  const s = String(nome || "").trim();
  if (/^as\s+/i.test(s)) return `n${s.replace(/^as\s+/i, "as ")}`;
  if (/^os\s+/i.test(s)) return `n${s.replace(/^os\s+/i, "os ")}`;
  if (/^a\s+/i.test(s)) return `n${s.replace(/^a\s+/i, "a ")}`;
  if (/^o\s+/i.test(s)) return `n${s.replace(/^o\s+/i, "o ")}`;
  if (/^umas\s+/i.test(s)) return `n${s.replace(/^umas\s+/i, "umas ")}`;
  if (/^uns\s+/i.test(s)) return `n${s.replace(/^uns\s+/i, "uns ")}`;
  if (/^uma\s+/i.test(s)) return `n${s.replace(/^uma\s+/i, "uma ")}`;
  if (/^um\s+/i.test(s)) return `n${s.replace(/^um\s+/i, "um ")}`;
  return `em ${s}`;
}

/* A mesma burrice deliberada para "de": "o quarto de cima de O Javali
   Cambaleante" foi o que apareceu na primeira passada. */
export function comDe(nome) {
  const s = String(nome || "").trim();
  if (/^as\s+/i.test(s)) return `d${s.replace(/^as\s+/i, "as ")}`;
  if (/^os\s+/i.test(s)) return `d${s.replace(/^os\s+/i, "os ")}`;
  if (/^a\s+/i.test(s)) return `d${s.replace(/^a\s+/i, "a ")}`;
  if (/^o\s+/i.test(s)) return `d${s.replace(/^o\s+/i, "o ")}`;
  /* e o INDEFINIDO fica de fora deste: "duma estalagem" é português
     correto e não é o português que se fala nesta mesa. Cai no `de ` de
     baixo, que já dizia "de uma estalagem" — que é o certo aqui. */
  return `de ${s}`;
}

/* v9.142: e o terceiro irmão, que faltava. "Você propôs um acordo a A
   Ordem do Vácuo" foi o que a diplomacia pôs na tela na primeira passada —
   os nomes das potências vêm com artigo colado, como os dos lugares. A
   mesma burrice deliberada: só o artigo inicial, "as" antes de "a". */
export function comA(nome) {
  const s = String(nome || "").trim();
  if (/^as\s+/i.test(s)) return `à${s.replace(/^as\s+/i, "s ")}`;
  if (/^os\s+/i.test(s)) return `ao${s.replace(/^os\s+/i, "s ")}`;
  if (/^a\s+/i.test(s)) return `à${s.replace(/^a\s+/i, " ")}`;
  if (/^o\s+/i.test(s)) return `ao${s.replace(/^o\s+/i, " ")}`;
  return `a ${s}`;
}

/* ---------------- A CONTRAÇÃO NO MEIO DA FRASE (MM14, 30/09) ----------------
   Os três irmãos de cima resolvem o artigo quando se sabe onde o nome
   entra. `contrair` é o quarto, para a frase já montada: os nomes da base
   nascem com artigo ("A Confraria do Juramento", "o casarão") e, encaixados
   num molde, dão "de o casarão", "Chegar a a torre caída", "em A Porta
   Aberta" — o que a prova jogada de MM13 viu numa missão do Mestre.

   Nasceu em `abertura.js` (MM13) só com de, por e em; muda-se para aqui,
   ao lado de comEm/comDe/comA, porque a regra é do português e não da
   abertura: as tramas e as etapas das missões precisam dela, e uma segunda
   cópia seria a segunda régua. Ganhou a linha do "a" (ao, à, aos, às).

   A mesma burrice deliberada: só preposição solta seguida de artigo solto.
   A preposição não pode vir colada a letra nem a hífen — "leva-a a casa" é
   o pronome da ênclise, não a preposição. A maiúscula do começo da frase
   passa à contração ("De o" → "Do"). */
export const CONTRACOES = {
  de: { o: "do", a: "da", os: "dos", as: "das" },
  por: { o: "pelo", a: "pela", os: "pelos", as: "pelas" },
  em: { o: "no", a: "na", os: "nos", as: "nas" },
  a: { o: "ao", a: "à", os: "aos", as: "às" },
};
const RX_CONTRACAO = new RegExp(`(?<![\\p{L}\\-])(${Object.keys(CONTRACOES).join("|")}) (o|a|os|as) `, "giu");
export function contrair(frase) {
  return String(frase == null ? "" : frase).replace(RX_CONTRACAO, (m, p, art) => {
    const c = (CONTRACOES[p.toLowerCase()] || {})[art.toLowerCase()];
    if (!c) return m;
    const cap = p.charAt(0) !== p.charAt(0).toLowerCase();
    return `${cap ? c.charAt(0).toUpperCase() + c.slice(1) : c} `;
  });
}

export function textoDoLugar(l) {
  if (!l) return "";
  const d = distanciaDe(l.distancia);
  return `${l.nome}${l.cidade ? ` (${d.rotulo} de ${l.cidade})` : ""}`;
}

/* A linha do rodapé. É aqui que a mentira virava teleporte, então é
   aqui que a verdade precisa ser mais firme do que em qualquer outro
   lugar do prompt. */
export function linhaDeLugar(l) {
  if (!l) return "";
  const d = distanciaDe(l.distancia);
  /* v9.54: um andar de torre não é "fora da cidade" — pode estar no meio
     dela. A frase de sempre defendia o herói de ser teleportado de volta; a
     de dentro defende a mesma coisa dizendo a verdade sobre onde ele está. */
  if (d.dentro) {
    return `${comEm(l.nome)}${l.dentroDe ? `, dentro ${comDe(l.dentroDe)}` : ""}${l.cidade ? `, dentro de ${l.cidade}` : ""} — e este é um lugar INTERNO: ${d.volta}. Eu não estou no salão principal nem na rua, e você NÃO me tira daqui: só eu decido descer, sair ou passar para outro cômodo, e só quando eu escrever isso. Toda cena acontece AQUI.`;
  }
  return `FORA DA CIDADE, ${comEm(l.nome)}${l.cidade ? ` — ${d.rotulo} de ${l.cidade}, ${d.volta}` : ""}. Eu NÃO estou na cidade e você NÃO me devolve a ela: só eu decido voltar, e só quando eu escrever isso. Enquanto eu não disser, toda cena acontece AQUI, inclusive as horas que passam, o que espero e o que vigio.`;
}

export function resumoLugarPrompt(l, cidade) {
  if (!l) return "";
  const d = distanciaDe(l.distancia);
  return `ONDE EU ESTOU: ${l.nome}${l.dentroDe ? `, um cômodo ${comDe(l.dentroDe)}` : ""}${l.cidade ? `, ${d.dentro ? "dentro de" : `${d.rotulo} de`} ${l.cidade}` : ""}.
- Este lugar é REAL e o sistema o guarda entre turnos. A lista de locais e de gente da cidade abaixo é o que existe LÁ, não aqui: use-a como o mundo ao redor, não como a cena.
- ${d.volta.charAt(0).toUpperCase() + d.volta.slice(1)} — ${d.dentro ? "nunca transforme sair de um cômodo numa expedição, e nunca cobre horas por uma escada." : "nunca transforme a volta numa viagem de dias."}
- Se eu esperar, vigiar, dormir ou deixar o tempo passar, isso acontece AQUI. Faça o mundo vir até mim: ${d.dentro ? "quem sobe a escada, o que se ouve pelo assoalho, a porta que range" : "quem aparece na estrada, o que se ouve ao longe, o que cai na armadilha"}.
- Só saio daqui quando EU escrever que saio.`;
}

/* ---------------- O CÃO DE GUARDA ----------------
   Função pura sobre o texto, roda antes de o jogador ver. Morde só o
   caso que doeu de verdade: o sistema tem um lugar registrado, a
   narrativa põe o herói de volta na cidade, e o jogador NÃO pediu isso.

   A régua é estreita de propósito. Mencionar a cidade não é voltar
   para ela ("o rumor de Baixo Brumoso ficou para trás" é cor, não
   deslocamento), e falso positivo custa uma chamada e uma cena. */
const VERBOS_DE_VOLTA = [
  "de volta a", "de volta à", "de volta para", "devolve voce a", "devolve voce à", "devolve voce para",
  "retorna a", "retorna à", "retorna para", "voce retorna", "voce volta", "volta a", "volta à",
  "chega a", "chega à", "chega em", "voce chega", "reencontra as ruas", "cruza os portoes de",
  "as portas de", "entra em", "esta de volta",
];
const PEDIDOS_DE_VOLTA = [
  "volto", "voltar", "retorno", "retornar", "de volta", "regresso", "sigo para a cidade",
  "vou para a cidade", "vou a cidade", "vou à cidade", "parto de volta", "deixo a", "saio d",
];

/* O que o JOGADOR escreveu, sem os turnos que o SISTEMA disparou.

   Sem esta limpeza o cão de guarda se desarmava sozinho: quando o jogador
   clica em "12h", quem viaja como mensagem é o envelope [PASSAR O TEMPO],
   e dentro dele está escrito "NÃO me leve de volta à cidade" — uma
   PROIBIÇÃO que o detector lia como pedido. O sistema mandando não fazer
   algo não pode contar como o jogador pedindo para fazer.

   A marca é o colchete na PRIMEIRA posição: todo envelope abre com um
   cabeçalho entre colchetes, e o que o jogador digita nunca abre assim.
   Tirar colchetes de dentro do texto não bastaria — o envelope é
   "[CABEÇALHO] seguido de instrução solta", e a instrução é o problema. */
export function falaDoJogador(texto) {
  const t = String(texto || "").trimStart();
  return t.startsWith("[") ? "" : t.trim();
}

/* MM14 (30/09): DUAS FRASES DA SESSÃO DE PROVA, ao contrário uma da outra.
   "Saio pelo portão" (T18) não contava como sair — a lista só tinha "saio
   d…" —, e o Mestre foi recusado por tirar a heroína do cais. E "Para que
   toca o sino assim, aqui em Foz do Meio?" (T43) contava como voltar à
   cidade, porque o nome da cidade estava na frase. Agora lê-se só o que o
   herói declarou (a pergunta não pede nada), "saio" é sair, e o nome da
   cidade só é pedido de volta com um verbo de ir ao lado. */
const RX_SAIO = /\b(saio|saimos|vou embora|vamos embora)\b/;
export function pediuParaVoltar(textoDoJogador, cidade) {
  const cru = falaDoJogador(textoDoJogador);
  if (!cru) return false;
  const t = oDeclaradoDaIda(cru);
  if (!t.trim()) return false;
  if (PEDIDOS_DE_VOLTA.some((p) => t.includes(norm(p)))) return true;
  if (RX_SAIO.test(t)) return true;
  const c = norm(cidade);
  return !!c && t.includes(c) && (RX_VOU.test(t) || RX_ATE.test(t));
}

/* ============================================================
   O "CIDADE" DO CRONISTA NÃO É UM PASSO (30/09, MM15 · o lugar)

   O Cronista é pedido, a cada turno, a dizer onde a heroína ficou — e as
   suas instruções (v9.39, de quando o único lugar nomeado era o de FORA
   dos muros) mandam-no dizer "a palavra exata cidade" quando ela está
   dentro dela. Numa taverna, ela está dentro da cidade: o Cronista
   obedece e diz "cidade". O App lia essa palavra como "voltei à cidade",
   e como a jogadora não tinha pedido para sair, respondia ao Narrador com
   "[LUGAR — RECUSADO] Você me tirou de onde eu estava…". Na segunda
   sessão de prova, **quatro recusas falsas em dez respostas** (T5, T6, T9,
   T10) — uma acusação a quem nada fez, numa pauta que tem teto —, e à
   quinta (T10) a negação "não saio do balcão" passou por pedido e a saída
   falsa entrou: "De volta a Runa do Poço — O Último Gomo fica para trás".

   A regra, por quem diz:
   - o CRONISTA só lê; o "cidade" dele, com a heroína num lugar DENTRO dos
     muros (um prédio, um cômodo), não diz nada de novo — ela já está na
     cidade. Ignora-se, em silêncio. Fora dos muros (a fazenda, o lado de
     fora dos portões), "cidade" continua a ser o que era: uma volta, que
     só passa se ela a pediu (é o teleporte que a v9.39 existe para
     impedir);
   - o MESTRE, com o `lugar_atual`, age: a recusa dele fica como era
     (v9.48), dentro e fora.
   E, dos dois lados, pedir para sair só conta se o pedido não a trouxe
   PARA AQUI no mesmo turno ("saio do Último Gomo e vou ao Fundo do Poço"
   pede para sair do Último Gomo, não do Fundo do Poço onde ela chegou);
   e o nome do sítio de onde ela acabou de sair não a leva de volta. */
export const QUEM_DIZ_O_LUGAR = {
  /* a palavra combinada para "voltei para dentro dela" (era do App, v9.48) */
  voltou: /^(cidade|na cidade|a cidade|de volta|dentro da cidade)$/i,
  cronista: { dentroDosMuros: "ignora", foraDosMuros: "recusa", sitioNovoAoLonge: "soComPedido" },
  mestre: { dentroDosMuros: "recusa", foraDosMuros: "recusa", sitioNovoAoLonge: "novo" },
};

/* ============================================================
   O MESMO SÍTIO, DITO DE OUTRA FORMA (11/10, 4.ª sessão de prova, nº 1)

   A heroína chegou pela estrada à boca da "Muralha Quebrada de Silêncio" —
   o lugar registado com o nome e o ponto da masmorra, a 21 km de Rio
   Cinzento. O Mestre narrou "o forte se agiganta", e o Cronista, que lê a
   narração, devolveu `lugar: "forte da Muralha Quebrada"`. Era um nome que
   não casava letra a letra com o da boca, e por isso virou um sítio NOVO:
   ancorado na cidade, "nos arredores de Rio Cinzento", a 2,8 km dela. O
   herói foi teletransportado vinte quilómetros para trás sem dar um passo,
   e dali "entro na Muralha" passou a ser uma ida de 22 km — três vezes, 36 h
   de relógio, e uma masmorra errada no fim (`mente/mm11-sessao-4.md`).

   Duas regras, as duas só LONGE (`distancias`: a meio dia ou mais, onde
   está a boca de uma masmorra — dentro dos muros "a botica da Rua dos
   Retalhos" é outro sítio da "Rua dos Retalhos", e lá vale a régua de
   sempre):

   1) O NÚCLEO DO NOME. O núcleo é o nome sem artigo até ao primeiro
      conector ("Muralha Quebrada" em "Muralha Quebrada de Silêncio"); com
      menos de `palavrasMinimas` palavras, é o nome inteiro sem conectores
      ("fortaleza brasas"). Se o núcleo de um aparece, palavra a palavra e
      seguido, no outro, é o mesmo sítio: não move e não acusa. Uma palavra
      só nunca basta — "forte" está em metade dos nomes do mundo.
   2) O CRONISTA NÃO MUDA O HERÓI DE SÍTIO AO LONGE. Ele só lê; um nome lido
      na prosa não traz ponto nenhum, e o ponto que `definirLugar` lhe dá é
      o da cidade — o teletransporte. Lá fora, um sítio novo dito por ele só
      vale quando o pedido do jogador o levou até lá (`sitioNovoAoLonge`).
   ============================================================ */
export const NUCLEO_DO_NOME = {
  distancias: ["perto"],
  palavrasMinimas: 2,
  conectores: ["de", "da", "do", "das", "dos", "d"],
};
const palavrasDoSitio = (nome) => norm(nome).replace(/^(o|a|os|as)\s+/, "").split(/[^a-z0-9]+/).filter(Boolean);
function nucleoDoNome(nome) {
  const ps = palavrasDoSitio(nome);
  const corte = ps.findIndex((p) => NUCLEO_DO_NOME.conectores.includes(p));
  const cabeca = corte === -1 ? ps : ps.slice(0, corte);
  return cabeca.length >= NUCLEO_DO_NOME.palavrasMinimas ? cabeca : ps.filter((p) => !NUCLEO_DO_NOME.conectores.includes(p));
}
/* O núcleo do dono (`agulha`, tirado de `dono`) aparece seguido no
   `palheiro`? E o que vem DEPOIS dele no palheiro não contradiz o resto do
   dono: "Santuário Cego de Silêncio" e "Santuário Cego de Raízes" partilham
   o núcleo e são dois sítios — cada um tem o seu complemento, e eles
   diferem. "forte da Muralha Quebrada" não tem complemento nenhum depois do
   núcleo: não contradiz "de Silêncio". */
const contemSeguido = (palheiro, agulha, dono) => {
  if (agulha.length < NUCLEO_DO_NOME.palavrasMinimas || agulha.length > palheiro.length) return false;
  const resto = dono.slice(agulha.length);
  for (let i = 0; i + agulha.length <= palheiro.length; i++) {
    if (!agulha.every((p, k) => palheiro[i + k] === p)) continue;
    const depois = palheiro.slice(i + agulha.length);
    if (depois.length && resto.length && depois.join(" ") !== resto.join(" ")) continue;
    return true;
  }
  return false;
};
/* "forte da Muralha Quebrada" e "Muralha Quebrada de Silêncio" são o mesmo
   sítio? (o núcleo de um, inteiro e seguido, no outro; lixo é não) */
export function mesmoSitioPeloNome(a, b) {
  if (!a || !b || typeof a !== "string" || typeof b !== "string") return false;
  const sem = (n) => palavrasDoSitio(n).filter((p) => !NUCLEO_DO_NOME.conectores.includes(p));
  const nb = nucleoDoNome(b), na = nucleoDoNome(a);
  /* o dono só tem resto quando o núcleo é a cabeça (o nome inteiro não tem) */
  const donoB = nb.length < sem(b).length && sem(b).slice(0, nb.length).join(" ") === nb.join(" ") ? sem(b) : nb;
  const donoA = na.length < sem(a).length && sem(a).slice(0, na.length).join(" ") === na.join(" ") ? sem(a) : na;
  return contemSeguido(sem(a), nb, donoB) || contemSeguido(sem(b), na, donoA);
}

/* ============================================================
   NA CENA DO SISTEMA, O LUGAR DITO NÃO MOVE NEM ACUSA (05/10, MM16 nº 4)

   Na terceira sessão de prova (`mente/mm11-sessao-3.md`, defeito 4) o
   "[LUGAR — RECUSADO PELO SISTEMA]" voltou 12 vezes em 30 respostas, todas
   dentro da masmorra e da luta — e nenhuma era verdade. O registo das 69
   chamadas diz o que veio em cada uma:

   · 1 ao abrir a masmorra (chamada 22 → 24): o MESTRE mandou
     `lugar_atual: null` na resposta a "entro na Nave de Ferro" — ele leu
     bem: o herói deixou o posto. Mas o lugar vigente ainda era "o posto da
     estrada" (fora dos muros), a frase não dizia "saio", e a regra do
     Mestre fora dos muros é recusar: "Você me tirou de onde eu estava — o
     posto da estrada". O Mestre obedeceu e devolveu o herói à fogueira.
   · 11 nas 14 respostas da luta (chamadas 36 a 68): o Mestre não mandou
     lugar nenhum. Foi o CRONISTA, que a cada turno lê a narração e diz
     onde o herói ficou — e dizia, certo, "câmara das correntes", o MESMO
     lugar que já estava registado. O App recusava tudo o que chegava com
     uma luta aberta (v9.48), antes de olhar se era o mesmo sítio: "Você
     mudou o meu lugar no meio de um combate". Uma acusação por cada turno
     de luta, a quem não tinha mudado nada.

   A regra: dentro de uma LUTA ou de uma MASMORRA, o lugar é do sistema —
   o tabuleiro diz onde cada um está, em metros, e a planta diz em que sala
   se está. O lugar que a IA devolve por cima é IGNORADO, em silêncio, venha
   de quem vier: não move (o herói não sai da sala por um campo de texto) e
   não acusa (o Mestre não mudou nada; quem mudou foi o sistema). Sair de
   uma masmorra tem porta própria (`sairDaMasmorra`, o fim da luta do
   chefe), e nenhuma delas passa por aqui. A acusação continua a valer onde
   valia: numa cena livre, quando o Mestre de facto tirou o herói do sítio.

   A ordem das chaves é a ordem em que se olha (a luta primeiro: é ela que
   o `porque` nomeia quando as duas valem). */
export const LUGAR_NA_CENA_DO_SISTEMA = {
  luta: "ignora",
  masmorra: "ignora",
};

/* ============================================================
   O SÍTIO DO MARCO NÃO SE TROCA (MM-C · C0, 11/10 — a 6.ª sessão)

   "Caminhamos a noite inteira. Quando chegamos a Serra do Bode, vou direto
   ao Posto da Baixa e pergunto pelo Elmo" — e o Mestre pôs na curva "o
   posto da estrada", uma casa com duas irmãs que ninguém pediu; o Cronista
   leu-o, e o lugar do save passou a ser esse. "Encontrar Elmo" (o marco, no
   Posto da Baixa) não fechou em quatro respostas de conversa com ele.

   `ctx.doMarco` são os sítios dos marcos de pé (o `onde` de cada um). Duas
   regras, as duas só quando o nome DITO não é nenhum deles:
     · `pedido` — o jogador pediu para ir a um sítio de marco e a IA disse
       outro: vale o do pedido (o `nome` da resposta, com "novo");
     · `fica` — o herói JÁ está num sítio de marco e a IA diz outro sem o
       jogador o ter pedido: não move.
   O pedido do jogador para outro sítio continua a valer: o marco não
   prende ninguém, só não se deixa trocar por um nome inventado. */
export const LUGAR_DO_MARCO = {
  pedido: "pedidoDoMarco", fica: "sitioDoMarco",
  /* chegar também é ir: "chegamos ao Posto da Baixa" */
  chegar: /\b(chego|chegamos|chegar|seguimos|vamos|entramos|voltamos)\b/,
};
/* O pedido leva ao sítio do marco? Período a período, sem a pergunta. Não
   passa pela peneira inteira de propósito: na frase da sessão, o "Respondo
   que sim," da abertura apagava (`falaDita`) tudo o que vinha depois — a
   viagem de uma noite e a chegada ao Posto. Aqui o período que nomeia o
   sítio é que tem de ter o verbo, e não pode ser aquele de onde se sai. */
function pedeOSitio(pedido, nome) {
  const cru = falaDoJogador(pedido);
  const inteiro = semArtigoL(nome);
  if (!cru || !inteiro) return false;
  /* o nome INTEIRO: "o posto da estrada" não é pedido por "Posto da Baixa" */
  for (const p of cru.split(/(?<=[.!?\n])/)) {
    const t = norm(p);
    if (!t.trim() || /\?\s*$/.test(t) || !t.includes(inteiro)) continue;
    const alvo = semAOrigem(t);
    if (!alvo.includes(inteiro)) continue;
    if (RX_VOU.test(alvo) || RX_ATE.test(alvo) || LUGAR_DO_MARCO.chegar.test(alvo)) return true;
  }
  return false;
}

/* O pedido de hoje trouxe-a PARA este lugar? (o nome dele, fora da origem,
   com um verbo de ir) */
function pedidoTrazA(pedido, nome) {
  const cru = falaDoJogador(pedido);
  if (!cru || !nome) return false;
  const t = oDeclaradoDaIda(cru);
  const alvo = semAOrigem(t);
  const vai = RX_VOU.test(alvo) || RX_ATE.test(alvo) || /\b(volto|voltamos|regresso|retorno)\b/.test(alvo) || (alvo !== t && rumoA(alvo, [nome]));
  return vai && casaNome(alvo, nome);
}
/* O pedido de hoje disse que ela SAI deste lugar? (o nome dele só na origem) */
function pedidoDeixa(pedido, nome) {
  const cru = falaDoJogador(pedido);
  if (!cru || !nome) return false;
  const t = oDeclaradoDaIda(cru);
  const alvo = semAOrigem(t);
  /* o nome inteiro primeiro: "o Largo Faminto" e "o Arquivo Faminto"
     partilham meia palavra, e a meia palavra não diz de qual se sai */
  const n = semArtigoL(nome);
  if (n && t.includes(n)) return !alvo.includes(n);
  return casaNome(t, nome, true) && !casaNome(alvo, nome, true);
}

/* O que fazer com um lugar DITO — pelo Cronista (`fonte: "cronista"`) ou
   pelo Mestre (`"mestre"`) — com a heroína em `lugar`. Devolve `{ acao,
   porque }`, e `acao` é uma de:
     "novo"   — é o nome de um sítio: quem chama segue a régua de sempre;
     "nada"   — "cidade" sem lugar registado: já está onde é dito;
     "volta"  — a volta à cidade, pedida: apaga o lugar;
     "recusa" — tirou-a de onde está sem pedido: o envelope de recusa;
     "ignora" — não diz nada de novo: nem move nem acusa.
   MM16 nº 4: `ctx.luta` e `ctx.masmorra` (`true`, booleano) dizem que a
   cena é do sistema — aí tudo é "ignora" (`LUGAR_NA_CENA_DO_SISTEMA`), e o
   `porque` é a chave que valeu. O combate deixou de ficar com quem chama:
   a recusa de tudo, que o App fazia antes de perguntar, era a acusação
   falsa. */
/* O nome `dito` saiu de uma palavra de parte do pedido, ou o pedido deixa o
   herói no `lugar` onde está? Devolve a chave de PARTE_DO_LUGAR que vale,
   ou "". */
function parteDoLugarDita(pedido, dito, lugar) {
  const cru = falaDoJogador(pedido);
  if (!cru) return "";
  const t = oDeclaradoDaIda(cru);
  if (!t.trim()) return "";
  const doPedido = new Set(t.split(/[^a-z0-9]+/).filter(Boolean));
  const doLugar = new Set(palavrasDoSitio(lugar.nome));
  const doDito = palavrasDoSitio(dito).filter((p) => !NUCLEO_DO_NOME.conectores.includes(p) && !VAZIAS.has(p));
  if (!doDito.length) return "";
  /* o nome inteiro (sem artigo) no pedido: foi pedido pelo nome */
  const inteiro = semArtigoL(dito);
  if (inteiro && t.includes(inteiro)) return "";
  const partes = doDito.filter((p) => PARTE_DO_LUGAR.palavras.includes(p) && doPedido.has(p));
  const resto = doDito.filter((p) => !PARTE_DO_LUGAR.palavras.includes(p) && !doPedido.has(p) && !doLugar.has(p));
  if (partes.length && resto.length) return PARTE_DO_LUGAR.porque;
  /* o pedido fala do lugar onde está, não sai dele e não diz o sítio dito */
  if (!casaNome(t, dito) && casaNome(semAOrigem(t), lugar.nome, true) && !pedidoDeixa(pedido, lugar.nome)) return PARTE_DO_LUGAR.fica;
  return "";
}

export function lerLugarDito(dito, ctx) {
  const o = ctx && typeof ctx === "object" ? ctx : {};
  const lugar = o.lugar && typeof o.lugar === "object" && o.lugar.nome ? o.lugar : null;
  const cidade = String(o.cidade || "");
  const regra = QUEM_DIZ_O_LUGAR[o.fonte] || QUEM_DIZ_O_LUGAR.mestre;
  /* `null` é a volta do Mestre (o `lugar_atual: null` do LUGAR_PROMPT); o
     que não é texto nem nada não é lugar nenhum */
  if (dito != null && typeof dito !== "string") return { acao: "ignora", porque: "lixo" };
  for (const [cena, acao] of Object.entries(LUGAR_NA_CENA_DO_SISTEMA)) if (o[cena] === true) return { acao, porque: cena };
  const cru = String(dito == null ? "" : dito).trim();
  const eCidade = !cru || QUEM_DIZ_O_LUGAR.voltou.test(cru) || ehAPropriaCidade(cru, cidade);
  /* MM-C · C0: o sítio de um marco não se troca pelo que a IA inventa
     (ver LUGAR_DO_MARCO, abaixo) */
  const doMarco = (Array.isArray(o.doMarco) ? o.doMarco : []).filter((n) => typeof n === "string" && n.trim());
  if (!eCidade && doMarco.length && !doMarco.some((n) => ehOMesmoLugar({ nome: cru }, { nome: n }))) {
    const pedido = doMarco.find((n) => pedeOSitio(o.pedido, n));
    if (pedido && !pedeOSitio(o.pedido, cru)) return { acao: "novo", porque: LUGAR_DO_MARCO.pedido, nome: pedido };
    if (lugar && doMarco.some((n) => ehOMesmoLugar(lugar, { nome: n })) && !pedeOSitio(o.pedido, cru)) return { acao: "ignora", porque: LUGAR_DO_MARCO.fica };
  }
  if (!eCidade) {
    /* o sítio de onde ela acabou de sair não a leva de volta */
    if (lugar && !ehOMesmoLugar({ nome: cru }, lugar) && pedidoDeixa(o.pedido, cru)) return { acao: "ignora", porque: "origem" };
    /* 8.ª sessão (M21–M22): a parte do lugar não é outro lugar (ver
       PARTE_DO_LUGAR, acima) */
    if (lugar && PARTE_DO_LUGAR.fontes.includes(o.fonte) && !ehOMesmoLugar({ nome: cru }, lugar)) {
      const parte = parteDoLugarDita(o.pedido, cru, lugar);
      if (parte) return { acao: "ignora", porque: parte };
    }
    /* 4.ª sessão, nº 1: ao longe, o mesmo sítio por outro nome não move, e
       o Cronista não muda o herói de sítio sem o pedido (ver NUCLEO_DO_NOME) */
    if (lugar && NUCLEO_DO_NOME.distancias.includes(lugar.distancia) && !ehOMesmoLugar({ nome: cru }, lugar)) {
      if (mesmoSitioPeloNome(cru, lugar.nome)) return { acao: "ignora", porque: "mesmoSitio" };
      if (regra.sitioNovoAoLonge === "soComPedido" && !pedidoTrazA(o.pedido, cru)) return { acao: "ignora", porque: "longe" };
    }
    return { acao: "novo", porque: "nome" };
  }
  if (!lugar) return { acao: "nada", porque: "semLugar" };
  if (pediuParaVoltar(o.pedido, cidade) && !pedidoTrazA(o.pedido, lugar.nome)) return { acao: "volta", porque: "pedido" };
  const dentro = !!distanciaDe(lugar.distancia).dentro;
  const acao = dentro ? regra.dentroDosMuros : regra.foraDosMuros;
  return { acao, porque: dentro ? "dentroDosMuros" : "foraDosMuros" };
}

export function detectarVoltaForcada(narrativa, { lugar, cidade, pedidoDoJogador } = {}) {
  if (!lugar || !cidade) return null;
  const t = norm(narrativa);
  if (!t) return null;
  if (pediuParaVoltar(pedidoDoJogador, cidade)) return null;
  const c = norm(cidade);
  if (!t.includes(c)) return null;
  /* a cidade aparece — mas apareceu como DESTINO do herói?

     A cidade tem que vir COLADA no verbo, não a alguns caracteres dele. Com
     uma janela folgada, "um mensageiro chega a cavalo, vindo de Baixo
     Brumoso" mordia: o verbo era de chegada, mas quem chegava não era o
     herói. Exigir adjacência resolve sem lista de sujeitos. */
  const voltou = VERBOS_DE_VOLTA.some((v) => {
    const alvo = norm(v);
    let i = t.indexOf(alvo);
    while (i >= 0) {
      if (t.slice(i + alvo.length).replace(/^[\s,]+/, "").startsWith(c)) return true;
      i = t.indexOf(alvo, i + 1);
    }
    return false;
  });
  if (!voltou) return null;
  return { lugar: lugar.nome, cidade };
}

export function notaVoltaForcada(achado) {
  return `[CORREÇÃO DE LUGAR — REGISTRO DO SISTEMA] Você me devolveu a ${achado.cidade}, e eu não pedi para voltar. O SISTEMA registra que eu estou em ${achado.lugar}, fora da cidade, e continuo lá: eu não caminhei de volta, não anoiteci na estrada e não cheguei a portão nenhum. RETOME a cena EM ${achado.lugar.toUpperCase()} — o que se ouve daqui, o que se move no escuro, quem chega até aqui. Só eu decido voltar à cidade, e só quando eu escrever isso.`;
}

export const LUGAR_PROMPT = `ONDE O HERÓI ESTÁ (v9.39):
- Além das cidades e das viagens, existe um terceiro lugar: um ponto NOMEADO fora da cidade e perto dela — uma fazenda, um moinho, uma gruta, o acampamento onde a armadilha está armada.
- Quem regista onde o herói está é o sistema, pela frase dele e pela sua cena: diga o lugar pelo nome curto, como se diz em voz alta ("a fazenda de Jessa").
- Enquanto houver um lugar registrado, o herói ESTÁ nele. Não o devolva à cidade por conta própria — nem para passar o tempo, nem para dormir, nem para "reapresentar a cena". Esperar de tocaia é uma cena legítima e acontece onde a tocaia está.
- SAIR DE UM LUGAR É UM MOVIMENTO, e movimento é do jogador: o herói só volta à cidade quando ele próprio escreveu que sai.
- DENTRO DE UM COMBATE o lugar não muda, em hipótese nenhuma: enquanto a luta corre quem diz onde cada um está é o tabuleiro do sistema, em metros. Nada de arrastar o herói um andar acima entre dois golpes.
- Lugar assim NÃO é viagem: ir e voltar custa HORAS. Nunca invente dias de marcha para o que fica nos arredores — viagem de verdade tem sistema próprio e começa por outro caminho.`;

/* ============================================================
   A IDA QUE O SISTEMA NÃO FEZ (S7c, 17/11, a sessão jogada)

   «Sigo o rastro até Roda dos Punhos», com o herói em Doca Seca: o sistema
   não o moveu (o sítio não era um passo daqui), e o Narrador narrou a
   chegada — e deu, a seguir, a pista de outro esconderijo. A frase que
   declara ir ou seguir (o verbo de ir, o «até», o «atrás de», o rastro) e
   o herói que continua onde está: a pauta diz ao Narrador onde ele está.
   O lugar dito é SEMPRE o de agora, depois de o turno ter movido o que
   tinha a mover — logo a linha é verdade mesmo quando o passo aconteceu
   (o herói que chegou à forja «está na forja»: narrar a chegada lá é
   permitido; a outro sítio, não). Na estrada e na masmorra, nada: lá
   quem move é a viagem e a sala. Na luta, nada também: quem move é a
   luta (a fuga, o recuo), e a linha da ida tomava o lugar do QUEM na luta
   agora na pauta (17/11).

   aIdaSemOSistema(frase, { aqui, cidade, naEstrada, naMasmorra, naLuta }) →
     a linha do NÃO PODE, ou null
   ============================================================ */
export const A_IDA_SEM_O_SISTEMA = Object.freeze({
  atras: /\batras d[aeo]s?\b|\bno encalco\b/,
  linha: "narrar a chegada a outro lugar: estou em {aqui}, e daqui só saio quando o sistema me mover",
});
export function aIdaSemOSistema(frase, o) {
  try {
    const c = o && typeof o === "object" ? o : {};
    if (c.naEstrada || c.naMasmorra || c.naLuta) return null;
    const cru = String(frase || "");
    if (!cru.trim() || cru.trimStart().startsWith("[")) return null;
    const t = norm(cru);
    const aqui = String(c.aqui || "").trim() || String(c.cidade || "").trim();
    if (!aqui) return null;
    if (!RX_VOU.test(t) && !RX_ATE.test(t) && !VOLTAR_A.rx.test(t) && !A_IDA_SEM_O_SISTEMA.atras.test(t)) return null;
    return A_IDA_SEM_O_SISTEMA.linha.replace("{aqui}", aqui);
  } catch { return null; }
}
