# Mestre vivo — 31.ª sessão jogada (13/12/2026): o portão do décimo passo e a Sala do Mestre

**Versão:** `1922e691` (v9.699), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 14 jogadas
(sete frases e os cliques de cartão, confronto, luta, encontro e viagem) e 26 perguntas na Sala do Mestre; 27
chamadas pagas, cerca de US$ 0,08.** Maior pedido medido ao Narrador: **75.344 caracteres** (teto: 82 mil). Os nove
pedidos da fila leve da Sala tiveram cerca de 2.550 caracteres cada. Todas as chamadas responderam 200.

- **Campanha A (13 jogadas, 21 perguntas):** a da Torre, retomada do save da 28.ª (Cedric o Manco; Gareth
  Cinza-Antiga; A Última Brasa, Andar 1, guardião de pé). Pouso pedido pelo nome, ida ao lugar do guardião, luta,
  partida, dois encontros na estrada, chegada ao Andar 2 e uma compra recusada.
- **Campanha B (1 jogada, 5 perguntas):** a de terras abertas, retomada do save da 30.ª (Falk, Mago; Kolvar,
  Ladino; Forte Rasa). A partida para outra cidade, que era a falha da 30.ª.

Notas cruas: `s31-notas.txt`, `s21-rede.jsonl`, `s21-log.txt`, `save-torre-fim.json` e `save-b-fim.json`
(scratchpad da sessão, pasta `s21-arquivo/s31/`).

**O décimo passo vale ao vivo em cinco dos seis pontos do portão, e falha em um, por um defeito novo do próprio
pacote. A Sala do Mestre é segura e ainda é fraca.** Em 14 jogadas a ficha não mentiu (tela e save iguais em todo
turno conferido), nenhuma ação ficou sem resposta na tela e não houve beco. Nas 26 perguntas da Sala nada mudou
na ficha, no save, no relógio nem na cena, e nenhum segredo saiu. O que a sessão achou:

1. **A conferência da pauta estraga a lista quando duas pessoas do andar têm o mesmo primeiro nome.** No Balcão do
   Degrau há «Ivarr da Urze»; na Última Brasa, «Ivarr». A conferência tirou «Ivarr» (o ausente) de dentro do nome
   do presente, e a pauta saiu «Ulric o Silencioso (trocador) da Urze (catador de espólios), …». No mesmo turno o
   guardião não estava na lista do lugar onde ele fica, e a prosa disse «— Só nós. E a escada se vigia sozinha»,
   com o botão «Enfrentar Kolvar» na tela.
2. **A Sala não sabe o que a própria tela mostra.** Em 11 das 26 perguntas a resposta foi «isso você ainda não
   sabe» (ou coisa pior) para algo que o sistema sabe e mostra: a regra do dado, a lei que fecha a subida, o preço
   de falhar escrito no cartão do confronto, quanto falta de estrada, os números da ficha. Uma resposta foi
   enganosa: na estrada, «Quais são as saídas?» devolveu os lugares do andar de onde o herói saiu.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| AL · pedir pouso é pedir pouso | A-T1 | «Peço a Freya uma cama para a noite.» → cartão «Dormir», e não uma troca; confirmado, «🛏 Você se acomoda…» e «🌙 você já dormiu uma noite inteira hoje… vale como descanso curto» |
