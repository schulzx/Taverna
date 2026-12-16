/* a-ficha-da-cena.js (o Mestre que conhece a cena, etapa 2 · 21/11/2026) —
   o Narrador preso à ficha da cena, e a consequência escrita pelo sistema.

   O desenho é mente/lancamento/o-mestre-vivo.md §22. As sessões jogadas 3 e
   4 (com o Mestre vivo ligado) viram a prosa inventar o que a ficha não
   tinha: o vendedor de água que ninguém registrou vendia e falava; a corda
   «comprada» por 15 não entrou na mochila e as moedas ficaram; a arca virou
   porta e o cantil virou corda; quem a frase chamava não estava ali, e
   outra pessoa respondia. A cena (a-cena-do-jogo.js) já sabe quem está e que
   coisas há; esta peça é o que dela chega ao Narrador, e o que o sistema
   aplica antes de ele narrar.

   - A FICHA NA PAUTA (`fichaDaCenaNaPauta`): pelo canal de UM turno
     (`{ acabou, naoPode }`, motor/pauta-do-turno.js), nunca bloco estático —
     o teto do prompt é sagrado e o TETO_DA_PAUTA corta pela prioridade.
     Quem está aqui vai DENTRO do veto («pôr para falar, vender ou entregar
     quem não está nesta cena — aqui estão só: …»), e a coisa em que a frase
     mexe vai em ACABOU DE.
   - QUEM NÃO ESTÁ (`quemNaoEstaNaCena`): a frase fala com alguém que o
     sistema sabe noutro lugar (ou morto, ou registrado e fora da cena). Só
     quem o sistema conhece: um nome com maiúscula que ninguém registrou não
     é afirmado ausente (o portão morde só o necessário).
   - O REGATEIO NA BANCA (`oRegateioNaBanca`): o regateio que rolou aplica a
     tabela da pechincha de sempre (comercio.js, `pechinchar`) com o dado que
     já caiu, sobre a banca (ou o balcão de mantimentos) da coisa nomeada; o
     preço novo é o que o sistema diz, e o Narrador só o conta.
   - A PROCURA NA COISA DE ALGUÉM (`procuraNaCoisaDeAlguem`): «procuro nos
     cestos da banca de Isolde» é procurar nos cestos, não procurar Isolde —
     o «🔎 Isolde está aqui» da quarta sessão (T22) era a procura de uma
     pessoa que ninguém procurou.

   Tudo isto só corre com a chave do Mestre vivo (o App decide); a peça é
   pura: sem React, sem relógio, sem sorte própria (o d20 do regateio é o que
   o jogador já rolou). Lixo devolve null e nunca lança. Provado em
   `testes/teste-a-ficha-da-cena.mjs`. */
import { lerCena, coisasQueAFraseNomeia } from "./cena-do-momento.js";
import { REGRAS_DA_CENA_DO_JOGO } from "./a-cena-do-jogo.js";
import { familiaDaAcao, nomeAusenteNaFrase, MOTIVO_PARA_NEGAR_DO_ALVO } from "./motor/a-regua-do-momento.js";
import { CHAVE_FINA_PELO_ALVO } from "./desafios.js";
import { pechinchar, PECHINCHA_GANHO } from "./comercio.js";
import { nomeiaACoisa } from "./economia.js";
import { MANTIMENTO_NA_FRASE } from "./bolsa-da-frase.js";
import { oNomeDito, quemONomeDiz, foraDeQuemEsta, semONomeDeQuemEsta } from "./quem-esta-aqui.js";
import { papelCurto } from "./nomes.js";

const obj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (typeof x === "string" ? x.trim() : "");
const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
/* sem acento e em minúsculas, com o MESMO tamanho do texto (NFC) — o índice
   achado no texto limpo serve no original */
const limpo = (s) => String(s == null ? "" : s).normalize("NFC").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const doOriginal = (frase, ini, fim) => {
  const f = String(frase || "").normalize("NFC");
  return f.length === limpo(f).length ? f.slice(ini, fim).toLowerCase() : limpo(f).slice(ini, fim);
};

/* ---------------- A TABELA ----------------
   04/12 (Pacote R, a 24.ª sessão): o veto de quem está («pôr para falar, vender ou entregar quem não está
   aqui; aqui estão só: …») saiu daqui — era um de três que diziam «quem está aqui» (quem-esta-aqui.js#
   O_VETO_DA_CENA, o porquê à letra). A ficha passa a dar só os rótulos (`cena`), e a linha é uma só.
   `familiasDaCoisa`: as famílias da régua cuja ação cai
   sobre UMA coisa (a arca que se força, o muro que se escala, o cantil que
   se afana) — é nelas que a prosa trocava a coisa. As frases vão no
   infinitivo (NÃO PODE) ou na primeira pessoa (ACABOU DE), como as outras
   do canal de um turno; nenhuma fala de dado, teste, regra ou sistema de
   jogo — o Narrador repete o que lê. */
