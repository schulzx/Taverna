/* ============================================================
   A FRASE DO SISTEMA — toda frase que o sistema escreve para o jogador
   chega à resolução como a intenção que o sistema ofereceu (01/12/2026,
   a 20.ª sessão jogada) — src/a-frase-do-sistema.js

   Na 20.ª sessão, ao escolher «Devolver o livro a Bjorn Punho-de-Pedra,
   inteiro, como estava» na encruzilhada final, a quest fechou certo — e no
   MESMO turno a frase da carta foi relida como troca: saiu «🤝 Bjorn
   Punho-de-Pedra não está aqui.» e o Narrador recebeu «não houve com quem
   trocar». O lote Q (a-jogada-oferecida.js) já tinha fechado isto para as
   ofertas do quadro; a classe é maior: a frase que o SISTEMA escreve — a
   carta da encruzilhada, a porta da abertura, o rumo da busca, o lugar da
   planta — partia para o turno como texto livre, e as portas que leem a
   frase do jogador a reliam.

   O MECANISMO — a FICHA da frase do sistema, que viaja do toque ao turno
   (a mesma forma da ficha da jogada do lote Q):
     aFichaDoSistema(tipo, frase, dados) → ficha | null
       Quem envia a frase pronta a assina com o tipo (A_FRASE_DO_SISTEMA.
       tipos) e o que o sistema já decidiu dela (a pauta da escolha).
     aFichaNaVez(ficha, frase) → boolean
       A frase que chega ao turno é a da ficha (ninguém a reescreveu).
     oQueAFichaFecha(ficha) → { leitura, troca }
       `leitura`: a frase chega com a leitura FECHADA — nenhuma porta a relê
       (o ouvido, as portas de troca, o momento que pediria dado): é o caso
       da escolha que o motor já aplicou. `troca`: a frase não vira troca —
       o sistema não ofereceu troca nenhuma; o ouvido ainda lê a família
       (é por ela que a conversa e a presença andam), e nunca a transforma
       em entrega, pagamento ou pedido.
     aPautaDaEscolha(opcao) → { fato: [linha] } | null
       O que a escolha da encruzilhada fez, como FATO do turno, pelo canal
       de um turno (nunca bloco estático): o que se ganha e o que custa,
       como a carta escolhida os dizia.

   As ofertas do quadro (a jogada oferecida, lote Q) e o cartão da porta
   única (o preço confirmado) já chegavam com a intenção; esta ficha cobre
   o resto e não as repete.

   Puro, determinístico, nunca lança.
   ============================================================ */

export const A_FRASE_DO_SISTEMA = Object.freeze({
  tipos: Object.freeze({
    /* a carta da encruzilhada: o motor já aplicou a escolha (escolherNaQuestDoEstado) */
    encruzilhada: Object.freeze({ fechaLeitura: true, semTroca: true }),
    /* as portas da abertura (S5): andam pelo caminho do campo (a proposta, o dado), sem virar troca */
    abertura: Object.freeze({ fechaLeitura: false, semTroca: true }),
    /* o rumo da busca (S7c) e o lugar tocado na planta: a ida, nunca troca */
    rumo: Object.freeze({ fechaLeitura: false, semTroca: true }),
    planta: Object.freeze({ fechaLeitura: false, semTroca: true }),
    /* 03/12 (Pacote I): a pechincha confirmada no cartão da frase — o dado já rolou pela jogada do botão
       (pechincharCom); a frase vai ao Narrador com o preço que o dado deixou, e nenhuma porta a relê (nem o
       momento pede outro dado para a mesma proposta) */
    pechincha: Object.freeze({ fechaLeitura: true, semTroca: true }),
  }),
  /* o fato da escolha, pela pauta do turno: {texto}, {ganha}, {custa} */
  fato: Object.freeze({
    escolha: "escolhi «{texto}» — já está decidido e feito pelo sistema",
    ganha: "o que isso dá: {ganha}",
    custa: "o que isso custa: {custa}",
  }),
  naoPode: "decidir de novo a escolha que eu fiz, ou trocar o que ela dá e o que ela custa",
  porque: "a 20.ª sessão: a carta da encruzilhada fechou a quest e foi relida como troca no mesmo turno",
});

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const txt = (x) => (typeof x === "string" ? x.trim() : "");
const comoSeCompara = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const encher = (tpl, v) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? m : String(v[k])));
const semPonto = (s) => txt(s).replace(/[.!;\s]+$/, "");

export function aFichaDoSistema(tipo, frase, dados) {
  try {
    const t = txt(tipo);
    const f = txt(frase);
    if (!f || !Object.prototype.hasOwnProperty.call(A_FRASE_DO_SISTEMA.tipos, t)) return null;
    const d = obj(dados) || {};
    return Object.freeze({ ...d, tipo: t, frase: f });
  } catch { return null; }
}

export function aFichaNaVez(ficha, frase) {
  const F = obj(ficha);
  return !!F && !!txt(F.frase) && comoSeCompara(F.frase) === comoSeCompara(frase);
}

export function oQueAFichaFecha(ficha) {
  const F = obj(ficha);
  const T = F ? A_FRASE_DO_SISTEMA.tipos[F.tipo] : null;
  return { leitura: !!(T && T.fechaLeitura), troca: !!(T && T.semTroca) };
}

export function aPautaDaEscolha(opcao) {
  try {
    const o = obj(opcao);
    const texto = o ? semPonto(o.texto) : "";
    if (!texto) return null;
    const F = A_FRASE_DO_SISTEMA.fato;
    const fato = [encher(F.escolha, { texto })];
    if (semPonto(o.ganha)) fato.push(encher(F.ganha, { ganha: semPonto(o.ganha) }));
    if (semPonto(o.custa)) fato.push(encher(F.custa, { custa: semPonto(o.custa) }));
    return { fato: [fato.join("; ")], naoPode: [A_FRASE_DO_SISTEMA.naoPode] };
  } catch { return null; }
}
