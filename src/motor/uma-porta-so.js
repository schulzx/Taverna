/* ============================================================
   UMA PORTA SÓ (23/11/2026) — a frase digitada tem um leitor e uma resposta.

   A décima sexta sessão jogada mediu a fiação do ouvido: 12 de 40 trocas em
   que a linha na tela, a ficha e a prosa concordaram (30%). O leitor não era
   o problema — a ligação era. Duas portas respondiam: a antiga (a mão da
   frase, os cartões de pagar e vender, a bolsa da frase) rodava ANTES do
   ouvido, e às vezes sozinha («O ela não está aqui para comprar»); noutras
   as duas falavam e se contradiziam («Você recolhe: Poção» e logo «Não há
   poção aqui que se leve»; o cartão «Pagar ◉2» junto da pergunta «A quem?»,
   e o cartão cobrou). E o que o ouvido decidia nem sempre ia à ficha («passo
   dez moedas pra Thaddeus»: lido certo, nada debitado).

   Esta função decide, e o App só executa (a lei: conta se prova, tela se
   olha). Recebe a frase, o retrato do estado e a pergunta pendente, e
   devolve UM resultado:

     caminho   — null (não é troca: as portas de hoje seguem) ·
                 "falar" (não é troca, mas o sistema sabe um fato: o preço) ·
                 "pergunta" (o turno para; a resposta completa a leitura) ·
                 "nao" | "aplicado" | "desiste" (o veredito já decidido) ·
                 "recolher" (o que está solto no chão, pelo caminho do botão) ·
                 "dado" (o teste decide: o caminho do dado de hoje, ou adiado) ·
                 "cartao" (o preço é do sistema: o cartão de sempre mostra o
                 preço e a bolsa, e a troca só acontece no clique);
     troca     — a frase é de troca: nenhuma porta antiga abre;
     veredito  — na forma de oVereditoDaTroca (tipo, estado, ficha, mudou,
                 linha, fato, veto): o que vai à ficha, à tela e à pauta;
     intencao  — a do caminho do dado de hoje (furto, pedido, tomar, suborno);
     adiado    — o dado sem caminho de hoje (aTrocaDoOuvido com a porta);
     recolher  — os ids do chão;
     pergunta  — { texto, linha, opcoes: [{ rotulo, valor }], pendente };
     fato      — o fato do turno quando não é troca (o preço que o sistema sabe);
     cartao    — { tipo, total, chave, leitura }: a leitura é a que a proposta da
                 frase já sabe compor (compras, pagar, venda, escambo); a chave
                 volta em ctx.confirmado no clique, e só então a troca aplica;
     frase     — a frase que parte como turno (a da escolha, se houve);
     transacoes — (etapa 6 da identidade e posse, 23/11) o que muda de mão, em
                 transações com ids ({ de, para, oQue, contra, consentimento,
                 prazo?, origem, chave }, a-troca-por-transacao.js): no
                 «aplicado» e no «cartao», a troca inteira; no «dado», o que o
                 dado decide. O App aplica cada uma por aplicarTransacao, uma
                 vez; a porta já as provou contra a posse (ctx.aPosse) e, se a
                 estrutura recusa, o caminho é «nao» com o motivo.

   Módulo puro, determinístico, sem React. Tudo o que é palavra mora em
   UMA_PORTA_SO; o resto é da ponte (a-cena-do-ouvido.js), do ouvido e da
   regra do improviso.
   ============================================================ */
import { aCenaDoOuvido, oOuvidoNaTroca, oVereditoDoOuvido, aTrocaDoOuvido, A_CENA_DO_OUVIDO } from "./a-cena-do-ouvido.js";
import { ligarACena, asAcoesDaFrase, ehDeMente } from "../o-ouvido.js";
import { asDividasDaCena, asTransacoesDoVeredito, aCobrancaDaLeitura, aTransacaoDoPedido, aplicarAsTransacoes, nomesDasTransacoes, oVereditoDaRecusa, oVereditoDoQueVeio } from "../a-troca-por-transacao.js";
import { oQualComRotulos, aEscolhaDoQual } from "../quem-esta-aqui.js";
import { aLeitoraDecide, oDesempate, aRelidaSoPerde } from "../a-leitora.js";
import { O_VEREDITO_DA_TROCA, deQuem } from "../o-veredito-da-troca.js";
import { oPousoDaFrase } from "../descanso.js";
import { O_ACOMPANHANTE } from "../o-acompanhante.js";
import { aEntregaPedeCartao } from "./o-que-sai-da-mao.js";
import { asBolsasProprias } from "../quem-tem-o-que.js";

