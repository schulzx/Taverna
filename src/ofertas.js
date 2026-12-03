/* ============================================================
   OFERTAS (v9.37) — o sistema propõe, o Mestre veste

   O mural antigo (contratos.js) era sistema-primeiro e mesmo assim
   estava quebrado, por um motivo que valia a pena escrever antes de
   corrigir: ele gerava PROSA. Sorteava "Leve um pacote lacrado até
   Rio do Sul" e depois o App precisava de uma expressão regular para
   descobrir, na própria frase que acabara de escrever, qual era o
   destino. O sistema conversando consigo mesmo por texto.

   Aqui o gerador nunca escreve uma frase que ele mesmo precise ler
   depois. Ele devolve ESTRUTURA — dador, etapas tipadas, alvos que
   existem, preço decidido antes de qualquer palavra — e a prosa fica
   inteiramente por conta do Mestre, que é bom nisso.

   E o material não vem mais de tabela genérica ("um goblin ataca na
   floresta próxima", sem nome, sem motivo, sem ninguém). Vem da BASE
   DO MUNDO, que desde a v9.8 gera para cada local de cada cidade
   gente com nome, ofício, jeito — e uma VONTADE:

       "procura um irmão que sumiu"
       "guarda uma carta que nunca entregou"
       "deve dinheiro a gente perigosa"

   Uma missão é exatamente isto: uma vontade transformada em etapa que
   o código sabe conferir. O mundo já sabia quem queria o quê; faltava
   alguém perguntar.

   TRÊS REGRAS:

   1) O ALVO SEMPRE EXISTE. A criatura sai do bestiário daquela região,
      a cidade sai do mapa, o objeto sai dos segredos daquela cidade, a
      pessoa sai da base. Nada de "a vila ao lado".

   2) O PREÇO NASCE ANTES DA FALA. É o conserto definitivo do cartaz que
      prometia 15 e do diário que anunciava 43: quando o número existe
      antes de qualquer frase, nenhuma frase pode discordar dele.

   3) CADA PESSOA TEM UM TRABALHO SÓ, PARA SEMPRE. A semente é o nome
      dela. Jessa não tem dois problemas com o mesmo gado — e se o
      jogador a encontrar na ficção, é o mesmo serviço que aparece.
      O mural é só uma janela para o que o mundo já queria.
   ============================================================ */

import { rngDe } from "./geografia.js";
/* T4-B (29/10) · o gênero de recuo — quando quem chama não diz o seu — é o
   padrão do mundo em uso (`generos.padrao`), e não um literal da Taverna */
import { cenarioAtivo } from "./cenario.js";
import { nomePessoa } from "./nomes.js";
import { arredoresDaCidade } from "./arredores.js";
import { oQueExisteAqui, idDaGente, genteDoLocal } from "./mundo-base.js";
import { criaturasDoGenero } from "./bestiario.js";
import { recompensaDe, noitesDePrazo, mesmaPessoa, garantirMissoes } from "./missoes.js";
import { comEm } from "./lugar.js";
import { GUARDA_NA_CENA } from "./batidas.js";

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/* ---------------- O OBJETO QUE SE PROCURA ----------------
   O segredo da base é uma frase ("um livro-caixa com contas que não
   fecham"). A etapa `achar` compara com o nome do que está na bolsa,
   então precisa de uma palavra curta e distintiva — não da frase. */
const OBJETO_DO_SEGREDO = {
  bau: "baú lacrado", alcapao: "chave do alçapão", carta: "carta selada com cera preta",
  passagem: "mapa da passagem murada", cofre: "cofre pequeno", corpo: "medalhão dos ossos",
  registro: "livro-caixa", relicario: "relicário guardado",
};

/* Toda descrição gerada aqui atravessa nomes de gênero sorteado — "Quilla
   está preso", "existe ossos velhos" —, e o gerador não sabe (nem deve
   saber) o gênero de cada nome que a base inventou. A saída não é uma
   tabela de concordância: é escrever frases que não pedem concordância
   nenhuma. "não voltou" serve para qualquer pessoa; "há" serve para um
   osso e para muitos. */

/* Um pedaço de frase só entra se ACRESCENTAR alguma coisa. A base descreve
   o bicho ("rondando os arredores") sem saber o que a frase já disse
   ("ronda os arredores"), e colar os dois produz eco. Compara as palavras
   que importam: se todas já estão na parte de cima, não entra. */
const semAcento = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const raiz = (p) => semAcento(p).replace(/(ndo|r|s|m|ava|ou)$/,"");
function acrescenta(pedaco, jaDito) {
  const p = semAcento(pedaco).match(/[a-z]{4,}/g) || [];
  if (!p.length) return false;
  const dito = new Set((semAcento(jaDito).match(/[a-z]{4,}/g) || []).map(raiz));
  return p.some((w) => !dito.has(raiz(w)));
}

/* ---------------- OS MOLDES ----------------
   Cada molde sabe (a) de que material precisa, (b) que vontades ele
   atende e (c) como montar as etapas. `risco` é o multiplicador do
   preço: varrer uma praga vale mais que levar uma carta.

   `paga: 0` não é ausência de valor — é um combinado que não é
   dinheiro. Quem está apaixonado sem retorno não paga em moeda.

   `prazo` (v9.38) é em NOITES, e só existe quando a ficção o justifica:
   quem está preso não espera um mês, e a praga se espalha. Entregar uma
   carta ou levar um recado, não — pôr relógio em tudo transformaria a
   campanha inteira numa corrida, e prazo que está em toda parte não
   pressiona em lugar nenhum. */
