/* ============================================================
   O PORTÃO (v9.155) — quem pode bater na porta — Taverna

   `api/narrador.js` estava aberto para a internet inteira: sem checagem
   de origem, sem limite, sem nada. Hoje só uma pessoa conhece a URL —
   mas num beta ela circula, e quem a encontrasse gastaria as chaves do
   DeepSeek e do Gemini de graça, sem nem precisar abrir o jogo. Um
   `curl` num laço faz isso a noite inteira.

   Duas travas, e elas resolvem coisas diferentes:

   A ORIGEM barra o uso FORA do jogo. Um navegador é obrigado a mandar
   `Origin` numa requisição destas, e não deixa a página mentir sobre ele
   — é a única coisa neste arquivo em que dá para confiar de verdade.

   O TETO barra o exagero DENTRO do jogo. Ele conta por endereço e por
   dia, no mesmo Redis que a sala já usa.

   O ORÇAMENTO DO DIA (P0-2) barra o exagero de MUITOS: conta o jogo
   inteiro, por dia, só nas rotas que gastam IA paga. Acabou, a taverna
   está cheia até a virada — veja `ORCAMENTO_DO_DIA`, abaixo.

   ---------------- O QUE ISTO NÃO É ----------------

   Não é autenticação. Quem souber montar uma requisição à mão pode
   forjar `Origin` fora do navegador, e endereço se troca. O objetivo é
   proporcional ao risco real de um beta: impedir que a URL vazada vire
   uma API de graça para terceiros, e impedir que um laço acidental (ou
   um jogador entediado) queime a conta do mês numa madrugada.

   Autenticação de verdade é trabalho de quando houver conta de usuário.
   Fingir que isto é segurança seria pior do que não ter: a defesa que se
   acredita ser mais forte do que é vira o motivo de ninguém olhar de
   novo para ela.
   ============================================================ */
/* CT1 (17/12): o árbitro do direito de jogar — a regra em
   src/o-direito-de-jogar.js, a sessão e o leitor do direito em
   api/_conta.js. Atrás de `O_ARBITRO.variavel`, que nasce DESLIGADA. */
import { PLANOS_DE_JOGO, planoVigente, vereditoDoTurno, textoDoDireito, diaDoDireito } from "../src/o-direito-de-jogar.js";
/* CT2b (18/12): o «restam N» viaja na resposta, com o árbitro ligado */
import { resumoDoDireito } from "../src/o-direito-de-jogar.js";
import { conferirASessao, verificadorDaCasa, leitorDoRedis, lerODireito } from "./_conta.js";

/* ---------------- A ORIGEM ----------------
   `VERCEL_URL` é o domínio deste deploy, posto pela própria Vercel.
   `ORIGENS_EXTRA` é para o domínio próprio, quando houver — uma lista
   separada por vírgula. E o localhost fica de fora da lista de propósito:
   ele é liberado só quando NÃO há domínio configurado, que é exatamente
   a situação de quem está desenvolvendo. */
export function origensPermitidas() {
  const out = [];
  if (process.env.VERCEL_URL) out.push(`https://${process.env.VERCEL_URL}`);
  for (const x of String(process.env.ORIGENS_EXTRA || "").split(",")) {
    const t = x.trim().replace(/\/+$/, "");
    if (t) out.push(t);
  }
  return out;
}

/* ---------------- A MÁQUINA DE QUEM DESENVOLVE (v9.171) ----------------
   A v9.155 deixou o localhost de fora "porque quem desenvolve não tem
   domínio configurado". A premissa estava errada, e custou caro: o
   `vite dev` NÃO TEM `/api` — ele repassa para a API que já está no ar
   (ver vite.config.js), e lá a Vercel sempre põe `VERCEL_URL`. Ou seja,
   a situação "sem domínio configurado" nunca acontece do lado que
   responde, e jogar localmente devolvia 403 SEMPRE.

   O estrago era maior do que parecia porque o léxico é uma chamada de IA
   como qualquer outra: ele morria no mesmo 403, em silêncio, e o mundo
   nascia genérico. Quem testava via duas coisas sem relação aparente —
   "o Mestre não responde" e "o léxico não agiu" — e eram a mesma.

   LIBERAR O LOCALHOST NÃO ENFRAQUECE O QUE ESTE PORTÃO DEFENDE. `Origin`
   só é confiável quando vem de navegador, e nenhum site de verdade mora
   em localhost: nenhuma PÁGINA hostil pode reivindicar essa origem. Quem
   monta a requisição à mão já podia forjar qualquer origem antes desta
   linha — contra esse, quem defende é o teto diário, que conta por
   endereço e não olha a origem. */
