# O diário da mente

Um registro por ciclo, o mais recente no topo. É aqui que a pessoa vê o que
cada agente fez, e é aqui que a mente lê o próprio passado antes de agir.

Formato:

```
## 13/10 · v9.454 · o companheiro recrutado ganha retrato no mesmo turno

O coordenador, com o bastão por dez minutos. `fichaDeCompanheiro` passa a devolver a ficha por `garantirFichaCompanheiro`, com o gênero do registo, dentro de `calou`; antes, o recrutado só ganhava raça (e pintura) no load seguinte. A fiação 2 do backend (dar `genero` aos companheiros iniciais dos saves antigos no load) NÃO foi feita: mudaria a cara de quem já está a jogar. Régua em `teste-retratos.mjs`.

## 12/10 · v9.444 · a faixa recolhe na janela baixa

O coordenador, com o bastão das 21:55 às 22:05. A prova viva do mapa (v9.443) mediu 2 linhas de prosa à vista a 800×451 com a faixa e as fichas (6 sem a faixa). Decisão média, pelo número: na altura em que as fichas já tomam a página (`FICHAS.baixaAltura`), a faixa recolhe como na luta; o mapa continua pela tecla M, pela aba e pelo toque nas fichas de lugar. Uma linha no App, a régua em `teste-painel-mapa-vivo.mjs`.

## dd/mm hh:mm · vX.YYY · <título do item> · commit <hash>
- **estado inicial:** suítes verdes/vermelhas, o que a pauta tinha
- **conselheiro:** o que propôs (ou "não chamado")
- **backend / frontend / testes:** o que cada um entregou, em uma linha cada
- **decisões médias tomadas:** cada uma com o motivo (é o que a pessoa audita)
- **o que ficou:** o que não coube, o que dormiu, o que foi para "pesado"
```

---

## 31/12 · v9.708 · a sala à vista, o arnês da sessão a dois e a 37.ª sessão jogada, a primeira a dois com IA real · a v9.707 no ar · lote até 1f9cc9da, o número por cima

Quem rege (Fable), manual; as mãos foram três agentes em Opus, cada um no seu worktree (SA-H, SA-J e SA-K; as pastas já removidas, os ramos ficam). **A porta da sala continua fora do menu.**

**A v9.707 subiu em 30/12** (hash provado `7b93db20`: build limpo, 670 de 670 suítes, 36 de 36 varredores; o site mostrou a versão).

**Pacote H, a sala à vista.** Na luta, quem entrou vê a peça dele na casa dele (a lente acha a peça pelo nome do herói) e o próprio golpe na folha da rodada (a folha viaja no recado `estado`, campo novo `rodada`, fora do save; `api/sala.js` não mudou). «VOCÊ» e «SUA DUPLA» na fila, no grupo e na coluna da luta; «É A SUA VEZ»; a tira diz «Bento escolhe no aparelho dele…»; «EM GUARDA» sob a peça por uma rodada. Quem decide o cartão lê «O turno sai quando você decidir. O cartão é só seu.» (duas linhas novas em `PALAVRAS_DA_SALA`). A primeira corrida da bancada do agente mostrou um buraco que ninguém procurava: na janela média (768 a 1179 px) a tira, o «Seguir sem» e «A mesa parou» não apareciam na luta.

**Pacote K, o que a tela de quem entra ainda mentia** (quatro restos que o H e o J viram e não eram deles). A marca de transporte `[JOGADOR 2 — Nome]` saiu da tela: a folha diz «Bento: Sigo a Lia de perto…» nos dois aparelhos (`falaNaFolha`), e a mensagem guardada e o pedido ao Narrador não mudaram. Na luta, a ação, a reação e o passo de quem entrou são os dele (medido: com a rodada de quem abriu gasta, ele lia 0 ação e 1,5 m; agora lê a ficha dele). Um leitor só para o gênero da ficha (`genero` ou `sexo`), com catraca. A carta da dupla abre a ficha só para ler; seis funções do App conferem de quem é o herói antes de mexer.

**Pacote J, o arnês da sessão a dois.** `testes/bancada-da-sala/sessao.mjs` monta a mesa, joga uma lista de passos com os dois aparelhos e escreve o que cada um mostrou; `repasse.mjs` deixa `/api/sala` sempre local e manda o resto para `--narrador`. O agente fechou sem commit, com uma corrida de prova por fazer; a prova foi de quem rege (43 de 43 passos, sem IA). **Decisão média de quem rege, no arnês:** o passo de toque ganhou `opcional` e `ate`, escrito por mim (dez linhas, por patch com âncora), porque o primeiro ensaio do roteiro travou em dois cartões que roteiro nenhum prevê (19 de 48 passos perdidos); abrir um agente para dez linhas de ferramenta de teste custaria mais que o conserto.

**A 37.ª sessão jogada, a primeira a dois com IA real** (`mente/lancamento/mestre-vivo-sessao-37.md`). 11 turnos, 12 chamadas pagas, todas 200; maior pedido 67.737 caracteres; nenhum erro de console. **A sala joga de ponta a ponta**, e o Narrador conta as duas frases na ordem. Nove defeitos que quebram ou enganam: a ida que quem abriu escreve some e o Narrador chega sozinho; o herói de quem entrou vai à pauta como companheiro («comigo») e o Narrador fala por ele; «você» é só quem abriu; a provisão comprada por quem entrou não entra; o recibo do espólio aparece para quem não ganhou; linhas do sistema em segunda pessoa nos dois aparelhos; o cartão do dado no aparelho de quem não rola; a fileira de iniciativa fora da ordem; o botão do mundo impedido para quem abriu. **Dois agentes abertos contra a lista** (L, o motor e a pauta; M, a tela).

**Decisões de quem rege, pela delegação da fila do lançamento (as duas desfeitas num commit):** em sala a prosa trata os dois heróis pelo nome, em terceira pessoa, sem «você»; as moedas de espólio dividem-se por igual entre os heróis de jogador de pé.

**A conferência, em número.**

- Por quem rege, sobre o `main`: depois do H, **bancada da sala 21 de 21** e **roteiro dos cartões 13 de 13** (dois momentos novos: recarregar e sumir com o cartão aberto), onze suítes à mão; depois do K, dez suítes à mão (105, 260, 124, 190, 102, 36, 73, exports 27, a tela da batalha 133 e 0, formas 41 e 0). O arnês: 43 de 43, depois 57 de 59 no ensaio e 57 de 59 com IA real (os dois que faltaram são o cartão da ida, o primeiro defeito da lista).
- Pelos agentes, cada um na sua árvore: H com `npm test` 670 e 36, bancada 21 de 21 e cartões 13 de 13; K com `npm test` 670 e 36 e bancada 21 de 21 (os cartões 13 de 13 um commit antes do último).

**O que não foi verificado.** A bancada da sala e o roteiro dos cartões **não foram repetidos por quem rege depois do K** (só as suítes e as três corridas do arnês). A carta da dupla só para ler e a economia da luta com a rodada gasta, no navegador. Uma pessoa de verdade em cada aparelho. A sala contra o Redis de verdade. O que a 37.ª deixou por medir está no relatório dela.

---

## 30/12 · v9.707 · na sala a dois, o cartão tem dono e a luta ouve os dois · a v9.706 no ar · lote até 06dca5d7, o número por cima

Quem rege (Fable), manual; as mãos foram dois agentes em Opus, cada um no seu worktree (SA-E e SA-F; as pastas já removidas, os ramos ficam). **A porta da sala continua fora do menu.**

**A v9.706 subiu em 30/12** (hash provado `9a0fbfa9`: build limpo, 669 de 669 suítes, 36 de 36 varredores; o site mostrou a versão). Entre 24 e 30/12 a sessão caiu com a prova e os dois agentes no meio: nada se perdeu (os agentes foram retomados de onde estavam), mas **os dois scripts da prova em cópia limpa tinham sumido da pasta temporária**, e a primeira tentativa falhou sem rodar nada. Foram reescritos (`so-provar.sh`, `subir-provado.sh`) com as mesmas travas: o código do build e o da suíte guardados, a junção solta antes de apagar a cópia, e a guarda que só sobe o hash cuja prova diz `BUILD=0` e `TEST=0`.

**Pacote E, o cartão ao dono.** O cartão de confirmação aparece só para quem escreveu; o outro lê que ele está decidindo; o turno dos dois espera o clique, e «reescrever» devolve a frase sem contar o turno. Pedir algo ao herói do outro humano vira um cartão para o dono da coisa, nunca dado. O cartão de ida diz que o outro vai junto. Dois recados novos em `src/sala.js` (`proposta`, `escolha`); a rota `api/sala.js` não mudou. O agente achou e fechou uma falha real: a ida que só o cartão do solo reconhece (a masmorra, ir até alguém) seguia para o Narrador como se tivessem ido.

**Pacote F, a vez na luta.** `turnoDosCompanheiros` aceita `planos`; para o herói de quem entrou o plano sai de `src/o-plano-do-segundo-heroi.js` (novo, puro), e sem frase ele guarda e diz por quê. O herói do outro humano saiu da escolha de atores. A bancada, com a luta aberta de verdade, mostrou três buracos que o agente tapou com peças que já existiam: a rodada travava se a dupla sumisse (a `TiraDaRodada` estava pronta e desligada), o «Atacar» de quem abriu rolava sem esperar o outro, e quem entrou não sabia que quem abriu saiu no meio da luta.

**A conferência, em número.**

- Por quem rege, sobre o `main` com os dois juntos (quatro conflitos, todos em linhas de import): **bancada da sala a dois 21 de 21** (com o momento novo `luta-a-dois`, e `compra` valendo de verdade: o cartão só no dono, a moeda lida pela posse) e **roteiro dos cartões 11 de 11**; catorze suítes à mão (69, 175, 42, 158, 124, 189, 105, 70, 79, 181, 56, 52, exports 27, formas 41 e 0).
- Pelos agentes, cada um na sua árvore (sem o pacote do outro): E com `frases-da-mao` 9 de 9, `frases-novas` 50 de 50, `npm test` 669 e 36; F com a saída solo de `turnoDosCompanheiros` idêntica em 600 de 600 estados semeados, `npm test` 670 e 36.

