/* teste-ligacao.mjs (v9.85) — o mestre está ligado a tudo?

   "Temos que ter certeza que todos os sistemas estão ligados ao mestre,
   pois para ele tocar o mundo ele tem que ter controle sobre o mundo."

   Ter certeza uma vez não serve: o que esta casa precisa é de uma
   CATRACA. A varredura vira asserção, com a lista do que já se sabe
   morto congelada aqui dentro — e qualquer regra NOVA que nasça sem
   leitor quebra a suíte no dia em que for escrita, em vez de esperar
   alguém topar com ela jogando.

   É a resposta mecânica para a classe de bug que esta casa mais repete.
   O `m.ativa` viveu da v9.61 à v9.71; o `npcs[cidade].gente` viveu duas
   versões; "Comando: Atacar" era comprável e inerte desde que a árvore
   de invocação existe. Nenhum deles quebrava nada — só não acontecia. */
import fs from "node:fs";
import path from "node:path";

let ok = 0, mal = 0;
const t = (nome, cond) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome); } };
const sec = (s) => console.log("\n" + s);

const DIR = "../src";
const SP = ".";
const arqs = fs.readdirSync(DIR).filter((f) => /\.(js|jsx)$/.test(f));
const fonte = Object.fromEntries(arqs.map((f) => [f, fs.readFileSync(path.join(DIR, f), "utf8")]));
const provas = fs.readdirSync(SP).filter((f) => /^teste-.+[.]mjs$/.test(f) && f !== "teste-ligacao.mjs");
const txtProvas = provas.map((f) => fs.readFileSync(path.join(SP, f), "utf8")).join("\n");
const API_FONTES = fs.existsSync("../api") ? fs.readdirSync("../api").filter((f) => /\.js$/.test(f)).map((f) => fs.readFileSync(path.join("../api", f), "utf8")) : [];
const MOTOR_FONTES = fs.existsSync(path.join(DIR, "motor")) ? fs.readdirSync(path.join(DIR, "motor")).filter((f) => /\.js$/.test(f)).map((f) => fs.readFileSync(path.join(DIR, "motor", f), "utf8")) : [];

/* ============================================================
   O QUE JÁ SE SABE MORTO, e por quê.

   Toda entrada precisa de uma razão. Uma lista de perdão sem motivo
   escrito vira o lugar onde os bugs vão morar — bastaria acrescentar um
   nome para calar a catraca, e aí ela não protege mais nada.
   ============================================================ */
const PERDOADAS = {
  /* As duas SUPERSEDIDAS que moravam aqui — o gerador de nemese antigo em
     fama.js e a duplicata da mingua da fe em divindades.js — foram
     REMOVIDAS na v9.86, com uma lapide no lugar explicando para onde a
     regra mudou. Perdao nao serve para codigo morto que da para apagar:
     serve para o que precisa continuar existindo sem leitor. */
  /* ATALHOS por id que nunca precisaram existir: quem lê essas tabelas
     lê a tabela inteira. Baratos e inofensivos. */
  "mestria.js": ["pilarPorId"],
  "reacoes.js": ["reacaoPorId"],
  "relogios.js": ["relogioPorId"],
  "social.js": ["alavancaPorId"],
  "emboscada.js": ["faixaPorId"],
  "classes.js": ["classeDaSubclasse"],
  "moldes.js": ["rotuloDoBioma"],
  "profissoes.js": ["beneficioDe"],
  "testes.js": ["atributoDoTeste"],
  "pocoes.js": ["ehConsumivel"],
  /* TEXTO E CONSTANTES que a interface acabou não usando */
  "chao.js": ["quantosPerto", "linhaDoAchado"],
  /* v9.125: ehEstorvo saiu da lista — a grade em SVG desenha o estorvo
     como vulto no chao, e para isso precisa perguntar onde ele esta. */
  "grid.js": ["ondeEstaEmPalavras"],
  /* 30/09 (MM13): `generosDisponiveis` saiu da lista — a suíte da abertura
     o lê para varrer os seis géneros, e perdão que sobra é dívida. */
  "nomes.js": ["sortearVarios"],
  "godmode.js": ["GODMODE_AVISO"],
  "itens.js": ["PROPS"],
  "movimento.js": ["DESLOCAMENTO_LIGEIRO"],
  /* v9.154: `xpParaNivel` saiu da lista — o Juiz lê a curva para saber o
     VÃO de cada nível, e todo XP do jogo passou a ser uma fração dele.
     A função esperou muitas versões por um leitor; perdão que sobra é
     dívida escondida, e este varredor existe para não deixar sobrar. */
};