const ehDaMaquinaLocal = (origem) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origem);

/* o cabeçalho com que o navegador diz, ele próprio, de onde o pedido parte */
export const SINAL_DA_MESMA_ORIGEM = Object.freeze({ cabecalho: "sec-fetch-site", valor: "same-origin" });

export function origemAceita(req) {
  const permitidas = origensPermitidas();
  /* SEM DOMÍNIO CONFIGURADO, o portão fica aberto — é a máquina de quem
     desenvolve, e travar ali só ensinaria a desligar o portão inteiro. */
  if (!permitidas.length) return { ok: true, motivo: "sem domínio configurado" };
  const h = req.headers || {};
  const origem = String(h.origin || "").replace(/\/+$/, "");
  if (origem && ehDaMaquinaLocal(origem)) return { ok: true, motivo: "desenvolvimento" };
  /* Requisição sem `Origin` não veio de página nenhuma: é `curl`, script
     ou robô. Um navegador SEMPRE manda este cabeçalho num POST de outra
     origem, e manda também nas da mesma origem para `fetch`. */
  /* A PÁGINA DO PRÓPRIO JOGO, NUM GET (01/12, visto no ar na v9.686): o
     navegador NÃO manda `Origin` num GET da mesma origem — só nos outros
     métodos. A consulta da casa cheia (`GET /api/narrador`) saía 403 «sem
     origem» para o jogo de verdade, e a suíte, que montava o pedido com
     `Origin`, nunca viu. O sinal certo para esse caso é `Sec-Fetch-Site`:
     é o navegador que o escreve, e a página não consegue mentir nele (é
     cabeçalho proibido para script). Quem monta o pedido à mão forja este
     como forjava o outro; contra esse, quem defende é o teto. */
  if (!origem && String(h[SINAL_DA_MESMA_ORIGEM.cabecalho] || "").toLowerCase() === SINAL_DA_MESMA_ORIGEM.valor) {
    return { ok: true, motivo: "a mesma origem" };
  }
  if (!origem) return { ok: false, motivo: "sem origem" };
  if (permitidas.includes(origem)) return { ok: true, motivo: "" };
  /* pré-visualizações da Vercel mudam de subdomínio a cada deploy, e
     recusá-las tornaria impossível testar o que se vai publicar */
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origem) && permitidas.some((p) => p.endsWith(".vercel.app"))) {
    return { ok: true, motivo: "pré-visualização" };
  }
  return { ok: false, motivo: `origem não autorizada` };
}

/* ---------------- QUEM É ----------------
   O endereço que a Vercel põe em `x-forwarded-for`. Imperfeito — casa
   inteira atrás de um roteador conta como uma pessoa, e celular troca de
   IP — e ainda assim é o melhor identificador que existe sem conta de
   usuário. O teto é generoso o bastante para que a imprecisão não
   atrapalhe quem está jogando de verdade. */
export function quemE(req) {
  const h = req.headers || {};
  const bruto = String(h["x-forwarded-for"] || h["x-real-ip"] || "").split(",")[0].trim();
  return bruto || "desconhecido";
}

/* ---------------- O TETO ----------------
   Quinhentas chamadas por dia. Uma sessão longa de verdade passa de
   cinquenta turnos e cada turno é uma chamada (mais as leves), então
   quinhentas dão folga para um dia inteiro de jogo pesado — e barram
   com sobra o laço que faria mil numa hora.

   Contado no Redis com `INCR` + `EXPIRE`: a primeira chamada do dia cria
   a chave e marca a validade; as outras só somam. Uma ida ao Redis por
   turno, no pipeline, como a sala já faz. */
export const TETO_DIARIO = Number(process.env.TETO_DIARIO || 500);