**Decisões médias.** A compra do roteiro da bancada virou «Compro uma tocha» (o mercador sorteia a banca e nem sempre tinha corda). A luta não abria na bancada porque o roteiro atacava «o bandido», que não existe em cena: erro da bancada, consertado com o motivo ao lado. Asserções movidas em seis suítes, cada uma com o motivo.

**O que não foi verificado.** Nenhuma sessão a dois com IA real. Recarregar ou sumir com o cartão aberto. Cura, habilidade e guarda por alcance só na suíte (na bancada todo golpe dele errou). Celular. Os treze achados abertos dos pacotes D, E e F estão em `mente/lancamento/a-sala-a-dois-o-modelo.md`, §3.1.

---

## 24/12 · v9.706 · na sala a dois, a frase de quem entrou é dele: a ficha, a bolsa e o rótulo do herói dele · lote até a8d44314, o número por cima

Quem rege (Fable), manual; a mão foi um agente em Opus no seu worktree (SA-D; a pasta já removida, o ramo fica). **A porta da sala continua fora do menu: quem joga hoje não vê nada disto.**

**O que o pacote D fecha.** A causa: `dispararTurnoDaSala` colava as duas frases num texto que começa com `[`, a porta da troca e a do lugar pulavam o turno inteiro, e o motor só conhecia o herói de quem abriu a mesa. Agora:

- `src/a-vez-do-segundo-heroi.js` (novo, puro) resolve a frase de quem entrou **antes**, com a ficha dele montada pela lente do pacote B e pela mesma porta única; as transações voltam por `comQuemAge` e passam pela mesma `aplicarAsTransacoes`. Toda frase acaba em fato, recusa, cartão ou narração simples.
- A frase de quem abriu vai **sozinha** a `agirInterno`; `enviar` só ganhou a leitura de uma ref de um uso (`salaEnvioRef`, sempre nula sem sala) e `retratoDoOuvido` um parâmetro opcional.
- `src/sala.js`: `textoDoTurno` segue a ordem de chegada. `src/pauta.js`: `O_FATO_DE_CADA_HEROI` dá uma linha de ferro a cada herói, só quando há linha de fato rotulada, dentro do mesmo teto de 1.400.
- O grupo anda junto: se um parte e o outro fica no mesmo turno (pela leitura do ouvido), ninguém parte e a tela diz por quê. Pedir ou tomar do herói do outro humano não vai ao dado: sai «Quem decide isso é {nome}: nada mudou de mão por ora», até o pacote E ligar o cartão ao dono.

**A conferência, em número.**

- Por quem rege, sobre o `main` juntado (D mais o AV): **bancada da sala a dois 20 de 20**, pela primeira vez sem vermelho (`luta` e `vinte` saíram; `compra` passa porque ninguém pagou, e só vale de verdade com o cartão do pacote E); e onze suítes rodadas à mão (76, 124, 149, 43, 56, 37, 29, 79, 58, 142, exports 27).
- Pelo agente, sobre a árvore dele (sem o AV): `frases-da-mao` 9 de 9, `frases-do-que-sai-da-mao` 18 de 18, `frases-de-pedir-a-quem-tem` 26 de 26, `frases-novas` 50 de 50; build limpo; `npm test` 667 de 667 e 36 de 36.

**Decisões médias.** Quatro asserções movidas com o motivo ao lado (`teste-sala`: a ordem agora é de chegada; `teste-sala-a-dois`: a segunda linha de `enviar`; `teste-uma-presenca-so`: a âncora de `retratoDoOuvido`; `teste-mesa-de-batalha`: a janela de 1.600 para 2.600). O defeito de `luta`, `compra` e `vinte` era em parte **da bancada**: `largarCartao` clicava o convite do mundo («Ir até…») como se fosse o cartão de uma frase.

**O que não foi verificado.** Nenhuma sessão a dois com IA real: não se sabe como a prosa lê as duas falas rotuladas. O pior caso do pedido inteiro em sala (só a catraca solo foi medida). A ida dentro da mesma cidade não passa pela porta do lugar, então o «fico» do outro não a segura. O dado de quem entrou e pegar coisas do chão saem como linha honesta, não como rolagem.

**Em curso:** os pacotes E (o cartão ao dono) e F (a vez na luta; e o herói do outro humano fora da escolha de atores), cada um com um agente.

---

## 24/12 · v9.705 no ar · a 36.ª sessão jogada: o companheiro responde com a vez, e o rodeio não esconde o pedido · subida 1af3ffdd

Quem rege (Fable), manual. A prova em cópia limpa da v9.705 deu **build verde, 668 de 668 suítes, 36 de 36 varredores** na primeira; o hash provado `1af3ffdd` subiu em 22/12 e o site mostrou a v9.705 (`assets/index-Dcolvh3y.js`). O computador dormiu de 22 para 24/12 com o pacote D em prova; pedi de novo ao aplicativo que o mantenha acordado.

**A 36.ª sessão** (`mente/lancamento/mestre-vivo-sessao-36.md`; uma campanha, 5 jogadas, 9 chamadas pagas, cerca de US$ 0,03, maior pedido 71.506 de 82 mil), curta e só contra os dois consertos:

- **A vez do ator (P1-22) vale ao vivo:** falei com o Gareth e o registro trouxe «quem: Gareth, jogada: falar»; a jogada entrou na pauta e a prosa trouxe a fala dele por conta própria. É a primeira jogada do ator com efeito vista numa sessão. No turno seguinte o ritmo segurou a segunda, como deve.
- **O rodeio (resto do P1-20) vale ao vivo:** a frase que falhou na 35.ª («Gareth, pensando melhor, você me devolve aquela poção de cura?») moveu a poção dos dois lados; um inédito da mesma classe, com Freya, foi lido como empréstimo e recusado pela ficha.
- **P1-23 muda de tamanho:** «o ator escolhe sempre calar» deixou de ser verdade; a taxa no jogo real fica por medir.

**Em curso:** o pacote D da sala a dois (a ação com dono), com o agente na prova final.

---

## 22/12 · v9.705 · falar com o companheiro não tira dele a vez, o rodeio não esconde o pedido, e a sala a dois ganha a ficha, a porta e a bolsa de quem entra · lote até c46518da, o número por cima

Quem rege (Fable), manual; as mãos foram três agentes em Opus, cada um no seu worktree (SA-B, SA-C e AV; as três pastas já removidas, os ramos ficam). Nunca mais de dois ao mesmo tempo.

**O que a v9.705 leva para quem joga.**

- **Falar com quem anda com você não tira dele a vez (AV1, P1-22).** Achado da 35.ª sessão. A causa confirmada com os saves reais **não era a da minha hipótese**: o ouvido guarda o companheiro no campo `companheiro`, com `quem` nulo e o id em caixa baixa, e a fiação comparava o id letra a letra. A conta saiu do `App.jsx` para `comQuemFala(leitura, presenca)` em `src/a-vez-do-ator.js`: a pessoa é achada pelo id em qualquer caixa, uma vez; homônimos de verdade continuam a dar «outro».
- **O rodeio entre o nome e o pedido não muda o pedido (AV2, resto do P1-20).** «Gareth, pensando melhor, você me devolve…» é lido como a mesma troca de sem o rodeio. Pela estrutura (o trecho entre vírgulas que não é oração, antes de um pedido ao ouvinte); a tabela nova `O_OUVIDO.inciso` só tem pronomes e a terminação do gerúndio, nenhuma expressão.

**Atrás da porta da sala a dois, que continua fora do menu:**

- **B · a lente e a porta de quem entra.** `src/a-frente-da-mesa.js`: quem entra vê o herói dele à frente (ficha, bolsa, vida), com quem abriu a mesa no grupo. A guarda é a primeira linha de `enviar`: com sala e sem ser quem abriu, nenhum botão roda turno solo, e nenhuma chamada de IA sai daquele aparelho (`aPortaDaIA` em `chamarModelo` e na voz). Havia 97 chamadas diretas a `enviar(` sem guarda.
- **C · a bolsa de cada um.** O critério é a marca `deJogador` (`QUEM_TEM_O_QUE.bolsaPropria`, `asBolsasProprias`): o herói do outro humano tem as moedas dele, entra na cena como pessoa, e dar, pagar ou cobrar entre os dois é transação de posse. O companheiro do sistema continua no saco comum. O save não muda de forma.

**A conferência, em número.**

- Por quem rege, sobre o `main` juntado: bancada da sala a dois **17 de 20** (os três vermelhos são os antigos, `luta`, `compra`, `vinte`; o momento novo `porta-do-convidado` passa); bancadas do solo `frases-da-mao` 9 de 9, `frases-do-que-sai-da-mao` 18 de 18 e `frases-de-pedir-a-quem-tem` 26 de 26, zero erro de instrumento; e as suítes dos três pacotes rodadas à mão depois de cada junção (79, 149, 56, 58, 37, 29, 158, 76, exports 27).
- Pelo agente do AV, sobre uma árvore **idêntica** à do `main` (`git diff` vazio contra o ramo dele): `frases-novas` 50 de 50, `frases` 98 de 98, a bancada da vez 8 de 8, a do rodeio 23 de 23 (um par teve a expectativa afrouxada com o motivo no arquivo, e não foi corrida de novo), build limpo e `npm test` 668 de 668 com 36 de 36 varredores. Por isso interrompi as minhas duas últimas bancadas do solo: mediriam a mesma árvore outra vez.

**Decisões médias.**

- Réguas movidas com o motivo escrito: em `teste-mesa-de-batalha` a janela que lê a espera da vez passou de 400 para 1.600 caracteres (a guarda entrou antes); o juiz `estadoDosDois` da bancada da sala compara o mundo sem a lente; o momento `fichas` exige o herói de quem entrou como o dele.
- O juiz `compra` da bancada da sala fica para o pacote E: terá de ler a posse, e não `grupo[].moedas`.

**O que não foi verificado.** Nada disto foi jogado com IA real (a 36.ª sessão). Da sala: os toques em «Ouvir o Mestre» e «O MESTRE» no aparelho de quem entra (fechados no código, não medidos na bancada); viajar, dormir, o dado e os itens tocados um a um; nenhum toque virou ação na bancada.

**O que ficou, e onde.**