sec("1. NENHUM MÓDULO MUDO");
{
  const FOLHAS = /^(main\.jsx|painel-.*\.jsx|planta-cidade\.jsx|ui\.jsx)$/;
  /* v9.214: A LISTA DE ESPERA — módulo nascendo numa leva encadeada pode
     esperar o consumidor da PRÓPRIA leva, com o credor nomeado. Não é
     perdão permanente: cada entrada aqui é removida na etapa que liga o
     módulo, e a leva termina com a lista VAZIA (M6 confere). Perdão que
     sobra é dívida escondida — por isso o valor diz quem vem buscar. */
  /* v9.218: A LISTA NASCEU E MORREU NA MESMA LEVA — como prometido. O App
     ligou torneio.js e uma-noite.js no M6; nenhum credor ficou esperando.
     A lista fica VAZIA de proposito: se uma leva futura precisar dela, a
     regra esta escrita acima e o precedente aqui. */
  /* v9.255 (Fase X, X2): A DIVIDA DE `golpe.js` FOI PAGA, e antes do
     prazo. A entrada dizia "o frontend, em X3" porque se supunha que a
     fiacao viria so depois; ela veio em X2 — `resolverAtaqueJogador` le
     `alcanceDoGolpe`/`vereditoDoGolpe` no lugar dos literais 36 e
     `+ METROS_POR_QUADRADO`, e o botao `Atacar` entra pela mesma porta.
     Com importador de verdade, o modulo nao pode ficar na lista de
     espera: a secao 1 passa a mede-lo como mede todos os outros.
     A lista volta a ficar VAZIA, como a regra acima pede. */
  /* v9.269 (Fase K, K3): A DIVIDA DE `ritmo-da-reacao.js` FOI PAGA, pelo
     credor que a entrada nomeava. O `oficial` ligou a janela ao `App.jsx`
     — `ritmoDaRodada` decide se ela abre, `reacaoDoSilencio` resolve quem
     nao respondeu e `fecharAJanela` e o portao de uma via —, e com
     importador de verdade o modulo nao pode continuar dispensado: a secao
     1 passa a mede-lo como mede todos os outros.
     A lista volta a ficar VAZIA, como a regra acima pede. Ela nasceu em
     v9.214, esvaziou-se em v9.218, encheu-se de novo em v9.258 e esta
     vazia outra vez — tres levas, tres credores, zero perdao sobrando. */
  /* 29/09 (Fase MM, MM12): `cidade-por-dentro.js` pagou o próprio crédito
     no mesmo dia em que nasceu — `fichaParaPauta` está ligado dentro de
     `pautaDoTurno` (App.jsx), e os dez casos da sonda que dependiam dela já
     passam a `chega`. A lista volta a ficar VAZIA, como a regra pede. */
  /* 29/09 (Fase MM, MM8a): `gente-por-dentro.js` pagou o próprio crédito no
     mesmo dia em que nasceu — `genteParaPauta` está ligado dentro de
     `pautaDoTurno` (App.jsx). A lista volta a ficar VAZIA. */
  /* 30/09 (Fase MM, MM13): `abertura.js` nasce no backend e espera a
     fiação da MESMA leva — a abertura, o mural, o sino e o próximo passo
     entram no App.jsx pela mão da tela. A entrada sai quando o App o
     importar, e a lista volta a ficar VAZIA. */
  /* 30/09 (Fase MM, MM13): a dívida foi paga no mesmo dia — o App.jsx
     importa `abertura.js` (a abertura, o mural, a menção que não é
     presença, o sino, o fio e o próximo passo), e `teste-mm13-abertura.mjs`
     prova a fiação por texto. A lista volta a ficar VAZIA, como a regra
     pede. */
  /* 30/09 (Fase MM, MM10): a dívida foi paga no mesmo dia — o App.jsx
     importa `crime.js` (a agressão, a pauta, o save, o mercado e a
     guarda), e `teste-mm10-crime.mjs` prova a fiação por texto. A lista
     volta a ficar VAZIA, como a regra pede. */
  /* 30/09 (Fase MM, MM14 · os canais): a dívida foi paga no mesmo dia — o
     App.jsx importa `tarefas-antigas.js` (a migração no load, o fio do
     descanso longo nascendo missão, e a fé e o heroísmo no fecho pela mão
     de `pagaDoFecho`), junto da remoção dos dois canais que fechavam a
     lista antiga só pelo título (`quest_atualizar` no Narrador,
     `missoes.concluidas` no Cronista). `teste-mm14-canais.mjs` prova a
     fiação por texto. A lista volta a ficar VAZIA, como a regra pede. */
  /* 30/09 (Fase MM, MM14 · nº 8, as histórias em série): `palavra-dada.js`
     nasce no backend e espera a fiação da MESMA leva — o App.jsx passa a
     ler `promessaEmAberto` onde lia "a primeira missão ativa" (o fio da
     memória, ~19440, e a situação da trama, ~16708). A entrada sai quando
     o App o importar, e a lista volta a ficar VAZIA. */
  /* e paga no mesmo dia: o App.jsx importa `promessaEmAberto`. A lista volta a ficar VAZIA. */
  /* 06/10 (Fase MM, MM17 · a região delimitada, etapa A): `regiao.js` nasce
     no backend (o mapa de uma região, a amarração da espinha) e espera a
     fiação da MESMA fase — a etapa B liga `gerarRegiao` à criação do mundo
     de uma campanha nova, no App.jsx. A entrada sai quando o App o importar,
     e a lista volta a ficar VAZIA. `mundo-base.js` já o serve (o ramo da
     região em `masmorrasDoMundo`) sem o importar. */
  /* e paga na etapa seguinte da MESMA fase (MM17 B, 06/10): o App.jsx importa
     `regiao.js` — `mapaDaCriacao` escolhe a região na criação de uma
     campanha nova de Uma Vida, e `mapaDaCampanhaNova` monta o mapaRef.
     `teste-regiao.mjs` (secção 11) prova a fiação. A lista volta a ficar VAZIA. */
  /* 06/10 (Fase MM, MM17 · etapa D, os dados do mapa vivo): `mapa-vivo.js`
     nasce no backend — `dadosDoMapaVivo`, o que a tela do mapa em tempo
     real lê (o quadro, os nós com a neblina, as arestas, o herói, o
     horizonte, o relógio) — e espera a TELA, que a pessoa está a desenhar
     no Figma e o desenho/oficial liga no App.jsx (`mente/mm17-regiao.md`,
     secção D, tem o mapa de chamada). É dívida datada, não esquecimento: a
     entrada sai quando o App (ou um painel) o importar, e a lista volta a
     ficar VAZIA. `teste-mapa-vivo.mjs` é o primeiro leitor. */
  /* 10/10 (P2, o pedido do mapa): `partida.js` nasce no backend —
     `vereditoDaPartida`, o preço inteiro de partir (as horas, a chegada,
     as noites, o perigo, a volta, a rota e os prazos que vencem pelo
     caminho) — e espera o MESMO credor do mapa vivo: o botão "Partir para
     X" do cartão do lugar, que a tela do mapa (oficial) liga no App.jsx ou
     num painel. `teste-veredito-da-partida.mjs` é o primeiro leitor. A
     entrada sai quando a tela o importar, junto da do mapa vivo. */
  /* e pagas as duas no MESMO dia (12/10, v9.443, oficial): o App.jsx importa
     `mapa-vivo.js` (`dadosDoMapaVivo`, memorizado e em `calou`) e o painel
     `painel-mapa-vivo.jsx` (a faixa do rumo no topo do papel e a tela
     grande); `partida.js` é lido pelo painel (`vereditoDaPartida`, o preço
     no cartão) e o verbo parte pelas portas de viagem que já existem. As
     duas entradas saíram. */
  const AGUARDANDO = {
    /* 13/11 (Fase QQ, Q1 · o quadro da quest, backend): `quadro-da-quest.js`
       nasce — as cartas de pista de cada quest (`oQuadroDaQuest`,
       `osQuadrosDoEstado`), quem as vira (`virarCarta`: a essencial vira
       sempre, com preço na falha; a extra só no sucesso), a memória do save
       (`garantirQuadro`, o campo novo `estado.quadro`) e a linha da pauta
       (`oQuadroNaPauta`) — e espera a Q2/Q3 (mente/plano-quadro.md): o
       `oficial` liga-o no App.jsx (o resolver do teste, o save e o load, a
       pauta). Credor: o `oficial`, na MESMA fase. A entrada sai quando o App
       (ou o motor) o importar. `teste-quadro-da-quest.mjs` é o primeiro
       leitor. */
    /* 14/11 (Fase QQ, Q2 · o juiz do teste, backend): no MESMO módulo
       nascem `aCartaDoTeste` (que carta e que caminho um teste do catálogo
       vira), `aCartaDoGesto` (pagar e comprar, sem dado) e as tabelas
       `CARTA_DO_TESTE`, `ASSUNTO_DA_EXTRA` e `GESTOS_DA_CARTA` — e esperam o
       mesmo credor: o `oficial`, na Q3, chama-as em `concluirRolagem` e no
       pedido sem dado (a receita está no fim de mente/plano-quadro.md). A
       entrada sai quando o App importar o módulo. */
    /* 14/11 (Fase QQ, Q2b · o que a tela pede, backend): no MESMO módulo
       nascem `aplicarPrecoDoQuadro` (o preço da falha posto no estado: o
       vilão avisado, o relógio dele, as moedas e o custo — pelas portas do
       fim do turno, `aplicarEfeitosNoEstado` em motor/quests-do-turno.js, que
       o próprio módulo já lê), `aCartaEmJogo` (antes do dado, se o teste vira
       uma carta), e a forma de tela: `aCartaNaTela`, `oQuadroNaTela`,
       `oSinalDosQuadros`. Credor: o `oficial`, na Q3 (o preço e o chamado) e
       na Q4 (a peça, painel-quadro.jsx, lê a carta para a tela). A entrada
       sai quando o App importar o módulo. */
    /* 14/11 (Fase QQ, Q3 · a fiação, oficial): PAGA. O App.jsx importa o
       módulo (o teste e o gesto viram a carta, o preço entra pelas portas
       do fim do turno, o chamado diz o «se falhar» da carta, a barra mostra
       o sinal e a gaveta) e o motor da pauta lê-o (O CASO, e o ref no save:
       REFS_DA_PAUTA). A entrada saiu; teste-quadro-fiacao.mjs prova a fiação. */
    /* 13/11 (Fase NE, NE6 · o Léxico vira tabela, backend):
       `lexico-do-mundo.js` nasce — `lexicoDoMundo` (o `mundo.lexico` pelo
       gênero, o molde e a semente, no formato de garantirLexico), com as
       tabelas LEXICO_DOS_GENEROS e LEXICO_DO_MOLDE — e espera o `oficial`,
       que troca a chamada do Léxico (lerOMundo, a IA da criação) por ela no
       App.jsx. Credor: o `oficial`, na MESMA fase (a troca está na nota de
       fiação da NE). A entrada sai quando o App o importar.
       `teste-lexico-do-mundo.mjs` é o primeiro leitor. */
    /* e paga na MESMA fase (13/11, oficial): o App.jsx importa-o — lerOMundo
       chama lexicoDoMundo(m, { semente: sementeMundo() }) no lugar da IA do
       Léxico. A entrada saiu. */
    /* 11/11 (Fase MC, MC4–MC6, backend): `facto-do-sucesso.js` nasce —
       `oFactoDoSucesso` (o facto com fonte que o sucesso compra, para o
       envelope do teste) — e espera o `oficial`, que o liga no App.jsx no
       resolver do teste, junto de `a-quest-manda.js` (que ele já importa: o
       passo que planta o achado, o oráculo que lê o passo, o livro que o
       sistema escreve). Credor: o `oficial`, na MESMA leva (a nota de
       fiação da MC4–MC6). A entrada sai quando o App o importar.
       `teste-facto-do-sucesso.mjs` é o primeiro leitor. */
    /* e paga na MESMA leva (11/11, oficial): o App.jsx importa-o — o facto no
       envelope do teste (concluirRolagem e o sucesso sem dado). A entrada saiu. */
    /* 11/10 (Fase MM-C, C2): `subtramas.js` nasce no backend — os arcos de
       três batidas, as pistas e a revelação do elo, a linha QUEM CARREGA, o
       campo `coracao` escrito, e as peças do motor da fogueira — e espera a
       fiação do App.jsx pela mão do frontend na MESMA fase (a pauta, o
       save, as escolhas na forma `A escolha`, o descanso longo). A entrada
       sai quando o App o importar. `teste-subtramas.mjs` é o primeiro leitor. */
    /* e paga na MESMA fase (C2, 11/10, frontend): o App.jsx importa
       `subtramas.js` — avancarCoracao na pauta (QUEM CARREGA), confirmada
       só quando a linha chega ao texto; a decisão e o pedido na tela
       (escolhasAbertas/escolherLado, opcoesDoPedido/responderPedido); as
       pistas do elo no Livro (sementesDoElo). As peças da fogueira têm o
       leitor da suíte e esperam a etapa seguinte (o oficial). A entrada saiu. */
    /* 11/10 (Fase MM, MM18): `escuta.js` esperou aqui a fiação em `enviar`
       e `pautaDoTurno`; o App passou a importá-lo no mesmo dia (frontend),
       e a entrada saiu. */
    /* 11/10 (Fase MM, a campanha que prende): `prometido.js`, `fecho.js` e
       `fios-da-estrada.js` nasceram no backend (v9.386–v9.388) e esperaram
       aqui a fiação do App.jsx; o frontend ligou-os na v9.393 (o Cronista,
       a pauta, a resposta, a viagem, o acampamento e `enviar`), e as três
       entradas saíram. */
    /* 12/10 (Fase F2, F2a · EM CENA): `em-cena.js` nasce no backend — a
       lista do que está em cena (`montarEmCena`), a linha da pauta que
       engole os NOMES À MÃO (`pautaComEmCena`) e a frase lida contra a
       lista (`quemNaFrase`) — e espera a fiação do App.jsx pela mão do
       frontend na MESMA fase (pautaDoTurno, depois de cederNaCena; o ref da
       lista de antes). `teste-em-cena.mjs` é o primeiro leitor. A entrada
       sai quando o App o importar. — 12/10: o frontend ligou-o (pautaDoTurno,
       depois de cederNaCena; o ref da lista de antes; declararAgressao lê a
       frase contra a lista), e a entrada saiu. */
    /* 12/10 (Fase F2, F2b · F2c · F2d): `fichas.js` nasce no backend — a
       ficha e o cartão de cada coisa em cena (fichaParaTela, fichasDaCena),
       o id da ficha tocada no envio (quemNoEnvio, bancasDoToque) e a memória
       com rosto (o campo de save `memoria`, a página do Códice, a procura
       fora de cena) — e espera a fiação do App.jsx pelo `oficial` na MESMA
       fase, depois do painel do `aprendiz`. `teste-fichas.mjs` é o primeiro
       leitor. A entrada sai quando o App o importar. — 12/10: o oficial
       ligou-o (as fichas no pé da página, por cima da soleira; o id da ficha
       tocada no golpe, na compra à banca e na procura; o campo `memoria` no
       save e no load; as páginas no Códice), e a entrada saiu. */
    /* 12/10 (Retratos §12): `retratos.js` nasce no backend — o manifesto
       das 18 feras e dos 164 heróis pintados (RETRATOS), quem recebe qual
       pintura (retratoDe) e a conta do disco (recorteDoRetrato) — e espera
       `rosto.jsx`, que o `aprendiz` troca na MESMA leva (a PinturaDoRetrato
       no topo de `Rosto`, com os arquivos de public/retratos). A entrada
       sai quando o rosto o importar. `teste-retratos.mjs` é o primeiro leitor.
       — 12/10: o aprendiz ligou-o na MESMA leva (`0bd4866`: a pintura no
       topo de `Rosto`, com `retratoDe`, `recorteDoRetrato` e `RETRATO`),
       e a entrada saiu. */
    /* 13/10 (MM11 · 10.ª sessão, S10b): `kit-inicial.js` nasce no backend —
       a arma da classe na mão da ficha nova (KIT_INICIAL, armaInicial,
       equiparKitInicial) — e espera a fiação da tela de criação do App.jsx
       pela mão do `oficial`/`frontend` na MESMA leva: `concluir(
       equiparKitInicial(comDom({...})))`, SÓ na criação, nunca no load.
       `teste-kit-inicial.mjs` é o primeiro leitor. A entrada sai quando o
       App o importar. — 13/10: o oficial ligou-o na MESMA leva (a tela de
       criação: `concluir(equiparKitInicial(comDom({...})))`, e só ali), e a
       entrada saiu. */
    /* 28/10 (Fase T, T3-B · o Juiz de fidelidade, 1.ª fatia): `juiz-de-
       fidelidade.js` nasce no backend — a prosa do Narrador contra o que o
       sistema sabia naquele turno (julgarAProsa, oQueAPautaSabe) — e o plano
       manda que primeiro SÓ MEÇA (mente/plano-motor.md, Fase 3: "uma linha
       no custo"). Espera a fiação da trilha A (o `oficial`, que tem o App e
       src/motor/): ler o veredito depois de `aplicar` e escrevê-lo no custo
       do turno. A entrada sai quando o App ou o motor o importar, e a lista
       volta a ficar VAZIA. `teste-juiz-de-fidelidade.mjs` é o primeiro leitor.
       — 28/10 (T1-A, 5.ª fatia): o oficial ligou-o — `src/motor/juiz-do-turno.js`
       importa `julgarAProsa` e monta a entrada com a foto de antes de
       aplicar; o App grava o veredito no save (`fidelidade`, ao lado do
       custo) e na consola. A entrada saiu, e a lista voltou a ficar VAZIA. */
    /* 28/10 (Fase T, T3-B · a sessão como arquivo): `sessao.js` nasce no
       backend — o formato do arquivo de uma sessão, o gravador puro da linha
       de cada turno (gravarOTurno), o validador e o replay. Quem GRAVA não é
       ele: é a fiação no App, da trilha A, numa fatia futura (o cabeçalho de
       sessao.js diz o que ela tem de entregar por turno). Até lá os leitores
       são as suítes (`teste-sessao.mjs`, `jogar-em-node.mjs`) e o executável
       `replay.mjs`. A entrada sai quando o App o importar, e a lista volta a
       ficar VAZIA.
       — 28/10 (T1-A, 7.ª fatia): o oficial ligou-o — o App importa
       `abrirASessao` e `gravarOTurno`, abre a sessão no primeiro envio de
       cada sentada e grava uma linha no fim de cada turno, depois do
       Cronista; onde ela mora (a chave, o teto) diz `sessao-guardada.js`.
       A entrada saiu, e a lista voltou a ficar VAZIA. */
    /* 29/10 (Fase 4, trilha B · o save aberto como o load): `abrir-o-save.js`
       nasce no backend — a regra do `continuar` do App para a ficha, o nome
       da campanha e os oito de NULO_QUE_O_LOAD_REFAZ, tirada do App sem lhe
       mexer. Espera DOIS credores, os dois da trilha A: o `continuar` do App
       (a troca está no diário) e a montagem do servidor
       (turno-no-servidor.js), cuja ligação regrava as sessões de prova de
       Node — e com elas os casos de que os dourados da pauta, do pedido e do
       prelúdio são fotos, que são da trilha A regenerar. A ligação inteira
       está pronta e medida (diário de 29/10). `teste-abrir-o-save.mjs` é o
       primeiro leitor. A entrada sai quando o App ou o servidor o importar.
       — 29/10 (Fase 4, trilha A): o oficial ligou-a — o `continuar` abre os
       dez campos por `abrirOSave(sv)`, o `iniciar` abre o herói novo pelas
       duas regras dela (`aFichaAberta`, `comACidadePisada`), e a montagem
       do servidor abre o save por ela; as sessões de prova regravaram-se e
       os dourados da pauta, do pedido e do prelúdio regeneraram-se no mesmo
       commit. A entrada saiu, e a lista voltou a ficar VAZIA. */
    /* 07/11 (os mantimentos como dados de uso, a proposta da AR7 que a
       pessoa aprovou): `dado-de-uso.js` nasce no backend — a face pela
       contagem (DADO_DE_USO, faceDoDadoDeUso), o fim do dia que come e rola
       (oFimDoDia, no lugar de `comerODia` no descanso longo) e a tocha que
       se acende na masmorra (aTochaQueSeAcende, depois de `entrarNaSala` em
       `irParaSala`). Credor: o `oficial`, na MESMA leva. A entrada sai
       quando o App o importar, e a lista volta a ficar VAZIA.
       `teste-dado-de-uso.mjs` é o primeiro leitor.
       — 07/11 (a mesma leva): o oficial ligou-o — oFimDoDia no descanso
       longo, aTochaQueSeAcende em `irParaSala`, faceDoDadoDeUso nos
       mantimentos da carta. A entrada saiu, e a lista voltou a ficar VAZIA. */
    /* 08/11 (Fase BQ, BQ1 · o livro de factos): `livro-de-factos.js` nasce
       no backend — o nome que passa a id uma vez (idDaPessoa, idDoLugar), o
       livro no save (garantirFactos, o campo novo `factos`) e a escrita do
       turno (anotarTurno) — e espera a BQ2, que o liga no App.jsx e no
       motor do Cronista (o falou_com guardado, a presença das fichas, o
       lugar, o segredo, os caídos da luta; o ref no save e no load). Credor:
       o `oficial`, na etapa seguinte da MESMA fase. A entrada sai quando o
       App ou o motor o importar, e a lista volta a ficar VAZIA.
       `teste-livro-de-factos.mjs` é o primeiro leitor.
       — 08/11 (BQ2, a mesma fase): o backend ligou-o nos motores —
       missoes.js (a porta a mais de `falar_com` e do segredo, por id), o
       Cronista e a luta (o efeito `factos`), o vilão (quem o herói poupou
       e matou) — e o oficial no App (o ref, o save, o load, a escrita do
       turno). A entrada saiu, e a lista voltou a ficar VAZIA. */
    /* 08/11 (Fase BQ, BQ3 · o vocabulário fechado de condições):
       `condicoes-da-quest.js` nasce no backend — os predicados em dado, com
       a porta que escreve cada facto (CONDICOES), o papel que passa a id
       uma vez (resolverPapeis), a avaliação dos compostos (avaliarCondicao)
       e o «o que falta» em dados (julgarEtapa) — e espera a BQ4, a ficha e
       as três primeiras quests (`biblioteca-de-quests.js`, `estadoDaQuest`),
       que o importa. Credor: o `backend`, na etapa seguinte da MESMA fase.
       A entrada sai quando a BQ4 o importar, e a lista volta a ficar VAZIA.
       `teste-condicoes-da-quest.mjs` é o primeiro leitor.
       — 08/11 (BQ4, a mesma fase): `biblioteca-de-quests.js` importa-o (a
       ficha valida-se pelo vocabulário, e a quest julga-se por ele), e a
       entrada saiu. */
    /* 08/11 (Fase BQ, BQ4 · a ficha e as três primeiras quests):
       `biblioteca-de-quests.js` nasce no backend — a ficha em dado
       (validarQuest, as tabelas dos tipos, da mão do vilão e dos efeitos),
       o catálogo (BIBLIOTECA_DE_QUESTS: o Salvo-Conduto, as Cinzas de
       Ontem, a Carta Que Não Se Abre) e o juiz (abrirQuest, avancarQuest,
       escolherNaQuest, vereditoDaEscolha, estadoDaQuest) — e espera a BQ6,
       o esqueleto (`esqueleto.js`), que escolhe as quests do catálogo pela
       `mao` e as abre num mundo novo. Credor: o `backend`, na MESMA fase.
       A entrada sai quando o esqueleto (ou o plano do vilão, BQ5) o
       importar. `teste-biblioteca-de-quests.mjs` é o primeiro leitor.
       — 08/11 (BQ6, a mesma fase): `esqueleto.js` importa-o (escolhe as
       quests do catálogo pela mão e valida-as), e a entrada saiu. */
    /* 08/11 (Fase BQ, BQ5 · o vilão: a ficha, o plano e as camadas):
       `plano-do-vilao.js` nasce no backend — o nascimento pela semente e
       pelo antecedente (nascerOVilao), o registo em `espinha.fio.vilao`
       (garantirRegistroDoVilao), a ficha (fichaDoVilao), o relógio do plano
       (relogioDoPlano), as camadas pelo facto (camadaDoVilao), as reações
       (reagirAoHeroi), os desfechos (desfechoDoVilao) e a linha «A MÃO DELE
       AQUI» com os vetos (oVilaoNaPauta) — e espera a BQ6, o esqueleto
       (`esqueleto.js`), que escolhe primeiro o vilão e o plano e o importa;
       a fiação no App é da BQ7. Credor: o `backend`, na etapa seguinte da
       MESMA fase. A entrada sai quando o esqueleto o importar.
       `teste-plano-do-vilao.mjs` é o primeiro leitor.
       — 08/11 (BQ6, a mesma fase): `esqueleto.js` importa-o (o vilão nasce
       primeiro, `nascerOVilao`, e o registo sai com a fraqueza e os lugares
       dos passos), e a entrada saiu. */
    /* 08/11 (Fase BQ, BQ6 · o esqueleto): `esqueleto.js` nasce no backend —
       o vilão primeiro, uma quest do tipo 1 por ato pela mão que contesta o
       passo do ato (COMPOSICAO_DA_MAO, PASSO_DO_ATO), as do coração pela
       ponte, os papéis com o mundo que existe (esqueletoDaCampanha), a
       catraca do campo novo `espinha.esqueleto` (garantirEsqueleto), a
       junção à espinha (comOEsqueleto) e o que abre em cada ato
       (questsDoAto) — e espera a BQ7, a fiação no App.jsx só em mundos novos.
       Credor: o `frontend`, na MESMA fase. A entrada sai quando o App o
       importar. `teste-esqueleto.mjs` é o primeiro leitor.
       — 08/11 (BQ7, a mesma fase): o App importa-o (esqueletoDaCampanha e
       comOEsqueleto na criação do mundo, questsDoAto na abertura), e a
       entrada saiu. */
    /* 09/11 (Fase TE, TE6 · os espólios): `espolios.js` nasce no backend —
       a paga do fecho pela temperatura e pela família do caminho
       (pagaDaQuest), os achados da etapa e o escondido que espera a quest
       fechar (achadosDaEtapa, achadoEscondido), o artefacto que cresce
       (despertarArtefacto), o momento da recompensa (revelacaoDoEspolio) e a
       linha da pauta (espolioNaPauta) — e espera a TE9, a fiação: o motor
       das quests (quests-do-turno.js) paga no fecho chaveado em `aplicadas`,
       o achado cai no chão, a linha vai à secção `momento`. Credor: o
       `backend` (motor) e o `oficial` (App), na MESMA fase. A entrada sai
       quando o motor ou o App o importar. `teste-espolios.mjs` e
       `teste-regua-do-poder.mjs` são os primeiros leitores.
       — 09/11 (TE9, a mesma fase): o motor das quests importa-o (a paga no
       fecho, os achados, o artefacto que acorda, o anúncio da pauta), e
       motor/efeitos-da-quest.js a revelação; a entrada saiu. */
    /* 09/11 (Fase CB, CB2 · o encontro em três tempos):
       `encontro-na-estrada.js` nasce no backend — o sinal de longe
       (oEncontroNaEstrada, avistar, a Percepção pedida por
       `O_MESTRE_PEDE.sinal`), a escolha com o veredito (escolhasDoEncontro,
       resolverEscolha: contornar, esconder-se, negociar, emboscar, voltar
       atrás, lutar) e a linha da pauta de cada tempo (pautaDoEncontro) — e
       espera a CB3, a fiação: `viajar` pousa o encontro pendente em vez de
       abrir a mesa, o Mestre narra antes, e a luta abre só depois da
       escolha. Credor: o `oficial`, na MESMA fase. A entrada sai quando o
       App o importar. `teste-encontro-na-estrada.mjs` é o primeiro leitor. */
    /* e paga na MESMA fase (09/11, CB lote 1, oficial): o App.jsx importa
       `encontro-na-estrada.js` — viajar pousa o encontro pendente e pára a
       jornada, o Mestre narra cada tempo pela pauta, o sinal pede a Percepção, o
       cartão das seis escolhas resolve, e a mesa abre só depois da narração.
       A entrada saiu. */
    /* 09/11 (Fase CB, CB6 · a intenção do inimigo, na leva da CB3):
       `intencao.js` nasce no backend — `intencoesDaRodada` (o anúncio no
       começo da rodada, com a mesma mente de `turnoDosInimigos`, o sopro que
       pinta as casas, a ameaça somada por alvo) e `balancoDasIntencoes` — e
       espera o `oficial`: o App anuncia no começo de cada rodada
       (`combate.intencoes`, campo novo e aditivo), passa `intencoes` a
       `turnoDosInimigos` e põe a `vista` na peça `Intencao`. Credor: o
       `oficial`, na MESMA fase. A entrada sai quando o App o importar (e,
       no mesmo commit, `INTENCAO_NA_REGUA.ligado` passa a true). A régua de
       combate e `teste-intencao.mjs` são os primeiros leitores.
       `previsao.js` (CB5) não precisa de entrada: `intencao.js` e a bandeja
       (`lancamentoDoAtaque`, motor/a-bandeja.js) já o importam. */
    /* e paga no MESMO commit (09/11, CB lote 1, oficial): o App.jsx importa
       `intencao.js` — anuncia no começo de cada rodada (`combate.intencoes`),
       passa `intencoes` a turnoDosInimigos, foge quem anunciou fugir, quem
       sopra não anda, e o balanço vai ao registo da rodada; e
       `INTENCAO_NA_REGUA.ligado` passou a true. A entrada saiu. */
    /* 10/11 (Fase CB, lote 2, backend): dois módulos nascem e esperam o
       `oficial` na MESMA leva. `vez-na-mesa.js` — `filaDaRodada` (CB9, a fila
       pela ordem em que o motor joga), `economiaDaVez` (CB10, o que resta e
       `recursosDosVerbos`, que o painel já espera) e `caminhoComProvocacoes`
       (CB11, a linha do caminho com o custo e o golpe livre do App).
       `turno-contado.js` — `passosDoTurno` e `duracaoDosPassos` (CB12, o
       turno deles em passos, com o teto de 4 s) e `golpeDaHabilidade` (o d20
       e o evento do golpe da habilidade). Credor: o `oficial`, que os liga no
       App.jsx (a lista está no relato do backend). As entradas saem quando o
       App os importar. `teste-vez-na-mesa.mjs` e `teste-turno-contado.mjs`
       são os primeiros leitores. */
    /* e paga na MESMA leva (10/11, oficial): o App.jsx importa os dois — a
       economia da vez (`recursosDosVerbos` ao painel) e a linha do caminho no
       plano de andar e atacar; o turno deles contado em `finalizarRodada`
       (`passosDoTurno`, e o relógio com `duracaoDosPassos`); o golpe da
       habilidade na mesa (`golpeDaHabilidade`). As duas entradas saíram. */
    /* 11/11 (Fase EM, EM2 · a resposta do tamanho da pergunta, backend):
       `tamanho-da-resposta.js` nasce — `oTamanhoDaResposta` (o tipo do turno
       → palavras, maxTokens e a linha) e `comOTamanho` (o pedido à rede com a
       linha do tipo no lugar da de hoje e o teto do tipo) — e espera o
       `oficial`, que o liga no App.jsx (e no servidor, turno-no-servidor.js)
       sobre o pedido que já vai à rede. Credor: o `oficial`, na MESMA leva.
       A entrada sai quando o App o importar.
       `teste-tamanho-da-resposta.mjs` é o primeiro leitor. */
    /* e paga na MESMA leva (11/11, oficial): o App.jsx e o turno-no-servidor.js
       importam os dois — o tamanho do turno e o pedido à rede com ele. A
       entrada saiu. */
    /* 11/11 (Fase MC, MC10 · socorrer quem caiu, backend): `socorro.js` nasce
       — o caído do grupo sangra até um dado de Medicina (`oSocorro`,
       `aplicarSocorro`), o estável acorda nas horas da régua
       (`passarHorasNoGrupo`), e a pauta leva o veto (`oSocorroNaPauta`) — e
       espera o `oficial`, que o liga no App.jsx (o resolver do teste de
       `estancar`, a passagem do tempo, a pauta). Credor: o `oficial`, na
       MESMA leva. A entrada sai quando o App o importar.
       `teste-socorro.mjs` é o primeiro leitor. */
    /* e paga na MESMA leva (11/11, oficial): o App.jsx importa-o (o estancar
       com quem, as horas do caído no relógio) e a pauta do turno também (a
       linha e o veto). A entrada saiu. */
    /* 18/11 (o preparo da fiação do Mestre novo, backend): `a-cena-do-jogo.js`
       nasce — `cenaDoJogo` (o retrato do jogo → a cena que a régua lê, cada
       estado pela sua fonte em DERIVACAO_DA_CENA), `chamadoDoMomento` (a
       chamada única: catálogo → cena → régua → o chamado, a conversa
       incluída) e `chamadoQueOMundoProvoca` (o dado espontâneo). Espera o
       `oficial`, que o liga no App.jsx atrás da chave do Mestre novo, pelo
       roteiro de mente/lancamento/o-mestre-vivo.md §15. Credor: o `oficial`,
       na etapa seguinte. A entrada sai quando o App o importar.
       `teste-a-cena-do-jogo.mjs` é o primeiro leitor. */
    /* e paga na etapa seguinte (19/11, oficial): o App.jsx importa-o
       (chamadoDoMomento na adjudicação e no momento do turno,
       chamadoQueOMundoProvoca no espontâneo), atrás da chave do Mestre vivo,
       e `src/o-mestre-vivo-no-jogo.js` também (FORMA_DO_RETRATO, o dado do
       mundo). A entrada SAIU — a catraca volta a vigiá-lo como a qualquer
       módulo ligado (o-mestre-vivo.md §16). */
    /* 22/11 (o ouvido, passo um, backend): `o-ouvido.js` (o leitor único da
       frase livre: liga a frase à cena e decide família, subtipo, quem, coisa
       e quantia) e `a-regra-do-improviso.js` (a resposta do Mestre a toda
       troca e todo uso — sim, sim com preço, dado, pergunta ou não, nunca o
       silêncio) nascem como módulo puro e régua. `o-ouvido.js` já é lido pela
       regra; a regra espera a fiação no App.jsx (no lugar das leituras de
       troca de hoje). Credor: o `oficial`, na etapa seguinte do ouvido. A
       entrada sai quando o App a importar. `teste-o-ouvido.mjs` é o primeiro
       leitor. */
    /* e paga na etapa seguinte (22/11, oficial): `motor/a-cena-do-ouvido.js`
       importa a regra e o ouvido, e o App.jsx importa a ponte, atrás da chave
       do Mestre vivo (ouvirAFrase, oOuvidoFechaATroca). A entrada SAIU — a
       catraca volta a vigiar a regra como a qualquer módulo ligado.
       `teste-a-cena-do-ouvido.mjs` prova a fiação. */
    /* 23/11 (identidade e posse, etapa 5 · backend): `quem-tem-o-que.js`
       nasce — o registro de posse (`garantirPosses`, o campo `posses` que a
       etapa 6 põe no save), a posse derivada de quem é do mundo
       (`posseInicial`, `posseDe`), as dívidas (`dividasDe`) e a transação
       única (`aplicarTransacao`). Espera a etapa 6 da planta
       (mente/plano-identidade-e-posse.md §4): a troca da frase passa a
       devolver transações e o App.jsx chama `aplicarTransacao` uma vez,
       atrás da chave do Mestre vivo. Credor: o `oficial` (com o backend),
       na etapa 6. A entrada sai quando o App ou o motor o importar.
       `teste-quem-tem-o-que.mjs` é o primeiro leitor. */
    /* e paga na etapa 6 (23/11, oficial): `a-troca-por-transacao.js` (a ponte
       que a porta única importa) e o App.jsx o importam, atrás da chave do
       Mestre vivo. A entrada SAIU. `teste-a-troca-por-transacao.mjs` prova. */
    /* 12/12 (SM2 · a Sala do Mestre, backend): `a-sala-do-mestre.js` nasce —
       o motor da conversa com o Mestre fora da cena: a mesa do que o herói
       sabe, a mão de perguntas, as respostas das seis famílias, o pedido
       leve e a conversa guardada (`salaDoMestre`, campo novo e aditivo).
       Espera a SM3 (mente/lancamento/os-atores-e-a-sala-do-mestre.md, Parte
       B): o painel da Sala e a fiação no App. Credor: o `oficial` (com o
       aprendiz no painel), na SM3. A entrada sai quando o painel ou o App o
       importar. `teste-a-sala-do-mestre.mjs` é o primeiro leitor. */
    /* e paga na SM3 (13/12): painel-sala-do-mestre.jsx e o App.jsx o
       importam. A entrada SAIU. */
    /* 17/12 (CT2a · as folhas da conta, fora do App): `pe-fechado.jsx` nasce
       com a nota do dia, o pé fechado e «Jogar mais» — folha de painel sem o
       prefixo «painel-», porque o pé fechado não é folha: entra no lugar das
       propostas, na página de pergaminho (formas.md §«CT» §7). Os outros três
       painéis do pacote são FOLHAS pelo nome. Espera a fiação da conta no
       App.jsx (o pacote seguinte, com o bastão). Credor: o `oficial`. A
       entrada sai quando o App o importar. `teste-pe-fechado.mjs` é o
       primeiro leitor. */
    "pe-fechado.jsx": "CT2a: espera a fiação da conta no App",
  };
  const mudos = [];
  for (const f of arqs) {
    if (FOLHAS.test(f)) continue;
    if (AGUARDANDO[f]) continue;
    const base = f.replace(/\.jsx?$/, "");
    /* 16/11 · V5+C2: e o import() também liga — o App passou a ser carregado
       pela porta (main.jsx) com React.lazy(() => import("./App.jsx")), para a
       primeira tela não esperar por ele; a catraca só lia o import estático e
       acusava o jogo inteiro de mudo. */
    const quem = arqs.filter((g) => g !== f && (fonte[g].includes(`from "./${f}"`) || fonte[g].includes(`from "./${base}"`) || fonte[g].includes(`import("./${f}")`)));
    /* T1-A, 5.ª fatia (28/10): o motor (src/motor/) também é leitor — o
       Juiz de fidelidade é o primeiro módulo da raiz que só o motor importa
       (juiz-do-turno.js), e a catraca, que só lia a raiz, acusava-o de mudo */
    const doMotor = MOTOR_FONTES.some((g) => g.includes("from \"../" + f + "\"") || g.includes("from \"../" + base + "\""));
    /* 29/10 (Fase 4 do plano do motor, trilha B): e as rotas do servidor
       (api/*.js) também são leitoras — `licenca.js` é o primeiro módulo de
       src/ que só o servidor importa (api/turno.js): a regra da licença tem
       de ser pura e provada em Node, e ninguém no navegador a deve ler. A
       catraca, que só lia src/, acusava-o de mudo. */
    const daApi = API_FONTES.some((g) => g.includes("from \"../src/" + f + "\"") || g.includes("from \"../src/" + base + "\""));
    if (!quem.length && !doMotor && !daApi) mudos.push(f);
  }
  t(`todo módulo de src/ está ligado a alguém${mudos.length ? " — mudos: " + mudos.join(", ") : ""}`, mudos.length === 0);
}

