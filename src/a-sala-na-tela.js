/* ============================================================
   A SALA NA TELA (pacote ST, 18/12/2026) — Taverna

   Tudo o que as telas da sala a dois sabem, sem React e sem rede. A forma é
   a de formas.md §«SA · a sala a dois» (lote F8 do Figma, página 10 · A Mesa
   do Mestre, e mente/figma/f8-*.png); o modelo é
   mente/lancamento/a-sala-a-dois-o-modelo.md.

   São FUNÇÕES DE LEITURA: recebem o que os pacotes do motor (A a G) sabem
   — a sala de sala.js, o `visto` de cada lugar, quem saiu e quando, a ação
   de cada um, o resumo do cartão — e devolvem o que a tela escreve. Não
   mudam regra nenhuma da sala: o prazo de «sem resposta» é o de
   `A_PRESENCA` (pacote A) e entra por parâmetro, nunca por número daqui.

   O que cada pacote chama (o mapa está também no relatório do pacote ST):
   · a tela (sem pacote): aPortaDaSala, vistaDaFolha, vistaDoSaguao,
     vereditoDeSair (folhas 1 e 2), lerOCodigo, oCodigoNaTela;
   · A · a presença: presencaDe, falaAEspera, oPeEmSala, vereditoDeSair
     (folhas 3 e 4), notaDuplaSaiu, tempoDaSala;
   · B · a lente: etiquetaDoHeroi, rotuloDasMoedas;
   · C · a bolsa: rotuloDasMoedas;
   · D · a ação com dono: notaDaRecusa;
   · E · o cartão ao dono: oPeEmSala (dupla.decidindo), notaDoCartaoDoDono;
   · F, H · a vez na luta: aTiraDaRodada, aSalaNaLuta, etiquetaDe, notaEmGuarda;
   · G · só quem cria assina: vistaDaFolha (cobranca, podeAbrir).

   Duas pessoas, pelos nomes: a tela nunca diz «anfitrião» nem «convidado».
   `souQuemAbriu` é a única palavra do bastidor, e não sai daqui para a tela.
   ============================================================ */
import { CODIGO_TAM, A_PORTA_DA_SALA, normalizarCodigo, codigoValido, garantirSala, A_MARCA_DE_TRANSPORTE, FICA_PARADO } from "./sala.js";
import { A_FRENTE_DA_MESA } from "./a-frente-da-mesa.js";
import { diaEHora, fusoDoAparelho, PALAVRAS_DA_CONTA, PALAVRAS_DO_LIMITE } from "./a-conta.js";
import { PLANOS_DE_JOGO, turnosDeChamadas } from "./o-direito-de-jogar.js";
import { noSexo } from "./criacao-da-mesa.js";

const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const numero = (x) => (x == null || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));
const texto = (x) => (x == null ? "" : String(x).trim());
const encher = (molde, valores) => String(molde).replace(/\{([A-Za-zÀ-ú]+)\}/g, (_, k) => (valores && valores[k] != null ? String(valores[k]) : ""));

/* ---------------- AS TABELAS ---------------- */

/* §12 · os prazos da TELA (o de «sem resposta» é de A_PRESENCA, pacote A) */
export const A_PRESENCA_NA_TELA = Object.freeze({
  passoDoContadorS: 5,
  viraMinutoAosS: 60,
  soMinutoAosS: 120,
  copiadoMs: 4000,
});

/* §10 · a soletração: uma palavra por letra do alfabeto do código; número se
   diz como número. K, W e Y saíram do alfabeto (sala.js, §16.7) e por isso
   também daqui — a forma as listava com palavras fracas. */
export const SOLETRAR_O_CODIGO = Object.freeze({
  A: "Anel", B: "Barco", C: "Corda", D: "Dado", E: "Escudo", F: "Faca", G: "Gato", H: "Harpa",
  J: "Jarro", L: "Lobo", M: "Mapa", N: "Navio", P: "Ponte", Q: "Queijo", R: "Rato", T: "Tocha",
  U: "Urso", V: "Vela", X: "Xale", Z: "Zinco",
});

/* §3 a §10 · os textos de tela, exatos. As chaves de §10 com o nome da
   forma; as outras, com o quadro de onde saíram. {ele}/{dele}/{parado}
   concordam com a dupla (pronomesDe): é gramática, não forma. */
