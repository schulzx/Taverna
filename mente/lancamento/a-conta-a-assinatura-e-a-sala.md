# A conta, a assinatura e a sala a dois — a planta (17/12/2026)

O pedido da pessoa: *«agora vamos focar no lançamento, as partes restantes que precisamos construir,
tanto o sistema de login e assinaturas e a sala de 2 players, assim teremos o jogo pronto para lançar
ou vender.»*

## 1. O que ela decidiu (17/12)

| a pergunta | a resposta dela |
|---|---|
| como cobrar | **grátis limitado + assinatura**: todo mundo joga um pouco por dia; o assinante joga muito mais |
| quem recebe | **vai abrir um MEI**; até lá constrói-se tudo o que não depende do provedor de pagamento |
| como entrar | **link por e-mail + Google**, sem senha |
| a sala a dois | **só quem cria a sala precisa assinar**; o convidado entra grátis com o código |

## 2. O que existe hoje

- **Conta: nenhuma.** O save vive no navegador; trocar de aparelho perde a campanha. O portão
  (`api/_portao.js`) conta 500 chamadas por dia por endereço e um teto global do dia, e diz no próprio
  cabeçalho que não é autenticação.
- **Pagamento: nada.**
- **A sala a dois: existe e nunca foi jogada a dois.** `src/sala.js`, `src/transporte.js`,
  `api/sala.js` (Redis do Upstash, o anfitrião é a autoridade), a porta fora do menu desde 15/11.
- **O custo (estimativa):** a 19.ª sessão mediu US$ 0,19 em 41 turnos, perto de R$ 0,025 por turno;
  `custo.js` avisa que o modelo base dobra de preço em 01/01/2027. Quem joga quarenta turnos todo dia
  custa de R$ 30 a R$ 60 por mês. **Toda forma de cobrança precisa de teto de turnos.**

## 3. As leis desta fase

1. **O direito de jogar é código, e o servidor é o árbitro.** Uma tabela nomeada diz o que cada plano
   pode; um módulo puro dá o veredito (pode? quanto resta hoje?); o servidor aplica. O navegador mostra,
   nunca decide: quem edita o `localStorage` não ganha turno.
2. **Vendedor é trocável.** Três serviços de fora (contas, pagamento, e-mail), cada um atrás de um
   adaptador em `api/`. Nenhum nome de provedor em `src/`. Trocar de provedor não toca no jogo.
3. **Só o aviso assinado do provedor escreve o plano.** O navegador nunca diz «sou assinante»; o
   servidor confere a assinatura do aviso e grava o direito.
4. **O jogo começa antes da conta.** O visitante joga a parte grátis sem cadastro, como hoje. A conta
   é pedida para guardar a campanha entre aparelhos e para assinar, nunca antes do primeiro dado.
5. **O veredito antes do clique.** O limite do dia aparece antes de acabar («restam 3 turnos hoje»),
   o preço e a data da renovação antes de pagar, os dois lados antes de um save substituir outro.
6. **O dado do jogador é dele.** Guarda-se o e-mail e a campanha, mais nada; «apagar a minha conta»
   apaga tudo e está na tela da conta; a telemetria continua anônima.
7. **O save não muda de forma.** A conta guarda uma cópia do mesmo save; nenhum campo que existe muda.

## 4. Os números (em tabela, mudáveis sem tocar em código de regra)

| plano | turnos por dia | quem é |
|---|---|---|
| visitante | 15 | sem conta, contado por endereço (o portão de hoje) |
| grátis | 15 | com conta, contado por conta; a campanha vai com ele para outro aparelho |
| assinante | 100 | contado por conta; pode criar a sala a dois |

São os exemplos que ela aprovou; o preço ainda não foi decidido. A conta que o preço precisa fechar:
o assinante típico (oito a doze sessões de quarenta turnos por mês) custa de R$ 8 a R$ 24 de IA com o
preço de 2027; o assinante no teto todos os dias custaria até R$ 150. **Recomendo um segundo teto, por
mês**, decidido junto com o preço.

