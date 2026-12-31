/* A SALA A DOIS — AS TELAS (pacote ST, 18/12/2026)

   src/painel-sala.jsx e src/pecas-da-sala.jsx contra formas.md §«SA»,
   desenhados em Node: cada estado desenha o que a forma diz, na ordem dela;
   quem entrou nunca lê cobrança; «Começar» só para quem abriu e só com as
   duas fichas prontas; o veredito (o preço) antes de sair e de seguir sem;
   o código é lido como texto e as peças são enfeite; nenhuma tela chama
   rede, lê o armazenamento ou conhece o transporte; nenhuma cor literal. */
import { aSalaEmNode, lerSrc } from "./sala-no-node.mjs";
import { PROIBIDO_NA_FOLHA, semComentarios } from "./casa-no-node.mjs";
import * as S from "../src/a-sala-na-tela.js";
import * as SALA from "../src/sala.js";
import { T, FOLHA_DA_CASA, MEDIDAS_DA_SALA, CSS_DA_SALA } from "../src/estilo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const { R, h, desenha, leia } = await aSalaEmNode();
const P = R.PAINEL, Q = R.PECAS;
const W = S.PALAVRAS_DA_SALA;
const AGORA = Date.UTC(2026, 11, 18, 17, 0);
const BR = -180;
const PRAZO = 20000;
const FECHA = AGORA + 24 * 3600e3 + 32 * 60e3;
const AMBAR = "background:" + T.amber;
const ambares = (html) => html.split(AMBAR).length - 1;
const ordem = (txt, partes) => { let i = 0; for (const p of partes) { const j = txt.indexOf(p, i); if (j < 0) return false; i = j + p.length; } return true; };
const lidoTudo = [];
const leiaE = (el) => { const x = leia(el); lidoTudo.push(x); return x; };

/* acha, numa árvore de elementos devolvida por um componente sem ganchos, o primeiro elemento cujo tipo tem o nome dado */
const acha = (no, nome) => {
  if (!no || typeof no !== "object") return null;
  if (Array.isArray(no)) { for (const x of no) { const r = acha(x, nome); if (r) return r; } return null; }
  if (no.type && (no.type.name === nome)) return no;
  return no.props ? acha(no.props.children, nome) : null;
};

const fLia = { nome: "Lia da Ponte", raca: "Humano", classe: "Ladino", nivel: 2, sexo: "mulher" };
const fBento = { nome: "Bento do Vau", raca: "Humano", classe: "Caçador", nivel: 2, sexo: "homem" };
const sala = (outro, fichaOutro, fichaMinha = fLia) => {
  let s = SALA.criarSala({ codigo: "LPBJ2C", anfitriao: "lia", nome: "Lia" });
  if (fichaMinha) s = SALA.sentarFicha(s, "lia", fichaMinha);
  if (outro) { s = SALA.sentarNaSala(s, { id: "bento", nome: "Bento" }).sala; if (fichaOutro) s = SALA.sentarFicha(s, "bento", fichaOutro); }
  return s;
};

