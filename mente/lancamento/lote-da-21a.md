# O lote da 21.ª sessão — o que o sistema não fez, a prosa não faz (02/12/2026)

**A ordem da pessoa (02/12):** *«Vamos corrigir tudo o que for possível agora, organize um plano e corrija
tudo pela raiz, não apenas o acontecido, mas a causa, crie sistemas para isso se necessário, organize os
agentes de code em opus assim como já fazemos.»*

A fonte é `mestre-vivo-sessao-21.md` (47 turnos, v9.688). Os convites esperam por este lote.

## A causa, dita uma vez

A troca tem **uma porta só** desde 23/11: toda frase de troca acaba em *aplicada*, *cartão* ou *recusa dita*
(linha na tela + fato de ferro ao Narrador). **Nenhuma outra família da frase tem isso.** Mover-se, falar
com quem está longe, levar alguém, descansar, resolver um confronto por conversa: quando o sistema não
executa, ele se cala, e o Narrador preenche o vazio. As nove classes da 21.ª são esta causa em nove lugares.

A lei que o lote instala, para toda família que muda o mundo:

> **Toda frase acaba em uma de três coisas: o sistema fez (e diz o fato), o sistema propõe (o cartão), ou
> o sistema recusa (a linha na tela e o «isto não aconteceu» de ferro na pauta). Nunca o silêncio.**

E a rede por baixo, para o que nenhuma porta previu: **o balanço do turno** compara o que a frase pediu com
o que o estado mostra, e o que não aconteceu vai dito ao Narrador e conferido na prosa.

## Os pacotes

Cada pacote é de um agente Opus novo, em worktree próprio, no máximo dois ao mesmo tempo. Módulo puro +
fiação em `calou` + suíte + casos **que não são os da sessão** + bancada sem IA quando a fiação é do turno.
Nenhuma regra por palavra, verbo, nome ou frase. Nenhuma chamada nova de IA. Nenhuma tela de forma nova
(o cartão de proposta, a bandeja e as linhas do sistema já existem). Nenhum campo de save existente muda.

| onda | pacote | as classes da 21.ª | o sistema que nasce ou cresce |
|---|---|---|---|
| 1 | **A — a porta do lugar** | 1 (ir, voltar), 2, 8 | a frase que move tem um leitor e três saídas: cidade por inferência vira cartão, meia-volta na estrada vira «Voltar» com o preço, descanso por frase vira o cartão do acampamento, e o que não dá para fazer é recusa dita |
| 1 | **B — o balanço do turno** | 1 (falar com ausente, levar alguém, agir sem efeito), 3 | a rede: o que a frase pediu contra o que o estado mostra; secção de ferro «não aconteceu»; o paradeiro de quem o sistema conhece é fato (ou «ninguém aqui sabe»); a poda da prosa conhece a gente da quest de outra cidade e a chegada que não houve |
| 2 | **C — a gente da quest** | 7, 9, o molde que vaza | escolta com indicação e que fecha na entrega; o escoltado acompanha (não vira recruta com classe); oferta de uma pessoa só onde ela está; prazo vencido tem consequência ou não é dito; a criatura do molde na escala da quest; dois nomes iguais no mesmo envelope |
| 2 | **D — a resolução à vista** | 5, a terceira via | toda escolha que o sistema resolve com sorte mostra o dado na bandeja e vai ao «ACABOU DE» (tabela inteira, escolha × desfecho, provada); a terceira via escrita resolve pelo sistema ou a carta não a promete; a bandeja não diz «passou» onde a mensagem diz «por um fio»; a narração dupla na chegada |
| 3 | **E — a luta e o descanso dizem a verdade** | 6 | a habilidade marcada entra no golpe da grade (uma fonte só); o alcance da arma de longe sai de tabela; o descanso longo cura o grupo ou diz o que curou; cada avanço diz o tempo e avisa a exaustão antes do clique; inimigo de osso não fica «desacordado» |
| 3 | **F — a troca que a prosa não entrega, e a voz** | 4, os incômodos de texto | o preço é fato sempre que a frase nomeia o que está à venda aqui; a compra negada não é entregue (conferente); a linha de reposição não fica solta; a linha de ambiente não se repete nem entra onde não vale; o epíteto e o ofício concordam com o gênero; comida servida é cobrada ou não é servida |

## A ordem e a prova

1. Onda 1 (A e B) → integro em `main` local → onda 2 (C e D) → onda 3 (E e F).
2. Prova em cópia limpa (`npm run build`, `npm test`), bump de `VERSAO` por quem sobe, subida pela guarda.
3. **Sessão jogada contra o portão do lote**, fora do trilho de propósito: a meia-volta, a cidade por
   descrição, a pessoa de longe, a escolta, o confronto por conversa, a compra regateada, a habilidade na
   grade. O portão: nenhuma ação narrada que o sistema não executou.

## O que entrou (03/12)

Os seis pacotes e um sétimo, **G — as pontas** (o que os agentes mediram e deixaram aberto), estão
integrados; cada um trouxe a suíte dele, os casos inéditos e a bancada sem IA. O que cada um fez, com os
arquivos, está no bloco de 03/12 de `mente/diario.md`. As bancadas no fecho: frases 98/98, balanço 13/13,
porta do lugar 19/19, resolução 12/12, preço 10/10, pontas 9/9. Pior caso da pauta: 1382 de 1400.