export const PALAVRAS_DA_SALA = Object.freeze({
  /* a porta (A1, A2) */
  porta: "Jogar a dois",
  portaVoltar: "Voltar à sala {codigo}",
  portaVoltarNota: "O seu lugar está guardado. A sala fica aberta até {quando}.",
  portaVoltarNotaSemHora: "O seu lugar está guardado. A sala fica aberta por um dia.",
  segundaCadeira: "A SEGUNDA CADEIRA",
  /* a folha (A3, A4) */
  casa: "A CASA", voltar: "Voltar",
  folhaTitulo: "JOGAR A DOIS",
  folhaFrase: "Dois heróis, uma mesa, o mesmo Mestre. Cada pessoa joga no seu aparelho.",
  tenhoCodigo: "TENHO UM CÓDIGO", rotuloDoCodigo: "O CÓDIGO DA SALA", conviteDoCodigo: "ABC·234",
  entrarNaSala: "Entrar na sala", entrarRazao: "Escreva as seis letras que você recebeu.",
  entrarGratis: "Entrar numa sala é de graça, com ou sem conta.",
  batendo: "Batendo à porta…", batendoNota: "A sala costuma responder em poucos segundos.",
  trocarCodigo: "Trocar o código",
  ninguemRespondeu: "Ninguém respondeu a este código ainda.",
  ninguemRespondeuNota: "Confira as seis letras com quem abriu a sala. Se ela acabou de abrir, espere mais um pouco: a porta continua batendo.",
  batendoHa: "Batendo há",
  voltarParaDeBater: "«Voltar» também para de bater. Nada fica guardado.",
  salaCheia: "Essa sala já tem as duas pessoas.",
  salaCheiaNota: "Se uma delas é você em outro aparelho ou navegador, volte por lá: o lugar continua seu.",
  abrirUmaMesa: "ABRIR UMA MESA", abrirBotao: "Abrir uma mesa",
  abrirFrase: "Você abre a sala e passa o código para quem vai jogar com você.",
  abrirNota: "A campanha desta mesa fica guardada neste aparelho. Quem entra não precisa de conta.",
  abrirSemAssinatura: "Abrir uma mesa é da assinatura. Entrar com um código continua de graça.",
  verAssinatura: "Ver a assinatura",
  verAssinaturaNota: "O preço e tudo o que ela dá aparecem antes de qualquer cobrança.",
  voceTemUmLugar: "VOCÊ TEM UM LUGAR", sala: "Sala", abertaAte: "Aberta até",
  voltarASala: "Voltar à sala", lugarGuardado: "O seu lugar e a sua ficha estão guardados.",
  ou: "ou", outroCodigo: "OUTRO CÓDIGO",
  outraSalaSolta: "Entrar em outra sala solta o lugar que você tem nesta.",
  /* o saguão (B1 a B4) */
  saguaoRotulo: "A SALA A DOIS",
  abertaTitulo: "A mesa está aberta", abertaFrase: "Passe o código para quem vai jogar com você. A sala espera.",
  sentouTitulo: "{nome} sentou à mesa", sentouFrase: "{Ele} está montando o herói.",
  completaTitulo: "A mesa está completa",
  completaFraseAbriu: "Os dois heróis estão prontos. Você começa quando quiser.",
  completaFraseEntrou: "Os dois heróis estão prontos.",
  voceSentouTitulo: "Você sentou à mesa", voceSentouFrase: "O mundo já existe. Falta o seu herói.",
  comecar: "Começar a aventura",
  comecarRazaoVago: "Falta alguém sentar no outro lugar. Você pode esperar aqui: nada se perde.",
  comecarRazaoHeroi: "Falta o herói de {nome}.",
  comecarNota: "Os dois entram juntos na mesma cena. O primeiro turno chega em alguns segundos.",
  montar: "Montar o meu herói", montarNota: "Entrar e jogar aqui é de graça.",
  esperandoComecar: "Esperando {nome} começar",
  esperandoComecarRazao: "É {nome} quem abre a aventura. Você não precisa fazer nada.",
  oQueFalta: "O QUE FALTA PARA COMEÇAR",
  oMundo: "O mundo", oSeuHeroi: "O seu herói", oOutroHeroi: "O outro herói", oHeroiDe: "O herói de {nome}",
  pronto: "pronto", faltaMontar: "falta montar", faltaSentar: "falta alguém sentar",
  copiar: "Copiar o código", copiado: "Copiado",
  copiadoFrase: "O código está copiado. Cole na conversa com quem vai jogar.",
  salaAbertaAte: "A sala fica aberta até {quando}.", salaAbertaUmDia: "A sala fica aberta por um dia.",
  seuLugar: "O SEU LUGAR", outroLugar: "O OUTRO LUGAR", lugarVago: "lugar vago",
  esperandoQuemTem: "Esperando quem tem o código", entrouMontando: "Entrou. Está montando o herói.",
  fichaPronta: "Ficha pronta.", monteOSeu: "Monte o seu herói.",
  quemE: "{raca}, {classe} · nível {nivel}",
  sairDaSala: "Sair da sala",
  sairFechaVago: "Sair fecha a sala: o código deixa de valer.",
  sairFechaParaOsDois: "Sair fecha a sala para os dois.",
  sairSolta: "Solta o seu lugar. Dá para voltar com o mesmo código.",
  /* sair (B5) */
  casaDaSala: "A SALA A DOIS",
  fecharTitulo: "FECHAR A SALA?", fecharFrase: "Sair agora fecha a sala para os dois.",
  oCodigo: "O código {codigo}", deixaDeValer: "deixa de valer", voltaAoMenu: "volta ao menu",
  oMundoDestaSala: "O mundo desta sala", naoFicaGuardado: "não fica guardado", fecharBotao: "Fechar a sala",
  sairTitulo: "SAIR DA SALA?", sairFrase: "Você solta o seu lugar à mesa.",
  oSeuLugar: "O seu lugar", ficaVago: "fica vago", paraVoltar: "Para voltar", oMesmoCodigo: "o mesmo código",
  aSuaCampanhaSolo: "A sua campanha solo", intacta: "intacta", sairBotao: "Sair da sala",
  continuarNaSala: "Continuar na sala",
  levantarTitulo: "LEVANTAR DA MESA?",
  levantarFraseAbriu: "A mesa para para {nome} até você voltar.",
  levantarFraseEntrou: "{dupla} continua jogando. {eu} fica {parado} até você voltar.",
  aCampanha: "A campanha", guardadaNesteAparelho: "guardada neste aparelho",
  aSala: "A sala", abertaAteQuando: "aberta até {quando}", leQueParou: "lê que a mesa parou",
  guardadoAte: "guardado até {quando}",
  voltarAoMenu: "Voltar ao menu", continuarJogando: "Continuar jogando",
  /* a presença e a vez (C, §10) */
  voce: "VOCÊ", suaDupla: "SUA DUPLA", emGuardaEtiqueta: "EM GUARDA",
  chama: Object.freeze({ acesa: "ligado", fraca: "sem resposta", apagada: "saiu" }),
  rotuloDaEtiqueta: "{nome}, sua dupla, {estado}",
  estadoDaEtiqueta: Object.freeze({ acesa: "ligada", fraca: "sem resposta", apagada: "saiu" }),
  escrevendo: "está escrevendo…",
  naoEscreveu: "ainda não escreveu",
  decidindo: "está decidindo: {resumo}",
  semResposta: "sem resposta há {tempo}",
  saiu: "saiu da mesa há {tempo}",
  parado: "fica {parado} neste turno",
  /* a fala de cada herói na folha do relato (SA-K, 31/12): de quem é, pelo nome */
  falaNaFolha: "{nome}: {fala}",
  voltou: "voltou à mesa e está escrevendo…",
  escolhendo: "está escolhendo…",
  semConexao: "sem conexão há {tempo}",
  semConexaoNota: "A sua fala está escrita e sai quando a conexão voltar. Nada se perdeu.",
  reescrever: "reescrever",
  nesteTurno: "NESTE TURNO",
  esperaOsDois: "O turno sai quando os dois escreverem.",
  esperaUm: "O turno espera por {nome}.",
  esperaCartao: "O turno sai quando {nome} decidir.",
  cartaoSoDele: "O cartão é só {dele}.",
  /* o mesmo cabeçalho na tela de quem decide (SA-H, 30/12: a tabela só tinha o lado do outro) */
  esperaSeuCartao: "O turno sai quando você decidir.",
  cartaoSoSeu: "O cartão é só seu.",
  duasFalasSairam: "As duas falas saíram. O Mestre escreve o turno.",
  seguiuSem: "O turno saiu só com a sua fala. O Mestre escreve.",
  /* «seguir sem» (D1, D2, F1b; §18.1 com a decisão de quem rege, modelo §8.3) */
  seguirSem: "Seguir sem {nome}",
  seguirSemPreco: "{nome} fica {parado} neste turno. O turno sai só com a sua ação.",
  seguirSemNota: "Se {nome} voltar antes do seu toque, o turno volta a esperar por {ele}.",
  seguirSemAteVoltar: "Seguir sem {nome} até {ele} voltar",
  seguirSemAteVoltarPreco: "{nome} fica {parado} em todos os turnos até sentar de novo.",
  seguirSemPrecoLuta: "{nome} fica em guarda nesta rodada: não ataca, e se defende.",
  /* a mesa parou (D3, D4) */
  mesaParou: "A MESA PAROU",
  mesaParouSemResposta: "{nome} não responde há {tempo}. Sem {ele} a história não anda: o livro desta mesa está no aparelho de {nome}.",
  mesaParouSaiu: "{nome} saiu da mesa. Sem {ele} a história não anda: o livro desta mesa está no aparelho de {nome}.",
  mesaParouFazer: "Quando {nome} voltar, a mesa continua daqui, sozinha. Você não precisa fazer nada.",
  mesaParouFazerSaiu: "Se {nome} voltar, a mesa continua daqui. Esperando há {tempo}.",
  mesaParouSairPreco: "Você sai desta mesa. A sua campanha solo está intacta, e o seu lugar aqui fica guardado.",
  /* o cartão e a recusa (E1, E3) */
  soVoceVe: "Só você vê este cartão. {nome} lê que você está decidindo.",
  recusa: "{oQue}: {nome} escreveu que {escreveu}. A mesa anda junta.",
  duplaSaiu: "{nome} saiu da mesa.",
  /* a luta a dois (F) */
  vezDoOutro: "A VEZ DE {NOME}", suaVez: "É A SUA VEZ",
  escolheNoAparelho: "{nome} escolhe no aparelho {dele}. A rodada sai quando {ele} escolher.",
  emGuarda: "{nome} não escolheu nesta rodada: ficou em guarda.",
  /* a ficha à frente (G) */
  suasMoedas: "suas moedas",
  /* o que o leitor de tela ouve quando o estado troca (§15) */
  anuncioEscreveu: "{nome} escreveu", anuncioSaiu: "{nome} saiu da mesa",
  /* o código lido em voz alta (§15) */
  codigoParaLer: "Código da sala: {letras}",
  soletrada: "{letra} de {palavra}",
});

