# Mestre vivo — 30.ª sessão jogada (08/12/2026): o portão do nono passo

**Versão:** `494972d2` (v9.698), cópia limpa, navegador sem cabeça com perfil novo. **Duas campanhas, 21 jogadas
(13 frases e os cliques de cartão, encontro, luta, escolha e viagem), 29 chamadas pagas, cerca de US$ 0,10.**
Maior pedido medido ao Narrador: **77.918 caracteres** (teto: 82 mil). Todas as chamadas responderam 200 (o 402
de crédito esgotado da 29.ª não apareceu).

- **Campanha A (11 jogadas):** a da Torre, retomada do save da 28.ª (Cedric o Manco; Gareth Cinza-Antiga; A Última
  Brasa, Andar 1, guardião de pé). A primeira jogada foi a mesma frase que falhou na 29.ª, no primeiro turno depois
  de carregar o save. O guardião caiu, o grupo subiu ao Andar 2.
- **Campanha B (10 jogadas):** a de terras abertas, retomada do save da 29.ª (Falk, Mago; Kolvar, Ladino; Forte do
  Rei). **A segunda quest cumprida, do começo ao fim:** «O Seu Nome na Parede» (viagem de um dia, encontro na
  chegada, ir e ouvir, procurar com dado, frente a frente, luta, carta de escolha de três caminhos). A terceira
  nasceu no mesmo turno.

Notas cruas: `s30-notas.txt`, `s21-rede.jsonl`, `s21-log.txt`, `save-torre.json` e `save-b.json` (scratchpad da
sessão, pasta `s21-arquivo/s30/`).

**As cinco falhas da 29.ª fecharam ao vivo, e o portão passou em terras abertas pela segunda vez. Não passou por
inteiro.** Em 21 jogadas a ficha não mentiu nenhuma vez (tela e save iguais em todo turno conferido), nenhuma
quest ficou sem saída e nenhuma ação deixou de responder dentro de uma cidade ou de um andar. O que sobra é de
outra natureza: **a pauta que o sistema entrega ao Narrador se contradiz ou se cala em quatro situações**, e a
prosa segue a metade errada. Uma delas deixa a tela sem resposta:

1. **o destino dito no meio da estrada não põe nada na tela** («vou até o mercado e compro um pão», a caminho do
   Andar 2): sem cartão, sem recusa, e a prosa narrou a chegada à banca do andar de baixo.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| AI1 · a presença única na troca | A-T1, A-T2, A-T11 | «Peço a Freya um quarto…», no primeiro turno depois do save: Freya lida como presente; «Dou duas moedas a Freya» → «◉ −2: pago a Freya Filho da Névoa (bolsa: ◉ 125)»; no Andar 2, «◉ −1: Neirin Passo-de-Gato recebe» |
| AI2 · quem a quest deixou num lugar fica lá | A-T10 | a pauta do Andar 2 lista só Gareth e Neirin; o Troll do Andar 1 não aparece |
| AJ1 · o destino dito acaba na tela | A-T10, B-B1 | no Andar 2: «🛒 Há quem venda aqui mesmo (A Bigorna de Sal): não é preciso ir a lugar nenhum» e «🛒 Ninguém aqui vende pão»; em terras abertas, «vou até a biblioteca e peço um mapa» → cartão «Ir até o Escritório Solitário», com o pedido «para depois» e sem preço de mapa |
| AJ2 · a ida passa na frente da luta | A-T3 | «Volto para o Balcão do Degrau e enfrento Kolvar.» → cartão «Ir até Balcão do Degrau · 5 min · ⚑ «enfrento Kolvar» fica para depois»; a chegada repete o aviso |
| AJ3 · o quadro diz onde | A-T1, A-T9, B | «Fenna está em Andar 22 — da Ferrugem, 21 andares acima», e 20 depois da subida; «Thalia está em Forte Rasa, a 1 dia de estrada» |
| AJ5 · o pronome não mira quem caiu | A-T6 | com o Troll e o guardião caídos, «Ataco ele com o arco.» → «⚔ Contra quem? Diga o nome de quem você ataca.» |
| a luta do guardião e a subida | A-T4 a A-T9 | frente a frente, uma rodada, espólio recolhido, «Partir para Andar 2», dado na estrada, chegada com +60 XP; ◉140 e XP 242 na tela e no save |
| a quest em terras abertas | B-B2 a B-B10 | viagem com navegação e clima; encontro na chegada resolvido no dado («você paga a passagem», ◉ −8); «Thalia anda na Praça da Viúva» em cartão; a etapa avança por frase livre; a falha do dado vira «a metade que importa»; luta; carta de três caminhos com «você ganha» e «custa»; «+200 XP · +74 moedas», nível 2, ◉ −50 da escolha; ◉121 na tela e no save no mesmo turno |