sec("1 · a folha «Jogar a dois» (A3, A4)");
{
  const folha = (x) => h(P.PainelJogarADois, { agora: AGORA, fusoMin: BR, ...x });
  let html = desenha(folha({ codigo: "" }));
  let tx = leiaE(folha({ codigo: "" }));
  t("A3 · a ordem: cabeçalho, frase, o código, a graça, quem abre", ordem(tx, ["A CASA", "Voltar", "JOGAR A DOIS", W.folhaFrase, "TENHO UM CÓDIGO", "O CÓDIGO DA SALA", "Entrar na sala", W.entrarRazao, W.entrarGratis, "ABRIR UMA MESA", W.abrirFrase, "Abrir uma mesa", W.abrirNota]), tx);
  t("A3 · o convite «ABC·234» no campo", html.includes('placeholder="ABC·234"'));
  t("A3 · «Entrar na sala» impedido: aria-disabled, tracejado, a razão ligada", /aria-disabled="true"[^>]*aria-describedby="[^"]+"/.test(html) && /dashed/.test(html));
  t("A3 · nenhum âmbar aceso no vazio", ambares(html) === 0);
  t("A3 · na mesa 460; no celular 359", html.includes(`width:${FOLHA_DA_CASA.larguras.uma}px`) && desenha(folha({ telefone: true })).includes(`width:${FOLHA_DA_CASA.larguras.celular}px`));
  html = desenha(folha({ codigo: "LPBJ2C" }));
  t("A4·1 · escrito: um âmbar, e o campo mostra «LPB·J2C»", ambares(html) === 1 && html.includes('value="LPB·J2C"'));
  tx = leiaE(folha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: AGORA - 5000 }));
  t("A4·2 · «Batendo à porta…», a nota, «Trocar o código»", ordem(tx, ["Batendo à porta…", W.batendoNota, "Trocar o código"]) && !tx.includes("ABRIR UMA MESA"));
  tx = leiaE(folha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: AGORA - 34000 }));
  t("A4·3 · «Ninguém respondeu…», «Batendo há 34 s», «Trocar o código», «Voltar» para de bater", ordem(tx, [W.ninguemRespondeu, W.ninguemRespondeuNota, "Batendo há", "34 s", "Trocar o código", W.voltarParaDeBater]), tx);
  t("A4·3 · a frase é anunciada (status)", /role="status"[^>]*>.*Ninguém respondeu/.test(desenha(folha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: AGORA - 34000 }))));
  html = desenha(folha({ codigo: "LPBJ2C", fase: "cheia" }));
  t("A4·4 · cheia: o campo em erro (aria-invalid) e a frase em alerta, ligada ao campo", /aria-invalid="true"/.test(html) && /role="alert"/.test(html) && /aria-describedby="[^"]*-erro"/.test(html) && leia(folha({ codigo: "LPBJ2C", fase: "cheia" })).includes(W.salaCheiaNota));
  html = desenha(folha({ codigo: "", cobranca: true, podeAbrir: false }));
  tx = leia(folha({ codigo: "", cobranca: true, podeAbrir: false }));
  t("A4·5 · sem assinatura: a seção sobe, o recibo «A ASSINATURA», a caixa do preço VAZIA", ordem(tx, ["ABRIR UMA MESA", W.abrirSemAssinatura, "A ASSINATURA", "A sala a dois", "você abre a mesa", "Turnos por dia", "100", "o preço", "por mês", "Ver a assinatura", W.verAssinaturaNota, "TENHO UM CÓDIGO"]), tx);
  t("A4·5 · nenhum preço escrito (nada de R$, nada de número com vírgula)", !/R\$|\d+,\d\d/.test(tx) && /data-lugar-do-preco/.test(html));
  t("A4·5 · «Ver a assinatura» é secundário: nenhum âmbar", ambares(html) === 0);
  html = desenha(folha({ codigo: "", lembrada: { codigo: "LPBJ2C", fechaEm: FECHA } }));
  tx = leiaE(folha({ codigo: "", lembrada: { codigo: "LPBJ2C", fechaEm: FECHA } }));
  t("A4·6 · «VOCÊ TEM UM LUGAR», a sala, a hora, «VOLTAR À SALA» em âmbar, «ou», «OUTRO CÓDIGO», o preço de trocar", ordem(tx, ["VOCÊ TEM UM LUGAR", "Sala", "LPB·J2C", "Aberta até", "amanhã às 14:32", "Voltar à sala", W.lugarGuardado, "OUTRO CÓDIGO", W.outraSalaSolta]) && ambares(html) === 1, tx);
  /* o campo devolve o código lido, nunca o texto cru; e Enter só entra com seis letras */
  const recebidos = [];
  const entrou = [];
  const ids = { rotulo: "r", campo: "c", erro: "e", outro: "o" };
  const arvore = P.CorpoDeJogarADois({ vista: S.vistaDaFolha({ codigo: "LPB", agora: AGORA }), ids, aoMudarCodigo: (c) => recebidos.push(c), aoEntrar: (c) => entrou.push(c) });
  const campo = acha(arvore, "CampoDePapel");
  campo.props.aoMudar("A sala é lpb·j2c, vem");
  campo.props.aoMudar("lp b");
  campo.props.aoEnter();
  t("o que se cola vira o código; o que se digita, o meio dele", recebidos.join("|") === "LPBJ2C|LPB", recebidos.join("|"));
  t("Enter com o código incompleto não bate à porta", entrou.length === 0);
  const cheio = P.CorpoDeJogarADois({ vista: S.vistaDaFolha({ codigo: "LPBJ2C", agora: AGORA }), ids, aoEntrar: (c) => entrou.push(c) });
  acha(cheio, "CampoDePapel").props.aoEnter();
  t("Enter com seis letras entra com o código", entrou.join("|") === "LPBJ2C");
  t("o campo é o CampoDePapel da casa, de texto (não e-mail)", campo.props.tipo === "texto" && /type="text"/.test(desenha(folha({ codigo: "" }))));
}

