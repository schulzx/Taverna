/* O MOTORISTA — o que se faz na página do jogo, e o que se lê dela.
   Regra da bancada: confiar no DOM e no estado (localStorage), nunca em foto.
   A ficha sai do save que o próprio jogo grava; as linhas de sistema, do mesmo
   save (autor «sistema»); os cartões, do DOM (botões). */
import { MESTRE_VIVO } from "../../src/o-mestre-vivo-no-jogo.js";
import { LER_FICHA, LER_MENSAGENS, LER_CARTAO, ABRIR_PROPOSTA, CLICAR_CONFIRMAR, CLICAR_BOTAO, ESTA_OCUPADO, CAMPO_PRONTO, ENVIAR_FRASE, LER_PERGUNTA, LER_EM_CENA, LER_ENCONTRO, LER_ESCOLHA, CONFIRMAR_ENCONTRO, LER_A_TELA } from "./pagina.mjs";

const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
export { dorme };

/* quanto se espera a mesa abrir depois de restaurar um estado (voltas × passo, em ms): cinco minutos.
   14/12: eram dois. Medido nesse dia, com a máquina parada (disco e CPU ociosos), no servidor recém-ligado: o menu
   aparece aos 88 s e o campo de escrever aos 180 s (o servidor de desenvolvimento transforma ~250 módulos na primeira
   abertura). A prova da Sala (sala.mjs) caía sempre na primeira restauração com «a mesa não abriu em 120 s», sem
   nunca chegar a conferir nada. A espera só é gasta inteira quando a mesa de fato não abre. */
const A_ESPERA_DA_MESA = { voltas: 600, passo: 500 };

/* PRNG com semente: o d20 que o jogo rola passa a ser o mesmo em toda rodada.
   (mulberry32; a semente é fixa — a bancada mede a leitura da frase, não a sorte) */
export const FONTE_DA_SEMENTE = `(()=>{let a=0x7A7E12A;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`;

/* Restaura o estado de partida: o jogo está DESMONTADO (uma página estática do
   mesmo servidor), injeta-se o localStorage inteiro, e só então se abre o jogo.
   O autosave sobrescreve a injeção se o jogo estiver montado — por isso a ordem. */
export async function restaurar(pag, porta, estado) {
  await pag.navegar(`http://127.0.0.1:${porta}/package.json`);
  await pag.avaliar(`(()=>{localStorage.clear();sessionStorage.clear();const e=${JSON.stringify(estado.ls)};for(const k of Object.keys(e))localStorage.setItem(k,e[k]);localStorage.removeItem(${JSON.stringify(MESTRE_VIVO.chave)});return 1})()`);
  pag.consoleLog.length = 0;
  /* 01/12 (B5): sem `?mestre=1` e sem a chave gravada — o Mestre vivo liga por omissão, e a bancada
     mede o jogo que o jogador do beta abre, não o que se liga à mão. */
  await pag.navegar(`http://127.0.0.1:${porta}/`);
  /* 13/12: a espera era de 30 s e, vencida, seguia calada — a frase seguinte caía com «não enviou: sem campo».
     Cada bancada sobe um servidor novo, e a primeira abertura do jogo nele (arranque frio, o App inteiro por
     transformar) passa dos 30 s numa máquina ocupada: em 13/12, seis bancadas de 34 perderam a primeira frase
     assim, e nenhuma perdeu outra. Espera-se o que a tabela diz, e a mesa que não abre é erro com nome. */
  let abriu = false;
  for (let t = 0; t < A_ESPERA_DA_MESA.voltas; t++) {
    const pronto = await pag.avaliar(CAMPO_PRONTO);
    if (pronto === "campo") { abriu = true; break; }
    if (pronto === "menu") { await pag.avaliar(CLICAR_BOTAO("CONTINUAR")); }
    await dorme(A_ESPERA_DA_MESA.passo);
  }
  if (!abriu) throw new Error("a mesa não abriu em " + Math.round(A_ESPERA_DA_MESA.voltas * A_ESPERA_DA_MESA.passo / 1000) + " s (o campo de escrever não apareceu)");
  await dorme(600);
  /* 03/12 (Pacote I): o campo aparece antes de o jogo acabar de montar a cena do save; a frase digitada
     nesse meio se perdia sem linha nenhuma (restauração de 2,0 s e «nada» em série, numa rodada sim e
     noutra não). Espera-se a mesa quieta, como depois de todo turno. */
  await esperarFim(pag, { calmo: 3 });
}

