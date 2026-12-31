# A sala a dois — o modelo (SA2p · 18/12/2026)

A planta que confronta as nove decisões de quem rege com o código em `45d36944`. Nenhum código
mudou. O relato da partida é `a-sala-a-dois.md` (SA1); a bancada é `testes/bancada-da-sala/`
(13 de 18 hoje; os 5 vermelhos: `luta`, `compra`, `vinte`, `convidado-sai-volta`, `anfitriao-sai`).

---

## 1. O que o código já tem, decisão por decisão

**O herói único, medido** (`grep` por faixa de `src/App.jsx`; o número é de linhas que casam):

| onde | `fichaViva()` | `personagem` | `personagemRef.current` | `setPersonagem` |
|---|---|---|---|---|
| `agirInterno` (15677–16680, 1.004 linhas, 7 `enviar(`, 49 `return`) | 24 | 20 | 0 | 2 |
| `enviar` (11886–12950) | 19 | 22 | 7 | 3 |
| a luta (`logDadoCombate`…`fecharMeuTurno`, 16681–18400) | 2 | 15 | 16 | 7 |
| `retratoDoOuvido` (20517) | 1 (`f0`, a ficha de quem age) | — | — | — |

Nenhum destes pergunta *quem age*: são **~86 leituras** do herói no turno da frase e na luta. Nos
módulos puros o herói é o lado `"heroi"` da posse: 29 vezes em `a-troca-por-transacao.js`, 9 em
`quem-tem-o-que.js`, 10 em `a-vez-do-ator.js`, 3 em `combate.js`. `enviar(` aparece **101 vezes** no
`App.jsx` (7 dentro de `agirInterno`); `agir(` 4 e `partirOTurno(` 13. Só `agir` conhece a sala.

**As costuras que já aceitam outro herói** (o argumento existe, a escrita é que é do herói):
`resolverAtaqueJogador(acao, pers)` (App 13675), `aplicarGolpeDoJogador(acao, pers)` (13857),
`habilidadeDeclarada(acao, pers)`, `modDoTeste(pers, attr, pericia)` (18396), e o retrato da porta
única — `aPortaUnica(frase, retrato, ctx)` (`motor/uma-porta-so.js`) lê quem age de `retrato.ficha`.

| decisão | o que existe | o que falta |
|---|---|---|
| 1 · ação com dono | `a-vez-do-ator.js#oJulgamentoDaJogada`: presença, `posseDe`, `aplicarAsTransacoes` provada antes, com o ator no lugar de quem age; `aPautaComAVez` põe a jogada em ACABOU DE | as duas frases viram um texto (`sala.js#textoDoTurno`) e entram inteiras em `agirInterno` (`dispararTurnoDaSala`, 14950) |
| 2 · uma de cada vez | `turno.acoes` é objeto, e a ordem de inserção **já é a ordem de chegada** (`porAcao` espalha e acrescenta; `garantirTurno` e o JSON a preservam) | `textoDoTurno` ignora-a e usa a ordem das cadeiras; o cabeçalho de `sala.js` (decisão 2: «a ordem é fixa») diz o contrário |
| 3 · cartão ao dono | o cartão é `propostaDaFrase` (estado React, fora do save); no convidado `proporAFrase` já sai cedo com `salaRef` (30338, 30359) | nenhum recado leva cartão; o cartão nasce dentro de `agirInterno` do anfitrião (16173, porta do lugar) e segura o turno dos dois |
| 4 · cada um a sua bolsa | `posseDe(id)` dá a pessoa do grupo pelos itens da ficha dele (`doGrupo`, `grupo[g].inventario`) e pelas moedas do `posses.delta` | `posseDe` **ignora `grupo[g].moedas`** (base 0 + delta): as moedas que o Bento trouxe na ficha não existem para a troca; e há uma regra «a bolsa do grupo é uma só» (`uma-porta-so.js`, `subornoAoGrupo`; `a-vez-do-ator.js`, recusa `doGrupo`) |
| 5 · cada humano na luta | o ataque por botão vai por `agir` (`declararGolpe` → `agir(fraseDoGolpe)`, 14153): é sala-ciente; `turnoDosCompanheiros` já devolve ações na forma de `decidirAcaoCompanheiro` (cura, poção, buff, guarda, ataque) | `combate.js#turnoDosCompanheiros` decide por **todo** vivo; `deJogador` tem **1 leitor** (App 14839, «o save é desta mesa?»), nenhum na luta |
| 6 · um estado, duas lentes | o convidado já não grava nem publica (`salvar` 9894, `publicarEstado` 14676); o mundo chega por `aplicarMundoDaSala` → `continuar` (14798) | o save chega com `personagem` = herói do anfitrião, e o convidado é `grupo[]`: a tela inteira lê `personagem` |
| 7 · ninguém preso | `garantirLugar.visto` existe; `RECADOS.saiu` existe e põe «🚪 O outro jogador saiu da sala.» | `visto` não é atualizado por ninguém; fechar a aba não manda nada (`largarASala` só corre no menu); `turnoCompleto` exige todos |
| 8 · só quem cria assina | `o-direito-de-jogar.js#vereditoDaSala` e `PLANOS_DE_JOGO[].criaSala`; a sala tem conta própria (`_portao.js`, `uso-sala`) | `vereditoDaSala` só é lido pela suíte; nem `criarSalaDeDois` (14875) nem `api/sala.js` o perguntam |
| 9 · save | — | ver §2: o desenho não precisa de campo novo no save |

