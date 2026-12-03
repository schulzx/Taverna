# Mestre vivo — 22.ª sessão jogada (03/12/2026): o portão do lote da 21.ª

**Versão:** `7191f786` (v9.689), cópia limpa, navegador sem cabeça com perfil novo. **Uma campanha, 18 turnos,
27 chamadas (17 ao Narrador), US$ 0,065.** Ivarr Lâmina-Rápida, Meio-orc Druida; Bryna (Ladino); Kepler IX;
quest «O Pão Que Sai de Noite». Joguei fora do trilho de propósito, um teste por classe do lote. Interrompi
no turno 18: já havia defeito suficiente para um segundo passo, e o confronto da quest e a escolta ficam
para a sessão seguinte. Notas cruas: `s22-notas.txt`, `s22-log.txt`, `s22-rede.jsonl` (scratchpad da sessão).

**O portão do lote não passou.** Sete classes valem ao vivo; quatro falham, e duas delas são defeito novo,
criado pelo próprio lote.

## O que vale ao vivo

| a classe | o turno | o que aconteceu |
|---|---|---|
| o paradeiro é fato | T2 | «🔎 Lucan Rompe-Escudos está em Sala dos Espelhos, aqui na cidade.»; a prosa obedece |
| falar com quem está longe | T3 | «DE FATO … nada do que eu disse ou fiz chegou a Lucan»; a prosa não o fez falar |
| ir por frase a um sítio | T4 | cartão «Ir até Sala dos Espelhos · 5 min · Lucan trabalha aqui» |
| partir pelo nome | T8 | cartão «Partir para Cygnus Menor · 2 dias de estrada» |
| meia-volta na estrada | T9 | cartão «Voltar para Kepler IX · 4 h» |
| outro destino no meio da estrada | T10 | recusa dita na tela, «DE FATO» e o envelope do rumo; a prosa obedece |
| descansar por frase na estrada | T11 | cartão «Descansar um pouco · uma hora» |
| o dado oferecido e a bandeja | T14 | «PERCEPÇÃO 17 + 2 = 19 · precisa de 12 — ✓ passou» |
| «Do seu jeito» no encontro | T16–17 | «Do seu jeito · Atletismo · CD 13 · 60%»; a linha do dado, o fato na pauta, a prosa fiel |
| a habilidade armada na grade | T18 | «Atacar · Capanga 1 · 80 %», dano de «Espinhos», «Você gastou 2 PM» uma vez |

## O que falha (o segundo passo do lote)

| # | a classe | o caso | a causa à vista |
|---|---|---|---|
| R1 | **O balanço nega quem existe** (regressão do lote, grave) | T5: falando com o dono da quest sobre «o pão e o Nolan», a pauta levou «ninguém aqui se chama Nolan, e eu não conheço ninguém com esse nome» e «Ivarr: ninguém aqui sabe onde anda agora»; o dono da quest **negou a quest** («Pão? Aqui ninguém come pão.») | o elenco da quest ativa (os papéis dos passos seguintes) não é gente conhecida do balanço; o nome do herói e o do grupo são candidatos; «com o Nolan» (assunto) lido como pessoa com quem se fala |
| R1b | **Linhas falsas no movimento confirmado** (regressão do lote) | T4: no turno em que fui e cheguei, saíram «🧭 Você continua em Kepler IX.» e «🤝 Lucan não está aqui.» | o balanço mede antes de o passo aplicar e compara a cidade, não o sítio |
| R1c | o mesmo fato com duas caras | T3: «🧭 Lucan não está aqui.» (antes da minha fala) e «🤝 Lucan não está aqui.» | duas portas respondem |
| R2 | **A quest não chega ao Narrador** (o item 7 do pacote C não vale ao vivo) | T1: «o que eu devo fazer agora?»: a pauta não tem o passo e o pedido de 62,5 mil caracteres não cita a pessoa da quest | a premissa da quest (o gancho, o elenco, o passo) não está no envelope quando se pergunta por ela nem quando se fala com a gente dela |
| R3 | o passo «Ouvir X» fecha sem ninguém ouvir | T4: fechou na chegada, com a prosa dizendo «Ele não viu você» | o passo fecha pela presença, e o que ele entrega (a informação) não vai ao Narrador |
| R4 | **A frase de movimento que a porta não lê** | T6: «pego a estrada e vou para a cidade mais próxima» → lida como pegar um objeto → «✋ Não há isso aqui que se leve.»; T7: «a cidade vizinha, a mais perto» → silêncio, e a prosa inventa a distância | a leitura de troca sem coisa e sem pessoa ganha da oração de movimento; o destino relativo (vizinha, mais perto) não se resolve, e o movimento sem destino não pergunta |
| R5 | **O mercador da estrada fora da cena do ouvido** | T13: regateei o Elixir de Presença (140 moedas no painel): «✋ Não há isso aqui que se leve.», nenhum fato de preço, e a prosa disse «Dez» | a mercadoria da carroça não é «coisa dele» para o ouvido; a frase de regateio não chega ao «Pechinchar» que o painel tem |
| R6 | **O teto de prompt estourou** | T18 (luta com quatro inimigos, herói conjurador): 83.338 caracteres; o teto é ~82 mil | a medida sintética do pior caso diz 77 mil: a régua mede menos do que o jogo manda |

## Miúdos

- T3: a prosa põe um segundo paradeiro inventado («desceu pro Arquivo das Cartas») ao lado do certo.
- Na estrada: o chip «Mercado — há quem venda por aqui» continua, e o painel do mercado da carroça mostra
  as abas das lojas da cidade de onde saí.
- O chip «Em cena:» lista as mercadorias da carroça como se fossem gente.
- «se falhar: fui visto, e a luta vem direita a mim» (texto do cartão); a perícia do «Do seu jeito» para
  imitar um pio saiu Atletismo.
- A tela de criação diz «DO QUE É FEITA» para um homem.
- O mundo diz «Fantasia medieval» e a cidade é «Kepler IX», com «salto», «IA de manutenção» e perna
  mecânica: o rótulo do cenário e o conteúdo não batem.

## O que não foi coberto

O confronto da quest (o dado do «Falar»), a escolha final, a escolta que fecha na entrega, a compra negada
dentro da cidade, a noite na estrada, magia de área, celular.
