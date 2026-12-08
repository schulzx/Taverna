/* ============================================================
   AS QUESTS E O VILÃO NO TURNO, NO MOTOR (08/11/2026, Fase BQ · BQ7)
   — src/motor/quests-do-turno.js

   A BQ4 deu a quest (biblioteca-de-quests.js: abrir, avançar, escolher, a
   vista), a BQ5 o vilão (plano-do-vilao.js: o relógio, as camadas, as
   reações, o fim, a linha da pauta) e a BQ6 o esqueleto que os liga num
   mundo novo (esqueleto.js). Esta peça é QUEM OS FAZ ANDAR TURNO A TURNO,
   e mora no motor pela razão do livro de factos (motor/livro-do-turno.js,
   o precedente): o replay (sessao.js) e o servidor têm de produzir a MESMA
   história que o App, turno a turno. Uma quest que só o App avançasse
   seria um campo do save que nenhum passo do replay reproduz.

   SÓ NOS MUNDOS NOVOS. Tudo aqui começa por `espinha.esqueleto`: sem ele
   (todas as campanhas que já existem), cada função devolve null ou o vazio
   e NADA muda — byte a byte, provado em testes/teste-bq7-motor.mjs. A
   decisão é da pessoa (§8 da planta): as campanhas em curso não mudam de
   história.

   ONDE MORA: `espinha.quests` (a catraca é `garantirQuestsDaEspinha`). Não
   é um campo novo do save à cabeça — `quests` já é o campo das missões da
   era antiga (estado.js), e a espinha já leva o esqueleto e o registo do
   vilão: as três coisas da mesma história ficam juntas, e o save, o load,
   a sala e o replay levam-nas sem uma linha a mais. Aditivo: a versão
   antiga não o lê, e `garantirEspinha` (saga.js) deixa-o passar.

     espinha.quests = {
       v,          a forma (QUESTS_DO_TURNO.v)
       atos,       os atos cujas quests já se abriram (uma vez cada)
       registos,   os registos da BQ4, pela ordem em que abriram
       fora,       [{ id, ato, dia }] as que não nasceram (a primeira etapa
                   já estava feita: `abrirQuest` recusa, §6) — o ato delas
                   vive dos marcos antigos, como o ato sem quest
       aplicadas,  { id: n } quantas consequências de cada registo já se
                   aplicaram (a lista do registo só cresce)
       pesadas,    as do tipo 1 que já pesaram no arco (uma vez cada)
       passos,     os passos do plano dele já anunciados como cumpridos
       premissas,  o que as quests deixavam («tipo:papel», o efeito `deixa`)
                   até à TE2 (09/11), que tirou o efeito: ninguém o lia.
                   O campo fica, para o save que já o tem; nada novo entra
       desfecho,   { id, dia } o fim do vilão, quando o confronto decidiu
       fim,        o dia em que o relógio dele chegou ao fim (o tom muda)
       espera      [{ id, ato, desde }] (TE5, 09/11) as do coração cuja janela
                   já abriu e cujo pressuposto do jogo ainda não vale — o
                   portão da abertura; `desde`: o dia em que começaram a esperar
       pagas       [{ quest, estado, temperatura, confronto?, itens }] (TE9) o
                   histórico das pagas, pela ordem: o orçamento da campanha e
                   o despertar do artefacto leem-no (ESPOLIO_NO_TURNO)
       anuncio     { linhas, feito } (TE9) o que o turno seguinte leva à pauta
                   e o trinco do `feito` do Narrador; vive um turno só
     }
     Em `aplicadas` mora também a chave de cada paga («espolio:<quest>»).

   O PORTÃO DA ABERTURA (09/11/2026, Fase TE · TE5). Uma quest do coração
   pode pressupor o que só o jogo garante — *O Morto Que Voltou a Casa*
   conta o que o companheiro disse «no primeiro dia»; isso só é verdade
   depois de dias de estrada e de alguma confiança (a convivência e a
   afeição, PRESSUPOSTOS `garante: "abertura"`). Medido com o esqueleto
   da TE4: 360 de 1000 campanhas abriam uma destas no turno 0. Agora a
   quest ESPERA: não tem registo — logo não aparece no Diário, nas escolhas
   nem na pauta, e o Narrador não sabe dela — até cada um desses
   pressupostos valer (`avaliarCondicao` com os papéis do esqueleto), e só
   então abre, com o dia de hoje. NINGUÉM FICA PRESO: ao fim de
   PORTAO_DA_ABERTURA.esperaMaxima dias, a planta (§1.3) manda que «dê
   lugar ao seguinte da mesma janela» — ela sai para `fora`, e abre a
   reserva que o esqueleto lhe guardou (reservaDoCoracao, esqueleto.js),
   que não espera por nada. Sem reserva, a janela fica sem coração, como
   o tipo 2 sem par sempre ficou. O tipo 1 nunca espera (um ato não fica
   sem enredo; validarQuest já o recusa). Só toca quests ainda não
   abertas: a que já abriu numa campanha em curso segue.

   AS PEÇAS, todas puras, todas sobre o ESTADO (a forma do save):

     oTurnoDasQuests(estado, { mundo }) → null | { estado, efeitos, notas, linhas }
       O fim do turno, DEPOIS de o livro de factos estar escrito — também o
       que o Cronista anotou (a conversa do turno fecha a etapa NESTE turno,
       não no seguinte): abre as quests do ato (as de um ato só abrem uma
       vez), avança cada uma, aplica as consequências que são do estado que
       o motor já escreve, faz o arco virar quando a quest do ato fecha
       (PESO_DA_QUEST, historia.js), e anda com o vilão — o relógio, a
       camada (uma por chamada), as reações, o fim. `estado` devolve só os
       campos que mudaram (espinha, saber, historia, personagem, npcs, e
       factos — o favor e o QUEM É que as quests deixam, 09/11);
       `efeitos` o que só a tela sabe aplicar (a forma está abaixo, em
       EFEITOS PARA A TELA); `notas` o que vai ao Narrador no turno seguinte
       (o `nota` do App, `notaComOTurno`); `linhas` o relato.
       Chamá-lo duas vezes sobre o mesmo estado não aplica nada duas vezes.
       TE9: e os espólios (ESPOLIO_NO_TURNO) — `estado` leva também o
       `chao` quando cai alguma coisa, e `opcoes.feitoDoTurno` ({ grau,
       nivel }: o `feito` que o aplicar deste turno já pagou, e o nível de
       antes dele) desconta-se da paga.
       09/11: e `achados` — [achado] os achados deste turno (o do caminho, o
       escondido, o extra da sombra), só quando há algum: o chip do recibo
       (chipDoAchado, espolio-na-tela.js) lê-os daqui, já com o que deram.
       E a LENDA (7f): cada feito marcante do turno grava uma linha nas peças
       com nome que o herói traz no corpo (gravarNaLenda, espolios.js).

     aMesaDasQuests(estado, { mundo, cena }) → null | { comQuest, passo, mao, naoPode, favor, espolio }
       O que o Narrador recebe, pela pauta (motor/pauta-do-turno.js, secção
       `momento`): «O PASSO» (a etapa de agora em frase de mundo, e uma
       coisa que falta — nunca as soluções todas, §7) NO LUGAR da batida da
       espinha, quando o ato tem quest (`comQuest`); e «A MÃO DELE AQUI»
       (`oVilaoNaPauta`, filtrada pela camada) NO LUGAR da marca do relógio
       do fio, em todo o mundo novo. Os vetos vão em `naoPode`. E (09/11)
       `favor`: quando o herói está num lugar que lhe deve um favor (o
       livro de factos, o efeito «favor»), a linha que o diz — vai em O QUE VOLTA.
       E (TE9) `espolio`: as linhas «O QUE O HERÓI LEVA / ACHOU» do turno
       anterior (o anúncio), para o MOMENTO, com o veto delas em `naoPode`.

     missoesDasQuests(estado, { mundo }) → [missão]
       A projeção de cada quest para o Diário (`missaoDaQuest`), que não se
       guarda: a tela junta-a às missões dela. 09/11 (decisão 5 da pessoa, a
       carta de costas): a quest aberta que pode pagar uma peça leva
       `podePagar` — o degrau máximo (raridadeQuePodePagar, espolios.js), e
       só o degrau: nunca o caminho nem a peça de cada um.

     escolhasDasQuests(estado, { mundo }) → [{ quest, titulo, chave, etapa, opcoes }]
       As escolhas abertas agora, com o veredito (`vereditoDaEscolha`: os
       dois lados e o preço), para a tela as mostrar ANTES do clique.

     escolherNaQuestDoEstado(estado, quest, chave, opcao, { mundo })
       → null (recusada) | o mesmo que oTurnoDasQuests
       O clique: a escolha entra no registo (`escolherNaQuest`) e o resto
       corre como num fim de turno — o preço sai da bolsa já ali.

     oVilaoDasQuests(estado, { mundo }) → null | o cartaz da sombra do
       Diário (`oVilaoNoDiario`), só com o que a camada deixa.
     verAsReviravoltas(estado) → null | { espinha } — o Diário abriu: as
       reviravoltas ficam lidas (`vistaEm`).
     aEscolhaDaFrase(frase, escolhas) → null | { quest, chave, opcao } — a
       frase escrita que é uma das cartas abertas.

   EFEITOS PARA A TELA — o que o motor não aplica, porque mora em órgãos do
   App (os relógios, o grupo, a base, o mapa). Cada um diz o que pede ao
   órgão em motor/efeitos-da-quest.js (oQueOEfeitoPede). A forma:
     { tipo, quest, n?, alvo?, laco?, situacao?, linha?, cidade? }
       tipo ∈ dia · relogio_regional · afeicao · vinculo · marco · situacao
              · morte (os de EFEITOS_DA_QUEST que não estão em
              QUESTS_DO_TURNO.aplica);
       alvo = { nome, id, cidade?, chave? } — o papel já resolvido;
       cidade — a do ato da quest (o relógio da região).
     { tipo: "passo_do_plano", n, dia, muda: [EFEITOS_DO_PLANO], lugar, alvo?, obra? }
       lugar — o sítio do passo (`passo_N` do registo dele, que o esqueleto
       põe); alvo — o que ele mira no que o herói ama (escolherAlvo, vilao.js:
       { campo, nome, comoDoi }), só quando já sabe do herói; obra — o que
       fica no mundo (sem dono), que também vai ao Narrador como facto longe.
     { tipo: "fim_do_plano", efeitos, tom, tenentesAMais, dia, frase }
     { tipo: "desfecho_do_vilao", id, depois }
     { tipo: "reacao_do_vilao", id, resposta?, leitura? }   (só as que pedem
       uma resposta ou uma leitura do antagonista.js)
     { tipo: "remontarPrompt" }   (o arco virou)
     { tipo: "espolio", quest, titulo, paga }   (TE9: a paga JÁ APLICADA —
       `paga.xp` é o que entrou, com `xpDoFeito` o que o feito do turno já
       tinha dado; a tela mostra-a por revelacaoDoEspolio, TE10)
   ============================================================ */
import { garantirEsqueleto, questsDoAto, reservaDoCoracao, papeisDePe } from "../esqueleto.js";
import { questPorId, abrirQuest, avancarQuest, estadoDaQuest, vereditoDaEscolha, escolherNaQuest, osMortosDaLuta, missaoDaQuest, EFEITOS_DA_QUEST, PRESSUPOSTOS, PAPEIS_DA_QUEST, aGenteNoLugar } from "../biblioteca-de-quests.js";
import { fichaDoVilao, relogioDoPlano, camadaDoVilao, reagirAoHeroi, desfechoDoVilao, oVilaoNaPauta, oVilaoNoDiario, garantirRegistroDoVilao } from "../plano-do-vilao.js";
import { garantirHistoria, marcoDaQuest, virarEtapa, envelopeDeVirada, PESO_DA_QUEST } from "../historia.js";
import { chegouAteEle } from "../antagonista.js";
import { diasDoPasso, FASES } from "../vilao.js";
import { firmarLaco, romperLaco } from "../npcs.js";
import { anotarTurno, favoresDoLivro, comOMarco } from "../livro-de-factos.js";
import { avaliarCondicao, resolverPapeis, COMBINADORES } from "../condicoes-da-quest.js";
import { oCaminhoAlcancavel } from "../o-caminho-alcancavel.js";
import { pagaDaQuest, achadosDaEtapa, achadoEscondido, despertarArtefacto, espolioNaPauta, raridadeQuePodePagar, gravarNaLenda, RELIQUIA_DO_CONFRONTO, LINHA_DO_ESPOLIO } from "../espolios.js";
import { reliquiaNoNivel } from "../relicas.js";
import { porNoChao, varrerSeMudou, achadoDeEquipamento, achadoDeConsumivel } from "../chao.js";
import { consumivelPorId } from "../pocoes.js";
import { aplicarNivel } from "../regras-jogo.js";
import { xpDoFeito, grauValido } from "../juiz.js";
import { cenaDoChao } from "./antes-do-mestre.js";
import { comOAcompanhante, semOsAcompanhantesDe, osQueAcompanham, comOLugarDeQuemFica, quemJaNaoEPedido, O_ACOMPANHANTE } from "../o-acompanhante.js";
import { aFraseNega } from "./a-quest-ate-o-fim.js";
import { osLugaresDaGenteDaQuest } from "../quem-esta-aqui.js";

