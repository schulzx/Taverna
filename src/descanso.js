/* ============================================================
   DESCANSO E ATRITO (v9.17) — a pergunta "seguimos ou acampamos?"

   O jogo já tinha descanso: curto devolvia metade do PV e do PM,
   longo devolvia tudo. Só que isso é um BOTÃO DE CURA, não um
   descanso — de graça, ilimitado, sem escolha nenhuma dentro. E
   sem escolha ali dentro, o resto do jogo perde a espinha: se dá
   para acampar depois de cada luta e voltar inteiro, nenhuma luta
   custa nada, nenhum recurso é escasso e a masmorra vira um
   corredor de salas independentes.

   O que faltava é o ATRITO — o motor econômico de qualquer mesa.
   Três peças, e elas só funcionam juntas:

   1) DADOS DE VIDA. O descanso curto não te dá PV: te dá o direito
      de GASTAR dados de vida, um por nível, que só voltam pela
      metade no descanso longo. Curar passa a consumir um recurso
      finito, e "quanto eu gasto agora?" vira a decisão que o
      acampamento não tinha.

   2) UM LONGO POR DIA. Sem teto, acampar duas vezes seguidas é
      sempre a jogada certa e o relógio do mundo deixa de importar.
      Com teto, o segundo acampamento do dia rende só o benefício
      curto — e o jogador tem que decidir se queima o dia.

   3) O PM É DO LONGO. O curto devolve um quarto da mana; o resto
      espera a noite. É o que faz o conjurador administrar o dia em
      vez de despejar tudo na primeira luta.

   Uma escolha de calibragem que vale explicar: o curto NÃO ficou
   inútil sem dados de vida. Ele ainda tira condições leves e
   devolve aquele quarto de mana. Um descanso que não faz nada
   nenhum jogador usa, e aí o atrito não ensina nada — só irrita.
   ============================================================ */

/* 13/10 (10.ª sessão): a peneira da casa, para o sono escrito (descansoDaFrase) */
import { sorteDaCasa } from "./semente.js";
import { soODeclarado } from "./peneira.js";
import { oVerboDaConta, contagem } from "./plural.js";

/* ---------------- O DADO DE VIDA ----------------
   Vem da classe, e a escala é a mesma do PV base que ela já
   tinha: quem aguenta mais na tabela cura mais no acampamento.
   Derivar de `vidaBase` em vez de manter uma segunda tabela evita
   as duas ficarem contando histórias diferentes. */
export function dadoDeVida(vidaBase) {
  const v = Number(vidaBase) || 10;
  if (v >= 14) return 12;
  if (v >= 12) return 10;
  if (v >= 10) return 8;
  return 6;
}

export function garantirDadosVida(pers) {
  const nivel = Math.max(1, (pers && pers.nivel) || 1);
  const d = (pers && pers.dadosVida) || {};
  const gastos = Math.max(0, Math.min(nivel, Math.floor(Number(d.gastos) || 0)));
  return { total: nivel, gastos };
}

export function dadosDisponiveis(pers) {
  const d = garantirDadosVida(pers);
  return d.total - d.gastos;
}

/* Um dado por vez, e o resultado aparece. Gastar três de uma vez
   seria mais rápido e diria menos: a graça é ver o d8 dar 2 e ter
   que decidir se queima outro. */
export function gastarDadoDeVida(pers, { lados = 8, modVigor = 0, sorte = sorteDaCasa } = {}) {
  if (dadosDisponiveis(pers) <= 0) return { ok: false, motivo: "não há mais dados de vida — só o descanso longo devolve" };
  if ((pers.vida || 0) >= (pers.vidaMax || 0)) return { ok: false, motivo: "você já está com o PV cheio" };
  const rolado = 1 + Math.floor(sorte() * lados);
  /* piso 1: um dado de vida gasto nunca cura zero, mesmo com Vigor negativo.
     Queimar um recurso finito e não receber nada não é atrito, é castigo. */
  const cura = Math.max(1, rolado + modVigor);
  const d = garantirDadosVida(pers);
  const vida = Math.min(pers.vidaMax || 0, (pers.vida || 0) + cura);
  return {
    ok: true, rolado, cura: vida - (pers.vida || 0), lados,
    pers: { ...pers, vida, dadosVida: { total: d.total, gastos: d.gastos + 1 } },
    texto: `🩹 Dado de vida: d${lados} → ${rolado}${modVigor ? ` ${modVigor >= 0 ? "+" : "−"} ${Math.abs(modVigor)}` : ""} = ${cura} PV · ${vida}/${pers.vidaMax} · ${oVerboDaConta("resta", contagem(d.total - d.gastos - 1, "dado"))}`,
  };
}

