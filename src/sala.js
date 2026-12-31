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

   2) CADA FRASE TEM DONO, E O MESTRE LÊ NA ORDEM EM QUE CHEGARAM
      (22/12/2026, pacote D da sala a dois; a decisão 2 de
      mente/lancamento/a-sala-a-dois-o-modelo.md §7). Até aqui a ordem era
      a das cadeiras e as duas frases iam coladas, resolvidas como se
      fossem do herói de quem abriu a mesa. Agora há duas ordens, e cada
      uma tem a sua razão:
        · a de LEITURA é a de chegada (a ordem das chaves de
          `turno.acoes`): quem escreveu depois leu o primeiro e pode
          responder-lhe no mesmo turno ("eu seguro a porta enquanto ela
          sobe"), que é o que uma mesa de verdade faz;
        · a de RESOLUÇÃO é outra: a frase de quem entrou resolve-se
          PRIMEIRO, com a ficha e a bolsa do herói dele
          (a-vez-do-segundo-heroi.js), e só depois a de quem abriu segue
          pelo caminho de sempre. Quando os dois gastam a mesma última
          coisa, vale a de quem entrou, e a recusa do outro sai dita na tela.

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
    /* SA-A (18/12/2026): a presença. `saiuEm` é quando chegou o «saiu» desta
       cadeira (o menu ou a aba fechada); um `visto` mais novo desfaz — é o
       `ola` de quem recarregou. `dispensado` é o «seguir sem» de quem abriu:
       {turno, ateVoltar}. `voltouNoTurno`: o turno em que a cadeira voltou de
       um «saiu». Campos da sala, que vive no protocolo e na memória — nada
       disto entra no save; a versão antiga os ignora. */
    saiuEm: Math.max(0, Math.round(Number(l.saiuEm) || 0)),
    /* a hora do «saiu» no relógio de QUEM saiu (`em` do recado): um recado que ele
       escreveu antes de se despedir e que chega depois não o traz de volta */
    saiuEmDele: Math.max(0, Math.round(Number(l.saiuEmDele) || 0)),
    dispensado: garantirDispensa(l.dispensado),
    voltouNoTurno: Number.isFinite(Number(l.voltouNoTurno)) && l.voltouNoTurno != null ? Math.max(0, Math.round(Number(l.voltouNoTurno))) : null,
  };
}

function garantirDispensa(d) {
  if (!d || typeof d !== "object") return null;
  return { turno: Math.max(0, Math.round(Number(d.turno) || 0)), ateVoltar: !!d.ateVoltar };
}

export function garantirTurno(t) {
  const o = t && typeof t === "object" ? t : {};
  const acoes = {};
  for (const [k, v] of Object.entries(o.acoes || {})) {
    const txt = String(v == null ? "" : v).trim().slice(0, 2000);
    if (k && txt) acoes[String(k).slice(0, 40)] = txt;
  }
  /* SA-E: a espera do cartão. Só existe enquanto um cartão de quem entrou segura o
     turno; sem ela, o turno é o objeto de sempre (as mesmas duas chaves) */
  const espera = garantirEspera(o.espera, acoes);
  return { numero: Math.max(0, Math.round(Number(o.numero) || 0)), acoes, ...(espera ? { espera } : {}) };
}

function garantirEspera(e, acoes) {
  if (!e || typeof e !== "object" || !e.para || !e.chave) return null;
  const tipo = O_CARTAO_DA_SALA.tipos.includes(e.tipo) ? e.tipo : O_CARTAO_DA_SALA.tipos[0];
  const para = String(e.para).slice(0, 40);
  /* o cartão de quem entrou nasce da frase dele: sem a frase no turno, não há o que segurar.
     O pedido ao herói do outro é a exceção — quem decide é o dono da coisa, e a frase é de quem pede */
  if (tipo !== "pedido" && !acoes[para]) return null;
  return {
    para, tipo,
    chave: String(e.chave).slice(0, 120),
    resumo: String(e.resumo || "").trim().slice(0, O_CARTAO_DA_SALA.tetoDoResumo),
    de: String(e.de || para).slice(0, 40),
  };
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
    /* SA-A: sentar de novo é voltar. O `visto` novo desfaz o «saiu» (recarregar
       não é sair), e quem voltava de um «saiu» ganha um turno de «voltou» */
    const antes = lugares[jaEm];
    const voltou = antes.saiuEm > 0 && antes.saiuEm >= antes.visto;
    lugares[jaEm] = { ...antes, nome: nome || antes.nome, visto: voltou ? Math.max(quando, antes.saiuEm + 1) : quando, voltouNoTurno: voltou ? m.turno.numero : antes.voltouNoTurno };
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
  /* SA-A: a cadeira que quem abriu dispensou conta como parada (neste turno,
     ou até a volta); e é preciso ao menos uma ação de verdade — dois parados
     não fazem turno */
  return oc.length > 0 && oc.every((l) => !!m.turno.acoes[l.id] || estaParado(m, l)) && oc.some((l) => !!m.turno.acoes[l.id])
    /* SA-E: o cartão segura o turno dos dois, como no solo segura o de um */
    && !m.turno.espera;
}