**O que só a sessão jogada prova:** o golpe da grade com a habilidade armada e o arco de longe (nenhum
teste em Node joga a grade de ponta a ponta); o passo da quest chegando à pergunta «o que eu faço agora?»
(os estados da bancada são anteriores às quests da biblioteca); o dado do «Falar» no confronto, cuja causa
exata na 21.ª não foi reproduzida.

**Para a pessoa decidir:** a terceira via escrita na **escolha final** da quest. Fazê-la valer pede gravar
uma opção nova no campo `escolhas` do save, que já existe, e isso um commit revertido não desfaz em quem já
salvou. Por enquanto a carta virada deixou de prometer.

## O segundo passo (03/12, depois da 22.ª sessão)

A 22.ª sessão (`mestre-vivo-sessao-22.md`, v9.689, 18 turnos) jogou o portão: dez classes valem ao vivo e
**o portão não passou**. Duas falhas são defeito novo do próprio lote (o balanço nega a gente da quest e o
próprio herói; linhas falsas num movimento confirmado), e quatro são furos que a bancada não mediu. Três
pacotes, dois de cada vez:

| pacote | as classes da 22.ª | o que fica |
|---|---|---|
| **H — o balanço conhece a quest** | R1, R1b, R1c, R2, R3 | o elenco da quest ativa é gente conhecida; herói e grupo nunca são candidatos; assunto não é interlocutor; o balanço mede depois de o passo aplicar, pelo sítio; uma linha por fato; a premissa da quest chega ao Narrador quando se pergunta por ela ou se fala com a gente dela; o passo que fecha entrega o que tinha para dizer |
| **I — a frase que a porta não lê** | R4, R5 | troca sem coisa e sem pessoa não é troca; o destino relativo se resolve pelo mapa e o movimento sem destino pergunta; o que está à venda em qualquer banca aberta (a carroça incluída) é uma fonte só, lida pelo painel e pelo ouvido; o regateio por frase chega ao «Pechinchar» |
| **J — o teto e os miúdos** | R6 e os miúdos | a régua do pior caso mede o que o jogo manda; a luta de conjurador com quatro inimigos cabe no teto; os miúdos da lista |

**A lição da bancada:** os estados gravados não tinham quest da biblioteca, e por isso nenhum dos dois
defeitos novos apareceu sem IA. O pacote H grava um estado de mundo novo com quest ativa e põe nele as
frases desta sessão e as irmãs delas.

**O que entrou do segundo passo (03/12):** os três pacotes estão integrados. As bancadas com H e I juntos:
quest 19/19, carroça 14/14, porta do lugar 27/27, balanço 13/13. O pior pedido inteiro, medido pelo
`oPedidoDoTurno` de verdade com doze inimigos e 47 mensagens, ia a 95,1 mil caracteres e fica em 81,1 mil
(a luta de cidade, a cena mais apertada, com cerca de 870 de folga); `TETO_DO_PEDIDO` é catraca. O que cada
pacote fez está no bloco «o segundo passo» de `mente/diario.md`. **O portão continua sendo a sessão jogada**,
agora com a quest inteira: o confronto e o dado do «Falar», a escolha final, a escolta que fecha na entrega,
a pechincha na cidade e na carroça, a noite na estrada.

## O terceiro passo (03/12, depois da 23.ª sessão)

A 23.ª sessão (`mestre-vivo-sessao-23.md`, v9.690, duas campanhas, 44 turnos) jogou a quest inteira pela primeira
vez. As oito classes da 22.ª valem, a quest termina e a ficha bate, e **o portão não passou**: a decisão, o
confronto e a escolta, que nunca tinham sido jogados até o fim, têm seis falhas graves. Três pacotes, dois de cada vez:

| pacote | as classes da 23.ª | o que fica |
|---|---|---|
| **K — a quest diz a verdade até o fim** | S4, S5, S6, S7, S11 | a frase que escolhe uma carta com outras palavras marca a carta, e a escolha aberta vai como fato de ferro; o ganho de uma escolha que é informação (um nome, um lugar, uma hora) é fato dado pelo sistema, sem veto que o contradiga; quem está à frente no confronto chega ao Narrador como pessoa; o que falta para o passo fechar está na tela e na pauta, sempre que há passo aberto; poupado não é morto |
| **L — quem acompanha anda junto** | S13, S16, S14, S15 | uma fonte só para «onde está a pessoa»: quem acompanha está onde o herói está, para o paradeiro, o balanço, a cena e a prosa; a frase de dois pedidos faz os dois ou diz o que não fez; o cartão de partir avisa quando o passo pede alguém junto; a narração da partida vem antes da estrada; «Do seu jeito» volta a valer no encontro da estrada, com catraca na bancada |
| **M — o conferente e os miúdos** | S2 e os miúdos | a coisa ou moeda que entra na mão do herói sem fato é cortada; os chips dizem o que há (gente em cena, quem vende); os rótulos não saem cortados; a linha do sistema entra depois da fala; os miúdos da lista |

**A lição desta sessão:** as bancadas mediram a frase e o passo de ouvir; a decisão, o confronto e a escolta só
tinham suíte da peça. Os pacotes K e L gravam estados de bancada na decisão aberta, no confronto e na estrada com
alguém acompanhando.

