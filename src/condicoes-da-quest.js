/* ============================================================
   AS CONDIÇÕES DA QUEST — o vocabulário fechado (08/11/2026, Fase BQ · BQ3)

   A planta da biblioteca de quests (mente/plano-biblioteca-de-quests.md,
   §1, §3 e §6) contou 17 fechos de etapa que falharam e achou-lhes quatro
   causas. O livro de factos (BQ1, livro-de-factos.js) matou três: o nome
   como chave, o facto que dura um turno e a presença tomada como prova.
   Este módulo mata a quarta:

     (d) A CONDIÇÃO QUE O MUNDO NÃO PRODUZ. O marco de entrega que ninguém
         podia cumprir (retirado da espinha), o `ir_a` para um lugar que a
         etapa não sabia conferir (v9.117): uma etapa pedia um facto que
         nenhuma peça do jogo escrevia, e ficava presa para sempre, à vista
         de quem jogava.

   Aqui CADA PREDICADO DIZ DE ONDE LÊ e QUEM ESCREVE O QUE ELE LÊ (as
   `portas`: o módulo e a função do jogo). A suíte importa cada porta e
   confere que é uma função exportada — e a teste-ligacao já garante que
   toda função exportada tem leitor. Um predicado sem quem o escreva não
   pode ser ativo: fica `reservado`, com o motivo, e `validarCondicao`
   recusa-o. É o caso de `entregou` e `prometeu`, cujos factos o livro
   guarda com `porta: null` (TIPOS_DE_FACTO): ninguém no jogo os escreve
   ainda, e uma quest que os pedisse nunca fecharia.

   O ESTADO DA PRÓPRIA QUEST (BQ4, biblioteca-de-quests.js). `escolheu` e
   `etapa` nasceram reservados à espera de quem guardasse a escolha e a
   etapa feita; a BQ4 guarda-as no registo da quest (`escolherNaQuest`,
   `avancarQuest`) e passa-as aqui em `contexto.quest` — { feitas,
   escolhas, rotulos }. Leem só isso: nunca o livro, nunca a prosa. Os
   `rotulos` são as frases de mundo que a ficha dá à escolha e à etapa
   («pagar a portagem a Brás»), porque o vocabulário não as sabe.

   OS ARGUMENTOS SÃO PAPÉIS, NUNCA NOMES. A condição diz `papel:mentor`,
   `lugar:covil`, `item:carta`; quem é o mentor sai da criação do mundo, e
   o papel passa a id UMA VEZ (`resolverPapeis`), pelo MESMO elenco com que
   o livro escreve (elencoDoLivro, motor/livro-do-turno.js) — o id que a
   condição lê é o id que o livro escreveu, e nenhuma leitura compara
   nomes. Quem ainda não tem id (a pessoa que o registo ainda não conhece)
   procura-se no livro pelo nome guardado (pessoaDoLivro, a porta da BQ2),
   e enquanto nada a acha a condição não fecha: aparece no «o que falta».

   JULGA O RESULTADO, NÃO O MÉTODO (a planta, §2). `conversou(papel:x)` fecha
   seja qual for o caminho que pôs a conversa no livro: o Cronista, a ficha
   do ator, o registo da cena. A solução que ninguém previu fecha sozinha,
   porque produziu o facto.

   «O QUE FALTA», EM DADOS (§6). `julgarEtapa` devolve { feita, falta }, e
   cada entrada de `falta` é dado — o predicado, os papéis com o id e o
   nome, quanto tem e quanto precisa — com a frase de mundo ao lado
   (`texto`, dos modelos desta tabela), que a tela e a pauta leem. A frase
   nunca diz o nome de um mecanismo nem o de um papel: quem não tem nome é
   «alguém», «um lugar», «uma coisa».

   OS PRESSUPOSTOS (09/11/2026, Fase TE · TE2). Uma quest também pede coisas
   ANTES de existir: *O Morto Que Voltou a Casa* conta o que o companheiro
   disse «no primeiro dia», e isso só é verdade depois de dias de estrada; *O
   Teu Nome na Parede* põe um servo dele a vestir a cara do herói, e isso só
   é verdade quando a gente dele já sabe quem ele é. A planta
   (mente/plano-temperatura-e-espolios.md, §1.3) não quis uma segunda língua
   para isto: o pressuposto é uma condição DESTE vocabulário, e faltavam três
   predicados, os três com o tracker vivo — `camada` (a camada da revelação
   do vilão, que `camadaDoVilao` sobe e guarda no registo dele),
   `sabe_nome` (o nome do herói na boca dele: a mesma conta de `sabeONome`)
   e `convivencia` (os dias de estrada com alguém: os vistos do elenco, e
   quem o herói conhece de antes da campanha passa logo).

   PURO E DETERMINÍSTICO. Nenhuma sorte, nenhum relógio: tudo sai do
   estado (a forma do save, estado.js) que entra por argumento, que nunca
   é mutado. O `null` e o lixo não fecham nada e nunca lançam.
   ============================================================ */
import {
  idDaPessoa, idDoLugar, pessoaDoLivro, grauDeAfeicao,
  conheceu, conversou, derrotou, poupou, afeicaoAlcancada, esteve, descobriu, deveFavor, encontrou,
  carimboDoFacto,
} from "./livro-de-factos.js";
import { elencoDoLivro } from "./motor/livro-do-turno.js";
import { situacaoDe, SITUACOES, lugarConcluido } from "./mundo-base.js";
import { RELACOES_NPC, estadoSemVolta } from "./npcs.js";
import { MARCOS_VINCULO } from "./vinculos.js";
import { contrair } from "./lugar.js";
/* TE2: os trackers dos três pressupostos. O registo do vilão lê-se cru
   (espinha.fio.vilao), pela mesma régua de garantirRegistroDoVilao: o
   plano-do-vilao.js importa este módulo, e importá-lo de volta faria um
   ciclo — a suíte prova que as duas leituras dão o mesmo. */
import { FASES, ARQUETIPOS } from "./vilao.js";
import { garantirSaber } from "./antagonista.js";
import { garantirElencoDoSave, VISTOS } from "./elenco.js";
import { lacoDeAntes } from "./companheiro-inicial.js";
/* etapa 4 da identidade: o homônimo da base e os apelidos de uma pessoa no livro */
import { aliasDaPessoa, genteDaCidade, idsDaGente, palavrasDoNome, oMundoDaGente } from "./quem-e-quem.js";

/* ---------------- OS PAPÉIS ----------------
   O prefixo do argumento diz o tipo do papel: `papel:mentor` é uma pessoa,
   `lugar:covil` um lugar, `item:carta` uma coisa. `semNome`: o que a frase
   diz quando o papel ainda não tem nome (nunca o nome do papel, que é
   bastidor). `artigos`: o que sai da frente do nome de uma coisa, para
   «a carta» achar a «carta selada» na bolsa. O nome do papel é minúsculo,
   sem acento: `[a-z0-9_]`, até 40. */
export const PAPEIS_DA_CONDICAO = Object.freeze({
  papel: Object.freeze({ tipo: "pessoa", semNome: "alguém" }),
  lugar: Object.freeze({ tipo: "lugar", semNome: "um lugar" }),
  item: Object.freeze({ tipo: "item", semNome: "uma coisa", artigos: Object.freeze(["o", "a", "os", "as", "um", "uma", "uns", "umas"]) }),
});
const RX_ARGUMENTO = /^(papel|lugar|item):([a-z0-9_]{1,40})$/;
/* o argumento de texto (a escolha, a opção, a etapa): um id da ficha */
const RX_TEXTO = /^[a-z0-9_]{1,40}$/;
const TIPO_DO_PREFIXO = Object.freeze(Object.fromEntries(Object.entries(PAPEIS_DA_CONDICAO).map(([k, v]) => [k, v.tipo])));

/* ---------------- DE ONDE SE LÊ ----------------
   As fontes, e o campo do estado (estado.js) de cada uma. */
export const FONTES_DA_CONDICAO = Object.freeze({
  livro: "estado.factos — o livro de factos (livro-de-factos.js)",
  ficha: "estado.npcs, estado.personagem.grupo, estado.lugar e estado.cidadeAtual — o registo e a cena",
  base: "estado.baseMundo — os mortos, as situações e as masmorras concluídas (mundo-base.js)",
  dia: "estado.dia — o dia do mundo",
  inventario: "estado.personagem: inventario, equipamento e equipados",
  quest: "contexto.quest — o registo da quest aberta (biblioteca-de-quests.js): as etapas feitas e as escolhas",
  vilao: "estado.espinha.fio.vilao e estado.saber — o registo do vilão (a camada, o nome do herói) e o livro dele (plano-do-vilao.js)",
  elenco: "estado.elenco — os dias em que o herói viu cada pessoa (elenco.js, os vistos)",
});

