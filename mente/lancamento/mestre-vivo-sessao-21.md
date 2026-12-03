# Mestre vivo — 21.ª sessão jogada (02/12/2026)

**Versão:** `6f84151` (v9.688), cópia limpa, **sem** `?mestre=1` (o jogo novo é o padrão), navegador sem
cabeça com perfil novo. **Duas campanhas, 47 turnos, 52 chamadas de IA, US$ 0,21.**

- **A — fora do trilho** (31 turnos, US$ 0,124): Helga, Golias Caçadora; irmã Orla (Ladino); Ponta do Cão.
  Quest «As Chaves da Guarda». Joguei de propósito contra o trilho: larguei a quest, peguei a estrada,
  regateei, acampei, conversei, perguntei coisas ao Mestre.
- **B — no trilho** (16 turnos, US$ 0,086): Wystan, Draconato Feiticeiro; Mabel (Caçador); Forte Valente.
  Quest «O Pão Que Sai de Noite», levada até «cumprida».

Registros no scratchpad da sessão: `s21a-notas.txt`, `s21-notas.txt`, `s21a-log.txt`, `s21-log.txt`,
`s21a-rede.jsonl`, `s21b-rede.jsonl`, `s21a-prosa.json`, `s21-prosa.json`.

## As três correções da v9.688, ao vivo

| a correção | o que aconteceu |
|---|---|
| o cartão do encontro espera a escolha | **Sim, duas vezes, com frases que nenhum lote viu.** «Encaixo uma flecha no arco e atiro no esqueleto da esquerda antes que ele se mexa» marcou «Emboscar» e esperou o botão. «Estendo a mão aberta, do jeito que a criança faz» não casou com opção nenhuma e o sistema respondeu que o encontro espera a escolha. Nenhuma das duas foi ao Narrador. |
| a escolha final não é relida como troca | **Sim.** «✓ Decidir…», sem linha de troca; o Narrador recebeu a escolha, o ganho e o custo. A terceira via escrita, com «levo o pão» e «pago por mim» dentro, também não virou troca. |
| a habilidade armada morre com a luta | **Sim.** Fim da luta: «Tiro Preciso» sem ✓, campo neutro, nenhum PM cobrado na fala seguinte. |
| o jogo novo ligado sem a chave | **Sim.** `[o ouvido]` em todo turno, sem `?mestre=1`. |
| o «tu» | 0 de 47 falas. |

## A avaliação pedida: a qualidade e a liberdade da história

**A prosa é boa de verdade.** Tem voz, detalhe concreto e fecho com farpa («E você já sabe demais»). Os
companheiros são gente: Orla pergunta na tempestade «quanto custa um nome? O nosso. Quem paga para ele
valer?», que conversa com a lei do mundo, e à fogueira conta uma dívida de vida e devolve a pergunta. A
resposta livre que dei foi usada com o passado da heroína («sem a forja do seu pai pra forjar a promessa»).
Na luta a prosa foi fiel aos dados em todas as rodadas.

**As melhores peças são do sistema, e não da IA:** o cartão «FRENTE A FRENTE · o que come da mão de uma
criança · UMA LENDA · FOGE DISTO»; a escolha final com ganho e custo moral («Você usa uma criança como
isca, e a criança vê»); o acampamento com três saídas e o preço de cada uma; a conversa à fogueira; a
bandeja do dado.

**A liberdade é grande para falar e pequena para agir.** Conversar, perguntar, responder a um companheiro:
tudo anda e anda bem. Agir fora do que o sistema modela é outra coisa: a frase não é executada **e a prosa
finge que foi**. É a classe que domina a sessão (cinco vezes em 47 turnos) e é a que engana:

- «Dou meia-volta, volto para Ponta do Cão»: a ficha seguiu na estrada para a outra cidade; a prosa
  chegou a Ponta do Cão, pôs Brigid à porta e, no turno seguinte, fez Brigid dar a missão. O passo
  «Ouvir Brigid» não fechou.
- «Levo o Astrid de volta para a Morgane»: a prosa narrou a entrega três vezes; para o sistema o menino
  nunca saiu da Guilda. Perdi seis turnos sem saber por que a quest não fechava.

**Onde a história quebra por dentro:**

- **O clímax sumiu.** Escolhi «Falar · 50%» diante da criatura: nenhum dado apareceu, nenhum resultado foi
  dito, e a prosa narrou um lanterninha entregando um folheto. A criatura nunca entrou em cena.
- **A terceira via é porta pintada.** A tela diz «Há outras maneiras. Faça do seu jeito», e a frase escrita
  não resolve nada: volta-se às duas cartas.
- **O molde vaza.** A criatura de uma quest doméstica é «Dragão Ancião o Lobo do Vau», presa «na rede». O
  menino descalço vira, na Guilda, um adulto que alisa o selo e entra no grupo como «Engenheiro · nível 1».
  A pista do último passo fala do vilão da campanha e não do pão.