sec("2 · o saguão (B1 a B4)");
{
  const sag = (x) => h(P.PainelSaguao, { agora: AGORA, fusoMin: BR, fechaEm: FECHA, ...x });
  let html = desenha(sag({ sala: sala(false), eu: "lia" }));
  let tx = leiaE(sag({ sala: sala(false), eu: "lia" }));
  t("B1 · «A mesa está aberta», a frase, os dois lugares, o código, o que falta, o botão impedido", ordem(tx, ["A SALA A DOIS", "A mesa está aberta", W.abertaFrase, "O SEU LUGAR", "VOCÊ", "Lia da Ponte", "Humana, ladina · nível 2", "Ficha pronta.", "L de Lobo · P de Ponte · B de Barco", "Copiar o código", "A sala fica aberta até amanhã às 14:32.", "O OUTRO LUGAR", "lugar vago", "Esperando quem tem o código", "O QUE FALTA PARA COMEÇAR", "Começar a aventura", W.comecarRazaoVago, "Sair da sala", W.sairFechaVago]), tx);
  t("B1 · nenhum âmbar: começar está impedido", ambares(html) === 0 && /aria-disabled="true"/.test(html));
  t("B1 · o código lido como texto; as peças são enfeite", html.includes('aria-label="Código da sala: L, P, B, J, 2, C"') && (html.match(/aria-hidden="true" data-peca-de-letra/g) || []).length === 6);
  t("B1 · a carta do herói é imagem escondida do leitor (o nome vem fora dela)", /aria-hidden="true" class="tv-sala-vira"/.test(html));
  t("B1 · o copiar tem alvo de 44 e a nota é anunciada", html.includes(`min-height:${MEDIDAS_DA_SALA.alvo.copiar}px`) && /role="status"[^>]*>A sala fica aberta/.test(html));
  html = desenha(sag({ sala: sala(true, fBento), eu: "lia", copiadoEm: AGORA - 1000 }));
  tx = leiaE(sag({ sala: sala(true, fBento), eu: "lia", copiadoEm: AGORA - 1000 }));
  t("B2 · «A mesa está completa», «SUA DUPLA», «Copiado», «COMEÇAR A AVENTURA» em âmbar", ordem(tx, ["A mesa está completa", W.completaFraseAbriu, "Copiado", W.copiadoFrase, "SUA DUPLA", "Bento do Vau", "O herói de Bento do Vau", "pronto", "Começar a aventura", W.comecarNota, W.sairFechaParaOsDois]) && ambares(html) === 1, tx);
  t("B2 · a etiqueta da dupla lê-se com o nome: «Bento do Vau, sua dupla, ligada»", html.includes('aria-label="Bento do Vau, sua dupla, ligada"'));
  tx = leiaE(sag({ sala: sala(true, null), eu: "lia" }));
  t("o outro montando: «Bento sentou à mesa», a carta de costas, «Falta o herói de Bento.»", ordem(tx, ["Bento sentou à mesa", "Entrou. Está montando o herói.", "Falta o herói de Bento."]) && /data-costas/.test(desenha(sag({ sala: sala(true, null), eu: "lia" }))), tx);
  html = desenha(sag({ sala: sala(true, null), eu: "bento", telefone: true }));
  tx = leiaE(sag({ sala: sala(true, null), eu: "bento", telefone: true }));
  t("B3 · quem entrou (375): «Você sentou à mesa», «MONTAR O MEU HERÓI» em âmbar, «de graça»", ordem(tx, ["Você sentou à mesa", W.voceSentouFrase, "Copiar o código", "O SEU LUGAR", "Monte o seu herói.", "O OUTRO LUGAR", "SUA DUPLA", "Lia da Ponte", "Montar o meu herói", W.montarNota, "Sair da sala", W.sairSolta]) && ambares(html) === 1, tx);
  t("B3 · no celular a carta desce a 72 %", html.includes(`width:${Math.round(MEDIDAS_DA_SALA.lugar.carta.largura * MEDIDAS_DA_SALA.lugar.celular)}px`));
  html = desenha(sag({ sala: sala(true, fBento), eu: "bento", telefone: true }));
  tx = leiaE(sag({ sala: sala(true, fBento), eu: "bento", telefone: true }));
  t("B4 · quem entrou e está pronto: «Esperando Lia da Ponte começar» impedido, sem âmbar", tx.includes("Esperando Lia da Ponte começar") && tx.includes("É Lia da Ponte quem abre a aventura. Você não precisa fazer nada.") && ambares(html) === 0);
  /* «Começar» aceso SÓ para quem abriu, SÓ com as duas prontas — em toda combinação */
  const casos = [];
  for (const eu of ["lia", "bento"]) for (const outro of [false, true]) for (const fo of [null, fBento]) for (const fm of [null, fLia]) {
    if (!outro && eu === "bento") continue;
    const html2 = desenha(sag({ sala: sala(outro, fo, fm), eu }));
    const aceso = new RegExp(`${AMBAR}[^>]*>Começar a aventura<`).test(html2);
    casos.push({ eu, outro, fo: !!fo, fm: !!fm, aceso, devia: eu === "lia" && outro && !!fo && !!fm });
  }
  t(`«Começar» aceso só para quem abriu e com as duas prontas (${casos.length} combinações)`, casos.every((c) => c.aceso === c.devia), JSON.stringify(casos.filter((c) => c.aceso !== c.devia)));
  t("um âmbar por tela, no saguão inteiro", casos.every((c) => true) && [sala(false), sala(true, null), sala(true, fBento)].every((s) => ["lia", "bento"].every((eu) => ambares(desenha(sag({ sala: s, eu }))) <= 1)));
}

