# Mestre vivo — 23.ª sessão jogada (03/12/2026): o portão do lote, com a quest inteira

**Versão:** `8595d8da` (v9.690), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 44 turnos,
51 chamadas (45 ao Narrador).** Custo: US$ 0,085 medido na campanha B; a campanha A não ficou medida (o contador
zera na aventura nova) e é da mesma ordem. Maior pedido ao Narrador: **75.540 caracteres** (teto: 82 mil), média
63 mil.

- **Campanha A** (25 turnos): Doran, Halfling Bruxo; Fenna (Monja); mundo-torre «Andar 1 — sem Teto»; quest
  «As Botas na Estrada» **jogada até o fim** (ouvir, esperar, a decisão de três cartas, o confronto, a luta, a
  recompensa).
- **Campanha B** (19 turnos): Aldric, Goliath Invocador; Halvard (Engenheiro); Casa clara, terras abertas; quest
  de escolta «O Salvo-Conduto» até a chegada ao destino.

Notas cruas: `s23-notas.txt`, `s23-log.txt`, `s23-rede.jsonl` (scratchpad da sessão).

**O portão não passou.** As oito classes da 22.ª valem ao vivo (com uma ressalva), a quest termina e a ficha bate.
Mas a quest jogada inteira pela primeira vez mostrou seis falhas graves novas.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| R2 a quest chega ao Narrador | A-T1 | «O que eu devo fazer agora?» → «Vá até a Vigília Baixa e procure Runa Olho-de-Corvo.» |
| R1 ninguém da quest é negado | A-T2, T4 | «DE FATO Wren: pelo que sei, anda na Boca»; o assunto não vira interlocutor |
| R1b, R1c andar não mente | A-T3, B1 | uma linha só («📍 Você está em Vigília Baixa.»), nenhuma falsa |
| R3 o passo «ouvir» entrega a conversa | A-T3, B2 | «DE FATO Runa … me conta agora: …» e «✓ Ouvir Runa» |
| R5 a pechincha por frase | A-T6 a T8 | cartão com o veredito («pede ◉ 13; você oferece ◉ 5 · d20+6 contra 11 · 80%»), a linha do dado, o preço de 11 dito igual pela prosa, a compra debitada certa |
| a compra negada | A-T9 | «◉ Não chega: você tem ◉ 4.»; a prosa não entrega |
| R4 o movimento por frase | A-T10, A-T23, B10 | «Ir até a Boca · 5 min»; «a cidade mais próxima» vira cartão com o porquê; «Voltar para Casa clara · 4 h» |
| R6 o teto | toda a sessão | maior pedido 75,5 mil; em luta, 74 a 75 mil |
| o dado do «Falar» no confronto | A-T16 | «🎲 Falar · Persuasão 15 + 6 = 21 · precisa de 15 — passou»; bandeja e «ACABOU DE» |
| o dado chamado pela frase | A-T17 | «🎯 Persuasão. Precisa de 22. Se falhar, a resposta é não.» → falha, prosa fiel |
| a habilidade armada na grade | B8, B17 | «Atacar» sai de «ninguém ao seu alcance»; 3 PM uma vez; a fera entra |
| a quest termina e a ficha bate | A-T22 | «★ As Botas na Estrada — cumprida»; ◉ 73 = 4+10+22+37; XP 185 = 68+17+100 |
| o levar por frase simples | B12, B13 | «⚑ Hilda Punho-de-Pedra vem com você.»; «✓ Sair de Casa clara com Hilda» |
| os miúdos do J | criação, cartões | «DO QUE É FEITO» para um homem; «a luta vem direto para cima de mim» |

## O que falha (o terceiro passo)

