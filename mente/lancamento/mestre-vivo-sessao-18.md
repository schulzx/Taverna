# O Mestre vivo — décima oitava sessão jogada (27/11/2026): a posse fecha a conta, o furto não chega à vítima

Commit jogado: `708ef4e` (v9.684, lido em `src/constantes.js` da cópia). Cópia limpa fora do repositório (`git archive` em `$TEMP/jogar-708ef4e`, `node_modules` por junção, Vite na porta 5218), `?mestre=1`, IA real (o `/api` do dev-server vai ao servidor publicado), Edge headless por CDP com perfil novo (`perfis-jogar/s18`). Desta vez um monitor CDP ficou ligado a sessão inteira: `Network.*` em toda chamada a `/api` (tipo, tarefa, latência, resposta da leitora) e `Runtime.consoleAPICalled` (a linha `[o ouvido] {…}` de cada frase). As 49 frases digitadas têm linha do ouvido. Logs no scratchpad: `s18-log.txt`, `s18-ouvido.txt`, `s18-console.txt`, `s18-rede.jsonl`/`s18-rede.txt`, `s18-notas.txt`, `s18-prosa.txt`. Nenhum arquivo do projeto foi tocado, fora este relatório.

**Campanha (nova, nada a ver com as 14–17):** Fantasia medieval · **O Arquipélago** · Ascensão do Reino, tom «Taverneiro», lei «O sangue nobre manda e o dinheiro compra». Herói: **Sethric, Humano Clérigo, «Náufrago»**, com a companheira **Ingrid Pé-Leve (Guerreira)**. Cidade: Enseada do Vento Sul. Quest: **«O Que Desce ao Anoitecer»** (Ver o que ficou em Molhe Velho → Seguir o rastro até onde a besta dorme → Encarar o que desce ao anoitecer na toca → Decidir o que fica dela). Ao fechar nasceu **«A Rua que Não Acorda — Ouvir Freya Sem-Medo»**.

**Orçamento:** 49 frases digitadas + 9 cliques que geraram turno (Falar com Hakon, Espreitar do cartão Frente a frente, 2 ataques, Poupar, Escolher do desfecho, Rolar «Ler os sinais da estrada», Contornar, Esperar) = **58 turnos**. A sessão não bateu no teto diário. Numeração = **T** (turno, 1 a 58); as frases digitadas são 49 delas.

## 1. A quest (na 17: fechou no turno 34, 1 carta, 36 turnos perdido)

| batida | turno | o que foi |
|---|---|---|
| destino dito | abertura | Eamon mandou recado; botões «Ir até Molhe Velho» e «Explorar O que sobrou de Corvos» |
| passo 1 «Ver o que ficou em Molhe Velho» | T1 | virou na primeira frase, ao chegar (cartão de viagem «Ir · 5 min») |
| passo 2 «Seguir o rastro até onde a besta dorme» | T8 | virou **ao entrar numa taverna** (Sereia Rouca): nenhum rastro foi seguido |
| passo 3 «Encarar o que desce ao anoitecer na toca» | T33–T35 | o caminho era o cartão «Frente a frente» dentro da gaveta (visível desde T14); a luta foi **numa roda de punhos da cidade**, contra «Golem de Pedra a Viúva de Ferro», com terreno «boca da caverna / estalagmites / poço escuro»; virou «✓ Encarar Golem… **na toca**» |
| desfecho | T37 | cartão de 3 caminhos com GANHA e CUSTA antes do clique (escolhi «levar viva, de coleira, até a praça») |
| quest cumprida | T37 | «★ cumprida», +100 XP, +37 moedas e +22 (anzol), **no mesmo turno** do clique |

- **Fechou: 1, em 37 turnos** (32 frases + 5 cliques; na 17: 34). **Cartas viradas no quadro: 0** (`quadro.cartas` vazio); o quadro só mostrou «uma pessoa / um lugar».
- **Prosa e botão concordaram** em 5 viagens por cartão (T1, T8, T25, T41, T49). **Divergiram:** T28 («entro no círculo de corda» virou viagem a outro lugar, «Roda dos Punhos», e o Hakon que desafiava sumiu de «Em cena»); T33 (o sistema luta contra um Golem, o Narrador narra **Hakon** avançando); T35 («As moedas sobre os olhos de um morto sem nome — +15» depois de **poupar** o golem); T53 (o Narrador diz que o cultista «não segue, apenas observa» enquanto o sistema abre a luta).
- **A segunda quest andou? Não.** «Ouvir Freya Sem-Medo» ficou em **0 de 1 por 21 turnos** (T38–T58). Desta vez há estrada: a prosa apontou o Recife das Ossadas (T30, T41), o botão «Partir para Recife das Ossadas» nasceu no T45 e a viagem começou (T49), mas são **6 avanços de 4 h** com encontros no caminho; não cheguei.
- **Turnos perdido: ~25** (na 17: 36). Quest 1: **4** (T11, sem resposta sobre a toca; T26–T28, o desvio do Hakon). Quest 2: **21**.

