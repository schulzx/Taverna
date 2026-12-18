# A sala a dois, jogada com dois aparelhos (SA1 · 17/12/2026)

O instrumento é `testes/bancada-da-sala/` (o cabeçalho de `bancada.mjs` diz tudo): dois contextos de
navegador (dois `localStorage`, dois `BroadcastChannel` — só se falam pela rota), a rota **de verdade**
(`api/sala.js`, com o portão) contra um Redis de mentira em memória que conta idas e comandos, o Narrador
de mentira, nenhuma chamada paga. O roteiro (`roteiro.json`) tem 18 momentos. O convidado chega com uma
campanha solo própria no aparelho (o save `casa-clara` da bancada da troca), como chegaria um amigo.

Este relato é **por classe**: o que está quebrado, enganoso ou sem saída para quem joga a dois (o portão do
beta), a causa (arquivo e função) e o tamanho do conserto. **Primeira corrida (antes de qualquer conserto):
9 de 18 momentos.**

---

## Quebrado

**Q1 · Duas mesas, o mesmo código.** Toda página recém-aberta cria a sala com o **mesmo** código
(LPBJ2C em todas as corridas). Causa: `src/sala.js#criarSala` sorteava com `sorteDaCasa`, e a sorte da
casa parte de uma semente fixa (`src/semente.js`, `SEMENTE_DA_CASA`) até a campanha a semear. Dois
anfitriões quaisquer caíam na mesma caixa do Redis, a ler os recados um do outro. *Conserto: pequeno
(feito).* O código é um endereço, não um sorteio do jogo: sai de `crypto` (`sorteDoEndereco`).

**Q2 · A espia gasta o teto do Narrador.** Cada pergunta «mudou?» à rota passa pelo portão, que soma na
**mesma** chave por endereço que as chamadas de IA (`api/_portao.js#dentroDoTeto`, `uso:<dia>:<ip>`, teto
500). Com dois aparelhos a 2 s, são ~60 por minuto: **na bancada, a rota começou a recusar (429) aos 10
minutos de sala**, e no ar o Narrador do mesmo endereço recusaria o turno com «Limite diário alcançado».
*Conserto: pequeno (feito).* A sala conta na sua chave (`uso-sala`), com o seu teto
(`CONTAS_DO_ENDERECO`, 12 000/dia: ~20 h de mesa quieta).

**Q3 · A rota fica surda depois do recado 400.** O índice de quem lê era a posição na lista, e a lista é
podada a cada publicação (`api/sala.js`, `LTRIM` às últimas 400): depois do recado 400, `LRANGE 400 -1`
devolve vazio para sempre e os dois aparelhos deixam de se ouvir, sem erro. A bancada mediu **~6 recados
por turno** (57 publicações em 9 turnos), logo **a sala morria por volta do turno 65**. *Conserto: pequeno
(feito).* O índice é o número da sala (`sala:<código>:n`, somado a cada publicação); a lista guarda a cauda.

**Q4 · A campanha solo do convidado é apagada.** O mundo da sala chega ao convidado como save e o
autosave dele grava esse mundo na chave do save **do aparelho dele**: na bancada, «Gareth Coração-de-Ferro»
(138 KB) virou «Lia da Ponte» (55 KB). Aceitar um convite custava a campanha. Causa:
`src/App.jsx#salvar` não distingue o convidado. *Conserto: pequeno (feito).* O convidado veste o mundo e
não o grava; ao sair da sala, a memória volta ao save do aparelho (`largarASala`).

**Q5 · Recarregar tira da mesa sem volta.** O id nascia novo a cada carga (`euRef`), a sala só vivia na
memória da aba e a chegada (`main.jsx`) esperava um clique antes de o jogo montar. O convidado que
recarregava e clicava «Continuar» caía **num jogo solo** com o mundo do anfitrião (a bancada viu a
narração chegar só a ele: o turno seguinte foi «-C»), a pagar o Narrador sozinho; o anfitrião que
recarregava perdia a sala, e o convidado esperava um turno que ninguém ia mandar (o turno seguinte: «A-»).
*Conserto: médio (feito).* `src/transporte.js` lembra o id da aba e a sala viva no `sessionStorage`; a aba
recarregada vai direto à mesa (`main.jsx`), o convidado bate à porta com o mesmo id e o anfitrião reabre o
canal, volta ao jogo se o save é desta mesa e manda a sala e o mundo de novo.

**Q6 · Quem fecha a aba e volta encontra a própria sala cheia.** A cadeira continuava com o id antigo.
*Conserto: pequeno (feito).* O aparelho lembra a cadeira que teve em cada sala (`cadeiraNaSala`, no
`localStorage`) e volta a ela, com a ficha.