sec("3 · sair: o veredito antes do clique (B5)");
{
  const sai = (x) => h(P.PainelSairDaSala, { agora: AGORA, fusoMin: BR, fechaEm: FECHA, codigo: "LPBJ2C", dupla: { nome: "Bento" }, eu: { nome: "Lia", sexo: "mulher" }, ...x });
  let html = desenha(sai({ souQuemAbriu: true, andando: false }));
  let tx = leiaE(sai({ souQuemAbriu: true, andando: false }));
  t("1 · «FECHAR A SALA?»: a frase, as três linhas, Perigo «Fechar a sala», «Continuar na sala»", ordem(tx, ["A SALA A DOIS", "Voltar", "FECHAR A SALA?", W.fecharFrase, "O código LPB·J2C", "deixa de valer", "Bento", "volta ao menu", "O mundo desta sala", "não fica guardado", "Fechar a sala", "Continuar na sala"]), tx);
  t("1 · o botão é o Perigo (o aro de lacre)", html.includes(`solid ${T.lacreLume}`));
  t("as folhas têm 359", html.includes(`width:${FOLHA_DA_CASA.larguras.celular}px`));
  tx = leiaE(sai({ souQuemAbriu: false, andando: false }));
  t("2 · «SAIR DA SALA?»: solta o lugar, o mesmo código, a campanha solo intacta", ordem(tx, ["SAIR DA SALA?", W.sairFrase, "O seu lugar", "fica vago", "Para voltar", "o mesmo código", "A sua campanha solo", "intacta", "Sair da sala", "Continuar na sala"]));
  tx = leiaE(sai({ souQuemAbriu: true, andando: true }));
  t("3 · «LEVANTAR DA MESA?» de quem abriu", ordem(tx, ["LEVANTAR DA MESA?", "A mesa para para Bento até você voltar.", "A campanha", "guardada neste aparelho", "A sala", "aberta até amanhã às 14:32", "Bento", "lê que a mesa parou", "Voltar ao menu", "Continuar jogando"]), tx);
  tx = leiaE(sai({ souQuemAbriu: false, andando: true, dupla: { nome: "Lia" }, eu: { nome: "Bento", sexo: "homem" } }));
  t("4 · «LEVANTAR DA MESA?» de quem entrou", ordem(tx, ["LEVANTAR DA MESA?", "Lia continua jogando. Bento fica parado até você voltar.", "O seu lugar", "guardado até amanhã às 14:32", "A sua campanha solo", "intacta", "Voltar ao menu", "Continuar jogando"]), tx);
  const perigos = [[true, false], [false, false], [true, true], [false, true]].map(([a, b]) => desenha(sai({ souQuemAbriu: a, andando: b })).includes(`solid ${T.lacreLume}`));
  t("só a primeira é Perigo", perigos.join("|") === "true|false|false|false");
  t("nenhuma das quatro acende âmbar", [[true, false], [false, false], [true, true], [false, true]].every(([a, b]) => ambares(desenha(sai({ souQuemAbriu: a, andando: b }))) === 0));
}