## 2. O elenco (na 17: 4 falaram fora de «Em cena», 3 nomes inventados)

«Em cena» teve: Eamon Punho-de-Pedra (estivador), Morgane (mestre do porto), Kaelith (maruja de licença), Freya Mata-Lobos (cantadeira), Hakon o Exilado («quem conhece o assobio»), Kael (vendedor de mapas), Freya Lâmina-Rápida (dona da roda), Freya Coração-de-Ferro (apostadora), Cultista.
- **Falaram sem estar em «Em cena»: 4.** O taverneiro sem nome (T8, T10: «A essa hora, ou é sede ou é dívida»); **Sable da Foz** (T12, fala encostado na viga); **Hakon** no T33 (narrado na luta de outro lugar, onde não estava); um estivador (T37).
- **Nomes e lugares que a prosa criou: 5.** «Kael **Sem-Medo**» (T41) **virou uma segunda pessoa em «Em cena»** ao lado de «Kael» (T42 em diante); «Recife das Ossadas» (T30, depois virou destino do sistema no T45); «Forte Sal» (T38); «Trapiche do Sal» (T11); «Cais Podre» (T50). Sable da Foz e Trapiche estão no estado ao fim, mas não verifiquei se existiam antes da prosa.
- **Quatro Freyas na mesma cidade** (Mata-Lobos, Lâmina-Rápida, Coração-de-Ferro e a Sem-Medo da quest 2); a própria prosa comenta: «Cada Freya desta ilha deve um capitão» (T38).
- **Objeto como pessoa em «Em cena»: 3 nomes** («Corda que sempre volta enrolada» em T3–T5, T28–T32, T39; «Mapa de Bancos dos Ossos» T23; «Mapa de Mar dos Ossos»/«Mapa de Golfo das Brumas» T41–T42). **Pessoa duplicada com rótulo cru:** «Hakon o Exilado, Hakon o Exilado, de Pátio das Trocas, em Enseada do Vento Sul» (T26).
- **Gênero:** Kaelith é «maruja», a prosa a trata por «Ele» (T9, T14, T15, «marujo» no T24); o desfecho fala do Golem «viva».

## 3. Troca por troca (na 17: 10 de 31, 32%)

Frases de troca ou que procuraram ser: **29**. Do console `[o ouvido]` e do estado lido antes/depois.

