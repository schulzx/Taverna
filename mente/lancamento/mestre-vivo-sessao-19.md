# Mestre vivo — 19.ª sessão jogada (29/11/2026)

**Versão:** `4da4961` (o código da v9.685), cópia limpa, `?mestre=1`, navegador sem cabeça com perfil
novo. **Campanha:** Eira da Foz, Meio-orc Feiticeira, Artista Itinerante; Fantasia medieval · Terras
abertas; tom Cronista; companheira Lysa (Caçador); Pedra escura. Quest «O que desce ao anoitecer» (a
mesma da 18.ª, noutro mundo). **41 turnos, 50 chamadas de IA, US$ 0,187** (o contador do próprio jogo).
Registros no scratchpad da sessão: `s19-notas.txt`, `s19-log.txt`, `s19-ouvido.txt`, `s19-rede.jsonl`,
`s19-prosa.json`, `s19-cartao.jpg`.

## Os números contra a 18.ª

| medida | 18.ª | 19.ª |
|---|---|---|
| trocas em que prosa e ficha concordam | 13 de 29 (45%) | **10 de 12 (83%)** |
| furto sem dado | 5 de 12 | **0 de 3** |
| falas do Mestre com «tu» | 20 de 59 (34%) | **3 de 41 (7%)** |
| leitora: mediana · máximo · acima de 2,5 s | 1,0 s · 1,8 s · 0 | **2,2 s · 8,1 s · 4 de 9** |
| chamadas por turno | 1,4 | 1,2 |
| do primeiro toque à primeira narração | — | 2 toques, 33 s (sem estrangular a rede) |
| a quest principal fechou | sim (T37) | **não: travou no último passo** |

O portão da Onda 1 pede 0 divergência prosa × bolsa em 40 respostas. Foram **3** (T3, T24, T30).
**Não fecha**, e a distância encurtou muito.

## O que a v9.685 consertou, visto ao vivo

- **A compra com oração de moldura** («Antes de sair atrás do rastro, compro uma corda…»): lida.
- **«Compro duas tochas no balcão de mantimentos»** (falhou na 18.ª): entra na ficha, uma linha, prosa igual.
- **Furto de moeda e de objeto:** o dado existe sempre (3 de 3), com o preço de falhar dito.
- **Fiado:** «Aqui não se vende fiado: aqui se paga na hora, e você não fica devendo nada.»
- **Empréstimo:** uma linha, a dívida aparece no fio com o prazo, a seção «A MÃO» a leva ao Narrador.
- **A surpresa:** o cartão do encontro passou de «ainda não te viu» a «já te viu» depois da luta.
- **O cartão da sessão** («A noite do vinte»): retrato, lugar, o 20 natural com a frase, semente. Está
  pronto para ser partilhado. O gancho de saída («Fica por dizer… Da próxima vez…») existe.

## Os defeitos, por classe (o que a próxima correção fecha)

**P0 — travam o jogo ou desmentem a mesa**

1. **A quest principal trava no último passo.** As duas cartas em aberto só oferecem caminhos por uma
   pessoa (Wystan). Falar com ela não vira carta (T24, T25). **A jogada que o próprio quadro escreve
   é relida como frase livre e perde a intenção:** «Puxar pelo que se conta: como lhe chegar sem ser
   visto» (anunciada como Saberes) virou teste de Furtividade (T17); «Apertar Wystan até falar»
   (anunciada como Intimidação) não rolou dado nenhum (T26). *Classe: a oferta do sistema não carrega
   a própria intenção até a resolução.*
2. **O clímax não acontece onde a quest manda.** Fui «encarar o que desce ao anoitecer na toca» duas
   vezes, no lugar e na hora certos (T19, T33): nada. A criatura apareceu como encontro **de estrada**
   quando saí da cidade (T34). *Classe: o encontro da criatura da quest está preso à viagem, e não ao
   passo que a declara.*
