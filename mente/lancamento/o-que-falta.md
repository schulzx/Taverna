# O que falta para lançar — por importância

**29/11/2026 · conferido contra o código da v9.685.** A pessoa: *«categorize tudo por nível de
importância e comece o plano de resolução, tem minha permissão para tomar decisões»*. Este arquivo é
a fila do lançamento. A planta continua em `plano-de-lancamento.md` (ondas e portões) e
`arquitetura.md` (telas e pacotes); aqui só vive **o que ainda não está fechado**, na ordem em que se
resolve. Um item sai daqui quando a prova dele está escrita, com o endereço.

A régua dos níveis é uma só: **o que acontece se lançarmos sem isto.**

| nível | o que significa | trava |
|---|---|---|
| **P0** | o beta fechado engana, quebra ou gasta sem freio | o convite do primeiro jogador |
| **P1** | o jogador de fora desiste, ou não temos como saber por quê | o beta aberto |
| **P2** | o lançamento público não tem o que mostrar | o meteoro |
| **P3** | melhora o jogo, e pode esperar jogadores reais | nada |

---

## A porta do beta (ordem de 01/12)

A pessoa: *«nosso sistema e jogo não precisa ser exatamente igual a um rpg de mesa convencional, desde
que seja excelente, original e satisfatório, podemos começar o beta.»* A régua do P0 muda: sai «igual
à mesa», fica **«quem joga encontra algo quebrado, enganoso ou sem saída?»**. Com ela, o P0 abaixo
encolhe para cinco itens. **O beta fechado abre quando os cinco estiverem no ar**; tudo o resto corre
com os convidados jogando.

| # | o que segura o convite | por que ainda segura | estado |
|---|---|---|---|
| **B1** | teto global de gasto (P0-2) | sem ele, o link compartilhado gasta sem freio | **no ar na v9.686** (01/12); a consulta de casa cheia saía 403 no ar (o navegador não manda `Origin` num GET da mesma origem) e corrigida na v9.687 |
| **B2** | telemetria anônima e erros (P0-3) | sem ela, o beta não ensina nada | **no ar na v9.686** (01/12): o POST do pulso responde 200 em produção e a leitura sem chave dá 404; falta a pessoa criar `PULSO_CHAVE` na Vercel para ler |
| **B3** | a quest principal termina (lote Q) | na 19.ª sessão ela travou no último passo: é jogo sem saída | **fechado (v9.687)**: na 20.ª sessão, «O Livro dos Nomes — cumprida» em 12 turnos, com luta de verdade e a escolha final |
| **B4** | a ação faz o que diz (lotes P e L) | atacar a criatura do encontro não faz nada e a prosa narra o golpe; o «tu» chega à tela | **v9.687 + v9.688**: o «tu» não chegou à tela em 12 falas; o ataque por frase dito de outro jeito ainda ia ao Narrador na 20.ª, e a v9.688 fecha o cartão (a frase é escolha, ou o encontro espera) |
| **B5** | o Mestre vivo ligado para todos, com uma sessão que termine a quest | é o jogo que vem sendo provado desde 19/11; o caminho antigo não é jogado há duas semanas | **v9.688**: ligado por omissão, `?mestre=0` desliga; a sessão que termina a quest é a 20.ª |

**A porta fechou em 02/12, com a v9.688 no ar** (598/598 suítes e 29/29 varredores em cópia limpa). Conferido em produção, sem a chave: a campanha abre, o Mestre narra, e uma frase de furto sem ninguém por perto recebeu «Não há ninguém aqui para isso» do sistema, com a prosa de acordo. O link pode ir aos convidados. O que a 19.ª e a 20.ª sessões deixaram e não segura o beta está nos relatórios delas e entra na fila abaixo, atrás do que os convidados mostrarem.

