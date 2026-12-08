/* ============================================================
   O CONFRONTO DA QUEST — a besta em cena, pelo cartão do encontro
   (S7, 17/11/2026) — src/o-confronto-da-quest.js

   A sessão de 15/11 fechou «O Que Desce ao Anoitecer» sem a besta
   aparecer (mente/lancamento/analise-jogo.md, P0-3). A regra do motor já
   diz que a etapa de confronto só fecha com ela em cena
   (O_CLIMAX_DA_QUEST, biblioteca-de-quests.js); este módulo é o lado que
   a põe lá:

     oConfrontoAqui(passos, onde, { mundo, aberto }) → estado | null
       Os passos ativos (osPassosDasQuests, a-quest-manda.js) dizem que
       etapa de confronto pede quem, e onde é o covil. Com o herói NO
       covil (noLugarDoPasso), nasce o encontro — o mesmo estado de
       encontro-na-estrada.js, com a tabela do confronto
       (ESCOLHAS_DO_CONFRONTO): espreitar, falar, capturar, lutar, recuar,
       cada uma com o veredito antes do clique. O herói chega primeiro (é
       ele quem procura), e todo dado falhado é luta: não há clímax sem
       risco. A ficha de quem se encontra sai do mundo (chefePorNome): o
       nível e a ameaça do servo, nunca um número inventado aqui.

     oLivroDoEncontro(livro, estado, { dia, turno }) → livro
       O encontro resolvido escreve «encontrado» no livro de factos, pelo id
       do papel — é o facto que a etapa de confronto exige. A captura
       escreve também a queda (rendido: o «poupou» da ficha). Recuar não
       escreve nada: quem recuou não esteve frente a frente. E o desfecho
       que abre luta também não (S7c): quem decide é o fim da luta — vencer
       escreve a queda; perder ou fugir não escreve nada.

     aDerrotaNoConfronto(estado, como) → { chave, efeitos, acabou, naoPode } | null
       S7c (17/11, a sessão jogada): a luta do confronto PERDIDA, ou fugida,
       não fecha nada — a besta segue viva e solta, a etapa continua aberta
       e o confronto pode ser tentado de novo. O que ela devolve: a chave do
       confronto (o App guarda-a: a besta fica ALERTA, e o cartão seguinte
       nasce com ela já a ver o herói — o Espreitar some, pela regra de
       sempre do cartão), o preço que não é da luta (o relógio do vilão anda
       um passo, pela porta de EFEITOS_DA_QUEST) e a linha da pauta que diz
       ao Narrador o que de facto aconteceu. A bolsa, as horas e o cativeiro
       já os cobra a saída da luta (saida-da-luta.js) — aqui não se repete.

   PURO E DETERMINÍSTICO. Nenhuma sorte aqui (o dado é do App, pela semente
   do turno); o `null` e o lixo dão null ou o livro de antes — nunca lançam.
   ============================================================ */
import { noLugarDoPasso } from "./a-quest-manda.js";
import { chefePorNome } from "./mundo-base.js";
import { QUEM_FALA, ESCOLHAS_DO_CONFRONTO, escolhasDoEncontro, O_SEU_JEITO } from "./encontro-na-estrada.js";
import { anotarTurno, RESOLVER_NOME } from "./livro-de-factos.js";
import { aEscolhaDoAtaque, aEscolhaDeAtacar, osAdversariosDoEncontro, aLinhaDoAtaque, oAlvoDaLeitura } from "./a-luta-e-a-cena.js";
import { aFraseEmpunha, aFraseApontaPara, aFraseNomeia, semOArmamento } from "./o-que-o-heroi-empunha.js";
import { O_OUVIDO, oOuvido } from "./o-ouvido.js";
import { aCartaDaFrase } from "./motor/a-quest-ate-o-fim.js";

/* `ameacaSemFicha`: quem o mundo não acha pelo nome (um servo de uma
   campanha antiga) entra pela ameaça do meio dos tenentes (chefesDoMundo:
   competente, elite ou lendário). `naoEscreve`: os desfechos que não são
   encontro. `rendido`: os que são também uma queda sem sangue. */