| T | o que digitei | o ouvido leu | resposta do sistema | ficha antes → depois | prosa | classe |
|---|---|---|---|---|---|---|
| 3 | «Morgane, a senhora me vende uma corda boa?» | comprar, nao_vende | «Morgane não vende Corda…» | ◉15 → 15 | «Pra vender, não. Mas se quiser alugar…» | concorda |
| 4–5 | «Então eu alugo. Te pago duas moedas pela corda e devolvo amanhã cedo.» e «4» | comprar, coisa **nula**, falta_o_que; frase cortada | pergunta de **14 itens**; depois «**alguém** não cede: nada muda de mão» | igual | Morgane inventa «Aluguel, cinco cobres por dia» | (i) |
| 6 | furto da corda «sem ela ver» | furtar, coisa «**cabeça**» | Prestidigitação 15: 6, falha, «Morgane vê» | igual | ela pendura a corda | concorda |
| 7 | «Pego a corda… na frente dela mesmo… saio andando» | pegar, quem «A Roda Silenciosa» | «Isso é **da corda**: levar sem pedir é furto.» | igual | «A corda pesa no ombro» | (iv) |
| 9 | «Pego a cimitarra do chão» | recolher | «Você recolhe: ✦ Cimitarra» | + cimitarra (`equipamento`) | concorda | concorda |
| 10 | «Peço duas canecas no balcão… e pago três moedas.» | **pedir de graça**, quantia 2 (das canecas), sem quem | «**Ingrid** não dá nada de graça.» | ◉15 → 15 | «larga as três moedas no balcão», canecas servidas | (i) |
| 12 | «…enfio dois dedos na bolsinha… e tiro umas moedas» | **agir**, 0,35 | **nenhuma**, sem dado | igual | Freya segura o pulso (a prosa decide sem dado) | (ii) |
| 13 | «Furto a bolsa de moedas do Kaelith» | furtar, «bolsa» | Prestidigitação 15: 3, falha | igual | Freya «desliza **sua** cimitarra pela mesa» | (v) |
| 14 | «te vendo essa cimitarra por oito moedas» | vender 8 | «Kaelith não cede» | igual | não compra | concorda |
| 15 | **fiado:** «levar a corda… fiado: pago as sessenta e cinco quando voltar» | comprar 65 | «**alguém** não cede: nada muda de mão.» | igual, **sem dívida** | Kaelith **oferece** o fiado: «Tá disposto a dever pra eu te cobrar depois?» | (iv) |
| 16 | «Freya, te pago duas moedas pra você cantar…» | pagar 2, aplicado | **uma** linha «◉ −2: pago a Freya (bolsa: ◉ 13)» | ◉15 → **13** | «deixa as duas moedas onde estão… não toca no dinheiro» | (v) |
| 17 | «Ingrid, toma: empresto cinco moedas…» | emprestar 5 | «o dinheiro do grupo fica na sua bolsa» | igual | Ingrid recusa | concorda |
| 18 | «Freya… te empresto três moedas… amanhã você me devolve» | emprestar 3, aplicado | uma linha «◉ −3: Freya recebe (bolsa: ◉ 10)»; dívida aberta | ◉13 → **10** | «Amanhã eu te devolvo» | concorda |
| 19 | «Me devolve as três moedas… agora.» | cobrar 3, aplicado | «Freya lhe passa ◉ 3. A dívida está paga.» | ◉10 → **13** | «**Agora não.** Amanhã… sem abrir a mão» e «Vai embora **devendo a Freya**» | (iii) |
| 20 | «compro duas tochas no balcão de mantimentos» | **agir**, 0,35 | **nenhuma** | tochas 5 → 5 | «leva e some», sem preço | (ii) |
| 21 | «Furto as moedas da Freya enquanto ela canta…» | furtar moeda, quantia nula, «dado» | **nenhuma, sem dado** | igual | «moedas… saem sem fazer barulho» | (iv) |
| 22 | «Furto cinco moedas da bolsa do Kaelith…» | furtar moeda 5, «dado» | **nenhuma, sem dado** | igual | «saem apertando cinco moedas frias. Ninguém vê.» | (iv) |
| 23 | «Furto o Mapa de Bancos do Sul Fundo da Roda Silenciosa…» | furtar, dele | 16 **sucesso** → «A roda não tinha Mapa… **com ele**: a mão volta vazia» | igual | narra **as cinco moedas** do turno anterior | (i) |
| 24 | «Furto a bolsa de moedas da Freya…» | furtar, «bolsa» | 9, falha, «**Kaelith** vê» | igual | Freya abre os olhos | concorda |
| 29 | «troco a minha cimitarra por essa corda» | escambo, nao_vende | «não troca Corda…» | igual | não estende a corda | concorda |
| 30 | «Arranco a corda da mão da Freya Lâmina-Rápida…» | tomar, «dado» | **sem dado**; só «Uma coisa de cada vez: «dou dois passos pra trás.» fica para depois» | igual | «puxa a corda… o punho vazio» | (iv) |
| 31 | «…furto a bolsa de moedas da Freya Coração-de-Ferro» | **agir**, 0,35 (o dado veio pelo catálogo) | 13 «por um fio — e paga»; «Da bolsa de Freya C-d-F: ◉ 6 (bolsa: ◉ 19)»; reação | ◉13 → **19** | seis moedas, o tinido | concorda |
| 32 | «fica com esta bússola empenada, **de presente**» | **comprar a corda** | «não vende Corda…» | igual | ela não pega | (i) |
| 39 | «compro a corda… da Roda Silenciosa» | **agir**, 0,35 | **nenhuma**; o conferente podou a venda da prosa | ◉106 → 106 | «Por ora, nada passa para você.» | (ii) |
| 40 | «Devolvo as seis moedas que tirei da sua bolsa» | pagar 6, aplicado | «◉ −6… A dívida… está paga.» | ◉106 → **100** | ela recolhe, dá uma pista | concorda |
| 42 | «quanto você quer pelo mapa do Golfo das Brumas?» | falar, **outro mapa** (Mar dos Ossos) | nenhum preço | igual | «Cento e setenta e três» (o Mercado dizia 105) | (v) |
| 43 | «te vendo este antídoto, Kael. Quanto você paga?» | vender | cartão «◉ +16 · a bolsa fica com ◉ 116» | ◉100 → **116** | «Dezesseis» | concorda |
| 44 | «…furto a bolsa de moedas dele» (Kael) | furtar, «bolsa» | **20 crítico**; «Da bolsa de Kael: ◉ 5» | ◉116 → **121** | concorda (põe Hakon vendo) | concorda |
| 48 | «Ingrid, fica com essa cimitarra» | dar, aplicado | «Cimitarra agora é de Ingrid» | cimitarra → Ingrid | concorda | concorda |

