/* A BANCADA DA TROCA — a régua do meio.
   A suíte mede a peça; a sessão jogada mede o jogo inteiro e custa IA paga e
   duas horas. Esta mede o jogo inteiro, no navegador, SEM IA paga, em minutos:
   digita cada frase no jogo de verdade (com a chave do Mestre vivo) e confere o
   que o SISTEMA fez — as linhas de sistema, os cartões, a ficha, a linha
   «[o ouvido]» do console —, nunca a prosa (a narração é fixa e neutra).

   Uso:
     node testes/bancada-da-troca/bancada.mjs                  todas as frases
     node testes/bancada-da-troca/bancada.mjs --estado balanca  um grupo (estado de partida)
     node testes/bancada-da-troca/bancada.mjs --so B30          uma frase (ou várias: --so B30,B31)
     node testes/bancada-da-troca/bancada.mjs --lista           só lista as frases
     node testes/bancada-da-troca/bancada.mjs --frases arquivo.json  outro arquivo de frases (mesmo formato)
     opções: --json arquivo (grava o resultado frase a frase) · --quieto (sem a linha de progresso)
             --porta-base N (outras portas: Vite N, Narrador de mentira N+1, CDP N+4000)
             --leitora (a IA leitora responde com as respostas reais gravadas pela medida, sem custo;
                        sem a opção, todo pedido dela cai no recuo e a bancada mede como antes)

   É MEDIDA, não portão: sai sempre com código 0. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { subir } from "./infra.mjs";
import { abrirPagina } from "./cdp.mjs";
import * as M from "./motorista.mjs";
import { classificar, comparar } from "./julgar.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const tem = (n) => args.includes(n);

const { frases: TODAS } = JSON.parse(fs.readFileSync(opcao("--frases") ? path.resolve(opcao("--frases")) : path.join(AQUI, "frases.json"), "utf8"));
const estadoDe = (() => { const c = {}; return (n) => (c[n] = c[n] || JSON.parse(fs.readFileSync(path.join(AQUI, "estados", n + ".json"), "utf8"))); })();

let escolhidas = TODAS;
if (opcao("--so")) { const ids = opcao("--so").split(","); escolhidas = TODAS.filter((f) => ids.includes(f.id)); }
if (opcao("--estado")) escolhidas = escolhidas.filter((f) => f.estado === opcao("--estado"));
if (tem("--lista")) { for (const f of escolhidas) console.log(f.id.padEnd(5), f.estado.padEnd(14), JSON.stringify(f.tipo), "«" + f.frase + "»"); process.exit(0); }
if (!escolhidas.length) { console.log("nenhuma frase escolhida"); process.exit(0); }

const t0 = Date.now();
/* --porta-base N: o Vite em N, o Narrador de mentira em N+1, o CDP em N+4000 (duas bancadas ao mesmo tempo, em árvores diferentes) */
const portaBase = Number(opcao("--porta-base")) || 0;
const infra = await subir({ ...(portaBase ? { portaVite: portaBase, portaNarrador: portaBase + 1, portaCdp: portaBase + 4000 } : {}), leitora: tem("--leitora"), log: (m) => console.error("[infra] " + m) });
const resultados = [];
let provaDaIA = null;
try {
  /* PROVA 1: o /api do dev-server cai no Narrador de mentira, e não em Vercel nenhuma */
  const sonda = await fetch(`http://127.0.0.1:${infra.portaVite}/api/narrador`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ system: "sonda", messages: [], formato: "texto", tarefa: "sonda" }) });
  const sondaJson = await sonda.json().catch(() => ({}));
  const sondaNoMock = infra.narrador.chamadas.length === 1 && sondaJson.provedor === "bancada";
  infra.narrador.chamadas.length = 0;

  const pag = await abrirPagina(infra.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);

  for (const f of escolhidas) {
    let r = null;
    for (let tentativa = 1; tentativa <= 2 && !r; tentativa++) {
      try { r = await medir(pag, infra, f); } catch (e) { r = tentativa === 2 ? { id: f.id, erro: String(e.message || e) } : null; await M.dorme(1500); }
    }
    r.f = f;
    r.julgamento = r.erro ? { ok: false, erro: r.erro } : comparar(f, r);
    resultados.push(r);
    if (!tem("--quieto")) console.error(`${r.julgamento.ok ? "ok " : "XX "} ${f.id.padEnd(5)} ${((r.msRestaurar||0)/1000).toFixed(1)}+${((r.ms||0)/1000).toFixed(1)}s ${(r.tipo || "?").padEnd(8)} «${f.frase.slice(0, 60)}»`);
  }

  /* PROVA 2: tudo o que a página pediu a /api foi parar no Narrador de mentira */
  const apiDaPagina = pag.rede.filter((x) => /\/api\//.test(x.url));
  const hosts = {};
  for (const x of pag.rede) { try { const h = new URL(x.url).host; hosts[h] = (hosts[h] || 0) + 1; } catch { /* data: etc. */ } }
  const externos = Object.keys(hosts).filter((h) => h && !/^(127\.0\.0\.1|localhost)(:|$)/.test(h));
  const logVite = infra.logVite();
  provaDaIA = {
    destinoDoProxy: infra.alvoApi, sondaNoMock,
    apiPedidasPelaPagina: apiDaPagina.length, recebidasPeloMock: infra.narrador.chamadas.length,
    apiParaForaDeLocalhost: apiDaPagina.filter((x) => { try { return !/^(127\.0\.0\.1|localhost)(:|$)/.test(new URL(x.url).host); } catch { return true; } }).length,
    hostsContatadosPelaPagina: externos.map((h) => h + " ×" + hosts[h]),
    viteCitouVercel: /vercel\.app/i.test(logVite),
    leitora: { ligada: tem("--leitora"), ...infra.narrador.daLeitora },
  };
  pag.fechar();
} finally { await infra.parar(); }

