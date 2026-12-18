/* ============================================================
   A CONTA NA REDE — o adaptador do cliente (pacote CT2b, 18/12/2026) — Taverna

   A planta é `mente/lancamento/a-conta-a-assinatura-e-a-sala.md`; a forma,
   `mente/formas.md` §«CT». `a-conta.js` sabe o que cada folha mostra; ESTE
   módulo é o único lugar por onde o jogo fala com «as contas»: pedir o link,
   continuar com o Google, a sessão (o token e o e-mail), sair, apagar a
   conta, ler o direito do dia, guardar e trazer a campanha. Nenhum nome de
   provedor mora aqui (lei 2 da planta: vendedor é trocável) — o adaptador
   de verdade nasce no pacote seguinte, quando houver chaves, e cumpre o
   CONTRATO abaixo, que esta suíte prova no adaptador de ensaio.

   ---------------- O CONTRATO DO ADAPTADOR ----------------

   Um objeto com:
   · existe: boolean — false = «não há provedor»: a conta não existe, e
     nenhuma porta dela aparece (nem na chegada, nem no escudo, nem no pé).
   · sessao(): { token, email } | null — síncrono; o que o aparelho sabe
     agora. `token` vai em `x-taverna-sessao` (CABECALHO_DA_SESSAO) em todo
     pedido às rotas, e só quando há sessão.
   · aoMudar(fn): desligar() — fn({ sessao }) a cada entrada ou saída
     (inclusive a que acontece noutra aba, quando o link é aberto).
   · pedirOLink(email): Promise<VOLTA>
   · continuarComOGoogle(): Promise<VOLTA>
   · sair(): Promise<VOLTA>
   · apagarAConta(): Promise<VOLTA>
   · lerODireito(): Promise<resumo | null> — o resumoDoDireito de quem está
     (o servidor é o árbitro; null = não sei, e a tela usa o último que a
     rota do Narrador mandou).
   · guardarACampanha(save): Promise<VOLTA & { guardadaEm }>
   · trazerACampanha(): Promise<{ ok, save: object | null, guardadaEm } | VOLTA>
   VOLTA = { ok: true } | { ok: false, semRede: true } | { ok: false, recusa: motivo }
   (MOTIVOS_DA_REDE). NENHUM MÉTODO LANÇA: o que lança vira semRede
   (`comRede` embrulha o adaptador inteiro). Uma conta fora do ar nunca pode
   custar o turno.

   ---------------- O QUE MAIS MORA AQUI ----------------
   · a PORTA da conta (o costume de `modos.js`): `contaNaPorta` — a tabela
     diz se a conta está no menu, e nasce fechada; a chave de ensaio só vale
     num host local (PORTA_DA_CONTA);
   · o que viaja na RESPOSTA: o resumo do direito no cabeçalho
     `x-taverna-direito` (só com o árbitro ligado) e a recusa do direito
     (`motivo` direito_do_dia / direito_do_mes), lidos sem confiar no que
     chega (o lado seguro: lixo vale «não sei»).
   ============================================================ */
import { modoNaPorta } from "./modos.js";
import { resumoDoDireito, PLANOS_DE_JOGO } from "./o-direito-de-jogar.js";
import { emailComForma } from "./a-conta.js";

const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const texto = (x) => (typeof x === "string" ? x : "");
/* um instante em ms, ou null: null, vazio e lixo não são a meia-noite de 1970 */
const instanteOuNulo = (x) => (x == null || x === "" || typeof x === "boolean" || !Number.isFinite(Number(x)) ? null : Number(x));

/* ---------------- OS NOMES DO FIO ----------------
   O cliente não importa de `api/` (o navegador não carrega o servidor). Os
   nomes repetidos aqui são lidos de volta pela suíte contra api/_conta.js e
   api/_portao.js: mudar um lado sem o outro quebra a suíte. */
export const CABECALHO_DA_SESSAO = "x-taverna-sessao";
export const CABECALHO_DO_DIREITO = "x-taverna-direito";
export const MOTIVOS_DO_DIREITO = Object.freeze(["direito_do_dia", "direito_do_mes"]);
export const MOTIVOS_DA_REDE = Object.freeze({ semProvedor: "sem-provedor", semSessao: "sem-sessao", emailSemForma: "email-sem-forma", linkVencido: "link-vencido" });