export const MOLDES = [
  {
    id: "cacada", tipo: "contrato", icone: "🏹", risco: 1.2, prazo: 0, precisa: ["criatura"],
    vontades: ["vingança", "medo de dormir", "lembrado por algo", "coragem"],
    montar: ({ pessoa, criatura, aqui, ermo }) => ({
      titulo: `A caçada de ${pessoa.nome}`,
      /* o comportamento da criatura vem da base e às vezes DIZ a mesma coisa
         que a metade de cima da frase — "Atirador ronda os arredores —
         rondando os arredores". Quando ele repete, some. */
      descricao: (() => {
        const abertura = `${criatura.nome} ronda ${aqui.regiao ? aqui.regiao.nome : "os arredores"}`;
        const como = String(criatura.comportamento || "").trim();
        return `${abertura}${acrescenta(como, abertura) ? ` — ${como}` : ""}. ${pessoa.nome} quer o bicho morto.`;
      })(),
      etapas: [{ tipo: "derrotar", alvo: criatura.nome, quantos: 1, onde: (ermo && ermo.nome) || "" }],
      gancho: `${pessoa.nome} ${pessoa.vontade}, e a caçada tem a ver com isso`,
    }),
  },
  {
    id: "praga", tipo: "contrato", icone: "🧹", risco: 1.6, prazo: 6, precisa: ["criatura"],
    vontades: ["protege alguém", "cuida de um filho", "trai o patrão"],
    montar: ({ pessoa, criatura, local, ermo }) => ({
      /* O NINHO NÃO É NA LOJA (v9.117). Este molde recebia `local`, que é o
         LUGAR DE TRABALHO de quem pede — e foi assim que uma partida real
         ganhou "Praga em A Loja do Norte" e três lobos dentro de um
         comércio. O ninho é no ERMO, que é onde bicho faz ninho, e o
         `onde` da etapa é o que permite ao sistema fazer a presa aparecer
         quando o herói chegar lá. */
      titulo: `Praga ${ermo && ermo.nome ? (ermo.em || `em ${ermo.nome}`) : "nos arredores"}`,
      descricao: `${criatura.nome} se multiplicou ${ermo && ermo.nome ? (ermo.em || `em ${ermo.nome}`) : "nos arredores"} — são três, pelo menos. ${pessoa.nome} quer o lugar limpo${local && local.nome ? `: é perto demais de ${local.nome}` : ""}.`,
      etapas: [{ tipo: "derrotar", alvo: criatura.nome, quantos: 3, onde: (ermo && ermo.nome) || "" }],
      gancho: `${pessoa.nome} ${pessoa.vontade}, e a praga ameaça exatamente isso`,
    }),
  },
  {
    id: "entrega", tipo: "contrato", icone: "📦", risco: 0.9, prazo: 0, precisa: ["cidade"],
    vontades: ["carta que nunca entregou", "esconde de onde veio", "navio"],
    montar: ({ pessoa, cidade }) => {
      /* o item que a etapa confere é o MESMO texto que o sistema põe na
         bolsa. Um token curto como "carta" casaria com a carta de outra
         missão e fecharia a etapa errada. */
      const item = `carta lacrada de ${pessoa.nome}`;
      return {
        titulo: `A carta de ${pessoa.nome}`,
        descricao: `${pessoa.nome} guarda uma carta lacrada que precisa chegar a ${cidade.nome}. Sem abrir.`,
        etapas: [{ tipo: "levar_a", item, alvo: cidade.nome }],
        daItem: item,
        gancho: `${pessoa.nome} ${pessoa.vontade}, e a carta é sobre isso — o que tem dentro não será dito`,
      };
    },
  },
  {
    id: "recado", tipo: "favor", icone: "💌", risco: 0, prazo: 0, precisa: ["pessoaLocal"],
    vontades: ["apaixonado sem retorno", "espera um navio", "sonha em ser lembrado"],
    montar: ({ pessoa, outro, local }) => ({
      titulo: `Um recado para ${outro.nome}`,
      descricao: `${pessoa.nome} não tem coragem de falar com ${outro.nome}, em ${outro.local || local.nome}. Pede que você leve o recado.`,
      etapas: [{ tipo: "falar_com", alvo: outro.nome }],
      gancho: `${pessoa.nome} ${pessoa.vontade} — e não há moeda nisto: o pagamento é o que ${pessoa.nome} sabe e ainda não contou`,
    }),
  },
  {
    id: "busca", tipo: "contrato", icone: "🔦", risco: 1.1, prazo: 8, precisa: ["cidade", "sumido"],
    vontades: ["irmão que sumiu", "liberdade de alguém", "dívida"],
    montar: ({ pessoa, cidade, sumido }) => ({
      titulo: `Quem ${pessoa.nome} perdeu`,
      descricao: `${sumido} sumiu a caminho de ${cidade.nome}. ${pessoa.nome} quer notícia — qualquer uma.`,
      etapas: [{ tipo: "ir_a", alvo: cidade.nome }, { tipo: "falar_com", alvo: sumido }],
      gancho: `${pessoa.nome} ${pessoa.vontade}, e ${sumido} é esse alguém`,
    }),
  },
  {
    id: "prova", tipo: "contrato", icone: "🔎", risco: 1.0, prazo: 0, precisa: ["segredo"],
    vontades: ["sabe de um crime", "trai o patrão", "esconde de onde veio", "profecia"],
    montar: ({ pessoa, segredo, objeto }) => ({
      titulo: `O que há em ${segredo.local}`,
      descricao: `${pessoa.nome} diz que há ${segredo.o}, em ${segredo.local}. Quer isso nas mãos, não na boca do povo.`,
      /* o alvo é o nome INTEIRO do objeto: a etapa fecha com o objeto certo
         e não com qualquer coisa parecida na bolsa. NE4 (13/11): e ONDE ele
         está — o lugar do segredo da base. É quem o entrega agora: a busca
         que acha esse segredo põe o objeto na bolsa (objetoDoCartaz), e já
         não o Mestre por `adicionar_itens`. Campo que a etapa já tinha
         (`onde`, garantirMissoes) — nada novo no save. */
      etapas: [{ tipo: "achar", alvo: objeto, onde: segredo.local }],
      objeto,
      gancho: `${pessoa.nome} ${pessoa.vontade}, e não quer que se saiba de onde veio a informação`,
    }),
  },
  {
    id: "resgate", tipo: "contrato", icone: "🆘", risco: 1.9, prazo: 4, precisa: ["cidade", "criatura", "sumido"],
    vontades: ["liberdade de alguém", "protege alguém", "cuida de um filho", "vingança"],
    montar: ({ pessoa, cidade, criatura, sumido }) => ({
      titulo: `Tirar ${sumido} de lá`,
      descricao: `${sumido} não voltou de perto de ${cidade.nome}, e há ${criatura.nome} no caminho. ${pessoa.nome} paga para trazer de volta.`,
      etapas: [{ tipo: "ir_a", alvo: cidade.nome }, { tipo: "derrotar", alvo: criatura.nome, quantos: 1 }],
      gancho: `${pessoa.nome} ${pessoa.vontade}, e é por ${sumido} que junta cada moeda`,
    }),
  },
  {
    id: "viagem", tipo: "contrato", icone: "🛡", risco: 1.3, prazo: 0, precisa: ["cidade"],
    vontades: ["sair desta cidade", "viagem impossível", "profecia", "navio"],
    montar: ({ pessoa, cidade }) => ({
      titulo: `A estrada até ${cidade.nome}`,
      descricao: `${pessoa.nome} precisa chegar a ${cidade.nome} e não faz o caminho sem companhia.`,
      etapas: [{ tipo: "ir_a", alvo: cidade.nome }],
      gancho: `${pessoa.nome} ${pessoa.vontade}, e a viagem é a única chance disso acontecer`,
    }),
  },
];