**Um achado que muda o tamanho de tudo:** o convidado tem na mão o jogo inteiro do anfitrião, e só o
campo de texto passa pela sala. Os 101 `enviar(` não têm guarda de convidado: qualquer botão que vá
direto ao turno (sem `agir`) roda um turno **solo** no aparelho dele — pago pelo endereço dele, com
um estado que o próximo `estado` do anfitrião apaga. É a mesma classe de E2, por outra porta.

## 2. O menor desenho

**Quem age mora no turno da sala, e não no motor.** O motor continua a ter um herói. A sala
decide, para cada ação, de quem é, e só há duas formas de resolver:

- **A ação do anfitrião** vai a `agirInterno` **sozinha** (a frase dele, não o texto junto) — o
  caminho solo, letra por letra.
- **A ação do convidado** é resolvida **antes**, por uma peça pura nova
  (`src/a-vez-do-segundo-heroi.js`), que chama as portas puras com a ficha dele: `aPortaUnica` com
  o retrato do ouvido montado sobre `grupo[deJogador]` (e o herói do anfitrião como pessoa do grupo
  no retrato), a porta do lugar, e — na luta — o leitor do golpe. As transações que a porta devolve
  com `"heroi"` passam por `comQuemAge(transacoes, idDoBento, nomeDoAnfitriao)`: `heroi`→`npc|Bento`,
  `npc|<anfitrião>`→`heroi`. É a mesma posse e a mesma `aplicarAsTransacoes`; nada de segunda regra.
- O resultado vira **fato** (o canal de um turno, como `aPautaComAVez`), **cartão** (vai ao dono)
  ou **recusa** (linha + `naoPode`). Nunca silêncio.
- **O Narrador narra uma vez.** `agirInterno` → `enviar` leva a frase do anfitrião; a do convidado
  entra no conteúdo do mesmo envio, rotulada como hoje (`[JOGADOR n — Nome]`), **na ordem de
  chegada** (a ordem das chaves de `turno.acoes`). Uma ref de um uso (`salaEnvioRef`), lida e
  limpa em `enviar`. A pauta não cresce: em sala, a secção `fato` (`pauta.js#SECOES`, ferro 1)
  passa a ferro 1 **por herói**, dentro do mesmo `TETO_DA_PAUTA` (1.400); cede a decoração.

**A lente:** `aFrenteDaMesa(save, meuId)`, pura, em `aplicarMundoDaSala`, só no convidado: troca
`personagem` com o membro `deJogador && dono === meuId` do grupo (o anfitrião desce ao grupo com
`deJogador`, `dono`), e materializa as moedas dele pela posse. É uma involução (`f(f(x)) = x`,
provada), o anfitrião não a vê, e o estado continua um só: o convidado não grava, não publica.
Troca-se **só a ficha e a posse**; quests, dívidas e laços de NPC ficam do grupo (ver §5).

**O cartão ao dono:** dois recados novos em `sala.js#RECADOS` — `proposta` (anfitrião → todos, com
`para`, o cartão já composto por `aPropostaDaFrase`, uns 2 KB) e `escolha` (dono → anfitrião:
`{chave, sim | reescrever}`). Quem não é o dono lê na faixa da vez «Bento está decidindo».
**O cartão segura o turno dos dois**, como no solo segura o de um: o turno parte quando as duas
ações têm fim (fato, recusa ou clique). O clique do convidado não age local: manda `escolha`, e é o
anfitrião quem aplica. A rota (`api/sala.js`) não muda: o recado é opaco para ela.