/* ---------------- O CARTÃO AO DONO (SA-E, 24/12/2026) ----------------
   Quando a frase de quem entrou pede confirmação (o preço que ele não disse, a ida
   que leva a mesa, o pedido ao herói do outro), quem abriu a mesa — o motor — compõe
   o cartão e manda-o pelo recado `proposta`. Só o dono o vê com botões; o outro lê
   «está decidindo». O clique do dono volta como `escolha`, e é quem abriu que aplica.
   Enquanto isso, `turno.espera` segura o turno: ele parte quando as duas ações têm
   fim (fato, recusa ou clique). Tudo aqui é da sala (protocolo e memória): o save não
   muda, e a versão antiga ignora o campo. */
export const O_CARTAO_DA_SALA = Object.freeze({
  /* o que o dono pode responder: o «sim» do botão e o «agora não» que devolve a frase */
  escolhas: Object.freeze(["sim", "reescrever"]),
  /* troca: o preço que ele não disse · lugar: a ida que leva a mesa · pedido: ele pede ao herói do outro */
  tipos: Object.freeze(["troca", "lugar", "pedido"]),
  /* o resumo que o outro lê («comprar uma corda»): uma linha */
  tetoDoResumo: 90,
});

/* a chave de um cartão: o turno, o dono, e a frase — a escolha que chega com outra é velha */
export function aChaveDoCartao(sala, para, frase) {
  const m = garantirSala(sala);
  const f = String(frase || "").trim();
  let h = 0;
  for (let i = 0; i < f.length; i++) h = (h * 31 + f.charCodeAt(i)) >>> 0;
  return `${m.turno.numero}|${String(para || "")}|${h.toString(36)}`;
}

/* os cartões cujo verbo leva o nome de um item como o catálogo o escreve («Comprar 2 × Tochas»): no meio da frase da sala
   a primeira letra dele é miúda. Só a primeira: o nome próprio que vem dentro («Lâmina de Kolvar») fica como é */
const COM_ITEM_NO_VERBO = Object.freeze(["compra", "pagar", "venda", "escambo"]);
const oItemNaFrase = (v) => v.replace(/(^\S+ |, | por )((?:\d+ × )?)(\p{Lu})/gu, (_, a, n, l) => a + n + l.toLowerCase());
/* o resumo que o outro lê: o verbo do cartão, com a primeira letra miúda («comprar uma corda») */
export function oResumoDoCartao(cartao) {
  const c = cartao && typeof cartao === "object" ? cartao : {};
  const dito = String(c.verbo || c.frase || "").trim().replace(/\s+/g, " ");
  if (!dito) return "";
  const v = c.verbo && COM_ITEM_NO_VERBO.includes(c.tipo) ? oItemNaFrase(dito) : dito;
  const r = v.charAt(0).toLowerCase() + v.slice(1);
  return r.length > O_CARTAO_DA_SALA.tetoDoResumo ? r.slice(0, O_CARTAO_DA_SALA.tetoDoResumo - 1).trimEnd() + "…" : r;
}

/* o cartão passa a segurar o turno. Só de quem está sentado; um de cada vez */
export function porEspera(sala, { para, chave, tipo, resumo, de } = {}) {
  const m = garantirSala(sala);
  if (!para || !chave || assentoDe(m, para) < 0 || m.turno.espera) return m;
  const turno = garantirTurno({ ...m.turno, espera: { para, chave, tipo, resumo, de } });
  return turno.espera ? { ...m, turno } : m;
}

