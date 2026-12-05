/* ============================================================
   A RESOLUÇÃO À VISTA (03/12/2026, Pacote D do lote da 21.ª sessão)
   — src/motor/a-resolucao-a-vista.js

   O encontro e o confronto têm o melhor cartão do jogo, cada escolha com a
   chance e o preço. Na 21.ª sessão, o que o sistema resolvia DEPOIS do
   clique sumia: «Falar · 50%» diante da criatura da quest não mostrou dado
   nem resultado, e a prosa narrou um figurante; «Emboscar · 60%» abriu a luta
   sem o resultado da emboscada em lugar nenhum; e a frase escrita com o
   cartão aberto («ou escreva o que você faz — o campo continua aberto»)
   voltava com «primeiro, o que você faz?».

   As peças que curam a classe moram onde a regra mora:
     · encontro-na-estrada.js — o fato de ferro (oFatoDoEncontro, a secção
       `resolucao` da pauta), os vetos por desfecho, a linha da tela
       (aLinhaDaResolucao) e a escolha a mais «Do seu jeito» (O_SEU_JEITO,
       comOSeuJeito);
     · motor/a-bandeja.js — o grau que o sistema decidiu (comOVeredito).
   Este módulo é a ponte com a frase e com a bandeja:

     oSeuJeitoDaFrase(estado, { frase, leitura, pericia, armamento })
       → { estado, marca, linha } | null
       Com o cartão na escolha, a frase que AGE sobre quem está do outro
       lado — nomeia-o (o rótulo, o nome de combate, a palavra comum que o
       ouvido lê como o adversário) ou aponta para ele (o pronome) — e não é
       nenhuma escolha do cartão vira a escolha «Do seu jeito», marcada, com o
       veredito dela antes do clique. Não vira: a pergunta, a negada e a
       condicional; o olhar, a espera e a pergunta ao Mestre; a frase com quem
       está do lado de cá (a companheira) que não nomeia o adversário; a frase
       que não aponta para ninguém do outro lado («guardo a besta», «como um
       pedaço de pão»); a frase vazia. Tudo pela estrutura (a família e o alvo
       que o ouvido leu, o que o herói empunha), nunca por palavra da frase.

     oLancamentoDaResolucao(teste) → o lançamento da bandeja | null
       O d20 do encontro na bandeja, com o grau que o SISTEMA decidiu (o
       encontro conta d20 + bônus contra a CD: um 1 natural que bate a CD
       passa) — a bandeja e a linha da tela dizem o mesmo grau.

   PURO: nenhuma sorte, nenhuma IA. Lixo dá null.
   ============================================================ */
import { comOSeuJeito, O_SEU_JEITO, oFatoDoEncontro } from "../encontro-na-estrada.js";
import { osAdversariosDoEncontro, oAlvoDaLeitura } from "../a-luta-e-a-cena.js";
import { aFraseApontaPara, aFraseNomeia, semOArmamento } from "../o-que-o-heroi-empunha.js";
import { O_OUVIDO } from "../o-ouvido.js";
import { menteDaCriatura } from "../adversario.js";
import { periciaPorId } from "../pericias.js";
import { lancamento, comOVeredito } from "./a-bandeja.js";
import { chefePorNome } from "../mundo-base.js";
import { sexoDoNome } from "../nomes.js";