- Na fila: **P1-23** (no jogo real o ator escolhe sempre «calar»; na função pura, fala ou pergunta em cerca de 60% das vezes) e **P1-24** (o rodeio antes de uma oração que não é pedido ainda vira a ação). «Me arruma» lido como conversa e a «chave» da loja ao lado continuam no P1-20.
- Da sala a dois: o pacote D (a ação com dono) está com um agente; depois E, F e G, a fiação do resto das telas e a sessão jogada a dois.
- Para a pessoa: as chaves (serviço de contas e Google), o MEI, o preço e o provedor de pagamento seguem sendo o que abre o login de verdade e a assinatura.

---

## 22/12 · v9.704 no ar · a 35.ª sessão jogada: os quatro consertos valem ao vivo, e a vez do ator tem um defeito de fiação · subida 69aa2acf

Quem rege (Fable), manual. A segunda prova em cópia limpa deu **build verde, 664 de 664 suítes, 36 de 36 varredores**; o hash provado `69aa2acf` subiu e o site mostrou a v9.704 (`assets/index-BoVEUPVk.js`).

**A 35.ª sessão** (`mente/lancamento/mestre-vivo-sessao-35.md`; duas campanhas, 13 jogadas, 22 chamadas pagas, cerca de US$ 0,07, maior pedido 75.971 de 82 mil):

- **Valem ao vivo, nas duas campanhas:** o rumo cita quem está longe sem trazê-lo à cena (P1-16); a conversa sem risco não paga XP nem abre com fórmula de vitória (P1-17); o pedido de coisa é respondido pela ficha de quem tem, na recusa («Gareth não leva carta») e na entrega («Gareth lhe passa Poção de Cura Pequena», com a ficha mudando dos dois lados) (P1-14, P1-18). Os quatro saem da fila como fechados.
- **A vez do ator apareceu ao vivo pela primeira vez**, em dois turnos calmos, e nos dois o ator escolheu «calar».
- **Defeito novo, P1-22:** falar com o companheiro devolve «falouComOutro» e tira dele a vez, nas duas campanhas. A hipótese (o nome bate duas vezes porque o companheiro está em «aqui» e em «grupo») está escrita na fila como hipótese; os saves da sessão reproduzem.
- **Restos do pedido de coisa (P1-20):** o rodeio entre o nome e o pedido derruba a leitura; «me arruma» vira convencer; «essa sua chave» casou com um item da loja ao lado, com uma linha sem o nome de quem foi pedido.
- **Miúdos:** «]]» sobrando na prosa de um turno; o corte do conferente que deixa um pronome sem dono; «pergunta por ele» dito de Freya (P1-21).

**Em curso:** os pacotes B (a lente e a guarda do convidado) e C (a bolsa de cada um) da sala a dois, cada agente no seu worktree. **O que não foi medido:** uma jogada do ator com efeito, a Sala do Mestre, o P1-19.

---

## 22/12 · v9.704 · quem não está na cena não é trazido pelo rumo, conversa sem risco não vira teste ganho, pedir uma coisa a alguém é troca, e a sala a dois sabe quem está · lote até 532bcfcd, o número por cima

Quem rege (Fable), manual; as mãos foram três agentes em Opus, cada um no seu worktree (AU1+AU2, SA-A e AU3; as três pastas já removidas, os ramos ficam). Nunca mais de dois ao mesmo tempo.

**O que a v9.704 leva para quem joga.** Quatro consertos da 34.ª sessão, todos por classe:

- **O rumo respeita a presença (AU1, P1-16).** A linha de rumo trazia à cena quem a ficha dizia estar longe. Agora ela lê os presentes e os sabidos fora: quem está aqui é chamado aqui; de quem está longe, a cena só ouve falar.
- **Conversa sem nada em jogo não é teste ganho (AU2, P1-17).** O «acontece sem dado» exige alguém do outro lado, não paga XP de teste e o conferente não abre a prosa com fórmula de vitória.
- **Pedir uma coisa a alguém é troca (AU3, P1-14 e P1-18).** «Gareth, você me dá uma das suas cartas?» e o pedido em forma de pergunta passam pela posse: responde a ficha de quem tem, e não o «sim» da conversa nem o oráculo. O ouvido ganhou a tabela `O_OUVIDO.pedidoAoOuvinte` e a porta única ganhou `aTrocaCalaOOraculo`.
- **A sala a dois sabe quem está (SA-A, o pacote A do modelo).** Pulso de 8 s, «sem resposta» aos 20 s, despedida no fechar da aba, volta no reabrir, e «seguir sem» que não prende ninguém. **A porta da sala continua fora do menu**: quem joga hoje não vê nada disto. `api/sala.js` e `api/_portao.js` não mudaram.

**A conferência, em número, sobre o `main` juntado (532bcfcd), sem IA paga.**

- Três bancadas rodadas por quem rege, com a máquina reservada: `frases-de-pedir-a-quem-tem` **26 de 26**, `frases-novas` **50 de 50**, `frases` **98 de 98**, zero erro de instrumento.
- Bancada da sala a dois: **16 de 19** (antes 13 de 18). Os três vermelhos são os de sempre e de outros pacotes: `luta`, `compra`, `vinte`. O momento novo `seguir-sem` passa, e o `anfitriao-sai` passou a ver a despedida chegar à rota.
- Suítes rodadas à mão depois de cada junção: `teste-o-rumo-e-a-presenca` 43, `teste-o-social-sem-risco` 51, `teste-pedir-a-quem-tem` 76, `teste-sala-a-dois` 139, `teste-sala` 124, `teste-a-sala-na-tela` 181, `teste-painel-sala` 91, `teste-ligacao` 27.
- Relatado pelos agentes e **não repetido** por quem rege: as bancadas `rumo e presença` 22/22 e `social sem risco` 20/20, e as sete antigas em 100% (19, 22, 16, 18, 11, 10, 9). O AU3 rodou as nove de regressão sobre a árvore sem a SA-A.

**Decisões médias.**

- Réguas movidas com o motivo escrito no próprio teste: `teste-feito-fiacao`, `teste-mestre-vivo-fiacao`, `teste-mestre-vivo-sessao-6`, `teste-sala` (a tabela de recados foi de 7 para 8), `teste-mm14-oraculo` e `teste-o-que-ha-nas-coisas` (leem a trava nova do oráculo), e a folga mediana da `teste-a-pauta-sem-repeticao` (44 para 41, porque a linha de rumo de quem está fora é mais comprida).
- O agente da sala passou de 350 mil tokens repetindo a bancada com falhas de arranque (dois agentes na mesma máquina de 6 GB estouram o tempo do vite frio). Mandei fechar com o medido e o não medido separados, e a rodada final foi minha, sozinha na máquina. **Lição para o briefing:** bancada de navegador não corre com outro agente em bancada.

**A prova em cópia limpa falhou uma vez, e a falha era de duas réguas que não conheciam o pacote A.** Sobre `387ffae9` (o número): build verde, **663 de 664 suítes e 35 de 36 varredores**. O agente da sala não tinha rodado o `npm test` inteiro, e o do AU3 rodou-o sem a sala. `teste-v6-compositor` procurava no `App.jsx` a frase «O turno sai quando os dois escreverem. Dá para reescrever a sua até lá.», que virou a peça `PeEmSala` lendo `PALAVRAS_DA_SALA`; `check-formas` (D5e.3) viu um `setInterval` a mais no `App.jsx`, o pulso e o relógio da presença. **Decisão leve, as duas com o motivo escrito no próprio arquivo:** a primeira régua lê agora a tabela e a fiação do «reescrever» (a promessa ao jogador ficou inteira); o teto de contadores do `App.jsx` sobe de 1 para 2, porque a batida lê `Date.now()` e não conta tiques. Por isso o número não ficou por cima do lote: o conserto entrou depois dele, e o que sobe é o hash provado. **Lição para o briefing:** pacote que toca o `App.jsx` não fecha sem o `npm test` inteiro sobre a árvore dele.

**O que não foi verificado.** Nada disto foi jogado com IA real: é a 35.ª sessão. Da sala: aba escondida no celular, Safari e Firefox, a variante «até voltar» do seguir-sem, e a foto de 375 de largura.

**O que ficou, e onde.**

- Na fila do lançamento (`mente/lancamento/o-que-falta.md`): P1-14, P1-16, P1-17 e P1-18 marcados como consertados em bancada, **faltando ver jogando**. Três achados novos dos agentes: **P1-19** (frase de ir com complemento de modo não move o herói), **P1-20** (restos do pedido de coisa: «me arruma um pão», banca com outro nome, «me paga uma bebida», «não vende» contra «não dá») e **P1-21** (o rumo diz «pergunta por ele» de qualquer pessoa, sem gênero).
- Da sala a dois: os pacotes B a G do modelo, a fiação do resto das telas, a sessão jogada a dois, e só então a porta no menu.
- Para a pessoa: as chaves (serviço de contas e Google), o MEI, o preço e o provedor de pagamento seguem sendo o que abre o login de verdade e a assinatura.
- O computador dormiu duas vezes no meio de bancadas (19 para 21/12 e 21 para 22/12); pedi ao aplicativo que o mantenha acordado enquanto a sessão trabalha.

---

## 18/12 · v9.703 · a conta ligada ao jogo atrás da porta, a frase que parte uma vez só, e a suíte que só passava onde havia git · commits 3fa28a13 (o lote) · 989e1705 (o número) · 26ecf1c2 (a suíte)

Quem rege (Fable), manual; as mãos foram os agentes em Opus dos pacotes CT2b, CT2c, ST, DE e CT2d (cada um no seu worktree, já removidos; os ramos ficam).

**O que a v9.703 leva.** Para quem joga hoje, uma coisa: **a frase parte uma vez só por gesto** (pacote DE), em toda porta de envio (Enter, «Agir», cartão de proposta, encruzilhada, mapa, porta de abertura, rota de busca, frase de luta). O clique dobrado deixava dois turnos e duas chamadas pagas. O resto segue atrás de portas fechadas: a conta e o direito de jogar ligados ao turno (CT2b, CT2c), as telas da sala a dois ainda sem fiação (ST) e os consertos das telas da conta (CT2d: o «restam» só com o número do servidor, a hora da virada com uma cara só, a folha que cabe sem rolagem).