/* ---------------- OS ESPÓLIOS NO TURNO (09/11/2026, Fase TE · TE9) ----------------
   A TE6 deu a conta (espolios.js: a paga do fecho, os achados da etapa, o
   escondido que espera, o artefacto que cresce, a linha da pauta) e não
   aplicava nada. Esta peça APLICA-A, aqui no motor e não no App, pela razão
   de sempre (o livro de factos, as quests): o replay (sessao.js) e o
   servidor têm de pagar O MESMO, no mesmo turno, que o jogo pagou.

   O QUE ACONTECE NO FIM DO TURNO, nos mundos novos:
     · a etapa que fechou por um ramo deixa o achado do sítio (achadosDaEtapa);
     · a quest aberta guarda o escondido até fechar (decisão da pessoa,
       09/11): o turno em que o herói lá está, ele cai (achadoEscondido);
     · a quest que fecha NESTE turno paga (pagaDaQuest): o XP e as moedas
       entram na ficha (aplicarNivel), as peças caem no chão (porNoChao, o
       espólio da luta — quem se baixa é o herói), o favor vai ao livro;
     · o artefacto que o herói tem acorda quando a campanha o pede
       (despertarArtefacto: a quest quente concluída depois dele, o
       confronto, os níveis) — no corpo, na mochila e no chão.

   NUNCA DUAS VEZES, por três trincos, e qualquer um basta: (1) só paga a
   quest que fecha NESTE turno (aberta antes, fechada agora) — a que fechou
   antes da TE9 não paga para trás (§3 da planta); (2) a chave da paga
   (`paga.chave`, «espolio:<quest>») mora em `aplicadas`; (3) o registo leva
   `espolio.pago`. A versão anterior (v9.630) deita fora de `aplicadas` a
   chave com dois pontos — o trinco 3 (garantirRegisto já o preserva desde a
   TE6) e o 1 seguram-na sozinhos.

   A PAGA SUBSTITUI O `feito` DO NARRADOR. O `feito` do turno do fecho já foi
   pago quando o motor corre (o aplicar vem antes do Cronista): o que ele deu
   desconta-se da paga (`feitoDoTurno`, dito por quem chama), e o turno vale
   o maior dos dois, nunca a soma. E no turno SEGUINTE — o que o Narrador
   narra o fecho — o `feito` não entra (oFeitoJaPago, lido pelo aplicar). A
   espinha guarda para isso o `anuncio`: a linha da pauta e o veto, que vivem
   um turno só (o fim do turno seguinte apaga-os).

   A PAGA VAI À MOCHILA (09/11, decisão do coordenador na fiação da TE10). A
   cerimónia diz «já está na mochila», e era mentira: a TE9 punha as peças
   no chão, e o App recolhia-as ao fechar — se a cena mudasse antes, o chão
   varria-se e a paga ia com ele. Agora as peças DA PAGA entram direto na
   ficha, como entrariam pelo recolher (o equipamento na mochila, o frasco
   no inventário), e só a que não cabe vai ao chão, e o relato di-lo. Os
   ACHADOS DO CAMINHO continuam no chão: quem se baixa é o herói.
   `mochila.equipamento`: o teto de peças na mochila. O jogo não tem carga
   (nada a mede: o recolher de sempre não tem teto) — este é o do chão
   (LIMITE_CHAO, chao.js, 40), para que a paga nunca faça crescer sem fim a
   mochila de um save torto, e o excedente tenha para onde ir. Com a mochila
   de quem joga, não morde.
   `chave`: o começo da chave da paga (a suíte prova que é o de espolios.js);
   `pagas`: o teto do histórico que o orçamento da campanha lê (contar,
   espolios.js) e o despertar conta; `anuncio`: quantas linhas vão à pauta;
   `linhas`: o relato que o jogador lê. */
export const ESPOLIO_NO_TURNO = Object.freeze({
  chave: "espolio:",
  pagas: 32,
  anuncio: Object.freeze({ linhas: 2 }),
  mochila: Object.freeze({ equipamento: 40 }),
  linhas: Object.freeze({
    paga: "✦ O que «{titulo}» deixa: {partes}",
    xp: "+{n} XP",
    moedas: "+{n} moedas",
    naMochila: "{nome} (na mochila)",
    noChao: "{nome} (no chão: a mochila já não leva mais)",
    achado: "✧ {diz}{ganho}",
    ganhoMoedas: " — +{n} moedas",
    ganhoItem: " — {nome}, no chão",
    nivel: "✦ NÍVEL {n} ALCANÇADO!",
    desperto: "✦ {nome} desperta: um segundo poder responde",
    exaltado: "✦ {nome} exalta-se: o gesto abre-se, uma vez por dia",
  }),
});

/* ---------------- O PORTÃO DA ABERTURA (TE5) ----------------
   `garante`: os pressupostos (PRESSUPOSTOS, biblioteca-de-quests.js) que o
   portão julga em jogo — os que o esqueleto não garante por construção.
   `esperaMaxima`: os dias que uma quest do coração espera antes de dar
   lugar à reserva — uma semana de estrada, mais do dobro da convivência
   mais longa que o acervo pede (3 dias; a suíte trava a folga), para que a
   espera só acabe quando a condição já não vem por si. `teto`: quantas
   esperas o save guarda (são no máximo as do coração, ESQUELETO.coracao). */
export const PORTAO_DA_ABERTURA = Object.freeze({ garante: "abertura", esperaMaxima: 7, teto: 4 });

/* ---------------- OS NÚMEROS E AS FRASES (se é número, é tabela) ----------------
   `aplica`: as consequências que o motor aplica, porque o estado delas é
   dele (a bolsa, o livro do vilão, o relógio do vilão, as premissas, o
   registo da gente, e — 09/11 — o livro de factos: o favor que um lugar
   fica a dever e a linha durável do QUEM É, que nenhum órgão guardava e
   agora o livro guarda, para o replay as reproduzir); as outras de
   EFEITOS_DA_QUEST vão à tela. (As premissas já não entram: o efeito
   `deixa` saiu na TE2; o teto delas guarda só o que um save antigo traz.)
   `avisa`: a linha que entra no livro DELE quando uma quest o avisa — a
   fonte `marca` tem certeza 3 (antagonista.js), e é com ela que o plano
   passa a mirar no que o herói ama (RITMO_DO_PLANO.certezaQueMira).
   `relogioDoFio`: quantos passos do corpo dele (diasDoPasso) o relógio
   anda por ponto de `relogio_do_fio`. `premissas`, `fora`: tetos do save.
   `passo`: a linha «O PASSO» (§7: ≤ 220). `veto`: o que a quest guarda
   na cena em que a mão dele está. `notas`: quantas vão ao Narrador por
   turno, o teto de cada uma e a cabeça de cada espécie. `linhas`: o relato.
   `arco`: o que o arco cita da quest que o fez virar. */
export const QUESTS_DO_TURNO = Object.freeze({
  v: 1,
  aplica: Object.freeze(["moedas", "avisa_vilao", "relogio_do_fio", "laco", "rompe_laco", "aliado", "inimigo", "favor", "quem_e", "sai_da_bolsa", "acompanha"]),
  /* 14/11 (Fase QQ, Q2b): dos que o motor aplica, os que não precisam do
     registo de uma quest (papel nenhum, ficha nenhuma) — os que outra porta
     pode pedir pela mesma régua: o preço do quadro da quest
     (aplicarEfeitosNoEstado; quadro-da-quest.js, aplicarPrecoDoQuadro) */
  semQuest: Object.freeze(["moedas", "avisa_vilao", "relogio_do_fio"]),
  avisa: Object.freeze({ comOnde: "o forasteiro passou por {onde}", semOnde: "o forasteiro anda a meter-se no caminho dele", fonte: "marca", sobre: "onde" }),
  relogioDoFio: 1,
  premissas: 24,
  fora: 24,
  /* 22/11 (a décima quinta sessão, QC1): `algumIr` — numa etapa de «algum»,
     o caminho que é IR a um lugar (o predicado) é o que a tela já mostra no
     botão «Ir até…» (oRumoDaBusca, propostas-da-abertura.js); só esse vai à
     linha, e as outras soluções continuam fora (§7) */
  passo: Object.freeze({ cabeca: "O PASSO: ", teto: 220, falta: " — falta {falta}", ou: "para o passo fechar, falta ao herói {falta}", coracao: "; e, no coração, {etapa}", algumIr: Object.freeze(["esteve"]) }),
  veto: "que {quem} saia da história fora de cena — por morte, prisão ou fuga — enquanto este caminho estiver aberto",
  /* 22/11 (a décima segunda sessão): a fera abatida na luta voltou «viva» na prosa (o carroceiro, Merek) — o morto da quest aberta vai em NÃO PODE */
  /* 05/12 (Pacote AA, a 26.ª, miúdo 4): «ser tratado como vivo» saía para Brigid — o veto não sabe o gênero de quem caiu; sem gênero */
  mortoNaLuta: "{quem} aparecer, agir ou contar entre os vivos: morreu na luta",
  notas: Object.freeze({
    max: 2, doVilao: 1, teto: 360,
    facto: "[É FACTO, decidido pelo sistema — entra nesta resposta] ",
    aconteceu: "[O QUE ACONTECEU — decidido pelo sistema: narre como foi, sem o mudar] ",
    longe: "[LONGE DAQUI, SEM EU VER — é facto] ",
  }),
  linhas: Object.freeze({ etapa: "✓ {etapa}", concluida: "★ {titulo} — cumprida", falhada: "✖ {titulo} — perdida", terminada: "♥ {titulo} — chegou ao fim" }),
  arco: Object.freeze({ concluida: "concluí \"{titulo}\"", falhada: "perdi \"{titulo}\"" }),
  /* 09/11: o lugar que deve um favor ao herói, na pauta (O QUE VOLTA) quando ele lá está
     (a condição «esta_em», a régua com que o livro escreve o lugar): a frase,
     o «desde» com a quest que o deixou, e o teto */
  favor: Object.freeze({ linha: "{lugar} deve um favor ao herói{desde}: quem lá manda lembra-se, e honra-o se ele o cobrar", desde: " (desde «{titulo}»)", teto: 220 }),
  /* a frase que é uma carta (aEscolhaDaFrase): duas palavras casam quando
     partilham o começo — pelo menos `minimo` letras, e no máximo `folga`
     a menos do que a mais curta («pago» casa «pagar», «entrego» casa
     «entregar»); o verbo da carta (a primeira palavra) vale `verbo`; as
     palavras curtas e as vazias não contam.
     22/11 (a décima primeira sessão, T54, T56, T60): com a carta «Decidir o que
     se faz a Klaus» aberta, «levo uma tocha… e pago amanhã, fiado» e «pergunto a
     Ulysses se a igreja guarda algum registro de quem pagou as velas pelos da
     estrada» viraram a carta «pagar a dívida…» — o «pago»/«pagou» de uma oração
     do meio casava o verbo dela, e a frase sumiu sem resposta. O verbo da carta
     tem de ser o da frase: uma das `cabeca` primeiras palavras dela («pago a
     dívida», «decido entregar Klaus») */
  /* 04/12 (Pacote W, a 25.ª sessão, T25-a): A SITUAÇÃO DE QUEM O PASSO MANDA ENCONTRAR. A devedora que o gancho
     põe «de corrente ao tornozelo» foi narrada livre, entre cestos, com facas: a linha do passo dizia o nome e a
     figura, e nunca o que a pessoa É na quest. O rótulo do papel (`rotulo` da ficha: «quem paga uma dívida no
     Pátio do Cavalo») é texto do sistema, e entra na própria linha do passo, colado ao fim — só da gente que o
     texto do passo nomeia, nunca da do vilão escondida (o nome dela não se diz). `teto`: o pedaço; a linha
     inteira continua dentro de `passo.teto` (o cortador da pauta não cresce). {N} o primeiro nome, {R} o rótulo */
  situacao: Object.freeze({ linha: "; {N}: {R}", teto: 64, max: 1 }),
  frase: Object.freeze({ minimo: 3, folga: 2, curta: 3, verbo: 2, cabeca: 2,
    vazias: Object.freeze(["para", "com", "sem", "pela", "pelo", "pelas", "pelos", "numa", "num", "uma", "uns", "umas", "que", "quem", "onde", "como", "mais", "menos", "muito", "isto", "isso", "aquilo", "este", "esta", "esse", "essa", "dele", "dela", "seu", "sua", "meu", "minha", "teu", "tua", "frente", "todos", "fim", "até", "ate", "vou", "quero", "ainda", "mesma", "mesmo"]) }),
});

/* ---------------- A QUEST SABE ANTES DE NARRAR (04/12/2026, Pacote W, a 25.ª sessão) ----------------
   A 25.ª viu a mesma falha quatro vezes: o passo fechava DEPOIS da narração, e a prosa não sabia. A escolta
   chegou a Casa clara, a prosa narrou a chegada, e só depois vieram «✓ Entregar Ceridwen em Casa clara» e
   «★ O Salvo-Conduto — cumprida»: não houve cena de entrega nem de fim. A causa era a ordem do turno — as quests
   corriam no fim, depois do Cronista. Agora correm também ANTES da pauta, depois de o estado do turno mudar
   (o movimento, a chegada, o livro do lugar), com `antesDaPauta: true` (o anúncio do turno anterior fica: é a
   pauta deste turno que o lê). O passo que fecha nessa corrida chega ao Narrador como fato DESTE turno, na
   secção DE FATO (de ferro), por oFatoDaQuestNoTurno:
     etapa  — o passo que acabou de se cumprir (o de escuta não: o balanço já diz o que a pessoa conta);
     fim    — a quest que acabou, com o modo (a mesma palavra da linha da tela);
     teto   — a linha inteira (o DE FATO corta a 190; o pior caso mede-se em teste-a-quest-sabe-antes-de-narrar).
   {E} o passo, {T} o título, {C} cumprida | perdida | chegou ao fim */