relatorio(resultados, provaDaIA, Date.now() - t0);
if (opcao("--json")) fs.writeFileSync(opcao("--json"), JSON.stringify(resultados.map(({ f, ...r }) => ({ id: f.id, ...r })), null, 1));
process.exit(0);

/* ---------------------------------------------------------------- */
/* as linhas «[o ouvido] {…}» que o console do jogo escreveu desde o último zero */
function ouvidosDoConsole(pag) {
  return pag.consoleLog.filter((c) => /^\[o ouvido\]/.test(c.texto)).map((c) => { try { return JSON.parse(c.texto.replace(/^\[o ouvido\]\s*/, "")); } catch { return null; } }).filter(Boolean);
}

/* o bloco [PAUTA DO TURNO …] de um pedido do Narrador, até o bloco seguinte («\n[») */
function aPautaDoPedido(pedido) {
  const i = String(pedido).lastIndexOf("[PAUTA DO TURNO");
  if (i < 0) return "";
  const resto = String(pedido).slice(i);
  const j = resto.indexOf("\n[", 1);
  return j > 0 ? resto.slice(0, j) : resto;
}

/* uma frase: restaura, digita, colhe, (confirma o cartão), colhe de novo */
async function medir(pag, infra, f) {
  const tR = Date.now();
  await M.restaurar(pag, infra.portaVite, estadoDe(f.estado));
  const msRestaurar = Date.now() - tR;
  /* «[rolar]» no antes rola o dado que o cartão pede (24/11: o furto que prepara a medida) */
  /* 01/12 (Lote P da 19.ª): `narracaoAntes` — a prosa que o Narrador de mentira devolve às frases do «antes»
     (o figurante que o Narrador descreveu), pela ordem; o turno medido volta à narração fixa */
  infra.narrador.fila.length = 0;
  infra.narrador.fila.push(...(Array.isArray(f.narracaoAntes) ? f.narracaoAntes : []));
  /* 05/12 (Pacote AA do lote da 21.ª): «[confirmar]» no antes confirma o cartão aberto (ir até a pessoa do passo, e
     então falar com ela); «[botao:Texto]» toca o botão com esse texto (vencer, «Recolher tudo», «Respirar fundo») */
  /* 05/12 (Pacote AB do lote da 21.ª): O LIVRO DA FICHA — cada turno do caso (os do «antes», o medido e os do «depois»)
     com a ficha de antes, a de depois e as linhas do sistema que ele deu: a conta de cada turno (julgar.mjs#aContaDaBancada)
     confere em todos os casos que o que as linhas anunciam que entrou está na ficha, e continua lá no turno seguinte */
  const livro = [];
  /* 07/12 (Pacote AF do lote da 21.ª, a 28.ª AF2): O SAVE × A TELA, EM TODO TURNO DE TODO CASO. A 28.ª viu ◉ 127 na tela e
     ◉ 75 no save gravado depois de uma pergunta (o turno que saiu cedo depois de uma paga): recarregar ali perdia a paga.
     Depois que cada turno assenta (os do «antes», o medido, os do «depois» e a fila do fim), a ficha do save no
     localStorage tem de ser a ficha que a tela desenhou (julgar.mjs#oSaveContraATela) — inclusive quando o turno acaba
     em pergunta, recusa ou cartão. Universal: os casos antigos passam a provar isto também. */
  const telas = [];
  const conferirATela = async (rotulo, save) => { try { telas.push({ rotulo, save: save || (await M.ficha(pag)), tela: await M.aTela(pag) }); } catch (e) { telas.push({ rotulo, erro: String(e.message || e) }); } };
  /* 08/12 (Pacote AK do lote da 21.ª, a 30.ª): A PAUTA × A PAUTA, EM TODO TURNO DE TODO CASO. A 30.ª viu a pauta de um
     turno dizer duas coisas opostas (Kael presente e ausente na mesma linha; o preço do pão ao lado da recusa da
     venda), e a prosa seguir a metade errada. O jogo confere a pauta de cada pedido do Narrador
     (a-pauta-que-nao-se-contradiz.js) e escreve no console «[a pauta] {contradicoes}» quando acha; a bancada colhe
     essas linhas de todos os turnos do caso (os do «antes», o medido e os do «depois») e uma contradição derruba o
     caso (julgar.mjs#aPautaContraAPauta). Universal: os casos antigos passam a provar isto também. */
  const contradicoesDaPauta = [];
  /* 14/12 (etapa AT2, a vez do ator): as linhas «[a vez] {turno, quem, jogada, porque}» de todos os turnos do caso —
     quem agiu por conta própria e por que os outros calaram (a proporção de turnos com jogada à vista sai daqui) */
  const vezes = [];
  const vezesNaPauta = [];
  let cursorDaPauta = pag.consoleLog.length;
  const colherAPauta = (rotulo) => {
    const L = pag.consoleLog;
    if (cursorDaPauta > L.length) cursorDaPauta = 0;
    for (let i = cursorDaPauta; i < L.length; i++) {
      const t = String((L[i] && L[i].texto) || "");
      if (t.startsWith("[a vez]")) { try { vezes.push({ rotulo, ...JSON.parse(t.slice("[a vez]".length)) }); } catch { /* a linha ilegível não conta */ } continue; }
      /* AT2b (14/12): «[a vez na pauta] {turno, entrou, cedeu, segurou}» — o que saiu no lugar da jogada, ou o que a segurou */
      if (t.startsWith("[a vez na pauta]")) { try { vezesNaPauta.push({ rotulo, ...JSON.parse(t.slice("[a vez na pauta]".length)) }); } catch { /* a linha ilegível não conta */ } continue; }
      if (!t.startsWith("[a pauta]")) continue;
      try { for (const c of JSON.parse(t.slice("[a pauta]".length)).contradicoes || []) contradicoesDaPauta.push({ rotulo, ...c }); } catch { contradicoesDaPauta.push({ rotulo, tipo: "ilegivel" }); }
    }
    cursorDaPauta = L.length;
  };
  const fichaDoEstado = (() => { try { const p = (JSON.parse(estadoDe(f.estado).ls.taverna_save_v1 || "{}").personagem) || {}; return { moedas: p.moedas, xp: p.xp, nivel: p.nivel }; } catch { return null; } })();
  const umPasso = async (a) => {
    const fA = await M.ficha(pag), nA = (await M.mensagens(pag)).length;
    if (a === "[rolar]") { await M.rolar(pag); await M.esperarFim(pag); }
    else if (a === "[confirmar]") { const ab = await M.abrirProposta(pag); if (ab) await M.confirmarProposta(pag); await M.esperarFim(pag); }
    else if (/^\[botao:.+\]$/.test(a)) { await M.clicarBotao(pag, a.slice(7, -1)); await M.esperarFim(pag); }
    else if (a === "[tentar]") { await M.clicarBotao(pag, "Tentar de novo"); await M.esperarFim(pag); }
    else { await M.digitar(pag, a); await M.esperarFim(pag); }
    const ms = await M.mensagens(pag);
    const fD = await M.ficha(pag);
    livro.push({ rotulo: "«" + String(a).slice(0, 40) + "»", antes: fA, depois: fD, linhas: ms.slice(nA).filter((m) => m.autor === "sistema").map((m) => m.texto) });
    await conferirATela("«" + String(a).slice(0, 40) + "»", fD);
    colherAPauta("«" + String(a).slice(0, 40) + "»");
  };
  for (const a of f.antes || []) await umPasso(a);
  infra.narrador.fila.length = 0;
  /* 04/12 (Pacote T do lote da 21.ª, a 25.ª): `narracao` — a prosa que o Narrador de mentira devolve ao turno MEDIDO
     (o Narrador que desobedece o fato: narra a compra que o sistema recusou, diz outro preço). É ela que o conferente
     tem de corrigir antes da tela; `prosaDiz`/`prosaNaoDiz` (julgar.mjs) leem a prosa que ficou. Sem o campo, a
     narração fixa de sempre. */
  if (typeof f.narracao === "string" && f.narracao) infra.narrador.fila.push(f.narracao);
  const cartoesAntes = (await M.cartao(pag)) || [];
  const fichaAntes = await M.ficha(pag);
  /* 13/12 (Pacote AN do lote da 21.ª): o chip «Em cena» que a tela mostra quando a frase é digitada (julgar.mjs#oChipForaDaPauta) */
  let chipAntes = "";
  try { chipAntes = await M.emCena(pag); } catch { chipAntes = ""; }
  const n0 = (await M.mensagens(pag)).length;
  colherAPauta("antes");
  pag.consoleLog.length = 0;
  cursorDaPauta = 0;
  const nPedidos0 = infra.narrador.chamadas.length;
  const tIni = Date.now();
  /* 25/11 (a reação da vítima): «[rolar]» como frase medida mede o que o dado faz (o furto e a reação de quem viu) */
  /* 07/12 (Pacote AF): «[botao:Texto]» como frase medida toca o botão (a carta de escolha confirmada é o turno medido) */
  if (f.frase === "[rolar]") await M.rolar(pag); else if (/^\[botao:.+\]$/.test(f.frase)) await M.clicarBotao(pag, f.frase.slice(7, -1)); else await M.digitar(pag, f.frase);
  const saida = await M.esperarFim(pag);
  const msgs1 = (await M.mensagens(pag)).slice(n0);
  const cartoes = ((await M.cartao(pag)) || []).filter((c) => !cartoesAntes.some((a) => a.texto === c.texto));
  const perg = await M.pergunta(pag);
  const ouvidos = ouvidosDoConsole(pag);
  const fichaMeio = await M.ficha(pag);
  const r = { chipAntes, saida, ouvido:ouvidos.find((o) => o.frase === f.frase) || ouvidos[0] || null, ouvidosN: ouvidos.length, fichaAntes, cartoes, pergunta: perg, linhas1: msgs1.filter((m) => m.autor === "sistema").map((m) => m.texto), fichaMeio };
  const c1 = classificar({ linhas: r.linhas1, cartoes, pergunta: perg, ouvido: r.ouvido, fichaAntes, fichaDepois: fichaMeio });
  r.fase1 = c1;
  r.tipo = c1.tipo;
  /* o cartão da troca: abre (como o jogador), lê o veredito, e confirma se o esperado é confirmar */
  const doCartao = cartoes.find((c) => c.momento === "proposta" && c.cede);
  r.cartaoAberto = null; r.confirmou = null; r.linhas2 = [];
  /* 03/12 (Pacote H do lote da 21.ª): `confirmar: true` — a frase confirma o cartão da proposta qualquer que seja
     o tipo dele (o «Ir até… · 5 min» é «viagem» para o classificador, e sem isto nunca se confirmava) */
  if (doCartao && (c1.tipo === "cartao" || f.confirmar === true)) {
    /* 04/12 (Pacote V do lote da 21.ª): o cartão do passo a pé é um só — o toque já anda (a-proposta-da-frase.js#umCartaoSo).
       Sem cartão aberto depois do toque, o toque foi a confirmação: as linhas do turno contam desde antes dele */
    const nAntesDoToque = (await M.mensagens(pag)).length;
    const esperados = Array.isArray(f.tipo) ? f.tipo : [f.tipo];
    const deveConfirmar = f.confirmar === true || esperados[0] === "cartao" || !!(f.fichaPorTipo && f.fichaPorTipo.cartao);
    /* o cartão direto diz as linhas no lugar da frase («…», entre aspas, é o que abre) */
    const direto = !!doCartao.cede && !/^«/.test(doCartao.cede);
    r.cartaoAberto = direto && !deveConfirmar ? { texto: doCartao.texto, botoes: doCartao.botoes || [], direto: true } : await M.abrirProposta(pag);
    if (direto && !deveConfirmar) { /* só lido: o toque andaria */ }
    else if (!r.cartaoAberto) {
      r.confirmou = "direto";
      await M.esperarFim(pag);
      r.linhas2 = (await M.mensagens(pag)).slice(nAntesDoToque).filter((m) => m.autor === "sistema").map((m) => m.texto);
    } else if (deveConfirmar) {
      const n1 = (await M.mensagens(pag)).length;
      r.confirmou = await M.confirmarProposta(pag);
      await M.esperarFim(pag);
      r.linhas2 = (await M.mensagens(pag)).slice(n1).filter((m) => m.autor === "sistema").map((m) => m.texto);
    }
  }
  /* com cartão, o turno só corre ao confirmar: a linha do ouvido nasce depois do clique */
  if (!r.ouvido) { const oo = ouvidosDoConsole(pag); r.ouvido = oo.find((o) => o.frase === f.frase) || oo[0] || null; r.ouvidoDepoisDoCartao = !!r.ouvido; }
  r.fichaDepois = await M.ficha(pag);
  /* 03/12 (Pacote H): a tela inteira do turno medido, na ordem (a fala do jogador e as linhas da mesa): é por ela
     que `depoisDaFala` e `umaVez` (julgar.mjs) leem a ordem e a repetição */
  try { r.todas = (await M.mensagens(pag)).slice(n0).map((m) => ({ autor: m.autor, texto: String(m.texto || "") })); } catch { r.todas = []; }
  /* 01/12 (Lote P da 19.ª): o cartão do encontro (um diálogo, sem data-momento) — a escolha marcada e se ele segue aberto */
  r.encontro = await M.encontro(pag);
  /* 03/12 (Pacote K do lote da 21.ª): a encruzilhada da quest — aberta, e a carta que a frase marcou */
  try { r.escolha = await M.escolha(pag); } catch { r.escolha = null; }
  /* `confirmarEncontro: true` — confirma a escolha que a frase marcou no cartão do encontro (como o jogador): o
     confronto resolve-se e a narração dele leva o fato (é a pauta desse pedido que a frase declara) */
  r.confirmouEncontro = null;
  if (f.confirmarEncontro === true && r.encontro && r.encontro.marcada) {
    try { r.confirmouEncontro = await M.confirmarEncontro(pag); await M.esperarFim(pag); r.linhas2 = [...r.linhas2, ...(await M.mensagens(pag)).slice(n0).filter((m) => m.autor === "sistema").map((m) => m.texto).filter((x) => !r.linhas1.includes(x))]; } catch (e) { r.confirmouEncontro = "erro: " + String(e.message || e); }
  }
  /* 03/12 (Pacote G do lote da 21.ª): O TURNO DO DADO CHAMADO. Quando o Mestre chama o dado pela frase (o
     cartão «chamado»), o turno espera o toque e o Narrador só fala depois da rolagem — o pedido e o resultado
     são um turno só, e a pauta que ele lê é a desse momento. Para a frase que declara `pauta`/`semPauta`, a
     bancada rola (como o jogador) e lê a pauta do resultado; sem a declaração, nada muda na medida. */
  r.rolouOChamado = false;
  if ((Array.isArray(f.pauta) || Array.isArray(f.semPauta)) && c1.tipo === "dado" && cartoes.some((c) => c.momento === "chamado")
      && !infra.narrador.chamadas.slice(nPedidos0).some((x) => x.pedido && String(x.pedido).includes("[PAUTA DO TURNO"))) {
    try { await M.rolar(pag); await M.esperarFim(pag); r.rolouOChamado = true; } catch { r.rolouOChamado = false; }
  }
  /* 27/11 (Lote A da 18.ª): a PAUTA que o Narrador de mentira recebeu no turno medido (o último pedido dele) */
  r.pauta =aPautaDoPedido(infra.narrador.chamadas.slice(nPedidos0).filter((x) => x.pedido).map((x) => x.pedido).pop() || "");
  /* 05/12 (Pacote AA): o bloco «QUEM ESTÁ EM CENA» do mesmo pedido (as duas listas de presentes têm de dizer o mesmo)
     e o tamanho do pedido inteiro (o teto de ~82 mil) */
  { const ped = String(infra.narrador.chamadas.slice(nPedidos0).filter((x) => x.pedido).map((x) => x.pedido).pop() || ""); const i = ped.indexOf("QUEM ESTÁ EM CENA"); r.cena = i < 0 ? "" : ped.slice(i, (ped.indexOf("\n\n", i) > 0 ? ped.indexOf("\n\n", i) : i + 1500)); r.tamPedido = ped.length; r.tamPauta = r.pauta.length; }
  /* 01/12 (a 20.ª sessão): quantas chamadas de IA o turno medido fez (o Narrador e a leitora) — o cartão que espera não chama nenhuma */
  r.chamadasIA = infra.narrador.chamadas.length - nPedidos0;
  r.chamadasIAQuais = infra.narrador.chamadas.slice(nPedidos0).map((x) => (x.url || "") + (x.tarefa ? " · " + x.tarefa : ""));
  r.ms = Date.now() - tIni; r.msRestaurar = msRestaurar;
  r.fase2 = classificar({ linhas: r.linhas2, cartoes: [], pergunta: null, ouvido: r.ouvido, fichaAntes: fichaMeio, fichaDepois: r.fichaDepois });
  /* 05/12 (Pacote AB): o turno medido entra no livro; os passos do «depois» (o turno seguinte, o descanso) também;
     e a ficha é lida de novo depois da fila do fim do turno (o Cronista e as quests da fila correm depois da tela) */
  livro.push({ rotulo: "o turno medido", antes: fichaAntes, depois: await M.ficha(pag), linhas: (await M.mensagens(pag)).slice(n0).filter((m) => m.autor === "sistema").map((m) => m.texto) });
  await conferirATela("o turno medido");
  colherAPauta("o turno medido");
  infra.narrador.fila.length = 0;
  for (const a of f.depois || []) await umPasso(a);
  await M.dorme(1200);
  r.fichaFila = await M.ficha(pag);
  await conferirATela("depois da fila do fim do turno", r.fichaFila);
  colherAPauta("depois");
  r.contradicoesDaPauta = contradicoesDaPauta;
  r.vezes = vezes;
  r.vezesNaPauta = vezesNaPauta;
  r.telas = telas;
  r.fichaFinal = r.fichaFila;
  r.fichaDoEstado = fichaDoEstado;
  r.livro = livro;
  return r;
}

