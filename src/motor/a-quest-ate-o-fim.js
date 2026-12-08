/* ============================================================
   A QUEST DIZ A VERDADE ATÉ O FIM (03/12/2026, Pacote K do lote da 21.ª
   sessão, depois da 23.ª) — src/motor/a-quest-ate-o-fim.js

   A 23.ª sessão jogou uma quest da biblioteca até o fim pela primeira vez
   («As Botas na Estrada»: ouvir, esperar, a decisão de três cartas, o
   confronto, a luta, a recompensa). A quest terminou e a ficha bateu; e no
   caminho o sistema calou cinco verdades que tinha. Este módulo é o lado
   puro das cinco curas — a fiação está no App, por âncora, e os dados
   moram onde a regra mora (biblioteca-de-quests.js: O_QUE_SE_REVELA, o
   `revela` das cartas, os `sabidos` do registo; a-resolucao-a-vista.js: o
   fato do confronto).

   S4 — A ESCOLHA ABERTA ERA NARRADA COMO FEITA.
     aCartaDaFrase(frase, escolha, { leitura }) → { tipo: "marca", opcao }
       | { tipo: "pergunta", opcoes, linha } | null
       A frase escrita com a decisão aberta («Solto o rapaz, mas antes ele me
       diz o nome de quem paga o vinho») casa-se com as cartas pelo CONTEÚDO
       delas — o texto e a chave da carta (decidem), o ganho e o custo
       (desempatam), e o papel dito pelo nome que só algumas tocam —, e só
       pelo que separa uma carta das outras (a palavra que está em todas não
       decide nada; o papel que está em todas também não). A única carta dita
       pelo texto dela, ou a que dobra a segunda com folga: marca-a (a tela já
       promete «a sua frase marca a carta, e o botão confirma»). Duas no
       páreo, duas em alternativa («ou»), ou a frase que fala só do que está
       em jogo em todas: o sistema pergunta qual, e nada vai ao Narrador. A
       frase que não toca o texto de carta nenhuma (falar com alguém, olhar)
       não é desta porta: null. A pergunta, a negada, a condicional e o
       olhar/esperar/perguntar ao Mestre nunca escolhem.
     aEscolhaAbertaNaPauta(escolha) → { balanco, naoPode } | null
       Enquanto a escolha estiver aberta, a pauta leva FATO DE FERRO (o DE
       FATO: o que a frase pediu e não aconteceu), e não só o veto: nada do
       que as cartas oferecem aconteceu ainda.

   S5 — O GANHO DA ESCOLHA É INFORMAÇÃO, E O SISTEMA NÃO A DAVA.
     aPautaDaEscolhaComAVerdade(opcao, { aqui }) → { fato, naoPode, semVeto } | null
       A carta escolhida que revela (opcao.revela, resolvido pelo veredito
       com o valor de verdade) leva ao Narrador o nome e o sítio, como fato
       do turno; o rótulo do papel sai do ganho e entra o nome. `aqui`: o
       herói já está no sítio revelado — o fato diz «aqui mesmo» (se o
       confronto abre agora, o fato e o estado dizem o mesmo). `semVeto`: os
       vetos do mesmo turno que proibiriam o que o fato manda dizer (o do
       servo que «não diz quem manda», quando quem se revela é gente do
       vilão) — a pauta tira-os neste turno (motor/pauta-do-turno.js).

   S7 — O QUE FECHA O PASSO NÃO ESTAVA EM LUGAR NENHUM.
     aLinhaDoQueFalta(faltas) → "Falta: …" | ""
       O «o que falta» do passo, em palavras de jogo, para a nota da quest na
       mesa (o quadro: quadro-da-quest.js leva-o em `falta`).
     aFamiliaDoPasso(texto) → família do ouvido | null
       O verbo com que o texto do passo abre («Esperar…» → esperar), lido na
       tabela de verbos do ouvido (VERBOS_DO_OUVIDO) — nenhuma palavra solta.
     oGestoQueNaoFecha({ antes, depois, familia }) → linha | null
       O jogador fez o que o texto do passo diz (a família do gesto é a do
       verbo do passo) e o passo não fechou: o sistema diz o que falta.

   S11 — POUPADO NÃO É MORTO.
     osMortosDeVerdade(nomes, livro) → [nome]
       Os derrotados da sessão sem os que o livro diz poupados (fugiu,
       rendido, desacordado — COMO_CAIU.poupado). Todo leitor que fala em
       morte («o que você matou», falar com os mortos) lê por aqui.

   PURO E DETERMINÍSTICO: nenhuma sorte, nenhuma IA, nunca lança; lixo dá
   null, "" ou [].
   ============================================================ */
import { VERBOS_DO_OUVIDO, O_OUVIDO, oOuvido } from "../o-ouvido.js";
import { questPorId, aGenteDoPapel } from "../biblioteca-de-quests.js";
import { LINHA_DO_VILAO } from "../plano-do-vilao.js";
import { pessoaDoLivro, poupou } from "../livro-de-factos.js";

