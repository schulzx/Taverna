/* ============================================================
   A CENA DO OUVIDO (22/11/2026) — a ponte entre o jogo e o ouvido.

   O ouvido (`o-ouvido.js`) e a regra do improviso (`a-regra-do-improviso.js`)
   nasceram medidos contra uma cena de exame: { lugar, tipo, pessoas (com o
   que vendem), ausentes, mortos, coisas, heroi: { moeda, carrega,
   companheiro } }. O jogo não guarda a cena assim: guarda a ficha, o grupo,
   as bancas, o chão e quem o sistema sabe noutro lugar. Este módulo faz as
   quatro coisas que faltavam para o Mestre vivo responder a TODA frase de
   troca antes de o Narrador ser chamado — e nunca com silêncio:

     1. aCenaDoOuvido(retrato)      — do retrato do estado real para a cena;
     2. oOuvidoNaTroca(frase, cena) — a leitura, a resposta do Mestre e o
        caminho: «nao» (a negativa, com o motivo de tabela), «pergunta» (o
        texto e as opções fechadas, cada uma com a frase completa que a
        escolha reenvia) ou «aplicar» (a intenção que o veredito de hoje lê);
     3. aTrocaDoOuvido(o, ctx)      — o menor que é verdadeiro e reversível,
        para o que nenhum caminho de hoje aplicou: o herói só recebe o que a
        pessoa vende ou o que um comprador paga; o que ele entrega sai da
        ficha; o que vai ao companheiro entra na bolsa dele. Sem fonte no
        sistema, a resposta é não — nunca item inventado;
     4. oRegistroDoOuvido(frase, o) — a linha do console (os testadores de
        sessão jogada a leem; a tela nunca).

   A RÉGUA QUE DECIDIU A REDE (22/11, medido no treino aberto e no corpus do
   ouvido): o leitor composto — o ouvido primeiro, as listas antigas onde o
   ouvido não vê troca — não ganhou NENHUMA troca que o ouvido perdesse
   (revocação igual: 100 / 99,1) e somou falsas trocas (precisão 100 → 89,3
   no treino, 100 → 96,2 no corpus). A variante mais estreita — as listas só
   onde o ouvido não vê troca E a confiança é baixa (≤ 0,35, 0,6 ou 0,8) —
   empata com o ouvido sozinho: nenhuma frase das duas réguas cai nela. Fica
   o ouvido sozinho; as listas de hoje ficam como caminho de APLICAÇÃO (a
   compra à banca, o cartão da venda, o dado do furto), e como leitor só
   quando o ouvido estoura. O gesto sem verbo conhecido que nomeia uma coisa
   (a confiança mais baixa do ouvido) vira pergunta do Mestre, e não silêncio.

   Tudo o que é palavra ou número mora em A_CENA_DO_OUVIDO. Módulo puro,
   determinístico, sem React. O veredito sai na forma de `oVereditoDaTroca`
   ({ tipo, estado, ficha, mudou, linha, fato, veto }) para ir à ficha, à
   tela e à pauta pela mesma porta (`aplicarOVereditoDaTroca`).
   ============================================================ */
import { oOuvido, O_OUVIDO } from "../o-ouvido.js";
import { aRespostaDoMestre, A_REGRA_DO_IMPROVISO } from "../a-regra-do-improviso.js";

