/* ============================================================
   A JOGADA OFERECIDA — a oferta do quadro chega à resolução como o
   sistema a ofereceu (lote Q, 01/12/2026) — src/a-jogada-oferecida.js

   A 19.ª sessão jogada (mente/lancamento/mestre-vivo-sessao-19.md, P0-1):
   a quest principal travou no último passo. O quadro da quest oferece
   jeitos de virar uma carta, cada um com a perícia e o custo à vista
   («Apertar Wystan até falar — Intimidação ou Persuasão, 5 min»). Tocar
   num jeito ESCREVIA a frase no campo, e a frase era relida como texto
   livre: «Puxar pelo que se conta: como lhe chegar sem ser visto»
   (anunciada como Saberes) virou Furtividade por causa de «sem ser visto»;
   «Apertar Wystan até falar» (anunciada como Intimidação) não rolou dado.
   Nos dois casos a carta não virou.

   A CLASSE: a oferta do sistema não carregava a própria intenção. O texto
   no campo é só o que o jogador lê; a jogada é a que o sistema ofereceu.

   O MECANISMO — a FICHA da jogada, que viaja do toque à resolução:
     aJogadaDoCaminho(quadros, toque) → ficha | null
       No toque, a carta e o jeito (os ids do motor) viram uma ficha:
       a quest, a carta, o jeito, o desafio do catálogo que ele anuncia
       (o primeiro dos `desafios` do jeito que o catálogo conhece), o custo
       em moedas e o texto que foi escrito.
     aJogadaNaVez(ficha, frase) → boolean
       A frase enviada é a da ficha (o jogador não a reescreveu). Mudou
       uma letra que conte, a frase é dele e a ficha cai.
     aJogadaNoTurno(quadros, ficha, contexto) → resolução | null
       O que o turno faz com a ficha, decidido aqui e não pela frase:
         · `longe` — o jeito pede um sítio ou uma pessoa que não está aqui
           (a âncora do jeito, CAMINHOS_DA_CARTA): a linha diz onde se faz,
           e nada se rola;
         · `semMoeda` — o jeito custa moedas que a bolsa não tem;
         · `gesto` — o jeito que custa moedas é a mão que paga (não erra):
           vira a carta com sucesso, e o custo cobra-se pela porta de
           sempre (virarCarta → custo);
         · `dado` — o desafio anunciado vai ao dado, com a carta presa à
           rolagem (a carta essencial vira sempre: limpa no sucesso, com
           preço na falha — a regra de 14/11 do quadro);
         · null — a carta já virou ou o jeito sumiu (a ficha é velha): o
           turno segue como hoje.
     aCartaDaJogada(quadros, oferta, veredito) → o alvo de virarCarta
       Depois do dado: a mesma forma de aCartaDoTeste (quadro-da-quest.js),
       com a carta e o jeito da ficha — nunca os que a frase sugeriria.
     aCartaDaJogadaEmJogo(quadros, oferta) → a forma de aCartaEmJogo
       Antes do dado: o «se falhar» que o chamado mostra é o da carta da
       ficha.

   A CONVERSA COM QUEM SABE (T24, T25): falar com a pessoa de uma carta
   essencial por frase livre — com ela à frente — é o jeito «falar» da
   carta (aConversaComQuemSabe): a conversa que pergunta a quem sabe vai ao
   dado do jeito, e a carta vira. Só o que o ouvido leu (a família e quem
   ele resolveu presente), nunca palavra da frase.

   ONDE SE FAZ (o quadro oferecia jeitos por uma pessoa que não estava em
   cena sem dizer que era preciso ir até ela): ondeSeFaz dá a linha do
   lugar, para a tela pôr no jeito e para o turno responder sem rolar.

   PURO E DETERMINÍSTICO. Não lê nem escreve o estado; o null e o lixo dão
   null (nunca lançam).
   ============================================================ */
import { CAMINHOS_DA_CARTA, CAMINHOS_DA_EXTRA, CARTA_DO_TESTE } from "./quadro-da-quest.js";
import { noLugarDoPasso } from "./a-quest-manda.js";
import { desafioPorId } from "./desafios.js";

/* `familiasDaConversa`: as famílias do ouvido (o-ouvido.js) que dirigem a
   palavra a alguém; `caminhoDaConversa`: o jeito da carta de pessoa que a
   conversa percorre; `naCena`: o estado em que o ouvido dá a pessoa por
   presente. As linhas: o que o jogador lê quando o jeito não se faz aqui,
   por âncora — `{quem}`, `{onde}`, `{cidade}`, `{n}` —, em mundo. */
