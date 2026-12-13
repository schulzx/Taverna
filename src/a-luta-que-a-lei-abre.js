/* ============================================================
   A LUTA QUE A LEI ABRE (07/12/2026, Pacote AG do lote da 21.ª, a 28.ª sessão)
   — src/a-luta-que-a-lei-abre.js

   A 28.ª sessão foi a primeira num mundo-torre jogado até o guardião. A lei
   do molde (lei-da-forma.js) dizia tudo: quem guarda o andar, que só se sobe
   quando ele cair, e a chave que abre a passagem quando a morte dele chega ao
   registro. A pauta dizia ao Narrador «a passagem está fechada até Kolvar
   cair, e quem a abre é o sistema»; a tela dava o botão «Enfrentar Kolvar».
   O que faltava era o MEIO: quem abria a luta era o Narrador
   (lei-da-forma.js#guardiaoPorNome, «quando o Mestre abre a luta contra o
   guardião»), e desde que nada entra pela IA ninguém mais abria. O botão e
   três frases deram prosa e nada; a segunda quest, num andar de cima, ficou
   sem saída.

   A CLASSE: todo inimigo que o sistema conhece pela lei do mundo e que só
   entrava em luta pela mão do Narrador. Esta é a porta do sistema para ele:

     oInimigoDaLei(mundo, onde) → { lei, ficha, andar } | null
       Quem a lei do mundo põe à frente do herói AQUI: na Torre, o guardião
       vivo do andar em que ele está. Na estrada, na luta, na masmorra, num
       andar já vencido, noutro molde: null — o porteiro morde só o que conhece.

     oInimigoQueAFraseEnfrenta(mundo, onde, turno) → { lei, ficha, andar } | null
       A frase livre que LUTA contra ele: uma ação da frase (o ouvido parte a
       frase em ações e lê cada uma) da família `lutar` — ou o gesto com o que o
       herói empunha — apontada para quem a lei põe aqui, pelo nome, pelo título
       ou pelo papel (A_LUTA_QUE_A_LEI_ABRE.papeis). Nunca uma palavra de verbo
       da sessão: a família é a que o ouvido já lê. A negada, a condicional e a
       pergunta não abrem; a frase que diz outro andar não abre aqui; o nome que
       não é de ninguém não abre (menção não é presença).

     oEncontroDaLei(achado) → o estado do encontro (tabela «confronto»)
       O MESMO cartão «frente a frente» que a fera de uma quest abre no covil
       (o-confronto-da-quest.js#oEstadoFrenteAFrente): Espreitar · Falar ·
       Capturar · Lutar · Recuar, cada saída com o dado, a chance e o preço
       antes do clique. Dali, a luta de sempre; a ficha dela sai da lei
       (nível, ameaça, espécie), nunca de um número inventado aqui.

     aEscolhaDaFraseQueAbriu(estado, frase, armamento) → id | null
       A escolha do cartão que a frase que o abriu já disse (Lutar, quase
       sempre): marcada como o toque marcaria; quem rola é o botão do cartão.

     aQuedaNoEncontroDaLei(estado) → { nome, como } | null
       O encontro da lei que acabou com o inimigo fora de combate sem luta (a
       captura): é uma queda, e a chave da lei a lê
       (lei-da-forma.js#chaveDaQueda) — sem isto a passagem ficaria fechada
       para sempre com o guardião preso.

   PURO E DETERMINÍSTICO. `null` e lixo dão null; nunca lança.
   Provado em testes/teste-a-luta-que-a-lei-abre.mjs.
   ============================================================ */
import { leiDe, guardiaoDoAndar, garantirForma, andarPorNome, oAndarDito } from "./lei-da-forma.js";
import { oOuvido, asAcoesDaFrase } from "./o-ouvido.js";
import { aFraseEmpunha, semOArmamento } from "./o-que-o-heroi-empunha.js";
import { QUEM_FALA } from "./encontro-na-estrada.js";
import { oEstadoFrenteAFrente, oCartaoDianteDaFrase } from "./o-confronto-da-quest.js";