/* ---------------- OS LIMITES ----------------
   `profundidade`: quantos combinadores dentro uns dos outros (a mais funda
   das três quests da planta usa dois). `filhos`: quantos ramos um
   combinador leva (o passo do Salvo-Conduto, o maior, leva três).
   `contagem`: a frase do progresso quando o predicado conta (conversou,
   consultou, afeição, dia) e precisa de mais de um. */
export const LIMITES_DA_CONDICAO = Object.freeze({
  profundidade: 6,
  filhos: 8,
  contagem: " ({tem} de {precisa})",
  /* AE (miúdo 3): as palavras iguais no fim de todos os caminhos de um «algum» que se dizem uma vez só */
  caudaComum: 2,
  artigos: Object.freeze(["o", "a", "os", "as", "um", "uma"]),
});

/* ---------------- OS COMBINADORES ----------------
   `todos`: todos os ramos; `algum`: pelo menos um; `nenhum`: nenhum
   (o veto: «sem sair de», «sem que morra»); `pelo_menos`: N dos ramos, o
   número vem primeiro (`["pelo_menos", 2, a, b, c]`: as três pistas, das
   quais duas chegam). `junta`: como as frases dos ramos se ligam no «o
   que falta». `minimo`: quantos ramos o combinador exige. */
export const COMBINADORES = Object.freeze({
  todos: Object.freeze({ junta: " e ", minimo: 1 }),
  algum: Object.freeze({ junta: " ou ", minimo: 1 }),
  nenhum: Object.freeze({ junta: " e ", minimo: 1, evitar: "evitar: {0}" }),
  pelo_menos: Object.freeze({ junta: " · ", minimo: 1, frase: "{n} de: {0}" }),
});

/* ---------------- O VOCABULÁRIO ----------------
   Cada predicado:
     args   — por ordem: { tipo: "pessoa" | "lugar" | "item" } (um papel),
              { tipo: "numero", omissao, min, max } ou { tipo: "opcao", de };
     le     — as fontes (FONTES_DA_CONDICAO);
     facto  — o tipo de facto do livro que lê (TIPOS_DE_FACTO), quando lê o livro;
     portas — quem escreve no jogo o que ele lê: [modulo, funcao, o quê];
     volta  — false quando o facto, uma vez verdade, não deixa de o ser
              (conhecer, falar, morrer): um `nenhum` sobre ele, já verdade,
              não se cumpre mais (`impossivel` no «o que falta»);
     texto  — a frase de mundo, com {0}, {1} para os argumentos;
     diz    — num argumento de opção: a frase de mundo de cada valor, quando
              o valor é bastidor (a camada «rosto» diz-se «ver-lhe a cara»);
     rotulo — onde a frase de mundo vem do registo da quest (contexto.quest
              .rotulos), quando o vocabulário não a sabe: a chave, com os
              argumentos em {0}, {1};
     nao    — a frase do veto (dentro de `nenhum`);
     reservado — o motivo, quando ninguém escreve ainda o facto: o
              predicado existe para a planta, e nenhuma quest o pode usar;
     acontece — (05/12, Pacote Y do lote da 21.ª) o predicado é um
              ACONTECIMENTO, e numa quest só conta o que se deu DEPOIS de
              ela nascer. O critério, e é ele que decide (a suíte confere-o
              predicado a predicado): lê só o livro (`le: ["livro"]`) e o
              facto que lê é dos que o jogo volta a escrever cada vez que
              acontece outra vez (TIPOS_DE_FACTO.renova: ver, falar, vencer,
              dar de cara, pisar o lugar). O que lê estado (estar no lugar,
              ter o item, a morte, a situação, a relação) ou saber que não
              se repete (o segredo que caiu, o favor devido) continua como
              era. A régua: o carimbo do facto (livro-de-factos.js,
              O_CARIMBO_DO_FACTO) maior que o `marco` da quest — o número
              do livro quando ela nasceu (contexto.quest.marco). Sem marco
              (a quest de antes desta versão, a que nasceu com o livro
              vazio, a pergunta que não é de quest nenhuma), conta como
              sempre contou.
     diante — (05/12, Pacote AC do lote da 21.ª, a 27.ª sessão) o facto só
              nasce de uma cena em que o herói e a pessoa (o primeiro
              argumento) estão no MESMO sítio, e é a cena que o escreve no
              livro: vê-la, falar com ela, vencê-la, poupá-la, dar de cara com
              ela — os acontecimentos («acontece») de uma pessoa, e só eles.
              A afeição, a morte, a situação, a relação, ter ao lado e chegar
              onde ela está dizem da pessoa, não do encontro. Arrancar o que
              alguém sabe («consultou») também fica de fora, e por decisão
              jogada: na 12.ª sessão do Mestre vivo (T25, T26) o receptador
              consultado aparecia na toca da fera, a falar — consultar é ir
              ter com a pessoa, onde ela vive (a-pessoa-do-passo.js,
              A_PESSOA_DO_PASSO.noLugarDoPasso);
     pisa   — (idem) o predicado pede o herói NUM lugar (o primeiro
              argumento): ir a ele, estar nele.
              O CRITÉRIO DA GENTE NO LUGAR, e é ele que decide (a suíte
              teste-a-gente-da-quest-no-lugar.mjs confere-o predicado a
              predicado): um «todos» de uma etapa que junta UM só lugar
              («pisa») e um encontro («diante») com uma pessoa põe essa
              pessoa naquele lugar enquanto a etapa está aberta — «ouvir X
              pela grade da cela» tem X na cela. Quem o aplica é a biblioteca
              (biblioteca-de-quests.js, ondeAQuestPoe), quando a quest nasce
              e quando a etapa muda (motor/quests-do-turno.js).
   A afeição vai de 1 a MARCOS_VINCULO.length (a régua do livro, §3). */
const P = (modulo, funcao, oque) => Object.freeze({ modulo, funcao, oque });
const A = Object.freeze({
  pessoa: Object.freeze({ tipo: "pessoa" }),
  lugar: Object.freeze({ tipo: "lugar" }),
  item: Object.freeze({ tipo: "item" }),
  vezes: Object.freeze({ tipo: "numero", omissao: 1, min: 1, max: 20 }),
});
const PORTA_DO_CRONISTA = P("src/motor/cronista-do-turno.js", "oAceitoDoCronista", "o efeito «factos» do Cronista: falou_com, os segredos, os nomeados");
const PORTA_DA_CENA = P("src/motor/livro-do-turno.js", "oQueACenaDaAoLivro", "o fim da resposta: quem está à vista, o lugar, a afeição do grupo");
const PORTA_DA_LUTA = P("src/motor/luta-do-turno.js", "caidosParaOLivro", "o fim da luta: os caídos, com rendido, desacordado e fugiu");
const A_TEXTO = Object.freeze({ tipo: "texto" });
/* TE2: as camadas que se podem pressupor (o rumor é sempre verdade: não se
   pede), e a frase de mundo de cada uma — o nome da camada é bastidor */