| # | a classe | o caso | a causa à vista |
|---|---|---|---|
| S4 | **A escolha aberta é narrada como feita** (grave) | A-T14: na decisão de três cartas, a tela diz «Escreva qual destas você escolhe: a sua frase marca a carta». Escrevi a carta 2 com outras palavras. O sistema: «continua por decidir». A prosa soltou o rapaz e deu o nome do mandante | a frase não é casada com a carta; a escolha aberta vai ao Narrador só como veto, sem fato de ferro |
| S5 | **O ganho da escolha é informação, e o sistema não a dá** (grave) | A-T15: a carta «em troca de um nome» promete «onde … e a que horas». A prosa inventou nome («Torvald Ventoforte»; o do save é Ingrid da Foz), lugar e hora; no mesmo turno o confronto abriu ali mesmo | o fato da escolha leva o rótulo do papel, e não o nome; um veto do vilão («quem o serve não diz quem manda») bate de frente com o ganho da carta |
| S6 | **No confronto, quem está à frente não chega como pessoa** (grave) | A-T16: o dado passou, e a prosa deu a conversa ao Wren | o Narrador recebe «quem paga o vinho aos da estrada», sem nome, sexo nem figura |
| S7 | **O que fecha a quest não está em lugar nenhum** | A-T12: o passo «Esperar os da cara tapada», o sistema ofereceu o cartão de esperar, esperei 2 h e nada (o que fecha é conhecer o Wren). A-T18: «Chegar a Ingrid» com ela à minha frente; perguntei o que faltava e a pauta não levou o passo | o texto do passo não diz a condição; o «falta…» que o sistema calcula não vai à tela; a pergunta dita de outro jeito (A-T25, ouvido «agir») não recebe o passo |
| S11 | **O sistema diz «matou» de quem foi poupado** | A-T25: «[O PASSADO VOLTA] o que você matou tinha gente do lado dele: Ingrid» depois de «0/12 (poupado)» | o envelope lê derrotado como morto |
| S13 | **A frase de dois pedidos perde um** (grave) | B3: «Hilda, venha comigo: partimos agora para Monte das Velas.» → só o cartão de partir. Parti sem ela; a prosa narrou que ela veio e seguiu pondo a Hilda na estrada | a segunda oração se perde em silêncio; o cartão de partir não avisa que o passo pede a pessoa junto |
| S16 | **Quem acompanha não anda junto** (grave) | B19: depois de «⚑ Hilda vem com você» e «✓ Sair de Casa clara com Hilda», na chegada: «🧭 Hilda Punho-de-Pedra não está aqui — está em Casa clara.» | duas fontes: `personagem.acompanham` tem a Hilda; o paradeiro, o balanço e a cena leem o `local` dela, que ficou na origem |
| S15 | **«Do seu jeito» não vale quando a frase fala da criatura pelo que ela é** | B5, B6, B15: três frases com o cartão do encontro aberto («o morto», «ele») → «primeiro, o que você faz?» | **corrigido em 03/12 (pacote L):** não era regressão; só o nome e o rótulo da criatura contavam, e na 22.ª a frase a nomeava. A bancada sempre nomeava, por isso dava 12 de 12 |
| S14 | a narração dupla fora de ordem | B3, B13: primeiro a cena a 50% da estrada, depois a saída da taverna | o turno da frase é narrado depois da viagem que ele abriu |
| S2 | a prosa põe coisa na mão contra «A MÃO» | A-T12: «Fenna estende a você… um nó de coroas»; B18: «a moeda estrangeira que o carroceiro lhe enfiou» | o conferente não corta a coisa que entra na mão do herói sem fato |

## Miúdos

- O chip «Em cena:» lista a mercadoria falada (a poção, a armadura) e o inimigo caído; «Mercado — há quem venda por
  aqui» aparece na estrada sem ninguém vendendo.
- Rótulos cortados na pauta e num chip: «Wren (a rapaz das)», «Wren (quem voltou de)».
- A linha do sistema (🛒, ◉, as do dado na luta) entra antes da fala do jogador.
- «Wren, espera. …» lido como a família «esperar» (o vocativo com imperativo).
- «Ingrid da Foz, o Último Paladino» é «ela» na prosa; a alcunha não concorda.
- «🗣 Você não sabe nada que essa pessoa esconda», logo depois de a quest me dar o que ela esconde.
- A companheira Monja usou a mesma defesa nas três rodadas e nunca atacou.
- Mundo-torre: «a cidade mais próxima» dá um andar que não se alcança (o cartão diz, e o botão «Partir» fica);
  «subo para o próximo andar» com o portal fechado só é recusado na prosa.
- O segundo «Zumbi» rende ao Narrador a correção «quem morreu, morreu» (o nome da espécie virou pessoa morta).
- «Seguir para Monte das Velas» na gaveta de ofertas avança sem mostrar o tempo; o aviso das 16 h acordado vem depois.
- Pechinchei com a loja estando em outro sítio, e a prosa pôs a anfitriã no balcão diante de mim.
- Texto: «faltam 1 avanço», «Você está em A Boca», «vai cruzar-se com Wren», «onde quem paga o vinho aos da
  estrada paga o vinho».
- Antes de o herói conhecer a gente da quest, raça e gênero dela não chegam ao Narrador («O gnomo?», «Ele escuta
  tudo» para Runa).

## O que não foi coberto

A carroça na estrada (não apareceu; a bancada sem IA dá 14 de 14), a noite dormida ao relento, a entrega que fecha
a escolta (S16 impede), magia de área, celular.
