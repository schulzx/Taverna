# O lote da 21.ª sessão — o que o sistema não fez, a prosa não faz (02/12/2026)

**A ordem da pessoa (02/12):** *«Vamos corrigir tudo o que for possível agora, organize um plano e corrija
tudo pela raiz, não apenas o acontecido, mas a causa, crie sistemas para isso se necessário, organize os
agentes de code em opus assim como já fazemos.»*

A fonte é `mestre-vivo-sessao-21.md` (47 turnos, v9.688). Os convites esperam por este lote.

## A causa, dita uma vez

A troca tem **uma porta só** desde 23/11: toda frase de troca acaba em *aplicada*, *cartão* ou *recusa dita*
(linha na tela + fato de ferro ao Narrador). **Nenhuma outra família da frase tem isso.** Mover-se, falar
com quem está longe, levar alguém, descansar, resolver um confronto por conversa: quando o sistema não
executa, ele se cala, e o Narrador preenche o vazio. As nove classes da 21.ª são esta causa em nove lugares.

A lei que o lote instala, para toda família que muda o mundo:

> **Toda frase acaba em uma de três coisas: o sistema fez (e diz o fato), o sistema propõe (o cartão), ou
> o sistema recusa (a linha na tela e o «isto não aconteceu» de ferro na pauta). Nunca o silêncio.**

E a rede por baixo, para o que nenhuma porta previu: **o balanço do turno** compara o que a frase pediu com
o que o estado mostra, e o que não aconteceu vai dito ao Narrador e conferido na prosa.

## Os pacotes

Cada pacote é de um agente Opus novo, em worktree próprio, no máximo dois ao mesmo tempo. Módulo puro +
fiação em `calou` + suíte + casos **que não são os da sessão** + bancada sem IA quando a fiação é do turno.
Nenhuma regra por palavra, verbo, nome ou frase. Nenhuma chamada nova de IA. Nenhuma tela de forma nova
(o cartão de proposta, a bandeja e as linhas do sistema já existem). Nenhum campo de save existente muda.

| onda | pacote | as classes da 21.ª | o sistema que nasce ou cresce |
|---|---|---|---|
| 1 | **A — a porta do lugar** | 1 (ir, voltar), 2, 8 | a frase que move tem um leitor e três saídas: cidade por inferência vira cartão, meia-volta na estrada vira «Voltar» com o preço, descanso por frase vira o cartão do acampamento, e o que não dá para fazer é recusa dita |
| 1 | **B — o balanço do turno** | 1 (falar com ausente, levar alguém, agir sem efeito), 3 | a rede: o que a frase pediu contra o que o estado mostra; secção de ferro «não aconteceu»; o paradeiro de quem o sistema conhece é fato (ou «ninguém aqui sabe»); a poda da prosa conhece a gente da quest de outra cidade e a chegada que não houve |
| 2 | **C — a gente da quest** | 7, 9, o molde que vaza | escolta com indicação e que fecha na entrega; o escoltado acompanha (não vira recruta com classe); oferta de uma pessoa só onde ela está; prazo vencido tem consequência ou não é dito; a criatura do molde na escala da quest; dois nomes iguais no mesmo envelope |
| 2 | **D — a resolução à vista** | 5, a terceira via | toda escolha que o sistema resolve com sorte mostra o dado na bandeja e vai ao «ACABOU DE» (tabela inteira, escolha × desfecho, provada); a terceira via escrita resolve pelo sistema ou a carta não a promete; a bandeja não diz «passou» onde a mensagem diz «por um fio»; a narração dupla na chegada |
| 3 | **E — a luta e o descanso dizem a verdade** | 6 | a habilidade marcada entra no golpe da grade (uma fonte só); o alcance da arma de longe sai de tabela; o descanso longo cura o grupo ou diz o que curou; cada avanço diz o tempo e avisa a exaustão antes do clique; inimigo de osso não fica «desacordado» |
| 3 | **F — a troca que a prosa não entrega, e a voz** | 4, os incômodos de texto | o preço é fato sempre que a frase nomeia o que está à venda aqui; a compra negada não é entregue (conferente); a linha de reposição não fica solta; a linha de ambiente não se repete nem entra onde não vale; o epíteto e o ofício concordam com o gênero; comida servida é cobrada ou não é servida |

## A ordem e a prova

1. Onda 1 (A e B) → integro em `main` local → onda 2 (C e D) → onda 3 (E e F).
2. Prova em cópia limpa (`npm run build`, `npm test`), bump de `VERSAO` por quem sobe, subida pela guarda.
3. **Sessão jogada contra o portão do lote**, fora do trilho de propósito: a meia-volta, a cidade por
   descrição, a pessoa de longe, a escolta, o confronto por conversa, a compra regateada, a habilidade na
   grade. O portão: nenhuma ação narrada que o sistema não executou.

## O que entrou (03/12)

Os seis pacotes e um sétimo, **G — as pontas** (o que os agentes mediram e deixaram aberto), estão
integrados; cada um trouxe a suíte dele, os casos inéditos e a bancada sem IA. O que cada um fez, com os
arquivos, está no bloco de 03/12 de `mente/diario.md`. As bancadas no fecho: frases 98/98, balanço 13/13,
porta do lugar 19/19, resolução 12/12, preço 10/10, pontas 9/9. Pior caso da pauta: 1382 de 1400.

**O que só a sessão jogada prova:** o golpe da grade com a habilidade armada e o arco de longe (nenhum
teste em Node joga a grade de ponta a ponta); o passo da quest chegando à pergunta «o que eu faço agora?»
(os estados da bancada são anteriores às quests da biblioteca); o dado do «Falar» no confronto, cuja causa
exata na 21.ª não foi reproduzida.

**Para a pessoa decidir:** a terceira via escrita na **escolha final** da quest. Fazê-la valer pede gravar
uma opção nova no campo `escolhas` do save, que já existe, e isso um commit revertido não desfaz em quem já
salvou. Por enquanto a carta virada deixou de prometer.

## O que fica de fora, e por quê

- Magia em combate, furto, Guilda, segunda quest, celular: não foram jogados na 21.ª; entram na sessão do
  portão, não neste lote.
- O teto de prompt (80,1 mil de ~82 mil com 31 turnos): o lote não soma bloco estático; o que entra é
  pauta de um turno, dentro do `TETO_DA_PAUTA`. Medir o maior pedido na sessão do portão.
