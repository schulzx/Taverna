# Mestre vivo — 24.ª sessão jogada (03/12/2026): o portão do terceiro passo

**Versão:** `7b709016` (v9.691), cópia limpa, navegador sem cabeça com perfil novo. **Uma campanha, 18 turnos,
27 chamadas (17 ao Narrador), US$ 0,059.** Maior pedido ao Narrador: **68.619 caracteres** (teto: 82 mil), média
58 mil. Gareth Punho-de-Pedra, Goliath Caçador; Greta a Andarilha (Feiticeira); Fantasia medieval, terras abertas;
quest «O Pão Que Sai de Noite» **jogada até o fim** (ouvir, seguir, o confronto, a decisão de duas cartas, a
escolta de volta, a recompensa) e o começo da quest seguinte, em outra cidade.

Notas cruas: `s24-notas.txt`, `s24-log.txt`, `s24-rede.jsonl` (scratchpad da sessão).

**O portão não passou.** A quest termina em 16 turnos e a ficha bate; o confronto e a escolta valem ao vivo. Mas a
decisão escrita com palavras próprias, que era o centro deste passo, falhou duas vezes, e nas duas a prosa narrou a
escolha como feita.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| o que falta, na tela | abertura, T3, T6 | «Falta: falar com Varek» na nota da quest; «⚑ Seguir Hilda…: ainda não basta — falta…» quando cheguei e o passo não fechou |
| o passo «ouvir» entrega a conversa | T3 | «DE FATO Varek me conta agora: …» e «✓ Ouvir Varek» |
| ir por frase a quem está longe | T2, T6 | «Ir até o Posto Perdido · 5 min», com o porquê («Varek trabalha no Posto Perdido») |
| **a opção do confronto dita com palavras próprias** (K) | T7 a T9 | três frases sem o nome da opção marcaram Espreitar, Recuar e Capturar, sem chamada de IA; nenhuma caiu em «Do seu jeito» |
| o dado do confronto | T10 | «🎲 Espreitar · Furtividade 16 + 4 = 20 · precisa de 13 — passou», o fato na pauta, o passo fechado |
| a decisão aberta não se fecha sozinha | T11 | conversei sobre o que estava em jogo: «continua por decidir», fato de ferro, e a prosa não resolveu nada |
| a carta confirmada | T14, T15 | com as palavras da carta, ela marca e o botão confirma; o ganho e o custo vão como fato; ◉ 15 → 37 |
| **a escolta, da frase de dois pedidos à entrega** (L) | T16 | «Hilda, venha comigo: vamos voltar agora para o Posto Perdido, até Varek.» → Hilda acompanha, o passo fecha, «★ cumprida» |
| a quest termina e a ficha bate | T16 | +125 XP, +37 moedas, Sais Aromáticos; depois de recarregar: XP 193 = 68 + 125, ◉ 74 = 37 + 37 |
| o paradeiro como fato | T17 | «Gwynn Punho-de-Pedra: pelo que sei, anda na Roda & o Texugo, em Casa clara» |
| o teto | toda a sessão | maior pedido 68,6 mil |

## O que falha (o quarto passo)