**A 21.ª sessão (02/12, v9.688, 47 turnos em duas campanhas; `mestre-vivo-sessao-21.md`)** confirmou ao
vivo as três correções da v9.688 e a quest que termina, e achou, jogando fora do trilho, o que as duas
sessões anteriores tinham deixado como «não segura»: **a frase que o sistema não executa é executada pela
prosa** (ir, voltar, levar alguém, falar com quem está longe), cinco vezes em 47 turnos, uma delas com seis
turnos perdidos sem saber por que a quest não fechava. Pela régua de 01/12 isso é *enganoso*. A lista por
classe, com a pista de cada conserto, está no relatório (nove classes; as cinco primeiras são as que
enganam mais: a não-execução calada, a partida inferida sem proposta, o paradeiro inventado, a compra
negada e entregue, o confronto por conversa sem narração). **A pessoa decidiu em 02/12 corrigir tudo
pela raiz antes dos convites.** O lote está em `lote-da-21a.md` (sete pacotes, integrados em 03/12): toda
frase que muda o mundo acaba em fato, cartão ou recusa dita, e o balanço do turno diz ao Narrador o que não
aconteceu. **Os convites esperam a sessão jogada do portão do lote**: nenhuma ação narrada que o sistema
não executou.

**Onde o portão está (04/12, depois da 25.ª sessão; v9.693 no ar).** Quatro sessões de portão foram jogadas
(22.ª a 25.ª), e cada uma fechou o que a anterior achou: na 25.ª (37 turnos, duas quests cumpridas) a decisão
por palavras próprias, o andar só por cartão, a escolta, a figura da gente e o nome escondido valeram ao vivo.
**O portão ainda não passou:** andando por caminhos novos (a carroça, a luta, a viagem de um dia, a segunda
quest) apareceram quatro ações narradas que o sistema não executou, a mais grave delas a compra por frase
narrada como feita com a ficha igual. O **quinto passo** (`lote-da-21a.md`, pacotes T a X) fecha por porta o que
vinha sendo fechado por frase, e muda a ordem do turno para a quest ser conferida antes de narrar. **Os
convites continuam esperando a sessão do portão (a 26.ª).**

**Onde o portão está (05/12, depois da 26.ª sessão; v9.694 no ar).** A 26.ª (23 turnos, duas quests) foi a
primeira sessão **sem ação narrada que o sistema não executou**: a compra por frase (inclusive depois de
pechincha), quem caiu na luta, o lugar de outra cidade, a quest que sabe antes de narrar e o confronto que ouve
o falar valeram ao vivo, com frases novas. **O portão ainda não passou, por um defeito do sentido contrário:**
a segunda quest se cumpriu sem ser jogada (o servo do vilão, morto na primeira, era também o da segunda, e a
condição de o vencer já nasceu verdadeira), pagando a recompensa inteira por três conversas. O **sexto passo**
(`lote-da-21a.md`, pacotes Y, Z e AA) prova a biblioteca de quests **em sequência**, e fecha seis classes
menores (o nome da banca que o jogo mostra e diz não conhecer, o pronome, ir e comprar na mesma frase, duas
listas de presentes, o fato atrasado, a prosa sob recusa). **Os convites continuam esperando a sessão do portão
(a 27.ª).**

**Onde o portão está (05/12, depois da 27.ª sessão; v9.695 no ar).** A 27.ª (29 jogadas, duas quests) fechou ao
vivo o defeito da 26.ª: a terceira quest nasceu com outro servo no lugar do morto e não cumpriu passo nenhum
sozinha. **O portão ainda não passou, por três classes de ficha e de mundo que mentem:** a paga de uma quest
apareceu na tela e sumiu da ficha (a ficha entregue ao turno por um botão vencia a ficha viva depois que a quest
pagava); a gente da quest não estava onde a história da própria quest a punha (a condenada «na cela» andava solta);
e levar alguém por frase era narrado e não acontecia (só o botão fazia). O **sétimo passo** (`lote-da-21a.md`,
pacotes AB, AC, AD e AE) deixa uma ficha só por turno, com a bancada conferindo a ficha em todos os casos; o lugar
de cada pessoa da quest saindo da quest, provado na biblioteca inteira; o levar como porta do sistema; e fecha
quatro classes menores (a mesma pessoa duas vezes em cena, o dado que falha e acha, o que a quest contou e não
chegou a quem joga, o recolhimento atrasado). **Os convites continuam esperando a sessão do portão (a 28.ª).**

