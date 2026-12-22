# Mestre vivo — 35.ª sessão jogada (22/12/2026): os quatro consertos da v9.704, ao vivo

**Versão:** `69aa2acf` (v9.704, já no ar), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 13
jogadas; 22 chamadas pagas (16 ao Narrador, 6 à leitora), cerca de US$ 0,07** (pela taxa da 32.ª). Maior pedido
medido ao Narrador: **75.971 caracteres** (teto: 82 mil; na 34.ª eram 76.015). Todas as chamadas responderam 200.

- **Campanha A (9 jogadas):** a da Torre, do save da 28.ª (Cedric o Manco; Gareth Cinza-Antiga no grupo; Andar 1).
  As três frases que falharam na 34.ª, mais seis que não eram dela (um pedido ao guardião, uma entrega ao
  companheiro, o pedido de volta em duas formas, e dois turnos calmos para dar a vez ao ator).
- **Campanha B (4 jogadas):** a de terras abertas, do save da 30.ª (Falk, Mago; A Praça da Viúva; Kolvar no grupo).
  O pedido ao Piotr da 34.ª, uma fala ao companheiro, um pedido com rodeio e um turno calado.

Notas cruas: `s21-rede.jsonl`, `s21-log.txt`, `s21-log-torre.txt`, `save-torre-fim.json` e `save-b-fim.json`
(scratchpad da sessão, pasta `s21-arquivo/s35/`).

**Os quatro consertos da v9.704 valem ao vivo, nas duas campanhas.** Nenhum dos três defeitos da 34.ª voltou. A
sessão achou **um defeito novo na vez do ator** (falar com o companheiro tira dele a vez) e três restos do pedido de
coisa, nenhum do portão do beta.

## O que vale ao vivo

1. **O rumo respeita a presença (AU1, P1-16).** A mesma ida da 34.ª (da Última Brasa ao Balcão do Degrau): a pauta
   disse «não estão aqui: Freya Filho da Névoa (na Última Brasa)» e «O RUMO … quem passa diz em voz alta o nome de
   Freya Filho da Névoa: está na Última Brasa, e mais alguém pergunta por ele». A prosa: «Alguém passa e diz em voz
   alta o nome de Freya Filho da Névoa: está na Última Brasa». Freya não entrou em cena. Na campanha B, três turnos
   com o rumo «um viajante conta que viu Edric na Oficina Alegre»: Edric foi citado como longe nos três.
2. **Conversa sem nada em jogo não é teste ganho (AU2, P1-17).** A mesma frase da 34.ª («Sento num banco do balcão,
   peço água e fico um tempo calado…»): nenhum bloco de social no pedido, nenhum dado, **XP igual (165)**, e a prosa
   não abre com fórmula de vitória. Na campanha B, o turno calado debaixo do toldo: XP igual (173).
3. **Pedir uma coisa a alguém é troca, respondida pela ficha (AU3, P1-14 e P1-18).**
   - «Gareth, você me dá uma das suas cartas de baralho pra eu guardar?» → linha do sistema «Gareth não leva
     carta.», fato na pauta «Pedi carta a Gareth, e Gareth não leva isso: nada mudou de mão», prosa «— Não.». Sem
     «a pessoa aceita», sem oráculo, e a etiqueta da pauta não vazou para a narrativa.
   - «Piotr, você me deixa ficar com essa carta que nunca entregou?» → «Piotr Mão-Torta não tem carta para dar.», e
     a prosa diz o mesmo pela boca dele.
   - **O lado em que a pessoa tem:** dei uma Poção de Cura Pequena ao Gareth (cartão de confirmação, «agora é de
     Gareth Cinza-Antiga», saiu da minha bolsa e entrou na dele) e pedi de volta: «Gareth, você me devolve a poção
     de cura?» → «Gareth lhe passa Poção de Cura Pequena.», a ficha mudou dos dois lados e a prosa narrou a entrega.
4. **A vez do ator existiu ao vivo, pela primeira vez.** Em dois turnos calmos (olhar, na Torre; esperar, na
   praça) o registro «[a vez]» trouxe o companheiro (`npc|Gareth Cinza-Antiga`, `npc|Kolvar`). Nos dois a jogada
   escolhida foi «calar»: o ator teve a vez e não fez nada à vista. **Uma jogada do ator com efeito continua sem
   prova ao vivo.**