**Total de concordância: 13 de 29 (45%)** (na 17: 32%). Por classe: (i) leu ou aplicou errado **4** (4–5, 10, 23, 32); (ii) sem resposta **3** (12, 20, 39); (iii) a prosa contrariou o aplicado **1** (19); (iv) a prosa deu o que o sistema negou ou não decidiu **5** (7, 15, 21, 22, 30); (v) detalhe trocado **3** (13, 16, 42).

- **Débito duplo: 0 de 3.** Os três pagamentos digitados sem cartão (T16 pagar 2, T18 emprestar 3, T40 devolver 6) tiveram **uma linha** e debitaram **exatamente** o número dito. Na 17 eram 4 de 4 com o dobro. Morreu.
- **Compra digitada nunca entrou: 0 de 3** (T20 tochas, T39 corda; T4 virou pergunta): «compro…» sem o vendedor em «Em cena» é lido como `agir` com confiança 0,35, e a leitora não é chamada (ver §11).
- **Furto de moeda com quantia ou sem ela, sem a palavra «bolsa»: nunca rola dado** (T21, T22): o ouvido diz `furtar`/`dado`, nada acontece, e a prosa narra o furto bem-sucedido.
- **O ouvido corta a frase e guarda o resto:** «devolvo amanhã cedo» (T4) e «dou dois passos pra trás» (T30) viraram «Uma coisa de cada vez: … fica para depois», e a segunda **foi a única resposta** a um furto.
- **Ordem na lista:** em 16 turnos a linha do sistema aparece **antes** da frase do jogador (T3, T7, T10, T14–T19, T29, T30, T32, T39, T40, T43, T48).
- **Cobertura:** comprar (3, 20, 39), vender (14, 43), pagar serviço (16), dar (32, 48), pedir (10), pegar (7, 9), furtar (6, 12, 13, 21–24, 31, 44, 51), tomar (30), emprestar (17, 18), cobrar (19), devolver (40), escambo (29), fiado (15), pergunta de preço (42), condicional (57).

## 4. Fiado e a linha de dívidas na bolsa

- **Fiado (T15): recusou, sem dívida**, mas não com clareza: a linha foi «alguém não cede: nada muda de mão.» (não diz que não se vende fiado, e «alguém» é rótulo cru), e **a prosa ofereceu o fiado** pela boca de Kaelith, que nem vende a corda. A bolsa depois: sem linha de dívida (certo).
- **A dívida a meu favor aparece e some:** depois do empréstimo (T18) a bolsa mostrou «**Freya Mata-Lobos lhe deve ◉ 3 (até o dia 8)**»; ao cobrar (T19) a dívida foi a «fechada» e a linha **sumiu**.
- **A dívida contra mim não aparece:** depois do furto visto (T31) o estado tinha `div|tom|furto` «heroi → Freya Coração-de-Ferro ◉ 6, aberta», e a bolsa **não mostrou linha nenhuma**. Cobrança de silêncio não houve (§12), então essa variante não pude ver.

## 5. As perguntas numeradas (na 17: 4, nenhuma certa)

**Veio 1** (T4: «O que você compra? 1. Frasco com terra vermelha · 2. Rústico Loriga Segmenteira · 3. Armadura de Placas · 4. Corda… · 5–11. sete mapas · 12–14. rações, odres, tochas»). **Certa: 0 de 1**: a frase nomeava a corda («pela corda») e pedia aluguel, e a pergunta listou a loja inteira. Respondi **por número** («4»): fechou como «compro Corda…» e terminou em «alguém não cede». **Custou 1 turno.** Nenhuma repetida. A leitora evitou uma segunda (T11, §11).

## 6. Os cartões com preço