export const A_CENA_DO_OUVIDO = Object.freeze({
  /* os usos da mochila que viram coisa da ficha quando há ao menos um */
  usos: Object.freeze({ racoes: "ração", agua: "água", tochas: "tocha" }),
  /* o verbo na primeira pessoa (a frase que a escolha reenvia) e no infinitivo (o fato) */
  verbo: Object.freeze({
    comprar: "compro", vender: "vendo", pagar: "pago", dar: "dou", pedir: "peço", pegar: "pego", furtar: "furto",
    emprestar: "empresto", devolver: "devolvo", subornar: "suborno", escambo: "troco", cobrar: "cobro", usar: "uso",
  }),
  infinitivo: Object.freeze({
    comprar: "comprar", vender: "vender", pagar: "pagar", dar: "dar", pedir: "pedir", pegar: "pegar", furtar: "furtar",
    emprestar: "emprestar", devolver: "devolver", subornar: "subornar", escambo: "trocar", cobrar: "cobrar", usar: "usar",
  }),
  /* a coisa que vem de outro: a opção diz «de Fulano»; o resto, «a Fulano» */
  vemDeOutro: Object.freeze(["comprar", "pedir", "pegar", "furtar", "cobrar"]),
  /* o que o dado decide pelo caminho de hoje (resolverATrocaDoDado e o momento) */
  dadoDeHoje: Object.freeze(["furtar", "pedir", "pegar", "subornar"]),
  /* a coisa que faz do gesto sem verbo uma troca a perguntar (a confiança é a semVerbo do ouvido) */
  gestoSemVerbo: Object.freeze(["dele", "minha", "moeda"]),
  /* a bancada da troca (B41, B110): o gesto sem verbo da tabela que a frase diz pelo jeito — a coisa
     minha «de presente» / «fica com» é dar; a moeda que «me deve» / «estou cobrando» é cobrar */
  jeitoDoGesto: Object.freeze([
    Object.freeze({ subtipo: "dar", coisaTipo: "minha", rx: /\b(de presente|e um presente|fica com|pode ficar|e seu|e sua|guarda pra voce|pra voce)\b/ }),
    Object.freeze({ subtipo: "cobrar", coisaTipo: "moeda", rx: /\b(me deve|me devem|esta me devendo|estao me devendo|cobrando|venho cobrar|quero cobrar)\b/ }),
  ]),
  /* as palavras que guardam o lugar da coisa que faltou («dou isso pro Ivo») */
  lugarDaCoisa: /\b(isso|isto|aquilo|algo|alguma coisa)\b/i,
  pronomes: /\b(dele|dela|ele|ela|lhe)\b/i,
  /* O QUE A TELA DIZ (a voz da mesa: «você», nunca o nome do mecanismo) */
  tela: Object.freeze({
    nao: Object.freeze({
      /* o ausente: a linha de quem não está já vem da ficha da cena (falaDeQuemNaoEsta) */
      ausente: "",
      morto: "🤝 {Nome} está morto: não recebe nem dá nada.",
      sem_moeda: "◉ Não chega: você tem ◉ {Bolsa}.",
      /* 23/11 (N05): a soma das coisas ditas juntas, quando não chega para todas */
      sem_moedaTudo: "◉ Não chega para tudo: ◉ {Total}, e você tem ◉ {Bolsa}.",
      nao_tem: "🎒 Você não tem {coisa}.",
      nao_vende: "🛒 {Nome} não vende {coisa}.",
      nao_vendeNinguem: "🛒 Ninguém aqui vende {coisa}.",
      ninguem_aqui: "🤝 Não há ninguém aqui para isso.",
    }),
    pergunta: "🤝 {texto} {lista}",
    opcao: "{n}. {rotulo}",
    separador: " · ",
    dar: "🤝 {Coisa} agora é de {Quem}.",
    darSemQuem: "🤝 Você deixa {coisa}.",
    darMoeda: "◉ −{Q}: {Quem} recebe (bolsa: ◉ {B}).",
    darMoedaSemQuem: "◉ −{Q} (bolsa: ◉ {B}).",
    darMoedaAoGrupo: "🤝 {Nome} devolve: o dinheiro do grupo fica na sua bolsa.",
    darEmUso: "🤝 Você usa {Coisa}: tire antes de dar.",
    emprestar: "🤝 {Coisa} fica emprestado com {Quem}.",
    devolver: "🤝 Você devolve {Coisa} a {Quem}.",
    pagar: "◉ −{Q}: pago a {Quem} (bolsa: ◉ {B}).",
    pagarSemQuem: "◉ −{Q} (bolsa: ◉ {B}).",
    pagarQuanto: "◉ Quanto você paga? Diga a quantia.",
    /* 23/11 (as frases novas da bancada): «dou umas moedas pra Prudence» — sem número, nunca 1 calado */
    darQuanto: "◉ Quanto você {verbo}? Diga a quantia.",
    comprar: "🛒 {Coisa} de {Quem}: ◉ −{Q} (bolsa: ◉ {B}).",
    vender: "◉ +{Q}: {Quem} fica com {Coisa} (bolsa: ◉ {B}).",
    venderSemQuem: "🛒 Ninguém aqui compra {coisa}.",
    escambo: "🤝 Você troca {Coisa} por {Outra} com {Quem}.",
    pegarDoMorto: "✋ Não há {coisa} com {Nome} que se leve.",
    dadoSemDado: "🤝 {Nome} não cede: nada muda de mão.",
    /* 27/11 (Lote A da 18.ª, T5 e T15): sem nome na frase, a recusa não diz «alguém» (rótulo cru) */
    dadoSemDadoSemQuem: "🤝 Ninguém aqui cede isso: nada muda de mão.",
    /* 27/11 (Lote A da 18.ª, T15): o fiado recusado diz por quê — não há fiado (decisão da pessoa, 25/11) */
    fiado: "⛔ {Nome} não vende fiado: aqui se paga na hora, e você não fica devendo nada.",
    fiadoSemQuem: "⛔ Aqui não se vende fiado: aqui se paga na hora, e você não fica devendo nada.",
  }),
  /* O QUE O NARRADOR RECEBE (bastidor, na pauta do turno: o fato e o veto, em primeira pessoa) */
  fato: Object.freeze({
    nao: Object.freeze({
      ausente: "{Nome} não está aqui: não houve com quem trocar, e nada mudou de mão.",
      morto: "{Nome} está morto: não recebe nem dá nada, e nada mudou de mão.",
      sem_moeda: "Quis {gesto}, e não tenho moeda que chegue (tenho ◉ {Bolsa}): nada saiu da minha bolsa.",
      sem_moedaTudo: "Quis {gesto} e o resto junto, que custa ◉ {Total}, e não tenho moeda que chegue (tenho ◉ {Bolsa}): nada saiu da minha bolsa.",
      nao_tem: "Quis {gesto}, e não tenho isso comigo: nada mudou de mão.",
      nao_vende: "{Nome} não vende {coisa}: nada mudou de mão.",
      nao_vendeNinguem: "Ninguém aqui vende {coisa}: nada mudou de mão.",
      ninguem_aqui: "Não há ninguém aqui com quem {gesto}: nada mudou de mão.",
    }),
    dar: "Dei {Coisa} a {Quem}; saiu da minha bolsa e está com {Quem}.",
    darSemQuem: "Deixei {coisa}; saiu da minha bolsa.",
    darMoeda: "Dei ◉ {Q} a {Quem}; saiu da minha bolsa (agora tenho ◉ {B}).",
    darMoedaSemQuem: "Deixei ◉ {Q}; saiu da minha bolsa (agora tenho ◉ {B}).",
    darMoedaAoGrupo: "Quis dar moedas a {Nome}; o dinheiro do grupo fica na minha bolsa, e nada mudou de mão.",
    darEmUso: "Quis dar {Coisa}, mas estou usando: não dei, e nada mudou de mão.",
    emprestar: "Emprestei {Coisa} a {Quem}; saiu da minha bolsa e está com {Quem} até me devolver.",
    devolver: "Devolvi {Coisa} a {Quem}; saiu da minha bolsa e está com {Quem}.",
    pagar: "Paguei ◉ {Q} a {Quem}; saiu da minha bolsa (agora tenho ◉ {B}).",
    pagarSemQuem: "Paguei ◉ {Q}; saiu da minha bolsa (agora tenho ◉ {B}).",
    pagarQuanto: "Quis pagar sem dizer quanto: nada saiu da minha bolsa ainda.",
    darQuanto: "Quis {gesto} sem dizer quanto: nada saiu da minha bolsa ainda.",
    comprar: "Comprei {Coisa} de {Quem} por ◉ {Q}; já está comigo, e a moeda saiu da minha bolsa (agora tenho ◉ {B}).",
    vender: "Vendi {Coisa} a {Quem} por ◉ {Q}; saiu da minha bolsa e a moeda entrou (agora tenho ◉ {B}).",
    venderSemQuem: "Quis vender {coisa}, e ninguém aqui compra: nada mudou de mão.",
    escambo: "Troquei {Coisa} por {Outra} com {Quem}; {Coisa} saiu da minha bolsa e {Outra} entrou.",
    pegarDoMorto: "Quis levar «{coisa}» de {Nome}, e não há tal coisa com {Nome}: nada entrou na minha mochila.",
    dadoSemDado: "Tentei {gesto}, e {Nome} não cedeu: nada mudou de mão.",
    dadoPendente: "Tentei {gesto}; o que {Nome} responde depende do teste, e nesta resposta nada muda de mão.",
    /* o fiado recusado: o motivo é fato, e ninguém o oferece na prosa */
    fiado: "Quis levar fiado, para pagar depois; {Nome} não vende fiado: nada mudou de mão, e não fiquei devendo nada.",
    fiadoSemQuem: "Quis levar fiado, para pagar depois; aqui não se vende fiado: nada mudou de mão, e não fiquei devendo nada.",
    /* 03/12 (Pacote F do lote da 21.ª, A-T4): a compra que não cedeu diz o preço da coisa — o regateio sem dado
       não mexe nele (o dado do regateio é o da banca, a-ficha-da-cena.js#oRegateioNaBanca) */
    precoDaCoisa: " {Coisa} custa ◉ {Preco}; a conversa não baixa o preço.",
  }),
  veto: Object.freeze({
    /* 27/11 (Lote A da 18.ª, T15: a prosa ofereceu o fiado que o sistema recusou) */
    fiado: "oferecer fiado, pagar depois ou pendurar na conta: aqui não se vende fiado",
    nada: "fazer esta troca acontecer nesta resposta, ou pôr nas minhas mãos ou tirar delas qualquer coisa",
    feita: "desfazer esta troca, ou pôr nas minhas mãos ou tirar delas outra coisa além do que está dito",
  }),
  /* quem não tem nome na frase: a palavra que a linha usa */
  alguem: "alguém",
  /* o verbo da pergunta «Quanto você …?» */
  verboDoQuanto: Object.freeze({ dar: "dá", emprestar: "empresta", devolver: "devolve" }),
  /* o «e» que junta as coisas ditas juntas, na linha e no cartão */
  juntaCoisas: " e ",
  /* quem serve a casa (o ofício, sem acento): a ela vão a sopa e a caneca */
  quemServe: /(tavern|estalaj|pousad|cozinh|copeir|servent|servical|criad|atendent|empregad|camareir|garcon|garcom|hospedeir|dono da|dona da)/,
  /* a bancada da troca (B03, B11): quem tem ofício de vender e está na praça atende as bancas dela —
     «Cornelius, me vende a corda» com o mercador ao lado d'O Sino Rachado é a corda do armazém */
  quemVende: /(mercad|vendedor|vendeir|comercian|lojist|feirant|tendeir|merceeir|armazen|negociant|mascate|regat)/,
  /* a casa sem quem a sirva leva o nome do lugar; sem lugar, este */
  aCasa: "a casa",
  /* o lugar que tem casa (o tipo ou o nome, sem acento) */
  lugarDeCasa: /(tavern|estalag|pousad|hospedar|cervejar|botequim|bodeg)/,
  /* as linhas da tabela de preços comuns que a casa serve (os ids do cenário) */
  pratosDaCasa: Object.freeze(["caneca", "refeicao", "refeicaoBoa", "vinho", "rua"]),
  /* 23/11 (a décima sexta sessão, frases 9 e 59): a troca recusada diz o que a pessoa não troca —
     a coisa DELA —, nunca «não vende» a coisa que o herói ofereceu */
  naoTroca: Object.freeze({
    tela: "🤝 {Nome} não troca {outra}.",
    fato: "{Nome} não troca {outra} por {coisa}: nada mudou de mão.",
  }),
  /* o companheiro que não leva o que se pede */
  companheiroNaoLeva: Object.freeze({
    tela: "🎒 {Nome} não leva {coisa}.",
    fato: "Pedi {coisa} a {Nome}, e {Nome} não leva isso: nada mudou de mão.",
  }),
  pedirAoCompanheiro: Object.freeze({
    tela: "🤝 {Nome} lhe passa {Coisa}.",
    fato: "{Nome} me passou {Coisa}; saiu da bolsa de {Nome} e está comigo.",
  }),
});

