/* ============================================================
   A PAUTA DO TURNO (v9.104) — o Mestre passa os pontos

   "O mestre será tão completo e instruído que poderia até tocar a
   história sozinho, e o narrador virá com toda sua criatividade apenas
   ligando os pontos que o mestre passou e dizendo como aconteceu."

   Até aqui o Mestre falava em ENVELOPES SOLTOS, empilhados em `notaRef`
   na ordem em que cada sistema resolvia acordar. Funciona, está testado,
   e tem dois defeitos que só aparecem quando se olha de longe:

   1) NÃO ESCALA. Cada conselheiro novo empilha mais um envelope, e o
      turno vai ficando mais longo sem que ninguém decida que ele ficou.
      Não existe teto para o que o Mestre diz por turno — nunca existiu.

   2) NÃO TEM ORDEM. O Narrador recebe a forma da cena antes de saber
      onde ela acontece, e o veto depois de já ter lido a instrução que
      o veto contradiz. Ordem importa para quem lê.

   A Pauta é a mesma informação em uma peça só, ordenada, com orçamento
   e corte por prioridade — como o léxico já faz com o próprio bloco.

   ---------------- O QUE ELA NÃO É ----------------

   Ela NÃO é um lugar novo para o Mestre inventar coisas. Toda seção é
   preenchida por um sistema que já decidiu — a Pauta não decide nada.
   E ela não substitui os envelopes de uma vez: nasce com o Geógrafo
   dentro e cada sistema se muda para cá quando chegar a vez dele.
   Trocar dez envelopes de casa num dia só seria refazer o trabalho de
   dez sistemas ao mesmo tempo, sem nenhum deles provado no lugar novo.

   ---------------- A REGRA QUE PROTEGE O NARRADOR ----------------

   A Pauta diz O QUE e COM QUEM. Nunca o COMO. Nenhuma seção descreve
   cheiro, escolhe adjetivo ou escreve fala — se uma linha da Pauta pode
   ser copiada para a narração como está, ela está errada.
   ============================================================ */

/* ---------------- O FERRO (MM16 nº 5, 05/10) ----------------

   A PRIORIDADE ABAIXO DE TODAS. O que corta aqui só cede depois de tudo o
   resto ter cedido — e por isso só pode morar aqui o que é do turno, curto
   e insubstituível:

   · o DESFECHO (o fato de quem caiu e o COMO que o jogador escreveu) e o
     veto de quem caiu (`vetoDoDesfecho`) — é o que o jogador acabou de
     dizer, e a narração deste turno abre por ele;
   · a PRIMEIRA linha do ONDE (`ferro: 1`) — a cena sem lugar é a cena que
     o Narrador vai inventar noutro lugar. Ela entra antes do desfecho no
     empate (a ordem de SECOES decide), e por isso nenhum desfecho, por
     maior que seja, tira o lugar da pauta.

   A CAUSA, MEDIDA NO REGISTO DA 3.ª SESSÃO (mente/mm11-sessao-3.md, defeito
   5): a frase do jogador não chegou em 0 de 2 golpes finais, e a pauta
   enviada reconstrói-se byte a byte com estas funções. No M30 (a Iracema,
   escrita ao teclado, 129/240) a cabeça (293) + o ONDE inteiro (4 linhas,
   prio 1,0..1,3: 80+31+213+278) + o fato (89) davam 1164; a linha da cena
   (273+14) levava a 1451 > 1400 — e o corte guloso, que andava por prio,
   pulou-a e meteu A GENTE (prio 6, 69) no lugar. No M21 (o herói): 1149 +
   310 = 1459. Nos dois, o que pesou foi a 4.ª linha do ONDE: 264 caracteres
   da economia de Vau Fincado ("cheira a cera, tinta e perfume caro") dentro
   de uma masmorra, a meio de uma luta, com prio 1,3 — à frente do DESFECHO
   (prio 2). A MM14 tinha provado a cena com um ONDE só do Geógrafo, sem a
   economia: o turno de prova não era o turno jogado.

   0,5 e não 0: `prio` é lido como verdadeiro pela suíte do Geógrafo, e o
   meio-ponto deixa cinco linhas de ferro (0,5..0,9) antes de qualquer linha
   de prio 1. */
export const PRIO_DE_FERRO = 0.5;

/* `prio` é a ordem do CORTE, não a da leitura: quanto menor, mais tarde
   se corta. A ordem em que o Narrador lê é a ordem desta lista.

   As duas primeiras nunca caem, e por motivos diferentes. ONDE, porque
   uma cena sem lugar é uma cena que o Narrador vai inventar em outro
   lugar. NÃO PODE, porque cortar um veto é exatamente como a
   incoerência entra — e um veto cortado não avisa que foi cortado. */