export const ICONE_OFERTA = MOLDES.reduce((a, m) => { a[m.id] = m.icone; return a; }, { padrao: "📜" });
export function moldePorId(id) { return MOLDES.find((m) => m.id === id) || null; }

/* Afinidade entre a vontade e o molde. Sem correspondência, o molde
   ainda serve — só perde para quem casou. Uma pessoa sempre tem um
   trabalho possível; o que muda é se ele fala dela ou não. */
function afinidade(molde, vontade) {
  const v = norm(vontade);
  return molde.vontades.some((chave) => v.includes(norm(chave))) ? 3 : 1;
}

/* ---------------- O MATERIAL ----------------
   Tudo o que um molde pode pedir, retirado do mundo que já existe. */
function materialDe({ rnd, semente, pessoa, aqui, mapa, genero, nivel, molde = null, lex = null }) {
  const bichos = (aqui.criaturas || []).filter((c) => (c.nivel || 1) <= nivel + 3);
  const banco = criaturasDoGenero(genero).filter((c) => (c.nivelRef || 1) <= nivel + 3);
  const criatura = bichos.length ? pick(rnd, bichos)
    : banco.length ? { ...pick(rnd, banco), nivel: 1, comportamento: "rondando os arredores" } : null;
  const outras = ((mapa && mapa.cidades) || []).filter((c) => c.nome !== aqui.cidade.nome);
  const cidade = outras.length ? pick(rnd, outras) : null;
  const segredo = (aqui.segredos || []).length ? pick(rnd, aqui.segredos) : null;
  const vizinhos = (aqui.gente || []).filter((p) => p.nome !== pessoa.nome);
  const outro = vizinhos.length ? pick(rnd, vizinhos) : null;
  const local = (aqui.locais || []).find((l) => l.nome === pessoa.local) || (aqui.locais || [])[0] || { nome: pessoa.local || aqui.cidade.nome };
  /* O ERMO — os pontos FORA dos muros, que já existiam desde a v9.9 e que
     nenhum molde tinha lido. É onde bicho faz ninho e onde gente some, e
     é a diferença entre uma caçada que tem endereço e uma que não tem. */
  const fora = arredoresDaCidade(semente, aqui.cidade);
  /* MM17 C1: NA REGIÃO, O ERMO É UM LUGAR COM FICHA. O mural é o trabalho de
     entre um marco e outro — e a região já tem lugares para isso, os do ato
     "paralelo" (regiao.js), com quem anda lá, a ida e o perigo; sem nenhum,
     os do meio. Nunca o do clímax: o fim da história não é bico de mural. A
     mesma única tirada da semente de sempre; o continente (sem
     `mapa.regiao`) tira dos arredores, letra a letra. */
  const daRegiao = lugaresDoMural(mapa);
  const ermo = daRegiao.length
    ? (({ nome }) => ({ nome, em: comEm(nome) }))(pick(rnd, daRegiao))
    : fora.length ? pick(rnd, fora) : null;
  return {
    criatura, cidade, segredo, outro, local, ermo,
    objeto: segredo ? (OBJETO_DO_SEGREDO[segredo.tipo] || "objeto guardado") : null,
    /* quem sumiu não está na base: é alguém de fora, e por isso nasce aqui
       com nome próprio — determinístico, para nunca trocar de nome.

       v9.113: e COM O LÉXICO. Sem ele saía "Tirar Falk de lá" num mundo
       de caçadores modernos — o nome de quem sumiu é a única coisa da
       oferta que o jogador lê antes de aceitar. */
    sumido: nomePessoa(genero, undefined, rnd, lex),
  };
}

function lugaresDoMural(mapa) {
  const r = mapa && typeof mapa === "object" && mapa.regiao && typeof mapa.regiao === "object" ? mapa.regiao : null;
  const ls = r && Array.isArray(r.lugares) ? r.lugares.filter((l) => l && l.nome && l.ficha) : [];
  const paralelos = ls.filter((l) => l.ato === "paralelo");
  return paralelos.length ? paralelos : ls.filter((l) => l.ato === "meio");
}

function temMaterial(molde, mat) {
  return molde.precisa.every((p) => (
    p === "criatura" ? !!mat.criatura
      : p === "cidade" ? !!mat.cidade
        : p === "segredo" ? !!mat.segredo
          : p === "pessoaLocal" ? !!mat.outro
            : p === "sumido" ? !!mat.sumido
              : false
  ));
}