**O que entrou do terceiro passo (03/12):** os três pacotes e um quarto, **N — as sobras** (a ordem da luta que a
tela promete, sexo e raça da gente da quest, o papel que concorda, a conta que concorda, o andar da torre que não se
alcança, o «Seguir para» com o tempo). O K teve duas etapas: a primeira deixou cinco frases vermelhas na bancada
(a decisão dita com verbo de troca, a opção nomeada no encontro), e a segunda as fechou. As doze bancadas sem IA
na árvore integrada estão no bloco «o terceiro passo» de `mente/diario.md`. **O portão continua sendo a sessão
jogada**: a decisão por palavras próprias, o nome que a carta promete, quem está à frente no confronto, o que falta
para o passo, a escolta da frase composta até a entrega, a pechincha na carroça, a noite na estrada.

## O quarto passo (03/12, depois da 24.ª sessão)

A 24.ª sessão (`mestre-vivo-sessao-24.md`, v9.691, 18 turnos) jogou a quest inteira: o confronto por palavras
próprias, o dado, a escolta de dois pedidos e a recompensa valem ao vivo, e **o portão não passou**. A decisão
escrita com palavras próprias falhou duas vezes, e nas duas a prosa narrou a escolha como feita, contra o fato de
ferro. Três pacotes, dois de cada vez:

| pacote | as classes da 24.ª | o que fica |
|---|---|---|
| **P — a decisão é do sistema** | U1, U2 | com a decisão aberta, a frase que age sobre a gente ou a coisa das cartas vai às cartas antes de qualquer outra porta (troca, levar, mover): marca uma, ou pergunta qual, e não chega ao Narrador como ação; a pessoa dita pelo que é («a menina») é a pessoa do papel; a negação se mede contra o que a carta diz (a carta pode ser uma negação); substantivo que nomeia alguém da cena nunca é coisa de troca |
| **Q — a figura e o texto da gente** | U3, U4 e os nomes repetidos | uma fonte só para a semente do mundo (o save real não a guarda); quem está à frente no confronto chega dizendo o que é (bicho ou gente, sexo, raça); o texto da quest concorda com quem ocupa o papel, ou o papel escolhe pelo sexo; dois nomes iguais na mesma cidade não entram na mesma quest nem duas vezes no mesmo veto |
| **R — a pauta cabe o que importa** | U5 a U9 e os miúdos | «quem está aqui» dito uma vez; gente de outra cidade só quando a frase a cita; o passo aberto sempre chega, e uma vez só; o «ouvir» que fecha pela procura entrega a conversa; a estrada leva os vetos de gente e trabalho inventados; a frase só anda por cartão; a chegada diz uma coisa só; o que falta, curto e sem repetir |

**A lição desta sessão:** a bancada da decisão passava (13 de 13) com frases que não tinham negação, não chamavam
ninguém pelo que é e não usavam o verbo de outra porta. E a figura passava na suíte com a semente no estado, que o
save de verdade não tem. Os estados de bancada passam a sair de um save jogado, e as frases da decisão ganham as três
famílias que faltavam.

**O que entrou do quarto passo (04/12):** os três pacotes. Na conferência da árvore a bancada da decisão caiu um
caso (o veto «não é nenhum deles» cedeu a duas linhas novas do Q); o R fechou pela classe, com uma tabela das linhas
que não cedem no cortador da pauta, e tirou do «ACABOU DE» o nome que o herói ainda não conhece. As quinze bancadas
sem IA estão em 100% na árvore integrada (bloco «o quarto passo» de `mente/diario.md`). Um quarto pacote,
**S — as sobras**, entrou logo depois, na versão seguinte (`0bff2b0`): o nome escondido que ainda saía na linha
«EM CENA», o save da quest cumprida que saía com a ficha de antes do turno (sem a recompensa e com a pessoa entregue
ainda acompanhando), a linha do sistema antes da fala, o que falta cortado no meio, a espera até a noite. **O portão continua sendo a sessão jogada** (a 25.ª): a decisão por palavras próprias com negação, com a
pessoa dita pelo que é e com verbo de outra porta; sexo e raça da gente; o passo na pauta cheia; o «ouvir» pela
procura; a estrada sem gente inventada; andar só por cartão; a chegada; e o que a 24.ª não cobriu (carroça, noite ao
relento, luta, magia de área, celular).

## O quinto passo (04/12, depois da 25.ª sessão)

A 25.ª sessão (`mestre-vivo-sessao-25.md`, v9.693, 37 turnos, duas quests cumpridas) confirmou o quarto passo
inteiro: a decisão por palavras próprias valeu quatro vezes seguidas, e com ela a figura da gente, o passo na pauta
cheia, o nome escondido, o andar só por cartão e a chegada. **O portão não passou** por caminhos que nenhuma sessão
tinha andado (a carroça, a luta, a viagem de um dia, a segunda quest): quatro ações narradas que o sistema não
executou. Cinco pacotes, dois de cada vez, e os miúdos no fim:

| pacote | as classes da 25.ª | o que fica |
|---|---|---|
| **T — a mão e o preço dizem a verdade** | V1, V8 | a coisa que a frase quer **receber** nunca é lida como a coisa que o herói **dá** (o que não está na bolsa dele e está à venda na cena é compra, não escambo); quando o fato do turno é uma recusa, a prosa não pode fazer coisa nem moeda mudar de mão: o conferente corta, e não só na entrada; o preço na boca do NPC se confere também por extenso |
| **U — uma pessoa, um nome; a cena é de agora** | V2, V7, V11 | uma pessoa tem uma designação só por pedido, em todas as linhas e envelopes (a régua do nome escondido passa a valer também nos envelopes da luta, ou cede quando a mesa já mostra o nome); a luta que termina diz quem caiu e quem está de pé; a gente da cena é limpa quando o herói viaja, e o ouvido não responde «aqui» por quem ficou para trás; a figura de quem está à frente se deriva como a da gente do passo; o bordão é de quem o tem; morto sai das listas, dos vetos e das cartas |
| **V — andar e procurar** | V3, V5, V6 (a orla), V9 | lugar conhecido que fica em outra cidade vira cartão de partir, ou recusa com o motivo; o nome de uma cidade não casa com um lugar por palavra comum; a cidade onde o herói está não é destino; vocativo com pergunta é fala; «procurar» uma pessoa nomeada é paradeiro e caminho, não busca no chão; um cartão por movimento; «fora dos muros» e «sair da cidade» dizem a mesma coisa para a quest e para quem lê |
| **W — a quest sabe antes de narrar** | V4, V6 (a geografia) | o progresso da quest se confere depois do movimento e antes da pauta, e o passo que fecha no turno chega ao Narrador como fato (a conversa que a pessoa deve, a cena de fim, o prêmio); «conversou com X» exige dirigir-se a X, e não falar de X com outro; a falta nunca cita o que já foi feito; o passo do meio nasce no caminho entre a origem e o destino |
| **X — o confronto ouve o falar** | V10 | o casador das opções do confronto tem todas as famílias do que a mesa oferece, e o verbo principal ganha da circunstância; o rótulo do encontro bate com o dano que o inimigo anuncia; na luta, a fala de quem joga vem antes do dado |

**A lição desta sessão:** cada sessão que anda por um caminho novo acha a mesma falha num lugar novo, porque a
lei do lote (fez, propõe ou recusa; nunca o silêncio) está provada frase a frase nas bancadas e não está provada
**por porta**. O quinto passo fecha as portas que faltavam, e o W muda a ordem do turno: enquanto a quest for
conferida depois da narração, toda sessão terá um turno em que a prosa não sabe o que o sistema acabou de decidir.
E a recusa de ferro só vale se o conferente a fizer valer: uma linha que o Narrador pode desobedecer não é ferro.

**Os miúdos** (chips que não se limpam, o envelope «O passado volta» com quem o herói nunca conheceu, a economia
dos achados, «Pesado Rapieira», o feixe de tochas e o contador, o acampamento com o escoltado, o marco do
anoitecer, o «tu» que sobrou no acervo) vão num pacote final ou para `o-que-falta.md`.

**O que entrou do quinto passo (04/12):** os cinco pacotes, um depois do outro na mesma árvore (bloco «o quinto
passo» de `mente/diario.md`). Dos miúdos ficaram de fora o assento do escoltado à fogueira (mecânica nova), o custo
dito no cartão de dormir ao relento, o chip «mercador» depois de a carroça ir embora, as tochas compradas em loja e
a poda da mão fechada por estrutura. A pauta chegou a 1383 de 1400 nas bancadas: o próximo passo não soma linha sem
tirar outra.

**O portão continua sendo a sessão jogada** (a 26.ª): comprar por frase com o preço dito de três jeitos; a luta em
que o inimigo tem o nome escondido; ir por frase a um lugar de outra cidade; o passo que fecha por chegada; procurar
uma pessoa; falar no confronto; e o que a 25.ª não cobriu (magia de área, celular, o pedido perto do teto).

## O sexto passo (05/12, depois da 26.ª sessão)

A 26.ª (`mestre-vivo-sessao-26.md`) foi a primeira sessão sem ação narrada que o sistema não executou: as onze
classes do quinto passo valeram. O portão não passou por um defeito do sentido contrário (o sistema cumpriu uma
quest que não foi jogada) e por seis classes menores. Três pacotes; os dois primeiros ao mesmo tempo.

| pacote | as classes | o sistema que fica |
|---|---|---|
| **Y — a quest só se cumpre jogada** | Y1 | uma condição de passo só conta o que aconteceu **depois de a quest nascer**; o papel de fio que já caiu (morto ou vencido) não volta a ser escalado como se estivesse de pé: a quest nasce com quem ficou no lugar dele, ou não nasce; o texto da quest nunca põe um morto a agir. Provado para a biblioteca inteira, e não para a quest da sessão: nenhuma etapa de nenhuma quest fecha no nascimento, quaisquer que sejam os fatos anteriores sobre os papéis dela |
| **Z — o que o jogo mostra, o jogo conhece** | Y2, Y3, Y4, Y7 | o nome de uma banca que o mercado mostra é um destino que a porta do lugar conhece (propõe, ou diz onde fica); o pronome depois de uma pessoa nomeada chega à pessoa; a frase de dois pedidos (ir e trocar) abre o primeiro e guarda o segundo dito; o conferente corta pagamento dito sob recusa |
| **AA — uma lista de presentes, e o fato no turno certo** | Y5, Y6 e os miúdos | a pauta e o bloco «quem está em cena» leem a presença da mesma fonte, e quem a tela põe em cena nunca é dado como ausente; o que o jogador recolhe ou acha antes da prosa é fato do turno em que aconteceu; os números do mesmo movimento (cartão, relógio, tela, pauta) saem de uma conta só |

**A lição desta sessão:** as bancadas e as sessões provaram frase a frase que nada é narrado sem ser feito, e
nenhuma prova olhava o outro lado: **o que o sistema faz sem ninguém ter jogado**. Uma quest é desenhada sozinha
e provada sozinha; o defeito só existe quando duas se seguem na mesma campanha e dividem um papel. O sexto passo
prova a biblioteca **em sequência**, com os fatos que a quest anterior pode deixar.