export const O_FATO_DA_QUEST = Object.freeze({
  etapa: "acabou de se cumprir, agora: «{E}»",
  fim: "«{T}» {C}",
  modo: Object.freeze({ concluida: "chegou ao fim: cumprida", falhada: "chegou ao fim: perdida", terminada: "chegou ao fim" }),
  juntar: "; ",
  antesDoFim: ", e ",
  teto: 190,
  secao: "balanco",
});

/* ---------------- utilidades ---------------- */
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const inteiro = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : null);
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const RX_ID = /^[a-z0-9_]{1,40}$/;
const encher = (modelo, v) => String(modelo).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? String(v[k]) : m));
const J = (x) => JSON.stringify(x === undefined ? null : x);
const minuscula = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const corta = (s, n) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, "").replace(/[;,:—\s]+$/, "") + "…";
};
/* TE9: o tipo do sítio de um papel de lugar, para os achados (espolios.js,
   `tipoDoLugar`): o fim da chave que a base do mundo dá ao local
   («Cidade|templo», idDoLocal em mundo-base.js). A cidade inteira
   («cidade|nome») e o papel sem chave caem nas outras pistas de lá — o
   nome do papel, os `tipos` da ficha — e por fim no ermo. */
const tipoDoLugarDe = (nome, p) => {
  const k = String((obj(p) && (p.chave || p.id)) || "");
  const i = k.lastIndexOf("|");
  return i > 0 ? k.slice(i + 1) : null;
};
/* 09/11 (a lenda): a camada em que o nome dele já se diz (FASES, vilao.js) */
const ORDEM_DO_ROSTO = (FASES.find((x) => x.id === "rosto") || { ordem: 3 }).ordem;
/* o género de alguém pelo nome (o registo da gente, o grupo): "f", "m" ou
   "" — a mesma régua da concordância das quests (biblioteca-de-quests.js) */
const generoDaGente = (nome, E) => {
  const n = norm(nome);
  if (!n) return "";
  const gente = [...Object.values(obj(obj(E) && E.npcs) || {}), ...arr(obj(obj(E) && E.personagem) && E.personagem.grupo)];
  const x = gente.find((g) => obj(g) && norm(g.nome) === n);
  const g = norm(x && (x.genero || x.genero_pessoa));
  return /^(f|mulher|femin|ela)/.test(g) ? "f" : g ? "m" : "";
};
/* as partes cabem por ordem; a que não cabe sai inteira (a primeira fica) */
const cabe = (partes, teto) => {
  let s = "";
  partes.forEach((p, i) => { if (p && (i === 0 || (s + p).length <= teto)) s += p; });
  return corta(s, teto);
};
/* 04/12 (Pacote W, T25-a): o pedaço da situação de quem o passo nomeia — `v` a vista da quest (estadoDaQuest:
   etapaTexto, rotulos), `R` o registo (os papéis), `presentes` quem está na cena: só a pessoa À FRENTE ganha a
   situação — é no encontro que a prosa a inventava (a devedora acorrentada narrada livre), e longe dela o quem é
   quem da premissa já diz o rótulo (a bancada da quest: a linha a mais derrubava quem é quem). A gente do vilão (papel `de: "fio"`) não entra: o que ela é
   já é a alcunha do texto, e o nome dela é camada da revelação. → "" quando não há */