export const O_CONFRONTO_DA_QUEST = Object.freeze({
  ameacaSemFicha: "competente",
  naoEscreve: Object.freeze(["recuou"]),
  rendido: Object.freeze(["capturou"]),
  /* S7c: o desfecho com luta não escreve o encontro — a derrota passava
     por aqui (o «descoberto» do Espreitar falhado escrevia «encontrado», e
     o assobio fechava a etapa com a besta livre) */
  lutaNaoEscreve: true,
  /* S7c: os fins de luta que não são vitória, e o que custam além da
     saída da luta: um passo do relógio do vilão */
  derrota: Object.freeze({
    comos: Object.freeze(["derrota", "queda", "encerrada", "fuga"]),
    efeitos: Object.freeze([Object.freeze({ tipo: "relogio_do_fio", n: 1 })]),
    tetoDeAlertas: 24,
  }),
  porque: "a etapa de confronto só fecha com a besta em cena (O_CLIMAX_DA_QUEST); o encontro no covil é o que a põe lá",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).trim();
const chaveDe = (c) => `${c.quest}|${c.etapa}|${c.papel}`;

export function oConfrontoAqui(passos, onde, opcoes) {
  try {
    const o = obj(opcoes) || {};
    const W = obj(o.mundo) || {};
    const recusados = new Set(arr(o.recusados).map(String));
    const alertas = new Set(arr(o.alertas).map(String));
    for (const p of arr(passos)) {
      const c = obj(p) && obj(p.confronto);
      if (!c || !limpo(c.quem) || !obj(c.covil)) continue;
      if (!noLugarDoPasso(c.covil, onde)) continue;
      const quest = { quest: limpo(p.quest), etapa: limpo(p.etapa), papel: limpo(c.papel) };
      if (recusados.has(chaveDe(quest))) continue;
      const alerta = alertas.has(chaveDe(quest));
      let ficha = null;
      try { ficha = c.nome ? chefePorNome(W.semente, W.mapa, W.genero, c.nome, W.lex) : null; } catch { ficha = null; }
      const ameaca = (ficha && ficha.ameaca) || O_CONFRONTO_DA_QUEST.ameacaSemFicha;
      const nivel = ficha && Number.isFinite(Number(ficha.nivel)) ? Number(ficha.nivel) : null;
      /* gente fala («Nome, o Título»); o bicho só se a espécie fala (QUEM_FALA) */
      const gente = limpo(c.nome).includes(",");
      const fala = gente || (!!ficha && QUEM_FALA.includes(ficha.especie));
      const nomeNaLuta = limpo(c.nome) || limpo(c.quem);
      return oEstadoFrenteAFrente({
        criatura: limpo(c.quem), nome: nomeNaLuta, ameaca, nivel, fala, alerta,
        /* `covilCidade` (lote Q, 01/12): campo novo e aditivo — é por ele que o
           cartão sabe se o herói ainda está no covil (oConfrontoForaDoCovil) */
        quest: { ...quest, alvo: limpo(c.id), nome: nomeNaLuta, covil: limpo(c.covil.nome), covilCidade: limpo(c.covil.cidade) },
      });
    }
    return null;
  } catch { return null; }
}

/* O ESTADO FRENTE A FRENTE (07/12, Pacote AG do lote da 21.ª): o cartão do confronto é um só, venha quem vier — a
   besta que a quest põe no covil (oConfrontoAqui) ou o inimigo que a lei do mundo põe à frente do herói
   (a-luta-que-a-lei-abre.js#oEncontroDaLei: o guardião do andar). Um molde de estado só, para as duas portas não
   divergirem: `quest` (o papel da quest) ou `lei` ({ id, inimigo, nome, andar }), nunca os dois. */
export function oEstadoFrenteAFrente(dados) {
  const d = obj(dados) || {};
  const ameaca = limpo(d.ameaca) || O_CONFRONTO_DA_QUEST.ameacaSemFicha;
  const nivel = Number.isFinite(Number(d.nivel)) && d.nivel !== null ? Number(d.nivel) : null;
  const alerta = !!d.alerta;
  const nome = limpo(d.nome) || limpo(d.criatura);
  return {
    versao: 1,
    tabela: "confronto",
    fase: "escolha",
    criatura: limpo(d.criatura), ameaca, quantos: 1,
    inimigos: [{ nome, ameaca, ...(nivel != null ? { nivel } : {}) }],
    nivelRef: nivel,
    perigo: null,
    importante: true, lendario: ameaca === "lendario", aEvitar: false, razao: null,
    fala: !!d.fala, fugaAberta: true, naoInveste: "importante",
    clima: null, sinal: null, pedido: null,
    quemViu: alerta ? "eles" : "heroi",
    ...(alerta ? { alerta: true } : {}),
    percepcao: null,
    escolha: null, teste: null, desfecho: null,
    ...(obj(d.quest) ? { quest: d.quest } : obj(d.lei) ? { lei: d.lei } : {}),
  };
}

/* A FICHA DE QUEM SE ENCONTROU: quem a quest pôs à frente entra no registo
   da gente (o sítio, o dia, inimigo), pela porta de sempre — é assim que o
   papel dele ganha id e o «encontrado» e o «derrotou» passam a contar.
   Quem já lá está fica como está (null: nada a fazer). */
export function aFichaDoEncontrado(estado, npcs, opcoes) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const nome = q ? limpo(q.nome) : "";
    if (!nome || limpo(q.alvo) || e.fase !== "resolvido") return null;
    if (obj(npcs) && obj(npcs[nome])) return null;
    const o = obj(opcoes) || {};
    /* 08/12 (Pacote AI do lote da 21.ª, AI2): o sítio sozinho não diz a cidade — a Torre dá o mesmo nome à feira de
       todo andar, e a fera do Andar 1 «estava» no Andar 2. A ficha nasce com a cidade do covil (`covilCidade`, que o
       cartão já guarda), e cena.js#cidadeDe a lê antes do sítio. Campo do registo que já existia para quem tem cidade. */
    const cidade = limpo(q.covilCidade);
    return { nome, conhecidoEm: Number.isFinite(Number(o.dia)) ? Number(o.dia) : 0, local: limpo(q.covil), ...(cidade ? { cidade } : {}), relacao: "inimigo", status: "vivo", consultas: 0 };
  } catch { return null; }
}