export const A_JOGADA_OFERECIDA = Object.freeze({
  familiasDaConversa: Object.freeze(["falar", "convencer"]),
  caminhoDaConversa: "falar",
  /* só a carta que a conversa sozinha não vira: «conversou» vira pelo livro
     de factos (falar com a pessoa já escreve o facto), «consultou» pede o
     que a conversa arranca (registrarConsulta, pelo dado social) */
  predicadosDaConversa: Object.freeze(["consultou"]),
  naCena: "aqui",
  linhas: Object.freeze({
    pessoa: "Isso se faz frente a frente com {quem}{onde}.",
    ondeDaPessoa: ", em {onde}",
    cidadeDaPessoa: ", em {cidade}",
    lugar: "Isso se faz em {onde}.",
    cidade: "Isso se faz em {cidade}.",
    semMoeda: "Para isso você precisa de ◉ {n}, e a bolsa não tem tanto.",
  }),
  /* o jeito na tela, quando não se faz onde o herói está */
  naTela: Object.freeze({ pessoa: "com {quem}{onde}", lugar: "em {onde}", cidade: "em {cidade}" }),
  porque: "a 19.ª sessão: a oferta do quadro era relida como frase livre e perdia a perícia, o custo e a carta",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (typeof x === "string" ? x.trim() : "");
const semAc = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const semArtigo = (s) => semAc(s).replace(/^(o|a|os|as)\s+/, "").trim();
const encher = (molde, v) => String(molde).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? "" : String(v[k]))).replace(/\s+([,.])/g, "$1").replace(/\s+/g, " ").trim();
/* a frase como se compara: sem acento, sem espaço a mais, sem a pontuação final */
const comoSeCompara = (s) => semAc(s).replace(/[.!?…]+$/, "").trim();

function defDoCaminho(carta, id) {
  const lista = carta.tipo === "extra" ? CAMINHOS_DA_EXTRA : arr(CAMINHOS_DA_CARTA[carta.forma]);
  return lista.find((c) => c.id === id) || null;
}
/* a carta e o jeito vivos nos quadros do motor (osQuadrosDoEstado): a carta
   que ainda se vira, e o jeito que ela ainda tem (o queimado já saiu) */
function acharViva(quadros, quest, carta, caminho) {
  const lista = arr(quadros).filter(obj);
  const ordem = quest ? [...lista.filter((q) => q.quest === quest), ...lista.filter((q) => q.quest !== quest)] : lista;
  for (const Q of ordem) {
    for (const C of arr(Q.cartas)) {
      if (!obj(C) || C.id !== carta || !C.viravel || C.estado !== "costas" || !CARTA_DO_TESTE.ordem.includes(C.tipo)) continue;
      const K = arr(C.caminhos).find((k) => obj(k) && k.id === caminho);
      const def = K ? defDoCaminho(C, K.id) : null;
      if (K && def) return { Q, C, K, def };
    }
  }
  return null;
}
const oDesafio = (K) => arr(K.desafios).find((d) => typeof d === "string" && desafioPorId(d)) || "";
const custoDe = (def) => (obj(def.custa) && Number.isFinite(Number(def.custa.moedas)) && Number(def.custa.moedas) > 0 ? Math.floor(Number(def.custa.moedas)) : 0);

export function aJogadaDoCaminho(quadros, toque) {
  try {
    const T = obj(toque);
    if (!T) return null;
    const carta = txt(T.carta), caminho = txt(T.caminho), texto = txt(T.texto);
    if (!carta || !caminho || !texto) return null;
    const v = acharViva(quadros, txt(T.quest), carta, caminho);
    if (!v) return null;
    const desafio = oDesafio(v.K);
    if (!desafio) return null;
    return Object.freeze({ quest: v.Q.quest, carta, caminho, desafio, custa: custoDe(v.def), texto });
  } catch { return null; }
}

export function aJogadaNaVez(ficha, frase) {
  const F = obj(ficha);
  return !!F && !!txt(F.texto) && comoSeCompara(F.texto) === comoSeCompara(frase);
}

/* ---------------- ONDE SE FAZ ----------------
   `onde`: { lugar, dentroDe, cidade, foraDosMuros, emCena } (a forma de
   ondeDoPasso, App.jsx, com quem está à vista); `casas`: [{ nome, onde,
   cidade }] — onde mora cada pessoa das quests (os passos ativos: `quem`
   e `candidatos.pessoa`, a-quest-manda.js). → null (faz-se aqui) ou
   { ancora, linha, naTela } */