const ORDEM_DA_CAMADA = Object.freeze(Object.fromEntries(FASES.map((f) => [f.id, f.ordem])));
const A_CAMADA = Object.freeze({
  tipo: "opcao",
  de: Object.freeze(FASES.filter((f) => f.ordem > 0).map((f) => f.id)),
  diz: Object.freeze({
    marca: "ver a assinatura dele na obra",
    mao: "dar de caras com a gente dele",
    rosto: "ver-lhe a cara",
    guerra: "ver o plano dele à luz do dia",
    queda: "chegar à hora dele",
  }),
});
export const CONDICOES = Object.freeze({
  conheceu: Object.freeze({
    args: [A.pessoa], le: ["livro"], facto: "visto", volta: false, acontece: true, diante: true,
    portas: [PORTA_DA_CENA, PORTA_DO_CRONISTA, PORTA_DA_LUTA],
    texto: "encontrar {0} frente a frente", nao: "nunca se cruzar com {0}" }),
  conversou: Object.freeze({
    args: [A.pessoa, A.vezes], le: ["livro"], facto: "falou", volta: false, acontece: true, diante: true,
    portas: [PORTA_DO_CRONISTA],
    texto: "falar com {0}", nao: "nunca falar com {0}" }),
  afeicao: Object.freeze({
    args: [A.pessoa, Object.freeze({ tipo: "numero", omissao: 1, min: 1, max: MARCOS_VINCULO.length })],
    le: ["livro", "ficha"], facto: "afeicao", volta: true,
    portas: [PORTA_DA_CENA, P("src/npcs.js", "firmarLaco", "o laço com quem não anda no grupo")],
    texto: "ganhar a confiança de {0}", nao: "perder a confiança de {0}" }),
  derrotou: Object.freeze({
    args: [A.pessoa], le: ["livro"], facto: "derrotado", volta: false, acontece: true, diante: true,
    portas: [PORTA_DA_LUTA],
    texto: "vencer {0}", nao: "não lutar com {0}" }),
  poupou: Object.freeze({
    args: [A.pessoa], le: ["livro"], facto: "derrotado", volta: true, acontece: true, diante: true,
    portas: [PORTA_DA_LUTA],
    texto: "vencer {0} e deixar com vida", nao: "não poupar {0}" }),
  /* S7 (17/11, o clímax da quest): o encontro de verdade — a besta EM CENA,
     pelo cartão do encontro (a luta, a palavra, a espreita, a captura). É o
     que a etapa de confronto exige (O_CLIMAX_DA_QUEST, biblioteca-de-quests) */
  encontrou: Object.freeze({
    args: [A.pessoa], le: ["livro"], facto: "encontrado", volta: false, acontece: true, diante: true,
    portas: [P("src/o-confronto-da-quest.js", "oLivroDoEncontro", "o cartão do encontro com quem a quest põe à frente: o sistema escreve «encontrado» no livro")],
    /* 05/12 (Pacote AE, a 27.ª, miúdo 3): «dar de cara com» não diz o que fazer — o encontro é o herói indo até
       quem a quest põe à frente (o cartão do encontro abre ali) */
    texto: "ir ao encontro de {0}", nao: "nunca ir ao encontro de {0}" }),
  morto: Object.freeze({
    args: [A.pessoa], le: ["livro", "base", "ficha"], facto: "derrotado", volta: false,
    portas: [P("src/mundo-base.js", "matar", "o nome riscado no registo do mundo"), PORTA_DA_LUTA],
    texto: "a morte de {0}", nao: "manter {0} com vida" }),
  situacao: Object.freeze({
    args: [A.pessoa, Object.freeze({ tipo: "opcao", de: Object.freeze(Object.values(SITUACOES)) })],
    le: ["base"], volta: true,
    portas: [P("src/mundo-base.js", "porSituacao", "a situação de quem importa: livre, cativa, ferida, escondida")],
    texto: "ver {0} {1}", nao: "impedir que {0} fique {1}" }),
  relacao: Object.freeze({
    args: [A.pessoa, Object.freeze({ tipo: "opcao", de: Object.freeze(Object.keys(RELACOES_NPC)) })],
    le: ["ficha"], volta: true,
    portas: [P("src/npcs.js", "mesclarNPC", "a relação na ficha do registo")],
    texto: "ter {0} como {1}", nao: "não ter {0} como {1}" }),
  consultou: Object.freeze({
    args: [A.pessoa, A.vezes], le: ["ficha"], volta: false,
    portas: [P("src/npcs.js", "registrarConsulta", "a informação arrancada a alguém")],
    texto: "arrancar o que {0} sabe", nao: "nunca perguntar a {0}" }),
  /* 03/12 (a 21.ª sessão jogada, B-T16): quem a quest manda LEVAR não é recruta.
     O menino da quest entrou no grupo como «Engenheiro · nível 1» com poder de
     combate. Quem é levado ACOMPANHA (estado.personagem.acompanham, o-acompanhante.js):
     anda com o herói, sem ficha de luta. Os dois contam para «ter ao seu lado». */
  acompanha: Object.freeze({
    args: [A.pessoa], le: ["ficha"], volta: true,
    portas: [
      P("src/companheiro-inicial.js", "juntarCompanheiroInicial", "quem entra no grupo"),
      P("src/o-acompanhante.js", "comOAcompanhante", "quem a quest manda levar, e passa a andar com o herói sem ser do grupo"),
    ],
    texto: "ter {0} ao seu lado", nao: "seguir sem {0}" }),
  /* 03/12 (a 21.ª sessão jogada, B-T16): A ENTREGA. «Levar X de volta a Y» fechava
     por `conversou Y 2` — a conta de conversas que já tinham acontecido —, e o
     passo fechou NA GUILDA, ao recrutar o menino, longe da mãe. Entregar é estar
     onde a pessoa está: o sítio dela (a casa que o papel traz, `local`, ou o do
     registo da gente) é um dos sítios onde o herói está agora. */
  esta_com: Object.freeze({
    args: [A.pessoa], le: ["ficha"], volta: true,
    portas: [P("src/motor/meio-do-turno.js", "registrarOLugar", "onde o herói está agora, contra o lugar onde a pessoa está")],
    texto: "chegar onde {0} está", nao: "ficar longe de {0}" }),
  esteve: Object.freeze({
    args: [A.lugar], le: ["livro"], facto: "esteve", volta: false, acontece: true, pisa: true,
    portas: [PORTA_DA_CENA],
    texto: "ir a {0}", nao: "nunca pôr os pés em {0}" }),
  esta_em: Object.freeze({
    args: [A.lugar], le: ["ficha"], volta: true, pisa: true,
    portas: [P("src/motor/meio-do-turno.js", "registrarOLugar", "onde o herói está agora")],
    texto: "estar em {0}", nao: "sair de {0}" }),
  /* MC5 (11/11): a segunda porta é a do SISTEMA — a busca que acha o
     segredo que o passo planta (a-quest-manda.js) escreve o facto pelo id
     do papel, diga a prosa o que disser. Antes, só o Cronista o escrevia, e
     só com os segredos da espinha: o passo «descobrir o que X esconde» não
     tinha quem o cumprisse pelo jogo (a 18.ª sessão, defeito 1). */
  descobriu: Object.freeze({
    args: [A.lugar], le: ["livro"], facto: "descobriu", volta: false,
    portas: [PORTA_DO_CRONISTA, P("src/a-quest-manda.js", "oLivroDoAchado", "a busca que acha o segredo do passo: o sistema escreve «descobriu» no livro")],
    texto: "descobrir o que {0} esconde", nao: "deixar {0} guardar o segredo" }),
  /* 09/11 (as consequências caladas): o favor que uma quest deixou a dever
     (o efeito «favor», escrito no livro pelo motor das quests) — uma quest
     seguinte pode pedi-lo («ter a dever {0}») ou vetá-lo */
  deve_favor: Object.freeze({
    args: [A.lugar], le: ["livro"], facto: "favor", volta: false,
    portas: [P("src/motor/quests-do-turno.js", "oTurnoDasQuests", "as consequências das quests: o efeito «favor» escreve-o no livro de factos")],
    texto: "ter {0} devendo um favor a você", nao: "nunca ficar com {0} devendo nada a você" }),
  concluiu: Object.freeze({
    args: [A.lugar], le: ["base"], volta: false,
    portas: [P("src/mundo-base.js", "concluirLugar", "a masmorra que chegou ao fundo")],
    texto: "chegar ao fundo de {0}", nao: "não descer até ao fundo de {0}" }),
  tem: Object.freeze({
    args: [A.item], le: ["inventario"], volta: true,
    portas: [P("src/motor/aplicar.js", "aplicar", "o que a resposta põe na bolsa"), PORTA_DO_CRONISTA],
    texto: "ter {0}", nao: "livrar-se de {0}" }),
  dia: Object.freeze({
    args: [Object.freeze({ tipo: "numero", omissao: 1, min: 1, max: 100000 })], le: ["dia"], volta: false,
    portas: [P("src/motor/tempo-do-turno.js", "osMinutosAndam", "o relógio do mundo, que vira o dia")],
    texto: "esperar até ao dia {0}", nao: "acabar antes do dia {0}" }),
  /* ---- TE2 (09/11): os pressupostos — o que tem de ser verdade para a
     quest poder existir (a ficha diz `pressupoe`), com tracker vivo ---- */
  camada: Object.freeze({
    args: [A_CAMADA], le: ["vilao"], volta: false,
    portas: [P("src/plano-do-vilao.js", "camadaDoVilao", "a camada da revelação, que sobe pelo facto (SOBE_A_CAMADA) e nunca desce")],
    texto: "{0}", nao: "antes de {0}" }),
  sabe_nome: Object.freeze({
    args: [], le: ["vilao"], volta: false,
    portas: [P("src/plano-do-vilao.js", "reagirAoHeroi", "a reação que lhe ensina o nome do herói: o servo poupado que volta, a oferta aceite")],
    texto: "que ele saiba o seu nome", nao: "sem que ele saiba o seu nome" }),
  /* os dias contam-se do primeiro em que o herói viu a pessoa (os vistos do
     elenco guardam os últimos VISTOS.porPessoa dias distintos: por isso o
     teto é um a menos, e a conta nunca mente); quem o herói conhece de antes
     da campanha (lacoDeAntes) passa logo */
  convivencia: Object.freeze({
    args: [A.pessoa, Object.freeze({ tipo: "numero", omissao: 3, min: 1, max: VISTOS.porPessoa - 1 })],
    le: ["elenco", "ficha", "dia"], volta: false,
    portas: [
      P("src/companheiro-inicial.js", "juntarCompanheiroInicial", "o companheiro que entra no grupo, visto no dia em que entra"),
      P("src/elenco.js", "vistosDaNarrativa", "cada dia em que a narração cita alguém pelo nome"),
    ],
    texto: "fazer estrada com {0}", nao: "antes de fazer estrada com {0}" }),
  /* ---- o estado da própria quest (BQ4): ativos desde que o registo existe ---- */
  escolheu: Object.freeze({
    args: [A_TEXTO, A_TEXTO], le: ["quest"], volta: false,
    portas: [P("src/biblioteca-de-quests.js", "escolherNaQuest", "a decisão do herói, com o veredito antes do clique, guardada no registo da quest")],
    texto: "tomar uma decisão", nao: "não decidir", rotulo: "{0}:{1}" }),
  etapa: Object.freeze({
    args: [A_TEXTO], le: ["quest"], volta: false,
    portas: [P("src/biblioteca-de-quests.js", "avancarQuest", "a etapa que fecha, guardada no registo da quest com o dia e o ramo")],
    texto: "dar o passo anterior", nao: "antes do passo anterior", rotulo: "etapa:{0}" }),

  /* ---- reservados: a planta pede-os, e o jogo ainda não escreve o facto ---- */
  entregou: Object.freeze({
    args: [A.item, A.pessoa], le: ["livro"], facto: "recebeu", volta: false, portas: [],
    texto: "entregar {0} a {1}", nao: "não entregar {0} a {1}",
    reservado: "o livro guarda `recebeu` (TIPOS_DE_FACTO), mas nenhuma peça do jogo o escreve: porta null" }),
  prometeu: Object.freeze({
    args: [A.pessoa], le: ["livro"], facto: "prometeu", volta: false, portas: [],
    texto: "dar a palavra a {0}", nao: "não prometer nada a {0}",
    reservado: "o livro guarda `prometeu` (TIPOS_DE_FACTO), mas nenhuma peça do jogo o escreve: porta null" }),
  relogio: Object.freeze({
    args: [Object.freeze({ tipo: "texto" }), A.vezes], le: [], volta: false, portas: [],
    texto: "o tempo a correr", nao: "o tempo parado",
    reservado: "o relógio cheio SAI da lista (relogios.js, avancar), e o que saiu não diz se encheu ou se foi vencido: o predicado mentiria até se guardar o fim do relógio" }),
});