sec("2. A CATRACA — nenhuma regra NOVA sem leitor");
{
  const RX = /^export (?:async )?(?:function|const|class) ([A-Za-z_][A-Za-z0-9_]*)/gm;
  const achadas = {};
  let tot = 0;
  for (const f of arqs) {
    for (const m of fonte[f].matchAll(RX)) {
      const nome = m[1];
      tot++;
      const rx = new RegExp("\\b" + nome + "\\b", "g");
      let c = 0;
      for (const g of arqs) c += (fonte[g].match(rx) || []).length;
      c += (txtProvas.match(rx) || []).length;
      /* T1-A, 5.ª fatia (28/10): e o motor lê também — o poder único foi do
         App para motor/combate-do-turno.js, e chanceUnica passou a ter só o
         motor como leitor fora de unicas.js */
      for (const g of MOTOR_FONTES) c += (g.match(rx) || []).length;
      if (c <= 1) (achadas[f] = achadas[f] || []).push(nome);
    }
  }
  const novas = [];
  for (const f of Object.keys(achadas)) {
    for (const nome of achadas[f]) if (!(PERDOADAS[f] || []).includes(nome)) novas.push(`${f}:${nome}`);
  }
  t(`${tot} regras varridas, nenhuma nova sem leitor${novas.length ? " — " + novas.join(", ") : ""}`, novas.length === 0);

  /* E A CATRACA ANDA NOS DOIS SENTIDOS: uma regra que foi LIGADA tem de
     sair da lista de perdão, senão a lista cresce e vira decoração. */
  const ressuscitadas = [];
  for (const f of Object.keys(PERDOADAS)) {
    for (const nome of PERDOADAS[f]) if (!(achadas[f] || []).includes(nome)) ressuscitadas.push(`${f}:${nome}`);
  }
  t(`nenhum perdão sobrando${ressuscitadas.length ? " — já tem leitor: " + ressuscitadas.join(", ") : ""}`, ressuscitadas.length === 0);
}