**A conferência, em número.** Nove bancadas da troca sobre a árvore final, sem IA paga: **9 em 100%, 253 de 253 frases, zero erro de instrumento** (mão 9, homônimos 19, uma cobrança 11, andar e procurar 22, presença na troca 16, o que sai da mão 18, dívidas 10, novas 50, frases 98). A `frases` fechou em 98 de 98 com o juiz que conhece o dado do oráculo.

**A prova em cópia limpa falhou uma vez, e a falha era da suíte.** Sobre `989e1705`: build verde, 36 de 36 varredores, **660 de 661 suítes**. A `teste-a-conta-no-jogo` (nova, do CT2b) lia as folhas de antes do pacote por `git show 45d36944:…`; a cópia limpa sai de `git archive` e não tem histórico, e a suíte estourava antes da primeira asserção. No worktree do agente passava, e foi por isso que o `npm test` dele deu 660 de 660. **Decisão leve:** a comparação com o código de antes corre na árvore real e é saltada, dita em voz alta, na cópia limpa, como a `teste-previsao` já faz; a igualdade «sem porta = porta nula» ganhou asserção própria, que vale nos dois lugares. Com git, 72 de 72; sem git, 67 de 67 e 5 saltadas. Segunda prova, sobre `26ecf1c2`: **build verde, 661 de 661 suítes, 36 de 36 varredores**, e foi esse o hash que subiu.

**O bump não ficou por cima do lote.** A lei pede um commit só do número sobre o lote; o conserto da suíte entrou depois dele, porque a falha só aparece na prova do próprio número. Não reescrevi a história local para reordenar: o que subiu foi o hash provado.

**O que ficou, e onde:**

- **Lição para o briefing dos agentes:** suíte nova não pode depender de `git show` sem tratar a falta de histórico. A prova do agente roda num worktree, a do push numa cópia sem git.
- **No ar e jogada.** O site mostrou a v9.703 (`assets/index-ObxzVdWd.js`). A 34.ª sessão (`mente/lancamento/mestre-vivo-sessao-34.md`; 7 jogadas, 3 perguntas na Sala, 16 chamadas, cerca de US$ 0,05, maior pedido 76.015) não achou regressão: a frase com três cliques e um Enter partiu uma vez, e a porta da conta não aparece. Do décimo terceiro passo: a procura pelo nome repetido acha o guardião na sala; o rumo e o fecho chegaram nos seis pedidos abertos. **A jogada do ator não foi vista** (nenhum ator quis agir em sete turnos).
- **Três achados novos, na fila como P1-16, P1-17 e P1-18:** o rumo traz à cena quem a ficha diz que está longe (nas duas campanhas; do portão); conversa sem nada em jogo vira teste social ganho sem dado, paga +17 XP e a prosa abre com «Se deixam convencer.» (do portão); e o pedido de coisa aceito pelo «social» e negado pela «mão» no mesmo pedido (o P1-14 por outra porta).
- **Da fila:** P1-14, P1-15, `mente/formas.md` §CT §7 com a nota antiga da hora da virada (é do `desenho`), `src/guardado.js` com «5h» no caminho do teto global.
- **Para a pessoa:** as chaves (serviço de contas e Google), o MEI, o preço e o provedor de pagamento seguem sendo o que abre o login de verdade e a assinatura.

---

## 18/12 · v9.702 · a conferência do décimo terceiro passo, a conta e a sala atrás de portas fechadas, e o juiz que lia o dado como recusa · commits 45d36944 (código) · d648f4d2 (o juiz)

Quem rege (Fable), manual, com mãos em Opus em worktree próprio, uma de cada vez enquanto a conferência media. O pedido de 17/12 mudou a fila: *«agora vamos focar no lançamento, as partes restantes que precisamos construir, tanto o sistema de login e assinaturas e a sala de 2 players»*. A planta está em `mente/lancamento/a-conta-a-assinatura-e-a-sala.md` e o modelo da sala em `mente/lancamento/a-sala-a-dois-o-modelo.md`.

**O que a v9.702 leva:** o décimo terceiro passo (o bloco de 16/12, abaixo), o direito de jogar com o árbitro desligado (CT1), as quatro folhas da conta fora do `App.jsx` (CT2a) e os consertos da sala a dois que a bancada de dois aparelhos achou (SA1). Para quem joga, a conta e a sala não aparecem: as portas nascem fechadas (`PORTAS_SEM_MODO`).

**A conferência, em número.** 46 bancadas da troca, sem IA paga: **45 em 100%**, zero erro de instrumento. As duas que não fecharam de primeira:

- `frases-da-mao`, 8 de 9: a mesma frase partiu duas vezes (dois turnos, duas chamadas ao Narrador, a ficha certa). Não é regressão: o defeito já estava na v9.701. Um segundo clique que chega entre o turno partir e a tela repintar roda o `onClick` do render velho. Repetida, 9 de 9. O conserto (pacote DE, a marca síncrona de «o turno partiu») está provado e vai na v9.703.
- `frases`, 97 de 98: o caso L14 esperava «nada» e veio «nega», três vezes em três. O jogo fez o mesmo que na v9.701 (consultou o oráculo); o dado caiu do outro lado porque o décimo terceiro passo deslocou a fila de sorteios, e o juiz lia o «Não» do dado como recusa de troca. **Decisão média:** a linha do oráculo ganhou tipo próprio no juiz, serve a quem esperava «nada» ou «nega», e sai contada à parte. Motivo: uma nota de bancada não pode depender de como o dado cai. Prova: `teste-o-juiz-e-o-oraculo` 29 de 29; os nove casos com oráculo, em cinco bancadas, 9 de 9 ao vivo.

Depois da conferência, sobre a árvore final: as seis prioritárias repetidas (homônimos 19/19, andar e procurar 22/22, presença na troca 16/16, o que sai da mão 18/18, uma cobrança 11/11, dívidas 10/10) e `frases-da-mao` 9/9; a bancada da Sala do Mestre toda verde; a bancada da sala a dois em 13 de 18, o número de antes (a porta dela segue fora do menu).

**O que ficou, e onde:**

- **P1-14 (fila do lançamento):** pedido de coisa em forma de pergunta a quem está em cena vai ao dado do oráculo, e não à ficha. Já era assim na v9.701; a bancada passou a mostrar a contagem.
- **P1-15:** o clique durante a leitora pode deixar a frase na caixa (achado do pacote DE).
- **A v9.703 está junta num ramo fora do `main`** (`worktree-agent-a072466508a6fc891`, ponta `d40aa608`): a conta ligada ao jogo atrás da porta (CT2b, CT2c), as telas da sala (ST), o envio duplo (DE) e os consertos das telas da conta (CT2d). Sobre ela: build limpo, 660 suítes e 36 varredores verdes, bancada da conta 43 de 43. Falta a prova em cópia limpa e uma sessão jogada.
- **Não jogado:** a 34.ª sessão. A v9.702 sobe pela conferência e pela prova em cópia limpa; a sessão joga-se sobre a v9.703.

---

## 16/12 · o décimo terceiro passo do lote: quem está aqui ganha de quem está longe pelo nome dito, a história tem orçamento próprio na pauta, e a jogada do ator chega ao Narrador · commits e8f3053 · d413428 · 2715c71 · 4cc447c · 2e48f56 · 8e2b226 · 6a04d48 · 8cab34d

Quem rege (Fable), manual, com mãos em Opus em worktree próprio, nunca mais de duas ao mesmo tempo. A 33.ª sessão (`mente/lancamento/mestre-vivo-sessao-33.md`, v9.701) passou no portão do décimo segundo passo e deixou um achado do portão do beta: com dois Kolvar no mundo e o guardião na sala, «Procuro Kolvar» mandava o jogador a 1250 km.

- **AR — o nome dito e quem está aqui** (`2e48f56`; `src/procura.js`, `src/quem-esta-aqui.js`, `src/a-pauta-que-nao-se-contradiz.js`, `src/a-ficha-da-cena.js`, `src/motor/pauta-do-turno.js`, fiação no `App.jsx`; suíte nova `teste-o-nome-dito-e-quem-esta-aqui`, 46 provas). Duas causas: a presença que os leitores da frase usam no App não somava o guardião do andar (a pauta e a Sala somavam), e a busca por «contém» pegava o primeiro da lista em vez do nome exato. A regra, pela classe: **para o mesmo nome dito, quem está presente ganha de quem está longe**, em todo caminho que lê uma pessoa da frase (procura, sinal de procura, ouvido e troca, a linha de quem não está, a porta do lugar, a proposta, levar). A outra metade: o aviso «X NÃO está aqui» da procura ia na nota do turno, que a conferência da pauta não lia; agora lê, tira o envelope e registra.
- **AQ — a pauta que cabe** (`e8f3053` a medida, `d413428` três repetições tiradas, `2715c71` a prova, `4cc447c` o orçamento): `pauta.js#oCorteDaPauta` passa a ter duas fases — a lei no teto de sempre (1400), e depois o **resgate da história** (rumo, fecho, coração) num orçamento à parte, `A_HISTORIA_RESGATADA` (700). Nenhum veto mudou: com o orçamento em zero a pauta é a de antes, linha a linha, nos 287 casos. Medido em 96 turnos calmos (turnos em que a linha chegou): rumo 57 → 96 de 96; fecho 54 → 96 de 96; coração 3 → 42 de 42. Os quatro orçamentos medidos (rumo · fecho · coração): 300 → 72 · 90 · 12; 400 → 96 · 75 · 15; 520 → 96 · 96 · 21; 700 → 96 · 96 · 42.
- **AS1 — o resgate cabe no que sobra do pedido** (`8e2b226`; `o-teto-do-pedido.js#O_RESGATE_NO_PEDIDO`, `motor/pedido-do-turno.js`; suíte nova `teste-o-resgate-cabe-no-pedido`, 81 provas). O AQ deixou o pior pedido a 164 caracteres do teto de 82 mil, e um pedido isolado cresceu 954 com 700 de orçamento (o coração resgatado nomeia o chefe e a lista dos chefes abre inteira). O teto estava de pé por sorte do caso medido. Agora é garantia: o pedido monta-se com o orçamento inteiro e mede-se como vai à rede; passou, monta-se de novo com o orçamento encolhido pelo excesso, e a última volta é sem resgate. Para o App é uma montagem só (as portas recebem só a volta que fica; a sorte é a mesma fita). No turno comum o pedido sai igual, byte a byte. Pior pedido: 81.802 antes e depois; nos 96 turnos calmos o teto não encolheu o resgate em nenhum.
- **AS2 — a jogada do ator chega** (`6a04d48`; traz o AT2 e o AT2b, `src/a-vez-do-ator.js`, o campo de save novo `atores`, que a versão antiga ignora). `jogada` entra em `A_HISTORIA_RESGATADA.secoes` e é a primeira do resgate. Medido: nos 10 turnos em que um ator quis agir, a jogada chegou ao Narrador em 10 (no AT2b eram 0 de 15).