**Onde o portão está (08/12, depois da 28.ª sessão; v9.696 no ar).** A 28.ª (20 jogadas, uma quest, em A Torre)
fechou ao vivo o que a 27.ª abriu: a paga ficou na ficha depois de dormir, levar alguém por frase acabou em cartão,
o dado que falha não desmentiu o achado. **O portão ainda não passou, por três classes:** a carta que o próprio
sistema escreve voltava como frase livre e era recusada (e o save ficava um turno atrás da tela quando o turno
saía cedo); o guardião do andar, que a lei do mundo põe no caminho, não tinha luta que alguém abrisse (beco sem
saída na Torre); e a frase de duas ações («volto para lá e durmo») perdia a ida. O **oitavo passo**
(`lote-da-21a.md`, pacotes AF, AG e AH) dá à frase que o sistema já decidiu uma porta só e leva a ficha viva a
todo save; abre a luta do guardião pela porta do sistema, com a passagem liberada pela queda dele; e faz a ida
que a frase traz virar sempre cartão, com o resto dito como «fica para depois». **Os convites continuam
esperando a sessão do portão (a 29.ª).**

**Onde o portão está (08/12, depois da 29.ª sessão; v9.697 no ar).** A 29.ª (18 jogadas, duas campanhas) fechou
ao vivo o oitavo passo: o guardião tem luta e a queda dele abre a subida, a carta de escolha fecha a quest com a
ficha e o save iguais no mesmo turno, a ida que a frase traz vira cartão. **O portão passou em terras abertas**
(oito jogadas sem defeito) **e não passou na Torre, por duas classes:** a troca dava como ausente quem o chip
«Em cena» mostrava, e uma frase com destino que o sistema não conhece não punha nada na tela, com a prosa
narrando a compra. O **nono passo** (`lote-da-21a.md`, pacotes AI e AJ) faz o chip e toda porta lerem a mesma
lista de presença, com catraca; faz todo destino dito acabar em cartão, em «há aqui mesmo» ou em recusa na tela;
põe a ida na frente da luta que a lei abre; e faz o quadro dizer onde o passo da quest está e a que distância.
**Os convites continuam esperando a sessão do portão (a 30.ª).** Fica para a pessoa: o ritmo da Torre (as quests
nascem a vinte andares uma da outra) e o crédito esgotado de um provedor da fila leve.

**Onde o portão está (08/12, depois da 30.ª sessão; v9.698 no ar).** A 30.ª (21 jogadas, duas campanhas) fechou
ao vivo as cinco falhas da 29.ª: quem a tela mostra troca, o destino dito dentro de uma cidade ou de um andar
acaba na tela, a ida passa na frente da luta, o quadro diz onde a quest está, o pronome não mira quem caiu. **Em
terras abertas o portão passou pela segunda vez** (a segunda quest seguida, do começo ao fim). **A ficha não
mentiu em nenhum turno, e não houve beco.** O que ainda segura é menor e de outra natureza: a pauta entregue ao
Narrador se contradiz em três pontos (gente presente e ausente na partida, o «contra quem?», o preço ao lado da
recusa) e se cala em dois (o destino dito na estrada, o lugar do guardião), e a prosa segue o lado errado. O
**décimo passo** (`lote-da-21a.md`, pacotes AK e AL) faz a pauta de um turno não se contradizer, com a bancada
conferindo a pauta de todo turno, e faz a porta do lugar responder também na estrada. **Os convites esperam a
sessão do portão (a 31.ª).**

**13/12:** o décimo passo entrou (AK e AL), com a bancada conferindo a pauta de todo turno: 41 bancadas sem IA em 100% (655 frases). Subiram junto o ator em código, ainda sem ligação com o turno, e a **Sala do Mestre** (perguntar ao Mestre fora da cena, sem que a história ande), as duas da planta `os-atores-e-a-sala-do-mestre.md`. A 31.ª sessão joga o portão do décimo passo e a Sala pela primeira vez. Na fila, com o beta: a confirmação da entrega de moeda ou item por frase (pedido da pessoa em 12/12, pacote AM) e a ligação do ator ao turno (AT2).