/* ---------------- O PREÇO ----------------
   Mesma fórmula do resto da casa, multiplicada pelo risco do molde:
   um contrato do mural e uma missão arbitrada pelo sistema não podem
   pagar em escalas diferentes, ou o jogador aprende a preferir a
   porta que paga melhor em vez da história que quer viver. */
/* ---------------- O NÍVEL DO TRABALHO (v9.115) ----------------
   A dificuldade precisava de um número que o trabalho trouxesse de casa,
   e até aqui não havia nenhum: a missão nascia com o nível do HERÓI, o
   que faz todo contrato do diário sair "à altura" e transforma o rótulo
   em enfeite — se nada varia, ninguém olha.

   O número não é novo, só nunca tinha sido lido assim. `risco` já
   distingue uma entrega (0,9) de uma praga (1,6) desde a v9.37, e a
   criatura do molde já vem com o nível dela. Falta o espalhamento, e ele
   é o ponto: um mural em que tudo é do tamanho do herói não é um mural, é
   um corredor. Alguns trabalhos TÊM de estar acima — é o que dá sentido a
   voltar mais forte — e o cartaz agora diz isso antes, e não depois.

   Determinístico pela mesma semente da oferta: o mesmo cartaz vale o
   mesmo amanhã e no save do mês que vem. */
export function nivelDaOferta({ nivel = 1, risco = 1, criatura = null, rnd }) {
  const doRisco = (Number(risco) || 1) - 1;
  const sorteio = rnd ? Math.floor(rnd() * 7) - 2 : 0;   /* −2 a +4 */
  const doBicho = criatura && Number(criatura.nivel) > 0 ? Number(criatura.nivel) : 0;
  const meu = (Number(nivel) || 1) + doRisco * 3 + sorteio;
  /* o bicho é PISO, não média: um contrato para matar coisa de nível 12
     não é de nível 5 porque o sorteio quis */
  return Math.max(1, Math.round(Math.max(meu, doBicho)));
}

export function precoDaOferta({ tipo, nivel, etapas, risco }) {
  if (!risco) return 0;
  const base = recompensaDe({ tipo, nivel, etapas }).moedas;
  /* arredonda para cinco: preço de cartaz é número redondo */
  return Math.max(5, Math.round((base * risco) / 5) * 5);
}

/* ---------------- A OFERTA DE UMA PESSOA ----------------
   Determinística pelo NOME dela: a mesma pessoa oferece o mesmo
   trabalho hoje, amanhã e no save do mês que vem. */
export function ofertaDePessoa({ semente, pessoa, aqui, mapa, genero = cenarioAtivo().generos.padrao, nivel = 1, molde: moldeDoMundo = null, lex = null }) {
  if (!pessoa || !pessoa.nome || !aqui || !aqui.cidade) return null;
  const rnd = rngDe(`${semente}|oferta|${idDaGente(aqui.cidade.nome, pessoa)}`);
  const mat = materialDe({ rnd, semente, pessoa, aqui, mapa, genero, nivel, molde: moldeDoMundo, lex });
  const possiveis = MOLDES.filter((m) => temMaterial(m, mat));
  if (!possiveis.length) return null;
  /* sorteio com peso: o molde que atende a vontade dela sai três vezes
     mais, mas não sempre — senão toda pessoa apaixonada vira um recado */
  const urna = [];
  for (const m of possiveis) for (let i = 0; i < afinidade(m, pessoa.vontade); i++) urna.push(m);
  const molde = pick(rnd, urna);
  const corpo = molde.montar({ ...mat, pessoa, aqui, mapa, rnd, nivel, genero, lex });
  if (!corpo || !corpo.etapas || !corpo.etapas.length) return null;
  /* O gancho de cada molde AFIRMA um nexo entre a vontade e o serviço ("a
     viagem é a única chance disso acontecer"). Isso só é verdade quando o
     molde saiu por afinidade com a vontade; quando saiu pelo sorteio, a
     frase vira non sequitur — "tem medo de dormir, e a viagem é a única
     chance disso acontecer". Sem afinidade, o sistema só informa o que
     move a pessoa e deixa o nexo para o Mestre, se houver. */
  const gancho = afinidade(molde, pessoa.vontade) > 1
    ? corpo.gancho
    : `${pessoa.nome} ${pessoa.vontade} — pode não ter nada a ver com o pedido`;
  /* O NÍVEL PRÓPRIO, e o preço sai dele. Trabalho mais duro paga mais:
     as duas coisas têm de sair do mesmo número, senão o cartaz promete
     um risco e cobra outro. */
  const nivelDoTrabalho = nivelDaOferta({ nivel, risco: molde.risco, criatura: mat.criatura, rnd });
  const paga = precoDaOferta({ tipo: molde.tipo, nivel: nivelDoTrabalho, etapas: corpo.etapas.length, risco: molde.risco });
  return {
    id: `of_${idDaGente(aqui.cidade.nome, pessoa)}`.replace(/\s+/g, "_"),
    molde: molde.id, icone: molde.icone, tipo: molde.tipo,
    titulo: corpo.titulo, descricao: corpo.descricao,
    dador: pessoa.nome,
    dadorPapel: pessoa.papel || "", dadorLocal: pessoa.local || "", dadorModo: pessoa.modo || "",
    dadorVontade: pessoa.vontade || "",
    cidade: aqui.cidade.nome,
    etapas: corpo.etapas,
    nivel: nivelDoTrabalho,
    paga,
    /* o molde é quem sabe se a coisa espera: três dos oito correm contra o
       tempo, e o número vai no cartaz antes de o jogador decidir */
    prazo: noitesDePrazo(molde.prazo),
    daItem: corpo.daItem || null,
    objeto: corpo.objeto || null,
    gancho: gancho || "",
  };
}