/* ---------------------------------------------------------------- */
function relatorio(rs, prova, ms) {
  const n = rs.length;
  const ok = rs.filter((r) => r.julgamento.ok);
  const tipoOk = rs.filter((r) => r.julgamento.tipoOk).length;
  const fichaOk = rs.filter((r) => r.julgamento.fichaOk).length;
  const multi = rs.filter((r) => r.julgamento.multiplas);
  const linhaFicha = rs.filter((r) => r.julgamento.linhaVsFicha);
  const semResp = rs.filter((r) => r.julgamento.semResposta);
  const ouvidoErr = rs.filter((r) => r.julgamento.ouvido && r.julgamento.ouvido.length);
  const semOuvido = rs.filter((r) => !r.erro && !r.ouvido);
  const motivo = rs.filter((r) => r.julgamento.motivoErrado);
  const peloOraculo = rs.filter((r) => r.julgamento.peloOraculo);
  console.log("\n==================== A BANCADA DA TROCA ====================");
  console.log(`NOTA: ${ok.length} de ${n} frases com o tipo da resposta E a ficha batendo com o esperado (${Math.round((100 * ok.length) / n)}%).`);
  console.log(`  só o tipo: ${tipoOk} de ${n}  ·  só a ficha: ${fichaOk} de ${n}`);
  console.log("Contadas à parte (uma frase pode estar em várias):");
  console.log(`  mais de uma resposta do sistema ....... ${multi.length}  ${lista(multi)}`);
  console.log(`  a linha diz uma coisa e a ficha outra .. ${linhaFicha.length}  ${lista(linhaFicha)}`);
  console.log(`  sem resposta nenhuma onde se esperava .. ${semResp.length}  ${lista(semResp)}`);
  console.log(`  leitura errada do ouvido ............... ${ouvidoErr.length}  ${lista(ouvidoErr)}` + (semOuvido.length ? `  (+ ${semOuvido.length} sem linha do ouvido: ${lista(semOuvido)})` : ""));
  console.log(`  motivo diferente do esperado (não derruba a nota) ${motivo.length}  ${lista(motivo)}`);
  console.log(`  quem respondeu foi o dado do oráculo (não derruba a nota) ${peloOraculo.length}  ${lista(peloOraculo)}`);
  /* 07/12 (Pacote AF): os casos em que, em algum turno, o save ficou atrás (ou à frente) da tela */
  const saveTela = rs.filter((r) => (r.julgamento.motivos || []).some((m) => /^save×tela/.test(m)));
  console.log(`  o save não bate com a tela em algum turno ${saveTela.length}  ${lista(saveTela)}`);
  /* 08/12 (Pacote AK): os casos em que a pauta de algum turno se contradisse, e quantas contradições ao todo */
  const pautaPauta = rs.filter((r) => (r.julgamento.motivos || []).some((m) => /^pauta×pauta/.test(m)));
  const nContradicoes = rs.reduce((a, r) => a + (Array.isArray(r.contradicoesDaPauta) ? r.contradicoesDaPauta.length : 0), 0);
  console.log(`  a pauta se contradiz em algum turno ..... ${pautaPauta.length}  ${lista(pautaPauta)}  (contradições achadas: ${nContradicoes})`);
  const porEstado = {};
  for (const r of rs) { const e = (porEstado[r.f.estado] = porEstado[r.f.estado] || { ok: 0, n: 0 }); e.n++; if (r.julgamento.ok) e.ok++; }
  console.log("Por estado de partida: " + Object.entries(porEstado).map(([e, v]) => `${e} ${v.ok}/${v.n}`).join(" · "));
  const porTipo = {};
  for (const r of rs) { const sub = (r.f.ouvido && r.f.ouvido.subtipo) || "(sem troca)"; const e = (porTipo[sub] = porTipo[sub] || { ok: 0, n: 0 }); e.n++; if (r.julgamento.ok) e.ok++; }
  console.log("Por tipo de troca: " + Object.entries(porTipo).map(([e, v]) => `${e} ${v.ok}/${v.n}`).join(" · "));

  console.log("\nDEFEITOS CONHECIDOS (sessões 16 e 17), reproduzidos na versão de hoje?");
  for (const [tag, nome, regra] of [
    ["debito-duplo", "pagamento com quantia dita debita o dobro e mostra duas linhas", (r) => r.julgamento.duploDebito],
    ["ofensa", "ofensa, desculpa e «deixa pra lá» lidos como troca", (r) => r.ouvido && r.ouvido.familia === "trocar" || (r.tipo !== "nada" && r.tipo !== "oraculo")],
    ["coisa-pronome", "«dessa»/«desse»/«pedaço» tomados por coisa", (r) => r.ouvido && /\b(dess[ao]s?|dest[ae]s?|pedaco|pedaço)\b/i.test(String(r.ouvido.coisa || ""))],
    ["suborno-mudo", "suborno com quantia sem resposta nenhuma", (r) => r.tipo === "nada"],
  ]) {
    const deste = rs.filter((r) => r.f.defeito === tag && !r.erro);
    const pegou = deste.filter(regra);
    console.log(`  ${pegou.length ? "REPRODUZIU" : "não reproduziu"}  ${nome}: ${pegou.length} de ${deste.length} frases marcadas  ${pegou.map((r) => r.f.id).join(" ")}`);
  }

  const falhas = rs.filter((r) => !r.julgamento.ok);
  console.log(`\nAS ${falhas.length} FRASES QUE FALHARAM (esperado → veio):`);
  for (const r of falhas) {
    const f = r.f;
    console.log(`\n[${f.id}] (${f.estado}) «${f.frase}»${f.antes ? "  [depois de: «" + f.antes.join("», «") + "»]" : ""}`);
    if (r.erro) { console.log("  ERRO da bancada: " + r.erro); continue; }
    console.log(`  esperava: ${JSON.stringify(f.tipo)} ${resumoEsperado(f)}`);
    console.log(`  veio:     ${r.tipo}${r.julgamento.multiplas ? " (MAIS DE UMA resposta)" : ""} · ficha ${r.julgamento.deltaTexto}`);
    for (const l of [...r.linhas1, ...(r.linhas2 || []).map((x) => "(depois de confirmar) " + x)].filter((l) => !/^(📖|📍)/.test(l))) console.log("    linha: " + l.replace(/\s+/g, " ").slice(0, 200));
    for (const c of r.cartoes.filter((c) => c.momento !== "outras-ofertas")) console.log("    cartão: [" + c.momento + "] " + (c.verbo || c.texto).slice(0, 80) + (c.preco ? " · " + c.preco : ""));
    if (r.cartaoAberto) console.log("    veredito do cartão: " + r.cartaoAberto.texto.slice(0, 200));
    if (r.pergunta) console.log("    pergunta: " + r.pergunta.slice(0, 200));
    if (r.ouvido) console.log(`    ouvido: ${r.ouvido.familia}/${r.ouvido.subtipo || "-"} quem=${r.ouvido.quem || "-"} coisa=${r.ouvido.coisa || "-"} quantia=${r.ouvido.quantia == null ? "-" : r.ouvido.quantia} veredito=${r.ouvido.veredito || "-"}/${r.ouvido.motivo || "-"}`);
    else console.log("    ouvido: (sem linha)");
    for (const m of r.julgamento.motivos) console.log("    ✗ " + m);
  }

  console.log("\n--- PROVA DE QUE NENHUMA CHAMADA DE IA SAIU ---");
  if (prova) {
    console.log(`  destino do /api no Vite (TAVERNA_API): ${prova.destinoDoProxy}  (Narrador de mentira, local)`);
    console.log(`  sonda no /api do dev-server caiu no Narrador de mentira: ${prova.sondaNoMock ? "sim" : "NÃO"}`);
    console.log(`  /api pedidas pela página: ${prova.apiPedidasPelaPagina}  ·  recebidas pelo Narrador de mentira: ${prova.recebidasPeloMock}  ·  /api para fora de localhost: ${prova.apiParaForaDeLocalhost}`);
    console.log(`  a IA leitora: ${prova.leitora.ligada ? "as respostas gravadas pela medida" : "desligada (todo pedido cai no recuo)"} · pedidos dela ${prova.leitora.pedidos} · com gravação ${prova.leitora.gravadas}`);
    console.log(`  o log do Vite cita vercel.app: ${prova.viteCitouVercel ? "SIM" : "não"}  ·  outros hosts que a página contatou (só ativos estáticos): ${prova.hostsContatadosPelaPagina.join(", ") || "nenhum"}`);
  }
  console.log(`\nTempo: ${(ms / 1000).toFixed(0)} s para ${n} frases (${(ms / 1000 / n).toFixed(1)} s por frase).`);
}
function lista(rs) { return rs.length ? "[" + rs.map((r) => r.f.id).join(" ") + "]" : ""; }
function resumoEsperado(f) {
  if (f.ficha === null) return "· ficha: não confere";
  const p = f.ficha || {}; const t = [];
  if (p.moedas !== undefined) t.push("◉ " + p.moedas);
  if (p.inv) t.push("bolsa " + JSON.stringify(p.inv));
  if (p.sup) t.push("suprimentos " + JSON.stringify(p.sup));
  if (p.grupo) t.push("companheiro " + JSON.stringify(p.grupo));
  return "· ficha: " + (t.join("; ") || "igual") + (f.fichaPorTipo ? " (por tipo: " + JSON.stringify(f.fichaPorTipo) + ")" : "");
}
