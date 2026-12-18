/* ============================================================
   A SALA (v9.120) — dois jogadores no mesmo turno

   Este jogo sempre foi de mesa; o que faltava era a segunda cadeira.

   E ele já sabe quase tudo de que precisa para ter uma. O GRUPO existe
   desde o começo: companheiros andam junto, entram na iniciativa, agem em
   combate, têm ficha, poder e voz. O turno já é coletivo — o que muda com
   um segundo jogador não é a mecânica da cena, é QUEM decide o que aquele
   corpo faz. Um companheiro decidido por um humano é a mesma peça no
   tabuleiro, com outra mão em cima.

   Por isso este arquivo é pequeno. Ele não reimplementa nada: guarda
   quem está sentado, junta as duas ações num turno só e diz quando o
   turno está pronto para sair.

   ---------------- TRÊS DECISÕES ----------------

   1) UM ANFITRIÃO, E ELE MANDA. Não há árbitro neutro possível sem
      servidor: se os dois lados calculassem o turno, dois dados
      diferentes decidiriam a mesma rolagem, e o jogo teria duas
      verdades. Quem criou a sala é o dono do estado, chama o Mestre e
      manda o resultado. O convidado escreve o que faz e recebe o mundo.

   2) A ORDEM É FIXA: primeiro o jogador 1, depois o jogador 2, e só
      então o Mestre. Não é hierarquia — é o que permite ao segundo
      responder ao primeiro dentro do MESMO turno ("eu seguro a porta
      enquanto ela sobe"), que é a única coisa que uma mesa de verdade
      faz e uma mesa por revezamento não faz.

   3) A SALA NÃO SABE O QUE É REDE. Ela recebe e devolve objetos; quem
      os leva de um lado ao outro é `transporte.js`. Trocar o meio de
      transporte não deve tocar em uma linha daqui, e é assim que a sala
      de hoje (duas janelas na mesma máquina) vira a sala de amanhã sem
      reescrever a regra.
   ============================================================ */
import { sorteDaCasa } from "./semente.js";

export const LUGARES = 2;

/* Sem 0/O/1/I/5/S: o código é dito em voz alta, e um código que se
   confunde ao ser lido é um código que não serve.

   E sem K, W e Y desde 18/12/2026 (a sala a dois, lote F8: formas.md §«SA»
   §16.7; a decisão de quem rege, a-sala-a-dois-o-modelo.md §8.5). A tela
   soletra o código com uma palavra de mesa por letra («L de Lobo · P de
   Ponte»), e essas três letras não têm palavra boa em português. Ficam 27
   símbolos: 27^6 ≈ 387 milhões de códigos. A tabela das palavras é
   `SOLETRAR_O_CODIGO` (a-sala-na-tela.js). */
export const ALFABETO_DO_CODIGO = "ABCDEFGHJLMNPQRTUVXZ2346789";
export const CODIGO_TAM = 6;
/* As três letras que saíram continuam LIDAS: uma sala aberta antes da troca
   vive até 24 horas, e o aparelho que a lembra (ou o amigo com o código na
   mão) tem de continuar a entrar. Nenhum código NOVO as tem. */
export const LETRAS_SO_LIDAS = "KWY";
const LIDAS = ALFABETO_DO_CODIGO + LETRAS_SO_LIDAS;

export function novoCodigo(rnd = sorteDaCasa) {
  let s = "";
  for (let i = 0; i < CODIGO_TAM; i++) s += ALFABETO_DO_CODIGO[Math.floor(rnd() * ALFABETO_DO_CODIGO.length)];
  return s;
}

/* Aceita o que o jogador digitar: minúsculo, com espaço, com hífen. O que
   ele tem na mão é um papel ou uma mensagem, não um formulário.

   E NÃO CORRIGE LETRA. A primeira versão trocava O por Q e 1 por J, "para
   ajudar" — mas o alfabeto já foi escolhido para não ter essas letras, e
   uma troca silenciosa transforma um erro de digitação num código VÁLIDO e
   errado: o jogador entra numa sala que não é a do amigo e não entende por
   quê. Melhor recusar e deixar redigitar. */
export function normalizarCodigo(c) {
  return [...String(c || "").toUpperCase()].filter((x) => LIDAS.includes(x)).join("").slice(0, CODIGO_TAM);
}

