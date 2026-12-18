/* A FRASE PARTE UMA VEZ SÓ (18/12, Pacote DE do lote da 21.ª).

   O defeito: na conferência de 18/12 a mesma frase partiu DUAS vezes — dois turnos, duas respostas do Mestre, o
   segundo com a pauta dizendo que nada mudou de mão. A causa é de classe, não da frase: toda porta de envio (o
   Enter, o botão «Agir», o dado, as cartas e os cartões, os botões da luta) decidia por ESTADO DO RENDER — a frase
   na caixa, o `carregando` — e esse estado só muda no commit seguinte. Um clique que chega entre o turno partir e o
   React pintar roda o `onClick` do render velho: a caixa ainda tem a frase, nada está «preparando», e o turno parte
   de novo. A volta da IA leitora (que chama o envio fora de um clique) abre essa janela à vista de quem espera e
   clica outra vez; num celular fraco ela vai de dezenas a centenas de milissegundos.

   O conserto é uma MARCA SÍNCRONA (um ref no App): sobe no instante em que um turno parte, por qualquer porta, e
   desce quando o render que já conhece o turno está pintado. Toda porta de envio que vem da mão do jogador lê a
   marca antes de tudo: de pé, o clique é do render velho e não faz nada (o turno que ele pediria já partiu).

   Este módulo só decide; o App liga. As três perguntas:
     aMarcaQueSobe({ id, frase, agora })        → a marca nova (o id é o número que o render vai pintar)
     aFraseParte(marca, { agora })              → { parte, motivo } — a porta deixa passar?
     aMarcaDesce(marca, { pintada, agora })     → true quando o render pintado já traz o turno desta marca

   A MARCA NUNCA PRENDE A CAIXA. Ela desce no primeiro commit que traz o turno (o App sobe a marca junto com um
   `setState` do id, no mesmo lote das mudanças do turno — o commit que pinta o id é o que pinta o turno), e o TETO
   da tabela é a rede de baixo: uma marca mais velha que ele não segura porta nenhuma, aconteça o que acontecer com o
   render (nunca atrasado: o turno que ainda não pintou é o mesmo que a marca segura). Não importa como o turno acaba (falha de rede, cartão recusado, pergunta do ouvido, turno só do sistema,
   luta, sala): a marca não espera o turno acabar, só o render pintar — o que vem depois é das guardas de sempre.

   O que a marca NÃO faz: não muda o que a frase faz (é a mesma porta, o mesmo turno), nem lê a frase para decidir —
   nenhuma regra por palavra. A frase escrita igual de propósito no turno seguinte parte, porque o turno seguinte já
   vem de um render que pintou a marca anterior. */

export const A_FRASE_PARTE_UMA_VEZ = {
  /* a rede de baixo: uma marca mais velha que isto (ms) já não segura nenhuma porta, ainda que o render que a
     desceria não tenha chegado. NÃO é o caminho normal da descida (é o commit que pinta o id, sempre forçado pelo
     setState da subida), e por isso tem de ser maior que a janela mais longa medida: na bancada da rajada
     (testes/bancada-da-troca/rajada.mjs, 18/12, máquina de 6 GB, servidor de desenvolvimento) o clique do render
     velho chegou 12,8 s e 15,6 s depois de o turno partir, ainda sem o commit — um teto de 2,5 s deixava a frase
     partir duas vezes em 40 de 40 corridas. Enquanto a marca está de pé, a caixa que a tela mostra é a de antes do
     turno: nada do que o jogador vê fica preso por ela */
  tetoMs: 30000,
  /* os motivos (só para o console de quem depura; nada disto vai à tela — o sistema não fala de si mesmo) */
  motivos: { semMarca: "sem marca", venceu: "a marca venceu o teto", partiu: "o turno acabou de partir" },
};

const numero = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);

/* a marca nova: o id que o App vai pintar, a frase (só para o console) e quando subiu */
export function aMarcaQueSobe({ id, frase, agora } = {}) {
  const n = numero(id);
  const t = numero(agora);
  if (n == null || t == null) return null;
  return { id: n, frase: String(frase == null ? "" : frase).trim(), em: t };
}

const venceu = (marca, agora) => {
  const t = numero(agora);
  const em = numero(marca && marca.em);
  /* sem relógio legível não há como provar que a marca é nova: não segura (nunca prender a caixa) */
  if (t == null || em == null) return true;
  return t - em >= A_FRASE_PARTE_UMA_VEZ.tetoMs || t < em;
};

/* a porta deixa passar? De pé e dentro do teto: não — o clique é do render velho */
export function aFraseParte(marca, { agora } = {}) {
  const M = A_FRASE_PARTE_UMA_VEZ.motivos;
  if (!marca || typeof marca !== "object" || numero(marca.id) == null) return { parte: true, motivo: M.semMarca };
  if (venceu(marca, agora)) return { parte: true, motivo: M.venceu };
  return { parte: false, motivo: M.partiu };
}

/* a marca desce? Quando o render pintado já traz o id dela (ou um mais novo), ou quando venceu o teto */
export function aMarcaDesce(marca, { pintada, agora } = {}) {
  if (!marca || typeof marca !== "object" || numero(marca.id) == null) return true;
  const p = numero(pintada);
  if (p != null && p >= marca.id) return true;
  return venceu(marca, agora);
}