sec("4 · o pé em sala (C, D, E2)");
{
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  const pe = (entrada, x) => h(P.PeEmSala, { entrada, ...x });
  const bento = (x) => ({ nome: "Bento", sexo: "homem", presenca: pres({ visto: AGORA - 1000 }), ...x });
  let tx = leiaE(pe({ eu: { acao: "Sigo as pegadas até a cerca, sem pisar nelas." }, dupla: bento({ escrevendo: true }), souQuemAbriu: true }));
  let html = desenha(pe({ eu: { acao: "Sigo as pegadas até a cerca, sem pisar nelas." }, dupla: bento({ escrevendo: true }), souQuemAbriu: true }, { aoReescrever: () => {} }));
  t("C1 · NESTE TURNO, o cabeçalho, a sua fala, a linha da dupla", ordem(tx, ["NESTE TURNO", "O turno sai quando os dois escreverem.", "VOCÊ", "Sigo as pegadas", "Bento", "está escrevendo…"]), tx);
  t("C1 · «reescrever» só na sua, com alvo de 44", (html.match(/>reescrever</g) || []).length === 1 && html.includes(`min-height:${MEDIDAS_DA_SALA.alvo.reescrever}px`));
  t("C1 · a troca de estado é região viva; o contador não", /aria-live="polite"[^>]*>Bento está escrevendo…</.test(html));
  html = desenha(pe({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: AGORA - 45000 }) }), souQuemAbriu: true }));
  t("D1 · a região viva diz «Bento sem resposta», sem os 45 s", /aria-live="polite"[^>]*>Bento sem resposta</.test(html));
  tx = leiaE(pe({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: AGORA - 45000 }) }), souQuemAbriu: true }));
  t("D1 · «Seguir sem Bento» com o preço NA MESMA proposta, antes do toque, e a nota", ordem(tx, ["O turno espera por Bento.", "sem resposta há 45 s", "Seguir sem Bento", "Bento fica parado neste turno. O turno sai só com a sua ação.", "Se Bento voltar antes do seu toque, o turno volta a esperar por ele."]), tx);
  t("D1 · «seguir sem» não é âmbar", ambares(html) === 0);
  tx = leiaE(pe({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: AGORA - 45000 }) }), souQuemAbriu: false }));
  t("quem entrou nunca vê «seguir sem»: lê que a mesa parou", !tx.includes("Seguir sem") && tx.includes("A MESA PAROU"));
  html = desenha(pe({ eu: {}, dupla: { nome: "Lia", sexo: "mulher", presenca: pres({ visto: AGORA - 80000 }) }, souQuemAbriu: false }, { telefone: true }));
  tx = leiaE(pe({ eu: {}, dupla: { nome: "Lia", sexo: "mulher", presenca: pres({ visto: AGORA - 80000 }) }, souQuemAbriu: false }));
  t("D3 · «A MESA PAROU», o porquê, o que fazer, «Voltar ao menu» com preço, o Diário e o Códex", ordem(tx, ["A MESA PAROU", "Lia não responde há 1 min 20 s. Sem ela a história não anda", "Quando Lia voltar, a mesa continua daqui, sozinha.", "Voltar ao menu", W.mesaParouSairPreco, "O Diário", "O Códex"]), tx);
  t("D3 · anuncia uma vez (o título), sem véu e sem tomar o foco", /<h2 role="status"/.test(html) && !/aria-modal|data-casa="aberta"/.test(html) && !/tabindex="-1"/.test(html));
  t("D3 · o contador não está na região viva", !/role="status"[^>]*>[^<]*há /.test(html));
  tx = leiaE(pe({ eu: {}, dupla: { nome: "Lia", sexo: "mulher", presenca: pres({ visto: AGORA - 400000, saiuEm: AGORA - 180000 }) }, souQuemAbriu: false }));
  t("D4 · «Lia saiu da mesa.» e «Esperando há 3 min.»", tx.includes("Lia saiu da mesa. Sem ela") && tx.includes("Esperando há 3 min."));
  tx = leiaE(pe({ eu: { acao: "Sigo as pegadas." }, dupla: bento({ decidindo: "comprar uma corda" }), souQuemAbriu: false }));
  html = desenha(pe({ eu: { acao: "Sigo as pegadas." }, dupla: bento({ decidindo: "comprar uma corda" }), souQuemAbriu: false }));
  t("E2 · o cartão do outro é uma linha SEM BOTÃO: «Bento está decidindo: comprar uma corda»", ordem(tx, ["O turno sai quando Bento decidir. O cartão é só dele.", "Bento", "está decidindo:", "comprar uma corda"]) && !/>COMPRAR<|>Comprar</.test(html) && (html.match(/<button/g) || []).length === 0, tx);
  tx = leiaE(pe({ eu: {}, dupla: bento({ acao: "Pergunto ao pastor quem passou por aqui ontem." }), souQuemAbriu: true }, { children: h("div", { "data-pe-de-sempre": "sim" }, "O que você faz?") }));
  t("C2 · você não escreveu: a fala da dupla por cima, e então o pé de sempre", ordem(tx, ["Bento", "Pergunto ao pastor quem passou por aqui ontem.", "O que você faz?"]));
  t("C3·2 · os dois escreveram: a nota do Mestre", leiaE(pe({ turnoSaiu: "osDois" })).includes("As duas falas saíram. O Mestre escreve o turno."));
  t("null: o pé de sempre, sem estourar", leia(pe(null, { children: h("span", null, "pena") })).includes("pena"));
}

sec("5 · a luta a dois (F1, F1b, F3) e a recusa (E3)");
{
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  let tx = leiaE(h(P.TiraDaRodada, { entrada: { vezDe: "dupla", eu: { acao: "Ataco o Rato Gigante 1 com a adaga." }, dupla: { nome: "Bento", sexo: "homem", presenca: pres({ visto: AGORA - 1000 }) }, souQuemAbriu: true } }));
  t("F1 · «A VEZ DE BENTO», a frase, as duas falas", ordem(tx, ["A VEZ DE BENTO", "Bento escolhe no aparelho dele. A rodada sai quando ele escolher.", "VOCÊ", "Ataco o Rato Gigante 1 com a adaga.", "Bento", "está escolhendo…"]), tx);
  const html = desenha(h(P.TiraDaRodada, { entrada: { vezDe: "dupla", eu: { acao: "x" }, dupla: { nome: "Bento", presenca: pres({ visto: AGORA - 30000 }) }, souQuemAbriu: true } }));
  tx = leiaE(h(P.TiraDaRodada, { entrada: { vezDe: "dupla", eu: { acao: "x" }, dupla: { nome: "Bento", presenca: pres({ visto: AGORA - 30000 }) }, souQuemAbriu: true } }));
  t("F1b · «Seguir sem Bento» com a guarda dita antes", ordem(tx, ["A VEZ DE BENTO", "sem resposta há 30 s", "Seguir sem Bento", "Bento fica em guarda nesta rodada: não ataca, e se defende."]), tx);
  t("F1b · a tira tem 112 de mínimo", html.includes(`min-height:${MEDIDAS_DA_SALA.tira.altoMin}px`));
  t("F2 · a sua vez: sem tira", desenha(h(P.TiraDaRodada, { entrada: { vezDe: "eu" } })) === "");
  t("F3 · a nota da guarda", leiaE(h(P.NotaEmGuarda, { nome: "Bento" })) === "Bento não escolheu nesta rodada: ficou em guarda.");
  tx = leiaE(h(P.RecusaNaPagina, { falas: [{ nome: "Bento", texto: "Vamos ao porto antes que escureça." }, { nome: "Lia", texto: "Eu fico: ainda não terminei com o pastor." }], oQue: "A ida ao porto não aconteceu", nome: "Lia", escreveu: "fica" }));
  t("E3 · as duas falas com o nome à frente, na ordem, e a nota do Mestre", ordem(tx, ["Bento", "Vamos ao porto", "Lia", "Eu fico", "A ida ao porto não aconteceu: Lia escreveu que fica. A mesa anda junta."]), tx);
  t("E1 · «Só você vê este cartão. Lia lê que você está decidindo.»", leiaE(h(P.NotaDoCartaoDoDono, { nomeDaDupla: "Lia" })) === "Só você vê este cartão. Lia lê que você está decidindo.");
}

