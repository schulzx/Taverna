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