export const A_FICHA_DA_CENA = Object.freeze({
  /* o papel na lista: as primeiras palavras dele («mercador de tecidos finos» → «mercador de tecidos») */
  palavrasDoPapel: 3,
  familiasDaCoisa: Object.freeze(["forcar", "travessia", "furtar"]),
  doGrupo: "comigo",
  mao: "dar-me coisa, tirar-me moedas ou dizer preço além do que já foi registrado",
  /* 15/12 (Pacote AQ, «a pauta que cabe»): o que sobra do veto da mão quando o fecho da mão (A MÃO, de ferro:
     a-mao-do-turno.js) já está na pauta do mesmo turno — «nada muda de mão» ele já diz; o preço não. A troca é da
     conferência (a-pauta-que-nao-se-contradiz.js#aPautaSemRepeticao); `mao` termina por esta, e a suíte o confere */
  maoSemAMao: "dizer preço além do que já foi registrado",
  /* 21/11 (§24): A COISA VIROU VETO. Ia em ACABOU DE («Eu mexo em «…», e
     em nenhuma outra coisa.»), prio 3 — e, medida contra as 158 pautas
     gravadas fora da luta (registo-s5 e s6-s7), o teto a cortava em 69
     (44%): o ONDE e a economia (2,49 e 2,5) passavam à frente. No NÃO PODE
     (2 + 0,05 por linha) ela chega, e diz o mesmo em menos letras. */
  coisa: "mexer em outra coisa que não «{coisa}»",
  /* 21/11 (§24): QUEM RESPONDE. A frase falou com alguém (o alvo da régua,
     `momento.alvo`): a resposta é dele. Na quinta sessão a mesma pessoa da
     cena respondia pelo velho e recebia o furto feito a outro. */
  alvo: "pôr outra pessoa para responder no lugar de {alvo}",
  /* 21/11 (§24): QUEM FALOU HÁ POUCO. A pessoa da cena que tomou a palavra
     nos últimos turnos (o conferente da prosa guarda quando), e a quem a
     frase não se dirige, fica quieta neste. */
  calados: "pôr {lista} para falar de novo, salvo se eu me dirigir a quem for",
  porque: "a prosa inventava quem vende, o que muda de mão e o preço; a ficha da cena é a lista do que existe, e o resto é veto",
});

/* a pessoa como vai na lista: o nome, e o papel (ou «comigo», do grupo) */
function quemNaLista(p) {
  const nome = txt(p.nome);
  if (!nome) return "";
  if (arr(p.estados).includes("do_grupo")) return `${nome} (${A_FICHA_DA_CENA.doGrupo})`;
  /* 03/12 (Pacote M, 23.ª): por palavra inteira, sem preposição na beira («Wren (a rapaz das)») */
  const papel = papelCurto(txt(p.papel), A_FICHA_DA_CENA.palavrasDoPapel);
  return papel ? `${nome} (${papel})` : nome;
}

/* a coisa em que a frase mexe: a da cena que ela nomeia (fora «o lugar»,
   que está sempre em cena); sem nenhuma, o primeiro sintagma com artigo da
   frase (o mesmo recorte da chave fina do livro de tentativas). "" sem. */
export function aCoisaDaFrase(frase, cena) {
  try {
    if (typeof frase !== "string" || !frase.trim()) return "";
    const daCena = arr(coisasQueAFraseNomeia(frase, cena)).filter((n) => limpo(n) !== limpo(REGRAS_DA_CENA_DO_JOGO.coisaDaAcao));
    if (daCena.length) return daCena[0];
    const t = limpo(frase);
    const m = t.match(CHAVE_FINA_PELO_ALVO.objeto);
    if (!m) return "";
    const ini = m.index + m[0].length - m[1].length;
    return doOriginal(frase, ini, ini + m[1].length).trim();
  } catch {
    return "";
  }
}

/* ---------------- A FICHA NA PAUTA ----------------
   `frase`: o que o jogador escreveu; `momento`: o de chamadoDoMomento (a
   cena e o veredito); `bancas`: as bancas da cena ({ nome }); `ausente`: o
   de quemNaoEstaNaCena; `calados` (§24): quem falou há pouco e fica
   quieto (o-conferente-da-prosa.js#quemFicaCalado). Devolve { acabou,
   naoPode } ou null (sem cena). */