/* ---------------- UM LONGO POR DIA ----------------
   `ultimoLongo` guarda o dia em que o herói ACORDOU da última noite
   inteira, não aquele em que deitou. A distinção não é preciosismo:
   a noite longa avança o calendário, então marcar o dia de ontem
   faria a comparação passar sempre e a regra nunca morderia. */
export function podeDescansoLongo(pers, dia) {
  const ultimo = (pers && pers.ultimoLongo) != null ? pers.ultimoLongo : null;
  if (ultimo == null || ultimo !== dia) return { pode: true };
  return {
    pode: false,
    motivo: "você já dormiu uma noite inteira hoje — um corpo não se recupera duas vezes no mesmo dia",
  };
}

/* ---------------- OS DOIS DESCANSOS ----------------
   Devolvem { pers, msgs } e nada mais: quem mexe em condição, em
   suprimento e no relógio é o App, que já fazia isso. */
export const FRACAO_MANA_CURTO = 0.25;
export const FRACAO_GRUPO_CURTO = 0.25;

export function aplicarCurto(pers) {
  const msgs = [];
  const manaGanha = Math.ceil((pers.manaMax || 0) * FRACAO_MANA_CURTO);
  const mana = Math.min(pers.manaMax || 0, (pers.mana || 0) + manaGanha);
  /* o grupo não tem dados de vida de propósito: administrar a ficha dos
     companheiros seria contabilidade, não decisão. Eles curam uma fração
     fixa e pronto — o recurso escasso é o do jogador. */
  const grupo = (pers.grupo || []).map((g) => ({
    ...g,
    vida: Math.min(g.vidaMax || 0, (g.vida || 0) + Math.ceil((g.vidaMax || 10) * FRACAO_GRUPO_CURTO)),
  }));
  msgs.push(`🔥 Descanso curto — ${mana - (pers.mana || 0) > 0 ? `+${mana - (pers.mana || 0)} PM` : "sem mana a recuperar"}. PV só com dados de vida: você tem ${dadosDisponiveis(pers)}.`);
  return { pers: { ...pers, mana, grupo }, msgs };
}

/* ---------------- A CONTA DA NOITE (v9.100) ----------------
   Quantos dados a noite inteira devolve, e se o abrigo mudou alguma
   coisa. Está aqui fora, e exportada, porque três lugares precisam da
   MESMA resposta: o descanso que aplica, a linha que anuncia e o painel
   do acampamento que promete antes de o jogador clicar.

   Foi por isso que ela virou função. O painel começou repetindo a
   fórmula com outras palavras — "a noite devolve um dado a mais" — e uma
   fórmula repetida é uma fórmula que vai divergir. Pior: ela já mentia
   na primeira noite, porque no nível 1 há um dado só e o piso engole os
   dois lados da régua. Um número que mente uma vez deixa de ser lido
   para sempre.

   `valeu` é o ajuste que SOBROU depois do piso e do teto: zero quando o
   abrigo não mudou o resultado, mesmo tendo mudado a conta. É o único
   número que se pode mostrar ao jogador sem prometer o que não vem. */
export function dadosQueVoltam(pers, abrigo = null) {
  const d = garantirDadosVida(pers);
  const ajuste = (abrigo && Number(abrigo.dados)) || 0;
  const base = Math.max(1, Math.floor(d.total / 2));
  const devolve = Math.max(1, base + ajuste);
  const gastos = Math.max(0, d.gastos - devolve);
  const semAbrigo = Math.max(0, d.gastos - base);
  return { total: d.total, devolve, gastos, valeu: gastos === semAbrigo ? 0 : ajuste };
}