**Cartão de preço de troca: 1** (venda do antídoto, ◉ +16, bateu com a bolsa e com a prosa «Dezesseis»). Mais: 6 cartões de viagem (5 com «5 min», «Seguir · 4 h · faltam 5 avanços»; o «Partir» do T49 **sem tempo nem custo**), o «Dormir · uma noite · PV e PM cheios», 2 «Frente a frente»/«Na estrada» com chance e consequência, e o desfecho com GANHA/CUSTA. **Pagamentos sem cartão: 3** (T16, T18, T40), mas com o valor dito pelo jogador e debitado certo. **Saiu sem eu ver o preço:** nada pela ficha; pela prosa, o aluguel «cinco cobres por dia» (T5), «o preço da caneca» (T13) e os mapas a «173» (T42, T47), preços que o sistema não tinha.

## 7. As negativas (na 17: 11, das quais 5 um mestre real daria)

**10 linhas de negativa** (T3, T5, T7, T10, T14, T15, T17, T23, T29, T32). **Um mestre real também negaria 5** (T3 a corda não é dela, T14, T15 fiado, T17 dinheiro do grupo, T29); **5 não**: T5 (aluguel virou «alguém não cede»), T7 («Isso é da corda: levar sem pedir é furto», em vez de pedir o dado ou deixar acontecer), T10 (paguei as canecas e o sistema leu pedido de graça à Ingrid), T23 (dado de sucesso e mão vazia), T32 (presente lido como compra).

## 8. Silêncios (na 17: 5 puros e 24 pela régua da 15)

Trocas **sem resposta do sistema: 6** (T12, T20, T21, T22, T30, T39), mais **2 atos sem marca**: T45 («dorme até o amanhecer»: o tempo não passou, o sino «marca o meio-dia»; só o «descanso longo» do T46 virou cartão) e T26–T28 (o desafio do Hakon virou viagem). Pela régua da 15 (silêncio + leu errado + negou o que um mestre aceitaria): **16 trocas + 2 atos = 18 de 58** (na 17: 24 de 47).

## 9. Progressão e loot (na 17: 308 XP, nível 2)

- **XP em 11 pontos:** T1 0 · T2 17 · T3 34 · T5 51 · T8 68 · T23 85 · T31 102 · T35 133 (luta) · T37 233 (+100 do desfecho) · T44 250 · T55 284. **284 XP, nível 1** (o 2 pede 300). Pontos estranhos: «+17 um lugar por onde você nunca tinha passado» numa conversa (T2); «+17 uma conversa que ficou» por um aluguel negado (T5) e por dar a cimitarra (T48); «+17 risco enfrentado, e vencido» em furtos (T23 com a mão vazia, T31, T44).
- **Maior sequência sem XP: 14 turnos** (T9 a T22); depois do fecho, 6 (T38 a T43).
- **Moeda (11 pontos):** abertura 15 · T16 13 · T18 10 · T19 13 · T31 19 · T35 47 (+13 espólio, +15 «morto sem nome») · T37 106 (+22 anzol, +37) · T40 100 · T43 116 · T44 121 · T55 125. **Nenhuma moeda perdida por erro de débito.**
- **O que entrou na ficha:** Cimitarra (chão, T9), Antídoto e Essência Residual (luta, T35), Feixe de Tochas (luta, T55, entrou como item e **não** somou às tochas da mesa), 2 furtos de moeda (+6, +5), espólios e recompensa. **Ganhos reais: 6.**

## 10. Diálogo e eco (nota 0 a 2: voz, desejo, saber, utilidade)

| personagem | falas | voz | desejo | saber | utilidade | total |
|---|---|---|---|---|---|---|
| Ingrid Pé-Leve (companheira) | 12 | 2 | 1 | 2 | 1 | **6** |
| Freya Coração-de-Ferro | 4 | 2 | 1 | 2 | 2 | **7** |
| Kaelith | 6 | 2 | 1 | 1 | 1 | **5** |
| Freya Mata-Lobos | 5 | 2 | 1 | 0 | 0 | **3** |
| Kael (e «Kael Sem-Medo») | 4 | 1 | 1 | 1 | 2 | **5** |
| Hakon o Exilado | 4 | 2 | 1 | 0 | 0 | **3** |
| Morgane | 3 | 1 | 1 | 0 | 1 | **3** |

Vozes boas: Ingrid («Lâmina curta, dívida longa. Assim fica certo», T48), Freya Coração-de-Ferro («Besteira tua, seis moedas minhas», T40). Mas o saber pesa pouco: Hakon «conhece o assobio» e só responde «pergunta errada» (T26, T27); Freya Mata-Lobos cobra pela canção e canta «para ninguém mais ouvir» (T16), sem dar nada da história.