/* ---------------- A CONTA DA SALA É OUTRA (SA1, 17/12/2026) ----------------
   O teto de cima foi pensado para chamadas de IA — um turno, uma chamada — e a
   sala a dois não é isso: o convidado e o anfitrião perguntam à rota «mudou?» a
   cada poucos segundos, a sessão inteira. Contados na MESMA chave do endereço,
   dois jogadores numa casa só gastavam as 500 em ~8 minutos de sala parada, e
   daí em diante o Narrador recusava o turno com «Limite diário alcançado»: a
   rota que não gasta IA esgotava a cota de quem gasta. (A bancada da sala o
   mediu: testes/bancada-da-sala.)

   Cada rota que conta por endereço com outra régua tem linha aqui: o prefixo
   da chave (outra chave, outra conta) e o teto do dia. Rota sem linha usa
   `uso` e `TETO_DIARIO`, como sempre. O teto da sala cobre um dia inteiro de
   mesa com folga — a espia, quieta, pergunta 10 vezes por minuto (veja
   `A_ESPIA`, src/transporte.js): 12 000 são ~20 horas de sala aberta por
   endereço — e continua barrando o laço que faria isso numa hora. */
export const CONTAS_DO_ENDERECO = Object.freeze({
  sala: Object.freeze({ prefixo: "uso-sala", teto: 12000 }),
});
const contaDoEndereco = (rota) => CONTAS_DO_ENDERECO[rota] || { prefixo: "uso", teto: TETO_DIARIO };

const credenciais = () => ({
  url: String(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/+$/, ""),
  token: String(process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ""),
});

/* O dia da chave é o dia UTC. `agora` entra por argumento só para a suíte
   poder virar o dia sem esperar a meia-noite; as rotas não o passam. A
   expressão `new Date().toISOString().slice(0, 10)` fica escrita assim de
   propósito: `teste-mm15-ligacao.mjs` lê-a para provar que a hora da virada
   que a tela diz (`HORA_DA_VIRADA`, src/guardado.js) é a deste relógio. */
const hoje = (agora) => (agora == null ? new Date().toISOString().slice(0, 10) : new Date(agora).toISOString().slice(0, 10));

/* ---------------- O ORÇAMENTO DO DIA (P0-2, 29/11) ----------------
   O teto de cima conta por QUEM chama, e por isso não segura nada contra
   muitos: mil endereços gastam mil vezes quinhentas chamadas. Faltava o
   limite que não depende de quem — o do jogo inteiro, por dia. Quando ele
   acaba, a taverna está cheia: quem chega lê uma fala de mesa e volta
   amanhã, com a campanha guardada. Nunca um erro.

   O QUE CONTA: só as chamadas que podem gastar IA paga. É a tabela
   `ROTAS_QUE_GASTAM_IA`, e a suíte confere que toda rota de `api/` tem
   linha nela:
   · `narrador` — o Narrador e as leves (DeepSeek/Gemini): conta.
   · `turno` — o turno pelo servidor chama o mesmo provedor: conta. (O
     licenciante com chave não passa pelo portão; a quota dele é a da
     licença, em src/licenca.js.)
   · `voz` — o modelo da Fish é o gratuito (US$ 0): não conta.
   · `sala` — a mesa partilhada só lê e grava no Redis, sem IA: não conta.
   Rota que não se declarar conta — a omissão erra para o lado seguro.

   O TETO é `tetoPadrao`, e a pessoa muda-o na Vercel pela variável
   `TETO_GLOBAL_DO_DIA`, sem tocar no código (a Vercel aplica a variável
   no próximo deploy ou redeploy). Zero é aceito e quer dizer "a casa está
   fechada hoje": é o interruptor de emergência da conta. Valor torto
   (texto, negativo, fração) volta ao padrão.

   UMA IDA AO REDIS, como antes: o contador do dia entra no MESMO pipeline
   do contador do endereço. A exceção é a recusa por endereço: aí a chamada
   não acontece, e o dia devolve o que somou (um `DECR`, uma ida a mais só
   no caminho de quem já passou do seu teto). Sem esse estorno, um único
   endereço insistindo depois do seu teto encheria a casa de todos com
   chamadas que nunca gastaram nada. */
export const ORCAMENTO_DO_DIA = Object.freeze({
  tetoPadrao: 4000,
  variavel: "TETO_GLOBAL_DO_DIA",
  prefixo: "uso-do-dia",
  /* vinte e seis horas: o dia UTC inteiro com folga, como a chave do endereço */
  validadeSeg: 60 * 60 * 26,
});