export const SECOES = [
  /* 21/11 (a nona sessão do Mestre vivo, T21, T34, T55): O FATO DA TROCA. O
     veredito da troca chegava em ACABOU DE (prio 3), no meio de outras linhas,
     e a prosa desobedecia barato: dava a vela que o sistema negou, guardava as
     moedas do suborno que não saíram, devolvia o distintivo que a ficha não
     mexeu. O fato decidido pelo sistema é a PRIMEIRA linha que o Narrador lê e
     nunca é cortado (a 1.ª linha é de ferro; uma troca dá uma linha só, e o que viesse a mais
     corta antes de tudo, para nunca tirar o lugar a um veto). Só existe no turno que tem troca — o canal de um
     turno (PAUTA_DE_UM_TURNO); nenhum bloco estático. */
  { id: "fato", rotulo: "FATO DESTE TURNO:", prio: 9, ferro: 1, o: "a troca que o sistema decidiu e aplicou agora (o que mudou de mão, ou que nada mudou)" },
  /* 03/12 (Pacote D do lote da 21.ª, «a resolução à vista»): O QUE O SISTEMA RESOLVEU NO
     ENCONTRO — o sinal, a criatura à frente, a escolha do cartão com o dado e o desfecho
     (encontro-na-estrada.js#oFatoDoEncontro). Ia em ACABOU DE (prio 3) e o teto cortava-o
     numa cena cheia: na 21.ª sessão o envelope dizia «o sistema resolveu o que a pauta diz em
     ACABOU DE» e a pauta chegou sem a linha, e o clímax («Falar · 50%») sumiu. Canal de um
     turno (PAUTA_DE_UM_TURNO), a 1.ª linha de ferro (cortada a 190; um encontro dá uma linha
     só), com o rótulo que o envelope nomeia. O teto não cresce: cede a decoração.
     Logo depois do FATO na lista (a ordem da leitura e a do empate entre linhas de ferro): numa
     pauta em que a mão e o balanço também trazem duas linhas de ferro, a do encontro entra antes
     da segunda delas (teste-a-resolucao-a-vista.mjs mede). */
  { id: "resolucao", rotulo: "ACABOU DE", prio: 2.3, passo: 0.05, ferro: 1, o: "o que o sistema resolveu agora no encontro: quem está à frente, a escolha, o dado e o desfecho" },
  /* 27/11 (Lote A da 18.ª sessão do Mestre vivo): A MÃO DO TURNO (a-mao-do-turno.js). A verdade
     da posse existia e perdia o lugar: na sonda da bancada (quatro pautas de cena com gente, todas a
     ~1.400 de 1.400) o veto da mão fechada (2,41) não entrou em nenhuma, o veto do fato (no NÃO PODE)
     era o 5.º de 6, e a reação da vítima (ACABOU DE, 3) cortou sempre — e a prosa narrou furto sem
     dado, desfez a cobrança paga e nunca fez a vítima cobrar. Agora o fecho da mão, a reação que
     espera e a dívida que abriu ou fechou neste turno vêm numa secção só, logo depois do fato, e as
     duas primeiras linhas são de ferro (cada uma cortada a 190 caracteres; o pior caso ~400 dos 1.400,
     o caso comum uma linha de ~150). O que cede é a decoração; o teto não cresce. A 3.ª linha em
     diante corta com 2,3, à frente do rumo e da planta. */
  { id: "mao", rotulo: "A MÃO", prio: 2.3, passo: 0.05, ferro: 2, o: "o que mudou de mão neste turno e o que está pendente sobre a posse: o fecho da mão, a reação da vítima, a dívida" },
  /* 02/12 (Pacote B do lote da 21.ª): O BALANÇO DO TURNO — o que a frase pediu e o
     sistema não fez (o lugar a que não fui, quem não está aqui, a entrega que não houve)
     e onde anda quem a frase nomeia, pelo que o herói sabe (o-balanco-do-turno.js). A
     sessão viu a prosa executar cinco vezes o que o estado não mudou. Canal de um turno
     (PAUTA_DE_UM_TURNO), as duas primeiras linhas de ferro (cada uma cortada a 190; o pior
     caso ~410 dos 1.400, o comum nenhuma linha) — o teto não cresce, cede a decoração. */
  { id: "balanco", rotulo: "DE FATO", prio: 2.3, passo: 0.05, ferro: 2, o: "o que a frase pediu e não aconteceu neste turno, e onde anda quem ela nomeia" },
  /* MM19 (a 5.ª sessão de prova): A CAUDA DO ONDE. A 1.ª linha (o lugar) é
     de ferro e a 2.ª (o endereço ⌖, ~30 caracteres) continua a prio 1,1. Da
     3.ª em diante é O LUGAR REPETIDO — o "comporta: correr, cercar, atirar
     de longe…" do Geógrafo (~190), o domínio, a guilda —, a mesma frase em
     todo turno passado no mesmo sítio, e cortava com prio 1,2..1,3: à
     frente de todo veto, do rumo, do fecho e da batida. Na 5.ª sessão o
     ONDE gastou em média 322 dos 1400 fora da luta, e a batida da espinha
     não coube em nenhum dos 66 pedidos. Agora a cauda corta com 2,49 (mais
     0,1 por linha): depois do que volta (2,47), da batida e do momento
     (2,475, 2,48); à frente da economia da praça (2,5), que é a outra
     metade da decoração. O que o lugar IMPEDE não muda: é veto, e mora no NÃO PODE. */
  { id: "onde", rotulo: "ONDE", prio: 1, ferro: 1, cauda: { desde: 2, prio: 2.49 }, o: "o lugar, e o que ele permite" },
  /* MM16 nº 4: A SALA ONDE ESTOU, dentro de uma masmorra (`masmorraParaPauta`,
     masmorras.js) — o tipo, o que nela resta, quem lá está, as passagens e a
     quantas passagens fica o portão do fundo. Na sessão de prova (M13) nada
     disto chegava, e quatro perguntas à soleira perderam-se. Só existe lá
     dentro: fora da masmorra a função devolve nada e a seção não aparece.

     QUE SALA é não mora aqui: vai na 1.ª linha do ONDE, de FERRO
     ("dentro da Nave de Ferro, na sala do guardião da chave" — `linhaDoLugar`,
     geografo.js), porque a sala onde se está é o lugar, e o lugar nunca
     cai. Aqui fica o resto da planta, e corta com prio 2,45: DEPOIS de todo
     veto (o NÃO PODE é 2, e cada linha a mais soma 0,1 — cinco linhas de
     veto vão até 2,4; um veto cortado não avisa, e é assim que a
     incoerência entra), da fala e do peso; e à frente de tudo o resto — o
     momento, o que acabou, quem está, a forma, a gente. Medido em
     teste-masmorra-na-pauta (500 cenas por lado): com 2,05 a linha da
     planta passava à frente do 2.º e 3.º vetos e tirava-os em 84 lutas e
     24 cenas fora dela; com 0,95, numa pauta cheia, tirava até o 1.º. Com
     2,45 não tira veto nenhum, e fora da luta a planta chega em 493/500.
     Na leitura vem logo depois do ONDE (primeiro o lugar, depois a planta).
     Fora da masmorra a função devolve nada e a seção não aparece; dentro,
     não está em SECOES_QUE_CEDEM — é a verdade do sítio.
     MM19: e a planta corta INTEIRA antes da batida da história: as linhas
     dela sobem um milésimo cada (`passo`), não 0,1 — com 0,1 a 2.ª e a 3.ª
     (quem está, o que resta, as passagens: 2,55 e 2,65) caíam atrás da
     batida (2,475) e do momento, e o Narrador da 5.ª sessão disse "dois
     caminhos" numa sala com três. */
  { id: "masmorra", rotulo: "MASMORRA", prio: 2.45, passo: 0.001, o: "a planta à volta da sala: a camada, o que nela resta, as passagens e o fundo" },
  /* 06/10 (a luz e a sombra): a luz da luta — o escuro, a minha tocha (acesa
     ou baixada), quem do outro lado enxerga no escuro, e se eu enxergo
     (`luzParaPauta`, luz.js). Só existe numa luta onde a luz muda a decisão
     (masmorra, caverna, noite): com tudo claro a função devolve nada e a
     seção nem é candidata. É a resposta a "o lobo me vê?" e não um veto —
     quem decide se me escondi é o sistema, e isso chega pelo envelope do
     teste. Por isso corta BARATO: prio 5.5, depois de todo veto, do
     desfecho, da planta, de quem está e do contra; à frente só da gente, do
     vilão, do aliado e do que fica longe. Medido em teste-luz-e-sombra: nas
     500 lutas semeadas de estresse não tira desfecho, veto, frase nem planta
     em nenhuma (500/500) e chega em 181 (a 4,5 chegaria em 229, tirando o
     contra; a 2,5, em 314, tirando quem está); na pauta da chamada 68 da
     sessão 3 (M30) chega inteira, com a frase do golpe. A linha é curta
     (~90 caracteres) para caber na sobra. */
  { id: "luz", rotulo: "A LUZ", prio: 5.5, o: "a luz da luta: o escuro, a minha tocha, quem enxerga no escuro" },
  /* MM16 nº 5: O QUE O LUGAR PRODUZ E O QUE LHE FALTA (`envelopeDoComercio`,
     comercio.js) morava como mais uma linha do ONDE, de prio 1 — e ia em
     TODO turno, também dentro de uma masmorra e a meio de uma luta, onde
     não há praça. Seção própria para poder CEDER por tabela
     (`SECOES_QUE_CEDEM`, abaixo). O rótulo é o do ONDE de propósito: na
     cidade o Narrador lê o mesmo bloco que lia, e `textoDaPauta` junta
     seções vizinhas de rótulo igual. Prio 2,5: DEPOIS dos vetos, de A
     FALA e do PESO (2), antes do MOMENTO (3). Como linha do ONDE ela tinha
     prio 1,3 e passava à frente de todo veto — por acidente de morada, não
     por decisão: a cor da praça não vale mais que o "não pode" da cena (é
     assim que a incoerência entra, diz o cabeçalho). Na cidade cheia ela
     cede antes de um veto; numa luta nem chega a ser candidata. */
  { id: "economia", rotulo: "ONDE", prio: 2.5, o: "o que o lugar produz e o que lhe falta" },
  /* v9.118: O QUE SE ALCANÇA DAQUI, e por que é uma seção e não mais uma
     linha do ONDE. A lista de vizinhos com rumo e distância custa cerca de
     170 caracteres, e a sonda mostrou o preço exato de pendurá-la no ONDE
     (prioridade 1): numa cena cheia ela empurrava para fora a segunda
     pessoa presente, a FORMA da cena, a linha do Intérprete e a do Vilão.
     Quatro coisas que fazem a cena, trocadas por três moinhos aonde
     ninguém ia.

     Numa seção própria, de prioridade baixa, quem decide é o orçamento, e
     ele decide certo: em cena vazia a lista entra, em cena cheia a gente
     ganha dela. O endereço exato continua no ONDE, porque custa vinte
     caracteres e é a resposta à pergunta "onde estou". */
  { id: "daqui", rotulo: "DAQUI", prio: 7, o: "o que se alcança daqui, com rumo e distância" },
  { id: "quem", rotulo: "QUEM", prio: 4, o: "quem está presente" },
  /* F2a (12/10, a ficha de tudo): EM CENA — o que existe à vista agora, do
     sistema (em-cena.js#pautaComEmCena): a gente com o papel, os bichos com
     quantos, o que está à venda com o preço do estoque, e no fim os NOMES À
     MÃO, cuja linha vai dentro desta (a secção deles fica vazia). Corta com
     a prioridade que era dos nomes (2,477): depois dos vetos, do coração, do
     que volta e da batida; à frente da ficha e da decoração. E a função não
     a deixa entrar se, com ela, um veto, o desfecho, a resposta, a fala, o
     rumo, o fecho, o coração, o que volta, a planta, a batida ou o lugar
     que chegavam deixassem de chegar: encolhe-se primeiro, e sem caber não
     entra. Na luta cede (a vista da luta é a lista de quem está de pé). */
  { id: "emCena", rotulo: "EM CENA", prio: 2.477, o: "o que existe à vista agora: gente, bicho, o que está à venda" },
  /* MM-C (C1, o núcleo): QUEM É — a ficha de uma pessoa do núcleo que está
     em cena (o que quer, como fala, o que traz, o que teme — nunca o que
     esconde), uma por turno no máximo e a mesma pessoa só de seis em seis
     turnos (`nucleo.js#quemEParaPauta`, ≤ 130 caracteres). Na luta cede.
     C2 (11/10), MOVIDA de 4,5 para 2,485, com o motivo: a prova viva da C1
     (frontend, v9.410) mediu um turno comum de cidade com a pauta já em
     ~1323 de 1400, e a linha QUEM É era a PRIMEIRA a cair — só entrava na
     cena de pergunta, onde a economia cede. Com 4,5 ela perdia para a
     economia da praça (2,5) e para a cauda do ONDE (2,49), que são a
     decoração; o §3.2 reserva-lhe, com a linha QUEM CARREGA, até 350
     caracteres, e diz que o que cede é a economia, a cidade, o daqui. Agora
     corta depois dos vetos, do coração (2,46), do que volta (2,47) e da
     batida da espinha (2,475, 2,48), e à frente da cauda do ONDE e da
     economia. Numa pergunta CEDE (`SECOES_QUE_CEDEM.pergunta`): a lei da
     escuta — a resposta passa à frente da cor. Provado em
     teste-subtramas (a cidade cheia de ~1323: a linha entra, nenhum veto
     nem desfecho sai). */
  { id: "quemE", rotulo: "QUEM É", prio: 2.485, o: "quem é, por dentro, a pessoa que importa e está em cena: o que quer, como fala, o que traz" },
  /* MM-C (C2, as subtramas): QUEM CARREGA — a batida de uma pessoa do
     núcleo que está em cena: o que ela pede, o que lhe chega, as duas
     saídas que o herói tem de decidir, a pista do elo, a revelação
     (`subtramas.js#avancarCoracao`, ≤ 220 caracteres, uma por turno no
     máximo). Prio 2,46: depois de todo veto (2..2,4) e da planta da
     masmorra (2,45); à frente do que volta (2,47) e da batida da espinha
     (2,475) — quando uma pessoa do núcleo está a pedir, a decidir ou a ser
     revelada, é ela o coração da cena (`mente/coracao-c1-c2.md` §3.2). NÃO
     entra em SECOES_QUE_CEDEM: na luta é o motor que só a deixa passar
     quando o tom da batida é batalha (o irmão do outro lado está NA luta).
     O teto não subiu; o que cede é o de prio mais baixa. */
  { id: "coracao", rotulo: "QUEM CARREGA", prio: 2.46, o: "o que uma pessoa que importa pede, carrega ou tem de ver decidido, nesta cena" },
  /* MM19: A FRENTE DO MOMENTO. A 1.ª linha é a BATIDA da espinha em curso
     (a cena, o que está em jogo, a pergunta — `envelopeDaEspinha`) e a 2.ª
     o que o fio mudou no mundo (a marca do antagonista, ou o JÁ SE SABE —
     `momentoDoFio`, que o App põe logo a seguir). Com prio 3 elas vinham
     DEPOIS da economia da praça (2,5) e da cauda do ONDE, e na 5.ª sessão a
     batida chegou em 0 de 66 pedidos e o momento do vilão em 24 de 46
     fora da luta — os 22 que faltaram, todos cortados pelo teto. A régua: o
     que move a história ganha do que a decora. Cortam com 2,475 e 2,48
     (`frente`, uma prio por linha): depois dos vetos (2,0..2,4), do rumo
     (2,42), do fecho (2,43), da planta da masmorra (2,45) e do que volta
     (2,47, a promessa que amadureceu, que é uma por turno e curta) — a
     escuta e o veto não cedem a ninguém —, e à frente da cauda do ONDE
     (2,49) e da economia (2,5). O resto do momento (o fio desta peça, o
     episódio) corta como sempre, 3 mais 0,1 por linha. Na luta o momento
     cede inteiro, e numa pergunta que uma ficha respondeu também
     (`SECOES_QUE_CEDEM`). */
  /* 03/12 (Pacote H do lote da 21.ª, «o balanço conhece a quest»): A PREMISSA DA QUEST. Na 22.ª sessão
     o MOMENTO («O PASSO») não chegou nem à pergunta «o que eu devo fazer agora?» (T1) nem à conversa com
     o dono da quest sobre a gente dela (T5) — a frente 2,475 corta depois de tudo o que vem antes, e o
     laço do teto pula a linha longa e enche com as curtas que vêm depois (EM CENA, 2,477) —, e o dono
     negou a quest. Quando a frase pergunta pela quest, fala com a gente dela ou a nomeia, o balanço do
     turno (o-balanco-do-turno.js) põe aqui o começo do gancho com o passo de agora, e quem é quem da gente
     que o herói conhece. Canal de um turno (PAUTA_DE_UM_TURNO), sem ferro: corta com 2,44 e 2,46
     (`passo`), depois dos vetos, do rumo e do fecho, e à frente do momento, de EM CENA, da cauda do ONDE e
     da economia — cede a decoração, nunca o ferro. Na luta cede (`SECOES_QUE_CEDEM.luta`). */
  { id: "premissa", rotulo: "A HISTÓRIA", prio: 2.44, passo: 0.02, o: "o que a quest é: o começo do gancho, o passo de agora e quem é quem da gente dela que o herói conhece" },
  { id: "momento", rotulo: "MOMENTO", prio: 3, frente: [2.475, 2.48], o: "a batida da história" },
  /* 03/12 (Pacote K, S7, a 23.ª sessão): O QUE FECHA — os caminhos do «ou» que fecham o passo
     de agora («vencer ou ganhar a confiança de Ingrid»), quando o passo não tem caminho de ir
     nem coisa única que falte (motor/quests-do-turno.js, `faltaDoOu`). Dentro da linha do
     PASSO (frente 2,48) a linha crescia e tirava O CASO (2,486) da pauta cheia
     (teste-quadro-fiacao §8): linha de prio baixa, numa secção só dela, que corta DEPOIS do
     caso e da cauda do ONDE (2,49) e à frente da economia — cede antes de tirar o que já
     estava. Canal por turno, dentro do TETO_DA_PAUTA; na luta cede. */
  { id: "fecha", rotulo: "O QUE FECHA", prio: 2.495, o: "o que ainda falta para o passo de agora fechar, quando são caminhos à escolha" },
  { id: "forma", rotulo: "FORMA", prio: 5, o: "o formato desta cena" },
  { id: "gente", rotulo: "A GENTE", prio: 6, o: "o que cada um faz" },
  /* O Narrador só narra · E1 (12/10): NOMES À MÃO — dois nomes livres da
     cultura do lugar (`nomesAMao`, nomes.js), para o figurante que a cena
     precisar de nomear. Na 7.ª sessão três dos figurantes mais vivos
     (Ambrósio, Pregado, Dário) foram nomeados pelo Narrador sem o sistema
     saber, e o Dário ficou registado vivo depois de morto. A linha custa
     ~80 com a etiqueta e corta com 2,488: DEPOIS de todo veto, do coração,
     do que volta, da batida e da ficha (2,485) — e À FRENTE da decoração (a
     cauda do ONDE, 2,49, e a economia da praça, 2,5). Numa pergunta CEDE
     quando o sistema tem a resposta (PERGUNTOU com linha); fica quando não
     a tem — foram três perguntas assim ("quem era o velho?", "o nome
     dele?", "quem era o homem?") que pediram nome. Na luta cede (ninguém se
     apresenta a meio de um golpe).
     E2 (12/10), MOVIDA de 2,488 para 2,477, com o motivo: a prova viva da
     E1 (frontend, v9.421) viu os turnos 2–6 de uma campanha nova, com a
     batida 1 da espinha (~330 caracteres) e a pauta a 1311–1360, sem a
     linha nunca caber — e o Narrador inventou Jaina, Dren e Jorik
     exatamente nesses turnos. Com 2,488 ela cortava depois da batida
     (2,475), da marca do fio (a 2.ª linha do momento, 2,48) e da ficha
     (2,485). A batida move a história e fica à frente; a marca do fio e a
     ficha são cor de quem já tem nome, e passam a ceder aos nomes. Nas 138
     pautas reais da 6.ª e da 7.ª (registo-s6-s7-pauta.json) a linha entra
     em 47 dos 65 turnos de batida (eram 25), e nenhum veto, desfecho,
     resposta, rumo, fecho, coração, o que volta, planta ou batida que
     chegava deixa de chegar. A linha também encurtou (nomes.js). */
  { id: "nomes", rotulo: "NOMES À MÃO", prio: 2.477, o: "nomes prontos da cultura do lugar, para quem ainda não tem nome" },
  /* v9.135: e o que cada um DISSE, palavra por palavra. Prioridade 2 porque
     e o conteudo da cena: cortar a fala de alguem que ja falou seria pior do
     que cortar o lugar onde ele falou. */
  { id: "fala", rotulo: "A FALA", prio: 2, o: "o que cada um disse, palavra por palavra" },
  { id: "contra", rotulo: "CONTRA", prio: 5, o: "o que a oposição quer, e em quem bate" },
  { id: "aliado", rotulo: "O ALIADO", prio: 7, o: "quem anda comigo" },
  { id: "vilao", rotulo: "O VILÃO", prio: 6, o: "o que a ameaça fez" },
  /* MM8f: o que alguém do mundo fez enquanto o herói não olhava, e que
     toca esta cena. Prioridade 6, a da gente e do vilão, e DEPOIS deles na
     lista: no empate, o que acontece à frente do herói entra primeiro. */
  { id: "foraDeCena", rotulo: "ENTRETANTO", prio: 6, o: "o que alguém fez longe dos olhos do herói, e toca esta cena" },
  { id: "mundo", rotulo: "O MUNDO", prio: 7, o: "o que o mundo cobra ou paga por um ato antigo" },
  /* MM12: A CIDADE POR DENTRO — o dia de hoje e a língua da rua, que a
     cena mostra sem ninguém perguntar. Prioridade baixa e DEPOIS do vilão,
     do aliado e do mundo na lista: no empate de prioridade, a ordem da
     lista decide, e numa cena cheia a gente ganha do sino. É o precedente
     do DAQUI (v9.118), medido de novo em teste-mm12-cidade. */
  { id: "cidade", rotulo: "A CIDADE", prio: 7, o: "o dia de hoje e a língua da rua" },
  /* O Narrador só narra · E1 (12/10): O PREÇO DA RUA — a caneca, a refeição
     e a comida de rua ao preço daqui (`precosDaRua`, mercado.js), para o
     preço que a cena diz sem ninguém perguntar ("tem peixe seco na tenda
     por três cobre", 7.ª, M43). É decoração com número: corta com 6,5, à
     frente só do DAQUI, do MUNDO, da CIDADE e do ANTES — entra quando há
     folga, e numa cena cheia a gente ganha dela. O preço PERGUNTADO não mora
     aqui: vai em PERGUNTOU (`precoComumParaPauta`, prio 4), e numa pergunta
     esta cede. Na luta, na masmorra e fora dos muros não há rua. */
  { id: "preco", rotulo: "O PREÇO", prio: 6.5, o: "o que se bebe e come na rua, ao preço daqui" },
  { id: "antes", rotulo: "ANTES", prio: 8, o: "o que já aconteceu aqui" },
  { id: "acabou", rotulo: "ACABOU DE", prio: 3, o: "o que o sistema resolveu agora" },
  /* 14/12 (etapa AT2b, a vez do ator na pauta cheia): A JOGADA — o que uma pessoa em cena faz por conta própria neste
     turno (a-vez-do-ator.js#aVezDoAtor), pelo canal de um turno. Na AT2 ia em ACABOU DE (prio 3) e, nos três saves
     reais da bancada, com a pauta a 1330–1358 de 1400, não coube em nenhum dos 11 turnos em que alguém quis agir.
     Secção própria, com o rótulo de ACABOU DE e logo depois dele (secções vizinhas de rótulo igual saem num bloco
     só: o Narrador lê o que lia). A prio começa logo à frente do QUEM É (2,485): o que a pessoa faz agora vale mais
     do que o que a ficha diz dela, e a jogada SUBSTITUI a linha dela em QUEM É e em A GENTE
     (a-vez-do-ator.js#aPautaComAVez). E nunca tira veto, fato nem a ordem do turno: a conferência compara a pauta
     com e sem a jogada (A_JOGADA_NAO_TIRA), e se uma dessas linhas sairia, é a jogada que cede. Na luta ninguém
     tem a vez (o turno da luta é do jogador), e a secção nem nasce. */
  { id: "jogada", rotulo: "ACABOU DE", prio: 2.484, o: "o que alguém em cena fez agora por conta própria, decidido pelo sistema" },
  /* MM14: O DESFECHO — quem saiu da luta neste turno, e COMO o jogador
     escreveu que saiu. Morava em ACABOU (prio 3), com a cena do jogador na
     segunda linha (3,1), e a sessão de prova (MM11) mostrou o preço: 3 em 3
     golpes finais sem a frase escrita chegar ao Narrador, e no terceiro nem
     o fato. A linha da cena tinha até ~470 caracteres (hoje ~425) e o
     corte é guloso — quando ela não cabia, o CONTRA (prio 5) e o DAQUI (7)
     entravam no lugar dela, e o Mestre narrava outra morte. Prioridade 2 pela razão de A FALA:
     é o que alguém escreveu palavra por palavra, e a única vez em que o
     jogador DIRIGE a cena. Vem logo depois de ACABOU na leitura.
     MM16 nº 5: e prio 2 ainda não bastou — o ONDE (prio 1) tinha quatro
     linhas e a economia da cidade passava à frente. Agora é de FERRO (o
     cabeçalho de PRIO_DE_FERRO tem os números da sessão). */
  { id: "desfecho", rotulo: "DESFECHO", prio: PRIO_DE_FERRO, o: "quem saiu da luta agora, e como o jogador escreveu que foi" },
  /* MM12: e o que o jogador PERGUNTOU. Uma pergunta direta é o centro do
     turno — "quanto custa a diária?" cortada pelo teto seria o Narrador a
     inventar exatamente o que se quis saber. Prioridade 4, a de QUEM, e
     DEPOIS dela na lista: no empate, quem está presente entra primeiro.
     Com 3 a medição (teste-mm12-cidade, a taverna cheia) mostrou a resposta
     do preço a empurrar para fora o taverneiro a quem se perguntou — e
     responder sem quem responde não é resposta. Só se enche quando a frase
     pergunta; a cidade é a primeira a usá-la, e o elenco (MM8) a segunda. */
  { id: "pergunta", rotulo: "PERGUNTOU", prio: 4, o: "o fato do mundo que responde ao que o jogador perguntou agora" },
  /* v9.201: as duas versoes da cena, antes do dado. So entra quando a acao
     casa com uma situacao conhecida da Mesa Posta — advisoria, e por isso
     de prioridade media: importa, mas cede a fala e ao veto se faltar teto.
     MM5: ganha a terceira versao, o raspao ("passa por um fio"), sempre
     como a ULTIMA linha da secao -- a primeira a cair quando falta teto. */
  { id: "mesa", rotulo: "A APOSTA", prio: 4, o: "as versoes da cena (o sim, o raspao e o nao), antes do dado" },
  /* v9.204: a gravidade da cena. Prioridade 2 porque e conteudo — cortar o
     peso de um velorio seria pior do que cortar o lugar onde ele acontece. */
  { id: "peso", rotulo: "O PESO", prio: 2, o: "a gravidade desta cena, e o que o mundo cala" },
  /* MM16 nº 5: o veto de quem acabou de cair ("Grok morrer nesta cena: está
     desacordado e vivo"), e os do MM9 (o rendido, o preso). Morava na frente
     do NÃO PODE (2,0) e, com o DESFECHO de ferro, seria o único pedaço do
     golpe final que ainda cedia. Seção própria, de ferro, com o rótulo do
     NÃO PODE e logo antes dele: o Narrador lê um bloco de vetos só, com o
     do turno na primeira linha — como lia. */
  { id: "vetoDoDesfecho", rotulo: "NÃO PODE", prio: PRIO_DE_FERRO, o: "o veto de quem acabou de cair" },
  /* E2 (12/10), o passo dos vetos: 0,05 por linha (era 0,1). Com 0,1 o 6.º
     veto cortava com 2,5 — atrás da ficha, dos nomes, da cauda do ONDE e ao
     lado da economia — e na 6.ª sessão "Tamsin está em Serra do Bode… não
     entra nesta cena sem 4h de estrada" caía assim que NOMES À MÃO entrava
     (4 pautas reais, registo-s6-s7-pauta.json). O veto não cede à cor: com
     0,05 os nove primeiros cortam até 2,4, à frente do rumo e da planta. */
  { id: "naoPode", rotulo: "NÃO PODE", prio: 2, passo: 0.05, o: "os vetos desta cena" },
  /* O JUIZ CORRIGE (28/10, Fase T): a invenção da resposta anterior que o
     sistema contradiz — o preço que a mesa tinha, a distância que o mapa
     dava — não volta como verdade (motor/correcao-do-juiz.js). Secção
     própria, com o rótulo do NÃO PODE e logo depois dele: o Narrador lê um
     bloco de vetos só. A PRIO É A MEDIDA: nas 204 pautas gravadas da 5.ª à
     7.ª sessão, todas perto do teto, uma linha destas a 2,0 (a da naoPode)
     cortava o PERGUNTOU 7 vezes, o RUMO 3 e o FECHO 9; a 4,5 não corta
     nada de prio menor que 5 — cede à resposta, à aposta e a quem está em
     cena, e passa à frente da agenda da gente (6) e da cor. */
  { id: "vetoDoJuiz", rotulo: "NÃO PODE", prio: 4.5, o: "a invenção da resposta anterior que o sistema contradiz, e o número certo" },
  /* QQ · Q3 (14/11): O VETO DO CASO — «revelar o que ainda está por saber
     (…): isso só se sabe pelo dado» (oQuadroNaPauta). Secção própria com o
     rótulo do NÃO PODE, logo depois dele, pelo motivo do veto do Juiz: A
     PRIO É A MEDIDA. Em 500 cenas semeadas fora da luta (teste-quadro-fiacao
     §9), o veto a 2,0 (dentro da naoPode) cortava o FECHO em 14, o RUMO em
     1, a planta da masmorra em 48 e o QUEM CARREGA em 33 — e nenhum veto de
     uma frase só, por curto que fosse, ficava abaixo disso. Logo atrás da
     linha do caso (o porquê do número está nela, em O CASO) não corta
     nenhuma secção que já existia, e chega em 212 das 500 (357 na luta,
     onde a linha do caso cede e o veto fica). */
  { id: "vetoDoCaso", rotulo: "NÃO PODE", prio: 2.487, o: "o que o caso ainda tem por saber, que só o dado revela" },
  /* E1 (a décima terceira sessão do Mestre vivo): O MUNDO FECHADO. Em turno sem
     troca nenhuma a prosa entregou a chave, o pano e a pederneira, a tocha, a
     bolsa — e o veto «nada mais muda de mão» só ia no turno que tinha troca.
     Agora todo turno em que o Mestre vivo fala e o sistema não mudou nada de
     mão leva esta linha (o-veredito-da-troca.js, oMundoFechadoDoTurno): uma só,
     ~150 caracteres, pelo canal de um turno — nenhum bloco estático. Com o
     rótulo do NÃO PODE e logo depois dos vetos do Juiz e do caso (o Narrador lê um
     bloco de vetos só; o do Juiz continua colado ao NÃO PODE).
     A PRIO É A MEDIDA (testes/teste-mestre-vivo-sessao-13.mjs, E1): a 2,41 —
     depois dos nove primeiros vetos (2,0..2,4), à frente do rumo (2,42), do fecho
     e de toda a decoração. Nas 138 pautas reais da 6.ª e 7.ª sessões ela entra em
     todas e não tira nenhum veto; a 0,95 (a primeira forma) entrava igual, mas nas
     pautas de estresse das suítes (todas as secções cheias) tirava o 1.º veto —
     e um veto cortado não avisa. */
  { id: "maoFechada", rotulo: "NÃO PODE", prio: 2.41, o: "o mundo fechado: neste turno nada mudou de mão" },
  /* A campanha que prende (item 1): O QUE VOLTA — a promessa que o próprio
     Narrador plantou e que o sistema traz de volta agora
     (`prometido.js#cobrarNoTurno`), uma por turno no máximo e nunca numa
     pergunta. Na leitura vem antes do RUMO (a ordem do turno fica a última
     linha). Corta com prio 2,47: depois dos vetos, do rumo e da planta da
     masmorra (2,45), e à frente da economia da praça (2,5) — na 4.ª sessão
     a cor da praça chegava em todo turno de cidade e o couro de Norberto
     não chegou em nenhum. */
  /* O BOATO QUE SE CONFIRMA (29/10, trilha B; boatos.js#oBoatoDaChegada): o
     herói chegou ao sítio de que se falava, e o sistema diz se era verdade,
     meia-verdade ou mentira, a forma, e quem contou. Uma linha, só no turno
     em que bate, e o estado só muda se ela chegou ao texto — cortada, o
     boato espera pelo turno seguinte.
     A RÉGUA DA PRIO: o boato é um ACONTECIMENTO DE UMA VEZ (a chegada), e
     cede só ao que também é de uma vez ou é ordem — os vetos, o rumo, o
     fecho, o lugar de ferro, a planta, o coração (2,46) e o que volta
     (2,47). O que ele tira é o que se repete em todo turno e volta por si
     no seguinte: a batida da espinha (o MOMENTO, que é da etapa e não do
     turno), o que está à vista, os nomes, a ficha, a decoração.
     A MEDIDA: nas 169 pautas gravadas da 5.ª à 7.ª sessão que não são luta
     nem pergunta (nelas cede: SECOES_QUE_CEDEM), todas perto do teto, a
     linha mais longa (155 letras, a mentira com quem a contou) a 2,472
     entra em 130 e a mais curta (a verdade, 89) em 138; tiram a batida 55
     e 38 vezes, a cauda do ONDE 37 e 23, a gente 15 e 24, a ficha 7 e 12,
     a aposta, a economia, a cidade, o daqui e o QUEM (2 e 3 — a lista, a 4,
     que numa pauta cheia já cede a tudo o que corta antes dela). A 2,486,
     depois da batida, entrava em 68 e 88: a chegada esperava, numa visita
     que pode durar um turno, pelo que volta sozinho no turno seguinte.
     Na leitura, antes do que volta e do rumo: o sítio, depois o que ele
     responde. */
  { id: "boato", rotulo: "O BOATO", prio: 2.472, o: "o que se dizia do sítio a que o herói chegou, e o que o sistema decidiu que é: o veredito, a forma, e quem contou" },
  { id: "volta", rotulo: "O QUE VOLTA", prio: 2.47, o: "a promessa plantada antes que volta agora" },
  /* MM18 (o Mestre que escuta): O RUMO — a ordem do turno, dita uma vez:
     primeiro reage ao que eu fiz ou responde ao que perguntei; depois, e por
     dentro da resposta, UMA coisa só aponta para o próximo passo da
     história (a ponte); e, quando empaco, o mundo dá um sinal, vem
     buscar-me ou cobra (`escuta.js#linhaDoRumo`). É a ÚLTIMA na leitura —
     a linha da pauta mais perto da minha frase. Corta com prio 2,42: depois
     dos cinco primeiros vetos (2,0..2,4) e antes da planta (2,45), da
     economia da praça (2,5), do momento (3), da gente (6). Na 4.ª sessão o
     que chegava em cada turno era o contrário: até três linhas de agenda de
     gente e um envelope a plantar outra história, e nenhuma a dizer qual
     era o destino. */
  /* QQ · Q3 (14/11): O CASO — o que o herói já sabe do caso (as faces das
     cartas viradas, a metade dita) e o que falta, só pela forma («um lugar»,
     «uma pessoa»): oQuadroNaPauta, quadro-da-quest.js. A PRIO É A MEDIDA
     (500 cenas semeadas, testes/teste-quadro-fiacao.mjs §9): a 2,44, a
     proposta do plano, a linha tirava a planta da masmorra em 30 das 500
     (mais de 1 em 20, a régua do plano-quadro §11); a 2,455, com o veto
     logo atrás, tirava o QUEM CARREGA em 52; a 2,465 já não tirava nenhum
     dos quatro (entrava em 363), mas tirava o QUEM É de quem está em cena
     numa pauta cheia (teste-consequencias-caladas: a consequência calada do
     guarda à porta, que chegava, deixava de chegar). A 2,486 — logo depois
     do QUEM É (2,485), à frente da cauda do ONDE (2,49) e da economia —
     nenhuma secção que já existia perde uma linha por ela: regressão zero,
     e entra em 260 das 500 fora da luta. Subir é trocar o QUEM É pelo caso
     numa cena cheia; a medida está na suíte para quem o quiser decidir. O
     veto «não revelar o que está por saber» vai ao bloco do NÃO PODE pela
     secção dele (vetoDoCaso). Na luta, cede (o caso não muda o golpe que
     vem a seguir). */
  { id: "quadro", rotulo: "O CASO", prio: 2.486, o: "o que o herói já sabe do caso e o que falta, pela forma" },
  /* V10 (16/11): DA ÚLTIMA VEZ — só no primeiro turno depois de reabrir a
     campanha: os fatos verdadeiros da sessão anterior e o fio mais quente
     (registro-da-sessao.js, linhaDaUltimaVez), para a primeira narração da
     volta retomar o que o jogador viu na página «Da última vez…» e não
     inventar outro passado. Corta com 2,44: depois do rumo (2,42) e do fecho
     (2,43), que são do turno; à frente da planta da masmorra (2,45) e do resto. Linha de um
     turno só, dentro do TETO_DA_PAUTA — o pior prompt não cresce. */
  { id: "ultimaVez", rotulo: "DA ÚLTIMA VEZ", prio: 2.44, o: "o que aconteceu na sessão anterior e o fio que ficou aberto (só no primeiro turno da volta)" },
  { id: "rumo", rotulo: "O RUMO", prio: 2.42, o: "a ordem do turno: reagir e responder primeiro, depois uma ponte para o próximo passo" },
  /* A campanha que prende (item 2): O FECHO — como acaba a resposta deste
     turno (`fecho.js#escolherFecho`): uma pergunta de alguém em cena, uma
     escolha posta, um corte seco, uma consequência, ou o silêncio que
     espera; nunca o mesmo dois turnos seguidos, e nunca o ambiente a
     pressagiar (27 das 42 respostas da 4.ª sessão fechavam assim). Vem
     DEPOIS do RUMO na leitura, que deixa de ser a última linha: a ordem
     do turno diz o que fazer, o fecho diz onde parar — e é a última coisa
     que se lê antes de escrever a última frase. Linha curta (~130); corta
     com prio 2,43, logo depois do rumo e antes da planta (2,45). */
  { id: "fecho", rotulo: "O FECHO", prio: 2.43, o: "como acaba a resposta deste turno" },
];