/* ---------------- utilidades ---------------- */
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const semAc = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const palavras = (s) => semAc(s).replace(/[^a-z0-9]+/g, " ").trim();
const semArtigo = (s) => {
  const ps = String(s).split(" ").filter(Boolean);
  while (ps.length > 1 && PAPEIS_DA_CONDICAO.item.artigos.includes(ps[0])) ps.shift();
  return ps.join(" ");
};
const inteiro = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : null);
const preencher = (modelo, valores) => contrair(String(modelo).replace(/\{(\w+)\}/g, (m, k) => (valores[k] != null ? String(valores[k]) : m)));
const RX_ID_PESSOA = /^(npc\|.+|[^|]+\|gente\|.+)$/;

/* ---------------- A PESSOA POR ID (etapa 4 da identidade, 23/11) ----------------
   A gente da base de uma cidade, refeita pela semente (genteDaCidade), para
   duas leituras: o papel que é de um HOMÔNIMO da base (duas Tabithas na
   mesma cidade) ganha o id dele pela casa que o papel diz (`local`), e não o
   do primeiro; e o fato gravado sob o apelido (`npc|Tabitha`, o registo)
   conta para a pessoa do papel (`Cidade|gente|Tabitha`) pelo alias do
   catálogo (aliasDaPessoa). Sem semente nem cidade: a lista vazia, e tudo
   como antes. */
function aGenteDe(E, mundo) {
  const cache = new Map();
  /* 03/12 (Pacote Q): a semente e o mundo da gente saem da fonte única (quem-e-quem.js#oMundoDaGente) */
  const W = oMundoDaGente(E, mundo);
  return (cidade) => {
    const nome = typeof cidade === "string" ? cidade.trim() : "";
    if (!nome) return [];
    if (!cache.has(nome)) {
      let g = [];
      try {
        const cid = arr(obj(E.mapa) && E.mapa.cidades).find((x) => obj(x) && x.nome === nome);
        g = cid ? genteDaCidade(W.semente, cid, W) : [];
      } catch { g = []; }
      cache.set(nome, g);
    }
    return cache.get(nome);
  };
}
/* o id do homônimo da base pela casa do papel: só quando o nome é de MAIS de
   um na cidade (o caso que antes dava o id do primeiro, fosse quem fosse) */
function idDoHomonimoDaBase(p, gente) {
  const cidade = typeof p.cidade === "string" ? p.cidade.trim() : "";
  const local = semAc(typeof p.local === "string" ? p.local : "").trim();
  if (!cidade || !local) return "";
  const ps = palavrasDoNome(p.nome).join(" ");
  const g = arr(gente);
  const mesmos = g.map((x, i) => [x, i]).filter(([x]) => obj(x) && palavrasDoNome(x.nome).join(" ") === ps);
  if (mesmos.length < 2) return "";
  const naCasa = mesmos.filter(([x]) => { const l = semAc(x.local).trim(); return !!l && (l === local || l.includes(local) || local.includes(l)); });
  if (naCasa.length !== 1) return "";
  const ids = idsDaGente(g, cidade);
  return ids[naCasa[0][1]] || "";
}
/* o registo do vilão, cru (espinha.fio.vilao), com a régua de
   garantirRegistroDoVilao para o que aqui se lê: sem arquétipo que exista
   não há registo, e a camada torta é o rumor */
function registoDoVilao(E) {
  const esp = obj(E.espinha);
  const fio = esp && obj(esp.fio);
  const v = fio && obj(fio.vilao);
  if (!v || typeof v.arquetipo !== "string" || !ARQUETIPOS.some((a) => a.id === v.arquetipo)) return null;
  return { camada: ORDEM_DA_CAMADA[v.camada] != null ? v.camada : "rumor", nomeDoHeroi: obj(v.nomeDoHeroi) };
}

/* ---------------- DO PAPEL AO ID ----------------
   resolverPapeis(papeis, estado, { mundo }) → { papeis, pendentes }
   `papeis`: o que a criação do mundo preencheu, por nome do papel —
     { mentor: { tipo: "pessoa", nome }, covil: { tipo: "lugar", nome,
       cidade, chave? }, carta: { tipo: "item", nome } }.
   Cada um sai com { tipo, nome, id } — o id que o livro escreve para ele:
     · pessoa: o id que já traz; senão `idDaPessoa` com o elenco do livro
       (o mesmo de `anotarTurno`); senão o livro pelo nome guardado
       (`pessoaDoLivro`, na cidade do herói);
     · lugar: a `chave` da base que a criação já sabe; senão `idDoLugar`
       com a CIDADE DO LUGAR e a ponte da base — a mesma régua com que o
       livro escreve `esteve` e `descobriu`. Sem chave nem cidade, fica
       pendente: o livro põe a cidade no id de todo sítio, e adivinhá-la
       pela cidade onde o herói está agora fixaria, de uma vez, o id errado
       (a cidade é um lugar como os outros: `{ tipo: "lugar", cidade }`);
     · item: as palavras do nome (o inventário não tem ids).
   Idempotente: um id que já veio fica, e chamar de novo não o muda — o
   papel passa a id UMA VEZ, e quem guarda o resultado guarda o id.
   `pendentes`: os papéis que ainda não têm id (ou que vieram tortos). */