**A pauta está em 1383 de 1400:** nenhum pacote soma linha sem tirar outra.

**O que entrou do sexto passo (05/12):** os três pacotes (bloco «o sexto passo» de `mente/diario.md`), com 22
bancadas em 100% na árvore integrada e a pauta no pior caso de volta a 1367. Ficaram de fora os números do mesmo
movimento que não batem entre si (cartão, relógio, tela, pauta), a compra «pelo preço de sempre» que vira teste
de Persuasão, o chip «Examinar» para um item só e a recompensa que repete o que o herói veste.

**O portão continua sendo a sessão jogada** (a 27.ª): duas quests em sequência com o servo vencido na primeira
(morto numa campanha, poupado noutra); ir por frase a uma banca; o pronome; ir e comprar na mesma frase; a luta
com mais de um inimigo e a companheira agindo; uma segunda campanha, de outra espinha.

## O sétimo passo (05/12, depois da 27.ª sessão)

A 27.ª (`mestre-vivo-sessao-27.md`) fechou ao vivo o defeito grave da 26.ª: a terceira quest nasceu com outro
servo e não cumpriu passo nenhum sozinha. O portão não passou por três classes de ficha e de mundo que mentem, e
por quatro menores. Quatro pacotes, dois de cada vez (AB com AC; depois AD com AE).

| pacote | as classes | o sistema que fica |
|---|---|---|
| **AB — uma ficha por turno** | AB1 | dentro de um turno existe **uma** ficha, a viva; a ficha que um botão ou a volta do dado entrega ao turno só semeia a viva na entrada, e nenhum passo posterior volta a lê-la. Um conferente de fim de turno soma o que o sistema anunciou que deu e tirou (XP, moeda, item) e compara com a ficha que ficou: o que foi anunciado está na ficha, sempre. Provado na bancada com o passo de quest que fecha num turno aberto por botão e num turno com dado |
| **AC — a gente da quest está onde a história a põe** | AC1, AC2 | o lugar de cada pessoa da quest, em cada etapa, sai da própria quest: a etapa que pede «estar em L e falar com P» tem P em L; a etapa que leva alguém a um lugar o leva; quem a quest prende está preso. Decidido pela estrutura das condições e por um campo aditivo no acervo, provado para a biblioteca inteira. O sucessor de um papel de fio herda a escala do papel |
| **AD — levar alguém por frase** | AD1, AD2, AD3 | levar, trazer, chamar para vir junto e entregar alguém é uma porta: o sistema propõe (um cartão com quem vem e para onde), faz, ou recusa dizendo o que falta. O destino dito por relação a uma pessoa («o pai dela», «a casa de fulano») resolve pela ficha. Um lugar não casa pelo nome comum sem o que o distingue. O tempo do cartão de ir sai de onde o herói está |
| **AE — a cena e o achado dizem uma coisa só** | AE1 a AE4 | uma pessoa aparece uma vez na lista de presentes, venha do grupo ou da cena; o resultado do dado e o que o turno achou saem da mesma conta (desastre não acha extra, e a linha não diz «não encontra» ao lado de um achado); o fato que a quest conta fica à vista de quem joga, e não só na pauta; o que se recolhe na tela da vitória é fato do turno da vitória |

**A lição desta sessão:** o Pacote W (a quest corre antes da pauta) pôs um órgão a escrever a ficha no meio do
turno, e ninguém provou os caminhos em que o turno já chegava com uma ficha na mão. A prova de um órgão novo
inclui **todas as portas por onde o turno entra** (frase, botão, volta do dado, volta da luta), e não só a frase.
E a biblioteca de quests foi provada pela lógica das condições, nunca pelo **lugar das pessoas**: uma quest pode
fechar todos os passos e ainda contar uma história que o mundo desmente.

**A pauta está em 1367 de 1400:** nenhum pacote soma linha sem tirar outra.

**O que entrou do sétimo passo (05/12):** os quatro pacotes (bloco «o sétimo passo» de `mente/diario.md`), com 26
bancadas em 100% na árvore integrada (413 frases, todas conferindo a ficha a cada turno) e a pauta no pior caso em
1369. Ficaram de fora os cliques a mais para partir e dormir, a escala do servo no nascimento da quest (só a
substituição mede), e a prova na bancada do dado que falha e do recolhimento da vitória (estão na suíte: a bancada
não conduz a grade da luta).

**O portão continua sendo a sessão jogada** (a 28.ª): uma quest que fecha por botão e outra por dado, com a ficha
conferida na tela e no save depois de cada paga; levar uma pessoa por frase; a quest da cadeia até o fim (a
condenada na cela, o sucessor do servo vencível); uma segunda campanha, de outra espinha.

## O que fica de fora, e por quê

- Magia em combate, furto, Guilda, segunda quest, celular: não foram jogados na 21.ª; entram na sessão do
  portão, não neste lote.
- O teto de prompt (80,1 mil de ~82 mil com 31 turnos): o lote não soma bloco estático; o que entra é
  pauta de um turno, dentro do `TETO_DA_PAUTA`. Medir o maior pedido na sessão do portão.

## O oitavo passo (07/12, depois da 28.ª sessão)

A 28.ª (`mestre-vivo-sessao-28.md`, v9.696) foi a primeira num mundo de outra forma (a Torre). O sétimo passo
vale no que ela alcançou; três classes seguram o portão.