export const A_QUEST_ATE_O_FIM = Object.freeze({
  carta: Object.freeze({
    /* duas palavras casam quando partilham o começo: ao menos `minimo` letras, e no máximo `folga` a menos
       do que a mais curta («solto» casa «soltar», «nome» casa «nomes») */
    curta: 3, minimo: 3, folga: 2,
    /* o começo de só três letras casa só palavras curtas («calo» e «calar»): «quer» não é «queimo» */
    curtoAte: 5,
    /* e a mais comprida não passa do começo comum por mais de `folgaLonga` letras: «cura» não é «curandeira» */
    folgaLonga: 4,
    /* o que pesa: a palavra do texto da carta, a do ganho ou do custo, o papel (dito pelo nome próprio) que
       só algumas tocam. O ganho e o custo desempatam; quem decide é o texto da carta */
    pesoTexto: 2, pesoPartilhado: 1, pesoLado: 1, pesoPapel: 1,
    /* a carta marca-se quando chega a `basta` e passa a segunda por `vantagem` */
    basta: 2, vantagem: 2,
    /* as famílias do ouvido e as marcas da leitura que não escolhem */
    naoEscolhem: Object.freeze(["olhar", "esperar", "perguntar_ao_mestre"]),
    /* 03/12 (Pacote P, a 24.ª sessão, U1): a negada saiu desta lista — a negação mede-se contra a carta
       (`oracoes`, abaixo); a marca `negada` do ouvido, numa frase sem palavra de negação que se possa
       situar, nega a frase inteira */
    marcas: Object.freeze(["pergunta", "condicional"]),
    /* a frase que põe duas cartas em alternativa («abro as portas ou queimo o trigo») não escolhe */
    alternativa: /\bou\b/,
    /* a palavra de negação (aFraseNega: a porta do verbo, quests-do-turno.js, não escolhe pela frase negada) */
    nega: /\b(nao|nunca|jamais)\b/,
    /* 03/12 (Pacote P, a 24.ª sessão, U1): O ALCANCE DO «NÃO». A carta pode ser ela mesma uma negação
       («levar Hilda para longe dali, e nunca mais a deixar sair de noite»), e «não deixo mais que ela saia de
       noite» é a carta, e não a recusa dela. A frase e o texto de cada carta partem-se em orações (a
       pontuação e as conjunções que coordenam); a oração com uma palavra de negação (O_OUVIDO.negacoes) é
       negada inteira. A palavra da frase concorda com a carta quando aparece nela com a mesma polaridade;
       contradiz quando aparece só com a outra («não vou queimar o livro» contra «queimar o livro»). A
       palavra que contradiz uma carta e não está em todas tira essa carta do páreo; a que está em todas não
       separa nada, como antes. */
    oracoes: /[,;:.!?…]+|\s(?:e|mas|ou|porem|entao|depois)\s/,
    /* 03/12 (Pacote P, U1): A FRASE QUE AGE SOBRE A GENTE DAS CARTAS. Com a decisão aberta, a frase que é um
       ato (não é fala, pergunta ao Mestre, olhar nem espera) e toca quem o texto de uma carta nomeia — pelo
       nome, pelo rótulo, pelo papel ou pelo que a pessoa é (`peloQueE`) — é das cartas: marca uma pelo
       conteúdo, ou o sistema pergunta qual, e não vai a outra porta nem ao Narrador como ação */
    naoAgem: Object.freeze(["olhar", "esperar", "perguntar_ao_mestre", "falar", "convencer"]),
    /* a fala sem o ouvido: entre aspas, ou aberta por quem se chama («Hilda, venha comigo») */
    aspas: /["“”«»]/,
    vocativo: 3,
    /* 03/12 (Pacote P, U1): A PESSOA PELO QUE ELA É. «A menina» é a Hilda quando a carta nomeia uma criança
       do sexo dela; «o bicho» é a fera do papel. A mesma família de a-resolucao-a-vista.js (o adversário pelo
       que ele é), agora para a gente das cartas: a idade do papel (IDADES_DO_PAPEL, a ficha da quest), o
       sexo de quem o ocupa (aGenteDoPapel) e a natureza do papel do fio que só aceita bicho. O pronome
       («ela») vale pela única pessoa das cartas daquele sexo. Nenhuma palavra por quest. */
    peloQueE: Object.freeze({
      idade: Object.freeze({
        crianca: Object.freeze({
          f: Object.freeze(["menina", "meninas", "garota", "pequena", "miuda", "guria", "mocinha"]),
          m: Object.freeze(["menino", "meninos", "garoto", "pequeno", "miudo", "guri", "moleque", "mocinho"]),
          ambos: Object.freeze(["crianca", "criancas", "pequenos", "bebe"]),
        }),
      }),
      sexo: Object.freeze({
        f: Object.freeze(["mulher", "moca", "senhora", "dona", "donzela"]),
        m: Object.freeze(["homem", "rapaz", "moco", "senhor", "sujeito"]),
      }),
      especie: Object.freeze({
        fera: Object.freeze(["bicho", "bichos", "fera", "feras", "besta", "bestas", "criatura", "criaturas", "monstro", "monstros", "animal", "bicharoco"]),
      }),
      pronomes: Object.freeze({ f: Object.freeze(["ela"]), m: Object.freeze(["ele"]) }),
    }),
    vazias: Object.freeze(["para", "com", "sem", "pela", "pelo", "pelas", "pelos", "numa", "num", "uma", "uns", "umas", "que", "quem", "onde", "como", "mais", "menos", "muito", "isto", "isso", "aquilo", "este", "esta", "esse", "essa", "dele", "dela", "deles", "delas", "seu", "sua", "seus", "suas", "meu", "minha", "teu", "tua", "frente", "todos", "todas", "fim", "ate", "vou", "quero", "ainda", "mesma", "mesmo", "mas", "antes", "depois", "entao", "agora", "aqui", "ali", "ele", "ela", "eles", "elas", "voce", "voces", "lhe", "lhes", "nos", "vos", "porque", "pois", "tambem", "nada", "tudo", "cada", "outro", "outra", "dos", "das", "aos", "nas", "nao", "sim", "bem", "vai", "foi", "ser", "estar", "tem", "ter", "faz", "fazer", "faco", "vez", "dia", "noite", "hoje"]),
    pergunta: "⚑ Qual destas você escolhe: {cartas}? Toque na carta, ou diga com outras palavras.",
    junta: " ou ",
    teto: 70,
  }),
  /* a ordem da encruzilhada (segunda etapa do Pacote K): a troca que a porta única nega, pergunta ou põe
     no cartão (23/11, frase 34) saltava as cartas; com a decisão aberta, a frase que casa com uma carta
     ganha dela — só a frase que não casa com carta nenhuma segue para a troca */
  encruzilhada: Object.freeze({ trocaQueSalta: Object.freeze(["nao", "pergunta", "cartao"]) }),
  aberta: Object.freeze({
    /* 08/12 (Pacote AH, miúdo da 28.ª): depois da vitória, a prosa pôs alguém a dizer que não ia matar a fera antes de o
       jogador escolher a carta. O veto passa a nomear isso — sem somar caracteres: o «nem pôr alguém a decidi-la» toma o
       lugar de «a escolha continua aberta, e» (48 contra 49), e o fim que a suíte lê («só o botão a fecha») fica. */
    balanco: "«{titulo}» continua por decidir: nada do que as cartas oferecem aconteceu — ninguém foi solto, entregue, pago ou levado, e nenhum nome, lugar ou segredo foi dito",
    naoPode: "narrar como feito o que uma das cartas de «{titulo}» oferece, nem pôr alguém a decidi-la: só o botão a fecha",
    teto: 190,
  }),
  revela: Object.freeze({
    /* {quem}: como a tela chamava o papel (a alcunha); {nome}; {onde}; {aqui} */
    nome: "{quem} é {nome}",
    onde: "está em {onde}",
    oSitio: "o lugar é {onde}",
    aqui: " — aqui mesmo, onde você está",
    longe: " — é lá que se vai",
    junta: ", e ",
    cabeca: "o que o herói fica sabendo, dito agora e verdadeiro: ",
    escolha: "escolhi «{texto}» — já está decidido e feito pelo sistema",
    ganha: "o que isso dá: {ganha}",
    custa: "o que isso custa: {custa}",
    naoPode: "trocar o nome ou o lugar que a escolha revelou, ou inventar outro (outra hora, outro lugar, outro nome)",
  }),
  falta: Object.freeze({ cabeca: "Falta: ", junta: "; ", teto: 160 }),
  gesto: Object.freeze({ linha: "⚑ {etapa}: ainda não basta — falta {falta}.", junta: " e ", teto: 200 }),
  porque: "a 23.ª sessão: a quest inteira jogada pela primeira vez — a decisão narrada antes do clique, o nome inventado, o passo sem o que fecha, o poupado dito morto",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const limpo = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
const sem = (x) => limpo(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const encher = (m, v) => String(m).replace(/\{(\w+)\}/g, (k, n) => (v[n] != null ? String(v[n]) : k));
const semPonto = (s) => limpo(s).replace(/[.!;\s]+$/, "");
const cortar = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/* ---------------- S4 · a frase que escolhe uma carta com outras palavras ---------------- */
const C = A_QUEST_ATE_O_FIM.carta;
const palavras = (s) => sem(s).split(/[^a-z0-9]+/).filter((w) => w.length >= C.curta && !C.vazias.includes(w));
const casam = (a, b) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const maior = Math.max(a.length, b.length);
  return i >= C.minimo && i >= Math.min(a.length, b.length) - C.folga && i >= maior - C.folgaLonga && (i > C.minimo || maior <= C.curtoAte);
};
const tem = (lista, w) => lista.some((x) => casam(x, w));
/* a frase que nega o gesto: nenhuma carta se escolhe por ela (esta porta e a do verbo, quests-do-turno.js) */
export function aFraseNega(frase) {
  try { return C.nega.test(sem(frase)); } catch { return false; }
}

/* 03/12 (Pacote P, U1): as orações de um texto, cada uma com a polaridade e as palavras dela */
function asOracoes(s) {
  return sem(s).split(C.oracoes).map((o) => String(o || "")).filter((o) => o.trim()).map((o) => {
    const crus = o.split(/[^a-z0-9]+/).filter(Boolean);
    return { neg: crus.some((w) => O_OUVIDO.negacoes.includes(w)), ws: palavras(o) };
  });
}
/* as palavras com que se fala de quem ocupa o papel, pela figura dele (a espécie cala o sexo) */
function asPalavrasDaFigura(figura) {
  const g = obj(figura);
  if (!g) return [];
  const P = C.peloQueE;
  if (g.especie) return [...arr(P.especie[g.especie])];
  const out = [];
  const id = obj(P.idade[g.idade]);
  if (id) out.push(...arr(id.ambos), ...(g.sexo ? arr(id[g.sexo]) : [...arr(id.f), ...arr(id.m)]));
  if (g.sexo && !id) out.push(...arr(P.sexo[g.sexo]));
  return out;
}
/* a leitura do ouvido: a que a porta deu, ou a do ouvido sem cena (o turno sem o Mestre vivo) */
function aLeituraDe(frase, leitura) {
  if (leitura) return leitura;
  try { return obj(oOuvido(frase, {})); } catch { return null; }
}
/* as palavras que dizem o outro sexo de quem ocupa o papel (a idade e o sexo da tabela) */
function doOutroSexo(figura) {
  const g = obj(figura);
  const outro = g && g.sexo === "f" ? "m" : g && g.sexo === "m" ? "f" : "";
  if (!outro) return [];
  const P = C.peloQueE;
  return [...arr(P.sexo[outro]), ...arr(P.pronomes[outro]), ...Object.values(P.idade).flatMap((x) => arr(x[outro]))];
}
/* a frase é um ato do herói, e não fala, pergunta ao Mestre, olhar ou espera: pela leitura do ouvido, pelas
   aspas e pelo vocativo (quem a carta nomeia, chamado antes da vírgula: «Hilda, venha comigo») */
function eUmAto(frase, lida, escolha) {
  if (C.aspas.test(frase)) return false;
  const antes = sem(frase).split(",");
  if (antes.length > 1) {
    const ps = antes[0].split(/[^a-z0-9]+/).filter(Boolean);
    const nomes = Object.values(obj(obj(escolha) && escolha.quem) || {}).flatMap((ns) => arr(ns).map((n) => sem(n)));
    if (ps.length && ps.length <= C.vocativo && nomes.some((n) => n && ps.join(" ").includes(n))) return false;
  }
  if (!lida) return false;
  return !(lida.pergunta || lida.condicional || lida.fala || C.naoAgem.includes(limpo(lida.familia)));
}
/* o verbo da carta (o infinitivo do texto e a chave): é ele que diz o ato, e não a coisa sobre que se age */
const ehAto = (w) => O_OUVIDO.infinitivo.test(w) && !O_OUVIDO.naoInfinitivo.includes(w);

export function aCartaDaFrase(frase, escolha, opcoes) {
  try {
    const f = limpo(frase);
    const e = obj(escolha);
    if (!f || !e || f.startsWith("/") || f.startsWith("[")) return null;
    const leitura = obj(obj(opcoes) && opcoes.leitura);
    if (leitura && C.marcas.some((k) => leitura[k])) return null;
    /* o olhar, a espera e a pergunta ao Mestre não escolhem — salvo pelo verbo da própria carta («fico ao lado
       de Brann enquanto conta tudo» é a carta «ficar ao lado de…»): aí, só pelo ato (Pacote P, U1) */
    const lida = aLeituraDe(f, leitura);
    const soPeloAto = !!(leitura && C.naoEscolhem.includes(limpo(leitura.familia)));
    if (/\?\s*$/.test(f)) return null;
    /* 03/12 (Pacote P, U1): a figura de cada papel (a idade, o sexo, a espécie — asFigurasDaEscolha) */
    const figuras = obj(obj(opcoes) && opcoes.figuras) || {};
    /* a carta que a bolsa não paga também se reconhece: marcada, a tela mostra o preço e o que falta */
    const cartas = arr(e.opcoes).filter((o) => obj(o) && o.id && limpo(o.texto));
    if (cartas.length < 2) return null;
    /* os papéis: como a carta chama cada um (o nome, o rótulo, a alcunha). Nas cartas, a expressão sai
       inteira (o texto vem com ela escrita); na frase, o nome próprio vale por uma palavra, e a
       expressão comum («quem paga o vinho aos da estrada») só por duas — «pago» sozinho é o verbo da
       frase, e não a gente da carta */
    const quem = obj(e.quem) || {};
    const expressoes = Object.values(quem).flatMap((ns) => arr(ns).map(limpo).filter(Boolean));
    const semAsExpressoes = (s) => expressoes.map(sem).sort((a, b) => b.length - a.length).reduce((t, x) => t.split(x).join(" "), sem(s));
    /* a chave da carta é o verbo dela (roubar, calar, queimar, poco): conta como texto — «roubo a erva»
       escolhe «levar a erva sem pagar» */
    const doTexto = cartas.map((o) => palavras(`${semAsExpressoes(o.texto)} ${String(o.id).replace(/_/g, " ")}`));
    /* 03/12 (Pacote P, U1): o texto de cada carta por orações — o que ela afirma e o que ela nega */
    const negadas = cartas.map((o) => asOracoes(semAsExpressoes(o.texto)).filter((x) => x.neg).flatMap((x) => x.ws));
    const afirmadas = cartas.map((o, i) => doTexto[i].filter((w) => !negadas[i].includes(w) || asOracoes(semAsExpressoes(o.texto)).some((x) => !x.neg && x.ws.includes(w))));
    /* quem o TEXTO de cada carta nomeia (a gente das cartas: o ganho e o custo não contam aqui) */
    const textoDe = cartas.map((o) => sem(o.texto));
    const nomeiam = cartas.map((o, i) => Object.entries(obj(e.quem) || {}).filter(([, ns]) => arr(ns).some((n) => limpo(n) && textoDe[i].includes(sem(n)))).map(([p]) => p));
    const doLado = cartas.map((o) => palavras(semAsExpressoes(`${o.ganha || ""} ${o.custa || ""}`)));
    const atos = cartas.map((o, i) => [...doTexto[i].filter(ehAto), ...palavras(String(o.id).replace(/_/g, " "))]);
    const porAto = cartas.map(() => false);
    /* as palavras da frase que casaram com o texto de alguma carta */
    const casadas = [];
    const ws = palavras(f);
    /* a polaridade de cada palavra da frase: a oração negada nega as palavras dela; a marca do ouvido sem
       palavra de negação que se situe nega a frase inteira */
    const oracoesF = asOracoes(f);
    const semNegacao = !oracoesF.some((x) => x.neg);
    const negaTudo = !!(leitura && leitura.negada && semNegacao);
    const naNegada = new Set(negaTudo ? ws : oracoesF.filter((x) => x.neg).flatMap((x) => x.ws));
    const naAfirmada = new Set(negaTudo ? [] : oracoesF.filter((x) => !x.neg).flatMap((x) => x.ws));
    const dePapel = new Set();
    const proprios = [];
    /* os papéis que a frase toca (pelo nome, pelo rótulo, pelo papel ou pelo que a pessoa é) */
    const toca = new Set();
    /* a palavra que o texto de uma carta usa como conteúdo (depois de lhe tirar as expressões dos papéis)
       é da carta, mesmo que seja também o nome de um papel («as armas»): só a expressão comum de duas
       palavras, que é prova de que se fala da pessoa, a tira de qualquer jeito */
    const deCarta = (w) => doTexto.some((l) => tem(l, w));
    for (const [p, ns] of Object.entries(quem)) {
      /* o papel também se chama pela chave dele («a curandeira», «o rapaz», «o juiz») */
      for (const n of [...arr(ns), p]) {
        const ps = palavras(String(n).replace(/_/g, " "));
        if (!ps.length) continue;
        const proprio = n === p || /^\p{Lu}/u.test(limpo(n).replace(/^(O|A|Os|As)\s+/, ""));
        /* a palavra do outro sexo não é quem ocupa o papel («a menina» não é o papel «menino», pelo começo) */
        const bate = ws.filter((w) => tem(ps, w) && !doOutroSexo(figuras[p]).includes(w));
        if (bate.length >= (proprio ? 1 : Math.min(2, ps.length))) {
          const forte = !proprio && bate.length >= 2;
          const fora = forte ? bate : bate.filter((w) => !deCarta(w));
          fora.forEach((w) => dePapel.add(w));
          if (proprio && fora.length && !proprios.includes(p)) proprios.push(p);
          if (fora.length) toca.add(p);
        }
      }
    }
    /* 03/12 (Pacote P, U1): a pessoa dita pelo que é, e o pronome que só uma pessoa das cartas aceita */
    {
      const crus = sem(f).split(/[^a-z0-9]+/).filter(Boolean);
      const daCarta = [...new Set(nomeiam.flat())];
      for (const p of daCarta) {
        const ditas = asPalavrasDaFigura(figuras[p]);
        const bate = crus.filter((w) => ditas.includes(w));
        if (!bate.length) continue;
        bate.forEach((w) => dePapel.add(w));
        toca.add(p);
        if (!proprios.includes(p)) proprios.push(p);
      }
      for (const [sx, prs] of Object.entries(C.peloQueE.pronomes)) {
        if (!crus.some((w) => prs.includes(w))) continue;
        const so = daCarta.filter((p) => obj(figuras[p]) && figuras[p].sexo === sx && !figuras[p].especie);
        if (so.length === 1) toca.add(so[0]);
      }
    }
    const conteudo = ws.filter((w) => !dePapel.has(w));
    const pontos = cartas.map(() => 0);
    const doSeuTexto = cartas.map(() => 0);
    const partilhada = cartas.map(() => 0);
    let comum = 0;
    const contra = cartas.map(() => 0);
    for (const w of conteudo) {
      /* a polaridade da palavra na frase (a que aparece nas duas orações conta como afirmada) */
      const neg = naNegada.has(w) && !naAfirmada.has(w);
      const noTexto = cartas.map((o, i) => tem(doTexto[i], w));
      /* concorda: a carta diz a palavra com a mesma polaridade da frase */
      const tx = cartas.map((o, i) => noTexto[i] && tem(neg ? negadas[i] : afirmadas[i], w));
      const nt = tx.filter(Boolean).length;
      if (nt) casadas.push(w);
      /* no texto de todas e com a mesma polaridade em todas: não separa nada — mas diz que a frase é sobre a
         decisão; no texto de todas e sem concordar com nenhuma: não diz nada */
      if (noTexto.every(Boolean) && (nt === cartas.length || !nt)) { if (nt) comum++; continue; }
      /* contradiz: a frase NEGA o que a carta afirma («não vou queimar o livro») — e a carta sai do páreo. A
         frase que afirma o que uma carta nega («saio com ela» diante de «nunca mais a deixar sair») não a
         anula: só não concorda (o que anula é negar o ato da carta) */
      cartas.forEach((o, i) => { if (neg && noTexto[i] && !tx[i]) contra[i]++; });
      /* o verbo de uma carta dito pela frase, e que a separa das outras (o que está em todas não é ato de ninguém) */
      cartas.forEach((o, i) => { if (tx[i] && tem(atos[i], w)) porAto[i] = true; });
      const lx = cartas.map((o, i) => !neg && !noTexto[i] && tem(doLado[i], w));
      /* só no ganho ou no custo de todas: não diz nada */
      if (!nt && lx.every(Boolean)) continue;
      /* no texto de uma só: é dela (o peso do texto), e o ganho das outras desempata;
         no texto de algumas: meio caminho entre elas; em nenhum texto: o ganho e o custo */
      cartas.forEach((o, i) => {
        if (tx[i] && nt === 1) { pontos[i] += C.pesoTexto; doSeuTexto[i] += C.pesoTexto; }
        else if (tx[i]) { pontos[i] += C.pesoPartilhado; partilhada[i] += 1; }
        else if (lx[i] && nt <= 1) pontos[i] += C.pesoLado;
      });
    }
    /* o papel conta pelo nome próprio («entrego o Wren»); o rótulo descritivo só tira as palavras dele */
    for (const p of proprios) {
      const tocam = cartas.map((o) => arr(o.papeis).includes(p) || (obj(o.revela) && o.revela.papel === p));
      if (tocam.every(Boolean) || !tocam.some(Boolean)) continue;
      tocam.forEach((x, i) => { if (x) pontos[i] += C.pesoPapel; });
    }
    /* 03/12 (Pacote P, U1): A TROCA DE VERDADE CONTINUA TROCA. «Compro um pão no balcão» no meio da decisão
       do pão casava com a carta pela coisa: a troca que só toca a coisa das cartas (a coisa que o ouvido
       leu, e nada mais do texto delas), sem o verbo de carta nenhuma e sem a gente delas, é troca, e não
       desta porta. «Dou uma lança a cada porta da vila» diz mais da carta do que a coisa: é a carta */
    const aCoisa = lida && lida.coisa ? palavras(typeof lida.coisa === "string" ? lida.coisa : lida.coisa.nome) : [];
    if (lida && limpo(lida.familia) === "trocar" && !toca.size && !porAto.some(Boolean) && aCoisa.length && casadas.every((w) => tem(aCoisa, w))) return null;
    if (soPeloAto && !porAto.some(Boolean)) return null;
    if (soPeloAto) cartas.forEach((o, i) => { if (!porAto[i]) { pontos[i] = 0; doSeuTexto[i] = 0; partilhada[i] = 0; } });
    /* a carta que a frase contradiz não se marca nem entra na pergunta */
    cartas.forEach((o, i) => { if (contra[i]) { pontos[i] = 0; doSeuTexto[i] = 0; partilhada[i] = 0; } });
    const negouAlguma = contra.some(Boolean);
    const perguntar = (lista) => {
      const us = lista.slice(0, 3);
      return { tipo: "pergunta", opcoes: us.map((o) => o.id), linha: encher(C.pergunta, { cartas: us.map((o) => `«${cortar(limpo(o.texto), C.teto)}»`).join(C.junta) }) };
    };
    const comTexto = cartas.filter((o, i) => doSeuTexto[i] > 0);
    /* nenhuma carta pelo texto dela: a frase que fala do que está em jogo em todas («faço alguma coisa com
       a prova») pergunta qual; a que não toca o texto de carta nenhuma (falar com alguém, olhar; uma palavra
       do ganho de uma, de passagem) não é desta porta */
    if (!comTexto.length) {
      const algumas = cartas.filter((o, i) => partilhada[i] > 0);
      if (algumas.length >= 2) return perguntar(algumas);
      if (negouAlguma) return null;
      if (comum) return perguntar(cartas);
      /* 03/12 (Pacote P, U1): nenhuma carta pelo conteúdo, e a frase é um ato sobre a gente que as cartas
         nomeiam: o sistema pergunta qual — entre as que nomeiam essa gente, ou entre todas */
      const tocadas = cartas.filter((o, i) => nomeiam[i].some((p) => toca.has(p)));
      if (tocadas.length && !negaTudo && oracoesF.some((x) => !x.neg) && eUmAto(f, lida, e)) return perguntar(tocadas.length >= 2 ? tocadas : cartas);
      return null;
    }
    const ordem = cartas.map((o, i) => ({ o, n: pontos[i] })).sort((a, b) => b.n - a.n);
    /* duas cartas ditas pelo texto delas, em alternativa: pergunta-se entre elas */
    if (comTexto.length >= 2 && C.alternativa.test(sem(f))) return perguntar(ordem.filter((x) => comTexto.includes(x.o)).map((x) => x.o));
    const [um, dois] = ordem;
    const d = dois ? dois.n : 0;
    /* uma carta à frente: a única dita pelo texto, ou a que dobra a segunda com folga */
    if (um.n >= C.basta && ((comTexto.length === 1 && comTexto[0] === um.o) || (um.n >= 2 * d && um.n - d >= C.vantagem))) return { tipo: "marca", opcao: um.o.id };
    /* senão, as que estão no páreo (ao menos duas) */
    const paream = ordem.filter((x) => x.n > 0 && x.n >= um.n - C.vantagem + 1);
    /* a pergunta nunca oferece a carta que a frase contradiz */
    const vivas = ordem.filter((x) => !contra[cartas.indexOf(x.o)]);
    return perguntar((paream.length >= 2 ? paream : (vivas.length >= 2 ? vivas : ordem).slice(0, 2)).map((x) => x.o));
  } catch { return null; }
}

/* QUEM FICA COM A FRASE NA ENCRUZILHADA (segunda etapa do Pacote K, a 23.ª sessão: «Devolvo o livro ao
   Isen, inteiro» com a decisão aberta ouviu «Isen não está aqui» da troca, e a carta «Devolver» ficou).
     quemFicaComAFrase(porta, carta) → "carta" | "troca" | "verbo"
   `porta`: o veredito da porta única (motor/uma-porta-so.js) ou null; `carta`: o de aCartaDaFrase, ou
   null. A troca que a porta nega, pergunta ou põe no cartão: a carta que a frase marca, ou entre as quais
   pergunta, ganha («carta»); sem carta, segue a troca («troca») — comprar pão no balcão no meio da
   decisão continua a ser compra. Sem essa troca, a ordem de sempre («verbo»: o verbo da carta, e depois o
   conteúdo). */
export function quemFicaComAFrase(porta, carta) {
  try {
    const p = obj(porta);
    const salta = !!(p && p.troca && A_QUEST_ATE_O_FIM.encruzilhada.trocaQueSalta.includes(p.caminho));
    if (!salta) return "verbo";
    return aCartaFicaComAFrase(carta) ? "carta" : "troca";
  } catch { return "verbo"; }
}
/* a carta fica com a frase (marca uma, ou pergunta entre elas): também antes da IA leitora — com a carta à
   frente não há troca a desempatar, e a leitora não é chamada */
export function aCartaFicaComAFrase(carta) {
  const k = obj(carta);
  return !!(k && (k.tipo === "marca" || k.tipo === "pergunta"));
}

/* 03/12 (Pacote P, U1): A FIGURA DE QUEM OCUPA CADA PAPEL DA ESCOLHA, para a pessoa dita pelo que é.
     asFigurasDaEscolha(escolha, { registo, estado, mundo }) → { [papel]: { idade, sexo, especie } }
   A idade sai da ficha da quest (o papel que nasce criança); o sexo, de quem ocupa o papel
   (biblioteca-de-quests.js#aGenteDoPapel — o papel, o registo da gente, o grupo, a base da cidade); a
   espécie, do papel do fio que só aceita bicho. O que não se sabe fica vazio — e a palavra que precisa
   dele não aponta para ninguém. */
export function asFigurasDaEscolha(escolha, contexto) {
  try {
    const e = obj(escolha);
    const F = e ? questPorId(e.quest) : null;
    if (!F || !obj(F.papeis)) return {};
    const k = obj(contexto) || {};
    const R = obj(k.registo);
    const out = {};
    for (const [p, d] of Object.entries(F.papeis)) {
      if (!obj(d)) continue;
      const aceita = arr(d.aceita);
      const especie = aceita.length && aceita.every((x) => x === "fera") ? "fera" : "";
      const ocupa = R && obj(R.papeis) ? obj(R.papeis[p]) : null;
      let sexo = "";
      try { sexo = ocupa ? aGenteDoPapel(ocupa, k.estado, k.mundo).sexo || "" : ""; } catch { sexo = ""; }
      const idade = typeof d.idade === "string" ? d.idade : "";
      if (especie || sexo || idade) out[p] = { idade, sexo, especie };
    }
    return out;
  } catch { return {}; }
}

/* a escolha aberta, como fato de ferro do turno (o DE FATO) e o veto ao lado */
export function aEscolhaAbertaNaPauta(escolha) {
  try {
    const e = obj(escolha);
    if (!e || !arr(e.opcoes).length) return null;
    const titulo = limpo(e.contexto) || limpo(e.titulo);
    if (!titulo) return null;
    const A = A_QUEST_ATE_O_FIM.aberta;
    return { balanco: [cortar(encher(A.balanco, { titulo }), A.teto)], naoPode: [encher(A.naoPode, { titulo })] };
  } catch { return null; }
}

/* ---------------- S5 · o ganho que é informação ---------------- */
const tirarAcento = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
/* troca, num texto, a alcunha com que a tela chamava o papel pelo nome que agora se sabe */
function comONome(texto, como, nome) {
  const t = String(texto || "");
  if (!como || !nome || como === nome) return t;
  const i = tirarAcento(t).toLowerCase().indexOf(tirarAcento(como).toLowerCase());
  return i < 0 ? t : t.slice(0, i) + nome + t.slice(i + como.length);
}
export function aPautaDaEscolhaComAVerdade(opcao, contexto) {
  try {
    const o = obj(opcao);
    const texto = o ? semPonto(o.texto) : "";
    if (!texto) return null;
    const R = A_QUEST_ATE_O_FIM.revela;
    const rv = obj(o.revela);
    const k = obj(contexto) || {};
    const como = rv ? limpo(rv.como) : "";
    const nome = rv ? limpo(rv.nome) : "";
    const onde = rv && obj(rv.onde) ? limpo(rv.onde.nome) : "";
    const partes = [];
    if (nome) partes.push(encher(R.nome, { quem: como || "quem a carta diz", nome }));
    if (onde) partes.push(encher(rv.tipo === "lugar" ? R.oSitio : R.onde, { onde }) + (k.aqui === true ? R.aqui : k.aqui === false ? R.longe : ""));
    const fato = [encher(R.escolha, { texto })];
    if (partes.length) fato.push(R.cabeca + partes.join(R.junta));
    const ganha = semPonto(comONome(o.ganha, como, nome));
    if (ganha) fato.push(encher(R.ganha, { ganha }));
    const custa = semPonto(comONome(o.custa, como, nome));
    if (custa) fato.push(encher(R.custa, { custa }));
    const naoPode = partes.length ? [R.naoPode] : [];
    /* o veto do servo que não diz quem manda bate de frente com o fato que revela gente do vilão */
    const semVeto = partes.length && rv.doFio ? [LINHA_DO_VILAO.vetos.quemManda] : [];
    return { fato: [fato.join("; ")], naoPode, semVeto };
  } catch { return null; }
}

/* ---------------- S7 · o que falta para o passo fechar ---------------- */
/* 04/12 (Pacote S, S4, a 24.ª): O QUE FALTA, INTEIRO. A nota da quest e a linha «ainda não basta» cortavam no
   meio de uma exigência («…; encont…», «…com uma red…»). As duas saídas leem a MESMA lista (a do estado da quest,
   já sem o que se contém: condicoes-da-quest.js#semFaltaRepetida) e a juntam pela mesma régua: corta-se ENTRE
   exigências, nunca dentro de uma, e diz-se que há mais; a exigência de caminhos («A ou B ou C») que sozinha não
   cabe corta-se entre os caminhos e diz que há outro. Uma exigência de um caminho só maior que o teto vai inteira
   (melhor passar do teto do que mentir pela metade).
     oQueFaltaInteiro(faltas, { cabeca, junta, teto, fim }) → texto | "" */
export const O_QUE_FALTA_INTEIRO = Object.freeze({
  mais: Object.freeze({ um: "mais uma coisa", varios: "mais {n} coisas" }),
  ou: " ou ",
  /* onde uma exigência de caminhos se corta: o «ou» do algum, e o «·» do pelo_menos (condicoes-da-quest.js) */
  separadores: Object.freeze([" ou ", " · "]),
  outroCaminho: "outro caminho",
});
export function oQueFaltaInteiro(faltas, molde) {
  try {
    const M = obj(molde) || {};
    const O = O_QUE_FALTA_INTEIRO;
    const cabeca = String(M.cabeca || ""), junta = String(M.junta || "; "), fim = String(M.fim || "");
    const teto = Number(M.teto) > 0 ? Number(M.teto) : Infinity;
    const fs = [...new Set(arr(faltas).map(limpo).filter(Boolean))];
    if (!fs.length) return "";
    const mais = (n) => (n === 1 ? O.mais.um : O.mais.varios.replace("{n}", String(n)));
    const monta = (itens, resto) => cabeca + [...itens, ...(resto > 0 ? [mais(resto)] : [])].join(junta) + fim;
    let k = fs.length;
    while (k > 1 && monta(fs.slice(0, k), fs.length - k).length > teto) k--;
    if (monta(fs.slice(0, k), fs.length - k).length <= teto) return monta(fs.slice(0, k), fs.length - k);
    /* a primeira sozinha não cabe: entre os caminhos dela («A ou B ou C», e o «2 de: A · B · C» do pelo_menos) */
    for (const sep of O.separadores) {
      const caminhos = fs[0].split(sep);
      for (let c = caminhos.length - 1; c >= 1; c--) {
        const um = caminhos.slice(0, c).join(sep) + sep + O.outroCaminho;
        const txt = monta([um], fs.length - 1);
        if (txt.length <= teto) return txt;
      }
    }
    return monta([fs[0]], fs.length - 1);
  } catch { return ""; }
}
export function aLinhaDoQueFalta(faltas) {
  try {
    const F = A_QUEST_ATE_O_FIM.falta;
    return oQueFaltaInteiro(faltas, { cabeca: F.cabeca, junta: F.junta, teto: F.teto });
  } catch { return ""; }
}
export function aFamiliaDoPasso(texto) {
  try {
    const w = sem(texto).split(/[^a-z]+/).filter(Boolean)[0] || "";
    if (w.length < 3) return null;
    for (const v of Object.values(VERBOS_DO_OUVIDO)) {
      if (arr(v.formas).includes(w)) return v.fam;
      /* o infinitivo do passo: o radical da tabela e a terminação (ar/er/ir) */
      if (arr(v.raizes).some((r) => w.startsWith(r) && /^(ar|er|ir)$/.test(w.slice(r.length)))) return v.fam;
    }
    return null;
  } catch { return null; }
}
/* a família da frase quando o ouvido não a leu (a frase que o sistema compôs, o turno sem o Mestre vivo):
   o primeiro verbo da tabela, conjugado (o radical e até quatro letras de terminação, ou a forma escrita) */
export function aFamiliaDaFrase(frase) {
  try {
    for (const w of sem(frase).split(/[^a-z]+/).filter((x) => x.length >= 3)) {
      for (const v of Object.values(VERBOS_DO_OUVIDO)) {
        if (arr(v.formas).includes(w)) return v.fam;
        if (arr(v.raizes).some((r) => r.length >= 4 && w.startsWith(r) && w.length - r.length <= 4)) return v.fam;
      }
    }
    return null;
  } catch { return null; }
}
export function oGestoQueNaoFecha(turno) {
  try {
    const t = obj(turno) || {};
    const a = obj(t.antes), d = obj(t.depois);
    const familia = limpo(t.familia);
    if (!a || !d || !familia || !limpo(a.etapa) || a.quest !== d.quest || a.etapa !== d.etapa) return null;
    const falta = [...new Set(arr(d.falta).map(limpo).filter(Boolean))];
    if (!falta.length || aFamiliaDoPasso(a.texto) !== familia) return null;
    const G = A_QUEST_ATE_O_FIM.gesto;
    /* 04/12 (Pacote S, S4): a mesma régua da nota (oQueFaltaInteiro) — corta entre exigências, nunca no meio */
    const [antes, depois] = encher(G.linha, { etapa: limpo(a.texto) }).split("{falta}");
    return oQueFaltaInteiro(falta, { cabeca: antes, junta: G.junta, fim: depois || "", teto: G.teto }) || null;
  } catch { return null; }
}

/* ---------------- S11 · poupado não é morto ---------------- */
export function osMortosDeVerdade(nomes, livro) {
  try {
    return arr(nomes).filter((n) => {
      const nome = limpo(n);
      if (!nome) return false;
      const id = pessoaDoLivro(livro, nome);
      return !(id && poupou(livro, id));
    });
  } catch { return arr(nomes).filter((n) => limpo(n)); }
}