export const A_RESOLUCAO_A_VISTA = Object.freeze({
  /* as famílias do ouvido que não agem sobre ninguém: o olhar, a espera, a pergunta ao Mestre */
  naoAgem: Object.freeze(["olhar", "esperar", "perguntar_ao_mestre"]),
  /* as marcas da leitura que não são um gesto do herói */
  naoGesto: Object.freeze(["pergunta", "negada", "condicional"]),
  /* as famílias em que a pessoa dita é a quem se fala ou se dá: com a companheira dita, o gesto é com ela,
     mesmo que a frase cite o adversário («pergunto à Lavinia se ela já viu bichos assim») */
  comQuemSeDirige: Object.freeze(["falar", "convencer", "trocar"]),
  /* … salvo quando o adversário vem logo depois de uma destas (com o acento: «à» é preposição, «a» é
     artigo), com ou sem artigo no meio, e o gesto se dirige a ele («estendo a mão aberta para a serpe») */
  aoAdversario: Object.freeze(["para", "pra", "pro", "pros", "pras", "ao", "aos", "à", "às", "contra", "rumo"]),
  artigos: Object.freeze(["o", "a", "os", "as", "esse", "essa", "esses", "essas", "aquele", "aquela", "aqueles", "aquelas"]),
  /* 03/12 (Pacote L, a 23.ª S15): O ADVERSÁRIO PELO QUE ELE É. Diante do «Zumbi» a frase dizia «o morto»
     («jogo uma pedra longe, para o morto ir atrás do barulho») e não nomeava ninguém: o cartão respondia
     «primeiro, o que você faz?». A natureza da criatura (menteDaCriatura, adversario.js: morto, besta, pensa)
     dá as palavras com que se fala dela — só as da natureza DELA (diante de um lobo, «o morto» não é ele). */
  peloQueE: Object.freeze({
    morto: Object.freeze(["morto", "mortos", "morta", "mortas", "cadaver", "cadaveres", "defunto", "defuntos", "carcaca", "morto-vivo", "mortos-vivos", "assombracao"]),
    besta: Object.freeze(["animal", "animais", "bicharoco", "fera", "feras"]),
    pensa: Object.freeze(["sujeito", "sujeitos", "homem", "homens", "mulher", "mulheres", "cara", "tipo", "estranho", "estranhos", "desconhecido", "desconhecidos", "bandido", "bandidos"]),
  }),
  /* … e o pronome que o retoma (sujeito, ou colado ao verbo: «para ele se afastar», «distraí-lo»). A guarda
     da companheira continua: com ela dita e o adversário não, o pronome é dela. */
  pronomes: Object.freeze(["ele", "ela", "eles", "elas"]),
  encliticos: Object.freeze(["lo", "la", "los", "las"]),
  /* a linha que diz ao jogador que a frase dele é a escolha marcada, com o preço à vista */
  /* 05/12 (Pacote AA, miúdo 3): sem o nome do mecanismo — o preço já está à vista */
  linha: "✦ Do seu jeito: você se decide — falta só dar o passo.",
  porque: "a 21.ª sessão: «ou escreva o que você faz» era porta pintada — a frase escrita voltava às escolhas do cartão",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).trim();
const sem = (x) => limpo(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* quem está do outro lado: os ids e os nomes da luta, o papel e o rótulo */
function eDoOutroLado(estado, alvo) {
  const id = limpo(alvo.id);
  const ids = arr(estado.inimigos).map((x) => limpo(obj(x) ? x.id : "")).concat([limpo(obj(estado.quest) ? estado.quest.alvo : "")]).filter(Boolean);
  if (id && ids.length) return ids.includes(id);
  const nomes = arr(estado.inimigos).map((x) => sem(obj(x) ? x.nome : x)).concat([sem(estado.criatura)]).filter(Boolean);
  return nomes.includes(sem(alvo.nome));
}

/* o gesto se dirige ao adversário: um termo dele logo depois de «para», «à», «contra»… (com artigo ou não) */
function seDirigeA(frase, termos) {
  const A = A_RESOLUCAO_A_VISTA;
  const toks = limpo(frase).toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
  return toks.some((tk, i) => {
    if (!termos.some((n) => aFraseNomeia(tk, n))) return false;
    const p1 = toks[i - 1] || "";
    const p2 = toks[i - 2] || "";
    return A.aoAdversario.includes(p1) || (A.artigos.includes(p1) && A.aoAdversario.includes(p2));
  });
}

export function oSeuJeitoDaFrase(estado, turno) {
  try {
    const e = obj(estado);
    const T = obj(turno) || {};
    if (!e || e.fase !== "escolha") return null;
    const frase = limpo(T.frase);
    if (!frase || frase.startsWith("/") || frase.startsWith("[")) return null;
    const leitura = obj(T.leitura);
    if (!leitura) return null;
    const A = A_RESOLUCAO_A_VISTA;
    if (A.naoGesto.some((k) => leitura[k])) return null;
    const familia = limpo(leitura.familia);
    if (!familia || A.naoAgem.includes(familia)) return null;
    if (!osAdversariosDoEncontro(e).length) return null;
    /* o que o herói empunha sai da frase antes de procurar o adversário («guardo a besta») */
    const resto = semOArmamento(frase, T.armamento);
    const nomes = arr(e.inimigos).map((x) => limpo(obj(x) ? x.nome : x)).filter(Boolean);
    const rotulo = limpo(e.criatura);
    const natureza = (() => { try { return A.peloQueE[menteDaCriatura(rotulo || nomes[0] || "")] || []; } catch { return []; } })();
    const nomeiaAdv = nomes.some((n) => aFraseNomeia(resto, n)) || (!!rotulo && aFraseApontaPara(resto, [rotulo])) || O_OUVIDO.adversario.genericos.some((g) => aFraseNomeia(resto, g)) || natureza.some((g) => aFraseNomeia(resto, g));
    /* o alvo do lado de cá (a companheira, outra pessoa) que a frase DIZ, sem dizer o adversário: é com ele;
       e, nas famílias em que se fala ou se dá a alguém, dito o do lado de cá, é com ele mesmo citando o adversário */
    const alvo = oAlvoDaLeitura(leitura) || (limpo(leitura.companheiro) ? { nome: limpo(leitura.companheiro), id: "" } : null);
    if (alvo && !eDoOutroLado(e, alvo) && aFraseNomeia(resto, alvo.nome) && (!nomeiaAdv || (A.comQuemSeDirige.includes(familia) && !seDirigeA(resto, [...nomes, rotulo, ...O_OUVIDO.adversario.genericos, ...natureza].filter(Boolean))))) return null;
    const toks = sem(resto).split(/[^a-z-]+/).filter(Boolean);
    const retoma = toks.some((w) => A.pronomes.includes(w) || A.encliticos.some((p) => w.endsWith("-" + p)));
    const aponta = nomeiaAdv || aFraseApontaPara(resto, []) || retoma || (!!alvo && eDoOutroLado(e, alvo));
    if (!aponta) return null;
    const novo = comOSeuJeito(e, { frase, familia, pericia: limpo(T.pericia) });
    if (!novo) return null;
    return { estado: novo, marca: O_SEU_JEITO.id, linha: A.linha };
  } catch { return null; }
}

/* A ESCOLHA QUE CONTINUA (03/12, Pacote D). Com a encruzilhada da quest aberta,
   a frase que não é nenhuma das cartas não fecha a escolha — a terceira via
   pediria gravar no registo da quest uma opção que a ficha dela não tem (o campo
   de save que já existe; fica para a pessoa). Então a frase segue como turno, e
   o sistema diz a verdade nos dois lados: a linha na tela (a escolha continua à
   espera) e o veto na pauta (a prosa não a fecha por outro caminho). `titulo`:
   o da escolha aberta. Sem título, null. */
export const A_ESCOLHA_CONTINUA = Object.freeze({
  linha: "⚑ «{titulo}» continua por decidir: a escolha fecha por uma das cartas.",
  naoPode: "fechar «{titulo}» por um caminho que não é uma das cartas: a escolha continua aberta",
});
export function aEscolhaQueContinua(titulo) {
  const t = limpo(titulo);
  if (!t) return null;
  const A = A_ESCOLHA_CONTINUA;
  return { linha: A.linha.replace("{titulo}", t), naoPode: [A.naoPode.replace("{titulo}", t)] };
}

/* o d20 do encontro (o do sinal ou o da escolha) na bandeja, com o grau do sistema */
export function oLancamentoDaResolucao(teste) {
  try {
    const te = obj(teste);
    if (!te || te.automatico || !Number.isFinite(Number(te.d20))) return null;
    const per = periciaPorId(te.pericia);
    const l = lancamento({ rotulo: (per && per.nome) || "Teste", dados: [{ faces: 20, valor: Number(te.d20) }], mod: Number(te.bonus) || 0, alvo: te.cd, papel: "teste" });
    return comOVeredito(l, { passou: te.passou === true });
  } catch { return null; }
}

/* O FATO DO CONFRONTO, COM A PESSOA (03/12, Pacote K do lote da 21.ª, a 23.ª sessão, A-T16). No
   confronto da quest o cartão dizia «FRENTE A FRENTE · quem paga o vinho aos da estrada»; o «Falar»
   passou no dado, e a prosa deu a conversa ao Wren, que estava na cena — o Narrador recebeu só o
   rótulo do papel e vestiu-o com quem conhecia. O fato do confronto leva QUEM É a pessoa até onde o
   herói pode saber: o nome quando já o sabe (viu-a, ou uma escolha lho revelou); senão o rótulo com a
   figura que se vê — mulher ou homem, o povo, o ofício, o título que o nome traz depois da vírgula —,
   e diz que não é nenhum dos outros presentes.
     quemEstaAFrente(estado, { npcs, conhece, presentes }) → { quem, outros } | null
     oFatoDoConfronto(estado, contexto) → o de oFatoDoEncontro, com a pessoa
   Fora do confronto (o encontro da estrada) é o fato de sempre, byte a byte. */
/* 03/12 (Pacote Q, a 24.ª, T10): «ACABOU DE Quimera o Segundo Sol, em cena» — o papel era a fera (um bicho, servo
   do vilão), e a prosa fez dela um homem que recebe um embrulho e tem um navio. O fato diz agora O QUE a coisa é:
   bicho (`bicho`, e a espécie quando o nome não a traz: chefesDoMundo#especie, pelo mundo que quem chama passa)
   ou gente (mulher ou homem — o registo, a figura da gente da quest que quem chama passa em `figura`, ou o
   primeiro nome do chefe que é gente —, o povo, o ofício, o título). Em forma curta, dentro do fato que já existe.
     contexto: { npcs, conhece, presentes, mundo?, figura? } */
export const O_FATO_DO_CONFRONTO = Object.freeze({
  generos: Object.freeze({ f: "uma mulher", m: "um homem" }),
  bicho: "um bicho",
  figura: "{rotulo} ({figura})",
  naoE: "dar a fala, o gesto ou o lugar de quem está à frente a {outros}: quem está à frente é {quem}, e não é nenhum deles",
  junta: ", ",
  ultimo: " nem ",
  outros: 4,
});
const generoDe = (g) => { const s = sem(g); return /^(f|mulher|femin|ela)/.test(s) ? "f" : /^(m|homem|mascul|ele)/.test(s) ? "m" : ""; };
export function quemEstaAFrente(estado, contexto) {
  const a = aFrente(estado, contexto);
  return a ? { quem: a.quem, outros: a.outros } : null;
}
/* a conta inteira: também a figura sozinha e o nome, para o fato da luta (o nome da mesa) */
function aFrente(estado, contexto) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    if (!e || e.tabela !== "confronto" || !q) return null;
    const k = obj(contexto) || {};
    const nome = limpo(q.nome);
    const rotulo = limpo(e.criatura);
    if (!nome && !rotulo) return null;
    const npcs = obj(k.npcs) || {};
    const npc = nome ? (obj(npcs[nome]) || Object.values(npcs).find((n) => obj(n) && sem(n.nome) === sem(nome)) || null) : null;
    const O = O_FATO_DO_CONFRONTO;
    const titulo = nome.includes(",") ? limpo(nome.slice(nome.indexOf(",") + 1)) : "";
    /* bicho ou gente: a ficha do chefe pelo nome (o servo do vilão), com o mundo que quem chama passa */
    const W = obj(k.mundo);
    let ficha = null;
    try { ficha = W && nome ? chefePorNome(W.semente, W.mapa, W.genero, nome, W.lex) : null; } catch { ficha = null; }
    const bicho = !!ficha && !limpo(ficha.nome).includes(",");
    const deFora = limpo(k.figura).split(/,\s*/).filter(Boolean);
    const gFora = generoDe(deFora[0]);
    /* 04/12 (Pacote U, a 25.ª, V11): «quem guarda A Alfândega Tortuosa», sem registo de sexo nem figura da quest, saiu
       sem figura, e a prosa escolheu «uma mulher alta» sozinha. O nome é de tabela (nomes.js), e a tabela sabe o sexo
       do primeiro nome: é a mesma fonte que o chefe já lia (sexoDoNome) — nunca se adivinha (o nome ambíguo dá "") */
    const g = generoDe(npc && npc.genero) || gFora || (ficha && !bicho ? generoDe(sexoDoNome(ficha.nomeCurto)) : "") || (!bicho && nome ? generoDe(sexoDoNome(nome)) : "");
    const raca = limpo(npc && npc.raca) || (gFora ? limpo(deFora[1]) : limpo(deFora[0]));
    const especie = bicho ? limpo(ficha.especie) : "";
    const partes = bicho
      ? [O.bicho, especie && !sem(nome).includes(sem(especie)) ? especie.toLowerCase() : ""].filter(Boolean)
      : [g ? O.generos[g] : "", raca, limpo(npc && npc.oficio), titulo].filter(Boolean);
    const figura = [...new Set(partes)].join(O.junta);
    const conhece = k.conhece === true && !!nome;
    /* 04/12 (Pacote Q, a 24.ª, T10): o rótulo que É o nome (a fera do vilão chega com a criatura = o nome dela)
       também leva a figura — senão o bicho saía só «Quimera o Segundo Sol», e a prosa fez dele um homem */
    const rot = rotulo || nome;
    const quem = conhece ? (figura && !titulo ? `${nome} (${figura})` : nome) : figura && rot && (sem(rot) !== sem(nome) || !titulo) ? O.figura.replace("{rotulo}", rot).replace("{figura}", figura) : rot;
    const fora = new Set([sem(nome), sem(rotulo)].filter(Boolean));
    const outros = [...new Set(arr(k.presentes).map((x) => limpo(obj(x) ? x.nome : x)).filter((x) => x && !fora.has(sem(x))))].slice(0, O.outros);
    return { quem, outros, figura: titulo ? "" : figura, nome, conhece };
  } catch { return null; }
}
export function oFatoDoConfronto(estado, contexto) {
  const base = oFatoDoEncontro(estado);
  try {
    const p = aFrente(estado, contexto);
    if (!p || !p.quem) return base;
    /* 04/12 (Pacote Q, a 24.ª, T10): com a luta aberta o fato diz o nome da MESA (os inimigos), e não a
       criatura — a figura ia embora com ela, e «Quimera o Segundo Sol» saiu sem dizer que é um bicho. O
       inimigo que é quem está à frente leva a figura junto do nome */
    const comFigura = (x) => {
      const n = limpo(obj(x) ? x.nome : x);
      if (!n || sem(n) !== sem(p.nome)) return x;
      /* 04/12 (Pacote R, C3): quem o herói ainda não conhece não ganha o nome pela mesa — vai como quem está à frente
         («quem lê o livro à noite (…, o Barão Rubro)»), o mesmo do fato antes de a luta abrir */
      if (!p.conhece) return obj(x) ? { ...x, nome: p.quem } : p.quem;
      if (!p.figura) return x;
      const nn = n + " (" + p.figura + ")";
      return obj(x) ? { ...x, nome: nn } : nn;
    };
    const inimigos = Array.isArray(estado.inimigos) ? { inimigos: estado.inimigos.map(comFigura) } : {};
    const f = oFatoDoEncontro({ ...estado, criatura: p.quem, ...inimigos });
    const O = O_FATO_DO_CONFRONTO;
    const lista = p.outros.length > 1 ? p.outros.slice(0, -1).join(O.junta) + O.ultimo + p.outros[p.outros.length - 1] : p.outros[0] || "";
    const naoE = lista ? [O.naoE.replace("{outros}", lista).replace("{quem}", p.quem)] : [];
    return { resolucao: f.resolucao, naoPode: [...f.naoPode, ...naoE] };
  } catch { return base; }
}

