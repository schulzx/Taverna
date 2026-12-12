# Os atores e a Sala do Mestre — a planta (12/12/2026)

**A ordem da pessoa, 12/12:** *«um botão que quando selecionado abre um chat, nesse chat você fala com o mestre,
daí sim consegue fazer perguntas e conversar com o mestre sem afetar a história, e o que mais der pra fazer com o
mestre em um rpg de mesa»*; e *«um ator para cada personagem… cada ator recebe a ficha do seu personagem e todas
as características e tudo dele, assim ele toma as decisões e faz tudo, assim como o player diz o que faz, o ator
também diz o que faz, e o narrador narra… assim o jogo fica vivo… podemos fazer o sistema para figurantes ou
deixá-los com o próprio narrador»*. Perguntada se o ator em código aumenta o custo, ouviu que não, e fechou:
*«planeje assim e faça o ator em código e a sala do mestre… faça na ordem que achar melhor.»*

**O que ficou decidido:**

1. **O ator é código, não IA.** Decide por tabela e semente a partir da ficha do personagem. Nenhuma chamada nova:
   o Narrador continua sendo a única chamada do turno, e o custo por jogada não muda. IA no ator só se uma sessão
   jogada mostrar os personagens previsíveis demais, e aí é dinheiro novo: avisa-se e espera-se.
2. **O ator diz o que faz, o sistema julga, o Narrador narra.** A jogada do ator passa pela mesma porta da frase do
   jogador (cartão, fato ou recusa). O ator nunca escreve prosa e nunca escreve na ficha.
3. **Figurante fica com o Narrador.** Sem ficha e sem vontade. Vira ator quando ganha ficha (a regra de identidade
   que já existe em `quem-e-quem.js`).
4. **A Sala do Mestre é um canal fora da cena.** Lê o que o sistema sabe; não escreve nada, não passa o tempo, não
   entra na história.
5. **Nenhuma das duas segura o beta.** O décimo passo do lote (`lote-da-21a.md`) fecha primeiro.

---

## Parte A — o ator em código

### O que já existe (e fica)

| a peça | onde | o que já faz |
|---|---|---|
| a cabeça do vilão | `src/antagonista.js` | um **agente**: guarda o que chegou até ele, com a fonte; lê o herói (e pode ler errado); responde a cada três dias |
| o elenco | `src/elenco.js` | as 24 pessoas que importam, com o que querem, laços e casas; `agirForaDeCena` já as move quando o herói não olha |
| a gente por dentro | `src/gente-por-dentro.js` | idade, ofício, passado, onde a pessoa está a cada hora |
| o registro | `src/npcs.js`, `src/quem-e-quem.js` | a ficha persistente e o id de cada pessoa; vínculo e relação com o herói |
| o companheiro | `src/companheiros.js`, `src/o-acompanhante.js` | decide o próprio turno na luta, pelo catálogo; anda junto |
| a ficha de ator | `src/motor/ficha-de-ator.js` | traduz o que o sistema decidiu em fato de cena e **vontade de alguém presente**, para o Narrador |
| a leitura de pessoa | `src/leitura-de-pessoa.js` | o que a Intuição compra: o que a pessoa quer, o que esconde, se mente |

O que falta é o meio: **fora da luta, ninguém além do vilão decide por conta própria dentro da cena.** A vontade
que vai ao Narrador é derivada da pauta do turno, e não de alguém que quer uma coisa e age para tê-la.

### O que nasce

**Um ator por pessoa com ficha**, que é a cabeça do vilão generalizada. Três coisas, todas em dados:

- **O que ele sabe**, com a fonte de cada linha (viu, ouviu de alguém, boato), e o que não sabe. É o
  livro-razão do `antagonista.js`, com teto. Um ator só age e só fala sobre o que chegou até ele.
- **O que ele quer agora**: um objetivo tirado do que o elenco já diz que a pessoa quer, dos laços, do que o
  herói lhe fez e do passo da quest em que ela está.
- **A jogada**: quando tem a vez, o ator declara **uma** ação de um catálogo fechado, e cada entrada do
  catálogo é uma porta que o sistema já julga para o jogador: falar ou perguntar, pedir, oferecer ou trocar,
  recusar, esconder ou mentir, avisar alguém, ir embora, seguir, barrar a passagem, sacar a arma (abre o
  encontro). O catálogo é tabela; a escolha é por peso e semente.

**A vez.** No máximo **um** ator age por turno, escolhido pelo sistema entre os que estão em cena (a presença
única), e só quando a cena dá espaço: nunca por cima da ação que o jogador declarou, nunca no turno que acaba em
pergunta ou cartão. É o que impede a cena de virar ruído e a pauta de estourar.

**O julgamento.** A jogada do ator entra no turno como a frase do jogador entra: o sistema decide o resultado
(com dado, quando um mestre pediria) e escreve o fato. Se muda a ficha ou o mundo, sai linha na tela. O Narrador
recebe o fato e a fala curta, e dá a voz.

**O segredo.** O Narrador passa a receber, de cada pessoa em cena, só o que o ator dela sabe e decidiu dizer. O
que ela esconde não vai à pauta; vai à leitura de pessoa, que já existe, e só a Intuição compra.

### As leis que isto não pode quebrar