export function secaoPorId(id) { return SECOES.find((s) => s.id === id) || null; }

/* ---------------- O ORÇAMENTO ----------------
   O número vem do mesmo lugar que o do léxico: a cena comum está em
   59.744 caracteres com o teto declarado em 62 mil, e o que o Mestre diz
   por turno tem de caber na folga sem competir com as regras.

   Mil e quatrocentos é o que dez seções bem escritas ocupam. O que não
   couber é cortado pela prioridade, e o corte é silencioso de propósito:
   avisar o Narrador de que alguma coisa foi cortada gastaria o espaço
   que faltou. */
export const TETO_DA_PAUTA = 1400;

export function garantirPauta(p) {
  const o = p && typeof p === "object" ? p : {};
  const out = {};
  for (const s of SECOES) {
    const v = o[s.id];
    const linhas = (Array.isArray(v) ? v : v ? [v] : [])
      .map((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .filter((x, i, a) => a.indexOf(x) === i);
    if (linhas.length) out[s.id] = linhas;
  }
  return out;
}

export function porNaPauta(pauta, id, ...linhas) {
  if (!secaoPorId(id)) return garantirPauta(pauta);
  const p = garantirPauta(pauta);
  const novas = linhas.flat().filter(Boolean);
  if (!novas.length) return p;
  return garantirPauta({ ...p, [id]: [...(p[id] || []), ...novas] });
}

export function pautaVazia(p) { return Object.keys(garantirPauta(p)).length === 0; }

/* ---------------- O QUE CEDE ONDE (MM16 nº 5) ----------------

   Cada chave é uma condição da cena; a lista é das seções que, nela, não
   dizem nada de verdade e só gastam o teto. Não é corte por falta de
   espaço (isso é `textoDaPauta`): é a seção que nem chega a ser
   candidata, porque o lugar onde a cena está não a tem.

   · LUTA — a economia da praça, a vida da rua, a vizinhança com rumo e
     distância e a diplomacia das potências. Ninguém sai a meio de uma
     luta para o moinho de outra vila, e nenhuma potência muda o golpe que
     vem a seguir.
   · MASMORRA — a economia e a rua: lá dentro não há praça. A vizinhança
     fica (a saída da masmorra é a pergunta de quem foge).
   · ARREDORES — o herói está fora dos muros (o posto, a capela, as
     salinas): a economia da cidade não é a do lugar, e a rua não está lá.

   Quem diz a condição é o App (`combate`, `masmorra`, `lugar`); a
   regra mora aqui. */
export const SECOES_QUE_CEDEM = {
  /* MM19: e o MOMENTO. Na 5.ª sessão a obra do antagonista ("em Casa da
     Fonte um carroceiro sem rosto recruta…", 223 caracteres) ia em 20 de 20
     turnos da luta com o Dragão, e a luta tinha a prosa a contradizer o
     dado por falta de estado. A batida da história não muda o golpe que
     vem a seguir; com a frente nova (2,475) ela passaria à frente do
     CONTRA e da luz. Na luta, cede. */
  /* MM-C (C1): e o QUEM É — a ficha é cor, e a luta não para para ela. */
  /* E1 (12/10): e o PREÇO da rua e os NOMES À MÃO — na luta ninguém compra
     nem se apresenta; na masmorra e fora dos muros não há rua (os nomes
     ficam: a prisioneira da cripta também precisa de um). */
  /* F2a (12/10): e EM CENA — na luta, a lista é a vista da luta (QUEM). */
  /* 28/10 (o Juiz corrige): e o VETO DO JUIZ — o preço e a distância não
     mudam o golpe que vem a seguir. */
  /* 29/10 (o boato que se confirma): e O BOATO — ninguém para a meio de um
     golpe para saber se a taberneira mentiu; ele espera o fim da luta. */
  /* QQ · Q3 (14/11): e O CASO — o que se sabe do caso espera o fim da luta;
     o veto dele (NÃO PODE) fica. */
  /* 03/12 (Pacote H): e A HISTÓRIA — a premissa da quest espera o fim da luta, como o momento. */
  /* 03/12 (Pacote K, S7): e O QUE FECHA — o caminho do passo espera o fim da luta, como o momento. */
  luta: ["economia", "cidade", "daqui", "mundo", "momento", "quemE", "preco", "nomes", "emCena", "vetoDoJuiz", "boato", "quadro", "premissa", "fecha"],
  masmorra: ["economia", "cidade", "preco"],
  arredores: ["economia", "cidade", "preco"],
  /* MM18: e a cena em que EU PERGUNTEI. Quem diz a condição não é o App:
     é a própria pauta — há linha em PERGUNTOU quando uma ficha respondeu à
     minha pergunta. No J6 da 4.ª sessão ("quanto tempo até à Muralha? onde
     dormir, a quanto o quarto?") a resposta do pouso foi cortada pelo teto
     e a economia da praça (274 caracteres, "Cheira a cera, tinta e perfume
     caro") ficou — a cor da praça a ganhar à resposta. E a mesma linha, em
     todo turno de cidade, é a fonte do "cheiro de cera" que abre 7 das 26
     narrações fora da luta. Numa pergunta, a resposta passa à frente.
     MM19: e o MOMENTO também. A resposta (PERGUNTOU) corta com 4, e a
     batida da frente (2,475) tirava-a — no M35 da 5.ª sessão ("Tu és o
     Edric", e a ficha dele à vista) a batida ganhava à resposta. É a lei da
     escuta: numa pergunta, responde-se, e o único empurrão é a ponte do
     RUMO. */
  /* MM-C (C2): e o QUEM É, que passou a cortar à frente da decoração
     (2,485) — numa pergunta, a resposta não perde para a ficha. E o QUEM
     CARREGA (2,46): medido em teste-subtramas, na cidade cheia a batida de
     220 tirava a resposta (PERGUNTOU, 4) e deixava a cauda do ONDE. Ceder
     aqui não perde a batida: o App só a dá por cumprida quando a linha
     entrou na pauta, e ela volta no turno seguinte. */
  /* E1: e o PREÇO da rua — o perguntado já vai em PERGUNTOU — e os NOMES À
     MÃO: quando há linha em PERGUNTOU, o sistema sabia a resposta, e ela
     passa à frente dos nomes (com 2,488 eles tiravam-na). Quando a pergunta
     é a que o sistema não sabe responder ("quem era o velho?", o nome do
     barqueiro, a 7.ª M7/M12/M24), PERGUNTOU está vazia e os nomes ficam —
     é aí que fazem falta. */
  /* 29/10: e O BOATO — numa pergunta responde-se; a revelação espera pelo
     turno seguinte (o estado só muda quando a linha chega ao texto). */
  /* 03/12 (Pacote K, S7): e O QUE FECHA — numa pergunta responde-se; o passo fica (FICA_NA_PERGUNTA). */
  pergunta: ["economia", "cidade", "daqui", "momento", "quemE", "coracao", "preco", "nomes", "boato", "fecha"],
};

/* ---------------- O QUE NÃO CEDE À PERGUNTA (12/10, a 8.ª sessão de prova) ----------------
   A C2 pôs o QUEM CARREGA a ceder numa pergunta ("ceder aqui não perde a
   batida: ela volta no turno seguinte"). A 8.ª sessão mostrou o caso em que
   a batida É a resposta: o confronto com o elo é uma pergunta ("Foi você
   quem deu o meu nome…, não foi?"), a ficha dela responde-a (PERGUNTOU
   "Petra está no posto há 21 anos"), e a cedência tirou a REVELAÇÃO nos
   três confrontos (M59–M61) — o motor decidia certo (`porConfronto`), a
   pauta cortava, e o jogador que insistia voltava a perguntar, com o
   PERGUNTOU de volta: nunca chegava. O Narrador inventou o álibi, e a 3.ª
   resposta foi a 2.ª palavra por palavra (mente/mm11-sessao-8.md, "A
   revelação: por que não caiu").

   A régua: o que a linha do coração ORDENA como fato desta resposta não é
   decoração — é a verdade que o jogador foi buscar, ou a coisa que alguém
   do núcleo diz agora. A marca é a da própria frase fechada
   (`subtramas.js#LINHA_DO_CORACAO`, "é fato: entra nesta resposta"); a
   escolha ("a decisão é do herói") não a tem, e continua a ceder (os lados
   estão na tela). O que cede numa pergunta continua a ser a economia, a
   rua, o daqui, o momento, a ficha, o preço e os nomes. Só vale para a
   PERGUNTA: se outra condição da cena tira a secção (hoje nenhuma tira o
   coração), tira-a inteira. Medido nas pautas reais do M59 e do M61
   (teste-sessao-8, registo-s8-pauta.json): a revelação entra (as pautas
   passam de 1331 e 1337 a 1356 e 1362 de 1400) e o que lhe dá lugar é a
   cauda do ONDE ("comporta: usar a plateia…", a decoração do sítio) —
   nenhum veto, nem o PERGUNTOU, nem o rumo, nem o fecho, nem o lugar sai.

   E a resposta continua a passar à frente. Nas 500 pautas de pergunta
   semeadas da suíte, deixar o fato ficar sem mais nada tirava o PERGUNTOU
   em 171 — a razão por que a C2 o fazia ceder. Por isso, quando um fato
   fica, a cauda do ONDE (`daLugar`, da linha `cauda.desde` em diante) dá-
   -lhe lugar; e se nem assim a resposta coubesse com ele, o fato volta a
   ceder, como na C2 (o App só o dá por cumprido quando a linha entra, e ele
   volta no turno seguinte). Medido: a resposta não sai em nenhuma das 500,
   nem veto, nem rumo, nem fecho, nem o lugar; e o fato entra em 396 (a C2
   deixava-o em 0). */
/* E O BOATO FICA NA PERGUNTA (a 13.ª, 29/10). Cedia («numa pergunta
   responde-se; a revelação espera»), e a 13.ª mostrou o caso em que a
   pergunta É o boato: dentro da Fenda, «você vê alguma luz?» (T18) — a
   linha cedeu, e o Narrador respondeu da imaginação («luz nenhuma»). A
   revelação é um acontecimento de uma vez; fica pela mesma porta do coração
   (a cauda do ONDE dá-lhe lugar, e se a resposta não coubesse com ela, cede
   como antes). A marca é o fim do fecho do boato (boatos.js#BOATO.fecho). */
/* E O PASSO DA QUEST FICA NA PERGUNTA (03/12, a 21.ª sessão jogada, A-T30/31).
   O MOMENTO cede numa pergunta, e com ele ia «O PASSO» — a etapa de agora da
   quest da biblioteca, que não chega ao envelope por outro caminho (MISSÕES
   não a projeta). «O que eu faço agora?», «para onde eu vou?», «o que falta?»
   — a pergunta que não nomeia ninguém — saía sem a única linha que a
   respondia, e o Narrador respondia da imaginação. O passo é a verdade do
   que o herói tem a fazer: fica pela mesma porta do coração (a cauda do ONDE
   dá-lhe lugar, e se a resposta não coubesse com ele, cede como antes). A
   marca é o COMEÇO da linha (`motor/quests-do-turno.js#QUESTS_DO_TURNO.passo.
   cabeca`), não um pedaço dela: «O PASSO:» aparece no meio de outras frases
   da espinha. E não se repete: quando a pergunta nomeia a pessoa do passo, o
   balanço do turno já põe o passo colado ao paradeiro (DE FATO); se uma
   linha de outra secção já traz o começo da etapa (`repete` letras, sem
   acento nem caixa), o passo cede. */
export const FICA_NA_PERGUNTA = { marcas: { coracao: "é fato: entra nesta resposta", boato: "ninguém o anuncia" }, inicio: { momento: "O PASSO: " }, repete: 30, daLugar: "onde" };

const _semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/* a etapa da linha do passo: depois da cabeça, até o « — falta» ou o «; e, no coração» */
function _etapaDoPasso(linha, cabeca) {
  return _semAcento(linha.slice(cabeca.length).split(" — ")[0].split("; ")[0]).trim().slice(0, FICA_NA_PERGUNTA.repete);
}
function _ficaNaPergunta(id, linhas, p) {
  const marca = FICA_NA_PERGUNTA.marcas[id] || "";
  const cabeca = FICA_NA_PERGUNTA.inicio[id] || "";
  return linhas.filter((l) => {
    if (typeof l !== "string") return false;
    if (marca && l.includes(marca)) return true;
    if (!cabeca || !l.startsWith(cabeca)) return false;
    const etapa = _etapaDoPasso(l, cabeca);
    if (etapa.length < 8) return true;
    return !Object.entries(p).some(([outra, ls]) => outra !== id && Array.isArray(ls) && ls.some((x) => typeof x === "string" && _semAcento(x).includes(etapa)));
  });
}

/* A porta: devolve uma pauta NOVA sem as seções que cedem na cena dada.
   `cena` é `{ luta, masmorra, arredores }` (verdadeiros soltos); lixo ou
   `null` não tira nada. Nunca muta a recebida. */
export function cederNaCena(pauta, cena) {
  const p = garantirPauta(pauta);
  const c = { ...(cena && typeof cena === "object" ? cena : {}), pergunta: !!(p.pergunta && p.pergunta.length) };
  const saem = new Set();
  const porOutra = new Set();
  for (const [chave, ids] of Object.entries(SECOES_QUE_CEDEM)) {
    if (!c[chave]) continue;
    ids.forEach((id) => { saem.add(id); if (chave !== "pergunta") porOutra.add(id); });
  }
  if (!saem.size) return p;
  const out = {};
  const ficaram = [];
  for (const [id, linhas] of Object.entries(p)) {
    if (!saem.has(id)) { out[id] = linhas; continue; }
    const ficam = porOutra.has(id) ? [] : _ficaNaPergunta(id, linhas, p);
    if (ficam.length) { out[id] = ficam; ficaram.push(id); }
  }
  if (!ficaram.length) return out;
  /* o que era a C2: o fato cedido, a cauda no sítio */
  const c2 = { ...out };
  ficaram.forEach((id) => { delete c2[id]; });
  /* a decoração do sítio dá lugar ao fato */
  const s = secaoPorId(FICA_NA_PERGUNTA.daLugar);
  const com = { ...out };
  if (s && s.cauda && Array.isArray(com[s.id]) && com[s.id].length > s.cauda.desde) com[s.id] = com[s.id].slice(0, s.cauda.desde);
  /* a resposta não sai por ele. A cabeça cresce com o número do turno, que
     aqui não se sabe: a C2 lê-se com a cabeça mais curta e o fato com a
     mais longa — se cabe assim, cabe em qualquer turno */
  const t2 = textoDaPauta(c2), t1 = textoDaPauta(com, { turno: 99999 });
  const perdeu = (c2.pergunta || []).some((l) => t2.includes(l) && !t1.includes(l));
  return perdeu ? c2 : com;
}

/* ---------------- A PRIORIDADE DE UMA LINHA ----------------
   A i-ésima linha da secção `s` corta com: PRIO_DE_FERRO nas primeiras
   `ferro` (MM16); a da FRENTE, uma por linha, nas primeiras (MM19, o
   momento); a prio da CAUDA da linha `cauda.desde` em diante (MM19, o
   lugar repetido), 0,1 a mais por linha; e no resto a da secção, mais
   `passo` (0,1 se a secção não diz outro) por linha — a primeira linha
   de uma secção costuma ser a que a resume. Exportada para a suíte ler a
   régua de volta. */
export function prioDaLinha(s, i) {
  const sec = s && typeof s === "object" ? s : {};
  const n = Number.isFinite(Number(i)) ? Math.max(0, Math.floor(Number(i))) : 0;
  const base = Number.isFinite(Number(sec.prio)) ? Number(sec.prio) : 9;
  if (n < (sec.ferro || 0)) return PRIO_DE_FERRO + n * 0.1;
  if (Array.isArray(sec.frente) && n < sec.frente.length) return sec.frente[n];
  if (sec.cauda && n >= sec.cauda.desde) return sec.cauda.prio + (n - sec.cauda.desde) * 0.1;
  return base + n * (Number.isFinite(sec.passo) ? sec.passo : 0.1);
}

/* O PASSO ABERTO CHEGA SEMPRE (04/12, Pacote R, a 24.ª sessão, U5). T4: «O que ainda preciso fazer para
   resolver o caso do pão?» — a pauta foi a 1357 de 1400 e a linha do passo («O PASSO: …», a 1.ª do MOMENTO,
   2,475) ficou de fora: os nove primeiros vetos cortam até 2,45 e passavam à frente. O passo é a verdade do
   que o herói tem a fazer, e é curto (o teto dele é QUESTS_DO_TURNO.passo.teto); passa à frente dos vetos
   genéricos (NÃO PODE começa em 2) e fica atrás do ferro. Uma linha só (`linhas`): a do passo da quest de
   agora. Na luta o MOMENTO cede (SECOES_QUE_CEDEM) e nada disto se lê. */
export const O_PASSO_ADIANTA = Object.freeze({ secao: "momento", inicio: FICA_NA_PERGUNTA.inicio.momento, prio: 1.95, linhas: 1 });
/* E QUEM ESTÁ À FRENTE NÃO É NENHUM DOS OUTROS (04/12, Pacote R, a bancada frases-da-decisao C3). No confronto com
   outra gente na cena, o veto «dar a fala, o gesto ou o lugar de quem está à frente a X: … e não é nenhum deles»
   (motor/a-resolucao-a-vista.js#O_FATO_DO_CONFRONTO.naoE) entra pelo canal de um turno, no fim do NÃO PODE — e
   foi o primeiro a ceder quando o pacote Q somou a linha EM CENA e O FECHO à pauta do confronto: montado, e
   cortado. É a verdade de quem fala na cena (A-T16 da 23.ª: a prosa deu a conversa ao Wren); não cede aos vetos
   genéricos. A suíte confere que o começo é o mesmo da tabela do confronto. */
export const QUEM_ESTA_A_FRENTE_ADIANTA = Object.freeze({ secao: "naoPode", inicio: "dar a fala, o gesto ou o lugar de quem está à frente a ", prio: 1.96, linhas: 1 });
/* E A ESCOLHA ABERTA NÃO SE NARRA COMO FEITA (04/12, Pacote R, a bancada frases-da-decisao D6/D7). Com a decisão
   da quest aberta, o veto «narrar como feito o que uma das cartas de «…» oferece» (motor/a-quest-ate-o-fim.js#
   A_QUEST_ATE_O_FIM.aberta.naoPode) entra no fim do NÃO PODE; o veto único da cena (quem-esta-aqui.js#O_VETO_DA_CENA)
   ficou à frente dele e, na pauta da pergunta, ele cedia — e é ele que segura a decisão por palavras próprias (a
   24.ª). A suíte confere que o começo é o mesmo da tabela da quest. */
export const A_ESCOLHA_ABERTA_ADIANTA = Object.freeze({ secao: "naoPode", inicio: "narrar como feito o que uma das cartas de «", prio: 1.97, linhas: 1 });
/* E O QUE O HERÓI ACABOU DE RECEBER É FATO DO TURNO (04/12, Pacote X, achado do Pacote W). A linha do espólio
   («O QUE O HERÓI LEVA: …», espolios.js#LINHA_DO_ESPOLIO) é a 1.ª do MOMENTO e cortava com a frente dele (2,475);
   numa cena cheia o recado de quem carrega (QUEM CARREGA, 2,46) passava à frente, e o prêmio da quest caía do
   turno em que o Narrador narra o fecho — e a linha vive um turno só. O que o herói recebeu neste turno não cede a
   uma lista de quem carrega o quê: corta logo depois da planta da masmorra (2,45) e antes do coração (2,46). Uma
   linha de cada (a paga e o achado). A suíte confere que os começos são os da tabela do espólio. */
export const O_ESPOLIO_ADIANTA = Object.freeze({ secao: "momento", inicio: "O QUE O HERÓI LEVA: ", prio: 2.455, linhas: 1 });
export const O_ACHADO_ADIANTA = Object.freeze({ secao: "momento", inicio: "O QUE O HERÓI ACHOU: ", prio: 2.456, linhas: 1 });
export const AS_LINHAS_QUE_ADIANTAM = Object.freeze([O_PASSO_ADIANTA, QUEM_ESTA_A_FRENTE_ADIANTA, A_ESCOLHA_ABERTA_ADIANTA, O_ESPOLIO_ADIANTA, O_ACHADO_ADIANTA]);

/* O QUE A JOGADA NUNCA TIRA (14/12, etapa AT2b). A jogada de quem age por conta própria (secção `jogada`) passa à
   frente da ficha e da decoração, e cede a tudo o que é veto, fato ou a ordem do turno: se, com ela dentro, sair da
   pauta uma linha destas que estava dentro sem ela, a jogada não entra (a-vez-do-ator.js#aPautaComAVez — e o save
   volta ao de antes dela). `secoes`: toda linha delas (os cinco blocos de NÃO PODE, o fato, a resolução, a mão, o
   balanço, o desfecho, o rumo, o fecho, a premissa, quem está). `primeiras`: só as N primeiras linhas da secção (o
   lugar de ONDE; as duas da frente do MOMENTO, `frente`). `adiantam`: e toda linha que adianta
   (AS_LINHAS_QUE_ADIANTAM: o passo, quem está à frente, a escolha aberta, o espólio, o achado). O resto — EM CENA,
   NOMES À MÃO, O CASO, a economia, a cauda do ONDE, O QUE FECHA, o boato, o que volta, QUEM CARREGA, A GENTE, a
   cor — pode ceder à jogada. */
export const A_JOGADA_NAO_TIRA = Object.freeze({
  secoes: Object.freeze(["vetoDoDesfecho", "naoPode", "vetoDoJuiz", "vetoDoCaso", "maoFechada", "fato", "resolucao", "mao", "balanco", "desfecho", "rumo", "fecho", "premissa", "quem"]),
  primeiras: Object.freeze({ onde: 1, momento: 2 }),
  adiantam: true,
});
/* a linha candidata `c` (de oCorteDaPauta) é das que a jogada nunca tira? */
export function aJogadaNaoTira(c) {
  if (!c || typeof c !== "object") return false;
  const T = A_JOGADA_NAO_TIRA;
  if (T.secoes.includes(c.secao)) return true;
  if (T.adiantam && c.adianta) return true;
  const n = T.primeiras[c.secao];
  return Number.isFinite(n) && Number(c.i) < n;
}

/* ---------------- O CORTE ----------------
   (15/12/2026, Pacote AQ, «a pauta que cabe») O que `textoDaPauta` decide, em dados: a cabeça, cada linha
   candidata com a secção, a prio e o custo (o texto + 14), e se entrou. Existe para a medida
   (testes/medir-o-corte-da-pauta.mjs) contar o que o teto corta pelo MESMO corte que vai ao Narrador — a
   régua da medida é a do jogo, e não uma cópia dela. `textoDaPauta` só monta o texto a partir daqui.
   → { cabeca, cand: [{ secao, ordem, i, prio, texto, custo, dentro, resgatada }], gasto, teto, resgate, orcamento }
   `gasto` é o da lei (fase 1, ≤ teto); `resgate` é o da história (fase 2, ≤ orcamento). */
export const CUSTO_POR_LINHA = 14;

/* ---------------- A HISTÓRIA TEM ORÇAMENTO PRÓPRIO ----------------
   (15/12/2026, Pacote AQ, etapa B, «a pauta que cabe») Tudo competia nos 1400 do TETO_DA_PAUTA, e num turno calmo
   a fila de vetos (NÃO PODE, prio 2 e seguintes) enchia a pauta antes de chegar a vez do que conduz a cena. Medido
   em 96 turnos calmos dos estados da bancada (testes/medir-o-corte-da-pauta.mjs): o rumo ficava de fora em 39, o
   fecho em 42 e o coração em 39 dos 42 em que era candidato — a lei calava a direção da história.

   O corte passa a ter duas fases:
     1. A LEI — o corte de sempre, no teto de sempre, pela prio. O que entrava continua a entrar, letra por letra;
        nada aqui muda veto, fato ou linha de lei, e com o orçamento em zero a pauta é a de antes.
     2. O RESGATE — as linhas das secções de história que a fase 1 cortou ganham uma segunda chance, por ordem de
        prio e com o mesmo custo por linha, dentro de um orçamento à parte. Entram no texto no lugar de sempre da
        secção delas. Um veto cortado na fase 1 NÃO é resgatado: o resgate é só da história.
   O orçamento é o menor, entre 300, 400, 520 e 700, que põe rumo, fecho e coração em ≥ 90% dos turnos calmos em
   que são candidatos. Medido (rumo · fecho · coração, turnos em que entrou): 0 → 57/96 · 54/96 · 3/42;
   300 → 72 · 90 · 12; 400 → 96 · 75 · 15; 520 → 96 · 96 · 21; 700 → 96 · 96 · 42. O coração é a linha longa (a
   pessoa que importa e o que ela carrega), e só 700 o põe. O pior pedido cresce no máximo isto, e o teto de 82
   mil é sagrado (o-teto-do-pedido.js, guardado por teste-o-teto-e-os-miudos): o maior foi de 81.324 a 81.836. */
/* (16/12/2026, Pacote AS, etapa 2) A JOGADA DO ATOR ENTRA NA HISTÓRIA, E É A PRIMEIRA. O que uma pessoa em cena fez
   por conta própria neste turno (secção «jogada», a-vez-do-ator.js) é o que acontece agora: se o ator agiu e o
   Narrador não soube, a prosa perde um fato do sistema. Cortada pela lei, ela é resgatada antes do rumo, do fecho e
   do coração («antes»); o orçamento não sobe. E o resgate nunca fura o teto do pedido (o-teto-do-pedido.js#
   O_RESGATE_NO_PEDIDO). */
export const A_HISTORIA_RESGATADA = Object.freeze({
  secoes: Object.freeze(["jogada", "rumo", "fecho", "coracao"]),
  antes: Object.freeze(["jogada"]),
  orcamento: 700,
});

/* (22/12/2026, sala a dois, pacote D) O FATO DE CADA HERÓI. Numa sala, a frase de quem entrou é resolvida com a ficha
   e a bolsa do herói dele, e o fato dela chega à pauta com o rótulo de quem a escreveu (sala.js#rotuloDoJogador). O
   FATO tem uma linha de ferro — e com dois heróis, o fato do segundo cortava antes do lugar e dos vetos, e a prosa
   narrava a troca dele como quisesse. Em sala, a primeira linha de CADA rótulo é de ferro, dentro do mesmo
   TETO_DA_PAUTA: o que cede é a decoração (o que corta por prio), nunca o teto. Sem linha rotulada — o solo, sempre —
   o corte é o de antes, letra por letra (testes/teste-a-vez-do-segundo-heroi.mjs). */
export const O_FATO_DE_CADA_HEROI = Object.freeze({ secao: "fato", marca: /^\[JOGADOR \d+ — [^\]]+\]/ });

export function oCorteDaPauta(p, { teto = TETO_DA_PAUTA, turno = 0, historia = A_HISTORIA_RESGATADA.orcamento } = {}) {
  const pauta = garantirPauta(p);
  /* v9.115: A REGRA SAI DO COMENTÁRIO E VAI PARA O PROMPT.

     Está escrito no cabeçalho deste arquivo desde a v9.104 — "se uma linha
     da Pauta pode ser copiada para a narração como está, ela está errada" —
     e nunca foi dito a quem narra. Regra escrita sem código atrás, que é o
     defeito que esta casa mais repete.

     Duas capturas da partida do jogador, em turnos seguidos: o envelope
     trazia o rótulo de teste "causar boa impressão" e o mercador disse
     "— Você quer causar boa impressão"; o envelope dizia "a data chega" e
     ele disse "— A data chegou". Rótulo de painel na boca de gente. E é
     assim que sai uma fala que não é de ninguém.

     Custa cerca de cem caracteres do orçamento da Pauta, e paga: uma linha
     de seção a menos vale menos que uma fala inteira que não existe.
     MM18: "Ligue os pontos e conte COMO aconteceu" virou "Abra pelo que eu
     fiz ou perguntei e conte COMO" — o mesmo tamanho (95), e a primeira
     ordem do turno passa a ser a do Matt: reagir antes de empurrar.
     MM19: a mesma regra em menos palavras (293 → 228 caracteres). A
     cabeça é o maior custo fixo da pauta, pago em TODO turno; na 5.ª
     sessão, com a batida da espinha a caber, a obra do antagonista ficava
     de fora em 35 de 46 turnos por falta de ~70 caracteres. Medido na
     reconstrução do registo (teste-batida-na-cena): com a cabeça de antes,
     batida 39 e obra 11 de 46; com esta, 41 e 29 (eram 0 e 24). Sai só a
     repetição ("Estas palavras… nenhuma delas… e nenhuma… — ninguém neste
     mundo fala em rótulo"); fica tudo o que manda: abrir pelo que eu fiz,
     o QUE e o COM QUEM não se discutem, e nada daqui entra na narrativa
     nem na boca de alguém. */
  const cabeca = `[PAUTA DO TURNO${turno ? ` ${turno}` : ""} — decidido pelo SISTEMA. Abra pelo que eu fiz ou perguntei e conte COMO; daqui vem o QUE e o COM QUEM, e não se discute. É ETIQUETA DE SISTEMA: nenhuma palavra daqui entra na narrativa nem na boca de ninguém.]`;
  /* candidatas: uma entrada por LINHA, para o corte ser fino */
  const cand = [];
  const adiantou = new Map();
  for (const s of SECOES) {
    const linhas = pauta[s.id] || [];
    /* o fato de cada herói (O_FATO_DE_CADA_HEROI): com uma linha rotulada na secção, a 1.ª linha de cada rótulo (e a 1.ª
       sem rótulo, que é a de quem abriu a mesa) é de ferro; sem nenhuma, nada muda */
    const H = O_FATO_DE_CADA_HEROI;
    const comRotulo = s.id === H.secao && linhas.some((x) => typeof x === "string" && H.marca.test(x));
    const rotulos = new Set();
    let ferros = s.ferro || 0;
    linhas.forEach((t, i) => {
      if (comRotulo && typeof t === "string") {
        const m = t.match(H.marca);
        const k = m ? m[0] : "";
        if (!rotulos.has(k)) {
          rotulos.add(k);
          if (i >= (s.ferro || 0)) { cand.push({ secao: s.id, ordem: SECOES.indexOf(s), i, prio: PRIO_DE_FERRO + ferros * 0.1, texto: t, adianta: false }); ferros += 1; return; }
        }
      }
      /* 04/12 (Pacote R): a linha do passo aberto passa à frente dos vetos genéricos (O_PASSO_ADIANTA) */
      const adianta = AS_LINHAS_QUE_ADIANTAM.find((a) => s.id === a.secao && (adiantou.get(a) || 0) < a.linhas && typeof t === "string" && t.startsWith(a.inicio)) || null;
      if (adianta) adiantou.set(adianta, (adiantou.get(adianta) || 0) + 1);
      cand.push({ secao: s.id, ordem: SECOES.indexOf(s), i, prio: adianta ? adianta.prio : prioDaLinha(s, i), texto: t, adianta: !!adianta });
    });
  }
  cand.sort((a, b) => a.prio - b.prio);
  /* fase 1: a lei, no teto */
  let gasto = cabeca.length;
  for (const c of cand) {
    c.custo = c.texto.length + CUSTO_POR_LINHA;
    c.dentro = gasto + c.custo <= teto;
    c.resgatada = false;
    if (c.dentro) gasto += c.custo;
  }
  /* fase 2: o resgate da história, no orçamento à parte (A_HISTORIA_RESGATADA) */
  const orcamento = Math.max(0, Number(historia) || 0);
  let resgate = 0;
  if (orcamento > 0) {
    /* AS, etapa 2: as secções de A_HISTORIA_RESGATADA.antes são resgatadas primeiro (a jogada do ator: o que acontece
       neste turno); o resto, pela prio, como sempre (a ordenação é estável, e o cand já vem pela prio) */
    const vez = (c) => (A_HISTORIA_RESGATADA.antes.includes(c.secao) ? 0 : 1);
    for (const c of [...cand].sort((a, b) => vez(a) - vez(b))) {
      if (c.dentro || !A_HISTORIA_RESGATADA.secoes.includes(c.secao)) continue;
      if (resgate + c.custo > orcamento) continue;
      c.dentro = true;
      c.resgatada = true;
      resgate += c.custo;
    }
  }
  /* `dentro` (o conjunto das que entram, lei e resgate) e `pauta`: a forma com que a vez do ator compara duas montagens
     (a-vez-do-ator.js#aPautaComAVez, AT2b) */
  return { pauta, cabeca, cand, dentro: new Set(cand.filter((c) => c.dentro)), gasto, teto, resgate, orcamento };
}

/* ---------------- O TEXTO ----------------
   Monta na ordem de LEITURA e corta na ordem de PRIORIDADE. Uma seção
   com mais de uma linha perde as últimas antes de perder a primeira: a
   primeira linha de uma seção costuma ser a que a resume. */
export function textoDaPauta(p, opcoes = {}) {
  if (pautaVazia(p)) return "";
  const { cabeca, cand } = oCorteDaPauta(p, opcoes || {});
  /* MM16: seções VIZINHAS de rótulo igual (ONDE + economia; o veto do
     desfecho + NÃO PODE) saem num bloco só — o Narrador lê o que lia. */
  const blocos = [];
  for (const s of SECOES) {
    const linhas = cand.filter((c) => c.secao === s.id && c.dentro).sort((a, b) => a.i - b.i).map((c) => c.texto);
    if (!linhas.length) continue;
    const ultimo = blocos[blocos.length - 1];
    if (ultimo && ultimo.rotulo === s.rotulo) ultimo.linhas.push(...linhas);
    else blocos.push({ rotulo: s.rotulo, linhas });
  }
  const partes = blocos.map((b) => `${b.rotulo.padEnd(9)} ${b.linhas.join("\n" + " ".repeat(10))}`);
  if (!partes.length) return "";
  return `${cabeca}\n${partes.join("\n")}`;
}

/* A PARTE DA LEI (15/12/2026, Pacote AQ, etapa B): o texto do corte sem o resgate da história
   (A_HISTORIA_RESGATADA). É o que o TETO_DA_PAUTA guarda — a lei continua em 1400 —, e é por ele que as
   suítes medem o teto; o que vai ao Narrador é textoDaPauta, com a história resgatada. */
export function textoDaLei(p, opcoes = {}) {
  return textoDaPauta(p, { ...(opcoes || {}), historia: 0 });
}

/* Quanto a Pauta ocuparia inteira, sem corte. Existe para a sonda poder
   AFIRMAR que o orçamento morde em vez de eu acreditar que morde. */
export function tamanhoCruDaPauta(p) {
  const pauta = garantirPauta(p);
  return Object.values(pauta).flat().reduce((a, t) => a + t.length + 14, 0);
}

export const PAUTA_PROMPT = `A PAUTA DO TURNO (v9.105):
· Quando chegar um bloco [PAUTA DO TURNO], ele é o resumo do que o SISTEMA já decidiu para esta cena — lugar, gente, batida da história, forma, vetos. Cumpra tudo, na ordem que fizer sentido narrativamente.
· A Pauta diz O QUE acontece e COM QUEM. O COMO é seu, inteiro: a fala, o gesto, o cheiro, o ritmo, o que cada um esconde. Nenhuma linha dela deve aparecer copiada na narração.
· A linha NÃO PODE é veto: o que está ali não acontece nesta cena, por mais que a cena peça.`;