/* a escolha que chegou vale? Do dono do cartão, com a chave e o turno de agora */
export function aEscolhaVale(sala, r) {
  const m = garantirSala(sala);
  const e = m.turno.espera;
  if (!e || !r || typeof r !== "object") return false;
  return r.tipo === RECADOS.escolha && r.de === e.para && String(r.chave || "") === e.chave
    && Number(r.turno) === m.turno.numero && O_CARTAO_DA_SALA.escolhas.includes(r.escolha);
}

/* o cartão sai do turno. «reescrever» devolve a vez a quem escreveu: a frase dele sai do
   turno, e o turno espera a nova (não conta para ele). No pedido, «reescrever» é o dono
   que não dá — a frase é de quem pediu, e fica */
export function fecharEspera(sala, escolha) {
  const m = garantirSala(sala);
  const e = m.turno.espera;
  if (!e) return m;
  const acoes = { ...m.turno.acoes };
  if (escolha === O_CARTAO_DA_SALA.escolhas[1] && e.tipo !== "pedido") delete acoes[e.para];
  return { ...m, turno: garantirTurno({ numero: m.turno.numero, acoes }) };
}

/* Escrever outra frase com um cartão à espera, como no solo: a frase nova leva a proposta que
   esperava. De quem decide o seu cartão, a frase antiga sai com ele; de quem pediu ao outro, o
   pedido cai. Quem tinha de responder a um pedido e escreve outra coisa não deu (`naoDeu`: a
   espera continua, e quem abriu a fecha como recusa). */
export function porAcaoComCartao(sala, id, texto) {
  const m = garantirSala(sala);
  const e = m.turno.espera;
  if (!e || !String(texto || "").trim()) return { sala: porAcao(m, id, texto), naoDeu: false };
  if (e.tipo === "pedido" && e.para === id) return { sala: porAcao(m, id, texto), naoDeu: true };
  const base = e.para === id ? fecharEspera(m, "reescrever") : e.de === id ? fecharEspera(m, "sim") : m;
  return { sala: porAcao(base, id, texto), naoDeu: false };
}

/* o recado `proposta` que chega a um aparelho: só o dono o abre. O cartão de outro dono, o de um
   turno que já passou e o que veio vazio são ignorados (null) */
export function oCartaoQueChega(r, eu, sala) {
  if (!r || typeof r !== "object" || r.tipo !== RECADOS.proposta || !eu || r.para !== eu || !r.chave) return null;
  if (!(Number(r.turno) >= garantirSala(sala).turno.numero)) return null;
  const c = r.cartao;
  return c && typeof c === "object" && c.verbo ? { ...c, daSala: String(r.chave), turno: Number(r.turno) } : null;
}

/* o que esta cadeira está decidindo (a linha que o outro lê); "" quando nada */
export function oQueADuplaDecide(sala, id) {
  const e = garantirSala(sala).turno.espera;
  return e && id && e.para === id ? e.resumo : "";
}

/* ---------------- A PRESENÇA (SA-A, 18/12/2026) ----------------
   Fechar a aba não mandava nada, `visto` não era atualizado por ninguém e o
   turno exigia as duas ações: quem ficava sozinho ficava preso, sem saber que
   o outro tinha ido. Agora cada aparelho dá sinal de vida, quem fecha a aba
   avisa, e quem abriu a mesa pode seguir sem o outro, sabendo o preço.

   · `pulsoMs`: cada aparelho manda `RECADOS.pulso` quando fica este tempo sem
     mandar nada. Com a espia quieta (até 6 s, transporte.js#A_ESPIA) o sinal
     chega ao outro em até ~14 s, abaixo do prazo.
   · `semRespostaMs`: sem nenhum recado há este tempo, a cadeira está «sem
     resposta» (formas.md §«SA» §5: «sem sinal há 20 s ou mais»).
   Quem mede é o lado que recebe, com o relógio dele: o anfitrião mede o
   convidado, o convidado mede o anfitrião — nenhum relógio cruza o fio. */
export const A_PRESENCA = Object.freeze({ pulsoMs: 8000, semRespostaMs: 20000 });