export function resolverPapeis(papeis, estado, opcoes) {
  const E = obj(estado) || {};
  const o = obj(opcoes) || {};
  const entrada = obj(papeis) || {};
  const out = {}, pendentes = [];
  let elenco = null;
  const genteDe = aGenteDe(E, o.mundo);
  const doElenco = () => {
    if (!elenco) {
      try { elenco = elencoDoLivro(E, { mundo: obj(o.mundo) || obj(E.mundo) }); } catch { elenco = {}; }
    }
    return elenco;
  };
  for (const nome of Object.keys(entrada)) {
    const p = obj(entrada[nome]);
    const tipo = p && Object.values(TIPO_DO_PREFIXO).includes(p.tipo) ? p.tipo : null;
    if (!tipo) { pendentes.push(nome); continue; }
    const rotulo = typeof p.nome === "string" ? p.nome.trim() : "";
    let id = typeof p.id === "string" ? p.id : "";
    let mostra = rotulo;
    if (tipo === "pessoa") {
      if (!RX_ID_PESSOA.test(id)) id = "";
      if (!id && rotulo) id = idDoHomonimoDaBase(p, genteDe(p.cidade));
      if (!id && rotulo) {
        const r = idDaPessoa(rotulo, doElenco());
        if (r.id) { id = r.id; mostra = rotulo || r.nome; }
      }
      if (!id && rotulo) id = pessoaDoLivro(E.factos, rotulo, { cidade: typeof E.cidadeAtual === "string" ? E.cidadeAtual : "" });
    } else if (tipo === "lugar") {
      if (!id.includes("|")) id = "";
      const cidade = typeof p.cidade === "string" ? p.cidade.trim() : "";
      if (!id && (typeof p.chave === "string" || cidade)) {
        id = idDoLugar({ nome: rotulo, cidade, chave: p.chave }, { cidade, chaveDoLugar: doElenco().chaveDoLugar });
      }
      if (!mostra) mostra = cidade;
    } else {
      id = id || semArtigo(palavras(rotulo));
    }
    if (!mostra && id) mostra = id.split("|").pop();
    out[nome] = { tipo, nome: mostra, id };
    if (!id) pendentes.push(nome);
  }
  return { papeis: out, pendentes };
}

/* ---------------- VALIDAR ----------------
   validarCondicao(cond, papeis) → { ok, erros }
   A forma: um predicado é [nome, ...args]; um combinador é [nome, ...ramos]
   (`pelo_menos` com o número antes dos ramos). Recusa o predicado que não
   existe, o RESERVADO, o argumento que não é do tipo, o papel que a quest
   não declara (ou que é de outro tipo), o número fora da régua, e a árvore
   funda ou larga demais (LIMITES_DA_CONDICAO). `papeis`: os declarados,
   { nome: { tipo } } — sem eles, só a forma se confere. */
export function validarCondicao(cond, papeis) {
  const erros = [];
  const decl = obj(papeis);
  const ver = (c, onde, prof) => {
    if (!Array.isArray(c) || typeof c[0] !== "string") { erros.push(`${onde}: não é uma condição`); return; }
    const nome = c[0];
    if (prof > LIMITES_DA_CONDICAO.profundidade) { erros.push(`${onde}: funda demais`); return; }
    const comb = COMBINADORES[nome];
    if (comb) {
      let ramos = c.slice(1);
      if (nome === "pelo_menos") {
        const n = c[1];
        ramos = c.slice(2);
        if (!Number.isInteger(n) || n < 1 || n > ramos.length) erros.push(`${onde}: pelo_menos precisa de um número entre 1 e o número de ramos`);
      }
      if (ramos.length < comb.minimo) erros.push(`${onde}: ${nome} sem ramos`);
      if (ramos.length > LIMITES_DA_CONDICAO.filhos) erros.push(`${onde}: ${nome} com ramos demais`);
      ramos.forEach((r, i) => ver(r, `${onde}.${nome}[${i}]`, prof + 1));
      return;
    }
    const def = CONDICOES[nome];
    if (!def) { erros.push(`${onde}: o predicado «${nome}» não existe`); return; }
    if (def.reservado) { erros.push(`${onde}: o predicado «${nome}» está reservado — ${def.reservado}`); return; }
    const args = c.slice(1);
    if (args.length > def.args.length) erros.push(`${onde}: ${nome} com argumentos a mais`);
    def.args.forEach((a, i) => {
      const v = args[i];
      if (a.tipo === "numero") {
        if (v === undefined) return;
        if (!Number.isInteger(v) || v < a.min || v > a.max) erros.push(`${onde}: ${nome}, o argumento ${i} devia ser um inteiro de ${a.min} a ${a.max}`);
      } else if (a.tipo === "opcao") {
        if (!a.de.includes(v)) erros.push(`${onde}: ${nome}, o argumento ${i} devia ser um de ${a.de.join(", ")}`);
      } else if (a.tipo === "texto") {
        if (typeof v !== "string" || !RX_TEXTO.test(v)) erros.push(`${onde}: ${nome}, o argumento ${i} devia ser um id da ficha ([a-z0-9_])`);
      } else {
        const m = typeof v === "string" ? v.match(RX_ARGUMENTO) : null;
        if (!m || TIPO_DO_PREFIXO[m[1]] !== a.tipo) { erros.push(`${onde}: ${nome}, o argumento ${i} devia ser um papel do tipo ${a.tipo}`); return; }
        if (decl) {
          const d = obj(decl[m[2]]);
          if (!d) erros.push(`${onde}: ${nome}, o papel «${m[2]}» não está declarado`);
          else if (d.tipo !== a.tipo) erros.push(`${onde}: ${nome}, o papel «${m[2]}» é ${d.tipo}, e o argumento pede ${a.tipo}`);
        }
      }
    });
  };
  ver(cond, "condição", 0);
  return { ok: erros.length === 0, erros };
}

/* ---------------- AS LEITURAS ----------------
   Uma por predicado ativo, sobre o contexto já montado: { E, factos, base,
   npcs, grupo, el (o elenco) }. Recebem os argumentos já resolvidos (o
   papel como { id, nome }, o número já com a omissão). Devolvem { v } e,
   nos que contam, { tem, precisa }. Só factos, só ids — o nome só entra
   onde a fonte é a base do mundo, que guarda por nome. */
const entradaDoLivro = (c, id) => obj((obj(obj(c.factos) && c.factos.pessoas) || {})[id]);
function fichaDe(c, alvo) {
  const npcs = c.npcs;
  const chave = alvo.id.startsWith("npc|") ? alvo.id.slice(4) : alvo.id.split("|").pop();
  if (obj(npcs[chave])) return npcs[chave];
  const k = Object.keys(npcs).find((x) => obj(npcs[x]) && typeof npcs[x].nome === "string" && npcs[x].nome === chave);
  return k ? npcs[k] : null;
}
const nomeDaBase = (alvo) => alvo.id.split("|").pop() || alvo.nome;
function estaMorto(c, alvo) {
  const d = obj((entradaDoLivro(c, alvo.id) || {}).derrotado);
  if (d && d.como === "morto") return true;
  if (situacaoDe(c.base, nomeDaBase(alvo)) === SITUACOES.morta) return true;
  const f = fichaDe(c, alvo);
  return !!(f && estadoSemVolta(f.status));
}
/* os ids de onde o herói está: a mesma régua com que o livro escreve
   `esteve` (anotarTurno) — o sítio, o prédio de que é cómodo, e a cidade
   fora da estrada */
/* 04/12 (Pacote V do lote da 21.ª, a 25.ª V6): FORA DOS MUROS É FORA DA CIDADE. Depois de 59 min «fora dos muros»
   (a tela diz isso, o cartão também), a quest dizia «falta sair de Rio escura»: a orla contava como a cidade para
   a condição e não para quem lê. Uma verdade só: o sítio cuja distância não é das de dentro dos muros
   (`dentro`) não está na cidade — «estar em X» é falso lá, e «sair de X» fecha. O lugar sem distância (o save de
   antes da distância, a frase do Cronista) continua dentro, como sempre foi. */
export const FORA_DOS_MUROS_E_FORA = Object.freeze({ dentro: Object.freeze(["dentro"]) });
const naCidade = (l) => !l || typeof l.distancia !== "string" || !l.distancia || FORA_DOS_MUROS_E_FORA.dentro.includes(l.distancia);
function idsDeAqui(c) {
  const E = c.E;
  const ctx = { cidade: c.el.cidade, chaveDoLugar: c.el.chaveDoLugar };
  const l = typeof E.lugar === "string" ? { nome: E.lugar } : obj(E.lugar);
  const ids = [];
  if (l) {
    ids.push(idDoLugar(l, ctx));
    if (typeof l.dentroDe === "string" && l.dentroDe.trim()) ids.push(idDoLugar({ nome: l.dentroDe, cidade: l.cidade }, ctx));
  }
  const cid = (l && typeof l.cidade === "string" && l.cidade.trim()) || c.el.cidade;
  if (cid && !E.jornada && naCidade(l)) ids.push(idDoLugar({ cidade: cid }));
  return ids.filter(Boolean);
}
/* ONDE A PESSOA ESTÁ (esta_com, 03/12): o id do sítio dela, pela régua de
   idsDeAqui — a casa que o papel traz (`local`, esqueleto.js#casaDe, na cidade
   do papel) e, sem ela, o sítio do registo da gente (`local`, que o registo
   carimba «X, em Cidade»). Sem sítio sabido, "" — e a entrega não fecha: o
   sistema não adivinha onde alguém está. */