/* §10 · palavras que a tela nunca usa. A suíte varre a tabela inteira. */
export const PALAVRAS_QUE_A_SALA_NAO_DIZ = Object.freeze([
  "anfitrião", "convidado", "host", "jogador 2", "o outro jogador", "sincronizando", "conectando", "servidor", "sessão", "offline",
]);

/* ---------------- A CONCORDÂNCIA ----------------
   O sexo vem da ficha do herói («mulher» · «homem»); sem ficha, o nome
   ocupa o lugar do pronome («por Bento», «de Bento»): nunca um gênero
   inventado. */
export function pronomesDe(nome, sexo) {
  const n = texto(nome);
  if (sexo === "mulher") return { ele: "ela", Ele: "Ela", dele: "dela", parado: "parada" };
  if (sexo === "homem") return { ele: "ele", Ele: "Ele", dele: "dele", parado: "parado" };
  return { ele: n, Ele: n, dele: n ? "de " + n : "", parado: "parado" };
}
/* O LEITOR ÚNICO (SA-K): nenhuma outra linha deste módulo lê o campo. O sexo escrito na ficha do herói: a criação guarda-o em `genero` (ficha-da-criacao.js); o cartão do menu, em `sexo` */
export function oSexoDaFicha(ficha) {
  const f = ehObjeto(ficha) ? ficha : {};
  return texto(f.sexo) || texto(f.genero);
}
/* o nome com que a sala chama alguém: o primeiro («Bento escolhe…»); inteiro só quando os dois heróis têm o mesmo */
export function oNomeNaSala(nome, doOutro = "") {
  const n = texto(nome), p = n.split(/\s+/)[0];
  return p && p.toLowerCase() === texto(doOutro).split(/\s+/)[0].toLowerCase() ? n : p;
}
const comNome = (nome, sexo, extra) => ({ nome: texto(nome), NOME: texto(nome).toUpperCase(), ...pronomesDe(nome, sexo), ...(extra || {}) });

/* ---------------- A FALA NA FOLHA (SA-K, 31/12) ----------------
   A mensagem guardada e o envelope levam a marca de transporte (sala.js, rotuloDoJogador), que é do Narrador. A
   tela recebe a mesma lista SEM ela, na mesma ordem e no mesmo tamanho (a voz, a abertura e as portas contam por
   índice): na fala do jogador, `texto` é só a frase e `naFolha` é uma linha por herói, com o nome; numa linha de
   outra voz, o nome fica no lugar da marca. Nada aqui se guarda nem se manda. */

/* a dupla pela ficha que a tela desenha: quem abriu e quem entrou. Com a lente (a tela de quem entrou), os lugares trocam */
const osDoisHerois = (personagem) => {
  const P = ehObjeto(personagem) ? personagem : null;
  const outro = P && Array.isArray(P.grupo) ? P.grupo.find(soParaLer) || null : null;
  if (!outro) return null;
  return P[A_FRENTE_DA_MESA.marcaDaFrente] ? { abriu: outro, entrou: P } : { abriu: P, entrou: outro };
};
const temAMarca = (x) => typeof x === "string" && x.search(A_MARCA_DE_TRANSPORTE) >= 0;

/* as falas de uma mensagem do jogador: [{ n, nome, fala }]. Sem marca, é de quem abriu (n 1) */
const lerAsFalas = (bruto) => {
  const marcas = [...bruto.matchAll(A_MARCA_DE_TRANSPORTE)];
  if (!marcas.length) return [{ n: 1, nome: "", fala: bruto.trim() }];
  const antes = bruto.slice(0, marcas[0].index).trim();
  return [
    ...(antes ? [{ n: 1, nome: "", fala: antes }] : []),
    ...marcas.map((m, i) => ({ n: Number(m[1]) || 1, nome: m[2] === "cadeira " + m[1] ? "" : m[2], fala: bruto.slice(m.index + m[0].length, i + 1 < marcas.length ? marcas[i + 1].index : undefined).trim() })),
  ];
};
/* o herói de uma fala: a ficha da cadeira, se se conhece; senão, o nome que a marca trouxe */
const heroiDaFala = (f, dois) => {
  const ficha = dois ? (f.n === 1 ? dois.abriu : dois.entrou) : null;
  const outro = dois ? (f.n === 1 ? dois.entrou : dois.abriu) : null;
  return { nome: oNomeNaSala(f.nome || (ficha && ficha.nome), outro && outro.nome), sexo: oSexoDaFicha(ficha) };
};
const linhaDaFala = (f, dois) => {
  const W = PALAVRAS_DA_SALA, h = heroiDaFala(f, dois);
  if (f.fala === FICA_PARADO) return [h.nome, encher(W.parado, comNome(h.nome, h.sexo))].filter(Boolean).join(" ");
  return h.nome ? encher(W.falaNaFolha, { nome: h.nome, fala: f.fala }) : f.fala;
};

/* uma frase solta (o cartão da proposta, o cartão da noite): a mesma, sem a marca. Sem marca, a mesma cadeia */
export function aFraseNaTela(frase, personagem) {
  if (!temAMarca(frase)) return frase;
  const dois = osDoisHerois(personagem);
  return lerAsFalas(frase).map((f) => linhaDaFala(f, dois)).join("\n");
}
/* a frase que volta ao campo de quem abriu quando o turno cai: só a dele, como ele a escreveu */
export function aFraseDeVolta(frase) {
  if (!temAMarca(frase)) return frase;
  return lerAsFalas(frase).filter((f) => f.n === 1 && f.fala !== FICA_PARADO).map((f) => f.fala).join("\n");
}
/* a lista do relato. Sem dupla e sem marca nenhuma (o solo), O MESMO objeto */
export function asFalasNaTela(mensagens, personagem) {
  if (!Array.isArray(mensagens)) return mensagens;
  const dois = osDoisHerois(personagem);
  if (!dois && !mensagens.some((m) => ehObjeto(m) && temAMarca(m.texto))) return mensagens;
  return mensagens.map((m) => {
    if (!ehObjeto(m) || typeof m.texto !== "string") return m;
    if (m.autor !== "jogador") return temAMarca(m.texto) ? { ...m, texto: m.texto.replace(A_MARCA_DE_TRANSPORTE, (_, n, nome) => heroiDaFala({ n: Number(n), nome: nome === "cadeira " + n ? "" : nome }, dois).nome + " ") } : m;
    const falas = lerAsFalas(m.texto);
    return { ...m, texto: falas.map((f) => f.fala).join("\n"), naFolha: falas.map((f) => linhaDaFala(f, dois)).join("\n") };
  });
}

/* ---------------- A CARTA DA DUPLA (§9) ----------------
   O herói com uma pessoa do outro lado: a ficha dele abre só para ler. Usar, dar, equipar, vender, largar e tirar do
   grupo são de quem o joga. Um companheiro do sistema não é: false. */
export function soParaLer(membro) {
  return ehObjeto(membro) && membro.deJogador === true;
}
/* o mesmo, pelo nome com que a tela o chama */
export function soParaLerPeloNome(personagem, nome) {
  return !!(ehObjeto(personagem) && Array.isArray(personagem.grupo) && personagem.grupo.some((g) => soParaLer(g) && texto(g.nome) === texto(nome)));
}