**13/12, depois da 31.ª sessão** (`mestre-vivo-sessao-31.md`): cinco dos seis pontos do portão do décimo passo valem ao vivo; o guardião some da pauta num lugar, por um defeito novo da conferência (nomes iguais no mesmo andar). A Sala do Mestre não mexe no mundo e não conta segredo, e ainda não sabe o que a própria tela mostra (11 de 26 perguntas). O **décimo primeiro passo** (`lote-da-21a.md`: AN, SM4, AM, AT2) conserta as duas coisas e traz a confirmação da entrega e a vez do ator. **Os convites esperam a 32.ª.**

**14/12:** o décimo primeiro passo fecha com quatro pacotes (`lote-da-21a.md`): nomes iguais na pauta, a Sala que sabe o que a tela mostra, a entrega de moeda ou item que se confirma (o pedido de 12/12, agora completo) e **uma cobrança por frase**, um defeito antigo de moeda que a bancada nova achou (a carta da quest e a entrega cobravam a mesma frase). **Os convites continuam esperando a 32.ª.**

**15/12:** o décimo segundo passo fecha as três falhas da 32.ª (`lote-da-21a.md`): o elenco da cidade vai ao Narrador com o lugar de cada um (era daqui que a prosa tirava gente e uma regra falsa do portal), o nome com vírgula é uma pessoa só, e a pergunta pronta escrita na Sala vale o clique. O ator no turno continua fora: a pauta chega cheia em turno calmo e corta o coração da história (42 de 42 turnos medidos); o pacote AQ cuida disso. **Os convites esperam a 33.ª.**

**16/12:** o décimo terceiro passo fecha o achado da 33.ª (a procura enganava quando dois têm o mesmo nome e um está na sala) e a pauta que não cabia: a história ganhou orçamento próprio (rumo, fecho e coração chegam ao Narrador em todos os turnos calmos medidos), o resgate nunca fura o teto do pedido, e a jogada do ator chega (10 de 10). **Os convites esperam a 34.ª.**

**Saem da porta, por decisão de 01/12** (correm com o beta): a divergência zero entre prosa e bolsa
(a ficha não mente; a prosa pode enfeitar), o dado «onde um mestre real pediria», os três números da
chegada (P0-5), a porta de convites (P0-4: o teto global já protege o gasto de um beta por link) e o
relato com semente (P0-8).

---

## P0 — antes do primeiro convidado (a lista de 29/11; a porta acima manda)

| # | o quê | estado em 29/11 | como se resolve | prova que fecha |
|---|---|---|---|---|
| **P0-1** | **O Mestre provado jogando** (portão da Onda 1) | Mestre vivo desligado em produção (`?mestre=1`). Sessão 18: prosa e ficha concordaram em 45% das trocas. As correções da v9.685 nunca foram jogadas. | 19.ª sessão jogada na versão do dia → corrigir por classe → repetir. Quando o portão fechar, o Mestre vivo liga em produção (uma tabela). | sessão de 40 respostas com 0 divergência prosa × bolsa e ≤ 1 pessoa inventada |
| **P0-2** | **Teto global de gasto** (6.1) | não existe; só 500 chamadas/dia por endereço (`api/_portao.js`) | contador global do dia no mesmo Redis; ao acabar, «a taverna está cheia por hoje», nunca erro; a campanha fica guardada e o turno não é cobrado | suíte do portão + chamada real recusada com a mensagem na tela |
| **P0-3** | **Telemetria anônima e registro de erros** (6.2) | não existe | contagens agregadas por dia (o funil dos dez primeiros minutos, os erros por versão), sem nome, sem endereço, sem texto de jogador; aviso e chave de desligar no escudo do Mestre | os eventos de uma sessão aparecem na leitura do dia |
| **P0-4** | **A porta de convites** (6.1) | o endereço está aberto a quem o tiver | o convite é um código no link; sem ele, a chegada mostra a nota «a taverna abre por convite». Sem coleta de e-mail (lista de espera é P1 e pede termos). | link com código entra; sem código não gasta uma chamada |
| **P0-5** | **A chegada medida** (portão da Onda 2) | **medido em 29/11, os três fora do portão** (celular simulado: 375 px, CPU 4× mais lenta, 4G lenta; mediana de 3): primeiro quadro **2,5 s** (pede < 1,5), maior quadro **6,1 s** (pede < 2,5), JS inicial **676 KB** (pede < 600); o jogo só fica pronto aos **13,4 s** | três causas, uma classe (a chegada espera pelo que não usa): a folha de estilo de 5 KB bloqueia o primeiro quadro atrás do JS; a arte de abertura só é descoberta depois do JS; e `main.jsx` puxa 114 módulos (4 MB de fonte: `estilo.js` inteiro e, por `criacao-da-mesa.js` → `registro-da-sessao.js` → `biblioteca-de-quests.js`, o motor todo). Estilo embutido no HTML, arte no HTML estático, a chegada sem o motor, e uma catraca de orçamento do pacote inicial | `node mente/lancamento/medir-chegada.mjs <url>` com os três dentro do portão; toques e segundos até a primeira narração saem da sessão jogada |
| **P0-6** | **O dado sem falta e sem sobra** (portão da Onda 3) | forma única e lance no centro feitos; a sessão de 40 nunca foi julgada com o Mestre vivo | sai da mesma sessão do P0-1: cada dado pedido e cada dado omitido julgado contra «um mestre real pediria?» | 0 ação arriscada sem dado e 0 dado indevido em 40 |
| **P0-7** | **O cartão da sessão jogado** (T2) | **fechado em 29/11**: aberto no fim da 19.ª sessão («A noite do vinte»: retrato, lugar, o 20 natural com a frase, semente); o gancho de saída também existe | — | feita |
| **P0-8** | **O relato com semente e turno** | não há como um convidado dizer «foi aqui» | um botão no escudo copia versão, semente e turno; o canal de relatos é da pessoa (criar conta é dela) | um relato colado reproduz o turno na bancada |