function aSituacaoDoPasso(v, R, presentes) {
  try {
    const S = QUESTS_DO_TURNO.situacao;
    const F = R ? questPorId(R.id) : null;
    const texto = norm(obj(v) && v.etapaTexto);
    const rot = obj(obj(v) && v.rotulos) || {};
    if (!F || !texto) return "";
    const aqui = arr(presentes).filter((x) => typeof x === "string").map((x) => norm(x).split(/[\s,]+/)[0]);
    const out = [];
    for (const [papel, d] of Object.entries(obj(F.papeis) || {})) {
      if (out.length >= S.max) break;
      const def = obj(d);
      const p = obj(obj(R.papeis) && R.papeis[papel]);
      if (!def || def.de === "fio" || !p || typeof p.nome !== "string" || typeof rot[papel] !== "string" || !rot[papel].trim()) continue;
      const N = p.nome.split(",")[0].trim();
      const prim = norm(N).split(/\s+/)[0] || "";
      if (!aqui.includes(prim)) continue;
      if (prim.length < 3 || !new RegExp(`(^|[^a-z0-9])${prim.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(texto)) continue;
      out.push(encher(S.linha, { N: N.split(/\s+/)[0], R: corta(rot[papel].trim(), S.teto) }));
    }
    return out.join("");
  } catch { return ""; }
}

/* ============================================================
   O SAVE — garantirQuestsDaEspinha(x) → a forma de `espinha.quests`
   Lixo dá a forma vazia; nunca lança. O registo de cada quest passa como
   veio (a catraca dele é a da BQ4, `avancarQuest`); só sai o que não é
   de uma quest do catálogo, e o repetido.
   ============================================================ */
export function garantirQuestsDaEspinha(x) {
  const o = obj(x) || {};
  const T = QUESTS_DO_TURNO;
  const idOk = (v) => typeof v === "string" && RX_ID.test(v);
  const vistos = new Set();
  const registos = arr(o.registos).filter((r) => {
    if (!obj(r) || !idOk(r.id) || !questPorId(r.id) || vistos.has(r.id)) return false;
    vistos.add(r.id);
    return true;
  });
  const aplicadas = {};
  /* TE9: e a chave da paga («espolio:<quest>»), que não é um id */
  const chaveOk = (k) => idOk(k) || (k.startsWith(ESPOLIO_NO_TURNO.chave) && idOk(k.slice(ESPOLIO_NO_TURNO.chave.length)));
  for (const [k, n] of Object.entries(obj(o.aplicadas) || {})) if (chaveOk(k) && inteiro(n) != null && n >= 0) aplicadas[k] = inteiro(n);
  const d = obj(o.desfecho);
  /* TE9: o histórico das pagas (o que o orçamento e o despertar leem) e o
     anúncio de um turno — campos novos, só quando existem */
  const pagas = arr(o.pagas).filter((p) => obj(p) && idOk(p.quest)).map(pagaGuardada).slice(-ESPOLIO_NO_TURNO.pagas);
  const an = obj(o.anuncio);
  const linhasDoAnuncio = an ? arr(an.linhas).filter((l) => typeof l === "string" && l.trim()).map((l) => l.slice(0, LINHA_DO_ESPOLIO.teto)).slice(0, ESPOLIO_NO_TURNO.anuncio.linhas) : [];
  const anuncio = an && (linhasDoAnuncio.length || an.feito === true)
    ? { linhas: linhasDoAnuncio, feito: an.feito === true }
    : null;
  return {
    v: T.v,
    atos: [...new Set(arr(o.atos).filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b),
    registos,
    fora: arr(o.fora).filter((f) => obj(f) && idOk(f.id))
      .map((f) => ({ id: f.id, ato: Math.max(0, inteiro(f.ato) || 0), dia: Math.max(0, inteiro(f.dia) || 0) }))
      .filter((f, i, a) => a.findIndex((y) => y.id === f.id) === i).slice(-T.fora),
    aplicadas,
    pesadas: [...new Set(arr(o.pesadas).filter(idOk))],
    passos: [...new Set(arr(o.passos).filter((n) => Number.isInteger(n) && n >= 1))].sort((a, b) => a - b),
    premissas: [...new Set(arr(o.premissas).filter((p) => typeof p === "string" && /^[a-z_]{1,24}:[a-z0-9_]{1,40}$/.test(p)))].slice(-T.premissas),
    desfecho: d && typeof d.id === "string" ? { id: d.id.slice(0, 20), dia: Math.max(0, inteiro(d.dia) || 0) } : null,
    fim: inteiro(o.fim) != null && o.fim >= 0 ? inteiro(o.fim) : null,
    /* TE5: a que espera nunca é uma que já abriu ou já ficou de fora */
    espera: arr(o.espera).filter((e) => obj(e) && idOk(e.id) && questPorId(e.id) && !vistos.has(e.id))
      .map((e) => ({ id: e.id, ato: Math.max(0, inteiro(e.ato) || 0), desde: Math.max(0, inteiro(e.desde) || 0) }))
      .filter((e, i, a) => a.findIndex((y) => y.id === e.id) === i && !arr(o.fora).some((f) => obj(f) && f.id === e.id)).slice(-PORTAO_DA_ABERTURA.teto),
    ...(pagas.length ? { pagas } : {}),
    ...(anuncio ? { anuncio } : {}),
  };
}

/* O LUGAR DA GENTE DAS QUESTS (08/12, Pacote AI do lote da 21.ª, AI2): os sítios onde as quests desta espinha deixaram a
   gente delas, com a cidade (quem-esta-aqui.js#osLugaresDaGenteDaQuest), lidos dos registos de toda quest aberta OU
   fechada e das etapas da biblioteca. É o que a presença soma a «sitios» (App#sitiosConhecidosAgora e
   pauta-do-turno.js#sitiosConhecidos): uma conta só para as duas. → [{ nome, cidade, quem }] (nunca lança). */
export function osLugaresDaGenteDasQuests(espinha) {
  try {
    const e = obj(espinha) || {};
    return osLugaresDaGenteDaQuest(garantirQuestsDaEspinha(e.quests).registos, (id) => (questPorId(id) || {}).etapas || []);
  } catch { return []; }
}

/* uma paga no histórico: só o que o orçamento (contar, espolios.js) e o
   despertar leem — a quest, como fechou, a temperatura, se era o confronto,
   e de cada peça a raridade, o nome (a relíquia conta-se pelo nome) e, na
   peça com nome, de onde e de que género é */
function pagaGuardada(p) {
  const itens = arr(p.itens).filter(obj).map((i) => ({
    raridade: typeof i.raridade === "string" ? i.raridade : "comum",
    nome: typeof i.nome === "string" ? i.nome.slice(0, 80) : "",
    ...(obj(i.artefacto) && typeof i.artefacto.id === "string" ? { artefacto: { id: i.artefacto.id, genero: i.artefacto.genero === "lembranca" ? "lembranca" : "artefacto" } } : {}),
  }));
  return {
    quest: p.quest,
    estado: ["concluida", "falhada", "terminada"].includes(p.estado) ? p.estado : "concluida",
    temperatura: typeof p.temperatura === "string" ? p.temperatura : "brasa",
    ...(p.confronto === true ? { confronto: true } : {}),
    itens,
  };
}

/* ============================================================
   O FEITO JÁ PAGO — oFeitoJaPago(espinha) → bool
   Lido pelo aplicar (motor/aplicar.js) ANTES das mudanças do Narrador: no
   turno a seguir ao de uma paga — o turno em que ele narra o fecho —, o
   `feito` dele não entra (a paga substitui-o). Mundo antigo, ou sem paga
   no turno anterior: false, e o aplicar segue como sempre.
   ============================================================ */
export function oFeitoJaPago(espinha) {
  try {
    const esp = obj(espinha);
    if (!esp || !obj(esp.esqueleto) || !obj(esp.quests)) return false;
    const a = garantirQuestsDaEspinha(esp.quests).anuncio;
    return !!(a && a.feito);
  } catch { return false; }
}

/* ---------------- O PORTÃO ----------------
   portaoAberto(q, E, mundo) → bool. `q`: { id, papeis } (questsDoAto ou
   reservaDoCoracao). Aberto quando cada pressuposto da ficha que tem um
   átomo do jogo (PORTAO_DA_ABERTURA.garante) vale agora, com os papéis do
   esqueleto (o tipo de cada um sai da ficha). Os outros pressupostos são
   do esqueleto, que já os garantiu por construção. Uma condição que
   estoura fecha o portão — e a espera máxima garante que não para sempre. */
const atomosDe = (c) => (Array.isArray(c) && COMBINADORES[c[0]] ? c.slice(c[0] === "pelo_menos" ? 2 : 1).flatMap(atomosDe) : [c]);
const doPortao = (c) => atomosDe(c).some((x) => Array.isArray(x) && PRESSUPOSTOS[x[0]] && PRESSUPOSTOS[x[0]].garante === PORTAO_DA_ABERTURA.garante);
const esperaNoPortao = (F) => !!F && F.tipo === 2 && arr(F.pressupoe).some(doPortao);
function portaoAberto(q, E, mundo) {
  const F = questPorId(q.id);
  if (!esperaNoPortao(F)) return true;
  const papeis = {};
  for (const [nome, d] of Object.entries(F.papeis || {})) {
    const p = obj(obj(q.papeis) && q.papeis[nome]);
    if (p && PAPEIS_DA_QUEST[d.de]) papeis[nome] = { ...p, tipo: PAPEIS_DA_QUEST[d.de].tipo };
  }
  try { return arr(F.pressupoe).filter(doPortao).every((c) => avaliarCondicao(c, { estado: E, papeis, mundo })); } catch { return false; }
}

/* o esqueleto de um estado, ou null (o mundo antigo) */
function esqueletoDe(E) {
  const esp = obj(obj(E) && E.espinha);
  return esp ? garantirEsqueleto(esp.esqueleto) : null;
}
/* o papel de um registo, resolvido: { nome, id, cidade?, chave? } */
function papelDe(R, nome) {
  const p = obj(obj(R && R.papeis) && R.papeis[nome]);
  if (!p) return null;
  const out = { nome: typeof p.nome === "string" ? p.nome : "", id: typeof p.id === "string" ? p.id : "" };
  if (typeof p.cidade === "string" && p.cidade) out.cidade = p.cidade;
  if (typeof p.chave === "string" && p.chave) out.chave = p.chave;
  return out;
}
/* a chave do registo da gente para um nome (o próprio, ou sem acento e caixa) */
function chaveNoRegisto(npcs, nome) {
  const n = obj(npcs);
  if (!n || !nome) return null;
  if (obj(n[nome])) return nome;
  return Object.keys(n).find((k) => obj(n[k]) && norm(k) === norm(nome)) || null;
}
/* as quests como o vilão as lê (plano-do-vilao.js, `questsDe`): o registo
   com a mão da ficha ao lado */
const paraOVilao = (registos) => registos.map((r) => ({ ...r, mao: (questPorId(r.id) || {}).mao || null }));

/* ---------------- AS PORTAS DE ESTADO (Q2b) ----------------
   As três consequências que mexem só no estado — a bolsa, o livro dele e
   o relógio dele —, escritas uma vez: o fim do turno usa-as (aplicarUm,
   abaixo) e o preço do quadro da quest também (aplicarEfeitosNoEstado).
   Uma régua, duas portas: o que o vilão fica a saber por uma carta mal
   virada é a mesma linha que por uma consequência de quest. */
/* 22/11 (a décima sexta sessão do Mestre vivo, §7): a coisa que a escolha
   entrega ou destrói sai da bolsa — uma unidade, pelo nome (sem artigo nem
   acento). Não está lá: a ficha como veio */
const semArtigoDaCoisa = (s) => norm(s).replace(/^(o|a|os|as|um|uma)s+/, "");
const semACoisa = (p, nome) => {
  const P = obj(p);
  const k = semArtigoDaCoisa(nome);
  if (!P || !k) return p;
  const inv = arr(P.inventario);
  const i = inv.findIndex((x) => semArtigoDaCoisa(typeof x === "string" ? x : obj(x) ? x.nome : "") === k);
  if (i < 0) return p;
  const x = inv[i];
  const q = obj(x) && Number.isInteger(x.qtd) && x.qtd > 1 ? x.qtd : 1;
  const novo = q > 1 ? inv.map((y, j) => (j === i ? { ...y, qtd: q - 1 } : y)) : inv.filter((_, j) => j !== i);
  return { ...P, inventario: novo };
};
const comMoedas = (p, n) => {
  const P = obj(p);
  return P && Number.isInteger(n) ? { ...P, moedas: Math.max(0, (inteiro(P.moedas) || 0) + n) } : p;
};
const avisarOVilao = (saber, E, dia) => {
  const T = QUESTS_DO_TURNO;
  const onde = (obj(E.lugar) && E.lugar.nome) || (typeof E.cidadeAtual === "string" ? E.cidadeAtual : "");
  return chegouAteEle(saber, { o: onde ? encher(T.avisa.comOnde, { onde }) : T.avisa.semOnde, fonte: T.avisa.fonte, dia, sobre: T.avisa.sobre });
};
/* o relógio dele anda `adianta` pontos (a soma do turno: aplica-se uma vez) */
const adiantarOFio = (fio, adianta) => {
  const reg = garantirRegistroDoVilao(fio.vilao);
  return reg ? { ...fio, vilao: garantirRegistroDoVilao({ ...reg, inicio: Math.max(0, reg.inicio - adianta * QUESTS_DO_TURNO.relogioDoFio * diasDoPasso({ corpo: reg.corpo })) }) } : fio;
};

/* ============================================================
   aplicarEfeitosNoEstado(estado, efeitos) → null | {
     estado (só os campos que mudaram: personagem, saber, espinha),
     aplicados (os tipos que entraram, pela ordem) }
   Os efeitos de QUESTS_DO_TURNO.semQuest fora do fim do turno (Q2b: o
   preço do quadro da quest). Os `relogio_do_fio` somam-se e o relógio
   anda uma vez, como no fim do turno. O resto passa calado — não é desta
   porta. A forma do `estado` é a de oTurnoDasQuests, para a mesma fiação
   o aplicar. O estado recebido nunca é mutado; o lixo não lança.
   ============================================================ */
export function aplicarEfeitosNoEstado(estado, efeitos) {
  try {
    const E = obj(estado);
    if (!E) return null;
    const dia = Math.max(0, inteiro(E.dia) || 0);
    let personagem = E.personagem, saber = E.saber, adianta = 0;
    const aplicados = [];
    for (const ef of arr(efeitos)) {
      const t = obj(ef) && ef.tipo;
      if (!QUESTS_DO_TURNO.semQuest.includes(t) || !EFEITOS_DA_QUEST[t]) continue;
      if (t === "moedas") { if (!Number.isInteger(ef.n) || !obj(personagem)) continue; personagem = comMoedas(personagem, ef.n); }
      else if (t === "avisa_vilao") saber = avisarOVilao(saber, E, dia);
      else if (t === "relogio_do_fio") { if (!Number.isInteger(ef.n)) continue; adianta += ef.n; }
      aplicados.push(t);
    }
    const out = {};
    if (personagem !== E.personagem && J(personagem) !== J(E.personagem)) out.personagem = personagem;
    if (J(saber) !== J(E.saber)) out.saber = saber;
    const esp = obj(E.espinha);
    if (adianta && esp && obj(esp.fio)) {
      const fio = adiantarOFio({ ...esp.fio }, adianta);
      if (J(fio) !== J(esp.fio)) out.espinha = { ...esp, fio };
    }
    return { estado: out, aplicados };
  } catch { return null; }
}

/* ============================================================
   O FIM DO TURNO
   ============================================================ */
/* 04/12 (Pacote S, S2): os papéis que algum passo POR FAZER da quest pede ao lado — o átomo `acompanha` (o
   predicado de O_ACOMPANHANTE) em toda etapa ainda não feita e nas reviravoltas (que abrem etapa ou exigem).
   Sem a definição da quest, null (não se sabe: ninguém sai). */
export function osPapeisAoLado(R) {
  try {
    const F = obj(R) ? questPorId(R.id) : null;
    if (!F) return null;
    const feitas = obj(R.feitas) || {};
    const out = new Set();
    const andar = (x, fundo) => {
      if (fundo > 12 || x == null || typeof x !== "object") return;
      if (Array.isArray(x)) {
        if (x[0] === O_ACOMPANHANTE.predicado && typeof x[1] === "string" && x[1].startsWith("papel:")) out.add(x[1].slice(6));
        for (const y of x) andar(y, fundo + 1);
        return;
      }
      for (const y of Object.values(x)) andar(y, fundo + 1);
    };
    for (const e of arr(F.etapas)) if (obj(e) && !obj(feitas[e.id])) andar(e, 0);
    andar(arr(F.reviravoltas), 0);
    return [...out];
  } catch { return null; }
}

function correr(E0, opcoes, antes) {
  const esq = esqueletoDe(E0);
  if (!esq) return null;
  const T = QUESTS_DO_TURNO;
  const o = obj(opcoes) || {};
  const mundo = obj(o.mundo);
  const esp0 = E0.espinha;
  const dia = Math.max(0, inteiro(E0.dia) || 0);
  const h0 = garantirHistoria(E0.historia);
  let h = h0;
  const Q = garantirQuestsDaEspinha(esp0.quests);
  const Qa = garantirQuestsDaEspinha(obj(antes) ? antes : esp0.quests);
  let registos = [...Q.registos];
  const fora = [...Q.fora];
  const atos = [...Q.atos];
  const aplicadas = { ...Q.aplicadas };
  const pesadas = [...Q.pesadas];
  const passosDitos = [...Q.passos];
  const premissas = [...Q.premissas];
  const espera = [...Q.espera];
  /* TE9: o histórico das pagas, o anúncio (o fim do turno apaga o do turno
     anterior — vive um turno só; o clique guarda-o) e o chão */
  const fimDoTurno = !obj(antes);
  const pagas = [...arr(Q.pagas)];
  /* 04/12 (Pacote W): a corrida de antes da pauta não apaga o anúncio — o do fim do turno anterior é lido pela
     pauta deste turno (e pelo trinco do `feito`, oFeitoJaPago), e quem o apaga é o fim DESTE turno */
  const antesDaPauta = obj(opcoes) && opcoes.antesDaPauta === true;
  let anuncio = fimDoTurno && !antesDaPauta ? null : Q.anuncio || null;
  let chao = E0.chao;
  let desfecho = Q.desfecho;
  let fim = Q.fim;
  let personagem = E0.personagem, npcs = E0.npcs, saber = E0.saber, factos = E0.factos;
  let adianta = 0;
  const efeitos = [], linhas = [];
  const candidatas = [];        // { prio, texto } — as notas da quest
  const doVilao = [];           // as notas do vilão (as reações)
  const dosPassos = [];         // a obra dos passos que se cumpriram (09/11)
  let doFim = "";               // a frase do fim do plano
  const favores = [], quemE = []; // o que vai ao livro de factos (09/11)
  let achadosDoChip = [];         // os achados deste turno, para o chip (09/11)
  const agora = () => ({ ...E0, personagem, npcs, saber, factos, historia: h });

  /* 1. ABRIR as quests de cada ato até ao de agora, uma vez por ato — e as
     que esperam no portão (TE5): abrem quando o pressuposto vale, ou, ao fim
     da espera máxima, dão lugar à reserva */
  const jaTem = (id) => registos.some((r) => r.id === id) || fora.some((f) => f.id === id);
  /* 05/12 (Pacote Y do lote da 21.ª, a 26.ª sessão): A QUEST SÓ SE CUMPRE JOGADA. Antes de nascer, (1) o livro
     de uma campanha de antes do carimbo ganha um número (comOMarco), para que o que ele já guarda seja de antes
     da quest; (2) o papel de fio cujo servo já morreu passa a quem ficou no lugar dele, e o papel de outra gente
     morta não deixa a quest nascer (esqueleto.js, papeisDePe) — o esqueleto do save fica como está; o que muda
     vai só no registo da quest que nasce. */
  const abrirUma = (q, a) => {
    let R = null;
    try { factos = comOMarco(factos); } catch { /* o livro nunca custa o turno */ }
    let papeis = q.papeis;
    try { const v = papeisDePe(q.id, q.papeis, agora(), { mundo, ato: a }); papeis = v ? v.papeis : null; } catch { papeis = q.papeis; }
    if (papeis) { try { R = abrirQuest(q.id, { estado: agora(), papeis, mundo, quests: registos }); } catch { R = null; } }
    if (R) registos.push(R); else fora.push({ id: q.id, ato: a, dia });
  };
  const abrir = () => {
    for (const e of [...espera]) {
      const sai = () => { const k = espera.findIndex((x) => x.id === e.id); if (k >= 0) espera.splice(k, 1); };
      const q = jaTem(e.id) ? null : questsDoAto(esq, e.ato).find((x) => x.id === e.id) || null;
      if (!q) { sai(); continue; }
      if (portaoAberto(q, agora(), mundo)) { sai(); abrirUma(q, e.ato); continue; }
      if (dia - e.desde < PORTAO_DA_ABERTURA.esperaMaxima) continue;
      sai();
      fora.push({ id: e.id, ato: e.ato, dia });
      const r = reservaDoCoracao(esq, e.id);
      if (r && !jaTem(r.id) && !espera.some((x) => x.id === r.id)) abrirUma(r, e.ato);
    }
    for (let a = 0; a <= h.etapa; a++) {
      if (atos.includes(a)) continue;
      atos.push(a);
      for (const q of questsDoAto(esq, a)) {
        if (jaTem(q.id) || espera.some((x) => x.id === q.id)) continue;
        if (q.tipo === 2 && !portaoAberto(q, agora(), mundo)) { espera.push({ id: q.id, ato: a, desde: dia }); continue; }
        abrirUma(q, a);
      }
    }
  };
  abrir();

  /* 2. AVANÇAR cada quest aberta, pela ordem (a âncora do tipo 2 conta as
     do tipo 1 que fecharam antes dela, neste mesmo turno) */
  const avancar = () => {
    const lista = [...registos];
    for (let i = 0; i < lista.length; i++) {
      if (lista[i].estado !== "aberta") continue;
      try { lista[i] = avancarQuest(lista[i].id, lista[i], { estado: agora(), mundo, quests: lista }) || lista[i]; } catch { /* a quest nunca custa o turno */ }
    }
    registos = lista;
  };
  avancar();

  /* 3. AS CONSEQUÊNCIAS que ainda não se aplicaram */
  const aplicarUm = (ef, R) => {
    const t = ef && ef.tipo;
    if (!EFEITOS_DA_QUEST[t]) return;
    const alvo = typeof ef.papel === "string" ? papelDe(R, ef.papel) : null;
    if (t === "moedas") { personagem = comMoedas(personagem, ef.n); return; }
    if (t === "avisa_vilao") { saber = avisarOVilao(saber, E0, dia); return; }
    if (t === "relogio_do_fio") { if (Number.isInteger(ef.n)) adianta += ef.n; return; }
    if (t === "sai_da_bolsa") { if (alvo && alvo.nome) personagem = semACoisa(personagem, alvo.nome); return; }
    /* 03/12 (a 21.ª sessão jogada, B-T8): quem a solução deixa ao lado do herói
       passa a acompanhá-lo (o-acompanhante.js) — sem ficha de luta */
    if (t === "acompanha") { if (alvo && alvo.nome) personagem = comOAcompanhante(personagem, { nome: alvo.nome, id: alvo.id, quest: R.id, papel: ef.papel, dia }); return; }
    /* 09/11: o favor e o QUEM É vão ao livro de factos, pelo id do papel —
       o que se resolveu quando a quest abriu, ou, se então a pessoa ainda
       não era conhecida, o que a mesma régua dá agora (resolverPapeis, o
       elenco do livro). O papel que nem assim tem id não escreve: o livro
       guarda ids, e adivinhar um seria escrever no sítio errado. */
    const comId = () => {
      if (!alvo || alvo.id) return alvo;
      const p = obj(obj(R.papeis) && R.papeis[ef.papel]);
      try { const r = p ? resolverPapeis({ x: p }, agora(), { mundo }).papeis.x : null; return r && r.id ? { ...alvo, id: r.id } : alvo; } catch { return alvo; }
    };
    if (t === "favor") { const a = comId(); if (a && a.id) favores.push({ lugar: a, de: R.id }); return; }
    if (t === "quem_e") {
      const ps = obj(R.papeis) || {};
      const linha = typeof ef.linha === "string" ? ef.linha.replace(/\{([a-z0-9_]+)\}/g, (m, k) => (obj(ps[k]) && ps[k].nome) || m) : "";
      const a = comId();
      if (a && a.id && linha.trim() && !/\{[a-z0-9_]+\}/.test(linha)) quemE.push({ quem: a.id, o: linha, de: R.id });
      return;
    }
    if (t === "laco" || t === "rompe_laco" || t === "aliado" || t === "inimigo") {
      /* o fecho não cria gente: quem ainda não está no registo fica como
         está (a régua da secundária planeada, SQ3) */
      const k = chaveNoRegisto(npcs, alvo && alvo.nome);
      if (!k) return;
      const n0 = npcs[k];
      const n1 = t === "laco" ? firmarLaco(n0, ef.laco, dia) : t === "rompe_laco" ? romperLaco(n0, dia) : { ...n0, relacao: t };
      if (n1 !== n0) npcs = { ...npcs, [k]: n1 };
      return;
    }
    /* o resto é da tela */
    const doAto = esq.atos.find((a) => a.quest === R.id);
    const papeis = obj(R.papeis) || {};
    efeitos.push({
      tipo: t, quest: R.id,
      ...(Number.isInteger(ef.n) ? { n: ef.n } : {}),
      ...(alvo ? { alvo } : {}),
      ...(typeof ef.laco === "string" ? { laco: ef.laco } : {}),
      ...(typeof ef.situacao === "string" ? { situacao: ef.situacao } : {}),
      ...(typeof ef.linha === "string" ? { linha: ef.linha.replace(/\{([a-z0-9_]+)\}/g, (m, k) => (obj(papeis[k]) && papeis[k].nome) || m) } : {}),
      ...(t === "relogio_regional" ? { cidade: (doAto && doAto.cidade) || (typeof E0.cidadeAtual === "string" ? E0.cidadeAtual : "") } : {}),
    });
  };
  for (const R of registos) {
    const lista = arr(R.consequencias);
    const n0 = Math.min(aplicadas[R.id] || 0, lista.length);
    for (const c of lista.slice(n0)) {
      for (const ef of arr(c && c.efeitos)) { try { aplicarUm(ef, R); } catch { /* uma consequência torta não leva o turno */ } }
      const de = String((c && c.de) || "");
      if (c && typeof c.texto === "string" && c.texto.trim() && !de.startsWith("escolha:")) {
        const prio = de.startsWith("reviravolta:") ? 0 : /^(fecho|falha|abandono|desfecho:)/.test(de) ? 1 : 2;
        candidatas.push({ prio, texto: (prio === 0 ? T.notas.facto : T.notas.aconteceu) + corta(c.texto, T.notas.teto) });
      }
    }
    aplicadas[R.id] = lista.length;
  }
  /* o livro de factos, de uma vez (anotarTurno, sem elenco: os ids já vêm
     resolvidos, e a cidade de agora não se marca como visitada por isto).
     Um estado sem livro continua sem ele (a régua de anotarOLivro). */
  const escreverNoLivro = (fs, qs) => {
    if ((fs.length || qs.length) && obj(factos)) {
      try { factos = anotarTurno(factos, { dia, favores: fs, quemE: qs }).factos; } catch { /* o livro nunca custa o turno */ }
    }
  };
  escreverNoLivro(favores, quemE);
  /* 03/12: quem acompanhava o herói por uma quest que fechou (a entrega feita,
     a quest perdida) fica onde a quest o deixou */
  try {
    const antesDeSair = personagem;
    personagem = semOsAcompanhantesDe(personagem, registos.filter((R) => R.estado !== "aberta").map((R) => R.id));
    /* 04/12 (Pacote S, S2): e quem acompanha por uma quest ABERTA cujo passo que o trouxe fechou, sem passo por
       fazer que volte a pedi-lo ao lado (o-acompanhante.js#quemJaNaoEPedido) */
    const pedidos = {};
    for (const R of registos) {
      if (R.estado !== "aberta") continue;
      const ps = osPapeisAoLado(R);
      if (ps) pedidos[R.id] = ps;
    }
    personagem = quemJaNaoEPedido(personagem, pedidos);
    /* 03/12 (Pacote L): enquanto acompanhava, a pessoa estava onde o herói está (aCompanhiaDe); ao sair, o
       registo passa a dizer onde ela ficou — onde o herói está agora —, e não a casa de onde partiu */
    if (personagem !== antesDeSair) {
      const ficam = osQueAcompanham(antesDeSair).filter((n) => !osQueAcompanham(personagem).includes(n));
      const ondeFica = { cidade: E0.jornada ? "" : E0.cidadeAtual, lugar: E0.lugar };
      for (const nome of ficam) {
        const k = chaveNoRegisto(npcs, nome);
        if (!k) continue;
        const n1 = comOLugarDeQuemFica(npcs[k], ondeFica);
        if (n1 !== npcs[k]) npcs = { ...npcs, [k]: n1 };
      }
    }
  } catch { /* nunca custa o turno */ }

  /* 4. O ARCO: a quest do tipo 1 do ato de agora fechou → o ato vira
     (PESO_DA_QUEST, historia.js). A de um ato que já passou só se marca. */
  for (const R of registos) {
    if (R.tipo !== 1 || !PESO_DA_QUEST.fecham.includes(R.estado) || pesadas.includes(R.id)) continue;
    pesadas.push(R.id);
    const doAto = esq.atos.find((a) => a.ato === h.etapa);
    if (!doAto || doAto.quest !== R.id) continue;
    const F = questPorId(R.id);
    const m = marcoDaQuest(h, encher(T.arco[R.estado] || T.arco.concluida, { titulo: F ? F.titulo : R.id }));
    const v = virarEtapa(m.historia, { marcosPendentes: 0, vilao: true });
    h = v.virou ? v.historia : m.historia;
    if (v.virou) {
      candidatas.push({ prio: 1, texto: envelopeDeVirada(v) });
      efeitos.push({ tipo: "remontarPrompt" });
    }
  }
  if (h.etapa !== h0.etapa) { abrir(); avancar(); }

  /* 4b. A GENTE DA QUEST NO LUGAR (05/12, Pacote AC; a 27.ª sessão). O Enforcado de Amanhã punha o acusado numa
     cela que ninguém lhe dera: o registo dizia a casa da gente, e o texto da etapa, a cela. Agora o lugar sai da
     própria quest (biblioteca-de-quests.js#aGenteNoLugar: o «onde» do papel, o da etapa aberta, e a estrutura
     da condição) e aplica-se quando a quest nasce e quando a etapa muda — não a cada turno, para não arrancar
     de onde ficou quem o herói deixou noutro sítio. O ponto em que se aplicou fica no registo («lugarDaGente»,
     campo novo e aditivo): a quest de um save de antes é posta no primeiro turno. Quem anda com o herói (o grupo e quem acompanha) não é
     puxado; o morto fica onde caiu. O registo da gente acompanha o da quest: o «local» passa a ser o lugar,
     «daQuest» diz que quest a pôs ali (quem-esta-aqui.js: o lugar da quest vence o posto da base e a hora do
     ofício) e «antesDaQuest» guarda o de antes, para a volta. Campos novos e aditivos. */
  try {
    const grupoAgora = arr(obj(personagem) && personagem.grupo).map((g) => obj(g) && g.nome).filter(Boolean);
    const comigo = [...grupoAgora, ...osQueAcompanham(personagem)];
    const passo = (r) => [r.estado, Object.keys(obj(r.feitas) || {}).length, arr(r.reviravoltas).length, Object.keys(obj(r.escolhas) || {}).length].join("|");
    const cidadeDoLocal = (l) => { const m = /,\s*em\s+(.+)$/.exec(String(l || "")); return m ? m[1].trim() : ""; };
    const espelhar = (Rid, m) => {
      const k = chaveNoRegisto(npcs, m.nome);
      if (!k) return;
      const n0 = npcs[k];
      let n1 = n0;
      if (m.pelaQuest && m.local) {
        const cidade = m.cidade || (typeof n0.cidade === "string" ? n0.cidade : "") || cidadeDoLocal(n0.local) || (typeof E0.cidadeAtual === "string" ? E0.cidadeAtual : "");
        let comLugar = comOLugarDeQuemFica(n0, { cidade, lugar: m.local });
        if (comLugar === n0 && !cidade) comLugar = { ...n0, local: m.local };
        const antesDaQuest = obj(n0.antesDaQuest) ? n0.antesDaQuest : { ...(typeof n0.local === "string" ? { local: n0.local } : {}), ...(typeof n0.cidade === "string" ? { cidade: n0.cidade } : {}) };
        if (comLugar === n0 && n0.daQuest === Rid) return;
        n1 = { ...comLugar, daQuest: Rid, antesDaQuest };
      } else if (!m.pelaQuest) {
        if (n0.daQuest !== Rid) return;
        /* a volta é ao que o registo dizia antes — e quem não tinha paradeiro volta a não ter */
        const { daQuest: _q, antesDaQuest: a0, local: _l, cidade: _c, ...resto } = n0;
        const a = obj(a0) || {};
        n1 = { ...resto, ...(typeof a.local === "string" ? { local: a.local } : {}), ...(typeof a.cidade === "string" ? { cidade: a.cidade } : {}) };
      }
      if (n1 !== n0) npcs = { ...npcs, [k]: n1 };
    };
    registos = registos.map((R) => {
      let R1 = R;
      const ponto = passo(R);
      /* e a quest fechada que ainda guarda a casa de alguém (fechou fora desta corrida): a volta não espera */
      const fechadaComCasa = R.estado !== "aberta" && Object.values(obj(R.papeis) || {}).some((p) => obj(p) && obj(p.casa));
      if (R.lugarDaGente !== ponto || fechadaComCasa) {
        const v = aGenteNoLugar(R.id, R, { estado: agora(), mundo, comigo });
        if (v && obj(v.registo)) R1 = v.registo;
        if (R1.lugarDaGente !== ponto) R1 = { ...R1, lugarDaGente: ponto };
        for (const m of arr(v && v.movidos)) { try { espelhar(R.id, m); } catch { /* um registo torto não leva o turno */ } }
      }
      /* quem o herói só conheceu depois de a quest o pôr no lugar: o registo da gente passa a dizê-lo */
      for (const p of Object.values(obj(R1.papeis) || {})) {
        if (!obj(p) || !obj(p.casa) || typeof p.nome !== "string" || typeof p.local !== "string") continue;
        const k = chaveNoRegisto(npcs, p.nome);
        if (k && !npcs[k].daQuest && !comigo.includes(p.nome)) { try { espelhar(R.id, { nome: p.nome, local: p.local, cidade: typeof p.cidade === "string" ? p.cidade : "", pelaQuest: true }); } catch { /* idem */ } }
      }
      return R1;
    });
  } catch { /* a gente no lugar nunca custa o turno */ }

  /* 5. O VILÃO: o relógio, a camada, as reações, o fim — e os feitos da
     lenda que daqui saem (7f): o servo que cai, a camada que sobe, o fim */
  const feitosDaLenda = [];
  let fio = obj(esp0.fio) ? { ...esp0.fio } : null;
  if (fio && adianta) fio = adiantarOFio(fio, adianta);
  const ficha = fio ? fichaDoVilao({ ...esp0, fio }) : null;
  if (ficha) {
    try {
      const E = agora();
      const qv = paraOVilao(registos);
      const grupo = arr(obj(personagem) && personagem.grupo).map((g) => obj(g) && g.nome).filter(Boolean);
      const amado = { pessoas: grupo, lugares: ficha.cidadeInicial ? [ficha.cidadeInicial] : [] };
      const relogio = relogioDoPlano(ficha, E, { quests: qv, amado, mundo });
      const camada = camadaDoVilao(ficha, E, { quests: qv, relogio, ato: h.etapa, mundo });
      const rx = reagirAoHeroi(ficha, E, { quests: qv, relogio, mundo });
      saber = rx.saber;
      /* a lenda: o nome dele só depois do rosto (a lei da BQ5) */
      const nomeDele = camada.ordem >= ORDEM_DO_ROSTO && typeof ficha.nome === "string" ? ficha.nome : "";
      for (const r of rx.reacoes) {
        const [como, papel] = String(r.chave || "").split("|");
        const sub = como === "derrotou" ? "caiu" : como === "poupou" ? "poupado" : null;
        const ten = sub ? arr(ficha.tenentes).find((x) => obj(x) && x.papel === papel) : null;
        if (ten) feitosDaLenda.push({ tipo: "tenente", sub, chave: "tenente:" + papel, vars: { tenente: ten.nome }, generos: { tenente: generoDaGente(ten.nome, E) } });
      }
      if (camada.subiu) feitosDaLenda.push({ tipo: "camada", sub: camada.id, chave: "camada:" + camada.id, vars: { vilao: nomeDele } });
      const reg = garantirRegistroDoVilao({ ...(rx.registro || ficha.registro), camada: camada.id, subiuPor: camada.subiuPor });
      if (reg) fio = { ...fio, vilao: reg };
      for (const r of rx.reacoes) {
        doVilao.push(T.notas.longe + corta(r.faz, T.notas.teto));
        if (r.resposta || r.leitura) efeitos.push({ tipo: "reacao_do_vilao", id: r.id, ...(r.resposta ? { resposta: r.resposta } : {}), ...(r.leitura ? { leitura: r.leitura } : {}) });
      }
      for (const s of arr(relogio.passos)) {
        if (s.estado !== "cumprido" || s.recuado || passosDitos.includes(s.n)) continue;
        passosDitos.push(s.n);
        /* 09/11: a obra do passo (o que fica no mundo, sem dono) chega ao
           Narrador como facto longe — o vilão sente-se antes de se ver — e
           vai no efeito, para a tela a pôr no que o passo muda */
        const obra = (ficha.plano[s.n - 1] && ficha.plano[s.n - 1].obra) || "";
        if (obra) dosPassos.push(T.notas.longe + corta(obra, T.notas.teto));
        efeitos.push({ tipo: "passo_do_plano", n: s.n, dia: s.dia, muda: [...arr(s.muda)], lugar: (reg || ficha.registro).papeis[`passo_${s.n}`] || null, ...(s.alvo ? { alvo: s.alvo } : {}), ...(obra ? { obra } : {}) });
      }
      if (relogio.fim && fim == null) {
        fim = dia;
        efeitos.push({ tipo: "fim_do_plano", efeitos: [...arr(relogio.fim.efeitos)], tom: relogio.fim.tom, tenentesAMais: relogio.fim.tenentesAMais, dia, frase: relogio.fim.frase });
        doFim = T.notas.longe + corta(relogio.fim.frase, T.notas.teto);
      }
      const d = desfecho ? null : desfechoDoVilao(ficha, E, { quests: qv, mundo });
      if (d) {
        desfecho = { id: d.id, dia };
        feitosDaLenda.push({ tipo: "desfecho", sub: d.id, chave: "desfecho:" + d.id, vars: { vilao: nomeDele } });
        efeitos.push({ tipo: "desfecho_do_vilao", id: d.id, depois: d.depois });
        candidatas.push({ prio: 1, texto: T.notas.aconteceu + corta(d.depois, T.notas.teto) });
      }
    } catch { /* o vilão nunca custa o turno */ }
  }

  /* 6. O RELATO: as etapas que fecharam e as quests que acabaram desde
     `antes` (só as que o herói vê — o tipo 2 escondido cala) */
  const ctxDe = (lista) => ({ estado: agora(), mundo, quests: lista });
  /* 04/12 (Pacote W): o que fechou nesta corrida, para o fato do turno (oFatoDaQuestNoTurno) — os mesmos passos
     e as mesmas quests das linhas da tela, nada mais */
  const fechou = { etapas: [], quests: [] };
  for (const R of registos) {
    const A = Qa.registos.find((x) => x.id === R.id) || null;
    let m = null;
    try { m = missaoDaQuest(R.id, R, ctxDe(registos)); } catch { m = null; }
    if (!m) continue;
    const feitasAntes = obj(A && A.feitas) || {};
    const F = questPorId(R.id);
    for (const e of m.etapas) {
      const id = String(e.chave).split(":")[1];
      if (e.feito && !feitasAntes[id]) {
        linhas.push(encher(T.linhas.etapa, { etapa: e.alvo }));
        const def = F ? arr(F.etapas).find((x) => obj(x) && x.id === id) : null;
        const escuta = !!(def && Array.isArray(def.conclui) && def.conclui[0] === "conversou");
        fechou.etapas.push({ quest: R.id, etapa: e.alvo, ...(escuta ? { escuta: true } : {}) });
      }
    }
    if (R.estado !== "aberta" && (!A || A.estado === "aberta") && T.linhas[R.estado]) {
      linhas.push(encher(T.linhas[R.estado], { titulo: m.titulo }));
      fechou.quests.push({ quest: R.id, titulo: m.titulo, estado: R.estado });
    }
  }

  /* 7. OS ESPÓLIOS (TE9, 09/11): os achados da etapa e o escondido, a paga
     da quest que fechou NESTE turno, o artefacto que acorda — o cabeçalho
     de ESPOLIO_NO_TURNO diz o porquê de cada um. Um espólio torto nunca
     custa o turno: o que estourar fica por pagar, e o resto segue. */
  try {
    const S = ESPOLIO_NO_TURNO, L = S.linhas;
    const semente = (typeof esp0.semente === "string" && esp0.semente) || (mundo && mundo.semente != null ? String(mundo.semente) : "");
    const nivelAgora = () => { const n = inteiro(obj(personagem) && personagem.nivel); return n != null && n >= 1 ? n : 1; };
    const novosNoChao = [], achadosDoTurno = [], pagasDoTurno = [];
    const f0 = favores.length;
    const jaLevou = (R, id) => arr(obj(R.espolio) && R.espolio.achados).includes(id);
    const comEspolio = (R, ids, pago) => ({ ...R, espolio: { achados: [...new Set([...arr(obj(R.espolio) && R.espolio.achados).filter((x) => typeof x === "string"), ...ids])], pago: pago === true || !!(obj(R.espolio) && R.espolio.pago === true) } });
    /* a bolsa e o XP: aplicarNivel só numa ficha com nível (a de teste sem
       ele leva o número e não sobe — e nunca entra no laço com NaN) */
    const ganhar = (moedas, xp) => {
      const p = obj(personagem);
      if (!p || (!(moedas > 0) && !(xp > 0))) return 0;
      let p2 = { ...p };
      if (moedas > 0) p2.moedas = Math.max(0, (inteiro(p.moedas) || 0) + moedas);
      const n0 = inteiro(p.nivel);
      if (xp > 0) {
        p2.xp = (Number.isFinite(p.xp) ? p.xp : 0) + xp;
        if (n0 != null && n0 >= 1) p2 = aplicarNivel(p2);
      }
      personagem = p2;
      return Math.max(0, (inteiro(p2.nivel) || 0) - (n0 || 0));
    };
    /* a peça cai no chão como o espólio da luta (o achado pronto: o que
       entra na ficha quando o herói a apanha) */
    const paraOChao = (item, de) => {
      if (!obj(item) || !item.nome) return null;
      if (item.tipo === "consumivel" || item.consumivel) { const c = consumivelPorId(item.consumivel); return c ? achadoDeConsumivel(c, item, { de }) : null; }
      return achadoDeEquipamento(item, { de });
    };
    const levar = (a, de) => {
      if (Number.isFinite(a.moedas) && a.moedas > 0) { ganhar(a.moedas, 0); return encher(L.ganhoMoedas, { n: a.moedas }); }
      const c = paraOChao(a.item, de);
      if (c) { novosNoChao.push(c); return encher(L.ganhoItem, { nome: a.item.nome }); }
      return "";
    };
    const dizDo = (a) => { const s = String(a.diz || "").trim(); return s ? s[0].toUpperCase() + s.slice(1) : ""; };
    /* a peça da paga entra na ficha como entraria pelo recolher (o destino
       do achado: o equipamento na mochila, o frasco no inventário); a que
       não cabe vai ao chão. → "mochila" | "chao" | null (não é peça) */
    const paraAMochila = (item, de) => {
      const c = paraOChao(item, de);
      if (!c) return null;
      const p = obj(personagem);
      const mo = p && Array.isArray(p.equipamento) ? p.equipamento : [];
      if (!p || (c.destino === "equipamento" && mo.length >= S.mochila.equipamento)) { novosNoChao.push(c); return "chao"; }
      personagem = c.destino === "equipamento" ? { ...p, equipamento: [...mo, c.pronto] } : { ...p, inventario: [...arr(p.inventario), c.pronto] };
      return "mochila";
    };

    /* 7a. os achados: a etapa que fechou por um ramo NESTE turno (a que já
       estava feita antes não dá para trás), e o escondido da quest que
       estava aberta — se fechou agora, estava aberta enquanto lá esteve */
    for (let i = 0; i < registos.length; i++) {
      const R = registos[i];
      const F = questPorId(R.id);
      if (!F) continue;
      const A = Qa.registos.find((x) => x.id === R.id) || null;
      const antesFeitas = obj(A && A.feitas) || {};
      const op = { semente, nivel: nivelAgora(), tipoDoLugar: tipoDoLugarDe };
      const ids = [];
      try {
        for (const [eid, f] of Object.entries(obj(R.feitas) || {})) {
          if (antesFeitas[eid] || !obj(f) || typeof f.ramo !== "string") continue;
          for (const a of achadosDaEtapa(F, R, eid, op)) {
            if (jaLevou(R, a.id) || ids.includes(a.id)) continue;
            ids.push(a.id); achadosDoTurno.push(a);
            linhas.push(encher(L.achado, { diz: dizDo(a), ganho: levar(a, F.titulo) }));
          }
        }
        const estavaAberta = R.estado === "aberta" || !A || A.estado === "aberta";
        if (estavaAberta) {
          const Rv = comEspolio(R.estado === "aberta" ? R : { ...R, estado: "aberta" }, ids);
          const h = achadoEscondido(F, Rv, { ...op, estado: agora(), mundo });
          /* 05/12 (Pacote AE, AE2): a carta essencial que virou PAGANDO (o dado falhou) achou o lugar, e o extra
             não sai na falha — o escondido daquela quest fica perdido: entra no espólio como levado, sem linha e
             sem paga (a-cena-e-o-achado.js#oDadoEAAchado diz qual quest; `escondidoPerdido`, a lista dos ids) */
          if (h && h.achou && h.aberto && !h.levado && arr(o.escondidoPerdido).includes(F.id)) ids.push(h.achado.id);
          else if (h && h.achou && h.aberto && !h.levado) {
            ids.push(h.achado.id); achadosDoTurno.push(h.achado);
            linhas.push(encher(L.achado, { diz: dizDo(h.achado), ganho: levar(h.achado, F.titulo) }));
          }
        }
      } catch { /* um achado torto não leva os outros */ }
      if (ids.length) registos[i] = comEspolio(R, ids);
    }

    /* 7b. a paga: só a quest que fecha NESTE turno, uma vez (os três trincos) */
    const fd = obj(o.feitoDoTurno);
    let porAbater = fimDoTurno && fd && grauValido(fd.grau) ? xpDoFeito(fd.grau, inteiro(fd.nivel) || nivelAgora()) : 0;
    for (let i = 0; i < registos.length; i++) {
      const R = registos[i];
      if (!["concluida", "falhada", "terminada"].includes(R.estado)) continue;
      const A = Qa.registos.find((x) => x.id === R.id) || null;
      if (A && A.estado !== "aberta") continue;
      const F = questPorId(R.id);
      const chave = S.chave + R.id;
      if (!F || aplicadas[chave] || (obj(R.espolio) && R.espolio.pago === true)) continue;
      let paga = null;
      try { paga = pagaDaQuest(F, R, { semente, nivel: nivelAgora(), heroi: personagem, campanha: { atos: esq.atos.length, pagas }, tipoDoLugar: tipoDoLugarDe }); } catch { paga = null; }
      if (!paga || paga.chave !== chave) continue;
      const xp = Math.max(0, paga.xp - porAbater);
      const abatido = paga.xp - xp;
      porAbater -= abatido;
      const subiu = ganhar(paga.moedas, xp);
      const partes = [];
      if (xp > 0) partes.push(encher(L.xp, { n: xp }));
      if (paga.moedas > 0) partes.push(encher(L.moedas, { n: paga.moedas }));
      const noChao = [];
      arr(paga.itens).forEach((it, k) => {
        const onde = paraAMochila(it, F.titulo);
        if (onde === "chao") noChao.push(k);
        if (onde) partes.push(encher(onde === "chao" ? L.noChao : L.naMochila, { nome: it.nome }));
      });
      const ids = [];
      for (const a of arr(paga.achados)) {
        if (!obj(a) || jaLevou(R, a.id) || ids.includes(a.id)) continue;
        ids.push(a.id);
        linhas.push(encher(L.achado, { diz: dizDo(a), ganho: levar(a, F.titulo) }));
      }
      for (const ef of arr(paga.efeitos)) if (obj(ef) && ef.tipo === "favor" && typeof ef.papel === "string") { try { aplicarUm({ tipo: "favor", papel: ef.papel }, R); } catch { /* o favor nunca custa a paga */ } }
      registos[i] = comEspolio(R, ids, true);
      aplicadas[chave] = 1;
      const aplicada = { ...paga, xp, ...(abatido > 0 ? { xpDoFeito: abatido } : {}), ...(noChao.length ? { noChao } : {}) };
      pagas.push(pagaGuardada({ ...paga, confronto: !!(obj(F.mao) && F.mao.tipo === RELIQUIA_DO_CONFRONTO.mao) }));
      pagasDoTurno.push(aplicada);
      efeitos.push({ tipo: "espolio", quest: R.id, titulo: F.titulo, paga: aplicada });
      if (partes.length) linhas.push(encher(L.paga, { titulo: F.titulo, partes: partes.join(" · ") }));
      if (subiu > 0) linhas.push(encher(L.nivel, { n: personagem.nivel }));
    }
    escreverNoLivro(favores.slice(f0), []);
    while (pagas.length > S.pagas) pagas.shift();

    /* 7c. o chão: o que caiu, na cena de agora (a de antes varre-se primeiro,
       como no começo de cada turno — senão o achado de agora ia com ela) */
    if (novosNoChao.length) {
      const cena = cenaDoChao(agora());
      chao = porNoChao(varrerSeMudou(chao, cena), novosNoChao, { cena });
    }

    /* 7d. o artefacto que acorda — no corpo, na mochila e no chão; as quests
       que contam são as pagas DEPOIS da dele (o histórico, pela ordem) */
    const ditos = new Set();
    const despertar = (it) => {
      /* TE8: a relíquia arma acompanha o nível de quem a traz (o aço de
         relicas.js#ACO_DA_RELIQUIA) — calada: o jogador vê o número subir na
         ficha, o sistema não anuncia o mecanismo */
      if (obj(it) && it.raridade === "unico") { try { return reliquiaNoNivel(it, nivelAgora()) || it; } catch { return it; } }
      if (!obj(it) || !obj(it.artefacto) || typeof it.artefacto.id !== "string") return it;
      const k = pagas.findIndex((p) => p.quest === it.artefacto.id);
      const depois = k >= 0 ? pagas.slice(k + 1) : [];
      let novo = it;
      try { novo = despertarArtefacto(it, { nivel: nivelAgora(), quests: depois.map((p) => ({ temperatura: p.temperatura, estado: p.estado })), confronto: depois.some((p) => p.confronto && p.estado === "concluida") }) || it; } catch { novo = it; }
      if (novo !== it && !ditos.has(novo.nome)) { ditos.add(novo.nome); linhas.push(encher(L[novo.artefacto.estado] || L.desperto, { nome: novo.nome })); }
      return novo;
    };
    const p = obj(personagem);
    if (p) {
      let mudou = false;
      const um = (it) => { const n = despertar(it); if (n !== it) mudou = true; return n; };
      const eq = obj(p.equipados) ? Object.fromEntries(Object.entries(p.equipados).map(([s, it]) => [s, um(it)])) : null;
      const mo = Array.isArray(p.equipamento) ? p.equipamento.map(um) : null;
      if (mudou) personagem = { ...p, ...(eq ? { equipados: eq } : {}), ...(mo ? { equipamento: mo } : {}) };
    }
    if (obj(chao) && Array.isArray(chao.itens)) {
      const itens = chao.itens.map((c) => { if (!obj(c) || !obj(c.pronto)) return c; const n = despertar(c.pronto); return n === c.pronto ? c : { ...c, pronto: n }; });
      if (itens.some((c, j) => c !== chao.itens[j])) chao = { ...chao, itens };
    }

    /* 7f. A LENDA (09/11, decisão 6 da pessoa): cada feito marcante deste
       turno — a quest que fechou e pagou, o servo dele que caiu ou saiu vivo,
       a camada que subiu, o fim dele — grava uma linha em cada peça com nome
       QUE ESTÁ NO CORPO (gravarNaLenda, espolios.js: a frase pela semente, o
       teto de cinco pelo peso). Daqui e só daqui: o Narrador não escreve na
       lenda, e o replay grava a mesma linha que o jogo. A peça que a paga
       deste turno deu está na mochila — a quest dela é a história dela. */
    for (const pg of pagasDoTurno) {
      const F = questPorId(pg.quest);
      const titulo = F ? F.titulo : pg.quest;
      if (pg.tipo === 1 && pg.estado === "concluida") feitosDaLenda.push({ tipo: "quest", sub: pg.temperatura, chave: "quest:" + pg.quest, vars: { titulo } });
      else if (pg.tipo === 2 && pg.grau) feitosDaLenda.push({ tipo: "coracao", sub: pg.grau, chave: "quest:" + pg.quest, vars: { titulo } });
    }
    const pl = obj(personagem);
    if (feitosDaLenda.length && pl && obj(pl.equipados)) {
      let gravou = false;
      const eq = Object.fromEntries(Object.entries(pl.equipados).map(([sl, it]) => {
        let n = it;
        try { n = gravarNaLenda(it, feitosDaLenda, { semente, dia }); } catch { n = it; }
        if (n !== it) gravou = true;
        return [sl, n];
      }));
      if (gravou) personagem = { ...pl, equipados: eq };
    }

    /* 7e. o anúncio do turno seguinte: a linha da pauta (espolioNaPauta) e,
       havendo paga, o trinco do `feito` (oFeitoJaPago) */
    const anunciar = [];
    for (const pg of pagasDoTurno) { const x = espolioNaPauta(pg); if (x && x.linha) anunciar.push(x.linha); }
    if (achadosDoTurno.length) { const x = espolioNaPauta(achadosDoTurno); if (x && x.linha) anunciar.push(x.linha); }
    if (anunciar.length || pagasDoTurno.length) {
      anuncio = { linhas: [...anunciar, ...(anuncio ? anuncio.linhas : [])].slice(0, S.anuncio.linhas), feito: pagasDoTurno.length > 0 || !!(anuncio && anuncio.feito) };
    }
    achadosDoChip = achadosDoTurno;
  } catch { /* os espólios nunca custam o turno */ }

  /* do vilão vão T.notas.doVilao: o fim antes de tudo, depois o passo mais
     recente que se cumpriu, depois as reações */
  const notas = [
    ...candidatas.sort((a, b) => a.prio - b.prio).slice(0, T.notas.max).map((c) => c.texto),
    ...[doFim, ...[...dosPassos].reverse(), ...doVilao].filter(Boolean).slice(0, T.notas.doVilao),
  ];

  /* o estado novo: só os campos que mudaram */
  const quests = { v: T.v, atos: [...atos].sort((a, b) => a - b), registos, fora, aplicadas, pesadas, passos: [...passosDitos].sort((a, b) => a - b), premissas, desfecho, fim, ...(espera.length ? { espera } : {}), ...(pagas.length ? { pagas } : {}), ...(anuncio ? { anuncio } : {}) };
  const espinha = { ...esp0, quests, ...(fio ? { fio } : {}) };
  const estado = {};
  if (J(espinha) !== J(esp0)) estado.espinha = espinha;
  if (J(saber) !== J(E0.saber)) estado.saber = saber;
  if (J(h) !== J(h0)) estado.historia = h;
  if (personagem !== E0.personagem && J(personagem) !== J(E0.personagem)) estado.personagem = personagem;
  if (npcs !== E0.npcs && J(npcs) !== J(E0.npcs)) estado.npcs = npcs;
  if (factos !== E0.factos && J(factos) !== J(E0.factos)) estado.factos = factos;
  if (chao !== E0.chao && J(chao) !== J(E0.chao)) estado.chao = chao;
  return { estado, efeitos, notas, linhas, ...(achadosDoChip.length ? { achados: achadosDoChip } : {}), ...(fechou.etapas.length || fechou.quests.length ? { fechou } : {}) };
}

export function oTurnoDasQuests(estado, opcoes) {
  const E = obj(estado);
  if (!E) return null;
  try { return correr(E, opcoes, null); } catch { return null; }
}

/* oFatoDaQuestNoTurno(r) → { balanco: [linha] } | null (04/12, Pacote W)
   `r`: o que oTurnoDasQuests devolveu na corrida de antes da pauta. O passo que fechou e a quest que acabou,
   numa linha só do DE FATO — a pauta de um turno (pauta-do-turno.js#PAUTA_DE_UM_TURNO). O passo de escuta
   fica de fora (o balanço diz o que a pessoa conta: o-balanco-do-turno.js, secção 6b); sem nada, null. */
export function oFatoDaQuestNoTurno(r) {
  try {
    const f = obj(obj(r) && r.fechou);
    if (!f) return null;
    const FQ = O_FATO_DA_QUEST;
    const etapas = arr(f.etapas).filter((e) => obj(e) && !e.escuta && typeof e.etapa === "string" && e.etapa.trim());
    const quests = arr(f.quests).filter((q) => obj(q) && FQ.modo[q.estado] && typeof q.titulo === "string" && q.titulo.trim());
    const partes = [];
    if (etapas.length) partes.push(encher(FQ.etapa, { E: etapas.map((e) => e.etapa.trim()).join("», «") }));
    const fins = quests.map((q) => encher(FQ.fim, { T: q.titulo.trim(), C: FQ.modo[q.estado] }));
    if (!partes.length && !fins.length) return null;
    const linha = partes.length && fins.length ? partes[0] + FQ.antesDoFim + fins.join(FQ.juntar) : [...partes, ...fins].join(FQ.juntar);
    return { [FQ.secao]: [corta(linha, FQ.teto)] };
  } catch { return null; }
}

/* ============================================================
   O QUE O NARRADOR RECEBE — aMesaDasQuests(estado, { mundo, cena })
   `cena`: { presentes: [nomes], lugar } (a gente à vista e o sítio; a
   cidade é a do estado). A mão dele «está aqui» pela régua de
   `oVilaoNaPauta` — e a quest do ato põe-na quando o herói está numa das
   cidades dos papéis dela (é ali que ela acontece).
   ============================================================ */
export function aMesaDasQuests(estado, opcoes) {
  const E = obj(estado);
  const esq = E ? esqueletoDe(E) : null;
  if (!esq) return null;
  try {
    const T = QUESTS_DO_TURNO;
    const o = obj(opcoes) || {};
    const mundo = obj(o.mundo);
    const cena = obj(o.cena) || {};
    const h = garantirHistoria(E.historia);
    const Q = garantirQuestsDaEspinha(E.espinha.quests);
    const ctx = { estado: E, mundo, quests: Q.registos };
    const doAto = esq.atos.find((a) => a.ato === h.etapa) || null;
    const comQuest = !!(doAto && doAto.quest && !Q.fora.some((f) => f.id === doAto.quest));
    const R1 = comQuest ? Q.registos.find((r) => r.id === doAto.quest && r.estado === "aberta") || null : null;
    const ver = (R) => { try { return estadoDaQuest(R.id, R, ctx); } catch { return null; } };
    const v1 = R1 ? ver(R1) : null;
    const v2 = Q.registos.filter((r) => r.tipo === 2 && r.estado === "aberta").map(ver)
      .find((v) => v && v.estado === "aberta" && v.visivel && v.acesa && v.etapaTexto) || null;

    /* O PASSO: a etapa e UMA coisa que falta — a de um «algum» seriam as
       soluções todas, e o Narrador não as vê (§7).
       22/11 (a décima quinta sessão, QC1): mas a tela vê uma — o botão «Ir
       até A Capela do Afogado» esteve à vista nos 56 turnos, e a pauta calava
       «falta ir à Capela» por ser um «algum». O Narrador nunca sabe menos do
       que a tela mostra: do «algum», vai o caminho de ir ao lugar
       (`algumIr`), e só ele. */
    let passo = "";
    let faltaDoOu = "";
    const um = v1 && v1.estado === "aberta" && v1.etapaTexto ? v1 : null;
    if (um || v2) {
      const doAlgum = (fs) => {
        const a = arr(fs).find((x) => x && x.predicado === "algum");
        const c = a ? arr(a.caminhos).find((k) => k && k.texto && arr(k.predicados).some((p) => T.passo.algumIr.includes(p))) : null;
        return c ? { texto: c.texto } : null;
      };
      /* 23/11 (a décima sétima sessão, §1): O CAMINHO ALCANÇÁVEL. Quando o alvo
         direto do passo é do vilão e o herói ainda não o viu, a coisa que falta
         é o ramo que não passa por ele (quem consultar, onde vasculhar) — o
         mesmo que o botão da tela mostra (oRumoDaBusca). No turno do espólio
         cede, como a ponte do RUMO (pauta-do-turno.js, medido em teste-te9-motor
         §6 e teste-quadro-fiacao §8: a pauta está cheia, e o anúncio e O CASO
         chegam primeiro); volta no turno seguinte */
      const caminhoDe = (v, R) => {
        if (!v || !R || (Q.anuncio && arr(Q.anuncio.linhas).length)) return null;
        const F = questPorId(R.id);
        const doFio = (p) => !!(F && obj(F.papeis) && obj(F.papeis[p]) && F.papeis[p].de === "fio");
        const viu = (p) => arr(v.gente).some((g) => obj(g) && g.papel === p) || arr(v.sabidos).includes(p);
        const c = oCaminhoAlcancavel(v.falta, { papeis: obj(R.papeis) || {}, escondido: (at) => { const a = obj(arr(at.args)[0]); return !!(a && a.tipo === "pessoa" && doFio(a.papel) && !viu(a.papel)); } });
        return c ? { texto: c.texto } : null;
      };
      /* 03/12 (Pacote K, a 23.ª sessão, A-T18): «Chegar a Ingrid» com ela à frente, e a pauta sem o que
         fecha — o passo era um «algum» (vencer ou ganhar a confiança) sem caminho de ir, e a linha saía
         sem «falta». O que fecha o passo é a verdade do que o herói tem a fazer: sem caminho de ir nem
         caminho alcançável, vão os caminhos do «ou», cada um uma vez (o veto do herói fica de fora: o
         «algum» de uma decisão diz «tomar uma decisão», e as cartas estão na tela). */
      const doOu = (fs) => {
        const a = arr(fs).find((x) => x && x.predicado === "algum" && Array.isArray(x.opcoes));
        const ps = a ? [...new Set(a.opcoes.map((l) => arr(l).map((x) => x && x.texto).filter(Boolean).join(" e ")).filter(Boolean))] : [];
        if (!ps.length) return null;
        /* o mesmo alvo em todos os caminhos diz-se uma vez («vencer ou dar de cara com X», e não X duas vezes):
           a linha cabe na pauta sem tirar a de ninguém (o «O CASO» do quadro, teste-quadro-fiacao §8) */
        const ws = ps.map((p) => p.split(" "));
        let k = 0;
        while (ws.length > 1 && ws.every((w) => w.length > k + 1 && w[w.length - 1 - k] === ws[0][ws[0].length - 1 - k])) k++;
        return { texto: k >= 2 ? `${ws.map((w) => w.slice(0, w.length - k).join(" ")).join(" ou ")} ${ws[0].slice(-k).join(" ")}` : ps.join(" ou ") };
      };
      const f1 = um ? (arr(um.falta).find((x) => x && x.texto && x.predicado !== "algum") || caminhoDe(um, R1) || doAlgum(um.falta)) : null;
      /* o «ou» não entra na linha do PASSO (frente 2,48, que tirava O CASO da pauta cheia —
         teste-quadro-fiacao §8): vai à parte, em `faltaDoOu` (pauta.js, a secção «fecha», prio baixa) */
      const ou = um && !f1 ? doOu(um.falta) : null;
      if (ou) faltaDoOu = cabe([encher(T.passo.ou, { falta: ou.texto })], T.passo.teto);
      const f = f1;
      passo = cabe([
        T.passo.cabeca + (um ? um.etapaTexto : v2.etapaTexto),
        f ? encher(T.passo.falta, { falta: f.texto }) : "",
        um && v2 ? encher(T.passo.coracao, { etapa: minuscula(v2.etapaTexto) }) : "",
        aSituacaoDoPasso(um || v2, um ? R1 : Q.registos.find((r) => r && r.id === (v2 && v2.id)) || null, cena.presentes),
      ], T.passo.teto);
    }

    /* A MÃO DELE AQUI, e os vetos */
    let mao = "";
    const naoPode = [];
    const ficha = fichaDoVilao(E.espinha);
    if (ficha) {
      const F1 = R1 ? questPorId(R1.id) : null;
      const cidades = R1 ? Object.values(obj(R1.papeis) || {}).map((p) => obj(p) && p.cidade).filter(Boolean).map(norm) : [];
      const naCidadeDaQuest = !!(F1 && F1.mao && cidades.includes(norm(E.cidadeAtual)));
      const lugar = typeof cena.lugar === "string" ? cena.lugar : (obj(E.lugar) && E.lugar.nome) || "";
      const mv = oVilaoNaPauta(ficha, E, {
        cena: { presentes: arr(cena.presentes).filter((x) => typeof x === "string"), cidade: E.cidadeAtual, lugar, ...(naCidadeDaQuest ? { mao: F1.mao.tipo } : {}) },
        mundo, quests: paraOVilao(Q.registos),
      });
      mao = mv.momento || "";
      naoPode.push(...arr(mv.naoPode));
      /* 04/12 (Pacote U, a 25.ª, T18-a): o veto «sair da história por morte» protege quem está vivo. Morto na luta
         (osMortosDaLuta), a pessoa já saiu — e a linha seguinte (mortoNaLuta) diz o contrário dela: as duas juntas
         mandavam o Narrador manter vivo quem a mesa matou */
      let maoMorta = false;
      try { maoMorta = !!(R1 && um && um.mao && um.mao.papel && osMortosDaLuta(R1.id, R1, ctx).some((m) => m.papel === um.mao.papel)); } catch { maoMorta = false; }
      if (mao && um && um.mao && um.mao.quem && !maoMorta) naoPode.push(encher(T.veto, { quem: um.mao.quem }));
    }
    /* O FAVOR: o mais recente dos lugares onde o herói está agora */
    let favor = "";
    try {
      const aqui = favoresDoLivro(E.factos).filter((f) => avaliarCondicao(["esta_em", "lugar:x"], { estado: E, papeis: { x: { tipo: "lugar", nome: f.nome, id: f.id } }, mundo }));
      const f = aqui.sort((a, b) => (b.dia || 0) - (a.dia || 0))[0];
      if (f) {
        const F = f.de ? questPorId(f.de) : null;
        favor = corta(encher(T.favor.linha, { lugar: f.nome, desde: F ? encher(T.favor.desde, { titulo: F.titulo }) : "" }), T.favor.teto);
      }
    } catch { favor = ""; }
    /* TE9: O QUE O HERÓI LEVA — só no turno a seguir ao espólio (o anúncio
       que o fim desse turno apaga), com o veto ao lado */
    try {
      for (const R of Q.registos.filter((r) => r.estado === "aberta")) for (const m of osMortosDaLuta(R.id, R, ctx)) { const l = encher(T.mortoNaLuta, { quem: m.nome }); if (!naoPode.includes(l)) naoPode.push(l); }
    } catch { /* o morto que não se lê não apaga a mesa */ }
    const espolio = Q.anuncio ? [...Q.anuncio.linhas] : [];
    if (espolio.length) naoPode.push(LINHA_DO_ESPOLIO.naoPode);
    return { comQuest, passo, faltaDoOu, mao, naoPode, favor, espolio };
  } catch { return null; }
}

/* ============================================================
   O DIÁRIO — missoesDasQuests(estado, { mundo }) → [missão]
   ============================================================ */
export function missoesDasQuests(estado, opcoes) {
  const E = obj(estado);
  if (!E || !esqueletoDe(E)) return [];
  const Q = garantirQuestsDaEspinha(E.espinha.quests);
  const ctx = { estado: E, mundo: obj(obj(opcoes) && opcoes.mundo), quests: Q.registos };
  const out = [];
  const p = obj(E.personagem);
  const nivel = p && inteiro(p.nivel) >= 1 ? inteiro(p.nivel) : 1;
  const esq = esqueletoDe(E);
  const campanha = { atos: arr(esq && esq.atos).length || undefined, pagas: arr(Q.pagas) };
  for (const R of Q.registos) {
    try {
      const m = missaoDaQuest(R.id, R, ctx);
      if (!m) continue;
      let podePagar = null;
      try { podePagar = raridadeQuePodePagar(questPorId(R.id), R, { nivel, campanha, heroi: p, tipoDoLugar: tipoDoLugarDe }); } catch { podePagar = null; }
      out.push(podePagar ? { ...m, podePagar } : m);
    } catch { /* uma projeção torta não apaga o Diário */ }
  }
  return out;
}

/* ============================================================
   AS ESCOLHAS — o que está aberto agora, com o veredito
   escolhasDasQuests(estado, { mundo }) → [{ quest, titulo, chave, etapa,
     opcoes: [{ id, texto, ganha, custa, efeitos, custo, podeEscolher }] }]
   ============================================================ */
export function escolhasDasQuests(estado, opcoes) {
  const E = obj(estado);
  if (!E || !esqueletoDe(E)) return [];
  const Q = garantirQuestsDaEspinha(E.espinha.quests);
  const ctx = { estado: E, mundo: obj(obj(opcoes) && opcoes.mundo), quests: Q.registos };
  const out = [];
  for (const R of Q.registos) {
    if (R.estado !== "aberta") continue;
    try {
      const v = estadoDaQuest(R.id, R, ctx);
      if (!v || !v.visivel) continue;
      for (const chave of v.escolhas) {
        const ver = vereditoDaEscolha(R.id, R, chave, ctx);
        if (ver) out.push({ quest: R.id, titulo: v.titulo, ...ver });
      }
    } catch { /* uma escolha torta não esconde as outras */ }
  }
  return out;
}

/* ============================================================
   O CLIQUE — escolherNaQuestDoEstado(estado, quest, chave, opcao, { mundo })
   → null quando a escolha é recusada (não está aberta, a opção não existe,
   a bolsa não paga) | o mesmo que oTurnoDasQuests, sobre o estado com a
   escolha feita (o preço sai, a quest avança, o vilão lê a escolha).
   Irreversível: a tela mostra o veredito ANTES (escolhasDasQuests).
   ============================================================ */
export function escolherNaQuestDoEstado(estado, quest, chave, opcao, opcoes) {
  const E = obj(estado);
  if (!E || !esqueletoDe(E)) return null;
  try {
    const Q = garantirQuestsDaEspinha(E.espinha.quests);
    const R = Q.registos.find((r) => r.id === quest && r.estado === "aberta");
    if (!R) return null;
    const ctx = { estado: E, mundo: obj(obj(opcoes) && opcoes.mundo), quests: Q.registos };
    const R2 = escolherNaQuest(R.id, R, chave, opcao, ctx);
    if (!R2 || R2 === R) return null;
    const registos = Q.registos.map((r) => (r.id === R.id ? R2 : r));
    const E2 = { ...E, espinha: { ...E.espinha, quests: { ...Q, registos } } };
    const r = correr(E2, opcoes, E.espinha.quests);
    if (!r) return null;
    /* a espinha muda sempre (a escolha entrou no registo) */
    if (!r.estado.espinha) r.estado.espinha = E2.espinha;
    return r;
  } catch { return null; }
}

/* ============================================================
   O VILÃO NO DIÁRIO — oVilaoDasQuests(estado, { mundo })
   → null | o cartaz da sombra (plano-do-vilao.js#oVilaoNoDiario), com as
   quests do registo e o relógio de hoje. Só nos mundos novos.
   ============================================================ */
export function oVilaoDasQuests(estado, opcoes) {
  const E = obj(estado);
  if (!E || !esqueletoDe(E)) return null;
  try {
    const ficha = fichaDoVilao(E.espinha);
    if (!ficha) return null;
    const Q = garantirQuestsDaEspinha(E.espinha.quests);
    return oVilaoNoDiario(ficha, E, { quests: paraOVilao(Q.registos), mundo: obj(obj(opcoes) && opcoes.mundo) });
  } catch { return null; }
}

/* ============================================================
   A REVIRAVOLTA LIDA — verAsReviravoltas(estado) → null | { espinha }
   O herói abriu o Diário: cada quest com reviravolta guarda `vistaEm`
   ({ dia, n }: quantas tinham disparado), e o bilhete «a história virou»
   desce do topo para a linha do tempo (`estadoDaQuest().reviravolta.lida`).
   null quando não há nada por ler (a espinha fica a mesma).
   ============================================================ */
export function verAsReviravoltas(estado) {
  const E = obj(estado);
  if (!E || !esqueletoDe(E)) return null;
  const Q = garantirQuestsDaEspinha(E.espinha.quests);
  const dia = Math.max(0, inteiro(E.dia) || 0);
  let mudou = false;
  const registos = Q.registos.map((r) => {
    const n = arr(r.reviravoltas).length;
    if (!n || (obj(r.vistaEm) && inteiro(r.vistaEm.n) >= n)) return r;
    mudou = true;
    return { ...r, vistaEm: { dia, n } };
  });
  return mudou ? { espinha: { ...E.espinha, quests: { ...Q, registos } } } : null;
}

/* ============================================================
   A FRASE QUE É UMA CARTA — aEscolhaDaFrase(frase, escolhas)
   → null | { quest, chave, opcao }
   `escolhas`: o que escolhasDasQuests devolve. O jogador escreve em vez de
   tocar («pago a portagem», «entrego-o à guarda»): se a frase casa uma
   carta, e só uma, a encruzilhada abre com essa carta escolhida — e o botão
   continua a confirmar (o veredito antes do clique não se salta por se
   escrever). Casa pelo começo das palavras (QUESTS_DO_TURNO.frase): o
   verbo da carta vale mais; a carta que ganha tem de ganhar sozinha.
   Fica fora do catálogo da proposta da frase (motor/a-proposta-da-frase.js):
   quem chama pergunta aqui primeiro, com as escolhas abertas.
   ============================================================ */
const palavrasDe = (x) => norm(x).split(/[^a-z0-9]+/).filter((w) => w.length >= QUESTS_DO_TURNO.frase.curta && !QUESTS_DO_TURNO.frase.vazias.includes(w));
const casam = (a, b) => {
  const T = QUESTS_DO_TURNO.frase;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i >= T.minimo && i >= Math.min(a.length, b.length) - T.folga;
};
export function aEscolhaDaFrase(frase, escolhas) {
  /* 03/12 (Pacote K, a bancada da decisão, D9): «não vou queimar o livro» marcava a carta pelo verbo — a frase
     negada não escolhe (a-quest-ate-o-fim.js#aFraseNega, a mesma régua da porta do conteúdo) */
  if (aFraseNega(frase)) return null;
  const ws = palavrasDe(frase);
  if (!ws.length) return null;
  const cand = [];
  for (const e of arr(escolhas)) {
    if (!obj(e)) continue;
    for (const o of arr(e.opcoes)) {
      if (!obj(o) || typeof o.texto !== "string") continue;
      const ps = palavrasDe(o.texto);
      if (!ps.length) continue;
      /* o verbo da carta é o da frase (uma das primeiras palavras), ou a carta não é esta frase */
      if (!ws.slice(0, QUESTS_DO_TURNO.frase.cabeca).some((w) => casam(w, ps[0]))) continue;
      /* a décima terceira sessão (T37, T38): «Dagon, me devolve o elixir que eu te
         dei» casou com «devolver o livro a Thalia» pelo verbo só, e a frase foi
         engolida duas vezes. O OBJETO da frase (a primeira palavra com corpo
         depois do verbo) tem de ser o da carta; senão a frase segue o fluxo */
      const kV = ws.findIndex((w, i) => i < QUESTS_DO_TURNO.frase.cabeca && casam(w, ps[0]));
      const objeto = ws[kV + 1];
      if (!objeto || !ps.slice(1).some((p) => casam(objeto, p))) continue;
      let pontos = 0;
      ps.forEach((p, i) => { if (ws.some((w) => casam(w, p))) pontos += i === 0 ? QUESTS_DO_TURNO.frase.verbo : 1; });
      if (pontos > 0) cand.push({ quest: e.quest, chave: e.chave, opcao: o.id, pontos });
    }
  }
  if (!cand.length) return null;
  cand.sort((a, b) => b.pontos - a.pontos);
  if (cand[1] && cand[1].pontos === cand[0].pontos) return null;
  const { quest, chave, opcao } = cand[0];
  return { quest, chave, opcao };
}