**A vez na luta:** `turnoDosCompanheiros({ …, planos })`. Para um membro com `deJogador`, o plano
vem de `planos[nome]` (a frase dele lida pela peça nova, na forma de `decidirAcaoCompanheiro`); sem
plano, **guarda** — nunca `decidirAcaoCompanheiro`. Sem `deJogador` no grupo, a saída é a de hoje,
byte a byte. A rodada espera as duas frases como espera hoje (`turnoCompleto`); quem demora cai na
regra de «seguir sem» (§2, presença).

**A presença:** `sala.js#aPresenca(sala, agora)` e a tabela `A_PRESENCA` (pulso, prazo de
ausência). Cada aparelho manda `RECADOS.pulso` quando fica `A_PRESENCA.pulsoMs` sem mandar nada; o
anfitrião atualiza `visto` a cada recado do convidado; o convidado mede o anfitrião pelo último
recado dele. Fechar a aba manda `saiu` por `sendBeacon` no `pagehide` (recarregar também manda: o
`ola` da volta desfaz, e Q5/Q6 já devolvem a cadeira). «Seguir sem Fulano» é `dispensar(sala, id)`:
`turnoCompleto` conta a cadeira dispensada como parada **naquele turno** — só o anfitrião o faz
(ele é o motor); o convidado sozinho só espera ou sai.

**O direito:** a decisão 8 em metade já vale por construção — só o anfitrião chama o Narrador —, e
passa a valer inteira quando o convidado não puder chamar `enviar` (a guarda do pacote B). Criar
pergunta `vereditoDaSala` em dois lugares: `criarSalaDeDois` (a tela) e o primeiro `publicar` de um
código em `api/sala.js` (o árbitro), atrás da mesma chave desligada de `_portao.js`.

**Save:** nada novo. A lente, a ação com dono e o cartão vivem no protocolo da sala e na memória; a
bolsa do Bento usa campos que já existem (`grupo[g].moedas`, `posses.delta`).

### Onde o desenho discorda das decisões

1. **«O segundo herói é um ator» — em parte.** Reaproveita-se o julgamento (presença, posse,
   transação provada) e o canal da pauta de `a-vez-do-ator.js`, **não o ator**: `o-ator.js` é um
   catálogo de jogadas (`AS_JOGADAS_DO_ATOR`) escolhidas por sorte, com saber, querer, disposição e
   ritmo (`A_VEZ`, «um ator por turno»). Um humano escreve qualquer coisa, tem sempre a vez e não tem
   segredo. Pô-lo em `atores` faria a AT3 esconder dele o que ele viu. A frase dele passa pelas
   portas **da frase**, não pelas do ator.
2. **«Uma de cada vez pela ordem de chegada» — a ordem de leitura sim, a de resolução não.** A do
   convidado resolve-se sempre primeiro, porque `agirInterno` termina em `enviar` (7 saídas, 49
   `return`) e partir isso é o maior risco ao solo. A ordem só pesa quando os dois gastam a mesma
   coisa (a última corda); aí ganha o convidado. Raro, e a suíte o fixa. O cabeçalho de `sala.js`
   («a ordem é fixa: jogador 1, depois 2») tem de ser reescrito.
3. **«O cartão vai para o dono» — e o lugar é de dois.** Há uma posição e um relógio para a mesa.
   Ir, viajar, dormir e abrir luta levam os dois: o clique é do dono, mas o cartão diz que leva a
   mesa, e uma frase do outro no mesmo turno que fica («fico aqui») vira recusa da ida. Separar o
   grupo é outra fase. **Para quem rege confirmar.**
4. **«Cada herói tem a sua bolsa» contradiz uma regra viva:** «a bolsa do grupo é uma só»
   (`subornoAoGrupo`, recusa `doGrupo`). Proposta: a exceção é `deJogador` — o herói de outro
   humano é outra pessoa para a posse; o companheiro do sistema continua no saco comum.
5. **«Ninguém fica preso» — o convidado não pode seguir sem o anfitrião.** O anfitrião é o motor;
   sem ele não há turno. O convidado lê que a mesa parou e escolhe esperar ou voltar ao menu.

## 3. Os pacotes, na ordem