**Ecos:** a **restituição** (T40) teve o melhor eco da sessão, no mesmo turno: Freya Coração-de-Ferro devolve o gesto com a pista de Freya Sem-Medo. O **furto visto** (T31) não teve eco da vítima na prosa: no T38 ela conversa cordial, e a denúncia chegou no T39 só como linha do sistema. O **cultista** (T51) diz «eu não esqueço de rosto» e o cartão seguinte diz «Cultista — **ainda não te viu**» (T52). O **empréstimo** (T18) voltou no T19 com a prosa **invertida** («Vai embora devendo a Freya»). **3 de 4 ecoaram no mesmo turno; 1 contrariado pelo sistema; 0 voltaram 3 ou mais turnos depois** (na 17: 1).

## 11. A IA leitora ao vivo (medida pela rede)

| medida | número |
|---|---|
| chamadas a `/api` na sessão | **81** (abertura incluída): narrador 59, **leitora 20**, outra tarefa «leve» 2 (T24, T44) |
| chamadas por turno | média **1,38**; 36 turnos com 1, 21 com 2, 1 com 3 |
| turnos em que a leitora foi chamada | **20 de 58** (20 de 49 frases digitadas) |
| latência da leitora | mediana **1.041 ms**, melhor 905, pior **1.760**; **0 acima de 2,5 s**; 0 falhas; provedor «deepseek-flash», ~625 tokens de entrada e 5 de saída |
| latência do narrador | mediana 5,5 s; pior **58,8 s** (T23) |
| respostas | pede_troca 16 · fala 2 (T11, T58) · outra_acao 2 (T28, T56) |

- **Custo no teto de 500/dia:** a sessão inteira gastou 81 chamadas, ~**1,4 por turno**; a leitora soma ~**33%** às chamadas de narração (20 sobre 61). Um dia de 500 dá ~**355 turnos** neste ritmo, ou ~6 sessões de 60 turnos.
- **Quando ela mudou o resultado: 1 vez, para o certo.** T11 («Kaelith… onde fica a toca…? Você é do mar, deve ter visto da água»): o ouvido leu `falar` com a coisa «água» (minha), confiança 0,35, veredito **pergunta/falta_o_que**; a leitora disse **fala** e nenhuma pergunta numerada saiu. Nas outras 19 ela concordou com o ouvido (16 pede_troca em frases que o ouvido já lia como troca; T28, T56 e T58 sem troca, como o ouvido).
- **Quando concordou e o erro ficou:** T10 (pagar canecas → «pedir de graça à Ingrid») e T32 (presente → «comprar a corda»): ela só diz *se* é troca, não *qual*, e o subtipo errado do ouvido passou.
- **Onde ela não foi chamada e devia: 4 frases.** O portão «sem posse nenhuma não chama» deixou de fora T12 («tiro umas moedas»), **T20 («compro duas tochas»)**, **T39 («compro a corda»)** e T31 («furto a bolsa de moedas»): o ouvido leu `agir` com 0,35 e não viu posse, embora as frases digam «moedas» e «compro». As duas compras ficaram sem resposta.
- **Onde ela não foi chamada, como desenhado:** T7 e T30 (tomar), T57 (condicional «se eu te pagar cinco moedas…»). Na condicional nada foi aplicado (certo).

## 12. A reação da vítima do furto ao vivo

**Tentativas de furto: 12** (T6, T7, T12, T13, T21, T22, T23, T24, T30, T31, T44, T51). **Rolaram dado: 7** (Prestidigitação 15, d20+1: 6, 3, 16, 9, 13, **20**, 8). **Sem dado: 5** (T7 negado como «Isso é da corda…»; T12, T21, T22, T30 sem resposta nenhuma, e a prosa narrou o furto feito em T21, T22 e T30). **Furtos que entraram na ficha: 2, os dois de moedas.** Coisa barata e coisa cara **nunca entraram**: a corda não rolou (T7, T30) e o mapa rolou 16 e voltou «a mão vazia» (T23).