**P0-1 depois da 19.ª sessão** (`mestre-vivo-sessao-19.md`, 41 turnos, US$ 0,19): as trocas
concordam em 10 de 12 (eram 13 de 29), o furto sempre tem dado, o «tu» caiu de 34% para 7% das falas.
O portão ainda não fecha: 3 divergências prosa × bolsa, e a quest principal travou. As classes que
faltam, na ordem em que se corrigem:

| lote | a classe | o que se viu |
|---|---|---|
| **Q** | a oferta do sistema carrega a própria intenção até a resolução; o clímax acontece onde o passo manda | a jogada escrita pelo quadro é relida como frase livre (perícia errada, ou dado nenhum) e a carta não vira; «encarar na toca» não abre nada, e a criatura surge como encontro de estrada |
| **P** | uma presença só, por id | a criatura do encontro não é alvo (o raio foi lido contra a companheira); figurante da prosa vira candidato com rótulo cru; o chip duplica quem falou; testemunhas e bancas de outro lugar |
| **L** | a prosa passa a limpo ANTES de ser publicada | o trato por «você» roda depois de `aplicarResposta`: a tela mostra o «tu» que o histórico já não tem |
| **D** | a ação de duas partes faz as duas, ou diz qual ficou | «volto e desço», «desço e espero», «subo para ver»: o sistema faz uma, a prosa narra as duas |
| **M** | miúdos com molde e com preço | molde com buraco («Não há  na mão…»), «A MÃO» que nega o recolhimento, esperar 23 h sem avisar a exaustão, flagrante de furto sem consequência, pedir e pagar na estalagem, gênero do chip |

A leitora ficou lenta (4 de 9 chamadas acima de 2,5 s, três perto de 8 s): mede-se de novo na 20.ª
antes de mexer, porque pode ser o provedor do dia.

---

## P1 — antes de abrir a lista