/* ---------------- A TABELA ----------------
   `familias`: a família do ouvido que é luta. `comArma`: as famílias em que o
   gesto com a arma da ficha, apontado para ele, também é luta («saco a espada
   contra Kolvar»: o ouvido lê `usar`). `papeis`: como a lei chama quem guarda
   (o papel, que o jogador diz em vez do nome; «guarda» não entra: é o soldado
   de qualquer porta). `quedas`: os desfechos do encontro que são queda sem
   luta (o guardião capturado não guarda mais nada). `naoAbre`: as marcas da
   leitura que não são um gesto do herói. */
export const A_LUTA_QUE_A_LEI_ABRE = Object.freeze({
  familias: Object.freeze(["lutar"]),
  comArma: Object.freeze(["usar", "agir"]),
  papeis: Object.freeze(["guardiao", "guardia", "guardioes"]),
  quedas: Object.freeze({ capturou: "capturado" }),
  naoAbre: Object.freeze(["negada", "condicional", "pergunta"]),
  /* 08/12 (Pacote AJ do lote da 21.ª, a 29.ª A-T4): A IDA PASSA NA FRENTE. «Volto para o Balcão do Degrau e enfrento
     Kolvar» abriu o frente a frente dentro da estalagem, e a ida se perdeu sem uma palavra. O guardião vale no andar
     inteiro, mas a frase disse primeiro aonde ir: a ação da família que move (`move`), para um lugar que o sistema
     resolve (o cartão de ir ou a recusa dita, quem chama o sabe), e que não é o próprio inimigo, passa na frente — a
     luta fica «para depois», dita no cartão (a-porta-do-lugar.js, outroPedido). Ir ATÉ ele («vou até Kolvar e o
     enfrento») é ir à luta, e a luta abre. */
  move: "mover",
  /* 08/12 (Pacote AJ, AJ5): o pronome sem alvo de pé à frente («ataco ele», com a fera da quest já caída) resolve
     para quem a lei põe aqui — quem chama diz que a cena não tem outro alvo de pé (`pronomeSemAlvo`) */
  pronomeAoGuardiao: true,
  porque: "a 28.ª sessão: o botão «Enfrentar Kolvar» e três frases deram prosa e nada — quem abria a luta do guardião era o Narrador, e desde a Fase NE ninguém abria",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).trim();
const sem = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const toks = (s) => sem(s).split(/[^a-z0-9-]+/).filter(Boolean);
const ARTIGOS = ["o", "a", "os", "as", "um", "uma"];
/* a sequência de palavras `ws` dentro de `ts` */
const contem = (ts, ws) => {
  if (!ws.length || ws.length > ts.length) return false;
  for (let i = 0; i + ws.length <= ts.length; i++) {
    let ok = true;
    for (let k = 0; k < ws.length; k++) if (ts[i + k] !== ws[k]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
};

/* ---------------- O LUGAR DO INIMIGO DA LEI (08/12, Pacote AK do lote da 21.ª, a 30.ª A-T3b) ----------------
   O botão «Enfrentar Kolvar» estava na tela em qualquer sítio do andar, e a lista de quem está aqui («aqui estão só:
   Gareth, quem atende A Âncora do Vigia») não o tinha: a prosa concluiu «Não há Kolvar aqui», e no turno seguinte o
   frente a frente abriu no mesmo lugar. Quem a lei põe à frente do herói (oInimigoDaLei, a MESMA conta do botão) tem
   onde estar: entra na lista de quem está, com o rótulo do que faz ali. → { nome, rotulo } | null */
export const O_LUGAR_DO_INIMIGO_DA_LEI = Object.freeze({ rotulo: "guarda este andar" });
export function oLugarDoInimigoDaLei(mundo, onde) {
  try {
    const a = oInimigoDaLei(mundo, onde);
    const nome = a && a.ficha ? limpo(a.ficha.nome) : "";
    return nome ? Object.freeze({ nome, rotulo: O_LUGAR_DO_INIMIGO_DA_LEI.rotulo }) : null;
  } catch { return null; }
}

/* ---------------- QUEM A LEI PÕE AQUI ---------------- */
export function oInimigoDaLei(mundo, onde) {
  try {
    const W = obj(mundo);
    const o = obj(onde);
    if (!W || !o || o.naEstrada || o.emLuta || o.naMasmorra) return null;
    const lei = leiDe(W.molde);
    if (!lei || lei.id !== "guardiao") return null;
    const andar = andarPorNome(W.mapa, o.cidade);
    if (!andar) return null;
    if (garantirForma(W.forma).vencidos[sem(andar.nome).trim()]) return null;
    const ficha = guardiaoDoAndar(W.semente, W.mapa, W.genero || "", andar.nome, W.lex || null);
    if (!ficha) return null;
    return { lei: "guardiao", ficha, andar: andar.nome };
  } catch { return null; }
}

/* como a frase pode dizê-lo: o nome curto, o nome antes da vírgula, o título (sem artigo), e o papel */
function osNomesDele(ficha) {
  const nome = limpo(ficha.nome);
  const i = nome.indexOf(",");
  const antes = i >= 0 ? nome.slice(0, i) : nome;
  const titulo = i >= 0 ? toks(nome.slice(i + 1)).filter((w, k) => !(k === 0 && ARTIGOS.includes(w))) : [];
  return [toks(ficha.nomeCurto), toks(antes), titulo].filter((ws) => ws.length);
}
const nomeia = (texto, ficha) => {
  const ts = toks(texto);
  return osNomesDele(ficha).some((ws) => contem(ts, ws)) || A_LUTA_QUE_A_LEI_ABRE.papeis.some((p) => ts.includes(p));
};
/* a frase diz OUTRO andar do mapa (pelo nome inteiro ou pela cabeça dele, lei-da-forma.js#oAndarDito) */
function dizOutroAndar(frase, mapa, andar) {
  const dito = oAndarDito(mapa, frase);
  return !!dito && sem(dito.nome).trim() !== sem(andar).trim();
}
const naoAge = (l) => !!l && A_LUTA_QUE_A_LEI_ABRE.naoAbre.some((k) => l[k]);
const lerAcao = (t) => { try { return oOuvido(t, {}); } catch { return null; } };
/* o pronome que retoma quem está à frente: «ataco ele», «ataco-o», e a próclise curta «o ataco» */
const soPronome = (t) => {
  const ts = toks(t);
  return ts.some((w) => w === "ele" || w === "ela" || /-(o|a|lo|la)$/.test(w)) || (ts.length === 2 && (ts[0] === "o" || ts[0] === "a"));
};

export function oInimigoQueAFraseEnfrenta(mundo, onde, turno) {
  try {
    const achado = oInimigoDaLei(mundo, onde);
    if (!achado) return null;
    const T = obj(turno) || {};
    const frase = limpo(T.frase);
    if (!frase) return null;
    const A = A_LUTA_QUE_A_LEI_ABRE;
    /* a frase inteira: a leitura de quem chama (o ouvido com a cena) ou a de agora */
    const inteira = obj(T.leitura) || lerAcao(frase);
    if (naoAge(inteira)) return null;
    if (dizOutroAndar(frase, obj(mundo).mapa, achado.andar)) return null;
    const acoes = asAcoesDaFrase(frase);
    const lista = acoes.length ? acoes : [frase];
    /* 08/12 (Pacote AJ, AJ5): «ataco ele» sem ninguém de pé à frente além de quem a lei põe aqui — é ele */
    if (!nomeia(frase, achado.ficha)) {
      if (!(A.pronomeAoGuardiao && T.pronomeSemAlvo === true)) return null;
      const so = lista.filter((a) => { const l = lerAcao(a); return l && !naoAge(l) && A.familias.includes(limpo(l.familia)); });
      return so.length && so.every((a) => soPronome(a)) ? achado : null;
    }
    for (const a of lista) {
      const l = lista.length === 1 && obj(T.leitura) ? T.leitura : lerAcao(a);
      if (!l || naoAge(l)) continue;
      const fam = limpo(l.familia);
      const luta = A.familias.includes(fam);
      const arma = !luta && A.comArma.includes(fam) && !!aFraseEmpunha(a, T.armamento);
      if (!luta && !arma) continue;
      const alvoTexto = arma ? semOArmamento(a, T.armamento) : a;
      /* a ação nomeia quem a lei põe aqui; ou o retoma por pronome, com outra ação da frase a nomeá-lo */
      if (nomeia(alvoTexto, achado.ficha)) return achado;
      if (lista.length > 1 && soPronome(alvoTexto)) return achado;
    }
    return null;
  } catch { return null; }
}

/* A IDA PASSA NA FRENTE (08/12, Pacote AJ): `acoes` — as ações da frase com a família do ouvido ([{ trecho, familia }],
   a-porta-do-lugar.js#asAcoesDaFraseDeIr); `idaResolvida` — quem chama sabe que a ida dá cartão ou recusa dita. Devolve
   o trecho da ida que passa na frente da luta, ou null (a luta abre como sempre). */
export function aIdaPassaNaFrente(achado, acoes, opcoes) {
  try {
    const a = obj(achado);
    if (!a || !obj(a.ficha) || !(obj(opcoes) && opcoes.idaResolvida === true)) return null;
    const L = arr(acoes).filter((x) => obj(x) && limpo(x.trecho));
    /* a luta só fica para trás quando é uma ação à parte (a tela a diz «para depois»); a frase que o ouvido não parte
       em duas — a luta dentro da oração de ir — abre a luta como sempre, para ela nunca sumir calada */
    if (!L.some((x) => A_LUTA_QUE_A_LEI_ABRE.familias.includes(x.familia))) return null;
    const ida = L.find((x) => x.familia === A_LUTA_QUE_A_LEI_ABRE.move && !nomeia(x.trecho, a.ficha));
    return ida ? limpo(ida.trecho) : null;
  } catch { return null; }
}

/* ---------------- O ENCONTRO ---------------- */
export function oEncontroDaLei(achado) {
  try {
    const a = obj(achado);
    const g = a && obj(a.ficha);
    if (!g || !limpo(g.nome)) return null;
    /* gente fala; o bicho só se a espécie fala (QUEM_FALA, a mesma régua do cartão) */
    const humanoide = sem(g.nomeCurto) !== sem(g.especie);
    const fala = humanoide || QUEM_FALA.includes(g.especie);
    const nivel = Number.isFinite(Number(g.nivel)) ? Number(g.nivel) : null;
    return oEstadoFrenteAFrente({
      criatura: limpo(g.nome), nome: limpo(g.nome), ameaca: g.ameaca || "comum", nivel, fala,
      lei: { id: limpo(a.lei), inimigo: limpo(g.id), nome: limpo(g.nome), andar: limpo(a.andar) },
    });
  } catch { return null; }
}

/* A ESCOLHA QUE A FRASE JÁ DISSE: a frase que abriu o cartão («parto para cima dele») já diz uma escolha dele, e
   marca-a como o toque marcaria — é o botão do cartão que rola, com o dado e o preço à vista (o portão de sempre,
   o-confronto-da-quest.js#oCartaoDianteDaFrase). Sem escolha dita, null: o cartão fica aberto, à espera. */
export function aEscolhaDaFraseQueAbriu(estado, frase, armamento) {
  try {
    const f = limpo(frase);
    if (!obj(estado) || !f) return null;
    const d = oCartaoDianteDaFrase(estado, { frase: f, leitura: lerAcao(f), armamento: arr(armamento) });
    return d && d.marca ? d.marca : null;
  } catch { return null; }
}

export function aQuedaNoEncontroDaLei(estado) {
  try {
    const e = obj(estado);
    const L = e && obj(e.lei);
    const d = e && obj(e.desfecho);
    if (!L || !d || e.fase !== "resolvido" || d.luta) return null;
    const como = A_LUTA_QUE_A_LEI_ABRE.quedas[limpo(d.id)];
    if (!como || !limpo(L.nome)) return null;
    return { nome: limpo(L.nome), como };
  } catch { return null; }
}