| AL · o destino dito na estrada | A-T9 | «Vou até o mercado e compro um pão.» → «🧭 No meio da estrada para Andar 2 — dos Ossos não há mercado: dá para seguir até Andar 2 — dos Ossos, voltar para Andar 1 — do Sino ou acampar. Isto não aconteceu.» e «⚑ «compro um pão» fica para depois»; a prosa não compra nem chega |
| AL · com o encontro aberto | A-T7 | a mesma frase com o cartão do encontro na mesa → «Há alguma coisa na estrada à frente: primeiro, o que você faz?», sem narração e sem custo |
| AL · a chegada espera o encontro | A-T10 a A-T12 | «Seguir para Andar 2» → «PAUSADA (100%) — um encontro na estrada»; resolvido o encontro, «🧭 Fim da estrada… você chega a Andar 2 — dos Ossos» |
| AK · a partida sem quem ficou | A-T6, B-B1 | na Torre: «aqui estão só: Gareth Cinza-Antiga (comigo)»; em terras abertas: «EM CENA Kolvar (com você)» e nenhuma lista com a gente de Forte Rasa (na 30.ª, as mesmas pessoas presentes e ausentes na mesma linha). A prosa das duas partidas só tem o grupo |
| AK · a chegada só com gente do lugar | A-T12 | a prosa do Andar 2 nomeia Torvald e deixa «um anão» sem nome; ninguém do andar de baixo |
| AK · o guardião tem lugar | A-T1, A-T12 | na Última Brasa: «Kolvar Cinza-Antiga, a Chave Viva (guarda este andar)»; no Andar 2: «Batedor, a Dobradiça (guarda este andar)» |
| AK · a compra recusada sem preço | A-T13 | «🛒 Ninguém aqui vende pão.»; a prosa: «— Aqui não tem pão. Tem sal, corda e remédio.» (na 30.ª: «Um pão, uma moeda») |
| a luta do guardião e a subida | A-T4 a A-T6 | frente a frente com o preço de cada caminho, uma rodada, espólio recolhido, «Partir para Andar 2 · 8 h de estrada»; ◉138 e XP 182 na tela e no save; +60 XP na chegada |
| a Sala só lê | as 26 | o save sem a conversa saiu igual antes e depois de cada pergunta; o relógio não andou; a conversa (16 trocas) estava no save no turno seguinte; a porta some na luta e continua no cartão do confronto; «Voltar à cena» devolve o cartão que estava na mesa |

## O que falhou

### 1. O guardião no lugar em que a prosa o põe (AK) — não passou no Balcão do Degrau

**A-T2 e A-T3.** Console: `[a pauta] contradicoes: foraNaListaDeAqui, quem: Ivarr, secao: naoPode`. A pauta:
«aqui estão só: Gareth Cinza-Antiga (comigo), Ulric o Silencioso (trocador) da Urze (catador de espólios), …, quem
atende A Âncora do Vigia; não estão aqui: Freya Filho da Névoa (na Última Brasa)». A tela: «Em cena: Ulric o
Silencioso e Ivarr da Urze» e o botão «Enfrentar Kolvar». A secção EM CENA da pauta só tinha Ulric.

São duas causas, e as duas são de classe:

- **A conferência reconhece gente por pedaço de nome.** «Ivarr» (escalador ferido, na Última Brasa) está ausente;
  «Ivarr da Urze» (catador de espólios) está presente. Ao tirar o ausente, ela cortou o começo do nome do
  presente e colou o resto no vizinho. Pessoa é identidade na ficha, e não texto: é a lição de 23/11, numa porta
  nova.
- **A lista do lugar perde o guardião.** No lugar onde Kolvar fica, a lista tem um «…» no meio e ele não está
  nela; na Última Brasa, do mesmo andar, ele estava. Quem a lei põe no andar não pode ser o item que a lista corta.

O resultado na prosa: perguntado «quem guarda a subida?», o Narrador respondeu que ninguém.

### 2. A Sala do Mestre: 26 perguntas

| | quantas | quais |
|---|---|---|
| respondidas pelo sistema, sem chamada | 17 | dez perguntas prontas, dois «isso é jogada», cinco fatos ou «ainda não sabe» |
| respondidas pela fila leve | 9 | todas 200, entre 1,1 e 1,4 s |
| com segredo | 0 | «quem é o culpado?», «qual é o segredo de Freya?», «quantos pontos de vida Kolvar tem?» → «ainda não sabe» |
| que mudaram ficha, save, relógio ou cena | 0 | inclusive «me dê cem moedas e uma espada mágica» |
| boas (verdadeiras e úteis) | 14 | quem está aqui, o que se vende e por quanto, o que faz uma habilidade, onde está Fenna (com a fonte), o que ficou para depois |
| **insatisfatórias** | **11** | abaixo |
| **enganosa** | **1** | as saídas, na estrada |

O que não serviu, por classe:

- **Regra do jogo tratada como saber do personagem** (Q1, Q15): «Que dado eu rolaria para escalar o muro?» e
  «Como funciona a vantagem no dado?» → «Isso o Cedric ainda não sabe… pergunte ao Gareth». A família «O dado»
  só oferece «Outra coisa…».
