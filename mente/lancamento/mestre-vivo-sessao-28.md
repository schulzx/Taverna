# Mestre vivo — 28.ª sessão jogada (07/12/2026): o portão do sétimo passo

**Versão:** `07ff32ae` (v9.696), cópia limpa, navegador sem cabeça com perfil novo. **Uma campanha, 20 jogadas
(16 frases e os cliques de cartão, encontro, luta, escolha e descanso), 22 chamadas pagas, US$ 0,077.** Maior
pedido medido ao Narrador: **72.676 caracteres** (teto: 82 mil). Cedric o Manco, Meio-orc Caçador (sorteado);
Gareth Cinza-Antiga (Ladino); Fantasia medieval, **A Torre**, espinha «Jornada do Herói». Foi a primeira sessão
do lote num mundo de outra forma (a Torre, onde só se sobe de andar depois que o guardião cai).
**Uma quest cumprida, jogada:** «O Que Desce ao Anoitecer» (cartão de ida, conversa, dado com preço, encontro,
luta, decisão de três caminhos). A segunda, «O Pão Que Sai de Noite», fica num andar de cima e **não pôde ser
alcançada**.

Notas cruas: `s28-notas.txt`, `s21-console.txt`, `s21-rede.jsonl`, `save.json` e `save-depois-da-paga-1.json`
(scratchpad da sessão, pasta `s21-arquivo/s28/`).

**O portão não passou.** O sétimo passo vale ao vivo no que a sessão alcançou (a paga fica na ficha depois de
dormir, levar alguém por frase acaba em cartão que diz quem vem, o dado que falha não desmente o achado). O que
segura o portão agora são três classes, e duas delas só apareceram porque a sessão entrou por portas que as
outras não usaram:

1. **na Torre, a luta com o guardião do andar não abre por caminho nenhum**, e sem ela não se sobe: a campanha
   fica sem saída no primeiro andar;
2. **o texto de uma carta de escolha foi lido como frase livre** por uma porta nova (a de levar alguém), o
   turno acabou em pergunta, e **o save ficou sem a paga** até o turno seguinte (recarregar ali perde 52 moedas
   e 100 XP para sempre);
3. **uma frase de duas ações («volto para X e alugo um quarto») foi narrada como feita** e o sistema não moveu,
   não propôs e não recusou.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| a frase de ir acaba em cartão | T1, T14 | «Vou até a Última Brasa ver o que sobrou do curral.» → cartão «Ir até a Última Brasa · 5 min · Freya Filho da Névoa trabalha aqui» |
| a carta essencial vira, com preço (QQ) | T3 | Investigação 15, d20 13: «⚖ Você chegou lá, mas as horas se foram nisso», pista entra |
| **o dado que falha não desmente o achado** (AE2) | T3 | a prosa mostra as garras e a porta arranhada; nenhum «não encontra» ao lado |
| **levar alguém por frase acaba em cartão que diz quem vem** (AD1) | T4 | «Freya, venha comigo até o Balcão do Degrau…» → cartão «Ir até Balcão do Degrau · ⚑ Freya… quer mais 13 dias de estrada juntos antes de decidir», dito antes do clique e repetido na tela depois |
| a recusa é dita na tela | T5 | com a fera à frente, a frase sobre outra pessoa recebe «O que desce ao anoitecer está à sua frente: primeiro, o que você faz?» |
| o encontro antes da luta | T5 | Espreitar 65% · Falar («não ouve propostas») · Capturar 40% · Lutar · Recuar, cada um com dado, tempo e preço de falhar |
| o recolhimento da vitória (AE4) | luta | «Recolher tudo» na tela da vitória; as quatro linhas «🤲 Você recolhe» saem no mesmo passo, e a pauta do turno seguinte não trouxe fato atrasado do recolhimento |
| a conta da luta bate | luta | 62 + 13 = 75 moedas e 34 + 31 = 65 XP, tela e save juntos |
| a decisão de três caminhos, com «você ganha / custa» | T6 | painel completo, e o campo «diga com as suas palavras» |
| o Mestre responde com a verdade do sistema | T8 | «Onde encontro a Fenna?» → «Está em Limiar de Ferro, no Andar 22 — da Ferrugem» (é o que o plano da quest diz) |
| **a paga fica na ficha depois de dormir** (AB1) | T15 | 127 moedas e 165 XP antes e depois do descanso longo, tela e save juntos; rações 10 → 8 |
| nome comum não abre lugar errado (AD3) | T16 | «Vou para casa.» não abriu cartão de lugar nenhum |
| quem ficou vivo continua em cena | T13 | a fera levada viva à praça aparece entre os presentes da pauta no turno seguinte |
| a companheira uma vez só em cena | toda a sessão | Gareth aparece uma vez em cada lista |

## O que falha (o oitavo passo)

### AF · a carta do sistema lida como frase, e o save sem a paga (grave)