/* O companheiro depois da noite inteira: PV e PM no máximo dele. Exportada
   porque a linha do descanso promete isto, e a suíte cobra a promessa. */
export function cheioDoGrupo(g) {
  if (!g || typeof g !== "object") return g;
  const n = (x) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : null);
  const vidaMax = n(g.vidaMax), manaMax = n(g.manaMax);
  return {
    ...g,
    ...(vidaMax != null ? { vida: vidaMax } : {}),
    ...(manaMax != null ? { mana: manaMax } : {}),
  };
}

/* `abrigo` é o degrau do sítio do acampamento — `{ dados: -1|0|+1,
   rotulo }`, montado por `acampamento.js`. `null` é o comportamento de
   antes da v9.100, e é o padrão de propósito: quem chama sem saber do
   sítio (save antigo, teste, outro caminho) recebe exatamente a regra
   antiga. */
export function aplicarLongo(pers, dia, abrigo = null) {
  const msgs = [];
  const d = garantirDadosVida(pers);
  /* metade dos dados de volta, no mínimo um: é a regra que faz uma noite
     não apagar um dia inteiro de desgaste. Duas noites seguidas até
     recuperam tudo — mas custam dois dias do relógio do mundo.

     v9.100: e o ABRIGO move essa metade um dado para cada lado. */
  const conta = dadosQueVoltam(pers, abrigo);
  const gastos = conta.gastos;
  /* 03/12 (a 21.ª sessão, Pacote E): «PV e PM cheios para você e o grupo»
     e a Orla acordou com 5 de 9 PM — o grupo enchia o PV e a linha de baixo
     prometia também o PM. A frase é a regra: a noite enche os dois, de cada
     um que tem a régua (`cheioDoGrupo`), e quem não tem máximo fica como
     estava (um PV indefinido não vira «cheio» de nada). */
  const grupo = (pers.grupo || []).map(cheioDoGrupo);
  msgs.push(`🌙 Descanso longo — PV e PM cheios para você e o grupo.`);
  if (d.gastos > 0) msgs.push(`🩹 Dados de vida: +${d.gastos - gastos} de volta (${d.total - gastos}/${d.total}).`);
  /* O ABRIGO SÓ FALA QUANDO MUDOU ALGUMA COISA, e a comparação é com o
     RESULTADO, não com a fórmula. No nível 1 há um dado só e o piso
     segura os dois lados; com quase tudo inteiro, o dado a mais não tem
     onde entrar. Anunciar nos dois casos seria o sistema prometendo o que
     a sua própria régua acabou de engolir — e um número que mente uma vez
     deixa de ser lido para sempre. */
  if (abrigo && abrigo.rotulo && conta.valeu !== 0) {
    msgs.push(`${conta.valeu > 0 ? "🛏" : "🥶"} ${abrigo.rotulo}: um dado de vida a ${conta.valeu > 0 ? "mais" : "menos"} de volta.`);
  }
  return {
    pers: { ...pers, vida: pers.vidaMax, mana: pers.manaMax, grupo, dadosVida: { total: d.total, gastos }, ultimoLongo: dia },
    msgs,
  };
}

/* ---------------- O VEREDITO E O RECIBO SAEM DA MESMA CONTA (13/10, MM11 · 11.ª sessão, M40–M42, M60–M63) ----------------
   Três vozes para o mesmo acampamento, e nenhuma batia com as outras: a
   oferta dizia "Montar acampamento · uma noite · PV e PM cheios"; o menu
   do acampamento dizia "devolve o mesmo que um curto (já dormiu hoje)"; e
   a pauta, depois, "PV e PM já foram restaurados pelo sistema
   (parcialmente)". O herói ficou a 1/12 PV o resto do dia — o curto não dá
   PV nenhum (só os dados de vida, gastos à mão) — e o Mestre leu a cura
   que a pauta afirmou. O veredito antes do clique mentiu, e o recibo
   depois também.
   Uma conta só, duas funções que a leem:
   · `ofertaDoAcampamento` — o que o botão promete. Com a noite livre, a
     noite inteira; com a noite já gasta, "só um curto", ao preço de uma
     hora; e quando nem o curto dá nada (sem dados de vida, sem PM a
     recuperar, sem condição a curar) não há oferta — o botão não promete
     o que não existe;
   · `reciboDoDescanso` — o que a pauta diz que aconteceu, lido da ficha
     ANTES e DEPOIS, nunca do nome do descanso. Se o PV não subiu, a pauta
     di-lo, com o número, e proíbe a cura narrada. */