| pacote | a classe | o sistema que fica |
|---|---|---|
| **AF** | o texto de uma carta de escolha foi lido como frase livre (a porta de levar perguntou «para onde?»), e o turno que saiu cedo gravou o save sem a paga | frase que o sistema escreveu e já decidiu tem uma entrada só, com catraca; toda gravação do save leva a ficha viva; a bancada confere save × tela em todo turno |
| **AG** | na Torre, a luta com o guardião do andar não abre por caminho nenhum (era o Narrador quem abria): sem saída | uma porta do sistema para todo inimigo que a lei do mundo põe à frente do herói; o botão abre o encontro; a recusa de subir é dita |
| **AH** | a frase de duas ações («volto para X e alugo um quarto») narrada sem fato, cartão nem recusa; textos de alugar quarto e de convite curto; um fato velho na pauta | a ida que a frase traz nunca se perde por causa da segunda ação; os textos dizem o que o sistema faz |

**A lição da 28.ª:** porta nova de frase livre se prova também contra as frases que o próprio sistema escreve
(cartas, botões); o turno se prova pelas saídas cedo, e não só pelas entradas; e o lote se prova em mais de uma
forma de mundo.

**O que entrou do oitavo passo (08/12):** os três pacotes (bloco «o oitavo passo» de `mente/diario.md`), com 29
bancadas em 100% na árvore integrada (458 frases, todas conferindo a ficha a cada turno e o save contra a tela).
Ficaram de fora, relatados e não consertados: «Dou uma moeda.» sem dizer a quem (o sistema pergunta e ainda assim
tira a moeda), o ataque por pronome que mira a fera já caída, o reenvio de uma frase decidida que perde a ficha
dela, o nome de lugar lido como pessoa pela troca, e a próclise («e o ataco») lida como agir. A linha do convite
curto e o sono depois do clique estão provados só na suíte.

O portão continua sendo a sessão jogada (a 29.ª): continuar a campanha da Torre do save da 28.ª (vencer o
guardião, subir, a segunda quest com a criança no covil e o passo de ouvir), uma quest fechada por carta de
escolha com o save conferido no mesmo turno, e uma frase de duas ações.

## O nono passo (08/12, depois da 29.ª sessão)

A 29.ª (`mestre-vivo-sessao-29.md`, v9.697) fechou ao vivo as três classes do oitavo passo e, em Terras abertas,
jogou uma quest inteira sem defeito. Na Torre, o portão não passou.

| pacote | a classe | o sistema que fica |
|---|---|---|
| **AI** | a troca deu como ausente quem a tela mostra em cena; a fera entregue consta como presente em outro andar; a pergunta «a quem?» tira a moeda antes da resposta; a troca lê nome de lugar como pessoa | uma presença só para todas as portas (quem a tela mostra nunca é ausente para porta nenhuma, com catraca); quem a quest deixou num lugar fica lá; o turno que acaba em pergunta não escreve na ficha |
| **AJ** | a ida a um destino que o sistema não conhece não vira recusa na tela (a compra foi narrada e não aconteceu); a luta da lei passa na frente da ida; na Torre o quadro não diz onde a quest está; o reenvio de uma frase decidida perde a ficha dela; o ataque por pronome mira quem já caiu | todo destino dito acaba na tela (cartão, «já está aqui» ou recusa), e a outra ação da frase vai à porta dela; a regra da ida vale também contra a luta da lei; o quadro diz o lugar e a distância do passo que está em outra cidade |

**A lição da 29.ª:** as bancadas do lote nascem do estado em que a classe apareceu, e por isso provam bem o mundo
em que a sessão foi jogada. A Torre entrou no lote só na 28.ª, e quase tudo o que a 29.ª achou é dela. Cada
pacote do nono passo prova a classe em dois estados de formas diferentes (um da Torre e um de terras abertas).

**Fica para a pessoa:** o ritmo da Torre (a espinha põe as quests a vinte andares uma da outra, com 8 h de subida
e um guardião por andar) e o crédito esgotado do primeiro provedor da fila leve.

**O que entrou do nono passo (08/12):** os dois pacotes (bloco «o nono passo» de `mente/diario.md`). Na árvore integrada: build limpo, 36 suítes e catracas do lote verdes, e **39 bancadas sem IA em 100% (623 frases)**, todas conferindo a ficha a cada turno e o save contra a tela. Fecharam na primeira volta, com a máquina livre; desta vez a conferência rodou todas as bancadas da pasta (as oito que ficavam de fora das voltas anteriores entraram, mais as duas novas), menos a de frases inéditas, que ninguém olha. Os dois commits entraram sem conflito. A pauta do pior caso medida na suíte está em 1371 de 1400 (o plano dizia 1366; o número de antes do passo já era 1371).
Ficaram de fora, relatados e não consertados: o chip que ainda mostra uma personagem derrotada num estado de
bancada, uma fera entre as opções de «a quem?», o desafio para um duelo que nenhum leitor lê como luta, «parto
para cima dele» que a porta lê como luta e o leitor da luta não, e a banca que o tipo dito não acha pelo nome
próprio. A linha do quadro, o reenvio e a guarda da pergunta estão provados só na suíte.

O portão continua sendo a sessão jogada (a 30.ª): na Torre, trocar com quem está em cena, uma frase com destino
que o sistema não conhece, e o quadro dizendo onde a quest está; em terras abertas, duas quests em sequência.