export function codigoValido(c) {
  const s = String(c || "");
  return s.length === CODIGO_TAM && [...s].every((x) => LIDAS.includes(x));
}

/* ---------------- A CATRACA ----------------
   Todo campo que alguém lê é normalizado aqui e entregue por quem chama.
   `lugares` tem tamanho fixo: uma cadeira vazia é `null`, e é preciso que
   ela exista para o jogador 2 continuar sendo o jogador 2 depois de sair
   e voltar. */
export function garantirSala(m) {
  const o = m && typeof m === "object" ? m : {};
  const lugares = [];
  for (let i = 0; i < LUGARES; i++) lugares.push(garantirLugar((o.lugares || [])[i]));
  return {
    codigo: codigoValido(o.codigo) ? o.codigo : "",
    /* o id de quem criou a sala. É ele que chama o Mestre e manda o mundo. */
    anfitriao: String(o.anfitriao || "").slice(0, 40),
    lugares,
    turno: garantirTurno(o.turno),
    /* sobe a cada estado que o anfitrião manda: o convidado descarta o que
       chegar fora de ordem, que é o que a rede faz de vez em quando */
    versao: Math.max(0, Math.round(Number(o.versao) || 0)),
  };
}

function garantirLugar(l) {
  if (!l || !l.id) return null;
  return {
    id: String(l.id).slice(0, 40),
    nome: String(l.nome || "").slice(0, 60),
    /* a ficha inteira do personagem daquele jogador, quando ele já a fez */
    ficha: l.ficha && typeof l.ficha === "object" ? l.ficha : null,
    /* visto pela última vez: quem fecha a aba não some da cadeira na hora */
    visto: Math.max(0, Math.round(Number(l.visto) || 0)),
  };
}

export function garantirTurno(t) {
  const o = t && typeof t === "object" ? t : {};
  const acoes = {};
  for (const [k, v] of Object.entries(o.acoes || {})) {
    const txt = String(v == null ? "" : v).trim().slice(0, 2000);
    if (k && txt) acoes[String(k).slice(0, 40)] = txt;
  }
  return { numero: Math.max(0, Math.round(Number(o.numero) || 0)), acoes };
}

/* ---------------- O CÓDIGO É UM ENDEREÇO, NÃO UM SORTEIO DO JOGO (SA1, 17/12/2026) ----------------
   A sala nascia com `novoCodigo(sorteDaCasa)` — e a sorte da casa, numa página
   recém-aberta, parte sempre da MESMA semente (src/semente.js, SEMENTE_DA_CASA):
   todo anfitrião que abria o jogo e criava uma sala recebia o mesmo código
   (a bancada da sala viu LPBJ2C em todas as corridas). Duas mesas que nunca se
   viram caíam na mesma caixa do Redis, a ler os recados uma da outra.

   Determinismo por semente é a lei do que o JOGO decide — o dado, o mundo, o
   encontro —, porque a mesma semente tem de dar a mesma história. O código da
   sala não é história: é um endereço, como o id de quem senta, e tem de ser
   diferente em cada aparelho. Sai da sorte do sistema (`crypto`), e a semente
   continua a valer para quem a passa (a suíte prova o alfabeto com ela). */