/* o que o Narrador lê no lugar da ação de quem ficou parado (uma linha do
   turno, e só quando há dispensa: não é bloco do prompt) */
export const FICA_PARADO = "(não escreveu neste turno: fica parado)";

/* o sinal de vida: chegou recado desta cadeira agora */
/* `emDele`: a hora em que ELE escreveu o recado, no relógio dele. A bancada da
   sala achou a corrida: quem fecha a aba ainda grava e publica o mundo no mesmo
   `pagehide`, e esse mundo, mais pesado, chega à rota DEPOIS da despedida — e
   desfazia o «saiu». Só se comparam horas do mesmo relógio (as dele). */
export function marcarVisto(sala, id, quando, emDele = 0) {
  const m = garantirSala(sala);
  const i = assentoDe(m, id);
  const q = Math.max(0, Math.round(Number(quando) || 0));
  if (i < 0 || !q) return m;
  const lugares = m.lugares.slice();
  const l = lugares[i];
  const e = Math.max(0, Math.round(Number(emDele) || 0));
  if (e && l.saiuEmDele && e <= l.saiuEmDele) return m;
  const voltou = l.saiuEm > 0 && l.saiuEm >= l.visto && q > l.saiuEm;
  lugares[i] = { ...l, visto: Math.max(l.visto, q), voltouNoTurno: voltou ? m.turno.numero : l.voltouNoTurno };
  return { ...m, lugares };
}

/* chegou o «saiu» desta cadeira: ela continua sentada (o lugar é dela, e o
   `ola` da volta a devolve), mas a mesa sabe que ela foi */
export function marcarSaida(sala, id, quando, emDele = 0) {
  const m = garantirSala(sala);
  const i = assentoDe(m, id);
  const q = Math.max(0, Math.round(Number(quando) || 0));
  if (i < 0 || !q) return m;
  const lugares = m.lugares.slice();
  lugares[i] = { ...lugares[i], saiuEm: Math.max(q, lugares[i].visto), saiuEmDele: Math.max(0, Math.round(Number(emDele) || 0)) };
  return { ...m, lugares };
}

/* A sala que chega de quem abriu é a dele, e nela a presença DELE é a que ele
   sabe de si (nenhuma). Quem a recebe guarda o que mediu daquela cadeira. */
export function guardarAPresenca(nova, velha, id) {
  const n = garantirSala(nova);
  const i = assentoDe(n, id);
  const antes = garantirSala(velha).lugares.find((l) => l && l.id === id);
  if (i < 0 || !antes) return n;
  const lugares = n.lugares.slice();
  lugares[i] = { ...lugares[i], visto: Math.max(lugares[i].visto, antes.visto), saiuEm: antes.saiuEm, saiuEmDele: antes.saiuEmDele };
  return { ...n, lugares };
}

const saiu = (l) => l.saiuEm > 0 && l.saiuEm >= l.visto;

/* por cadeira: ligado · sem resposta (há N ms) · saiu (há N ms). Sem `agora`,
   ninguém julga silêncio: quem não saiu está ligado. */
export function aPresenca(sala, agora) {
  const m = garantirSala(sala);
  const a = Number.isFinite(Number(agora)) && agora != null ? Number(agora) : null;
  return ocupados(m).map((l) => {
    if (saiu(l)) return { id: l.id, nome: l.nome, estado: "saiu", ha: a == null ? 0 : Math.max(0, a - l.saiuEm), desde: l.saiuEm };
    if (a != null && l.visto > 0 && a - l.visto >= A_PRESENCA.semRespostaMs) return { id: l.id, nome: l.nome, estado: "semResposta", ha: a - l.visto, desde: l.visto };
    return { id: l.id, nome: l.nome, estado: "ligado", ha: 0, desde: l.visto };
  });
}

/* a cadeira está parada neste turno? (dispensada para ele, ou até voltar e
   ainda fora) */
export function estaParado(sala, lugar) {
  const m = garantirSala(sala);
  const l = lugar && typeof lugar === "object" ? m.lugares.find((x) => x && x.id === lugar.id) : null;
  if (!l || !l.dispensado) return false;
  if (l.dispensado.ateVoltar) return saiu(l);
  return l.dispensado.turno === m.turno.numero;
}

