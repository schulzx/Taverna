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
import { chamadoDoMomento } from "./a-cena-do-jogo.js";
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
import { ATRIBUTOS } from "./constantes.js";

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
    Object.freeze({ id: "cena", atalho: 4, prontas: 0, livre: null, abreMao: false }),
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
  }),
  moldes: Object.freeze({
    lugar: "Sobre este lugar: {L}",
    pessoa: "Sobre {N}",
    busca: "Sobre a busca: {T}",
    sombra: "Sobre {R}",
    ficha: "O que faz {X}?",
  }),
  ordemDaLeitura: Object.freeze(["oculto", "cena", "ficha", "busca", "pessoa", "lugar"]),
  dadoNaoE: Object.freeze(["lembrar"]),
  /* quantas palavras da moldura da pergunta caem, no máximo, antes da ação */
  moldura: 3,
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
  heroi: "a ficha (nome, classe, nível, mana, atributos, perícias, habilidades e itens: o que a ficha mostra)",
  onde: "o lugar e a parte do dia (lugarRef, cidadeAtualRef, jornadaRef, minutoRef; PERIODO_DO_DIA)",
  presentes: "quem a tela põe em cena (osPresentesDaCena sobre aListaQueATelaMostra)",
  saidas: "os lugares que a planta mostra daqui (a porta do lugar)",
  bancas: "as bancas da cena com o preço do herói (bancasDaCena)",
  propostas: "as propostas da página",
  doLugar: "o que o herói sabe deste lugar (a-proposta-da-frase.js#oQueSeSabeDoSitio)",
  pessoas: "o que o herói sabe de cada pessoa que conhece (oQueSeSabeDaPessoa, genteDoLivro, os passos das buscas)",
  buscas: "o quadro de cada busca como a tela o mostra (oQuadroNaTela) e o passo de agora (osPassosDasQuests), sem quem está oculto",
  ocultos: "quem a busca ainda esconde, só pelo rótulo (o elenco `escondido` ou sem nome sabido)",
  sombra: "a mão por trás, como o diário a mostra (oVilaoNoDiario)",
  recap: "os fatos da sessão (osFatosDaUltimaVez), o registro de peso (linhaDoArquivo), as pendências (asPendencias) e o fio (oFioMaisQuente)",
  cena: "a ficha da cena, só os estados que se veem (lerCena, sem os que escondem)",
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

  const saidas = arr(e.saidas).filter((x) => (obj(x) && txt(x.nome)) || typeof x === "string").slice(0, T.saidas)
    .map((x) => (typeof x === "string" ? { nome: txt(x), linha: "" } : { nome: txt(x.nome), linha: txt(x.linha) }));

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
      cena = { coisas: c.coisas.map((x) => ({ nome: x.nome, ve: visiveis(x.estados), toque: !!x.toque })), pessoas: c.pessoas.map((x) => ({ nome: x.nome, ve: visiveis(x.estados) })) };
    }
  } catch { cena = null; }

  const mesa = { heroi, onde, presentes, saidas, bancas, propostas, doLugar, pessoas, buscas, ocultos, sombra, recap, cena };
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
  if (f.id === "dado") {
    for (const p of arr(mesa.propostas)) {
      if (prontas.length >= f.prontas) break;
      let n = null;
      try { n = typeof mesa.chamar === "function" ? mesa.chamar(p) : null; } catch { n = null; }
      if (n && n.periciaNome && Number.isFinite(n.dc)) poe(p, { acao: p });
    }
  } else if (f.id === "sabe") {
    if (mesa.onde && txt(mesa.onde.lugar) && mesa.onde.cidade) poe(encher(Mo.lugar, { L: mesa.onde.lugar }), { tipo: "lugar", nome: mesa.onde.lugar });
    const alguem = arr(mesa.pessoas).find((x) => x.aqui && !x.doGrupo) || arr(mesa.pessoas).find((x) => x.busca) || null;
    if (alguem) poe(encher(Mo.pessoa, { N: alguem.nome }), { tipo: "pessoa", nome: alguem.nome });
    const b = arr(mesa.buscas)[0];
    if (b) poe(encher(Mo.busca, { T: b.titulo }), { tipo: "busca", quest: b.quest });
    if (mesa.sombra && mesa.sombra.linhas.length) poe(encher(Mo.sombra, { R: mesa.sombra.nome || mesa.sombra.rotulo }), { tipo: "sombra" });
    for (const x of arr(mesa.pessoas)) if (x !== alguem && (x.aqui || x.busca) && !x.doGrupo) poe(encher(Mo.pessoa, { N: x.nome }), { tipo: "pessoa", nome: x.nome });
  } else if (f.id === "recap" || f.id === "lugar") {
    for (const x of A_SALA_DO_MESTRE.fixas[f.id]) poe(x.texto, { ...x.alvo });
  } else if (f.id === "ficha") {
    const h = mesa.heroi || {};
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
function alvoNaFrase(frase, mesa) {
  const h = mesa.heroi || {};
  for (const tipo of A_SALA_DO_MESTRE.ordemDaLeitura) {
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
export function ehJogada(texto, mesa0) {
  const t = txt(fraseDoJogador(texto));
  if (!t) return false;
  let sp = null;
  try { sp = soPergunta(t); } catch { sp = null; }
  if (sp && sp.pergunta) return !sp.soPergunta;
  if (aInterrogativa(t)) return false;
  let o = null;
  try { o = oOuvido(t, null); } catch { o = null; }
  if (!o || o.pergunta || o.familia === "perguntar_ao_mestre") return false;
  if (Number(o.confianca) < O_OUVIDO.confianca.verbo) return false;
  if (o.familia !== "falar") return true;
  const presentes = arr(obj(mesa0) ? mesa0.presentes : null);
  return presentes.some((x) => { try { return aFraseCita(t, { nome: x.nome }); } catch { return false; } });
}
export function lerAPergunta(texto, mesa0) {
  const mesa = mesaDe(mesa0);
  const t = txt(fraseDoJogador(texto));
  if (!t) return null;
  const nt = norm(t);
  /* a deixa de uma entrada livre: a família é a dela */
  for (const f of A_SALA_DO_MESTRE.familias) {
    if (!f.livre) continue;
    const d = norm(f.livre.deixa).trim();
    if (!nt.startsWith(d)) continue;
    const resto = t.slice(d.length).trim().replace(/[?.!…]+$/, "");
    if (!resto) return congelar({ texto: t, familia: null, alvo: null });
    if (f.id === "dado") return congelar({ texto: t, familia: "dado", alvo: { acao: resto } });
    if (f.id === "lugar") return congelar({ texto: t, familia: "lugar", alvo: { qual: "custa", coisa: resto } });
    const a = alvoNaFrase(resto, mesa);
    if (f.id === "ficha") return congelar({ texto: t, familia: a && a.familia === "ficha" ? "ficha" : null, alvo: a && a.familia === "ficha" ? a.alvo : null });
    const segredo = oSegredoDaPergunta(resto, a && a.alvo, mesa);
    return congelar({ texto: t, familia: a ? a.familia : segredo ? "sabe" : null, alvo: a ? a.alvo : null, ...(segredo ? { segredo } : {}) });
  }
  if (ehJogada(t, mesa)) return congelar({ texto: t, familia: null, alvo: null, jogada: true });
  const a = alvoNaFrase(t, mesa);
  const segredo = oSegredoDaPergunta(t, a && a.alvo, mesa);
  /* a coisa da cena com uma ação que se mede («consigo arrombar a porta?»)
     é pergunta de dado; só a coisa («a porta está trancada?») é da cena */
  const dado = (!a || a.familia === "cena") && !segredo ? aAcaoQueSeMede(t, mesa) : null;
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
  for (let k = 0; k <= Math.min(A_SALA_DO_MESTRE.moldura, corpo.length - 2); k++) {
    let n = null;
    try { n = typeof mesa.chamar === "function" ? mesa.chamar(corpo.slice(k).join(" ")) : null; } catch { n = null; }
    if (n && n.periciaNome && !A_SALA_DO_MESTRE.dadoNaoE.includes(n.desafio)) return n.acao;
  }
  return null;
}

/* ============================================================
   AS RESPOSTAS, UMA POR FAMÍLIA — todas leem só a mesa.
   ============================================================ */
function ondeSeDescobre(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  const busca = (titulo) => arr(mesa.buscas).find((b) => b.titulo === titulo) || null;
  const daBusca = (b) => (b ? b.falta || (b.agora ? encher(F.onde.fio, { T: b.titulo, A: b.agora }) : "") : "");
  if (a.tipo === "oculto") { const s = daBusca(busca(a.busca)); if (s) return s; }
  if (a.tipo === "pessoa") {
    const p = arr(mesa.pessoas).find((x) => x.nome === a.nome);
    if (p && p.aqui) return encher(F.onde.presente, { N: p.nome });
    if (p && p.linhas.length) return p.linhas[0];
  }
  if (a.tipo === "lugar" && a.nome) return encher(F.onde.lugar, { L: a.nome });
  if (a.tipo === "busca") { const s = daBusca(arr(mesa.buscas).find((b) => b.quest === a.quest)); if (s) return s; }
  const b0 = arr(mesa.buscas).find((b) => b.falta || b.agora);
  if (b0) return daBusca(b0);
  const fio = mesa.recap && mesa.recap.fio;
  if (fio && fio.passo) return encher(F.onde.fio, { T: fio.pergunta, A: fio.passo });
  return F.onde.geral;
}
function respostaDoSegredo(segredo, alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  if (segredo === "oculto" || segredo === "sombra") return naoSabe(encher(F.naoSabe[segredo], { R: a.rotulo || (mesa.sombra && mesa.sombra.rotulo) || "" }), ondeSeDescobre(a, mesa));
  if (segredo === "hora") return naoSabe(encher(F.naoSabe.hora, { N: a.nome }), ondeSeDescobre(a, mesa));
  if (a.tipo === "pessoa") return naoSabe(encher(F.naoSabe.pessoa, { N: a.nome }), ondeSeDescobre(a, mesa));
  if (a.tipo === "lugar") return naoSabe(encher(F.naoSabe.lugar, { L: a.nome }), ondeSeDescobre(a, mesa));
  return naoSabe(F.naoSabe.geral, ondeSeDescobre(a, mesa));
}

function responderDado(alvo, mesa) {
  const acao = txt(obj(alvo) ? alvo.acao : alvo);
  let n = null;
  try { n = typeof mesa.chamar === "function" ? mesa.chamar(acao) : null; } catch { n = null; }
  if (!n) return null;
  const a = n.acao.charAt(0).toLowerCase() + n.acao.slice(1);
  if (n.sorte) return fala(encher(F.dado.sorte, { A: a, D: n.sorte }));
  if (n.semDado || !n.periciaNome) return fala(encher(F.dado.semDado, { A: a }));
  return bilheteDoNumero(n);
}

function responderSabe(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  const S = F.sabe;
  if (a.tipo === "lugar") {
    const aqui = mesa.onde && norm(mesa.onde.lugar) === norm(a.nome);
    if (!aqui) {
      const s = arr(mesa.saidas).find((x) => norm(x.nome) === norm(a.nome));
      return s && s.linha ? fato(`${s.nome}: ${s.linha}.`, [fonte("lugar", { L: mesa.onde.lugar })]) : respostaDoSegredo(null, a, mesa);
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

function responderCena(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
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

function responderFicha(alvo, mesa) {
  const a = obj(alvo) ? alvo : {};
  const h = mesa.heroi || {};
  const C = F.ficha;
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
  /* a ordem em que o que se sabe entra, até ao teto */
  ordem: Object.freeze(["onde", "heroi", "presentes", "buscas", "sombra", "doLugar", "pessoas", "recap", "bancas", "saidas", "cena"]),
});
function linhasDoQueSabe(mesa) {
  const m = mesa;
  const out = { onde: [], heroi: [], presentes: [], buscas: [], sombra: [], doLugar: [], pessoas: [], recap: [], bancas: [], saidas: [], cena: [] };
  if (m.onde && m.onde.lugar) out.onde.push(`- Onde: ${m.onde.lugar}${m.onde.cidade && m.onde.cidade !== m.onde.lugar ? `, ${m.onde.cidade}` : ""}${m.onde.parte ? `, ${m.onde.parte}` : ""}.`);
  const h = m.heroi || {};
  if (h.nome) out.heroi.push(`- O personagem: ${h.nome}${h.classe ? `, ${h.classe}` : ""}, nível ${h.nivel}.${h.habilidades.length ? ` Sabe: ${h.habilidades.map((x) => x.nome).join(", ")}.` : ""}${h.itens.length ? ` Leva: ${h.itens.map((x) => x.nome).join(", ")}.` : ""}`);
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
  for (const k of P.ordem) {
    for (const l of por[k]) {
      const s = l.length > resta - 1 ? "" : l;
      if (!s) continue;
      linhas.push(s);
      resta -= s.length + 1;
    }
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
  if (leitura.segredo) return congelar({ leitura, resposta: congelar(respostaDoSegredo(leitura.segredo, leitura.alvo, mesa)), pedido: null });
  let r = null;
  try {
    if (leitura.familia === "dado") r = responderDado(leitura.alvo, mesa);
    else if (leitura.familia === "sabe") r = responderSabe(leitura.alvo, mesa);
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