export const ROTAS_QUE_GASTAM_IA = Object.freeze({ narrador: true, turno: true, voz: false, sala: false });

/* O teto lê a variável a cada chamada, não no carregamento do módulo:
   uma instância quente da Vercel não guarda o número velho. */
export function tetoGlobalDoDia() {
  const bruto = process.env[ORCAMENTO_DO_DIA.variavel];
  if (bruto == null || String(bruto).trim() === "") return ORCAMENTO_DO_DIA.tetoPadrao;
  const n = Number(String(bruto).trim());
  return Number.isInteger(n) && n >= 0 ? n : ORCAMENTO_DO_DIA.tetoPadrao;
}

const gastaIA = (rota) => ROTAS_QUE_GASTAM_IA[rota] !== false;

/* AS RECUSAS, com o campo de máquina. O cliente decide pelo `motivo`
   (src/guardado.js, `MOTIVOS_DO_SILENCIO`), nunca pelo texto. O `erro` da
   casa cheia começa, ainda assim, por "Limite diário alcançado": um
   navegador com o jogo antigo em cache não conhece `casa_cheia`, e por esse
   texto ele lê a linha do teto do dia — sem botão de insistir, com a hora
   da virada —, que é o comportamento certo também para a casa cheia. */
export const RECUSAS_DO_PORTAO = Object.freeze({
  tetoDoEndereco: Object.freeze({
    status: 429, motivo: "teto_do_endereco",
    erro: "Limite diário alcançado (TETO chamadas). Ele volta a zero à meia-noite — e se você chegou aqui jogando de verdade, me avise: o teto sobe.",
  }),
  casaCheia: Object.freeze({
    status: 429, motivo: "casa_cheia",
    erro: "Limite diário alcançado na casa inteira: o orçamento do dia acabou. Ele volta a zero à meia-noite (UTC).",
  }),
});

const pipeline = async (fazerFetch, comandos) => {
  const { url, token } = credenciais();
  const r = await fazerFetch(`${url}/pipeline`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) return null;
  const dados = await r.json();
  return Array.isArray(dados) ? dados : null;
};

/* `opcoes` (todas opcionais): `rota` (a linha de `ROTAS_QUE_GASTAM_IA`),
   `agora` (ms, para a suíte virar o dia) e `fetch` (o Redis de mentira da
   suíte). `= {}` não cobre `null`, por isso a leitura é campo a campo. */
export async function dentroDoTeto(req, opcoes) {
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const fazerFetch = typeof o.fetch === "function" ? o.fetch : fetch;
  const contaODia = gastaIA(o.rota);
  const tetoDia = tetoGlobalDoDia();
  const conta = contaDoEndereco(o.rota);
  const semMedida = { ok: true, usos: 0, teto: conta.teto, medido: false, motivo: "", dia: { usos: 0, teto: tetoDia, contado: false } };
  const { url, token } = credenciais();
  /* SEM REDIS, O TETO NÃO EXISTE — e deixar passar é a decisão certa: um
     jogo que para de funcionar porque o contador caiu é pior do que um
     jogo sem contador. A origem continua barrando o principal. Vale para
     os dois contadores. */
  if (!url || !token) return semMedida;
  const dia = hoje(o.agora);
  const chave = `${conta.prefixo}:${dia}:${quemE(req)}`;
  const chaveDoDia = `${ORCAMENTO_DO_DIA.prefixo}:${dia}`;
  const comandos = [["INCR", chave], ["EXPIRE", chave, 60 * 60 * 26]];
  if (contaODia) comandos.push(["INCR", chaveDoDia], ["EXPIRE", chaveDoDia, ORCAMENTO_DO_DIA.validadeSeg]);
  try {
    const dados = await pipeline(fazerFetch, comandos);
    if (!dados) return semMedida;
    const usos = Number(dados[0] && dados[0].result) || 0;
    const usosDia = contaODia ? Number(dados[2] && dados[2].result) || 0 : 0;
    const enderecoOk = usos <= conta.teto;
    const casaOk = !contaODia || usosDia <= tetoDia;
    if (!enderecoOk && contaODia) {
      /* o estorno: a chamada recusada pelo endereço não gasta o dia de ninguém */
      try { await pipeline(fazerFetch, [["DECR", chaveDoDia]]); } catch { /* o dia fica com um a mais; não derruba nada */ }
    }
    /* A CASA CHEIA FALA PRIMEIRO: se as duas travas fecham, a verdade que
       vale para quem chega é a da casa — ela não depende do que ele fez. */
    const motivo = !casaOk ? RECUSAS_DO_PORTAO.casaCheia.motivo : !enderecoOk ? RECUSAS_DO_PORTAO.tetoDoEndereco.motivo : "";
    return {
      ok: enderecoOk && casaOk, usos, teto: conta.teto, medido: true, motivo,
      dia: { usos: usosDia, teto: tetoDia, contado: contaODia },
    };
  } catch {
    /* Redis fora do ar não pode derrubar a mesa de ninguém. */
    return semMedida;
  }
}