sec("2b. O MOTOR (src/motor/) — a mesma catraca, uma pasta abaixo");
{
  /* T1 (27/10): o motor do turno nasce em src/motor/ (o `aplicar` do
     oficial, o Cronista do backend), e as secções 1 e 2 só leem a raiz de
     src/ — um export morto lá dentro passaria calado. A régua é a mesma:
     todo módulo do motor tem quem o importe em src/, e todo export tem
     leitor além da própria definição (teste conta). A LISTA DE ESPERA tem
     a mesma lei da de cima: credor nomeado, e esvazia quando o App liga. */
  const DIRM = path.join(DIR, "motor");
  const motor = fs.existsSync(DIRM) ? fs.readdirSync(DIRM).filter((f) => /\.js$/.test(f)) : [];
  const fonteM = Object.fromEntries(motor.map((f) => [f, fs.readFileSync(path.join(DIRM, f), "utf8")]));
  /* o Cronista que só propõe (cronista.js) foi pago no mesmo dia: a T1-A
     (2.ª fatia, oficial) liga `julgarOCronista` em `cronistaDoTurno`. A
     lista volta a ficar VAZIA. */
  /* 28/10 (Fase T, trilha B): duas peças nascem no backend para a T2-A as
     ligar no App, na mesma leva — `carimbo-da-luta.js` (o `naLuta` de
     `pushMsgs`) e `golpe-no-corpo.js` (`passarPeloAbrigo`,
     `segurarOuPerder`, a quebra do herói e a fila do golpe). Credor: o
     `oficial` da trilha A, que tem o bastão do App. A troca está descrita
     no diário (a âncora, a chamada nova, o que sai); as entradas saem
     quando o App as importar. */
  /* Pagas no mesmo dia (28/10, T2-A, o oficial): o App importa as duas e
     chama-as nos quatro sítios. A lista volta a ficar VAZIA. */
  /* 29/10 (Fase 4, trilha B): `pauta-do-turno.js` nasce no backend — a
     `pautaDoTurno` e as 50 funções que ela chama, à letra, como
     `aPautaDoTurno(estado, entrada, portas)` — para a trilha A a ligar em
     `enviar`. Credor: o `oficial` da trilha A, que tem o bastão do App. A
     troca está no diário (a âncora, a chamada, as portas); a entrada sai
     quando o App a importar. */
  /* 29/10 (Fase 4, trilha B): `pedido-do-turno.js` nasce no backend — o
     trecho de `enviar` que vai da pauta ao system, e a arrumação de
     `chamarMestre` antes da rede, à letra, como
     `oPedidoDoTurno(estado, entrada, portas)`. Credor: o `oficial` da
     trilha A. A troca está no diário; a entrada sai quando o App a
     importar (e a da pauta pode sair junto: a peça do pedido já chama a
     da pauta). */
  /* Paga a da pauta no mesmo dia (29/10, trilha A, o oficial): `enviar`
     chama `aPautaDoTurno` e o App já não tem a `pautaDoTurno`. A do pedido
     fica para a mão seguinte. */
  /* 29/10 (Fase 4, trilha B): mais dois que nascem antes do importador.
     `preludio-do-turno.js` é o trecho de `enviar` ANTES do pedido (da
     frase às bocas) — o que produz as onze entradas do pedido —, à letra,
     como `oPreludioDoTurno(estado, entrada, portas)`; credor o `oficial`
     da trilha A (a troca está no diário). `eco-do-turno.js` é a tabela do
     que o `/api/turno` recebe e devolve além de { estado, frase } (o eco,
     os soltos, os bilhetes); credores a trilha A (o App manda e guarda) e o
     servidor (`api/turno.js`). Saem quando o primeiro os importar. */
  /* Paga a do pedido (29/10, trilha A, o oficial): `enviar` chama
     `oPedidoDoTurno` no lugar do trecho da pauta ao system, e o App
     importa a peça. */
  /* Pagas pelo servidor (29/10, trilha B): `src/turno-no-servidor.js` importa o
     prelúdio e o eco (e o pedido) para o `/api/turno` montar o pedido em ensaio. */
  /* 03/11 (o Narrador ator, etapa 1, backend): `ficha-de-ator.js` nasce
     antes do importador — a ficha que traduz a pauta em fatos e vontades,
     provada em Node sobre os 434 casos (teste-ficha-de-ator.mjs). Credor: a
     etapa 2 do plano (mente/plano-narrador-ator.md), o pedido do ator, que a
     lê no modo `ator` de MODO_DO_NARRADOR. Sai quando ela a importar. */
  /* Paga a da ficha (03/11, etapa 2, o oficial): `motor/pedido-do-ator.js`
     importa-a, e o App e o servidor importam o pedido do ator. */
  /* 10/11 (Fase MC, MC2, backend): `o-mestre-chama.js` nasce antes do
     importador — `oChamado` (a linha do Mestre entre a frase e o dado: a
     perícia, o número, o preço), a régua de quando não chama
     (QUANDO_O_MESTRE_CHAMA, porQueNaoChama) e o molde da linha (O_CHAMADO).
     Credor: o `oficial`, na MC3 da MESMA fase — o chamado entra entre a
     frase e a chamada do Narrador, e o d20 espera o toque. A entrada sai
     quando o App (ou uma peça do motor) o importar.
     `teste-o-mestre-chama.mjs` é o primeiro leitor. */
  /* e paga na MC3 da MESMA fase (10/11), pelas peças antes do App: o
     `aprendiz` ligou O_CHAMADO às peças do chamado — ui.jsx (a fala na
     folha, LinhaDoChamado, e o preço do molde) e painel-bandeja.jsx
     (ChamadoDoMestre: «Rolar», o dado, a espera). O `oficial` liga oChamado
     ao App na etapa seguinte. A lista volta a ficar VAZIA. */
  /* 18/11 (M3+M4, o Mestre vivo, backend): `a-regua-do-momento.js` nasce
     antes do importador — `valeRolagem` (a régua do momento: «isto vale uma
     rolagem?», com a conversa dentro e a cena lida por cena-do-momento.js)
     e `oQueACenaChama` (o dado espontâneo). Sem cena devolve o Mestre de
     hoje, frase a frase (teste-a-regua-do-momento.mjs prova sobre os dois
     corpus). Credor: a etapa da fiação (mente/lancamento/o-mestre-vivo.md
     §9 e §12) — o `oficial` liga-o no App atrás de uma chave desligada,
     com a cena escrita pelo mundo. A entrada sai quando o App (ou uma peça
     do motor) o importar. Leitores hoje: teste-a-regua-do-momento.mjs e
     teste-exame-do-mestre.mjs. */
  /* 18/11 (o preparo da fiação, backend): a entrada de `a-regua-do-momento.js`
     SAIU — quem a importa agora é `src/a-cena-do-jogo.js` (a ponte entre o
     retrato do jogo e a cena), que leva a régua ao App numa chamada só
     (`chamadoDoMomento`). A dívida não sumiu: mudou de casa. Quem espera o
     App é `a-cena-do-jogo.js`, na lista AGUARDANDO da secção 1, com o mesmo
     credor (o-mestre-vivo.md §15). A lista volta a ficar VAZIA. */
  const ESPERA_DO_MOTOR = {
  };
  const todos = [...Object.values(fonte), ...Object.values(fonteM)];
  /* 03/11 (etapa 2 do Narrador ator), MUDADA E O MOTIVO: a régua só via o
     import por `/motor/x.js"` (o do App, do servidor, de src/), e uma peça
     do motor importada SÓ por outra peça do motor (`./x.js"`) contava como
     muda. É o caso da ficha de ator, que só o pedido do ator lê. O import de
     dentro do motor passa a contar — mas só o de OUTRA peça, nunca o próprio. */
  const doMotorPorDentro = (f) => motor.some((g) => g !== f && fonteM[g].includes(`"./${f}"`));
  const mudosM = motor.filter((f) => !ESPERA_DO_MOTOR[f] && !todos.some((g) => g.includes(`/motor/${f}"`)) && !doMotorPorDentro(f));
  t(`todo módulo de src/motor/ está ligado a alguém${mudosM.length ? " — mudos: " + mudosM.join(", ") : ""}`, mudosM.length === 0);
  const pagos = Object.keys(ESPERA_DO_MOTOR).filter((f) => !motor.includes(f) || todos.some((g) => g.includes(`/motor/${f}"`)));
  t(`e a espera do motor não guarda quem já foi ligado${pagos.length ? " — já ligados: " + pagos.join(", ") : ""}`, pagos.length === 0);
  const RX = /^export (?:async )?(?:function|const|class) ([A-Za-z_][A-Za-z0-9_]*)/gm;
  const mortos = [];
  let tot = 0;
  for (const f of motor) {
    for (const m of fonteM[f].matchAll(RX)) {
      tot++;
      const rx = new RegExp("\\b" + m[1] + "\\b", "g");
      let c = (txtProvas.match(rx) || []).length;
      for (const g of todos) c += (g.match(rx) || []).length;
      if (c <= 1) mortos.push(`motor/${f}:${m[1]}`);
    }
  }
  t(`${tot} regras do motor varridas, nenhuma sem leitor${mortos.length ? " — " + mortos.join(", ") : ""}`, mortos.length === 0);
}