export const UMA_PORTA_SO = Object.freeze({
  /* o resultado lido na proposta da frase vale para o turno da mesma frase por este tempo (ms) */
  guardadaMs: 15000,
  tela: Object.freeze({
    pergunta: "🤝 {texto} {lista}",
    opcao: "{n}. {rotulo}",
    separador: " · ",
    desiste: "🤝 Fica assim: nada muda de mão.",
    semTroco: "◉ Não há troco: nada foi pago aqui.",
    naoHa: "✋ Não há {coisa} aqui que se leve.",
    /* a bancada da troca (B64): o que está à venda numa banca não se leva da banca sem pagar.
       29/11 (Lote C2a da 18.ª): era «🛒 {Coisa} é de {Nome}: só sai da banca pago.» — uma segunda cara para a
       mesma ação (e «de O Sino Rachado», rótulo cru). A linha é agora a do veredito da troca, com o preço */
    daBanca: O_VEREDITO_DA_TROCA.tela.pegarAVenda,
    daBancaSemPreco: O_VEREDITO_DA_TROCA.tela.pegarDono,
    ausente: "🤝 {Nome} não está aqui.",
    semCaminho: "🤝 Nada muda de mão.",
    /* 23/11 (as frases novas da bancada, N43): a moeda oferecida a quem é do grupo — a bolsa do grupo é uma só */
    subornoAoGrupo: "🤝 {Nome} é do seu grupo: a moeda fica na bolsa comum, e a conversa segue sem ela.",
    /* 23/11 (N08): a segunda ação da frase que não pode seguir agora — dita numa linha, nunca descartada calada */
    depois: "🤝 Uma coisa de cada vez: «{frase}» fica para depois.",
    /* 22/12 (sala a dois, pacote D, item 7): pedir ou tomar do herói de outro humano — quem responde é ele */
    humano: "🤝 Quem decide isso é {Nome}: nada mudou de mão por ora.",
  }),
  fato: Object.freeze({
    desiste: "Não respondi ao que o Mestre perguntou: a troca não aconteceu, e nada mudou de mão.",
    semTroco: "Quis ficar com um troco, e não houve pagamento aqui que deixasse troco: nada mudou de mão.",
    naoHa: "Quis pegar «{coisa}», e não há tal coisa aqui que se leve: nada entrou na minha mochila.",
    daBanca: "Quis levar {Coisa} da banca de {Nome} sem pagar: não levei, e nada mudou de mão.",
    ausente: "{Nome} não está aqui: não houve com quem trocar, e nada mudou de mão.",
    semCaminho: "Quis {gesto}: nada mudou de mão.",
    subornoAoGrupo: "Ofereci moedas a {Nome}, que é do meu grupo: o dinheiro do grupo é um só, e nada mudou de mão.",
    depois: "Disse também «{frase}»: isso fica para depois, e nesta resposta não aconteceu.",
    humano: "Quis {gesto} de {Nome}, que decide por si: nada mudou de mão neste turno.",
    preco: "O preço é do sistema: {Coisa} custa ◉ {Preco} ({Quem}). É este o preço; não diga outro.",
  }),
  /* o rótulo de cada ação oferecida quando o verbo não se reconheceu */
  acao: Object.freeze({
    comprar: "Comprar", vender: "Vender", pagar: "Pagar", dar: "Dar", pedir: "Pedir", pegar: "Pegar", furtar: "Furtar",
    emprestar: "Emprestar", devolver: "Devolver", subornar: "Subornar", escambo: "Trocar", cobrar: "Cobrar",
  }),
  /* o que o caminho do dado de hoje rola por si (oVereditoDaTroca espera a rolagem) */
  dadoDeHoje: Object.freeze(["furto", "deGraca", "tomar", "suborno", "pegar"]),
  /* a quem se entrega (o nome próprio depois da preposição) — para quem o sistema não conhece */
  /* a bancada da troca (B80): o «\b» antes de «à» nunca casava (o «à» não é letra para o \b do JS) — e
     «devolvo o símbolo à Mercy», com a Mercy longe, perguntava «a quem?» em vez de dizer que ela não está */
  aQuem: /(?<![\p{L}\p{N}])(?:a|ao|à|pra|pro|para)\s+((?:[A-ZÀ-Ý][\p{Ll}\p{Lu}'-]+)(?:\s+(?:(?:de|da|do|dos|das)\s+)?[A-ZÀ-Ý][\p{Ll}\p{Lu}'-]+)*)/gu,
  /* quem precisa de alguém do outro lado, para a negativa do nome desconhecido */
  precisaDeQuem: Object.freeze(["dar", "pagar", "emprestar", "devolver", "vender", "subornar", "escambo", "cobrar", "pedir"]),
  /* 23/11 (N17): o pronome que retoma a COISA da frase anterior («Cornelius, que corda é essa?» → «levo ela»):
     o verbo de levar/comprar seguido do pronome (sem acento, a frase inteira em minúsculas) */
  retomaACoisa: /^(?:eu\s+)?(?:(?:vou|quero)\s+)?(lev\w*|compr\w*|quero|fico com|peg\w*|vend\w*)\s+(ela|ele|essa|esse|esta|este|isso|isto|aquela|aquele|aquilo)\b/,
  /* 23/11 (N08): o que a primeira ação pode ser para a segunda seguir na mesma resposta, e o que a segunda pode ser */
  seguinteAgora: Object.freeze({ primeira: Object.freeze(["aplicado", "nao", "desiste", "recolher", "dado"]), segunda: Object.freeze(["aplicado", "nao", "cartao"]) }),
  /* a segunda que é só o pagamento da primeira («compro uma ração e pago sete moedas»): a mesma ação */
  mesmaAcao: Object.freeze({ primeira: Object.freeze(["comprar", "pedir"]), segunda: "pagar" }),
  /* 03/12 (Pacote L, a 23.ª S13): A TROCA E A PARTIDA NA MESMA FRASE. «compro um pão e partimos para Casa
     clara»: a primeira é troca com cartão, a segunda não é troca — e a porta devolvia a frase inteira como
     troca, com a partida calada. A segunda ação de uma destas famílias (as que têm porta própria e não são
     troca: ir, esperar) fica para depois, dita na tela e no fato, quando a primeira espera o clique. */
  outraPorta: Object.freeze({ familias: Object.freeze(["mover", "esperar"]), primeira: Object.freeze(["cartao", "pergunta"]) }),
  /* quantas ações encadeadas a porta lê numa frase */
  maxAcoes: 3,
  /* 08/12 (Pacote AH): o pedido de pouso que ninguém aqui vende é descanso — a família que a leitura passa a ter */
  pouso: Object.freeze({ familia: "esperar" }),
  /* 08/12 (Pacote AH): o pedido de companhia («Greta, me acompanhe até o Posto Perdido») não é troca — a leitura o dava
     como «pedir posto» e a tela dizia «Greta não leva posto»; é o chamado de sempre (o-acompanhante.js, levarPessoa.chamado),
     e a porta do lugar o leva ao cartão de ir com quem vem */
  chamado: Object.freeze({ familia: "agir" }),
  /* 03/12 (Pacote I): o gesto de tomar que, sem coisa, sem moeda e sem pessoa, não é troca (aPortaDeUmaAcao) */
  semNadaNaoETroca: Object.freeze(["pegar", "furtar"]),
  /* 03/12 (Pacote F do lote da 21.ª, A-T3): O PREÇO É FATO SEMPRE QUE A FRASE NOMEIA O QUE ESTÁ À VENDA
     AQUI. Só a pergunta direta («Skarn, quanto custa a pena?») levava o preço ao Narrador; a oferta
     embutida («pergunto quanto ele quer pelo tônico. Ofereço quatro moedas») saiu como «agir», sem
     coisa, e a prosa disse «dez» para o que o mercado vende a 70. A coisa marcada como DELE pelo
     ouvido (ligarACena: a gente que vende, as bancas, a casa) basta, seja qual for a família da
     frase. Não dispara: a coisa que é minha (há leitura «minha», ou o possessivo antes dela), e a
     frase que lembra ou conta o que já passou (`moldura`, `passado`: o tempo da frase, não o verbo do
     agora). `naoBaixa` vai à mesma linha quando a frase regateia ou oferece uma quantia que não é o
     preço: o regateio só mexe no preço pelo dado (a-ficha-da-cena.js#oRegateioNaBanca). */
  precoNaFrase: Object.freeze({
    possessivo: Object.freeze(["meu", "minha", "meus", "minhas", "nosso", "nossa"]),
    moldura: Object.freeze(["lembro", "lembrei", "lembrar", "recordo", "recordar", "imagino", "sonhei", "sonho", "ontem"]),
    passado: Object.freeze(["comprei", "compramos", "comprado", "comprada", "comprou", "paguei", "pagamos", "pagou", "vendi", "vendeu", "ganhei", "trouxe"]),
    naoBaixa: " A conversa não baixa o preço.",
    /* 08/12 (Pacote AH do lote da 21.ª, a 28.ª T9): O PREÇO É DO TURNO QUE FALA DA COISA. No turno do botão
       «Enfrentar Kolvar» («Vou enfrentar Kolvar, que guarda a passagem DESTE andar») o FATO DESTE TURNO foi «Dente
       grande demais para ser de bicho comum custa ◉ 38»: o ouvido aceita uma letra trocada numa palavra de cinco
       («deste» ~ «dente»), e a cabeça do nome casou. A tolerância é de quem pede a coisa (a troca); para o fato do
       preço, a coisa tem de estar DITA — uma palavra do nome inteira (ou o plural dela) —, e o turno de luta não
       negocia nada (semPreco: as famílias do ouvido em que o preço não é fato). */
    semPreco: Object.freeze(["lutar"]),
  }),
  /* 03/12 (Pacote I do lote da 21.ª, a 22.ª sessão, T13): O REGATEIO POR FRASE CHEGA AO REGATEIO DO JOGO.
     «Só pago cinco moedas pelo elixir», «faço o machado por dez», «leva pela metade?» iam ao dado da
     conversa (quando o Mestre o pedia) ou a lugar nenhum, e o botão «Pechinchar» da banca — o d20 de
     Persuasão contra a dificuldade dela, um por banca por dia, que encarece quando ofende — ficava ao lado
     sem ser tocado. A oferta abaixo do preço, sobre o que está à venda aqui, abre o cartão da MESMA jogada
     (o veredito antes do clique: o dado, a chance e o preço de falhar); onde não há pechincha possível (a
     banca já ouviu a proposta hoje), a linha diz isso e o preço fica. `regateio`: as palavras que regateiam
     sem número (sem acento, a frase em minúsculas); `metade`: a oferta que é a metade do preço; `caminhos`:
     os caminhos da porta que a oferta substitui (nunca o furto, o tomar, o cartão de compra, o aplicado). */
  pechincha: Object.freeze({
    regateio: /\b(desconto|pechinch\w*|regate\w*|mais barat\w*|(?:abaix|baix)\w* (?:o|esse|este|um pouco o) preco|por menos|faz(?:er)? por menos)\b/,
    metade: /\b(pela|a|por) metade\b|\bmetade do preco\b/,
    caminhos: Object.freeze(["dado", "nao", "falar", null]),
    tipo: "pechincha",
  }),
});

