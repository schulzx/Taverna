/* ============================================================
   O QUE SAI DA MÃO SE CONFIRMA (13/12/2026) — src/motor/o-que-sai-da-mao.js
   Pacote AM do lote da 21.ª (o pedido da pessoa, 12/12).

   A ordem: «podemos estender para toda ação importante que vai ter alguma
   consequência, até pra não ter erro de interpretação do sistema… essas
   confirmações sempre apenas para ações que vão ter consequências e no
   roleplay da história, nunca dentro de uma batalha por exemplo, ou algo que
   é óbvio demais.»

   O cartão de proposta já confirmava a viagem, o passo, o sono, a compra, a
   venda, o escambo, levar alguém e a agressão. A entrega por frase (dar,
   emprestar, devolver, pagar dizendo quanto) era aplicada direto: na 30.ª,
   «dou duas moedas a Freya» tirou as moedas na hora. O erro de leitura que
   sobra não é o da quantia, é o de QUEM recebe e de O QUÊ sai: a pessoa
   errada entre duas parecidas, o item errado entre dois de nome próximo — e
   ele mexe na ficha sem volta.

   A REGRA É DA ESTRUTURA, NUNCA DA PALAVRA. Nada aqui olha verbo nem frase:
   olha o que a leitura do ouvido devolveu e COMO ela achou cada termo, lido
   nas marcas que o próprio ouvido pôs na frase (ligarACena):
     · quem recebe — «inteiro» (o nome dito todo), «nome» (o primeiro nome, e
       só uma pessoa conhecida o tem), «homonimo» (o primeiro nome, e mais de
       uma pessoa conhecida o tem: o sistema escolheu quem está aqui),
       «papel» (a frase disse o ofício ou o aposto, e não o nome), «sistema»
       (a frase não marca ninguém: pronome, foco da conversa, o único
       candidato que a porta completou);
     · o que sai — «inteira» (o nome do item dito todo), «cabeca» (a palavra
       principal, e só um item da mochila a tem), «ambigua» (a palavra
       principal, e mais de um item da mochila a tem), «aproximada» (a
       palavra casou com tolerância, não igual);
     · quanto — dito, ou posto pelo sistema (a bolsa inteira, a metade).
   Vira cartão quando algum termo foi resolvido pelo sistema
   (O_QUE_SAI_DA_MAO.doSistema), ou quando o valor passa do limite; segue
   direta só quando quem, o quê e quanto vieram ditos sem margem, e é pouco.
   Nunca na luta (a cena com adversário, ou o combate que o App diz), nunca
   no dado (o caminho do dado nem chega aqui), nunca no que não é troca
   (falar, olhar, perguntar não têm o que sair da mão), nunca no botão (a
   frase entre colchetes não passa pela porta), e nunca duas vezes: o clique
   relê a frase com a chave do cartão (ctx.confirmado), e a mesma chave
   aplica.

   O CARTÃO É O DE SEMPRE (a-proposta-da-frase.js, o efeito `entrega`): o
   verbo de mesa, quem recebe pelo nome inteiro (com o ofício quando o
   primeiro nome se repete, a régua de quem-e-quem.js#nomesSemRepetir), o que
   sai e quanto, e como fica a bolsa ou a mochila. «Reescrever» é o não: a
   frase volta ao campo, e o turno não andou.

   Puro, determinístico, sem React. Provado em
   testes/teste-o-que-sai-da-mao-se-confirma.mjs.
   ============================================================ */
import { ligarACena } from "../o-ouvido.js";
import { palavrasDoNome, nomesSemRepetir } from "../quem-e-quem.js";
import { valorDeItem } from "../economia.js";

export const O_QUE_SAI_DA_MAO = Object.freeze({
  /* os gestos em que algo sai da posse do herói e que o veredito antes do clique de oCartao (uma-porta-so.js)
     não propõe hoje: a compra, a venda, o escambo e o pagar sem quantia já têm o cartão deles */
  subtipos: Object.freeze(["dar", "emprestar", "devolver", "pagar"]),
  /* O LIMITE — o que passa disto confirma mesmo dito sem margem. Sai das faixas que o jogo já tem
     (cenario-padrao.js, precos): «◉ 10 sustenta um pobre por uma semana», o mensageiro e o pedágio da escala
     comum cabem nele, e o equipamento sem raridade nomeada vale ◉ 10 (`semRaridade`); a raridade comum já
     vale ◉ 15. Até aqui é a gorjeta, a paga da caneca, o favor miúdo — o «óbvio demais» da pessoa; acima, uma
     semana de vida ou um item que se compra numa loja, e isso se confirma. */
  limite: Object.freeze({ moedas: 10, valorDoItem: 10 }),
  /* o que a leitura achou sem que a frase o dissesse sem margem: qualquer um destes leva ao cartão */
  doSistema: Object.freeze({
    quem: Object.freeze(["homonimo", "papel", "sistema"]),
    coisa: Object.freeze(["ambigua", "aproximada"]),
    quanto: Object.freeze(["bolsa"]),
  }),
  /* a palavra do nome que conta como nome próprio dito (as partículas não contam) */
  minimoDaPalavra: 3,
  /* o tipo do cartão (o efeito de a-proposta-da-frase.js) */
  tipo: "entrega",
});

