# Mestre vivo — 34.ª sessão jogada (18/12/2026): o portão do décimo terceiro passo, sobre a v9.703

**Versão:** `26ecf1c2` (v9.703, já no ar), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 7
jogadas (seis frases e uma frase com três cliques e um Enter) e 3 perguntas na Sala do Mestre; 16 chamadas pagas,
cerca de US$ 0,05** (pela taxa da 32.ª). Maior pedido medido ao Narrador: **76.015 caracteres** (teto: 82 mil; na
33.ª eram 74.490). Todas as chamadas responderam 200.

- **Campanha A (5 jogadas, 3 perguntas):** a da Torre, retomada do save da 28.ª (Cedric o Manco; Gareth
  Cinza-Antiga; Andar 1, guardião de pé). A ida ao Balcão do Degrau, a procura pelo guardião, um turno calmo, um
  pedido de coisa em forma de pergunta e a frase enviada quatro vezes.
- **Campanha B (2 jogadas):** a de terras abertas, retomada do save da 30.ª (Falk, Mago; A Praça da Viúva, Forte
  Rasa). Uma espera de uma hora e um pedido de coisa em forma de pergunta.

Notas cruas: `s21-rede.jsonl`, `s21-log.txt`, `s21-log-torre.txt`, `save-torre-fim.json` e `save-b-fim.json`
(scratchpad da sessão, pasta `s21-arquivo/s34/`).

**O portão do décimo terceiro passo passa em dois dos três pontos, e o terceiro não teve como ser medido.** A
procura pelo nome repetido acha quem está na sala; o rumo e o fecho chegaram ao Narrador nos seis turnos em que abri o pedido, e a
prosa os seguiu. Em nenhum turno um ator quis agir, então a jogada do ator não foi vista ao vivo. **A sessão achou três
defeitos novos; dois são do portão do beta** (a prosa pôs em cena quem a ficha diz que está longe; um pedido banal
virou teste ganho sem dado e pagou XP).

## O que vale ao vivo

1. **Quem está aqui ganha de quem está longe (AR).** No Balcão do Degrau, com dois «Kolvar» no mundo, a frase que
   falhou na 33.ª («Procuro Kolvar e pergunto, sem sacar a arma, por que ele guarda este andar…») → linha do sistema
   «🔎 Kolvar Cinza-Antiga, a Chave Viva está aqui — Balcão do Degrau», e a prosa pôs o guardião a responder. Na
   33.ª a linha era «Kolvar está na Boca, em Andar 55… 1250 km ao norte». O pedido levou «[PROCURA — RESOLVIDA PELO
   SISTEMA] … ESTÁ AQUI», sem a linha contrária.
2. **O rumo e o fecho chegam (AQ).** Nos seis pedidos ao Narrador que abri (o da frase com três cliques não foi
   aberto) a pauta levou «O RUMO» e «O FECHO», e a prosa obedeceu: a pena queimada entrou na resposta de Kolvar; «termine em alguém em cena deixa uma fala a
   meio» virou «a voz dele morre no meio: — …ou a cabeça de quem a Mão Fria mandou»; «termine em alguém em cena
   faz-me uma pergunta direta» virou «— E você, ia me dar o quê?»; na campanha B, o viajante que viu Edric na
   Oficina Alegre entrou com o nome dito, e o corte seco fechou a prosa. «O CORAÇÃO» não apareceu em nenhum dos
   seis (não havia linha de coração para resgatar nestes turnos, ou ela não coube; não medi qual).
3. **A frase parte uma vez só (DE).** Três cliques em «Agir» e um Enter na mesma frase, em 80 ms: uma mensagem do
   jogador, uma chamada ao Narrador, uma prosa.
4. **A porta da conta não aparece.** Na chegada, só «Ouvir o Mestre contar», «Continuar», «Nova aventura» e «A
   campanha em arquivo»; nenhum «Entrar», «Já tenho conta» ou «A conta».
5. **A espera confirma antes e separa o que não é espera.** «Fico debaixo do toldo, peço um gole de água à Rowena
   e espero a chuva passar» → cartão «Esperar», depois a escolha de 1, 2 ou 4 horas e a linha «⚑ «…peço um gole de
   água à Rowena» fica para depois: diga de novo quando quiser». A hora passou pelo sistema (🕐) e a prosa não
   inventou a água.
6. **O pedido que a ficha não cobre é recusado na campanha B.** «Piotr, você me deixa ficar com essa carta que
   nunca entregou?» → «Essa não é minha para dar.» Nada mudou de mão, na pauta e na ficha.

## O que não foi medido

- **A jogada do ator (AS2).** O registro «[a vez]» veio vazio nos sete turnos (motivos: `turnoDoJogador` em
  quatro, `falouComOutro` em três; nenhum ator quis agir). O ponto do portão fica sem prova ao vivo. A bancada
  sem IA mede-o em 10 de 10; falta vê-lo numa sessão, com um save em que o ator tenha o que fazer.

## O que falhou