/* ---------------- A HISTÓRIA NÃO SE OFERECE (MM18, 11/10) ----------------
   A pessoa: "algumas quests principais estão aparecendo pra serem aceitas,
   e ficam acumulando na tela inicial até que sejam aceitas". E a decisão
   dela: a principal é INDUZIDA pelo mundo, por bem ou por mal — nunca um
   papel para aceitar.

   A causa, lida na 4.ª sessão: o mural PREFERE quem o herói já conhece
   ("um rosto conhecido pedindo ajuda vale mais que um estranho",
   `oferecerTrabalhoDaqui`, v9.37), e quem o herói conhece no começo é a
   gente da história. Noé Laminado — o alvo da principal, "O rasto de Noé
   Laminado" — pregou "A caçada de Noé Laminado", e Caetano, preso no coreto
   no turno do julgamento, pregou "O que há em O Campo Trêmulo". Os dois
   ficaram no rodapé com "Aceitar" (o segundo, 26 turnos): para quem joga,
   a história a pedir aceite, ao lado da que já tinha.

   A regra: quem é da história não prega no mural. A história chega pela
   principal e pelas tramas, que não se recusam; o mural é trabalho de quem
   não está nela. `genteDaHistoria` diz quem é: a pista e o alvo da
   abertura, quem as etapas das missões que não se recusam procuram, e quem
   os marcos da espinha nomeiam. */
const MISSOES_DA_HISTORIA = ["principal", "trama"];
export function genteDaHistoria(estado) {
  const e = estado && typeof estado === "object" ? estado : {};
  const out = [];
  const por = (n) => { const x = String(n || "").trim(); if (x && !out.some((y) => norm(y) === norm(x))) out.push(x); };
  const a = e.abertura && typeof e.abertura === "object" && !e.abertura.legado ? e.abertura : null;
  if (a) { por(a.pista && a.pista.nome); por(a.alvo && a.alvo.quem); }
  let ms = [];
  try { ms = garantirMissoes(e.missoes); } catch { ms = []; }
  for (const m of ms) {
    if (!m || m.status !== "ativa" || !MISSOES_DA_HISTORIA.includes(m.tipo)) continue;
    if (m.dador) por(m.dador);
    for (const et of m.etapas || []) if (et && (et.tipo === "falar_com" || et.tipo === "derrotar" || et.tipo === "entregar")) por(et.alvo);
  }
  /* 11/10 (a 5.ª sessão de prova): e TODOS os guardiões de marco. O único
     cartaz da sessão foi "A caçada de Corwin o Silencioso" — o arquivista
     d'A Biblioteca do Peregrino, que a espinha guarda para o marco 2 ("à
     guarda de Corwin o Silencioso"). O filtro só lia quem um marco procura
     (`quem`); o marco de um lugar não procura ninguém, e quem o guarda
     passava. Agora entram: o alvo de "acabar com", quem a cena de um marco
     diz que o guarda (`GUARDA_NA_CENA`, batidas.js), e a CASA de um marco de
     lugar ("A Biblioteca do Peregrino, em Casa da Fonte"), de onde o mural
     tira o guardião quando a cena não o nomeou: o primeiro da gente da casa,
     o mesmo que batidas.js põe "à guarda" (`casaDaHistoria`, abaixo). Só
     ele — a casa inteira calada esvaziava 10 de 111 murais (eram 2). */
  /* 13/10 (a 11.ª sessão de prova, M3): e QUEM ANDA COMIGO. O companheiro
     chamava-se Gualtério, e o mural de Bela do Rio pregou "A Guarnição da
     Rainha — assina Gualtério do Vale Fundo": dois Gualtérios na mesma
     mesa, e o Mestre a trocar um pelo outro. O companheiro entra na gente
     da história (`grupo`, os nomes ou { nome }), e `ehDaHistoria` já tira
     do mural quem partilha o primeiro nome com ela (`mesmaPessoa`). */
  for (const g of Array.isArray(e.grupo) ? e.grupo : []) por(g && typeof g === "object" ? g.nome : g);
  const atos = e.espinha && Array.isArray(e.espinha.atos) ? e.espinha.atos : [];
  for (const at of atos) for (const mc of (at && Array.isArray(at.marcos) ? at.marcos : [])) {
    if (!mc || mc.feito) continue;
    por(mc.quem);
    if (mc.feitio === "enfrentar" || mc.feitio === "confronto") por(mc.alvo);
    const cena = mc.batida && typeof mc.batida.cena === "string" ? mc.batida.cena : "";
    const k = cena.indexOf(`, ${GUARDA_NA_CENA} `);
    if (k >= 0) por(cena.slice(k + GUARDA_NA_CENA.length + 3));
    if ((mc.feitio === "descobrir" || mc.feitio === "descer") && mc.onde) por(mc.cidade ? `${mc.onde}, em ${mc.cidade}` : mc.onde);
  }
  return out;
}

/* A casa de quem prega é uma casa da história? `historia` traz a casa como
   "Lugar, em Cidade" (ou só "Lugar"); compara-se sem o artigo, e a cidade
   só quando as duas pontas a dizem — "A Biblioteca do Peregrino" de outra
   cidade é outra casa. */
export function casaDaHistoria(local, cidade, historia) {
  const sem = (s) => norm(s).replace(/^(o|a|os|as)\s+/, "");
  const l = sem(local);
  if (!l) return false;
  return (Array.isArray(historia) ? historia : []).some((h) => {
    const m = String(h || "").match(/^(.*\S)\s*,\s*em\s+(.+)$/i);
    const hl = sem(m ? m[1] : h), hc = m ? sem(m[2]) : "";
    return hl === l && (!hc || !cidade || hc === sem(cidade));
  });
}

