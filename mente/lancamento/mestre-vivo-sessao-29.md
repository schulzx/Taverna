# Mestre vivo — 29.ª sessão jogada (08/12/2026): o portão do oitavo passo

**Versão:** `a5fdbde2` (v9.697), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 18 jogadas
(15 frases e os cliques de cartão, encontro, luta, escolha e descanso), 25 chamadas pagas, cerca de US$ 0,09.**
Maior pedido medido ao Narrador: **76.334 caracteres** (teto: 82 mil).

- **Campanha A (10 jogadas):** a da 28.ª, retomada do save guardado (Cedric o Manco, Meio-orc Caçador; Gareth
  Cinza-Antiga; **A Torre**, «Jornada do Herói»; A Última Brasa, dia 2). O guardião do Andar 1 caiu, a passagem
  abriu, o grupo subiu ao Andar 2.
- **Campanha B (8 jogadas):** nova, sorteada (Falk, Humano Mago; Kolvar, Ladino; **Terras abertas**, «Ascensão do
  Reino»). **Uma quest cumprida, jogada do começo ao fim:** «O Livro dos Nomes» (ir e ouvir, ir e procurar,
  frente a frente, luta, carta de escolha de três caminhos).

Notas cruas: `s29-notas.txt`, `s21-rede.jsonl`, `s21-log.txt`, `save-torre.json`, `save-b.json` e `custo.json`
(scratchpad da sessão, pasta `s21-arquivo/s29/`).

**O portão passou no mundo comum e não passou na Torre.** As três classes que seguravam o portão na 28.ª estão
fechadas ao vivo: o guardião tem luta e a queda dele abre a passagem; a carta de escolha fecha a quest e o save
bate com a tela no mesmo turno; a ida que a frase traz vira cartão, com o resto dito como «fica para depois». Na
campanha B não apareceu defeito em oito jogadas, pela primeira vez no lote. Na Torre apareceram quatro classes
novas, e duas delas seguram o portão:

1. **a troca deu como ausente quem a tela mostra em cena** («Freya Filho da Névoa não está aqui», com o chip «Em
   cena: Freya Filho da Névoa» na tela), e a prosa ofereceu o quarto por seis moedas contra o fato;
2. **o destino que a frase diz e o sistema não conhece não vira recusa na tela**: «vou até o mercado e compro um
   pão» foi narrado como feito (a tenda, o pão pesado, a cobrança) e nada aconteceu.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| AG1 · a luta que a lei abre | A-T4, A-T5 | o frente a frente do guardião abriu (Espreitar 70%, Falar 55%, Capturar 50%, Lutar, Recuar); Lutar abriu a grade; Kolvar poupado, «+12 moedas · +17 XP»; chip «Partir para Andar 2 — dos Ossos». O beco da 28.ª acabou |
| a subida | A-T6 a A-T8 | «Subo… rumo ao Andar 22» → «⚿ Não há caminho direto… o próximo é Andar 2 — dos Ossos» (recusa verdadeira, com a saída dita); o chip leva ao cartão «8 h de estrada», e a chegada dá o andar novo |
| AF1 e AF2 · a carta do sistema e o save | B-T6 | «Escolher: devolver o livro a Edric, inteiro, como estava» → passo, «★ cumprida», «+15 moedas», «+100 XP · +37 moedas», a fala e a narração do fecho no mesmo turno; ◉ 81 e XP 165 iguais na tela e no save, e a última mensagem do save é a narração |
| AH1 · a ida que a frase traz | B-T1, B-T3, B-T7 | «Vou até a Oficina Alegre falar com Edric…» → cartão de ir → chegada, «🗣 Edric conta…», «✓ Ouvir Edric» no mesmo turno; «Vou ao Arqueiro… e procuro…» idem; «Vou até o mercado e compro uma tocha» → «Ir até o Pátio do Elmo · ⚑ «compro uma tocha» fica para depois: diga de novo quando quiser» |
| AH3 · o pouso | A-T2 | «Quero um quarto para passar a noite aqui» → cartão «Dormir» → «🛏 Você se acomoda para descansar dentro da Última Brasa — sob algum teto», e o aviso honesto de que já se dormiu hoje |
| AH4 · o convite curto | A-T3 | «Freya, venha comigo até o Balcão do Degrau» → cartão de ir com «⚑ Freya… não vai com você até Balcão do Degrau: fica na Última Brasa» |
| a troca com quem está | B-T2 | «Dou uma moeda a Edric pelo incômodo» → «◉ −1: pago a Edric (bolsa: ◉ 14)», tela igual ao save |
| o ataque por frase no encontro | B-T4 | «Ergo o cajado e o ataco antes que ele me veja» marcou «Lutar» no frente a frente |
| o recolhimento da vitória | B-T5 | sem fato atrasado; a luta fechou o passo «Tirar o livro das mãos de Varek» |
| a retomada | A-T0 | a tela «Da última vez…» disse a quest fechada, o fio mais quente e a mesa, e as moedas batiam com o save |