export function fichaDaCenaNaPauta(o) {
  try {
    const x = obj(o) ? o : {};
    const m = obj(x.momento) ? x.momento : null;
    const cena = m ? lerCena(m.cena) || (m.cena && Array.isArray(m.cena.pessoas) ? m.cena : null) : null;
    if (!cena) return null;
    const F = A_FICHA_DA_CENA;
    const acabou = [], naoPode = [];
    /* 04/12 (Pacote R): quem está e quem atende, em rótulos — a linha é O VETO DA CENA (quem-esta-aqui.js), uma só */
    const uniq = (l) => l.filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
    const aqui = uniq(arr(cena.pessoas).map(quemNaLista));
    /* as bancas pelo nome: o veto da cena diz «quem atende A, B…» uma vez só (O_VETO_DA_CENA.atende) */
    const bancas = uniq(arr(x.bancas).filter(obj).map((b) => txt(b.nome)));
    naoPode.push(F.mao);
    /* a coisa: só quando a ação cai sobre uma coisa (no NÃO PODE, §24) */
    const fam = familiaDaAcao(m.veredito);
    if (F.familiasDaCoisa.includes(fam)) {
      const c = aCoisaDaFrase(txt(x.frase), cena);
      if (c) naoPode.push(F.coisa.replace("{coisa}", c));
    }
    /* quem responde e quem fica quieto (§24): só quando quem chama os passa */
    const alvo = txt(m.alvo);
    if (alvo) naoPode.push(F.alvo.replace("{alvo}", alvo));
    const calados = arr(x.calados).map(txt).filter(Boolean).filter((n) => !alvo || primeiro(n) !== primeiro(alvo));
    if (calados.length) naoPode.push(F.calados.replace("{lista}", calados.slice(0, 2).join(" e ")));
    const a = obj(x.ausente) ? pautaDeQuemNaoEsta(x.ausente) : null;
    if (a) { acabou.push(...a.acabou); naoPode.push(...a.naoPode); }
    return Object.freeze({ acabou, naoPode, cena: Object.freeze({ aqui, bancas }) });
  } catch {
    return null;
  }
}

/* ---------------- QUEM NÃO ESTÁ ----------------
   A frase fala com alguém pelo nome («pergunto a Bryna», «minto ao Doran»,
   o mesmo recorte da régua: `nomeAusenteNaFrase`) e esse alguém não está
   na cena. O sistema só o afirma ausente quando o CONHECE: `ausentes`
   (osAusentes: o longe, a gente noutro local, o morto — com onde) ou
   `conhecidos` (o registro: sabe-se que existe, não onde está agora). O
   nome que ninguém registrou (o deus a quem se pede, o conselho, a gente
   que só a prosa pôs) não é afirmado: `protegidos` e o desconhecido
   passam. → { nome, onde, morto } ou null. */
export const QUEM_NAO_ESTA = Object.freeze({
  /* em ACABOU DE, o fato; 22/11 (a décima sessão): o veto de pô-lo em cena foi
     para NÃO PODE (abaixo), e esta linha encurtou o que ele já diz — o custo das
     duas é o da linha de antes (o pior caso cabe em 40% do teto da pauta) */
  acabou: "Chamei {nome}, que não está aqui{onde}: ninguém responde no lugar.",
  /* 21/11 (§23): «{emOnde}» é o lugar com a preposição contraída
     (emOLugar: «na Forja Velha», «no Malho», «em Vau») — era «está em a
     Forja Velha» */
  onde: " (está {emOnde})",
  morto: " (morreu)",
  tela: "🧭 {nome} não está aqui{onde}.",
  telaOnde: " — está {emOnde}",
  telaMorto: " — morreu",
  /* 22/11 (a décima sessão, T13, T28, T38): a linha de ACABOU DE não bastou — o
     Kael que «não está aqui» chegou e falou. O veto vai em NÃO PODE, curto */
  naoPode: "{nome} aparecer ou falar",
  /* a décima sessão (T15, T41): o nome a quem a frase dá, paga, oferece, pede ou
     de quem toma («ofereço 5 moedas a Kael», «peço de graça a Kael») — o
     recorte da régua (nomeAusenteNaFrase) só lê os verbos da fala e o chamado.
     Só um nome que o sistema conhece (ausentes, conhecidos) passa daqui. */
  troca: /(?:^|[^\p{L}])(?:dou|damos|ofereço|ofereco|oferecemos|entrego|pago|passo|peço|peco|pedimos|tomo|arranco|furto|roubo|vendo|empresto|devolvo)\b[^.!?;:]{0,60}?\b(?:a|ao|à|para|pra|pro|de|do|da|das|dos)\s+([A-ZÀ-Ý][a-zà-ÿ]{2,})(?![\p{L}])/u,
});
const primeiro = (n) => limpo(n).split(/[\s,()]+/).filter(Boolean)[0] || "";
/* ---------------- A PREPOSIÇÃO DO LUGAR (21/11/2026, §23) ----------------
   «em» + o artigo do nome contrai: «a Forja Velha» → «na Forja Velha», «O
   Malho» → «no Malho», «os Arcos» → «nos Arcos»; sem artigo, «em Vau». O
   artigo é o do começo do nome, maiúsculo ou não; o resto fica como veio. */