function ondeEstaAPessoa(c, p) {
  const id = ondeEstaAPessoa0(c, p);
  /* a cidade inteira não é sítio de ninguém (a régua de a-pessoa-do-passo.js:
     numa cidade de milhares, a pessoa não está em cada taverna) */
  return id && !id.startsWith("cidade|") ? id : "";
}
function ondeEstaAPessoa0(c, p) {
  const crus = obj(c.locais) || {};
  const doPapel = obj(crus[p.id]) || obj(crus[`#${semAc(p.nome).trim()}`]);
  const ctx = { cidade: c.el.cidade, chaveDoLugar: c.el.chaveDoLugar };
  if (doPapel && typeof doPapel.local === "string" && doPapel.local.trim()) {
    return idDoLugar({ nome: doPapel.local.trim(), cidade: typeof doPapel.cidade === "string" ? doPapel.cidade : "" }, ctx);
  }
  const f = fichaDe(c, p);
  const l = f && typeof f.local === "string" ? f.local.trim() : "";
  if (!l) return "";
  const m = /^(.+?),\s*(?:em|no|na)\s+(.+)$/.exec(l);
  return m ? idDoLugar({ nome: m[1], cidade: m[2] }, ctx) : idDoLugar({ nome: l }, ctx);
}
function nosPertences(c) {
  const p = obj(c.E.personagem) || {};
  const equipados = obj(p.equipados) ? Object.values(p.equipados) : [];
  return [...arr(p.inventario), ...arr(p.equipamento), ...equipados]
    .map((i) => palavras(typeof i === "string" ? i : obj(i) && i.nome))
    .filter(Boolean);
}
const LEITURAS = {
  conheceu: (c, [p]) => ({ v: conheceu(c.factos, p.id) }),
  conversou: (c, [p, n]) => {
    const m = obj((entradaDoLivro(c, p.id) || {}).falou);
    return { v: conversou(c.factos, p.id, n), tem: m ? Math.max(1, inteiro(m.vezes) || 1) : 0, precisa: n };
  },
  afeicao: (c, [p, g]) => {
    const membro = c.grupo.find((x) => obj(x) && typeof x.nome === "string" && idDaPessoa(x.nome, c.el).id === p.id);
    const f = fichaDe(c, p);
    const vivo = Math.max(membro ? grauDeAfeicao({ vinculo: membro.vinculo }) : 0, f ? grauDeAfeicao({ laco: f.laco }) : 0);
    const tem = Math.max(afeicaoAlcancada(c.factos, p.id), vivo);
    return { v: tem >= g, tem, precisa: g };
  },
  derrotou: (c, [p]) => ({ v: derrotou(c.factos, p.id) }),
  poupou: (c, [p]) => ({ v: poupou(c.factos, p.id) }),
  encontrou: (c, [p]) => ({ v: encontrou(c.factos, p.id) }),
  morto: (c, [p]) => ({ v: estaMorto(c, p) }),
  situacao: (c, [p, s]) => ({ v: (estaMorto(c, p) ? SITUACOES.morta : situacaoDe(c.base, nomeDaBase(p))) === s }),
  relacao: (c, [p, lado]) => {
    const f = fichaDe(c, p);
    return { v: !!f && semAc(f.relacao) === lado };
  },
  consultou: (c, [p, n]) => {
    const f = fichaDe(c, p);
    const tem = f ? Math.max(0, inteiro(Number(f.consultas)) || 0) : 0;
    return { v: tem >= n, tem, precisa: n };
  },
  acompanha: (c, [p]) => ({ v: c.grupo.some((x) => obj(x) && !x.invocada && typeof x.nome === "string" && idDaPessoa(x.nome, c.el).id === p.id)
    /* quem acompanha guarda o id do papel que a quest lhe deu (a criança que
       nasceu para o papel ainda não está no registo, e o nome não se resolve) */
    || c.acompanham.some((x) => obj(x) && typeof x.nome === "string" && ((typeof x.id === "string" && x.id === p.id) || idDaPessoa(x.nome, c.el).id === p.id)) }),
  esta_com: (c, [p]) => {
    /* 03/12 (Pacote L): quem acompanha está onde o herói está — a casa do papel ficou para trás */
    if (LEITURAS.acompanha(c, [p]).v) return { v: true };
    const onde = ondeEstaAPessoa(c, p);
    return { v: !!onde && idsDeAqui(c).includes(onde) };
  },
  esteve: (c, [l]) => ({ v: esteve(c.factos, l.id) }),
  esta_em: (c, [l]) => ({ v: idsDeAqui(c).includes(l.id) }),
  descobriu: (c, [l]) => ({ v: descobriu(c.factos, l.id) }),
  deve_favor: (c, [l]) => ({ v: deveFavor(c.factos, l.id) }),
  concluiu: (c, [l]) => ({ v: lugarConcluido(c.base, nomeDaBase(l)) }),
  /* a coisa pelo nome inteiro, palavra a palavra, dentro do nome do que se
     leva («a carta» está em «carta selada de Brás»; «Espada» não está em
     «Espadachim») */
  tem: (c, [i]) => ({ v: !!i.id && nosPertences(c).some((n) => ` ${n} `.includes(` ${i.id} `)) }),
  /* o registo da quest, e só ele (BQ4) */
  escolheu: (c, [k, op]) => ({ v: !!c.quest && !!obj(c.quest.escolhas) && c.quest.escolhas[k] === op }),
  etapa: (c, [id]) => ({ v: !!c.quest && !!obj(c.quest.feitas) && !!c.quest.feitas[id] }),
  dia: (c, [n]) => {
    const tem = Math.max(0, inteiro(c.E.dia) || 0);
    return { v: tem >= n, tem, precisa: n };
  },
  /* TE2: os pressupostos */
  camada: (c, [id]) => {
    const r = registoDoVilao(c.E);
    return { v: !!r && ORDEM_DA_CAMADA[r.camada] >= ORDEM_DA_CAMADA[id] };
  },
  /* a conta de sabeONome (plano-do-vilao.js): o registo que guardou o nome,
     ou uma linha «nome» no livro dele */
  sabe_nome: (c) => {
    const r = registoDoVilao(c.E);
    return { v: !!(r && r.nomeDoHeroi) || garantirSaber(c.E.saber).some((l) => l.sobre === "nome") };
  },
  convivencia: (c, [p, n]) => {
    const f = fichaDe(c, p);
    if (f && lacoDeAntes(f)) return { v: true, tem: n, precisa: n };
    const hoje = Math.max(0, inteiro(c.E.dia) || 0);
    const nome = semAc((f && typeof f.nome === "string" && f.nome) || p.nome || p.id.split("|").pop()).trim();
    const vistos = garantirElencoDoSave(c.E.elenco).vistos;
    const k = Object.keys(vistos).find((x) => semAc(x).trim() === nome);
    const conhecido = f && inteiro(f.conhecidoEm) > 0 ? [f.conhecidoEm] : [];
    const desde = Math.min(...(k ? vistos[k] : []), ...conhecido);
    const tem = Number.isFinite(desde) ? Math.max(0, hoje - desde) : 0;
    return { v: tem >= n, tem, precisa: n };
  },
};

/* ---------------- O JULGAMENTO ----------------
   Uma passada só dá o valor e o «o que falta» — nunca discordam: feita
   quando, e só quando, a falta está vazia. */
