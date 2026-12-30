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
     aFraseDecidida(ficha, frase) → boolean   (07/12, Pacote AF, a 28.ª)
       A pergunta única do começo do turno: a frase que o sistema escreveu
       e já decidiu entra por uma porta só, e nenhuma porta de frase livre a
       lê. `familias` diz de quem é cada frase que parte como turno.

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
    /* 07/12 (Pacote AF): o fim da decifração do item (acaoDeItem): o livro das promessas já pagou a colheita antes
       de a frase partir — «Termino de decifrar: X. <o que deu>.» é fato, e nenhuma porta a relê */
    decifrar: Object.freeze({ fechaLeitura: true, semTroca: true }),
  }),
  /* 07/12 (Pacote AF do lote da 21.ª, a 28.ª AF1): TODA FRASE QUE PARTE COMO TURNO SEM O JOGADOR A TER ESCRITO, e de
     quem ela é. Na 28.ª, a carta final de uma quest («Levar … até a praça») fechou e pagou a quest e partiu para o
     turno; a porta de levar alguém (nova no sétimo passo) leu-a como pedido e perguntou «Para onde?» — o turno acabou
     em pergunta e a narração do fecho só saiu um turno depois. A classe não é a porta de levar: é toda porta de frase
     livre diante de toda frase que o sistema escreveu e JÁ DECIDIU. Cada lugar do App que parte um turno
     (partirOTurno, agir, agirInterno) está aqui, com a chave `função:argumento`, e é de uma de três famílias:
       decidida — o sistema já fez o que ela diz (a ficha leva o `tipo`, de leitura fechada): entra pela porta única
                  da frase decidida (aFraseDecidida), e nenhuma porta de frase livre a lê;
       atalho   — o sistema escreve a frase PELO jogador (o chip, o botão do golpe, o pedido do Mestre): é a leitura
                  livre que a faz andar, e lê-la é o desenho;
       jogador  — a frase é do jogador (o campo, o cartão da frase dele, o reenvio).
     A catraca testes/check-a-frase-decidida.mjs lê o App e falha quando um lugar novo parte um turno sem estar aqui,
     ou quando uma família decidida parte sem a ficha do seu tipo. */
  familias: Object.freeze([
    Object.freeze({ chave: "confirmarAEscolha:frase", familia: "decidida", tipo: "encruzilhada", o: "a carta da escolha da quest (o motor já aplicou a escolha, a paga e o custo)" }),
    Object.freeze({ chave: "pechincharPelaFrase:p.frase", familia: "decidida", tipo: "pechincha", o: "a pechincha confirmada no cartão (o dado já rolou pela jogada do botão)" }),
    Object.freeze({ chave: "acaoDeItem:fD", familia: "decidida", tipo: "decifrar", o: "o fim da decifração de um item (a colheita já foi paga)" }),
    Object.freeze({ chave: "acaoDeItem:\"[\" + rotulo + \"] \" + nome + \".\"", familia: "atalho", o: "o gesto com um item da bolsa (usar, comer…): a intenção narrada" }),
    Object.freeze({ chave: "ofertasDaSoleira>aoClicar:p.frase", familia: "atalho", o: "as portas da abertura (S5): a proposta e o dado da frase fazem-na andar" }),
    Object.freeze({ chave: "ofertasDaSoleira>aoClicar:rumo.frase", familia: "atalho", o: "o rumo da busca, «Ir até…» (S7c): a ida" }),
    Object.freeze({ chave: "partirPeloMapaVivo:fP", familia: "atalho", o: "o lugar tocado na planta («Vou a …»): a ida" }),
    Object.freeze({ chave: "declararGolpe:fraseDoGolpe(nomeA)", familia: "atalho", o: "o botão do golpe na luta: a porta do golpe lê a frase" }),
    Object.freeze({ chave: "declararGolpe:fraseDoGolpe(escolhido)", familia: "atalho", o: "o mesmo botão na sala a dois: a frase espera a da dupla, e a porta do golpe a lê" }),
    Object.freeze({ chave: "telaDaBatalha>aoAgir:txt", familia: "atalho", o: "os botões da tela da batalha" }),
    Object.freeze({ chave: "escolherNaArmadilha:op.frase || ARMADILHA_DA_SALA.opcoes.desarmar.frase", familia: "atalho", o: "desarmar a armadilha da sala: é teste, e o despachante o lê" }),
    Object.freeze({ chave: "lancarOChamado:ch.frase", familia: "atalho", o: "o pedido do Mestre: o chamado do dado nasce da leitura da frase" }),
    Object.freeze({ chave: "lancarODado:entrada", familia: "jogador", o: "o campo de texto" }),
    Object.freeze({ chave: "confirmarOCartaoDaPorta:p.frase", familia: "jogador", o: "o cartão da porta única: a frase do jogador relida com o preço que ele viu" }),
    Object.freeze({ chave: "proporAFrase:rU.frase", familia: "jogador", o: "a frase do jogador como a porta única a leu" }),
    Object.freeze({ chave: "confirmarAProposta:f", familia: "jogador", o: "o cartão da frase do jogador (a habilidade que ela nomeou)" }),
    Object.freeze({ chave: "confirmarAProposta:p.frase", familia: "jogador", o: "o cartão da frase do jogador" }),
    Object.freeze({ chave: "retentar:f.frase", familia: "jogador", o: "o reenvio da frase do jogador depois de uma queda" }),
    Object.freeze({ chave: "dispararTurnoDaSala:texto", familia: "jogador", o: "a frase do jogador numa sala" }),
    Object.freeze({ chave: "partirOTurno:texto", familia: "passagem", o: "partirOTurno → agir" }),
    Object.freeze({ chave: "agir:texto", familia: "passagem", o: "agir → agirInterno" }),
  ]),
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

/* 07/12 (Pacote AF): A FRASE DECIDIDA. A ficha está na vez (a frase que chega é a que o sistema assinou) e o tipo
   dela fecha a leitura: o que a frase diz já foi feito. É a pergunta única do começo do turno (App.jsx, agirInterno):
   verdadeira, a frase segue pela porta da frase decidida (o eco, o relógio, a narração com o fato da ficha) e
   nenhuma porta de frase livre a lê; falsa, o turno é o de sempre. Nunca lança. */
export function aFraseDecidida(ficha, frase) {
  try { return aFichaNaVez(ficha, frase) && oQueAFichaFecha(ficha).leitura; } catch { return false; }
}

/* 08/12 (Pacote AJ do lote da 21.ª, AJ4): O REENVIO LEVA A FICHA. O turno que caiu antes de o motor rolar devolve a
   frase à caixa (e ao «Tentar de novo»), e ela voltava como frase livre: a ficha do sistema já tinha sido consumida no
   começo do turno, e a carta da escolha que o motor já aplicou era relida pelas portas de frase livre (o defeito da
   28.ª, pela porta dos fundos). Reenviar repete o turno com a mesma decisão do sistema: quem guarda a queda rearma a
   ficha do turno que caiu, e ela vale só para a MESMA frase (aFichaNaVez) — outra frase escrita no lugar segue livre.
   aFichaDoReenvio(ficha, frase) → a ficha | null */
export function aFichaDoReenvio(ficha, frase) {
  try { return txt(frase) && aFichaNaVez(ficha, frase) ? ficha : null; } catch { return null; }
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