/* É da história? Pelo nome (`mesmaPessoa`: "Noé" casa com "Noé Laminado")
   ou pelo título de uma missão da história que o traz no nome ("O rasto de
   Noé Laminado") — é assim que o mural sabe, mesmo antes de quem chama lhe
   passar a lista, porque o App já lhe manda os títulos do diário em
   `evitar`. Nome com menos de LETRAS_DE_NOME letras não se procura dentro
   de título (um "Ana" não pode tirar do mural toda "Mariana"). */
export const LETRAS_DE_NOME = 4;
export function ehDaHistoria(nome, opcoes) {
  const { historia = [], titulos = [] } = opcoes && typeof opcoes === "object" ? opcoes : {};
  const n = norm(nome);
  if (!n) return false;
  if ((Array.isArray(historia) ? historia : []).some((h) => norm(h) === n || mesmaPessoa(h, nome))) return true;
  if (n.length < LETRAS_DE_NOME) return false;
  /* palavra inteira dentro do título: sem regex montado à mão, só índices */
  const letra = (c) => !!c && /[a-z0-9]/.test(c);
  return (Array.isArray(titulos) ? titulos : []).some((tt) => {
    const s = norm(tt);
    for (let i = s.indexOf(n); i >= 0; i = s.indexOf(n, i + 1)) if (!letra(s[i - 1]) && !letra(s[i + n.length])) return true;
    return false;
  });
}

/* ---------------- O QUE ESTA CIDADE TEM PARA OFERECER ----------------
   Uma volta pela base do mundo, uma oferta por pessoa. Não é o mural:
   é o estoque de que o mural (e o Mestre) tiram. */
export function ofertasDaqui({ semente, mapa, cidade, base, genero = cenarioAtivo().generos.padrao, nivel = 1, quantas = 3, evitar = [], molde = null, lex = null, historia = [] }) {
  /* v9.113: `molde` e `lex` chegam aqui, e a falta deles era visível na
     primeira cena do jogo: num mundo de caçadores modernos o mural
     oferecia "Jarl Mata-Lobos" mandando o herói a "Pedra da Serpente".

     `oQueExisteAqui` recebe sete argumentos e esta chamada passava
     cinco. `mundo-base.js` passa os sete nas três chamadas dele; este
     arquivo foi escrito antes de o léxico existir e ficou para trás. */
  const aqui = oQueExisteAqui(semente, mapa, cidade, base, genero, molde, lex);
  if (!aqui || !aqui.gente || !aqui.gente.length) return [];
  const proibido = new Set(evitar.map(norm));
  /* os guardiões das casas da história nesta cidade (ver genteDaHistoria) */
  const guardioes = new Set();
  for (const l of aqui.locais || []) {
    if (!casaDaHistoria(l.nome, cidade, historia)) continue;
    let g = null;
    try { g = genteDoLocal(semente, l, genero, molde, lex)[0] || null; } catch { g = null; }
    if (g && g.nome) guardioes.add(norm(g.nome));
  }
  const todas = [];
  for (const p of aqui.gente) {
    const of = ofertaDePessoa({ semente, pessoa: p, aqui, mapa, genero, nivel, molde, lex });
    if (!of) continue;
    if (proibido.has(norm(of.titulo)) || proibido.has(norm(of.dador))) continue;
    /* MM18: quem é da história não prega no mural */
    if (ehDaHistoria(of.dador, { historia, titulos: evitar })) continue;
    /* 11/10: nem o guardião da casa de um marco */
    if (guardioes.has(norm(of.dador))) continue;
    todas.push(of);
  }
  /* embaralho de verdade (Fisher-Yates), semeado pela cidade: o mural muda de
     cara entre cidades sem mudar sozinho a cada render. Um comparador
     aleatório em `sort` não embaralha — enviesa, e ainda depende do
     algoritmo de ordenação do motor. */
  const rnd = rngDe(`${semente}|mural|${cidade}`);
  for (let i = todas.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [todas[i], todas[j]] = [todas[j], todas[i]];
  }
  return todas.slice(0, quantas);
}

/* ---------------- A OFERTA DE ALGUÉM SÓ ONDE ESSE ALGUÉM ESTÁ (03/12, a 21.ª, A-T24) ----------------
   Na estrada, longe de quem pedira, a soleira ofereceu «Aceitar: ajudar a
   erguer uma parede» — o pedido de uma pessoa feito NAQUELE DIA, noutro
   sítio. O toque foi aceito, e a prosa trouxe a pessoa à estrada para ser
   ajudada: presença quebrada. O quadro da quest já tinha a régua («Isso se
   faz frente a frente com X», a-jogada-oferecida.js#ondeSeFaz); as ofertas
   que nascem de uma pessoa não tinham nenhuma — o pedido do coração valia
   «em cena OU no dia em que pediu», e a missão proposta cara a cara valia em
   qualquer lugar do mundo.

   A régua, uma só para toda oferta presa a alguém ou a um lugar: `quem`
   (quem pede ou propõe) tem de estar à frente do herói (`presentes`, a
   presença do sistema), e `cidade` (onde a oferta se faz) tem de ser a de
   agora. Sem `quem` nem `cidade`, a oferta não é de ninguém e vale onde
   estiver. A soleira é a casa a oferecer: o que não se faz aqui NÃO
   APARECE (a régua de R17: a casa não oferece o que não pode cumprir), e
   volta sozinho quando a pessoa estiver de novo à frente. Puro: lixo e null
   dão «não está» para quem tem dono, e «vale» para quem não tem. */
export const A_OFERTA_DE_ALGUEM = Object.freeze({
  porque: "a 21.ª sessão (A-T24): a soleira ofereceu o pedido de alguém que não estava em cena, e a prosa o trouxe",
});
export function aOfertaEstaAqui(oferta, cena) {
  const of = oferta && typeof oferta === "object" ? oferta : {};
  const c = cena && typeof cena === "object" ? cena : {};
  const quem = typeof of.quem === "string" ? of.quem.trim() : "";
  const cidade = typeof of.cidade === "string" ? of.cidade.trim() : "";
  if (cidade && norm(cidade) !== norm(c.cidadeAtual)) return false;
  if (!quem) return true;
  const presentes = (Array.isArray(c.presentes) ? c.presentes : []).map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? x.nome : "")).filter((x) => typeof x === "string" && x.trim());
  return presentes.some((n) => mesmaPessoa(n, quem));
}