sec("6 · as peças (§2)");
{
  const ch = (estado, sobre) => desenha(h(Q.ChamaDeQuemJoga, { estado, sobre }));
  t("a chama tem três FORMAS (não só três cores)", ch("acesa").includes('class="tv-sala-respira"') && !ch("fraca").includes("tv-sala-respira") && ch("apagada").includes('fill="none"') && ch("acesa") !== ch("fraca"));
  t("sobre o feltro e sobre a página, cores diferentes, todas de tabela", ch("acesa", "feltro") !== ch("acesa", "pagina") && ch("acesa", "pagina").includes(T.brasaNoPergaminho));
  t("a chama com rótulo é imagem com nome; sem rótulo, enfeite", desenha(h(Q.ChamaDeQuemJoga, { rotulo: "ligado" })).includes('role="img" aria-label="ligado"') && ch("acesa").includes('aria-hidden="true"'));
  t("só a acesa respira (e o respiro tem saída em movimento reduzido)", /prefers-reduced-motion: reduce\)\{[^}]*\.tv-sala-respira/.test(CSS_DA_SALA));
  t("a etiqueta: «VOCÊ», «SUA DUPLA» com a chama, «EM GUARDA» com o escudo", leia(h(Q.EtiquetaDeQuemJoga, { tipo: "voce" })) === "VOCÊ" && desenha(h(Q.EtiquetaDeQuemJoga, { tipo: "dupla", nome: "Lia" })).includes("data-chama") && leia(h(Q.EtiquetaDeQuemJoga, { tipo: "guarda" })) === "EM GUARDA");
  t("a etiqueta tem 22 de altura", desenha(h(Q.EtiquetaDeQuemJoga, {})).includes(`height:${MEDIDAS_DA_SALA.etiqueta.alto}px`));
  t("a peça de letra: 52 × 60 na mesa, 44 × 52 no celular", desenha(h(Q.PecaDeLetra, { letra: "L" })).includes("width:52px;height:60px") && desenha(h(Q.PecaDeLetra, { letra: "L", tamanho: "celular" })).includes("width:44px;height:52px"));
  t("o código: 370 na mesa, 304 no celular; null sem código", desenha(h(Q.CodigoDaSala, { codigo: "LPBJ2C" })).includes("width:370px") && desenha(h(Q.CodigoDaSala, { codigo: "LPBJ2C", tamanho: "celular" })).includes("width:304px") && desenha(h(Q.CodigoDaSala, { codigo: "x" })) === "");
  const fala = (q, x) => h(Q.FalaAEspera, { fala: S.falaAEspera(q), ...x });
  t("a fala: a coluna do nome com 44 de mínimo e 28 de altura", desenha(fala({ nome: "Bento", escrevendo: true })).includes(`min-width:${MEDIDAS_DA_SALA.fala.colunaDoNome}px`) && desenha(fala({ nome: "Bento" })).includes(`min-height:${MEDIDAS_DA_SALA.fala.alto}px`));
  t("a fala no celular corta em duas linhas e o toque abre", /aria-expanded="false"/.test(desenha(fala({ nome: "Bento", acao: "Uma fala longa" }, { telefone: true }))) && /-webkit-line-clamp:2/i.test(desenha(fala({ nome: "Bento", acao: "Uma fala longa" }, { telefone: true }))));
  t("os três lugares: tracejado, de costas, virado", /data-vago/.test(desenha(h(Q.LugarAMesa, { lugar: { estado: "vago", lado: "outro", rotulo: "O OUTRO LUGAR", linha: "x" } }))) && /data-costas/.test(desenha(h(Q.LugarAMesa, { lugar: { estado: "entrou", lado: "outro", rotulo: "O OUTRO LUGAR", linha: "x" } }))));
  t("o lugar tem 220 de largura e a carta 180 × 252", desenha(h(Q.LugarAMesa, { lugar: { estado: "entrou", lado: "seu", rotulo: "x", linha: "x" } })).includes(`width:${MEDIDAS_DA_SALA.lugar.largura}px`) && desenha(h(Q.LugarAMesa, { lugar: { estado: "entrou", lado: "seu", rotulo: "x", linha: "x" } })).includes("width:180px;height:252px"));
  const porta = (x) => h(Q.PortaDaSala, { porta: S.aPortaDaSala(x) });
  t("A1 · a porta lembrada: «A SEGUNDA CADEIRA», «Voltar à sala LPB·J2C», a nota", ordem(leiaE(porta({ lembrada: { codigo: "LPBJ2C", fechaEm: FECHA }, agora: AGORA, fusoMin: BR })), ["A SEGUNDA CADEIRA", "Voltar à sala LPB·J2C", "O seu lugar está guardado. A sala fica aberta até amanhã às 14:32."]));
  t("A2 · a porta no celular: «Jogar a dois», alvo de 44", leiaE(h(Q.PortaDaSala, { porta: S.aPortaDaSala({}), telefone: true })) === "Jogar a dois" && desenha(h(Q.PortaDaSala, { porta: S.aPortaDaSala({}), telefone: true })).includes(`min-height:${MEDIDAS_DA_SALA.alvo.porta}px`));
  t("o nome à frente da fala na página", leia(h(Q.NomeDaFala, { nome: "Lia" })) === "Lia" && desenha(h(Q.NomeDaFala, { nome: "" })) === "");
  t("null em toda peça: nada, sem estourar", desenha(h(Q.FalaAEspera, { fala: null })) === "" && desenha(h(Q.LugarAMesa, { lugar: null })) === "" && desenha(h(Q.PortaDaSala, { porta: null })) === "");
  t("o estilo da sala se desenha", desenha(h(Q.EstiloDaSala)).includes("tvSalaRespira"));
}