/* O NOME QUE A QUEST ESCONDE NÃO SAI POR LINHA NENHUMA (04/12, Pacote S do lote da 21.ª, a bancada do R, C3).
   No confronto, o ACABOU DE e o veto diziam «quem lê o livro à noite (um homem, o Barão Rubro)» — o herói ainda
   não o viu, e a quest esconde o nome (a-quest-manda.js, o elenco: `escondido`, a gente do vilão que ele não viu
   e cujo nome nenhuma escolha revelou, `sabidos`) — e, duas linhas abaixo, `EM CENA   Doran Barba-Ruiva, o Barão
   Rubro`: a lista da cena lia o nome da mesa da luta. A classe é a mesma pessoa, no mesmo turno, com o papel numa
   linha e o nome noutra. A cura é uma régua só, no fim da pauta: o que o elenco diz escondido sai em TODA linha
   (presença, veto da cena, «quem atende», luta, EM CENA) como o herói o conhece — o rótulo do papel, e o título
   que o nome traz depois da vírgula (o mesmo que o fato do confronto já diz).
     osNomesEscondidos(passos) → [{ nome, comoSeDiz }]
     semONomeEscondido(pauta, escondidos) → a pauta (o mesmo objeto quando nada muda)
   Só o nome inteiro, e a parte antes da vírgula, contam — nunca dentro de outro nome («Piotr» não é «Piotr
   Coração-de-Ferro»). Quem o herói já viu (ou cujo nome uma escolha revelou) não está escondido: o nome volta. */