sec("2c. O ACERVO (src/acervo/) — os lotes de quests e de planos, um ficheiro cada");
{
  /* 09/11 (BQ8, lote 4): o acervo da biblioteca passou a viver um lote por
     ficheiro, em src/acervo/ (quests-lote-N.js, planos-lote-N.js), para que
     duas mãos escrevam dois lotes ao mesmo tempo. As secções de cima só leem
     src/ e src/motor/: um lote que ninguém importasse ficava fora do
     catálogo sem que nada o dissesse. A régua é a mesma: todo ficheiro do
     acervo é importado por um módulo de src/ (a biblioteca, o plano do
     vilão), e todo export tem leitor além da própria definição. */
  const DIRA = path.join(DIR, "acervo");
  const acervo = fs.existsSync(DIRA) ? fs.readdirSync(DIRA).filter((f) => /.js$/.test(f)) : [];
  const fonteA = Object.fromEntries(acervo.map((f) => [f, fs.readFileSync(path.join(DIRA, f), "utf8")]));
  const deSrc = [...Object.values(fonte), ...MOTOR_FONTES];
  const mudosA = acervo.filter((f) => !deSrc.some((g) => g.includes(`/acervo/${f}"`)));
  t(`todo lote de src/acervo/ é importado por um módulo de src/ (${acervo.length} lotes)${mudosA.length ? " — mudos: " + mudosA.join(", ") : ""}`, mudosA.length === 0);
  t("e nenhum lote importa outro módulo (a ficha é dado; quem a lê e a valida é a biblioteca)", acervo.every((f) => !/^import /m.test(fonteA[f])));
  const RXA = /^export (?:async )?(?:function|const|class) ([A-Za-z_][A-Za-z0-9_]*)/gm;
  const mortosA = [];
  for (const f of acervo) {
    for (const m of fonteA[f].matchAll(RXA)) {
      const rx = new RegExp("\\b" + m[1] + "\\b", "g");
      let c = (txtProvas.match(rx) || []).length;
      for (const g of [...deSrc, ...Object.values(fonteA)]) c += (g.match(rx) || []).length;
      if (c <= 2) mortosA.push(`acervo/${f}:${m[1]}`);
    }
  }
  t(`todo export do acervo tem leitor além do import${mortosA.length ? " — " + mortosA.join(", ") : ""}`, mortosA.length === 0);
}