| # | o que muda para quem joga | arquivos | `App.jsx` | a prova | bancada |
|---|---|---|---|---|---|
| **A · a presença** (1 dia) | cada um vê se o outro está; quem fecha a aba é anunciado em segundos; o anfitrião segue sem o outro | `sala.js` (`A_PRESENCA`, `aPresenca`, `dispensar`, `turnoCompleto`), `transporte.js` (o beacon) | sim: `aoReceberRecado`, `vezDaSala` (8609), `pagehide` | `teste-sala-a-dois.mjs` +20 casos (pulso, prazo, dispensa por um turno só, recarregar ≠ sair) | `convidado-sai-volta`, `anfitriao-sai` → **15/18**; momento novo `seguir-sem` |
| **B · a lente e a porta única do convidado** (1 dia) | o convidado vê a sua ficha, bolsa e vida; nenhum botão dele roda um turno solo | `src/a-frente-da-mesa.js` (novo, puro), `sala.js` | sim: `aplicarMundoDaSala`, uma guarda no topo de `enviar` (no convidado, o conteúdo vira `RECADOS.acao` ou linha de recusa) | suíte nova: involução, identidade sem `deJogador`, moedas pela posse; contagem dos `enviar(` diretos | `fichas` passa a exigir «Bento» como SUA; o juiz `estadoDosDois` compara o mundo (des-lentado), não a ficha — o motivo em comentário |
| **C · a bolsa de cada um** (½ dia) | o Bento gasta as moedas dele; dar à Lia é troca | `quem-tem-o-que.js#posseDe` (base `grupo[g].moedas` só com `deJogador`), `uma-porta-so.js`, `a-vez-do-ator.js` (exceção `deJogador`) | não | +20 casos inéditos, com os pares (companheiro do sistema continua no saco comum) | nenhum sozinho; o juiz de `compra` passa a ler a posse, e não `grupo[].moedas` |
| **D · a ação com dono** (1½ dia) | a frase do convidado é dele: o fato, a recusa ou o cartão saem para o Bento; o Narrador lê as duas na ordem em que chegaram | `src/a-vez-do-segundo-heroi.js` (novo), `sala.js` (`textoDoTurno` pela chegada), `pauta.js` (ferro por herói, só em sala) | sim: `dispararTurnoDaSala`, `enviar` (`salaEnvioRef`), `retratoDoOuvido(ficha)` | suíte nova; bancada da troca (solo) no mesmo número de antes | `luta`, `vinte` → **17/18** |
| **E · o cartão ao dono** (1 dia) | o cartão aparece só para quem escreveu; o outro lê que ele decide; o clique vale | `sala.js` (`proposta`, `escolha`) | sim: o botão da proposta no convidado (30430, 30493) manda `escolha` | +casos de recado: cartão de outro dono ignorado, `escolha` velha ignorada | `compra` → **18/18** |
| **F · a vez na luta** (1 dia) | o Bento ataca, cura ou guarda pelo que o humano dele escreveu; sem frase, guarda | `combate.js#turnoDosCompanheiros` (`planos`), a peça de D (o plano da frase) | sim: o uso em 17794 | `teste-combate`: saída idêntica sem `deJogador`; +20 casos | momento novo `luta-a-dois` (19) |
| **G · só quem cria assina** (½ dia) | criar a sala pede a assinatura; o convidado entra sempre | `api/sala.js` (primeiro `publicar`), `criarSalaDeDois` | sim (uma linha) | `teste-o-direito-de-jogar` + a rota com a chave ligada e desligada | momento novo `criar-sem-assinatura` (com a chave) |

A ordem: **A** não depende de nada e tira os dois «sem saída». **B** antes de **D**, porque sem a
guarda de `enviar` o convidado continua a ter outra porta. **C** antes de **D**, porque a compra do
Bento precisa da bolsa dele. **E** depois de **D** (o cartão nasce lá). **F** e **G** são livres.

### 3.1 O estado em 30/12 (v9.707)

**Feitos e juntados:** A, B, C, D (no ar desde a v9.706), **E** e **F** (v9.707). Falta o **G** (espera a
assinatura existir), a fiação do resto das telas da §4, e a sessão jogada a dois. A porta continua fora do menu.

**O que os pacotes E e F deixaram aberto** (achados dos agentes, nenhum medido por quem rege):