## O que engana quem joga (pela régua de 01/12)

| # | a classe | o caso | a pista para o conserto |
|---|---|---|---|
| 1 | **A frase que o sistema não executa é executada pela prosa** (ir, voltar, levar alguém, falar com quem está longe) | A-T5, A-T6, B-T8, B-T9, B-T13 | o ouvido já sabe (`quem=…(longe)`, família `agir` sem efeito); falta dizer ao Narrador «isto não aconteceu», como a troca recusada já diz |
| 2 | **Partida para outra cidade por inferência, sem proposta e sem volta** | A-T2: «estrada do oeste» virou três dias de viagem; a carta responde «termine a viagem antes de partir de novo» | `App.jsx` ~14542–14560 (`resolverLugar` «achei» → `viajar` na hora); o movimento dentro da cidade já abre o cartão de proposta |
| 3 | **O Mestre responde onde está a pessoa da quest com invenção** | A-T30/31: «Brigid está no trapiche» (ela está no Molhe Velho, em outra cidade) | o envelope do turno não traz a quest ativa nem a pessoa; «Procurar X» traz e a prosa obedece (B-T14) |
| 4 | **Compra negada pelo sistema e entregue pela prosa, depois de um preço inventado** | A-T3: «dez» (o mercado diz 70); A-T4: sistema «nada muda de mão», prosa entrega o vidro e o cita por mais quatro turnos | a pergunta direta de preço recebe o FATO (A-T27: ◉ 57, certo); a oferta embutida na frase não |
| 5 | **Confronto resolvido por conversa não é narrado nem mostra dado** | B-T6 | o envelope manda narrar «o que a pauta diz em ACABOU DE» e a pauta do turno não tem essa linha (`narrarOEncontro` → `pautaDoEncontro`) |
| 6 | **Habilidade marcada no painel não entra no golpe da grade** | A-T11/12: «✓ Tiro Preciso», golpe sai «Ataco», mesmo 70%, PM 8→8 | já era assim na 20.ª; não é regressão |
| 7 | **Oferta de uma pessoa onde ela não está** | A-T24: «ajudar a erguer uma parede» de Freya, no meio da estrada; a prosa põe Freya ali | a regra «Isso se faz em X» das jogadas do quadro não vale para estas ofertas |
| 8 | **Descansar e tratar por frase vira dado de navegação** | A-T19 | o botão «Montar acampamento» faz tudo certo; a frase não chega nele |
| 9 | **Passo de escolta sem indicação** | B: «Levar Astrid de volta a Morgane» não diz onde ele está e fecha ao recrutar, sem chegar a Morgane | o botão «Ir até A Guilda do Rei» aparece sem dizer por quê |

## O que incomoda e não engana

- «PV e PM cheios para você e o grupo» depois do descanso longo, e a companheira fica com 5 de 9 PM.
- Exaustão sem aviso: cada avanço diz «4 h» e seis avanços somam três dias.
- O arco tem alcance de 1,5 m: a caçadora anda até o inimigo para atirar.
- O resultado de «Emboscar · 60%» não aparece em lugar nenhum.
- A bandeja mostra «12 · precisa de 13 — ✓ passou» num teste que a mensagem chama de «por um fio — e paga».
- Duas narrações na chegada ao Coliseu (duas chamadas).
- A linha das aves paradas repete em toda fala da estrada, e continua no envelope dentro da taverna.
- Linhas soltas de reposição na prosa: «Por ora, nada passa para você.», «Você se lembra.», «A coisa não
  chega à sua mão.».
- Epítetos no masculino para mulheres («Helga o Andarilho», «Freya Filho da Névoa», «é a vez dele»).
- Dois «Kael» no mesmo envelope: o gerador da cidade deu a um figurante o sobrenome da dona da quest.
- Esqueletos «poupados… vivos, desacordados». Comida servida sem cobrança.
- O save ficou um minuto atrás da tela depois da recompensa (gravou ao recarregar; nada se perdeu).

## Números

| | A | B |
|---|---|---|
| turnos | 31 | 16 |
| chamadas ao Narrador | 31 | 21 |
| mediana / máximo do Narrador | 4,5 s / 8,3 s | 4,5 s / 8,2 s |
| leitora | 2 (0,9 s e 1,4 s) | 0 |
| maior pedido | 80,1 mil caracteres | 78,2 mil |
| custo | US$ 0,124 | US$ 0,086 |
| respostas com erro | 0 | 0 |

O teto de prompt é ~82 mil: a campanha A chegou a 80,1 mil com 31 turnos.

## O que não foi coberto

Magia em combate (o Feiticeiro não lutou), furto, a Guilda, uma segunda quest, sessão de mais de 31
turnos, celular.