**Asserções movidas, com o motivo escrito em cada uma.** As guardas do teto da pauta em 19 suítes passaram a medir a parte da lei (`textoDaLei`), que continua em 1400; o resto do que conferem lê o texto inteiro. `teste-pessoa-e-identidade-na-pauta` 1 e 2 esperavam «Bram» listado como ausente com «Bram do Vau» presente: pela regra nova a fonte não escreve esse item, e se uma linha feita à mão o trouxer, a conferência tira. `teste-a-pauta-sem-repeticao`: a folga mediana mínima foi de 49 para 44, porque o instrumento lia o save errado em 14 dos 32 estados (media turnos sem herói); com o save certo, a mediana real é 44. CA05 e CA06 da cena de agora voltaram ao texto inteiro.

**Decisões de quem rege, com o motivo.**
- *O orçamento da história é 700*, o único dos quatro medidos que põe o coração acima de 90%. Sai de tabela e desfaz-se num commit.
- *A jogada é a primeira do resgate.* É o que acontece neste turno: se o ator agiu e o Narrador não soube, a prosa perde um fato do sistema. O preço, medido: em 6 dos 10 turnos com jogada (a Torre com o Gareth) o coração não coube junto. Não subi o orçamento; fica para a sessão jogada dizer se faz falta.
- *Dívida anotada:* o guardião é somado em cada leitor da frase, e não numa presença única. Está coberto por suíte, mas um leitor novo pode esquecê-lo.
- *O disco e a memória, a causa achada* (`8cab34d`). As bancadas zeraram o disco em 15/12 e de novo hoje. Medi: o `vite dev` da bancada crescia de 0,6 GB a 2,2 GB em três minutos, porque o vigia de arquivos abria as 73 cópias do projeto em `.claude/worktrees/`; no limite de memória o Windows aumentava o arquivo de paginação de uma vez (5 GB) e o disco zerava. Com `server.watch.ignored` em `**/.claude/**` o servidor fica em 0,3 GB. O disco em si: cada worktree de agente carrega `mente/figma` (370 MB), e são 71 — cerca de 30 GB; o arquivo de paginação cresceu para 14,7 GB e só encolhe ao reiniciar. Remover as pastas é apagar do disco da pessoa: perguntei e espero.

**A prova.** Cada pacote, no worktree dele: build limpo e `npm test` inteiro verde (o último, com tudo junto: 646 de 646 suítes, 36 de 36 varredores). Bancadas sem IA, todas a 100%: no AQ dez (presença, presença na troca, homônimos, guardião, a pauta que não se contradiz, o que sai da mão, uma cobrança, dívidas, a cena de agora, a pauta cheia); no AR cinco (homônimos 19, andar e procurar 22, guardião 14, presença 10, a pauta que não se contradiz 15); no AS, **sobre a árvore final**, sete (a vez do ator, a vez na pauta cheia, a pauta cheia, a cena de agora, presença, a pauta que não se contradiz, guardião). **A conferência das 45 bancadas sobre a árvore final não rodou**: a primeira foi derrubada pela guarda de disco, e com 1,7 GB livres nada pesado roda com segurança.

**O portão da 34.ª sessão:** com o guardião na sala, a procura pelo nome repetido acha quem está ali; rumo, fecho e coração chegam ao Narrador em turno calmo; a jogada do ator aparece na prosa.

## 15/12 · o décimo segundo passo do lote: o elenco da cidade tem lugar, o nome com vírgula é uma pessoa só e a pergunta da Sala escrita à mão vale o clique · commits 89086a8 · 36e2868 · 148be23 · 233304c

Quem rege (Fable), manual, com mãos em Opus em worktree próprio, nunca mais de duas ao mesmo tempo. A 32.ª sessão (`mente/lancamento/mestre-vivo-sessao-32.md`, v9.700) passou no portão do décimo primeiro passo e deixou três falhas, todas da mesma família: o sistema sabia e o Narrador não recebia. O plano está em `mente/lancamento/lote-da-21a.md`, «O décimo segundo passo».

- **AP1 — a gente do pedido tem lugar** (`src/mundo-base.js`: `A_GENTE_TEM_LUGAR`; `src/quem-esta-aqui.js`: `ondeEstaAGente`; suíte nova `teste-a-gente-do-pedido-tem-lugar`, 83 provas): o bloco «O QUE EXISTE EM…» listava toda a gente da cidade sem dizer onde cada um está, e fechava com «só crie alguém novo se a cena EXIGIR». Na 32.ª a prosa pôs no Balcão duas pessoas que estavam em outro lugar, e uma delas disse uma regra falsa sobre o portal (enganoso, do portão do beta). O bloco passa a agrupar por lugar («aqui: …», «em Arco Pálido: …», «sem lugar certo agora: …»), pela mesma conta de presença que a pauta usa; a frase que deixava criar gente saiu. Texto fixo do Narrador: 261 para 250 caracteres nessa regra. Maior pedido dos dourados: 66.342 para 66.528 (teto 82 mil); 272 retratos e 321 cadeias refeitos.
- **AP2 — o nome com vírgula é uma pessoa só** (`src/o-nome-ao-narrador.js`, novo; `src/motor/pauta-do-turno.js`, `src/motor/pedido-do-turno.js`; suíte nova `teste-o-nome-ao-narrador`, 48 provas): «Kolvar Cinza-Antiga, a Chave Viva» virou Kolvar e um bicho em quatro prosas da 32.ª. A reescrita vale só para o texto que vai à rede: «Kolvar Cinza-Antiga (a Chave Viva; guarda este andar)»; tela, save, registro e identidade continuam com o nome inteiro. Com alguém de epíteto na cena ou de pé na luta, uma linha de um turno em NÃO PODE diz que o epíteto não é outro ser. Pauta no pior caso: 1379 de 1400.
- **AP3 — a pergunta da mão, escrita, é o clique nela** (`src/a-sala-do-mestre.js`: `aLinhaDaMao`; `src/fichas.js`: `oNomeComArtigo`; `src/a-cena-do-jogo.js`; a suíte da Sala de 1096 para 1405 provas; `sala.mjs` com a conferência nova «digitada = clicada»): «O que se vende aqui?» clicada dava o mercado e digitada ia à fila leve, que respondeu que o herói ainda não sabia. A leitura da Sala passa a olhar a mão que ela mesma oferece no estado: a frase igual a uma linha da mão (sem caixa, acento nem pontuação) é o clique nessa linha. Não é lista de frases. A ação da página digitada continua a ser jogada, de propósito. Três miúdos da mesma sessão: «Como está a porta?» com o artigo do gênero; o que o herói carrega fora de «À vista»; na estrada, nem a porta nem «o lugar» de onde ele saiu.

**Asserções movidas, com o motivo.** O juiz da bancada (`testes/bancada-da-troca/julgar.mjs`) aceita o nome na forma que o Narrador lê: a pessoa está na pauta como «Varek da Foz (o Rei Sem Coroa; …)», e a régua procurava «Varek da Foz, o Rei Sem Coroa». PN06 e PN07 da pauta que não se contradiz e HM12 dos homônimos esperam a forma nova, com o campo `porque`. Nenhuma guarda afrouxou: o que cada frase confere é o mesmo. A conferência achou uma quarta frase na mesma situação (CA09 da cena de agora, 9 de 10), e aí a correção foi da régua e não da frase (`233304c`): o juiz lê o trecho esperado ou proibido como está e na forma que o Narrador recebe o nome de epíteto (`julgar.mjs#oTrechoNaPauta`). A proibição ganhou a mesma leitura, senão deixava de morder pela forma.

**Decisões de quem rege, com o motivo.**
- *Os dois agentes do passo pararam sem commitar* (a sessão foi interrompida em 14/12 à tarde). O código estava inteiro nos ramos. A prova e os commits da etapa 3 e do ator foram feitos por quem rege, e isso está dito nas duas mensagens. Os briefings novos mandam commitar cada etapa assim que provada.
- *O ator no turno não sobe, pela terceira vez.* AT2c (`cb3179b`, num ramo à parte): no turno com jogada, a linha «o lugar não comporta: …» vai para o fim da fila e cede. Cedeu, e **0 de 15 jogadas chegaram ao Narrador**: o espaço foi tomado pelo que vem antes na fila. Faltam de 50 a 102 caracteres. A causa não é do ator, é a pauta cheia.
- *Pacote novo, AQ — a pauta que cabe* (duas etapas escritas num ramo à parte, `867d5a2` e `0a129fd`, **ainda não provadas**). A etapa 1 é um instrumento em Node (`testes/medir-o-corte-da-pauta.mjs`, sobre `pauta.js#oCorteDaPauta`) que diz o que a pauta cortou. A medida de 96 turnos calmos, em 32 estados: gasto médio 1373 de 1400; o NÃO PODE ocupa 667 caracteres por turno; **o coração da história ficou de fora em 42 de 42 turnos**, o rumo em 45 de 96, o fecho em 39 de 96. A etapa 2 tira três repetições (a mão dita em A MÃO e em NÃO PODE; a mesma pessoa em EM CENA e na lista da cena; o ausente dito em duas linhas). Não basta: na Torre o espaço que sobra é tomado pelo veto seguinte da fila, que antes era cortado.
- *O que decido para a etapa seguinte:* a pauta passa a ter duas partes com orçamento próprio, a da lei (vetos e fatos, que continua com o teto de hoje) e a da história (rumo, fecho, coração e a jogada de quem age), para que a fila de vetos não possa mais calar a direção da cena. O motivo é a medida acima. Sai de tabela, desfaz-se num commit, e o maior pedido medido (77 mil) tem folga para isso no teto de 82 mil. Prova-se pelo instrumento e por uma sessão jogada.
- *A conferência não rodou inteira, e isto se diz.* A máquina (6 GB de memória) estava com um programa da pessoa segurando 3,6 GB; o disco C: chegou a 0 MB livres no meio de uma bancada, que deu 1 de 18 com 17 erros de navegador sem resposta (repetida, 18 de 18). Parei a conferência longa e rodei as bancadas que este passo toca. Dezenove bancadas, 253 de 253 frases: dívidas, uma cobrança, o que sai da mão, homônimos, destino e destino em trânsito, a pauta que não se contradiz, presença e presença na troca, a carta do sistema, o guardião, ir e fazer, a gente no lugar, a cena e o achado, a cena de agora, a porta do lugar, a pauta cheia, o mundo da Torre e a figura. As outras 24 bancadas sem IA ficam para quando a máquina tiver memória e disco; o que elas guardam (compra, posse, decisão, quest, confronto) não é tocado por este passo.

