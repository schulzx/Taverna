/* ============================================================
   A CONTA (pacote CT1, 17/12/2026) — quem está logado, e o direito dela

   Módulo das rotas, não rota (o sublinhado é a regra da Vercel, como
   `_portao.js`). Duas peças, as duas com o que é de fora INJETADO:

   1. A SESSÃO. `quemEstaLogado(req, { verificador })` devolve `{ conta }`
      (um id opaco) ou `null`. O verificador de verdade — o do serviço de
      contas — nasce no pacote CT2; aqui nasce o CONTRATO e um verificador
      de selo HMAC, para a suíte e para quem desenvolve.

      O CONTRATO DO VERIFICADOR (o que o CT2 tem de cumprir):
        verificador(token: string, { agora: ms }) →
          Promise<{ conta: string } | { recusa: motivo } | null>
        · `conta` é o id opaco que o serviço de contas dá (casa com
          `SESSAO.conta`); é ele que o portão conta e que o leitor do
          direito procura.
        · `recusa` é um dos `MOTIVOS_DA_SESSAO` (malformado, vencido,
          forjado); `null` vale «não sei quem é».
        · pode lançar: lançar vale «não sei quem é», nunca erro de turno.

      A SESSÃO INVÁLIDA NÃO DERRUBA O TURNO (lei da casa: nunca pode custar
      o turno). Quem manda um token ruim é tratado como visitante — conta
      pelo endereço, com o teto do visitante — e não recebe erro nenhum.

   2. O LEITOR DO DIREITO. `leitor(conta) → Promise<registro | null>`, onde
      registro é `{ plano, validoAte, origem }` (src/o-direito-de-jogar.js,
      `planoVigente`, diz o que vale). O leitor de verdade lê
      `direito:<conta>` no Redis; quem ESCREVE ali é o pacote AS1 (o aviso
      assinado do provedor de pagamento), e só ele: nenhuma rota deste
      pacote escreve plano, e nada que o navegador mande entra na conta.

   Nenhum nome de provedor mora em `src/`; aqui, no `api/`, mora só o
   Upstash, que o portão e a licença já usam.
   ============================================================ */
import { createHmac, timingSafeEqual } from "node:crypto";
import { armazemDoUpstash } from "../src/licenca.js";

export const SESSAO = Object.freeze({
  /* onde o token vem no pedido. Não é `authorization`: ali mora a chave
     do licenciante (/api/turno, src/licenca.js), e as duas não se podem
     confundir. O CT2 decide como o navegador o guarda. */
  cabecalho: "x-taverna-sessao",
  /* o selo de desenvolvimento: `ses1.<conta>.<expiraEmSegundos>.<selo>` */
  prefixo: "ses1",
  separador: ".",
  conta: /^[A-Za-z0-9_-]{1,64}$/,
  expira: /^[0-9]{1,12}$/,
  selo: /^[A-Za-z0-9_-]{43}$/,
  algoritmo: "sha256",
  /* o segredo do selo de desenvolvimento, e o mínimo dele. Ausente, não há
     verificador nenhum — ninguém está logado, todo mundo é visitante, que
     é o jogo de hoje. NÃO É OBRIGATÓRIA. */
  variavel: "SESSAO_SEGREDO",
  minimoDoSegredo: 32,
  /* o maior token que se lê: um JWT de serviço de contas cabe com folga */
  tokenMax: 4096,
});

export const MOTIVOS_DA_SESSAO = Object.freeze({
  ausente: "ausente",
  malformado: "malformado",
  vencido: "vencido",
  forjado: "forjado",
  semVerificador: "sem-verificador",
  verificadorFalhou: "verificador-falhou",
});

/* o direito de uma conta mora em `direito:<conta>` (quem escreve é o AS1) */
export const ONDE_MORA_O_DIREITO = Object.freeze({ prefixo: "direito:" });

const segredoServe = (s) => typeof s === "string" && s.length >= SESSAO.minimoDoSegredo;

/* o token que o pedido trouxe, ou "" */
export function tokenDoPedido(req) {
  const h = req && typeof req === "object" && req.headers && typeof req.headers === "object" ? req.headers : {};
  const bruto = h[SESSAO.cabecalho];
  const t = String(Array.isArray(bruto) ? bruto[0] || "" : bruto || "").trim();
  return t.length > 0 && t.length <= SESSAO.tokenMax ? t : "";
}

const seloDe = (corpo, segredo) => createHmac(SESSAO.algoritmo, String(segredo)).update(corpo).digest("base64url");

/* SELAR (desenvolvimento e suíte): o token de uma conta até `expiraEm` (ms).
   Lança sem segredo que sirva ou com conta fora do formato. */