export const O_NOME_ESCONDIDO = Object.freeze({
  comTitulo: "{rotulo} ({titulo})",
  semRotulo: "alguém que você ainda não conhece pelo nome",
  /* o pedaço do nome antes da vírgula só conta com este tanto de letras (um nome curto demais casa com tudo) */
  minimo: 3,
});
const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* O QUE A MESA JÁ MOSTROU (04/12, Pacote U do lote da 21.ª, a 25.ª sessão, V2). Na luta da Alfândega a tela dizia
   «🗺 Terreno: no meio da praça: Wren Voz-Grave», «⚔ Ordem de cada rodada: Gareth → Wren Voz-Grave → Greta» e
   «🎲 Gareth → Wren Voz-Grave: … acerta, 13 de dano»; a pauta, depois da régua, dizia «quem guarda A Alfândega
   Tortuosa… morreu na luta», e os envelopes da luta, «Wren Voz-Grave — 13 de dano [CAIU]». A mesma pessoa com
   duas designações no mesmo pedido, nada ligando as duas — e a prosa matou a companheira. A régua decide pelo que
   quem joga VÊ: o nome que a mesa de luta põe na tela (a grade, a ordem, a linha do dado) deixou de ser segredo,
   e cede em TODA linha. A mesa mostra quem está na luta aberta e quem caiu numa luta (o livro de fatos guarda a
   queda: `derrotado`) — a tela mostrou o nome, e o chip «A luta · X caiu» continua lá.
     oQueAMesaMostra({ combate, factos }) → [nome]
   osNomesEscondidos(passos, { mostra }) não devolve quem a mesa já mostrou. */
