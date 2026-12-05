/* ============================================================
   A1 · B1–B9 — O RELATO TEM CASA PRÓPRIA, E O APP DIZ O QUE MUDOU
   (10/10/2026)

   B1: o registo da página (o laço de `agruparMensagens`, o
   `BlocoSistema`, as portas da seta) saiu do `App.jsx` para
   `src/painel-relato.jsx`. B2–B9: o App passou a escrever o que o relato
   e a mesa de batalha leem — o `recibo` do turno, o `naLuta` do turno da
   vitória, o `fimDaLuta`, o espólio — e a calar o que o `jogo` cortou
   (`mente/a1-jogo.md` §2 e §4).

   A suíte guarda o lado do App. O lado do `Relato` é da mesa (o
   `aprendiz` constrói a dobra e o recibo em `painel-relato.jsx` e prova-os
   em `teste-a1-moradas.mjs`); aqui só se cobra a INTERFACE entre os dois —
   a assinatura do `Relato`, as props, a forma dos campos.

   O que é conta é corrido em Node: as funções puras do recibo moram no
   topo do App, fora do componente, e são lidas deste arquivo e corridas
   aqui (como o carimbo `naLuta`). O resto é fiação, e lê-se como texto
   (JSX não corre em Node sem transformação), como `teste-r3-campo-do-turno`
   já faz com o gesto do campo.
   ============================================================ */
import { readFileSync } from "node:fs";
import { reciboDoTurno, reciboQueCabe, itensMostrados } from "../src/glifos.js";
import { fotoDoAcervo, marcasQueAcendem } from "../src/marca-da-porta.js";
import { etapaAtual, textoDaEtapa } from "../src/missoes.js";
/* T1-A 6.ª fatia: o fecho notado saiu do App para o motor */
import { notarOFecho } from "../src/motor/combate-do-turno.js";

const ler = (x) => readFileSync(new URL(x, import.meta.url), "utf8").split(String.fromCharCode(13)).join("");
const APP = ler("../src/App.jsx");
const RELATO = ler("../src/painel-relato.jsx");

let bons = 0, maus = 0;
const t = (o, cond, extra = "") => {
  if (cond) { bons++; console.log("  ok  " + o); }
  else { maus++; console.log("  XX  " + o + (extra ? "\n      → " + extra : "")); }
};
const sec = (s) => console.log("\n" + s);
const corpoDe = (inicio, fim, de = 0) => {
  const i = APP.indexOf(inicio, de);
  if (i < 0) return "";
  const j = APP.indexOf(fim, i + inicio.length);
  return j < 0 ? "" : APP.slice(i, j + fim.length);
};

sec("1. O RELATO MORA NO MÓDULO DELE");
/* B1 → B2 (10/10): a primeira versão desta secção contava as peças de
   dentro de `painel-relato.jsx` (o laço, o bloco, "exatamente dois
   componentes"). No B2 o arquivo passou a ser da mesa, e o `aprendiz`
   está a pôr lá a dobra da luta, a do dia e o recibo — contar-lhe as
   peças era cobrar a forma de um arquivo que não é deste lado. Fica o
   que é contrato: a assinatura, que o relato não alcança o App, que nada
   do relato voltou ao App, e a lei do foco (nenhum componente nasce dentro
   de um render). */
/* MOVIDA em 07/11 (TL 9, a tela limpa): o contrato ganhou `horizonte` — o
   horizonte do sítio onde se chegou entra no relato, no turno da chegada
   (formas.md §TL 5). A intenção fica: a assinatura é contrato, e mudá-la
   obriga a passar por aqui. */
/* MOVIDA em 09/11 (TP, a prosa tocável): o contrato ganhou `tocaveis` — os
   nomes da resposta de agora passam a ser as fichas (formas.md §TP 10, item
   4). A mesma intenção: a assinatura é contrato, e mudá-la passa por aqui. */
/* MOVIDA em 09/11 (TE11, o achado no recibo): o contrato ganhou «achados»
   ({ heroi, aoTocar }) — o achado do turno é o primeiro chip do recibo, com
   a peça dele, e tocar abre o exame do chão (formas.md §TE 3). A mesma
   intenção: a assinatura é contrato, e mudá-la passa por aqui. */
/* MOVIDA (04/12, Pacote X): a assinatura ganhou `portaViva = null` — a porta da linha é de agora (abas.js#aPortaVale),
   e o App diz se ela ainda abre; o contrato continua a passar por aqui */