export const CONTRACAO_DO_EM = Object.freeze({ o: "no", a: "na", os: "nos", as: "nas" });
export function emOLugar(nome) {
  const n = txt(nome);
  if (!n) return "";
  const m = n.match(/^(o|a|os|as)\s+(\S.*)$/i);
  return m ? `${CONTRACAO_DO_EM[m[1].toLowerCase()]} ${m[2]}` : `em ${n}`;
}
/* o nome da troca que ninguém da cena tem → o nome, ou "" */
function nomeDaTrocaAusente(frase, cena) {
  if (typeof frase !== "string") return "";
  const m = frase.match(QUEM_NAO_ESTA.troca);
  if (!m) return "";
  const p = primeiro(m[1]);
  const pessoas = arr(lerCena(cena) ? lerCena(cena).pessoas : obj(cena) ? cena.pessoas : null);
  return pessoas.some((x) => obj(x) && txt(x.nome).split(/[\s,()]+/).some((w) => primeiro(w) === p)) ? "" : m[1];
}
/* 22/11 (a décima segunda sessão, T3, T4, T9): o nome é lido INTEIRO e decidido
   por quemONomeDiz (quem-esta-aqui.js) — «Ulric Coração-de-Ferro» não é o Ulric
   Olho-de-Corvo que está noutro lugar, e o primeiro nome que casa com quem está
   (a cena, e `presentes`: quem a tela põe em cena) é de quem está */
export function quemNaoEstaNaCena(frase, cena, ctx) {
  try {
    const c = obj(ctx) ? ctx : {};
    const nome = nomeAusenteNaFrase(frase, cena) || nomeDaTrocaAusente(frase, cena);
    if (!nome) return null;
    const p = primeiro(nome);
    if (arr(c.protegidos).some((x) => primeiro(x) === p)) return null;
    const dito = oNomeDito(frase, nome) || nome;
    const pessoas = arr(lerCena(cena) ? lerCena(cena).pessoas : obj(cena) ? cena.pessoas : null).filter(obj).map((x) => txt(x.nome));
    const r = quemONomeDiz(dito, {
      aqui: [...pessoas, ...arr(c.presentes).map((x) => (obj(x) ? txt(x.nome) : txt(x)))].filter(Boolean),
      longe: arr(c.ausentes).filter(obj),
      conhecidos: arr(c.conhecidos).map((x) => (obj(x) ? txt(x.nome) : txt(x))).filter(Boolean),
    });
    if (r.estado !== "longe") return null;
    return Object.freeze({ nome: txt(r.nome) || nome, onde: r.morto ? "" : txt(r.onde), morto: !!r.morto });
  } catch {
    return null;
  }
}
export function pautaDeQuemNaoEsta(a) {
  if (!obj(a) || !txt(a.nome)) return null;
  const Q = QUEM_NAO_ESTA;
  const onde = a.morto ? Q.morto : txt(a.onde) ? Q.onde.replace("{emOnde}", emOLugar(a.onde)) : "";
  return Object.freeze({
    acabou: [Q.acabou.replaceAll("{nome}", txt(a.nome)).replace("{onde}", onde)],
    /* o primeiro nome só: o veto é curto, e o pior caso da ficha cabe em 40% do teto da pauta */
    naoPode: [Q.naoPode.replace("{nome}", txt(a.nome).split(/[\s,()]+/).filter(Boolean)[0] || txt(a.nome))],
  });
}
/* ---------------- O PREÇO PERGUNTADO (22/11/2026) ----------------
   A décima primeira sessão (T2): «pergunto ao mercador do Martelo Dourado o que
   ele tem à venda e quanto custa» — a prosa disse «Chave sem fechadura
   conhecida, vinte», e o estoque dizia ◉ 39. O preço ia só na secção EM CENA,
   de prioridade baixa, que encolhe com a cena cheia. Quando a frase pergunta o
   preço (ou negocia) e nomeia uma banca da cena (pelo nome) ou uma coisa do
   estoque, os preços dela vão em ACABOU DE, como fato, e o veto em NÃO PODE.
   `bancas`: [{ nome, estoque: [{ nome, preco }] }] (o preço do herói, hoje).
   → { acabou, naoPode } ou null. */