sec("6b · a sala à vista na mesa e na luta (SA-H)");
{
  const sala = { eu: "Bento", dupla: { nome: "Lia", chama: "acesa" }, vezDe: "eu", legenda: W.suaVez, guardas: ["Bento"], nota: "" };
  const eu = { nome: "Bento", vida: 20, vidaMax: 25 }, lia = { nome: "Lia", vida: 9, vidaMax: 18, deJogador: true }, nim = { nome: "Nim", vida: 5, vidaMax: 5 };
  const com = (c) => ({ ...c, etiqueta: S.etiquetaDe(sala, c.nome) });
  const etiquetas = (html) => (html.match(/data-etiqueta="\w+"/g) || []).map((x) => x.slice(15, -1)).join();
  const col = (f) => desenha(h(R.MESA.ColunaDoGrupo, { heroi: f(eu), companheiros: [f(lia), f(nim)] }));
  t("§9 · O GRUPO: «VOCÊ» na primeira, «SUA DUPLA» com a chama, e nada no companheiro", etiquetas(col(com)) === "voce,dupla" && col(com).includes('data-chama="acesa"'));
  t("§9 · quem lê com leitor de tela ouve quem é quem", /aria-label="Bento, você: 20 de 25/.test(col(com)) && /aria-label="Lia, sua dupla, ligada: 9 de 18/.test(col(com)));
  t("§9 · fora da sala a coluna é a de sempre, byte a byte", col((c) => c) === col((c) => ({ ...c, etiqueta: S.etiquetaDe(null, c.nome) })) && etiquetas(col((c) => c)) === "");
  const pilha = (n) => leia(h(R.MESA.ColunaDasPecas, { recursos: { moedas: 40 }, nomeDasMoedas: n }));
  t("§9 · «suas moedas» no rótulo da pilha; fora da sala, o de sempre", pilha(S.rotuloDasMoedas(true, null)).includes("suas moedas") && !pilha(S.rotuloDasMoedas(false, null)).includes("suas") && pilha(S.rotuloDasMoedas(false, null)) === pilha(null));
  const faixa = (f) => desenha(h(R.MESA.FaixaDoTelefone, { heroi: f(eu), companheiros: [f(lia), f(nim)], recursos: { moedas: 40 } }));
  t("§9 · no celular, só a chama no retrato da dupla", (faixa(com).match(/data-chama-no-retrato/g) || []).length === 1 && etiquetas(faixa(com)) === "" && !faixa((c) => c).includes("data-chama"));
  const naLuta = (s) => desenha(h(R.ColunaDoGrupoNaLuta, { heroi: eu, grupo: [lia, nim], sala: s }));
  t("§8 · a coluna do grupo na luta leva as mesmas etiquetas", etiquetas(naLuta(sala)) === "voce,dupla" && etiquetas(naLuta(null)) === "");
  const combate = { grade: { largura: 12, altura: 8, terreno: {} }, rodada: 2, heroi: { nome: "Bento", tamanho: "medio", x: 4, y: 5 }, aliados: [{ nome: "Lia", tamanho: "medio", x: 1, y: 6 }, { nome: "Nim", tamanho: "medio", x: 2, y: 6 }], inimigos: [{ nome: "Salteador", vida: 7, vidaMax: 7, x: 7, y: 2 }] };
  const tapete = (g) => desenha(h(R.GridDeBatalha, { combate, grupo: [lia, nim], heroiFicha: eu, heroiNome: "Bento", guardas: g }));
  t("F3 · «EM GUARDA» sob a peça certa, e a peça na casa dela", (tapete(["Bento"]).match(/data-em-guarda="Bento"/g) || []).length === 1 && etiquetas(tapete(["Bento"])) === "guarda" && /data-peca="Bento" data-casa="4,5/.test(tapete(["Bento"])) && /data-peca="Lia" data-casa="1,6/.test(tapete([])));
  t("F3 · no solo o tapete não sabe da sala", !/data-peca|data-em-guarda|data-etiqueta/.test(tapete(null)));
  const tela = (x) => desenha(h(R.TelaDeBatalha, { combate, grupo: [lia, nim], personagem: eu, veredito: null, ...x }));
  t("a tela da luta desenha com a sala e sem ela", etiquetas(tela({ sala })).split(",").filter((x) => x === "guarda").length === 1 && etiquetas(tela({ sala })).includes("voce,dupla") && !/data-etiqueta|data-chama|data-peca/.test(tela({})));
  const larga = tela({ sala, vezDaDupla: h("b", null, "a tira") });
  t("F1 · a tira aparece também no arranjo de janela média (e lá a legenda é a da sala)", larga.includes("data-vez-da-dupla") && larga.includes("a tira") && larga.includes(W.suaVez) && !tela({}).includes(W.suaVez));
  const nota = tela({ sala, notaDaSala: h(P.NotaEmGuarda, { nome: "Lia" }) });
  t("F3 · a nota da guarda pousa sobre o tapete", nota.includes("data-nota-da-sala") && nota.includes("Lia não escolheu nesta rodada: ficou em guarda."));
}

