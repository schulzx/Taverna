/* A SALA DO MESTRE NA BANCADA (SM3 · 13/12/2026) — a prova «só lê», sem IA.

   A suíte do painel prova a peça; esta prova o jogo inteiro, no navegador, com
   o Narrador de mentira (nenhuma chamada sai de 127.0.0.1). Em dois mundos (uma
   cidade e a Torre), a mesma rodada:
     1. restaura o save, escreve uma jogada na linha da pena e NÃO a envia;
     2. abre a Sala pela porta, faz uma pergunta de cada família (a primeira
        linha da mão; «A cena» pela pergunta escrita), uma pergunta livre (vai
        à fila leve: o Narrador de mentira responde) e uma jogada;
     3. depois de cada pergunta confere que a ficha, o save (menos
        `salaDoMestre` e as marcas da gravação), o relógio, o histórico da cena
        e o número de turnos pedidos ao Narrador ficaram iguais;
     4. volta à cena (Esc) e confere a jogada guardada inteira na linha, com o
        foco nela; e a conversa gravada no campo novo;
     5. envia a jogada guardada, e compara o pedido que o Narrador recebeu com o
        da mesma jogada enviada numa página que nunca abriu a Sala.

   SM4 (13/12/2026) · a Sala sabe o que a tela mostra: em quatro estados que a
   31.ª jogou (a subida da Torre e a estrada em trânsito, o encontro aberto, o
   guardião com o frente a frente aberto pelo botão «Enfrentar …»), a pergunta
   escrita à mão vira o bilhete do tipo certo, com o fato que está na tela — e
   continua só lendo.

   Uso: node testes/bancada-da-troca/sala.mjs [--porta-base 5850]
   Sai com código 1 se alguma conferência falhar. */
import { subir } from "./infra.mjs";
import { abrirPagina } from "./cdp.mjs";
import * as M from "./motorista.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALAVRAS_DA_SALA, asSeisFamilias, A_SALA_DO_MESTRE } from "../../src/a-sala-do-mestre.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcao = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const base = Number(opcao("--porta-base")) || 5850;
const W = PALAVRAS_DA_SALA;
const MUNDOS = [
  { estado: "casa-clara", jogada: "Olho em volta do pátio com calma", livre: "Por que o pátio se chama do Cavalo?", dado: "Que dado eu rolaria para escalar o muro?" },
  { estado: "torre", jogada: "Escuto em silêncio o que vem do fundo", livre: "Quem construiu esta torre?", dado: "Que dado eu rolaria para forçar a grade?" },
];
const JOGADA_NA_SALA = "Eu ataco o primeiro que aparecer";
const CHAVE = "taverna_save_v1";

/* o que não pode mudar: o save sem a conversa e sem as marcas da gravação */
const LER_SAVE = `(()=>{const s=JSON.parse(localStorage.getItem(${JSON.stringify(CHAVE)})||"{}");const c={...s};delete c.salaDoMestre;delete c.salvoEm;delete c.backupEm;delete c.custo;return JSON.stringify({save:JSON.stringify(c),minuto:s.minuto,dia:s.dia,mensagens:(s.mensagens||[]).length,sala:s.salaDoMestre||null})})()`;
const ESCREVER = (sel, v) => `(()=>{const el=document.querySelector(${JSON.stringify(sel)});if(!el)return "sem";const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;set.call(el,${JSON.stringify(v)});el.dispatchEvent(new Event("input",{bubbles:true}));return "ok"})()`;
const CLICAR = (sel) => `(()=>{const el=document.querySelector(${JSON.stringify(sel)});if(!el)return "sem";el.click();return "ok"})()`;
const LINHA_DA_PENA = 'textarea.tv-pilula-do-campo, .tv-pilula-do-campo textarea';
const ESTADO_DA_SALA = `(()=>{const d=document.querySelector("[data-sala-do-mestre]");const bs=d?[...d.querySelectorAll("[data-bilhete]")].map(b=>b.getAttribute("data-bilhete")):[];const ta=document.querySelector(${JSON.stringify(LINHA_DA_PENA)});return JSON.stringify({aberta:!!d,bilhetes:bs,espera:!!document.querySelector("[data-cena-espera-linha]"),pena:ta?ta.value:null,foco:!!(ta&&document.activeElement===ta),cursor:ta?ta.selectionStart:null,ultimo:d?(([...d.querySelectorAll("[data-bilhete]")].pop()||{}).innerText||""):""})})()`;
const ler = async (pag, js) => JSON.parse(await pag.avaliar(js));