**A prova.** Build limpo; `npm test` 640 de 640 suítes e 36 de 36 varredores; as 58 suítes do lote; `sala.mjs` todo verde (176 conferências, 12 delas a nova).

**O portão da 33.ª sessão:** a prosa não põe na cena quem o bloco diz estar em outro lugar (o Balcão do Degrau); o epíteto não vira outro ser; a pergunta digitada na Sala dá a resposta da clicada.

## 14/12 · o décimo primeiro passo do lote: nomes iguais na pauta, a Sala que sabe o que a tela mostra, a entrega que se confirma e uma cobrança por frase · commits 1cfcd15 · e85799d · fd94d33 · 6c18100

Quem rege (Fable), manual, com quatro mãos em Opus (AN, SM4, AM, AO), nunca mais de duas ao mesmo tempo, cada uma em worktree próprio. A 31.ª sessão (`mente/lancamento/mestre-vivo-sessao-31.md`, v9.699) valeu em cinco dos seis pontos do portão e mostrou duas coisas: um defeito que o próprio décimo passo trouxe (a conferência da pauta lia gente como texto) e uma Sala do Mestre segura e fraca (11 de 26 perguntas sem resposta para o que a tela mostra). O plano está em `mente/lancamento/lote-da-21a.md`, «O décimo primeiro passo». O quarto pacote (AO) não estava no plano: nasceu da bancada do terceiro.

- **AN — pessoa é identidade também na conferência da pauta** (`src/a-pauta-que-nao-se-contradiz.js`, `src/quem-esta-aqui.js`, `src/motor/pauta-do-turno.js`, `src/App.jsx` só em `presencaParaAPauta`; suíte nova `teste-pessoa-e-identidade-na-pauta`, 39 casos e as 256 partições de oito nomes; bancada nova `frases-de-homonimos`, 13 frases na Torre e nas terras abertas, com três estados feitos por script): com «Ivarr» e «Ivarr da Urze» no mesmo andar, a conferência cortava o nome de quem estava presente, e a lista do lugar cortava o guardião para caber. Um trecho da pauta passa a pertencer à pessoa do nome mais longo; as listas são lidas item a item, e o item sai inteiro ou não é tocado; homônimos exatos em lados opostos ficam como dúvida, e não como corte. O guardião e quem o chip «Em cena» mostra nunca são o item cortado: sai primeiro quem não tem essa marca. A bancada nova dava 6 de 13 antes e 13 de 13 depois; o pior caso da pauta continua em 1382 de 1400.
- **SM4 — a Sala do Mestre sabe o que a tela mostra** (`src/a-sala-do-mestre.js`, `src/App.jsx` em `mesaDaSalaAgora`, `testes/teste-a-sala-do-mestre.mjs` de 421 para 522 provas, `testes/bancada-da-troca/sala.mjs` com 128 conferências): a Sala passa a responder pela regra do jogo lida das tabelas (vantagem, margem, descanso, proficiência, o passivo; e «Este jogo não tem essa regra» quando não tem), pela lei que fecha a passagem (o guardião pelo nome), pelo cartão aberto na mesa (a chance, a perícia, o preço de falhar), pela viagem (quanto falta e as saídas, que antes listavam o próprio lugar) e pelos números da ficha do herói e do companheiro. A leitura separa pedir informação de agir pela estrutura da frase, e nenhuma família de pergunta abre vazia. Todas as fontes novas entram por `FONTES_DA_SALA`; o segredo continua de fora por construção.
- **AM — o que sai da mão se confirma** (`src/motor/o-que-sai-da-mao.js`, novo; `src/motor/uma-porta-so.js`, `src/motor/a-proposta-da-frase.js`, `src/o-ouvido.js`, `src/App.jsx` com `emLuta` nas duas chamadas da porta única; suíte nova `teste-o-que-sai-da-mao-se-confirma`, 79 provas; bancada nova `frases-do-que-sai-da-mao`, 18 frases na cidade e nas terras abertas): é o pedido da pessoa de 12/12. A entrega de moeda ou item por frase (dar, emprestar, devolver, pagar) abre o cartão de proposta que já existia quando o sistema completou algum termo: quem recebe veio de pronome, papel ou nome repetido; a coisa veio por nome aproximado; a quantia não foi dita; ou o valor passa do limite da tabela. Dita inteira, com um candidato só e valor pequeno, segue direto. Nunca na luta, nunca com adversário na cena, nunca pelo dado nem pelo botão, e nunca duas vezes para a mesma ação. «Reescrever» devolve a frase: o relógio não anda, o Narrador não é chamado e o save não é gravado. De passagem: `escolherLeitura` pegava a primeira leitura «minha» mesmo quando outra batia o nome inteiro («o anel de prata» virava o Anel de cobre).
- **AO — uma frase, uma cobrança** (`src/motor/uma-frase-uma-cobranca.js`, novo; `src/quadro-da-quest.js`, `src/App.jsx`; suíte nova `teste-uma-frase-uma-cobranca`, 52 provas; bancada nova `frases-de-uma-cobranca`, 11 frases em três mundos): a bancada do AM mostrou «Dou cinco moedas ao Varek» tirando ◉ 15 da bolsa, com a linha da entrega dizendo um saldo que a ficha não tinha. Duas portas cobravam a mesma frase: o gesto sem dado do quadro da quest («pagar a quem sabe») cobrava o custo do caminho por conta própria, e a porta única aplicava a entrega logo depois. O desconto que impedia isso vinha da proposta da frase, que com o Mestre vivo já não cobra, e valia sempre zero. **Está no ar desde antes da v9.699**, e em 21/11 tinha sido remendado por forma de frase. Agora a moeda que sai por frase tem um dono só: quando o ouvido leu troca, a porta única aplica e entrega ao gesto o que saiu (quanto, a quem pelo id); pagou o custo, a carta vira sem cobrar de novo; pagou menos, vale `PAGAR_A_MENOS`; cartão, pergunta ou recusa, nada sai e nenhuma carta vira antes do clique. A pessoa da carta casa por id ou nome inteiro: «Pago trinta ao Varek Barba-Ruiva» virava a carta do vilão Varek da Foz pelo primeiro nome. A bancada nova dava 4 de 11 antes (sete frases com duas cobranças) e 11 de 11 depois.

**Decisões médias e pesadas, com o motivo:**

1. **O limite da entrega direta é ◉ 10, em tabela** (`O_QUE_SAI_DA_MAO.limite`; AM). É o que a escala do cenário diz que sustenta um pobre por uma semana e é o preço de um item sem raridade; a suíte lê o valor de volta da escala. Abaixo disso, pedir confirmação de uma frase dita inteira seria o «óbvio demais» que a pessoa mandou não confirmar.
2. **A confirmação nasce de como o ouvido achou cada termo, e não do verbo** (AM). A regra é «o sistema completou a frase», lida das marcas de leitura. É o que a pessoa pediu («até pra não ter erro de interpretação do sistema») sem uma lista de frases.
3. **A v9.700 esperou o AO.** O defeito era antigo e subir sem ele não piorava nada, mas é moeda saindo da ficha sem o jogador pedir, que é o portão do beta de 01/12, e o AM leva mais gente a dar moeda por frase. Custou uma tarde.
4. **Quando a frase paga sem dizer quanto, a dona é a porta única, e ela pergunta a quantia** (AO). O gesto cobrava o custo do caminho calado; agora nada sai antes de o valor estar dito.
5. **O remendo de 21/11 fica** (`aPortaDaMoeda`), só no caminho em que a frase não foi lida como troca ou o Mestre vivo está desligado. Ali ainda é ele que separa a compra do «pagar a quem sabe».
6. **A conferência parou duas vezes no meio, por decisão de quem rege.** A primeira para integrar o AM e conferir uma vez só; a segunda para dar a máquina aos dois agentes que esperavam a prova (6 GB de RAM, um processo pesado por vez). O que vale é a terceira, inteira, sobre a árvore final.
7. **Asserções movidas, com o motivo ao lado:** duas no `teste-a-sala-do-mestre` (SM4); cinco no `teste-mestre-vivo-sessao-16` e nove frases em três bancadas (AM: entregas que agora abrem cartão); três âncoras de assinatura (AO); e, por quem rege, a preparação da D10 em `frases-das-dividas` ganhou «[confirmar]» (emprestar ◉ 20 agora abre cartão, e sem o clique o empréstimo não acontecia).

**A lição:** a bancada do AM pôs uma entrega de moeda num lugar com quest em curso, e foi a primeira a fazê-lo. As bancadas da troca rodavam na cidade sem carta de quest à vista, e as da quest não davam moeda por frase. Duas portas certas sozinhas, erradas juntas: é a lição de 22/11 (a suíte da peça não mede o jogo) outra vez, e por isso a catraca nova lê a fiação e a bancada nova mistura os dois.