export const VEREDITO_DO_DESCANSO = {
  longo: { preco: "uma noite", retorno: "PV e PM cheios", comCura: (c) => `PV, PM e o ${c}` },
  curto: { preco: "uma hora", retorno: "já dormiu hoje: só um curto" },
  recibo: {
    longo: "Descanso LONGO: o sistema restaurou PV e PM por inteiro",
    curto: "Foi só um descanso CURTO",
    nenhum: "NÃO houve descanso",
    jaDormiu: " (já tinha dormido a noite inteira hoje)",
    pvSubiu: (de, d) => `o PV subiu de ${de} para ${d}`,
    pvCheio: (d) => `o PV já estava cheio (${d})`,
    pvNao: (d) => `o PV NÃO subiu — continuo com ${d}; NÃO narre cura, ferida fechada nem fôlego recuperado`,
    pmSubiu: (de, d) => `o PM subiu de ${de} para ${d}`,
    pmNao: (d) => `o PM ficou como estava (${d})`,
  },
  porque: "o botão, o menu e a pauta leem a mesma conta: o que se promete antes é o que se diz depois",
};

const fichaOk = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);

/* `cura`: o nome da condição que o longo limparia (o App já o sabe).
   Devolve { tipo, preco, retorno } ou null quando não há o que oferecer. */
export function ofertaDoAcampamento(pers, dia, { cura = "" } = {}) {
  const p = fichaOk(pers);
  const V = VEREDITO_DO_DESCANSO;
  if (podeDescansoLongo(p, dia).pode) return { tipo: "longo", preco: V.longo.preco, retorno: cura ? V.longo.comCura(cura) : V.longo.retorno };
  const temDados = dadosDisponiveis(p) > 0 && num(p.vida) < num(p.vidaMax);
  const temPM = num(p.manaMax) > num(p.mana);
  if (!temDados && !temPM) return null;
  return { tipo: "curto", preco: V.curto.preco, retorno: V.curto.retorno };
}

/* `antes`/`depois`: a ficha ao montar o acampamento (ou antes de aplicar o
   descanso) e a ficha depois dele. `tipo`: o descanso que de facto correu
   ("longo", "curto", ou "nenhum" — levantar sem descansar); `pedido`: o que
   o jogador pediu ("longo" que virou "curto" diz porquê). Devolve a frase
   da pauta, sem o cabeçalho. Lixo não estoura. */
export function reciboDoDescanso({ antes = null, depois = null, tipo = "", pedido = "" } = {}) {
  const a = fichaOk(antes), d = fichaOk(depois);
  const R = VEREDITO_DO_DESCANSO.recibo;
  const t = ["longo", "curto"].includes(tipo) ? tipo : "nenhum";
  const pv = (x) => `${Math.max(0, num(x.vida))}/${num(x.vidaMax)} PV`;
  const partes = [`${R[t]}${t === "curto" && pedido === "longo" ? R.jaDormiu : ""}`];
  if (num(d.vida) > num(a.vida)) partes.push(R.pvSubiu(Math.max(0, num(a.vida)), pv(d)));
  else if (num(d.vidaMax) > 0 && num(d.vida) >= num(d.vidaMax)) partes.push(R.pvCheio(pv(d)));
  else partes.push(R.pvNao(pv(d)));
  if (num(d.manaMax) > 0) {
    const pm = `${num(d.mana)}/${num(d.manaMax)} PM`;
    partes.push(num(d.mana) > num(a.mana) ? R.pmSubiu(num(a.mana), pm) : R.pmNao(pm));
  }
  return partes.join("; ") + ".";
}