const str = (x) => (x == null ? "" : String(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const sem = (s) => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const nomeDe = (x) => (typeof x === "string" ? x : (obj(x) && x.nome) || "");
const semAposto = (n) => str(n).split(",")[0].trim();
const proprias = (nome) => palavrasDoNome(nome).filter((w) => w.length >= O_QUE_SAI_DA_MAO.minimoDaPalavra);

/* ============================================================
   comoOQuemFoiAchado(frase, cena, l) → "inteiro" | "nome" | "homonimo" | "papel" | "sistema" | ""
   Quem recebe (l.quem, ou l.companheiro) e a marca de pessoa que a frase tem para ele.
   ============================================================ */
export function comoOQuemFoiAchado(frase, cena, l) {
  try {
    const le = obj(l) || {};
    const quem = str(le.quem || le.companheiro);
    if (!quem) return "";
    const L = ligarACena(str(frase), cena);
    const id = str(le.quemId);
    const marca = arr(L.marcas).find((m) => m.tipo === "PESSOA" && m.estado === "aqui" && !m.adversario && (id && m.id ? m.id === id : sem(m.nome) === sem(quem)));
    if (!marca) return "sistema";
    const ditas = L.toks.slice(marca.i, marca.j).map((x) => x.s);
    const W = proprias(quem);
    if (!W.length) return "inteiro";
    const ditasDoNome = W.filter((w) => ditas.includes(w));
    if (!ditasDoNome.length) return "papel";
    if (ditasDoNome.length === W.length) return "inteiro";
    /* o primeiro nome: quantas pessoas que o herói conhece (aqui, longe, mortas, o companheiro) o têm */
    const c = obj(cena) || {};
    const conhecidas = [...arr(c.pessoas).map(nomeDe), str(obj(c.heroi) && c.heroi.companheiro), ...arr(c.ausentes).map(nomeDe), ...arr(c.mortos).map(nomeDe)].filter(Boolean);
    const unicas = [...new Set(conhecidas.map((n) => palavrasDoNome(n).join(" ")))].map((k) => k.split(" "));
    const com = unicas.filter((ws) => ditasDoNome.some((w) => ws.includes(w)));
    return com.length > 1 ? "homonimo" : "nome";
  } catch { return ""; }
}

/* ============================================================
   comoACoisaFoiAchada(frase, cena, nome) → "inteira" | "cabeca" | "ambigua" | "aproximada" | ""
   O item que sai (o nome da mochila) e a marca de coisa que a frase tem para ele.
   ============================================================ */
export function comoACoisaFoiAchada(frase, cena, nome) {
  try {
    const n = str(nome);
    if (!n) return "";
    const L = ligarACena(str(frase), cena);
    const marca = arr(L.marcas).find((m) => m.tipo === "COISA" && arr(m.leituras).some((x) => x.tipo === "minha" && sem(x.nome) === sem(n)));
    if (!marca) return "aproximada";
    const minhas = arr(marca.leituras).filter((x) => x.tipo === "minha");
    const esta = minhas.find((x) => sem(x.nome) === sem(n));
    if (esta && esta.inteira) return "inteira";
    if (new Set(minhas.map((x) => sem(x.nome))).size > 1) return "ambigua";
    const cabeca = palavrasDoNome(n)[0] || "";
    return L.toks[marca.i] && L.toks[marca.i].s === cabeca ? "cabeca" : "aproximada";
  } catch { return ""; }
}

/* o item da ficha pelo nome (o objeto, para o valor; a contagem, para o que fica) */
const doInventario = (ficha, nome) => arr(obj(ficha) && ficha.inventario).filter((x) => sem(nomeDe(x) || x) === sem(nome));
const quantosTem = (ficha, nome) => doInventario(ficha, nome).reduce((s, x) => s + (obj(x) && Number(x.qtd) > 1 ? Number(x.qtd) : 1), 0);

/* quem recebe como a tela o diz: o nome inteiro da cena (com o ofício quando o nome se repete entre quem está, a
   régua de nomesSemRepetir) e, à parte, o ofício que a cena conhece — é por ele que quem disse «ao catador» confere
   que o catador é quem ele pensa */
function oNomeInteiro(cena, quem) {
  const c = obj(cena) || {};
  const ps = arr(c.pessoas).filter((p) => nomeDe(p));
  const i = ps.findIndex((p) => sem(nomeDe(p)) === sem(quem));
  if (i < 0) return { nome: semAposto(quem) || str(quem), papel: "" };
  const ditos = nomesSemRepetir(ps.map((p) => ({ nome: nomeDe(p), oficio: str(p.oficio) })));
  /* nomesSemRepetir junta os iguais: o rótulo é o que começa pelo nome dele */
  const nome = ditos.find((d) => sem(d).startsWith(sem(nomeDe(ps[i])))) || nomeDe(ps[i]);
  const papel = str(ps[i].oficio).trim();
  return { nome, papel: papel && !sem(nome).includes(sem(papel)) ? papel : "" };
}

/* ============================================================
   aEntregaPedeCartao({ l, t, cena, frase, ficha, emLuta, quemDoSistema }) → null | { tipo, total, chave, leitura, motivos }
     l      — a leitura do ouvido (subtipo, quem, quemId, companheiro, coisa, quantia, quantiaDaBolsa);
     t      — o veredito aplicado (aTrocaDoOuvido): `mudou` ({ coisa, quantos, de, para }) e a ficha de depois;
     cena   — a cena do ouvido; frase — a frase lida; ficha — a ficha de antes;
     emLuta — o App diz que há combate (a cena com adversário também conta);
     quemDoSistema / coisaDoSistema — a porta completou o termo sozinha (o único candidato);
     quemEscolhido / coisaEscolhida — o jogador escolheu o termo na pergunta da porta (esse ele disse).
   null: segue direta (ou não é desta classe). O objeto tem a forma do cartão de uma-porta-so.js#oCartao.
   ============================================================ */
export function aEntregaPedeCartao(args) {
  try {
    const a = obj(args) || {};
    const l = obj(a.l) || {}, t = obj(a.t) || {}, cena = obj(a.cena) || {};
    const R = O_QUE_SAI_DA_MAO;
    if (!R.subtipos.includes(l.subtipo)) return null;
    if (a.emLuta || arr(cena.adversarios).length) return null;
    const sai = arr(t.mudou).filter((x) => obj(x) && x.de === "heroi" && Number(x.quantos) > 0);
    if (!sai.length) return null;
    const moeda = sai.find((x) => x.coisa === "moedas");
    const coisas = sai.filter((x) => x.coisa !== "moedas");
    const total = moeda ? Math.floor(Number(moeda.quantos)) : 0;
    const quem = str((moeda || coisas[0]).para || l.quem || l.companheiro);
    const motivos = [];
    /* quem */
    const comoQuem = a.quemEscolhido ? "inteiro" : a.quemDoSistema ? "sistema" : comoOQuemFoiAchado(a.frase, cena, l);
    if (R.doSistema.quem.includes(comoQuem)) motivos.push("quem:" + comoQuem);
    /* o quê (o item que o jogador escolheu na pergunta foi dito; o que a porta completou sozinha, não) */
    for (const c of coisas) {
      const como = a.coisaEscolhida ? "inteira" : a.coisaDoSistema ? "aproximada" : comoACoisaFoiAchada(a.frase, cena, c.coisa);
      if (R.doSistema.coisa.includes(como)) motivos.push("coisa:" + como);
    }
    /* quanto */
    if (moeda && (l.quantiaDaBolsa || !(Number(l.quantia) > 0))) motivos.push("quanto:bolsa");
    /* o limite */
    if (total > R.limite.moedas) motivos.push("limite:moedas");
    for (const c of coisas) {
      const it = doInventario(a.ficha, c.coisa)[0];
      const v = it === undefined ? 0 : Number(valorDeItem(it)) || 0;
      if (v * Math.max(1, Number(c.quantos) || 1) > R.limite.valorDoItem) { motivos.push("limite:item"); break; }
    }
    if (!motivos.length) return null;
    /* o cartão: o verbo de mesa, quem pelo nome inteiro, o que sai e quanto, e como fica a bolsa ou a mochila */
    const bolsaAntes = Math.max(0, Number(obj(a.ficha) && a.ficha.moedas) || 0);
    const bolsa = obj(t.ficha) && Number.isFinite(Number(t.ficha.moedas)) ? Number(t.ficha.moedas) : Math.max(0, bolsaAntes - total);
    const itens = coisas.map((c) => ({ nome: str(c.coisa), quantos: Math.max(1, Number(c.quantos) || 1), ficam: obj(t.ficha) ? quantosTem(t.ficha, c.coisa) : Math.max(0, quantosTem(a.ficha, c.coisa) - (Number(c.quantos) || 1)) }));
    const rotulo = oNomeInteiro(cena, quem);
    const leitura = Object.freeze({ entrega: Object.freeze({ gesto: l.subtipo, quem: rotulo.nome, papel: rotulo.papel, moedas: total, bolsa, itens: Object.freeze(itens.map((x) => Object.freeze(x))) }) });
    const chave = [R.tipo, total, sem(str(l.quemId) || quem), ...itens.flatMap((x) => [sem(x.nome), x.quantos])].join("|");
    return Object.freeze({ tipo: R.tipo, total, chave, leitura, motivos: Object.freeze(motivos) });
  } catch { return null; }
}