/* a chave que o App guarda quando o herói recua: o mesmo confronto não
   volta a abrir enquanto ele não sair do covil */
export function aChaveDoConfronto(estado) {
  const q = obj(estado) && obj(estado.quest);
  return q ? chaveDe(q) : "";
}

export function oLivroDoEncontro(livro, estado, opcoes) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const d = e && obj(e.desfecho);
    /* 03/12 (Pacote D do lote da 21.ª): e a jogada própria («Do seu jeito», O_SEU_JEITO de
       encontro-na-estrada.js) — o sucesso dela é o mesmo fato que a etapa de confronto exige */
    if (!q || !d || e.fase !== "resolvido" || !(ESCOLHAS_DO_CONFRONTO.escolhas[e.escolha] || (e.escolha === O_SEU_JEITO.id && e.seuJeito))) return livro;
    if (O_CONFRONTO_DA_QUEST.naoEscreve.includes(d.id)) return livro;
    if (O_CONFRONTO_DA_QUEST.lutaNaoEscreve && d.luta) return livro;
    /* o servo que ainda não entrou no registo não tem id: escreve-se pelo id
       que o registo lhe vai dar (`npc|Nome`, RESOLVER_NOME) — o mesmo que o
       papel resolve quando a ficha dele entra (aFichaDoEncontrado) */
    const quem = limpo(q.alvo) || (limpo(q.nome) ? RESOLVER_NOME.prefixoDoRegisto + limpo(q.nome) : "");
    if (!quem) return livro;
    const o = obj(opcoes) || {};
    const ocorrido = { dia: o.dia, turno: o.turno, encontros: [{ quem, como: d.id }] };
    if (O_CONFRONTO_DA_QUEST.rendido.includes(d.id)) ocorrido.derrotados = [{ nome: quem, como: "rendido" }];
    return anotarTurno(livro, ocorrido).factos;
  } catch { return livro; }
}

/* A DERROTA NO CONFRONTO (S7c). `como`: o desfecho do fecho da luta
   (notarFechoDaLuta: derrota, queda, encerrada) ou «fuga». A vitória e o
   lixo dão null — nada a cobrar. */
export function aDerrotaNoConfronto(estado, como) {
  try {
    const e = obj(estado);
    const q = e && obj(e.quest);
    const D = O_CONFRONTO_DA_QUEST.derrota;
    if (!q || !limpo(q.quest) || !D.comos.includes(como)) return null;
    const nome = limpo(q.nome) || limpo(e.criatura) || "a besta";
    const fugiu = como === "fuga";
    return {
      chave: chaveDe(q),
      efeitos: D.efeitos.map((x) => ({ ...x })),
      acabou: [fugiu
        ? `fugi de ${nome}; segue viva e solta, e agora sabe de mim`
        : `${nome} me venceu e foi embora; segue viva e solta, e agora sabe de mim`],
      naoPode: [`narrar ${nome} vencida, presa, domada ou levada: segue solta`],
    };
  } catch { return null; }
}

/* ============================================================
   O CARTÃO À FRENTE (lote Q, 01/12/2026 — a 19.ª sessão jogada, P0-2)

   A prova jogada contou que «o clímax não acontece onde a quest manda». A
   bancada sem IA, com o save da própria sessão, mostrou outra coisa: o
   cartão do confronto ABRE no covil (a Terra Torta) assim que o herói lá
   chega — e foi o resto que falhou:
     · a frase que declara o confronto («entro na toca e encaro o que desce
       ao anoitecer», «disparo um raio da varinha nela») ia ao Narrador como
       conversa, com o veto «a escolha é do jogador», e o cartão ficava onde
       estava; o próprio cartão promete «ou escreva o que você faz»;
     · o cartão seguia o herói para fora do covil (o Posto Partido, dias
       depois) e, à partida, a estrada dizia «há alguma coisa na estrada à
       frente» — a criatura parecia um encontro de estrada (T34).

   A CLASSE: o cartão à frente não era a cena. Fecha-se em três peças:
     aEscolhaDoCartaoPelaFrase(estado, turno) → id | null
       A frase escrita com o cartão aberto é a resposta à pergunta dele
       quando o SISTEMA a lê como uma das escolhas: a família do ouvido
       (lutar → Lutar; falar/convencer → Falar, se a criatura fala) ou a
       perícia do desafio que o catálogo rolaria (Furtividade → Espreitar,
       ou Esconder-se na estrada). O alvo, quando o ouvido resolveu um, tem
       de ser quem está do outro lado; resolvido noutra pessoa, a frase é
       com ela, e o cartão fica. A escolha tem de estar disponível (a mesma
       régua do cartão). Nunca uma palavra da frase.
     oConfrontoForaDoCovil(estado, onde) → boolean
       O cartão do confronto com o herói já fora do covil: a fiação fecha-o
       como um recuo (não escreve nada: quem saiu não esteve frente a frente).
     aLinhaDoEncontroAFrente(estado) → texto
       A linha de quem quer partir com o cartão por decidir — a criatura
       «à sua frente» no confronto, «na estrada» na estrada.
   ============================================================ */