## O que falhou

1. **Falar com o companheiro tira dele a vez (defeito novo, da fiação da vez do ator).** «Gareth, me conta de onde
   você veio antes de andar comigo.» (o ouvido leu `falar`, quem = Gareth, aqui) → «[a vez] porque:
   falouComOutro». O mesmo com «Kolvar, o que você acha desta praça e dessa gente?» na campanha B, e nos pedidos de
   coisa ao Gareth. O motivo `falouComOutro` quer dizer «o jogador falou com alguém que não pode ter a vez», e aqui
   ele falou com quem anda com ele. Somado à 34.ª: em 20 turnos de duas sessões, o ator só teve a vez quando o
   jogador não falou com ninguém.
   - **Hipótese, não confirmada:** na fiação (`App.jsx`, perto de `aVezDoAtor(`), quem o jogador nomeou é
     procurado em «aqui» e em «grupo» juntos; o companheiro está nas duas listas, o nome bate duas vezes, e o
     resultado vira «outro». Os dois saves finais desta sessão reproduzem.
   - Não é do portão do beta (nada quebra, nada engana): é uma peça pronta que quase nunca joga.
2. **O pedido com rodeio no meio não é lido como pedido (resto do P1-20).** «Gareth, pensando melhor, você me
   devolve aquela poção de cura?» → o ouvido leu `agir`; nenhuma linha do sistema; a prosa ficou no ar («tira o
   frasco devagar, mas não o entrega ainda»). Sem o rodeio, a mesma frase funcionou. E «Rowena, se não for
   incômodo, você me arruma um gole de água?» foi lida como `convencer`, e a prosa serviu a água sem o sistema (a
   ficha não mudou; é gesto de cena, não posse).
3. **O pedido a uma pessoa caiu no estoque da loja ao lado (resto do P1-20).** «Kolvar, você me deixa ficar com
   essa sua chave por uma noite?» → o ouvido casou «chave» com «Chave sem fechadura conhecida», um item à venda na
   Âncora do Vigia; a linha do sistema saiu **sem o nome de quem foi pedido** («Quem estava ao seu lado não tem
   Chave sem fechadura conhecida para dar.») e a pauta levou um fato de preço («custa ◉ 24 (A Âncora do Vigia)»).
   A prosa recusou pela boca do guardião, e a ficha não mudou: o resultado é honesto, a linha é que confunde.

## Miúdos

- **«]]» na tela.** A prosa de um turno da campanha B terminou em «Piotr gagueja uma tosse.]] […]»: sobra de marca
  do Narrador que a limpeza não tirou.
- **O corte do conferente deixa um pronome solto.** No turno da água, a frase cortada era a do papel dobrado; ficou
  «A casa espera a conta antes de servir. Nele, dois recados…», com «Nele» sem dono, logo depois de «serve a água».
- **«Gareth não leva carta» e a prosa que dobra o baralho.** A ficha dele não tem carta; a prosa de turnos antigos
  inventou o baralho e a deste turno ainda o guarda no forro. A recusa é verdade; o objeto é enfeite de cena.
- **«pergunta por ele», de Freya** (P1-21, visto ao vivo: a prosa copiou a forma).
- **O mesmo rumo três turnos seguidos** na campanha B (o viajante e Edric), já anotado na 34.ª.
- O arnês da sessão não clicava o segundo botão do cartão de dar («Dar»); foi clicado à mão. É da ferramenta, não
  do jogo.

## O que não foi medido

- Uma jogada do ator com efeito na cena (oferta, pergunta, ida). Só «calar» apareceu.
- A Sala do Mestre (a ferramenta da sessão não a abriu desta vez), o P1-19 (frase de ir com complemento de modo) e
  a sala a dois.

## Veredito

A v9.704 fecha os dois defeitos do portão do beta que a 34.ª tinha achado (**a prosa que punha em cena quem está
longe** e **o teste social sem risco que pagava XP**) e o pedido de coisa julgado por duas portas. Fica para o
passo seguinte, pela classe: **a vez do ator quando o jogador fala com quem está** (P1-22, novo) e os restos do
pedido de coisa (P1-20).