export const ficha = async (pag) => JSON.parse(await pag.avaliar(LER_FICHA));
/* 07/12 (Pacote AF): a ficha que a tela desenhou (pagina.mjs#LER_A_TELA), para a conferência save × tela */
export const aTela = async (pag) => JSON.parse(await pag.avaliar(LER_A_TELA));
export const mensagens = async (pag) => JSON.parse(await pag.avaliar(LER_MENSAGENS));
export const cartao = async (pag) => JSON.parse(await pag.avaliar(LER_CARTAO));
export const pergunta = async (pag) => JSON.parse(await pag.avaliar(LER_PERGUNTA));
export const emCena = async (pag) => JSON.parse(await pag.avaliar(LER_EM_CENA));
export const encontro = async (pag) => JSON.parse(await pag.avaliar(LER_ENCONTRO));
/* 03/12 (Pacote K): a encruzilhada da quest, e o «confirmar» do cartão do encontro */
export const escolha = async (pag) => JSON.parse(await pag.avaliar(LER_ESCOLHA));
export const confirmarEncontro = async (pag) => pag.avaliar(CONFIRMAR_ENCONTRO);

/* espera o turno acabar: nada «preparando», as mensagens quietas e o cartão (se
   houver) estável — por `calmo` leituras seguidas. Devolve o motivo da saída. */
export async function esperarFim(pag, { limite = 25000, calmo = 4, passo = 350 } = {}) {
  const fim = Date.now() + limite;
  let quietas = 0, ultima = "";
  while (Date.now() < fim) {
    await dorme(passo);
    const o = JSON.parse(await pag.avaliar(ESTA_OCUPADO));
    /* 03/12 (Pacote I): um pedido a /api no ar é mesa ocupada — o cartão da frase pode vir depois dele */
    if (typeof pag.apiNoAr === "function" && pag.apiNoAr() > 0) o.ocupado = true;
    const chave = [o.n, o.cartao, o.pergunta, o.ocupado].join("|");
    if (!o.ocupado && chave === ultima) quietas++; else quietas = 0;
    ultima = chave;
    if (quietas >= calmo) return "quieto";
  }
  return "limite";
}

export async function digitar(pag, frase) {
  const r = await pag.avaliar(ENVIAR_FRASE(frase));
  if (r !== "enviou") throw new Error("não enviou: " + r);
  /* 03/12 (Pacote I): o clique logo depois do «input» às vezes chega antes de o React ter a frase no estado —
     o Agir corre com o campo vazio e a frase fica parada na caixa (a espera dava «nada», ou o limite). Quem
     joga escreve e só depois clica: se a frase ainda está no campo e o turno não partiu, clica-se de novo. */
  for (let k = 0; k < 3; k++) {
    await dorme(700);
    const parada = await pag.avaliar(`(()=>{const ta=document.querySelector("textarea");return !!(ta&&ta.value===${JSON.stringify(frase)}&&!/preparando/.test(document.body.innerText))})()`);
    if (!parada) return;
    await pag.avaliar(`(()=>{const b=document.querySelector('button[aria-label="Agir"]');if(b)b.click();return 1})()`);
  }
}

export const abrirProposta = async (pag) => JSON.parse(await pag.avaliar(ABRIR_PROPOSTA));
export const confirmarProposta = (pag) => pag.avaliar(CLICAR_CONFIRMAR);
export const clicarBotao = (pag, texto) => pag.avaliar(CLICAR_BOTAO(texto));
/* 24/11 (etapa 7 da identidade e posse): o dado que o Mestre pede, rolado como o jogador rola — o botão «Rolar» do
   cartão do chamado. Serve ao «antes» que prepara um furto (o d20 da bancada tem semente: o mesmo em toda rodada) */
export const rolar = (pag) => pag.avaliar(CLICAR_BOTAO("Rolar"));