export const O_PRECO_PERGUNTADO = Object.freeze({
  pergunta: /\b(quanto (?:custa|custam|sai|saem|e|vale|valem|quer|pede|cobra)|que preco|qual (?:o |e o )?preco|precos?|tem a venda|esta a venda|o que (?:ele |ela |voces? |vc )?(?:tem|vende|vendem))\b/,
  /* o regateio tem o fato dele (O_REGATEIO_NA_BANCA, com o preço novo): aqui é só a pergunta */
  /* as palavras do nome da banca que não a distinguem */
  vazias: Object.freeze(["o", "a", "os", "as", "do", "da", "de", "dos", "das", "e", "banca", "balcao", "loja", "tenda"]),
  teto: 5,
  acabou: "Perguntei o preço em {banca}: {lista}.",
  item: "{nome} ◉ {preco}",
  naoPode: "dizer, em {banca}, outro preço que não o perguntado ({lista})",
});
/* 22/11 (a décima segunda sessão, T34): «pergunto à vendedora do balcão de
   mantimentos quanto custa a ração de viagem e o odre de água» — a prosa disse
   «sai pelo justo», sem o número do painel. O balcão não é banca (não tem
   estoque): vira uma, com o nome da tabela, para a mesma pergunta de preço.
   `balcao`: [{ nome, preco }] (balcaoDeMantimentos, mercado.js) → banca | null */
export const O_BALCAO_COMO_BANCA = Object.freeze({ nome: "Balcão de mantimentos" });
export function oBalcaoComoBanca(balcao) {
  const estoque = arr(balcao).filter((x) => obj(x) && txt(x.nome) && Number.isFinite(Number(x.preco))).map((x) => ({ nome: txt(x.nome), preco: Number(x.preco) }));
  return estoque.length ? Object.freeze({ nome: O_BALCAO_COMO_BANCA.nome, estoque: Object.freeze(estoque) }) : null;
}
export function osPrecosDaPergunta(frase, bancas) {
  try {
    const P = O_PRECO_PERGUNTADO;
    const t = limpo(frase).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
    if (!t || !P.pergunta.test(t)) return null;
    const ws = ` ${t} `;
    const lista = arr(bancas).filter((b) => obj(b) && txt(b.nome) && arr(b.estoque).length);
    const pelaBanca = lista.find((b) => {
      const pal = limpo(b.nome).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !P.vazias.includes(w));
      return pal.length && pal.every((w) => ws.includes(` ${w} `));
    });
    const temNome = (it) => { const pal = limpo(txt(it.nome)).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 4); return pal.length && pal.some((w) => ws.includes(` ${w} `)); };
    const b = pelaBanca || lista.find((x) => arr(x.estoque).some((it) => obj(it) && temNome(it)));
    if (!b) return null;
    const est = arr(b.estoque).filter((it) => obj(it) && txt(it.nome) && Number.isFinite(Number(it.preco)));
    const pedidos = est.filter(temNome);
    const mostra = (pedidos.length ? pedidos : est).slice(0, P.teto);
    if (!mostra.length) return null;
    const dito = mostra.map((it) => P.item.replace("{nome}", txt(it.nome)).replace("{preco}", String(Math.round(Number(it.preco))))).join(", ");
    return Object.freeze({ acabou: [P.acabou.replace("{banca}", txt(b.nome)).replace("{lista}", dito)], naoPode: [P.naoPode.replace("{banca}", txt(b.nome)).replace("{lista}", dito)] });
  } catch {
    return null;
  }
}

/* ---------------- QUEM DA HISTÓRIA ESTÁ NOUTRO LUGAR (22/11/2026) ----------------
   A décima primeira sessão (T34, T47): Klaus, o rapaz das botas, que o sistema
   punha na Casa do Pistão, estava «no canto» do Pêndulo na prosa da chegada; e
   «Yolanda Hartley não se deixa convencer» num turno em que ninguém a chamou. O
   veto do ausente só ia quando a frase o chamava. A gente da história (a que os
   passos das quests e a abertura nomeiam) que o sistema sabe noutro lugar vai,
   em todo turno com cena, numa linha curta de NÃO PODE — no máximo `teto`
   nomes, pelo primeiro nome. `ausentes`: os de osAusentes ({ nome, onde });
   `daHistoria`: os nomes; `fora`: quem já tem o veto dele neste turno. */