sec("7 · as leis");
{
  const tudo = lidoTudo.join(" \n ").toLowerCase();
  t("nenhuma palavra que a tela nunca usa, em tela nenhuma", S.PALAVRAS_QUE_A_SALA_NAO_DIZ.every((p) => !tudo.includes(p)), S.PALAVRAS_QUE_A_SALA_NAO_DIZ.filter((p) => tudo.includes(p)).join(", "));
  /* quem entrou: o saguão dos dois lados, o pé, a tira, os vereditos — nunca cobrança */
  const doConvidado = [
    leia(h(P.PainelSaguao, { sala: sala(true, null), eu: "bento", agora: AGORA })),
    leia(h(P.PainelSaguao, { sala: sala(true, fBento), eu: "bento", agora: AGORA })),
    leia(h(P.PainelSairDaSala, { souQuemAbriu: false, andando: false, agora: AGORA })),
    leia(h(P.PainelSairDaSala, { souQuemAbriu: false, andando: true, agora: AGORA })),
    leia(h(P.PainelJogarADois, { codigo: "LPBJ2C", agora: AGORA })),
    leia(h(P.PainelJogarADois, { codigo: "LPBJ2C", fase: "batendo", batendoDesde: AGORA - 40000, agora: AGORA, cobranca: true, podeAbrir: false })),
  ].join(" ");
  t("QUEM ENTRA COM CÓDIGO NUNCA LÊ COBRANÇA (preço, plano, assinatura)", !/assinatura|R\$|plano|preço|cobrança/i.test(doConvidado));
  for (const f of ["painel-sala.jsx", "pecas-da-sala.jsx", "a-sala-na-tela.js"]) {
    const src = semComentarios(lerSrc(f));
    t(`${f}: sem rede, sem armazenamento, sem provedor`, PROIBIDO_NA_FOLHA.every((re) => !re.test(src)), PROIBIDO_NA_FOLHA.filter((re) => re.test(src)).join(" "));
    t(`${f}: não conhece o transporte`, !/transporte|abrirCanal|sendBeacon|navigator\./.test(src));
  }
  for (const f of ["painel-sala.jsx", "pecas-da-sala.jsx"]) {
    const src = semComentarios(lerSrc(f));
    t(`${f}: nenhuma cor literal`, !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src));
    /* componente definido dentro do render mata o foco: toda função com nome maiúsculo mora na coluna 0 */
    t(`${f}: nenhum componente definido dentro de outro`, !/^[ \t]+(?:function\s+[A-Z]|const\s+[A-Z]\w*\s*=\s*(?:\([^)]*\)|\w+)\s*=>)/m.test(src));
  }
  const estilo = lerSrc("estilo.js");
  const ini = estilo.indexOf("export const CSS_DA_SALA");
  t("nenhuma crase na folha de estilo da sala", ini > 0 && !estilo.slice(ini, estilo.indexOf("].join", ini)).includes("`"));
}

console.log(`\npainel sala: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