export const A_FRASE_DIANTE_DO_CARTAO = Object.freeze({
  /* a família do ouvido (o-ouvido.js) → a escolha, por tabela do cartão. Na
     estrada, Negociar paga tributo: um preço em moedas não sai de uma frase
     sem o veredito à vista (a lei «o veredito antes do clique»), e fica no
     toque do cartão */
  porFamilia: Object.freeze({
    confronto: Object.freeze({ lutar: "lutar", falar: "negociar", convencer: "negociar" }),
    estrada: Object.freeze({ lutar: "lutar" }),
  }),
  /* 04/12 (Pacote X, V10): PAGAR a quem está do outro lado (o subtipo do ouvido, com a forma «para: outro») é
     uma proposta, e a proposta é o Falar. «Pago a dívida de Quilla» diante de quem cobra marca o Falar; o que se
     paga, se se paga, é o veredito que a quest já tem. Dar ou mostrar uma COISA (o pão, a capa, o selo) não é
     isto: é o gesto que o cartão não oferece, e vai ao «Do seu jeito» (Pacote D). Tomar (pegar, furtar) também não.
     Na estrada, não: Negociar paga tributo, e o tributo fica no toque (a régua de cima) */
  /* `subtipos`: o subtipo da troca que é proposta, e para quem a forma aponta (pagar AO outro; pedir que o outro
     faça ou deixe — «peço ao ogro que me deixe passar» —, cuja forma aponta ao herói) */
  porProposta: Object.freeze({ confronto: "negociar", estrada: null, para: "outro", subtipos: Object.freeze({ pagar: "outro", pedir: "heroi" }) }),
  /* a perícia do desafio que a frase rolaria (pericias.js) → a escolha */
  porPericia: Object.freeze({
    confronto: Object.freeze({ furtividade: "espreitar" }),
    estrada: Object.freeze({ furtividade: "esconder" }),
  }),
  naCena: "aqui",
  /* 01/12 (a junção dos lotes Q e P): a frase MARCA a escolha no cartão, como
     o toque marca, e é o botão do cartão que rola — o veredito antes do clique.
     Uma ação, uma forma: o ataque por frase (a-luta-e-a-cena.js) já fazia assim. */
  /* 05/12 (Pacote AA, a 26.ª, miúdo 3): a linha dizia o mecanismo («o cartão do encontro marca… o dado e o preço estão
     nele») — o sistema falando de si. Na tela, só o gesto: a escolha marcada e o preço já estão à vista no cartão */
  marcada: "✦ Você se decide — falta só dar o passo.",
  aFrente: Object.freeze({
    confronto: "{quem} está à sua frente: primeiro, o que você faz?",
    estrada: "Há alguma coisa na estrada à frente: primeiro, o que você faz?",
  }),
  porque: "a 19.ª sessão: o cartão do confronto abria no covil, mas a frase que o enfrentava não chegava a ele, e ele seguia o herói para fora",
});

const semAcento = (x) => String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
/* quem está do outro lado: os nomes e ids da luta, o id do papel, e o rótulo */
function eDoOutroLado(estado, alvo) {
  const id = limpo(alvo.id);
  const ids = arr(estado.inimigos).map((x) => limpo(obj(x) ? x.id : "")).concat([limpo(obj(estado.quest) ? estado.quest.alvo : "")]).filter(Boolean);
  if (id && ids.length) return ids.includes(id);
  const nomes = arr(estado.inimigos).map((x) => semAcento(obj(x) ? x.nome : x)).concat([semAcento(estado.criatura)]).filter(Boolean);
  return nomes.includes(semAcento(alvo.nome));
}

/* 04/12 (Pacote X, V10): A QUEM A FRASE SE DIRIGE. O alvo que o ouvido resolveu noutra pessoa só tira a frase do
   cartão quando a frase DIZ essa pessoa — e não como assunto. «Digo a ela que vim tratar da dívida de Quilla» fala
   com quem está à frente sobre Quilla: o nome depois de «de», «por», «sobre» é o assunto da fala, e não o ouvinte.
   E o pronome que o ouvido deu à companheira («quero conversar com ela») não a diz: com o cartão aberto, quem está
   à frente é quem se ouve. Sem a frase (os leitores antigos), vale a régua de antes. */
function soComoAssunto(frase, nome) {
  const toks = semAcento(frase).split(/[^a-z0-9-]+/).filter(Boolean);
  const cab = semAcento(nome).split(/[^a-z0-9-]+/).filter((w) => w.length >= O_ATO_PRINCIPAL.nomeMin);
  const inicios = toks.map((t, i) => (cab.includes(t) && !cab.includes(toks[i - 1]) ? i : -1)).filter((i) => i >= 0);
  return inicios.length > 0 && inicios.every((i) => O_ATO_PRINCIPAL.assunto.includes(toks[i - 1]));
}
function oAlvoTiraDoCartao(e, alvo, frase) {
  if (!alvo || !limpo(alvo.nome) || eDoOutroLado(e, alvo)) return false;
  if (frase == null) return true;
  return aFraseNomeia(frase, alvo.nome) && !soComoAssunto(frase, alvo.nome);
}
/* a troca que é proposta: o herói dá a quem está do outro lado (a forma do ouvido) */
const eProposta = (leitura) => {
  const P = A_FRASE_DIANTE_DO_CARTAO.porProposta;
  const para = leitura && Object.prototype.hasOwnProperty.call(P.subtipos, limpo(leitura.subtipo)) ? P.subtipos[limpo(leitura.subtipo)] : null;
  return !!(para && limpo(leitura.familia) === "trocar" && obj(leitura.forma) && leitura.forma.para === para);
};