function oNomeVisto(C) {
  const ns = arr(obj(C.juiz) && C.juiz.nomes).filter((n) => typeof n === "string" && n.trim());
  return ns.length ? ns[ns.length - 1] : "";
}
function aAncoraAqui(C, def, o) {
  const j = obj(C.juiz) || {};
  if (def.ancora === "lugar") return !!j.nome && noLugarDoPasso({ id: j.id, nome: j.nome, cidade: j.cidade }, o);
  if (def.ancora === "nasce") return !!(obj(j.nasce) && noLugarDoPasso(j.nasce, o));
  if (def.ancora === "pessoa") {
    const cena = new Set(arr(o.emCena).map((x) => semArtigo(typeof x === "string" ? x : (obj(x) || {}).nome)).filter(Boolean));
    return arr(j.nomes).some((n) => cena.has(semArtigo(n)));
  }
  if (def.ancora === "cidade") return !!semArtigo(o.cidade) && (!j.cidade || semArtigo(j.cidade) === semArtigo(o.cidade));
  return true;
}
function ondeDe(C, def, o, casas) {
  if (aAncoraAqui(C, def, o)) return null;
  const L = A_JOGADA_OFERECIDA.linhas, N = A_JOGADA_OFERECIDA.naTela;
  const j = obj(C.juiz) || {};
  if (def.ancora === "pessoa") {
    const casa = arr(casas).map(obj).filter(Boolean).find((c) => (j.nome && semArtigo(c.nome) === semArtigo(j.nome)) || arr(j.nomes).some((n) => semArtigo(n) === semArtigo(c.nome)));
    const cid = txt(casa && casa.cidade) || txt(j.cidade);
    const outra = cid && semArtigo(cid) !== semArtigo(o.cidade);
    const ondeTxt = casa && txt(casa.onde) ? encher(L.ondeDaPessoa, { onde: txt(casa.onde) }) + (outra ? encher(L.cidadeDaPessoa, { cidade: cid }) : "")
      : outra ? encher(L.cidadeDaPessoa, { cidade: cid }) : "";
    const quem = oNomeVisto(C);
    return { ancora: "pessoa", linha: encher(L.pessoa, { quem, onde: ondeTxt }), naTela: encher(N.pessoa, { quem, onde: ondeTxt }) };
  }
  if (def.ancora === "lugar" || def.ancora === "nasce") {
    const l = def.ancora === "nasce" ? obj(j.nasce) || {} : j;
    const nome = txt(l.nome);
    return nome ? { ancora: def.ancora, linha: encher(L.lugar, { onde: nome }), naTela: encher(N.lugar, { onde: nome }) } : null;
  }
  if (def.ancora === "cidade" && txt(j.cidade)) return { ancora: "cidade", linha: encher(L.cidade, { cidade: txt(j.cidade) }), naTela: encher(N.cidade, { cidade: txt(j.cidade) }) };
  return null;
}
export function ondeSeFaz(quadros, ficha, onde, casas) {
  try {
    const F = obj(ficha);
    if (!F) return null;
    const v = acharViva(quadros, txt(F.quest), txt(F.carta), txt(F.caminho));
    return v ? ondeDe(v.C, v.def, obj(onde) || {}, casas) : null;
  } catch { return null; }
}

/* ---------------- O TURNO DA JOGADA ----------------
   `contexto`: { onde, casas, moedas } */
export function aJogadaNoTurno(quadros, ficha, contexto) {
  try {
    const F = obj(ficha);
    if (!F) return null;
    const v = acharViva(quadros, txt(F.quest), txt(F.carta), txt(F.caminho));
    if (!v) return null;
    const c = obj(contexto) || {};
    const longe = ondeDe(v.C, v.def, obj(c.onde) || {}, c.casas);
    if (longe) return { tipo: "longe", linha: longe.linha, ancora: longe.ancora };
    const oferta = Object.freeze({ quest: v.Q.quest, carta: v.C.id, caminho: v.K.id });
    const preco = custoDe(v.def);
    const desafio = oDesafio(v.K);
    if (preco > 0) {
      const moedas = Number.isFinite(Number(c.moedas)) ? Number(c.moedas) : 0;
      if (moedas < preco) return { tipo: "semMoeda", linha: encher(A_JOGADA_OFERECIDA.linhas.semMoeda, { n: preco }), preco };
      return { tipo: "gesto", oferta, alvo: { quest: v.Q.quest, carta: v.C.id, caminho: v.K.id, veredito: { desafio, resultado: "sucesso", total: preco, dc: preco }, pago: false } };
    }
    if (!desafio) return null;
    return { tipo: "dado", oferta, desafio };
  } catch { return null; }
}

