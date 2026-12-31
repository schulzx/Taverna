/* ============================================================
   MOTOR DE COMBATE — Taverna
   O APP resolve a matemática (dados, acerto, dano, condições);
   a IA só narra o resultado. Isso corta tokens e garante um
   combate justo, consistente e idêntico ao das regras.
   Estilo D&D 5e / Baldur's Gate 3: todos rolam d20, com
   vantagem/desvantagem, críticos e condições de estado.
   ============================================================ */
import { sorteDaCasa, comSorte } from "./semente.js";
import { alcanca, bonusDefesaEm, bonusDaAltura, distanciaM, METROS_POR_QUADRADO, pegosPelaArea } from "./grid.js";
import { defesaDeGuarda, estaIntocavel, esquivaDeGuarda, DEFESA_NUA } from "./habilidades.js";

import { xpDeCombate } from "./juiz.js";
import { perfilDeCriatura, perfilDe, multiplicadorDano, iconeDano, resistenciasEquipadas, elementoDaArma } from "./danos.js";
import { mecanicaDe } from "./condicoes.js";
import { golpeDaVez, golpeDeLonge } from "./aflicoes.js";
import { decidirAcaoCompanheiro, valorDaCura, danoDaHabilidadeComp } from "./companheiros.js";
import { tipoDeDanoDaHabilidade, bonusDeDano, bonusDeArma } from "./combos.js";
import { proficienciaDe, fichaDoItem, danoDaArma, modDoGolpe } from "./itens.js";
import { estaSintonizado } from "./sintonia.js";
import { estaInvisivel } from "./gatilhos.js";
import { estaVirado } from "./controle.js";
import { escolherAlvo } from "./adversario.js";
/* A MIRA (depois de v9.316): em quem dispara quem não recebeu do bando um
   alvo com nome. degraus.js não importa este arquivo — a seta é de mão
   única. */
import { alvoDaMira, MIRA_SEM_ALVO_DO_BANDO, degrauDaCriatura } from "./degraus.js";
/* MM6: quem está escondido de quem. Seta de um lado só — escondido.js lê
   grid.js, condicoes.js e peneira.js, e nenhum deles conhece este arquivo. */
import { oculto } from "./escondido.js";
/* MM7: quem luta de longe (a mesma tabela da fuga e do passo), e o teto da
   arma dele. Folha: atirador.js não importa nada. */
import { mantemDistancia, POSTURA_DO_ATIRADOR } from "./atirador.js";

/* O ALCANCE DE QUEM GOLPEIA. Quem luta de longe alcança o teto da arma de
   longe (36 m) e paga, como o herói paga, a penalidade por faixa de 9 m
   que `alcanca` já cobra; quem luta de perto alcança o que o corpo dele
   alcança. Era a conta que já se fazia para a invocação com `distancia` —
   só passou a valer para quem o nome chama de atirador. */
const alcanceDoGolpe = (inim) => (mantemDistancia(inim)
  ? { distancia: true, alcanceM: POSTURA_DO_ATIRADOR.alcanceM }
  : { distancia: false, alcanceM: null });

/* COLADO, NA REGRA DO 5e: alguém do outro lado a um quadrado, de pé e sem
   ter perdido a ação. Disparar assim é com desvantagem — é o que faz o
   arqueiro recuar (grid.js), e o que ele paga quando não tem para onde. */
function coladoEmQuem(inim, hostis, grade) {
  if (!grade || !inim || inim.x == null) return false;
  return hostis.some((h) => h && h.onde && h.onde.x != null
    && (h.ent.vida || 0) > 0 && !mecanicaDe(h.ent.condicoes || []).perdeAcao
    && distanciaM(inim, h.onde) <= METROS_POR_QUADRADO);
}

/* A SORTE PODE ENTRAR DE FORA. `rolar` é uma fonte opcional de números em
   [0, 1) — um `rng(hashSemente(...))` de semente.js, por exemplo. Sem ela,
   é a sorte da casa (`sorteDaCasa`, semente.js — até a Fase T0 era o
   `Math.random`), e toda chamada antiga rola exatamente como
   rolava. Nasceu para a fuga: o que ela CUSTA é rolado com semente, porque
   a mesma semente tem de dar o mesmo desfecho em qualquer máquina (lei da
   casa), e porque só assim a suíte consegue provar um golpe que acerta e
   outro que erra. Aceita-se só função: `[..].map(d)` passaria o índice. */
const sorteDe = (rolar) => (typeof rolar === "function" ? rolar : sorteDaCasa);
export function d(n, rolar) { return 1 + Math.floor(sorteDe(rolar)() * n); }

/* rola d20 com vantagem/desvantagem; devolve {valor, dados} */
export function d20(vantagem = false, desvantagem = false, rolar) {
  if (vantagem && !desvantagem) { const a = d(20, rolar), b = d(20, rolar); return { valor: Math.max(a, b), dados: [a, b], modo: "vantagem" }; }
  if (desvantagem && !vantagem) { const a = d(20, rolar), b = d(20, rolar); return { valor: Math.min(a, b), dados: [a, b], modo: "desvantagem" }; }
  const a = d(20, rolar); return { valor: a, dados: [a], modo: null };
}

/* competência -> bônus de ataque (usado por NPCs, do "fraco" ao "lendário") */
export const BONUS_AMEACA = Object.freeze({ fraco: 1, comum: 3, competente: 4, elite: 5, lendario: 6 });

/* O DEGRAU QUE A TABELA TEM (29/10, a 13.ª sessão). As três leituras por
   ameaça — o bónus aqui, a defesa em `defesaDe` e o dano em `danoDe` — eram `TABELA[a] || padrão`,
   e o `||` mente de dois lados: um degrau que valesse 0 viraria o padrão
   (nenhum vale hoje — o menor é o fraco, 1 de bónus e 2 de dano —, mas a
   tabela é para ser rebalanceada, e um 0 ali seria apagado sem aviso), e uma
   ameaça com nome de coisa herdada do objeto atravessava: `bonusDeAmeaca
   ("toString")` devolvia uma FUNÇÃO, e a defesa e o dano davam NaN. Agora só conta o
   que a tabela tem de seu e é número; o resto é o comum, por nome — o 3
   solto que estava aqui era o comum escrito à mão.
   A tabela entra por argumento só para a suíte provar o degrau zero
   (`teste-dano-da-ameaca.mjs`, §3); o jogo nunca a passa. */
const doDegrau = (tabela, ameaca) => (Object.hasOwn(tabela, ameaca) && Number.isFinite(tabela[ameaca]) ? tabela[ameaca] : tabela.comum);
export function bonusDeAmeaca(ameaca, tabela = BONUS_AMEACA) { return doDegrau(tabela, ameaca); }

/* Defesa de um combatente. Base 10 + destreza + bônus de escudo/armadura.
   Para inimigos, usamos a "defesa" declarada ou derivamos da ameaça. */
export function defesaDe(ent, ehInimigo = false) {
  if (ehInimigo) return ent.defesa || (10 + Math.floor(doDegrau(BONUS_AMEACA, ent.ameaca) / 2) + (ent.agil ? 3 : 0));
  const dex = (ent.atributos?.destreza || 0);
  /* v9.44: SINTONIA TAMBÉM AQUI. `bonusEquip` (regras-jogo) já respeitava a
     sintonia desde a v9.23 — item dormente não empresta atributo. Esta soma
     não respeitava, e por isso uma armadura dormente continuava defendendo:
     a mesma regra valia num lugar e não valia no outro. */
  const bonusEquip = ent.equipados
    ? Object.values(ent.equipados).reduce((s, it) => s + (estaSintonizado(ent, it) ? ((it?.atributos?.defesa) || 0) : 0), 0)
    : 0;
  /* DEFESA SEM ARMADURA (v9.44). O texto da penalidade de itens.js dizia,
     desde a v9.11, "o monge perde a Defesa sem Armadura enquanto estiver
     vestindo isto" — e a Defesa sem Armadura não existia em lugar nenhum do
     código. Perder o que nunca se teve não é penalidade, é ficção. Aqui ela
     passa a existir: quem tem classe de corpo livre e está sem armadura soma
     a Percepção, e vestir qualquer peça desliga isso de verdade. */
  const semArm = (() => {
    if (!proficienciaDe(ent.classe || "").semArmadura) return 0;
    const arm = ent.equipados && ent.equipados.armadura;
    const cat = arm ? fichaDoItem(arm).cat : null;
    if (arm && cat !== "panos") return 0;
    return Math.max(0, ent.atributos?.percepcao || 0);
  })();
  /* v9.32: `bonusDefesa` é o que as dádivas épicas depositam na ficha. Fica
     aqui, e não em bonusEquip, porque não vem de equipamento nenhum: é do
     corpo. Ausente em toda ficha que não tem dádiva — soma zero. */
  /* v9.53: a GUARDA temporária entra aqui. Cinco habilidades prometiam
     "aumenta a defesa por N turnos" e nenhuma somava um ponto — e o campo
     `bonusDefesa` logo acima não servia, porque dádiva não vence e guarda
     vence. Duas coisas parecidas com prazos diferentes são duas coisas. */
  return 10 + dex + bonusEquip + semArm + (Number(ent.bonusDefesa) || 0) + defesaDeGuarda(ent);
}

/* Condições afetam as rolagens. A mecânica NÃO mora mais aqui: vem do
   catálogo único (condicoes.js), o mesmo que o Mestre, o HUD e o descanso
   leem. Antes, cada lugar adivinhava por substring e discordava do resto. */
/* FASE T0 (27/10/2026) · A MOEDA PASSOU A VALER. O que está abaixo é a
   história de F2, e fica porque o preço que ela mediu é o preço que se
   pagou: a pessoa aprovou o plano do motor ("o +2 de defesa sem efeito
   desde 16/09 — a ficha aplica o bônus na mesa"), e as duas linhas que F2
   escreveu e não ligou estão ligadas — `defesa` sai daqui e soma em `ca`.
   O jogador lê "+2 de defesa" e recebe 2.

   v9.278 (F2) · E `defesa` CONTINUAVA A NÃO ATRAVESSAR, DE PROPÓSITO E COM O
   PREÇO MEDIDO. `mecanicaDe` soma `m.defesa` desde a v9.0; esta linha é onde
   ele para, e `resolverAtaque` — o único sítio desta casa que decide se um
   golpe acerta — nunca teve como o ver. A única condição do catálogo que
   declara o campo é `protegido` (`condicoes.js`), e a descrição que o jogador
   lê dela é, palavra por palavra, "+2 de defesa": promessa escrita nos dois
   lados com o meio a faltar, a forma exacta do que H4 apanhou em
   `danoRecebidoExtra`. F2 mediu o conserto (duas linhas: o campo aqui e a
   soma em `ca`) e NÃO o ligou, porque o preço é balanceamento e balanceamento
   é da pessoa: no molde histórico da régua de Uma Vida a vitória vai de 52,1%
   para 54,7%, o PV do grupo de 25,88 para 27,57 e as quedas de 1,790 para
   1,720 — e três asserções de `teste-regua.mjs` caem, entre elas a que
   garante que o retrato de B1/B1b/B2/T1 continua alcançável. A arena não sente
   nada (idêntica ao byte: ela nunca põe condição em duelista nenhum).
   A medição está trancada em `testes/teste-protege.mjs` §5, e a asserção
   ACENDE no dia em que alguém ligar o campo sem a decisão. */
export function modificadoresDeCondicao(condicoes = []) {
  const m = mecanicaDe(condicoes);
  return { vantagem: m.vantagem, desvantagem: m.desvantagem, danoExtra: m.danoExtra, danoReduzido: m.danoReduzido, danoRecebidoExtra: m.danoRecebidoExtra, perdeAcao: m.perdeAcao, defesa: Number(m.defesa) || 0 };
}

/* ---------------- OS LADOS DO DADO ----------------
   O que decide, ANTES do d20, como ele rola: se o atacante nem age, se o
   golpe nem encontra corpo, e se o dado entorta para um lado ou outro.
   Saiu de dentro de `resolverAtaque`, palavra por palavra, para que a
   CHANCE mostrada antes do clique (fuga.js) leia a mesma porta que o
   ataque rolado lê — duas cópias desta conta seriam duas respostas para
   "ele tem desvantagem?", e a primeira a divergir mentiria na tela.
   Listas nulas contam como vazias (`= []` não cobre `null`). */
/* MM6: AS FONTES, ANTES DE SE ANULAREM. O dado só precisa do líquido
   (vantagem e desvantagem juntas rolam um d20 só), mas o Ataque Furtivo
   precisa de saber se HAVIA desvantagem — no 5e, quem tem as duas não tem
   vantagem nem pode usar o aliado ao lado. Mesma conta, palavra por
   palavra; `ladosDoDado` anula por cima e devolve o que sempre devolveu. */
function fontesDoDado({ alvo, vantagem, desvantagem, condAtacante, condAlvo, tipoDano = "fisico" } = {}) {
  const modAtk = modificadoresDeCondicao(Array.isArray(condAtacante) ? condAtacante : []);
  if (modAtk.perdeAcao) return { impedido: true, intocavel: false, vantagem: false, desvantagem: false };
  if (estaIntocavel(alvo)) return { impedido: false, intocavel: true, vantagem: false, desvantagem: false };
  let vant = !!(vantagem || modAtk.vantagem);
  let desv = !!(desvantagem || modAtk.desvantagem);
  /* as de prazo longo não zeram o golpe: entortam o dado contra quem ataca */
  if (esquivaDeGuarda(alvo, { magico: tipoDano && tipoDano !== "fisico" })) desv = true;
  /* cego no alvo dá vantagem a quem ataca */
  if ((Array.isArray(condAlvo) ? condAlvo : []).some((c) => ((c && c.nome) || "").toLowerCase().includes("cego"))) vant = true;
  return { impedido: false, intocavel: false, vantagem: vant, desvantagem: desv };
}
export function ladosDoDado(args = {}) {
  const f = fontesDoDado(args || {});
  if (f.impedido || f.intocavel) return f;
  /* se vantagem e desvantagem coexistem, cancelam (regra 5e) */
  if (f.vantagem && f.desvantagem) return { impedido: false, intocavel: false, vantagem: false, desvantagem: false };
  return f;
}