3. **A criatura do encontro não é presença.** Com o cartão aberto, «disparo um raio da varinha nela»
   foi lido como luta **contra a Lysa** (a companheira), sem dado, e a prosa narrou o raio acertando
   (T35). É a classe que ficou aberta na 18.ª, agora confirmada.
4. **O trato por «você» não chega à tela.** O órgão converte as três falas em Node; a tela mostra
   «Tu queres apertar». Causa lida no `App.jsx`: `aplicarResposta(resp)` publica a mensagem **antes**
   do portão e do trato; a prosa limpa só vai ao histórico. *Classe: quem limpa a prosa age depois de
   ela ser publicada.* A suíte da peça estava verde.
5. **Quem está em cena continua errado em quatro formas:** figurantes da prosa viram candidatos com
   rótulo cru («Mulher do balcão secando», «Homem», T5); o chip duplica a pessoa com quem se falou
   («Wystan, Wystan, de O Posto Partido, em Pedra escura», T24); as testemunhas do crime são gente
   de outro lugar (T21); a banca responde de onde não está (T9, T28).
6. **A ação de duas partes perde uma.** «Volto pra Terra Torta e desço ao jazigo»: o sistema fez a
   primeira perna e a prosa narrou as duas (T30); «desço ao jazigo e espero até amanhã»: só a espera
   (T31); «subo no telhado para ver o rastro»: virou ida ao quarto de cima, e o 20 natural não deu
   o que a ação buscava (T10).

**P1 — o jogador sente**

7. **A leitora ficou lenta:** 4 de 9 acima de 2,5 s, três perto de 8 s, somados antes do Narrador. E
   é chamada com o ouvido a 0,9 de confiança.
8. **O preço que o cartão não diz:** esperar 23 h deu «Exausto (desvantagem)» sem aviso (T31).
9. **«Encontro médio — o padrão de um dia»** levou a heroína de 15 a 4 e a companheira de 12 a 2 numa
   rodada (T40). O rótulo mente para um grupo exausto de nível 1.
10. **Ser visto furtando não custa nada:** três flagrantes, um dentro do posto da guarda, zero
    consequência (T8, T9, T29).
11. **Pedir e pagar na estalagem** vira pergunta «de quem?» e depois «prova de graça» (T5).
12. **A seção «A MÃO» contradiz o recolhimento:** peguei o chicote e ela disse «ninguém acha» (T13).
13. **Molde com buraco:** «Não há  na mão de Mabel que se tome» (T15); «nada saiu da bolsa de quem
    estava ao seu lado» (T9).
14. **A visita do coração não olha a cena:** Bryna «vem ter com o herói» no meio do confronto na toca,
    e o Narrador pôs a fala dela na boca de outra pessoa (T20).
15. **O Narrador ainda inventa objeto:** «a sua espada» (T1), «a ponta da bainha» (T17), a pá entregue
    à Lysa (T24), o chicote «partido em dois» no chão (T30).
16. **Gênero:** «é a vez dele» e «Feiticeiro» para a heroína; Wystan é «ele» e «ela» na mesma sessão.
17. **A linha do sistema nasce antes da frase do jogador** em toda troca; **mover por botão custa três
    toques**; a opção «Lutar» é um `div`, não um botão; o botão «Você achou: Chicote de Aço» fica
    depois de recolhido; **o maior pedido teve 85,7 mil caracteres** (o teto é ~82 mil).

## O que não consegui provar

- **A magia de área na luta:** a prévia aparece («1 inimigo · PEGA Lysa»), mas o lançamento não
  confirmou pelo arnês sem cabeça; depois disparou junto com «esperar». Não sei se é do jogo ou do
  arnês. Confere-se à mão.
- **A reação da vítima e a paciência:** nenhum furto teve sucesso (dados 5, 5, 2), então nada foi tomado.
- **A cobrança de dívida, o chão da luta por tipo de lugar** (a luta abriu em «caverna» com a ficha
  num jazigo e o encontro «na estrada») e **o fim da quest**.