## 5. Os pacotes, na ordem

| pacote | o que é | quem | depende de |
|---|---|---|---|
| **SA1** | a sala provada com duas páginas, sem IA paga; o relato do que quebra; os consertos que cabem | Opus | nada (rodando) |
| **CT0** | as telas no Figma: entrar · a conta · o limite do dia e o convite a assinar · o saguão da sala | Fable | o relato do SA1, para o saguão |
| **CT1** | o direito de jogar: tabela dos planos, o veredito puro, o portão contando por conta com verificador trocável, suíte | Opus | nada |
| **CT2** | o login (link por e-mail e Google), a sessão, a rota da conta | Opus | as chaves do serviço de contas |
| **CT3** | a campanha na conta: guardar e trazer o save, com os dois lados à vista quando divergem | Opus | CT2 |
| **AS1** | a assinatura: pagar, o aviso assinado, renovar, cancelar, o estado na tela da conta | Opus | o MEI e a conta no provedor |
| **SA2** | o saguão da sala e a regra «só quem cria assina» | Opus | CT0, CT1, SA1 |
| **LG** | termos de uso e política de privacidade, em PT-BR | quem rege escreve, a pessoa aprova | nada |

**O portão da fase** (uma sessão jogada, como toda onda): um visitante joga até o limite, cria a conta
pelo link, assina no modo de teste do provedor, abre o jogo no celular e encontra a mesma campanha, cria
uma sala, e um convidado sem assinatura entra com o código e joga vinte turnos com ele.

## 6. O que é da pessoa (nenhum agente faz por ela)

- **Abrir o MEI** e, com ele, a conta no provedor de pagamento. O que se verificou em 17/12: a Stripe,
  para conta brasileira, cobra cartão recorrente e só aceita Pix em pagamento único; o Mercado Pago tem
  assinatura por cartão (`/preapproval`); provedores brasileiros como o Asaas anunciam Pix Automático.
  A escolha fecha quando o MEI sair, com as taxas do dia.
- **Criar a conta no serviço de contas** (recomendação: Supabase, que no plano grátis anuncia 50 mil
  usuários ativos por mês e pausa o projeto depois de uma semana parado) **e no Google Cloud** (para o
  botão «Entrar com Google»), e **colar as chaves no painel do Vercel**. Chave nenhuma passa pelo chat.
- **O preço** e o teto do mês.
- **Um domínio próprio** (dinheiro): o e-mail do link de entrada e a tela do Google mostram o endereço
  de quem pede; `taverna-sooty.vercel.app` funciona, e vende pior.
- **Aprovar os termos e a política de privacidade.**

## 7. O que os primeiros pacotes trouxeram (17/12, à noite)

**CT1 — o direito de jogar** (ramo `worktree-agent-a247ed501db447155`, `7e45d471` e `2722e8e5`; ainda
fora do `main`, entra depois da v9.702). 145 casos na suíte nova; build limpo; 647 de 647 suítes e 36 de
36 varredores; com a chave desligada, as suítes do portão passam sem asserção movida.

- **A chave** é `DIREITO_DE_JOGAR` (ligada só com `"1"`), lida a cada chamada em `arbitroLigado()`
  (`api/_portao.js`). Desligada, nada muda para quem joga.
- **O servidor conta chamadas, e não turnos**: ele só enxerga pedidos a `/api/narrador`, e o campo que
  distingue a tarefa vem do navegador. A tabela guarda 21, 21 e 140 chamadas; a conversão mora em
  `A_CHAMADA_E_O_TURNO` (7 chamadas = 5 turnos, os 1,4 da 18.ª sessão).
- **O contrato do login (CT2):** `verificador(token, { agora })` devolve `{ conta }`, `{ recusa }` ou
  `null`; o token vem em `x-taverna-sessao`; qualquer falha vale visitante, nunca erro de turno.
- **O contrato do pagamento (AS1):** grava-se `direito:<conta>` com `{ plano, validoAte, origem }`;
  assinante sem `validoAte` não vale; nenhum arquivo de `api/` escreve essa chave hoje.