/* Resolve UM ataque. Devolve um objeto de resultado detalhado (sem narrar). */
/* `criticoEm` é a régua do crítico: 20 no d20 comum, 19 para quem tem a
   Dádiva da Sorte Impossível. Vem com padrão 20 para que toda chamada antiga
   — e são muitas — continue rolando exatamente como rolava. */
export function resolverAtaque({ atacante, alvo, ehAtacanteInimigo, bonusAtaque, danoBase, vantagem, desvantagem, condAtacante = [], condAlvo = [], tipoDano = "fisico", perfilAlvo = null, resistAlvo = [], bonusDefesaAlvo = 0, criticoEm = 20, ignoraArmadura = false, rolar }) {
  const modAtk = modificadoresDeCondicao(condAtacante);
  const modAlvo = modificadoresDeCondicao(condAlvo);
  const lados = ladosDoDado({ alvo, vantagem, desvantagem, condAtacante, condAlvo, tipoDano });
  if (lados.impedido) return { tipo: "impedido", texto: `${atacante} está impossibilitado de agir` };

  /* ---------------- A GUARDA QUE NÃO DEIXA ACERTAR (v9.53) ----------------
     Quatro habilidades prometiam "por N turnos nada te atinge" e nenhuma
     tinha código — a promessa mais perigosa de todas para ficar solta,
     porque é a única que, cumprida errado, acaba com o combate.

     A intocável erra ANTES do dado: não é uma rolagem difícil, é o golpe que
     não encontra corpo. Dura um turno, e é por isso que pode ser absoluta. */
  if (lados.intocavel) {
    return { tipo: "erra", resultado: "errou", d20: 0, bonus: 0, total: 0, ca: 0, dano: 0, critico: false, desastre: false, intocavel: true };
  }
  /* vantagem/desvantagem do atacante, a esquiva de guarda e o alvo cego:
     tudo em `ladosDoDado`, logo acima */
  const rolagem = d20(lados.vantagem, lados.desvantagem, rolar);
  const bonus = bonusAtaque || 0;
  const total = rolagem.valor + bonus;
  /* v9.20: a cobertura do terreno soma na defesa do alvo. Fica AQUI e não
     em defesaDe() porque cobertura é do lugar, não da pessoa: a mesma ficha
     é mais difícil de acertar atrás do muro e mais fácil no campo aberto. */
  /* v9.54: O GOLPE QUE IGNORA A ARMADURA. Quatro habilidades dizem isso com
     todas as letras e nenhuma tirava um ponto da conta. Aqui a defesa cai ao
     corpo nu — os mesmos 10 de onde `defesaDe` parte antes de somar destreza,
     equipamento e guarda. A COBERTURA continua somando de propósito: furar a
     couraça de alguém não faz o muro na frente dele desaparecer, e quem
     ignora cobertura tem a própria porta, logo acima, em `bonusDefesaAlvo`. */
  /* FASE T0 (27/10) · E AGORA SOMA, no lugar que F2 apontou: fora do
     ternário, ao lado de `bonusDefesaAlvo` — o abrigo continua de pé quando
     o golpe fura a armadura. O resto deste comentário é a história.

     v9.278 (F2) · E A CONDIÇÃO NÃO SOMAVA AQUI — ERA A OUTRA METADE DO QUE FICOU
     ESCRITO EM `modificadoresDeCondicao`. O lugar dela seria este, FORA do
     ternário e ao lado de `bonusDefesaAlvo`, pelo argumento da cobertura logo
     acima: `protegido` é um abrigo que alguém pôs À VOLTA do corpo, não a
     couraça que o corpo veste, e furar a armadura de alguém não faz
     desaparecer a barreira que o Clérigo ergueu em cima dela. Está medido e
     está por decidir; o preço inteiro está no comentário de
     `modificadoresDeCondicao` e trancado em `teste-protege.mjs` §5. */
  const ca = (ignoraArmadura ? DEFESA_NUA : defesaDe(alvo, !ehAtacanteInimigo)) + (bonusDefesaAlvo || 0) + modAlvo.defesa; // se o atacante é inimigo, o alvo é o jogador/aliado
  const critico = rolagem.valor >= Math.max(2, Math.min(20, criticoEm || 20));
  const desastre = rolagem.valor === 1;

  /* ---------------- OS DOIS LADOS DA CONTA (v9.276 · H4) ----------------
     Até aqui esta conta tinha DUAS LÍNGUAS e só percebia uma. O catálogo
     de condições declara, desde a v9.0, que `danoExtra`/`danoReduzido`
     falam do dano que quem carrega a condição CAUSA — e as descrições
     dizem-no por extenso ("+2 no dano causado", "−2 no dano causado").
     A linha lia `modAtk.danoExtra` do lado certo e `modAlvo.danoReduzido`
     do lado errado, descontando do dano RECEBIDO um número que fala do
     dano causado. `modAtk.danoReduzido` e `modAlvo.danoExtra` não eram
     lidos em lugar nenhum.

     O preço estava vivo em mesa e tinha nome: a **Maldição do Patrono**
     aplica `enfraquecido` (`condicoes.js`, `danoReduzido: 2`) e, por
     esta linha, deixava o inimigo amaldiçoado **2 mais duro por golpe**
     — o avesso exato da promessa dela. E a promessa do próprio
     `enfraquecido` ("−2 no dano causado") nunca saía, porque ninguém
     descontava do lado de quem bate.

     AGORA CADA CAMPO É LIDO DO SEU LADO:
       do ATACANTE  `+ danoExtra` e `− danoReduzido` — o que ele causa;
       do ALVO      `+ danoRecebidoExtra`            — o que ele apanha.

     E O QUE DOBRA NO CRÍTICO É SÓ O GOLPE. A convenção não é nova, é a
     que este arquivo já praticava e que fica escrita em vez de
     implícita: o que é do ATACANTE entra em `danoBase` e dobra com ele
     (é a mesma regra que `App.jsx` e `turnoDosCompanheiros` seguem ao
     pôr o bônus do buff dentro de `danoBase` antes do dado); o que é do
     ALVO é plano e entra depois da multiplicação — `modAlvo.danoReduzido`
     já ficava fora do parêntese antes desta versão. Uma marca que
     dobrasse no crítico valeria 4 num golpe e 2 no seguinte pela sorte
     do dado, e não pela decisão de quem marcou.

     O PISO É ZERO e continua onde estava: `Math.max(0, …)` logo abaixo.
     Nenhuma condição sabe fazer um golpe curar ninguém. */
  let resultado, dano = 0;
  if (desastre) { resultado = "desastre"; dano = 0; }
  else if (critico) { resultado = "critico"; dano = (danoBase + modAtk.danoExtra - modAtk.danoReduzido) * 2 + modAlvo.danoRecebidoExtra; }
  else if (total >= ca) { resultado = "acerta"; dano = danoBase + modAtk.danoExtra - modAtk.danoReduzido + modAlvo.danoRecebidoExtra; }
  else { resultado = "erra"; dano = 0; }
  dano = Math.max(0, Math.round(dano));

  /* TIPOS DE DANO (v6.6): fraqueza ×1,5 / resistido ×0,5 / imune 0 — por tabela */
  let tagDano = "";
  /* CB7 (09/11): o multiplicador que de facto se aplicou viaja no resultado,
     para o evento do golpe (`eventoDoGolpe`, abaixo) dizer «fraqueza» sem
     ler a etiqueta de texto nem refazer a conta. A chave só nasce quando o
     multiplicador mordeu (≠ 1): quem já lia o resultado não vê campo novo
     no golpe comum. */
  let multAplicado = null;
  if (dano > 0 && (perfilAlvo || (resistAlvo && resistAlvo.length))) {
    let mult = 1;
    if (perfilAlvo) {
      const m = multiplicadorDano(tipoDano, perfilAlvo);
      mult = m.mult; tagDano = m.tag;
    }
    if (mult > 0 && resistAlvo.includes(tipoDano)) { mult = mult * 0.5; tagDano = `${iconeDano(tipoDano)} resistido ×0,5`; }
    if (mult === 0) { dano = 0; resultado = "imune"; }
    else if (mult !== 1) dano = Math.max(1, Math.round(dano * mult));
    if (mult !== 1) multAplicado = mult;
  }

  return {
    tipo: "ataque", atacante, alvo: alvo.nome || alvo, resultado,
    d20: rolagem.valor, dados: rolagem.dados, modo: rolagem.modo,
    bonus, total, ca, dano, critico, desastre, tipoDano, tagDano,
    ...(multAplicado != null ? { mult: multAplicado } : {}),
  };
}

/* ---------------- O GOLPE SENTIDO: O EVENTO (CB7, 09/11) ----------------
   A tela vai pausar a mesa no impacto, tremer a ficha, saltar o número
   (dourado no crítico, cinza no «errou») e soar o corte ou a queda
   (`GOLPE_SENTIDO`, `SOM_DA_MESA`). Para isso precisa de saber O QUE
   ACONTECEU, numa forma que não mude debaixo dela — e o resultado de
   `resolverAtaque` não é essa forma: tem campos de depuração, o «imune»
   mora no `resultado`, a fraqueza só existia numa etiqueta de texto, e a
   queda depende da vida que só quem aplica o dano conhece.

   O evento é essa forma, e só diz factos: nenhuma cor, nenhuma duração,
   nenhuma decisão de tela. `versao` sobe se um campo mudar de sentido.
     desfecho — um de `EVENTO_DO_GOLPE.desfechos` (o 1 natural é «erro», com
                `desastre: true`; o golpe que encontra a guarda intocável
                também é «erro»);
     peso     — o dano sobre a vida máxima, de 0 a 1: a escala do impacto
                (um arranhão e um golpe de metade da vida não pesam igual);
     fraqueza — `EVENTO_DO_GOLPE.fraqueza`: «fraqueza» (×1,5), «resiste»
                (×0,5 ou menos, acima de zero), «imune» — ou null;
     abate    — a vida depois chegou a zero.
   `ctx`: { vidaAntes, vidaMax, lado ("heroi" | "inimigo" | "aliado": de
   que lado está quem bate), golpeNome }. Sem `vidaAntes`, o abate é null
   (não se sabe), nunca false. */
export const EVENTO_DO_GOLPE = Object.freeze({
  versao: 1,
  desfechos: Object.freeze({ critico: "critico", acerta: "acerto", erra: "erro", desastre: "erro", imune: "imune", impedido: "impedido" }),
  fraqueza: Object.freeze({ fraqueza: "fraqueza", resiste: "resiste", imune: "imune" }),
});
export function eventoDoGolpe(r, ctx) {
  const x = r && typeof r === "object" ? r : null;
  if (!x) return null;
  const c = ctx && typeof ctx === "object" ? ctx : {};
  const E = EVENTO_DO_GOLPE;
  const desfecho = E.desfechos[x.tipo === "impedido" ? "impedido" : x.resultado] || E.desfechos.erra;
  const dano = Math.max(0, Number(x.dano) || 0);
  const vidaAntes = Number.isFinite(Number(c.vidaAntes)) && c.vidaAntes !== null ? Number(c.vidaAntes) : null;
  const vidaMax = Number.isFinite(Number(c.vidaMax)) && Number(c.vidaMax) > 0 ? Number(c.vidaMax) : null;
  const vidaDepois = vidaAntes == null ? null : Math.max(0, vidaAntes - dano);
  const mult = Number(x.mult);
  const fraqueza = desfecho === E.desfechos.imune || mult === 0 ? E.fraqueza.imune
    : Number.isFinite(mult) && mult > 1 ? E.fraqueza.fraqueza
      : Number.isFinite(mult) && mult > 0 && mult < 1 ? E.fraqueza.resiste : null;
  return {
    versao: E.versao, tipo: "golpe",
    quem: String(x.atacante || ""), alvo: String(x.alvo || ""),
    lado: typeof c.lado === "string" && c.lado ? c.lado : null,
    golpe: typeof c.golpeNome === "string" && c.golpeNome ? c.golpeNome : null,
    desfecho, dano,
    critico: x.critico === true, desastre: x.desastre === true,
    fraqueza, elemento: x.tipoDano || null,
    d20: Number.isFinite(Number(x.d20)) ? Number(x.d20) : null,
    total: Number.isFinite(Number(x.total)) ? Number(x.total) : null,
    defesa: Number.isFinite(Number(x.ca)) ? Number(x.ca) : null,
    vidaAntes, vidaDepois, vidaMax,
    peso: vidaMax ? Math.min(1, dano / vidaMax) : null,
    abate: vidaDepois == null ? null : vidaAntes > 0 && vidaDepois <= 0,
  };
}

/* Estima o dano-base de um atacante a partir de seus atributos/arma.
   Jogador: o DADO DA ARMA + o atributo que a arma pede. Inimigo: pela ameaça.

   v9.45: até aqui a conta era `4 + max(força, destreza) + d4`, igual para
   toda arma — o montante e a adaga batiam o mesmo, e o `4` fixo fazia o
   punho valer quase uma espada. Agora o dado sai do catálogo e o atributo
   sai da propriedade: corpo a corpo é Força, salvo se a arma for sutil.
   O `2` que sobrou do antigo `4` é o piso que mantém o dano total na mesma
   faixa de antes — sem ele, trocar a fórmula seria também nerfar todo
   mundo, e uma coisa de cada vez. */