## O que falha (o nono passo)

**AI1 · a troca dá como ausente quem a tela mostra (A-T1, Torre).** «Peço a Freya um quarto para passar a
noite.» → a leitora respondeu `pede_troca` e a linha foi «🤝 Freya Filho da Névoa não está aqui.», com o chip «Em
cena: Freya Filho da Névoa» na tela e, no mesmo pedido ao Narrador, «PRESENTES… Freya Filho da Névoa» ao lado de
«FATO DESTE TURNO: Freya Filho da Névoa não está aqui». A prosa fez Freya oferecer o quarto por seis moedas.
Dois turnos depois, o convite a achou («fica na Última Brasa»); na campanha B a troca com Edric funcionou. A
causa não está diagnosticada: o estado é o do save da 28.ª (gente de quest cumprida, nome composto, save
recarregado). **A classe:** a cena do ouvido da troca tem uma conta de presença que pode divergir da tela; a
presença tem de ser uma só.

**AJ1 · o destino que o sistema não conhece não vira recusa na tela (A-T9, Torre).** «Vou até o mercado e compro
um pão para a viagem.» no Andar 2 (há banca, não há sítio de mercado): nenhum cartão, nenhuma recusa, nenhuma
linha do sistema; a leitora não foi chamada. A pauta levou «PERGUNTOU o preço daqui: pão ◉ 1 moeda» e o envelope
«DESTINO NÃO RECONHECIDO», que só o Narrador lê. A prosa narrou a tenda, o pão pesado e a cobrança; a ficha
ficou igual. Sozinha, «Compro um pão.» teve a recusa certa («🛒 Ninguém aqui vende pão.»). **A classe:** a ida a
um destino que não resolve tem de acabar em recusa na tela, e a outra ação da frase tem de ir à porta dela.

**AJ2 · a luta da lei passa na frente da ida (A-T4, Torre).** «Volto para o Balcão do Degrau e enfrento Kolvar.»
abriu o frente a frente do guardião dentro da estalagem, e a ida se perdeu sem «fica para depois». O guardião
vale no andar inteiro (o chip «Enfrentar Kolvar» aparece em todo sítio), então não é beco; mas a regra do AH (a
ida nunca se perde pela outra ação) não vale quando a outra ação é a luta da lei.

**AI2 · a fera entregue consta como presente em outro andar (A-T9, Torre).** No Andar 2, a pauta disse «aqui
estão só: Gareth Cinza-Antiga, Troll a Viúva de Ferro, quem atende A Bigorna de Sal». A fera da primeira quest
foi levada viva à praça do Andar 1. Não chegou à prosa neste turno; é o mundo mentindo ao Narrador.

**AJ3 · na Torre, o quadro não diz onde a quest está.** A espinha desta campanha põe as seis quests nos andares
1, 22, 38, 54, 75 e 83 (99 andares, 8 h de subida e um guardião por andar). O quadro diz «Ouvir Fenna · Falta:
falar com Fenna» e não diz que ela está vinte andares acima; só a pergunta ao Mestre revela. A segunda quest não
se alcança numa sessão. **O mínimo é o quadro dizer onde e a que distância; o ritmo da Torre (vinte andares
entre duas quests da espinha) é decisão de desenho, e fica para a pessoa.**

## Miúdos

- A subida entre andares fala em «colinas», «estrada» e «marco de pedra».
- O plano da campanha B tem cidades com minúscula («Forte clara», «Monte clara») e um papel sem nome
  (`aldeia=undefined`) na terceira quest.
- A carta «devolver o livro a Edric» fecha a quest onde o herói está; a prosa não leva o livro até ele.
- Um papel da segunda quest da Torre chama-se «A Última Brasa (Andar 22)», o mesmo nome do sítio do Andar 1.
- O primeiro provedor da fila leve (`gemini-3.5-flash-lite`) respondeu 402, «prepayment credits are depleted»; a
  fila caiu no seguinte e a leitora respondeu. Na 28.ª isso não aparecia. É conta de terceiros: fica para a
  pessoa.

## O que não foi coberto

Duas quests em sequência na mesma campanha (a segunda da Torre está longe demais; a da campanha B fica em outra
cidade e a sessão parou na partida). O passo de ouvir com a criança no covil. O convencer e o fugir diante do
guardião (não abrem a passagem; só a suíte prova). «Dou uma moeda.» sem dizer a quem, o reenvio de uma frase
decidida e o ataque por pronome contra quem já caiu (achados dos agentes do oitavo passo, ainda sem conserto).