**CT0 — o lote F7 do Figma** (no `main` local: `937af685`, `1d0e0114`; a forma em `mente/formas.md`,
seção «CT · a entrada, a conta e o limite do dia»; oito PNG `mente/figma/f7-*.png`). Página
`10 · A Mesa do Mestre`, seis linhas `F7`. Oito peças novas, nenhuma cor nova em `T`.

- O fim do dia é **o pé da página fechado**, e não um modal: a prosa continua à vista, com o Diário, o
  Códex e «Guardar em arquivo» sempre ali.
- **A conta nunca é vendida como mais turnos**, e a hora da virada é escrita, nunca «amanhã».
- Todo veredito é um recibo; cancelar tem dois botões do mesmo peso; apagar a conta pede a palavra
  escrita; entre duas campanhas nenhuma vem pré-escolhida e a que sai é baixada em arquivo antes.

**Decisões de quem rege, com o motivo:**

1. **O dia do direito vira às 05:00 de Brasília**, e não à meia-noite UTC (21:00 em Brasília), que
   cortaria ao meio a sessão da noite, a hora em que mais se joga. É número de tabela; entra como
   ajuste do CT1 antes de ligar a chave. O teto por endereço do portão antigo fica como está.
2. **«O livro fecha, o livro abre»** (a proposta ambiciosa do F7) entra na fila: ao acabar o dia, um
   bilhete do Mestre com três linhas tiradas do Diário e do quadro da quest, em código, sem IA; na
   volta, a chegada diz que o livro foi reaberto. O limite deixa de ser catraca e vira gancho.
3. **Uma conta por pessoa, o quanto der:** o grátis ilimitado multiplicaria os turnos de quem criasse
   várias contas. O CT2 nasce com um teto de contas novas por endereço por dia (número em tabela).
4. **O botão do Google diz «Continuar com o Google»**: o texto e as cores seguem as diretrizes de
   marca do Google, conferidas na fonte por quem programa, antes de fixar a tabela.

**O que continua da pessoa, e apareceu agora:** o preço e o teto do mês (sem preço, nenhuma porta de
assinar aparece); o que fazer com a assinatura ativa de quem apaga a conta (reembolso ou não); e as
páginas de termos e de privacidade, sem as quais a folha de entrar não vai ao ar.

## 8. A conta ligada ao jogo (CT2b e CT2c, 18/12) e o que as telas mostraram

A conta está ligada ao jogo atrás de uma porta fechada (`PORTAS_SEM_MODO`, a «conta»), com um adaptador
de ensaio que só abre em host local. Ramo `worktree-agent-ae0463912cd44e227`, ponta `b51b83df` (nove
commits sobre `45d36944`), ainda fora do `main`: entra depois da conferência da v9.702. Prova: bancada
no navegador 36 de 36 (9 com a porta fechada, 27 com ela aberta), build limpo, 657 suítes e 36
varredores verdes sobre a ponta. O save ganhou um campo novo e aditivo, `campanhaId`.

Com a porta fechada nada muda para quem joga: nenhuma porta da conta, o pedido ao Narrador com os
cabeçalhos de sempre, a recusa pelo caminho de hoje.

O que as telas mostraram, e a decisão de quem rege (pacote CT2d, antes de a porta abrir):

1. **A folha «A conta» fica cortada, com rolagem interna.** É defeito contra a forma (§6 da seção CT):
   a folha cabe no conteúdo.
2. **«Restam 15 de 15 turnos hoje» sem dado do servidor engana** quem já jogou no dia. A conta só diz
   o que o servidor disse: sem resposta dele, a linha não aparece.
3. **A hora da virada se diz de um jeito só:** «hoje às 05:00» ou «amanhã às 05:00», conforme o
   momento, na nota do dia e no pé fechado.
4. **A virada é às 05:00 de Brasília** (decisão da §7), mostrada na hora do aparelho.
5. **Dois botões âmbar com a folha «Entrar» aberta** (o de trás, sob o véu): o `desenho` revê com o
   lote seguinte; não segura nada.