/* ---------------- O CÓDIGO (§3, §10, §15) ---------------- */

/* «LPB·J2C» — o código em 3 + 3 com o ponto do meio; o que ainda não chegou
   a seis aparece como foi escrito («LPB·J»). Lixo é "". */
export function oCodigoNaTela(codigo) {
  const c = normalizarCodigo(codigo);
  return c.length > 3 ? c.slice(0, 3) + "·" + c.slice(3) : c;
}

/* as duas metades, ou null quando o código não é válido */
export function oCodigoEmGrupos(codigo) {
  const c = String(codigo || "").toUpperCase();
  if (!codigoValido(c)) return null;
  return [c.slice(0, 3), c.slice(3, CODIGO_TAM)];
}

/* a linha soletrada (duas, uma por grupo) e o rótulo para o leitor de tela:
   «L de Lobo · P de Ponte · B de Barco» / «J de Jarro · 2 · C de Corda» e
   «Código da sala: L, P, B, J, 2, C». Letra sem palavra (K, W, Y de uma sala
   antiga) é dita sozinha. null sem código válido. */
export function soletrarOCodigo(codigo) {
  const grupos = oCodigoEmGrupos(codigo);
  if (!grupos) return null;
  const W = PALAVRAS_DA_SALA;
  const dizer = (x) => (SOLETRAR_O_CODIGO[x] ? encher(W.soletrada, { letra: x, palavra: SOLETRAR_O_CODIGO[x] }) : x);
  return {
    grupos,
    linhas: grupos.map((g) => [...g].map(dizer).join(" · ")),
    rotulo: encher(W.codigoParaLer, { letras: [...grupos.join("")].join(", ") }),
    naTela: grupos.join("·"),
  };
}

/* O QUE SE COLA OU SE DIGITA (§3). Aceita espaço, ponto do meio, hífen,
   minúscula. E aceita a frase inteira colada de uma conversa («a sala é
   lpb·j2c, vem»): procura um bloco de 3 + 3 que seja código; sem ele, lê
   letra a letra (quem digita devagar está no meio do código). Nunca troca
   uma letra por outra (sala.js, normalizarCodigo). */
const BLOCO_DE_CODIGO = /(?:^|[^A-Za-z0-9])([A-Za-z0-9]{3}[\s·.\-–—]{0,3}[A-Za-z0-9]{3})(?![A-Za-z0-9])/g;
export function lerOCodigo(bruto) {
  const s = typeof bruto === "string" || typeof bruto === "number" ? String(bruto) : "";
  let achado = "";
  for (const m of s.matchAll(BLOCO_DE_CODIGO)) {
    const c = normalizarCodigo(m[1]);
    if (codigoValido(c) && m[1].replace(/[\s·.\-–—]/g, "").length === CODIGO_TAM) achado = c;
  }
  const codigo = achado || normalizarCodigo(s);
  return { codigo, completo: codigoValido(codigo), naTela: oCodigoNaTela(codigo) };
}

/* ---------------- O TEMPO (§10) ----------------
   «45 s» · «1 min 20 s» até 2 min · depois «3 min». O contador da presença
   anda de 5 em 5 s (o passo é da tabela); a porta que bate conta de 1 em 1
   (A4·3: «Batendo há 34 s»). */
export function tempoDaSala(ms, passoS) {
  const P = A_PRESENCA_NA_TELA;
  const n = numero(ms);
  if (n == null || n < 0) return "";
  const passo = numero(passoS) && numero(passoS) > 0 ? numero(passoS) : P.passoDoContadorS;
  const s = Math.floor(n / 1000);
  if (s >= P.soMinutoAosS) return `${Math.floor(s / 60)} min`;
  const contado = Math.floor(s / passo) * passo;
  if (s >= P.viraMinutoAosS) {
    const resto = contado - 60;
    return resto > 0 ? `1 min ${resto} s` : "1 min";
  }
  return `${contado} s`;
}

/* «amanhã às 14:32» — a hora em que a sala fecha, no fuso de quem joga; ""
   sem hora (a frase então é a de «por um dia», §16.6) */
export function quandoFecha(fechaEm, agora, fusoMin) {
  const f = numero(fechaEm), a = numero(agora);
  if (f == null || a == null || f <= a) return "";
  return diaEHora(f, a, fusoMin);
}

/* o fuso de quem joga: o que a tela recebeu, ou o do aparelho */
export function fusoDaSala(fusoMin, agora) {
  return numero(fusoMin) == null ? fusoDoAparelho(agora) : numero(fusoMin);
}

/* ---------------- A PRESENÇA (§5, §15) ----------------
   lugar: { visto, saiuEm } (o `visto` da sala; `saiuEm` quando chegou o
   recado de quem saiu pelo menu ou fechou a aba). prazoMs: o de A_PRESENCA
   (pacote A). Sem prazo, a tela não julga silêncio: fica «ligado».
   Devolve { estado: ligado | semResposta | saiu, chama: acesa | fraca |
   apagada, ha (ms), tempo, texto }. */
export function presencaDe(lugar, agora, prazoMs) {
  const l = ehObjeto(lugar) ? lugar : {};
  const a = numero(agora);
  const visto = numero(l.visto) || 0;
  const saiuEm = numero(l.saiuEm);
  const W = PALAVRAS_DA_SALA.chama;
  const de = (estado, chama, desde) => {
    const ha = a == null || desde == null ? 0 : Math.max(0, a - desde);
    return { estado, chama, ha, tempo: tempoDaSala(ha), texto: W[chama] };
  };
  if (saiuEm != null && saiuEm >= visto) return de("saiu", "apagada", saiuEm);
  const prazo = numero(prazoMs);
  if (prazo != null && prazo > 0 && a != null && visto > 0 && a - visto >= prazo) return de("semResposta", "fraca", visto);
  return de("ligado", "acesa", visto || a);
}

/* ---------------- A FALA À ESPERA (§2, §5) ----------------
   Os sete estados da peça (escrevendo · escreveu · decidindo · semResposta ·
   saiu · parado · sua), mais «voltou», «ainda não escreveu» (no bloco
   NESTE TURNO), «está escolhendo…» (na luta) e «sem conexão» (a sua).
   quem: { nome, sexo, sou, acao, escrevendo, decidindo (o resumo do cartão),
   parado, voltou, presenca (presencaDe), semConexao (presencaDe da sua
   conexão), luta }. A ordem: o que já está dito vale mais que o silêncio. */