**A conferência da árvore integrada:** Conferência da árvore com os quatro pacotes (b21, madrugada e manhã de 14/12, sobre 6c18100): build limpo; 58 de 58 suítes da conferência verdes; 44 de 44 bancadas em 100%, 697 de 697 frases. Na primeira passada foram 42 de 44: «frases-das-dividas» (0 de 10) e «frases-novas» (0 de 50) caíram por instrumento (a página não leu o localStorage com a máquina disputada pelo npm test de um agente) e, repetidas sozinhas, deram 10 de 10 e 50 de 50; a D10 das dívidas passou com a preparação revista (o empréstimo de ◉ 20 agora se confirma). A prova da Sala (sala.mjs) caía sempre com «a mesa não abriu em 120 s», mesmo sozinha e com a máquina parada: medido, o servidor recém-ligado mostra o menu aos 88 s e o campo aos 180 s. A espera da mesa passou de dois para cinco minutos (motorista.mjs, A_ESPERA_DA_MESA, com o motivo escrito) e a prova fechou toda verde, nos dois mundos e nos quatro estados do SM4, sem nenhum pedido sair de 127.0.0.1. Lição de processo: com 6 GB, um processo pesado por vez; a trava «ocupada» nasceu neste passo e os agentes esperam por ela.

**O que ficou, relatado pelas mãos e não consertado:**

- **Nomes iguais, em outras portas** (AN): o filtro da secção de gente em `src/motor/pauta-do-turno.js` ainda casa por começo de nome (a conferência apanha depois); «Pergunto ao Ivarr…» na Última Brasa responde «Ivarr da Urze não está aqui», achando o homônimo de outro lugar pelo primeiro nome; a secção EM CENA ainda encolhe sob o teto e pode ficar sem alguém do chip, que continua em «aqui estão só».
- **A Sala** (SM4): o recapitular cru não coube (o pedido leve está em 2400 de 2400); o ouvido não reconhece como jogada «Escondo-me atrás do muro» nem «Dou uma moeda ao mendigo», e a Sala os trata como pergunta; a luta e as larguras entre 768 e 1179 continuam sem desenho.
- **A entrega** (AM): com duas poções iguais na mochila, a ficha bate e a linha ainda não diz qual saiu; «dou duas tochas» com duas «Tocha» diz «Tocha agora é de…» sem dizer quantas; o frasco bebido por frase é aplicado direto (é uso, e não entrega).
- **A cobrança** (AO): o gesto agora sai da transação e não do verbo, então qualquer moeda dada à pessoa da carta, no valor do caminho, vira a carta dela, mesmo dada por outro motivo (quitar uma dívida, por exemplo); a coincidência entre o preço de uma carta virada pelo dado e uma troca da mesma frase ficou descrita e não reproduzida.
- **O instrumento:** a causa de `sala.mjs` cair quando roda logo atrás de uma bancada continua sem ser achada (roda com oito segundos de folga).

**Para a pessoa:** o pedido de 12/12 (confirmar antes o que tem consequência e o sistema interpretou) fica completo com o AM. A fiação do ator (AT2, commit 55bd235 num ramo à parte) não sobe nesta: está provada na suíte (128 casos), mas nos três saves reais da bancada nenhuma jogada chegou ao Narrador (11 turnos quiseram agir, 0 couberam: a pauta já está em 1330 a 1358 de 1400 e o fato era cortado na prio 3). Decisão de quem rege, entregue a um agente novo (AT2b): a jogada substitui a descrição parada da mesma pessoa (QUEM É), ganha prioridade própria no corte, e nunca tira veto, fato nem a ordem do turno (se tiraria, cede). Meta medida: chegar ao Narrador em pelo menos metade dos turnos em que alguém quis agir.

## 13/12 · o décimo passo do lote, o ator em código e a Sala do Mestre · commits 3b4b7e0 · cbf8b1a · 127fb2a · b56610a · 42a68d2 · 55f27e9

Quem rege (Fable), manual, com mãos em Opus (AL, AK, AT1, SM2, SM3) e uma em Fable para a forma (SM1), nunca mais de duas ao mesmo tempo, cada uma em worktree próprio. A 30.ª sessão (`mente/lancamento/mestre-vivo-sessao-30.md`, v9.698) fechou as cinco falhas da 29.ª, e o que sobrou não era da ficha: era a pauta entregue ao Narrador, que se contradizia ou se calava. No mesmo intervalo a pessoa pediu duas coisas novas (12/12): um ator em código para cada personagem com ficha, e uma conversa com o Mestre fora da cena (`mente/lancamento/os-atores-e-a-sala-do-mestre.md`). Este bloco fecha as três frentes de uma vez, porque sobem juntas.

- **AL — a porta do lugar responde em todo estado de lugar** (`src/motor/a-porta-do-lugar.js`, `src/descanso.js`, `src/viagem.js`, `src/motor/preludio-do-turno.js`, `src/motor/uma-porta-so.js`, `src/App.jsx`): o destino dito no meio da estrada não punha nada na tela, e a prosa narrava a chegada. Em trânsito a ida passa a ser recusada na tela com as saídas ditas (seguir, voltar, acampar), e a outra ação da frase fica para depois; a chegada espera o encontro da estrada antes de acontecer; e pedir pouso a alguém pelo nome é pedir pouso (`oPousoDaFrase`), e não uma troca. A bancada nova (`frases-do-destino-em-transito`, 17 frases em três estados) dava 7 de 17 antes e 17 de 17 depois. Achado no caminho e corrigido: na subida da Torre, «corro até o templo» levava a uma capela do andar de baixo.
- **AK — a pauta de um turno não se contradiz** (`src/a-pauta-que-nao-se-contradiz.js`, novo; `src/motor/pauta-do-turno.js`, `src/quem-esta-aqui.js`, `src/agressao.js`, `src/o-veredito-da-troca.js`, `src/a-luta-que-a-lei-abre.js`, `src/a-quest-manda.js`, `src/motor/a-pessoa-do-passo.js`, `src/App.jsx`, a bancada e o julgador): na partida a pauta dava as mesmas pessoas como presentes e ausentes; a pergunta «contra quem?» punha à frente quem estava em outro lugar; o preço ia à pauta junto com a recusa da venda; e o guardião do andar não tinha lugar nela. A lista de gente passa a pertencer ao lugar em que foi feita; o leitor da agressão recebe a presença única; a recusa da venda leva a coisa adiante e nenhum preço dela chega ao Narrador; o guardião entra em «quem está aqui»; e quem falou no passo recém-cumprido continua na cena. Por cima disso, `aConferenciaDaPauta` roda no fim de `aPautaDoTurno` (só tira ou corrige texto, nunca acrescenta) e a bancada confere a pauta de todo turno de todo caso. Rodada sozinha sobre o que estava no ar, a conferência achou **118 contradições em 67 casos de 15 bancadas**; depois, zero. A bancada nova (`frases-da-pauta-que-nao-se-contradiz`, 15 frases) dava 7 de 15 antes e 15 de 15 depois.
- **AT1 — o ator em código** (`src/o-ator.js`, `testes/teste-o-ator.mjs`; `src/antagonista.js` só passa a usar o sorteio por peso comum): quem tem ficha passa a ter o que sabe (viu, ouviu, boato, com a fonte e o dia), um objetivo tirado de tabela (onze) e uma jogada por vez (treze, cada uma com a porta por onde o sistema a julga). Tudo por tabela e semente, sem IA e sem custo novo. É módulo puro: **ainda não está ligado ao turno**, e quem joga não vê diferença nesta versão. Em três sementes (72 atores), todos saíram com objetivo e com pelo menos uma jogada além de calar.
- **SM1 — a forma da Sala do Mestre** (Figma, página «11 · Sala do Mestre»; `mente/formas.md`, secção «SM»; 14 imagens em `mente/figma/SM1-*.png`): a porta é um bilhete com «?» junto ao escudo; a folha abre ao lado da narração, que continua à vista; a tela diz «FORA DA CENA / COM O MESTRE» e a saída é «Voltar à cena»; seis atalhos e sete tipos de bilhete do Mestre.
- **SM2 — o motor da Sala** (`src/a-sala-do-mestre.js`, `testes/teste-a-sala-do-mestre.mjs`, 421 provas): o Mestre responde pelo que o herói sabe. A mesa da Sala só grava os campos de uma tabela de fontes (`FONTES_DA_SALA`), e o segredo fica de fora por construção; a pergunta que é jogada («ataco», «compro») volta com o bilhete «isto é jogada, diga na cena»; a pergunta livre vira um pedido leve de no máximo 2.400 caracteres.
- **SM3 — a Sala na mesa** (`src/painel-sala-do-mestre.jsx`, novo; `src/App.jsx`, `src/estado.js`, `src/guardado.js`, `src/estilo.js`, `src/ui.jsx`, `painel-escudo.jsx`, `painel-lance.jsx`, `testes/bancada-da-troca/sala.mjs`): o painel, a fiação, o save e a prova de que a Sala só lê. Com a Sala aberta, `agir` e o dado recusam; a porta some na luta. A pergunta livre vai pela fila leve que já existia (mesmo teto global); sem crédito ou no teto, cai o bilhete das notas; com queda ou vinte segundos, «não ouviu».

**Decisões médias e pesadas, com o motivo:**

1. **A conferência da pauta só tira** (AK; pesado de motor, dentro da liberdade da Fase MM). Uma conferência que reescrevesse a pauta seria um segundo autor dela. Ela remove o lado que o fato do turno nega e nunca soma secção; por isso o pior caso continua em 1382 de 1400.
2. **Em trânsito a ida é recusada, e não enfileirada** (AL). Guardar o destino para depois da chegada seria o sistema fazer algo que não foi jogado naquele turno. A tela diz as saídas e o jogador escolhe.
3. **O ator sobe sem fiação** (AT1). O módulo está provado e não é lido pelo jogo; fica na lista de espera da catraca de ligação até a AT2. Subir agora não muda nada para quem joga, e deixa a fiação partir do que está no ar.
4. **A Sala sobe junto com o décimo passo.** A conversa é campo novo de save (`salaDoMestre`), aditivo e ignorado pela versão antiga; a pergunta livre gasta da fila leve que já tem teto. Um commit revertido tira a Sala.
5. **A conversa da Sala não entra no pedido do turno.** Conferido: nos 65 campos do pedido não há nenhum da Sala, e o pedido do turno seguinte sai igual letra a letra com ou sem conversa (71.853 caracteres na cidade, 71.831 na Torre).
6. **Decididas pelo vizinho na tela, sem voltar ao Figma** (SM3): o contorno do bilhete, a mão de perguntas que recolhe depois da pergunta, o cabeçalho do celular em duas linhas, e a conversa só ir ao disco no autosave seguinte. A luta e as larguras entre 768 e 1179 não foram desenhadas; nelas a porta não aparece ou segue a forma do computador.
7. **Asserções movidas, com o motivo ao lado:** em quatro suítes do AK (prendiam o texto de linhas que o pacote muda de propósito) e uma guarda a mais em `teste-mestre-vivo-fiacao` (19 para 20).