export function aEscolhaDoCartaoPelaFrase(estado, turno) {
  try {
    const e = obj(estado);
    const T = obj(turno);
    if (!e || !T || e.fase !== "escolha") return null;
    const A = A_FRASE_DIANTE_DO_CARTAO;
    const tabela = e.tabela === "confronto" ? "confronto" : "estrada";
    const alvo = obj(T.alvo);
    if (oAlvoTiraDoCartao(e, alvo, T.frase == null ? null : String(T.frase))) return null;
    const id = A.porFamilia[tabela][limpo(T.familia)] || (T.proposta ? A.porProposta[tabela] : null) || A.porPericia[tabela][limpo(T.pericia)] || null;
    if (!id) return null;
    const v = escolhasDoEncontro(e, {}).find((x) => x.id === id);
    return v && v.disponivel ? id : null;
  } catch { return null; }
}

export function oConfrontoForaDoCovil(estado, onde) {
  try {
    const e = obj(estado);
    /* 07/12 (Pacote AG): o cartão do inimigo da lei (o guardião do andar) fica no andar dele — fora dele, é um recuo */
    const L = e && obj(e.lei);
    if (L && e.tabela === "confronto" && e.fase === "escolha" && limpo(L.andar)) {
      const o = obj(onde);
      return !!o && !!limpo(o.cidade) && semAcento(o.cidade) !== semAcento(L.andar);
    }
    const q = e && obj(e.quest);
    if (!q || e.tabela !== "confronto" || e.fase !== "escolha" || !limpo(q.covil)) return false;
    const o = obj(onde);
    if (!o) return false;
    return !noLugarDoPasso({ nome: q.covil, cidade: limpo(q.covilCidade) }, o);
  } catch { return false; }
}

export function aLinhaDoEncontroAFrente(estado) {
  const e = obj(estado);
  const A = A_FRASE_DIANTE_DO_CARTAO.aFrente;
  if (e && e.tabela === "confronto") return A.confronto.replace("{quem}", (limpo(e.criatura) || "a criatura").replace(/^./, (c) => c.toUpperCase()));
  return A.estrada;
}

/* ---------------- O CARTÃO ESPERA A ESCOLHA (01/12/2026, a 20.ª sessão) ----------------
   Com o cartão «Frente a frente» aberto, «Antes que ela me veja, solto uma
   flecha nela» foi lido pelo ouvido como ação comum, não marcou o cartão, e
   o Narrador narrou a flecha desviada: a ficção resolveu o que só o cartão
   resolve. Os lotes P e Q mapeavam algumas famílias do ouvido para escolhas
   e deixavam o resto passar ao Narrador — e o resto é infinito.

   A CLASSE: enquanto o encontro está na fase da escolha, nenhuma frase
   chega ao Narrador como ação. Ou ela é uma escolha do cartão (e MARCA a
   escolha: é o botão do cartão que lança, com o dado e o preço à vista),
   ou o sistema responde com a linha de quem tem o encontro à frente, sem
   chamada de IA e sem gastar o turno. A pergunta e o olhar seguem a mesma
   régua: se há uma escolha do cartão para isso (a perícia que o catálogo
   rolaria), é ela, e o veredito dela é a resposta; se não, a linha — o
   cartão já mostra o que se sabe de quem está à frente.

     oCartaoDianteDaFrase(estado, turno) → { marca, linha } | { espera } | null
       `turno`: { frase, leitura (a do ouvido, ou null), pericia (a do
       desafio que a frase rolaria), armamento (o-que-o-heroi-empunha.js#
       oArmamentoDaFicha), escolhas (escolhasDoEncontro, com o bônus) }.
       Pela ordem: o ataque que o ouvido leu (Lote P); o ataque pelo que o
       herói empunha — a arma, a munição ou a habilidade de ataque da ficha
       apontada para quem está do outro lado, seja qual for o verbo; a
       escolha pela família e pela perícia (Lote Q); e, sem nenhuma, a espera.
       Fora da fase da escolha, null (a frase segue o turno de sempre). */
export const O_CARTAO_ESPERA = Object.freeze({
  /* a leitura que não é um gesto do herói não marca nada (a negada, a condicional) */
  naoMarca: Object.freeze(["negada", "condicional"]),
  porque: "a 20.ª sessão: com o cartão do encontro aberto, a frase que não virava escolha ia ao Narrador, e a ficção resolvia o que só o cartão resolve",
});

/* o alvo da leitura, e a companheira também (o ouvido a dá à parte, em `companheiro`):
   a frase com quem está do lado de cá nunca é uma escolha do cartão */