const str = (x) => (x == null ? "" : String(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const sem = (s) => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const tpl = (t, o) => str(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : String(o[k])));
const nomeDe = (r) => (typeof r === "string" ? r : (r && r.nome) || "");
/* «Faca herdada (única lembrança…)» diz-se «faca herdada» */
const curto = (r) => nomeDe(r).replace(/\s*\(.*\)\s*$/, "").trim();
const maiuscula = (s) => (str(s) ? str(s).charAt(0).toUpperCase() + str(s).slice(1) : "");
const mesmaCoisa = (a, b) => { const x = sem(a), y = sem(b); return !!x && !!y && (x === y || x.replace(/s$/, "") === y.replace(/s$/, "")); };
const primeiro = (n) => str(n).split(/[\s,]+/)[0];
/* «Thaddeus Crane, a Coisa no Poço» diz-se «Thaddeus Crane» */
const semAposto = (n) => str(n).split(",")[0].trim();

/* ============================================================
   aCenaDoOuvido(retrato) → cena (o formato do exame)
   retrato: {
     lugar    — { nome, tipo } | nome;
     pessoas  — [{ nome, papel, ehCompanheiro, id? }] (pessoasDaCena, ou a presença única);
     grupo    — [{ nome }] (o primeiro é o companheiro);
     bancas   — [{ nome, tipo, oficio, estoque: [{ nome, preco }] }] (bancasDaCena, o balcão);
     ausentes — [{ nome, morto, id? }] (osAusentes, ou a presença única);
     conhecidos — [nome | { nome, id }];
     tela     — [nome | { nome, papel }] (quem a tela põe em cena: nunca ausente; Pacote AI, AI1);
     lugares  — [nome] (os nomes que o sistema conhece como lugar: nunca pessoa; Pacote AI, AI4);
   23/11 (identidade · etapa 2): quem traz o `id` é uma pessoa — dois homônimos
   são dois (um aqui, outro longe), e é pelo id que se diz quem está, quem não
   está e quem morreu. A cena leva os ids (`pessoas[].id`, `ids.ausentes`,
   `ids.mortos`); o retrato sem ids dá a cena de sempre, byte a byte.
     chao     — [nome | { nome }] (pertoDaqui);
     ficha    — { moedas, inventario, equipamento, equipados, suprimentos }
   }
   ============================================================ */
export function aCenaDoOuvido(retrato) {
  const r = obj(retrato) || {};
  const f = obj(r.ficha) || {};
  const grupo = arr(r.grupo).map(nomeDe).filter(Boolean);
  const doGrupo = new Set(grupo.map(sem));
  const lugar = obj(r.lugar) ? r.lugar : { nome: str(r.lugar), tipo: "" };
  const nomesDeBanca = new Set(arr(r.bancas).map(nomeDe).filter(Boolean).map(sem));
  const pessoas = [];
  const ja = new Set();
  const idDe = (p) => (obj(p) && typeof p.id === "string" ? p.id.trim() : "");
  for (const p of arr(r.pessoas)) {
    const nome = nomeDe(p).trim();
    const id = idDe(p);
    /* a loja que alguma lista pôs entre a gente não é gente (a sessão 16: «A Âncora do Sul» nas opções de «a quem») */
    if (!nome || doGrupo.has(sem(nome)) || (obj(p) && p.ehCompanheiro) || ja.has(id || sem(nome)) || (nomesDeBanca.has(sem(nome)) && !(obj(p) && p.papel))) continue;
    ja.add(id || sem(nome));
    pessoas.push({ nome, ...(id ? { id } : {}), oficio: str(obj(p) ? p.papel || p.oficio : ""), vende: null });
  }
  /* 08/12 (Pacote AI do lote da 21.ª, a 29.ª, AI1): QUEM A TELA MOSTRA NUNCA É AUSENTE. «Peço a Freya um quarto…»
     respondeu «Freya Filho da Névoa não está aqui» com o chip «Em cena: Freya…» na tela: o retrato da troca tinha
     uma conta de presença que divergia da tela. A regra Y5 (App#fichaDaCenaNoTurno) passa a valer AQUI, onde toda
     porta de troca lê a cena: `retrato.tela` (os nomes que a tela põe em cena, quem-esta-aqui.js#aListaQueATelaMostra)
     entra na gente e sai do «longe», venha o ausente de que lista vier. O grupo, o morto e a banca ficam como estão;
     quem já está na gente (com o id dela) não se duplica. Sem `tela`, a cena de sempre, byte a byte. */
  const daTela = new Set();
  {
    const mortosDoRetrato = new Set(arr(r.ausentes).filter((a) => obj(a) && a.morto).map((a) => sem(nomeDe(a))));
    for (const t of arr(r.tela)) {
      const nome = nomeDe(t).trim();
      const k = sem(nome);
      if (!nome || doGrupo.has(k) || mortosDoRetrato.has(k) || nomesDeBanca.has(k)) continue;
      daTela.add(k);
      if (pessoas.some((p) => sem(p.nome) === k)) continue;
      ja.add(k);
      pessoas.push({ nome, oficio: str(obj(t) ? t.papel || "" : ""), vende: null });
    }
  }
  /* 23/11 (a décima sexta sessão): A BANCA VENDE E NÃO É GENTE. «A Âncora do Sul», «O Sino
     Rachado» e o «Balcão» entravam como pessoas — nas opções de «a quem», e um «dela» virava a
     loja. A banca vai à parte (`bancas`), com o estoque; a que tem o nome de quem está aqui
     soma o estoque a essa pessoa, como antes. */
  const bancas = [];
  for (const b of arr(r.bancas)) {
    const nome = nomeDe(b).trim();
    if (!nome) continue;
    const vende = arr(obj(b) ? b.estoque : null).filter((x) => nomeDe(x)).map((x) => ({ item: curto(x), preco: Math.max(0, Number(x && x.preco) || 0) }));
    const i = pessoas.findIndex((p) => sem(p.nome) === sem(nome));
    if (i >= 0) { pessoas[i] = { ...pessoas[i], vende: [...arr(pessoas[i].vende), ...vende] }; continue; }
    if (bancas.some((x) => sem(x.nome) === sem(nome))) continue;
    bancas.push({ nome, vende });
  }
  /* A CASA (23/11, frases 48, 57, 59): o que a taverna serve (a sopa, a caneca) tem preço de tabela
     (`retrato.casa`, de osPratosDaCasa); quem serve é quem tem o ofício da casa, e sem ele a casa
     é uma banca com o nome do lugar */
  /* a quem atende a praça: o estoque das bancas (sem a casa), quando a própria pessoa não tem banca */
  const daPraca = bancas.flatMap((b) => arr(b.vende));
  if (daPraca.length) for (let i = 0; i < pessoas.length; i++) if (!arr(pessoas[i].vende).length && A_CENA_DO_OUVIDO.quemVende.test(sem(pessoas[i].oficio))) pessoas[i] = { ...pessoas[i], vende: daPraca.map((v) => ({ ...v })), atende: true };
  const casa = arr(r.casa).filter((x) => obj(x) && str(x.nome).trim()).map((x) => ({ item: str(x.nome), preco: Math.max(0, Number(x.preco) || 0) }));
  if (casa.length) {
    /* a bancada da troca (L01): a casa é de todos os que servem (a taverneira e a serviçal) */
    const quem = pessoas.map((p, i) => (A_CENA_DO_OUVIDO.quemServe.test(sem(p.oficio)) ? i : -1)).filter((i) => i >= 0);
    for (const i of quem) pessoas[i] = { ...pessoas[i], vende: [...arr(pessoas[i].vende), ...casa] };
    /* sem quem sirva, só onde há casa (a taverna, a estalagem): na capela não se vende sopa */
    if (!quem.length && A_CENA_DO_OUVIDO.lugarDeCasa.test(sem(`${str(lugar.tipo)} ${str(lugar.nome)}`))) bancas.push({ nome: str(lugar.nome) || A_CENA_DO_OUVIDO.aCasa, vende: casa });
  }
  const presentes = new Set([...pessoas.map((p) => sem(p.nome)), ...doGrupo]);
  const idsAqui = new Set(pessoas.map((p) => p.id).filter(Boolean));
  /* com ids, quem está e quem não está decide-se pelo id; sem eles, pelo nome (o de sempre) */
  const estaAqui = (a) => daTela.has(sem(nomeDe(a))) || (idDe(a) && idsAqui.size ? idsAqui.has(idDe(a)) || doGrupo.has(sem(nomeDe(a))) : presentes.has(sem(nomeDe(a))));
  const mesmoQue = (a, b) => (idDe(a) && idDe(b) ? idDe(a) === idDe(b) : sem(nomeDe(a)) === sem(nomeDe(b)));
  /* quem o sistema conhece e não está à vista (o passo da quest, o registo) também é ausente:
     «dou duas moedas pra Constance» é «ela não está aqui», não «a quem?» (frase 40) */
  const conhecidos = arr(r.conhecidos).filter((n) => nomeDe(n)).map((n) => (idDe(n) ? { nome: nomeDe(n), id: idDe(n) } : { nome: nomeDe(n) })).filter((n) => !arr(r.ausentes).some((a) => mesmoQue(a, n)));
  const longe = [...arr(r.ausentes), ...conhecidos].filter((a) => nomeDe(a) && !estaAqui(a));
  const sup = obj(f.suprimentos) || {};
  const carrega = [];
  for (const raw of [...arr(f.inventario), ...arr(f.equipamento), ...Object.values(obj(f.equipados) || {})]) {
    const n = curto(raw);
    if (n && !carrega.some((x) => sem(x) === sem(n))) carrega.push(n);
  }
  for (const [id, n] of Object.entries(A_CENA_DO_OUVIDO.usos)) if ((Number(sup[id]) || 0) > 0 && !carrega.some((x) => mesmaCoisa(x, n))) carrega.push(n);
  /* o que o companheiro leva (o «ela» de «peço a poção de volta pra ela» é quem tem a poção) */
  const comp0 = arr(r.grupo).find((g) => obj(g) && sem(nomeDe(g)) === sem(grupo[0] || "")) || arr(f.grupo).find((g) => obj(g) && sem(nomeDe(g)) === sem(grupo[0] || ""));
  const companheiroCarrega = arr(comp0 && comp0.inventario).map(curto).filter(Boolean);
  const cena = {
    lugar: str(lugar.nome), tipo: str(lugar.tipo),
    pessoas,
    ausentes: longe.filter((a) => !(obj(a) && a.morto)).map(nomeDe),
    mortos: longe.filter((a) => obj(a) && a.morto).map(nomeDe),
    ...(longe.some((a) => idDe(a)) || idsAqui.size ? { ids: { ausentes: longe.filter((a) => !(obj(a) && a.morto)).map(idDe), mortos: longe.filter((a) => obj(a) && a.morto).map(idDe) } } : {}),
    coisas: arr(r.chao).map(curto).filter(Boolean),
    heroi: { moeda: Math.max(0, Number(f.moedas) || 0), carrega, companheiro: grupo[0] || null, companheiroCarrega },
    bancas,
  };
  /* 08/12 (Pacote AI, AI4): os nomes que o sistema conhece como LUGAR (os sítios daqui, os das cidades conhecidas, as
     cidades) — nome de lugar não é candidato a pessoa na troca (uma-porta-so.js#oNomeDeFora). Só quando o retrato os
     traz (o jogo): sem eles, a cena de sempre, byte a byte. */
  if (Object.prototype.hasOwnProperty.call(r, "lugares")) cena.lugares = arr(r.lugares).map((x) => nomeDe(x).trim()).filter(Boolean);
  /* o foco da conversa só vai quando o retrato o traz (o jogo): sem ele, o pronome segue a regra de antes */
  if (Object.prototype.hasOwnProperty.call(r, "foco")) cena.foco = str(r.foco).trim() || null;
  /* 01/12 (Lote P, 19.ª sessão, T35): quem está do outro lado de um encontro aberto é presença por id
     (a-luta-e-a-cena.js#osAdversariosDoEncontro) — à parte da gente: nunca candidato de troca nem «de
     quem?», e o alvo que o ouvido dá a um ataque. Sem encontro, a cena de sempre, byte a byte. */
  const adversarios = arr(r.adversarios).filter((a) => obj(a) && nomeDe(a).trim()).map((a) => ({ nome: nomeDe(a).trim(), ...(idDe(a) ? { id: idDe(a) } : {}), ditos: arr(a.ditos).map(str).filter(Boolean) }));
  if (adversarios.length) cena.adversarios = adversarios;
  return cena;
}

/* ============================================================
   osPratosDaCasa(comuns) → [{ nome, preco }]
   O que se pede numa taverna sai da tabela de preços comuns do cenário
   (`PRECOS_COMUNS`: { rx, preco, nome }): cada palavra simples da regex
   («sopas?», «caldos?», «canecas?») vira um prato com o preço da linha.
   ============================================================ */
export function osPratosDaCasa(comuns) {
  const out = [];
  for (const c of arr(comuns)) {
    if (!obj(c) || (c.id && !A_CENA_DO_OUVIDO.pratosDaCasa.includes(c.id))) continue;
    const preco = Math.max(0, Number(c.preco) || 0);
    if (!preco) continue;
    const fonte = c.rx instanceof RegExp ? c.rx.source : str(c.rx);
    const corpo = fonte.replace(/^\\b\(/, "").replace(/\)\\b$/, "");
    for (const alt of corpo.split("|")) {
      const w = alt.replace(/s\?$/, "").replace(/\?$/, "");
      if (/^[a-z]{3,}$/.test(w) && !out.some((x) => x.nome === w)) out.push({ nome: w, preco });
    }
  }
  return out;
}

/* a frase completa que uma escolha reenvia */
function aFraseDaEscolha(frase, l, motivo, op) {
  const R = A_CENA_DO_OUVIDO;
  const s = l.subtipo || (l.familia === "usar" ? "usar" : "");
  const quem = l.quem || l.companheiro || "";
  const prep = R.vemDeOutro.includes(s) ? "de" : "a";
  if (motivo === "dois_com_o_nome") {
    const p = primeiro(op);
    const rx = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    return rx.test(frase) ? frase.replace(rx, op) : `${frase} ${prep} ${op}`;
  }
  if (motivo === "falta_quem") {
    const m = frase.match(R.pronomes);
    if (m) return frase.replace(R.pronomes, /^d/i.test(m[1]) ? `de ${op}` : m[1].toLowerCase() === "lhe" ? "" : op).replace(/\s{2,}/g, " ").trim() + (m[1].toLowerCase() === "lhe" ? ` a ${op}` : "");
    return `${frase.replace(/[.!?\s]+$/, "")} ${prep} ${op}`;
  }
  /* falta o quê: a ação (o verbo que ninguém previu) ou a coisa */
  if (!l.subtipo && l.familia === "trocar" && R.verbo[op]) {
    const p2 = R.vemDeOutro.includes(op) ? "de" : "a";
    return `${R.verbo[op]} ${l.coisa || "isso"}${quem ? ` ${p2} ${quem}` : ""}`;
  }
  if (R.lugarDaCoisa.test(frase)) return frase.replace(R.lugarDaCoisa, op);
  return `${R.verbo[s] || "uso"} ${op}${quem ? ` ${prep} ${quem}` : ""}`;
}

/* a intenção que o veredito de hoje (oVereditoDaTroca) lê, por subtipo; null = sem caminho de hoje */
function aIntencaoDeHoje(l) {
  const s = l.subtipo;
  if (s === "dar") return l.coisaTipo === "moeda" ? null : Object.freeze({ tipo: "dar" });
  if (s === "furtar") return Object.freeze({ tipo: "furto", coisa: str(l.coisa) });
  if (s === "pedir") {
    if (l.companheiro) return Object.freeze({ tipo: "companheiro", quem: l.companheiro, oQue: l.coisaTipo === "moeda" ? "moeda" : "coisa", coisa: str(l.coisa) });
    return Object.freeze({ tipo: "deGraca", coisa: str(l.coisa) });
  }
  if (s === "pegar") return l.quemEstado === "morto" ? null : Object.freeze({ tipo: "pegar", coisa: str(l.coisa), dono: l.quem ? primeiro(l.quem).toLowerCase() : null });
  if (s === "subornar") return Object.freeze({ tipo: "suborno" });
  return null;
}

const oGesto = (l) => {
  const R = A_CENA_DO_OUVIDO;
  const s = l.subtipo || (l.familia === "usar" ? "usar" : "");
  const inf = R.infinitivo[s] || "trocar";
  const coisa = l.coisaTipo === "moeda" ? (l.quantia ? `◉ ${l.quantia}` : "moedas") : str(l.coisa);
  return coisa ? `${inf} ${coisa}` : inf;
};

/* a negativa, na forma do veredito de hoje */
function aNegativa(l, r, cena) {
  const R = A_CENA_DO_OUVIDO;
  const motivo = r.motivo;
  const Nome = str(l.quem || (motivo === "ausente" || motivo === "morto" ? l.quemDito : "") || "").trim()
    || (motivo === "ausente" || motivo === "morto" ? str(arr(l.opcoesDeQuem)[0] || "") : "");
  const Bolsa = Number(obj(cena) && obj(cena.heroi) ? cena.heroi.moeda : 0) || 0;
  /* 23/11 (N05): com mais de uma coisa dita, o motivo diz a coisa que falhou e a soma que não chega */
  const coisa = str(r.coisa) || str(l.coisa) || "isso";
  const chave = motivo === "nao_vende" && !Nome ? "nao_vendeNinguem" : motivo === "sem_moeda" && Number(r.total) > 0 ? "sem_moedaTudo" : motivo;
  const o = { Nome: Nome || R.alguem, Bolsa, coisa, gesto: oGesto(l), Total: Number(r.total) || 0 };
  if (motivo === "nao_vende" && l.subtipo === "escambo" && Nome) {
    const outra = str(obj(l.propostaDeEmTroca) && l.propostaDeEmTroca.nome) || "isso";
    return Object.freeze({
      tipo: "ouvido", estado: "negada", ficha: null, mudou: Object.freeze([]), motivo,
      linha: tpl(R.naoTroca.tela, { ...o, Nome: semAposto(Nome), outra }), fato: tpl(R.naoTroca.fato, { ...o, Nome: semAposto(Nome), outra }), veto: Object.freeze([R.veto.nada]),
    });
  }
  return Object.freeze({
    tipo: "ouvido", estado: "negada", ficha: null, mudou: Object.freeze([]), motivo,
    linha: tpl(R.tela.nao[chave], o), fato: tpl(R.fato.nao[chave], o), veto: Object.freeze([R.veto.nada]),
    /* 03/12 (Pacote F, A-T4): a negativa leva a coisa que a frase quis — o conferente lê o que foi negado */
    ...(l.coisaTipo !== "moeda" && str(l.coisa) ? { coisa: str(l.coisa) } : {}),
  });
}

/* ============================================================
   oOuvidoNaTroca(frase, cena) → {
     lido, leitura, resposta,
     caminho   — null (não é troca nem uso) | "nao" | "pergunta" | "aplicar",
     intencao  — a do veredito de hoje (caminho «aplicar»), ou null,
     negada    — o veredito negado (caminho «nao»),
     pergunta  — { texto, linha, opcoes: [{ rotulo, frase }] } (caminho «pergunta»)
   }
   ============================================================ */
/* opcoes.pedeTroca (25/11, a IA leitora): a releitura da frase como troca (o-ouvido.js#oOuvido) */
export function oOuvidoNaTroca(frase, cena, opcoes) {
  const vazio = Object.freeze({ lido: false, leitura: null, resposta: null, caminho: null, intencao: null, negada: null, pergunta: null });
  try {
    const R = A_CENA_DO_OUVIDO;
    const f = str(frase).trim();
    if (!f) return vazio;
    const lida = oOuvido(f, cena, opcoes);
    /* o gesto sem verbo conhecido que nomeia uma coisa de alguém, minha ou moeda
       («aceito o pão e a água que ela oferece», sessão 15): a confiança é a mais
       baixa do ouvido, e o Mestre pergunta o que se faz com ela em vez de calar.
       Medido: nenhuma frase do treino nem do corpus cai aqui (os números não mudam) */
    const semVerbo = !["trocar", "usar"].includes(lida.familia) && Number(lida.confianca) <= O_OUVIDO.confianca.semVerbo && R.gestoSemVerbo.includes(lida.coisaTipo);
    let leitura = semVerbo ? Object.freeze({ ...lida, familia: "trocar", subtipo: null }) : lida;
    /* a bancada da troca (Q07): o mercador que atende a praça só é o dono quando a frase fala com ele — sem
       ele nomeado, a coisa é da banca que a vende (o escambo e a compra com a banca seguem o caminho dela) */
    {
      const atende = new Set(arr(obj(cena) && cena.pessoas).filter((p) => obj(p) && p.atende).map((p) => sem(p.nome)));
      const daBanca = (nome) => (arr(obj(cena) && cena.bancas).find((b) => arr(b.vende).some((v) => mesmaCoisa(v.item, nome))) || {}).nome || "";
      const troca = (x) => (obj(x) && x.tipo === "dele" && x.dono && atende.has(sem(x.dono)) && sem(leitura.quem || "") !== sem(x.dono) && daBanca(x.nome || x.coisa) ? { ...x, dono: daBanca(x.nome || x.coisa) } : x);
      if (atende.size && leitura.coisaTipo === "dele") { const d = troca({ tipo: "dele", dono: leitura.dono, nome: leitura.coisa }); if (d.dono !== leitura.dono) leitura = Object.freeze({ ...leitura, dono: d.dono }); }
      if (atende.size && obj(leitura.propostaDeEmTroca)) { const d = troca(leitura.propostaDeEmTroca); if (d !== leitura.propostaDeEmTroca) leitura = Object.freeze({ ...leitura, propostaDeEmTroca: Object.freeze(d) }); }
    }
    if (leitura.familia === "trocar" && !leitura.subtipo) {
      const fs0 = sem(f);
      const j = R.jeitoDoGesto.find((x) => x.coisaTipo === leitura.coisaTipo && x.rx.test(fs0));
      if (j) leitura = Object.freeze({ ...leitura, subtipo: j.subtipo });
    }
    return oVereditoDoOuvido(leitura, cena, f);
  } catch {
    return vazio;
  }
}

/* ============================================================
   oVereditoDoOuvido(leitura, cena, frase?) → o mesmo de oOuvidoNaTroca
   A resposta do Mestre a uma LEITURA (e não a uma frase): a porta única
   (motor/uma-porta-so.js) completa a leitura pendente com a escolha do
   jogador — a estrutura, não o texto — e pede o veredito outra vez aqui.
   ============================================================ */
export function oVereditoDoOuvido(leitura, cena, frase) {
  const vazio = Object.freeze({ lido: false, leitura: null, resposta: null, caminho: null, intencao: null, negada: null, pergunta: null });
  try {
    const R = A_CENA_DO_OUVIDO;
    if (!obj(leitura)) return vazio;
    const f = str(frase).trim();
    const resposta = aRespostaDoMestre(leitura, cena);
    const base = { lido: true, leitura, resposta, caminho: null, intencao: null, negada: null, pergunta: null };
    if (!["trocar", "usar"].includes(leitura.familia) || !A_REGRA_DO_IMPROVISO.vereditos.includes(resposta.veredito)) return Object.freeze(base);
    if (resposta.veredito === "nao") return Object.freeze({ ...base, caminho: "nao", negada: aNegativa(leitura, resposta, cena) });
    if (resposta.veredito === "pergunta" && resposta.pergunta) {
      const opcoes = arr(resposta.pergunta.opcoes).filter(Boolean).map((op) => Object.freeze({ rotulo: maiuscula(op), frase: aFraseDaEscolha(f, leitura, resposta.motivo, str(op)) }));
      if (!opcoes.length) return Object.freeze(base);
      const lista = opcoes.map((o, i) => tpl(R.tela.opcao, { n: i + 1, rotulo: o.rotulo })).join(R.tela.separador);
      return Object.freeze({ ...base, caminho: "pergunta", pergunta: Object.freeze({ texto: resposta.pergunta.texto, linha: tpl(R.tela.pergunta, { texto: resposta.pergunta.texto, lista }), opcoes: Object.freeze(opcoes) }) });
    }
    /* o uso que a ficha permite segue pelos caminhos de hoje (a água, a tocha, a ração) */
    if (leitura.familia === "usar") return Object.freeze(base);
    return Object.freeze({ ...base, caminho: "aplicar", intencao: aIntencaoDeHoje(leitura) });
  } catch {
    return vazio;
  }
}

/* ============================================================
   aRespostaDaPergunta(pergunta, texto) → a frase completa da opção | null
   O toque responde pelo número («2») ou pelo nome («Dorva»); o resto é
   uma frase nova, e segue como turno.
   ============================================================ */
export function aRespostaDaPergunta(pergunta, texto) {
  try {
    const ops = arr(obj(pergunta) && pergunta.opcoes).filter((o) => obj(o) && str(o.frase));
    const t = sem(texto).replace(/[.!?]+$/, "").trim();
    if (!ops.length || !t) return null;
    if (/^\d+$/.test(t)) { const k = Number(t) - 1; return ops[k] ? ops[k].frase : null; }
    const exato = ops.filter((o) => sem(o.rotulo) === t);
    if (exato.length === 1) return exato[0].frase;
    const peloPrimeiro = ops.filter((o) => sem(o.rotulo).split(" ").includes(t) || (t.length >= 3 && sem(o.rotulo).startsWith(t)));
    return peloPrimeiro.length === 1 ? peloPrimeiro[0].frase : null;
  } catch { return null; }
}

/* ============================================================
   aFichaMudou(antes, agora) → bool
   Algum caminho de hoje já mexeu na bolsa neste turno (a compra à banca, o
   cartão de pagar ou vender, a dádiva, o veredito da troca): o ouvido não
   aplica de novo.
   ============================================================ */
export function aFichaMudou(antes, agora) {
  try {
    const a = obj(antes), b = obj(agora);
    if (!a || !b) return false;
    const retrato = (f) => JSON.stringify([
      Number(f.moedas) || 0,
      arr(f.inventario).map(nomeDe), arr(f.equipamento).map(nomeDe), Object.values(obj(f.equipados) || {}).map(nomeDe),
      obj(f.suprimentos) || {}, arr(f.grupo).map((g) => [nomeDe(g), arr(g && g.inventario).map(nomeDe), Number(g && g.moedas) || 0]),
    ]);
    return retrato(a) !== retrato(b);
  } catch { return false; }
}

/* ============================================================
   aTrocaDoOuvido(o, ctx) → veredito | null
   O que nenhum caminho de hoje aplicou, e o ouvido aplica por si — o menor
   que é verdadeiro. `o`: o de oOuvidoNaTroca (caminho «aplicar»). ctx: {
     ficha      — a do herói agora;
     bancas     — as da cena, com o estoque inteiro (o item que entra);
     porta      — a do momento (oQueOMomentoFaz): "rola" espera o dado;
     vaiAoCorpo — os tipos de item que entram no equipamento;
     ofertaDe   — (item) → { valor, quem: { nome } | null } (quem compra aqui)
   }
   O veredito traz `comprado: { banca, nome }` quando o item saiu de uma
   banca (quem chama dá a baixa no estoque).
   ============================================================ */
export function aTrocaDoOuvido(o, ctx) {
  try {
    const R = A_CENA_DO_OUVIDO, T = R.tela, F = R.fato;
    const x = obj(o);
    if (!x || x.caminho !== "aplicar" || !obj(x.leitura) || !obj(x.resposta)) return null;
    const l = x.leitura, v = x.resposta.veredito, s = l.subtipo;
    const c = obj(ctx) || {};
    const ficha = obj(c.ficha);
    if (!ficha) return null;
    const moedas = Math.max(0, Number(ficha.moedas) || 0);
    const quemDoOutro = semAposto(str(l.quem).trim());
    const comp = str(l.companheiro).trim();
    const Quem = comp || quemDoOutro;
    const NomeCurto = primeiro(Quem) || R.alguem;
    const aplicada = (tipo, nova, mudou, linha, fato, extra) => Object.freeze({ tipo, estado: "aplicada", ficha: nova, mudou: Object.freeze(mudou), linha, fato, veto: Object.freeze([R.veto.feita]), ...(extra || {}) });
    /* 03/12 (Pacote F, A-T4): a negada leva a coisa que a frase quis (campo novo do veredito do turno, nunca do save):
       a A-T4 negou a compra e a prosa entregou o vidro, porque a negada vinha sem coisa e o conferente não sabia o que cortar */
    const coisaDaNegada = l.coisaTipo !== "moeda" && str(l.coisa) ? { coisa: str(l.coisa) } : {};
    const negada = (tipo, motivo, linha, fato) => Object.freeze({ tipo, estado: "negada", ficha: null, mudou: Object.freeze([]), motivo, linha, fato, veto: Object.freeze([R.veto.nada]), ...coisaDaNegada });

    /* o dado: o caminho de hoje rola o furto, o pedido, o tomar e o suborno; o resto não muda de mão sem o teste */
    if (v === "dado") {
      /* 27/11 (Lote A da 18.ª, T15): o fiado não vai ao dado — não há fiado (decisão da pessoa, 25/11). A
         leitura já marca o fiado pela forma (O_OUVIDO.fiado, `leitura.fiado`); a recusa diz o motivo, e o
         veto impede a prosa de o oferecer */
      if (l.fiado === true) {
        const oF = { Nome: Quem };
        const nf = negada("fiado", "fiado", tpl(Quem ? T.fiado : T.fiadoSemQuem, oF), tpl(Quem ? F.fiado : F.fiadoSemQuem, oF));
        return Object.freeze({ ...nf, veto: Object.freeze([R.veto.fiado, R.veto.nada]) });
      }
      if (c.porta === "rola" && R.dadoDeHoje.includes(s)) return null;
      const o2 = { Nome: Quem || R.alguem, gesto: oGesto(l) };
      if (c.porta === "rola") return negada("ouvido", "dado", "", tpl(F.dadoPendente, o2));
      const precoD = l.coisaTipo === "dele" && Number(l.preco) > 0 && str(l.coisa) ? tpl(F.precoDaCoisa, { Coisa: maiuscula(str(l.coisa)), Preco: Math.floor(Number(l.preco)) }) : "";
      return negada("ouvido", "dado", tpl(Quem ? T.dadoSemDado : T.dadoSemDadoSemQuem, o2), tpl(F.dadoSemDado, o2) + precoD);
    }
    if (v !== "sim" && v !== "sim_com_preco") return null;

    /* a coisa da ficha: da mochila, do equipamento que se carrega, do que se veste, dos usos */
    const inv = arr(ficha.inventario), eqp = arr(ficha.equipamento);
    const vestidos = Object.values(obj(ficha.equipados) || {}).map(curto).filter(Boolean);
    const achar = (coisa) => {
      const i = inv.findIndex((r) => mesmaCoisa(curto(r), coisa));
      if (i >= 0) return { onde: "inventario", i, raw: inv[i], nome: curto(inv[i]) };
      const j = eqp.findIndex((r) => mesmaCoisa(curto(r), coisa));
      if (j >= 0) return { onde: "equipamento", i: j, raw: eqp[j], nome: curto(eqp[j]) };
      if (vestidos.some((n) => mesmaCoisa(n, coisa))) return { onde: "equipados", nome: vestidos.find((n) => mesmaCoisa(n, coisa)) };
      const uso = Object.entries(R.usos).find(([, n]) => mesmaCoisa(n, coisa));
      if (uso && (Number((obj(ficha.suprimentos) || {})[uso[0]]) || 0) > 0) return { onde: "suprimentos", id: uso[0], nome: uso[1] };
      return null;
    };
    const tirar = (f0, k) => {
      if (k.onde === "inventario") return { ...f0, inventario: arr(f0.inventario).filter((_, i) => i !== k.i) };
      if (k.onde === "equipamento") return { ...f0, equipamento: arr(f0.equipamento).filter((_, i) => i !== k.i) };
      if (k.onde === "suprimentos") { const sp = obj(f0.suprimentos) || {}; return { ...f0, suprimentos: { ...sp, [k.id]: Math.max(0, (Number(sp[k.id]) || 0) - 1) } }; }
      return f0;
    };
    const aoCompanheiro = (f0, item) => ({ ...f0, grupo: arr(f0.grupo).map((g) => (obj(g) && sem(nomeDe(g)) === sem(comp) ? { ...g, inventario: [...arr(g.inventario), item] } : g)) });

    /* 23/11 (a décima sexta sessão, frase 58): o pedido ao companheiro — o que ele leva passa à
       mochila do herói; o que ele não leva, não (nunca item inventado) */
    if (s === "pedir" && comp) {
      const NomeC = primeiro(comp);
      if (l.coisaTipo === "moeda") return negada("ouvido", "grupo", tpl(T.darMoedaAoGrupo, { Nome: NomeC }), tpl(F.darMoedaAoGrupo, { Nome: NomeC }));
      const g = arr(ficha.grupo).find((x) => obj(x) && sem(nomeDe(x)) === sem(comp));
      const inv = arr(g && g.inventario);
      const i = inv.findIndex((x) => mesmaCoisa(curto(x), l.coisa) || sem(curto(x)).split(" ")[0] === sem(l.coisa).split(" ")[0]);
      if (!g || i < 0) return negada("ouvido", "naoLeva", tpl(R.companheiroNaoLeva.tela, { Nome: NomeC, coisa: str(l.coisa) || "isso" }), tpl(R.companheiroNaoLeva.fato, { Nome: NomeC, coisa: str(l.coisa) || "isso" }));
      const item = inv[i];
      const nova = { ...ficha, inventario: [...arr(ficha.inventario), item], grupo: arr(ficha.grupo).map((x) => (x === g ? { ...g, inventario: inv.filter((_, j) => j !== i) } : x)) };
      return aplicada("ouvido", nova, [{ coisa: curto(item), quantos: 1, de: comp, para: "heroi" }], tpl(R.pedirAoCompanheiro.tela, { Nome: NomeC, Coisa: maiuscula(curto(item)) }), tpl(R.pedirAoCompanheiro.fato, { Nome: NomeC, Coisa: curto(item) }));
    }

    /* entregar: dar, emprestar, devolver (o que sai da ficha; ao companheiro, entra na bolsa dele) */
    if (s === "dar" || s === "emprestar" || s === "devolver") {
      if (l.coisaTipo === "moeda") {
        /* a moeda emprestada ou devolvida sai da bolsa como a dada (o «até devolver» é da prosa, não da ficha) */
        if (comp) return negada("ouvido", "grupo", tpl(T.darMoedaAoGrupo, { Nome: primeiro(comp) }), tpl(F.darMoedaAoGrupo, { Nome: primeiro(comp) }));
        /* 23/11 (as frases novas da bancada): «umas moedas», «uns trocados» — sem número, o Mestre pergunta quanto (nunca 1 calado) */
        if (!(Number(l.quantia) > 0)) return negada("ouvido", "quanto", tpl(T.darQuanto, { verbo: R.verboDoQuanto[s] || R.verboDoQuanto.dar }), tpl(F.darQuanto, { gesto: oGesto(l) }));
        const Q = Number(l.quantia);
        if (Q > moedas) return null;
        const B = moedas - Q;
        const nova = { ...ficha, moedas: B };
        return quemDoOutro
          ? aplicada("ouvido", nova, [{ coisa: "moedas", quantos: Q, de: "heroi", para: quemDoOutro }], tpl(T.darMoeda, { Q, Quem: quemDoOutro, B }), tpl(F.darMoeda, { Q, Quem: quemDoOutro, B }))
          : aplicada("ouvido", nova, [{ coisa: "moedas", quantos: Q, de: "heroi", para: "" }], tpl(T.darMoedaSemQuem, { Q, B }), tpl(F.darMoedaSemQuem, { Q, B }));
      }
      const k = achar(l.coisa);
      if (!k) return null;
      if (k.onde === "equipados") return negada("ouvido", "emUso", tpl(T.darEmUso, { Coisa: maiuscula(k.nome) }), tpl(F.darEmUso, { Coisa: k.nome }));
      let nova = tirar(ficha, k);
      const item = k.onde === "suprimentos" ? k.nome : k.raw;
      if (comp) nova = aoCompanheiro(nova, item);
      const mudou = [{ coisa: k.nome, quantos: 1, de: "heroi", para: Quem }];
      if (!Quem) return aplicada("ouvido", nova, mudou, tpl(T.darSemQuem, { coisa: k.nome }), tpl(F.darSemQuem, { coisa: k.nome }));
      const chave = s === "dar" ? "dar" : s;
      return aplicada("ouvido", nova, mudou, tpl(T[chave], { Coisa: maiuscula(k.nome), Quem }), tpl(F[chave], { Coisa: k.nome, Quem }));
    }

    if (s === "pagar") {
      const preco = l.coisaTipo === "dele" && Number(l.preco) > 0 ? Number(l.preco) : 0;
      const Q = Number(l.quantia) > 0 ? Number(l.quantia) : preco;
      if (!Q) return negada("ouvido", "quanto", T.pagarQuanto, F.pagarQuanto);
      if (Q > moedas) return null;
      const B = moedas - Q;
      const nova = { ...ficha, moedas: B };
      const mudou = [{ coisa: "moedas", quantos: Q, de: "heroi", para: Quem }];
      return Quem
        ? aplicada("ouvido", nova, mudou, tpl(T.pagar, { Q, Quem, B }), tpl(F.pagar, { Q, Quem, B }))
        : aplicada("ouvido", nova, mudou, tpl(T.pagarSemQuem, { Q, B }), tpl(F.pagarSemQuem, { Q, B }));
    }

    /* o que vem de uma banca: o item inteiro do estoque (sem o preço), ou o uso do balcão */
    const doEstoque = (coisa, dono) => {
      for (const b of arr(c.bancas)) {
        if (!obj(b) || (dono && sem(semAposto(nomeDe(b))) !== sem(semAposto(dono)))) continue;
        const it = arr(b.estoque).find((e) => mesmaCoisa(curto(e), coisa));
        if (it) return { banca: b, item: it };
      }
      /* quem atende a praça (o mercador sem banca com o nome dele) vende da banca que tem a coisa */
      if (dono && !arr(c.bancas).some((b) => obj(b) && sem(semAposto(nomeDe(b))) === sem(semAposto(dono)))) return doEstoque(coisa, null);
      return null;
    };
    const entrar = (f0, achado, nomeItem, vezes) => {
      /* o balcão de mantimentos diz o uso pelo id (racoes, agua, tochas, kit) */
      /* o que a casa serve (a sopa, a caneca) se consome à mesa: nada entra na mochila */
      if (achado && obj(achado.item) && achado.item.consumo) return f0;
      const usoId = achado && obj(achado.item) ? str(achado.item.uso) : "";
      if (usoId) { const sp = obj(f0.suprimentos) || {}; return { ...f0, suprimentos: { ...sp, [usoId]: usoId === "kit" ? true : (Number(sp[usoId]) || 0) + vezes } }; }
      const uso = Object.entries(R.usos).find(([, n]) => mesmaCoisa(n, nomeItem));
      if (uso) { const sp = obj(f0.suprimentos) || {}; return { ...f0, suprimentos: { ...sp, [uso[0]]: (Number(sp[uso[0]]) || 0) + vezes } }; }
      const raw = achado && obj(achado.item) ? (() => { const { preco, detalhe, uso: _u, ...limpo } = achado.item; return limpo; })() : maiuscula(nomeItem);
      const corpo = obj(raw) && arr(c.vaiAoCorpo).includes(raw.tipo);
      const varios = Array.from({ length: vezes }, () => raw);
      return corpo ? { ...f0, equipamento: [...arr(f0.equipamento), ...varios] } : { ...f0, inventario: [...arr(f0.inventario), ...varios] };
    };

    if (s === "comprar") {
      if (l.coisaTipo !== "dele" || !l.dono) return null;
      const achado = doEstoque(l.coisa, l.dono);
      if (achado && obj(achado.item) && achado.item.tipo === "mapa") return null;
      const preco = achado ? Number(achado.item.preco) || 0 : Number(l.preco) || 0;
      const vezes = l.quantiaDe === "coisa" && Number(l.quantia) > 1 ? Number(l.quantia) : 1;
      const oferta = l.quantiaDe !== "coisa" && Number(l.quantia) > 0 ? Number(l.quantia) : 0;
      /* 23/11 (N05, B13): as outras coisas ditas com o mesmo verbo entram na mesma compra, cada uma pelo preço dela */
      const outras = oferta ? [] : arr(l.outrasCoisas).filter((o) => obj(o) && str(o.nome));
      const dasOutras = [];
      for (const o of outras) {
        const ach = doEstoque(o.nome, o.dono);
        const p2 = ach ? Number(ach.item.preco) || 0 : Number(o.preco) || 0;
        if (!p2 || (ach && obj(ach.item) && ach.item.tipo === "mapa")) return null;
        dasOutras.push({ achado: ach, nome: ach ? curto(ach.item) : str(o.nome), dono: ach ? nomeDe(ach.banca) : str(o.dono), vezes: Math.max(1, Number(o.quantos) || 1), preco: p2 });
      }
      const Q = (oferta || preco * vezes) + dasOutras.reduce((n, o) => n + o.preco * o.vezes, 0);
      if (!Q || Q > moedas) return null;
      const B = moedas - Q;
      let nova = entrar({ ...ficha, moedas: B }, achado, l.coisa, vezes);
      for (const o of dasOutras) nova = entrar(nova, o.achado, o.nome, o.vezes);
      const rotulo = (n, v) => (v > 1 ? v + " × " : "") + n;
      const Coisa = [rotulo(achado ? curto(achado.item) : l.coisa, vezes), ...dasOutras.map((o) => rotulo(o.nome, o.vezes))].join(R.juntaCoisas);
      const comprados = dasOutras.filter((o) => o.achado && o.achado.banca.id).map((o) => Object.freeze({ banca: o.achado.banca.id, nome: nomeDe(o.achado.item), vezes: o.vezes }));
      return aplicada("ouvido", nova, [{ coisa: l.coisa, quantos: vezes, de: l.dono, para: "heroi" }, ...dasOutras.map((o) => ({ coisa: o.nome, quantos: o.vezes, de: o.dono, para: "heroi" })), { coisa: "moedas", quantos: Q, de: "heroi", para: l.dono }],
        tpl(T.comprar, { Coisa: maiuscula(Coisa), Quem: semAposto(l.dono), Q, B }), tpl(F.comprar, { Coisa, Quem: semAposto(l.dono), Q, B }),
        { ...(achado && achado.banca.id ? { comprado: Object.freeze({ banca: achado.banca.id, nome: nomeDe(achado.item), vezes }) } : {}), ...(comprados.length ? { comprados: Object.freeze(comprados) } : {}) });
    }

    if (s === "vender") {
      const k = achar(l.coisa);
      /* 23/11 (a décima sexta sessão, frase 51): o que é de uso (tochas, rações) vende-se pela
         revenda da tabela (`ofertaDoUso`, o mesmo preço do cartão «Vender»), na quantia dita */
      if (k && k.onde === "suprimentos") {
        const vezes = l.quantiaDe === "coisa" && Number(l.quantia) > 1 ? Number(l.quantia) : 1;
        const tem = Number((obj(ficha.suprimentos) || {})[k.id]) || 0;
        if (vezes > tem) return null;
        let ou = null;
        try { ou = typeof c.ofertaDoUso === "function" ? c.ofertaDoUso(k.id, vezes) : null; } catch { ou = null; }
        const compradorU = (obj(ou) && obj(ou.quem) && nomeDe(ou.quem)) || "";
        const QU = obj(ou) ? Math.max(0, Math.floor(Number(ou.valor) || 0)) : 0;
        if (!compradorU || !QU) return negada("ouvido", "semComprador", tpl(T.venderSemQuem, { coisa: k.nome }), tpl(F.venderSemQuem, { coisa: k.nome }));
        const ParaU = quemDoOutro && !arr(c.bancas).some((b) => sem(nomeDe(b)) === sem(quemDoOutro)) ? semAposto(quemDoOutro) : compradorU;
        const sp = obj(ficha.suprimentos) || {};
        const BU = moedas + QU;
        const novaU = { ...ficha, moedas: BU, suprimentos: { ...sp, [k.id]: tem - vezes } };
        const CoisaU = (vezes > 1 ? `${vezes} × ` : "") + k.nome;
        return aplicada("ouvido", novaU, [{ coisa: k.nome, quantos: vezes, de: "heroi", para: ParaU }, { coisa: "moedas", quantos: QU, de: ParaU, para: "heroi" }],
          tpl(T.vender, { Q: QU, Quem: ParaU, Coisa: CoisaU, B: BU }), tpl(F.vender, { Q: QU, Quem: ParaU, Coisa: CoisaU, B: BU }), { vendido: Object.freeze({ banca: (ou.quem && ou.quem.id) || "", valor: QU, uso: k.id, vezes }) });
      }
      if (!k) return null;
      if (k.onde === "equipados") return negada("ouvido", "emUso", tpl(T.darEmUso, { Coisa: maiuscula(k.nome) }), tpl(F.darEmUso, { Coisa: k.nome }));
      const ofertaPor = (raw) => { let x = null; try { x = typeof c.ofertaDe === "function" ? c.ofertaDe(raw) : null; } catch { x = null; } return x; };
      const of = ofertaPor(k.raw);
      const comprador = (obj(of) && obj(of.quem) && nomeDe(of.quem)) || "";
      const Q1 = obj(of) ? Math.max(0, Math.floor(Number(of.valor) || 0)) : 0;
      if (!comprador || !Q1) return negada("ouvido", "semComprador", tpl(T.venderSemQuem, { coisa: k.nome }), tpl(F.venderSemQuem, { coisa: k.nome }));
      /* 23/11 (Q11): as outras coisas da mochila ditas com o mesmo verbo vão na mesma venda, cada uma pela oferta dela */
      let nova = tirar(ficha, k);
      const vendidas = [{ nome: k.nome, valor: Q1 }];
      const mesma = (r, nome) => mesmaCoisa(curto(r), nome) || sem(curto(r)).split(" ")[0] === sem(nome).split(" ")[0];
      for (const o of arr(l.outrasCoisas).filter((x) => obj(x) && str(x.nome))) {
        const inv2 = arr(nova.inventario), eq2 = arr(nova.equipamento);
        const i2 = inv2.findIndex((r) => mesma(r, o.nome));
        const j2 = i2 < 0 ? eq2.findIndex((r) => mesma(r, o.nome)) : -1;
        const k2 = i2 >= 0 ? { onde: "inventario", i: i2, raw: inv2[i2], nome: curto(inv2[i2]) } : j2 >= 0 ? { onde: "equipamento", i: j2, raw: eq2[j2], nome: curto(eq2[j2]) } : null;
        if (!k2) return null;
        const of2 = ofertaPor(k2.raw);
        const Q2 = obj(of2) ? Math.max(0, Math.floor(Number(of2.valor) || 0)) : 0;
        if (!Q2) return negada("ouvido", "semComprador", tpl(T.venderSemQuem, { coisa: k2.nome }), tpl(F.venderSemQuem, { coisa: k2.nome }));
        nova = tirar(nova, k2);
        vendidas.push({ nome: k2.nome, valor: Q2 });
      }
      const Q = vendidas.reduce((n, v) => n + v.valor, 0);
      /* quem a frase nomeia compra, se é gente; a banca que o pronome retomou cede ao comprador do mercado */
      const Para = quemDoOutro && !arr(c.bancas).some((b) => sem(nomeDe(b)) === sem(quemDoOutro)) ? semAposto(quemDoOutro) : comprador;
      const B = moedas + Q;
      nova = { ...nova, moedas: B };
      const CoisaV = vendidas.map((v) => v.nome).join(R.juntaCoisas);
      return aplicada("ouvido", nova, [...vendidas.map((v) => ({ coisa: v.nome, quantos: 1, de: "heroi", para: Para })), { coisa: "moedas", quantos: Q, de: Para, para: "heroi" }],
        tpl(T.vender, { Q, Quem: Para, Coisa: CoisaV, B }), tpl(F.vender, { Q, Quem: Para, Coisa: CoisaV, B }), { vendido: Object.freeze({ banca: (of.quem && of.quem.id) || "", valor: Q }) });
    }

    if (s === "escambo") {
      const alvo = obj(l.propostaDeEmTroca);
      const k = achar(l.coisa);
      /* 23/11 (a décima sexta sessão, frase 59): a tocha (de uso) também se troca, e a banca que
         vende a coisa pedida é o outro lado quando a frase não nomeia ninguém */
      const outroLado = quemDoOutro || str(alvo && alvo.dono);
      if (!k || !alvo || !outroLado || k.onde === "equipados") return null;
      const achado = doEstoque(alvo.nome, outroLado);
      if (!achado) return null;
      const nova = entrar(tirar(ficha, k), achado, alvo.nome, 1);
      const Outra = curto(achado.item);
      const QuemE = semAposto(outroLado);
      return aplicada("ouvido", nova, [{ coisa: k.nome, quantos: 1, de: "heroi", para: QuemE }, { coisa: Outra, quantos: 1, de: QuemE, para: "heroi" }],
        tpl(T.escambo, { Coisa: k.nome, Outra, Quem: QuemE }), tpl(F.escambo, { Coisa: k.nome, Outra, Quem: QuemE }),
        achado.banca.id ? { comprado: Object.freeze({ banca: achado.banca.id, nome: nomeDe(achado.item), vezes: 1 }) } : null);
    }

    /* pegar do morto: o sistema não sabe o que ele levava — nada entra */
    if (s === "pegar" && l.quemEstado === "morto") {
      const Nome = str(l.quemDito || arr(l.opcoesDeQuem)[0] || NomeCurto);
      return negada("ouvido", "doMorto", tpl(T.pegarDoMorto, { coisa: str(l.coisa) || "nada", Nome }), tpl(F.pegarDoMorto, { coisa: str(l.coisa) || "nada", Nome }));
    }
    return null;
  } catch { return null; }
}

/* ============================================================
   oRegistroDoOuvido(frase, o) → a linha do console (nunca a tela)
   ============================================================ */
export function oRegistroDoOuvido(frase, o) {
  try {
    const x = obj(o) || {};
    const l = obj(x.leitura) || {}, r = obj(x.resposta) || {};
    return "[o ouvido] " + JSON.stringify({
      frase: str(frase), familia: l.familia || null, subtipo: l.subtipo || null, quem: l.quem || l.companheiro || null, quemEstado: l.quemEstado || null,
      coisa: l.coisa || null, coisaTipo: l.coisaTipo || null, quantia: l.quantia == null ? null : l.quantia, confianca: l.confianca == null ? null : l.confianca,
      veredito: r.veredito || null, motivo: r.motivo || null, caminho: x.caminho || null, intencao: (obj(x.intencao) && x.intencao.tipo) || null,
    });
  } catch { return "[o ouvido] (sem registro)"; }
}