**A lição da 30.ª, aplicada:** a bancada conferia a ficha e o save em todo turno, e ninguém conferia a pauta. Agora confere, em todo turno de todo caso, como o save entrou no oitavo passo.

**A conferência da árvore integrada:** Na árvore integrada: build limpo, 43 suítes e catracas do lote verdes, e **41 bancadas sem IA em 100% (655 frases)**, todas conferindo a ficha, o save contra a tela e, desde este passo, a pauta de cada turno contra ela mesma; mais a prova de que a Sala só lê, nos dois mundos, sem falha. **Não fecharam na primeira volta, e a causa era o instrumento:** 34 bancadas deram 100% de primeira (648 de 655 frases) e sete perderam uma frase cada, sempre a primeira depois de abrir o jogo, com «não enviou: sem campo». Cada bancada sobe um servidor novo, a primeira abertura do jogo nele passou dos 30 segundos que o motorista esperava, e ele seguia calado. O motorista passa a esperar dois minutos e a dizer «a mesa não abriu» (`testes/bancada-da-troca/motorista.mjs`); repetidas sozinhas, as sete deram 100%. A prova da Sala caiu duas vezes quando partiu logo atrás de uma bancada (a mesa não abriu) e passou sem falha rodada sozinha; a causa dessa não foi achada, e a suspeita é a porta do servidor ainda ocupada pela bancada anterior. A primeira conferência da noite caiu no meio com a sessão do aplicativo, e foi refeita destacada dela. Os seis commits entraram sem conflito. A pauta do pior caso medida na suíte está em 1382 de 1400, igual a antes do passo.

**O que ficou, relatado pelas mãos e não consertado:** em trânsito, a linha da quest («⚑ Chegar à margem…») aparece depois de frase sem relação, e «Compro um odre» responde que não há ninguém para isso sem dizer as saídas; pedir pouso com o nome de quem hospeda em minúscula abre o cartão de dormir sem checar se a pessoa está; o registro trata uma banca sem cidade como do Andar 2; a contagem de presença do Intérprete no prelúdio continua separada (a saída é filtrada na pauta); se um módulo dono passar a devolver segredo num campo que a Sala lê, ele vaza (a Sala confia na tabela de fontes); uma de seis rodadas da prova «só lê» na Torre diferiu em um caractere, sem causa achada; e o varredor de emoji avisa que o teto dele pode baixar. Só na suíte, e não na bancada: as saídas da volta e do acampamento, o encontro antes da chegada (AL), e quem falou no passo cumprido e o filtro do leitor da agressão (AK).

**Para a pessoa, pedido em 12/12 e ainda não feito:** a confirmação antes de toda ação com consequência que o sistema interpretou. O cartão já cobre viagem, passo na cidade, sono, compra, levar alguém, agressão e a decisão final da quest; falta a entrega de moeda ou item por frase, que hoje é aplicada direto. É o pacote AM, o próximo, junto com a fiação do ator (AT2).

## 08/12 · o nono passo do lote: a presença é uma só também na troca, e todo destino dito acaba na tela · commits 7279db8 · d481897

Quem rege (Fable), manual, com duas mãos em Opus ao mesmo tempo, cada uma em worktree próprio. A 29.ª sessão (`mente/lancamento/mestre-vivo-sessao-29.md`, v9.697, duas campanhas, 18 jogadas, US$ 0,09) fechou ao vivo o oitavo passo e partiu o portão em dois: **passou em terras abertas** (oito jogadas sem defeito) e **não passou na Torre**, por duas classes.

- **AI — a presença é uma só, também na troca** (`src/quem-esta-aqui.js`, `src/motor/a-cena-do-ouvido.js`, `src/motor/uma-porta-so.js`, `src/motor/quests-do-turno.js`, `src/motor/pauta-do-turno.js`, `src/cena.js`, `src/o-confronto-da-quest.js`, `src/App.jsx`): «Peço a Freya um quarto» respondia «Freya não está aqui» com o chip «Em cena: Freya» na tela. O chip lê a lista de fichas do Mestre; a presença do turno lia `emCenaRef`, vazia logo depois de carregar um save e um turno atrás no resto do tempo, e a porta do lugar e a oferta a quem não está calculavam ausência cada uma por si. Fica uma lista só (`aListaQueATelaMostra`), lida pelo chip e por toda porta, e a catraca `check-a-presenca-unica` quebra se uma porta nova calcular ausência sozinha. A fera entregue numa quest constava como presente em outro andar porque o registro guardava o covil sem a cidade, e a Torre repete os nomes de lugar em todo andar: o registro passa a levar a cidade, provado nas 14 etapas da biblioteca que põem alguém num lugar. O nome de lugar deixa de ser lido como pessoa. A bancada nova dava 10 de 16 antes e 16 de 16 depois.
- **AJ — todo destino dito acaba na tela, e o quadro diz onde a quest está** (`src/motor/a-porta-do-lugar.js`, `src/a-luta-que-a-lei-abre.js`, `src/a-frase-do-sistema.js`, `src/agressao.js`, `src/livro-de-factos.js`, `src/onde-esta-o-passo.js`, `src/App.jsx`): «Vou até o mercado e compro um pão» num andar sem mercado não punha nada na tela; o aviso ia só ao Narrador, e a prosa narrava a compra. A porta do lugar passa a ler o tipo de lugar dito e responde de três formas: o cartão de ir, quando existe; «há quem venda aqui mesmo», com a outra ação andando no mesmo turno; ou a recusa na tela com «isto não aconteceu», e a outra ação «fica para depois». Uma ida recusada fecha também a porta da troca e a da bolsa para a outra ação (antes, o mapa ganhava preço e a farinha ganhava «ninguém vende» num lugar aonde o herói nunca chegou). A ida passa na frente da luta que a lei abre («volto para lá e enfrento Kolvar» dá o cartão de ir, com a luta para depois); ir **até** o inimigo continua sendo lutar. O quadro da quest diz onde o passo está e a que distância (andares na Torre, dias de estrada em terras abertas). O reenvio de uma frase decidida leva a ficha dela. O ataque por pronome não mira quem já caiu; sem ninguém de pé, a tela pergunta «Contra quem?». A bancada nova dava 6 de 18 antes e 18 de 18 depois, em três estados.

**Decisões médias e pesadas, com o motivo:**

1. **A tela é a régua da presença** (AI; pesado de motor, dentro da liberdade da Fase MM). Entre a lista que o jogador vê e a que o turno calculava, vale a que ele vê: nenhuma porta dá como ausente quem está no chip. O contrário (corrigir o chip pelo turno) deixaria a tela mentir por um turno a cada save carregado.
2. **«Dou uma moeda.» sem destinatário não se reproduziu** (AI3). Em HEAD a pergunta não tirava nada. Entrou uma guarda por construção (a porta única tira o veredito e o efeito de todo resultado que acaba em pergunta), provada só na suíte.
3. **O quadro diz onde; as quests não mudam de lugar** (AJ3). A espinha da Torre continua pondo as quests a vinte andares uma da outra: mudar isso muda o que o jogador vive e é da pessoa. O que entrou foi a tela deixar de esconder a distância.
4. **A luta que não se parte da ida continua abrindo** (AJ2). Quando a frase não se corta em duas ações, a luta abre como antes: perder a ida é menos grave que a luta sumir calada.
5. **Um caso saiu da bancada em vez de ser feito passar** (AJ): «desafio Kolvar para um duelo» não é lido como luta por nenhum dos dois leitores. Fica relatado; pôr o verbo seria regra por palavra.
6. **Asserções movidas, com o motivo ao lado:** duas em `teste-uma-presenca-so` (prendiam o texto das duas linhas que o AI muda de propósito), duas em `teste-a-quest-ate-o-fim` e `teste-sessao-9-bolsa`, e uma linha de import partida para `teste-bq2-app`.

**A lição da 29.ª, aplicada:** as bancadas do lote provavam bem o mundo em que a classe tinha aparecido. Cada pacote deste passo provou a classe em estados de formas diferentes (Torre no Andar 2, Torre com o guardião, terras abertas), e os dois estados novos da Torre nascem de um script, não de um save copiado.

**A conferência da árvore integrada:** Na árvore integrada: build limpo, 36 suítes e catracas do lote verdes, e **39 bancadas sem IA em 100% (623 frases)**, todas conferindo a ficha a cada turno e o save contra a tela. Fecharam na primeira volta, com a máquina livre; desta vez a conferência rodou todas as bancadas da pasta (as oito que ficavam de fora das voltas anteriores entraram, mais as duas novas), menos a de frases inéditas, que ninguém olha. Os dois commits entraram sem conflito. A pauta do pior caso medida na suíte está em 1371 de 1400 (o plano dizia 1366; o número de antes do passo já era 1371).

**O que ficou, relatado pelas mãos e não consertado:** o chip de um estado de bancada ainda mostra uma personagem derrotada que a presença já deixa de fora; uma fera aparece entre as opções de «a quem?»; «desafio Kolvar para um duelo» não é lido como luta; «parto para cima dele» é luta para a porta e não para o leitor da luta, e por isso não abre o guardião; «forja» não acha a banca que se chama «A Bigorna de Sal»; «vou até a torre» de dentro da Torre seria recusado. A linha do quadro (AJ3), o reenvio (AJ4), a guarda da pergunta (AI3) e a biblioteca inteira do AI2 estão provados na suíte, e não na bancada.


## Os ciclos anteriores

Os 59 ciclos mais antigos estão em `mente/arquivo/diario-antigo.md`,
inteiros. Saíram daqui porque a mente lê este arquivo ao começar todo
ciclo, e o que ela precisa é do que aconteceu ontem — o resto é consulta.