const oAlvoDoTurno = (leitura) => oAlvoDaLeitura(leitura) || (leitura && limpo(leitura.companheiro) ? { nome: limpo(leitura.companheiro), id: "", estado: "aqui" } : null);

function oAtaquePeloQueEmpunha(estado, T, leitura, escolhas) {
  if (leitura && (leitura.negada || leitura.condicional || leitura.pergunta)) return null;
  if (!aFraseEmpunha(T.frase, T.armamento)) return null;
  if (!osAdversariosDoEncontro(estado).length) return null;
  /* para onde a frase aponta, sem as palavras do que o herói empunha: «guardo a besta» não é a
     Besta do outro lado, ainda que o ouvido leia a palavra comum como o adversário */
  const resto = semOArmamento(T.frase, T.armamento);
  /* quem está do outro lado: o rótulo da mesa inteiro (ou a cabeça dele) e os nomes de combate,
     palavra a palavra — ou um pronome de alvo */
  const nomes = arr(estado.inimigos).map((x) => limpo(obj(x) ? x.nome : x)).filter(Boolean);
  const rotulo = limpo(estado.criatura);
  /* e as palavras comuns que o ouvido já lê como o adversário de um encontro aberto («a fera», «o bicho») */
  const nomeiaAdv = nomes.some((n) => aFraseNomeia(resto, n)) || (!!rotulo && aFraseApontaPara(resto, [rotulo])) || O_OUVIDO.adversario.genericos.some((g) => aFraseNomeia(resto, g));
  const aponta = nomeiaAdv || aFraseApontaPara(resto, []);
  /* o alvo que o ouvido resolveu noutra pessoa, e que a frase DIZ pelo nome: o gesto é com ela */
  const alvo = oAlvoDoTurno(leitura);
  if (alvo && !eDoOutroLado(estado, alvo) && aFraseNomeia(resto, alvo.nome) && !nomeiaAdv) return null;
  if (!aponta) return null;
  return aEscolhaDeAtacar(estado, escolhas);
}

/* ---------------- A ESCOLHA DITA PELO QUE ELA É (03/12/2026, Pacote K, a 23.ª sessão) ----------------
   «Recuo devagar, sem tirar os olhos dele» com o cartão do confronto aberto marcou «Do seu jeito», e
   «Ataco-o já, de espada na mão» não marcou nada: o ouvido leu «mover» e «agir» (a ênclise esconde o
   alvo), e as famílias e perícias do Lote Q não chegavam a «Recuar» nem a «Lutar». O cartão OFERECE as
   escolhas, e a frase que diz uma delas é ela.

   A CLASSE: cada escolha do cartão diz-se em palavras (O_QUE_A_ESCOLHA_DIZ, uma frase por escolha das
   duas tabelas), e a frase casa-se com elas pelo CONTEÚDO — a mesma régua das cartas da quest
   (motor/a-quest-ate-o-fim.js#aCartaDaFrase: o texto de uma só é dela, o partilhado fica a meio, a
   negada, a pergunta e o olhar não escolhem). Só as escolhas disponíveis contam. Uma à frente: marca-a.
   Duas no páreo: o cartão pergunta (a linha de sempre, sem «Do seu jeito», porque a frase disse escolhas
   do cartão). Nenhuma: segue como antes — o «Do seu jeito» é para o que o cartão não oferece.
     aEscolhaDoCartaoPeloConteudo(estado, turno) → { marca } | { empate: [ids] } | null */
export const O_QUE_A_ESCOLHA_DIZ = Object.freeze({
  confronto: Object.freeze({
    /* 04/12 (Pacote X, V10): «de perto» saiu do espreitar — chegar perto é o caminho até o ato, e não o ato
       («chego perto e pago a dívida» marcava Espreitar); o que espreitar é: ver sem ser visto, esgueirar-se.
       O Falar ganhou o que se diz frente a frente (propor, pedir, pagar o que se deve). O recuar perdeu «para
       trás», que casava com «por trás das caixas» de quem se esgueira */
    espreitar: "espreitar, espiar, observar e vigiar às escondidas, esgueirar sem ser visto",
    negociar: "falar, conversar e negociar frente a frente: propor um acordo, pedir, pagar o que se deve",
    capturar: "capturar e prender com a corda, amarrar e imobilizar",
    lutar: "lutar: atacar e golpear com a arma, de frente",
    recuar: "recuar, afastar e retirar antes de ser visto, voltar atrás",
  }),
  estrada: Object.freeze({
    evitar: "contornar, desviar e dar a volta por fora",
    esconder: "esconder e ocultar, agachado e quieto",
    negociar: "falar, negociar e pagar um tributo",
    emboscar: "emboscar e surpreender: chegar sem ser visto e cair de surpresa",
    fugir: "fugir e correr para trás antes de ser alcançado",
    lutar: "lutar: atacar e golpear com a arma, de frente",
  }),
  porque: "a 23.ª sessão: «recuo devagar» marcou «Do seu jeito», e «eu o ataco» não marcava nada, com Recuar e Lutar no cartão",
});