export const ESTADOS_DA_FALA = Object.freeze(["escrevendo", "escreveu", "decidindo", "semResposta", "saiu", "parado", "sua", "voltou", "naoEscreveu", "escolhendo", "semConexao"]);
export function falaAEspera(quem) {
  const q = ehObjeto(quem) ? quem : {};
  const W = PALAVRAS_DA_SALA;
  const p = ehObjeto(q.presenca) ? q.presenca : presencaDe(null, 0, null);
  const acao = texto(q.acao);
  const base = { nome: q.sou ? W.voce : texto(q.nome), chama: p.chama, fala: "", estadoTexto: "", negrito: "", reescrever: false };
  if (q.sou) {
    const sc = ehObjeto(q.semConexao) && q.semConexao.estado !== "ligado" ? q.semConexao : null;
    if (sc) return { ...base, estado: "semConexao", chama: "fraca", estadoTexto: encher(W.semConexao, { tempo: sc.tempo }), nota: W.semConexaoNota };
    if (acao) return { ...base, estado: "sua", fala: acao, reescrever: true };
    return { ...base, estado: "naoEscreveu", estadoTexto: W.naoEscreveu };
  }
  const nomes = comNome(q.nome, oSexoDaFicha(q));
  if (q.parado) return { ...base, estado: "parado", estadoTexto: encher(W.parado, nomes) };
  if (acao) return { ...base, estado: "escreveu", fala: acao };
  if (p.estado === "saiu") return { ...base, estado: "saiu", estadoTexto: encher(W.saiu, { tempo: p.tempo }) };
  if (p.estado === "semResposta") return { ...base, estado: "semResposta", estadoTexto: encher(W.semResposta, { tempo: p.tempo }) };
  const resumo = texto(q.decidindo);
  if (resumo) return { ...base, estado: "decidindo", estadoTexto: encher(W.decidindo, { resumo: "" }).trim(), negrito: resumo };
  if (q.voltou) return { ...base, estado: "voltou", estadoTexto: W.voltou };
  if (q.luta) return { ...base, estado: "escolhendo", estadoTexto: W.escolhendo };
  if (q.escrevendo) return { ...base, estado: "escrevendo", estadoTexto: W.escrevendo };
  return { ...base, estado: "naoEscreveu", estadoTexto: W.naoEscreveu };
}

/* §15 · o que o bloco NESTE TURNO anuncia (aria-live): só a TROCA de estado,
   nunca o contador. «Bento escreveu», «Bento saiu da mesa». */
export function anuncioDaFala(f) {
  if (!ehObjeto(f) || !f.nome || f.estado === "sua" || f.estado === "naoEscreveu") return "";
  const W = PALAVRAS_DA_SALA;
  if (f.estado === "escreveu") return encher(W.anuncioEscreveu, { nome: f.nome });
  if (f.estado === "saiu") return encher(W.anuncioSaiu, { nome: f.nome });
  if (f.estado === "semResposta" || f.estado === "semConexao") return `${f.nome} ${W.chama.fraca}`;
  return falaLida(f);
}

/* a frase inteira de uma fala, como o leitor de tela a ouve */
export function falaLida(f) {
  if (!ehObjeto(f)) return "";
  return [f.nome, f.fala || [f.estadoTexto, f.negrito].filter(Boolean).join(" ")].filter(Boolean).join(" ");
}

/* ---------------- O PÉ EM SALA (§5, §6, §7) ----------------
   entrada: { eu: { nome, sexo, acao, decidindo, semConexao }, dupla: { nome, sexo,
   acao, escrevendo, decidindo, parado, voltou, presenca }, souQuemAbriu,
   turnoSaiu: "" | "osDois" | "soComASua", luta }
   Devolve { modo, ... }:
   · "saiu"       — a nota do Mestre do turno que partiu (C3·2, C3·3);
   · "mesaParou"  — só na tela de quem entrou, quando quem abriu some (D3, D4);
   · "nesteTurno" — você escreveu: o bloco, a sua fala, a da dupla, e
                    «seguir sem» só na tela de quem abriu (D1, D2);
   · "deSempre"   — você ainda não escreveu: o pé de sempre, com UMA fala
                    por cima das propostas se a dupla já fez algo (C2, C3·1). */
export function oPeEmSala(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_SALA;
  const eu = ehObjeto(e.eu) ? e.eu : {};
  const dupla = ehObjeto(e.dupla) ? e.dupla : {};
  if (e.turnoSaiu === "osDois") return { modo: "saiu", nota: W.duasFalasSairam };
  if (e.turnoSaiu === "soComASua") return { modo: "saiu", nota: W.seguiuSem };
  const nomes = comNome(dupla.nome, oSexoDaFicha(dupla));
  const pres = ehObjeto(dupla.presenca) ? dupla.presenca : presencaDe(null, 0, null);
  const sumiu = pres.estado === "semResposta" || pres.estado === "saiu";
  if (!e.souQuemAbriu && sumiu) {
    const saiu = pres.estado === "saiu";
    return {
      modo: "mesaParou",
      titulo: W.mesaParou,
      porque: encher(saiu ? W.mesaParouSaiu : W.mesaParouSemResposta, { ...nomes, tempo: pres.tempo }),
      fazer: encher(saiu ? W.mesaParouFazerSaiu : W.mesaParouFazer, { ...nomes, tempo: pres.tempo }),
      sair: { texto: W.voltarAoMenu, preco: W.mesaParouSairPreco },
      abertos: [PALAVRAS_DO_LIMITE.diario, PALAVRAS_DO_LIMITE.codex],
      anuncio: saiu ? "saiu" : "semResposta",
    };
  }
  const minha = falaAEspera({ ...eu, sou: true });
  const dela = falaAEspera({ ...dupla, sou: false, presenca: pres, luta: !!e.luta });
  if (minha.estado !== "sua" && minha.estado !== "semConexao") {
    return { modo: "deSempre", porCima: dela.estado === "naoEscreveu" ? null : dela };
  }
  let cabecalho = W.esperaOsDois, cartao = "";
  if (texto(eu.decidindo)) { cabecalho = W.esperaSeuCartao; cartao = W.cartaoSoSeu; }
  else if (dela.estado === "decidindo") { cabecalho = encher(W.esperaCartao, nomes); cartao = encher(W.cartaoSoDele, nomes); }
  else if (dela.estado === "semResposta" || dela.estado === "saiu") cabecalho = encher(W.esperaUm, nomes);
  const podeSeguir = !!e.souQuemAbriu && (dela.estado === "semResposta" || dela.estado === "saiu");
  return {
    modo: "nesteTurno",
    titulo: W.nesteTurno,
    cabecalho, cartao,
    linhas: [minha, dela],
    nota: minha.nota || "",
    seguirSem: podeSeguir ? aPropostaDeSeguirSem({ nome: dupla.nome, sexo: oSexoDaFicha(dupla), saiu: dela.estado === "saiu", luta: !!e.luta }) : null,
    anuncio: dela.estado,
  };
}

/* «Seguir sem Bento», com o preço antes do toque (§6, D1, D2, F1b). Quando a
   dupla saiu de vez, vale até ela voltar (decisão de quem rege, modelo §8.3;
   o texto é o de §18.1). Na luta, ela fica em guarda nesta rodada. */
export function aPropostaDeSeguirSem(entrada) {
  const quem = ehObjeto(entrada) ? entrada : {};
  const { nome, saiu = false, luta = false } = quem;
  const W = PALAVRAS_DA_SALA;
  const n = comNome(nome, oSexoDaFicha(quem));
  if (luta) return { texto: encher(W.seguirSem, n), preco: encher(W.seguirSemPrecoLuta, n), nota: "", ateVoltar: false };
  if (saiu) return { texto: encher(W.seguirSemAteVoltar, n), preco: encher(W.seguirSemAteVoltarPreco, n), nota: "", ateVoltar: true };
  return { texto: encher(W.seguirSem, n), preco: encher(W.seguirSemPreco, n), nota: encher(W.seguirSemNota, n), ateVoltar: false };
}

/* ---------------- A PORTA NO MENU (A1, A2) ----------------
   lembrada: { codigo, fechaEm, viva } (o que o aparelho guarda da sala). A
   sala morta volta a ser «Jogar a dois», sem aviso. */