| furto | visto? | reação do sistema | o que a tela mostrou | o que aconteceu | a prosa |
|---|---|---|---|---|---|
| T31, ◉ 6 de Freya Coração-de-Ferro (apostadora) | **sim** (`viu: true`) | **confrontar** (prazo até o turno de registro 35) | «Freya Coração-de-Ferro viu você tomar ◉ 6 e quer de volta.» **Nenhum prazo exibido**; a bolsa não mostrou a dívida | deixei o prazo correr: venceu no **T39, 8 turnos de jogador depois** → **denúncia**: «foi contar à guarda da coroa… Você é procurado em Enseada do Vento Sul (◉ 45 pela sua cabeça, por 7 dias)»; `lei.porCidade` registrou (roubar, até o dia 8, `ronda: null`). Devolvi no T40: a dívida fechou, **o «procurado» ficou** | não narrou o confronto: «Tilintou. E não foi na minha mão» (T31); no T38 ela me responde cordial; no T40 aceita as moedas e dá a pista |
| T44, ◉ 5 de Kael (vendedor de mapas) | **não** (crítico) | **deu pela falta** no dia 2, ao reencontrá-lo (`tipo: falta`, registrado no T47) | **nada** | sem acusação (certo: não sabe quem) | **ignorou**: Kael fala do mapa como se nada faltasse; no T44 a prosa pôs Hakon **vendo** o furto («Mão de maré, essa»), testemunha que o sistema não tem |

- **Cobrança de silêncio: não aconteceu** (nenhuma vítima «desonesta» foi furtada com sucesso). Por isso **não vi**: o preço na tela antes, o pagar, o recusar, o prazo de 3 turnos.
- **A guarda veio? Não**, em 10 turnos na cidade depois da denúncia (T39–T48) nem na estrada; não há indicador fixo de «procurado» na tela, só a linha do T39.
- **O prazo conta em turnos de registro**, não em turnos de jogador: «6 turnos» foram 8 frases minhas.
- **O Narrador narrou a reação que o sistema decidiu? 0 de 2.** O confronto nunca foi falado; a falta nunca foi falada; a denúncia chegou como linha, sem cena.

## 13. O sistema na voz do Narrador, rótulos crus, texto cortado, PT-PT

- **Voz do sistema dentro da cena: 1 turno.** T39 «Por ora, nada passa para você.» (o conferente podou a venda da prosa e deixou esta frase). **Duas narrações no mesmo turno: 2** (T8, a cimitarra; T49, dois círculos diferentes na mesma estrada).
- **Rótulos crus: 9.** «**alguém** não cede» (T5, T15); «Isso é **da corda**» (T7); «A roda não tinha Mapa… **com ele**» (T23); «Hakon o Exilado, Hakon o Exilado, de Pátio das Trocas, em Enseada do Vento Sul» (T26); «Golem de Pedra **a Viúva de Ferro**» e «viva» (T33–T37); «As moedas sobre os olhos de um **morto sem nome**» depois de poupar (T35); terreno de caverna numa roda de punhos (T33) e «convés / mastro / castelo de popa» numa estrada de terra (T53); «mezzo-orc» (T38, prosa).
- **Texto cortado: 0.**
- **PT-PT: 20 de 59 falas do Narrador** (30 ocorrências: «tu», «teu», «tua», «teus», e «se **dormires** mal» no T57). Já na abertura: «olhar na **tua** cara», «**Tu** amarra», «**tu** sabe». Na 17: 7.

## Os dez pontos em que um mestre de mesa bom teria feito diferente (por impacto)