t("painel-relato.jsx exporta `Relato` com a assinatura do contrato", /export function Relato\(\{ mensagens, carregando = false, voz = null, abertura = null, aoAbrir, portaViva = null, aoOuvir, horizonte = null, tocaveis = null, achados = null \}\)/.test(RELATO));
t("e NENHUM pedaço do relato voltou ao App.jsx",
  !/function BlocoSistema\(|function portaDaLinhaDeSistema\(|function semSetaQueMente\(|const PORTAS_DO_SISTEMA|const SETA_DA_PORTA|agruparMensagens\(/.test(APP),
  "o relato é da mesa: um pedaço dele de volta no App pede o bastão outra vez");
t("os componentes do relato são do módulo, nunca de dentro de um render",
  !/^\s+(const|function) [A-Z]\w* = \(|^\s+function [A-Z]\w*\(/m.test(RELATO));

sec("2. O APP PASSA O QUE O LAÇO LIA, E SÓ ISSO");
/* MM-C · C6 (F2, 11/10) — ASSERÇÃO MOVIDA, e o motivo: a manhã da fogueira
   abre com o ladrilho ACIMA da prosa do Narrador, e o relato parte-se em dois
   no índice onde a manhã começa. O App passa a ter três chamadas: a inteira
   e, enquanto há uma manhã ancorada, as duas metades. A intenção desta
   asserção sobrevive inteira: a chamada INTEIRA continua a ser uma só e a
   passar exatamente o que o laço lia (as seis abaixo); as metades passam as
   mesmas seis props (a segunda com os índices andados pelo corte). */
const chamadas = APP.match(/<Relato [^\n]*\/>/g) || [];
/* MC3 (11/11, o oficial) — ASSERÇÃO MOVIDA, e o motivo: com o Mestre a chamar
   o dado, a folha leva a frase do jogador como linha efémera ANTES do toque, e
   cala a linha do chamado enquanto a fala viva está na folha (por null, que
   guarda os índices). O App passa `mensagensDaFolha` — as mensagens, mais isso
   e só isso, e igual a `mensagens` sem chamado. A intenção fica: uma chamada
   inteira, as mesmas seis props. */
const chamada = chamadas.find((c) => c.includes("mensagens={mensagensDaFolha}")) || "";
t("o App renderiza `<Relato …/>` inteiro uma vez (e, na manhã da fogueira, as duas metades com as mesmas props)",
  chamadas.filter((c) => c.includes("mensagens={mensagensDaFolha}")).length === 1 && (APP.match(/<Relato /g) || []).length === chamadas.length && chamadas.length <= 3
  && chamadas.every((c) => ["mensagens=", "carregando=", "voz=", "abertura=", "aoAbrir=", "aoOuvir="].every((p) => c.includes(p))));
for (const [prop, de] of [["mensagens", "mensagensDaFolha"], ["carregando", "carregando"], ["voz", "voz"], ["abertura", "abertura"], ["aoAbrir", "abrirPortaDoSistema"], ["aoOuvir", "ouvirMestre"]]) {
  t(`  ${prop}={${de}}`, chamada.includes(`${prop}={${de}}`));
}
t("o App importa `Relato` de `painel-relato.jsx`", /import \{ Relato \} from "\.\/painel-relato\.jsx";/.test(APP));
t("o relato não alcança o App por outro caminho (nenhum import do App)", !/from "\.\/App\.jsx"/.test(RELATO));

sec("3. naLuta — carimbado na ENTRADA, com a luta aberta OU a fechar");
const corpoPush = (() => {
  const i = APP.indexOf("const pushMsgs = useCallback((novas) => {");
  return i < 0 ? "" : APP.slice(i, APP.indexOf("}, []);", i));
})();
/* B1 → B2: o carimbo dizia `combateRef.current && …`, e o golpe final, o
   espólio e o "acabou" do turno da vitória chegavam com `combateRef` já
   vazio — ficavam fora da dobra. A luta que FECHOU e cujo turno ainda
   corre (`fechoDaLutaRef`) também carimba. A intenção é a mesma; a régua
   passou a ser o turno, não o instante. */
/* MOVIDAS (28/10, T2-A, o oficial): o carimbo saiu do App para
   src/motor/carimbo-da-luta.js#carimbarALuta, e o que a regra FAZ (a luta
   aberta ou a fechar, o eco e a linha marcados, a cópia imutável, o lixo
   intacto, a já marcada sem cópia) prova-se lá, chamando-a, em
   teste-motor-carimbo-da-luta §4 — 275/275 contra o recorte à letra de c494a04.
   Saíram daqui as seis que corriam a expressão lida do App por new Function
   (legível, o eco, a linha, imutável, lixo, a já marcada): a função existe e
   corre-se, já não há expressão para ler. Ficam as TRÊS de fiação — o que só
   o App pode provar: que a chamada lhe passa as duas luzes, que o acompanhar
   corre antes e que a marca entra antes da retenção do portão. */
t("pushMsgs carimba com a luta aberta ou com a luta a fechar, pela peça do motor",
  /novas = carimbarALuta\(novas, combateRef\.current \|\| fechoDaLutaRef\.current\);/.test(corpoPush));
t("e quem vê abrir e fechar a luta corre ANTES do carimbo, em try/calou",
  /try \{ acompanharALuta\(\); \} catch \(e\) \{ calou\("acompanhar a luta", e\); \}\s*\n\s*try \{\s*\n\s*novas = carimbarALuta\(/.test(corpoPush));
t("o carimbo está em try/calou, ANTES da retenção do portão (a mensagem retida também leva a marca)",
  /* MOVIDA (01/12, lote L da 19.ª sessão): a régua exigia o carimbo COLADO à retenção do portão, e
     entre os dois entrou a limpeza da prosa (`asFalasALimpo`), que também tem de valer para a mensagem
     retida. A intenção é a mesma — nada que marca ou limpa a mensagem pode ficar depois da retenção —,
     e mede-se pela ordem: o carimbo, a limpeza, e só então `seguraRef`. */
  (() => {
    const iCarimbo = corpoPush.search(/try \{\s*\n\s*novas = carimbarALuta\([^\n]*\n\s*\} catch \(e\) \{ calou\("carimbar naLuta na mensagem", e\); \}/);
    const iLimpa = corpoPush.indexOf('try { novas = asFalasALimpo(novas); } catch (e) { calou("a prosa a limpo na tela", e); }');
    const iSegura = corpoPush.indexOf("if (seguraRef.current)");
    return iCarimbo > 0 && iLimpa > iCarimbo && iSegura > iLimpa;
  })());
const acompanhar = corpoDe("const acompanharALuta = () => {", "\n  };");
t("a luta que fecha FORA de um turno não fica a carimbar: encerra-se no próximo tique",
  /if \(!turnoDoReciboRef\.current\) \{[\s\S]*?setTimeout\(\(\) => \{[\s\S]*?encerrarOFechoDaLuta\(f, fichaViva\(\)\)/.test(acompanhar));
t("e o chão da luta é o que caiu DESDE a abertura (o que já lá estava não é espólio)",
  /!\(f\.idsNoChao \|\| \[\]\)\.includes\(it\.id\)/.test(acompanhar));

sec("4. O RECIBO E O FIM DA LUTA — as contas, corridas em Node");
/* B1 deixou aqui uma asserção TEMPORÁRIA — "o App ainda NÃO escreve
   `recibo`" — que guardava o sítio até B2. B2 chegou e ela inverte-se: o
   App escreve, pela ficha, e a conta é esta. */
/* MOVIDAS (28/10, T1-A 4.ª fatia, o oficial): DE TEXTO PARA COMPORTAMENTO.
   As puras do recibo moravam no topo do App e esta secção as recortava do
   texto e as corria por `new Function`. Mudaram-se para src/recibo-da-luta.js
   sem mudar uma linha, e correm-se por import — as mesmas asserções, contra o
   código que vai para produção, sem extração. As duas primeiras guardam o
   que guardavam: que moram fora do componente (agora num módulo, lido pelo
   App) e que correm em Node com as dependências que dizem ter. */
const P = await import("../src/recibo-da-luta.js").then((m) => ({ ...m })).catch((e) => { console.log("      (não correu: " + e.message + ")"); return null; });
/* 04/12 (Pacote U): o import ganhou oFimDaLuta e osCaidosNoRegisto (quem caiu e quem ficou de pé, o morto no
   registo). A intenção é a mesma: as funções moram no módulo e o App só as importa. A regex aceita o que vier depois. */
t("as funções puras do recibo moram no topo do App, fora do componente", !!P && /import \{ mensagensComRecibo, mensagensComFimDaLuta, caidosDaLuta, desfechoDoFecho, portaDoAceite, fimDaLutaDe(?:, \w+)* \} from "\.\/recibo-da-luta\.js";/.test(APP) && !/function mensagensComRecibo\(/.test(APP));
t("e correm em Node com as dependências que dizem ter", !!P);
if (P) {
  const antes = { moedas: 15, vida: 20, vidaMax: 20, xp: 0, nivel: 1, inventario: [] };
  const depois = { ...antes, moedas: 0, inventario: [{ nome: "Poção de Cura" }] };
  const recibo = reciboDoTurno(antes, depois);
  const lista = [
    { autor: "mestre", texto: "a resposta de ontem" },
    { autor: "jogador", texto: "compro uma poção" },
    { autor: "mestre", texto: "O cambista sorri." },
    { autor: "sistema", texto: "Item obtido: Poção de Cura" },
  ];
  const l2 = P.mensagensComRecibo(lista, { desde: 1, texto: "O cambista sorri.", recibo });
  t("o recibo vai à resposta do Mestre DESTE turno (a primeira depois do envio), e a nenhuma outra",
    l2[2].recibo === recibo && !l2[0].recibo && !l2[3].recibo);
  t("imutável: lista nova, mensagem nova, e as outras são as mesmas", l2 !== lista && l2[2] !== lista[2] && l2[0] === lista[0] && !lista[2].recibo);
  t("recibo vazio não escreve o campo (a lista é a mesma)", P.mensagensComRecibo(lista, { desde: 1, texto: "O cambista sorri.", recibo: [] }) === lista);
  t("texto que não bate não escreve em quem não é", P.mensagensComRecibo(lista, { desde: 1, texto: "outra coisa", recibo }) === lista);
  t("e a resposta que já tem recibo não ganha outro", P.mensagensComRecibo(l2, { desde: 1, texto: "O cambista sorri.", recibo: [{ tipo: "xp", delta: 1, texto: "x" }] }) === l2);
  t("lixo passa intacto", P.mensagensComRecibo(null, { recibo }) === null);

  const luta = [
    { autor: "mestre", texto: "antes" },
    { autor: "jogador", texto: "Ataco lobo 1", naLuta: true },
    { autor: "sistema", texto: "⚔ Todos os inimigos caíram — o combate termina.", naLuta: true },
    { autor: "mestre", texto: "O lobo tomba.", naLuta: true },
    { autor: "sistema", texto: "📋 depois", naLuta: false },
  ];
  const fim = { caidos: ["lobo 1"], rodadas: 2, recibo: [], desfecho: "vitoria" };
  const l3 = P.mensagensComFimDaLuta(luta, fim, { desde: 1 });
  t("o fim da luta vai na ÚLTIMA mensagem marcada `naLuta`", l3[3].fimDaLuta === fim && !l3[2].fimDaLuta && !l3[4].fimDaLuta);
  t("e não escreve aquém do começo da luta", P.mensagensComFimDaLuta(luta, fim, { desde: 4 }) === luta);
  t("nem por cima de outro fim", P.mensagensComFimDaLuta(l3, { ...fim, rodadas: 9 }, { desde: 1 }) === l3);

  t("caídos: derrotado ou a 0, e quem fugiu não caiu",
    JSON.stringify(P.caidosDaLuta({ inimigos: [{ nome: "a", derrotado: true }, { nome: "b", vida: 0 }, { nome: "c", vida: 0, fugiu: true }, { nome: "d", vida: 5 }] })) === '["a","b"]');
  /* MM (a luta tem saída, 11/10): o contrato ganhou um quinto desfecho,
     `derrota` — o meu lado inteiro caiu e acordou, e quem ficou de pé fez o
     que quis com os caídos (`saida-da-luta.js`). Os quatro de antes ficam
     onde estavam e na mesma ordem: um save antigo continua a ler os seus. */
  t("os desfechos são os do contrato", JSON.stringify(P.DESFECHOS_DA_LUTA) === '["vitoria","fuga","queda","encerrada","derrota"]');
  t("quem caiu e acordou foi derrotado — e quem não acordou tombou", P.desfechoDoFecho({ desfecho: "derrota" }, { vida: 1 }) === "derrota" && P.desfechoDoFecho({ desfecho: "derrota" }, { vida: 0, morto: true }) === "queda");
  t("quem fugiu escapou", P.desfechoDoFecho({ desfecho: "vitoria" }, { vida: 5 }, true) === "fuga");
  t("o herói a 0 tombou — menos quando venceu", P.desfechoDoFecho({ desfecho: "encerrada" }, { vida: 0 }) === "queda" && P.desfechoDoFecho({ desfecho: "vitoria" }, { vida: 0 }) === "vitoria");
  t("fora da tabela, `encerrada`", P.desfechoDoFecho({ desfecho: "empate" }, { vida: 3 }) === "encerrada" && P.desfechoDoFecho(null, null) === "encerrada");
  const f = P.fimDaLutaDe({ fichaNaAbertura: antes, caidos: ["lobo 1", "lobo 1", "lobo 2"], rodadas: 0, desfecho: "vitoria" }, depois);
  t("o fim da luta: caídos sem repetição, rodadas ≥ 1, e o recibo é o da FICHA (abertura → fecho)",
    JSON.stringify(f.caidos) === '["lobo 1","lobo 2"]' && f.rodadas === 1 && JSON.stringify(f.recibo) === JSON.stringify(recibo) && f.desfecho === "vitoria");

  const missao = { titulo: "O que há no Oratório", etapas: [{ tipo: "falar_com", alvo: "Cora Guarda-Portão" }] };
  const porta = P.portaDoAceite(missao);
  t("a porta do aceite: seta, Diário, título e o próximo passo",
    porta.startsWith("▸ Diário — O que há no Oratório · próximo: ") && porta.length > 45, porta);
  t("e o nome antes do travessão é a aba (a regra de leitura de `portaDaLinhaDeSistema`)",
    porta.slice(2).split("\u2014")[0].trim() === "Diário");
  t("sem números de paga (a soleira mostrou-os antes do clique)", !/◉|XP|fama|paga/.test(porta));
}

sec("5. B2 — a foto, a espera do Cronista, o fim do turno");
const enviar = corpoDe("const enviar = useCallback(async (conteudo, persAtual, histBase) => {", "}, [historico, mensagens, aplicarResposta, salvar, nomeCampanha, mundo]);");
t("o `enviar` tira a foto do recibo DEPOIS da foto do desfeito (o topo de MM15 fica onde estava)",
  enviar.indexOf("fotoEnvio = fotografarOTurno(") > 0 && enviar.indexOf("fotoEnvio = fotografarOTurno(") < enviar.indexOf("turnoDoReciboRef.current = {"));
t("a foto guarda a ficha do envio, o índice da resposta e se o turno começou numa luta",
  /fichaNoEnvio: fichaViva\(\) \|\| persAtual \|\| personagem,/.test(enviar) && /inicio: mensagensRef\.current\.length,/.test(enviar) && /lutaNoEnvio: !!\(combateRef\.current \|\| fechoDaLutaRef\.current\),/.test(enviar));
t("um recibo ainda à espera fecha no envio seguinte (nunca conta duas vezes)",
  /if \(reciboPendenteRef\.current\) fecharORecibo\(reciboPendenteRef\.current\.id,/.test(enviar));
/* MOVIDA em 08/11 (BQ7): o «catch» do Cronista deixou de ser uma linha só —
   além de fechar o recibo, põe as quests dos mundos novos a andar na fila
   (o Cronista caído não as cala). A intenção é a mesma: o recibo fecha
   com null quando o Cronista cai; a asserção aceita o que vem depois. */
t("o recibo espera o Cronista, e o Cronista calado ou caído não o impede",
  /Promise\.resolve\(doCronista\)\.then\(fimDoCronista, \(\) => fimDoCronista\(null\)\)/.test(enviar) && /catch \{\s*if \(fimDoCronista\) fimDoCronista\(null\);/.test(enviar));
t("no fim do turno a luta que fechou pára de carimbar e o fim dela segue com o recibo",
  /turnoDoReciboRef\.current = null;[\s\S]*?fechoDaLutaRef\.current = null;[\s\S]*?reciboPendenteRef\.current = \{ \.\.\.reciboPendenteRef\.current, fecho: f \};[\s\S]*?else encerrarOFechoDaLuta\(f, fichaViva\(\)\);/.test(enviar));
t("e isso vem DEPOIS de o portão soltar o que retinha (que sai carimbado)",
  enviar.indexOf("liberarPortao(null); } catch { }") > 0 && enviar.indexOf("liberarPortao(null); } catch { }") < enviar.indexOf("turnoDoReciboRef.current = null;"));
const fechar = corpoDe("const fecharORecibo = (id, depois) => {", "\n  };");
t("turno que começou numa luta não tem recibo próprio (o da luta conta)", /const recibo = p\.lutaNoEnvio \? \[\] : reciboDoTurno\(p\.fichaNoEnvio, p\.aberturaNoTurno \|\| depois\);/.test(fechar));
t("o Cronista devolve a ficha que deixou", /if \(!msgs\.length && !tocouCanone && !tocouElenco\) return p;/.test(APP) && /salvar\(\{ personagem: p \}\);\s*\n(\s*\/\*[\s\S]*?\*\/\s*\n)?\s*return p;\s*\n\s*\} catch \{ \/\* o cronista NUNCA/.test(APP));
t("os 'antes' esquecem-se na campanha nova, no save carregado e no turno desfeito",
  (APP.match(/try \{ esquecerORecibo\(\); \} catch \(e\) \{ calou\("esquecer o recibo/g) || []).length === 3);
t("quem fecha a luta e sabe como diz: a vitória do golpe e a vitória declarada",
  /notarFechoDaLuta\(\{ combate: c, desfecho: caidosDaLuta\(c\)\.length \? "vitoria" : "encerrada" \}\);\s*\n(\s*\/\*[^\n]*\*\/\s*\n)?\s*confrontoEmLutaRef\.current = null;\s*\n\s*combateRef\.current = null;/.test(APP)
  /* (movido, S7c 17/11: entre o fecho dito e o combate fechado entrou o
     esquecer do confronto (`confrontoEmLutaRef.current = null`, com o seu
     comentário) — a vitória não cobra a derrota do confronto. A intenção é a
     mesma: quem fecha a luta diz o desfecho, e só então a luta se fecha.) */
  /* (A1 · as pontas) o retrato da vitória declarada passou de `combateAntes`
     a `retratoComOsFinais(combateAntes, finais)`: a tela do fim desenha esse
     retrato, e com o de antes o último lobo ficava de pé. A intenção da
     asserção (quem fecha e sabe como, diz) não muda. */
  /* (movido, T1-A 6.ª fatia: a vitória declarada que diz o fecho (`notarFechoDaLuta({ combate: retratoComOsFinais(...), desfecho: "vitoria" })`) saiu do App com o bloco do combate, para `aLutaDaResposta` (src/motor/luta-do-turno.js), que esta suíte não lê como texto — a catraca de teste-assercoes-de-texto. A intenção é a mesma, agora JOGADA pela luta de bolso de combate-bloco.mjs.) */
  && (await (async () => {
    const { lutaDeBolso } = await import("./combate-bloco.mjs");
    const b = lutaDeBolso({ pers: { nome: "Vera", nivel: 2, grupo: [] }, mudancas: { combate_inimigo_vida: [{ nome: "Lobo", vida: -99 }] }, combate: { inimigos: [{ nome: "Lobo", ameaca: "comum", vida: 5, vidaMax: 10 }], rodada: 2 } });
    const f = b.chamou("notarFechoDaLuta")[0];
    return !!f && f.args[0].desfecho === "vitoria" && f.args[0].combate.inimigos[0].derrotado === true && f.args[0].combate.inimigos[0].vida === 0 && f.args[0].caidos.includes("Lobo");
  })())
  && /notarFechoDaLuta,/.test(APP) && /aLutaDaResposta\(/.test(APP));
/* (A1 · as pontas) o import ganhou `reciboQueCabe`, `itensMostrados` e
   `horaNaCinta` depois de `reciboDoTurno` — a mesma origem; a âncora deixa
   de exigir que ele feche a lista. */
t("`reciboDoTurno` vem de glifos.js (a conta é uma, a da mesa)", /rascunhoDe, reciboDoTurno[^}]*\} from "\.\/glifos\.js";/.test(APP));

sec("6. B3 — o clique registra calado, e o aceite é uma porta");
t("o eco \"Pego o cartaz\" saiu da boca do jogador", !/autor: "jogador", texto: `Pego o cartaz/.test(APP));
t("o cartaz do mural e a missão cara a cara dão a MESMA porta",
  /\{ autor: "sistema", texto: portaDoAceite\(aceita\) \}/.test(APP) && /pushMsgs\(\[\{ autor: "sistema", texto: portaDoAceite\(m\) \}\]\);/.test(APP));
t("e as linhas de cinco números do aceite sumiram", !/Missão aceita: \$\{m\.titulo\}/.test(APP) && !/primeiro passo: \$\{textoDaEtapa\(e\)\}/.test(APP));

sec("7. B4 · B5 · B6 — o mural, o chão, as marcas");
/* 29/10 (Fase 4, trilha A), ASSERÇÃO MOVIDA E O MOTIVO: o pregarNoMural saiu
   do App para src/motor/depois-do-turno.js (a fábrica dos órgãos do depois),
   e o motor não se lê pelo texto (a catraca de teste-assercoes-de-texto): a
   mesma intenção — quem já tem trabalho ATIVO comigo não prega outro, por
   título que seja — prova-se jogando a peça (depois-bloco.mjs). */
const { jogarODepois } = await import("./depois-bloco.mjs");
const comigoB4 = (status) => jogarODepois("pregarNoMural", { estado: { dia: 4, mural: [], missoes: [{ id: "b4", titulo: "O que há no Oratório", tipo: "favor", status, dador: "Hilda", etapas: [] }] }, args: [{ titulo: "Encontrar a guarda do portão", dador: "hilda" }] }).ret;
t("B4: o mural não prega trabalho de quem já tem trabalho ATIVO comigo",
  comigoB4("ativa") === false && comigoB4("concluida") === true);
t("B5: a oferta do chão só existe na cena onde a coisa caiu",
  /if \(noChao && chao && chao\.cena && chao\.cena !== cenaDoChao\(\)\) noChao = 0;/.test(APP));
/* AAA · 4 (05/11): o trilho saiu — no lugar dele, os objetos da mesa (formas.md §AAA §13).
   As asserções de B6 passam a ler quem herdou a lei: a marca acende NA PORTA DA COISA. */
/* MOVIDA em 16/11 (V4, a mesa cheia, F1 §6): objetosDaMesa saiu; os objetos da mesa larga nascem em dadosDaMesaCheia */
const trilho = corpoDe("const dadosDaMesaCheia = (() => {", "\n  })();\n");
const MESA_A1 = readFileSync(new URL("../src/painel-mesa-do-mestre.jsx", import.meta.url), "utf8");
t("B6: o contador violeta de GESTÃO saiu do trilho e do alforje",
  !/nGrupo/.test(trilho) && !/contador: a\.id === "gestao"/.test(APP) && /contador: 0,/.test(APP));
t("B6: o trilho acende a marca na porta da coisa (a forma da fita do alforje)",
  /novo: marcasDaPorta\.includes\(a\.id\)/.test(trilho) /* MOVIDA em 16/11 (V4, a mesa cheia, F1 §6): a marca vai como dado ao ObjetoPousado */ && /novo && !ativo \? \([\s\S]{0,200}?<MarcaDaPorta estado="novo" \/>/.test(MESA_A1));
/* movida (AAA · 4): os objetos estão à vista nas duas larguras, logo o herói só acende pela Gestão, que não tem objeto */
t("B6: e o retrato só acende pelo que não tem porta própria (a Gestão)",
  /fichaNova=\{marcasDaPorta\.includes\("gestao"\) && !aba\}/.test(APP) && /\.filter\(\(a\) => a\.id !== "gestao"\)/.test(trilho));

sec("8. B7 — o espólio e o chão vão para a mesa de batalha no fim");
const tela = corpoDe("const telaDaBatalha = emBatalha ? (", ") : null;");
/* 05/12 (Pacote AE, AE4): o recolher da tela da vitória passou a dizer de onde vem (`{ daVitoria: true }`) — o que se
   recolhe ali é do turno da vitória (o-fato-no-seu-turno.js#oRecolhimentoDaVitoria). O contrato é o mesmo; a régua
   aceita o segundo argumento. */
t("a TelaDeBatalha recebe `espolio` e `aoRecolher` (o contrato)",
  /espolio=\{espolioDaLuta\}/.test(tela) && /aoRecolher=\{\(id\) => \{ try \{ recolherDoChao\(\[id\](?:, \{ daVitoria: true \})?\); \} catch \(e\) \{ calou\(/.test(tela));
const esp = corpoDe("const espolioDaLuta = (() => {", "})();");
t("o espólio só existe no fim (sem luta viva, com fecho conhecido) e em try/calou",
  /if \(!emBatalha \|\| combate \|\| !fimDaLuta \|\| !fechoNaTela \|\| !personagem\) return null;/.test(esp) && /calou\("o espólio do fim da luta", e\); return null;/.test(esp));
t("{ desfecho, recibo, noChao }: o recibo da ficha VIVA desde a abertura, e o recolhido marcado",
  /desfecho: desfechoDoFecho\(fechoNaTela, personagem, !!fugiuNoFim\)/.test(esp) && /recibo: reciboDoTurno\(fechoNaTela\.fichaNaAbertura, personagem\)/.test(esp) && /recolhido: !noChaoAgora\.has\(it\.id\)/.test(esp));

sec("9. B8 — o sistema não fala de si (as frases que moram no App)");
for (const [peca, rx] of [
  ["#11 os sistemas do mundo", /O mundo e os seus sistemas/],
  ["#28 o sistema pediu prova", /O sistema pediu prova/],
  ["#33 o sistema assume a viagem", /o sistema assume clima/],
  ["#33 a senha da viagem", /escreva que segue viagem para avançar/],
  ["#36 o caminho de menu do mercado", /Gestão › Mercado\./],
  ["#40 reconhecido pelo sistema", /\(reconhecido pelo sistema\)/],
  ["#40 veja o Diário", /veja o Diário\./],
  ["#43 o sistema de etapas", /anterior ao sistema de etapas/],
  ["#47 o sistema reconheceu", /O sistema reconheceu/],
  ["#57 o sistema lê a jornada", /o sistema lê sua jornada/],
  ["#66 equipe no Códex", /\(equipe no Códex\)/],
  ["#67 a mesa não anda", /a mesa não anda sem a palavra do Mestre/],
  ["#68 o sistema tropeçou", /O sistema tropeçou/],
  ["#68 não consegui dar voz", /Não consegui dar voz ao Mestre/],
  ["#69 o arquivista propôs", /O arquivista propôs/],
  ["#69 o caminho de menu da recalibração", /Confira Gestão:/],
  ["#109 tokens", /sem gastar tokens/],
  ["#110 o sistema rola a bancada", /O sistema rola a bancada/],
  ["#111 o sistema rola por trás", /quando o sistema rola por trás/],
  ["#112 o Cronista escreve", /o Cronista escreve a campanha/],
  ["#131 nenhuma voz inventa regra", /nenhuma voz inventa regra/],
  ["#131 o sistema está traduzindo", /o sistema está traduzindo/],
]) t(`saiu: ${peca}`, !rx.test(APP));
t("#36: o mercado é uma porta, nas duas falas que o ditavam",
  /"▸ Mercado — há mantimentos à venda aqui"/.test(APP) && /"▸ Mercado — veja o que ele traz"/.test(APP));
/* MOVIDA em 16/11 (V3, F2 §1.4): o Véu deixou de ser modal e virou o lance do
   dado (LanceDoDado). A intenção fica igual — a margem que a tela diz é a
   MESMA conta que concluirRolagem corre —: o fioDaMargem do App lê
   desfechoDaMargem e o lance escreve «POR UM FIO» com ela. */
t("#27 · #140: a margem mora no lance, pela MESMA conta do desfecho",
  APP.includes("const dm = desfechoDaMargem(r.desafio, { total, dc, critico, desastre, emCombate: !!emCombate });")
  && APP.includes("fio={fioDaMargem(") && APP.includes("aoConcluir={concluirRolagem} emCombate={!!combate}"));

sec("10. B9 — a linha do golpe deles diz o dano depois da reação");
t("a linha guarda o seu lugar e o dano que veio antes da reação",
  /const iDoGolpe = linhasSis\.length, danoQueVeio = a\.r\.dano;/.test(APP));
t("e é reescrita com as duas pontas e quem as separou, em try/calou",
  /danoQueVeio \+ " → " \+ rc\.danoFinal \+ " de dano" \+ \(nomeDaReacao \? " \(" \+ nomeDaReacao \+ "\)" : ""\)/.test(APP) && /calou\("a linha do golpe depois da reação", e\)/.test(APP));

sec("11. as pontas — o lugar, a marca que o recibo já mostrou, a hora falada e o lobo caído");
/* a cadeia pura que a fiação usa, provada em Node: o item que o recibo
   desenha não acende a BOLSA; sem `mostrado`, acende (a regra de antes) */
{
  const a = { moedas: 10, vida: 20, vidaMax: 20, xp: 0, nivel: 1, inventario: ["Corda"] };
  const d = { ...a, moedas: 17, inventario: ["Corda", "Poção de Cura"] };
  const vis = itensMostrados(reciboQueCabe(reciboDoTurno(a, d), 0, { telefone: false }).visiveis);
  const fa = fotoDoAcervo({ itens: a.inventario }), fd = fotoDoAcervo({ itens: d.inventario });
  t("o recibo mostra a poção, e ela não acende a Bolsa",
    vis.includes("Poção de Cura") && marcasQueAcendem(fa, fd, { origem: "turno" }).includes("inv")
    && !marcasQueAcendem(fa, fd, { origem: "turno", mostrado: { itens: vis } }).includes("inv"));
}
t("a marca da porta passa `mostrado` (o recibo fechado e o que corre), em try/calou",
  /const acesas = marcasQueAcendem\(antes, foto, \{ origem: aba && !houveTurno \? "alforje" : "turno", mostrado \}\)/.test(APP)
  && /try \{ mostrado = oQueATelaMostra\(\); \} catch \(e\) \{ calou\("o que a tela mostra", e\); \}/.test(APP));
t("o recibo do turno e o da luta anotam o que mostraram; o turno novo esquece",
  /mostrarNaTela\(\{ itens: \[\.\.\.itensQueOReciboMostra\(recibo\), \.\.\.\(fim \? itensQueOReciboMostra\(fim\.recibo\) : \[\]\)\] \}\);/.test(APP)
  && /if \(fim\) mostrarNaTela\(\{ itens: itensQueOReciboMostra\(fim\.recibo\) \}\);/.test(APP)
  && /mostradoRef\.current = \{ itens: \[\], missoes: \[\] \};\s*\n\s*turnoDoReciboRef\.current = \{/.test(APP));
t("a missão que a porta do aceite abriu não acende o Diário (os dois aceites)",
  (APP.match(/mostrarNaTela\(\{ missoes: /g) || []).length === 2);
/* MOVIDA no CB lote 2 (10/11): a mesa recebe `combateDaMesa` — o mesmo
   `combateNaTela`, salvo na espera antes do turno deles, em que os inimigos
   aparecem nas casas de onde partiram. A intenção (o lugar da cena chega ao
   cabeçalho, ao lado do combate) é a mesma. */
t("o cabeçalho da batalha recebe o lugar da cena",
  /combate=\{combateDaMesa\}\s*\n\s*lugar=\{lugarDaCena\(\)\}/.test(APP) && /const combateDaMesa = \(\(\) => \{[\s\S]{0,200}return combateNaTela;/.test(APP));
t("o botão d'O TEMPO diz a hora cheia por extenso",
  /* AAA · 4: o botão d'O TEMPO é o painel HORA do ecrã; a fala vem do App como vinha */
  /* MOVIDA em 08/11 (TL 9, o oficial): o ecrã passou a ser a Barra do Mestre e
     a fala ganhou a luz e o clima, que saíram do cabeçalho da página (no
     telefone moram só no nome acessível). A intenção fica: a hora cheia por
     extenso, depois de «O tempo». */
  /falaDaHora: \["O tempo", l, horaCheiaFalada\(horaTxt\(minuto\)\), clima && clima\.rotulo\]\.filter\(Boolean\)\.join\(", "\)/.test(APP)
  && /return h === 1 \? "1 hora" : h \+ " horas";/.test(APP));
/* (movido, T1-A 6.ª fatia: o `if (c) retratoDoFimRef.current = c;` de
   `notarFechoDaLuta` saiu do App para `notarOFecho`, no motor, que esta
   suíte não lê como texto. A intenção é a mesma, agora jogada: quem fecha a
   luta e diz o retrato de depois do golpe final é esse o retrato do fim; sem
   retrato, fica o que estava. No App, o invólucro devolve-o ao ref.) */
t("o fim da luta desenha o retrato de DEPOIS do golpe final",
  (() => {
    const depois = { inimigos: [{ nome: "Lobo", derrotado: true }], rodada: 3 };
    const com = notarOFecho({ lutaDoRecibo: { ultima: null, caidos: [] }, retratoDoFim: "o de antes" }, { combate: depois, desfecho: "vitoria" });
    const sem = notarOFecho({ lutaDoRecibo: { ultima: null, caidos: [] }, retratoDoFim: "o de antes" }, { desfecho: "vitoria" });
    return com.retratoDoFim === depois && sem.retratoDoFim === "o de antes";
  })()
  && /retratoDoFimRef\.current = r\.retratoDoFim;/.test(APP)
  && /setFimDaLuta\(retratoDoFimRef\.current \|\| ultimoCombateRef\.current\);/.test(APP)
  && /if \(!ultimoCombateRef\.current\) retratoDoFimRef\.current = null;/.test(APP));

console.log(`\n${bons} ok, ${maus} falhas`);
process.exit(maus ? 1 : 0);