export function selarSessao(conta, expiraEm, segredo) {
  if (!segredoServe(segredo)) throw new Error(`falta ${SESSAO.variavel} (no mínimo ${SESSAO.minimoDoSegredo} caracteres)`);
  if (typeof conta !== "string" || !SESSAO.conta.test(conta)) throw new Error("conta fora do formato");
  const seg = Math.floor(Number(expiraEm) / 1000);
  if (!Number.isFinite(seg) || seg <= 0) throw new Error("validade inválida");
  const corpo = [SESSAO.prefixo, conta, String(seg)].join(SESSAO.separador);
  return corpo + SESSAO.separador + seloDe(corpo, segredo);
}

/* O VERIFICADOR DE SELO: cumpre o contrato do cabeçalho. A comparação é em
   tempo constante: quem mede a recusa não aprende quantos caracteres acertou. */
export function verificadorDeSelo(segredo) {
  if (!segredoServe(segredo)) return null;
  return async (token, opcoes) => {
    const o = opcoes && typeof opcoes === "object" ? opcoes : {};
    const partes = String(token || "").split(SESSAO.separador);
    if (partes.length !== 4 || partes[0] !== SESSAO.prefixo) return { recusa: MOTIVOS_DA_SESSAO.malformado };
    const [, conta, exp, selo] = partes;
    if (!SESSAO.conta.test(conta) || !SESSAO.expira.test(exp) || !SESSAO.selo.test(selo)) return { recusa: MOTIVOS_DA_SESSAO.malformado };
    const esperado = Buffer.from(seloDe([SESSAO.prefixo, conta, exp].join(SESSAO.separador), segredo));
    const veio = Buffer.from(selo);
    if (esperado.length !== veio.length || !timingSafeEqual(esperado, veio)) return { recusa: MOTIVOS_DA_SESSAO.forjado };
    const agora = o.agora == null ? Date.now() : Number(o.agora);
    if (!(Number(exp) * 1000 > agora)) return { recusa: MOTIVOS_DA_SESSAO.vencido };
    return { conta };
  };
}

/* o verificador da casa, lido do ambiente a cada chamada: o selo de
   desenvolvimento se houver segredo; senão nenhum (todo mundo visitante).
   O CT2 troca esta linha pelo verificador do serviço de contas. */
export function verificadorDaCasa(env) {
  const e = env && typeof env === "object" ? env : process.env;
  return verificadorDeSelo(e[SESSAO.variavel]);
}

/* CONFERIR A SESSÃO: `{ conta, motivo }`, conta null quando não há.
   Nunca lança. */
export async function conferirASessao(req, opcoes) {
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const token = tokenDoPedido(req);
  if (!token) return { conta: null, motivo: MOTIVOS_DA_SESSAO.ausente };
  const verificador = typeof o.verificador === "function" ? o.verificador : null;
  if (!verificador) return { conta: null, motivo: MOTIVOS_DA_SESSAO.semVerificador };
  let r;
  try { r = await verificador(token, { agora: o.agora == null ? Date.now() : o.agora }); } catch {
    return { conta: null, motivo: MOTIVOS_DA_SESSAO.verificadorFalhou };
  }
  if (r && typeof r === "object" && typeof r.conta === "string" && SESSAO.conta.test(r.conta)) return { conta: r.conta, motivo: "" };
  const recusa = r && typeof r === "object" && Object.values(MOTIVOS_DA_SESSAO).includes(r.recusa) ? r.recusa : MOTIVOS_DA_SESSAO.forjado;
  return { conta: null, motivo: recusa };
}

/* O CONTRATO PEDIDO: `{ conta }` ou null. */
export async function quemEstaLogado(req, opcoes) {
  const s = await conferirASessao(req, opcoes);
  return s.conta ? { conta: s.conta } : null;
}

/* O LEITOR DO DIREITO DO REDIS: lê, nunca escreve. Sem credenciais, não
   há leitor (null) e quem tem conta vale grátis. */
export function leitorDoRedis(ligacao) {
  const { url, token, buscar } = ligacao && typeof ligacao === "object" ? ligacao : {};
  if (!url || !token) return null;
  const armazem = armazemDoUpstash({ url, token, buscar: typeof buscar === "function" ? buscar : globalThis.fetch });
  return async (conta) => armazem.ler(ONDE_MORA_O_DIREITO.prefixo + conta);
}

/* LER O DIREITO: o registro da conta, ou null. Nunca lança: leitor fora do
   ar vale null, e null vale grátis — nunca assinante. */
export async function lerODireito(conta, leitor) {
  if (typeof conta !== "string" || !SESSAO.conta.test(conta) || typeof leitor !== "function") return null;
  try { const r = await leitor(conta); return r == null ? null : r; } catch { return null; }
}