/* ---------------- O DANO DA AMEAÇA (29/10, a 13.ª sessão de prova) ----------------
   Esta tabela vivia cravada dentro de `danoDe`, sem nome — a primeira lei
   da casa, e foi lá que o defeito se escondeu. Na 13.ª sessão três Ratos
   Gigantes («fraco», 4 PV cada) deixaram a Iara, guerreira de 20 PV, a 0 e
   sangrando, na primeira luta da vida dela.

   O DEFEITO: O «FRACO» NÃO ENCOLHIA O DANO NA ESCALA DELE. Toda a casa mede
   a ameaça na mesma régua — `PESO_AMEACA` (orcamento.js) e o PV de
   `pvEsperadoInimigo`, logo abaixo: o fraco vale METADE de um comum (0,35
   contra 0,7). O dano não seguia: o golpe médio do fraco era 3 + d4 − 1 =
   4,5 contra 6,5 do comum, 69% dele. Um fraco tinha metade da vida e da
   conta do orçamento e dois terços da mordida — e três deles, que o
   orçamento chama «médio» ao lado de um companheiro (razão 0,98), batiam
   mais do que dois Bandidos, que ele chama «médio» mais pesado (1,13).

   O CONSERTO É UM NÚMERO: fraco 3 → 2 (golpe médio 3,5, 54% do comum, no
   meio da escala). Os outros degraus ficam: competente, elite e lendário
   batem ABAIXO da proporção do peso deles (e os dois de cima compensam no
   multiataque), e mexer neles era rebalancear lutas que ninguém acusou.

   Medido (1000 lutas por semente, a Iara do save + o Dunstan, sem andar):
     3 ratos (médio 0,98)    cai 7,6% → 2,7%   dano sofrido 7,47 → 5,73
     4 ratos (difícil 1,31)  cai 30,2% → 15,9%
     2 bandidos (médio 1,13) 5,6% · 3 bandidos (mortal 2,03) 29,6% — iguais
   Antes, 4 ratos (difícil) derrubavam tanto quanto 3 bandidos (mortal), e
   3 ratos mais que 2 bandidos: o perigo não seguia a faixa que o jogo diz.
   Depois, segue. A catraca é `testes/teste-dano-da-ameaca.mjs`. */
export const DANO_DA_AMEACA = Object.freeze({ fraco: 2, comum: 5, competente: 7, elite: 10, lendario: 14 });
/* O COMUM DO COMEÇO BATE MAIS LEVE (CB13, 10/11/2026) — a outra metade de
   `PV_NO_COMECO` (mais abaixo). Dar ao comum do nível 1 mais vida sem mais
   nada é dar-lhe mais golpes: com o piso de 12 PV e o dano de sempre, a Iara
   (vestida pelo kit da classe) sozinha contra dois Bandidos caía em 41,7%
   das lutas (contra 18,6%), e com o Dunstan em 13,7% (contra 5,4%). A luta
   ficava mais longa E mais mortal, e a planta pediu só a primeira.
   O comum de nível baixo (o PRÓPRIO nível dele, `ateNivel`: o Bandido, o
   Goblin batedor) bate com `dano` em vez do degrau da tabela: 3 + d4 − 1,
   média 4,5. Com os dois juntos o perigo fica onde estava (a régua do nível
   1: sozinha contra dois, 16,2% antes e depois; com o Dunstan, 4,5% → 3,4%)
   e a luta dura mais (2,65 rodadas em vez de 1,86). Com 4 de dano o perigo
   subia (com o Dunstan 7,9%, sozinha 29,8%). O comum de nível 3 para cima,
   e todo o resto, batem como sempre. `danoBaseDaAmeaca` é a leitura única: o
   golpe (`danoDe`) e a previsão (`danoDoInimigo`, previsao.js) leem-na, para
   o número anunciado ser o que o dado cumpre. */
export const DANO_NO_COMECO = Object.freeze({ ateNivel: 2, dano: Object.freeze({ comum: 3 }) });
export function danoBaseDaAmeaca(ent) {
  const a = ent && ent.ameaca;
  const nv = ent && ent.nivel != null && ent.nivel !== "" ? Number(ent.nivel) : NaN;
  if (Number.isFinite(nv) && nv <= DANO_NO_COMECO.ateNivel && Object.hasOwn(DANO_NO_COMECO.dano, a)) return DANO_NO_COMECO.dano[a];
  return doDegrau(DANO_DA_AMEACA, a);
}
export function danoDe(ent, ehInimigo = false, rolar) {
  if (ehInimigo) {
    const base = danoBaseDaAmeaca(ent);
    return base + d(4, rolar) - 1;
  }
  const arma = ent.equipados?.arma || null;
  const dado = danoDaArma(arma);
  const atr = modDoGolpe(ent, arma);
  const bonusArma = arma?.atributos?.dano || 0;
  let total = 2 + atr + bonusArma;
  for (let i = 0; i < dado.n; i++) total += d(dado.faces, rolar);
  return total;
}

/* frase curta e neutra do que aconteceu (o app mostra; a IA embeleza) */
export function resumoDoAtaque(r) {
  if (r.tipo === "impedido") return r.texto;
  const dadosTxt = r.dados.length > 1 ? `${r.dados.join("/")}→${r.d20}` : `${r.d20}`;
  const base = `${r.atacante} → ${r.alvo}: d20 ${dadosTxt}${r.bonus ? `+${r.bonus}` : ""}=${r.total} vs ${r.ca}`;
  if (r.resultado === "critico") return `${base} · CRÍTICO! ${r.dano} de dano${r.tagDano ? ` ${r.tagDano}` : ""}`;
  if (r.resultado === "desastre") return `${base} · desastre (errou feio)`;
  if (r.resultado === "acerta") return `${base} · acerta, ${r.dano} de dano${r.tagDano ? ` ${r.tagDano}` : ""}`;
  if (r.resultado === "imune") return `${base} · ${r.tagDano || "sem efeito"}`;
  return `${base} · erra`;
}

/* ---------------- TURNO DO MUNDO EM COMBATE ----------------
   Cada inimigo vivo age: escolhe um alvo (jogador ou companheiro)
   e ataca. O app resolve toda a matemática; devolve os resultados
   para o app aplicar o dano e o Mestre narrar as DECISÕES. */
/* v9.34: `grade` e as POSIÇÕES substituem `campo`/`zonaHeroi`. Cada alvo
   possível carrega o próprio lugar no tabuleiro — inclusive os companheiros,
   que antes contavam como estando "na zona do herói" por economia de estado.
   Com o grid isso deixou de ser economia e virou mentira: era exatamente o
   que impedia a área de dizer se o fogo amigo ia pegar alguém. Quem move o
   companheiro continua sendo o sistema; o jogador nunca faz essa conta. */
/* v9.54: `rodada` e `provocado` entram aqui porque é aqui que a família de
   CONTROLE mora — a única das cinco que não cabia numa tabela lida na hora
   do golpe. Os dois têm padrão, então toda chamada antiga segue idêntica. */
/* Quem cura de verdade, para a prioridade "o_curandeiro" não ser uma
   promessa vazia: é a classe que tem o quê, não a que soa clerical. */
const CURAM = ["Clérigo", "Druida", "Bardo"];

/* A chance de um d20 acertar tem piso e teto: o 1 erra sempre e o 20
   acerta sempre (5e) — 5% e 95%. */
export const CHANCE_NAS_PONTAS = { min: 0.05, max: 0.95 };

/* v9.110: as bandeiras que o ADVERSÁRIO lê para escolher o alvo. Elas
   nascem aqui porque só o motor sabe: "perto" é alcance contra a grade,
   "bloqueia" é quem está fisicamente entre o bicho e o resto. */
function bandeirasDosAlvos(alvos, inim, grade, pos) {
  const comAlcance = alvos.map((a) => {
    let perto = true, aVista = true, metros = 0, cobertura = 0;
    try {
      const alc = alcanca(grade, { ...inim }, a.onde || pos, alcanceDoGolpe(inim));
      perto = !!alc.ok && !(alc.penalidade > 0);
      /* A MIRA (depois de v9.316): à vista é o que `alcanca` deixa atingir
         e o que não está escondido de quem mira (MM6: quem não vê não
         mira); `metros` é a distância que ela mediu; `cobertura`, a
         defesa que o lugar dele dá. Sem grade: à vista, a zero, descoberto. */
      aVista = !!alc.ok && !(a.ref === "jogador" && oculto(a.ent, inim, { grade, heroi: pos }));
      const m = Number(alc.metros);
      metros = Number.isFinite(m) ? m : 0;
      cobertura = grade ? Number(bonusDefesaEm(grade, a.onde || pos)) || 0 : 0;
    } catch { perto = true; aVista = true; metros = 0; cobertura = 0; }
    /* O QUE CAI COM MENOS GOLPES (`o_mais_fragil`, a mira do astuto para
       cima): a vida de agora dividida pela chance de ESTE atacante o
       acertar — a mesma conta do d20 de `resolverAtaque`: acerta com
       `d20 + bônus >= defesa`, com o 1 e o 20 de sempre nas pontas
       (`CHANCE_NAS_PONTAS`). */
    let golpes = 0;
    try {
      const def = defesaDe(a.ent, a.ref === "inimigo") + cobertura;
      /* CB14: a altura entra na mira pela mesma conta do golpe */
      const alto = grade ? Number(bonusDaAltura(grade, inim, a.onde || pos)) || 0 : 0;
      const chance = Math.max(CHANCE_NAS_PONTAS.min, Math.min(CHANCE_NAS_PONTAS.max, (21 + bonusDeAmeaca(inim.ameaca) + alto - def) / 20));
      golpes = Math.max(0, Number(a.ent.vida) || 0) / chance;
    } catch { golpes = 0; }
    const cls = (a.ent && a.ent.classe) || "";
    const perfil = cls ? perfilCombate(cls) : null;
    return {
      ref: a.ref, nome: a.nome, i: a.i,
      vida: a.ent.vida, vidaMax: a.ent.vidaMax || a.ent.vida || 1, nivel: a.ent.nivel || 1,
      heroi: a.ref === "jogador",
      conjurador: !!perfil && (perfil.tipo === "conjurador" || perfil.tipo === "misto"),
      cura: CURAM.includes(cls),
      carrega: !!(a.ent && a.ent.carregaAChave),
      /* QUEM ME FERIU: o inimigo guarda o nome de quem o acertou por último
         (`feridoPor`, escrito por quem aplica o dano — o App); a leitura
         antiga (`feriu` na ficha de quem bateu) continua a valer. */
      meFeriu: !!(a.ent && a.ent.feriu === inim.nome) || (!!inim.feridoPor && inim.feridoPor === a.nome),
      perto, aVista, metros, golpes,
    };
  });
  /* BLOQUEIA é quem está no caminho, e sem grade isso ainda é decidível:
     é o da frente — quem aguenta apanhar. Deixar a bandeira sempre vazia
     faria seis intenções caírem no comportamento antigo sem avisar. */
  const dePe = comAlcance.filter((x) => x.vida > 0);
  if (dePe.length) {
    let frente = dePe[0], nota = -Infinity;
    for (const x of dePe) {
      const q = (x.perto ? 100 : 0) + (x.conjurador ? -50 : 0) + (x.vida || 0);
      if (q > nota) { nota = q; frente = x; }
    }
    frente.bloqueia = true;
  }
  return comAlcance;
}

/* ============================================================
   ONDE FOI — a conta que já se fazia e se deitava fora (v9.279)

   Cada ação que este laço devolvia dizia o NOME de quem bateu e nada
   sobre onde ele estava. Só que o laço JÁ MEDE: `alcanca` devolve a
   distância em metros entre o bicho e o alvo, e é ela que decide se o
   golpe sai. Media-se, usava-se para escolher o golpe, e perdia-se
   antes do `return`.

   O custo de a perder não é teórico: sem a casa de quem agiu não há
   borda em que pôr a marca de quem está fora do enquadramento, e sem a
   distância não há o que escrever nela. Medido a jogar: herói e inimigo
   a dezasseis filas numa janela de onze, onde ver um é deixar de ver o
   outro — e quem age fora da janela age em silêncio absoluto.

   ADITIVO POR CONSTRUÇÃO, e isto não é zelo: há leitor desta lista que
   não muda uma linha. Os campos entram por spread de um objeto que é
   VAZIO quando não há o que dizer — sem grade, sem posição ou sem
   medida, a ação volta byte a byte a de antes.

   E A CHAVE SÓ NASCE QUANDO EXISTE. Ausente quer dizer "não sei onde
   ele está"; um `0` de enchimento diria "está colado em mim", que é a
   mentira mais cara que este tabuleiro sabe contar. Zero metros MEDIDO
   continua a nascer, porque colado é uma medida de verdade.

   `metros` É A DISTÂNCIA ATÉ O ALVO, não até o herói — é a que
   `alcanca` mediu, e inventar outra seria medir duas vezes a mesma
   coisa. Quando o golpe não é no herói, quem quiser a distância até a
   câmara tem `onde` e `alvoOnde` e faz a sua.
   ============================================================ */
export const LUGAR_NA_ACAO = ["onde", "alvoOnde", "metros"];

/* A casa de uma entidade, ou nada. `= {}` não cobre `null`, e um
   reforço que chega à luta sem posição acontece de verdade. */