export function sorteDoEndereco() {
  try {
    const c = globalThis.crypto;
    if (c && typeof c.getRandomValues === "function") {
      /* quatro bytes viram um número em [0,1); Uint8Array e não Uint32Array porque
         é o tipo que os varredores de nome sem dono já conhecem do ambiente */
      const u = new Uint8Array(4);
      c.getRandomValues(u);
      return (((u[0] << 24) >>> 0) + (u[1] << 16) + (u[2] << 8) + u[3]) / 4294967296;
    }
  } catch { /* sem crypto: o relógio, abaixo */ }
  /* sem crypto (ambiente velho): o relógio de alta resolução misturado, nunca a semente fixa */
  const agora = (typeof performance !== "undefined" && performance.now ? performance.now() : 0) + Date.now();
  const x = Math.sin(agora * 12.9898 + sorteDaCasa() * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* ---------------- SENTAR E LEVANTAR ---------------- */

export function criarSala({ codigo, anfitriao, nome = "", rnd = sorteDoEndereco }) {
  const cod = codigoValido(codigo) ? codigo : novoCodigo(rnd);
  const m = garantirSala({ codigo: cod, anfitriao });
  return sentarNaSala(m, { id: anfitriao, nome }).sala;
}

/* Ela se chama SENTAR e não ENTRAR porque `masmorras.js` já tem um
   `entrarNaSala` desde sempre, e lá sala é câmara de covil. Duas funções
   com o mesmo nome e sentidos diferentes é como se perde uma hora achando
   por que o herói foi parar numa cripta ao aceitar um convite.

   Idempotente pelo id: reentrar não abre uma cadeira nova, e é isso que
   faz recarregar a página não custar o lugar de ninguém. */
export function sentarNaSala(sala, { id, nome = "", quando = 0 }) {
  const m = garantirSala(sala);
  if (!id) return { ok: false, motivo: "sem identificação", sala: m };
  const jaEm = m.lugares.findIndex((l) => l && l.id === id);
  if (jaEm >= 0) {
    const lugares = m.lugares.slice();
    lugares[jaEm] = { ...lugares[jaEm], nome: nome || lugares[jaEm].nome, visto: quando };
    return { ok: true, sala: { ...m, lugares }, assento: jaEm };
  }
  const vago = m.lugares.findIndex((l) => !l);
  if (vago < 0) return { ok: false, motivo: "a sala está cheia", sala: m };
  const lugares = m.lugares.slice();
  lugares[vago] = garantirLugar({ id, nome, visto: quando });
  return { ok: true, sala: { ...m, lugares }, assento: vago };
}

export function sairDaSala(sala, id) {
  const m = garantirSala(sala);
  return { ...m, lugares: m.lugares.map((l) => (l && l.id === id ? null : l)) };
}

export function assentoDe(sala, id) {
  return garantirSala(sala).lugares.findIndex((l) => l && l.id === id);
}

export function ocupados(sala) {
  return garantirSala(sala).lugares.filter(Boolean);
}

/* A ficha entra na cadeira, não numa lista à parte: é dela que sai o nome
   na tela, o grupo do começo e a ordem das ações. */
export function sentarFicha(sala, id, ficha) {
  const m = garantirSala(sala);
  const i = assentoDe(m, id);
  if (i < 0) return m;
  const lugares = m.lugares.slice();
  lugares[i] = { ...lugares[i], ficha: ficha && typeof ficha === "object" ? ficha : null, nome: (ficha && ficha.nome) || lugares[i].nome };
  return { ...m, lugares };
}

export function todosProntos(sala) {
  const oc = ocupados(sala);
  return oc.length >= LUGARES && oc.every((l) => l.ficha && l.ficha.nome);
}

/* ---------------- O TURNO A DUAS MÃOS ---------------- */

export function porAcao(sala, id, texto) {
  const m = garantirSala(sala);
  if (assentoDe(m, id) < 0) return m;
  const txt = String(texto || "").trim();
  if (!txt) return m;
  return { ...m, turno: garantirTurno({ ...m.turno, acoes: { ...m.turno.acoes, [id]: txt } }) };
}

export function acaoDe(sala, id) {
  return garantirSala(sala).turno.acoes[id] || "";
}

/* v9.124: `quemFalta` e `salaCheia` saíram. A faixa da vez mostra linha por
   linha quem já escreveu e quem não, com o texto inteiro de quem escreveu —
   ela responde melhor do que uma lista de nomes, e depois dela as duas
   ficaram sem leitor nenhum na fonte. Regra exportada que só as provas usam
   é regra sem dono. */

export function turnoCompleto(sala) {
  const m = garantirSala(sala);
  const oc = ocupados(m);
  return oc.length > 0 && oc.every((l) => !!m.turno.acoes[l.id]);
}

/* As duas ações viram UM pedido, na ordem das cadeiras. O rótulo com o nome
   é o que permite ao Narrador saber de quem é cada corpo — sem ele, duas
   frases em primeira pessoa viram uma pessoa só com duas vontades. */
export function textoDoTurno(sala) {
  const m = garantirSala(sala);
  const partes = [];
  m.lugares.forEach((l, i) => {
    if (!l) return;
    const a = m.turno.acoes[l.id];
    if (!a) return;
    partes.push(`[JOGADOR ${i + 1} — ${l.nome || `cadeira ${i + 1}`}] ${a}`);
  });
  return partes.join("\n");
}

export function limparTurno(sala) {
  const m = garantirSala(sala);
  return { ...m, turno: garantirTurno({ numero: m.turno.numero + 1, acoes: {} }) };
}

/* ---------------- O QUE ATRAVESSA O FIO ----------------
   Um recado é sempre {tipo, de, sala?, carga?}. Enumerados aqui porque um
   protocolo espalhado em strings soltas é o mesmo problema dos sinais do
   Mestre antes de existir uma lista: quem lê não sabe o que pode chegar. */
export const RECADOS = {
  ola: "ola",           // convidado → anfitrião: cheguei, este é o meu id
  sala: "sala",         // anfitrião → todos: como está a sala agora
  ficha: "ficha",       // convidado → anfitrião: minha ficha ficou pronta
  acao: "acao",         // convidado → anfitrião: o que eu faço neste turno
  estado: "estado",     // anfitrião → todos: o mundo depois do turno
  saiu: "saiu",         // qualquer um: estou saindo
  /* v9.221 (D4): o duelo pega emprestado o carteiro da mesa — a carta leva
     um codigo de ficha ou um selo de resultado, nunca o mundo. Quem le e a
     tela do Duelo, com canal proprio; a mesa de campanha ignora o tipo. */
  duelo: "duelo",
};
/* ---------------- A PORTA QUE NINGUÉM ABRE (SA1, 17/12/2026) ----------------
   Quem digitava um código sem ninguém do outro lado ficava em «Sentando à
   mesa…» para sempre: sem aviso, sem saber se errou uma letra ou se o amigo
   ainda não abriu. Não há como distinguir os dois (a sala só existe na rota
   depois do primeiro recado do anfitrião), e prometer a diferença seria
   mentir — então a tela diz o que se sabe: ninguém respondeu, e o que fazer.
   O anfitrião responde ao «cheguei» na espiada seguinte dele (até 6 s quieto,
   15 s com a aba escondida); o prazo cobre a escondida com folga. */
export const A_PORTA_DA_SALA = Object.freeze({
  semRespostaMs: 20000,
  semResposta: "Ninguém respondeu a este código ainda. Confira as seis letras com quem criou a sala — ou espere mais um pouco, se ela acabou de abrir.",
});

export function recadoValido(r) {
  return !!r && typeof r === "object" && Object.values(RECADOS).includes(r.tipo) && !!r.de;
}

/* ---------------- O QUE O MESTRE PRECISA SABER ----------------
   Curto de propósito, e só entra quando há de fato dois na sala: numa
   campanha de um jogador este bloco seria uma regra sobre gente que não
   existe. */
export function envelopeDaSala(sala) {
  const oc = ocupados(garantirSala(sala));
  if (oc.length < 2) return "";
  const nomes = oc.map((l, i) => `${i + 1}) ${l.nome}`).join(" · ");
  return `[SALA DE DOIS — DO SISTEMA] Nesta campanha há DOIS personagens de jogador: ${nomes}. Os dois estão no mesmo grupo e vivem a mesma cena. Cada turno chega com as duas ações marcadas por [JOGADOR 1] e [JOGADOR 2]: resolva as DUAS, na ordem em que vieram, e deixe a segunda reagir à primeira quando fizer sentido. Nenhum dos dois é coadjuvante — não resuma um para narrar o outro, não decida por nenhum deles, e não faça um agir sem que o jogador dele tenha escrito. O mundo responde aos dois.`;
}

/* Curto ao osso, e atrás de porta: numa campanha de um jogador este bloco
   seria uma regra sobre gente que não existe. O envelope da abertura diz o
   resto uma vez; o que precisa ser lembrado em TODO turno é só isto — não
   jogar por quem não escreveu.
   30/09: e, com a narração na segunda pessoa, o nome antes do "você" —
   com dois heróis na cena, "você" sozinho não diz de quem é o corpo. A
   linha pagou-se com a etiqueta de versão do título, que o Narrador não lia. */
export const SALA_PROMPT = `MESA DE DOIS:
- [JOGADOR 1] e [JOGADOR 2] são duas pessoas reais na mesma cena. Resolva as DUAS ações, na ordem, e deixe a segunda alcançar a primeira.
- NUNCA decida por um deles nem o faça agir num turno em que ele não escreveu: quem ficou parado, ficou parado.
- O nome antes do "você": "Lia, você vê…".`;