export function aPortaDaSala(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_SALA;
  const l = ehObjeto(e.lembrada) ? e.lembrada : null;
  const viva = l && codigoValido(String(l.codigo || "").toUpperCase()) && l.viva !== false
    && (numero(l.fechaEm) == null || numero(e.agora) == null || numero(l.fechaEm) > numero(e.agora));
  if (!viva) return { estado: "jogar", rotulo: W.porta, nota: "", secao: W.segundaCadeira, codigo: "" };
  const codigo = String(l.codigo).toUpperCase();
  const quando = quandoFecha(l.fechaEm, e.agora, e.fusoMin);
  return {
    estado: "voltar",
    rotulo: encher(W.portaVoltar, { codigo: oCodigoNaTela(codigo) }),
    nota: quando ? encher(W.portaVoltarNota, { quando }) : W.portaVoltarNotaSemHora,
    secao: W.segundaCadeira, codigo,
  };
}

/* ---------------- A FOLHA «JOGAR A DOIS» (A3, A4) ----------------
   entrada: { codigo (o que está no campo, cru), fase: "escrevendo" |
   "batendo" | "cheia", batendoDesde, agora, fusoMin, cobranca (a chave da
   cobrança), podeAbrir (vereditoDaSala do plano), lembrada (como na porta) }
   Devolve { estado, campo: { valor, estado }, blocos: [...] } — a ordem dos
   blocos é a ordem da folha; a peça só desenha. */
export const ESTADOS_DA_FOLHA = Object.freeze(["vazio", "escrito", "batendo", "semResposta", "cheia", "semAssinatura", "lembrada"]);
export function vistaDaFolha(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_SALA;
  const lido = lerOCodigo(e.codigo);
  const fase = ["batendo", "cheia"].includes(e.fase) ? e.fase : "escrevendo";
  const porta = aPortaDaSala({ lembrada: e.lembrada, agora: e.agora, fusoMin: e.fusoMin });
  const lembrada = porta.estado === "voltar";
  const semAssinatura = !!e.cobranca && e.podeAbrir === false;
  const decorrido = Math.max(0, (numero(e.agora) || 0) - (numero(e.batendoDesde) || numero(e.agora) || 0));
  let estado;
  if (fase === "cheia") estado = "cheia";
  else if (fase === "batendo") estado = decorrido >= A_PORTA_DA_SALA.semRespostaMs ? "semResposta" : "batendo";
  else if (lembrada) estado = "lembrada";
  else if (semAssinatura) estado = "semAssinatura";
  else estado = lido.completo ? "escrito" : "vazio";
  const campo = { valor: lido.naTela, estado: estado === "cheia" ? "erro" : lido.codigo ? "escrito" : "vazio", convite: W.conviteDoCodigo };
  const entrar = lido.completo
    ? { tipo: "acao", id: "entrar", rotulo: W.entrarNaSala, papel: lembrada ? "secundario" : "principal" }
    : { tipo: "acao", id: "entrar", rotulo: W.entrarNaSala, papel: "impedido", nota: W.entrarRazao };
  const codigo = [{ tipo: "rotulo", texto: W.rotuloDoCodigo, doCampo: true }, { tipo: "campo" }];
  const abrir = semAssinatura
    ? [
      { tipo: "secao", texto: W.abrirUmaMesa },
      { tipo: "frase", texto: W.abrirSemAssinatura },
      { tipo: "assinatura", recibo: oReciboSemPreco() },
      { tipo: "acao", id: "verAssinatura", rotulo: W.verAssinatura, papel: "secundario" },
      { tipo: "nota", texto: W.verAssinaturaNota },
    ]
    : [
      { tipo: "secao", texto: W.abrirUmaMesa },
      { tipo: "frase", texto: W.abrirFrase },
      { tipo: "acao", id: "abrir", rotulo: W.abrirBotao, papel: "secundario" },
      { tipo: "nota", texto: W.abrirNota },
    ];
  let blocos;
  if (estado === "batendo") {
    blocos = [{ tipo: "secao", texto: W.tenhoCodigo }, ...codigo,
      { tipo: "acao", id: "batendo", rotulo: W.batendo, papel: "impedido", nota: W.batendoNota },
      { tipo: "acao", id: "trocar", rotulo: W.trocarCodigo, papel: "secundario" }];
  } else if (estado === "semResposta") {
    blocos = [{ tipo: "secao", texto: W.tenhoCodigo }, ...codigo,
      { tipo: "frase", texto: W.ninguemRespondeu, anuncio: true },
      { tipo: "nota", texto: W.ninguemRespondeuNota },
      { tipo: "recibo", rotulo: W.batendoHa, valor: tempoDaSala(decorrido, 1) },
      { tipo: "acao", id: "trocar", rotulo: W.trocarCodigo, papel: "secundario" },
      { tipo: "nota", texto: W.voltarParaDeBater }];
  } else if (estado === "cheia") {
    blocos = [{ tipo: "secao", texto: W.tenhoCodigo }, ...codigo,
      { tipo: "erro", texto: W.salaCheia },
      { tipo: "nota", texto: W.salaCheiaNota },
      { tipo: "acao", id: "trocar", rotulo: W.trocarCodigo, papel: "secundario" }];
  } else if (estado === "lembrada") {
    const quando = quandoFecha(e.lembrada.fechaEm, e.agora, e.fusoMin);
    blocos = [{ tipo: "secao", texto: W.voceTemUmLugar },
      { tipo: "recibo", rotulo: W.sala, valor: oCodigoNaTela(porta.codigo) },
      ...(quando ? [{ tipo: "recibo", rotulo: W.abertaAte, valor: quando }] : []),
      { tipo: "acao", id: "voltarASala", rotulo: W.voltarASala, papel: "principal" },
      { tipo: "nota", texto: W.lugarGuardado },
      { tipo: "ou" },
      { tipo: "secao", texto: W.outroCodigo }, { tipo: "campo" }, entrar,
      { tipo: "nota", texto: W.outraSalaSolta }];
  } else if (estado === "semAssinatura") {
    blocos = [...abrir, { tipo: "secao", texto: W.tenhoCodigo }, ...codigo, entrar, { tipo: "nota", texto: W.entrarGratis }];
  } else {
    blocos = [{ tipo: "frase", texto: W.folhaFrase }, { tipo: "secao", texto: W.tenhoCodigo }, ...codigo, entrar,
      { tipo: "nota", texto: W.entrarGratis }, ...abrir];
  }
  return { estado, casa: W.casa, titulo: W.folhaTitulo, voltar: W.voltar, campo, codigo: lido.codigo, blocos };
}

/* o recibo «A ASSINATURA» do lote CT com a caixa do preço VAZIA (A4·5): as
   linhas da conta, nenhum número de preço. Quem entra com código nunca o vê. */
export function oReciboSemPreco() {
  const R = PALAVRAS_DA_CONTA.recibo;
  return {
    titulo: R.titulo,
    linhas: [
      { rotulo: R.salaADois, valor: R.voceAbreAMesa, nota: R.convidaSemPagar },
      { rotulo: R.turnosPorDia, valor: String(turnosDeChamadas(PLANOS_DE_JOGO.assinante.chamadasPorDia)), nota: "" },
    ],
    lugarDoPreco: R.lugarDoPreco, porMes: R.porMes,
  };
}

/* ---------------- O SAGUÃO (B1 a B4) ----------------
   entrada: { sala (sala.js), eu (o id deste aparelho), mundoPronto,
   copiadoEm, fechaEm, agora, fusoMin, presencaDaDupla (presencaDe) }
   Quem pode começar: SÓ quem abriu, com as duas fichas prontas (§8.1). */
