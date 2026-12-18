/* ============================================================
   A CONTA — O QUE A TELA SABE (pacote CT2a, 17/12/2026) — Taverna

   A forma é a de `mente/formas.md`, seção «CT · a entrada, a conta e o
   limite do dia» (lote F7 do Figma); a planta é
   `mente/lancamento/a-conta-a-assinatura-e-a-sala.md`. Este módulo é a
   metade que se prova em Node: o que cada folha mostra, em cada estado, a
   partir do que entra. Sem rede, sem React, sem `localStorage`, sem nome de
   provedor: quem fala com o serviço de contas é o App (pacote CT2), e daqui
   só sai o que desenhar e o que a próxima transição é.

   O QUE MORA AQUI
   · ENTRADA — a validade do link e a espera para pedir outro (são os
     valores do provedor de login; a tela lê daqui e o provedor é
     configurado igual, nunca a frase à mão);
   · os estados da folha de entrar (os dez do quadro 370:23964), as
     transições e a validação do e-mail (§5, §14: valida-se ao pedir, nunca
     enquanto se digita);
   · a folha «A conta» para visitante, grátis, assinante e assinatura
     cancelada (§6), e os dois vereditos (cancelar, apagar);
   · o limite do dia: a nota de perto do fim e o pé fechado nos três casos
     (§7), e a folha «Jogar mais»;
   · duas campanhas, um lugar (§8): os dois lados e o veredito;
   · as tabelas de palavras (§9), em PT-BR, exatamente como a forma escreve.

   AS LEIS QUE ESTE MÓDULO GUARDA
   · A conta nunca é vendida como mais turnos (§1.2): nenhuma frase do
     visitante diz que a conta dá turno; quatro dizem que não dá.
   · Sem preço, nenhuma porta de assinar (§12.3): nem o recibo, nem a
     proposta «Assinar», nem «em breve». O preço é dado que entra; sem ele,
     a vista não traz a proposta.
   · A hora da virada é escrita, nunca «amanhã» solto (§1.3, §12.2): a hora
     local de `viraEm`, «hoje» na mesma data local, «amanhã» na seguinte.
     A tela ignora `frase` de `resumoDoDireito` (o texto do servidor) e monta
     a sua com PALAVRAS_DO_LIMITE — uma fonte só para a tela.
   · Nenhuma campanha pré-escolhida (§12.8).

   O FUSO. A hora que a tela escreve é a de quem joga. Para a conta ser a
   mesma em qualquer máquina (a lei da semente), o fuso entra por argumento
   (`fusoMin`: minutos a somar ao UTC; Brasília é -180). `fusoDoAparelho`
   é o único ponto que lê o relógio do aparelho, e só o painel o chama.
   ============================================================ */
import { PLANOS_DE_JOGO, AVISO_DO_FIM, turnosDeChamadas, quandoODiaVira } from "./o-direito-de-jogar.js";
import { LIMITE_DO_DIA } from "./estilo.js";

const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const texto = (x) => (typeof x === "string" ? x : "");
/* um instante em ms: null, vazio e lixo não são a meia-noite de 1970 */
const instante = (x) => (x == null || x === "" || typeof x === "boolean" ? NaN : Number(x));
const inteiro = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.floor(n) : null; };
const trocar = (modelo, valores) => String(modelo).replace(/\{(\w+)\}/g, (m, k) => (valores && valores[k] != null ? String(valores[k]) : m));
/* o espaço que não quebra: «R$ 19,90 por mês» nunca se parte (§7) */
const NBSP = " ";

/* ---------------- ENTRADA (§11) ---------------- */
export const ENTRADA = Object.freeze({
  /* o link que chega por e-mail vale por isto, e só uma vez */
  linkMinutos: 60,
  /* quanto se espera para pedir outro link */
  esperaSegundos: 60,
  /* o e-mail mais longo que se aceita (RFC 5321: 254) */
  emailMax: 254,
});