/* ---------------- O QUE O MESTRE RECEBE ----------------
   Só o que muda a narração: quanto fôlego ainda existe. É o que
   permite a ele descrever um grupo esgotado como esgotado, em vez
   de tratar todo acampamento como se fosse o primeiro. */
export function resumoDescansoPrompt(pers, dia) {
  const d = garantirDadosVida(pers);
  const livres = d.total - d.gastos;
  const dormiu = podeDescansoLongo(pers, dia).pode === false;
  const partes = [`dados de vida ${livres}/${d.total}`];
  if (dormiu) partes.push("já dormiu a noite inteira hoje");
  if (livres === 0) partes.push("sem nenhum fôlego de reserva");
  return `FÔLEGO (do sistema): ${partes.join(" · ")}. ${livres === 0 ? "Descreva o cansaço acumulado: o grupo está no limite e mais um acampamento curto não resolve." : livres <= Math.ceil(d.total / 3) ? "O grupo está gasto — deixe isso aparecer no corpo e no humor." : "O grupo ainda tem lenha para queimar."} Nunca invente cura, nunca conceda descanso por conta própria e nunca diga números de sistema.`;
}

export const DESCANSO_PROMPT = `DESCANSO (v9.17 — economia, não botão):
- O descanso CURTO não cura sozinho: o herói gasta DADOS DE VIDA, que são finitos e só voltam pela metade numa noite inteira. Se ele acabou de acampar e continua machucado, é porque escolheu poupar dados — não narre isso como fraqueza nem como erro.
- O descanso LONGO acontece UMA vez por dia. Um segundo acampamento no mesmo dia rende só o benefício curto.
- Você NUNCA concede cura, descanso, "uma noite bem dormida" ou recuperação de recurso por narração. Quem restaura é o sistema, sempre por envelope. Narre o cansaço e o alívio; nunca os números.`;

/* ============================================================
   O SONO ESCRITO (13/10, MM11 · 10.ª sessão, M49)

   "Aceito os catres junto ao fogo. Deito, de bota e com a faca à mão, e
   durmo até o amanhecer." — o Mestre narrou o galo e o sol, e o relógio
   ficou nas 23 h: o descanso só existia pelo botão do acampamento, e a
   frase que o pede não chegava a ele. O jogador, para dormir de verdade,
   ainda tocou "Esperar 8h" — que passa o tempo SEM dormir e devolveu
   Exausto e desvantagem. Duas portas para a mesma noite, e a escrita era
   a que mentia.

   Esta função lê a frase e diz que descanso ela pede, pela mesma régua do
   botão: LONGO (a noite: dormir, pernoitar, "descanso até o amanhecer") ou
   CURTO (o cochilo, a pausa, o fôlego; e "durmo um pouco"). Quem o aplica é
   o App, pelo mesmo caminho do botão — o acampamento e a saída dele —, e é
   por isso que "um longo por dia" e o abrigo valem igual para os dois.

   As travas são as da casa (peneira.js): a pergunta, a hipótese, a
   negação, a fala e o passado não dormem; fingir dormir, deixar outro
   dormir e "antes de dormir" também não. Na luta ninguém dorme.
   ============================================================ */