/* ---------------- A CONSULTA DA CASA ----------------
   Quem abre a mesa com a casa cheia deve saber antes de escrever uma
   frase. `GET /api/narrador` responde só isto: `{ cheia }`, lido do
   contador do dia, sem somar nada, sem IA e sem função nova na Vercel.
   Passa pela origem (um robô não ganha uma sonda de graça) e não diz
   números: quem está fora não precisa do tamanho da conta. Sem Redis, ou
   com ele fora, a casa nunca está cheia — o mesmo lado seguro do teto. */
export async function consultarACasa(req, opcoes) {
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const fazerFetch = typeof o.fetch === "function" ? o.fetch : fetch;
  const origem = origemAceita(req);
  if (!origem.ok) return { status: 403, corpo: { erro: "Este endereço só responde ao jogo.", motivo: origem.motivo } };
  const livre = { status: 200, corpo: { cheia: false } };
  const { url, token } = credenciais();
  if (!url || !token) return livre;
  try {
    const dados = await pipeline(fazerFetch, [["GET", `${ORCAMENTO_DO_DIA.prefixo}:${hoje(o.agora)}`]]);
    if (!dados) return livre;
    const usosDia = Number(dados[0] && dados[0].result) || 0;
    /* `>=`: com o contador NO teto, a próxima chamada já seria recusada */
    return usosDia >= tetoGlobalDoDia()
      ? { status: 200, corpo: { cheia: true, motivo: RECUSAS_DO_PORTAO.casaCheia.motivo } }
      : livre;
  } catch {
    return livre;
  }
}

/* ---------------- O ÁRBITRO DO DIREITO DE JOGAR (CT1, 17/12) ----------------
   A planta (mente/lancamento/a-conta-a-assinatura-e-a-sala.md): grátis
   limitado + assinatura, e o servidor é o árbitro. Com a chave LIGADA, as
   rotas que gastam IA deixam de contar 500 chamadas por endereço e passam a
   contar pelo DIREITO de quem pede:
   · com sessão válida (api/_conta.js), POR CONTA, com o teto do plano
     vigente — o plano sai do registro que o leitor do direito devolve, e
     nunca do que o navegador manda;
   · sem sessão, ou com sessão ruim (que não derruba o turno), POR ENDEREÇO,
     com o teto do visitante.
   A unidade é a CHAMADA (o porquê está no cabeçalho do módulo da regra).
   O orçamento do dia da casa continua o mesmo, no mesmo pipeline. As rotas
   que não gastam IA (sala, voz) ficam exatamente como hoje.

   A CHAVE NASCE DESLIGADA. Sem a variável, ou com qualquer valor que não
   seja "1", o portão é o de antes, letra por letra — as suítes do portão
   provam isso sem asserção movida. Ligar é decisão de quem rege, no dia do
   lançamento. A variável é lida a cada chamada (uma instância quente da
   Vercel não guarda o valor velho).

   A CONTA É FEITA ANTES DA REDE (`INCR` e só depois a comparação, como a
   licença): vinte pedidos em paralelo não passam por baixo do teto. A
   recusa só fica no contador que a causou — os outros devolvem o que
   somaram. E O TURNO QUE O PROVEDOR NÃO ENTREGOU SE DEVOLVE
   (`devolverODireito`), como `devolverOUso` faz com a licença. */