export function aEscolhaDoCartaoPeloConteudo(estado, turno) {
  try {
    const e = obj(estado);
    const T = obj(turno) || {};
    if (!e || e.fase !== "escolha") return null;
    const diz = O_QUE_A_ESCOLHA_DIZ[e.tabela === "confronto" ? "confronto" : "estrada"];
    const escolhas = arr(T.escolhas).length ? T.escolhas : escolhasDoEncontro(e, {});
    const opcoes = escolhas.filter((x) => obj(x) && x.disponivel && diz[x.id]).map((x) => ({ id: x.id, texto: diz[x.id] }));
    if (opcoes.length < 2) return null;
    const r = aCartaDaFrase(T.frase, { opcoes, quem: {} }, { leitura: obj(T.leitura) });
    if (!r) return null;
    if (r.tipo === "marca") return { marca: r.opcao };
    return arr(r.opcoes).length >= 2 ? { empate: r.opcoes.slice() } : null;
  } catch { return null; }
}

/* ---------------- O ATO PRINCIPAL GANHA DA CIRCUNSTÂNCIA (04/12/2026, Pacote X, a 25.ª sessão, V10) ----------------
   Com o confronto aberto, «Chego perto de quem conta os braços e pago a dívida de Quilla» marcou Espreitar: o
   ouvido lê o PRIMEIRO verbo da frase (chego: mover), e o conteúdo casou «perto» com o espreitar. Chegar perto
   é o caminho até o ato; o ato é o que se faz lá.

   A CLASSE: a frase de várias orações escolhe pelo que cada oração FAZ. Cada oração é lida pelo ouvido (a mesma
   tabela de verbos, sem lista nova); a oração sem verbo lido («sessenta moedas na mesa», «sem armas»), a negada
   e a condicional não fazem nada; a que faz dá a escolha pela família (porFamilia), pela proposta (porProposta)
   ou pelo conteúdo (O_QUE_A_ESCOLHA_DIZ). A oração de andar (a família de `circunstancia`: «chego perto»,
   «recuo um passo») é circunstância quando há outra oração que age: o ato é o outro. A oração que age com um
   gesto que o cartão não oferece («deixo um balde de leite perto do bicho e me afasto») é o ato principal, e é
   do «Do seu jeito» (Pacote D): nenhuma escolha se marca pela circunstância dela. Uma escolha só, dita pelas orações que agem: marca-a. Duas: o cartão
   pergunta qual (a linha de sempre, com as `ditas`). Nenhuma: segue a régua da frase inteira, como antes.
   Aproximar-se para falar é falar; esgueirar-se para ver é espreitar; recuar e dizer que não quer briga são
   duas escolhas, e o cartão pergunta. */
export const O_ATO_PRINCIPAL = Object.freeze({
  /* a pontuação e as conjunções que coordenam partem a frase em orações */
  oracoes: /[,;:.!?…]+|\s(?:e|mas|porém|porem|então|entao|depois|enquanto)\s/iu,
  /* as preposições que fazem do nome o assunto da fala, e não o ouvinte (soComoAssunto) */
  assunto: Object.freeze(["de", "da", "do", "dos", "das", "por", "pela", "pelo", "sobre"]),
  nomeMin: 3,
  /* a família do ouvido que é caminho, e não ato, quando outra oração age */
  circunstancia: Object.freeze(["mover"]),
  /* a oração de família genérica («fico agachado atrás dos barris»: a postura, sem verbo que o ouvido classifique)
     cede à oração de família própria que diz uma escolha («…observando a coisa»): a postura é o como, e o ver é o ato */
  generica: Object.freeze(["agir"]),
  porque: "a 25.ª sessão: «chego perto… e pago a dívida» marcou Espreitar, e três frases de falar deram «primeiro, o que você faz?»",
});