/* 23/11 (a décima sétima sessão, frases 1 a 4): QUEM ESTÁ NOUTRO SÍTIO DAQUI. O
   ausente marcado `sitio` (osAusentes com o Mestre vivo: o elenco conhecido com
   posto noutro sítio desta cidade) entra mesmo fora da gente da história, e a
   linha diz ONDE ele está («Brannoc aparecer ou falar aqui: está na Feira») —
   no lugar de «noutro lugar». `letras`: o teto da linha com o sítio, que é o
   pior caso da linha de sempre (dois primeiros nomes de 12 letras: 74); passando
   dele, volta à de sempre — o pior caso da pauta não cresce.
   `naoPodeOnde`/`naoPodeOndes`: as duas formas com o sítio; `cada`: cada nome
   com o sítio dele. */
export const A_GENTE_DA_HISTORIA_LONGE = Object.freeze({
  naoPode: "{lista} aparecer ou falar aqui: está noutro lugar",
  naoPodeVarios: "{lista} aparecerem ou falarem aqui: estão noutro lugar",
  naoPodeOnde: "{lista} aparecer ou falar aqui: está {emOnde}",
  naoPodeOndes: "{lista} aparecerem ou falarem aqui: {cada}",
  cada: "{nome} {emOnde}",
  letras: 74,
  teto: 2,
});
/* 05/12 (Pacote AA, a 26.ª, Y5): `presentes` — quem a tela põe em cena (quem-esta-aqui.js#osPresentesDaCena) e a
   pessoa do passo que está aqui. «Astrid aparecer ou falar aqui: está noutro lugar» ia no turno em que a tela a
   mostrava e o DE FATO a punha a falar; e o homônimo noutro sítio de quem está à vista (o veto vai pelo primeiro
   nome) mordia quem está. Quem está nunca é dado como ausente (foraDeQuemEsta). */