export const O_ARBITRO = Object.freeze({
  variavel: "DIREITO_DE_JOGAR",
  ligado: "1",
  prefixoDoDia: "direito-dia",
  prefixoDoMes: "direito-mes",
  /* o dia UTC com folga, como as outras chaves do dia; o mês com folga */
  validadeDoDiaSeg: 60 * 60 * 26,
  validadeDoMesSeg: 60 * 60 * 24 * 32,
});

export const RECUSAS_DO_DIREITO = Object.freeze({
  /* o `erro` começa por "Limite diário alcançado", como a casa cheia, e
     pelo mesmo motivo: o jogo em cache, que não conhece o campo, cai na
     linha do teto do dia (sem botão de insistir, com a hora da virada) */
  dia: Object.freeze({ status: 429, motivo: "direito_do_dia", erro: "Limite diário alcançado. " }),
  mes: Object.freeze({ status: 429, motivo: "direito_do_mes", erro: "Limite diário alcançado. " }),
});

export function arbitroLigado() {
  return String(process.env[O_ARBITRO.variavel] || "").trim() === O_ARBITRO.ligado;
}

/* CT2a: o dia (e o mês) do direito vira às 05:00 de Brasília, pelo mesmo
   relógio que a tela lê (`diaDoDireito`, src/o-direito-de-jogar.js). O
   orçamento da casa e o teto antigo seguem no dia UTC de `hoje`. */
const diaDoDireitoOuHoje = (agora) => diaDoDireito(agora) || hoje();
const esteMes = (agora) => diaDoDireitoOuHoje(agora).slice(0, 7);

/* O DIREITO: a conta do árbitro. `o.direito` (opcional, para a suíte):
   `{ verificador, leitor }`; sem eles, os da casa. Devolve o mesmo feitio
   de `dentroDoTeto`, mais `direito`. Nunca lança. */
export async function dentroDoDireito(req, opcoes) {
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const d = o.direito && typeof o.direito === "object" ? o.direito : {};
  const fazerFetch = typeof o.fetch === "function" ? o.fetch : fetch;
  const agora = o.agora == null ? Date.now() : Number(o.agora);
  const tetoDia = tetoGlobalDoDia();
  const { url, token } = credenciais();
  const visitante = PLANOS_DE_JOGO.visitante;
  const semMedida = {
    ok: true, usos: 0, teto: visitante.chamadasPorDia, medido: false, motivo: "",
    dia: { usos: 0, teto: tetoDia, contado: false },
    direito: { plano: visitante.id, porConta: false, contadores: [] },
  };
  /* sem Redis não há contador nenhum — o mesmo lado seguro do teto */
  if (!url || !token) return semMedida;
  let conta = null, vig = { plano: visitante.id };
  try {
    const sessao = await conferirASessao(req, { verificador: typeof d.verificador === "function" ? d.verificador : verificadorDaCasa(), agora });
    conta = sessao.conta;
    if (conta) {
      const leitor = typeof d.leitor === "function" ? d.leitor : leitorDoRedis({ url, token, buscar: fazerFetch });
      vig = planoVigente({ temConta: true, registro: await lerODireito(conta, leitor), agora });
    }
  } catch { conta = null; vig = { plano: visitante.id }; }
  const plano = PLANOS_DE_JOGO[vig.plano] || visitante;
  const quem = conta ? `c:${conta}` : `e:${quemE(req)}`;
  const chaveDia = `${O_ARBITRO.prefixoDoDia}:${diaDoDireitoOuHoje(agora)}:${quem}`;
  const chaveMes = `${O_ARBITRO.prefixoDoMes}:${esteMes(agora)}:${quem}`;
  const chaveDaCasa = `${ORCAMENTO_DO_DIA.prefixo}:${hoje(agora)}`;
  const contaOMes = plano.chamadasPorMes != null;
  const comandos = [["INCR", chaveDia], ["EXPIRE", chaveDia, O_ARBITRO.validadeDoDiaSeg]];
  if (contaOMes) comandos.push(["INCR", chaveMes], ["EXPIRE", chaveMes, O_ARBITRO.validadeDoMesSeg]);
  comandos.push(["INCR", chaveDaCasa], ["EXPIRE", chaveDaCasa, ORCAMENTO_DO_DIA.validadeSeg]);
  try {
    const dados = await pipeline(fazerFetch, comandos);
    if (!dados) return semMedida;
    const ler = (i) => Number(dados[i] && dados[i].result) || 0;
    const usos = ler(0);
    const usosMes = contaOMes ? ler(2) : 0;
    const usosDia = ler(contaOMes ? 4 : 2);
    const v = vereditoDoTurno(plano, { hoje: usos - 1, mes: usosMes - 1 });
    const casaOk = usosDia <= tetoDia;
    const ok = v.pode && casaOk;
    /* a recusa só fica no contador que a causou */
    const estornos = [];
    if (!ok) {
      if (casaOk) estornos.push(chaveDaCasa);
      if (v.motivo !== "dia") estornos.push(chaveDia);
      if (contaOMes && v.motivo !== "mes") estornos.push(chaveMes);
      try { await pipeline(fazerFetch, estornos.map((k) => ["DECR", k])); } catch { /* fica um a mais; não derruba nada */ }
    }
    const contadores = [[chaveDia, O_ARBITRO.validadeDoDiaSeg], ...(contaOMes ? [[chaveMes, O_ARBITRO.validadeDoMesSeg]] : [])];
    /* a casa cheia fala primeiro, como no teto de sempre */
    const motivo = !casaOk ? RECUSAS_DO_PORTAO.casaCheia.motivo : !v.pode ? RECUSAS_DO_DIREITO[v.motivo].motivo : "";
    return {
      ok, usos, teto: plano.chamadasPorDia, medido: true, motivo,
      dia: { usos: usosDia, teto: tetoDia, contado: true },
      direito: { plano: plano.id, porConta: !!conta, veredito: v, contadores: ok ? contadores : [], validoAte: vig.validoAte == null ? null : vig.validoAte },
    };
  } catch {
    return semMedida;
  }
}