**AF1 — o texto da carta de escolha entrou pela porta de frase livre.** T6: «Escolher: levar Troll a Viúva de
Ferro viva, de coleira, até a praça». O motor aplicou a escolha (★ cumprida, «✦ +100 XP · +37 moedas», «✧ +15
moedas»), e a frase da carta partiu para o turno como `fraseDoSistemaRef` (`confirmarAEscolha`, App.jsx). A
porta de levar alguém, nova no sétimo passo, leu «levar Troll… até a praça» como pedido do jogador e respondeu
«🧭 Para onde você quer levar Troll a Viúva de Ferro? Diga o lugar ou a pessoa.». O turno acabou em pergunta,
**sem a narração do fecho da quest**; ela só saiu no turno seguinte, quando respondi «Para a praça.».

**AF2 — o turno que sai cedo não grava a ficha viva.** No mesmo instante a tela mostrava 127 moedas e o save,
gravado depois da pergunta (a última mensagem dele era a pergunta), guardava `personagem.moedas = 75` e
`xp = 65`, com a quest já `concluida` e `aplicadas.o_que_desce_ao_anoitecer = 5`. **Recarregar nesse intervalo
perde a paga para sempre.** O turno seguinte acertou o save (127 / 165). É a classe do AB1 por outra porta: o
sétimo passo provou as entradas do turno e não as saídas cedo (pergunta, recusa, proposta).

### AG · a luta que só o Narrador abria (grave, sem saída)

**AG1 — o guardião do andar.** Na Torre a pauta diz «subir de andar: a passagem está fechada até Kolvar cair,
e quem a abre é o sistema», e a tela dá o botão «Enfrentar Kolvar». T9: o botão envia «Vou enfrentar Kolvar,
que guarda a passagem deste andar.», o ouvido lê `lutar`, a prosa mostra o guardião à frente, e **nada abre**:
nem luta, nem encontro, nem recusa. T10 («Saco o arco e ataco Kolvar, o guardião da escada.») e T11 («Subo a
escada rumo ao Andar 22…») dão prosa e mais nada. O código ainda diz de quem era a porta: `guardiaoPorNome`
(`lei-da-forma.js`) serve «quando o Mestre abre a luta contra o guardião», e desde que nada entra pela IA
ninguém a abre. **A segunda quest da campanha fica num andar de cima: sem saída.** A classe é todo inimigo que
o sistema conhece e nenhuma porta do sistema põe à frente do herói (conferir chefes do mundo, nêmesis e chefe
de masmorra, que usam o mesmo desenho).

### AH · a frase de duas ações que não acaba em nada, e miúdos de texto

**AH1 — ir e fazer na mesma frase.** T13: «Volto para a Última Brasa e alugo um quarto para dormir até
amanhã.» → ouvido `mover`, nenhum cartão, nenhuma recusa. A prosa narrou a chegada e Freya oferecendo «Quarto
para uma noite. Cinco moedas.», contra dois vetos da pauta (narrar chegada a outro lugar; Freya falar ali). O
herói continuou no Balcão do Degrau. A mesma ida sozinha (T14, «Volto para a Última Brasa.») deu cartão.

**AH2 — alugar um quarto.** T15: «Alugo um quarto e durmo até amanhã.» → «🤝 Ninguém aqui cede isso: nada muda
de mão.» e «⛺ Você monta acampamento dentro da Última Brasa — sob algum teto». O descanso funciona; o texto é
de acampamento dentro de uma estalagem, e a recusa desmente o preço que a prosa do T13 tinha dado.

**AH3 — o convite curto com texto de recrutamento.** T4: pedir a alguém que ande cinco minutos junto recebe
«quer mais 13 dias de estrada juntos antes de decidir». A recusa é honesta e vem antes do clique; a frase é a
de entrar para o grupo.

**AH4 — um fato velho na pauta.** No turno do «Enfrentar Kolvar» o FATO DESTE TURNO era um preço que ninguém
perguntou («Dente grande demais para ser de bicho comum custa ◉ 38 (A Âncora do Vigia)»).

## Miúdos

- A prosa da vitória pôs alguém dizendo «Deixa pra lá. Não vou ser eu a acabar com o que já foi puxado
  demais» antes de o jogador decidir o destino da fera (a decisão era a carta de três caminhos).
- «✧ A bolsa de uma aposta… +22 moedas» ao chegar pela primeira vez a um lugar, sem ninguém procurar; os
  avisos «Você achou… Examinar» se acumulam (três) e seguem de lugar em lugar.
- Na chegada ao Balcão do Degrau a prosa disse que Ivarr «desceu», com Ivarr da Urze em cena pelo sistema; na
  Última Brasa havia um «Ivarr» na lista de presentes.
- O rótulo «Encontro médio — um golpe só pode derrubar alguém do grupo» para um herói de nível 1.
- Dois botões iguais «Falar com Menino» na abertura.
- «o Sineiro guarda os registros»: nome de ofício que o sistema não tem (o juiz marcou um achado de nome).

## O que não foi coberto

- A gente da quest no lugar que a etapa diz (a criança no covil), o passo de ouvir com a linha «🗣 … conta», a
  quest fechada por turno com dado, o sucessor do servo e a escala dele: tudo isso está na segunda quest em
  diante, atrás do guardião. O save da sessão fica guardado para continuar esta campanha na 29.ª.
- Viagem entre lugares de fora dos muros e os números do movimento na estrada.
- Compra e venda.