/* ---------------- O TEMPO NA TELA ---------------- */
const MS_MIN = 60 * 1000;
const MS_DIA = 24 * 60 * MS_MIN;
const MESES = Object.freeze(["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]);

/* o fuso do aparelho, em minutos a somar ao UTC (Brasília: -180). O único
   ponto que lê o relógio local; sem ele, Brasília. */
export const FUSO_PADRAO = -180;
export function fusoDoAparelho(agora) {
  try { const d = new Date(Number.isFinite(instante(agora)) ? Number(agora) : Date.now()); const f = -d.getTimezoneOffset(); return Number.isFinite(f) ? f : FUSO_PADRAO; } catch (e) { return FUSO_PADRAO; }
}
const fusoLido = (f) => (Number.isFinite(Number(f)) ? Number(f) : FUSO_PADRAO);
const local = (ms, fusoMin) => new Date(Number(ms) + fusoLido(fusoMin) * MS_MIN);
const dois = (n) => String(n).padStart(2, "0");
const dataLocal = (ms, fusoMin) => local(ms, fusoMin).toISOString().slice(0, 10);

/* «21:00» — a hora local de um instante */
export function horaLocal(ms, fusoMin) {
  if (!Number.isFinite(instante(ms))) return "";
  const d = local(ms, fusoMin);
  return `${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}`;
}
/* «hoje» quando cai na mesma data local de agora; «amanhã» quando na seguinte */
export function hojeOuAmanha(ms, agora, fusoMin) {
  if (!Number.isFinite(instante(ms)) || !Number.isFinite(instante(agora))) return "";
  const a = dataLocal(agora, fusoMin), b = dataLocal(ms, fusoMin);
  if (a === b) return PALAVRAS_DO_TEMPO.hoje;
  return dataLocal(Number(agora) + MS_DIA, fusoMin) === b ? PALAVRAS_DO_TEMPO.amanha : "";
}
/* «hoje às 05:00» · «amanhã às 05:00» — a hora de um instante que vem, dita
   de um jeito só (pacote CT2d, 18/12). Quem diz a virada do dia (a folha «A
   conta», a nota do dia, o pé fechado, «Jogar mais», a folha de entrar pelo
   limite) e a hora em que a sala fecha leem daqui, e de nenhum outro lugar:
   a mesma hora nunca sai com duas caras. A hora é a do aparelho (`fusoMin`);
   a virada é às 05:00 de Brasília (VIRADA_DO_DIREITO), e quem está em
   Lisboa lê 08:00 ou 09:00. "" sem relógio, ou mais longe que amanhã. */
export function diaEHora(ms, agora, fusoMin) {
  const dia = hojeOuAmanha(ms, agora, fusoMin);
  if (!dia) return "";
  return trocar(PALAVRAS_DO_TEMPO.diaEHora, { dia, hora: horaLocal(ms, fusoMin) });
}
/* «daqui a 3 h 20 min» · «daqui a 40 min» · «em instantes» (menos de 1 min) */
export function contagemAte(ms, agora) {
  const d = instante(ms) - instante(agora);
  if (!Number.isFinite(d)) return "";
  if (d < MS_MIN) return PALAVRAS_DO_TEMPO.emInstantes;
  const minutos = Math.floor(d / MS_MIN);
  const h = Math.floor(minutos / 60), m = minutos % 60;
  if (h > 0 && m > 0) return trocar(PALAVRAS_DO_TEMPO.horasEMinutos, { h, m });
  if (h > 0) return trocar(PALAVRAS_DO_TEMPO.horas, { h });
  return trocar(PALAVRAS_DO_TEMPO.minutos, { m });
}
/* «14 de janeiro de 2027» — a data por extenso, no fuso de quem joga */
export function dataPorExtenso(ms, fusoMin) {
  if (!Number.isFinite(instante(ms))) return "";
  const d = local(ms, fusoMin);
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}
/* «hoje» · «ontem» · «14/12» — o dia de um instante passado */
function diaPassado(ms, agora, fusoMin) {
  const b = dataLocal(ms, fusoMin);
  if (b === dataLocal(agora, fusoMin)) return PALAVRAS_DO_TEMPO.hoje;
  if (b === dataLocal(Number(agora) - MS_DIA, fusoMin)) return PALAVRAS_DO_TEMPO.ontem;
  const d = local(ms, fusoMin);
  return `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}`;
}
/* «hoje, às 17:38» · «ontem, às 22:10» · «14/12, às 22:10» (§9, `ultimaJogada`) */
export function ultimaJogada(ms, agora, fusoMin) {
  if (!Number.isFinite(instante(ms)) || !Number.isFinite(instante(agora))) return "";
  return trocar(PALAVRAS_DO_TEMPO.ultimaJogada, { dia: diaPassado(ms, agora, fusoMin), hora: horaLocal(ms, fusoMin) });
}
/* «Guardada na conta há 2 minutos (hoje às 17:38).» (§9, `guardadaHa`) */
export function guardadaHa(ms, agora, fusoMin) {
  if (!Number.isFinite(instante(ms)) || !Number.isFinite(instante(agora))) return "";
  const d = Math.max(0, Number(agora) - Number(ms));
  const min = Math.floor(d / MS_MIN), h = Math.floor(min / 60), dias = Math.floor(h / 24);
  const W = PALAVRAS_DO_TEMPO;
  const tempo = min < 1 ? W.menosDeUmMinuto : min < 60 ? (min === 1 ? W.umMinuto : trocar(W.minutosCheios, { n: min }))
    : h < 24 ? (h === 1 ? W.umaHora : trocar(W.horasCheias, { n: h })) : (dias === 1 ? W.umDia : trocar(W.diasCheios, { n: dias }));
  return trocar(PALAVRAS_DA_CONTA.guardadaHa, { tempo, dia: diaPassado(ms, agora, fusoMin), hora: horaLocal(ms, fusoMin) });
}

export const PALAVRAS_DO_TEMPO = Object.freeze({
  hoje: "hoje", amanha: "amanhã", ontem: "ontem",
  diaEHora: "{dia} às {hora}",
  emInstantes: "em instantes",
  horasEMinutos: "daqui a {h} h {m} min", horas: "daqui a {h} h", minutos: "daqui a {m} min",
  ultimaJogada: "{dia}, às {hora}",
  menosDeUmMinuto: "menos de um minuto", umMinuto: "1 minuto", minutosCheios: "{n} minutos",
  umaHora: "1 hora", horasCheias: "{n} horas", umDia: "1 dia", diasCheios: "{n} dias",
});

/* ---------------- AS PALAVRAS (§9) ----------------
   Tudo o que está entre aspas angulares na forma é o texto exato. Os
   rótulos em caixa alta da forma («RECEBER O LINK») são o mesmo texto com a
   caixa do botão principal: a tabela guarda a frase, a peça põe a caixa. */
export const PALAVRAS_DA_ENTRADA = Object.freeze({
  casa: "A CASA", casaPasso: "A CASA · PASSO 1 DE 2", voltar: "Voltar",
  titulo: Object.freeze({ entrar: "ENTRAR", enviado: "O LINK FOI ENVIADO", vencido: "O LINK NÃO VALE MAIS", entrou: "VOCÊ ENTROU" }),
  razao: "Com conta, a sua campanha vai com você para qualquer aparelho.",
  razaoAssinar: "Para assinar, a casa precisa saber de quem é a assinatura. Entre: o passo seguinte mostra o preço antes de qualquer cobrança.",
  naoMuda: "A conta não muda quanto você joga por dia.",
  naoMudaLimite: "A conta não dá mais turnos hoje: a mesa reabre {quando}. O que a conta faz é guardar a campanha.",
  google: "Continuar com o Google",
  ou: "ou",
  rotuloEmail: "SEU E-MAIL", convite: "nome@exemplo.com",
  receber: "Receber o link",
  razaoVazio: "Escreva o seu e-mail e a casa manda o link.",
  incompleto: "Esse e-mail parece incompleto. Confira o que vem depois do @.",
  enviando: "Enviando…",
  semSenha: "Não existe senha: abrir o link que chega no seu e-mail é entrar.",
  guarda: "A casa guarda só o seu e-mail e a sua campanha. Entrar é aceitar os termos de uso e a política de privacidade.",
  termos: "Termos de uso", privacidade: "Política de privacidade",
  enviadoPara: "A casa mandou um link para",
  abra: "Abra o e-mail e toque no link. É só isso: você entra.",
  linkValePor: "O link vale por", funciona: "Funciona", umaVez: "uma vez",
  umaHora: "1 hora", horas: "{n} horas", minutos: "{n} minutos",
  notaDoAparelho: "O link faz entrar no aparelho e no navegador em que for aberto. Para entrar aqui, abra o e-mail aqui.",
  mandarOutro: "Mandar outro link",
  pedirOutroEm: "Dá para pedir outro em {s} s.",
  jaDa: "Já dá para pedir outro link",
  spam: "Não chegou? Veja também a caixa de spam.",
  outroEmail: "Usar outro e-mail",
  vencido: "Cada link vale por {validade} e só funciona uma vez. Este já venceu ou já foi usado.",
  receberOutro: "Receber outro link",
  semRede: "Sem conexão: o pedido não saiu daqui. O seu e-mail continua escrito.",
  tentarDeNovo: "Tentar de novo",
  voltarAMesa: "Voltar à mesa",
  outroAparelho: "Em outro aparelho, entre com este e-mail e a campanha estará lá.",
  /* o que «entrou» diz, caso a caso (§5) */
  entrou: Object.freeze({
    subiu: "A campanha deste aparelho agora também está na sua conta.",
    desceu: "A sua campanha está neste aparelho.",
    vazias: "Quando você começar uma campanha, ela fica guardada na conta.",
    atualizada: "A campanha foi atualizada com a jogada mais recente.",
    heroi: "{heroi}, nível {nivel}",
    guardadaAgora: "guardada agora", trazida: "trazida da conta", atualizadaValor: "atualizada",
  }),
});

export const PALAVRAS_DA_CONTA = Object.freeze({
  casa: "A CASA", voltar: "Voltar",
  titulo: "A CONTA", tituloVisitante: "VISITANTE",
  hojeAMesa: "HOJE À MESA", oPlano: "O PLANO", aCampanha: "A CAMPANHA", sair: "SAIR",
  restam: "Restam {n} de {teto} turnos hoje",
  /* a forma só escreve o plural; com um turno, o singular da nota do dia (§7) */
  restaUm: "Resta 1 de {teto} turnos hoje",
  cadaConta: "Cada conta vale {n} turnos.",
  oDiaVira: "O dia vira {quando}, {contagem}.",
  planos: Object.freeze({ visitante: "Visitante", gratis: "Grátis", assinante: "Assinante" }),
  turnosPorDia: "{n} turnos por dia",
  visitanteMora: "Sem conta, a campanha mora só neste aparelho.",
  entrar: "Entrar",
  entrarNota: "A conta guarda a campanha em qualquer aparelho. Não muda quanto se joga por dia.",
  valeAte: "Vale até",
  renovaEm: "Renova em {data}",
  preco: "R$ {preco}",
  salaADois: "A sala a dois", vocePodeAbrir: "você pode abrir",
  gerenciar: "Gerenciar o pagamento", gerenciarNota: "Abre a página de quem cobra: cartão, recibos, forma de pagar.",
  cancelar: "Cancelar a assinatura", cancelarNota: "Cancelar não corta o plano na hora: ele vale até {data}.",
  ate: "até {data}", renovacao: "Renovação", cancelada: "cancelada",
  canceladaNota: "Nada mais é cobrado. Depois dessa data você volta ao plano grátis: {n} turnos por dia.",
  voltarARenovar: "Voltar a renovar",
  /* o recibo da assinatura (§6) */
  recibo: Object.freeze({
    titulo: "A ASSINATURA",
    turnosPorDia: "Turnos por dia", hojeVoceTem: "Hoje você tem {n}.",
    salaADois: "A sala a dois", voceAbreAMesa: "você abre a mesa", convidaSemPagar: "Quem você convida entra sem pagar.",
    lugarDoPreco: "o preço", porMes: "por mês",
    renova: "Renova todo mês até você cancelar. Cancelar é aqui na conta, a qualquer hora, e o plano vale até o fim do mês já pago.",
    assinar: "Assinar",
    pagamento: "O pagamento acontece na página de quem cobra. A casa não vê nem guarda o seu cartão.",
  }),
  campanhaNaConta: "{heroi}, nível {nivel}", naConta: "na conta",
  guardadaHa: "Guardada na conta há {tempo} ({dia} às {hora}).",
  guardarAgora: "Guardar agora", guardando: "Guardando…", guardadaAgora: "Guardada na conta agora.",
  guardarSemRede: "Sem conexão: a campanha continua guardada neste aparelho. Tente de novo.",
  guardarEmArquivo: "Guardar em arquivo", guardarEmArquivoNota: "Baixa um arquivo com a campanha inteira.",
  sairDesta: "Sair desta conta", sairNota: "Só neste aparelho. A campanha continua aqui e na conta.",
  apagar: "Apagar a minha conta", apagarNota: "Apaga o e-mail e a campanha guardada na conta. Não volta.",
  /* os dois vereditos (§6) */
  cancelarTitulo: "CANCELAR A ASSINATURA?", oQueAcontece: "O QUE ACONTECE",
  oPlanoValeAte: "O plano vale até", depoisDisso: "Depois disso", novasCobrancas: "Novas cobranças", nenhuma: "nenhuma",
  aCampanhaEAConta: "A campanha e a conta", ficamComoEstao: "ficam como estão",
  cancelarVolta: "Dá para voltar a renovar até essa data, aqui mesmo.",
  manterAssinatura: "Manter a assinatura",
  apagarTitulo: "APAGAR A CONTA?", oQueSeApaga: "O QUE SE APAGA", oSeuEmail: "O seu e-mail", aCampanhaNaConta: "A campanha na conta",
  oQueFica: "O QUE FICA", aCampanhaNesteAparelho: "A campanha neste aparelho", continuaAqui: "continua aqui",
  naoVolta: "Isso não volta: a casa não fica com cópia.",
  paraConfirmar: "PARA CONFIRMAR, ESCREVA «APAGAR»", palavra: "apagar",
  apagarParaSempre: "Apagar a conta para sempre", apagarRazao: "Escreva «apagar» no campo para liberar.",
  manterConta: "Manter a conta",
});

export const PALAVRAS_DO_LIMITE = Object.freeze({
  perto: "Restam {n} turnos à mesa hoje. O dia vira {quando}.",
  pertoTelefone: "Restam {n} turnos hoje. O dia vira {quando}.",
  pertoUm: "Resta 1 turno hoje. O dia vira {quando}.",
  ver: "ver",
  fechou: "O MESTRE FECHOU O LIVRO POR HOJE",
  jogouOsDeHoje: "Você jogou os {teto} turnos de hoje.",
  aMesaReabre: "A mesa reabre {quando}, {contagem}.",
  assinante: "Você jogou os {teto} turnos de hoje: é o que a mesa aguenta num dia. Ela reabre {quando}, {contagem}.",
  campanhaAparelho: "A campanha está guardada neste aparelho.",
  campanhaConta: "A campanha está guardada na sua conta e neste aparelho.",
  criarConta: "Criar conta", criarContaPreco: "Guarda a campanha em qualquer aparelho. Não dá mais turnos hoje.",
  assinar: "Assinar", assinarPreco: "{turnos} turnos por dia: você continua hoje. R$ {preco} por mês.",
  diario: "O Diário", codex: "O Códex", guardarEmArquivo: "Guardar em arquivo",
  /* «Jogar mais» (§7) */
  jogarMais: "JOGAR MAIS",
  jogouOsDeHojeForte: "Você jogou os {teto} turnos de hoje",
  reabreComOuSem: "A mesa reabre {quando}, {contagem}, com ou sem assinatura.",
  assinandoAgora: "Assinando agora, você continua hoje mesmo: o dia passa a ter {n} turnos, e os {teto} já jogados contam.",
});

export const PALAVRAS_DAS_DUAS_CAMPANHAS = Object.freeze({
  casa: "A CASA", decidirDepois: "Decidir depois",
  titulo: "DUAS CAMPANHAS, UM LUGAR",
  pergunta: "Há uma campanha neste aparelho e outra na sua conta. Só uma continua nos dois. Qual?",
  origem: Object.freeze({ aparelho: "NESTE APARELHO", conta: "NA SUA CONTA" }),
  quem: "{raca}, {classe} · nível {nivel}",
  lugar: "Lugar", diaDeJogo: "Dia de jogo", ultimaJogada: "Última jogada",
  maisRecente: "A mais recente das duas.", estaContinua: "ESTA CONTINUA",
  continuar: "Continuar", razao: "Escolha uma das duas. Nada muda até você confirmar.",
  oQueAcontece: "O QUE ACONTECE",
  continua: "continua, aqui e na conta", saiDoAparelho: "sai deste aparelho", saiDaConta: "sai da conta",
  baixada: "Antes de sair, a campanha de {outra} é baixada em arquivo para este aparelho. Para voltar a ela: «A campanha em arquivo», na chegada.",
  continuarCom: "Continuar com {nome}",
  pe: "«Decidir depois»: você joga a deste aparelho e a conta não é tocada. A pergunta volta na próxima vez que você entrar.",
  falhou: "O arquivo não foi baixado, então nada mudou. Tente de novo.",
  /* o nome acessível do cartão lê tudo (§14) */
  rotuloDoCartao: "{origem}: {nome}, {quem}. Lugar: {lugar}. Dia de jogo: {dia}. Última jogada: {ultima}.",
});

/* As portas (§4): a chegada e o escudo. A tabela nasce aqui com as outras
   (§9 pede as cinco); quem desenha as portas é o pacote da fiação. */
export const PALAVRAS_DA_PORTA = Object.freeze({
  jaTenhoConta: "Já tenho conta", entrar: "Entrar", aConta: "A conta",
  moraSo: "Mora só neste aparelho.", hoje: "Hoje", restam: "restam {n} de {teto} turnos",
  comContaVai: "Com conta, ela vai com você para qualquer aparelho. Não muda quanto se joga por dia.",
  celularPlano: "{plano} · restam {n} de {teto} turnos hoje",
  celularMoraSo: "A campanha mora só neste aparelho.",
});

/* ---------------- O E-MAIL ----------------
   «Tem forma de e-mail»: algo antes do @, um domínio com ponto depois, sem
   espaço. Não é a verificação (essa é o link chegar); é o que acende o
   âmbar. Devolve o e-mail limpo, ou "" quando não tem forma. */
export function emailComForma(bruto) {
  const s = texto(bruto).trim();
  if (!s || s.length > ENTRADA.emailMax) return "";
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(s) ? s : "";
}

/* ---------------- A FOLHA DE ENTRAR: OS ESTADOS ----------------
   O estado é um objeto plano; cada transição devolve outro (nunca muta).
   · fase: "escrevendo" | "enviando" | "enviado" | "vencido" | "entrou"
   · erro: "" | "incompleto" | "semRede"   (só na fase escrevendo)
   · abertaPor: "porta" | "limite" | "assinar"   (os estados 9 e 10)
   · email, enviadoEm (ms), desfecho (o veredito de §5, na fase entrou)
   Os dez estados do quadro são lidos de (fase, erro, email, espera). */
export const FASES_DA_ENTRADA = Object.freeze(["escrevendo", "enviando", "enviado", "vencido", "entrou"]);
export const ABERTA_POR = Object.freeze(["porta", "limite", "assinar"]);

export function entradaNova(opcoes) {
  const o = ehObjeto(opcoes) ? opcoes : {};
  return { fase: "escrevendo", erro: "", abertaPor: ABERTA_POR.includes(o.abertaPor) ? o.abertaPor : "porta", email: texto(o.email).slice(0, ENTRADA.emailMax), enviadoEm: null, desfecho: null };
}
const daEntrada = (e) => (ehObjeto(e) && FASES_DA_ENTRADA.includes(e.fase) ? e : entradaNova());

/* escrever limpa o erro: o erro aparece ao pedir, nunca enquanto se digita (§14) */
export function aoEscrever(e, valor) {
  const x = daEntrada(e);
  if (x.fase !== "escrevendo" && x.fase !== "vencido") return x;
  return { ...x, email: texto(valor).slice(0, ENTRADA.emailMax), erro: "" };
}
/* pedir o link (o principal, ou Enter no campo). Devolve o estado e a intenção:
   { estado, pedir: "" | email } — `pedir` é o que o App manda ao serviço. */
export function aoPedirOLink(e, agora) {
  const x = daEntrada(e);
  const pode = x.fase === "escrevendo" || x.fase === "vencido" || (x.fase === "enviado" && esperaRestante(x, agora) === 0);
  if (!pode) return { estado: x, pedir: "" };
  const email = emailComForma(x.email);
  if (!email) return { estado: { ...x, fase: "escrevendo", erro: "incompleto" }, pedir: "" };
  return { estado: { ...x, fase: "enviando", erro: "", email }, pedir: email };
}
/* a volta do pedido: { ok } ou { semRede } */
export function aoVoltarOPedido(e, volta, agora) {
  const x = daEntrada(e);
  if (x.fase !== "enviando") return x;
  const v = ehObjeto(volta) ? volta : {};
  if (v.ok === true) return { ...x, fase: "enviado", erro: "", enviadoEm: Number.isFinite(instante(agora)) ? Number(agora) : null };
  return { ...x, fase: "escrevendo", erro: "semRede" };
}
/* «Usar outro e-mail»: volta à folha vazia de link, com o e-mail escrito para editar */
export function aoUsarOutroEmail(e) {
  const x = daEntrada(e);
  return { ...x, fase: "escrevendo", erro: "", enviadoEm: null };
}
/* o link aberto venceu ou já foi usado (o App sabe pela volta do serviço) */
export function aoLinkVencido(e, email) {
  const x = daEntrada(e);
  return { ...x, fase: "vencido", erro: "", email: texto(email) || x.email, enviadoEm: null };
}
/* entrou: o desfecho é o veredito das duas campanhas (§5, §8) */
export function aoEntrar(e, email, desfecho) {
  const x = daEntrada(e);
  return { ...x, fase: "entrou", erro: "", email: texto(email) || x.email, desfecho: ehObjeto(desfecho) ? desfecho : null };
}
/* quantos segundos faltam para poder pedir outro link (0 = já dá) */
export function esperaRestante(e, agora) {
  const x = daEntrada(e);
  if (x.fase !== "enviado" || !Number.isFinite(Number(x.enviadoEm)) || !Number.isFinite(instante(agora))) return 0;
  const falta = x.enviadoEm + ENTRADA.esperaSegundos * 1000 - Number(agora);
  return falta > 0 ? Math.ceil(falta / 1000) : 0;
}
/* a validade do link, em palavras («1 hora») */
export function validadeDoLink() {
  const W = PALAVRAS_DA_ENTRADA;
  const m = ENTRADA.linkMinutos;
  if (m % 60 === 0) return m === 60 ? W.umaHora : trocar(W.horas, { n: m / 60 });
  return trocar(W.minutos, { n: m });
}

/* O QUE A FOLHA DE ENTRAR DESENHA, num estado. `contexto`: { agora, fusoMin,
   resumo } (o resumo do direito, para o estado 9). Devolve:
   { corpo, chave, casa, titulo, frases: [{ texto, voz }], google, campo,
     erro, botao, depois: [...], outroEmail, recibo, voltarAMesa }
   `voz`: "prop" (a frase) | "nota" (a voz baixa) | "forte" (o e-mail). */
export function vistaDaEntrada(estado, contexto) {
  const x = daEntrada(estado);
  const c = ehObjeto(contexto) ? contexto : {};
  const W = PALAVRAS_DA_ENTRADA;
  const casa = x.abertaPor === "assinar" ? W.casaPasso : W.casa;
  const base = { corpo: x.fase, chave: "semConta", casa, titulo: W.titulo.entrar, frases: [], google: false, campo: null, erro: null, botao: null, depois: [], outroEmail: false, recibo: [], voltarAMesa: false, estado: "" };
  if (x.fase === "enviado") {
    const s = esperaRestante(x, c.agora);
    return { ...base, corpo: "enviado", chave: "carta", titulo: W.titulo.enviado, estado: s > 0 ? "enviado" : "podeOutro",
      frases: [{ texto: W.enviadoPara, voz: "prop" }, { texto: x.email, voz: "forte" }, { texto: W.abra, voz: "prop" }],
      recibo: [{ rotulo: W.linkValePor, valor: validadeDoLink() }, { rotulo: W.funciona, valor: W.umaVez }],
      depois: [{ texto: W.notaDoAparelho, voz: "nota" }],
      botao: s > 0 ? { rotulo: W.mandarOutro, papel: "impedido", razao: trocar(W.pedirOutroEm, { s }) } : { rotulo: W.mandarOutro, papel: "secundario", razao: W.spam },
      anuncio: s > 0 ? "" : W.jaDa,
      outroEmail: true };
  }
  if (x.fase === "entrou") {
    const d = desfechoAoEntrar(x.desfecho);
    return { ...base, corpo: "entrou", chave: "comConta", titulo: W.titulo.entrou, estado: "entrou",
      frases: [{ texto: x.email, voz: "forte" }, ...(d.frase ? [{ texto: d.frase, voz: "prop" }] : [])],
      recibo: d.recibo ? [d.recibo] : [], depois: [{ texto: W.outroAparelho, voz: "nota" }], voltarAMesa: true };
  }
  if (x.fase === "vencido") {
    return { ...base, corpo: "vencido", titulo: W.titulo.vencido, estado: "vencido",
      frases: [{ texto: trocar(W.vencido, { validade: validadeDoLink() }), voz: "prop" }],
      campo: { valor: x.email, estado: x.email ? "escrito" : "vazio" },
      botao: { rotulo: W.receberOutro, papel: "principal" },
      googleDepois: true, google: true };
  }
  /* escrevendo ou enviando: o formulário (estados vazio, 1, 2, 3, 7, 9, 10) */
  const primeira = x.abertaPor === "assinar" ? W.razaoAssinar : W.razao;
  let segunda = W.naoMuda;
  if (x.abertaPor === "limite") {
    const r = ehObjeto(c.resumo) ? c.resumo : {};
    const quando = diaEHora(r.viraEm, c.agora, c.fusoMin);
    if (quando) segunda = trocar(W.naoMudaLimite, { quando });
  }
  const enviando = x.fase === "enviando";
  const comForma = !!emailComForma(x.email);
  const escrito = texto(x.email).trim() !== "";
  let botao, estadoN;
  if (enviando) { botao = { rotulo: W.enviando, papel: "impedido", razao: "" }; estadoN = "enviando"; }
  else if (x.erro === "semRede") { botao = { rotulo: W.tentarDeNovo, papel: "principal" }; estadoN = "semRede"; }
  else if (x.erro === "incompleto") { botao = { rotulo: W.receber, papel: "principal" }; estadoN = "incompleto"; }
  else if (comForma) { botao = { rotulo: W.receber, papel: "principal" }; estadoN = "escrito"; }
  else { botao = { rotulo: W.receber, papel: "impedido", razao: W.razaoVazio }; estadoN = "vazio"; }
  /* o âmbar só acende quando o e-mail tem forma (§5); o erro «incompleto» só
     vem ao pedir (Enter no campo), e aí o principal volta, como no estado 2 */
  return { ...base, corpo: "formulario", estado: estadoN,
    frases: [{ texto: primeira, voz: "prop" }, { texto: segunda, voz: "nota" }],
    google: true,
    campo: { valor: x.email, estado: enviando ? "impedido" : x.erro === "incompleto" ? "erro" : escrito ? "escrito" : "vazio" },
    erro: x.erro === "incompleto" ? W.incompleto : x.erro === "semRede" ? W.semRede : null,
    botao, depois: [{ texto: W.semSenha, voz: "nota" }], guarda: true };
}

/* ---------------- A IDENTIDADE DA CAMPANHA ----------------
   «A mesma campanha, uma à frente da outra» (§5) pede saber que duas
   campanhas são a mesma. O save de hoje NÃO tem um identificador: a
   semente do mundo (`aSementeDoMundo`) é «nome da campanha | gênero», e o
   nome da campanha é «A jornada de {primeiro nome}» — dois heróis com o
   mesmo nome no mesmo gênero dariam a mesma semente. Juntar as duas por
   engano apagaria uma; perguntar custa um toque. Por isso:
   · o campo NOVO e aditivo `campanhaId` (ignorado pela versão antiga), que
     nasce com a campanha (`novaIdentidadeDaCampanha`) — quem o grava no save
     é a fiação (pacote CT2/CT3: `CAMPOS` em estado.js e `retratoDoJogo`
     no App, juntos, como a suíte do estado exige);
   · sem identificador dos dois lados, são «duas», e a folha pergunta. A
     única exceção é a cópia exata (mesmo herói, mesma campanha, mesmo
     instante de gravação): aí não há o que perguntar. */
export const IDENTIDADE_DA_CAMPANHA = Object.freeze({ campo: "campanhaId", prefixo: "c-" });

/* FNV-1a de 32 bits, duas voltas: o bastante para não colidir entre as
   campanhas de uma pessoa (não é segredo nem assinatura) */
function hash32(s, base) {
  let h = base >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
export function novaIdentidadeDaCampanha(semente, nascidaEm) {
  const s = `${texto(semente)}|${Number.isFinite(Number(nascidaEm)) ? Number(nascidaEm) : ""}`;
  return IDENTIDADE_DA_CAMPANHA.prefixo + hash32(s, 2166136261) + hash32(s, 374761393);
}
/* CT2b (18/12), etapa 1: A IDENTIDADE SORTEADA. A campanha que nasce no jogo
   ganha o endereço dela do `crypto` do navegador — é um endereço, e não um
   lance do jogo: não sai da sorte da casa (a semente decide o mundo; o id
   só diz «esta campanha é esta»), e por isso não pesa na lei da semente.
   `cripto` entra por argumento (a suíte passa o seu; o App, o do
   navegador). Sem `crypto` nenhum (um navegador muito velho), o id sai do
   relógio (o de parede e o fino, mais um contador) pelo mesmo hash de `novaIdentidadeDaCampanha`:
   pior que o sorteio, e ainda assim um endereço de campanha, nunca vazio. Nunca a sorte da casa: gastá-la
   aqui mudaria o mundo que a semente decide (check-sem-random). */
let voltaDoRelogio = 0;
export const SORTEIO_DA_IDENTIDADE = Object.freeze({ bytes: 16 });
export function sortearIdentidadeDaCampanha(cripto) {
  const c = cripto === undefined ? (typeof globalThis !== "undefined" ? globalThis.crypto : null) : cripto;
  try {
    if (c && typeof c.getRandomValues === "function") {
      const b = c.getRandomValues(new Uint8Array(SORTEIO_DA_IDENTIDADE.bytes));
      let hex = "";
      for (let i = 0; i < b.length; i++) hex += b[i].toString(16).padStart(2, "0");
      if (hex.length === SORTEIO_DA_IDENTIDADE.bytes * 2) return IDENTIDADE_DA_CAMPANHA.prefixo + hex;
    }
  } catch (e) { /* cai no relógio */ }
  voltaDoRelogio += 1;
  const fino = typeof performance !== "undefined" && performance && typeof performance.now === "function" ? performance.now() : 0;
  return novaIdentidadeDaCampanha(String(fino) + "|" + voltaDoRelogio, Date.now());
}
/* a identidade que um save leva: a que ele já tem, ou uma nova (o save
   antigo ganha a dele na primeira gravação, e daí em diante é a mesma) */
export function identidadeOuNova(atual, cripto) {
  const id = typeof atual === "string" ? identidadeDaCampanha({ [IDENTIDADE_DA_CAMPANHA.campo]: atual }) : "";
  return id || sortearIdentidadeDaCampanha(cripto);
}
export function identidadeDaCampanha(save) {
  if (!ehObjeto(save)) return "";
  const id = save[IDENTIDADE_DA_CAMPANHA.campo];
  return typeof id === "string" && id.startsWith(IDENTIDADE_DA_CAMPANHA.prefixo) && id.length > IDENTIDADE_DA_CAMPANHA.prefixo.length ? id : "";
}

/* um lado da escolha, lido do save: null quando não há campanha */
export function ladoDaCampanha(save, origem) {
  if (!ehObjeto(save) || !ehObjeto(save.personagem)) return null;
  const p = save.personagem;
  const nome = texto(p.nome).trim();
  if (!nome) return null;
  const lugar = ehObjeto(save.lugar) && texto(save.lugar.nome) ? save.lugar.nome : texto(save.cidadeAtual);
  return {
    origem: origem === "conta" ? "conta" : "aparelho",
    id: identidadeDaCampanha(save),
    nome, primeiroNome: nome.split(/\s+/)[0],
    raca: texto(p.raca), classe: texto(p.classe), sexo: texto(p.sexo), semente: texto(p.semente),
    nivel: inteiro(p.nivel) || 1,
    lugar, dia: inteiro(save.dia),
    salvoEm: Number.isFinite(Number(save.salvoEm)) ? Number(save.salvoEm) : null,
    nomeCampanha: texto(save.nomeCampanha),
  };
}

/* O VEREDITO: dado o save do aparelho e o da conta.
   caso: "vazias" | "subir" (só o aparelho tem) | "trazer" (só a conta) |
         "mesma" (a mesma campanha; `adiantada` diz qual lado vale, "" quando
         são iguais) | "duas" (pergunta, nenhuma pré-escolhida).
   `pergunta`: só no caso «duas». `maisRecente`: o lado com o salvoEm maior
   (para a nota «A mais recente das duas.»), "" no empate. */
export function vereditoDasDuas(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const a = ladoDaCampanha(e.aparelho, "aparelho"), c = ladoDaCampanha(e.conta, "conta");
  const recente = (x, y) => (x && y && x.salvoEm != null && y.salvoEm != null && x.salvoEm !== y.salvoEm ? (x.salvoEm > y.salvoEm ? x.origem : y.origem) : "");
  if (!a && !c) return { caso: "vazias", pergunta: false, aparelho: null, conta: null, adiantada: "", maisRecente: "" };
  if (a && !c) return { caso: "subir", pergunta: false, aparelho: a, conta: null, adiantada: "aparelho", maisRecente: "" };
  if (!a && c) return { caso: "trazer", pergunta: false, aparelho: null, conta: c, adiantada: "conta", maisRecente: "" };
  const maisRecente = recente(a, c);
  const mesmaPorId = a.id && a.id === c.id;
  const copiaExata = !a.id && !c.id && a.salvoEm != null && a.salvoEm === c.salvoEm && a.nome === c.nome && a.nomeCampanha === c.nomeCampanha;
  if (mesmaPorId || copiaExata) return { caso: "mesma", pergunta: false, aparelho: a, conta: c, adiantada: maisRecente, maisRecente };
  return { caso: "duas", pergunta: true, aparelho: a, conta: c, adiantada: "", maisRecente };
}

/* o que «entrou» diz (§5), a partir do veredito */
export function desfechoAoEntrar(veredito) {
  const v = ehObjeto(veredito) ? veredito : { caso: "vazias" };
  const W = PALAVRAS_DA_ENTRADA.entrou;
  const heroi = (l) => (l ? trocar(W.heroi, { heroi: l.nome, nivel: l.nivel }) : "");
  if (v.caso === "subir") return { frase: W.subiu, recibo: { rotulo: heroi(v.aparelho), valor: W.guardadaAgora }, abreDuas: false };
  if (v.caso === "trazer") return { frase: W.desceu, recibo: { rotulo: heroi(v.conta), valor: W.trazida }, abreDuas: false };
  if (v.caso === "mesma") {
    const l = v.adiantada === "conta" ? v.conta : v.aparelho;
    return v.adiantada ? { frase: W.atualizada, recibo: { rotulo: heroi(l), valor: W.atualizadaValor }, abreDuas: false }
      : { frase: W.subiu, recibo: { rotulo: heroi(l), valor: W.guardadaAgora }, abreDuas: false };
  }
  if (v.caso === "duas") return { frase: "", recibo: null, abreDuas: true };
  return { frase: W.vazias, recibo: null, abreDuas: false };
}

/* ---------------- DUAS CAMPANHAS, UM LUGAR (§8) ----------------
   `escolhida`: "" | "aparelho" | "conta" — começa "" sempre. Devolve os dois
   cartões, o principal (impedido sem escolha) e, com escolha, «O QUE
   ACONTECE». A intenção do principal: { fica, sai, baixar } — o App baixa o
   arquivo de `baixar` e só depois troca (§8). */
export function vistaDasDuas(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const v = ehObjeto(e.veredito) ? e.veredito : vereditoDasDuas(e);
  if (!v || v.caso !== "duas") return null;
  const W = PALAVRAS_DAS_DUAS_CAMPANHAS;
  const escolhida = e.escolhida === "aparelho" || e.escolhida === "conta" ? e.escolhida : "";
  const cartao = (l) => {
    const quem = trocar(W.quem, { raca: l.raca, classe: l.classe.toLowerCase(), nivel: l.nivel });
    const ultima = ultimaJogada(l.salvoEm, e.agora, e.fusoMin);
    const dia = l.dia != null ? String(l.dia) : "";
    return {
      origem: l.origem, rotuloOrigem: W.origem[l.origem], nome: l.nome, quem,
      linhas: [{ rotulo: W.lugar, valor: l.lugar }, { rotulo: W.diaDeJogo, valor: dia }, { rotulo: W.ultimaJogada, valor: ultima }],
      maisRecente: v.maisRecente === l.origem, escolhida: escolhida === l.origem,
      heroi: { nome: l.nome, raca: l.raca, classe: l.classe, sexo: l.sexo, semente: l.semente },
      rotulo: trocar(W.rotuloDoCartao, { origem: W.origem[l.origem], nome: l.nome, quem, lugar: l.lugar, dia, ultima }),
    };
  };
  const cartoes = [cartao(v.aparelho), cartao(v.conta)];
  let acontece = null, principal = { rotulo: W.continuar, papel: "impedido", razao: W.razao, intencao: null };
  if (escolhida) {
    const fica = escolhida === "aparelho" ? v.aparelho : v.conta;
    const sai = escolhida === "aparelho" ? v.conta : v.aparelho;
    acontece = {
      linhas: [{ rotulo: fica.nome, valor: W.continua }, { rotulo: sai.nome, valor: escolhida === "aparelho" ? W.saiDaConta : W.saiDoAparelho }],
      nota: trocar(W.baixada, { outra: sai.primeiroNome }),
    };
    principal = { rotulo: trocar(W.continuarCom, { nome: fica.primeiroNome }), papel: "principal", razao: "", intencao: { fica: fica.origem, sai: sai.origem, baixar: sai.origem } };
  }
  return { titulo: W.titulo, pergunta: W.pergunta, cartoes, escolhida, acontece, principal, falhou: e.falhou === true ? W.falhou : "", pe: W.pe };
}

/* ---------------- HOJE À MESA: A FITA DE CONTAS (§6) ----------------
   Uma conta por turno até 20; acima disso, 20 contas, cada uma vale
   teto ÷ 20 (com a legenda). As gastas ficam à direita. */
export function fitaDoDia(restam, teto) {
  const t = Math.max(0, inteiro(teto) || 0), r = Math.max(0, Math.min(t, inteiro(restam) || 0));
  const max = LIMITE_DO_DIA.maxContas;
  if (t <= 0) return { contas: [], cada: 1, legenda: "" };
  const cada = t > max ? Math.ceil(t / max) : 1;
  const n = t > max ? max : t;
  const cheias = cada === 1 ? r : Math.ceil(r / cada);
  return {
    contas: Array.from({ length: n }, (_, i) => ({ gasta: i >= cheias })),
    cada, legenda: cada > 1 ? trocar(PALAVRAS_DA_CONTA.cadaConta, { n: cada }) : "",
  };
}

/* o preço lido: «19,90», ou "" quando não há preço decidido (§12.3) */
export function precoLido(preco) {
  if (preco == null || preco === "") return "";
  const n = typeof preco === "number" ? preco : Number(String(preco).replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return "";
  return n.toFixed(2).replace(".", ",");
}

/* turnos por dia de um plano, no que o jogador lê */
const turnosDoPlano = (id) => turnosDeChamadas((PLANOS_DE_JOGO[id] || PLANOS_DE_JOGO.visitante).chamadasPorDia);

/* O RECIBO DA ASSINATURA (§6): null sem preço (§12.3). `salaADois`: a linha
   da sala só quando a sala existir (§12.4). */
export function reciboDaAssinatura(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const preco = precoLido(e.preco);
  if (!preco) return null;
  const R = PALAVRAS_DA_CONTA.recibo;
  const hoje = inteiro(e.tetoHoje);
  return {
    titulo: R.titulo,
    linhas: [
      { rotulo: R.turnosPorDia, valor: String(turnosDoPlano("assinante")), nota: hoje != null ? trocar(R.hojeVoceTem, { n: hoje }) : "" },
      ...(e.salaADois === true ? [{ rotulo: R.salaADois, valor: R.voceAbreAMesa, nota: R.convidaSemPagar }] : []),
    ],
    preco: trocar(PALAVRAS_DA_CONTA.preco, { preco }).replace(" ", NBSP), porMes: R.porMes,
    renova: R.renova, assinar: R.assinar, pagamento: R.pagamento,
  };
}

/* ---------------- A FOLHA «A CONTA» (§6) ----------------
   entrada: { email, resumo (resumoDoDireito), assinatura: { renova } | null,
   preco, salaADois, campanha: { heroi, nivel, guardadaEm } | null,
   guardar: "" | "guardando" | "guardada" | "semRede", agora, fusoMin }.
   `plano` vem do resumo; sem e-mail é visitante. */
export function vistaDaConta(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_CONTA;
  const r = ehObjeto(e.resumo) ? e.resumo : {};
  const email = texto(e.email).trim();
  const plano = !email ? "visitante" : r.plano === "assinante" ? "assinante" : "gratis";
  const teto = inteiro(r.tetoHoje) != null ? inteiro(r.tetoHoje) : turnosDoPlano(plano);
  /* «Restam N de M» só com o que o servidor disse (pacote CT2d): sem a
     resposta dele nesta sessão, nem a frase nem a fita aparecem — o teto
     cheio enganava quem já tinha jogado no dia. A hora da virada não é dado
     do servidor, é a regra (VIRADA_DO_DIREITO): essa a folha diz sempre. */
  const sabe = inteiro(r.restamHoje) != null && inteiro(r.tetoHoje) != null;
  const restam = sabe ? Math.max(0, Math.min(teto, inteiro(r.restamHoje))) : null;
  const viraEm = Number.isFinite(instante(r.viraEm)) ? r.viraEm : quandoODiaVira(e.agora);
  const quando = diaEHora(viraEm, e.agora, e.fusoMin), cont = contagemAte(viraEm, e.agora);
  const hoje = {
    frase: !sabe ? "" : restam === 1 ? trocar(W.restaUm, { teto }) : trocar(W.restam, { n: restam, teto }),
    fita: sabe ? fitaDoDia(restam, teto) : null,
    vira: quando ? trocar(W.oDiaVira, { quando, contagem: cont }) : "",
  };
  const ate = dataPorExtenso(r.assinaturaAte, e.fusoMin);
  const recibo = plano === "assinante" ? null : reciboDaAssinatura({ preco: e.preco, salaADois: e.salaADois, tetoHoje: teto });
  const cancelada = plano === "assinante" && ehObjeto(e.assinatura) && e.assinatura.renova === false;
  let oPlano;
  if (plano === "visitante") {
    oPlano = { linhas: [{ rotulo: W.planos.visitante, valor: trocar(W.turnosPorDia, { n: teto }) }], notas: [W.visitanteMora],
      acoes: [{ id: "entrar", rotulo: W.entrar, papel: "principal", nota: W.entrarNota }], recibo };
  } else if (plano === "gratis") {
    oPlano = { linhas: [{ rotulo: W.planos.gratis, valor: trocar(W.turnosPorDia, { n: teto }) }], notas: [], acoes: [], recibo };
  } else if (cancelada) {
    oPlano = { linhas: [{ rotulo: W.planos.assinante, valor: trocar(W.ate, { data: ate }) }, { rotulo: W.renovacao, valor: W.cancelada }],
      notas: [trocar(W.canceladaNota, { n: turnosDoPlano("gratis") })], acoes: [{ id: "voltarARenovar", rotulo: W.voltarARenovar, papel: "secundario", nota: "" }], recibo: null };
  } else {
    const preco = precoLido(e.preco);
    const renovaData = ate ? ate.replace(/ de \d{4}$/, "") : "";
    oPlano = { linhas: [
      { rotulo: W.planos.assinante, valor: trocar(W.turnosPorDia, { n: teto }) },
      ...(ate ? [{ rotulo: W.valeAte, valor: ate }] : []),
      ...(preco && renovaData ? [{ rotulo: trocar(W.renovaEm, { data: renovaData }), valor: trocar(W.preco, { preco }).replace(" ", NBSP) }] : []),
      ...(e.salaADois === true ? [{ rotulo: W.salaADois, valor: W.vocePodeAbrir }] : []),
    ], notas: [], acoes: [
      { id: "gerenciar", rotulo: W.gerenciar, papel: "secundario", nota: W.gerenciarNota },
      { id: "cancelar", rotulo: W.cancelar, papel: "secundario", nota: ate ? trocar(W.cancelarNota, { data: ate }) : "" },
    ], recibo: null };
  }
  const camp = ehObjeto(e.campanha) ? e.campanha : null;
  let aCampanha;
  if (plano === "visitante") {
    aCampanha = { linha: null, nota: "", acao: { id: "guardarEmArquivo", rotulo: W.guardarEmArquivo, papel: "secundario", nota: W.guardarEmArquivoNota } };
  } else {
    const g = texto(e.guardar);
    const linha = camp && texto(camp.heroi) ? { rotulo: trocar(W.campanhaNaConta, { heroi: camp.heroi, nivel: inteiro(camp.nivel) || 1 }), valor: W.naConta } : null;
    const nota = g === "guardada" ? W.guardadaAgora : g === "semRede" ? W.guardarSemRede : camp ? guardadaHa(camp.guardadaEm, e.agora, e.fusoMin) : "";
    aCampanha = { linha, nota, acao: g === "guardando" ? { id: "guardarAgora", rotulo: W.guardando, papel: "impedido", nota: "" } : { id: "guardarAgora", rotulo: W.guardarAgora, papel: "secundario", nota: "" } };
  }
  return {
    plano, chave: plano === "visitante" ? "semConta" : "comConta", titulo: plano === "visitante" ? W.tituloVisitante : W.titulo,
    email, hoje, oPlano, aCampanha,
    sair: plano === "visitante" ? null : {
      sairDesta: { rotulo: W.sairDesta, nota: W.sairNota },
      apagar: { rotulo: W.apagar, nota: W.apagarNota },
    },
  };
}

/* O VEREDITO DE CANCELAR (§6): quatro linhas, dois secundários do mesmo
   peso, «Cancelar» em cima, e nenhum âmbar. */
export function vereditoDeCancelar(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_CONTA;
  const ate = dataPorExtenso(ehObjeto(e.resumo) ? e.resumo.assinaturaAte : null, e.fusoMin);
  return {
    titulo: W.cancelarTitulo, secao: W.oQueAcontece,
    linhas: [
      { rotulo: W.oPlanoValeAte, valor: ate },
      { rotulo: W.depoisDisso, valor: trocar(W.turnosPorDia, { n: turnosDoPlano("gratis") }) },
      { rotulo: W.novasCobrancas, valor: W.nenhuma },
      { rotulo: W.aCampanhaEAConta, valor: W.ficamComoEstao },
    ],
    nota: W.cancelarVolta,
    botoes: [{ id: "cancelar", rotulo: W.cancelar, papel: "secundario" }, { id: "manter", rotulo: W.manterAssinatura, papel: "secundario" }],
  };
}

/* O VEREDITO DE APAGAR (§6): a palavra escrita (sem diferenciar maiúsculas)
   libera o Perigo. `palavra`: o que está no campo. */
export function palavraConfere(palavra) {
  return texto(palavra).trim().toLocaleLowerCase("pt-BR") === PALAVRAS_DA_CONTA.palavra;
}
export function vereditoDeApagar(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const W = PALAVRAS_DA_CONTA;
  const camp = ehObjeto(e.campanha) ? e.campanha : null;
  const confere = palavraConfere(e.palavra);
  const primeiro = camp ? texto(camp.heroi).trim().split(/\s+/)[0] : "";
  return {
    titulo: W.apagarTitulo,
    apaga: { secao: W.oQueSeApaga, linhas: [
      { rotulo: W.oSeuEmail, valor: texto(e.email) },
      ...(primeiro ? [{ rotulo: W.aCampanhaNaConta, valor: trocar(W.campanhaNaConta, { heroi: primeiro, nivel: inteiro(camp.nivel) || 1 }) }] : []),
    ] },
    fica: { secao: W.oQueFica, linhas: [{ rotulo: W.aCampanhaNesteAparelho, valor: W.continuaAqui }] },
    naoVolta: W.naoVolta, rotuloCampo: W.paraConfirmar, convite: W.palavra,
    apagar: { rotulo: W.apagarParaSempre, papel: confere ? "perigo" : "impedido", razao: confere ? "" : W.apagarRazao },
    manter: { rotulo: W.manterConta, papel: "secundario" },
  };
}

/* ---------------- O LIMITE DO DIA (§7) ----------------
   entrada: { resumo, temConta, preco, agora, fusoMin, telefone }.
   Devolve null (livre), { tipo: "perto", texto } ou { tipo: "acabou",
   titulo, frase, campanha, propostas: [{ id, texto, preco }], vinculos }.
   As propostas obedecem a §12.3: sem preço, nenhuma «Assinar». */
export function vistaDoLimite(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const r = ehObjeto(e.resumo) ? e.resumo : null;
  if (!r) return null;
  const W = PALAVRAS_DO_LIMITE;
  const quando = diaEHora(r.viraEm, e.agora, e.fusoMin), cont = contagemAte(r.viraEm, e.agora);
  if (r.momento === "perto") {
    const n = Math.max(0, inteiro(r.restamHoje) || 0);
    if (n > AVISO_DO_FIM.turnosRestantes || !quando) return null;
    const modelo = n <= 1 ? W.pertoUm : e.telefone ? W.pertoTelefone : W.perto;
    return { tipo: "perto", texto: trocar(modelo, { n, quando }), ver: W.ver };
  }
  if (r.momento !== "acabou") return null;
  const teto = inteiro(r.tetoHoje) || 0;
  const plano = r.plano === "assinante" ? "assinante" : e.temConta === true ? "gratis" : "visitante";
  const frase = plano === "assinante" ? trocar(W.assinante, { teto, quando, contagem: cont })
    : `${trocar(W.jogouOsDeHoje, { teto })} ${trocar(W.aMesaReabre, { quando, contagem: cont })}`;
  const preco = precoLido(e.preco);
  const propostas = [];
  if (plano === "visitante") propostas.push({ id: "criarConta", texto: W.criarConta, preco: W.criarContaPreco });
  if (plano !== "assinante" && preco) propostas.push({ id: "assinar", texto: W.assinar, preco: trocar(W.assinarPreco, { turnos: turnosDoPlano("assinante"), preco }).replace(/R\$ /, "R$" + NBSP).replace(/ por mês\.$/, NBSP + "por" + NBSP + "mês.") });
  return {
    tipo: "acabou", plano, titulo: W.fechou, frase,
    campanha: plano === "visitante" ? W.campanhaAparelho : W.campanhaConta,
    propostas,
    vinculos: [{ id: "diario", texto: W.diario }, { id: "codex", texto: W.codex }, { id: "guardarEmArquivo", texto: W.guardarEmArquivo }],
  };
}

/* «JOGAR MAIS» (§7): a folha que «Assinar» abre. null sem preço. */
export function vistaDeJogarMais(entrada) {
  const e = ehObjeto(entrada) ? entrada : {};
  const r = ehObjeto(e.resumo) ? e.resumo : {};
  const W = PALAVRAS_DO_LIMITE;
  const teto = inteiro(r.tetoHoje) || turnosDoPlano("gratis");
  /* o assinante não vê nada à venda (§7, L4): «Jogar mais» não existe para ele */
  if (r.plano === "assinante") return null;
  const recibo = reciboDaAssinatura({ preco: e.preco, salaADois: e.salaADois, tetoHoje: teto });
  if (!recibo) return null;
  const quando = diaEHora(r.viraEm, e.agora, e.fusoMin), cont = contagemAte(r.viraEm, e.agora);
  const restam = Math.max(0, inteiro(r.restamHoje) || 0);
  return {
    chave: e.temConta === true ? "comConta" : "semConta", titulo: W.jogarMais,
    forte: trocar(W.jogouOsDeHojeForte, { teto }), fita: fitaDoDia(restam, teto),
    reabre: trocar(W.reabreComOuSem, { quando, contagem: cont }),
    recibo, assinandoAgora: trocar(W.assinandoAgora, { n: turnosDoPlano("assinante"), teto }),
    /* o visitante passa antes pela folha de entrar, no estado 10 («PASSO 1 DE 2») */
    assinarPassaPorEntrar: e.temConta !== true,
  };
}
