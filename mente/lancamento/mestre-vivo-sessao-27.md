# Mestre vivo — 27.ª sessão jogada (05/12/2026): o portão do sexto passo

**Versão:** `fffb891d` (v9.695), cópia limpa, navegador sem cabeça com perfil novo. **Uma campanha, 29 jogadas
(22 frases e os cliques de cartão, luta, descanso, estrada e escolha), 36 chamadas pagas, US$ 0,158.** Maior
pedido medido ao Narrador: **75.232 caracteres** (teto: 82 mil). Dagon o Andarilho, Meio-orc Guerreiro
(sorteado); Lysa Sombravinda (Monja); Fantasia medieval, terras abertas, espinha «Mistério em Camadas».
**Duas quests cumpridas, jogadas:** «O Pão Que Sai de Noite» (conversa, dado, luta, escolta) e «As Mãos Que
Curam» (viagem de um dia com encontro na estrada, duas pistas, confronto com o servo, luta, decisão de três
caminhos). A terceira, «O Enforcado de Amanhã», ficou aberta no primeiro passo.

Notas cruas: `s27-notas.txt`, `s21-console.txt`, `s21-ultimo-pd.txt`, `save.json` (scratchpad da sessão, pasta
`s21-arquivo/s27/`).

**O portão não passou, e o defeito grave da 26.ª está fechado.** O servo do vilão, morto na segunda quest, era
o servo planejado da terceira: ela nasceu com **outro** servo, com marco próprio, e não fechou passo nenhum
sozinha (Y1). O que segura o portão agora são três classes, todas de ficha ou de mundo que mente:

1. **a paga de uma quest sumiu da ficha** (+100 XP e +37 moedas dados na tela e perdidos em seguida), e a causa
   está lida no código;
2. **a gente da quest não está onde a história da própria quest a põe** (a menina que a quest leva ao covil
   nunca saiu de casa para o sistema; a condenada que «pede pela grade da cela» anda solta noutro lugar);
3. **levar uma pessoa por frase não existe**: três frases de escolta foram narradas como feitas e o sistema não
   executou nenhuma (só o botão «Levar Orla junto» faz).

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| **a quest só se cumpre jogada** (Y1) | T19, T20 | Ingrid, a Mão Fria, morta em luta na 2.ª quest, era o `servo` planejado da 3.ª. A 3.ª nasceu com `marco=68` e servo trocado, e abriu com «⚑ Ouvir Nyla… ainda não basta» |
| o pronome chega ao destino (Y3) | T1 | «Onde encontro Nolan…? Quero ir falar com ele agora.» → cartão «Ir até a Oficina Devota · Nolan trabalha na Oficina Devota» |
| a banca atende onde está, e a recusa é de verdade (Y2, Y4) | T3 | «Vou até a Raiz Amarga e levo as ataduras de linho.» → «🛒 A Raiz Amarga atende aqui mesmo» e «◉ Não chega: você tem ◉ 15»; ficha igual |
| uma lista só de presentes (Y5) | T2 | «aqui estão só…» e «PRESENTES…» com os mesmos nomes; nenhum veto contraditório (mas ver «Lysa duas vezes» abaixo) |
| dois pedidos numa frase | T4 | «Espero anoitecer e sigo Orla, escondido, até o Ringue do Monge.» → cartão de ir com «⚑ «Espero anoitecer» fica para depois»; Furtividade antes da prosa |
| a frase marca a escolha do confronto | T5 | «saco a espada e avanço…» marcou «Lutar» |
| quem caiu na luta é dito, e o golpe final é do jogador | T6, T14, T19 | «foi para matar… está morto»; «Batedor 3 0/4 (poupado)»; a prosa usou a solução «matou» da quest para Ingrid |
| a luta com mais de um inimigo | T14 | três batedores, ordem da rodada à vista, intenção de cada um, 2 rodadas |
| a estrada | T13, T14 | encontro com cinco saídas, cada uma com chance, dado, tempo e preço de falhar antes do clique |
| a carta essencial vira, com preço | T17 | Persuasão 15 contra 16: Petra se fecha, e a pista entra |
| o nome de quem ainda não se conhece fica guardado | T18 | «FRENTE A FRENTE · quem guarda as cartas · ainda não viu você» |
| **a decisão por frase livre** | T20 | «Queimo as cartas sem ler, na frente de Petra.» → painel com os três caminhos, «você ganha / custa» em cada um, e o botão já apontado pela frase; +188 XP, +74 moedas, a espada; tela e save 54 → 148 juntos |
| quem não está, não está | T22 | «🤝 Nyla a Andarilha não está aqui.», e a prosa obedeceu |
| o descanso | T12 | cartão «Dormir · uma noite», tela da noite, PV e PM cheios, 2 rações |
| o nível | T19 | nível 2 na tela da vitória, com o ponto de atributo escolhido ali |