/* «Seguir sem Bento». Só quem abriu a mesa dispensa (ele é o motor), e só
   quem está sem resposta ou saiu: quem está ligado e só pensa não perde a
   vez. Quem saiu de vez fica parado até voltar; quem só não responde, por
   este turno — se ele responder antes, o turno seguinte espera por ele. */
export function dispensar(sala, { quem, id, agora } = {}) {
  const m = garantirSala(sala);
  if (!quem || quem !== m.anfitriao) return { ok: false, motivo: "só quem abriu a mesa segue sem o outro", sala: m };
  if (!id || id === m.anfitriao) return { ok: false, motivo: "quem abriu a mesa não se dispensa", sala: m };
  const i = assentoDe(m, id);
  if (i < 0) return { ok: false, motivo: "ninguém nessa cadeira", sala: m };
  const p = aPresenca(m, agora).find((x) => x.id === id);
  if (!p || p.estado === "ligado") return { ok: false, motivo: "a dupla está à mesa", sala: m };
  const lugares = m.lugares.slice();
  lugares[i] = { ...lugares[i], dispensado: { turno: m.turno.numero, ateVoltar: p.estado === "saiu" } };
  return { ok: true, sala: { ...m, lugares }, ateVoltar: p.estado === "saiu" };
}

/* O rótulo de cada frase. É o que permite ao Narrador saber de quem é cada
   corpo — sem ele, duas frases em primeira pessoa viram uma pessoa só com
   duas vontades. O mesmo rótulo marca o fato de cada herói na pauta
   (pauta.js#O_FATO_DE_CADA_HEROI). */
export function rotuloDoJogador(n, nome) {
  const k = Math.max(1, Math.round(Number(n) || 1));
  return `[JOGADOR ${k} — ${String(nome || "").trim() || `cadeira ${k}`}]`;
}

/* A MARCA, para quem a lê de volta (SA-K, 31/12): [1] a cadeira, [2] o nome. É só do Narrador; a tela tira-a
   (a-sala-na-tela.js#asFalasNaTela). Mora ao lado de quem a escreve: as duas mudam juntas. */
export const A_MARCA_DE_TRANSPORTE = /\[JOGADOR (\d+) — ([^\]]+)\][ \t]*/g;

/* asFalasDoTurno(sala) → [{ id, n, nome, texto, rotulo, parado }] — as frases do
   turno NA ORDEM DE CHEGADA (a das chaves de `turno.acoes`); a cadeira
   dispensada sem frase vai no fim, com FICA_PARADO. `n` é o número da cadeira. */
export function asFalasDoTurno(sala) {
  const m = garantirSala(sala);
  const falas = [];
  const daCadeira = (l, i, texto, parado) => ({ id: l.id, n: i + 1, nome: l.nome || "", texto, rotulo: rotuloDoJogador(i + 1, l.nome), parado });
  for (const [id, texto] of Object.entries(m.turno.acoes)) {
    const i = m.lugares.findIndex((l) => l && l.id === id);
    if (i < 0 || !texto) continue;
    falas.push(daCadeira(m.lugares[i], i, texto, false));
  }
  m.lugares.forEach((l, i) => {
    if (!l || m.turno.acoes[l.id] || !estaParado(m, l)) return;
    falas.push(daCadeira(l, i, FICA_PARADO, true));
  });
  return falas;
}

/* As ações viram UM texto, na ordem de chegada, cada uma com o rótulo de quem a escreveu. */
export function textoDoTurno(sala) {
  return asFalasDoTurno(sala).map((f) => `${f.rotulo} ${f.texto}`).join("\n");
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
  saiu: "saiu",         // qualquer um: estou saindo (o menu, ou a aba que fecha)
  /* SA-A: qualquer um → o outro: estou aqui. Sai quando o aparelho fica
     A_PRESENCA.pulsoMs sem mandar nada; quem recebe só atualiza o `visto`. */
  pulso: "pulso",
  /* SA-E (24/12): o cartão ao dono. `proposta`: quem abriu → todos, {para, chave, turno,
     cartao} (o cartão já composto; só o dono o abre); `escolha`: o dono
     → quem abriu, {chave, turno, escolha: sim | reescrever}. A rota não os lê: são opacos */
  proposta: "proposta",
  escolha: "escolha",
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