/* ---------------- A PORTA ----------------
   A porta da conta segue a de `modos.js`: «conta» está em PORTAS_SEM_MODO e
   fora de MODOS_DO_BETA — fechada. Abrir para todo mundo é pôr «conta» na
   porta do beta (e ter um provedor). Para ver as telas no desenvolvimento,
   a CHAVE DE ENSAIO: `localStorage[chave.armazem] === chave.valor`, e só
   num host local — num endereço público ela não abre nada. */
export const PORTA_DA_CONTA = Object.freeze({
  porta: "conta",
  chave: Object.freeze({ armazem: "taverna_conta_ensaio", valor: "1" }),
  hostsLocais: Object.freeze(["localhost", "127.0.0.1", "[::1]", "::1"]),
});

export function hostLocal(host) {
  const h = texto(host).trim().toLowerCase();
  return PORTA_DA_CONTA.hostsLocais.includes(h) || h.endsWith(".localhost");
}

/* { aberta, ensaio }: aberta para todos (a tabela), ou só para quem
   desenvolve (a chave de ensaio num host local). `lerChave()` lê o
   armazenamento; quem chama a passa (o módulo não conhece `window`). */
export function contaNaPorta(ambiente) {
  const a = ehObjeto(ambiente) ? ambiente : {};
  if (modoNaPorta(PORTA_DA_CONTA.porta)) return { aberta: true, ensaio: false };
  if (!hostLocal(a.host)) return { aberta: false, ensaio: false };
  let chave = "";
  try { chave = typeof a.lerChave === "function" ? texto(a.lerChave(PORTA_DA_CONTA.chave.armazem)) : ""; } catch (e) { chave = ""; }
  const ensaio = chave === PORTA_DA_CONTA.chave.valor;
  return { aberta: ensaio, ensaio };
}

/* ---------------- O ADAPTADOR SEM PROVEDOR ----------------
   «Não há provedor»: a conta não existe. Tudo recusa com sem-provedor,
   ninguém está logado, e nenhuma porta dela aparece. */
export function semProvedor() {
  const nao = async () => ({ ok: false, recusa: MOTIVOS_DA_REDE.semProvedor });
  return Object.freeze({
    existe: false,
    sessao: () => null,
    aoMudar: () => () => {},
    pedirOLink: nao, continuarComOGoogle: nao, sair: nao, apagarAConta: nao,
    lerODireito: async () => null,
    guardarACampanha: nao,
    trazerACampanha: nao,
  });
}

/* ---------------- O LADO SEGURO ----------------
   Embrulha qualquer adaptador: método que lança ou devolve lixo vira
   semRede; `sessao` torta vira null. É por aqui que o App fala com ele. */
const voltaLida = (v) => {
  if (ehObjeto(v) && v.ok === true) return v;
  if (ehObjeto(v) && v.recusa && Object.values(MOTIVOS_DA_REDE).includes(v.recusa)) return { ok: false, recusa: v.recusa };
  return { ok: false, semRede: true };
};
export function sessaoLida(s) {
  if (!ehObjeto(s)) return null;
  const token = texto(s.token).trim(), email = texto(s.email).trim();
  if (!token || token.length > 4096 || !email) return null;
  return { token, email };
}
export function comRede(adaptador) {
  const a = ehObjeto(adaptador) ? adaptador : semProvedor();
  const chamar = (nome, lida) => async (...args) => {
    try { return lida(await a[nome](...args)); } catch (e) { return lida(undefined); }
  };
  return Object.freeze({
    existe: a.existe === true,
    sessao: () => { try { return sessaoLida(a.sessao()); } catch (e) { return null; } },
    aoMudar: (fn) => { try { const d = a.aoMudar((x) => { try { fn({ sessao: sessaoLida(ehObjeto(x) ? x.sessao : null) }); } catch (e) { /* segue */ } }); return typeof d === "function" ? d : () => {}; } catch (e) { return () => {}; } },
    pedirOLink: chamar("pedirOLink", voltaLida),
    continuarComOGoogle: chamar("continuarComOGoogle", voltaLida),
    sair: chamar("sair", voltaLida),
    apagarAConta: chamar("apagarAConta", voltaLida),
    lerODireito: chamar("lerODireito", (v) => resumoLido(v)),
    guardarACampanha: chamar("guardarACampanha", (v) => {
      const x = voltaLida(v);
      return x.ok ? { ok: true, guardadaEm: instanteOuNulo(v.guardadaEm) } : x;
    }),
    trazerACampanha: chamar("trazerACampanha", (v) => {
      const x = voltaLida(v);
      return x.ok ? { ok: true, save: ehObjeto(v.save) ? v.save : null, guardadaEm: instanteOuNulo(v.guardadaEm) } : x;
    }),
  });
}