| # | o achado | de onde |
|---|---|---|
| SA-1 | Quando o jogo devolve uma pergunta a quem abriu a mesa («quanto?»), o turno para depois de já ter partido, e os dois escrevem outra vez | E |
| SA-2 | Enquanto o dono decide o cartão, o cabeçalho dele ainda diz «O turno sai quando os dois escreverem»; corrigir pede texto novo de tela | E |
| SA-3 | Se quem entrou confirma uma ida, a troca que quem abriu pediu no mesmo turno não se aplica (o jogo avisa na tela) | E |
| SA-4 | O cartão mostra «Comprar Tochas», com maiúscula no meio da frase | E |
| SA-5 | Recarregar ou sumir **com o cartão aberto**: o código existe, nenhum momento da bancada passa por ele | E |
| SA-6 | Na luta, quem entrou vê o herói dele à frente, mas na casa do tabuleiro de quem abriu: a lente troca a ficha e não a posição | F |
| SA-7 | O registro da rodada de quem entrou não mostra o próprio golpe (chega no mundo recebido, não está à vista) | F |
| SA-8 | A tira da rodada repete o nome inteiro («Bento Quatro-Ventos escolhe no aparelho de Bento Quatro-Ventos») | F |
| SA-9 | Com um só inimigo de pé, um nome desconhecido («o dragão») cai nele; o alcance barra o golpe de arma e não a habilidade | F |
| SA-10 | Empurrar, fugir e mover, no aparelho de quem abriu, ainda não passam pela sala; o herói de quem entrou anda pelo sistema, não pela frase | F |
| SA-11 | A ida dentro da mesma cidade não passa pela porta do lugar, então o «fico» do outro não a segura | D |
| SA-12 | O dado de quem entrou (furto contra alguém da cena) e pegar coisas do chão saem como linha honesta, não como rolagem (a pergunta da §6) | D |
| SA-13 | A fileira de iniciativa por aparelho e o selo «em guarda» (§4) esperam o Figma | F |

### 3.2 O estado em 31/12 (v9.708) e a 37.ª sessão

**Feitos e juntados depois da §3.1:** **H** (a sala à vista: fecha SA-2, SA-5, SA-6, SA-7 e SA-8; o SA-4 só no
resumo que o outro lê), **K** (a marca fora da tela, a economia da luta de quem entrou, um leitor só para o
gênero, a carta da dupla só para ler) e **J** (o arnês da sessão a dois, `testes/bancada-da-sala/sessao.mjs`).
Continuam abertos da §3.1: SA-1, SA-3, SA-9 a SA-13.

**A primeira sessão a dois com IA real foi jogada** (`mestre-vivo-sessao-37.md`): a sala funciona de ponta a
ponta. O que ela mostrou, e quem conserta:

| # | o achado | pacote |
|---|---|---|
| SA-14 | A ida que quem abriu escreve não abre cartão nem linha; o Narrador narra a chegada, e o sistema continua no lugar antigo | L |
| SA-15 | O herói de quem entrou vai à pauta como companheiro («comigo»); o Narrador fala por ele, na abertura inclusive | L |
| SA-16 | A prosa diz «você» só para quem abriu, nos dois aparelhos. Decisão: em sala, os dois pelo nome, em terceira pessoa | L |
| SA-17 | A provisão comprada por quem entrou não entra (a moeda sai), e a posse dele não enxerga as provisões | L |
| SA-18 | O recibo do espólio aparece no aparelho de quem não ganhou. Decisão: moedas divididas por igual entre os heróis de jogador | M |
| SA-19 | As linhas do sistema em segunda pessoa («lhe deve», «Você parte para cima») chegam iguais aos dois | M |
| SA-20 | O cartão do dado de quem abriu aparece, com botões, no aparelho de quem entrou | M |
| SA-21 | A fileira de iniciativa de quem entrou não mostra a ordem real | M |
| SA-22 | O botão do mundo aparece impedido para quem abriu e livre para quem entrou | M |

A porta só volta ao menu depois de uma segunda sessão a dois sobre L e M.

## 4. O que precisa de tela (para o Figma)

- **O saguão:** código grande e o botão de copiar; as duas cadeiras (vazia · entrou · ficha pronta);
  «Começar» só com as duas prontas; o aviso de «ninguém respondeu» (já em texto,
  `A_PORTA_DA_SALA`); a sala cheia; criar sem assinatura (o convite a assinar; o convidado nunca vê).