const quemEOHeroi = (ficha) => {
  const f = ehObjeto(ficha) ? ficha : {};
  const sexo = oSexoDaFicha(f);
  const raca = noSexo(f.raca, sexo), classe = noSexo(f.classe, sexo);
  if (!raca || !classe) return "";
  return encher(PALAVRAS_DA_SALA.quemE, { raca, classe: classe.charAt(0).toLowerCase() + classe.slice(1), nivel: numero(f.nivel) || 1 });
};
const fichaPronta = (l) => !!(l && ehObjeto(l.ficha) && texto(l.ficha.nome));
export function vistaDoSaguao(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_SALA;
  const sala = garantirSala(e.sala);
  const eu = texto(e.eu);
  const meu = sala.lugares.find((l) => l && l.id === eu) || null;
  const outro = sala.lugares.find((l) => l && l.id !== eu) || null;
  const souQuemAbriu = !!eu && sala.anfitriao === eu;
  const nomeDo = (l) => (l ? texto(fichaPronta(l) ? l.ficha.nome : l.nome) : "");
  const nOutro = nomeDo(outro);
  const nomes = comNome(nOutro, oSexoDaFicha(outro && outro.ficha));
  const euPronto = fichaPronta(meu), outroPronto = fichaPronta(outro);
  const mundo = e.mundoPronto !== false;
  const pres = ehObjeto(e.presencaDaDupla) ? e.presencaDaDupla : presencaDe(null, 0, null);
  const lugar = (l, lado) => {
    const pronto = fichaPronta(l);
    const estado = !l ? "vago" : pronto ? "pronto" : "entrou";
    const sou = lado === "seu";
    return {
      lado, estado, rotulo: sou ? W.seuLugar : W.outroLugar,
      nome: pronto ? texto(l.ficha.nome) : "", quem: pronto ? quemEOHeroi(l.ficha) : "", ficha: pronto ? l.ficha : null,
      linha: estado === "vago" ? W.esperandoQuemTem : estado === "pronto" ? W.fichaPronta : sou ? W.monteOSeu : W.entrouMontando,
      etiqueta: pronto ? (sou ? "voce" : "dupla") : null,
      chama: estado === "vago" || (sou && estado === "entrou") ? null : sou ? "acesa" : pres.chama,
    };
  };
  let titulo, fraseDoSaguao, botao;
  if (souQuemAbriu) {
    if (!outro) {
      titulo = W.abertaTitulo; fraseDoSaguao = W.abertaFrase;
      botao = { id: "comecar", rotulo: W.comecar, papel: "impedido", nota: W.comecarRazaoVago };
    } else if (!outroPronto) {
      titulo = encher(W.sentouTitulo, nomes); fraseDoSaguao = encher(W.sentouFrase, nomes);
      botao = { id: "comecar", rotulo: W.comecar, papel: "impedido", nota: encher(W.comecarRazaoHeroi, nomes) };
    } else {
      titulo = W.completaTitulo; fraseDoSaguao = W.completaFraseAbriu;
      botao = { id: "comecar", rotulo: W.comecar, papel: "principal", nota: W.comecarNota };
    }
    /* quem abriu sem herói ainda: a mesma ação de quem entrou, sem a nota da graça */
    if (!euPronto) botao = { id: "montar", rotulo: W.montar, papel: "principal", nota: "" };
  } else if (!euPronto) {
    titulo = W.voceSentouTitulo; fraseDoSaguao = W.voceSentouFrase;
    botao = { id: "montar", rotulo: W.montar, papel: "principal", nota: W.montarNota };
  } else {
    titulo = W.completaTitulo; fraseDoSaguao = W.completaFraseEntrou;
    botao = { id: "esperando", rotulo: encher(W.esperandoComecar, nomes), papel: "impedido", nota: encher(W.esperandoComecarRazao, nomes) };
  }
  const falta = [
    { rotulo: W.oMundo, valor: mundo ? W.pronto : "" },
    { rotulo: W.oSeuHeroi, valor: euPronto ? W.pronto : W.faltaMontar },
  ];
  if (souQuemAbriu) falta.push({ rotulo: outro ? encher(W.oHeroiDe, nomes) : W.oOutroHeroi, valor: !outro ? W.faltaSentar : outroPronto ? W.pronto : W.faltaMontar });
  else if (outro && !outroPronto) falta.push({ rotulo: encher(W.oHeroiDe, nomes), valor: W.faltaMontar });
  const copiadoEm = numero(e.copiadoEm), agora = numero(e.agora);
  const copiado = copiadoEm != null && agora != null && agora - copiadoEm >= 0 && agora - copiadoEm < A_PRESENCA_NA_TELA.copiadoMs;
  const quando = quandoFecha(e.fechaEm, e.agora, e.fusoMin);
  return {
    rotulo: W.saguaoRotulo, titulo, frase: fraseDoSaguao, souQuemAbriu,
    codigo: soletrarOCodigo(sala.codigo),
    copiar: { rotulo: copiado ? W.copiado : W.copiar, copiado, nota: copiado ? W.copiadoFrase : quando ? encher(W.salaAbertaAte, { quando }) : W.salaAbertaUmDia },
    lugares: [lugar(meu, "seu"), lugar(outro, "outro")],
    oQueFalta: W.oQueFalta, falta, botao,
    sair: { rotulo: W.sairDaSala, nota: souQuemAbriu ? (outro ? W.sairFechaParaOsDois : W.sairFechaVago) : W.sairSolta },
    semForma: mundo ? [] : ["mundoPorFazer"],
  };
}

/* ---------------- SAIR: OS QUATRO VEREDITOS (B5) ----------------
   entrada: { souQuemAbriu, andando (a aventura começou), codigo, dupla:
   { nome, sexo }, eu: { nome, sexo }, fechaEm, agora, fusoMin }.
   Só a primeira é Perigo: só ela não tem volta. Sem a hora em que a sala
   fecha, a linha que a diria sai (a folha não promete o que não sabe). */
export function vereditoDeSair(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_SALA;
  const dupla = ehObjeto(e.dupla) ? e.dupla : {};
  const eu = ehObjeto(e.eu) ? e.eu : {};
  const nDupla = texto(dupla.nome);
  const quando = quandoFecha(e.fechaEm, e.agora, e.fusoMin);
  const base = { casa: W.casaDaSala, voltar: W.voltar };
  if (!e.andando && e.souQuemAbriu) {
    return { ...base, id: "fechar", titulo: W.fecharTitulo, frase: W.fecharFrase,
      linhas: [
        ...(codigoValido(String(e.codigo || "").toUpperCase()) ? [{ rotulo: encher(W.oCodigo, { codigo: oCodigoNaTela(e.codigo) }), valor: W.deixaDeValer }] : []),
        ...(nDupla ? [{ rotulo: nDupla, valor: W.voltaAoMenu }] : []),
        { rotulo: W.oMundoDestaSala, valor: W.naoFicaGuardado },
      ],
      botao: { rotulo: W.fecharBotao, papel: "perigo" }, ficar: W.continuarNaSala };
  }
  if (!e.andando) {
    return { ...base, id: "sair", titulo: W.sairTitulo, frase: W.sairFrase,
      linhas: [{ rotulo: W.oSeuLugar, valor: W.ficaVago }, { rotulo: W.paraVoltar, valor: W.oMesmoCodigo }, { rotulo: W.aSuaCampanhaSolo, valor: W.intacta }],
      botao: { rotulo: W.sairBotao, papel: "secundario" }, ficar: W.continuarNaSala };
  }
  if (e.souQuemAbriu) {
    return { ...base, id: "levantarAbriu", titulo: W.levantarTitulo, frase: encher(W.levantarFraseAbriu, { nome: nDupla }),
      linhas: [
        { rotulo: W.aCampanha, valor: W.guardadaNesteAparelho },
        ...(quando ? [{ rotulo: W.aSala, valor: encher(W.abertaAteQuando, { quando }) }] : []),
        ...(nDupla ? [{ rotulo: nDupla, valor: W.leQueParou }] : []),
      ],
      botao: { rotulo: W.voltarAoMenu, papel: "secundario" }, ficar: W.continuarJogando };
  }
  return { ...base, id: "levantarEntrou", titulo: W.levantarTitulo,
    frase: encher(W.levantarFraseEntrou, { dupla: nDupla, eu: texto(eu.nome), parado: pronomesDe(eu.nome, oSexoDaFicha(eu)).parado }),
    linhas: [
      ...(quando ? [{ rotulo: W.oSeuLugar, valor: encher(W.guardadoAte, { quando }) }] : []),
      { rotulo: W.aSuaCampanhaSolo, valor: W.intacta },
    ],
    botao: { rotulo: W.voltarAoMenu, papel: "secundario" }, ficar: W.continuarJogando };
}