| # | o quê | estado | prova que fecha |
|---|---|---|---|
| P1-1 | **O fim da campanha** (5.2) | é só uma instrução ao Narrador (`src/historia.js`), sem estado nem tela. A tela nasce no Figma. | uma campanha fechada pelo sistema, com tela |
| P1-2 | **Derrota, cativeiro e morte ao vivo** (5.3) | código de 17/11 (S7c), sem prova jogada | os três jogados numa sessão |
| P1-3 | **O save reaberto noutro dia** (5.4) e o «da última vez» (5.1) | sem registro de prova | campanha retomada em dia diferente, com o fio citado |
| P1-4 | **Os portões da Onda 4 medidos** | pacotes de 16–17/11 sem medição contra o portão | 1000 mundos com a criatura antes da encruzilhada; 0 texto de bastidor em 20 turnos; ≥ 70% de conteúdo a 1440 |
| P1-5 | **O custo por sessão com o Mestre vivo** (6.3) | a sessão 18 fez 1,4 chamada por turno; o valor em dinheiro não foi refeito | custo por sessão dentro do teto do dia |
| P1-6 | **Acessibilidade mínima conferida** (6.4) | há marcação de leitura ao vivo; piso de 12 px e tamanho de texto sem conferência | varredor + leitura de tela numa sessão |
| P1-7 | **Narração que chega escrevendo** (D7) | não existe; a resposta chega inteira | **espera a palavra da pessoa** (é infra) |
| P1-8 | **O dado que se pode provar** (T1) e **a Semente da Semana** (T4) | não achados no código | um link repete o mesmo lançamento em duas máquinas |
| P1-9 | **O indicador fixo de «procurado»**, **a sala à vista** e **«Como você quer fazer isto?»** | formas novas; nascem no Figma | — |
| P1-10 | **Ensaio de carga** (6.6) | não feito | 50 sessões simultâneas contra o teto e o Redis |
| P1-11 | **Página de entrada, domínio, termos, lista de espera** (6.5) | nada feito; domínio é dinheiro e e-mail é dado pessoal — **da pessoa** | — |
| P1-12 | **Jogar os concorrentes** (L0-4) | não feito; sem isto «ninguém tem» é opinião | as dez perguntas feitas a quatro jogos |
| P1-13 | **A iniciativa decide alguma coisa, ou sai** | achado em 03/12 (pacote N): a rolagem só alimentava a tela; a ordem jogada é fixa. A abertura da luta já diz a ordem verdadeira, mas a ficha mostra o número, itens dão bônus nele e a dica ainda diz «decide quem age primeiro» | a ordem rolada joga a rodada (com as catracas de balanço refeitas), ou o número sai da ficha e dos itens |
| P1-14 | **(v9.704, pacote AU3: FECHADO — visto jogando na 35.ª sessão, nas duas campanhas)** **O pedido de coisa em forma de pergunta vai ao dado do oráculo, e não à ficha** | achado em 18/12, na conferência da v9.702: «Mercy, me empresta o alaúde só um instante?», «Lavinia, vende uma ração pra mim?» e «se eu pagar uma rodada, você me conta o que sabe, Tabitha?» recebem `🔮 … — Sim/Não` do oráculo, com a pessoa em cena e o nome dito. Já era assim na v9.701. Se o dado diz «Sim», o Narrador pode narrar a entrega e a ficha não muda (a verificar jogando). A bancada passou a contar estes casos à parte («quem respondeu foi o dado do oráculo») | a pergunta que pede, compra, vende ou empresta a quem está em cena passa pela posse (a ficha de quem tem decide); o oráculo fica com a pergunta sobre o mundo. Os nove casos da linha «à parte» caem a zero nos que são troca |
| P1-15 | **O clique durante a leitora deixa a frase na caixa** | achado em 18/12 pelo pacote DE (o envio duplo): quem clica de novo enquanto a IA leitora está fora pode ficar com a frase escrita e não enviada; clicando outra vez, parte. Nada trava | o segundo clique não cancela o envio que a leitora ia fazer (mesma família: decisão por estado do render) |
| P1-16 | **(v9.704, pacote AU1: FECHADO — visto jogando na 35.ª sessão, nas duas campanhas)** **O rumo traz à cena quem a ficha diz que está longe** (do portão: a prosa engana) | achado na 34.ª sessão (v9.703), nas duas campanhas: a mesma pauta diz «não estão aqui: Freya (na Última Brasa)» e «O RUMO… Freya, ali mesmo… já está em cena»; a prosa pôs Freya no Balcão do Degrau. Com o resgate da história o rumo chega em todo turno | o rumo escolhe a pessoa pela presença do turno (depois da jogada que muda o lugar), e a conferência da pauta lê o rumo ao lado de «aqui estão só / não estão aqui» |
| P1-17 | **(v9.704, pacote AU2: FECHADO — visto jogando na 35.ª sessão, nas duas campanhas)** **Conversa sem nada em jogo vira teste social ganho sem dado, e paga XP** (do portão: a ficha mente) | achado na 34.ª: «sento num banco, peço água e fico calado» → «[SOCIAL — RESOLVIDO] CONSEGUI», +17 XP «um risco enfrentado, e vencido», e a prosa abre com a frase pronta sem sujeito «Se deixam convencer.» | sem risco não há teste; o que passa sem dado não paga como risco vencido; a frase pronta da conferência não entra sem a quem atribuir |
| P1-18 | **(v9.704, pacote AU3: FECHADO — visto jogando na 35.ª sessão, com o lado em que a pessoa tem e dá)** **O pedido de coisa aceito pelo «social» e negado pela «mão»** | achado na 34.ª: «Gareth, você me dá uma das suas cartas?» → a pauta leva «nada mudou de mão» e «CONSEGUI: a pessoa aceita»; a prosa entrega a carta e escreve «Nada muda de mão.» É o P1-14 por outra porta | pedir coisa é troca: quem responde é a ficha de quem tem (dá, nega ou não tem), em pergunta ou em afirmação; resolver junto com o P1-14 |
| P1-19 | **A frase de ir com complemento de modo não move o herói** (do portão, a confirmar jogando: a ação não faz nada) | achado em 18/12 pelo pacote AU, na bancada: «Atravesso o andar até o Arco Pálido sem pressa» e «Saio para o Balcão do Degrau sem olhar para trás» respondem «Você continua na Última Brasa»; na primeira, o ouvido leu «Arco Curto» como a coisa da frase | o destino da frase de ir é lido antes do complemento de modo, e um lugar da planta nunca é lido como coisa; provar com frases que não são estas |
| P1-20 | **(v9.705, pacote AV2: o rodeio antes de um pedido de coisa FECHADO — visto jogando na 36.ª sessão; os outros restos ficam)** **Restos do pedido de coisa** | achados em 22/12 pelo pacote AU3, fora do que ele fechou: «Kael, você me arruma um pão?» ainda é lido como conversa; uma banca com nome diferente do da pessoa faz o sistema responder «X não vende» mesmo quando a banca vende; «Ianto, você me paga uma bebida?» vai para a cobrança; «poderia me dar o seu mapa?» responde «não vende» onde o natural é «não dá». **Vistos jogando na 35.ª (22/12):** o rodeio entre o nome e o pedido derruba a leitura («Gareth, pensando melhor, você me devolve aquela poção?» é lido como `agir`, e a prosa fica no ar; sem o rodeio, funciona); «Rowena, se não for incômodo, você me arruma um gole de água?» é lido como `convencer`; e «Kolvar, você me deixa ficar com essa sua chave?» casou «chave» com um item da loja ao lado, com a linha «Quem estava ao seu lado não tem… para dar» (sem o nome de quem foi pedido) e um fato de preço na pauta | a mesma classe do AU3 (o pedido ao ouvinte), pela estrutura; a banca responde por quem a toca |
| P1-21 | **O rumo diz «pergunta por ele» de qualquer pessoa** (miúdo: a prosa pode herdar o gênero errado) | visto em 22/12 ao conferir o AU1: as formas `sinal.pessoaLonge` e `sinal.pessoaFora` de `src/escuta.js` terminam em «mais alguém pergunta por ele», também quando a pessoa é Freya; **visto ao vivo na 35.ª** (a prosa copiou «pergunta por ele») | a forma sem pronome de gênero, ou o gênero lido da ficha |
| P1-22 | **(v9.705, pacote AV1: FECHADO — visto jogando na 36.ª sessão: o Gareth respondeu com a jogada «falar», e ela entrou na narração. A causa não era a da hipótese: o ouvido guarda o companheiro no campo `companheiro`, com o id em caixa baixa, e a fiação comparava letra a letra)** **Falar com o companheiro tira dele a vez do ator** | achado na 35.ª sessão (22/12), nas duas campanhas: «Gareth, me conta de onde você veio…» e «Kolvar, o que você acha desta praça?» → «[a vez] porque: falouComOutro», com o companheiro presente e lido pelo ouvido como «aqui». Em 20 turnos de duas sessões o ator só teve a vez quando o jogador não falou com ninguém, e aí escolheu «calar» as duas vezes: **uma jogada do ator com efeito nunca foi vista ao vivo**. Hipótese não confirmada: na fiação (`App.jsx`, antes de `aVezDoAtor(`) o nome é procurado em «aqui» e «grupo» juntos, o companheiro está nas duas listas, bate duas vezes e vira «outro». Os saves `s21-arquivo/s35/` reproduzem | a pessoa com quem se falou é achada pelo id, uma vez, esteja no grupo ou na cena; e a bancada ganha um momento com o save real, em que o ator responde a quem lhe falou |
| P1-23 | **(na 36.ª sessão o ator jogou «falar» quando se falou com ele: «sempre» deixou de ser verdade; a taxa fica por medir)** **No jogo real o ator escolhe sempre «calar»** | achado em 22/12 pelo pacote AV: nos 8 turnos da bancada com os saves da 35.ª a vez chegou ao companheiro e a jogada foi «calar» nos 8 (e nos 2 da sessão); na função pura, nas mesmas condições, ele fala ou pergunta em cerca de 60% das vezes. Alguma entrada que o `App.jsx` passa a `aJogadaDoAtor` puxa para «calar». **Uma jogada do ator com efeito continua sem prova ao vivo** | achar a entrada que difere entre a fiação e a função pura (o que o ator sabe, quer, o papel, a disposição) e medir na bancada da vez |
| P1-24 | **O rodeio antes de uma oração que não é pedido ainda vira a ação** | achado em 22/12 pelo pacote AV: «Kael, olhando bem, quanto custa uma noite aqui?» e «Osric, olhando bem, eu ataco você.» são lidos como `olhar`. É a mesma classe do AV2, mais larga | o inciso depois do vocativo não é a ação, seja qual for a oração que vem depois |