## O que falha (o décimo passo)

**AL1 · o destino dito em trânsito não vira nada na tela (A-T8, Torre, na estrada).** A caminho do Andar 2, «Vou
até o mercado e compro um pão.» não deu cartão, recusa nem linha do sistema. A pauta dizia só «a caminho de Andar
2» e «aqui estão só: Gareth». A prosa pôs o herói na banca «A Âncora do Vigia», que é do andar de baixo, com a
feirante oferecendo o pão. A ficha não mudou. É a classe do AJ1 num estado que as bancadas não cobriram: nem
cidade, nem andar, estrada.

**AK1 · na partida, a pauta dá as mesmas pessoas como presentes e ausentes (B-B2, terras abertas).** No turno em
que o grupo sai de Forte do Rei, a pauta disse, na mesma linha: «aqui estão só: Kolvar (comigo), Kael (moço da
casa), Varek da Foz…; não estão aqui: Kael, Varek da Foz…». A prosa seguiu a primeira metade: «Kael os alcança
encharcado». É provável efeito do AI: a lista que a tela mostra passou a ser a régua, e ela ainda era a do lugar
que ficou para trás.

**AK2 · a pergunta «Contra quem?» põe à frente quem está em outro lugar (A-T6, Torre).** O aviso ao Narrador
disse «À minha frente, pelo registro, estão: Freya Filho da Névoa», e a mesma pauta dizia «Freya… está na Última
Brasa». A prosa pôs Freya na frente da flecha. A lista do «contra quem» não lê a presença única.

**AK3 · o preço vai à pauta junto com a recusa da venda (A-T10, Torre).** Com o fato «Ninguém aqui vende pão», a
pauta levou também «PERGUNTOU o preço daqui: pão ◉ 1 moeda». A tela disse a verdade; a prosa vendeu («Um pão, uma
moeda»).

**AK4 · o guardião do andar não tem lugar na pauta (A-T3b, Torre).** O botão «Enfrentar Kolvar» está na tela em
qualquer sítio do andar, e a pauta lista quem está «aqui» sem ele. A prosa concluiu «Não há Kolvar aqui»; no turno
seguinte, o frente a frente abriu no mesmo lugar.

**AL2 · pedir pouso a alguém vai para a troca (A-T1, Torre).** «Peço a Freya um quarto para passar a noite.» foi
lido como pedir uma coisa («🎁 Freya não tem quarto para dar»), e não como pedir pouso; sem o nome, a mesma frase
abre o cartão de dormir. A prosa ainda deu o quarto («Fica no alto da escada»), contra o fato.

## Miúdos

- A prosa da subida da Torre continua falando de estrada entre colinas, e a chegada «se abre ao sol» em dia de
  tempestade.
- O encontro que abre na chegada a Forte Rasa tem o rótulo «na estrada», com o herói já dentro dos muros.
- De manhã o chip mostrava Varek em Forte do Rei; à tarde o frente a frente com ele abre em Forte Rasa, a um dia
  de estrada, sem linha dizendo que veio.
- Depois de falar, Thalia sai do chip «Em cena» e a prosa continua a tê-la na praça.
- A falha do dado de procurar abre a prosa com «Você procura, e não acha nada» e em seguida acha.
- Um tropeiro inventa que «uma tal de Freya saiu há dois dias» (ela está na estalagem do andar de baixo).
- «Forte clara» continua em minúscula.

## O que não foi coberto

Descanso, compra efetivada, levar alguém, o reenvio de uma frase decidida (AJ4), a guarda da pergunta «a quem?»
(AI3), masmorra, e qualquer mundo que não seja a Torre ou terras abertas.