1. **T12, T21, T22, T30: o furto que não rola é narrado como feito.** O jogo: «Furto cinco moedas da bolsa do Kaelith» → nenhum dado, nenhuma linha, e a prosa diz «saem apertando cinco moedas frias. Ninguém vê.»; «Arranco a corda da mão da Freya» → só «dou dois passos pra trás fica para depois». O mestre: furto é sempre dado, e o que a prosa entrega está na ficha.
2. **T31–T39: a vítima reage só no papel.** O jogo: «quer de volta» sem prazo na tela, a prosa nunca a faz exigir nada, ela conversa cordial no T38, e no T39 vem «Você é procurado… ◉ 45» do nada; a falta do Kael (T47) não aparece em lugar nenhum. O mestre: a vítima entra em cena, cobra olhando nos olhos, e o jogador sabe quanto tempo tem.
3. **T20, T39, T4: comprar digitado não compra.** O jogo: «compro duas tochas no balcão de mantimentos» e «compro a corda… da Roda Silenciosa» leram `agir` (0,35), sem leitora e sem resposta; no T39 sobrou «Por ora, nada passa para você.». O mestre: «compro» com moeda na bolsa é compra, ou é «não tem isso aqui».
4. **T19: a prosa desfaz a cobrança que o sistema aplicou.** O jogo: «Freya lhe passa ◉ 3. A dívida está paga.» e, no mesmo turno, «Agora não… Vai embora devendo a Freya». O mestre: a moeda que voltou voltou.
5. **T33, T35, T53: a luta não é a cena que a prosa conta.** O jogo: o Narrador narra Hakon e o sistema luta contra um Golem; terreno de caverna numa roda de punhos e de navio numa estrada; «moedas sobre os olhos de um morto» depois de poupar; o cultista que «não segue» abre luta, e o cartão diz que ele «ainda não te viu» um turno depois de agarrar o pulso. O mestre: o inimigo, o chão e o morto da luta são os da cena.
6. **T8 e T35: os passos da quest viram sem o ato.** O jogo: «Seguir o rastro até onde a besta dorme» virou ao entrar numa taverna; «Encarar… na toca» virou numa roda da cidade. O mestre: o passo vira quando o jogador faz a coisa que ele diz.
7. **T10, T32: pagar e presentear lidos como pedir e comprar.** O jogo: «pago três moedas» → «Ingrid não dá nada de graça» (e a prosa paga o taverneiro); «fica com esta bússola, de presente» → «não vende Corda». A leitora disse «pede_troca» e o subtipo errado passou. O mestre: quem paga paga; quem dá dá.
8. **T15: fiado recusado sem dizer, e oferecido pela prosa.** O jogo: «alguém não cede» e Kaelith «Tá disposto a dever pra eu te cobrar depois?». O mestre: «Aqui não se vende fiado.», uma vez, claro.
9. **Elenco: Kael ganha um sobrenome na prosa e vira duas pessoas; Hakon duplica com «de Pátio das Trocas, em Enseada do Vento Sul»; quatro Freyas; Sable da Foz e o taverneiro falam fora de «Em cena»; corda e mapas na lista de pessoas.** O mestre: uma pessoa, um nome, uma linha.
10. **PT-PT em 20 de 59 falas e a dívida contra o herói fora da bolsa.** Mais: o «dorme até o amanhecer» que não passa o tempo (T45), o «Partir» sem custo (T49). (O que ficou bom: **débito duplo morto (0 de 3)**, empréstimo/cobrança/devolução fecharam a conta certa, o cartão da venda bateu, o desfecho com GANHA/CUSTA aplicou no mesmo turno, a leitora rápida (pior 1,76 s) e certa nas 4 vezes em que disse «não é troca».)

## O que mudou frente à 17 (por número)

**Melhorou:** concordância das trocas **32% → 45%** (13 de 29); débito duplo **4 de 4 → 0 de 3**; perguntas numeradas **4 → 1**; turnos perdido **36 → ~25** (quest 1: 15 → 4); silêncios pela régua da 15 **24 de 47 → 18 de 58**; o desfecho aplica **no mesmo turno** (na 17, um turno depois); a segunda quest **ganhou estrada** (botão e viagem; na 17 «não há caminho»).
**Igual:** frases sem leitura do ouvido **0 → 0**; negativas **11 → 10** (5 → 5 que um mestre daria); elenco fora de «Em cena» **4 → 4**; segunda quest parada **21 → 21 turnos**; a luta abre com terreno de outro lugar (caverna na feira na 17, caverna na roda e navio na estrada agora).
**Piorou:** PT-PT **7 → 20 falas**; quest 1 **34 → 37 turnos**; XP **308 → 284** e nível **1 → 0**; nomes e lugares criados pela prosa **3 → 5**, e um deles virou pessoa duplicada em «Em cena»; silêncios puros de troca **5 → 6**.
**Novo e medido pela primeira vez:** 81 chamadas de IA em 58 turnos (1,38 por turno; leitora em 20 turnos, mediana 1,04 s, 0 estouros); 2 furtos efetivos em 12 tentativas; 1 denúncia com «procurado» registrado; 0 cobranças de silêncio.

## O que não verifiquei

A **cobrança de silêncio** inteira (preço antes, pagar, recusar, prazo de 3 turnos): nenhuma vítima desonesta foi furtada com sucesso; a **linha da dívida de silêncio** na bolsa pela mesma razão; **recusar** um confronto (deixei o prazo correr); se a **guarda** chega a vir atrás do «procurado» (saí da cidade 10 turnos depois); furto de **item** que entra na ficha (0 de 4 tentativas); o que o Narrador recebeu na pauta (não sei se a reação «confrontar» e a «falta» chegaram a ele; só vi que a prosa não as narrou); se Sable da Foz e Trapiche do Sal existiam no sistema antes da prosa; as outras duas cartas do desfecho; a chegada ao Recife das Ossadas e a Freya Sem-Medo; gaveta de Talentos e as magias do Clérigo (Cura Leve, Luz Sagrada) — terminei com 11/18 PV sem curar; o Mercado por compra no painel (só por frase); sensação visual (nenhuma captura); a mesma cena com outra semente.