/* ---------------- DEPOIS DO DADO, E ANTES ---------------- */
export function aCartaDaJogada(quadros, oferta, veredito) {
  try {
    const O = obj(oferta), V = obj(veredito);
    if (!O || !V) return null;
    const resultado = V.resultado === "sucesso" || V.resultado === "falha" ? V.resultado : typeof V.passou === "boolean" ? (V.passou ? "sucesso" : "falha") : null;
    if (!resultado || !["total", "dc"].every((n) => typeof V[n] === "number" && Number.isFinite(V[n]))) return null;
    const v = acharViva(quadros, txt(O.quest), txt(O.carta), txt(O.caminho));
    if (!v) return null;
    const desafio = txt(V.desafio) && arr(v.K.desafios).includes(txt(V.desafio)) ? txt(V.desafio) : oDesafio(v.K);
    return { quest: v.Q.quest, carta: v.C.id, caminho: v.K.id, veredito: { desafio, resultado, total: V.total, dc: V.dc }, pago: false };
  } catch { return null; }
}
export function aCartaDaJogadaEmJogo(quadros, oferta) {
  try {
    const O = obj(oferta);
    if (!O) return null;
    const v = acharViva(quadros, txt(O.quest), txt(O.carta), txt(O.caminho));
    if (!v) return null;
    const { C, K } = v;
    return {
      quest: v.Q.quest, carta: C.id, caminho: K.id, pago: false,
      tipo: C.tipo, forma: C.forma, costas: C.costas,
      seFalhar: arr(K.seFalhar).map(obj).filter(Boolean).map((p) => ({ id: txt(p.id), leve: !!p.leve, efeitos: arr(p.efeitos).filter(obj).map((e) => ({ ...e })) })),
      ...(C.tipo === "extra" ? { restam: arr(C.caminhos).filter((x) => obj(x) && x.id !== K.id).length } : {}),
    };
  } catch { return null; }
}

/* ---------------- A CONVERSA COM QUEM SABE ----------------
   `leitura`: a do ouvido ({ familia, quem, quemId, quemEstado }); `onde`:
   com `emCena`. A carta essencial de pessoa, de costas, cuja pessoa é a que
   o ouvido resolveu À FRENTE do herói, com o jeito da conversa: a ficha
   desse jeito (o texto é a frase do jogador). */
export function aConversaComQuemSabe(quadros, leitura, onde, frase) {
  try {
    const L = obj(leitura);
    const A = A_JOGADA_OFERECIDA;
    if (!L || !A.familiasDaConversa.includes(L.familia) || L.quemEstado !== A.naCena) return null;
    const quem = semArtigo(L.quem), quemId = txt(L.quemId);
    if (!quem && !quemId) return null;
    for (const Q of arr(quadros).filter(obj)) {
      for (const C of arr(Q.cartas)) {
        if (!obj(C) || C.tipo !== "essencial" || C.forma !== "pessoa" || !C.viravel || C.estado !== "costas") continue;
        if (!A.predicadosDaConversa.includes(txt(obj(C.escreve) && C.escreve.predicado))) continue;
        const j = obj(C.juiz) || {};
        const ele = (quemId && txt(j.id) === quemId) || arr(j.nomes).some((n) => semArtigo(n) === quem);
        if (!ele) continue;
        const K = arr(C.caminhos).find((k) => obj(k) && k.id === A.caminhoDaConversa);
        if (!K) continue;
        const ficha = aJogadaDoCaminho(quadros, { quest: Q.quest, carta: C.id, caminho: K.id, texto: txt(frase) || txt(L.quem) });
        if (ficha) return ficha;
      }
    }
    return null;
  } catch { return null; }
}

/* ---------------- A TELA ----------------
   O jeito de uma carta, como a tela o mostra, com o lugar onde se faz quando
   não é aqui (`onde`: a linha da tela). `quadrosDoMotor`: os de
   osQuadrosDoEstado; `quadroNaTela`: oQuadroNaTela de um deles (a forma que
   a peça lê). Nada de bastidor: só a linha. */
export function oQuadroComOnde(quadroNaTela, quadrosDoMotor, onde, casas) {
  try {
    const QT = obj(quadroNaTela);
    if (!QT) return quadroNaTela;
    const o = obj(onde) || {};
    let mudou = false;
    const cartas = arr(QT.cartas).map((c) => {
      const CT = obj(c);
      if (!CT || CT.estado !== "costas" || !arr(CT.caminhos).length) return c;
      const caminhos = CT.caminhos.map((k) => {
        const v = obj(k) ? acharViva(quadrosDoMotor, QT.quest, CT.id, k.id) : null;
        const l = v ? ondeDe(v.C, v.def, o, casas) : null;
        if (!l) return k;
        mudou = true;
        return { ...k, onde: l.naTela };
      });
      return { ...CT, caminhos };
    });
    return mudou ? { ...QT, cartas } : QT;
  } catch { return quadroNaTela; }
}