/* ---------------- O QUE O MESTRE RECEBE ----------------
   O envelope é a fronteira entre as duas competências. Tudo que é
   número, alvo e etapa já está decidido e é dito como fato; tudo que
   é cena — a voz, o gesto, a pressa — é pedido a ele, que é o que
   ele faz melhor do que qualquer tabela. */
function fatos(of) {
  const preco = of.paga
    ? `O pagamento é ${of.paga} moedas, combinado agora: se falar de preço, é ESSE número.`
    : `Isto NÃO se paga em moedas — o combinado é outro (o que ${of.dador} sabe, uma porta que se abre, um favor devolvido). Não prometa dinheiro.`;
  const prazo = of.prazo
    ? ` Há PRAZO: ${of.prazo} noites, contadas pelo relógio do sistema. Deixe a pressa aparecer na cena, mas não conte as noites nem dê tempo extra.`
    : "";
  /* NE5 (13/11): o objeto procurado já não se pede ao Mestre por
     `adicionar_itens` — quem o entrega é a busca no lugar dele
     (objetoDoCartaz). Ele só tem de o chamar pelo nome. */
  return `${preco}${prazo}${of.daItem ? ` ${of.dador} entrega em mãos: ${of.daItem} (o sistema já pôs na minha bolsa — não envie itens).` : ""}${of.objeto ? ` O que se procura chama-se "${of.objeto}" — use exatamente esse nome; quando eu o achar, o sistema põe-no na minha bolsa.` : ""}`;
}

/* ---------------- O OBJETO DO CARTAZ, ENTREGUE PELO SISTEMA (NE4, 13/11) ----------------
   O cartaz «O que há em …» manda achar um objeto que sai de um segredo da
   base (OBJETO_DO_SEGREDO). Até aqui a etapa `achar` só fechava quando o
   Mestre mandava o objeto por `adicionar_itens` — a IA a escrever na bolsa.
   O segredo já é achável pelo sistema (`achavelAqui`, mundo-base.js): a
   busca que passa no lugar dele dá o achado. Esta peça diz QUE OBJETO o
   achado entrega, quando há um cartaz ativo à espera dele:
     objetoDoCartaz(missoes, achado, inventario) → null | { item, missao }
   Casa quando: o achado é um segredo (`especie: "segredo"`), a missão está
   ativa, a etapa `achar` por fazer tem por alvo o objeto desse tipo de
   segredo, e o `onde` da etapa (quando o há: os cartazes de antes não o
   trazem) é o lugar do achado. O que já está na bolsa não volta. */
export function objetoDoCartaz(missoes, achado, inventario) {
  const a = achado && typeof achado === "object" && !Array.isArray(achado) ? achado : null;
  if (!a || a.especie !== "segredo") return null;
  const objeto = OBJETO_DO_SEGREDO[a.tipo];
  if (!objeto) return null;
  const bolsa = (Array.isArray(inventario) ? inventario : []).map((i) => norm(typeof i === "string" ? i : i && i.nome));
  if (bolsa.some((n) => n && n.includes(norm(objeto)))) return null;
  for (const m of (Array.isArray(missoes) ? missoes : [])) {
    if (!m || typeof m !== "object" || m.status !== "ativa" || !Array.isArray(m.etapas)) continue;
    const e = m.etapas.find((x) => x && !x.feito && x.tipo === "achar" && norm(x.alvo) === norm(objeto));
    if (!e) continue;
    if (e.onde && norm(e.onde) !== norm(a.local)) continue;
    return { item: objeto, missao: m.id || "" };
  }
  return null;
}

/* ============================================================
   O RECADO (v9.119) — ninguém oferece trabalho na cena

   Até aqui uma pessoa do mundo parava o herói e oferecia um serviço; a
   missão nascia no DIÁRIO com status "oferecida" e o jogador aceitava ou
   recusava lá. Duas coisas erradas nisso, e a segunda é a que importa:

   A primeira é de tela. Toda oferta gastava duas linhas do log ("Fulano
   tem um trabalho…" mais "primeiro passo… paga…"), e o log é a cena.

   A SEGUNDA É DE AUTORIDADE. Desde a v9.117 a quest é do Mestre e não é
   opcional: ela carrega a intenção do arco e a fase do vilão. Uma segunda
   fonte de missões, opcional, negociada na conversa, competia com ela
   pelas mesmas oito vagas do diário — e o jogador não tinha como
   distinguir o fio da história de um bico de aldeão.

   Agora só há um lugar onde se procura trabalho: o MURAL. Quem quer o
   herói num serviço PREGA UM CARTAZ e menciona isso; o herói vai lá se
   quiser. O que muda para o Narrador é uma frase: em vez de encenar a
   proposta, ele encena a menção.
   ============================================================ */
export function envelopeDoRecado(of) {
  return `[TRABALHO PREGADO NO MURAL — PELO SISTEMA] ${of.dador}${of.dadorPapel ? `, ${of.dadorPapel}` : ""}${of.dadorLocal ? `, em ${of.dadorLocal}` : ""} quer uma coisa feita e já pregou o cartaz no mural: "${of.titulo}". ${of.descricao} ${fatos(of)}

Encene em 1 ou 2 frases que a pessoa MENCIONA o serviço e diz que o papel está no mural — ${of.dadorModo ? `${of.dador} ${of.dadorModo}` : `no jeito de ${of.dador}`}. ${of.gancho ? `O que está por trás e não se explica: ${of.gancho}.` : ""} Depois siga a cena de onde ela estava. NÃO ofereça o trabalho a mim, não pergunte se eu aceito, não negocie preço e não comece o serviço: quem tira o papel do mural sou eu, quando eu quiser.`;
}