const casaDe = (ent) => {
  const e = ent == null ? null : ent;
  if (!e || e.x == null || e.y == null) return null;
  const x = Number(e.x), y = Number(e.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
};

export function lugarDaAcao(atacante, alvoOnde, alcance) {
  const alc = alcance == null ? {} : alcance;
  const medida = Number(alc.metros);
  const bruto = {
    onde: casaDe(atacante),
    alvoOnde: casaDe(alvoOnde),
    metros: alc.metros == null || !Number.isFinite(medida) ? null : medida,
  };
  const out = {};
  for (const campo of LUGAR_NA_ACAO) if (bruto[campo] != null) out[campo] = bruto[campo];
  return out;
}

/* ---------------- O GOLPE ARMADO DE UM INIMIGO (CB6, 09/11) ----------------
   Os termos com que um inimigo golpeia um alvo — o bónus (a ameaça, o
   degrau divino, a penalidade por faixa), as condições, o elemento, a
   resistência, a cobertura do lugar de quem apanha, e a desvantagem de
   quem não vê ou dispara colado —, menos o dado do dano. Moravam dentro do
   laço de `turnoDosInimigos`; saíram para que a INTENÇÃO anunciada
   (intencao.js) mostre a chance do golpe pela MESMA conta que o golpe vai
   rolar. Nada aqui rola dado: o `danoDe` continua no laço, no mesmo sítio
   da corrente da sorte.
   `alvo`: { ref, nome, ent, onde }; `o`: { grade, pos, gdJogador, colado }
   — sem `colado`, mede-se pela regra de `coladoEmQuem` contra `o.alvosDele`
   (a lista dos alvos dele, na forma de `alvo`). `o.area: true` é o sopro:
   a área já decidiu quem apanha, logo não há alcance a pedir nem faixa a
   pagar, e a desvantagem de não ver ou de estar colado não conta.
   Devolve { alc, args } — `args` só quando `alc.ok`. */
export function armarGolpeDoInimigo(inim, alvo, o) {
  const op0 = o && typeof o === "object" ? o : {};
  const grade = op0.grade || null, pos = op0.pos || null;
  const op = op0.colado === undefined
    ? { ...op0, colado: mantemDistancia(inim) && coladoEmQuem(inim, Array.isArray(op0.alvosDele) ? op0.alvosDele : [], grade) }
    : op0;
  const alc = op0.area === true
    ? { ok: true, penalidade: 0, metros: (() => { try { const m = distanciaM(inim, alvo.onde || pos); return Number.isFinite(m) ? m : null; } catch { return null; } })() }
    : alcanca(grade, { ...inim }, alvo.onde || pos, alcanceDoGolpe(inim));
  if (!alc.ok) return { alc };
  const penalidadeZona = alc.penalidade || 0;
  const perfilInim = perfilDe(inim);
  /* `ehAtacanteInimigo` só serve para dizer de que lado está o ALVO, e a
     marionete bate em quem está do lado de lá. Sem esta linha, o golpe
     dela rolaria contra a defesa de um herói que não existe. */
  const alvoEhInimigo = alvo.ref === "inimigo";
  return {
    alc,
    args: {
      ehAtacanteInimigo: !alvoEhInimigo,
      /* REGRA DO DEGRAU (v7.4): divindades ganham +2/degrau sobre o alvo */
      bonusAtaque: bonusDeAmeaca(inim.ameaca) + 2 * ((inim.gd || 0) - (op.gdJogador || 0)) - penalidadeZona
        /* CB14 (10/11): de cima +2, de baixo -2 (`BONUS_DA_ALTURA`, grid.js).
           Sem grade ou sem degrau, zero — a luta de antes, ao byte. */
        + bonusDaAltura(grade, inim, alvo.onde || pos),
      condAtacante: inim.condicoes || [], condAlvo: alvo.ent.condicoes || [],
      tipoDano: perfilInim.ataque, resistAlvo: resistenciasEquipadas(alvo.ent),
      /* cobertura do LUGAR de quem apanha: quem luta atrás de alguma coisa
         é mais difícil de acertar, e é isso que dá motivo para recuar */
      bonusDefesaAlvo: bonusDefesaEm(grade, alvo.onde || pos),
      /* v9.45: quem não é visto é difícil de acertar. Enquanto a
         invisibilidade dura — e ela dura até o herói atacar ou conjurar —
         todo golpe contra ele sai com desvantagem. É a metade da magia que
         faltava; sem ela, sumir não protegia de nada. */
      desvantagem: op0.area === true ? false : (estaInvisivel(alvo.ent)
        /* MM6: e quem não o ACHOU também. O herói escondido de ESTE
           inimigo (`oculto`, escondido.js — com a posição de agora, para
           quem acabou de ganhar linha de visão já o ver) é golpe às cegas:
           desvantagem, a mesma metade da invisibilidade. Só o herói se
           esconde nesta etapa; o grupo e a marionete ficam como estavam. */
        || (alvo.ref === "jogador" && oculto(alvo.ent, inim, { grade, heroi: pos }))
        /* MM7: e o disparo colado, a regra do 5e */
        || !!op.colado),
    },
  };
}

/* ---------------- A INTENÇÃO CUMPRIDA (CB6, 09/11) ----------------
   `intencoes` (opcional): a lista que `intencoesDaRodada` (intencao.js)
   anunciou no começo da rodada. Com ela, cada inimigo CUMPRE o anunciado —
   o alvo de cada golpe é o que disse, e o sopro queima as casas que pintou
   —, salvo quando o herói mudou as condições; aí manda o recurso desta
   tabela, e a ação diz qual (`intencao`):
     alvoCaiu      — o alvo caiu, fugiu, ou já não está na mesa: a mesma
                     mente escolhe de novo, com a mesa de agora;
     foraDeAlcance — o alvo saiu do alcance (andou, escondeu-se atrás da
                     parede): golpeia quem alcança, escolhido pela mesma
                     mente entre esses; ninguém, não golpeia;
     provocado     — o herói provocou depois do anúncio: a provocação é
                     regra dura, e manda sobre a intenção (provocar é uma
                     resposta do jogador ao que leu, e tem de valer);
     aproximar     — anunciou que vinha a caminho de alguém que não alcançava
                     (o golpe `perdido` do anúncio): se esse alvo lhe ficou
                     ao alcance (o herói veio ter com ele), golpeia-o; senão
                     não golpeia — nunca troca de alvo por isso;
     soproVazio    — ninguém ficou nas casas pintadas: o sopro queima o
                     chão, e ninguém leva dano (é a recompensa de ler a
                     intenção e sair).
   Sem `intencoes`, o laço é byte a byte o de antes — a mesma corrente da
   sorte, os mesmos alvos. */
export const RECURSO_DA_INTENCAO = Object.freeze({
  alvoCaiu: "reescolhe",
  foraDeAlcance: "reescolheAoAlcance",
  provocado: "provocacao",
  aproximar: "golpeiaSeAlcanca",
  soproVazio: "perdido",
});

export function turnoDosInimigos({ inimigos, jogador, grupo = [], gdJogador = 0, grade = null, heroi = null, aliados = [], rodada = 1, provocado = false, prioridade = "", sorte = null, intencoes = null, comOsPerdidos = false }) { return comSorte(sorte, () => {
  const vivos = (inimigos || []).filter((e) => !e.derrotado && e.vida > 0);
  const anunciadas = Array.isArray(intencoes) ? intencoes : intencoes && Array.isArray(intencoes.lista) ? intencoes.lista : null;
  const intencaoDe = (nome) => (anunciadas ? anunciadas.find((x) => x && x.inimigo === nome) || null : null);
  const pos = heroi || jogador;
  const alvosPossiveis = [
    { ref: "jogador", nome: jogador.nome, ent: jogador, onde: pos },
    ...grupo.map((g, i) => ({ ref: "grupo", nome: g.nome, ent: g, onde: aliados[i] || pos, i }))
      .filter((a) => (a.ent.vida || 0) > 0),
  ];
  const acoes = [];
  for (const inim of vivos) {
    /* A MARIONETE BATE NOS PRÓPRIOS. Ela continua na lista de inimigos —
       quem a controla ainda pode derrubá-la, e isso é decisão de verdade —,
       mas o alvo dela passa a ser outro inimigo que ainda tenha vontade. Se
       não sobrou nenhum, ela fica parada: virar alguém contra ninguém não
       é um turno, é um turno perdido. */
    const virado = estaVirado(inim, rodada);
    const alvosDele = virado
      ? vivos.filter((e) => e.nome !== inim.nome && (e.vida || 0) > 0 && !estaVirado(e, rodada))
        .map((e) => ({ ref: "inimigo", nome: e.nome, ent: e, onde: e }))
      : alvosPossiveis;
    if (virado && !alvosDele.length) continue;
    /* MULTIATAQUE (5e): elites agem 2 vezes, lendários até 3 — como o
       Multiattack dos monstros. Cada golpe escolhe alvo de novo. */
    const nGolpes = ataquesDoInimigo(inim.ameaca, inim.nivel);
    /* MM7: quem dispara, e se dispara colado. A lista de quem está do outro
       lado é a mesma dos alvos — para a marionete, os próprios. */
    const atira = mantemDistancia(inim);
    const colado = atira && coladoEmQuem(inim, alvosDele, grade);
    const minha = virado ? null : intencaoDe(inim.nome);
    /* CB6: O SOPRO CUMPRE AS CASAS QUE PINTOU. Quem lá ficou leva o golpe
       (um dado por alvo, o dano da ameaça vezes `multDano`, o elemento do
       sopro); quem saiu escapou. O sopro é a ação inteira da vez dele. */
    if (minha && minha.tipo === "sopro" && Array.isArray(minha.area) && grade) {
      const pegos = pegosPelaArea(minha.area, alvosDele.filter((a) => (a.ent.vida || 0) > 0 && a.onde && a.onde.x != null)
        .map((a) => ({ ...a.onde, vida: a.ent.vida, derrotado: false, __a: a }))).map((x) => x.__a);
      for (const alvo of pegos) {
        /* `area: true`: sem alcance a pedir e sem a desvantagem de não ver
           ou de estar colado — a área já decidiu quem apanha */
        const arm = armarGolpeDoInimigo(inim, alvo, { grade, pos, gdJogador, colado: false, area: true });
        const r = resolverAtaque({
          atacante: inim.nome, alvo: alvo.ent, ...arm.args,
          tipoDano: minha.elemento || perfilDe(inim).ataque,
          danoBase: Math.round(danoDe(inim, true) * (Number(minha.multDano) || 1)),
        });
        acoes.push({ inimigo: inim.nome, alvoRef: alvo.ref, alvoNome: alvo.nome, r, golpe: 1, deTotal: 1, golpeNome: minha.golpeNome || golpeDaVez(inim.nome, perfilDe(inim).ataque, inim.ameaca, 0), virado: false, area: true, intencao: "cumprida", ...lugarDaAcao(inim, alvo.onde || pos, arm.alc) });
      }
      continue;
    }
    for (let g = 0; g < nGolpes; g++) {
      const vivosAlvo = alvosDele.filter((a) => (a.ent.vida || 0) > 0);
      if (!vivosAlvo.length) break;
      let alvo;
      /* CB6: o alvo anunciado, se ainda está de pé e ao alcance */
      let recurso = null, cumpriu = false, mesa = vivosAlvo;
      if (minha && (minha.tipo === "atacar" || minha.tipo === "aproximar")) {
        const quer = (minha.alvos || [])[g] || (minha.alvos || [])[0] || null;
        const achado = quer ? vivosAlvo.find((x) => x.ref === quer.ref && x.nome === quer.nome) : null;
        const chega = (x) => !!alcanca(grade, { ...inim }, x.onde || pos, alcanceDoGolpe(inim)).ok;
        /* o golpe anunciado como «a caminho» (o alvo que ele quer, e que
           não alcançava): golpeia esse alvo se agora chega; senão, não
           golpeia — que é o que anunciou (RECURSO_DA_INTENCAO.aproximar) */
        if (quer && quer.perdido) {
          if (provocado) recurso = "provocado";
          else if (achado && chega(achado)) { alvo = achado; recurso = "aproximar"; }
          else continue;
        } else if (provocado) recurso = "provocado";
        else if (!achado) recurso = "alvoCaiu";
        else if (!chega(achado)) recurso = "foraDeAlcance";
        else { alvo = achado; cumpriu = true; }
        if (recurso === "foraDeAlcance" && RECURSO_DA_INTENCAO.foraDeAlcance === "reescolheAoAlcance") {
          mesa = vivosAlvo.filter(chega);
          if (!mesa.length) continue;
        }
      }
      if (!alvo) {
      /* v9.110: A PRIORIDADE DO ADVERSÁRIO vem antes de tudo o que é
         sorteio, e depois da provocação e da marionete, que são regras
         DURAS — uma intenção não desfaz uma provocação, senão provocar
         deixaria de ser uma decisão do jogador.

         Falha aberta: sem prioridade, ou com uma que não acha ninguém, o
         sorteio de sempre continua valendo. Uma intenção nunca pode
         custar o turno de um inimigo. */
      let daIntencao = null;
      if (prioridade && !virado && !provocado && mesa.length > 1) {
        const bandeiras = bandeirasDosAlvos(mesa, inim, grade, pos);
        const esc = escolherAlvo(prioridade, bandeiras);
        if (esc) daIntencao = mesa.find((x) => x.nome === esc.nome && x.ref === esc.ref) || null;
      }
      /* A MIRA PELA CABEÇA (depois de v9.316). Quem DISPARA e não recebeu do
         bando um alvo com nome — sem intenção, ou com a da rede, "quem
         estiver", que é sempre o herói — escolhe pelo degrau dele
         (`mira`, degraus.js): o bicho e o bruto no que o feriu ou no mais
         perto, o astuto para cima no mais frágil, o brilhante na magia e no
         remendo. No lugar do sorteio de 35%: a mesma mesa, o mesmo tiro.
         Uma intenção com nome que não acha ninguém também cai aqui, e não no
         sorteio. A provocação e a marionete continuam a mandar, como sempre. */
      let daMira = null;
      const semNome = MIRA_SEM_ALVO_DO_BANDO.includes(prioridade || "") || !daIntencao;
      if (atira && !virado && !provocado && semNome && mesa.length > 1) {
        const bandeiras = bandeirasDosAlvos(mesa, inim, grade, pos);
        const esc = alvoDaMira(degrauDaCriatura(inim), bandeiras);
        if (esc) daMira = mesa.find((x) => x.nome === esc.nome && x.ref === esc.ref) || null;
      }
      if (daMira) {
        alvo = daMira;
      } else if (daIntencao) {
        alvo = daIntencao;
      } else if (!virado && !provocado && mesa.length > 1 && sorteDaCasa() < 0.35) {
        const comps = mesa.filter((a) => a.ref === "grupo");
        alvo = comps.length ? comps[Math.floor(sorteDaCasa() * comps.length)] : mesa[0];
      } else if (virado && mesa.length > 1) {
        alvo = mesa[Math.floor(sorteDaCasa() * mesa.length)];
      } else {
        alvo = mesa[0];
      }
      /* MM7: QUEM NÃO O VÊ ESCOLHE OUTRO. O atirador que perdeu o herói de
         vista (escondido dele, MM6) e tem outro alvo que vê e alcança dispara
         nesse — é a escolha de mesa, e é o que faz esconder-se de um arqueiro
         valer a pena. Sem outro, dispara no quadrado, com a desvantagem que o
         golpe às cegas já tem logo abaixo. Uma provocação não se desfaz aqui:
         quem provoca PEDE para ser alvo. */
      if (atira && !virado && !provocado && alvo.ref === "jogador" && oculto(alvo.ent, inim, { grade, heroi: pos })) {
        const outro = mesa.find((x) => x.ref !== "jogador" && !!alcanca(grade, { ...inim }, x.onde || pos, alcanceDoGolpe(inim)).ok);
        if (outro) alvo = outro;
      }
      }
      /* quem não alcança, não bate — e agora "alcançar" é uma distância em
         metros contra o alcance natural do bicho (o ogro pega de 3 m), com
         parede cortando o tiro. Sem grade, devolve "alcança, sem penalidade"
         e o comportamento antigo fica intacto. */
      /* os termos do golpe moram em `armarGolpeDoInimigo` (logo acima): a
         MESMA conta que a intenção anunciada mostra antes. O dado do dano
         rola aqui, no sítio de sempre da corrente da sorte. */
      const arm = armarGolpeDoInimigo(inim, alvo, { grade, pos, gdJogador, colado });
      const alc = arm.alc;
      /* CB6: o anúncio quer saber também o golpe que se perde por não chegar
         (`comOsPerdidos`, só intencao.js o pede): vai como `perdido`, sem dado */
      if (!alc.ok) { if (comOsPerdidos) acoes.push({ inimigo: inim.nome, alvoRef: alvo.ref, alvoNome: alvo.nome, perdido: true, golpe: g + 1, deTotal: nGolpes }); continue; }
      const perfilInim = perfilDe(inim);
      const r = resolverAtaque({
        atacante: inim.nome, alvo: alvo.ent, ...arm.args,
        danoBase: danoDe(inim, true),
      });
      /* GOLPE DO CATÁLOGO (v9.1): o bicho não "ataca" genericamente — ele usa
         um golpe com nome, do repertório fixo dele. É esse nome que o Mestre
         narra e é dele que o sistema tira a aflição que o golpe carrega. */
      /* MM7: quem atira usa o repertório de quem atira — o Atirador
         disparava "Rasteira" do outro lado da sala. */
      const golpeNome = (atira ? golpeDeLonge : golpeDaVez)(inim.nome, perfilInim.ataque, inim.ameaca, g);
      /* os três campos de lugar entram POR ÚLTIMO e por spread: quem já
         lia os oito de cima continua a lê-los na mesma ordem, e numa
         luta sem grade o spread não acrescenta chave nenhuma. */
      /* `deLonge` só nasce em quem dispara (a chave que só existe quando é
         verdade, a regra de `LUGAR_NA_ACAO`): quem já lia a ação não vê
         campo novo em golpe de perto. */
      /* CB6: `intencao` só nasce quando havia intenção — "cumprida", ou o
         recurso que mandou (RECURSO_DA_INTENCAO) */
      acoes.push({ inimigo: inim.nome, alvoRef: alvo.ref, alvoNome: alvo.nome, r, golpe: g + 1, deTotal: nGolpes, golpeNome, virado, ...lugarDaAcao(inim, alvo.onde || pos, alc), ...(atira ? { deLonge: true } : {}), ...(minha ? { intencao: cumpriu ? "cumprida" : recurso } : {}) });
    }
  }
  return acoes;
  });
}

/* ---------------- TESTES DE MORTE (D&D 5e) ----------------
   A 0 PV o combatente cai inconsciente e "morrendo": a cada turno
   rola um d20 puro. 10+ é sucesso, <10 é falha. 3 sucessos estabiliza
   (vivo, inconsciente); 3 falhas morre. 20 natural revive com 1 PV.
   Qualquer cura reergue na hora e zera os contadores.

   `rolar` (MM, a luta tem saída): opcional, o gerador preso à semente.
   Sem ele é a sorte da casa (semente.js) — quem já chamava sem argumento não
   vê diferença. Com ele, o resto dos testes de quem ficou caído depois de
   a luta acabar sai igual em qualquer máquina (`saida-da-luta.js`). */
export function testeDeMorte(rolar) {
  const rolo = d(20, rolar);
  if (rolo === 20) return { rolo, tipo: "revive", texto: "20 natural — volta à luta com 1 PV!" };
  if (rolo === 1) return { rolo, tipo: "falha2", texto: "1 natural — duas falhas!" };
  if (rolo >= 10) return { rolo, tipo: "sucesso", texto: `${rolo} — resiste (sucesso)` };
  return { rolo, tipo: "falha", texto: `${rolo} — enfraquece (falha)` };
}

/* aplica o resultado a um estado {sucessos, falhas} e diz o desfecho */
export function aplicarTesteMorte(estado, res) {
  let { sucessos = 0, falhas = 0 } = estado || {};
  if (res.tipo === "revive") return { sucessos: 0, falhas: 0, desfecho: "revive" };
  if (res.tipo === "sucesso") sucessos += 1;
  if (res.tipo === "falha") falhas += 1;
  if (res.tipo === "falha2") falhas += 2;
  if (sucessos >= 3) return { sucessos: 0, falhas: 0, desfecho: "estavel" };
  if (falhas >= 3) return { sucessos, falhas, desfecho: "morto" };
  return { sucessos, falhas, desfecho: "morrendo" };
}

/* ---------------- TURNO DOS COMPANHEIROS ----------------
   Cada companheiro vivo age: se algum aliado está caído (0 PV/morrendo),
   há chance de ir CURAR/estabilizar; senão, ATACA um inimigo. O app
   resolve a matemática; a IA narra a decisão. */
/* v9.54: `provocado` é a outra metade do Palco Aberto. "O grupo age livre E
   COM VANTAGEM" — a primeira metade está no turno dos inimigos (ninguém olha
   para o companheiro); esta é a segunda, e sem ela metade da frase seria
   decoração. */
/* `comFuria` (v9.85) é a lista de nomes que atacam com vantagem NESTE
   turno, e existe porque "Comando: Atacar" precisa distinguir uma parte do
   grupo do resto: o talento acelera as INVOCAÇÕES do herói, não os
   companheiros de carne. `provocado` continua valendo para todos, que é o
   que ele sempre significou. */
/* `planos` (SA-F, 30/12): numa sala a dois, o herói do outro humano (`deJogador`)
   faz o que o humano dele escreveu — o plano já lido (o-plano-do-segundo-heroi.js),
   na forma que `decidirAcaoCompanheiro` devolve. Sem plano, GUARDA: a cabeça do
   companheiro nunca decide por uma pessoa. A guarda dele leva o porquê (`linha`
   para a tela, `nota` para o Narrador). Sem `deJogador` no grupo nada muda, nem a
   ordem da sorte. */
const GUARDA_SEM_PLANO = Object.freeze({ tipo: "guarda" });
export function turnoDosCompanheiros({ grupo = [], inimigos = [], jogadorCaido = false, jogadorNome = "", jogador = null, rodada = 1, provocado = false, comFuria = [], planos = null }) {
  const furioso = (nome) => provocado || (comFuria || []).includes(nome);
  const vivos = (grupo || []).filter((g) => (g.vida || 0) > 0 && !g.morrendo);
  const acoes = [];
  for (const comp of vivos) {
    /* v9.2: o companheiro DECIDE (cura, poção, buff, magia ou arma) pelo
       catálogo de classes — antes ele só sabia bater e "correr para socorrer",
       o que não fazia nada na ficha de ninguém. */
    const outros = (grupo || []).filter((g) => g.nome !== comp.nome);
    const alvoJogador = jogador ? { ...jogador, nome: jogador.nome || jogadorNome, morrendo: jogadorCaido || jogador.morrendo } : null;
    const plano = comp.deJogador === true ? ((planos || {})[comp.nome] || GUARDA_SEM_PLANO) : decidirAcaoCompanheiro(comp, { aliados: outros, inimigos, jogador: alvoJogador, rodada });

    if (plano.tipo === "cura") {
      acoes.push({ companheiro: comp.nome, tipo: "cura", alvo: plano.alvo, habilidade: plano.habilidade, custo: Number(plano.habilidade.custo) || 0, valor: valorDaCura(comp, plano.habilidade) });
      continue;
    }
    if (plano.tipo === "pocao") {
      acoes.push({ companheiro: comp.nome, tipo: "pocao", alvo: plano.alvo, item: plano.item, consumivel: plano.consumivel });
      continue;
    }
    if (plano.tipo === "buff") {
      acoes.push({ companheiro: comp.nome, tipo: "buff", habilidade: plano.habilidade, custo: Number(plano.habilidade.custo) || 0 });
      continue;
    }
    /* v9.232: a guarda deixou de ser só "não há o que fazer". Quando o plano
       traz uma habilidade, ela VIAJA — quem aplica (arena.js) precisa dela
       para chamar `erguerGuarda`, e jogá-la fora aqui era o que fazia a
       família defensiva morrer no caminho entre a decisão e a mesa. A ação
       SECA continua existindo exatamente como era: sem inimigo de pé não há
       plano, e `{tipo:"guarda"}` sem habilidade é a meia-rodada legítima que
       `arena.js` já sabe narrar. */
    if (plano.tipo === "guarda") {
      const h = plano.habilidade;
      acoes.push(h ? { companheiro: comp.nome, tipo: "guarda", habilidade: h, custo: Number(h.custo) || 0 } : { companheiro: comp.nome, tipo: "guarda", ...(plano.linha ? { linha: plano.linha, mesa: plano.mesa || "", nota: plano.nota || "", motivo: plano.motivo || "" } : {}) });
      continue;
    }

    const alvo = (inimigos || []).find((e) => e.nome === plano.alvoNome) || (inimigos || []).find((e) => !e.derrotado && e.vida > 0);
    if (!alvo) { acoes.push({ companheiro: comp.nome, tipo: "guarda" }); continue; }
    const bonusArmaComp = (comp.equipados && comp.equipados.arma && comp.equipados.arma.atributos && comp.equipados.arma.atributos.dano) || 0;

    if (plano.tipo === "habilidade") {
      /* ---------------- O BUFF DO COMPANHEIRO PESA NO GOLPE (v9.247 · B2) ----
         Até a v9.245 este turno não continha a palavra `efeitos` em linha
         nenhuma, e a simetria que P3 abriu ficava pela metade: o companheiro
         firmava um buff com `bonus: N`, a metade DEFENSIVA valia
         (`absorverDano` a lê) e a OFENSIVA não valia em canto nenhum da mesa
         da campanha. Turno pago, metade comprada.

         A CONVENÇÃO É A DO HERÓI, palavra por palavra: o bônus entra em
         `danoBase`, ANTES do dado — e portanto dobra no crítico e é escalado
         pela resistência do alvo, exatamente como em `App.jsx` (o herói faz
         `danoBase += bonusDeDano(pers, h).bonus` e só então chama
         `resolverAtaque`). Duas fórmulas para o mesmo bônus seriam as duas
         metades divergindo em três versões.

         E O LEITOR É O DA CASA (`combos.js`), não um novo: `bonusDeDano`
         respeita o escopo (fúria física não levanta feitiço) e já veta
         `aplica: "protecao"` por `efeitoNoGolpe` — o abrigo não vira espada.

         `bonus`/`fontes` VIAJAM NA AÇÃO porque quem narra precisa do número
         sem recalculá-lo: a arena escrevia a frase do "peso no golpe" somando
         por fora, e somar dos dois lados contaria duas vezes. */
      const bh = bonusDeDano(comp, plano.habilidade);
      const r = resolverAtaque({
        atacante: comp.nome, alvo, ehAtacanteInimigo: false,
        bonusAtaque: 2 + (comp.nivel || 1), danoBase: danoDaHabilidadeComp(comp, plano.habilidade) + bh.bonus,
        condAtacante: comp.condicoes || [], condAlvo: alvo.condicoes || [], vantagem: furioso(comp.nome),
        /* v9.21: mesmo conserto do lado do jogador — "magico" nao e um tipo
           de dano, e mandar isso fazia a habilidade do companheiro sair
           rotulada como fisica e passar por cima de toda resistencia. */
        tipoDano: tipoDeDanoDaHabilidade(plano.habilidade, comp), perfilAlvo: perfilDe(alvo),
      });
      acoes.push({ companheiro: comp.nome, tipo: "habilidade", habilidade: plano.habilidade, custo: Number(plano.habilidade.custo) || 0, alvoNome: alvo.nome, bonus: bh.bonus, fontes: bh.fontes, r });
      continue;
    }
    /* O MESMO no golpe de arma, com o leitor irmão: `bonusDeArma` é FÍSICO por
       definição (o cajado do mago ainda é um pedaço de pau), e por isso não
       passa pela escola da habilidade. O bônus é lido ANTES de `d(4)` de
       propósito — nenhum dado é consumido aqui, e a ordem da sorte semeada
       fica idêntica à de antes desta versão. */
    const ba = bonusDeArma(comp);
    const r = resolverAtaque({
      atacante: comp.nome, alvo, ehAtacanteInimigo: false,
      bonusAtaque: 2 + (comp.nivel || 1), danoBase: 4 + (comp.nivel || 1) + bonusArmaComp + ba.bonus + d(4),
      condAtacante: comp.condicoes || [], condAlvo: alvo.condicoes || [], vantagem: furioso(comp.nome),
      tipoDano: elementoDaArma(comp), perfilAlvo: perfilDe(alvo),
    });
    acoes.push({ companheiro: comp.nome, tipo: "ataque", alvoNome: alvo.nome, bonus: ba.bonus, fontes: ba.fontes, r });
  }
  return acoes;
}

/* ---------------- BALANCEAMENTO: PV POR NÍVEL (referência D&D 5e) ----------------
   Mantém o combate proporcional em vez de números inventados. */
export function pvEsperadoJogador(nivel, vigor = 0) {
  // ~ classe média: 8 + (nivel-1)*5 + vigor*nivel/2  (aproximação enxuta)
  return Math.round(10 + (nivel - 1) * 6 + vigor * (1 + nivel * 0.3));
}
/* ---------------- A RÉGUA DO COMEÇO (CB13, 10/11/2026) ----------------
   A pessoa jogou a primeira luta e a planta mediu (mente/plano-combate-e-
   viagem.md §2.1 e §3.11): no nível 1 o Goblin e o Lobo têm 4 PV, o Bandido
   8, e o Guerreiro dá 6–13 com ~80% de acerto — TODO bicho da estrada cai
   num golpe, a luta dura uma rodada, e numa rodada não há nada a decidir.
   A conta de baixo (0,7 do PV de um herói de nível 1 com vigor 1) dá ao
   comum 8 PV, menos do que o golpe médio do herói marcial de nível 1
   (`danoDoGolpe` da Espada Longa: 9,25).

   A REGRA DA PLANTA: um comum aguenta 2 golpes; um fraco cai num (os bandos
   de fracos fazem número, e é o número que os faz perigosos). O conserto é
   um PISO para o comum nos primeiros níveis, e só ali: no nível em que a
   conta de sempre já passa do piso, ela manda (o comum de nível 3 tem 17).
   Não mexe no fraco, no competente, no elite nem no lendário — as réguas do
   poder e de Uma Vida, que medem esses, ficam byte a byte.

   O NÚMERO, medido na régua do começo (CENARIOS_DO_COMECO: a Iara,
   Guerreira de 20 PV, e o Dunstan, contra Bandidos de nível 1, 1000 lutas —
   testes/teste-regua-do-nivel1.mjs). 12 é o menor piso acima de um golpe
   médio (9,5) e abaixo de dois: o comum aguenta 2. Com o dano do comum do
   começo (`DANO_NO_COMECO`, acima), que segura o perigo:
                       uma rodada só (1 · 2 Bandidos)   rodadas   a Iara cai
     antes (8 PV)      83,3% · 34,5%                    1,19 · 1,86   4,5%
     piso 12           59,9% ·  5,4%                    1,46 · 2,65   3,4%
   O 14 encurtava mais a luta de um Bandido (53%), e a Iara sozinha contra
   dois caía em 26,4%. O 12 é o que leva a luta a durar sem a tornar mais
   mortal em nenhum dos cenários do começo. */
export const PV_NO_COMECO = Object.freeze({
  ateNivel: 2,
  piso: Object.freeze({ comum: 12 }),
  porque: "no nível 1 todo bicho caía num golpe; um comum tem de aguentar dois para haver uma decisão na luta",
});
export function pvEsperadoInimigo(nivelJogador, ameaca = "comum") {
  const base = pvEsperadoJogador(nivelJogador, 1);
  const mult = { fraco: 0.35, comum: 0.7, competente: 1.0, elite: 1.6, lendario: 2.6 }[ameaca] || 0.7;
  const piso = Number(nivelJogador) <= PV_NO_COMECO.ateNivel ? Number(PV_NO_COMECO.piso[ameaca]) || 0 : 0;
  const pv = Math.max(4, piso, Math.round(base * mult));
  /* TETO DE VEROSSIMILHANÇA: bicho fraco/comum não vira saco de PV só porque
     o herói está em nível alto (um rato gigante continua sendo um rato). A
     escala grande fica para competente/elite/lendário, onde faz sentido. */
  if (ameaca === "fraco") return Math.min(pv, 10 + nivelJogador * 4);
  if (ameaca === "comum") return Math.min(pv, 16 + nivelJogador * 6);
  return pv;
}

/* ---------------- ESPÓLIOS POR CÓDIGO ----------------
   Moedas e XP calculados por tabela (por ameaça), como nos RPGs de
   verdade — zero tokens e sempre proporcional. A IA só narra, e o
   app decide SE cai um item (a identidade criativa do item fica
   com a IA, que é onde ela vale a pena). */
const XP_AMEACA = { fraco: 15, comum: 30, competente: 50, elite: 90, lendario: 160 };
const MOEDAS_AMEACA = { fraco: [1, 6], comum: [4, 12], competente: [8, 20], elite: [15, 40], lendario: [40, 100] };
const CHANCE_ITEM = { fraco: 0.05, comum: 0.12, competente: 0.25, elite: 0.45, lendario: 0.8 };

export function gerarEspolios(inimigosDerrotados, nivelHeroi = 1, sorte = null) { return comSorte(sorte, () => {
  /* ---------------- O ESPÓLIO ESCALA (v9.154) ----------------
     `XP_AMEACA` dava 90 por um elite, viesse ele no nível 2 ou no 18 — e
     a curva do 5e é exponencial. No 2 aquilo era metade de um nível; no
     18, um centésimo. O Juiz paga uma FRAÇÃO do vão, então sete a doze
     lutas sobem um degrau em qualquer ponto da escada. */
  let moedas = 0, chance = 0;
  const lista = inimigosDerrotados || [];
  const xp = xpDeCombate(lista, nivelHeroi);
  for (const e of lista) {
    const [a, b] = MOEDAS_AMEACA[e.ameaca] || [4, 12];
    moedas += a + Math.floor(sorteDaCasa() * (b - a + 1));
    chance = Math.max(chance, CHANCE_ITEM[e.ameaca] || 0.12);
  }
  /* CONSUMÍVEIS (v9.2): equipamento é raro de propósito, mas voltar de toda
     luta sem NADA na bolsa era o que fazia os espólios parecerem vazios.
     Poção cai com frequência bem maior — e quanto mais gente derrubada,
     mais chance de sair mais de uma. */
  const chanceCons = Math.min(0.85, 0.32 + lista.length * 0.12 + (lista.some((e) => e.ameaca === "elite" || e.ameaca === "lendario") ? 0.2 : 0));
  let consumiveis = 0;
  if (sorteDaCasa() < chanceCons) consumiveis = 1;
  if (consumiveis && lista.length >= 3 && sorteDaCasa() < 0.35) consumiveis = 2;
  return { xp, moedas, caiItem: sorteDaCasa() < chance, consumiveis };
  });
}

/* ---------------- PATAMARES DE PODER ----------------
   O nível define o PATAMAR do herói, e o patamar define a escala:
   o que é trivial, o que é desafio digno e o que está acima. O
   Mestre não precisa "pensar" — consulta a tabela. O jogador não
   tem teto de progressão, mas cada patamar tem sua régua. */
export const PATAMARES = [
  { min: 1, nome: "Iniciante", desc: "Um mortal talentoso dando os primeiros passos. Um lobo é perigo real; um golem é morte certa.",
    triviais: "animais pequenos, valentões de taverna", dignos: "lobos, bandidos, goblins (fracos/comuns)", acima: "golens, cavaleiros veteranos, magos formados, qualquer elite — fugir ou usar astúcia" },
  { min: 3, nome: "Aventureiro", desc: "Nome conhecido na região. Resolve problemas que assustam gente comum.",
    triviais: "bandidos comuns, animais selvagens", dignos: "ogros, capitães mercenários, feras grandes (comuns/competentes)", acima: "golens de guerra, dragões jovens, arquimagos (elites/lendários)" },
  { min: 6, nome: "Herói", desc: "Canções falam de você. Cidades pedem sua ajuda pelo nome.",
    triviais: "bandidos, soldados rasos, feras comuns — resolva em UMA frase, sem abrir combate", dignos: "golens, gigantes, campeões inimigos, pequenos grupos de elite", acima: "dragões adultos, avatares, exércitos inteiros" },
  { min: 9, nome: "Campeão", desc: "Entre os mais poderosos da era. Reis o tratam como igual.",
    triviais: "qualquer tropa comum, feras, golens menores — um gesto os resolve", dignos: "dragões, senhores da guerra lendários, horrores antigos (lendários)", acima: "semideuses, entidades primordiais" },
  { min: 12, nome: "Portento", desc: "Uma força da natureza em forma de gente. Poucos mortais o desafiam.",
    triviais: "praticamente qualquer ameaça mortal comum — inclusive golens; NUNCA abra combate por isso", dignos: "os maiores dragões, liches ancestrais, campeões divinos", acima: "deuses menores, forças cósmicas" },
  { min: 16, nome: "Coloso", desc: "O mundo físico raramente o ameaça — mas ele segue mortal.",
    triviais: "exércitos mortais inteiros, monstros lendários comuns", dignos: "avatares divinos, titãs, entidades primordiais", acima: "deuses maiores, o próprio tecido da realidade" },
  { min: 20, nome: "Titã", desc: "Potência bruta no ápice mortal. Um golem é uma pedra que fala.",
    triviais: "TUDO que é mortal — jamais abra combate contra mortais; narre com um gesto", dignos: "outras divindades, conceitos encarnados, o impossível", acima: "os deuses primeiros — e mesmo esses, com astúcia…" },
];

export function patamarDe(nivel) {
  let atual = PATAMARES[0];
  for (const p of PATAMARES) if ((nivel || 1) >= p.min) atual = p;
  return atual;
}

export function resumoPatamar(nivel) {
  const p = patamarDe(nivel);
  const prox = PATAMARES[PATAMARES.indexOf(p) + 1];
  return `${p.nome} (nível ${nivel || 1}) — isto é ESCALA DE COMBATE (o que ele aguenta), NÃO um título nem posição no cosmos: nível nenhum torna alguém divino, só a fé faz isso. ${p.desc} TRIVIAL para ele (resolva narrativamente num gesto, SEM abrir combate nem pedir rolagem difícil): ${p.triviais}. DESAFIO DIGNO (combate/rolagens valem a pena): ${p.dignos}. ACIMA dele (vitória direta é implausível — exija astúcia, aliados, preparação ou fuga): ${p.acima}.${prox ? ` Próximo patamar: ${prox.nome} no nível ${prox.min}.` : ""}`;
}

/* ---------------- SEVERIDADE (v7.7) — sinal do SISTEMA para o Mestre ----------------
   O Mestre recebia só o número cru ("14 de dano") e não tinha como saber se
   aquilo era um arranhão ou um golpe decisivo — daí narrar "estraçalhou" com
   1 de dano. Aqui o código traduz o número em INTENSIDADE, medindo o dano
   contra a vida máxima do alvo e o estado em que ele ficou. */
export const SEVERIDADES = [
  { max: 0.05, rotulo: "arranhão",   guia: "quase nada — a defesa aguentou, o alvo mal sente" },
  { max: 0.15, rotulo: "golpe leve", guia: "acertou, mas é ferimento pequeno; o alvo segue firme" },
  { max: 0.30, rotulo: "golpe sólido", guia: "dói de verdade e o alvo recua um passo" },
  { max: 0.50, rotulo: "golpe pesado", guia: "estrago sério, sangue, o alvo perde postura" },
  { max: 1.01, rotulo: "golpe devastador", guia: "brutal — quase o derruba de uma vez" },
];

export function severidadeDano(dano, alvoVidaMax, vidaDepois, critico) {
  if (!dano || dano <= 0) return { rotulo: "erro", guia: "o golpe não conecta — narre a esquiva, o aparo ou a defesa" };
  if (vidaDepois !== undefined && vidaDepois <= 0) {
    return { rotulo: "abate", guia: "golpe final — o alvo cai; só aqui cabe linguagem de aniquilação" };
  }
  const frac = dano / Math.max(1, alvoVidaMax || dano);
  const s = SEVERIDADES.find((x) => frac < x.max) || SEVERIDADES[SEVERIDADES.length - 1];
  return { rotulo: critico ? `${s.rotulo} (crítico)` : s.rotulo, guia: s.guia, pct: Math.round(frac * 100) };
}

/* o possessivo do percentual, no gênero do alvo (29/10, a 13.ª sessão: a
   Iara levava «10% da vida dele»). O gênero é o de `generoDoAlvo`
   (motor/envelopes-do-turno.js): "mulher" | "homem"; sem ele, o masculino
   genérico — o que a linha dizia antes. */
const DA_VIDA_DO_ALVO = Object.freeze({ mulher: "dela", homem: "dele" });

/* Linha pronta para o envelope do Mestre: número + intensidade + estado.
   `genero` (opcional) é o do alvo. */
export function linhaParaMestre(atacante, alvoNome, r, alvoVidaMax, vidaDepois, genero) {
  if (!r || r.dano <= 0) {
    const como = r && r.resultado === "desastre" ? "erro desastroso" : "errou";
    return `${atacante}→${alvoNome}: ${como}`;
  }
  const sev = severidadeDano(r.dano, alvoVidaMax, vidaDepois, r.critico);
  const estado = vidaDepois !== undefined
    ? (vidaDepois <= 0 ? "CAIU" : `de pé com ${vidaDepois}/${alvoVidaMax}`)
    : "";
  const dele = DA_VIDA_DO_ALVO[genero] || DA_VIDA_DO_ALVO.homem;
  return `${atacante}→${alvoNome}: ${r.dano} de dano = ${sev.rotulo}${sev.pct ? ` (${sev.pct}% da vida ${dele})` : ""}${estado ? `, ${estado}` : ""} [narre como: ${sev.guia}]`;
}

/* ═══════════ v7.8 — PERFIL DE COMBATE POR CLASSE (fiel ao D&D 5e) ═══════════
   No 5e, "mais ataques" NÃO é universal:
   · Marciais ganham Ataque Extra: Guerreiro 2/3/4 (nv 5/11/20); Bárbaro,
     Monge, Paladino e Patrulheiro só 2 (nv 5).
   · Ladino NUNCA ganha ataque extra — cresce por Ataque Furtivo (dados
     que aumentam a cada 2 níveis).
   · Conjuradores fazem UMA conjuração; o que cresce são os DADOS do
     truque: 2 dados no nv 5, 3 no 11, 4 no 17.
   Aqui cada classe da Taverna recebe o perfil equivalente. */
export const PERFIS_COMBATE = {
  "Guerreiro":  { tipo: "marcial",     extras: [5, 11, 20], dadoBase: 8, nota: "mestre das armas: o único que chega a 4 golpes" },
  "Monge":      { tipo: "marcial",     extras: [5],         dadoBase: 6, nota: "rajada de golpes desarmados" },
  "Caçador":    { tipo: "marcial",     extras: [5],         dadoBase: 8, nota: "disparos precisos em sequência" },
  "Engenheiro": { tipo: "marcial",     extras: [5],         dadoBase: 8, nota: "engenhocas e disparos calibrados" },
  "Ladino":     { tipo: "furtivo",     extras: [],          dadoBase: 6, nota: "um golpe só, mas com Ataque Furtivo somando dados" },
  "Mago":       { tipo: "conjurador",  extras: [],          dadoBase: 10, nota: "uma conjuração; os dados do truque crescem" },
  "Feiticeiro": { tipo: "conjurador",  extras: [],          dadoBase: 10, nota: "magia bruta: dados crescentes" },
  "Bruxo":      { tipo: "conjurador",  extras: [],          dadoBase: 10, nota: "explosão mística: feixes que se multiplicam" },
  "Druida":     { tipo: "conjurador",  extras: [],          dadoBase: 8,  nota: "poder natural crescente" },
  "Invocador":  { tipo: "conjurador",  extras: [],          dadoBase: 8,  nota: "conjura e comanda: as invocações agem à parte" },
  "Clérigo":    { tipo: "misto",       extras: [5],         dadoBase: 8,  nota: "guerreiro sagrado: dois golpes ou uma prece" },
  "Bardo":      { tipo: "misto",       extras: [6],         dadoBase: 6,  nota: "lâmina e canção" },
};
export function perfilCombate(classe) {
  return PERFIS_COMBATE[classe] || { tipo: "marcial", extras: [5], dadoBase: 8, nota: "" };
}

/* Quantos ATAQUES o herói faz por turno (marciais e mistos). */
export function ataquesPorTurno(classe, nivel) {
  const p = perfilCombate(classe);
  if (p.tipo === "conjurador" || p.tipo === "furtivo") return 1;
  return 1 + (p.extras || []).filter((n) => (nivel || 1) >= n).length;
}

/* ---------------- OS DOIS EIXOS DE PROGRESSÃO (v9.54) ----------------
   Quantos DADOS de dano a conjuração/golpe carrega.

   Aqui morava a doença que esvaziava o jogo no segundo tempo: OS DOIS
   EIXOS PASSAVAM PELA MESMA PORTA. Quem não ganhava o terceiro e o quarto
   ataque também não ganhava dado maior — e como só o Guerreiro ganha o
   terceiro e o quarto, cinco classes paravam de crescer no nível 5.

   Medido antes do conserto, o vão entre um ganho e o seguinte:

     Monge, Caçador, Engenheiro, Clérigo   5 → 20   quinze níveis
     Bardo                                 6 → 20   quatorze níveis
     Guerreiro                            11 → 20   nove níveis
     Conjuradores                          5 → 11   seis níveis
     Ladino                                          dois níveis

   Um Monge nível 20 batia como um nível 5 enquanto o Ladino ao lado dele
   triplicava. Quinze níveis é mais da metade da campanha inteira sem que
   subir de nível signifique alguma coisa no combate.

   O conserto separa os eixos: quem NÃO chega ao terceiro ataque ganha o
   dado crescente, na mesma escada dos conjuradores (11 e 17). Quem chega
   mantém o dado — o Guerreiro é o único, e o quarto ataque no 20 é o
   maior salto isolado do jogo. Dar-lhe dado por cima faria dele outra
   coisa: não o mestre das armas, o dono do combate. */
export function dadosDeDano(classe, nivel) {
  const p = perfilCombate(classe);
  const nv = nivel || 1;
  if (p.tipo === "conjurador") return 1 + (nv >= 5 ? 1 : 0) + (nv >= 11 ? 1 : 0) + (nv >= 17 ? 1 : 0);
  if (p.tipo === "furtivo") return 1 + Math.floor(nv / 2); // Ataque Furtivo: +1 dado a cada 2 níveis
  /* três ou mais degraus de ataque extra = o eixo dele já é o número de
     golpes; nada de dado por cima */
  if ((p.extras || []).length >= 3) return 1;
  return 1 + (nv >= 11 ? 1 : 0) + (nv >= 17 ? 1 : 0);
}

/* Os níveis em que ESTA classe ganha alguma coisa no combate — os dois
   eixos juntos. Existe para a ficha poder dizer ao jogador o que vem
   pela frente, e para o teste poder provar que ninguém fica parado. */
export function marcosDaClasse(classe) {
  const marcos = [];
  for (let nv = 2; nv <= 20; nv++) {
    const ganhouAtaque = ataquesPorTurno(classe, nv) !== ataquesPorTurno(classe, nv - 1);
    const ganhouDado = dadosDeDano(classe, nv) !== dadosDeDano(classe, nv - 1);
    if (ganhouAtaque || ganhouDado) marcos.push({ nivel: nv, ataque: ganhouAtaque, dado: ganhouDado });
  }
  return marcos;
}

/* O maior número de níveis seguidos sem ganhar nada. É a régua da 3.1:
   nenhuma classe pode passar de nove, que é o vão do Guerreiro entre o
   terceiro e o quarto ataque — o único vão longo que se justifica,
   porque termina no maior salto do jogo. */
export function maiorVaoSemGanho(classe) {
  const ns = marcosDaClasse(classe).map((m) => m.nivel);
  let maior = (ns.length ? ns[0] : 21) - 1;
  for (let i = 0; i < ns.length; i++) {
    const fim = i + 1 < ns.length ? ns[i + 1] : 21;
    maior = Math.max(maior, fim - ns[i] - (i + 1 < ns.length ? 0 : 1));
  }
  return maior;
}

/* O que ainda vem: a linha que a ficha mostra para o próximo degrau. */
export function proximoGanho(classe, nivel) {
  const m = marcosDaClasse(classe).find((x) => x.nivel > (nivel || 1));
  if (!m) return null;
  const o = m.ataque && m.dado ? "mais um ataque e um dado de dano"
    : m.ataque ? "mais um ataque por turno"
    : "mais um dado de dano em cada golpe";
  return { nivel: m.nivel, texto: `no nível ${m.nivel}: ${o}` };
}

/* Resumo pronto para a ficha e para o prompt. */
export function resumoAcaoDeTurno(classe, nivel) {
  const p = perfilCombate(classe);
  const n = ataquesPorTurno(classe, nivel);
  const dd = dadosDeDano(classe, nivel);
  if (p.tipo === "conjurador") return { n: 1, dados: dd, face: p.dadoBase, texto: `1 conjuração por turno com ${dd}d${p.dadoBase} de dano`, tipo: p.tipo };
  if (p.tipo === "furtivo") return { n: 1, dados: dd, face: p.dadoBase, texto: `1 golpe por turno com ${dd}d${p.dadoBase} (Ataque Furtivo)`, tipo: p.tipo };
  /* v9.54: o dado do marcial passa a aparecer. Enquanto ele era sempre 1,
     omiti-lo era economia de tela; agora que cresce, escondê-lo seria
     esconder metade da progressão de cinco classes. */
  return { n, dados: dd, face: p.dadoBase, texto: `${n} ataque${n > 1 ? "s" : ""} por turno de ${dd}d${p.dadoBase}`, tipo: p.tipo };
}

/* ═══════════ MM6 — O ATAQUE FURTIVO É A REGRA DO 5e ═══════════
   Até aqui o Ladino somava o furtivo em TODO golpe, por classe. No 5e ele
   exige uma de duas coisas, e nenhuma desvantagem:
     · VANTAGEM no ataque (escondido, invisível, alvo cego, uma bênção);
     · ou um ALIADO de pé colado no alvo — "outro inimigo dele a 1,5 m".
   Com vantagem e desvantagem ao mesmo tempo (caído e escondido, por
   exemplo), as duas se anulam no dado E o furtivo não soma: não há
   vantagem, e há desvantagem para barrar o aliado.

   OS DADOS DO FURTIVO são os que o Ladino tem A MAIS que a base da classe:
   `dadosDeDano` dá 1 + ⌊nível/2⌋, e o 1 é o golpe de qualquer um. No
   nível 1 o furtivo desta casa vale zero dados — a regra não muda nada
   ali, e é honesto dizê-lo: o Ladino desta casa nasce com 1d6 e cresce
   pelo furtivo, como a tabela de v9.54 já escrevia.

   A MEDIDA, antes de mudar, foi feita num tabuleiro montado com as peças
   de produção (a planta, o passo, o golpe, o turno dos dois lados), com o
   Ladino de nível 5 e a sorte por semente — o instrumento mora com as
   suítes desta etapa e não é nomeado aqui, como manda a lei de que medida
   não entra no motor. O que ele achou, em uma frase por luta:
     · COM GRUPO a regra quase não morde: o grupo anda para o inimigo mais
       perto do herói (é a regra do App), e o aliado colado no alvo é o
       normal — o furtivo continua a somar em ~95–100% dos golpes, e o dano
       por luta cai 2% ou menos;
     · SOZINHO ela morde inteira: sem aliado e sem vantagem, 0% — o dano
       por luta cai ~21% e a vitória contra dois comuns cai de ~91% para
       ~61%. Uma Vida começa sem grupo, e é aí que o Ladino nasce.
   Por isso a regra não entrou sozinha: entrou com a AÇÃO ARDILOSA
   (`ESCONDIDO.comoBonus`, escondido.js) — esconder-se como ação bônus, que
   é do 5e e é o que dá ao estado escondido razão de existir. Com ela o
   Ladino sozinho esconde-se ~2,5 vezes por luta, soma o furtivo em ~40%
   dos golpes, e a queda fica em ~5% (vitória ~84%). O Ladino joga
   diferente — procura a cobertura, flanqueia — e não pior. */
export const ATAQUE_FURTIVO = {
  alcanceDoAliadoM: 1.5,
  frases: {
    vantagem: "o Ataque Furtivo soma — o golpe sai com vantagem",
    aliado: "o Ataque Furtivo soma — {quem} está colado no alvo",
    desvantagem: "o Ataque Furtivo NÃO soma — o golpe sai com desvantagem",
    anulada: "o Ataque Furtivo NÃO soma — vantagem e desvantagem se anulam",
    sozinho: "o Ataque Furtivo NÃO soma — sem vantagem e sem aliado colado no alvo",
  },
};

/* Os dados que o furtivo acrescenta a UM golpe do Ladino; zero para as
   outras classes. É a diferença que a regra liga e desliga. */
export function dadosDoFurtivo(classe, nivel) {
  if (perfilCombate(classe).tipo !== "furtivo") return 0;
  return Math.max(0, dadosDeDano(classe, nivel) - 1);
}

/* O VEREDITO, antes do dado. Recebe o mesmo que `resolverAtaque` recebe
   para o lado do dado (`vantagem`, `desvantagem`, as duas listas de
   condição, o alvo) e, para o aliado, a lista de aliados COM POSIÇÃO.
   Sem tabuleiro, só a vantagem conta — o aliado não se mede sem lugar.
   Listas nulas contam como vazias. */
export function vereditoDoFurtivo({ classe, nivel = 1, alvo = null, aliados = [], vantagem = false, desvantagem = false, condAtacante = [], condAlvo = [], tipoDano = "fisico" } = {}) {
  const dados = dadosDoFurtivo(classe, nivel);
  const F = ATAQUE_FURTIVO.frases;
  const sai = (soma, porque, quem = "") => ({ aplica: true, soma, porque, quem, dados, linha: (F[porque] || "").replace("{quem}", quem) });
  if (perfilCombate(classe).tipo !== "furtivo") return { aplica: false, soma: false, porque: "classe", quem: "", dados: 0, linha: "" };
  const f = fontesDoDado({ alvo, vantagem, desvantagem, condAtacante, condAlvo, tipoDano });
  if (f.impedido || f.intocavel) return { aplica: true, soma: false, porque: "sem_golpe", quem: "", dados, linha: "" };
  if (f.desvantagem) return sai(false, f.vantagem ? "anulada" : "desvantagem");
  if (f.vantagem) return sai(true, "vantagem");
  const posto = (e) => !!(e && e.x != null && e.y != null);
  if (posto(alvo)) {
    const colado = (Array.isArray(aliados) ? aliados : []).find((a) => a && posto(a) && !a.derrotado && !a.morrendo
      && !(a.vida != null && (Number(a.vida) || 0) <= 0)
      && !modificadoresDeCondicao(Array.isArray(a.condicoes) ? a.condicoes : []).perdeAcao
      && distanciaM(a, alvo) <= ATAQUE_FURTIVO.alcanceDoAliadoM);
    if (colado) return sai(true, "aliado", colado.nome || "um aliado");
  }
  return sai(false, "sozinho");
}

/* Dano por golpe já considerando os dados da classe.
   MM6: `opcoes.furtivo === false` tira os dados do furtivo (o veredito
   acima disse que não soma). Sem opções, soma como sempre somou — toda
   chamada antiga continua a rolar exatamente o que rolava. */
export function danoDaClasse(classe, nivel, bonusAtributo = 0, opcoes = null) {
  const p = perfilCombate(classe);
  const semFurtivo = !!(opcoes && opcoes.furtivo === false);
  const nd = dadosDeDano(classe, nivel) - (semFurtivo ? dadosDoFurtivo(classe, nivel) : 0);
  let total = 0;
  for (let i = 0; i < nd; i++) total += d(p.dadoBase);
  return Math.max(1, total + bonusAtributo);
}

/* MULTIATAQUE DE INIMIGOS: elites e lendários agem mais de uma vez (como o
   Multiattack dos monstros no 5e), proporcional à ameaça. */
export function ataquesDoInimigo(ameaca, nivelInimigo) {
  if (ameaca === "lendario") return (nivelInimigo || 1) >= 12 ? 3 : 2;
  if (ameaca === "elite") return 2;
  return 1;
}

/* ═══════════ v8.9 — ECONOMIA DE AÇÃO (5e) ═══════════
   O que faltava para o combate ser fiel: ORDEM de turno rolada por
   iniciativa, AÇÃO BÔNUS e REAÇÃO como recursos separados (uma de
   cada por rodada) e CONCENTRAÇÃO, que quebra quando você apanha. */

/* INICIATIVA: d20 + Destreza. Empate desempata pelo modificador. */
export function rolarIniciativa(combatentes, sorte = null) { return comSorte(sorte, () => {
  return (combatentes || []).map((c) => {
    const mod = c.modDestreza || 0;
    const rolo = d(20);
    return { ...c, iniciativa: rolo + mod, rolo, mod };
  }).sort((a, b) => (b.iniciativa - a.iniciativa) || (b.mod - a.mod) || (sorteDaCasa() - 0.5));
  });
}

export function resumoIniciativa(ordem) {
  return (ordem || []).map((c, i) => `${i + 1}º ${c.nome} (${c.iniciativa})`).join(" · ");
}

/* A ORDEM QUE DE FATO SE JOGA (pacote N, 03/12, a 23.ª sessão). A linha 🎲
   da abertura mostrava «1º Zumbi (14) · 2º Doran (9)…» rolado com d20 e a
   nota mandava o Narrador «respeitar essa ordem» — mas o turno é jogado
   sempre do mesmo jeito: o herói age, e o mundo responde na mesma batida,
   primeiro os inimigos (pela ordem da lista da luta, `turnoDosInimigos`) e
   depois o grupo (pela ordem do grupo, `turnoDosCompanheiros`). É a mesma
   ordem que a fila da tela já desenha (vez-na-mesa.js#filaDaRodada). Na
   B14 a linha disse «Zumbi primeiro» e o jogador agiu primeiro.
   A rolagem não decide nada (nem a surpresa do encontro, que só soma ao
   d20): por isso deixa de aparecer como dado, e a tela e a nota dizem a
   ordem jogada, sem número. `combate.ordem` continua guardado como era (o
   save não muda), para o dia em que a iniciativa de verdade nascer.
     ordemJogada(pers, inimigos) → [{ nome, lado: "heroi"|"inimigo"|"aliado" }] */
export const ORDEM_JOGADA = Object.freeze({
  linha: "⚔ Ordem de cada rodada: ",
  junta: " → ",
  nota: Object.freeze(["[ORDEM DA RODADA — do sistema] Em cada rodada: ", ". O herói age primeiro; depois os inimigos; por fim o grupo. Narre quem age nessa ordem."]),
});
export function ordemJogada(pers, inimigos) {
  const p = pers && typeof pers === "object" ? pers : {};
  const nome = (x) => (x && typeof x === "object" && typeof x.nome === "string" && x.nome ? x.nome : "");
  const fora = (x) => !!(x && (x.derrotado || (x.vida != null && Number(x.vida) <= 0)));
  return [
    ...(nome(p) ? [{ nome: p.nome, lado: "heroi" }] : []),
    ...(Array.isArray(inimigos) ? inimigos : []).filter((e) => nome(e) && !fora(e)).map((e) => ({ nome: e.nome, lado: "inimigo" })),
    ...(Array.isArray(p.grupo) ? p.grupo : []).filter((g) => nome(g) && !fora(g)).map((g) => ({ nome: g.nome, lado: "aliado" })),
  ];
}
export function linhaDaOrdemJogada(ordem) {
  const l = (Array.isArray(ordem) ? ordem : []).map((c) => c && c.nome).filter(Boolean);
  return l.length ? `${ORDEM_JOGADA.linha}${l.join(ORDEM_JOGADA.junta)}` : "";
}
export function notaDaOrdemJogada(ordem) {
  const l = (Array.isArray(ordem) ? ordem : []).map((c) => c && c.nome).filter(Boolean);
  return l.length ? `${ORDEM_JOGADA.nota[0]}${l.join(ORDEM_JOGADA.junta)}${ORDEM_JOGADA.nota[1]}` : "";
}

/* RECURSOS DO TURNO: ação, ação bônus e reação. Reação repõe no início
   da SUA vez; ação e bônus repõem a cada turno seu. */
export function novosRecursos() {
  return { acao: true, bonus: true, reacao: true, movimento: true };
}
export function gastarRecurso(rec, tipo) {
  const r = { ...novosRecursos(), ...(rec || {}) };
  if (!r[tipo]) return { rec: r, ok: false };
  r[tipo] = false;
  return { rec: r, ok: true };
}

/* AÇÕES BÔNUS típicas por classe (5e) — o que a classe pode fazer
   "de graça" no mesmo turno, além da ação principal.

   v9.54: AS DESCRIÇÕES PASSAM A DIZER O QUE O SISTEMA FAZ. O que este
   catálogo concede é UMA COISA SÓ: um segundo movimento na rodada, gasto
   numa habilidade. Ele não dava dois socos ao monge ("dois ataques
   desarmados extras"), não dava um dado a ninguém ("um dado de bônus a um
   aliado") e não entrava em fúria — a fúria porque "Bárbaro" nunca foi uma
   classe desta casa, e a entrada inteira era código morto que só servia
   para o dia em que alguém a lesse e acreditasse.

   Quem ficou de fora ficou de propósito: Mago, Bruxo, Caçador, Engenheiro
   e Invocador agem uma vez por rodada. Uma segunda ação é a alavanca de
   poder mais forte que este combate tem — mais que dano, mais que defesa —
   e distribuí-la para tapar buraco de progressão seria pagar a dívida
   errada com a moeda mais cara. */
export const ACOES_BONUS = {
  "Guerreiro": [{ id: "surto", nome: "Surto de Ação", desc: "Uma técnica a mais neste turno, no fôlego que sobra.", nivel: 2 }],
  "Ladino":    [{ id: "disparada", nome: "Ação Ardilosa", desc: "Uma habilidade a mais neste turno — sumir, disparar, escapar.", nivel: 2 }],
  "Monge":     [{ id: "rajada", nome: "Rajada de Golpes", desc: "Uma habilidade a mais neste turno: o corpo emenda um gesto no outro.", nivel: 1 }],
  "Bardo":     [{ id: "inspiracao", nome: "Inspiração de Bardo", desc: "Uma habilidade a mais neste turno, cantada por cima da anterior.", nivel: 1 }],
  "Feiticeiro":[{ id: "metamagia", nome: "Metamagia Rápida", desc: "Uma segunda conjuração neste turno.", nivel: 3 }],
  "Clérigo":   [{ id: "bencao", nome: "Prece Rápida", desc: "Uma prece a mais neste turno, curta o bastante para caber.", nivel: 2 }],
  "Druida":    [{ id: "forma", nome: "Forma Selvagem", desc: "Uma habilidade a mais neste turno, com o corpo já mudando.", nivel: 2 }],
};
export function acoesBonusDe(classe, nivel) {
  return (ACOES_BONUS[classe] || []).filter((a) => (nivel || 1) >= a.nivel);
}

/* ---------------- ATAQUE DE OPORTUNIDADE (v9.14) ----------------
   A função abaixo existia desde a v8 e nunca foi chamada por ninguém: a
   regra estava escrita no prompt do Mestre ("ataque de oportunidade é
   REAÇÃO") sem uma linha de código atrás. Na prática, sair de perto de um
   inimigo era de graça — dos dois lados.

   Agora vale nos dois sentidos, que é o que torna a regra interessante:
   recuar CUSTA, e por isso vira decisão; e o inimigo ferido que corre
   também expõe as costas. */
/* `desvantagem` nas opções soma-se à da invisibilidade: é por onde o
   disparo nas costas de quem foge (fuga.js) entra com a distância longa. */
export function ataqueDeOportunidade(atacante, alvo, bonusAtaque, danoBase, { ehAtacanteInimigo = false, tipoDano, desvantagem = false, rolar } = {}) {
  return resolverAtaque({
    atacante: atacante.nome || atacante, alvo, ehAtacanteInimigo,
    bonusAtaque, danoBase, condAtacante: atacante.condicoes || [], condAlvo: alvo.condicoes || [],
    tipoDano, resistAlvo: resistenciasEquipadas(alvo),
    /* v9.45: acertar quem não se vê é difícil. Vale para o ataque de
       oportunidade porque é exatamente aqui que a invisibilidade deveria
       salvar o herói que decide sair de perto. */
    desvantagem: estaInvisivel(alvo) || desvantagem === true,
    rolar,
  });
}

/* O jogador anunciou que vai sair de perto? Recuar ordenado ("desengajo")
   NÃO conta — no 5e é justamente a ação de Desengajar que evita o golpe. */
const RETIRADA = /\b(recuo|recuar|me afasto|afasto-me|me distancio|fujo|fugir|bato em retirada|dou meia.volta|saio de perto|corro para (fora|longe)|volto correndo)\b/;
const DESENGAJA = /\b(desengaj|com cuidado|sem dar as costas|passo a passo|de guarda erguida|protegendo a retirada)\b/;
export function ehRetirada(texto) {
  const t = String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return RETIRADA.test(t) && !pedeDesengajar(t);
}

/* A outra metade da mesma pergunta, exposta porque a FUGA (fuga.js) precisa
   dela sozinha: quem sai da luta "de guarda erguida" troca o golpe livre por
   meio caminho. Uma lista só de frases de cuidado, lida pelos dois — duas
   listas seriam duas respostas para "ele desengajou?". A normalização é
   idempotente, então `ehRetirada` pode passar o texto já normalizado. */
export function pedeDesengajar(texto) {
  return DESENGAJA.test(String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}

/* O bônus de um inimigo contra o jogador: a ameaça, mais o degrau divino
   de um contra o do outro. Uma conta só, lida por quem ROLA o golpe
   (`oportunidadesContraOJogador`) e por quem mostra a CHANCE dele antes
   do clique (fuga.js) — se fossem duas, a chance mentiria no dia em que
   uma mudasse. */
export function bonusContraOJogador(inim, gdJogador = 0) {
  const e = inim && typeof inim === "object" ? inim : {};
  return bonusDeAmeaca(e.ameaca) + 2 * ((Number(e.gd) || 0) - (Number(gdJogador) || 0));
}

/* Cada inimigo de pé leva UM golpe livre em quem está saindo. É reação:
   um por inimigo, independente de quantos ataques ele tenha na rodada.
   `opcoes.rolar`: a sorte semeada (ver `d`). Sem ela, a sorte da casa. */
export function oportunidadesContraOJogador(inimigos, jogador, gdJogador = 0, opcoes) {
  const rolar = opcoes && typeof opcoes.rolar === "function" ? opcoes.rolar : undefined;
  return (inimigos || []).filter((e) => !e.derrotado && (e.vida || 0) > 0).map((inim) => {
    const perfil = perfilDe(inim);
    const r = ataqueDeOportunidade(inim, jogador,
      bonusContraOJogador(inim, gdJogador),
      danoDe(inim, true, rolar), { ehAtacanteInimigo: true, tipoDano: perfil.ataque, rolar });
    return { inimigo: inim.nome, r };
  });
}

/* O outro lado: quem está muito ferido tenta sair da luta. Chefe não foge —
   um lendário que dá as costas estragaria a cena que ele mesmo é. */
export const LIMIAR_FUGA = 0.2;
export function querFugir(inimigo, { sorte = sorteDaCasa } = {}) {
  if (!inimigo || inimigo.derrotado || (inimigo.vida || 0) <= 0) return false;
  if (inimigo.ameaca === "lendario" || inimigo.chefe) return false;
  const frac = (inimigo.vida || 0) / (inimigo.vidaMax || 1);
  if (frac > LIMIAR_FUGA) return false;
  return sorte() < (inimigo.ameaca === "elite" ? 0.25 : 0.5);
}

/* CONCENTRAÇÃO: uma magia por vez; apanhar exige resistência de Vigor
   com CD 10 ou metade do dano, o que for maior.

   v9.235 (C2): os dois números da CD saíram do meio da conta e viraram
   tabela. Não é cosmética: a frase que o jogador lê agora CARREGA a CD, e
   uma dificuldade escrita à mão dentro de um `Math.max` é uma dificuldade
   que a suíte só consegue provar copiando o número — quando as duas cópias
   divergirem, o texto mente sobre a própria regra e nada acusa. */
export const RESISTENCIA_DA_CONCENTRACAO = { cdMinima: 10, divisorDoDano: 2 };

/* O terceiro argumento é o NOME DA MAGIA e é opcional de propósito: quem já
   chamava com dois continua certo, e sem ele a voz de mundo diz "o que ele
   segurava" — save velho guarda efeito sem nome, e a cena não pode imprimir
   `undefined` nem estourar por causa disso. */
export function testeConcentracao(dano, modVigor, nomeDaMagia) {
  const T = RESISTENCIA_DA_CONCENTRACAO;
  const cd = Math.max(T.cdMinima, Math.floor((dano || 0) / T.divisorDoDano));
  const rolo = d(20) + (modVigor || 0);
  const manteve = rolo >= cd;
  /* só STRING vira nome. `String(x)` aceitaria o lixo e imprimiria
     "[object Object]" no meio da cena — o mesmo recuo que `absorverDano` faz
     com `|| "o abrigo"`, mas fechado também contra o que não é texto. */
  const magia = (typeof nomeDaMagia === "string" ? nomeDaMagia.trim() : "") || "o que ele segurava";
  return {
    cd, rolo, manteve,
    /* `texto` é VOZ DE DEPURAÇÃO e continua exatamente como nasceu: é o que a
       linha 🎲 imprime para quem pediu para ver as rolagens. Não é a frase da
       cena, e não deve virar uma. */
    texto: `Concentração: d20+${modVigor || 0}=${rolo} vs CD ${cd} → ${manteve ? "mantida" : "QUEBRADA"}`,
    /* `linha` é a irmã da de `absorverDano` (efeitos.js): voz de mundo, sem o
       nome do mecanismo, e nasce SÓ NA QUEDA — uma linha a cada golpe aguentado
       seria ruído, e quem quer ver o teste mantido já tem a 🎲. Os dois números
       entram porque o jogador pagou PM e um turno pela magia: perder sem ler o
       que a derrubou é perder duas vezes. */
    linha: manteve ? "" : `💢 ${magia} escapa dos dedos — o corpo aguentou ${rolo}, e era preciso ${cd}.`,
  };
}

export const ECONOMIA_ACAO_PROMPT = `ECONOMIA DE AÇÃO (5e — o sistema controla, você narra): cada combatente tem por rodada UMA ação, UMA ação bônus (só se a classe conceder), UMA reação e seu movimento. A ordem dos turnos é a que o sistema diz (herói, inimigos, grupo) — respeite-a na narração (não faça um inimigo agir fora da vez dele). Ataque de oportunidade é REAÇÃO: só acontece quando alguém sai do alcance, e só uma vez por rodada. CONCENTRAÇÃO: um conjurador mantém no máximo UMA magia de duração por vez; se ele apanhar, o sistema testa e pode quebrar — quando quebrar, narre o efeito se desfazendo na hora.`;
