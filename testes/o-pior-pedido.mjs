/* o-pior-pedido.mjs (Pacote J, R6 da 22.ª · 03/12/2026) — a régua do pior caso, pelo jogo de verdade

   Não é suíte (não começa por `teste-`): é a régua que `teste-o-teto-e-os-miudos.mjs`
   e `teste-prompt.mjs` leem para nunca discordarem sobre o que é "o pior pedido".

   A régua antiga media `montarSystemPrompt` com portas sintéticas, e a 22.ª
   mostrou o que ela deixava de fora: a pauta, o rodapé do turno (o "aqui",
   o tabuleiro, as bancas, o grupo), o histórico da janela e o JSON. Mediu
   ~77 mil e o jogo mandou 83.338. Esta monta o pedido pela PEÇA que o jogo
   usa (`oPedidoDoTurno`, a mesma do App e do servidor) sobre a pior cena
   que o jogo produz:

     · luta aberta com TETO_DO_PEDIDO.inimigos inimigos, com golpes na rodada;
     · conjurador (Druida) de nível 20, com a lista inteira de habilidades,
       todas preparadas, e as portas do fim de jogo (dádiva);
     · grupo de três companheiros com as suas habilidades;
     · missão principal aberta (as portas da missão e do mural);
     · o léxico do mundo no teto de todos os campos (o LEX_CHEIO de teste-prompt);
     · a campanha longa (as pessoas e o cânone do cenário "solto" de
       registo-simulado.mjs, 200 turnos);
     · o histórico na janela mais longa (janela.js) com o tamanho do
       TETO_DO_PEDIDO.historico;
     · e a cena em TRÊS lugares: na estrada (a 22.ª), na masmorra e na
       cidade de partida (a luta na praça, a maior das três) — com a luta e
       sem ela; a suíte exige as seis no teto (LUGARES_DO_PIOR).

   Tudo por semente, sem Math.random e sem rede. */
import { casoDoPedido } from "./pedido-bloco.mjs";
import { registoSimulado } from "./registo-simulado.mjs";
import { oPedidoDoTurno } from "../src/motor/pedido-do-turno.js";
import { CLASSES } from "../src/classes.js";
import { montarGrade } from "../src/grid.js";
import { semearACasa } from "../src/semente.js";
import { JANELA_MIN, SALTO_DA_ANCORA } from "../src/janela.js";
import { TETO_DO_PEDIDO, tamanhoDoPedido } from "../src/o-teto-do-pedido.js";
import { lerLexico, COISAS, SISTEMAS } from "../src/lexico.js";

const copia = (x) => JSON.parse(JSON.stringify(x));

/* o léxico no teto de todos os campos (o mesmo de teste-prompt.mjs) */
export const LEX_CHEIO = lerLexico({
  chamado: Object.fromEntries(COISAS.map((c) => [c.id, "x".repeat(40)])),
  funciona: Object.fromEntries(SISTEMAS.map((x) => [x.id, "y".repeat(200)])),
  povos: Array.from({ length: 8 }, (_, i) => `p${i}` + "p".repeat(38)),
  oficios: Array.from({ length: 16 }, (_, i) => `o${i}` + "o".repeat(38)),
  criaturas: Array.from({ length: 10 }, (_, i) => `c${i}` + "c".repeat(38)),
  naoExiste: Array.from({ length: 6 }, (_, i) => `n${i}` + "n".repeat(38)),
  cidades: Array.from({ length: 8 }, (_, i) => `Cidade${i}`),
  tavernas: Array.from({ length: 4 }, (_, i) => `Sede ${i}`),
  lugares: Array.from({ length: 10 }, (_, i) => ({ tipo: `l${i}` + "l".repeat(30), exemplo: "N" })),
  faccoes: Array.from({ length: 4 }, (_, i) => ({ nome: `F${i}`, quer: "z".repeat(70) })),
  aLei: "L".repeat(200), comoSeFala: "F".repeat(200),
});

/* o caso-base: um sintético de pedido-bloco com o mundo inteiro gerado */
const BASE = 197;
const NARRACAO = "A estrada estreita entre o espinheiro e a vala; o vento traz poeira e o cheiro de ferro dos que caíram. ";
const FRASE = "Avanço pela estrada com cuidado, de olho na vala e no espinheiro, e peço à Bryna que cubra o flanco esquerdo.";

/* os lugares da pior cena: a régua mede cada um, com a luta e sem ela */
export const LUGARES_DO_PIOR = Object.freeze(["estrada", "masmorra", "cidade"]);

/* A pior cena. `onde`: "estrada" (a da 22.ª), "masmorra" ou "cidade". `mensagens`: o
   tamanho do histórico (padrão: a janela mais longa). `luta`: false mede a
   mesma cena sem a luta (a prova de que fora dela nada mudou). */