## O décimo passo (08/12, depois da 30.ª sessão)

A 30.ª (`mestre-vivo-sessao-30.md`, v9.698) fechou ao vivo as cinco falhas da 29.ª e cumpriu a segunda quest
seguida em terras abertas, com a ficha igual ao save em todo turno. O que sobrou não é da ficha: é a pauta que o
sistema entrega ao Narrador, que se contradiz ou se cala, e a prosa segue a metade errada.

| pacote | a classe | o sistema que fica |
|---|---|---|
| **AK** | na partida, a pauta dá as mesmas pessoas como presentes e ausentes; a pergunta «contra quem?» põe à frente quem está em outro lugar; o preço vai à pauta junto com a recusa da venda; o guardião do andar não tem lugar na pauta | a pauta de um turno não se contradiz: a presença acompanha o lugar no mesmo turno em que ele muda (partida, estrada, chegada); toda lista de gente que vai ao Narrador sai da presença única; o que o fato do turno nega não entra por outra secção; quem a lei põe no andar tem onde estar; e a bancada passa a conferir a pauta de todo turno de todo caso contra ela mesma |
| **AL** | o destino dito no meio da estrada não põe nada na tela; pedir pouso a alguém pelo nome vai para a troca | a porta do lugar responde em todo estado de lugar (cidade, andar, sítio, estrada): em trânsito, a ida é recusada na tela com a saída dita, e a outra ação fica para depois; pedir pouso é pedir pouso, com ou sem o nome de quem hospeda |

**A lição da 30.ª:** a bancada confere a ficha e o save em todo turno, e por isso a ficha parou de mentir. Ninguém
conferia a pauta. Uma contradição dentro dela (o mesmo nome presente e ausente, o preço ao lado da recusa) só
aparecia quando a prosa escolhia o lado errado, numa sessão paga. A conferência da pauta entra na bancada como a
do save entrou no oitavo passo: em todo turno de todo caso.

**O que entrou do décimo passo (13/12):** os dois pacotes (bloco «o décimo passo» de `mente/diario.md`), e com eles o ator em código (AT1, ainda sem ligação com o turno) e a Sala do Mestre (SM1 a SM3), da planta `os-atores-e-a-sala-do-mestre.md`. A conferência da pauta, rodada sozinha sobre o que estava no ar, achou 118 contradições em 67 casos de 15 bancadas; depois do AK, zero. Na árvore integrada: build limpo, 43 suítes e catracas do lote verdes, e **41 bancadas sem IA em 100% (655 frases)**, todas conferindo a ficha, o save contra a tela e, desde este passo, a pauta de cada turno contra ela mesma; mais a prova de que a Sala só lê, nos dois mundos, sem falha. **Não fecharam na primeira volta, e a causa era o instrumento:** 34 bancadas deram 100% de primeira (648 de 655 frases) e sete perderam uma frase cada, sempre a primeira depois de abrir o jogo, com «não enviou: sem campo». Cada bancada sobe um servidor novo, a primeira abertura do jogo nele passou dos 30 segundos que o motorista esperava, e ele seguia calado. O motorista passa a esperar dois minutos e a dizer «a mesa não abriu» (`testes/bancada-da-troca/motorista.mjs`); repetidas sozinhas, as sete deram 100%. A prova da Sala caiu duas vezes quando partiu logo atrás de uma bancada (a mesa não abriu) e passou sem falha rodada sozinha; a causa dessa não foi achada, e a suspeita é a porta do servidor ainda ocupada pela bancada anterior. A primeira conferência da noite caiu no meio com a sessão do aplicativo, e foi refeita destacada dela. Os seis commits entraram sem conflito. A pauta do pior caso medida na suíte está em 1382 de 1400, igual a antes do passo.
Ficaram de fora, relatados e não consertados: em trânsito, a linha da quest que aparece depois de frase sem relação e a compra que não diz as saídas; o pouso pedido com o nome em minúscula, que não checa a presença; a banca sem cidade que o registro põe no Andar 2. As saídas da volta e do acampamento, o encontro antes da chegada e quem falou no passo cumprido estão provados só na suíte.

O portão continua sendo a sessão jogada (a 31.ª): na estrada, uma frase com destino; na partida e na chegada, a
prosa sem ninguém que ficou para trás; na Torre, o guardião no lugar em que a prosa o põe; e uma compra recusada
sem preço na prosa.

## O décimo primeiro passo (13/12, depois da 31.ª sessão)

A 31.ª (`mestre-vivo-sessao-31.md`, v9.699) valeu em cinco dos seis pontos do portão: o destino dito na estrada,
o pouso pedido pelo nome, a partida e a chegada sem quem ficou para trás e a compra recusada sem preço. O sexto
(o guardião no lugar em que a prosa o põe) falhou num lugar, por um defeito que o próprio AK trouxe. E a Sala do
Mestre, jogada pela primeira vez, foi segura (26 perguntas, nada mudou, nenhum segredo) e fraca (11 respostas
«ainda não sabe» para o que a tela mostra, uma enganosa).