## Enganoso

**E1 · O convidado vê a ficha do anfitrião como a sua.** O mundo chega como save (`aplicarMundoDaSala` →
`continuar`), e no save o herói é o do anfitrião; o do convidado é um companheiro do grupo. Na tela do
convidado, a ficha principal, a bolsa e a vida são da Lia; o Bento aparece no grupo. *Não consertado:
grande.* O turno a dois inteiro trata o convidado como companheiro com voz — veja E2 e E3.

**E2 · A frase do convidado é resolvida como frase do herói do anfitrião.** As duas ações viram um texto
só (`sala.js#textoDoTurno`) e entram no turno do anfitrião (`App.jsx#dispararTurnoDaSala` → `agirInterno`):
o ouvido, a proposta e a troca leem tudo como frase de **um** herói. Na bancada, «Compro uma corda» do
convidado e «Ataco o bandido» viraram o cartão «Ir até O Ossário do Corvo» na tela dos **dois**, o turno
parou nele, e o cartão do convidado age numa cópia local que o próximo estado apaga. Quem paga uma compra
do convidado é a bolsa do anfitrião. *Não consertado: grande* — pede a ação com dono (o ator na ficha, como
`atores-e-sala-do-mestre` faz para os NPCs) e decisão de jogo sobre quem confirma o quê.

**E3 · Na luta, o sistema joga pelo convidado.** `combate.js#turnoDosCompanheiros` decide por todo
companheiro vivo; a marca `deJogador` que a sala põe (`App.jsx`, «A SEGUNDA CADEIRA ENTRA NO GRUPO») **não
tem leitor nenhum**. *Não consertado: grande* (a luta precisa de uma vez para o segundo humano).

**E4 · O código errado fica em «Sentando à mesa…» para sempre.** Nenhum aviso, nenhuma pista de que
ninguém está do outro lado. *Conserto: pequeno (feito).* Em 20 s sem resposta, a linha de erro que a tela
já tem diz que ninguém respondeu e o que fazer (`sala.js#A_PORTA_DA_SALA`); continua a escutar.

## Sem saída

**S1 · O outro sumiu e o turno nunca parte.** O turno só sai com as duas ações (`sala.js#turnoCompleto`);
se o outro fechou o aparelho, quem ficou espera para sempre — não há «passar a vez», nem aviso de que o
outro caiu. **Pede tela** (não construída aqui).

**S2 · O anfitrião sai e o convidado não sabe.** Fechar a aba não manda recado nenhum; a bancada esperou
30 s e a tela do convidado seguia «jogo», muda. **Pede tela** (não construída aqui).

### O que a tela precisa mostrar (para o Figma)

- **A presença de cada cadeira**: quem está ligado agora e quem não responde há mais de N segundos (o
  `visto` da cadeira já existe em `sala.js` e não é atualizado por ninguém) — na faixa da vez.
- **A saída do turno travado**: quando o outro não responde, «seguir sem Fulano neste turno» (o turno parte
  só com uma ação; a regra do «quem ficou parado, ficou parado» já está em `SALA_PROMPT`).
- **O anfitrião caiu**: o convidado lê que a mesa parou e o que acontece (esperar / voltar ao menu); a
  campanha é do anfitrião e volta com ele.
- **De quem é a ficha**: na tela do convidado, o herói dele à frente (E1) — depende de E2.
- **Voltar à mesma sala depois de fechar a aba** já funciona pelo código (Q6); falta o menu lembrar a sala
  aberta («Voltar à sala ABC234»), que é forma de tela.

## O que a sala não tem e um jogador esperaria

Saber que o outro caiu (S1/S2); ver de quem é a vez com o tempo que passa; voltar à sala depois de fechar a
aba sem redigitar o código; ver a própria ficha (E1); confirmar a própria compra (E2); agir na luta (E3);
convite por link (o código é ditado); a sala **não sobrevive ao fim do dia** (`VIDA_DA_SALA` 24 h) — e a
campanha a dois fica só no aparelho do anfitrião.

## O custo (classe à parte: não quebra a mesa, mas paga-se em Redis)

**C1 · O anfitrião baixava o próprio mundo.** Lendo a fila, ele encontrava o ponteiro do mundo que ele
mesmo publicou e fazia a segunda ida para baixá-lo — o carimbo (`abrirCanal#entregar`) o jogava fora
logo depois. Causa: `src/transporte.js#canalDaRede`, que olhava o carimbo depois do download e não antes.
*Conserto: pequeno (feito).* `semOMeuEco` tira o meu eco antes de escolher o último mundo (e antes de
baixar), para o meu eco nunca esconder o mundo de outro.