export const DESCANSO_DA_FRASE = {
  longo: ["durmo", "dormimos", "vou dormir", "vamos dormir", "adormeco", "adormecemos", "pego no sono", "pegamos no sono", "caio no sono",
    "pernoito", "pernoitamos", "passo a noite", "passamos a noite", "me deito para dormir", "deito-me para dormir", "deito para dormir", "nos deitamos para dormir"],
  curto: ["cochilo", "cochilamos", "tiro um cochilo", "tiramos um cochilo", "descanso", "descansamos", "paro para descansar", "paramos para descansar",
    "recupero o folego", "recuperamos o folego", "faco uma pausa", "fazemos uma pausa", "tomo folego", "tomamos folego"],
  /* o que faz do "descanso" uma noite inteira */
  daNoite: ["ate o amanhecer", "ate amanhecer", "ate de manha", "ate a manha", "ate o sol nascer", "ate o dia nascer", "ate o galo cantar",
    "a noite toda", "a noite inteira", "pela noite", "esta noite", "ate o dia seguinte"],
  /* o que faz do "durmo" um cochilo */
  breve: ["um pouco", "uma hora", "meia hora", "alguns minutos", "um instante", "um bocado", "por pouco tempo", "rapidamente", "umas horas"],
  /* o verbo está lá e o sono não é do herói, ou não é agora */
  naoE: /\b(finj\w*|fingindo|antes de|depois de|sem) (que )?(durm\w*|dorm\w*|descans\w*)|\bdeix\w* (ele|ela|eles|elas|\w+) (dormir|descansar)\b|\b(nao|nunca|nem) (durmo|dormimos|descanso|descansamos|vou dormir|consigo dormir)\b|\bpasso a noite (em claro|acordad|de vigia|vigiando)|\bdescanso (a mao|o braco|os olhos|o peso|a cabeca|a lamina|a arma|a espada)\b/,
  porque: "a frase que dorme chega ao mesmo descanso do botão — senão o Mestre narra a manhã e o relógio fica na noite",
};
/* O NOME DO SÍTIO GANHA DA PALAVRA COMUM (04/11, a 17.ª sessão, defeito 1).
   «Vou ao Descanso do Carroceiro procurar Godfrey Pescador» abriu o
   acampamento e um descanso curto de uma hora, sem passo nenhum: o nome da
   estalagem do primeiro passo tem a palavra «descanso», e é a primeira frase
   que quem joga escreve (a abertura e o diário dão-lhe esse nome). O nome de
   um sítio não é o verbo: sai da frase antes de se procurar o sono. Dois
   caminhos, os dois do que o sistema sabe:
     · `sitios` (ctx): os nomes dos sítios daqui, quando quem chama os tem
       (o App: os lugares a pé); sai cada um, sem o artigo e sem a caixa;
     · o nome próprio composto, no texto cru: duas palavras ou mais com
       maiúscula, ligadas por «de/do/da/dos/das/e» ou seguidas
       («Descanso do Carroceiro», «Pouso da Velha Ponte»). A palavra solta
       com maiúscula no começo da frase («Descanso um pouco.») não é nome.
   Serve aos dois modos: é o leitor da frase, antes de qualquer porta. */
export const O_SITIO_NA_FRASE = Object.freeze({
  liga: Object.freeze(["de", "do", "da", "dos", "das", "e"]),
  porque: "o nome de um sítio não é o verbo: «vou ao Descanso do Carroceiro» é ir, não descansar",
});
const RX_NOME_COMPOSTO = new RegExp(`\\p{Lu}[\\p{L}'-]*(?:\\s+(?:(?:${O_SITIO_NA_FRASE.liga.join("|")})\\s+)?\\p{Lu}[\\p{L}'-]*)+`, "gu");
export function semOsSitios(texto, sitios) {
  let s = String(texto == null ? "" : texto);
  const tira = (m) => " ".repeat(m.length);
  for (const n0 of Array.isArray(sitios) ? sitios : []) {
    const n = String(typeof n0 === "string" ? n0 : n0 && typeof n0 === "object" ? n0.nome || "" : "").replace(/^\s*(o|a|os|as)\s+/i, "").trim();
    if (n.length < 4) continue;
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    s = s.replace(new RegExp(`(^|[^\\p{L}])(${esc})(?![\\p{L}])`, "giu"), (m, a, b) => a + tira(b));
  }
  return s.replace(RX_NOME_COMPOSTO, tira);
}
/* PEDIR POUSO SOB TETO \u00c9 PEDIR DESCANSO (08/12, Pacote AH do lote da 21.\u00aa, a 28.\u00aa T15). \u00abAlugo um quarto e durmo
   at\u00e9 amanh\u00e3\u00bb, dentro de uma estalagem, respondeu \u00ab\ud83e\udd1d Ningu\u00e9m aqui cede isso\u00bb \u2014 o quarto lido como coisa a trocar
   \u2014 e logo a seguir o descanso. Quem pede um quarto, uma cama ou pouso pede a noite: \u00e9 o mesmo descanso longo do
   bot\u00e3o (o curto, se a frase diz que \u00e9 breve). A estrutura, sem lista de frases: o verbo de pedir, alugar,
   arrumar, pegar ou pagar, e o objeto de pouso logo depois (com o artigo, o n\u00famero ou o possessivo no meio). N\u00e3o
   \u00e9 aluguel nem pre\u00e7o: o sistema n\u00e3o cobra pouso pela frase, e a linha do descanso diz o que ele faz no lugar
   (acampamento.js#O_DESCANSO_SOB_TETO). A pergunta (\u00abquanto custa um quarto?\u00bb) n\u00e3o \u00e9 pedido (a peneira a tira).
     oPousoDaFrase(texto) → { coisa, quem, nome } | null
   08/12 (Pacote AL): `quem` é a quem se pede (sem acento, em minúscula; "" sem dativo) e `nome` diz se o texto cru o
   escreveu com maiúscula (um nome, e não um ofício): é por ele que quem chama confere a presença. */