export function pautaDosAusentesDaHistoria(ausentes, daHistoria, fora, presentes) {
  try {
    const G = A_GENTE_DA_HISTORIA_LONGE;
    if (Array.isArray(presentes) && presentes.length) ausentes = foraDeQuemEsta(arr(ausentes), presentes);
    const nomes = new Set(arr(daHistoria).map((n) => primeiro(obj(n) ? n.nome : n)).filter((w) => w.length >= 3));
    const jaVetado = new Set(arr(fora).map((n) => primeiro(obj(n) ? n.nome : n)).filter(Boolean));
    const longe = [];
    for (const a of arr(ausentes)) {
      if (!obj(a) || a.morto || !txt(a.nome)) continue;
      const p = primeiro(a.nome);
      if ((!nomes.has(p) && !a.sitio) || jaVetado.has(p) || longe.some((x) => primeiro(x.nome) === p)) continue;
      const dito = txt(a.nome).split(/[\s,()]+/).filter(Boolean)[0] || txt(a.nome);
      /* 15/12 (Pacote AR, a 33.ª): a linha diz o PRIMEIRO nome, e por ele responde quem está aqui («Mercy» longe, com
         «Mercy Quintus» na cena) — para o mesmo nome dito, quem está ganha: a linha não o dá como ausente */
      if (Array.isArray(presentes) && presentes.length && !semONomeDeQuemEsta([{ nome: dito }], presentes.map((x) => (obj(x) ? txt(x.nome) : txt(x)))).length) continue;
      longe.push({ nome: dito, onde: a.sitio ? txt(a.onde) : "" });
    }
    if (!longe.length) return null;
    const lista = longe.slice(0, G.teto);
    const e = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}` : xs[0]);
    const dito = e(lista.map((x) => x.nome));
    const deSempre = (lista.length > 1 ? G.naoPodeVarios : G.naoPode).replace("{lista}", dito);
    let linha = deSempre;
    if (lista.every((x) => x.onde)) {
      const comOnde = lista.length > 1
        ? G.naoPodeOndes.replace("{lista}", dito).replace("{cada}", e(lista.map((x) => G.cada.replace("{nome}", x.nome).replace("{emOnde}", emOLugar(x.onde)))))
        : G.naoPodeOnde.replace("{lista}", dito).replace("{emOnde}", emOLugar(lista[0].onde));
      if (comOnde.length <= Math.max(deSempre.length, G.letras)) linha = comOnde;
    }
    return Object.freeze({ acabou: [], naoPode: [linha] });
  } catch {
    return null;
  }
}
export function falaDeQuemNaoEsta(a) {
  if (!obj(a) || !txt(a.nome)) return "";
  const Q = QUEM_NAO_ESTA;
  const onde = a.morto ? Q.telaMorto : txt(a.onde) ? Q.telaOnde.replace("{emOnde}", emOLugar(a.onde)) : "";
  return Q.tela.replace("{nome}", txt(a.nome)).replace("{onde}", onde);
}

/* ---------------- O REGATEIO NA BANCA ----------------
   O regateio que rolou («regateio o cantil», «faz por 15») é a pechincha de
   sempre, com o dado que já caiu: `pechinchar` (comercio.js) com o d20 do
   jogador, o bônus e a dificuldade da régua — as mesmas quatro faixas
   (cedeu mais, aceitou baixar, não se mexeu, se ofendeu) e os mesmos
   PECHINCHA_GANHO/PECHINCHA_PERDA. Uma por banca por dia, como no botão.
   De quem: a banca cuja coisa a frase nomeia; senão o balcão de
   mantimentos, se a frase nomeia um mantimento que ele tem; senão a frase
   anterior (o preço perguntado antes). Sem coisa, nada (sem preço que
   dizer). `precoDepois(banca, item, ajuste)`: o preço com o ajuste, pela
   mesma conta do mercado do App; sem ela, o preço de agora × ajuste.
   → { id, registro: { dia, ajuste, texto, ok }, coisa, antes, preco, tela,
       pauta: { acabou, naoPode } } ou null. */
export const O_REGATEIO_NA_BANCA = Object.freeze({
  idDoBalcao: "balcao",
  mudou: "Regateei o preço: quem vende {texto}, e {coisa} sai agora a ◉ {preco} (era ◉ {antes}). Nada muda de mão até eu dizer que pago.",
  igual: "Regateei o preço: quem vende {texto}, e {coisa} continua a ◉ {preco}. Nada muda de mão até eu dizer que pago.",
  naoPode: "dar a {coisa} outro preço que não ◉ {preco}",
  telaMudou: "🤝 {coisa}: ◉ {antes} → ◉ {preco}.",
  telaIgual: "🤝 {coisa} continua a ◉ {preco}.",
  /* 21/11 (§23): O REGATEIO SEM DADO. Com quem deve ao herói (o favor, o
     companheiro, o sim já dado), a régua não rola (dispostoCede) — e o
     desconto não saía. Sai o degrau fixo que a tabela da pechincha já tem:
     «aceitou baixar», PECHINCHA_GANHO (comercio.js). Nunca o «cedeu mais»,
     que é do dado alto; nunca a ofensa, que é do dado baixo. */
  semDado: Object.freeze({ ok: true, ajuste: 1 - PECHINCHA_GANHO, texto: "aceitou baixar" }),
});
function coisaDoRegateio(frase, bancas, balcao) {
  const t = limpo(frase);
  if (!t.trim()) return null;
  for (const b of bancas) {
    for (const it of arr(b.estoque)) {
      if (obj(it) && txt(it.nome) && nomeiaACoisa(t, it.nome)) return { id: txt(b.id), banca: b, item: it, nome: it.nome, preco: num(Number(it.preco)) };
    }
  }
  for (const mt of MANTIMENTO_NA_FRASE) {
    if (!new RegExp(mt.rx.source).test(t)) continue;
    const p = balcao.find((x) => obj(x) && x.id === mt.id);
    if (p) return { id: O_REGATEIO_NA_BANCA.idDoBalcao, banca: null, item: p, nome: txt(p.nome), preco: num(Number(p.preco)) };
  }
  return null;
}
export function oRegateioNaBanca(frase, opcoes) {
  try {
    const o = obj(opcoes) ? opcoes : {};
    if (typeof frase !== "string" || !MOTIVO_PARA_NEGAR_DO_ALVO.preco.test(limpo(frase))) return null;
    const d20 = num(o.d20), bonus = num(o.bonus) || 0, dc = num(o.dc);
    const semDado = o.semDado === true;
    if (!semDado && (d20 == null || d20 < 1 || d20 > 20 || dc == null)) return null;
    const bancas = arr(o.bancas).filter((b) => obj(b) && txt(b.id));
    const balcao = arr(o.balcao).filter(obj);
    const alvo = coisaDoRegateio(frase, bancas, balcao) || coisaDoRegateio(txt(o.anterior), bancas, balcao);
    if (!alvo || !alvo.id || alvo.preco == null) return null;
    const ja = obj(o.pechinchas) ? o.pechinchas[alvo.id] : null;
    if (obj(ja) && ja.dia === o.dia) return null;
    /* o d20 que já caiu: a sorte devolve a face dele */
    const r = semDado ? O_REGATEIO_NA_BANCA.semDado : pechinchar({ bonus, dificuldade: dc, sorte: () => (d20 - 0.5) / 20 });
    const antes = alvo.preco;
    let preco = Math.max(1, Math.round(antes * r.ajuste));
    if (typeof o.precoDepois === "function") { try { const p = num(o.precoDepois(alvo.banca, alvo.item, r.ajuste)); if (p != null) preco = p; } catch { /* a conta de sempre */ } }
    const R = O_REGATEIO_NA_BANCA;
    const coisa = alvo.nome;
    const enche = (s) => s.replace("{coisa}", coisa).replace("{texto}", r.texto).replace("{preco}", String(preco)).replace("{antes}", String(antes));
    const mudou = preco !== antes;
    return Object.freeze({
      id: alvo.id,
      registro: Object.freeze({ dia: o.dia, ajuste: r.ajuste, texto: r.texto, ok: r.ok }),
      coisa, antes, preco,
      tela: enche(mudou ? R.telaMudou : R.telaIgual),
      pauta: Object.freeze({ acabou: [enche(mudou ? R.mudou : R.igual)], naoPode: [enche(R.naoPode)] }),
    });
  } catch {
    return null;
  }
}

/* O balcão de mantimentos com a pechincha do dia (a mesma conta da linha
   acima: preço × ajuste, arredondado, nunca menos de 1). Sem registro de
   hoje, o MESMO balcão (a mesma lista). */
export function balcaoComPechincha(balcao, registro, dia) {
  const b = arr(balcao);
  if (!obj(registro) || registro.dia !== dia || !num(registro.ajuste) || registro.ajuste === 1) return balcao;
  return b.map((x) => (obj(x) && num(Number(x.preco)) != null ? { ...x, preco: Math.max(1, Math.round(Number(x.preco) * registro.ajuste)) } : x));
}

/* ---------------- O NOME DO ACHADO (21/11/2026, sessão 7 do Mestre vivo) ----------------
   O turno 47 da sétima sessão: o sistema pôs na bolsa «🌿 Erva Amarga, 🌿
   Erva Amarga», e a linha que anunciava o achado ao Narrador dizia só «2
   componente(s) de ofício» — a prosa contou «dois runas de mina». A linha do
   achado leva agora o nome exato do que entrou, contado («2× Erva Amarga»),
   no mesmo canal de um turno (nunca bloco estático). `extras`: os nomes
   como a tela os mostra (com ou sem o ícone na frente). "" sem nenhum. */
export const O_NOME_DO_ACHADO = Object.freeze({
  linha: "Entrou na minha bolsa, com estes nomes: {lista}. Use estes nomes, e nenhum outro.",
  vezes: "{n}× {nome}",
  maximo: 6,
});
export function nomesDoAchado(extras) {
  try {
    const conta = new Map();
    for (const x of arr(extras)) {
      const n = txt(x).replace(/^[^\p{L}\p{N}]+/u, "").trim();
      if (n) conta.set(n, (conta.get(n) || 0) + 1);
    }
    if (!conta.size) return "";
    const N = O_NOME_DO_ACHADO;
    const lista = [...conta].slice(0, N.maximo).map(([nome, n]) => (n > 1 ? N.vezes.replace("{n}", String(n)).replace("{nome}", nome) : nome));
    return N.linha.replace("{lista}", lista.join(", "));
  } catch {
    return "";
  }
}

/* ---------------- A PROCURA NA COISA DE ALGUÉM ----------------
   O nome logo depois de «de/da/do», com uma coisa antes («os cestos da banca
   de Isolde», «a bolsa do Doran»), é o dono, não quem se procura. Ficam as
   palavras que fazem do «de» uma procura de gente («sinais de», «notícias
   de», «o paradeiro de»). */
export const A_PROCURA_NA_COISA = Object.freeze({
  deProcura: Object.freeze(["sinal", "sinais", "rastro", "rastros", "pista", "pistas", "noticia", "noticias", "paradeiro", "atras", "cheiro",
    "marca", "marcas", "pegada", "pegadas", "sombra", "vestigio", "vestigios", "procura", "busca"]),
});
export function procuraNaCoisaDeAlguem(frase, nome) {
  try {
    const t = limpo(frase), n = primeiro(nome);
    if (!t || !n) return false;
    const i = t.search(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`));
    if (i < 0) return false;
    const m = t.slice(0, i).match(/\b([a-z]+)\s+d[aeo]s?\s+$/);
    return !!m && !A_PROCURA_NA_COISA.deProcura.includes(m[1]);
  } catch {
    return false;
  }
}