- **O teto da pauta (1.400, pior caso hoje 1.371).** A jogada do ator **substitui** a linha de vontade que a
  ficha de ator já escreve; não soma secção. Um ator por turno.
- **Determinismo.** Mesma semente e mesmo estado, mesma jogada.
- **Save.** Campo **novo e aditivo** (`atores`: por id, o que sabe, o objetivo, a última jogada), ignorado pela
  versão antiga. Nenhum campo existente muda.
- **O sistema não fala de si mesmo.** O jogador vê a pessoa agir; nunca lê «ator», «vez» ou «objetivo».
- **A lei do lote.** Toda jogada de ator acaba em fato, cartão ou recusa; a bancada confere ficha, save e pauta
  em todo turno.

### As etapas

| etapa | o que entrega | prova |
|---|---|---|
| **AT1** | `src/o-ator.js`, puro: o saber com fonte, o querer, o catálogo de jogadas, a escolha da jogada e a vez. Campo de save aditivo | suíte em Node, com os pares que separam (sabe e não sabe; quer e não quer; em cena e fora) |
| **AT2** | a fiação do turno: a vez, a jogada julgada pelas portas do sistema, o fato na pauta no lugar da vontade derivada, a linha na tela. Primeiro só o **companheiro** e a **gente da quest em curso** | bancada nova em dois mundos; as bancadas do lote em 100% |
| **AT3** | o segredo: a pauta de cada pessoa em cena sai do saber do ator dela; a mentira fica na leitura de pessoa | bancada; a pauta não cresce |
| **AT4** | o elenco inteiro e o fora de cena: `agirForaDeCena` e a cabeça do vilão passam a ser o mesmo ator | suítes do elenco e do vilão verdes; bancada |
| **sessão** | uma sessão jogada contra a pergunta: **as pessoas fizeram alguma coisa que eu não pedi, e fez sentido?** | o relato, com falas por turno antes e depois |

---

## Parte B — a Sala do Mestre

### O que é

Um botão na mesa abre uma conversa com o Mestre **fora da cena**. O que se faz ali é o que se faz com um mestre
de carne e osso entre uma jogada e outra:

- **regra e chance**: «quanto preciso tirar para…?», «o que acontece se eu falhar?» (o mesmo veredito que o
  cartão mostra antes do clique, pedido em seco: nada é rolado);
- **o que o personagem sabe**: de um lugar, de uma pessoa, da quest, do vilão;
- **recapitular**: o que aconteceu, o que ficou para depois, o que eu ia fazer;
- **o que dá para fazer aqui**: saídas, quem está, o que se vende, quanto custa;
- **tirar dúvida da cena**: «a porta está trancada ou só fechada?»;
- **a ficha**: o que um talento faz, o que um item faz, por que um número é o que é.

### As regras

- **Só lê.** Nenhuma resposta muda ficha, mundo, tempo ou história. A conversa não entra no histórico da cena e
  não vai ao Narrador do turno.
- **Só o que o herói sabe.** A fonte é o que o sistema já mostra ou já contou (livro de fatos, códex, quadro,
  ficha, mapa). O segredo da história nunca sai por aqui: a resposta é «isso você ainda não sabe», dita com a
  pista de onde se descobre.
- **Código primeiro.** As perguntas de catálogo (as seis famílias acima) saem do sistema, sem IA
  (`src/perguntas.js` já lê a frase; o livro de fatos e o códex já têm a resposta). Só a pergunta que o catálogo
  não cobre vai à **fila leve**, com um pedido pequeno que leva apenas o que o herói sabe, e sem porta de
  estado. Entra no teto global de gasto que já existe.
- **A resposta diz de onde vem** quando é fato do mundo (quem contou, onde se leu), como um mestre que folheia
  as próprias notas.
- **Save.** A conversa pode guardar as últimas trocas num campo novo e aditivo; nada mais.

### As etapas

| etapa | quem | o que entrega |
|---|---|---|
| **SM1** | Fable, no Figma | a forma: o botão na mesa, o painel da conversa, os estados (vazio, a pensar, «isso você ainda não sabe», sem rede), celular e tela larga. Uma peça da Mesa do Mestre, não uma janela de aplicativo |
| **SM2** | Opus | `src/a-sala-do-mestre.js`, puro: as famílias de pergunta, a resposta pelo sistema, a regra do segredo, o pedido leve para o que sobra. Suíte com perguntas que não podem vazar |
| **SM3** | Opus | o painel (`painel-sala-do-mestre.jsx`, fora do `App.jsx`) e a fiação; bancada que confere, a cada pergunta, que ficha, save, tempo e histórico ficaram iguais |
| **sessão** | Fable | vinte perguntas das que se fazem a um mestre: quantas saíram do sistema, quantas da fila leve, nenhuma com segredo |

---

## A ordem

1. **Fechar o décimo passo** (AK e AL, já em prova) e jogar a 31.ª: é o portão do beta.
2. **AT1 e SM1 juntos**: o ator em código começa (Opus) enquanto a Sala do Mestre é desenhada no Figma (Fable).
   Não se pisam: um é módulo puro, o outro é forma.
3. **AT2 e SM2**, depois **AT3 e SM3**. Nunca mais de dois agentes ao mesmo tempo.
4. **Sessão jogada** de cada parte antes de subir a parte seguinte.
5. **AT4** por último: é a etapa que mexe no elenco e no vilão, que já funcionam.