let falhas = 0;
const linhas = [];
const conf = (nome, ok, extra = "") => { if (!ok) falhas++; linhas.push(`${ok ? "  ok" : "  XX"}  ${nome}${extra ? " — " + extra : ""}`); console.error(linhas[linhas.length - 1]); };

/* o turno: o pedido que o Narrador de mentira guarda (o da leitora tem a mesma tarefa e não guarda pedido) */
const pedidosDoNarrador = (infra) => infra.narrador.chamadas.filter((c) => (!c.tarefa || c.tarefa === "narrador") && typeof c.pedido === "string");
const pedidosLeves = (infra) => infra.narrador.chamadas.filter((c) => c.tarefa === "leve");

async function esperarBilhetes(pag, n, ms = 8000) {
  const fim = Date.now() + ms;
  let e = null;
  while (Date.now() < fim) {
    e = await ler(pag, ESTADO_DA_SALA);
    if (e.bilhetes.length >= n && e.bilhetes[e.bilhetes.length - 1] !== "folheando") return e;
    await M.dorme(200);
  }
  return e;
}

/* o pedido do turno, sem o que muda de uma página para a outra por relógio de parede */
const limpo = (p) => String(p || "").replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "<data>");

async function enviarEPegarPedido(pag, infra, jogada) {
  const antes = pedidosDoNarrador(infra).length;
  const todas0 = infra.narrador.chamadas.length;
  const fim = Date.now() + 30000;
  let cliques = 0;
  while (Date.now() < fim && pedidosDoNarrador(infra).length === antes) {
    const parada = await pag.avaliar(`(()=>{const ta=document.querySelector(${JSON.stringify(LINHA_DA_PENA)});return !!(ta&&ta.value===${JSON.stringify(jogada)})})()`);
    if (parada && cliques < 4) { cliques++; await pag.avaliar(`(()=>{const b=document.querySelector('button[aria-label="Agir"]');if(b)b.click();return 1})()`); }
    await M.dorme(700);
  }
  await M.esperarFim(pag, { limite: 30000 });
  const novos = pedidosDoNarrador(infra).slice(antes);
  /* um turno pode mandar mais de um pedido com a tarefa do Narrador (o primeiro vem vazio): conta o que tem texto */
  const cheios = novos.map((c) => c.pedido).filter((p) => p && p.trim());
  console.error("   (turno: " + novos.length + " pedido(s) do Narrador, " + cheios.length + " com texto: " + cheios.map((p) => p.length).join(" + ") + " letras)");
  if (!cheios.length) console.error("   (sem pedido do Narrador; chegaram: " + JSON.stringify(infra.narrador.chamadas.slice(todas0).map((c) => c.tarefa + "/" + c.formato)) + ")");
  return cheios.length ? cheios.join("\n---\n") : null;
}