/* ---------------- O ADAPTADOR DE ENSAIO ----------------
   Em memória: para a suíte e para ver as telas no desenvolvimento (só com a
   chave de ensaio). Não é provedor nenhum — não manda e-mail, não fala com
   ninguém. `opcoes`:
   · agora(): o relógio (a suíte passa o seu);
   · sessao: { token, email } — começar já dentro;
   · conta: o save que «está na conta»; direito: o resumo do servidor;
   · semRede: true — todo pedido falha como sem conexão;
   · entrarAoPedir: ms — depois de pedir o link, «abre-se o link» sozinho
     neste aparelho passado esse tempo (o ensaio do e-mail), ou null;
   · agendar(fn, ms): o temporizador (a suíte passa o seu). */
export const ENSAIO = Object.freeze({ entrarAoPedirMs: 1500, tokenPrefixo: "ensaio." });

export function adaptadorDeEnsaio(opcoes) {
  const o = ehObjeto(opcoes) ? opcoes : {};
  const agora = typeof o.agora === "function" ? o.agora : () => Date.now();
  const agendar = typeof o.agendar === "function" ? o.agendar : (fn, ms) => setTimeout(fn, ms);
  let sessao = sessaoLida(o.sessao);
  let conta = ehObjeto(o.conta) ? o.conta : null;
  let guardadaEm = conta ? Number(o.guardadaEm) || agora() : null;
  let direito = ehObjeto(o.direito) ? o.direito : null;
  const ouvintes = new Set();
  const avisar = () => { for (const fn of [...ouvintes]) { try { fn({ sessao }); } catch (e) { /* segue */ } } };
  const fora = () => o.semRede === true;
  const entrarCom = (email) => { sessao = { token: ENSAIO.tokenPrefixo + email, email }; avisar(); };
  return {
    existe: true,
    sessao: () => sessao,
    aoMudar: (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); },
    pedirOLink: async (email) => {
      if (fora()) return { ok: false, semRede: true };
      const e = emailComForma(email);
      if (!e) return { ok: false, recusa: MOTIVOS_DA_REDE.emailSemForma };
      const ms = o.entrarAoPedir === undefined ? ENSAIO.entrarAoPedirMs : o.entrarAoPedir;
      if (Number.isFinite(ms) && ms >= 0) agendar(() => entrarCom(e), ms);
      return { ok: true };
    },
    continuarComOGoogle: async () => {
      if (fora()) return { ok: false, semRede: true };
      entrarCom(texto(o.emailDoGoogle) || "ensaio@exemplo.com");
      return { ok: true };
    },
    sair: async () => { sessao = null; avisar(); return { ok: true }; },
    apagarAConta: async () => {
      if (fora()) return { ok: false, semRede: true };
      if (!sessao) return { ok: false, recusa: MOTIVOS_DA_REDE.semSessao };
      sessao = null; conta = null; guardadaEm = null; avisar(); return { ok: true };
    },
    lerODireito: async () => (fora() ? null : direito),
    guardarACampanha: async (save) => {
      if (fora()) return { ok: false, semRede: true };
      if (!sessao) return { ok: false, recusa: MOTIVOS_DA_REDE.semSessao };
      conta = ehObjeto(save) ? save : null; guardadaEm = agora(); return { ok: true, guardadaEm };
    },
    trazerACampanha: async () => {
      if (fora()) return { ok: false, semRede: true };
      if (!sessao) return { ok: false, recusa: MOTIVOS_DA_REDE.semSessao };
      return { ok: true, save: conta, guardadaEm };
    },
    /* só do ensaio: a suíte muda o direito que «o servidor» diz */
    porODireito: (r) => { direito = ehObjeto(r) ? r : null; },
  };
}