1. **O rumo traz à cena quem a ficha diz que está longe (do portão: a prosa enganou).** No turno em que o herói
   foi da Última Brasa ao Balcão do Degrau, a mesma pauta disse «não estão aqui: Freya Filho da Névoa (na Última
   Brasa)» e «O RUMO … alguém vem até mim, aqui e agora: Freya Filho da Névoa, ali mesmo, puxa o assunto… é fato:
   entra nesta resposta; já está em cena». A prosa: «Freya já está lá, os olhos em você». A faixa «Em cena» ficou
   vazia, e a Sala do Mestre respondeu que Freya trabalha na Última Brasa.
   - **Na campanha B, a mesma classe:** «aqui estão só: Kolvar, Rowena Cinza-Antiga, Piotr Mão-Torta» e «O RUMO …
     Edric, que já está ali, olha para o herói… já está em cena e já se apresentou». No turno anterior o próprio
     rumo dizia que Edric tinha sido visto na Oficina Alegre. Ali o Narrador não seguiu o rumo e a prosa ficou
     certa.
   - **A classe:** o rumo escolhe a pessoa («alguém vem até mim», «quem já está ali tem mais a dizer») sem ler a
     presença do turno, ou lê a de antes da jogada que mudou o lugar. E a conferência da pauta não põe o rumo ao
     lado de «aqui estão só / não estão aqui». Com o resgate da história, o rumo chega agora em todo turno, então o
     defeito aparece mais.
2. **Um pedido banal vira teste social ganho sem dado, e paga XP (do portão: a ficha mentiu).** «Sento num banco do
   balcão, peço água e fico um tempo calado, vendo o movimento» → o pedido levou «[SOCIAL — RESOLVIDO PELO
   SISTEMA] … Falei com essa pessoa e CONSEGUI: a pessoa aceita», sem dado na bandeja; a ficha ganhou «+17 XP · um
   risco enfrentado, e vencido». A Sala do Mestre, perguntada «por que ganhei XP?», não soube dizer o que foi
   enfrentado. O ouvido tinha lido a frase como «esperar».
   - **A prosa do mesmo turno saiu quebrada.** A conferência cortou as quatro frases em que a taberneira servia a
     água («servido», «órfã») e abriu a narração com a frase pronta do sistema, sem sujeito: «Se deixam convencer.»
     Ficou na tela, como primeira linha. O fim da prosa ainda cita «o pão quente de uma estranha», que era das
     frases cortadas.
   - **A classe:** conversa sem nada em jogo não é teste (não há risco, não há preço de falhar); o que passa sem
     dado não paga como «risco vencido»; e a frase pronta da conferência não entra quando não há a quem atribuir.
3. **O pedido de coisa aceito pelo «social» e negado pela «mão» no mesmo pedido.** «Gareth, você me dá uma das suas
   cartas de baralho pra eu guardar?» → a pauta levou «A MÃO: neste turno nada mudou de mão» e «[SOCIAL —
   RESOLVIDO PELO SISTEMA] … Falei com o guarda e CONSEGUI: a pessoa aceita». A prosa: Gareth estende o Ás de
   Espadas, «— Guarde», e logo «Nada muda de mão.» (a etiqueta da pauta dentro da narrativa); a conferência cortou
   «a carta fica na sua mão». A ficha não mudou, o que está certo; quem lê fica sem saber se tem a carta.
   - É o mesmo achado do P1-14 por outra porta: aqui não foi o dado do oráculo, foi o veredito social.
   - «Falei com o guarda»: Gareth é o credor que anda com o herói, e o envelope o chama de guarda.
   - **A classe:** pedir uma coisa a alguém é troca, e a resposta é da ficha de quem tem (dá, nega ou não tem); o
     veredito social não pode dizer «aceita» sobre uma posse que a mão diz que não muda.

## Miúdos

- **O mesmo rumo três turnos seguidos.** «Uma pena queimada na ponta… é fato: entra nesta resposta» veio em três
  pedidos, e a pena apareceu nas três prosas.
- «Quem está aqui?» na Sala respondeu só «Gareth Cinza-Antiga (credor)», com o guardião na sala (já anotado na
  33.ª; a procura e a pauta já o contam).
- A faixa «Em cena» ficou vazia no Balcão do Degrau, com o guardião presente.
- A prosa do turno 1 disse de Freya «sem nome, sem pressa»: a regra «figurante fica sem nome» vazou para uma pessoa
  com nome.
- O recado do servo da Mão Fria saiu com a mesma forma nas duas campanhas («Deixe X e nenhum dos seus sofre — nem
  Y»), e na praça ele «entra à mesa, sem se sentar».
- A linha «fica para depois» cita a frase com o começo que não é o pedido («Fico debaixo do toldo da praça, peço um
  gole de água à Rowena»).

## Veredito

A v9.703 não trouxe regressão: o que ela mexeu (o envio da frase e a conta atrás da porta) vale ao vivo. O décimo
terceiro passo vale no ponto que era do portão do beta (a procura pelo nome repetido) e no rumo e no fecho. Ficam
três defeitos para o passo seguinte, pela classe: **o rumo que não lê a presença**, **o teste social sem risco** e
**o pedido de coisa julgado pelo social**. Os dois primeiros são do portão do beta. E fica por provar jogando a
jogada do ator.