const infra = await subir({ portaVite: base, portaNarrador: base + 1, portaCdp: base + 4000, log: (m) => console.error("[infra] " + m) });
const resumo = [];
try {
  const pag = await abrirPagina(infra.portaCdp);
  await pag.scriptNoCarregar(M.FONTE_DA_SEMENTE);
  for (const mundo of MUNDOS) {
    console.error(`\n== ${mundo.estado}`);
    const estado = JSON.parse(fs.readFileSync(path.join(AQUI, "estados", mundo.estado + ".json"), "utf8"));

    /* A · a referência: a mesma jogada, numa página que nunca abriu a Sala */
    await M.restaurar(pag, infra.portaVite, estado);
    await pag.avaliar(ESCREVER(LINHA_DA_PENA, mundo.jogada));
    await M.dorme(300);
    const pedidoSemSala = await enviarEPegarPedido(pag, infra, mundo.jogada);

    /* B · a Sala */
    await M.restaurar(pag, infra.portaVite, estado);
    await pag.avaliar(ESCREVER(LINHA_DA_PENA, mundo.jogada));
    await M.dorme(300);
    const s0 = await ler(pag, LER_SAVE);
    const f0 = await M.ficha(pag);
    const turnos0 = pedidosDoNarrador(infra).length;
    const r = await pag.avaliar(CLICAR(`button[aria-label="${W.porta.nome}"]`));
    await M.dorme(500);
    let e = await ler(pag, ESTADO_DA_SALA);
    conf(`${mundo.estado}: a porta abre a Sala, e a linha da pena vira «A cena espera»`, r === "ok" && e.aberta && e.espera && e.bilhetes[0] === "fala");
    const porFamilia = {};
    let digitadas = 0;
    const igual = async (rotulo) => {
      await M.dorme(400);
      const s = await ler(pag, LER_SAVE);
      const f = await M.ficha(pag);
      const ok = s.save === s0.save && s.minuto === s0.minuto && s.dia === s0.dia && s.mensagens === s0.mensagens && JSON.stringify(f) === JSON.stringify(f0) && pedidosDoNarrador(infra).length === turnos0;
      conf(`${mundo.estado}: «${rotulo}» só lê (ficha, save, relógio, cena, turnos)`, ok, ok ? "" : JSON.stringify({ minuto: [s0.minuto, s.minuto], msgs: [s0.mensagens, s.mensagens], save: s.save === s0.save, ficha: JSON.stringify(f) === JSON.stringify(f0), turnos: pedidosDoNarrador(infra).length - turnos0 }));
      return ok;
    };
    for (const fam of asSeisFamilias()) {
      const n0 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
      await pag.avaliar(CLICAR(`[data-sala-do-mestre] [data-atalho="${fam.rotulo}"]`));
      await M.dorme(300);
      let pergunta = "";
      /* a mão com linhas prontas: a primeira; só com «Outra coisa…» (o dado sem proposta com dado na página),
         a pergunta escrita da família */
      /* SM4: a linha «Outra coisa…» é a entrada livre da família (A_SALA_DO_MESTRE.familias[].livre); as outras são
         prontas — a cena, desde o SM4, abre com uma pronta só */
      const textosDaMao = JSON.parse(await pag.avaliar(`(()=>JSON.stringify([...document.querySelectorAll("[data-sala-do-mestre] [data-linha-da-mao]")].map(b=>b.innerText.trim())))()`));
      const livres = A_SALA_DO_MESTRE.familias.map((f) => f.livre && f.livre.rotulo).filter(Boolean);
      const linhasDaMao = textosDaMao.length;
      const temMao = textosDaMao.some((x) => !livres.includes(x));
      if (!temMao && linhasDaMao === 1) {
        pergunta = mundo.dado;
        await pag.avaliar(CLICAR("[data-sala-do-mestre] [data-linha-da-mao]"));
        await M.dorme(150);
        await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", pergunta));
        await M.dorme(150);
        await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
      } else if (temMao) {
        pergunta = await pag.avaliar(`(()=>{const b=document.querySelector("[data-sala-do-mestre] [data-linha-da-mao]");const t=b.innerText;b.click();return t})()`);
      } else {
        pergunta = W.campo.conviteDaCena;
        await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", pergunta));
        await M.dorme(150);
        await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
      }
      e = await esperarBilhetes(pag, n0 + 2);
      porFamilia[fam.id] = { pergunta, tipo: e.bilhetes[e.bilhetes.length - 1], so: await igual(fam.rotulo + " · " + pergunta) };
      /* volta às seis, se a mão ficou aberta */
      await pag.avaliar(`(()=>{const b=[...document.querySelectorAll("[data-sala-do-mestre] [data-atalho]")].find(x=>x.getAttribute("data-atalho")===${JSON.stringify(W.atalhos.asSeis)});if(b)b.click();return 1})()`);
      await M.dorme(200);
      /* 14/12 (Pacote AP3, a 32.ª): a linha da mão, DIGITADA (em minúsculas, sem a pontuação), dá a mesma resposta que
         o clique — o mesmo bilhete, o mesmo texto, e nenhum pedido leve (a-sala-do-mestre.js#aLinhaDaMao). Na 32.ª «O que
         se vende aqui?» clicada dava o mercado e digitada ia à fila leve. A linha conferida é a ÚLTIMA pronta da mão: na
         de «O dado» é a regra fixa (as primeiras podem ser ações da página, que digitadas são jogada — de propósito), e
         a cortada em «…» não se escreve inteira; clica-se nela de novo e depois escreve-se, para comparar o mesmo par */
      if (temMao) {
        const abrir = async () => { await pag.avaliar(CLICAR(`[data-sala-do-mestre] [data-atalho="${fam.rotulo}"]`)); await M.dorme(300); };
        const asSeis = async () => { await pag.avaliar(`(()=>{const b=[...document.querySelectorAll("[data-sala-do-mestre] [data-atalho]")].find(x=>x.getAttribute("data-atalho")===${JSON.stringify(W.atalhos.asSeis)});if(b)b.click();return 1})()`); await M.dorme(200); };
        await abrir();
        const nC = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
        const alvo = await pag.avaliar(`(()=>{const ls=[...document.querySelectorAll("[data-sala-do-mestre] [data-linha-da-mao]")].filter(b=>!${JSON.stringify(livres)}.includes(b.innerText.trim())&&!/…$/.test(b.innerText.trim()));const b=ls[ls.length-1];if(!b)return "";const t=b.innerText.trim();b.click();return t})()`);
        if (alvo) {
          const eC = await esperarBilhetes(pag, nC + 2);
          const clicada = { tipo: eC.bilhetes[eC.bilhetes.length - 1], texto: String(eC.ultimo || "").replace(/\s+/g, " ").trim() };
          await asSeis();
          const n1 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
          const leves1 = pedidosLeves(infra).length;
          const escrita = String(alvo).toLowerCase().replace(/[?!.,;:]/g, "").trim();
          await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", escrita));
          await M.dorme(150);
          await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
          const e2 = await esperarBilhetes(pag, n1 + 2);
          digitadas++;
          const digitada = { tipo: e2.bilhetes[e2.bilhetes.length - 1], texto: String(e2.ultimo || "").replace(/\s+/g, " ").trim() };
          conf(`${mundo.estado}: «${fam.rotulo}» digitada = clicada («${escrita}»)`, digitada.tipo === clicada.tipo && digitada.texto === clicada.texto && digitada.tipo !== "folheando" && pedidosLeves(infra).length === leves1, JSON.stringify({ clicada, digitada, leves: pedidosLeves(infra).length - leves1 }).slice(0, 500));
          await igual(fam.rotulo + " · digitada · " + escrita);
        } else conf(`${mundo.estado}: «${fam.rotulo}» tem uma linha pronta inteira para digitar`, false);
        await asSeis();
      }
    }
    /* a pergunta livre: a fila leve, respondida pelo Narrador de mentira */
    {
      const n0 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
      const leves0 = pedidosLeves(infra).length;
      await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", mundo.livre));
      await M.dorme(150);
      await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
      e = await esperarBilhetes(pag, n0 + 2, 15000);
      const leve = pedidosLeves(infra).slice(leves0);
      porFamilia.livre = { pergunta: mundo.livre, tipo: e.bilhetes[e.bilhetes.length - 1], leves: leve.length, so: await igual("livre · " + mundo.livre) };
      conf(`${mundo.estado}: a pergunta livre foi um pedido leve só, e voltou como fala`, leve.length === 1 && porFamilia.livre.tipo === "fala", JSON.stringify({ leves: leve.length, tipo: porFamilia.livre.tipo }));
    }
    /* a jogada dita na Sala: o bilhete «Isso é jogada», e a guardada não muda */
    {
      const n0 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
      await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", JOGADA_NA_SALA));
      await M.dorme(150);
      await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
      e = await esperarBilhetes(pag, n0 + 2);
      porFamilia.jogada = { pergunta: JOGADA_NA_SALA, tipo: e.bilhetes[e.bilhetes.length - 1], so: await igual("jogada · " + JOGADA_NA_SALA) };
      conf(`${mundo.estado}: a jogada na Sala vira o bilhete «Isso é jogada»`, porFamilia.jogada.tipo === "jogada");
    }
    /* o «?» não abre outra, o Esc volta à cena */
    await pag.avaliar(`(()=>{window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));return 1})()`);
    await M.dorme(500);
    e = await ler(pag, ESTADO_DA_SALA);
    const escudo = await pag.avaliar(`(()=>!!document.querySelector("[data-escudo][role=dialog], [data-escudo] [role=dialog]"))()`);
    conf(`${mundo.estado}: o Esc volta à cena antes do escudo`, !e.aberta && !e.espera && !escudo);
    conf(`${mundo.estado}: a jogada guardada volta inteira, com o foco e o cursor no fim`, e.pena === mundo.jogada && e.foco && e.cursor === mundo.jogada.length, JSON.stringify({ pena: e.pena, foco: e.foco, cursor: e.cursor }));
    await M.dorme(300);
    await igual("depois de voltar à cena");
    /* a porta com «?» na linha cheia não abre (a linha tem texto) */
    await pag.avaliar(`(()=>{const ta=document.querySelector(${JSON.stringify(LINHA_DA_PENA)});ta.focus();ta.dispatchEvent(new KeyboardEvent("keydown",{key:"?",bubbles:true,cancelable:true}));return 1})()`);
    await M.dorme(300);
    conf(`${mundo.estado}: «?» com a linha escrita não abre a Sala`, !(await ler(pag, ESTADO_DA_SALA)).aberta);

    /* a conversa ficou no campo novo (gravada no autosave seguinte: força-se pelo turno) */
    const pedidoComSala = await enviarEPegarPedido(pag, infra, mundo.jogada);
    /* SALA_DESPEJO=<pasta>: os dois pedidos vão para lá, para se lerem lado a lado */
    if (process.env.SALA_DESPEJO) { try { fs.writeFileSync(path.join(process.env.SALA_DESPEJO, mundo.estado + "-sem.txt"), String(pedidoSemSala || "")); fs.writeFileSync(path.join(process.env.SALA_DESPEJO, mundo.estado + "-com.txt"), String(pedidoComSala || "")); } catch { /* sem pasta: segue */ } }
    if (pedidoSemSala && pedidoComSala && limpo(pedidoSemSala) !== limpo(pedidoComSala)) {
      const a = limpo(pedidoSemSala), b = limpo(pedidoComSala);
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      console.error("   (os pedidos divergem na letra " + i + ": sem a Sala «" + a.slice(Math.max(0, i - 80), i + 80) + "» · com a Sala «" + b.slice(Math.max(0, i - 80), i + 80) + "»)");
    }
    const s2 = await ler(pag, LER_SAVE);
    conf(`${mundo.estado}: o pedido do turno seguinte é o mesmo de quem nunca abriu a Sala`, !!pedidoSemSala && limpo(pedidoSemSala) === limpo(pedidoComSala), !pedidoSemSala ? "sem pedido de referência" : `${String(pedidoSemSala).length} × ${String(pedidoComSala || "").length} letras`);
    /* Pacote AP3: e cada linha da mão conferida (acima) são duas trocas a mais — clicada de novo e digitada */
    conf(`${mundo.estado}: a conversa foi gravada no campo salaDoMestre (${8 + 2 * digitadas} trocas)`, !!(s2.sala && Array.isArray(s2.sala.trocas) && s2.sala.trocas.length === 8 + 2 * digitadas), JSON.stringify(s2.sala && s2.sala.trocas && s2.sala.trocas.length));
    conf(`${mundo.estado}: o pedido do turno não leva a conversa`, !String(pedidoComSala || "").includes(mundo.livre) && !String(pedidoComSala || "").includes(JOGADA_NA_SALA));
    resumo.push({ mundo: mundo.estado, porFamilia });
  }
  /* ============ SM4 · o que a tela mostra ============ */
  const perguntar = async (texto) => {
    const n0 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
    await pag.avaliar(ESCREVER("[data-sala-do-mestre] textarea", texto));
    await M.dorme(150);
    await pag.avaliar(CLICAR(`[data-sala-do-mestre] button[aria-label="${W.campo.enviar}"]`));
    const e = await esperarBilhetes(pag, n0 + 2);
    return { tipo: e.bilhetes[e.bilhetes.length - 1], texto: String(e.ultimo || "").replace(/\s+/g, " ") };
  };
  const abrirSala = async () => { await pag.avaliar(CLICAR(`button[aria-label="${W.porta.nome}"]`)); await M.dorme(500); return (await ler(pag, ESTADO_DA_SALA)).aberta; };
  const fecharSala = async () => { await pag.avaliar(`(()=>{window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));return 1})()`); await M.dorme(400); };
  const soLe = async (rotulo, s0, f0) => {
    await M.dorme(300);
    const s1 = await ler(pag, LER_SAVE); const f1 = await M.ficha(pag);
    conf(`${rotulo}: só lê (save, relógio, ficha)`, s1.save === s0.save && s1.minuto === s0.minuto && JSON.stringify(f1) === JSON.stringify(f0));
  };
  const lerEstado = (n) => JSON.parse(fs.readFileSync(path.join(AQUI, "estados", n + ".json"), "utf8"));
  const saveDe = (est) => JSON.parse(est.ls[CHAVE]);
  const linhasDaMaoAgora = async () => JSON.parse(await pag.avaliar(`(()=>JSON.stringify([...document.querySelectorAll("[data-sala-do-mestre] [data-linha-da-mao]")].map(b=>b.innerText.trim())))()`));
  for (const n of ["torre-subida", "estrada"]) {
    console.error(`\n== SM4 · ${n} (em trânsito)`);
    const est = lerEstado(n);
    const sv = saveDe(est);
    await M.restaurar(pag, infra.portaVite, est);
    await M.dorme(400);
    const s0 = await ler(pag, LER_SAVE); const f0 = await M.ficha(pag);
    conf(`${n}: a porta abre a Sala na estrada`, await abrirSala());
    const falta = await perguntar("Quanto falta para chegar?");
    conf(`${n}: «Quanto falta para chegar?» → fato, com a contagem da estrada`, falta.tipo === "fato" && /avanço/.test(falta.texto) && falta.texto.includes(sv.jornada.para), JSON.stringify(falta));
    const saidas = await perguntar("Quais são as saídas?");
    conf(`${n}: «Quais são as saídas?» → as da estrada (seguir, voltar)`, saidas.tipo === "fato" && /seguir até/.test(saidas.texto) && /voltar para/.test(saidas.texto), JSON.stringify(saidas));
    const mana = await perguntar("Quanto de mana eu tenho?");
    conf(`${n}: «Quanto de mana eu tenho?» → o número da ficha`, mana.tipo === "fato" && mana.texto.includes(`${sv.personagem.mana} de ${sv.personagem.manaMax}`), JSON.stringify(mana));
    const regra = await perguntar("Este jogo tem regra de sanidade?");
    conf(`${n}: a regra que o jogo não tem é dita como tal`, regra.tipo === "fala" && /não tem essa regra/.test(regra.texto), JSON.stringify(regra));
    await soLe(n, s0, f0);
    await fecharSala();
  }
  {
    console.error("\n== SM4 · encontro (o cartão do encontro aberto)");
    const est = lerEstado("encontro");
    const sv = saveDe(est);
    await M.restaurar(pag, infra.portaVite, est);
    await M.dorme(600);
    const enc = await M.encontro(pag);
    conf("encontro: o cartão do encontro está aberto", !!enc, JSON.stringify(enc).slice(0, 200));
    const s0 = await ler(pag, LER_SAVE); const f0 = await M.ficha(pag);
    conf("encontro: a porta abre a Sala com o cartão aberto", await abrirSala());
    const frente = await perguntar("O que está à minha frente?");
    conf("encontro: «O que está à minha frente?» → a criatura do cartão", frente.tipo === "fato" && frente.texto.includes(sv.jornada.encontro.criatura), JSON.stringify(frente));
    await pag.avaliar(CLICAR(`[data-sala-do-mestre] [data-atalho="${W.atalhos.nomes[4]}"]`));
    await M.dorme(300);
    const linhaFalha = (await linhasDaMaoAgora()).find((x) => /^E se eu falhar/.test(x)) || "";
    conf("encontro: «A cena» traz o «E se eu falhar em…» do cartão", !!linhaFalha, linhaFalha);
    if (linhaFalha) {
      const n0 = (await ler(pag, ESTADO_DA_SALA)).bilhetes.length;
      await pag.avaliar(`(()=>{const b=[...document.querySelectorAll("[data-sala-do-mestre] [data-linha-da-mao]")].find(x=>/^E se eu falhar/.test(x.innerText.trim()));b.click();return 1})()`);
      const e = await esperarBilhetes(pag, n0 + 2);
      const ult = String(e.ultimo || "").replace(/\s+/g, " ");
      conf("encontro: o «se falhar» é o do cartão (a perícia e o número)", e.bilhetes[e.bilhetes.length - 1] === "fato" && /Se falhar/i.test(ult) && /precisa de \d+/.test(ult), ult.slice(0, 240));
      await pag.avaliar(`(()=>{const b=[...document.querySelectorAll("[data-sala-do-mestre] [data-atalho]")].find(x=>x.getAttribute("data-atalho")===${JSON.stringify(W.atalhos.asSeis)});if(b)b.click();return 1})()`);
      await M.dorme(200);
    }
    const pausa = await perguntar("Falta muito?");
    conf("encontro: «Falta muito?» → a estrada parada pelo encontro", pausa.tipo === "fato" && /parada/.test(pausa.texto), JSON.stringify(pausa));
    await soLe("encontro", s0, f0);
    await fecharSala();
  }
  {
    console.error("\n== SM4 · guardiao (a lei do andar, e o frente a frente pelo botão)");
    const est = lerEstado("guardiao");
    await M.restaurar(pag, infra.portaVite, est);
    await M.dorme(600);
    let s0 = await ler(pag, LER_SAVE); let f0 = await M.ficha(pag);
    conf("guardiao: a porta abre a Sala", await abrirSala());
    const lei = await perguntar("Por que não posso subir para o Andar 2?");
    conf("guardiao: «Por que não posso subir…» → a linha da trava, com o guardião", lei.tipo === "fato" && /guardião/.test(lei.texto) && /portal/.test(lei.texto), JSON.stringify(lei));
    await soLe("guardiao · a lei", s0, f0);
    await fecharSala();
    const clicou = await M.clicarBotao(pag, "Enfrentar");
    await M.dorme(1500);
    await M.esperarFim(pag, { limite: 15000 });
    const enc = await M.encontro(pag);
    conf("guardiao: «Enfrentar …» abre o frente a frente", clicou === "clicou" && !!enc, JSON.stringify({ clicou, enc: !!enc }));
    s0 = await ler(pag, LER_SAVE); f0 = await M.ficha(pag);
    conf("guardiao: a porta abre a Sala com o frente a frente aberto", await abrirSala());
    const frente = await perguntar("O que está à minha frente?");
    conf("guardiao: «O que está à minha frente?» → o cartão, com as escolhas", frente.tipo === "fato" && /Na mesa:/.test(frente.texto), JSON.stringify(frente));
    await pag.avaliar(CLICAR(`[data-sala-do-mestre] [data-atalho="${W.atalhos.nomes[0]}"]`));
    await M.dorme(300);
    const dadoMao = await linhasDaMaoAgora();
    conf("guardiao: «O dado» abre com o dado do cartão", dadoMao.length > 0 && /^Quanto preciso tirar para/.test(dadoMao[0]), JSON.stringify(dadoMao));
    await soLe("guardiao · o frente a frente", s0, f0);
    await fecharSala();
  }

  const externos = pag.rede.filter((x) => { try { return !/^(127\.0\.0\.1|localhost)(:|$)/.test(new URL(x.url).host); } catch { return false; } }).filter((x) => /\/api\//.test(x.url));
  conf("nenhum pedido /api saiu de 127.0.0.1", externos.length === 0);
} catch (e) {
  falhas++;
  console.error("ERRO", e && e.stack || e);
} finally {
  await infra.parar();
}
console.log("\nA SALA DO MESTRE · só lê, por família, nos dois mundos");
for (const r of resumo) {
  console.log(`\n${r.mundo}`);
  for (const [k, v] of Object.entries(r.porFamilia)) console.log(`  ${k.padEnd(7)} ${v.so ? "só lê" : "MEXEU"}  ${String(v.tipo).padEnd(9)} «${String(v.pergunta).slice(0, 60)}»`);
}
console.log("\n" + linhas.join("\n"));
console.log(`\n${falhas ? falhas + " falhas" : "tudo verde"}`);
process.exit(falhas ? 1 : 0);