function montar(contexto) {
  const k = obj(contexto) || {};
  const E = obj(k.estado) || {};
  const r = resolverPapeis(k.papeis, E, { mundo: k.mundo });
  let el = {};
  try { el = elencoDoLivro(E, { mundo: obj(k.mundo) || obj(E.mundo) }) || {}; } catch { el = {}; }
  const genteDe = aGenteDe(E, k.mundo);
  const aliases = new Map();
  /* os apelidos de uma pessoa (aliasDaPessoa): a gente da cidade do id, o registo e o grupo */
  const alias = (id) => {
    if (!aliases.has(id)) {
      const cid = id.includes("|gente|") ? id.split("|")[0] : (typeof E.cidadeAtual === "string" ? E.cidadeAtual : "");
      aliases.set(id, aliasDaPessoa(id, { gente: genteDe(cid), npcs: obj(E.npcs) || {}, grupo: arr((obj(E.personagem) || {}).grupo).filter((g) => obj(g) && !g.invocada), cidade: cid, pessoas: E.pessoas }));
    }
    return aliases.get(id);
  };
  /* a casa de cada pessoa da quest (esta_com): o papel cru traz `local` e
     `cidade`; resolverPapeis devolve só { tipo, nome, id } */
  const locais = {};
  for (const [nome, p0] of Object.entries(obj(k.papeis) || {})) {
    const p = obj(p0), rp = obj(r.papeis[nome]);
    if (p && rp && rp.id && rp.tipo === "pessoa" && typeof p.local === "string") {
      const casa = { local: p.local, cidade: typeof p.cidade === "string" ? p.cidade : "" };
      locais[rp.id] = casa;
      /* o apelido (peloApelido) troca o id: a casa acha-se também pelo nome */
      if (rp.nome) locais[`#${semAc(rp.nome).trim()}`] = casa;
    }
  }
  return {
    E, el, papeis: r.papeis, alias, locais,
    factos: obj(E.factos) || {},
    base: obj(E.baseMundo) || {},
    npcs: obj(E.npcs) || {},
    grupo: arr((obj(E.personagem) || {}).grupo),
    acompanham: arr((obj(E.personagem) || {}).acompanham),
    quest: obj(k.quest),
  };
}
/* a pessoa do papel lida pelo apelido (etapa 4): o id do papel sem fato no
   livro, e um apelido dele com fato (pessoaDoLivro com o alias) ou com ficha
   no registo — a leitura usa o apelido; o «o que falta» continua a dizer o
   id do papel. O fato gravado sob o id do papel ganha sempre. */
function peloApelido(c, p) {
  try {
    const pessoas = obj(c.factos.pessoas) || {};
    if (obj(pessoas[p.id]) || typeof c.alias !== "function") return p;
    const al = c.alias(p.id);
    const meus = Object.keys(al).filter((k) => al[k] === p.id);
    if (!meus.length) return p;
    const doLivro = pessoaDoLivro(c.factos, p.id, { alias: al });
    const k = (doLivro && meus.includes(doLivro) && doLivro) || meus.find((x) => x.startsWith("npc|") && obj(c.npcs[x.slice(4)])) || "";
    return k ? { ...p, id: k } : p;
  } catch { return p; }
}
function argumentos(c, def, args) {
  const out = [], mostrar = [], dados = [];
  let semId = false, torto = false;
  def.args.forEach((a, i) => {
    const v = args[i];
    if (a.tipo === "numero") {
      /* só o argumento AUSENTE toma a omissão; o torto não fecha nada */
      const n = v === undefined ? a.omissao : v;
      if (!Number.isInteger(n) || n < a.min || n > a.max) torto = true;
      out.push(n); mostrar.push(n); dados.push(n);
      return;
    }
    if (a.tipo === "opcao" || a.tipo === "texto") {
      if (a.tipo === "opcao" ? !a.de.includes(v) : typeof v !== "string") torto = true;
      out.push(v); mostrar.push(a.diz && a.diz[v] ? a.diz[v] : RELACOES_NPC[v] ? RELACOES_NPC[v].rotulo.toLowerCase() : v); dados.push(v);
      return;
    }
    const m = typeof v === "string" ? v.match(RX_ARGUMENTO) : null;
    const papel = m && TIPO_DO_PREFIXO[m[1]] === a.tipo ? c.papeis[m[2]] : null;
    const ok0 = papel && papel.tipo === a.tipo ? papel : null;
    const ok = ok0 && ok0.tipo === "pessoa" && ok0.id ? peloApelido(c, ok0) : ok0;
    if (!ok || !ok.id) semId = true;
    out.push(ok || { id: "", nome: "" });
    mostrar.push((ok && ok.nome) || PAPEIS_DA_CONDICAO[m ? m[1] : Object.keys(TIPO_DO_PREFIXO).find((x) => TIPO_DO_PREFIXO[x] === a.tipo)].semNome);
    dados.push({ papel: m ? m[2] : null, tipo: a.tipo, id: (ok0 && ok0.id) || "", nome: (ok0 && ok0.nome) || "" });
  });
  return { out, mostrar, dados, semId, torto };
}
function atomo(c, cond) {
  const nome = cond[0];
  const def = CONDICOES[nome];
  if (!def) return { v: false, item: { predicado: nome, desconhecido: true, texto: "" }, descr: "" };
  const { out, mostrar, dados, semId, torto } = argumentos(c, def, cond.slice(1));
  const valores = Object.fromEntries(mostrar.map((x, i) => [i, x]));
  /* a frase que o registo da quest dá à escolha e à etapa, quando a tem */
  const chave = def.rotulo ? String(def.rotulo).replace(/\{(\d+)\}/g, (m, k) => String(cond[1 + Number(k)])) : null;
  const rot = chave && c.quest && obj(c.quest.rotulos) && typeof c.quest.rotulos[chave] === "string" ? c.quest.rotulos[chave] : null;
  const descr = rot || preencher(def.texto, valores);
  const nao = rot ? preencher(COMBINADORES.nenhum.evitar, { 0: rot }) : preencher(def.nao, valores);
  const base = { predicado: nome, args: dados };
  if (def.reservado) return { v: false, item: { ...base, reservado: true, texto: descr }, descr, nao, volta: def.volta };
  if (torto) return { v: false, item: { ...base, invalida: true, texto: "" }, descr: "", nao: "", volta: def.volta };
  if (semId) return { v: false, item: { ...base, semId: true, texto: descr }, descr, nao, volta: def.volta };
  let r = { v: false };
  try { r = LEITURAS[nome](c, out) || { v: false }; } catch { r = { v: false }; }
  if (r.v && def.acontece && !depoisDoMarco(c, def, out)) r = { ...r, v: false };
  const conta = r.precisa != null ? { tem: r.tem, precisa: r.precisa } : {};
  const texto = descr + (r.precisa > 1 ? preencher(LIMITES_DA_CONDICAO.contagem, conta) : "");
  return { v: !!r.v, item: { ...base, ...conta, texto }, descr, nao, volta: def.volta, ...conta };
}
/* O ACONTECIMENTO DEPOIS DE A QUEST NASCER (Pacote Y): o marco é o número do livro
   quando a quest nasceu (biblioteca-de-quests.js, abrirQuest); o facto conta se o
   carimbo dele é maior. Sem marco (ou marco 0: o livro estava vazio), sempre. */
export function marcoDaQuest(quest) {
  const q = obj(quest);
  const n = q ? inteiro(q.marco) : null;
  return n && n > 0 ? n : 0;
}
function depoisDoMarco(c, def, out) {
  const marco = marcoDaQuest(c.quest);
  if (!marco) return true;
  const alvo = obj(out[0]);
  if (!alvo || !alvo.id) return false;
  const de = def.args[0] && def.args[0].tipo === "lugar" ? "lugar" : "pessoa";
  return carimboDoFacto(c.factos, de, alvo.id, def.facto) > marco;
}
const ehComb = (cond) => Array.isArray(cond) && !!COMBINADORES[cond[0]];
/* 05/12 (Pacote AE, a 27.ª, miúdo 3): «falta vencer quem guarda as cartas ou dar de cara com quem guarda as cartas» —
   o mesmo alvo em todos os caminhos diz-se uma vez («vencer ou ir ao encontro de quem guarda as cartas»). A régua é a
   da pauta (motor/quests-do-turno.js, doOu): a cauda de pelo menos LIMITES_DA_CONDICAO.caudaComum palavras iguais em
   todos os caminhos sai do meio e fica no fim. Na fonte, para a linha da tela e a pauta dizerem o mesmo. */