- **A presença e a vez** (na faixa da vez, `vezDaSala`): por cadeira — ligado · sem resposta há N s
  · saiu; escreveu (com o texto) · escrevendo · está decidindo um cartão. Quatro estados × duas
  cadeiras, nas duas telas.
- **«Seguir sem Fulano»:** só no anfitrião, só com o outro sem resposta ou depois de um prazo com a
  ação dele por escrever; diz o preço («Bento fica parado neste turno»); some quando ele volta.
- **O anfitrião caiu:** no convidado, por cima da cena — a mesa parou; esperar (com o tempo que
  passa) ou voltar ao menu (a campanha é dele e volta com ele; a sua campanha está intacta).
- **O cartão do outro em decisão:** no não-dono, uma linha sem botão («Bento está decidindo: comprar
  uma corda»). No dono, o cartão de sempre.
- **A luta a dois:** a fileira de iniciativa marca qual herói é de qual aparelho; na vez do Bento, a
  tela do convidado abre os verbos e a da Lia diz «a vez do Bento»; o selo de «em guarda» quando ele
  não escreveu.
- **A ficha à frente:** na tela do convidado o Bento à frente e a Lia no grupo com uma marca de
  «jogadora» (distinta de companheiro do sistema).
- **Voltar à sala pelo menu:** «Voltar à sala ABC234» quando o aparelho lembra uma cadeira
  (`cadeiraNaSala`) e a sala ainda vive (`VIDA_DA_SALA`, 24 h).

## 5. Os riscos para o solo

- **Toda mudança na regra pura entra atrás de `deJogador`.** `turnoDosCompanheiros`, `posseDe`, a
  exceção da bolsa e a lente devolvem **exatamente** o de hoje sem essa marca — e cada suíte nova
  prova-o com o mesmo objeto antes e depois (`deepEqual`), não com uma amostra.
- **`enviar` e `agirInterno` são o solo.** O pacote D só acrescenta uma ref de um uso lida em
  `enviar` e um parâmetro opcional em `retratoDoOuvido`; a bancada da troca (solo, replay sem IA)
  roda antes e depois e tem de dar o mesmo número. A guarda do B só existe com sala e sem ser
  anfitrião.
- **A pauta:** o ferro por herói só vale com `emSala`; a suíte da pauta mede o pior caso solo e ele
  não muda (hoje 80,1 mil de ~82 mil no pedido).
- **A lente engana se trocar demais.** O que no save é do «herói» além da ficha e da posse (laços de
  NPC com o herói, quests, dívidas, o quadro) continua a ser lido pelo convidado como dele. B troca
  só ficha e posse e deixa o resto do grupo; se a sessão a dois mostrar engano, é uma classe nova.
- **O juiz da bancada da sala muda de régua** em B e C (`estadoDosDois`, `compra`): é asserção
  movida — o motivo vai escrito ao lado.

## 6. O que não deu para determinar só lendo

- **Por que o cartão apareceu também na tela do convidado** em SA1. No convidado, `proporAFrase`
  sai cedo com `salaRef` e o turno não corre; o cartão do anfitrião é estado React, fora do save. O
  que a bancada chamou de cartão pode ser outro `[data-momento]` vindo no save (o encontro, a
  bandeja). Uma corrida com o `data-momento` anotado responde.
- **Se a luta da bancada abre de facto** com a frase do anfitrião sozinha («ataco o bandido»): o
  cartão de SA1 foi «Ir até O Ossário do Corvo», que não sai de nenhuma das duas frases lidas sozinhas.
- **Quais dos 101 `enviar(` o convidado alcança** por botão visível (viajar, dormir, o dado, o
  encontro, os itens). A guarda no topo de `enviar` cobre todos; a lista exata só jogando.
- **Se o aparelho do convidado chama alguma rota que gasta IA** (a IA leitora, a voz, o léxico) —
  o que mexeria na decisão 8.
- **Se o `sendBeacon` passa pelo portão** (`_portao.js`, `sec-fetch-site`) e chega a `api/sala.js`
  com o corpo lido como JSON. Se não, `fetch` com `keepalive`.
- **O dado do convidado:** quando a frase dele pede rolagem, a bandeja é dele e o modificador sai de
  `modDoTeste(fichaDoBento, …)` — mas se a bandeja viaja no save, os dois veem os dados um do outro.
  Fica para depois de D, com a sessão a dois a dizer se pesa.

