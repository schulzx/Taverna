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

## Os números

_(preenchidos pelas corridas: antes e depois)_