/* ---------------- O CARTÃO, A RECUSA, A NOTA (E, D, A) ---------------- */

/* E1 · por baixo do cartão, na tela do dono */
export function notaDoCartaoDoDono(nomeDaDupla) {
  return encher(PALAVRAS_DA_SALA.soVoceVe, { nome: texto(nomeDaDupla) });
}

/* E3 · «A ida ao porto não aconteceu: Lia escreveu que fica. A mesa anda
   junta.» — oQue é a frase inteira do que não aconteceu */
export function notaDaRecusa({ oQue, nome, escreveu } = {}) {
  if (!texto(oQue) || !texto(nome) || !texto(escreveu)) return "";
  return encher(PALAVRAS_DA_SALA.recusa, { oQue: texto(oQue), nome: texto(nome), escreveu: texto(escreveu) });
}

/* a nota do Mestre (Aviso) na página: «Bento saiu da mesa.» */
export function notaDuplaSaiu(nome) {
  return texto(nome) ? encher(PALAVRAS_DA_SALA.duplaSaiu, { nome: texto(nome) }) : "";
}

/* ---------------- A LUTA A DOIS (F, §8) ---------------- */

/* «É A SUA VEZ» · «A VEZ DE BENTO» */
export function cabecalhoDaVez(vezDe, nome) {
  return vezDe === "eu" ? PALAVRAS_DA_SALA.suaVez : encher(PALAVRAS_DA_SALA.vezDoOutro, comNome(nome));
}

/* A tira da rodada (F1, F1b): null quando a vez é sua (a mão de sempre).
   entrada: { vezDe: "eu" | "dupla", eu: { acao }, dupla: { nome, sexo,
   acao, presenca }, souQuemAbriu } */
export function aTiraDaRodada(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  if (e.vezDe !== "dupla") return null;
  const W = PALAVRAS_DA_SALA;
  const dupla = ehObjeto(e.dupla) ? e.dupla : {};
  const nomes = comNome(dupla.nome, oSexoDaFicha(dupla));
  const minha = falaAEspera({ ...(ehObjeto(e.eu) ? e.eu : {}), sou: true });
  const dela = falaAEspera({ ...dupla, sou: false, luta: true });
  const sumiu = dela.estado === "semResposta" || dela.estado === "saiu";
  return {
    titulo: cabecalhoDaVez("dupla", dupla.nome),
    frase: encher(W.escolheNoAparelho, nomes),
    linhas: [minha, dela],
    seguirSem: e.souQuemAbriu && sumiu ? aPropostaDeSeguirSem({ nome: dupla.nome, sexo: oSexoDaFicha(dupla), luta: true }) : null,
  };
}

/* F3 · a nota sobre o tapete, por uma rodada */
export function notaEmGuarda(nome) {
  return texto(nome) ? encher(PALAVRAS_DA_SALA.emGuarda, { nome: texto(nome) }) : "";
}

/* O QUE A TELA DA LUTA SABE DA SALA (§8; SA-H). null fora da sala, ou sem o herói de outro humano no grupo: a luta do
   solo não recebe nada.
   entrada: { vez (a de oPeEmSala), heroi (o da frente), grupo, registro (as linhas da rodada que fechou), fim }
   Devolve { eu, dupla: { nome, chama }, vezDe: "eu" | "dupla" | "" (a mesa parou), legenda, nomeDaVez, guardas: [nome de cada peça em
   guarda], nota (o nome de quem não escolheu, para a nota sobre o tapete; nunca o de quem lê) } */
export function aSalaNaLuta(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const v = ehObjeto(e.vez) ? e.vez : null;
  const heroi = ehObjeto(e.heroi) ? texto(e.heroi.nome) : "";
  const outro = (Array.isArray(e.grupo) ? e.grupo : []).find((g) => ehObjeto(g) && g.deJogador === true);
  if (!v || !outro || !heroi) return null;
  const nome = texto(outro.nome), curto = oNomeNaSala(nome, heroi);
  const eu = ehObjeto(v.eu) ? v.eu : {}, ela = ehObjeto(v.dupla) ? v.dupla : {};
  const vezDe = oPeEmSala(v).modo === "mesaParou" ? "" : texto(eu.acao) && !texto(ela.acao) ? "dupla" : "eu";
  const emGuarda = e.fim ? [] : (Array.isArray(e.registro) ? e.registro : []).filter((l) => ehObjeto(l) && l.guarda && (l.quem === nome || l.quem === heroi));
  return {
    eu: heroi, dupla: { nome, chama: (ehObjeto(ela.presenca) && ela.presenca.chama) || "acesa" },
    vezDe, legenda: vezDe ? cabecalhoDaVez(vezDe, curto) : "", nomeDaVez: vezDe === "dupla" ? curto : oNomeNaSala(heroi, nome),
    guardas: [...new Set(emGuarda.map((l) => l.quem))],
    nota: emGuarda.some((l) => l.quem === nome && l.guarda === "semFrase") ? curto : "",
  };
}

/* a etiqueta de um nome na luta ou na mesa: { tipo, chama, nome } ou null (o companheiro da história, o inimigo, o solo) */
export function etiquetaDe(sala, nome) {
  if (!ehObjeto(sala) || !texto(nome)) return null;
  const ela = ehObjeto(sala.dupla) ? sala.dupla : {};
  const tipo = etiquetaDoHeroi({ aFrente: nome === sala.eu, deJogador: nome === ela.nome });
  return tipo ? { tipo, chama: ela.chama || "acesa", nome } : null;
}

/* ---------------- A FICHA À FRENTE (B, C, G; §9) ----------------
   O herói da frente é o de quem segura o aparelho («VOCÊ»); o de outro humano
   traz «SUA DUPLA» (deJogador); o companheiro da história não traz nada. */
export function etiquetaDoHeroi({ aFrente = false, deJogador = false, emSala = true } = {}) {
  if (!emSala) return null;
  if (aFrente) return "voce";
  return deJogador ? "dupla" : null;
}

/* o rótulo da pilha de moedas: «suas moedas» em sala; o de sempre fora dela */
export function rotuloDasMoedas(emSala, deSempre) {
  return emSala ? PALAVRAS_DA_SALA.suasMoedas : texto(deSempre);
}

/* o nome acessível da etiqueta da dupla: «Lia, sua dupla, ligada» (§15) */
export function rotuloDaEtiqueta(nome, chama) {
  const W = PALAVRAS_DA_SALA;
  return encher(W.rotuloDaEtiqueta, { nome: texto(nome), estado: W.estadoDaEtiqueta[chama] || W.estadoDaEtiqueta.acesa });
}