**C2 · O mundo sobe ~2 vezes por turno** (todo `salvar` publica; a bancada mediu 2,2 por turno, com
1,3–1,8 s entre uma e outra). Experimentei juntar as publicações numa janela curta (600 ms): **não mudou
nada medido** (60 downloads antes e depois, em 20 turnos) porque as gravações do turno estão mais
espaçadas que a janela — e uma janela de 2 s atrasaria o convidado. Desfeito. O caminho que resolveria
é publicar o mundo **no fim do turno** e não a cada `salvar`, e isso mexe no que a v9.120 decidiu de
propósito (todo caminho que muda o jogo passa por `salvar`): fica anotado, não feito.

## Os números

**As notas por momento** (`node testes/bancada-da-sala/bancada.mjs`, roteiro inteiro, 18 momentos):

| momento | antes | depois | o que mudou |
|---|---|---|---|
| criar | ok (LPBJ2C — o mesmo sempre) | ok (código novo a cada corrida) | Q1 |
| código errado | **XX** «Sentando à mesa…» para sempre | ok, aviso em 20 s | E4 |
| entrar / cheia / fichas | ok | ok | — |
| dois agem / só um / convidado primeiro / juntos | ok | ok | — (só um: espera sem «passar a vez», S1) |
| luta | **XX** | **XX** | o turno a dois parou no cartão de proposta (E2) |
| compra do convidado | **XX** | **XX** | idem; a bolsa de ninguém mexeu (E2) |
| parado 1 min | ok (59 idas/min) | ok (21 idas/min) | Q2 |
| vinte (no roteiro longo) | **XX** | **XX** | preso no mesmo cartão de E2 — por isso o roteiro curto abaixo |
| convidado recarrega | **XX** (o turno seguinte: só o convidado) | ok | Q5 |
| convidado sai e volta | **XX** (turno depois: nenhum) | XX (turno depois: AC; o anfitrião não sabe que ele saiu) | Q6; S1 fica |
| anfitrião recarrega | **XX** (o turno seguinte: só o anfitrião) | ok | Q5 |
| anfitrião sai | **XX** | **XX** | S2, pede tela |
| campanha do convidado | **XX** (Gareth 138 KB → Lia 55 KB) | ok (Gareth intacto) | Q4 |
| **total** | **9 / 18** | **13 / 18** | |

**Os vinte turnos** (`--roteiro testes/bancada-da-sala/roteiro-vinte.json`, só frases sem cartão): 20 de 20
com a mesma narração e o mesmo estado nos dois, antes e depois. **O mundo cabe**: na rota foi de 49 a 64 KB
(+0,75 KB por turno; o teto de 900 KB chega perto do turno 1.100); o save do anfitrião foi de 171 a 365 KB
(o mundo da sala sai sem `memoria`, `factos`, `elenco`, `lei`).

**O custo**, medido na rota de verdade contra o Redis de mentira (dois aparelhos):

| | antes | depois |
|---|---|---|
| parados, idas à rota por minuto | 59 | **21** |
| parados, comandos Redis por minuto | 177 | **63** |
| parados, **por hora de sessão** | ~3.500 idas · ~10.600 comandos | **~1.260 idas · ~3.800 comandos** |
| jogando (20 turnos em 5 min), idas por minuto | 86 | **65** |
| jogando, comandos Redis por minuto | 322 | 322 |
| jogando, **por hora** (ritmo da bancada, ~4 turnos/min) | ~5.150 idas · ~19.300 comandos | **~3.900 idas · ~19.300 comandos** |
| downloads do mundo em 20 turnos | 81 | **38** |
| bytes que a rota serve, por turno | ~296 KB | **~169 KB** |
| recusas 429 numa sessão de 10 min | **15** (a espia comeu o teto do Narrador) | **0** |
| `teste-sala`, dez corridas | — | **10 de 10 verdes** (125/125 cada) |

Os comandos jogando não caíram porque cada leitura agora lê o número da sala (`GET n`) no lugar do
`LRANGE` vazio, e a conta da sala segue somando (`INCR`+`EXPIRE`) — o que caiu foram as idas e os bytes.
O ritmo da bancada (um turno a cada ~15 s) é muito mais rápido que o de uma mesa de verdade; numa sessão
real o custo fica perto da linha «parados». **A conta da sala** (`uso-sala`, 12.000 por dia e endereço)
aguenta ~19 h de mesa parada com os dois na mesma casa, ou ~3 h no ritmo da bancada.