export function aPiorCena({ onde = "estrada", mensagens = JANELA_MIN + SALTO_DA_ANCORA - 1, luta = true, inimigos = TETO_DO_PEDIDO.inimigos } = {}) {
  const k = casoDoPedido(BASE);
  const e = copia(k.estado);
  const cid = e.cidadeAtual || (e.mapa.cidades[0] || {}).nome;
  const outra = (e.mapa.cidades[1] || {}).nome || "Agulha de Sal";
  const dru = CLASSES.find((c) => c.nome === "Druida");
  const habs = dru.habilidades.map((h) => ({ ...h }));
  const p = { ...e.personagem, nome: "Ivarr Lâmina-Rápida", classe: "Druida", subclasse: "Metamorfo", raca: "Meio-orc", nivel: 20, vida: 120, vidaMax: 200, mana: 80, manaMax: 120,
    habilidades: habs, preparadas: habs.map((h) => h.nome), grupo: [
      { nome: "Bryna", classe: "Ladino", nivel: 12, vida: 40, vidaMax: 60, mana: 7, manaMax: 20, habilidades: [{ nome: "Ataque Furtivo" }, { nome: "Esquiva Ágil" }] },
      { nome: "Ilka Sal", classe: "Clérigo", nivel: 12, vida: 44, vidaMax: 58, mana: 19, manaMax: 32, habilidades: [{ nome: "Curar Ferimentos" }, { nome: "Bênção" }] },
      { nome: "Doran Pedra", classe: "Guerreiro", nivel: 12, vida: 70, vidaMax: 84, habilidades: [{ nome: "Golpe Poderoso" }] },
    ] };
  const lista = Array.from({ length: inimigos }, (_, i) => ({ nome: `Capanga ${i + 1}`, vida: 10, vidaMax: 14, x: 4 + (i % 3), y: 2 + Math.floor(i / 3), ameaca: "comum" }));
  /* a campanha longa vem de outro mundo (registo-simulado.mjs gera o seu
     mapa): cada pessoa e cada entrada do cânone passa a morar numa cidade
     DESTE mapa, pela mesma ordem — senão ninguém tem paradeiro conhecido, e
     quem não tem paradeiro conta como presente em toda cena */
  const r0 = registoSimulado("solto");
  const cidades = (e.mapa.cidades || []).map((c) => c.nome).filter(Boolean);
  const deCidade = {};
  const daqui = (local) => { if (!local || !cidades.length) return local; if (!(local in deCidade)) deCidade[local] = cidades[Object.keys(deCidade).length % cidades.length]; return deCidade[local]; };
  const r = {
    npcs: Object.fromEntries(Object.entries(r0.npcs).map(([k, n]) => [k, { ...n, local: daqui(n.local) }])),
    canone: Object.fromEntries(Object.entries(r0.canone).map(([k, c]) => [k, c && typeof c === "object" ? { ...c, ...(c.local ? { local: daqui(c.local) } : {}) } : c])),
  };
  const estado = { ...e, personagem: p, cidadeAtual: cid, lugar: null, acampado: false,
    mundo: { ...(e.mundo || {}), lexico: LEX_CHEIO },
    npcs: { ...r.npcs, ...(e.npcs || {}) }, canone: r.canone,
    jornada: onde === "estrada" ? { de: cid, para: outra, dias: 2, feitos: 2, desde: 1 } : null,
    masmorra: onde === "masmorra" ? { nome: "a Cripta do Corvo", salas: [{ id: 1, tipo: "entrada", saidas: [2] }, { id: 2, tipo: "combate", saidas: [1, 3] }, { id: 3, tipo: "chefe", saidas: [2] }], atual: 2, tochas: 3, encerrada: false } : null,
    combate: luta ? { rodada: 3, heroi: { x: 2, y: 3 }, aliados: [], grade: montarGrade({ local: onde === "estrada" ? "a estrada" : "uma cripta" }), inimigos: lista } : null,
    golpesDaRodada: luta ? { rodada: 2, golpes: lista.slice(0, 3).map((x) => ({ quem: x.nome, golpe: "Golpe pesado", alvo: "jogador", dano: 3 })) } : null,
    missoes: [{ id: "m1", titulo: "O Pão Que Sai de Noite", tipo: "principal", dador: "Doran o Manco", descricao: "descobrir para onde vai o pão que sai do forno de noite", status: "ativa", etapas: [{ tipo: "falar_com", alvo: "Doran o Manco", feito: true }, { tipo: "ir_a", alvo: outra, feito: false }], prazo: 0, nivel: 1, criadaEm: 1 }],
  };
  const H = TETO_DO_PEDIDO.historico;
  const narr = NARRACAO.repeat(Math.ceil(H.letrasDaNarrativa / NARRACAO.length)).slice(0, H.letrasDaNarrativa);
  const frase = FRASE.repeat(2).slice(0, H.letrasDaFrase);
  const historico = Array.from({ length: Math.max(0, mensagens - 1) }, (_, j) => (j % 2 ? { role: "assistant", content: narr } : { role: "user", content: frase }));
  estado.render = { ...k.render, personagem: p, historico, mundo: estado.mundo };
  const entrada = { ...k.entrada, frase: "Uso Espinhos no capanga mais próximo e depois Toque Curativo na Bryna.", persAtual: undefined, histBase: undefined };
  return { estado, entrada };
}

/* O pior pedido: o corpo que a rede leva, e as partes dele. */
export function oPiorPedido(opcoes = {}) {
  const { estado, entrada } = aPiorCena(opcoes);
  semearACasa("o pior pedido|" + (opcoes.onde || "estrada"));
  const calados = [];
  const r = oPedidoDoTurno(estado, entrada, { calou: (onde) => calados.push(onde) });
  const pedido = { ...r.pedido, cache: {} };
  const ultima = pedido.messages.length ? pedido.messages[pedido.messages.length - 1].content : "";
  return {
    tamanho: tamanhoDoPedido(pedido), pedido, calados,
    system: pedido.system.length, ultima: ultima.length,
    historico: pedido.messages.slice(0, -1).reduce((a, m) => a + String(m.content || "").length, 0),
    mensagens: pedido.messages.length,
  };
}