## O que falha (o sétimo passo)

| | a classe | o turno | o que aconteceu | a causa à vista |
|---|---|---|---|---|
| **AB1** | **a ficha perde o que o sistema deu** (grave: a ficha mente) | T11–T13, T18–T19 | «✦ +100 XP · +37 moedas» ao fechar a 1.ª quest: a tela mostrou 67 moedas enquanto o Mestre respondia; depois da prosa, tela e save voltaram a 30 moedas e 123 XP, e assim ficaram. No T18, «✧ A bolsa de uma aposta… +22 moedas» também não ficou (42 antes, 42 depois), e a prosa seguinte narrou «as moedas que você guardava — vinte e duas — somem do cinto» | `src/App.jsx`, `enviar(conteudo, persAtual, …)`: quando quem chama passa a ficha (o chip da escolta, a volta do dado), `aplicarResposta(resp, persAtual, …)` (~12165; `let pers = persAtual \|\| personagemRef.current`, ~11015) parte da ficha de **antes** da corrida das quests «antes da pauta» (Pacote W, ~11856), que já tinha pago. A resposta regrava a ficha velha. Desde o W, um órgão escreve a ficha no meio do turno, e a ficha do argumento ficou velha. Lido no código para o T11; para as 22 moedas do T18 e o «furto» narrado é a hipótese (o balanço do turno seguinte veria as moedas sumirem e mandaria o Narrador contar), a confirmar na bancada |
| **AC1** | **a gente da quest não está onde a história a põe** (grave: a quest engana) | T7–T10, T21–T22 | «Seguir Orla de noite até o Ringue do Monge»: a prosa e «O QUE ACONTECEU» põem Orla no Ringue, e o sistema a tem na Oficina Devota («DE FATO Orla: anda na Oficina Devota»). «O Enforcado de Amanhã»: «pede, pela grade da cela», e o sistema diz «Nyla não está aqui (anda no Adro Honesto)», com chip para ir lá; Fendrel: «anda no Adro Honesto a estas horas, rezando e cobrando». O juiz Magnus (`do: "cela"`) foi narrado na cadeia com a lista dizendo «Em cena: Fendrel» | o papel de gente nasce com o `local` do elenco, e a quest não diz onde a pessoa está em cada etapa. A etapa `["todos", ["esteve","lugar:cela"], ["conversou","papel:acusado"]]` pressupõe a pessoa naquele lugar, e nada a põe lá |
| **AC2** | o sucessor do servo não olha o tamanho do herói | T20 | o sucessor de Ingrid é «Dragão Ancião a Bruxa do Pântano», para um herói de nível 2 (não cheguei à luta) | `papeisDePe` sorteia o sucessor sem a escala que o servo original tinha |
| **AD1** | **levar alguém por frase é narrado e não acontece** (grave: ação narrada que o sistema não executou) | T7, T8, T10 | «Pego Orla pela mão e a levo de volta para o pai dela.»: a prosa narrou a entrega inteira («Orla larga a sua mão e fica ao lado do pai»); o herói não saiu do lugar, Orla não acompanha, «⚑ …falta ter Orla ao seu lado». Nenhum cartão, nenhuma recusa. «Orla, venha comigo…» e «Quero que ela venha comigo» idem. O chip «Levar Orla junto» (T11) fez tudo num clique | a escolta só tem a porta do botão; o ouvido lê «agir»; o destino dito por relação («o pai dela», «para casa») não se resolve |
| **AD2** | lugar casado por palavra comum, outra vez | T8 | «…vou levar você para casa.» → cartão «Ir até a casa de muda · fora dos muros, 58 min» | o nome do lugar casa pelo núcleo genérico («casa») sem o que o distingue |
| **AD3** | o tempo do cartão de ir, de fora dos muros | T9 | da casa de muda (58 min fora): «Ir até o Ringue do Monge · dentro dos muros, a 5 min a pé» | o cartão mede como se o herói estivesse dentro |
| **AE1** | a mesma pessoa duas vezes em cena | T18 em diante | «Em cena: Petra Punho-de-Pedra, Lysa, serviçal, Lysa Sombravinda, mestra de ofício, Monge e mais 1» | a companheira entra pelo grupo e pela cena, com nome curto e nome inteiro |
| **AE2** | a busca que falha e acha | T18 | Percepção 1, desastre: «↯ Você revira o que dá e não encontra» e, no mesmo turno, «✓ Saber o que dizem as cartas», «✧ A bolsa… +22 moedas», «+60 XP — um segredo arrancado ao lugar» | a linha do dado e as linhas da quest não se conhecem; o extra saiu num desastre (a regra da fase QQ: extras só no sucesso) |
| **AE3** | o que a quest contou não chega a quem joga | T16 | «✓ Ouvir Petra…» fechou na chegada; a pauta trazia o fato inteiro («cura a vila de graça há vinte anos… marca portas com giz»), a prosa só disse «As portas marcadas não mentem» | o fato da quest só existe na pauta; se o Narrador não o entrega, o jogador nunca o lê |
| **AE4** | o recolhimento da tela da vitória chega um turno depois (Y6 não valeu) | T7 | «FATO DESTE TURNO: … entrou Retalho de Couro, Frasco de Fúria» e três «[RECOLHIMENTO — JÁ APLICADO]» no turno seguinte ao da vitória; no T14, «🧺 No chão: Retalho de Couro — toque em EXAMINAR» saiu depois de eu já ter recolhido | o recolher da tela da vitória acontece depois do pedido do desfecho |