export const O_POUSO_DA_FRASE = Object.freeze({
  verbos: Object.freeze(["alugo", "alugamos", "peco", "pedimos", "arrumo", "arrumamos", "pego", "pegamos", "pago", "pagamos", "reservo", "reservamos",
    "consigo", "conseguimos", "quero", "queremos", "aceito", "aceitamos", "fico com", "ficamos com"]),
  meio: Object.freeze(["um", "uma", "o", "a", "dois", "duas", "uns", "umas", "meu", "nosso", "seu", "mais"]),
  coisas: Object.freeze(["quarto", "quartos", "cama", "camas", "pouso", "pernoite", "estadia", "hospedagem", "alojamento", "leito", "catre", "aposento", "aposentos"]),
  /* 08/12 (Pacote AL do lote da 21.ª, a 30.ª A-T1): A QUEM SE PEDE. «Peço a Freya um quarto» foi lido como pedir uma coisa
     («não tem quarto para dar»), e sem o nome a mesma frase abria o cartão de dormir: o nome no meio partia a leitura. Entre
     o verbo e o objeto de pouso cabe o dativo — a preposição, o artigo e até `max` palavras de quem hospeda (o nome, ou o
     ofício) — e o pronome colado ao verbo («peço-lhe»). As palavras de `para` fecham o dativo: depois delas já é outra
     oração («peço a Freya QUE me conte do quarto»). */
  dativo: Object.freeze({
    prep: Object.freeze(["a", "ao", "aos", "as", "para", "pra", "pro"]),
    artigo: Object.freeze(["o", "a", "os", "as"]),
    max: 4,
    para: Object.freeze(["que", "se", "sobre", "com", "e", "mas", "ou", "por", "pelo", "pela", "de", "do", "da"]),
    clitico: /-(?:lhe|lhes|te|vos|nos|me)$/,
  }),
  porque: "pedir pouso sob teto \u00e9 pedir a noite: o mesmo descanso, sem aluguel e sem pre\u00e7o novo",
});
export function oPousoDaFrase(texto) {
  try {
    const P = O_POUSO_DA_FRASE;
    const cru = String(texto == null ? "" : texto);
    if (!cru.trim() || cru.trimStart().startsWith("[")) return null;
    let t = "";
    try { t = soODeclarado(cru); } catch { t = semAcentoD(cru); }
    const ws = t.split(/[^a-z0-9-]+/).filter(Boolean);
    const D = P.dativo;
    /* o objeto de pouso a partir de k (com até dois artigos/números no meio) */
    const aCoisa = (k) => { let m = k; while (m < ws.length && m < k + 2 && P.meio.includes(ws[m])) m++; return m < ws.length && P.coisas.includes(ws[m]) ? ws[m] : null; };
    /* o nome escrito com maiúscula no texto cru (sem os acentos, para casar com a palavra lida) */
    const cruN = cru.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    /* a palavra lida só tem [a-z0-9-]: entra no padrão como está */
    const ehNome = (w) => { const m = cruN.match(new RegExp(`(?:^|[^\\p{L}])(${w})(?![\\p{L}])`, "iu")); return !!m && /^\p{Lu}/u.test(m[1]); };
    for (let i = 0; i < ws.length; i++) {
      const v = ws[i].replace(D.clitico, "");
      const dois = i + 1 < ws.length ? `${v} ${ws[i + 1]}` : "";
      const len = P.verbos.includes(dois) ? 2 : P.verbos.includes(v) ? 1 : 0;
      if (!len) continue;
      const j = i + len;
      const c0 = aCoisa(j);
      if (c0) return { coisa: c0, quem: "", nome: false };
      if (!D.prep.includes(ws[j])) continue;
      let ini = j + 1;
      if (D.artigo.includes(ws[ini])) ini++;
      for (let k = ini + 1; k <= Math.min(ws.length - 1, ini + D.max); k++) {
        if (D.para.includes(ws[k - 1]) && !(k - 1 > ini && ["de", "do", "da"].includes(ws[k - 1]))) break;
        const c = aCoisa(k);
        if (c) { const quem = ws.slice(ini, k).join(" "); return { coisa: c, quem, nome: ehNome(ws[ini]) }; }
      }
    }
    return null;
  } catch { return null; }
}
const semAcentoD = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const listaRx = (l) => new RegExp(`\\b(?:${l.map((x) => x.replace(/ /g, "\\s+")).join("|")})\\b`);
const RX_LONGO = listaRx(DESCANSO_DA_FRASE.longo);
const RX_CURTO = listaRx(DESCANSO_DA_FRASE.curto);
const RX_DA_NOITE = listaRx(DESCANSO_DA_FRASE.daNoite);
const RX_BREVE = listaRx(DESCANSO_DA_FRASE.breve);
export function descansoDaFrase(texto, ctx = {}) {
  const c = ctx && typeof ctx === "object" ? ctx : {};
  if (c.emCombate) return null;
  const cru0 = String(texto == null ? "" : texto);
  if (!cru0.trim() || cru0.trimStart().startsWith("[")) return null;
  const cru = semOsSitios(cru0, c.sitios);
  let t = "";
  try { t = soODeclarado(cru); } catch { t = semAcentoD(cru); }
  if (!t.trim()) return null;
  const orac = t.split(/[.!?;\n]+/).filter((o) => o.trim());
  /* 08/12 (Pacote AL, a 30.ª A-T1): o pouso pedido a alguém pelo NOME só vale se ele está aqui (`presentes`, a régua de quem
     chama); a quem não está, a recusa é a da presença, na porta da troca. Sem a lista, vale como antes */
  const pousoVale = (() => {
    if (!Array.isArray(c.presentes)) return true;
    const pz = oPousoDaFrase(cru0);
    if (!pz || !pz.nome || !pz.quem) return true;
    const p1 = pz.quem.split(/\s+/)[0];
    return c.presentes.some((n) => { const x = semAcentoD(typeof n === "string" ? n : n && n.nome).split(/[\s,]+/)[0]; return x && x === p1; });
  })();
  for (const o of orac) {
    if (DESCANSO_DA_FRASE.naoE.test(o)) continue;
    /* 08/12 (Pacote AH): o pedido de pouso é a noite (oPousoDaFrase) */
    const pouso = pousoVale && !!oPousoDaFrase(o);
    const longo = RX_LONGO.test(o) || pouso, curto = RX_CURTO.test(o);
    if (!longo && !curto) continue;
    const daNoite = RX_DA_NOITE.test(o), breve = RX_BREVE.test(o);
    const tipo = breve ? "curto" : (longo || daNoite) ? "longo" : "curto";
    const m = o.match(RX_DA_NOITE);
    return { tipo, ate: tipo === "longo" && m ? m[0].replace(/\s+/g, " ").trim() : "", porque: DESCANSO_DA_FRASE.porque };
  }
  return null;
}