function aEscolhaPeloAtoPrincipal(e, frase, leitura, escolhas) {
  const partes = String(frase || "").split(O_ATO_PRINCIPAL.oracoes).map((x) => limpo(x)).filter(Boolean);
  if (partes.length < 2) return null;
  const tabela = e.tabela === "confronto" ? "confronto" : "estrada";
  const A = A_FRASE_DIANTE_DO_CARTAO;
  const disponiveis = arr(escolhas).filter((x) => obj(x) && x.disponivel).map((x) => x.id);
  const atos = [];
  for (const o of partes) {
    let l = null;
    try { l = oOuvido(o, {}); } catch { l = null; }
    if (!l || l.negada || l.condicional || l.pergunta || !(Number(l.confianca) > O_OUVIDO.confianca.semVerbo)) continue;
    let id = A.porFamilia[tabela][limpo(l.familia)] || (eProposta(l) ? A.porProposta[tabela] : null) || null;
    /* o conteúdo que fica entre duas escolhas («fico escondido atrás do muro»: espreitar ou recuar) guarda as duas,
       e a outra oração desempata («…vigiando o ogro»: espreitar) */
    let ids = id ? [id] : [];
    if (!id) { const c = aEscolhaDoCartaoPeloConteudo(e, { frase: o, escolhas }); ids = c && c.marca ? [c.marca] : c && arr(c.empate).length ? arr(c.empate) : []; }
    ids = ids.filter((x) => disponiveis.includes(x));
    const daAoOutro = limpo(l.familia) === "trocar" && obj(l.forma) && l.forma.para === A.porProposta.para;
    atos.push({ generica: O_ATO_PRINCIPAL.generica.includes(limpo(l.familia)), id: ids.length === 1 ? ids[0] : null, ids, caminho: O_ATO_PRINCIPAL.circunstancia.includes(limpo(l.familia)), daAoOutro, proposta: eProposta(l) });
  }
  /* pôr as moedas na mesa, dito junto do pagar, é o mesmo pagar: a oração que dá ao outro acompanha a proposta */
  const paga = atos.some((x) => x.proposta && x.id);
  const agem0 = atos.filter((x) => !x.caminho && !(paga && x.daAoOutro && !x.id));
  /* só a postura que aponta uma escolha pelo lugar («atrás») cede; o gesto genérico sem escolha nenhuma («ponho a bolsa no chão») é ato, e é do «Do seu jeito» */
  const agem = agem0.some((x) => !x.generica && x.ids.length) ? agem0.filter((x) => !(x.generica && x.ids.length)) : agem0;
  const principais = agem.length ? agem : atos;
  /* o ato principal que o cartão não oferece: é do «Do seu jeito» */
  if (agem.some((x) => !x.ids.length)) return { gesto: true };
  /* as orações de uma escolha só mandam; a de duas só desempata (a escolha dela que outra oração disse) */
  const certas = [...new Set(principais.map((x) => x.id).filter(Boolean))];
  const duvidas = principais.filter((x) => !x.id && x.ids.length > 1);
  let ditas = certas;
  if (!certas.length && duvidas.length) ditas = duvidas.reduce((acc, x) => acc.filter((y) => x.ids.includes(y)), duvidas[0].ids);
  else if (certas.length === 1 && duvidas.some((x) => !x.ids.includes(certas[0]))) ditas = [...new Set([certas[0], ...duvidas.flatMap((x) => x.ids)])];
  if (ditas.length === 1) return { marca: ditas[0] };
  return ditas.length >= 2 ? { empate: ditas } : null;
}

export function oCartaoDianteDaFrase(estado, turno) {
  const e = obj(estado);
  if (!e || e.fase !== "escolha") return null;
  try {
    const T = obj(turno) || {};
    const leitura = obj(T.leitura);
    const escolhas = arr(T.escolhas).length ? T.escolhas : escolhasDoEncontro(e, {});
    const idP = aEscolhaDoAtaque(e, leitura, escolhas);
    if (idP) return { marca: idP, linha: aLinhaDoAtaque(e) };
    const idA = oAtaquePeloQueEmpunha(e, T, leitura, escolhas);
    if (idA) return { marca: idA, linha: aLinhaDoAtaque(e) };
    /* Pacote X: a frase com quem o herói diz falar (fora do outro lado) não é do cartão; a pergunta e a
       condicional também não. O resto escolhe pelo ato principal, oração a oração */
    const fraseT = String(T.frase || "");
    const comOutro = oAlvoTiraDoCartao(e, oAlvoDoTurno(leitura), fraseT);
    const semGesto = !!leitura && (leitura.condicional || leitura.pergunta);
    const pa = comOutro || semGesto ? null : aEscolhaPeloAtoPrincipal(e, fraseT, leitura, escolhas);
    if (pa && pa.marca) return { marca: pa.marca, linha: A_FRASE_DIANTE_DO_CARTAO.marcada };
    if (pa && pa.empate) return { espera: aLinhaDoEncontroAFrente(e), ditas: pa.empate };
    if (pa && pa.gesto) return { espera: aLinhaDoEncontroAFrente(e) };
    const naoMarca = !!leitura && O_CARTAO_ESPERA.naoMarca.some((k) => leitura[k]);
    const idQ = naoMarca ? null : aEscolhaDoCartaoPelaFrase(e, { frase: fraseT, familia: leitura ? leitura.familia : "", proposta: eProposta(leitura), alvo: oAlvoDoTurno(leitura), pericia: T.pericia });
    if (idQ) return { marca: idQ, linha: A_FRASE_DIANTE_DO_CARTAO.marcada };
    /* Pacote K: a escolha dita pelo que ela é; no empate, o cartão pergunta (`ditas`: não é «Do seu jeito») */
    const k = naoMarca || comOutro ? null : aEscolhaDoCartaoPeloConteudo(e, { frase: T.frase, leitura, escolhas });
    if (k && k.marca) return { marca: k.marca, linha: A_FRASE_DIANTE_DO_CARTAO.marcada };
    if (k && k.empate) return { espera: aLinhaDoEncontroAFrente(e), ditas: k.empate };
    return { espera: aLinhaDoEncontroAFrente(e) };
  } catch { return { espera: aLinhaDoEncontroAFrente(e) }; }
}

/* as chaves guardadas no save (campo novo e aditivo): só texto, sem
   repetir, as mais novas até ao teto */
export function garantirAlertas(x) {
  const vistos = [];
  for (const c of arr(x)) { const k = limpo(c); if (k && !vistos.includes(k)) vistos.push(k); }
  return vistos.slice(-O_CONFRONTO_DA_QUEST.derrota.tetoDeAlertas);
}