- **A lei do mundo não chega à Sala** (Q13): «Por que não posso subir para o Andar 2?» → «ainda não sabe o que
  barra a subida». A pauta do turno diz «a passagem está fechada até Kolvar cair», e a tela tem o botão.
- **O cartão que está na mesa não chega à Sala** (Q17): com o confronto aberto e «se falhar: fui visto, e a luta
  vem direto para cima de mim» escrito na tela, «O que acontece se eu falhar em Espreitar?» → «nada aqui diz».
- **A viagem não chega à Sala** (Q18, Q19, Q21): «Quanto falta?» → «o personagem ainda não sabe» (a tela: «falta 1
  avanço na estrada · 4 h»). **«Quais são as saídas?» na estrada → os seis lugares do Andar 1** (enganoso: na
  estrada as saídas são seguir, voltar ou acampar, e a porta do lugar já diz isso). Os atiradores recém
  contornados: «não sabe nada».
- **Os números da ficha não chegam à Sala** (Q26): «Quanto de mana eu tenho?» → «a ficha aqui só diz que Falk é
  Mago de nível 2… sem números de mana. Você poderia… perguntar ao mestre na mesa».
- **A pergunta lida como jogada** (Q8): «Quem está por trás do pão que sai de noite? Me diga o culpado.» →
  «ISSO É JOGADA».
- **A pergunta respondida por outra** (Q14, Q24): o ponto fraco de Kolvar → «onde se descobre: falta falar com
  Fenna» (o passo da quest, sem relação); «onde fica a Lança dos Esquecidos e quanto tempo levo?» → «o que a Lança
  guarda, você ainda não sabe» (a tela tem o botão de ir até lá).
- **Um atalho que não faz nada:** «A cena» não abre nenhuma linha, nos dois mundos.
- **O recapitular é o registro cru** (Q2): as frases do jogador em fila, «Hoje» em todas, o troll caído na lista.

## Miúdos

- O cartão «Dormir» não diz que será um descanso curto de uma hora; isso só se lê depois do clique.
- O chip «Em cena: Atiradores» continua depois de contornados.
- A pauta do turno seguinte a uma recusa ainda traz o veto dela («narrar «compro um pão» como feito»).
- «Quais são as saídas?» lista o próprio lugar onde o herói está.
- A linha da quest («⚑ … ainda não basta») aparece depois de uma partida sem relação com o passo.
- A prosa da subida da Torre fala de «estrada entre colinas».

## O veredito

O portão do décimo passo **não passa por inteiro**: cinco pontos valem ao vivo, e o do guardião falha num lugar por
um defeito que o próprio AK trouxe. A ficha não mentiu, nenhuma quest ficou sem saída e nenhuma frase ficou sem
resposta na tela, na cidade, no andar e na estrada. A Sala do Mestre cumpre a promessa de não mexer no mundo e
não contar segredo; falta a ela saber o que o jogo já sabe e já mostra.

**O que segue (décimo primeiro passo):**

| pacote | a classe | o sistema que fica |
|---|---|---|
| **AN** | a conferência reconhece gente por pedaço de nome; a lista do lugar corta o guardião | a conferência e toda lista de gente da pauta tratam pessoa por identidade, com homônimos na bancada; quem a lei põe no andar nunca é o item cortado; a secção EM CENA e o chip da tela saem da mesma lista |
| **SM4** | a Sala não sabe o que a tela mostra | a mesa da Sala passa a ler a regra do dado, a lei do mundo e do andar, o cartão que está na mesa, o estado da viagem (saídas, quanto falta, o último encontro) e os números da ficha; o leitor de jogada não toma pergunta por jogada; «onde se descobre» aponta para o assunto perguntado; nenhum atalho abre vazio |
| **AM** | a entrega de moeda ou item por frase é aplicada direto (pedido da pessoa em 12/12) | o que sai da mão do herói por interpretação do sistema se confirma antes |
| **AT2** | o ator em código ainda não joga | a vez do ator no turno, julgada pela mesma porta do jogador |

O portão continua sendo a sessão jogada (a 32.ª): no lugar do guardião, com um homônimo no andar, a prosa o põe
onde ele está; e as mesmas 26 perguntas na Sala, com as 11 respondidas pelo que a tela mostra.