## Miúdos

- Os números do mesmo movimento não batem (de novo): cartão «1 dia de estrada», tela «faltam 4 h», prosa
  «Quatro horas ao sul»; Percepção da estrada passou (16 contra 14) e a prosa narrou «duas horas perdidos».
- Cliques a mais: partir pede três (chip, cartão, «Partir»); dormir pede dois («Dormir · uma noite» duas vezes).
- Balanço das lutas: o primeiro inimigo do jogo foi um gigante de golpe 10–26 contra 24 PV (deixou o herói em
  6), com espólio lendário e poder único; o «encontro médio — vai doer e vai gastar» da estrada foram três
  batedores de 4 PV que caíram com um golpe cada.
- T4: duas prosas e duas linhas «+17 XP — um lugar por onde você nunca tinha passado» no mesmo turno; «a lua
  sobe» às 08:15; o bicho de nome guardado virou «um rato do tamanho de um gato» (era um gigante).
- T3: sob a recusa da compra, a prosa ofereceu «um retalho de linho» de presente.
- T15: o dado de Percepção da chegada falhou e não custou nada (um relâmpago que «quase» cai).
- T12: «a ferida nova na sua testa» com os PV cheios; «Sentar-me com Morgane» sem Morgane em cena (e ela aparece
  depois em cena noutra cidade).
- T11: a quest fechou sem cena de entrega (Nolan em cena, e a prosa não o deixou receber a filha).
- Trejeito de ficha transcrito («ri antes de terminar a frase»); «os olhos indeliverados»; «Officina».
- «Poupar — cai desacordado, vivo» para uma mulher.
- O passo «Tirar as cartas…» diz «falta vencer quem guarda as cartas ou dar de cara com quem guarda as cartas».

## O que não foi coberto

A luta com o sucessor do servo (AC2), a terceira quest além do primeiro passo, a compra «pelo preço de sempre»,
a magia, o celular, e recarregar a página no meio da sessão. O Juiz acusou achado em 30 das 36 chamadas e não
li cada um.