function juntarOsCaminhos(frases, junta) {
  const ps = [...new Set(frases)];
  if (ps.length < 2) return ps.join(junta);
  const ws = ps.map((p) => p.split(" "));
  let k = 0;
  while (ws.every((w) => w.length > k + 1 && w[w.length - 1 - k] === ws[0][ws[0].length - 1 - k])) k++;
  if (k < LIMITES_DA_CONDICAO.caudaComum) return ps.join(junta);
  /* o artigo solto no fim de um caminho do meio cai («vencer o» + «ir ao encontro do» → «vencer ou ir ao encontro do
     X»): quem leva o alvo é o último caminho, com o artigo ou a contração dele */
  const cabecas = ws.map((w, i) => {
    const c = w.slice(0, w.length - k);
    return i < ws.length - 1 && c.length > 1 && LIMITES_DA_CONDICAO.artigos.includes(c[c.length - 1].toLowerCase()) ? c.slice(0, -1) : c;
  });
  return `${cabecas.map((c) => c.join(" ")).join(junta)} ${ws[0].slice(-k).join(" ")}`;
}
function julgar(c, cond, prof) {
  if (!Array.isArray(cond) || typeof cond[0] !== "string" || prof > LIMITES_DA_CONDICAO.profundidade) {
    return { v: false, falta: [{ predicado: null, invalida: true, texto: "" }], descr: "", semVolta: false };
  }
  if (!ehComb(cond)) {
    const a = atomo(c, cond);
    return { v: a.v, falta: a.v ? [] : [a.item], descr: a.descr, nao: a.nao, semVolta: a.v && a.volta === false, item: a.item };
  }
  const nome = cond[0];
  const comb = COMBINADORES[nome];
  const n = nome === "pelo_menos" ? (Number.isInteger(cond[1]) ? cond[1] : Infinity) : null;
  const ramos = (nome === "pelo_menos" ? cond.slice(2) : cond.slice(1)).slice(0, LIMITES_DA_CONDICAO.filhos);
  const js = ramos.map((r) => julgar(c, r, prof + 1));
  const frase = (j) => (j.falta.length ? j.falta.map((x) => x.texto).filter(Boolean).join(COMBINADORES.todos.junta) : j.descr);
  const descr = js.map((j) => j.descr).filter(Boolean).join(comb.junta);
  if (!js.length) return { v: false, falta: [{ predicado: nome, invalida: true, texto: "" }], descr: "", semVolta: false };
  if (nome === "todos") {
    const v = js.every((j) => j.v);
    return { v, falta: v ? [] : js.flatMap((j) => j.falta), descr, semVolta: v && js.every((j) => j.semVolta) };
  }
  if (nome === "algum") {
    const v = js.some((j) => j.v);
    const opcoes = js.map((j) => j.falta);
    return { v, falta: v ? [] : [{ predicado: "algum", opcoes, texto: juntarOsCaminhos(js.map(frase).filter(Boolean), comb.junta) }], descr, semVolta: js.some((j) => j.semVolta) };
  }
  if (nome === "nenhum") {
    const verdade = js.filter((j) => j.v);
    if (!verdade.length) return { v: true, falta: [], descr: preencher(comb.evitar, { 0: descr }), semVolta: false };
    const evitar = verdade.map((j) => (j.item
      ? { ...j.item, nega: true, impossivel: j.semVolta, texto: j.nao }
      : { predicado: null, nega: true, impossivel: j.semVolta, texto: preencher(comb.evitar, { 0: j.descr }) }));
    return { v: false, falta: [{ predicado: "nenhum", evitar, impossivel: evitar.some((x) => x.impossivel), texto: evitar.map((x) => x.texto).join(comb.junta) }], descr: preencher(comb.evitar, { 0: descr }), semVolta: false };
  }
  /* pelo_menos */
  const tem = js.filter((j) => j.v).length;
  const precisa = Number.isFinite(n) && n >= 1 ? n : ramos.length + 1;
  const v = tem >= precisa;
  const faltam = js.filter((j) => !j.v);
  return {
    v,
    falta: v ? [] : [{ predicado: "pelo_menos", tem, precisa, opcoes: faltam.map((j) => j.falta), texto: preencher(comb.frase, { n: precisa - tem, 0: faltam.map(frase).filter(Boolean).join(comb.junta) }) }],
    descr: preencher(comb.frase, { n: precisa, 0: descr }),
    semVolta: js.filter((j) => j.semVolta).length >= precisa,
  };
}

/* avaliarCondicao(cond, { estado, papeis, mundo, quest }) → true | false
   `estado`: a forma do save (estado.js). `papeis`: os da criação, já
   resolvidos ou não (resolvem-se aqui, pela mesma régua). `mundo`: a
   semente e o molde, para a ponte do lugar (o de elencoDoLivro); sem ele,
   o `estado.mundo`. `quest`: o registo da quest — { feitas, escolhas,
   rotulos } —, o único que `escolheu` e `etapa` leem. É o que a
   reviravolta, a falha e o desfecho da quest (BQ4) perguntam. */
export function avaliarCondicao(cond, contexto) {
  try { return julgar(montar(contexto), cond, 0).v; } catch { return false; }
}

/* julgarEtapa(etapa, { estado, papeis, mundo }) → { feita, falta }
   `etapa`: { id, conclui: <condição> }. `falta`: o «o que falta» em dados,
   vazio quando, e só quando, a etapa está feita. Cada entrada:
     · um predicado — { predicado, args: [{ papel, tipo, id, nome } | número
       | opção], tem?, precisa?, texto }, e `semId` quando um papel ainda
       não tem quem o ocupe, `reservado` quando o predicado não é ativo,
       `desconhecido` quando não existe;
     · `algum` — { predicado: "algum", opcoes: [falta, …], texto };
     · `pelo_menos` — { predicado, tem, precisa, opcoes, texto };
     · `nenhum` — { predicado, evitar: [entrada com `nega`], impossivel,
       texto }: `impossivel` quando o que se queria evitar já aconteceu e
       não volta atrás (o protegido morto) — é o sinal da falha.
   O `todos` não aparece: a falta dele são as faltas dos ramos, juntas. */
export function julgarEtapa(etapa, contexto) {
  const e = obj(etapa);
  if (!e || !Array.isArray(e.conclui)) return { feita: false, falta: [{ predicado: null, invalida: true, texto: "" }] };
  try {
    const j = julgar(montar(contexto), e.conclui, 0);
    return { feita: j.v && j.falta.length === 0, falta: j.v ? [] : j.falta };
  } catch {
    return { feita: false, falta: [{ predicado: null, invalida: true, texto: "" }] };
  }
}

/* ---------------- O QUE FALTA, SEM DIZER DUAS VEZES (04/12, Pacote R, a 24.ª sessão, U5) ----------------
   «falta dar de cara com Varek; encontrar Varek frente a frente; ir a Rio escura; estar em Rio escura»: o
   clímax e a etapa pediam condições que se contêm (estar lá já é ter ido; dar de cara já é ter conhecido), e o
   «Falta:» da tela e a linha do passo na pauta diziam as duas, até o teto as cortar no meio. A régua é a do
   predicado, não a da palavra: quem cumpre `de` cumpre cada um de `implica` (com o mesmo alvo — a mesma
   pessoa, o mesmo lugar). Uma entrada sai quando outra que fica a cumpre; um «algum» cujas opções TODAS a
   cumprem também a cobre. Textos iguais vão uma vez. → a lista nova (a de entrada não muda) */
export const IMPLICA_NA_FALTA = Object.freeze({
  esta_em: Object.freeze(["esteve"]),
  encontrou: Object.freeze(["conheceu"]),
  conversou: Object.freeze(["conheceu"]),
  derrotou: Object.freeze(["conheceu"]),
  poupou: Object.freeze(["derrotou", "conheceu"]),
});
export function semFaltaRepetida(falta) {
  const l = Array.isArray(falta) ? falta.filter(obj) : [];
  try {
    const alvo = (x) => { const a = obj(Array.isArray(x.args) ? x.args[0] : null); return a ? String(a.id || a.papel || a.nome || "") : ""; };
    const cumpre = (y, x) => !!y && !!x && y !== x && !!y.predicado && !!x.predicado && !y.nega && !x.nega && !!alvo(x) && alvo(y) === alvo(x)
      && arr(IMPLICA_NA_FALTA[y.predicado]).includes(x.predicado);
    /* um «algum» cumpre x quando cada opção dele (uma entrada só) cumpre x */
    const cumprePorAlgum = (y, x) => y.predicado === "algum" && Array.isArray(y.opcoes) && y.opcoes.length > 0
      && y.opcoes.every((o) => Array.isArray(o) && o.length === 1 && (cumpre(o[0], x) || (o[0].predicado === x.predicado && alvo(o[0]) && alvo(o[0]) === alvo(x))));
    const fica = l.filter((x) => !l.some((y) => cumpre(y, x) || (y !== x && cumprePorAlgum(y, x))));
    return fica.filter((x, i) => !x.texto || fica.findIndex((y) => y.texto === x.texto) === i);
  } catch { return l; }
}