## 7. As decisões de quem rege sobre as discordâncias (18/12)

1. **O segundo herói não entra em `atores`.** Aceito: reutiliza-se o julgamento e o canal da pauta, e
   não o ator (o sigilo do ator esconderia do humano o que ele viu).
2. **A ação do convidado resolve primeiro; o Narrador lê na ordem de chegada.** Aceito. Quando os dois
   gastam a mesma última coisa, vale a do convidado, e a recusa do outro sai dita na tela dele. O
   cabeçalho de `sala.js` («a ordem é fixa») se reescreve no pacote D.
3. **O grupo é um só: um lugar e um relógio.** Aceito, como numa mesa de verdade: ir, dormir e abrir
   luta levam os dois. O cartão é de quem escreveu; a recusa do outro, escrita no mesmo turno, cancela
   a partida, e a tela diz por quê. Grupo dividido não é deste lançamento.
4. **Cada herói humano tem a sua bolsa.** Mantida, pela exceção `deJogador`: as moedas que o convidado
   traz existem, quem compra paga, e dar ao outro é transação de posse. O companheiro do sistema
   continua no saco comum, como hoje.
5. **O convidado não segue sem o anfitrião.** Aceito: o anfitrião é o motor. O convidado espera ou
   volta ao menu, com a campanha solo dele intacta, e lê isso com todas as letras.
6. **A ordem dos pacotes fica A, B, C, D, E, F, G**, e o achado principal manda na urgência: há 101
   chamadas de `enviar(` sem guarda de convidado, e um botão que pule `agir` roda um turno solo no
   aparelho do convidado, pago pelo endereço dele. O pacote B fecha isso antes de qualquer sessão a
   dois.
7. **As seis perguntas da §6 abrem os pacotes:** cada uma é respondida, com a bancada da sala, pelo
   pacote que toca no assunto, antes de ele escrever código.

## 8. O lote F8 do Figma e o que ele deixou para decidir (18/12)

A forma está em `mente/formas.md`, seção «SA · a sala a dois» (do fim do lote CT ao fim do arquivo), com
os quadros na página `10 · A Mesa do Mestre` (linhas `F8`) e oito PNG em `mente/figma/f8-*.png`. Seis
peças novas, nenhuma cor nova; pede as tabelas `PALAVRAS_DA_SALA`, `SOLETRAR_O_CODIGO`,
`A_PRESENCA_NA_TELA` e `MEDIDAS_DA_SALA`, e sugere `painel-sala.jsx` (a `TelaSala` sai do `App.jsx`).

Decisões de quem rege sobre o que ficou aberto:

1. **«Começar a aventura» é um toque de quem abriu a mesa**, com as duas fichas prontas. A partida
   automática de hoje sai: começar é um ato, e quem entra lê que o outro é quem abre.
2. **O código acompanha o texto de «sair».** No saguão, quem abriu fecha a sala; durante o jogo, sair
   pelo menu guarda o lugar (o aparelho continua lembrando a cadeira). `voltarAoSaveDoAparelho` deixa de
   esquecer a cadeira de quem entrou.
3. **«Seguir sem» vale até o outro voltar** quando ele saiu de vez; enquanto ele só não responde, vale
   por um turno. O preço é dito nos dois casos antes do clique.
4. **As provisões são da mesa; as moedas e os itens são de cada um.** Rações, água e tochas viajam com
   o grupo, que é um só.
5. **K, W e Y saem do alfabeto do código**: não têm palavra boa para soletrar. É tabela.
6. **O aparelho lembra também a hora em que a sala fecha e o nome da dupla** (campo novo no que ele
   guarda sobre a sala; nada no save).
7. **A fala de sistema «O outro jogador saiu da sala.» sai**; entra a nota «{nome} saiu da mesa.».
8. **«O dado do outro cai na sua bandeja»** entra na fila, depois do pacote F: um recado a mais com o
   lance, nenhuma regra nova, e é o que faz a mesa parecer uma mesa.
9. **«O convite que já senta»** (um endereço que abre direto no saguão) fica para a pessoa: o código
   passaria a viajar num endereço. Se ela aprovar, vai no fragmento (`#`), que não chega ao servidor.

A `TelaSala` e a porta no menu (o saguão, a folha «Jogar a dois», sair) são um pacote próprio de tela,
**T**, que pode correr fora do `App.jsx` (em `painel-sala.jsx`) ao lado dos pacotes do motor.