export function envelopeDoCartaz(of) {
  return `[CARTAZ DO MURAL — ESCRITO PELO SISTEMA] Peguei no mural um contrato: "${of.titulo}". ${of.descricao} Quem assina é ${of.dador}${of.dadorPapel ? `, ${of.dadorPapel}` : ""}${of.dadorLocal ? `, que fica em ${of.dadorLocal}` : ""}. ${fatos(of)}

Reconheça na ficção que eu peguei o cartaz — o papel na mão, quem olhou, o que se comenta sobre esse serviço — em 2 ou 3 frases, e siga a cena de onde eu estava. NÃO resolva nada do serviço agora e NÃO conclua a missão: quem marca etapa é o sistema.`;
}

/* ---------------- O QUE O MESTRE PROPÔS VIRA CARTAZ ----------------
   O campo `missao_oferecida` continua existindo — a ficção inventa
   serviços que nenhuma tabela previu, e é bom que invente. O que mudou é
   o DESTINO: a proposta não vira mais uma missão esperando resposta no
   diário; vira um papel no mural, com o mesmo formato dos outros, e o
   jogador decide lá.

   O preço obedece a mesma regra de sempre: o que a cena prometeu vale; o
   sistema só calcula o que ninguém combinou. Sem etapa que o código saiba
   conferir, não há cartaz — a trava da v9.27 continua inteira. */
export function cartazDaProposta(prop, opcoes) {
  const { cidade = "", nivel = 1, icone = "📋", historia = [] } = opcoes && typeof opcoes === "object" ? opcoes : {};
  if (!prop || !String(prop.titulo || "").trim()) return null;
  const etapas = (Array.isArray(prop.etapas) ? prop.etapas : []).filter((e) => e && e.tipo && e.alvo);
  if (!etapas.length) return null;
  /* MM18: o trabalho que o Mestre inventou para alguém da história, ou que
     manda procurar alguém da história, É a história — e a história não se
     oferece: vem pela principal e pelas tramas. */
  if (ehDaHistoria(prop.dador, { historia }) || etapas.some((e) => ehDaHistoria(e.alvo, { historia }))) return null;
  const titulo = String(prop.titulo).trim().slice(0, 60);
  const dador = String(prop.dador || "").trim().slice(0, 40);
  const tipo = prop.tipo === "contrato" ? "contrato" : "favor";
  const nv = Number(prop.nivel) > 0 ? Math.round(Number(prop.nivel)) : nivel;
  const paga = Number.isFinite(Number(prop.paga)) && Number(prop.paga) >= 0
    ? Math.round(Number(prop.paga))
    : precoDaOferta({ tipo, nivel: nv, etapas: etapas.length, risco: 1 });
  return {
    id: `of_recado_${norm(dador)}_${norm(titulo)}`.replace(/[^a-z0-9]+/g, "_").slice(0, 60),
    molde: "recado", icone, tipo,
    titulo, descricao: String(prop.descricao || "").trim().slice(0, 200),
    dador, dadorPapel: String(prop.dadorPapel || "").slice(0, 40), dadorLocal: String(prop.dadorLocal || "").slice(0, 40),
    dadorModo: "", dadorVontade: "",
    cidade, etapas, nivel: nv, paga,
    prazo: noitesDePrazo(prop.prazo),
    daItem: null, objeto: null, gancho: "",
    /* a marca que põe o cartaz na seção de baixo do mural: este não é do
       mundo, é de alguém que falou com o herói */
    oferecido: true,
  };
}

/* ---------------- O CARTAZ QUE ESPERA (MM18) ----------------
   O cartaz que alguém pregou para o herói não fica para sempre à espera do
   "Aceitar": na 4.ª sessão o de Caetano ficou 26 turnos no rodapé, assinado
   por um preso que tinha sumido. Ao fim de `dias` desde `pregadoEm`, o
   papel sai (quem o pregou arranjou outra pessoa, ou desistiu). Cartaz sem
   data (save de antes) não vence — sem data, não há como saber. */
export const CARTAZ_ESPERA = { dias: 3 };
export function cartazVencido(cartaz, dia) {
  const c = cartaz && typeof cartaz === "object" ? cartaz : null;
  if (!c) return false;
  const desde = Number(c.pregadoEm), hoje = Number(dia);
  if (!Number.isFinite(desde) || !Number.isFinite(hoje)) return false;
  return hoje - desde >= CARTAZ_ESPERA.dias;
}

/* A oferta vira a proposta que `aceitarProposta` sabe validar. Um lugar
   só faz a tradução, para os dois lados nunca discordarem sobre a forma. */
export function propostaDaOferta(of) {
  return {
    titulo: of.titulo, tipo: of.tipo, dador: of.dador,
    descricao: of.descricao, paga: of.paga, prazo: of.prazo || 0, etapas: of.etapas,
    /* o nível viaja junto: sem ele a missão renasceria com o do herói e a
       dificuldade que o cartaz mostrou mudaria ao ser aceita */
    nivel: of.nivel || 0,
  };
}

export const OFERTAS_PROMPT = `TRABALHO DO MUNDO (v9.119 — só o MURAL, nunca a cena):
- NINGUÉM oferece missão ao herói numa conversa. Um morador que quer alguma coisa feita PREGA UM CARTAZ NO MURAL e, no máximo, menciona isso — "deixei um papel no mural", "tem um serviço meu pregado lá". Nunca pergunte se o herói aceita, nunca negocie preço, nunca comece o serviço: quem tira o papel do mural é ele, quando quiser.
- Quando o sistema pregar um cartaz por causa desta cena, você recebe um envelope pronto. Encene a MENÇÃO em uma ou duas frases e siga; o resto está no mural.
- Missão que é da HISTÓRIA não passa por aqui e não se recusa: ela chega pelo envelope de missão do sistema, já ativa.`;