/* O adaptador da casa: a porta decide. Fechada → sem provedor (o jogo de
   hoje). Aberta só pela chave de ensaio → o ensaio. Aberta para todos →
   ainda sem provedor, até o pacote do provedor de verdade trocar esta
   linha: sem provedor a conta não existe, e nenhuma porta aparece. */
export function adaptadorDaCasa(ambiente, opcoes) {
  const p = contaNaPorta(ambiente);
  if (p.aberta && p.ensaio) return comRede(adaptadorDeEnsaio(opcoes));
  return comRede(semProvedor());
}

/* ---------------- O PEDIDO E A RESPOSTA ---------------- */

/* os cabeçalhos da sessão: {} sem sessão (o pedido sai como o de hoje) */
export function cabecalhosDaSessao(sessao) {
  const s = sessaoLida(sessao);
  return s ? { [CABECALHO_DA_SESSAO]: s.token } : {};
}

/* o resumo do direito lido sem confiar: os campos de resumoDoDireito, com o
   feitio certo, ou null */
const MOMENTOS = Object.freeze(["livre", "perto", "acabou"]);
const naoNegativo = (x) => Number.isInteger(x) && x >= 0;
export function resumoLido(r) {
  if (!ehObjeto(r)) return null;
  if (!Object.prototype.hasOwnProperty.call(PLANOS_DE_JOGO, r.plano)) return null;
  if (!naoNegativo(r.restamHoje) || !naoNegativo(r.tetoHoje) || r.restamHoje > r.tetoHoje) return null;
  if (!MOMENTOS.includes(r.momento)) return null;
  const vira = Number(r.viraEm);
  if (!Number.isFinite(vira) || vira <= 0) return null;
  const ate = r.assinaturaAte == null ? null : Number(r.assinaturaAte);
  return { plano: r.plano, restamHoje: r.restamHoje, tetoHoje: r.tetoHoje, viraEm: vira, assinaturaAte: Number.isFinite(ate) ? ate : null, momento: r.momento };
}

/* o resumo que veio no cabeçalho da resposta (Headers, ou um objeto com
   `get`), ou null — com o árbitro desligado ele não vem, e é null */
export function direitoDaResposta(cabecalhos) {
  try {
    const bruto = cabecalhos && typeof cabecalhos.get === "function" ? cabecalhos.get(CABECALHO_DO_DIREITO) : null;
    if (!bruto || typeof bruto !== "string" || bruto.length > 1024) return null;
    return resumoLido(JSON.parse(bruto));
  } catch (e) { return null; }
}

/* a recusa é do direito (o dia ou o mês de quem joga acabou)? Só pelo
   campo de máquina, nunca pelo texto: o texto começa como o do teto de
   sempre de propósito (api/_portao.js, RECUSAS_DO_DIREITO) */
export function recusaDoDireito(status, corpo) {
  return Number(status) === 429 && ehObjeto(corpo) && MOTIVOS_DO_DIREITO.includes(corpo.motivo);
}

/* o resumo do fim: o que veio no cabeçalho, se veio e diz «acabou»; senão
   o fim montado a partir do que se sabia (o plano e o teto), com zero e a
   virada de `agora` — a tela fecha o pé com a hora certa mesmo sem o
   cabeçalho */
export function resumoDoFim(veio, antes, agora) {
  const v = resumoLido(veio);
  if (v && v.momento === "acabou") return v;
  const a = resumoLido(antes);
  const plano = a ? a.plano : PLANOS_DE_JOGO.visitante.id;
  const base = resumoDoDireito({ plano, usadas: { hoje: PLANOS_DE_JOGO[plano].chamadasPorDia }, agora, validoAte: a ? a.assinaturaAte : null });
  return { ...resumoLido(base), momento: "acabou", restamHoje: 0 };
}