## P2 — antes do meteoro

Som (dinheiro, da pessoa) · o trailer de 45 s e os três quadros que vendem · a mesa para quem assiste
(16:9) · a crônica ilustrada (T7) · os criadores convidados.

## P3 — depois

A masmorra (tela K) · a mesa reproduzível, o replay da luta, o cartucho, a mesa assíncrona, o retrato
que guarda a campanha (T5, T6, T8–T10) · o +2 de defesa das 34 fichas e os itens de 16/09 parados na
pauta · Uma Noite e o Duelo.

---

## A ordem de resolução

1. **Agora, em paralelo (duas mãos):** P0-2 (teto) e P0-3 (telemetria). Enquanto correm, P0-5 se mede
   sem IA.
2. Sobe a versão com os dois. **19.ª sessão jogada** nessa versão: julga P0-1, P0-6 e P0-7 de uma vez,
   e os eventos dela provam o P0-3.
3. Correção por classe do que a sessão mostrar + P0-4 (convites) + P0-8 (relato) + o corte do pacote
   inicial se P0-5 ficar fora.
4. Sessão 20 contra o portão inteiro. Fechou: o Mestre vivo liga em produção e o beta fechado abre.
5. P1 pela ordem da tabela, com o Figma (Fable) à frente do que é tela.

## Decisões tomadas em 29/11 (com a permissão dela)

- **O teto global nasce em 4 000 chamadas de IA por dia**, mudável por variável de ambiente sem novo
  deploy de código. Conta: um beta de 50 pessoas com uma sessão por dia (~80 chamadas cada). É teto,
  não gasto: o pior dia custa da ordem de dezenas de dólares, e hoje não há pior dia definido.
- **A telemetria é só contagem.** Nada de serviço de terceiros, nada de identificador, nada do texto
  de quem joga. Liga por padrão, com aviso e chave de desligar.
- **T1 (o dado que se pode provar) desce para P1.** Não está no portão do beta fechado, e o que
  bloqueia o convite é a verdade, não o material de partilha.
- **A lista de espera fica fora do P0.** O convite por código não guarda dado pessoal; e-mail guarda.

## O que continua da pessoa

Dinheiro novo (domínio, som) · a narração que chega escrevendo (infra, ainda sem o sim) · criar o
canal de relatos · quem recebe convite · mudar campo de save que já existe ou apagar dado de jogador.