export function oQueAMesaMostra(estado) {
  try {
    const e = obj(estado) || {};
    const out = [];
    const por = (n) => { const x = limpo(n); if (x && !out.some((y) => sem(y) === sem(x))) out.push(x); };
    for (const i of arr(obj(e.combate) && e.combate.inimigos)) por(obj(i) ? i.nome : i);
    const fp = obj(obj(e.factos) && e.factos.pessoas) || {};
    for (const v of Object.values(fp)) if (obj(v) && obj(v.derrotado)) por(v.nome);
    return out;
  } catch { return []; }
}
export function osNomesEscondidos(passos, opcoes) {
  try {
    const O = O_NOME_ESCONDIDO;
    const mostra = arr(obj(opcoes) && opcoes.mostra).map((x) => sem(x)).filter(Boolean);
    const out = [];
    for (const p of arr(passos)) {
      for (const g0 of arr(obj(p) && p.elenco)) {
        const g = obj(g0);
        const nome = g ? limpo(g.nome) : "";
        if (!g || g.escondido !== true || !nome || out.some((x) => sem(x.nome) === sem(nome))) continue;
        if (mostra.includes(sem(nome))) continue;
        const titulo = nome.includes(",") ? limpo(nome.slice(nome.indexOf(",") + 1)) : "";
        const rotulo = limpo(g.rotulo);
        const comoSeDiz = rotulo ? (titulo ? O.comTitulo.replace("{rotulo}", rotulo).replace("{titulo}", titulo) : rotulo) : O.semRotulo;
        out.push(Object.freeze({ nome, comoSeDiz }));
      }
    }
    return out;
  } catch { return []; }
}
function aTrocaDoEscondido(escondidos) {
  const pares = [];
  for (const e0 of arr(escondidos)) {
    const e = obj(e0);
    const nome = e ? limpo(e.nome) : "";
    const como = e ? limpo(e.comoSeDiz) : "";
    if (!nome || !como || sem(nome) === sem(como)) continue;
    pares.push([nome, como]);
    const base = nome.includes(",") ? limpo(nome.slice(0, nome.indexOf(","))) : "";
    if (base.length >= O_NOME_ESCONDIDO.minimo && !sem(como).includes(sem(base))) pares.push([base, como]);
  }
  if (!pares.length) return null;
  /* o mais comprido primeiro: o nome inteiro antes do pedaço dele */
  pares.sort((a, b) => b[0].length - a[0].length);
  const mapa = new Map(pares);
  /* nem colado a outra letra, nem seguido de outro nome próprio (o sobrenome de outra pessoa). Sem a bandeira
     «i»: o nome próprio se escreve com maiúscula, e com ela o \p{Lu} casaria qualquer palavra */
  const rx = new RegExp(`(?<![\\p{L}\\p{N}-])(${pares.map(([n]) => escRx(n)).join("|")})(?![\\p{L}\\p{N}-])(?!\\s+(?:d[aeo]s?\\s+)?\\p{Lu})`, "gu");
  return (s) => (typeof s === "string" ? s.replace(rx, (m) => mapa.get(m) || m) : s);
}
export function semONomeEscondido(pauta, escondidos) {
  try {
    const troca = aTrocaDoEscondido(escondidos);
    if (!troca || pauta == null) return pauta;
    if (typeof pauta === "string") return troca(pauta);
    if (typeof pauta !== "object" || Array.isArray(pauta)) return pauta;
    let mudou = false;
    const out = {};
    for (const [k, v] of Object.entries(pauta)) {
      if (Array.isArray(v)) {
        const n = v.map((l) => troca(l));
        if (n.some((l, i) => l !== v[i])) { mudou = true; out[k] = n; } else out[k] = v;
      } else if (typeof v === "string") {
        const n = troca(v);
        if (n !== v) mudou = true;
        out[k] = n;
      } else out[k] = v;
    }
    return mudou ? out : pauta;
  } catch { return pauta; }
}