| # | a classe | o caso | a causa à vista |
|---|---|---|---|
| U1 | **A decisão por palavras próprias é narrada como feita** (grave; é a S4 da 23.ª) | T12: «Pego a menina pela mão e a tiro deste cais para sempre: ela não volta mais aqui de noite.» → «🎒 Você não tem menina.», nenhuma carta marcada. T13: «Levo Hilda para longe daqui e não deixo mais que ela saia de noite.» (quase as palavras da carta) → «🤝 Hilda não está aqui.». Nas duas a pauta levou o fato de ferro «continua por decidir… ninguém foi levado», e **a prosa desobedeceu**: levou a menina embora | outras portas ficam com a frase antes das cartas (a troca, o «levar alguém»); a pessoa dita pelo que é («a menina») não é a Hilda para o casador; a negação anula a escolha, e a própria carta é uma negação («nunca mais a deixar sair»); quando a frase age sobre a gente das cartas e não marca nenhuma, o turno vai ao Narrador em vez de perguntar «qual destas?» |
| U2 | **Pessoa lida como coisa** | T12: «Você não tem menina.» | o ouvido dá `coisa=menina` a um substantivo que nomeia alguém da cena |
| U3 | **Sexo e raça da gente da quest não chegam** (o item do pacote N não vale ao vivo) | T1: a prosa fez de Varek «um rapaz elfo»; T10: a fera «Quimera o Segundo Sol» virou um homem que recebe um embrulho e tem um navio | `aGenteDoPapel` só lê `mundo.semente`, que o save não tem (a semente do mundo é derivada, como em `quem-e-quem.js#sementeDoEstado`); a bancada e a suíte tinham a semente no estado. E quem está à frente no confronto chega só como nome, sem dizer o que é (bicho ou gente) |
| U4 | **O texto da quest não concorda com quem ocupa o papel** | o papel «mãe» ficou com Varek, homem; o gancho diz «ontem ela ficou acordada» (abertura e T3) | o papel não escolhe pelo sexo, e o texto não flexiona pelo ocupante |
| U5 | **O passo aberto some da pauta cheia** (a S7 da 23.ª, pelo lado do Narrador) | T4: «O que ainda preciso fazer para resolver o caso do pão?» → pauta de 1357 de 1400 sem nenhuma linha do passo | três vetos dizem «quem está aqui» de três formas (~500 caracteres); dois vetos de gente que ficou em outra cidade e ninguém citou (~300, T18 e T20); o passo vai duas vezes quando cabe (A HISTÓRIA e MOMENTO) |
| U6 | **O passo «ouvir» fecha sem a conversa quando a frase procura e pede** | T20: «Procuro Gwynn… e peço que me conte…» → «✓ Ouvir Gwynn», sem «me conta agora» na pauta; a prosa não contou o caso | o fecho pela procura não leva o que a pessoa tinha para dizer |
| U7 | **A prosa inventa gente com pedido, na estrada** | T18: uma mulher pede escolta («Perdi a minha filha na curva»); T19: ganhou nome («Yrsa») | na estrada a pauta não leva os vetos da cidade (trabalho avulso, nome a quem não existe) |
| U8 | **Movimento sem cartão** | T19: a resposta à mulher inventada moveu o herói 80 min («📍 Você está na Roda & o Texugo.») sem cartão nem tempo | duas portas ainda decidem se a frase anda (sobra do segundo passo) |
| U9 | a chegada se contradiz | T18: «você chega a Casa clara» e, na linha seguinte, «Você está na casa de muda — 80 min de caminhada desde Casa clara»; meio dia de estrada saindo às 13:45 sem noite | duas linhas para a mesma chegada |

## Miúdos

- Dois «Varek» na mesma cidade (o recruta e o peregrino); o veto lista «Varek, Varek».
- A nota e a linha do que falta dizem a mesma coisa de três jeitos e cortam no meio («vencer X ou dar de cara com X; encontrar X frente a frente»; «estar no Trapiche; ir ao Trapiche»).
- «⚑ … continua por decidir» entra antes da fala do jogador.
- Hilda continua em `acompanham` depois de entregue e da quest cumprida.
- «Brigid Voz-Grave (ficou em O Posto Perdido)» com o herói no Posto Perdido; «quem atende O Cálice Torto» na lista de quem está no Posto.
- Textos: «0.5 dias de estrada», «ainda não te viu», «ficou em O Posto Perdido».
- A frase de espera com segundo pedido («espero a noite e sigo Hilda») só abre o cartão de esperar; o cartão vai até 4 h e a noite estava a 12.
- O chip «Mercado — há quem venda por aqui» na casa de muda.

## O que não foi coberto

A carroça na estrada e a noite ao relento (a viagem de meio dia fechou num clique), a luta (a carta escolhida evitou a
fera), magia de área, celular.