/* DEVOLVER O DIREITO: o turno que o provedor não entregou volta ao contador
   de quem pediu (o dia e o mês; a casa não — a chamada foi feita). Recebe o
   que `deixarEntrar` devolveu. Com a chave desligada não há `direito` na
   entrada, e isto não faz nada. Nunca lança; devolve quantos contadores
   desceram. */
export async function devolverODireito(entrada, opcoes) {
  const e = entrada && typeof entrada === "object" ? entrada : {};
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const contadores = e.ok && e.direito && Array.isArray(e.direito.contadores) ? e.direito.contadores : [];
  const validos = contadores.filter((c) => Array.isArray(c) && typeof c[0] === "string"
    && (c[0].startsWith(O_ARBITRO.prefixoDoDia + ":") || c[0].startsWith(O_ARBITRO.prefixoDoMes + ":")));
  if (!validos.length) return 0;
  const { url, token } = credenciais();
  if (!url || !token) return 0;
  try {
    const cmds = [];
    for (const [k, validade] of validos) cmds.push(["DECR", k], ["EXPIRE", k, Number(validade) || O_ARBITRO.validadeDoDiaSeg]);
    const dados = await pipeline(typeof o.fetch === "function" ? o.fetch : fetch, cmds);
    return dados ? validos.length : 0;
  } catch { return 0; }
}

/* ---------------- O «RESTAM N» NA RESPOSTA (CT2b, 18/12) ----------------
   Hoje a resposta do Narrador não traz o direito, e a tela não tinha como
   dizer «restam 3 turnos hoje» antes de acabar (o veredito antes do clique,
   lei 5 da planta). Com o árbitro ligado, a entrada leva o RESUMO de quem
   pediu (resumoDoDireito, sem a frase: a tela monta a sua), e a rota o
   escreve no cabeçalho CABECALHO_DO_DIREITO — fora do corpo, que o jogo em
   cache lê e não pode mudar. Com o árbitro desligado não há resumo, nenhum
   cabeçalho se escreve, e a resposta é byte a byte a de hoje.
   Só ASCII no valor: um cabeçalho com acento estoura no Node. */
export const CABECALHO_DO_DIREITO = "x-taverna-direito";
const CAMPOS_DO_RESUMO = Object.freeze(["plano", "restamHoje", "tetoHoje", "viraEm", "assinaturaAte", "momento"]);
/* o resumo de uma conta do árbitro (o feitio de dentroDoDireito), ou null.
   «usos» são as chamadas já contadas, inclusive esta; a recusa passou do teto. */