| pacote | a classe | o sistema que fica |
|---|---|---|
| **AN** | a conferência da pauta reconhece gente por pedaço de nome (com «Ivarr» e «Ivarr da Urze» no andar, cortou o nome do presente); a lista do lugar corta o guardião | a conferência e toda lista de gente da pauta tratam pessoa por identidade, com homônimos na bancada; quem a lei põe no lugar e quem está no chip nunca são o item cortado; a secção EM CENA da pauta e o chip saem da mesma lista |
| **SM4** | a Sala não sabe o que a tela mostra: a regra do dado, a lei que fecha a subida, o cartão aberto na mesa, a viagem, os números da ficha; toma pergunta por jogada; um atalho abre vazio | a mesa da Sala lê essas fontes (todas em `FONTES_DA_SALA`, o segredo continua de fora por construção), a leitura separa pedir informação de agir, e nenhuma família abre vazia |
| **AM** | a entrega de moeda ou item por frase é aplicada direto (pedido da pessoa em 12/12) | o que sai da mão do herói por interpretação do sistema se confirma antes; nunca na luta nem no óbvio |
| **AT2** | o ator em código não joga | a vez do ator no turno, julgada pela mesma porta do jogador |

**A lição da 31.ª:** a conferência da pauta nasceu para tirar contradição e trouxe uma, porque lia nomes como
texto. É a lição de 23/11 (pessoa é identidade na ficha) numa porta nova, e a bancada não tinha um andar com dois
primeiros nomes iguais. E a Sala foi provada no que não pode fazer (mexer no mundo, contar segredo), e não no
que tem de fazer (responder o que um mestre responde): a prova «só lê» passou inteira com 11 respostas ruins.

O portão continua sendo a sessão jogada (a 32.ª): no lugar do guardião, com um homônimo no andar, a prosa o põe
onde ele está; as mesmas 26 perguntas na Sala, com as 11 respondidas pelo que a tela mostra; e uma entrega de
moeda por frase que se confirma antes.

**O que entrou do décimo primeiro passo (14/12):** AN (`1cfcd15`), SM4 (`e85799d`), AM (`fd94d33`) e um pacote que
não estava no plano, **AO** (`6c18100`): a bancada do AM mostrou duas portas cobrando a mesma frase (o gesto do
quadro da quest «pagar a quem sabe» e a entrega de moeda: «dou cinco» tirava quinze), defeito antigo e no ar. A
moeda que sai por frase passa a ter um dono só. A AT2 (o ator no turno) não sobe com este passo: vai na
versão seguinte, depois da 32.ª. O portão da 32.ª ganha um ponto: num lugar com quest em curso, a moeda dada
por frase sai uma vez só, e a linha diz o saldo da ficha.

## O décimo segundo passo (15/12, depois da 32.ª sessão)

A 32.ª (`mestre-vivo-sessao-32.md`) passou no portão e deixou três falhas da mesma família: o sistema sabia e o
Narrador (ou a Sala) não recebia.

| pacote | a classe | o conserto |
|---|---|---|
| **AP1** (`89086a8`) | o elenco da cidade ia ao pedido sem lugar, e a prosa tirava dali quem estava longe | o bloco agrupa por lugar, pela conta de presença da pauta |
| **AP2** (`36e2868`) | o epíteto com vírgula lido como dois seres | ao Narrador o nome vai como uma entrada só; uma linha de um turno em NÃO PODE |
| **AP3** (`148be23`) | a pergunta pronta, digitada, ia à fila leve | a frase igual a uma linha da mão do estado é o clique nela |

**O que não entrou:** o ator no turno (AT2, AT2b, AT2c num ramo à parte, `cb3179b`). Três medidas, 0 de 15 jogadas
no Narrador. A causa é a pauta cheia em turno calmo, e virou o pacote **AQ — a pauta que cabe**: um instrumento
que mede o corte (`867d5a2`) e a retirada de três repetições (`0a129fd`), escritos e ainda não provados. A
medida: em 96 turnos calmos o coração da história ficou de fora em 42 de 42, o rumo em 45 de 96. Tirar repetição
não basta (o veto seguinte da fila toma o espaço). A etapa seguinte dá à história um orçamento próprio na pauta,
separado do dos vetos. O ator entra com ela.

**O portão da 33.ª:** a prosa não põe na cena quem o bloco diz estar em outro lugar; o epíteto não vira outro
ser; a pergunta digitada na Sala dá a resposta da clicada.

## O décimo terceiro passo (16/12, depois da 33.ª sessão)

A 33.ª (`mestre-vivo-sessao-33.md`) passou no portão e deixou um achado do portão do beta (a procura mandou o
jogador a 1250 km com o procurado na sala). O passo junta esse conserto com a pauta que não cabia.

| pacote | a classe | o conserto |
|---|---|---|
| **AR** (`2e48f56`) | o nome dito lido contra uma presença que não tinha o guardião; a procura contradizia a pauta | quem está presente ganha de quem está longe pelo mesmo nome, em todo leitor da frase; a conferência lê o aviso da procura |
| **AQ** (`e8f3053` · `d413428` · `2715c71` · `4cc447c`) | a fila de vetos calava a direção da cena | a pauta tem duas fases: a lei (1400) e o resgate da história (700) |
| **AS1** (`8e2b226`) | o resgate podia furar o teto do pedido | o resgate é o que cabe no que sobra do pedido, por construção |
| **AS2** (`6a04d48`) | o ator agia e o Narrador não sabia | a jogada é história, e a primeira do resgate: 10 de 10 turnos |

Medido em 96 turnos calmos: rumo 57 → 96, fecho 54 → 96, coração 3 → 42 de 42.

**O portão da 34.ª:** a procura pelo nome repetido acha quem está na sala; rumo, fecho e coração chegam ao
Narrador em turno calmo; a jogada do ator aparece na prosa.