const str = (x) => (x == null ? "" : String(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const sem = (s) => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const tpl = (t, o) => str(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : String(o[k])));
const nomeDe = (r) => (typeof r === "string" ? r : (r && r.nome) || "");
const semAposto = (n) => str(n).split(",")[0].trim();
const maiuscula = (s) => (str(s) ? str(s).charAt(0).toUpperCase() + str(s).slice(1) : "");
const primeiroNome = (n) => sem(semAposto(n)).split(/\s+/)[0] || "";

const negada = (motivo, linha, fato) => Object.freeze({
  tipo: "ouvido", estado: "negada", ficha: null, mudou: Object.freeze([]), motivo, linha, fato, veto: Object.freeze([A_CENA_DO_OUVIDO.veto.nada]),
});
const oGesto = (l) => {
  const s = (l && l.subtipo) || "";
  const inf = A_CENA_DO_OUVIDO.infinitivo[s] || "trocar";
  const coisa = l && l.coisaTipo === "moeda" ? (l.quantia ? `◉ ${l.quantia}` : "moedas") : str(l && l.coisa);
  return coisa ? `${inf} ${coisa}` : inf;
};

/* ============================================================
   oFocoDaConversa(anteriores, cena) → nome | null
   A quem a frase anterior foi dita (a gente que ela nomeia, ou a banca de
   quem ela comprou) e, sem ela, quem a última fala do Mestre pôs por último.
   É o «ele/ela» de uma mesa: nunca um terceiro ao acaso.
   anteriores: { jogador: "a frase anterior", mestre: "a última fala do Mestre" }
   ============================================================ */
export function oFocoDaConversa(anteriores, cena) {
  try {
    const a = obj(anteriores) || {};
    const c = obj(cena) || {};
    const gente = [...arr(c.pessoas).map(nomeDe), ...(obj(c.heroi) && c.heroi.companheiro ? [c.heroi.companheiro] : [])].filter(Boolean);
    const j = str(a.jogador).trim();
    if (j) {
      const L = ligarACena(j, { ...c, foco: undefined });
      const ditos = [...new Set(L.marcas.filter((m) => m.tipo === "PESSOA" && m.estado === "aqui" && m.nome).map((m) => m.nome))];
      if (ditos.length === 1) return ditos[0];
      if (ditos.length > 1) return null;
      /* a bancada da troca (Q10): a coisa da banca é da banca, ainda que o mercador da praça a atenda */
      const deles = L.marcas.filter((m) => m.tipo === "COISA").flatMap((m) => m.leituras).filter((x) => x && x.tipo === "dele" && x.dono);
      const dele = deles.find((x) => arr(c.bancas).some((b) => sem(nomeDe(b)) === sem(x.dono))) || deles[0];
      if (dele) return dele.dono;
    }
    const m = str(a.mestre);
    if (m && gente.length) {
      let melhor = null, onde = -1;
      for (const n of gente) {
        const p = primeiroNome(n);
        if (p.length < 3) continue;
        const rx = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
        let k; const t = sem(m);
        while ((k = rx.exec(t))) if (k.index > onde) { onde = k.index; melhor = n; }
      }
      return melhor;
    }
    return null;
  } catch { return null; }
}

/* ============================================================
   oPrecoDaFrase(frase, cena) → { coisa, preco, dono, oferta } | null
   A primeira coisa que a frase nomeia e que alguém AQUI vende (a marca
   COISA do ouvido com leitura «dele» e preço), fora o que é meu e o tempo
   que não é o agora. `cena`: a de aCenaDoOuvido. `oferta`: a frase põe uma
   quantia diferente do preço (o regateio, a oferta embutida).
   ============================================================ */
export function oPrecoDaFrase(frase, cena) {
  try {
    const P = UMA_PORTA_SO.precoNaFrase;
    const f = str(frase).trim();
    if (!f || !obj(cena)) return null;
    const L = ligarACena(f, cena);
    const toks = arr(L.toks).map((t) => str(t && t.s));
    const dita = (w, nome) => { const ns = sem(nome).split(/[^a-z0-9]+/).filter(Boolean); const x = sem(w); return ns.some((n) => x === n || x === n + "s" || x + "s" === n || x === n + "es" || n === x + "es"); };
    /* 03/12 (Pacote G): e o verbo de mente da classe do ouvido (lembrar, pensar, imaginar, sonhar), em qualquer forma */
    if (toks.some((w) => P.moldura.includes(w) || P.passado.includes(w) || ehDeMente(w))) return null;
    for (const m of arr(L.marcas)) {
      if (!m || m.tipo !== "COISA") continue;
      const ls = arr(m.leituras);
      if (ls.some((x) => x && x.tipo === "minha")) continue;
      if (P.possessivo.includes(toks[m.i - 1]) || (["o", "a", "os", "as"].includes(toks[m.i - 1]) && P.possessivo.includes(toks[m.i - 2]))) continue;
      /* 03/12 (Pacote I, a catraca das bancas): das leituras da marca, a que casa o nome INTEIRO e mais longo — a
         ferraria que vende «Botas de Couro» e «Botas do Viajante» dava o preço das do Viajante a quem perguntava
         pelas de Couro (a primeira leitura da lista era a da cabeça «botas») */
      const peso = (x) => (x && x.inteira ? 100 : 0) + (Number(x && x.n) || 0);
      const d = ls.filter((x) => x && x.tipo === "dele" && Number(x.preco) > 0 && str(x.dono).trim()).sort((a, b) => peso(b) - peso(a))[0];
      if (!d) continue;
      /* 08/12 (Pacote AH): a cabeça casada por uma letra trocada não é a coisa dita (precoNaFrase.semPreco, acima) */
      if (!d.inteira && !dita(toks[m.i], d.nome)) continue;
      const preco = Math.floor(Number(d.preco));
      const oferta = arr(L.marcas).some((x) => x && x.tipo === "N" && Number(x.valor) > 0 && Number(x.valor) !== preco);
      return Object.freeze({ coisa: str(d.nome), preco, dono: semAposto(d.dono), oferta });
    }
    return null;
  } catch { return null; }
}
/* ============================================================
   aOfertaDaFrase(frase, cena) → { coisa, preco, dono, oferta } | null
   03/12 (Pacote I): a frase que regateia o que está à venda aqui — a
   quantia dita abaixo do preço (que não é a quantidade da coisa: «compro
   2 elixires»), a metade, ou a palavra que regateia sem número. `oferta`:
   a quantia oferecida (a metade, se foi a metade), ou null sem número.
   ============================================================ */
export function aOfertaDaFrase(frase, cena) {
  try {
    const pf = oPrecoDaFrase(frase, cena);
    if (!pf) return null;
    const P = UMA_PORTA_SO.pechincha;
    const L = ligarACena(str(frase).trim(), cena);
    const marcas = arr(L.marcas);
    const quantia = marcas.find((m) => m && m.tipo === "N" && Number(m.valor) > 0 && Number(m.valor) < pf.preco && !marcas.some((x) => x && x.tipo === "COISA" && x.i === m.j));
    if (quantia) return Object.freeze({ ...pf, oferta: Math.floor(Number(quantia.valor)) });
    const s = sem(frase);
    if (P.metade.test(s)) return Object.freeze({ ...pf, oferta: Math.max(1, Math.floor(pf.preco / 2)) });
    if (P.regateio.test(s)) return Object.freeze({ ...pf, oferta: null });
    return null;
  } catch { return null; }
}

/* a linha do fato do preço (o canal da porta única: uma linha, a mesma de sempre, com o «não baixa» quando a frase regateia) */
export function oFatoDoPreco(p) {
  if (!obj(p) || !(Number(p.preco) > 0)) return "";
  return tpl(UMA_PORTA_SO.fato.preco, { Coisa: maiuscula(p.coisa), Preco: Number(p.preco), Quem: semAposto(p.dono) || A_CENA_DO_OUVIDO.alguem }) + (p.oferta ? UMA_PORTA_SO.precoNaFrase.naoBaixa : "");
}

/* 03/12 (Pacote G do lote da 21.ª): O PREÇO QUE O DADO DEIXOU. O regateio que vai ao dado chega ao Narrador
   depois da rolagem, e o fato do preço que a porta pôs ANTES do dado (o de tabela, às vezes com «a conversa
   não baixa») contradizia o que o dado decidiu (a-ficha-da-cena.js#oRegateioNaBanca: «Adaga: ◉ 22 → ◉ 19»,
   com o «não diga outro que não ◉ 19» na mesma pauta). Quem decide depois do dado é o regateio: a linha do
   preço da mesma coisa passa ao preço dele, sem o «não baixa». Sem a linha (outra coisa, outro canal), a
   pauta fica como está. `um`: a pauta de um turno ({ fato: [...] , ... }); `reg`: { coisa, antes, preco }. */
export function oPrecoQueODadoDeixou(um, reg) {
  try {
    if (!obj(um) || !obj(reg) || !str(reg.coisa).trim() || !(Number(reg.preco) >= 0) || !(Number(reg.antes) > 0)) return um;
    const fatos = arr(um.fato);
    if (!fatos.length) return um;
    const P = UMA_PORTA_SO;
    const cabeca = sem(tpl(P.fato.preco.split("{Preco}")[0], { Coisa: maiuscula(reg.coisa) }));
    const antes = "◉ " + Math.floor(Number(reg.antes));
    let mudou = false;
    const novos = fatos.map((l) => {
      const s = str(l);
      if (!sem(s).startsWith(cabeca) || !s.includes(antes)) return l;
      mudou = true;
      return s.replace(P.precoNaFrase.naoBaixa, "").replace(antes, "◉ " + Math.floor(Number(reg.preco)));
    });
    return mudou ? Object.freeze({ ...um, fato: Object.freeze(novos) }) : um;
  } catch { return um; }
}

/* a pergunta com as opções fechadas e válidas: { texto, linha, opcoes, pendente } | null (um só: sem pergunta) */
function aPerguntaValida(o, cena, frase, vezes) {
  const R = UMA_PORTA_SO;
  const l = o.leitura, r = o.resposta;
  const motivo = r.motivo;
  const pessoas = arr(cena.pessoas).map(nomeDe);
  const comp = obj(cena.heroi) ? str(cena.heroi.companheiro) : "";
  let campo, valores;
  if (motivo === "falta_quem" || motivo === "dois_com_o_nome") {
    campo = "quem";
    const bruto = motivo === "dois_com_o_nome" ? arr(r.pergunta.opcoes) : [...pessoas, ...(comp ? [comp] : [])];
    /* só quem está (nunca a loja), sem quem a frase já nomeou, e o companheiro não recebe moeda (o dinheiro é do grupo) */
    valores = bruto.filter((n) => n && (motivo === "dois_com_o_nome" || pessoas.includes(n) || n === comp))
      .filter((n) => !(l.coisaTipo === "moeda" && n === comp && ["dar", "pagar", "emprestar", "devolver"].includes(l.subtipo)));
  } else if (motivo === "falta_o_que" && !l.subtipo && l.familia === "trocar") {
    campo = "subtipo";
    valores = arr(r.pergunta.opcoes).filter((x) => R.acao[x]);
  } else {
    campo = "coisa";
    valores = arr(r.pergunta.opcoes).filter(Boolean);
  }
  /* 23/11 (identidade · etapa 2): quem traz o id é uma pessoa — dois homônimos são duas opções, e
     a escolha leva o id junto (completar). Sem ids, as opções de sempre (uma por nome). */
  const idsDoQual = motivo === "dois_com_o_nome" && arr(l.opcoesIdsDeQuem).length === arr(r.pergunta.opcoes).length ? arr(l.opcoesIdsDeQuem) : [];
  const idDoValor = (n, k) => (campo !== "quem" ? "" : motivo === "dois_com_o_nome" ? str(idsDoQual[arr(r.pergunta.opcoes).indexOf(n, k)] || "") : str((arr(cena.pessoas).filter((p) => nomeDe(p) === n)[k] || {}).id || ""));
  const vistos = new Map();
  const itens = [];
  for (const v of valores.map(str)) {
    const k = vistos.get(v) || 0;
    vistos.set(v, k + 1);
    const id = idDoValor(v, k);
    if (itens.some((x) => (id && x.id ? x.id === id : x.v === v))) continue;
    itens.push({ v, id });
  }
  valores = itens.map((x) => x.v);
  if (!valores.length) return { nenhum: true, campo };
  if (valores.length === 1) return { um: valores[0], umId: itens[0].id, campo };
  const rotulo = (v) => (campo === "subtipo" ? R.acao[v] : maiuscula(semAposto(v)));
  const opcoes0 = itens.map((x) => Object.freeze({ rotulo: rotulo(x.v), valor: x.v, ...(x.id ? { id: x.id } : {}) }));
  /* identidade · etapa 3: dois de mesmo nome são ditos pelo que os distingue («1. Tabitha, taverneira · 2. Tabitha, recruta»);
     o ofício da cena chega como papel, que é o que o rótulo lê (quem-esta-aqui.js#oQualComRotulos) */
  const opcoes = motivo === "dois_com_o_nome" ? oQualComRotulos(opcoes0, arr(cena.pessoas).map((p) => (obj(p) ? { ...p, papel: str(p.papel || p.oficio) } : p))) : opcoes0;
  const lista = opcoes.map((x, i) => tpl(R.tela.opcao, { n: i + 1, rotulo: x.rotulo })).join(R.tela.separador);
  return {
    texto: r.pergunta.texto,
    linha: tpl(R.tela.pergunta, { texto: r.pergunta.texto, lista }),
    opcoes: Object.freeze(opcoes),
    pendente: Object.freeze({ texto: r.pergunta.texto, campo, leitura: l, frase, vezes: vezes || 0 }),
  };
}

/* a leitura completada pela escolha (a estrutura, nunca o texto) */
function completar(l0, campo, valor, cena, id) {
  const comp = obj(cena.heroi) ? str(cena.heroi.companheiro) : "";
  /* o id de quem a escolha deu substitui o da leitura (que era de ninguém, ou da pergunta) */
  const { quemId: _q, opcoesIdsDeQuem: _o, ...semId } = obj(l0) || {};
  const l = campo === "quem" ? { ...semId, ...(id ? { quemId: id } : {}) } : l0;
  if (campo === "quem") {
    if (valor === comp) return Object.freeze({ ...l, quem: null, companheiro: comp, quemEstado: "aqui", opcoesDeQuem: Object.freeze([]), quemPronomeSemDono: false, quemDito: true });
    return Object.freeze({ ...l, quem: valor, companheiro: null, quemEstado: "aqui", opcoesDeQuem: Object.freeze([]), quemPronomeSemDono: false, quemDito: true });
  }
  if (campo === "subtipo") return Object.freeze({ ...l, familia: "trocar", subtipo: valor });
  const carrega = arr(obj(cena.heroi) && cena.heroi.carrega);
  const dele = [...arr(cena.pessoas), ...arr(cena.bancas)].flatMap((p) => arr(p.vende).map((v) => ({ ...v, dono: p.nome }))).find((v) => sem(v.item) === sem(valor));
  if (carrega.some((x) => sem(x) === sem(valor))) return Object.freeze({ ...l, coisa: valor, coisaTipo: "minha", dono: null, preco: null });
  if (dele) return Object.freeze({ ...l, coisa: valor, coisaTipo: "dele", dono: dele.dono, preco: dele.preco });
  return Object.freeze({ ...l, coisa: valor, coisaTipo: "livre" });
}

/* a frase que parte como turno depois da escolha (o Narrador lê a intenção inteira) */
function aFraseDaLeitura(l) {
  const C = A_CENA_DO_OUVIDO;
  const s = l.subtipo || "";
  const quem = semAposto(l.quem || l.companheiro || "");
  const coisa = l.coisaTipo === "moeda" ? (l.quantia ? `${l.quantia} moedas` : "moedas") : str(l.coisa);
  const prep = C.vemDeOutro.includes(s) || l.direcao === "recebe" ? "de" : "a";
  return [C.verbo[s] || "faço", coisa, quem ? `${prep} ${quem}` : ""].filter(Boolean).join(" ");
}

/* a resposta à pergunta pendente: o número, o nome inteiro ou o primeiro nome da opção */
/* a opção escolhida inteira (com o id, quando a tem) */
function aOpcaoEscolhida(pendente, opcoes, texto) {
  const ops = arr(opcoes);
  const t = sem(texto).replace(/[.!?]+$/, "").trim();
  if (!ops.length || !t) return null;
  if (/^\d+$/.test(t)) { const k = Number(t) - 1; return ops[k] || null; }
  const exato = ops.filter((o) => sem(o.rotulo) === t || sem(o.valor) === t);
  if (exato.length === 1) return exato[0];
  const peloPrimeiro = ops.filter((o) => sem(o.rotulo).split(" ").includes(t) || (t.length >= 3 && sem(o.rotulo).startsWith(t)));
  return peloPrimeiro.length === 1 ? peloPrimeiro[0] : null;
}

/* o nome próprio a quem a frase entrega e que a cena não tem (o desconhecido, o que só a quest nomeia) */
function oNomeDeFora(frase, cena) {
  const gente = [...arr(cena.pessoas).map(nomeDe), ...(obj(cena.heroi) && cena.heroi.companheiro ? [cena.heroi.companheiro] : [])];
  const fora = [...arr(cena.bancas).map(nomeDe), str(cena.lugar), ...arr(cena.coisas)].map(sem);
  /* 08/12 (Pacote AI do lote da 21.ª, AI4): «Vendo a faca ao Balcão do Degrau» respondia «Balcão do Degrau não está
     aqui». O nome que o sistema conhece como lugar (cena.lugares: os sítios daqui e das cidades conhecidas, as
     cidades) não é pessoa: casa com o nome inteiro ou sem o artigo, nos dois sentidos */
  const semArt = (s) => sem(s).replace(/^(o|a|os|as)\s+/, "");
  const lugares = arr(cena.lugares).map(semArt).filter(Boolean);
  /* o pedaço do nome («ao Balcão») só é lugar se não for o primeiro nome de alguém que o sistema conhece */
  const deAlguem = new Set([...arr(cena.ausentes), ...arr(cena.mortos)].map((n) => primeiroNome(nomeDe(n))).filter(Boolean));
  const ehLugar = (nome) => { const n = semArt(nome); return !!n && lugares.some((l) => l === n || n.startsWith(l + " ") || (l.startsWith(n + " ") && !deAlguem.has(n.split(" ")[0]))); };
  for (const m of str(frase).matchAll(UMA_PORTA_SO.aQuem)) {
    const nome = m[1].trim();
    const p = sem(nome).split(/\s+/)[0];
    if (p.length < 3 || gente.some((g) => primeiroNome(g) === p) || fora.some((x) => x && x.includes(sem(nome))) || ehLugar(nome)) continue;
    return nome;
  }
  return "";
}

/* ============================================================
   aPortaUnica(frase, retrato, ctx) → o resultado (veja o cabeçalho)
   retrato: o de aCenaDoOuvido, mais
     chao       — [{ id, nome }] (os ids vão ao «recolher»);
     anteriores — { jogador, mestre } (o foco do pronome), ou foco já dito;
     casa       — os pratos da casa (osPratosDaCasa).
   ctx: {
     pendente    — a pergunta pendente (a de um resultado «pergunta»), ou null;
     ofertaDe    — (item) → { valor, quem } (quem compra aqui);
     ofertaDoUso — (id, quantos) → { valor, quem } (a revenda do que é de uso);
     vaiAoCorpo  — os tipos de item que entram no equipamento;
     confirmado  — a chave do cartão que o jogador viu e confirmou (o clique)
     emLuta      — (13/12, Pacote AM) há combate: o que sai da mão nunca vira cartão na luta
   }
   ============================================================ */
/* 08/12 (Pacote AI do lote da 21.ª, AI3): O TURNO QUE ACABA EM PERGUNTA NÃO ESCREVE NA FICHA. «Dou uma moeda.», sem
   dizer a quem, perguntava «a quem?» e a moeda saía mesmo assim (achado do Pacote AF na bancada). A ficha só muda
   quando a resposta fecha a troca: o resultado «pergunta» sai daqui sem veredito, sem intenção e sem a segunda ação
   aplicada agora — venha de que caminho vier, hoje ou numa porta nova (testes/teste-a-presenca-na-troca.mjs). */
/* 18/12 (Pacote AU3, a 34.ª, P1-14): A TROCA CALA O ORÁCULO. «Mercy, me empresta o alaúde só um instante?», «Lavinia,
   vende uma ração pra mim?»: a porta leu a troca, e a pergunta (o «?») ia também ao dado do oráculo — «🔮 … Sim» —,
   que respondia por quem está em cena sobre uma coisa que é dela. A frase que a porta leu como troca tem quem
   responda: a ficha de quem tem, pelo caminho da porta (o cartão, a recusa, o dado da troca). O oráculo fica com a
   pergunta sobre o mundo. `lido`: o que a porta devolveu para esta frase (o ouvido do turno: { frase, troca,
   leitura }); `frase`: a frase do turno. */
export function aTrocaCalaOOraculo(lido, frase) {
  try {
    if (!obj(lido) || !str(frase).trim() || str(lido.frase).trim() !== str(frase).trim()) return false;
    return !!lido.troca || !!(obj(lido.leitura) && lido.leitura.familia === "trocar");
  } catch { return false; }
}

export function aPortaUnica(frase, retrato, ctx) {
  const r = aPortaUnicaSemGuarda(frase, retrato, ctx);
  try {
    if (!r || r.caminho !== "pergunta") return r;
    const sg = obj(r.seguinte) ? r.seguinte : null;
    if (!r.veredito && !r.intencao && !(sg && (sg.r || sg.agora))) return r;
    const R = UMA_PORTA_SO;
    const depois = sg ? { linha: str(sg.linha) || tpl(R.tela.depois, { frase: str(sg.frase) }), fato: str(sg.fato) || tpl(R.fato.depois, { frase: str(sg.frase) }) } : null;
    return Object.freeze({ ...r, veredito: null, intencao: null, ...(sg ? { seguinte: Object.freeze({ ...sg, r: null, agora: false, ...depois }) } : {}) });
  } catch { return r; }
}

function aPortaUnicaSemGuarda(frase, retrato, ctx) {
  const R = UMA_PORTA_SO;
  const f = str(frase).trim();
  const inteira = aPortaDeUmaAcao(frase, retrato, ctx);
  /* DUAS AÇÕES NA FRASE (23/11, N08): «dou uma moeda pra Prudence e compro uma ração do Cornelius». A
     primeira é lida sozinha (a quantia de uma não vaza para a outra); a segunda, com a ficha que a
     primeira deixou. Se a segunda pode seguir agora, vai em `seguinte.r` e o App a executa logo depois;
     se não pode, `seguinte.linha` diz isso numa linha. A resposta à pergunta e o clique do cartão não se
     cortam (já são de uma ação só). */
  try {
    const c = obj(ctx) || {};
    if (!f || c.confirmado || obj(c.pendente) || (Number(c.profundidade) || 0) >= R.maxAcoes - 1) return inteira;
    /* a IA leitora julgou a frase inteira: «não é troca» vale para ela toda; os pedaços se leem sem ela */
    if (inteira.pelaLeitora === "nao") return inteira;
    const partes = asAcoesDaFrase(f);
    if (partes.length < 2) return inteira;
    const primeira = partes[0], resto = partes.slice(1).join(" e ");
    const { leitora: _leitora, ...semLeitora } = c;
    ctx = semLeitora;
    const r1 = aPortaDeUmaAcao(primeira, retrato, ctx);
    if (!r1.troca || !r1.caminho) return inteira;
    const r0 = obj(retrato) || {};
    const ret2 = r1.caminho === "aplicado" && r1.veredito && obj(r1.veredito.ficha) ? { ...r0, ficha: r1.veredito.ficha } : r0;
    const r2 = aPortaUnica(resto, ret2, { ...semLeitora, profundidade: (Number(c.profundidade) || 0) + 1 });
    if ((!r2.troca || !r2.caminho) && R.outraPorta.primeira.includes(r1.caminho) && R.outraPorta.familias.includes(str(obj(r2.leitura) && r2.leitura.familia))) {
      return Object.freeze({ ...r1, frase: primeira, seguinte: Object.freeze({ frase: resto, r: null, agora: false, linha: tpl(R.tela.depois, { frase: resto }), fato: tpl(R.fato.depois, { frase: resto }) }) });
    }
    if (!r2.troca || !r2.caminho) return inteira;
    const s1 = r1.leitura && r1.leitura.subtipo, l2 = r2.leitura || {};
    if (R.mesmaAcao.primeira.includes(s1) && l2.subtipo === R.mesmaAcao.segunda && (!l2.coisa || l2.coisaTipo === "moeda")) return inteira;
    const agora = R.seguinteAgora.primeira.includes(r1.caminho) && R.seguinteAgora.segunda.includes(r2.caminho);
    return Object.freeze({
      ...r1,
      frase: ["cartao", "pergunta"].includes(r1.caminho) ? primeira : f,
      seguinte: Object.freeze({ frase: resto, r: r2, agora, linha: agora ? "" : tpl(R.tela.depois, { frase: resto }), fato: agora ? "" : tpl(R.fato.depois, { frase: resto }) }),
    });
  } catch { return inteira; }
}

/* o pronome que retoma a coisa da frase anterior → a frase com a coisa no lugar dele, ou "" */
function aCoisaRetomada(frase, cena, anteriores) {
  const ant = str(obj(anteriores) && anteriores.jogador).trim();
  if (!ant) return "";
  const m = sem(frase).match(UMA_PORTA_SO.retomaACoisa);
  if (!m) return "";
  const L = ligarACena(ant, { ...cena, foco: undefined });
  const porNome = new Map();
  for (const x of L.marcas.filter((y) => y.tipo === "COISA")) {
    const l = arr(x.leituras).find((y) => y.tipo === "dele") || arr(x.leituras)[0];
    if (l && l.nome) porNome.set(sem(l.nome), l.nome);
  }
  if (porNome.size !== 1) return "";
  const nome = [...porNome.values()][0];
  return str(frase).replace(new RegExp("(?<![\\p{L}])" + m[2] + "(?![\\p{L}])", "iu"), nome);
}

/* 22/12 (sala a dois, pacote C — a decisão 4 de mente/lancamento/a-sala-a-dois-o-modelo.md): A BOLSA DE CADA UM.
   O herói de outro humano anda no grupo (a marca de quem-tem-o-que.js, asBolsasProprias), mas para a posse é outra
   pessoa: tem a bolsa dele. Na cena que o ouvido lê, ele sai do grupo (não é «o companheiro», cuja moeda é a bolsa
   comum) e entra na gente, com o id dele no grupo — o mesmo id que a transação já lhe dava (oLadoDaTroca acha o
   grupo primeiro). Daí em diante é a porta de sempre: dar, pagar, emprestar, cobrar e vender passam pelas mesmas
   pontes e por aplicarAsTransacoes, sem segunda regra. A ficha (e o grupo inteiro dela) continua a de quem age.
   Sem a marca no grupo, o retrato é o MESMO objeto, e a porta é a de hoje, byte a byte. */
function oRetratoDaBolsa(r0) {
  const fichaG = arr(obj(r0.ficha) && r0.ficha.grupo).length ? r0.ficha.grupo : arr(r0.grupo);
  const bolsas = asBolsasProprias(fichaG);
  if (!bolsas.length) return { r: r0, bolsas };
  const nomes = new Set(bolsas.map((b) => sem(b.nome)));
  const fora = (x) => !nomes.has(sem(nomeDe(x)));
  return {
    r: { ...r0, grupo: arr(r0.grupo).filter(fora), pessoas: [...arr(r0.pessoas).filter(fora), ...bolsas.map((b) => ({ id: b.id, nome: b.nome, papel: "" }))] },
    bolsas,
  };
}
/* a leitura que fala de quem tem bolsa própria (pelo id que a cena lhe deu, ou pelo nome) */
const aQuemTemBolsa = (l, bolsas) => !!str(l.quem) && arr(bolsas).some((b) => (str(l.quemId) ? str(l.quemId) === b.id : sem(semAposto(l.quem)) === sem(b.nome) || primeiroNome(l.quem) === primeiroNome(b.nome)));

function aPortaDeUmaAcao(frase, retrato, ctx) {
  const R = UMA_PORTA_SO;
  const f = str(frase).trim();
  const vazio = Object.freeze({ lido: false, troca: false, caminho: null, frase: f, leitura: null, resposta: null, veredito: null, intencao: null, adiado: false, recolher: null, pergunta: null, fato: null, cartao: null });
  try {
    if (!f) return vazio;
    const r0 = obj(retrato) || {};
    const c = obj(ctx) || {};
    /* a bolsa de cada um: o herói de outro humano é gente na cena do ouvido (sem a marca, rC é r0) */
    const { r: rC, bolsas } = oRetratoDaBolsa(r0);
    /* o foco do pronome: o que o retrato já diz, ou o que a conversa diz */
    let ret = rC;
    if (!Object.prototype.hasOwnProperty.call(rC, "foco")) {
      const semFoco = aCenaDoOuvido(rC);
      ret = { ...rC, foco: oFocoDaConversa(rC.anteriores, semFoco) };
    }
    let cena = aCenaDoOuvido(ret);
    const ficha = { ...(obj(r0.ficha) || {}), grupo: arr((obj(r0.ficha) || {}).grupo).length ? r0.ficha.grupo : arr(r0.grupo) };
    /* as bancas para aplicar: as do retrato (com o estoque inteiro e o id) e a casa, como banca de quem a serve */
    /* a bancada da troca (L01): a casa é de TODOS os que servem (a taverneira e a serviçal) — uma banca por quem serve */
    const quemServe = arr(cena.pessoas).filter((p) => A_CENA_DO_OUVIDO.quemServe.test(sem(p.oficio)));
    const estoqueDaCasa = arr(r0.casa).map((x) => ({ nome: x.nome, preco: x.preco, consumo: true }));
    const casaBanca = !estoqueDaCasa.length ? [] : quemServe.length ? quemServe.map((p) => ({ nome: p.nome, estoque: estoqueDaCasa })) : [{ nome: str(cena.lugar) || A_CENA_DO_OUVIDO.aCasa, estoque: estoqueDaCasa }];
    const ctxT = { ficha, bancas: [...arr(r0.bancas), ...casaBanca], porta: "", vaiAoCorpo: arr(c.vaiAoCorpo), ofertaDe: c.ofertaDe, ofertaDoUso: c.ofertaDoUso, confirmado: obj(c.confirmado) ? str(c.confirmado.chave) : str(c.confirmado) };
    if (bolsas.length) ctxT.bolsas = bolsas;
    /* etapa 6: a posse (o registro e o mundo de agora) e a base da chave: o turno, a frase, a ação */
    const aPosse = obj(c.aPosse) || {};
    ctxT.posse = { ...aPosse, bancas: ctxT.bancas };
    ctxT.troca = { grupo: ficha.grupo, bancas: ctxT.bancas, pessoas: arr(cena.pessoas), posses: aPosse.posses || null, mercado: aPosse.mercado || null, ficha, posse: ctxT.posse, base: { turno: c.turno, frase: f, profundidade: c.profundidade } };
    /* etapa 8 (a forma da troca): quem deve a quem vai na cena que o ouvido lê — a dívida é traço da forma */
    try {
      const comp = obj(cena.heroi) && cena.heroi.companheiro ? [{ nome: cena.heroi.companheiro }] : [];
      const dividas = asDividasDaCena([...arr(cena.pessoas), ...comp], ctxT.troca);
      if (dividas.length) cena = { ...cena, dividas };
    } catch { /* sem registro, sem dívida na cena */ }

    /* 1. A PERGUNTA PENDENTE: a resposta completa a leitura (a estrutura), e não se cola ao texto */
    const pend = obj(c.pendente) && obj(c.pendente.pendente) ? c.pendente.pendente : obj(c.pendente);
    let o = null, fraseDoTurno = f, vezes = 0;
    /* 13/12 (Pacote AM): o campo que o jogador escolheu na pergunta pendente — esse ele disse, e não se confirma de novo */
    let escolhido = "";
    if (pend && obj(pend.leitura)) {
      const ops = arr(obj(c.pendente) && c.pendente.opcoes);
      /* identidade · etapa 3: o número, o nome inteiro, o rótulo, ou uma palavra que só um rótulo tem */
      const op = aEscolhaDoQual(f, ops) || aOpcaoEscolhida(pend, ops, f);
      const v = op ? op.valor : null;
      if (v != null) {
        const l2 = completar(pend.leitura, pend.campo, v, cena, op && op.id);
        o = oVereditoDoOuvido(l2, cena, aFraseDaLeitura(l2));
        fraseDoTurno = aFraseDaLeitura(l2);
        vezes = (Number(pend.vezes) || 0) + 1;
        escolhido = str(pend.campo);
      }
    }
    if (!o) o = oOuvidoNaTroca(f, cena);
    /* 23/11 (N17): «levo ela» depois de «que corda é essa que você vende?» — sem coisa na frase, o pronome retoma a da anterior */
    if (!pend && o && o.lido && !str(o.leitura && o.leitura.coisa)) {
      const f2 = aCoisaRetomada(f, cena, r0.anteriores);
      if (f2) { const o2 = oOuvidoNaTroca(f2, cena); if (o2 && o2.lido && o2.leitura.familia === "trocar" && str(o2.leitura.coisa)) o = o2; }
    }
    /* A IA LEITORA (25/11, a-leitora.js): a resposta dela (ctx.leitora) só desempata «pede troca?» —
       o ouvido disse troca e ela não → não é troca; o ouvido disse que não e ela sim → o ouvido relê a
       frase como troca (e o que ele não souber extrair vira a pergunta de sempre). Onde o ouvido manda
       (a condicional, o tomar, o preço), ou sem resposta dela, vale o ouvido. A resposta à pergunta
       pendente não se desempata (já é de uma leitura). `leitoraDecide`: se a resposta dela poderia
       mudar algo aqui (o App só a chama quando sim). */
    const leitoraDecide = !pend && !!(o && o.lido && aLeitoraDecide(o.leitura));
    let naoPelaLeitora = null, pelaLeitora = null;
    const oDoOuvido = o;
    /* o cartão que nasceu da resposta dela a leva consigo: o clique relê a frase com a mesma resposta */
    const daLeitora = c.leitora != null ? c.leitora : obj(c.confirmado) && c.confirmado.leitora != null ? c.confirmado.leitora : null;
    if (leitoraDecide && daLeitora != null) {
      const d = oDesempate(o.leitura, daLeitora);
      if (d.acao === "naoETroca") { naoPelaLeitora = d.familia; pelaLeitora = "nao"; }
      else if (d.acao === "releComoTroca") {
        const o2 = oOuvidoNaTroca(f, cena, { pedeTroca: true });
        if (o2 && o2.lido && o2.leitura && o2.leitura.familia === "trocar") { o = o2; pelaLeitora = "troca"; }
      }
    }
    if (!o || !o.lido) return vazio;
    const l = o.leitura;
    /* 13/12 (Pacote AM): o que o-que-sai-da-mao.js lê para decidir se a entrega se confirma — a frase lida, a luta, a escolha */
    ctxT.mao = { frase: fraseDoTurno, cena, emLuta: !!c.emLuta, escolhido, doSistema: "" };
    const base = { lido: true, troca: l.familia === "trocar", frase: fraseDoTurno, leitura: l, resposta: o.resposta, veredito: null, intencao: null, adiado: false, recolher: null, pergunta: null, fato: null, cartao: null, leitoraDecide, pelaLeitora };
    /* 26/11: a troca que só existe pela releitura dela, numa frase que pergunta o preço, e que aplicaria direto uma
       perda sem volta para o herói (nada vem em troca, nenhum cartão, nenhum dado) não se aplica: quem pergunta
       o preço espera algo de volta. Vale a leitura do ouvido sozinho, como antes dela (a regra está em a-leitora.js). */
    const sai = (x) => {
      if (pelaLeitora === "troca" && aRelidaSoPerde(l, x, f)) {
        const lo = oDoOuvido.leitura;
        return Object.freeze({ ...base, troca: false, leitura: lo, resposta: oDoOuvido.resposta, caminho: null, pelaLeitora: null });
      }
      /* 03/12 (Pacote I): a oferta abaixo do preço é a pechincha do jogo (UMA_PORTA_SO.pechincha). `c.pechincha`
         (o App: quem vende → { ok, id, chances } ou { ok: false, linha }) diz se a banca aceita proposta hoje;
         sem ele (o balcão, a casa, a suíte antiga), o caminho de sempre. */
      try {
        const PQ = R.pechincha;
        if (!pend && typeof c.pechincha === "function" && x && PQ.caminhos.includes(x.caminho == null ? null : x.caminho) && !(x.caminho === "dado" && x.intencao)) {
          const of = aOfertaDaFrase(f, cena);
          const pr = of ? c.pechincha(of.dono, of.coisa) : null;
          if (of && obj(pr) && pr.ok && pr.id != null) {
            const leitura = Object.freeze({ pechincha: Object.freeze({ coisa: of.coisa, preco: of.preco, oferta: of.oferta, quem: of.dono, id: pr.id, chances: obj(pr.chances) || null }) });
            return Object.freeze({ ...base, troca: true, caminho: "cartao", fato: oFatoDoPreco({ ...of, oferta: null }),
              cartao: Object.freeze({ tipo: PQ.tipo, total: 0, chave: [PQ.tipo, 0, pr.id, sem(of.coisa)].join("|"), leitura }) });
          }
          if (of && obj(pr) && !pr.ok && str(pr.linha).trim()) {
            return Object.freeze({ ...base, troca: true, caminho: "nao", veredito: negada(PQ.tipo, str(pr.linha).trim(), oFatoDoPreco({ ...of, oferta: true })) });
          }
        }
      } catch { /* sem a pechincha, o caminho de sempre */ }
      /* 03/12 (Pacote F): o regateio que vai ao dado também leva o preço do que está à venda (o Narrador
         não inventa o número de partida; o dado é a única mecânica do regateio) */
      let doPreco = null;
      /* sem a linha «a conversa não baixa»: aqui quem decide se baixa é o dado, e o resultado dele vem depois */
      if (x && x.caminho === "dado" && !x.fato) { try { const pf = oPrecoDaFrase(f, cena); if (pf) doPreco = oFatoDoPreco({ ...pf, oferta: null }); } catch { doPreco = null; } }
      return Object.freeze({ ...base, ...x, ...(doPreco ? { fato: doPreco } : {}), ...(pelaLeitora && obj(x.cartao) ? { cartao: Object.freeze({ ...x.cartao, leitora: daLeitora }) } : {}) });
    };
    if (naoPelaLeitora) return sai({ caminho: null, troca: false, leitura: Object.freeze({ ...l, familia: naoPelaLeitora, subtipo: null }) });

    /* 08/12 (Pacote AH do lote da 21.ª, a 28.ª T15): PEDIR POUSO SOB TETO É PEDIR DESCANSO. «Alugo um quarto e durmo
       até amanhã» respondia «🤝 Ninguém aqui cede isso» antes do descanso: o quarto lido como coisa a trocar. O pedido
       de pouso (descanso.js#oPousoDaFrase) é a noite, e a porta do sono o executa; a troca não abre — salvo quando
       alguém aqui VENDE a coisa de pouso (uma banca ou a casa com «quarto» no estoque): aí é a compra de sempre. */
    if (!pend && l.familia === "trocar") {
      const pz = oPousoDaFrase(f);
      const vende = pz && ctxT.bancas.some((b) => arr(obj(b) && b.estoque).some((x) => obj(x) && sem(x.nome).split(/[^a-z0-9]+/).some((w) => w === pz.coisa || w + "s" === pz.coisa || w === pz.coisa + "s")));
      /* 08/12 (Pacote AL, a 30.ª A-T1): pedido a alguém pelo nome, é o mesmo pouso — salvo a quem não está aqui: aí a recusa
         é a da presença (o ouvido já a deu, ou o nome que a cena não tem), e não a da coisa */
      const aQuemNaoEsta = !!pz && pz.nome && ((o.caminho === "nao" && obj(o.negada) && o.negada.motivo === "ausente") || (!l.quem && !l.companheiro && !!oNomeDeFora(f, cena)));
      if (pz && !vende && !aQuemNaoEsta) return sai({ caminho: null, troca: false, leitura: Object.freeze({ ...l, familia: R.pouso.familia, subtipo: null }) });
      if (O_ACOMPANHANTE.levarPessoa.chamado.test(sem(f))) return sai({ caminho: null, troca: false, leitura: Object.freeze({ ...l, familia: R.chamado.familia, subtipo: null }) });
    }

    /* a bancada da troca (L07): «peço à Tabitha o nome do homem de manto cinza» — o pedido sem coisa nenhuma
       que mude de mão (o nome, a ajuda, a informação) é conversa, e nenhuma porta de troca abre (antes, o
       pedido de graça do caminho de hoje inventava um item: «Tabitha lhe dá: Fita de couro»). A leitura do
       ouvido fica como está (o exame a mede); é a porta que não a trata como troca. */
    if (l.familia === "trocar" && l.subtipo === "pedir" && !str(l.coisa) && l.quantia == null && !l.companheiro && !l.pedidoDirigido && !pend) {
      return sai({ caminho: null, troca: false, leitura: Object.freeze({ ...l, familia: "falar", subtipo: null }) });
    }

    /* 03/12 (Pacote I do lote da 21.ª, a 22.ª sessão, T6 e T13): TROCA SEM COISA E SEM PESSOA NÃO É TROCA. O
       gesto de tomar (pegar, furtar) em que nada conhecido muda de mão — nenhuma coisa, nenhuma moeda, ninguém
       de quem se tome — respondia «✋ Não há isso aqui que se leve.» e fechava a frase: «Pego a estrada e vou
       para a cidade mais próxima», «É pegar ou largar». A recusa só tem sentido quando há o QUE recusar. É a
       mesma regra do pedido sem coisa (acima), para a outra classe que recebe: a porta não a trata como
       troca, e a frase segue como ação comum (a oração seguinte, se houver, decide pelas portas dela). */
    if (l.familia === "trocar" && R.semNadaNaoETroca.includes(l.subtipo) && !str(l.coisa) && l.quantia == null && !l.quem && !l.companheiro && !l.quemPronomeSemDono && !arr(l.opcoesDeQuem).length && !l.tomar && !pend) {
      return sai({ caminho: null, troca: false, leitura: Object.freeze({ ...l, familia: "agir", subtipo: null }) });
    }

    /* não é troca: o preço que o sistema sabe vai ao Narrador como fato (frase 43) */
    if (l.familia !== "trocar") {
      if (l.familia === "falar" && l.coisaTipo === "dele" && Number(l.preco) > 0) {
        return sai({ caminho: "falar", fato: tpl(R.fato.preco, { Coisa: maiuscula(l.coisa), Preco: Number(l.preco), Quem: semAposto(l.dono) || A_CENA_DO_OUVIDO.alguem }) });
      }
      /* 03/12 (Pacote F, A-T3): a frase de qualquer família que nomeia o que está à venda aqui leva o preço */
      /* 08/12 (Pacote AH): menos a luta — o turno de luta não negocia nada (precoNaFrase.semPreco) */
      const pf = R.precoNaFrase.semPreco.includes(l.familia) ? null : oPrecoDaFrase(f, cena);
      if (pf) return sai({ caminho: "falar", fato: oFatoDoPreco(pf) });
      return sai({ caminho: null, troca: false });
    }

    /* «fico com o troco»: sem pagamento que deixe troco, não há troco — nem pergunta de quem (frase 5) */
    if (l.troco) return sai({ caminho: "nao", veredito: negada("semTroco", R.tela.semTroco, R.fato.semTroco) });
    /* a mesma pergunta duas vezes seguidas: o Mestre desiste, e o turno segue (frases 14 a 16) */
    const pendTexto = pend ? str(pend.texto) : "";
    const desiste = () => sai({ caminho: "desiste", veredito: negada("desiste", R.tela.desiste, R.fato.desiste) });

    /* o nome próprio que a cena não tem, a quem se entrega: está fora (frase 40) */
    if (!l.quem && !l.companheiro && R.precisaDeQuem.includes(l.subtipo) && !l.quemPronomeSemDono) {
      const fora = oNomeDeFora(f, cena);
      if (fora) return sai({ caminho: "nao", veredito: negada("ausente", tpl(R.tela.ausente, { Nome: fora }), tpl(R.fato.ausente, { Nome: fora })) });
    }

    /* a bancada da troca (B45 B65 L15 X05): o ausente da ponte vem sem linha (ela contava com a ficha da cena,
       que não roda quando a troca já fechou) — e a frase ficava sem resposta nenhuma. A linha é a desta porta. */
    if (o.caminho === "nao" && o.negada && o.negada.motivo === "ausente" && !str(o.negada.linha)) {
      const quemFora = semAposto(str(l.quem || l.quemDito || arr(l.opcoesDeQuem)[0] || "")) || A_CENA_DO_OUVIDO.alguem;
      return sai({ caminho: "nao", veredito: Object.freeze({ ...o.negada, linha: tpl(R.tela.ausente, { Nome: quemFora }) }) });
    }
    if (o.caminho === "pergunta") {
      const pq = aPerguntaValida(o, cena, f, vezes);
      if (pq.nenhum) return sai({ caminho: "nao", veredito: negada("ninguem_aqui", tpl(A_CENA_DO_OUVIDO.tela.nao.ninguem_aqui, {}), tpl(A_CENA_DO_OUVIDO.fato.nao.ninguem_aqui, { gesto: oGesto(l) })) });
      if (pq.um) {
        /* um candidato só: não há pergunta — a leitura completa-se com ele */
        const l2 = completar(l, pq.campo, pq.um, cena, pq.umId);
        /* 13/12 (Pacote AM): o termo que a porta completou sozinha é do sistema (o único candidato) */
        ctxT.mao = { ...ctxT.mao, doSistema: str(pq.campo) };
        const o2 = oVereditoDoOuvido(l2, cena, f);
        if (o2.caminho === "pergunta") return desiste();
        return decidir(o2, sai, ctxT, cena, r0, R);
      }
      if (pendTexto && sem(pq.texto) === sem(pendTexto)) return desiste();
      return sai({ caminho: "pergunta", pergunta: Object.freeze({ texto: pq.texto, linha: pq.linha, opcoes: pq.opcoes, pendente: pq.pendente }) });
    }
    return decidir(o, sai, ctxT, cena, r0, R);
  } catch {
    return vazio;
  }
}

/* ============================================================
   O VEREDITO ANTES DO CLIQUE (23/11) — quem pôs o preço?
   A lei da casa: toda ação irreversível mostra o resultado antes de acontecer.
   Quando o jogador disse a quantia («pago cinco moedas ao altar», «passo dez
   moedas pra Thaddeus») ou entregou uma coisa nomeada a alguém, ele já viu o
   que sai da mão: aplica direto. Quando é o sistema que põe o preço (a compra
   da banca ou da casa, a venda, o serviço pago sem dizer quanto, o escambo com
   a casa), o resultado é o cartão de sempre (a-proposta-da-frase.js) com o
   preço e a bolsa, e a troca só acontece no clique (ctx.confirmado = chave).
   → null (direto) | { tipo, total, chave, leitura }
   ============================================================ */
function oCartao(l, t, ficha) {
  const s = l.subtipo;
  const disse = Number(l.quantia) > 0 && l.quantiaDe !== "coisa";
  const bolsa = Math.max(0, Number(obj(ficha) && ficha.moedas) || 0);
  const m = arr(t.mudou);
  const moeda = m.find((x) => x && x.coisa === "moedas");
  const coisa = m.find((x) => x && x.coisa !== "moedas");
  const total = moeda ? Math.max(0, Number(moeda.quantos) || 0) : 0;
  const cartao = (tipo, leitura, extra) => Object.freeze({ tipo, total, chave: [tipo, total, ...(extra || [])].join("|"), leitura: Object.freeze(leitura) });
  if (s === "comprar") {
    if (disse || !coisa) return null;
    const nome = maiuscula((t.comprado && t.comprado.nome) || coisa.coisa);
    const quantos = Math.max(1, Number(coisa.quantos) || 1);
    /* 23/11 (N05, B13): as outras coisas da mesma compra vão no mesmo cartão, cada uma com a quantia dela */
    const outras = m.filter((x) => x && x.coisa !== "moedas" && x !== coisa).map((x) => ({ nome: maiuscula(x.coisa), quantos: Math.max(1, Number(x.quantos) || 1) }));
    const itens = [{ nome, quantos }, ...outras];
    return cartao("compra", { compras: [{ fecha: true, total, bolsa, itens }] }, itens.flatMap((x) => [sem(x.nome), x.quantos]));
  }
  if (s === "pagar") {
    if (disse) return null;
    const nome = maiuscula(str(l.coisa));
    return cartao("pagar", { pagar: { total, bolsa, itens: nome ? [{ nome, quantos: 1 }] : [] } }, [sem(nome)]);
  }
  if (s === "vender" && coisa) {
    const quantos = Math.max(1, Number(coisa.quantos) || 1);
    /* 23/11 (Q11): a venda de mais de uma coisa diz todas no rótulo, e o valor é a soma */
    const vendidas = m.filter((x) => x && x.coisa !== "moedas");
    const rotulo = vendidas.length > 1 ? vendidas.map((x) => maiuscula(x.coisa)).join(A_CENA_DO_OUVIDO.juntaCoisas) : (quantos > 1 ? `${quantos} × ` : "") + maiuscula(coisa.coisa);
    return cartao("venda", { venda: { item: coisa.coisa, rotulo, valor: total, bolsa, quem: str(coisa.para) } }, [...vendidas.map((x) => sem(x.coisa)), quantos]);
  }
  if (s === "escambo" && m.length >= 2) {
    const da = maiuscula(m[0].coisa), por = maiuscula(m[1].coisa);
    return cartao("escambo", { escambo: { da, por, quem: str(m[0].para) } }, [sem(da), sem(por)]);
  }
  return null;
}

/* o veredito de uma leitura já sem pergunta: nao, dado, recolher, cartao, aplicado */
function decidir(o, sai, ctxT, cena, r0, R) {
  const l = o.leitura;
  if (o.caminho === "nao" && o.negada) return sai({ caminho: "nao", veredito: o.negada });
  if (o.caminho !== "aplicar") return sai({ caminho: "nao", veredito: negada("semCaminho", R.tela.semCaminho, tpl(R.fato.semCaminho, { gesto: oGesto(l) })) });
  const v = o.resposta.veredito;
  const s = l.subtipo;
  /* «fico com o troco»: sem pagamento que deixe troco, não há troco (frase 5) */
  if (l.troco) return sai({ caminho: "nao", veredito: negada("semTroco", R.tela.semTroco, R.fato.semTroco) });
  /* pegar sem dono: o que está solto no chão vai pelo caminho do botão; o que o sistema não tem, não há */
  if (s === "pegar" && !l.quem && !l.companheiro && l.quemEstado !== "morto") {
    const chao = arr(r0.chao).filter((x) => obj(x) && x.id && x.nome);
    const achado = l.coisaTipo === "solta" ? chao.find((x) => sem(x.nome) === sem(l.coisa) || sem(x.nome).startsWith(sem(l.coisa))) : null;
    if (achado) return sai({ caminho: "recolher", recolher: Object.freeze([achado.id]) });
    /* a bancada da troca (B64): «pego a corda da banca» — a coisa está à venda, e da banca só sai paga */
    if (l.coisaTipo === "dele" && l.dono) {
      const P = Math.max(0, Math.floor(Number(l.preco) || 0));
      const o2 = { Coisa: maiuscula(str(l.coisa)), Nome: semAposto(l.dono), doDono: deQuem(semAposto(l.dono)), P };
      return sai({ caminho: "nao", veredito: negada("daBanca", tpl(P > 0 ? R.tela.daBanca : R.tela.daBancaSemPreco, o2), tpl(R.fato.daBanca, o2)) });
    }
    if (l.coisaTipo !== "solta") return sai({ caminho: "nao", veredito: negada("naoHa", tpl(R.tela.naoHa, { coisa: str(l.coisa) || "isso" }), tpl(R.fato.naoHa, { coisa: str(l.coisa) || "isso" })) });
  }
  /* 22/12 (sala a dois, pacote C): a moeda oferecida ao herói de outro humano não vai ao dado — um humano não se
     testa, ele responde. É a entrega da moeda (o «dar» de sempre, com a mesma coisa, a mesma quantia e a mesma pergunta de «quanto?»);
     o que ele faz por ela é dele. A recusa abaixo continua só para o companheiro do sistema (a bolsa comum). */
  if (s === "subornar" && !l.companheiro && aQuemTemBolsa(l, ctxT.bolsas)) {
    const l2 = Object.freeze({ ...l, subtipo: "dar" });
    return decidir(oVereditoDoOuvido(l2, cena, aFraseDaLeitura(l2)), sai, ctxT, cena, r0, R);
  }
  /* 23/11 (N43): a moeda oferecida a quem é do grupo não vai ao dado — a bolsa do grupo é uma só */
  if (s === "subornar" && l.companheiro) {
    const Nome = semAposto(l.companheiro).split(/\s+/)[0];
    return sai({ caminho: "nao", veredito: negada("grupo", tpl(R.tela.subornoAoGrupo, { Nome }), tpl(R.fato.subornoAoGrupo, { Nome })) });
  }
  /* etapa 6 (identidade e posse): o que vem de quem deve ao herói é `devido` — com dívida aberta no
     registro, aplica sem dado; o subtipo que só existe pela dívida (cobrar), sem ela, a estrutura recusa */
  const cob = aCobrancaDaLeitura(l, { ...ctxT.troca, l });
  if (cob && cob.transacoes.length) {
    const nomes = { ...nomesDasTransacoes(null, cob.transacoes, l), [cob.transacoes[0].de]: semAposto(str(l.quem)) };
    const prova = aplicarAsTransacoes(ctxT.troca.posses, ctxT.ficha, cob.transacoes, ctxT.posse);
    if (!prova.ok) return sai({ caminho: "nao", veredito: oVereditoDaRecusa(prova, nomes, A_CENA_DO_OUVIDO.veto.nada) });
    return sai({ caminho: "aplicado", veredito: Object.freeze({ ...oVereditoDoQueVeio(prova, nomes, A_CENA_DO_OUVIDO.veto.feita, cob.devido > 0), transacoes: Object.freeze(cob.transacoes) }), transacoes: Object.freeze(cob.transacoes) });
  }
  /* o dado: o caminho de hoje rola o furto, o pedido de graça, o tomar, o suborno e o pegar de alguém */
  if (v === "dado") {
    /* 22/12 (sala a dois, pacote D, item 7): PEDIR OU TOMAR DO HERÓI DE OUTRO HUMANO NÃO VAI AO DADO. «Tamsin, me passa
       o mapa?» rolava um pedido contra um humano (achado do pacote C). Um humano não se testa, ele responde: a resposta
       é dele, na vez dele, e nada muda de mão neste turno. Só com a marca no grupo (ctxT.bolsas): sem ela, nada aqui. */
    if (!l.companheiro && aQuemTemBolsa(l, ctxT.bolsas)) {
      const Nome = semAposto(str(l.quem)).split(/\s+/)[0];
      return sai({ caminho: "nao", veredito: negada("humano", tpl(R.tela.humano, { Nome }), tpl(R.fato.humano, { Nome, gesto: oGesto(l) })) });
    }
    const it = l.tomar ? Object.freeze({ tipo: "tomar", coisa: str(l.coisa) }) : o.intencao;
    if (it && R.dadoDeHoje.includes(it.tipo)) {
      const tsD = aTransacaoDoPedido(l, it, { ...ctxT.troca, l });
      return sai({ caminho: "dado", intencao: it, ...(tsD.length ? { transacoes: Object.freeze(tsD) } : {}) });
    }
    return sai({ caminho: "dado", adiado: true });
  }
  const t = aTrocaDoOuvido(o, ctxT);
  if (t && t.estado === "aplicada") {
    /* etapa 6: o que a ponte decidiu vira transações, provadas contra a posse ANTES do cartão e da ficha —
       se a estrutura recusa (quem entrega não tem, não há dívida), o jogador lê o motivo e nada muda */
    const ts = asTransacoesDoVeredito(t, { ...ctxT.troca, l });
    if (ts.length) {
      const prova = aplicarAsTransacoes(ctxT.troca.posses, ctxT.ficha, ts, { ...ctxT.posse, aceito: true });
      if (!prova.ok && prova.motivo !== "jaAplicada") return sai({ caminho: "nao", veredito: oVereditoDaRecusa(prova, nomesDasTransacoes(t, ts, l), A_CENA_DO_OUVIDO.veto.nada) });
    }
    const comT = ts.length ? { transacoes: Object.freeze(ts) } : {};
    /* o veredito antes do clique: o preço que o jogador não disse vira o cartão, e só o clique aplica */
    /* 13/12 (Pacote AM do lote da 21.ª, o pedido da pessoa de 12/12): O QUE SAI DA MÃO SE CONFIRMA. A entrega que o
       jogador disse (dar, emprestar, devolver, pagar com a quantia) seguia direta; quando o sistema teve de interpretar
       quem recebe ou o que sai, ou o valor passa do limite, é o mesmo cartão — nunca na luta, nunca duas vezes (a chave) */
    const mao = obj(ctxT.mao) || {};
    const k = oCartao(l, t, ctxT.ficha) || aEntregaPedeCartao({ l, t, cena: mao.cena || cena, frase: mao.frase, ficha: ctxT.ficha, emLuta: mao.emLuta,
      quemDoSistema: mao.doSistema === "quem", quemEscolhido: mao.escolhido === "quem", coisaDoSistema: mao.doSistema === "coisa", coisaEscolhida: mao.escolhido === "coisa" });
    if (k && k.chave !== ctxT.confirmado) return sai({ caminho: "cartao", cartao: k, ...comT });
    return sai({ caminho: "aplicado", veredito: ts.length ? Object.freeze({ ...t, transacoes: Object.freeze(ts) }) : t, ...comT });
  }
  if (t && t.estado === "negada") return sai({ caminho: "nao", veredito: t });
  /* sem caminho que aplique (nunca o silêncio, nunca item inventado): nada muda de mão */
  return sai({ caminho: "nao", veredito: negada("semCaminho", R.tela.semCaminho, tpl(R.fato.semCaminho, { gesto: oGesto(l) })) });
}