sec("3. AS DUAS QUE ESTA VARREDURA ACHOU");
{
  /* "Comando: Atacar" custa um ponto no rank 2 e promete "sua invocação
     ataca com fúria redobrada". O leitor dela existia em invocacoes.js,
     ao lado de três irmãos ligados, e ninguém o chamava. É a pior
     versão do bug: o jogador PAGA por ela. */
  const app = fonte["App.jsx"];
  t("a árvore ainda oferece Comando: Atacar", /HAB\("Comando: Atacar"/.test(fonte["classes.js"]));
  t("e agora ela é lida", /temComandoAtacar\(persAtual\)/.test(app));
  t("dando vantagem às invocações", /comFuria = temComandoAtacar\(persAtual\) \? invocacoesDe/.test(app));
  t("sem virar uma segunda Voz de Comando", !/comFuria[\s\S]{0,400}?turnoDosCompanheiros\([\s\S]{0,200}?turnoDosCompanheiros\(/.test(app));
  const comb = fonte["combate.js"];
  t("o motor distingue quem tem fúria", /const furioso = \(nome\) => provocado \|\| \(comFuria \|\| \[\]\)\.includes\(nome\)/.test(comb));
  t("e ninguém ficou com o `provocado` cru", !/vantagem: provocado/.test(comb));

  /* TIPOS_DE_ALVO era uma tabela escrita e nunca lida — e com ela o
     `comoDoi`, que diz QUE ESPÉCIE DE FERIDA o alvo é. O envelope do
     vilão mandava um nome cru: "ele pôs a mão em Marta" e "ele pôs a mão
     em Vale Torto" chegavam à IA com o mesmo peso. */
  const vil = fonte["vilao.js"];
  t("escolherAlvo lê a tabela", /const t = tipoDoAlvo\(custa\)/.test(vil));
  t("e não repete a ordem à mão", !/custa === "gente" \? \["pessoas"/.test(vil));
  t("o alvo volta com o tipo de ferida", /comoDoi: t2 \? t2\.comoDoi : ""/.test(vil));
  t("e o envelope o usa", /r\.alvo\.comoDoi \? r\.alvo\.comoDoi \+ ": " : ""/.test(vil));
}

sec("4. E O COMPORTAMENTO NÃO MUDOU");
{
  const { escolherAlvo, TIPOS_DE_ALVO, tipoDoAlvo } = await import("../src/vilao.js");
  const ctx = { pessoas: ["Marta"], lugares: ["Vale Torto"], promessas: ["a dívida do moleiro"] };
  t("gente escolhe gente", escolherAlvo("gente", ctx, () => 0).campo === "pessoas");
  t("lugar escolhe lugar", escolherAlvo("lugar", ctx, () => 0).campo === "lugares");
  t("voz escolhe promessa", escolherAlvo("voz", ctx, () => 0).campo === "promessas");
  /* a ordem de recuo é a mesma de antes, e é por isso que cada linha da
     tabela carrega a SUA ordem em vez de o código derivá-la: "gente" caía
     em promessas antes de lugares, e derivar teria trocado isso em
     silêncio */
  t("gente sem gente cai em promessa", escolherAlvo("gente", { lugares: ["X"], promessas: ["Y"] }, () => 0).campo === "promessas");
  t("e o tipo de ferida vem junto", escolherAlvo("gente", ctx, () => 0).comoDoi === "alguém que você conhece");
  t("sem nada, sem alvo", escolherAlvo("gente", {}, () => 0) === null);
  t("tipoDoAlvo acha e não inventa", !!tipoDoAlvo("voz") && tipoDoAlvo("nada") === null);
  t("toda linha da tabela diz como dói", TIPOS_DE_ALVO.every((x) => x.comoDoi && x.ordem.length === 3));
}

console.log(`\nligação v9.85: ${ok} passaram, ${mal} falharam`);
process.exit(mal ? 1 : 0);