export function resumoDaEntrada(d, opcoes) {
  try {
    if (!d || typeof d !== "object" || !d.medido || !d.direito || typeof d.direito !== "object") return null;
    const o = opcoes && typeof opcoes === "object" ? opcoes : {};
    const agora = o.agora == null ? Date.now() : Number(o.agora);
    const usos = Number(d.usos);
    const r = resumoDoDireito({ plano: d.direito.plano, usadas: { hoje: Number.isFinite(usos) ? usos : 0 }, validoAte: d.direito.validoAte, agora });
    const s = {};
    for (const k of CAMPOS_DO_RESUMO) s[k] = r[k] === undefined ? null : r[k];
    return s;
  } catch { return null; }
}
/* escreve o cabeçalho quando a entrada traz o resumo (só com o árbitro
   ligado). Nunca lança: o cabeçalho é aviso, nunca o turno. */
export function escreverODireito(res, entrada) {
  try {
    const r = entrada && typeof entrada === "object" ? entrada.resumo : null;
    if (!r || typeof r !== "object" || !res || typeof res.setHeader !== "function") return false;
    const valor = JSON.stringify(r);
    if (!/^[\x20-\x7e]+$/.test(valor)) return false;
    res.setHeader(CABECALHO_DO_DIREITO, valor);
    return true;
  } catch { return false; }
}

/* ---------------- A PORTA ----------------
   Uma chamada só, para as rotas não repetirem a ordem das travas — e a
   ordem importa: a origem é barata e local, o teto custa uma ida ao
   Redis. Barrar o robô antes de pagar pela contagem dele. */
export async function deixarEntrar(req, opcoes) {
  const o = origemAceita(req);
  /* v9.171: a recusa passa a DIZER o que aconteceu. A mensagem para quem
     joga continua a mesma — ela não é lugar de detalhe de infraestrutura —,
     mas `motivo` e `origem` viajam no corpo, e é isso que transforma "o
     Mestre não respondeu" numa linha que se lê no console e se conserta.
     Sem isso, a única pista era um 403 mudo.

     E NÃO VAI A LISTA DE PERMITIDAS. A primeira versão disto mandava, e
     seria desfazer a regra que este arquivo já tinha: a recusa não diz
     qual origem seria aceita, porque dizer é entregar a chave junto com o
     aviso de que a fechadura existe. `origem` é o que o próprio pedido
     mandou — devolvê-la não informa nada que quem pediu já não soubesse. */
  if (!o.ok) {
    return {
      ok: false, status: 403,
      erro: "Este endereço só responde ao jogo.",
      motivo: o.motivo,
      origem: String((req.headers || {}).origin || "(nenhuma)"),
    };
  }
  /* CT1: com o árbitro ligado, quem gasta IA é contado pelo direito. Com
     ele desligado, nada abaixo desta linha muda. */
  if (arbitroLigado() && gastaIA(opcoes && typeof opcoes === "object" ? opcoes.rota : undefined)) {
    const d = await dentroDoDireito(req, opcoes);
    if (!d.ok) {
      if (d.motivo === RECUSAS_DO_PORTAO.casaCheia.motivo) {
        const c = RECUSAS_DO_PORTAO.casaCheia;
        return { ok: false, status: c.status, erro: c.erro, motivo: c.motivo };
      }
      const r = RECUSAS_DO_DIREITO[d.direito.veredito.motivo] || RECUSAS_DO_DIREITO.dia;
      return { ok: false, status: r.status, erro: r.erro + textoDoDireito(d.direito.veredito), motivo: r.motivo, resumo: resumoDaEntrada(d, opcoes) };
    }
    return { ok: true, usos: d.usos, teto: d.teto, direito: d.direito, resumo: resumoDaEntrada(d, opcoes) };
  }
  const t = await dentroDoTeto(req, opcoes);
  if (!t.ok) {
    /* P0-2: as duas recusas de teto viajam com o campo de máquina em
       `motivo` (as rotas já o repassam), e é por ele que o cliente decide */
    const r = t.motivo === RECUSAS_DO_PORTAO.casaCheia.motivo ? RECUSAS_DO_PORTAO.casaCheia : RECUSAS_DO_PORTAO.tetoDoEndereco;
    return { ok: false, status: r.status, erro: r.erro.replace("TETO", String(t.teto)), motivo: r.motivo };
  }
  return { ok: true, usos: t.usos, teto: t.teto };
}
