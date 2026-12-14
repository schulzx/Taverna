/* ============================================================
   A PROPOSTA DA FRASE (04/11/2026) — src/motor/a-proposta-da-frase.js

   A ordem da pessoa, 04/11: *"para toda ação que o sistema ainda tem dúvidas
   ou falhas, vamos fazer um botão, mesmo quando ele reconheça a ação… digo
   'vou ao mercado…', mesmo que o sistema reconheça, ele não faz a viagem,
   aparece um card 'ir até o mercado…', e quando se aperta nele, daí aparece
   as informações necessárias e o botão 'ir', e somente informações
   necessárias… não tem como eu saber se fulano está lá se eu não for… então
   só aparecem informações que sei."*

   A FRASE QUE O SISTEMA LÊ COMO ATO IRREVERSÍVEL NÃO AGE: PROPÕE. As sessões
   14–17 mediram o custo de agir pela leitura — «Vou ao Descanso do
   Carroceiro» pôs a heroína a dormir, «Volto ao templo» ficou parada, «Pago a
   sopa» não cobrou. Com a proposta, uma leitura errada custa um cartão que se
   deixa, não uma noite, uma estrada ou a bolsa. E o jogador vê, antes, o que
   a frase vai fazer — o veredito antes do clique, a lei da casa.

   O QUE PROPÕE (as portas que gastam tempo, estrada ou moeda, e que falharam
   por texto): o passo na cidade, a estrada (partir, seguir, a masmorra), o
   sono e a compra. O teste não: o dado JÁ é o botão, com o risco escrito e o
   desistir. A luta, as magias e os frascos ficam com as portas deles — quando
   a frase os acorda, não há proposta (a 2.ª leva).

   O SÍTIO DIZ SÓ O QUE O HERÓI SABE (`oQueSeSabeDoSitio`): a distância (o
   herói vê a cidade); quem a abertura disse que lá trabalha; o que uma missão
   ativa manda lá fazer; e quem ele já viu lá, com o dia. Nunca a hora a que
   alguém está, nem se está agora: isso só se sabe indo.

   O App LÊ (os mesmos detectores e as mesmas contas das portas, na mesma
   ordem) e dá aqui a leitura; esta peça só compõe. Ao confirmar, o App corre
   o turno de sempre com a mesma frase — nenhum caminho paralelo, logo o que
   o cartão diz é o que o turno faz.

     aPropostaDaFrase(leitura, estado) → null | {
       id, frase, tipo, glifo, verbo, confirmar, preco, minutos, linhas[], efeitos[] }
       preco:   o que não é tempo (a moeda, a noite); minutos: o tempo, que o
                App diz com o `emTempo` dele (a gramática do resto da tela)
       leitura: { frase,
         acorda?: true      — a frase acorda uma porta que não propõe (luta,
                              magia, frasco…): então nada
         passo?:   { nome, onde, minutos, chamado }
         viagem?:  { destino, dias, falta: { diz } | null }
         seguir?:  { para, minutos, faltam }
         volta?:   { para, minutos, faltam, estrada } — 02/12 (a porta do lugar,
                    motor/a-porta-do-lugar.js): a meia-volta na estrada, com a
                    estrada já andada como preço
         viagem.linhas?: o que a porta do lugar diz da partida (a cidade
                    achada por descrição, onde anda quem se procura)
         masmorra?:{ nome, linhas[], veredito?, alvo?, pers?, aBoca? }
                    — MC8: o veredito da porta (`vereditoDaMasmorra`, boca.js)
                    vem pronto em `veredito` (o de `idaAMasmorra`) ou é
                    lido aqui de `alvo` (a masmorra do mundo) e `pers`;
                    `aBoca`: o herói já está diante dela, e o verbo é entrar
         sono?:    { tipo: "longo"|"curto", preco, retorno }
         compras?: [{ fecha, total, bolsa, itens: [{ nome, quantos }] }]
         escambo?: { da, por, quem } — 23/11: a troca coisa por coisa que a
                    porta única (motor/uma-porta-so.js) põe no cartão
         entrega?: { gesto, quem, moedas, bolsa, itens: [{ nome, quantos, ficam }] }
                    — 13/12 (Pacote AM): o que sai da mão do herói por frase e que o
                    sistema interpretou (motor/o-que-sai-da-mao.js) }
     oQueSeSabeDoSitio(estado, sitio) → [linha]

   O VEREDITO ANTES DO CLIQUE QUE MAIS CUSTA (MC8, 11/11). A 18.ª sessão: o
   chip «Entrar» de uma masmorra nasceu com o preço vazio, e o «DIFÍCIL…»
   só se leu lá dentro. A proposta de masmorra leva agora a linha do
   veredito (a da boca, à letra, uma vez só) e o patamar como preço; o
   App passa o que já tem — o veredito de `idaAMasmorra` ou a masmorra e o
   herói — e esta peça não deixa a linha de fora.

   Puro, sem React. Provado em `testes/teste-a-proposta-da-frase.mjs` e,
   o veredito, em `testes/teste-veredito-da-partida.mjs`.
   ============================================================ */
import { garantirMissoes, etapaAtual, moradaDe } from "../missoes.js";
import { garantirAbertura } from "../abertura.js";
import { aPeEmTexto } from "../coordenadas.js";
import { oSitioDoRegisto, aHoraDita } from "./a-pessoa-do-passo.js";
import { contrair } from "../lugar.js";
import { falta, osDias } from "../plural.js";
import { vereditoDaMasmorra } from "../boca.js";
import { minutosDaRota, HORAS_MARCHA_POR_DIA } from "../viagem.js";

/* UM MOVIMENTO, UMA CONTA (05/12, Pacote AD do lote da 21.ª, a 27.ª T13). O cartão disse «Partir · 1 dia de
   estrada», a tela «faltam 4 h» e a prosa «quatro horas»: o cartão lia os dias da rota, a tela e o relógio os
   minutos de marcha da jornada (viagem.js#minutosDaRota, a conta que abrirViagem grava). O cartão passa a dizer a
   estrada na mesma conta: a marcha que cabe num dia é dita em horas (as da tela); a de mais de um dia, em dias.
     aEstradaDoCartao(dias) → «8 h» | «2 dias» | "" */
export function aEstradaDoCartao(dias) {
  const d = Number(dias);
  if (!Number.isFinite(d) || d <= 0) return "";
  const min = minutosDaRota(d);
  if (min > HORAS_MARCHA_POR_DIA * 60) return osDias(d);
  return `${Math.max(1, Math.round(min / 60))} h`;
}

const ehObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const limpo = (x) => str(x).replace(/\s+/g, " ").trim();
const sem = (x) => str(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const semArtigo = (x) => sem(x).replace(/^(o|a|os|as)\s+/, "");
const mesmoNome = (a, b) => !!semArtigo(a) && semArtigo(a) === semArtigo(b);
const mesmaPessoa = (a, b) => { const x = sem(a), y = sem(b); return !!x && !!y && (x === y || x.split(",")[0].trim() === y.split(",")[0].trim()); };
const tpl = (s, v) => str(s).replace(/\{([A-Z])\}/g, (_, k) => (v[k] != null ? v[k] : ""));
const artigoMinusculo = (nome) => limpo(nome).replace(/^(O|A|Os|As)\s/, (m) => m.toLowerCase());
const minutosDe = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.round(Number(x)) : null);

/* COMO A PROPOSTA O DIZ. {L} o sítio, {D} o destino, {N} quem, {P} o papel,
   {T} o título da missão, {A} o alvo da etapa, {M} os minutos ditos, {X} os
   dias, {I} os itens, {B} a bolsa, {F} os avanços que faltam. */
export const A_PROPOSTA_DA_FRASE = Object.freeze({
  /* a ordem em que a proposta se titula: o movimento manda (é o que muda a
     cena), depois o sono, depois a moeda; os outros efeitos vão nas linhas */
  /* a 2.ª leva (04/11): a luta e a habilidade vêm à frente (são o ato
     inteiro da frase); quem não está aqui e a espera só valem sozinhos */
  ordem: Object.freeze(["agressao", "habilidade", "masmorra", "seguir", "volta", "viagem", "passo", "ausente", "espera", "sono", "pagar", "compra", "venda", "escambo", "pechincha", "entrega"]),
  /* o glifo de cada um (ui.jsx; a forma é a da casa) */
  glifo: Object.freeze({ agressao: "espada", habilidade: "faiscas", passo: "alfinete", ausente: "alfinete", viagem: "mapa", seguir: "mapa", volta: "mapa", masmorra: "mapa", espera: "ampulheta", sono: "ampulheta", pagar: "bolsa", compra: "bolsa", venda: "bolsa", escambo: "bolsa", pechincha: "bolsa", entrega: "bolsa" }),
  /* o que o botão faz, no App: «turno» é a frase pelo turno de sempre; os
     outros têm executor próprio (o veredito do crime já visto, a habilidade
     pela porta da ficha, o relógio, o «ir» da planta) */
  faz: Object.freeze({ agressao: "atacar", habilidade: "habilidade", ausente: "ir", espera: "esperar" }),
  /* a luta é sem volta: a cor do perigo, não a do convite */
  semVolta: Object.freeze(["agressao"]),
  verbo: Object.freeze({
    /* «até» não pede o artigo que o nome não traz («Catedral da Cinza») */
    passo: "Ir até {L}",
    viagem: "Partir para {D}",
    seguir: "Seguir para {D}",
    volta: "Voltar para {D}",
    masmorra: "Ir até {L}",
    masmorraSemNome: "Entrar",
    /* MC8: à boca, o verbo é entrar — «Entrar na Cripta do Sal» */
    masmorraNaBoca: "Entrar em {L}",
    sono: Object.freeze({ longo: "Dormir", curto: "Descansar um pouco" }),
    compra: "Comprar {I}",
    agressao: "Atacar {N}",
    habilidade: "Usar {N}",
    ausente: "Ir até {L}",
    ausenteSemSitio: "{N} não está aqui",
    espera: "Esperar",
    esperaAte: "Esperar até {H}",
    pagar: "Pagar {I}",
    pagarQuantia: "Pagar ◉ {T}",
    venda: "Vender {I}",
    escambo: "Trocar {I} por {O}",
    /* 03/12 (Pacote I): a oferta abaixo do preço é a pechincha do botão da banca */
    pechincha: "Pechinchar {I}",
    /* 13/12 (Pacote AM): o que sai da mão — o gesto dito, o que sai e a quem ({N} já com a preposição: «a Brana», «ao catador») */
    entrega: Object.freeze({ dar: "Dar {I} {N}", emprestar: "Emprestar {I} {N}", devolver: "Devolver {I} {N}", pagar: "Pagar {I} {N}" }),
  }),
  /* o botão que confirma — curto, o verbo de mesa */
  confirmar: Object.freeze({ passo: "Ir", viagem: "Partir", seguir: "Seguir", volta: "Voltar", masmorra: "Ir", masmorraNaBoca: "Entrar", sono: Object.freeze({ longo: "Dormir", curto: "Descansar" }), compra: "Comprar",
    agressao: "Atacar", habilidade: "Usar", ausente: "Ir", ausenteSemSitio: "Dizer na mesma", espera: "Esperar", pagar: "Pagar", venda: "Vender", escambo: "Trocar", pechincha: "Pechinchar",
    entrega: Object.freeze({ dar: "Dar", emprestar: "Emprestar", devolver: "Devolver", pagar: "Pagar" }) }),
  linhas: Object.freeze({
    /* {M} é a gramática do «▸ ir» (aPeEmTexto, coordenadas.js): «5 min a pé» */
    dentro: "dentro dos muros, a {M}",
    arredores: "fora dos muros, a {M}",
    comodo: "aqui dentro, a um passo",
    dias: "{X} de estrada",
    /* 03/12 (Pacote L, a 23.ª): «faltam 1 avanço» — {F} é a contagem que concorda (falta, plural.js) */
    faltam: "{F} na estrada",
    /* 02/12: a meia-volta diz a estrada que já se andou, que é a que se anda de volta */
    deVolta: "{H} de marcha de volta",
    compraTotal: "◉ {T} · a bolsa fica com ◉ {B}",
    /* um efeito que vem junto, dito depois do título */
    junto: "e {I}",
    abreALuta: "abre a luta",
    pm: "PM {A} → {B}",
    semPM: "falta PM: tem {A}, custa {B}",
    ausente: "{N} não está aqui",
    /* S4e: o nome que ninguém no mundo tem — o sistema não o põe em cena */
    desconhecido: "não há ninguém aqui chamado {N}",
    pagarTotal: "a bolsa fica com ◉ {B}",
    pagarNaoChega: "a bolsa só tem ◉ {B}",
    /* {N} já com a preposição contraída: «à Vela Silenciosa», «a Joric» */
    venda: "{N}: a bolsa fica com ◉ {B}",
    /* 23/11: os dois lados do escambo, antes do clique */
    escambo: "{N} fica com {I}, e você com {O}",
    /* 03/12 (Pacote I): a pechincha antes do clique — o preço, a oferta, o dado e a chance (comercio.js#chancesDaPechincha, as mesmas do botão) */
    pechinchaOferta: "{N} pede ◉ {P}; você oferece ◉ {O}",
    pechinchaPreco: "{N} pede ◉ {P}",
    pechinchaDado: "Persuasão · d20{B} contra {D}",
    pechinchaChance: "{X}% de baixar {G}% ou mais · {Y}% de se ofender: o preço sobe {Z}%",
    pechinchaUmaVez: "uma proposta por dia",
    pechinchaSemChance: "uma proposta por dia; se ele se ofender, o preço sobe",
    /* 13/12 (Pacote AM): quem recebe pelo nome inteiro, o que sai, e como fica a bolsa ou a mochila depois */
    entregaQuem: "{N} fica com {I}",
    entregaPapel: "{N} ({P})",
    entregaEmprestimo: "{N} fica com {I} e lhe deve a volta",
    entregaSai: "{I} sai da sua mochila",
    entregaFicam: "ficam {R} × {I} na sua mochila",
    /* MC8: o preço da masmorra é o patamar da porta — «● Difícil» */
    desafio: "{I} {R}",
  }),
  /* O QUE SE SABE DE ONDE ANDA UMA PESSOA — o mesmo critério do sítio */
  sabeDaPessoa: Object.freeze({
    /* {L} já com a preposição: «no Descanso do Carroceiro», «em Catedral da Cinza» */
    procurar: "«{T}»: procurar {N} {L}",
    trabalha: "{N} trabalha {L}",
    viu: "você conheceu {N} {L}",
    /* 17/11 (a abertura alcançável): a casa que a história deu à pessoa do
       passo (`passos`, osPassosDasQuests) — com a cidade quando é outra */
    daHistoria: "{N} anda {L}",
    daHistoriaLonge: "{N} anda {L}, em {C}",
  }),
  /* os verbos de ter com alguém (o «procuro» é da porta da procura) */
  chama: /\b(falo|falar|converso|conversar|pergunto|perguntar|chamo|chamar|digo|dizer|peco|pedir|aproximo-me|cumprimento|saudo|vou ter com|interpelo|entrego|entregar|mostro|mostrar|aceno|acenar)\b/,
  /* S4e: o nome próprio que ninguém tem só conta com estas letras ou mais */
  nomeMinimo: 3,
  /* O QUE SE SABE DO SÍTIO — só o que o herói ouviu ou viu */
  sabe: Object.freeze({
    trabalha: "{N}{P} trabalha aqui",
    procurar: "«{T}»: procurar {A} aqui",
    revelar: "«{T}»: o que este sítio esconde",
    viuHoje: "você viu {N} aqui hoje",
    viu: "você conheceu {N} aqui",
  }),
  /* quantas linhas, no máximo: «somente informações necessárias» */
  tetoDeLinhas: 4,
  /* 04/12 (Pacote V do lote da 21.ª, a 25.ª, o miúdo dos dois cartões): UM CARTÃO POR MOVIMENTO. «Ir até X · 5
     min» abria, ao toque, um segundo cartão («dentro dos muros, a 5 min a pé · Ir · 5 min») para o mesmo passo.
     O passo a pé (e o ir até quem se chama, com o sítio achado) é reversível e já diz no primeiro cartão o que o
     segundo dizia (a distância, quem anda lá): `direto` — o cartão leva as linhas no lugar da frase, e o toque
     anda. A estrada, a compra, a luta e o resto continuam a abrir o veredito por extenso antes do clique. */
  umCartaoSo: Object.freeze(["passo", "ausente"]),
  juntaDasLinhas: " · ",
});

/* O QUE O HERÓI SABE DO SÍTIO. A abertura disse onde a pista trabalha; as
   missões ativas dizem o que lá se faz (a etapa de agora, a que o diário
   mostra); o registo diz quem ele lá conheceu. A cidade conta: o Descanso de
   Vale Verde não é o de Torre Alto. */
export function oQueSeSabeDoSitio(estado, sitio) {
  const e = ehObj(estado) ? estado : {};
  const s = ehObj(sitio) ? sitio : { nome: str(sitio) };
  const L = limpo(s.nome);
  if (!L) return [];
  const cidade = limpo(s.cidade) || limpo(e.cidadeAtual);
  const naCidade = (onde, cidadeDaFonte) => {
    const md = moradaDe(onde);
    if (!mesmoNome(md.lugar, L)) return false;
    const c = limpo(md.cidade) || limpo(cidadeDaFonte);
    return !c || !cidade || mesmoNome(c, cidade);
  };
  const S = A_PROPOSTA_DA_FRASE.sabe;
  const out = [];
  const ditos = new Set();
  const poe = (linha, nome) => { if (linha && !out.includes(linha)) out.push(linha); if (nome) ditos.add(sem(nome)); };
  let a = null;
  try { a = garantirAbertura(e.abertura); } catch { a = null; }
  const daAbertura = !!(a && !a.legado);
  /* primeiro o que as missões mandam lá fazer (é o porquê de ir); a etapa da
     principal sem cidade é da cidade onde a abertura começa */
  let ms = [];
  try { ms = garantirMissoes(e.missoes).filter((m) => ehObj(m) && m.status === "ativa"); } catch { ms = []; }
  for (const m of ms) {
    const et = etapaAtual(m);
    if (!ehObj(et)) continue;
    const onde = limpo(et.onde) || (et.tipo === "revelar" ? limpo(et.alvo) : "");
    if (!onde || !naCidade(onde, daAbertura && m.id === a.principalId ? a.cidade : "")) continue;
    if (et.tipo === "falar_com" && limpo(et.alvo)) poe(tpl(S.procurar, { T: limpo(m.titulo), A: limpo(et.alvo) }), et.alvo);
    else if (et.tipo === "revelar") poe(tpl(S.revelar, { T: limpo(m.titulo) }));
  }
  /* quem a abertura disse que lá trabalha — se a missão já não o disse */
  if (daAbertura && ehObj(a.pista) && limpo(a.pista.nome) && ![...ditos].some((d) => mesmaPessoa(d, a.pista.nome)) && naCidade(a.pista.local, a.cidade)) {
    poe(tpl(S.trabalha, { N: limpo(a.pista.nome), P: limpo(a.pista.papel) ? `, ${limpo(a.pista.papel)},` : "" }), a.pista.nome);
  }
  const npcs = ehObj(e.npcs) ? e.npcs : {};
  for (const [k, r] of Object.entries(npcs)) {
    if (!ehObj(r) || r.morto || !limpo(r.local)) continue;
    const nome = limpo(r.nome) || k;
    if ([...ditos].some((d) => mesmaPessoa(d, nome))) continue;
    /* o registo grava «Sítio, Cidade» (npcs.js, localComCidade) */
    if (!naCidade(oSitioDoRegisto(r.local, e), "")) continue;
    poe(tpl(Number(r.conhecidoEm) === Number(e.dia) ? S.viuHoje : S.viu, { N: nome }), nome);
  }
  return out;
}

/* «em» + o nome, contraído («no Descanso», «na Catedral»); sem artigo, «em» */
const emLugar = (nome) => contrair(`em ${artigoMinusculo(nome)}`);

/* ONDE O HERÓI SABE QUE A PESSOA ANDA: a missão que a manda procurar num
   sítio, a abertura que disse onde trabalha, o registo de onde a conheceu.
     → [{ linha, lugar, cidade }] */
export function oQueSeSabeDaPessoa(estado, nome) {
  const e = ehObj(estado) ? estado : {};
  const N = limpo(nome);
  if (!N) return [];
  const S = A_PROPOSTA_DA_FRASE.sabeDaPessoa;
  const out = [];
  const poe = (modelo, v, onde, cidadeDaFonte) => {
    const md = moradaDe(onde);
    if (!limpo(md.lugar)) return;
    const linha = tpl(modelo, { ...v, N, L: emLugar(md.lugar) });
    out.push({ linha, lugar: limpo(md.lugar), cidade: limpo(md.cidade) || limpo(cidadeDaFonte) });
  };
  let a = null;
  try { a = garantirAbertura(e.abertura); } catch { a = null; }
  const daAbertura = !!(a && !a.legado);
  let ms = [];
  try { ms = garantirMissoes(e.missoes).filter((m) => ehObj(m) && m.status === "ativa"); } catch { ms = []; }
  for (const m of ms) {
    const et = etapaAtual(m);
    if (ehObj(et) && et.tipo === "falar_com" && mesmaPessoa(et.alvo, N) && limpo(et.onde)) poe(S.procurar, { T: limpo(m.titulo) }, et.onde, daAbertura && m.id === a.principalId ? a.cidade : "");
  }
  if (!out.length && daAbertura && ehObj(a.pista) && mesmaPessoa(a.pista.nome, N) && limpo(a.pista.local)) poe(S.trabalha, {}, a.pista.local, a.cidade);
  if (!out.length) {
    const npcs = ehObj(e.npcs) ? e.npcs : {};
    const k = Object.keys(npcs).find((x) => mesmaPessoa(x, N) || (ehObj(npcs[x]) && mesmaPessoa(npcs[x].nome, N)));
    const r = k ? npcs[k] : null;
    if (ehObj(r) && !r.morto && limpo(r.local)) poe(S.viu, {}, oSitioDoRegisto(r.local, e), "");
  }
  /* 17/11 (a abertura alcançável): a pessoa que o passo da história pede
     tem casa (esqueleto.js, `local` e `cidade`) — sem isto quem a frase
     chamava e estava noutra cidade só tinha «não está aqui», e o Narrador
     inventava onde. `e.passos`: os de osPassosDasQuests (a-quest-manda.js). */
  if (!out.length) {
    for (const p of arr(e.passos)) {
      const c = arr(ehObj(p) && ehObj(p.candidatos) ? p.candidatos.pessoa : []).find((x) => ehObj(x) && mesmaPessoa(x.nome, N) && limpo(x.onde));
      if (!c) continue;
      const longe = limpo(c.cidade) && limpo(e.cidadeAtual) && !mesmoNome(c.cidade, e.cidadeAtual);
      poe(longe ? S.daHistoriaLonge : S.daHistoria, { C: limpo(c.cidade) }, c.onde, limpo(c.cidade));
      break;
    }
  }
  return out;
}

/* QUEM A FRASE CHAMA: um nome que o herói conhece, depois de um verbo de ter
   com alguém. `conhecidos`: os nomes; `presentes`: quem está à vista. Só
   devolve quem NÃO está — quem está, a conversa segue sem cartão.
     → { nome } | null */
export function aPessoaChamada(frase, ctx) {
  const c = ehObj(ctx) ? ctx : {};
  const t = sem(frase);
  const P = A_PROPOSTA_DA_FRASE;
  const mv = t.match(P.chama);
  if (!t || t.startsWith("[") || !mv) return null;
  const depois = t.slice(mv.index);
  const presentes = arr(c.presentes).map(limpo).filter(Boolean);
  let achado = null;
  for (const n of arr(c.conhecidos).map(limpo).filter(Boolean)) {
    const inteiro = sem(n), primeiro = inteiro.split(/[\s,]+/)[0];
    const casa = depois.includes(inteiro) ? inteiro.length : primeiro.length >= 4 && new RegExp(`\\b${primeiro}\\b`).test(depois) ? primeiro.length : 0;
    /* S4e: quem a frase chama é o primeiro nome depois do verbo («Pergunto à
       Orla se viu o Varek» chama a Orla); no empate, o nome mais longo */
    const onde = casa ? depois.search(new RegExp(`\\b${primeiro}\\b`)) : -1;
    if (casa && (!achado || onde < achado.onde || (onde === achado.onde && casa > achado.casa))) achado = { nome: n, casa, onde };
  }
  if (!achado) {
    /* S4e (16/11): «Falo com Kolvar» — um nome próprio logo depois do verbo
       (e da ligação), que nem quem está, nem quem o herói conhece, nem o mundo
       (`mundo`: a gente da base, os sítios, as cidades) tem. O sistema diz que
       não há, em vez de deixar o Narrador inventar a pessoa. */
    const orig = limpo(frase);
    const iv = sem(orig).search(P.chama);
    if (iv < 0) return null;
    /* 17/11 (a abertura alcançável): o pedaço depois do hífen pode começar
       por maiúscula — «Alaric Barba-Ruiva» saía «Alaric Barba-», e a tela
       dizia «Alaric Barba- não está aqui» */
    const m = orig.slice(iv).match(/^\S+(?:\s+(?:com|a|ao|à|para|pra))?\s+(?:o\s+|a\s+)?(\p{Lu}[\p{Ll}\p{M}']+(?:-\p{L}[\p{Ll}\p{M}']*)*(?:\s+(?:d[aeo]s?\s+)?\p{Lu}[\p{Ll}\p{M}']+(?:-\p{L}[\p{Ll}\p{M}']*)*)?)/u);
    if (!m || sem(m[1]).length < P.nomeMinimo) return null;
    const nome = m[1];
    const todos = [...arr(c.conhecidos), ...presentes, ...arr(c.mundo)].map(limpo).filter(Boolean);
    const p1 = sem(nome).split(/\s+/)[0];
    if (todos.some((n) => sem(n).includes(sem(nome)) || sem(n).split(/[\s,]+/)[0] === p1)) return null;
    return { nome, desconhecido: true };
  }
  if (presentes.some((p) => mesmaPessoa(p, achado.nome) || sem(p).split(/[\s,]+/)[0] === sem(achado.nome).split(/[\s,]+/)[0])) return null;
  return { nome: achado.nome };
}

/* 03/12 (Pacote L): os avanços que faltam, no singular e no plural (a mesma linha nos dois cartões da estrada) */
export function aFaltaDaEstrada(f) {
  const n = Number(f);
  if (!Number.isFinite(n) || n <= 0) return "";
  return tpl(A_PROPOSTA_DA_FRASE.linhas.faltam, { F: falta(n, "avanço") });
}
/* 03/12 (Pacote L, S13): QUEM VAI E QUEM FALTA, antes do clique — as linhas que quem chama pôs em `quem`
   (quem a frase chamou e vem; quem o passo aberto pede ao lado e não vem). Vêm cedo, para o teto não as cortar. */
const quemVai = (x) => arr(ehObj(x) ? x.quem : null).map(limpo).filter(Boolean);

/* os efeitos da leitura, cada um com o verbo, o botão, o preço e as linhas */
function osEfeitos(l, e) {
  const P = A_PROPOSTA_DA_FRASE;
  const V = P.verbo, C = P.confirmar, LN = P.linhas;
  const ef = {};
  if (ehObj(l.masmorra)) {
    const M = l.masmorra;
    const n = limpo(M.nome) || (ehObj(M.alvo) ? limpo(M.alvo.nome) : "");
    /* MC8: o veredito da porta — o pronto, ou lido da masmorra e do herói */
    let v = ehObj(M.veredito) && limpo(M.veredito.linha) && ehObj(M.veredito.dif) ? M.veredito : null;
    if (!v && ehObj(M.alvo) && ehObj(M.pers)) { try { v = vereditoDaMasmorra(M.alvo, M.pers, { mapa: M.mapa }); } catch { v = null; } }
    const p = v && ehObj(v.dif.patamar) ? v.dif.patamar : null;
    const linhas = arr(M.linhas).map(limpo).filter(Boolean);
    /* a linha da porta, uma vez só, logo depois da do caminho */
    if (v && !linhas.includes(limpo(v.linha))) linhas.splice(Math.min(1, linhas.length), 0, limpo(v.linha));
    const naBoca = !!M.aBoca && !!n;
    ef.masmorra = {
      verbo: naBoca ? contrair(tpl(V.masmorraNaBoca, { L: artigoMinusculo(n) })) : n ? tpl(V.masmorra, { L: artigoMinusculo(n) }) : V.masmorraSemNome,
      confirmar: naBoca ? C.masmorraNaBoca : C.masmorra,
      preco: p ? tpl(LN.desafio, { I: p.icone, R: p.rotulo }) : "", minutos: null, linhas,
      desafio: p ? { patamar: p.id, rotulo: p.rotulo, icone: p.icone, cor: p.cor, linha: limpo(v.linha) } : null,
    };
  }
  if (ehObj(l.seguir) && limpo(l.seguir.para)) {
    const f = Number(l.seguir.faltam);
    ef.seguir = { verbo: tpl(V.seguir, { D: limpo(l.seguir.para) }), confirmar: C.seguir, preco: "", minutos: minutosDe(l.seguir.minutos),
      linhas: [...quemVai(l.seguir), ...(Number.isFinite(f) && f > 0 ? [aFaltaDaEstrada(f)] : []), ...(limpo(l.seguir.aviso) ? [limpo(l.seguir.aviso)] : [])] };
  }
  if (ehObj(l.volta) && limpo(l.volta.para)) {
    const f = Number(l.volta.faltam);
    const linhas = [];
    if (limpo(l.volta.estrada)) linhas.push(tpl(LN.deVolta, { H: limpo(l.volta.estrada) }));
    linhas.push(...quemVai(l.volta));
    if (Number.isFinite(f) && f > 0) linhas.push(aFaltaDaEstrada(f));
    /* Pacote E (03/12): o veredito do corpo antes do clique (oAvisoDoAvanco) */
    if (limpo(l.volta.aviso)) linhas.push(limpo(l.volta.aviso));
    ef.volta = { verbo: tpl(V.volta, { D: limpo(l.volta.para) }), confirmar: C.volta, preco: "", minutos: minutosDe(l.volta.minutos), linhas };
  }
  if (ehObj(l.viagem) && limpo(l.viagem.destino)) {
    const d = Number(l.viagem.dias);
    const linhas = [];
    if (Number.isFinite(d) && d > 0) linhas.push(tpl(LN.dias, { X: aEstradaDoCartao(d) }));
    for (const x of quemVai(l.viagem)) if (!linhas.includes(x)) linhas.push(x);
    for (const x of arr(l.viagem.linhas)) if (limpo(x) && !linhas.includes(limpo(x))) linhas.push(limpo(x));
    if (ehObj(l.viagem.falta) && limpo(l.viagem.falta.diz)) linhas.push(limpo(l.viagem.falta.diz));
    /* 22/11 (a décima terceira sessão, T52): o cartão oferecia «Partir» e o clique devolvia
       «⚿ Não há caminho direto…». A trava da forma (lei-da-forma.js) vem antes do clique */
    if (limpo(l.viagem.impedido)) linhas.push(limpo(l.viagem.impedido));
    ef.viagem = { verbo: tpl(V.viagem, { D: limpo(l.viagem.destino) }), confirmar: C.viagem, preco: "", minutos: null, linhas, impedido: limpo(l.viagem.impedido) };
  }
  if (ehObj(l.passo) && limpo(l.passo.nome)) {
    const min = Number(l.passo.minutos) || 0;
    const onde = str(l.passo.onde);
    const longe = onde === "comodo" ? LN.comodo : tpl(onde === "arredores" ? LN.arredores : LN.dentro, { M: aPeEmTexto(min) });
    let sabe = [];
    try { sabe = oQueSeSabeDoSitio(e, l.passo); } catch { sabe = []; }
    /* 05/12 (Pacote Z, Y4): o outro pedido da frase («e compro uma cerveja») fica para depois — dito no cartão do passo,
       como no da estrada (as linhas vêm prontas em `quem`: a-porta-do-lugar.js#asLinhasDoOutroPedido) */
    ef.passo = { verbo: tpl(V.passo, { L: artigoMinusculo(l.passo.nome) }), confirmar: C.passo, preco: "", minutos: minutosDe(min), linhas: [longe, ...quemVai(l.passo), ...sabe] };
  }
  if (ehObj(l.sono) && (l.sono.tipo === "longo" || l.sono.tipo === "curto")) {
    ef.sono = { verbo: V.sono[l.sono.tipo], confirmar: C.sono[l.sono.tipo], preco: limpo(l.sono.preco), minutos: null, linhas: limpo(l.sono.retorno) ? [limpo(l.sono.retorno)] : [] };
  }
  const compras = arr(l.compras).filter((c) => ehObj(c) && c.fecha && arr(c.itens).length);
  if (compras.length) {
    const itens = compras.flatMap((c) => arr(c.itens)).map((x) => (ehObj(x) ? `${Number(x.quantos) > 1 ? `${x.quantos} × ` : ""}${limpo(x.nome)}` : "")).filter(Boolean);
    const total = compras.reduce((n, c) => n + (Number(c.total) || 0), 0);
    const bolsa = Number(compras[0].bolsa) || 0;
    ef.compra = { verbo: tpl(V.compra, { I: itens.join(", ") }), confirmar: C.compra, preco: `◉ ${total}`, minutos: null, linhas: [tpl(LN.compraTotal, { T: total, B: bolsa - total })] };
  }
  /* A 2.ª LEVA (04/11) */
  if (ehObj(l.agressao) && limpo(l.agressao.nome)) {
    const veredito = limpo(l.agressao.veredito);
    ef.agressao = { verbo: tpl(V.agressao, { N: limpo(l.agressao.nome) }), confirmar: C.agressao, preco: "", minutos: null, linhas: [veredito || LN.abreALuta] };
  }
  if (ehObj(l.habilidade) && limpo(l.habilidade.nome)) {
    const h = l.habilidade;
    const custo = Number(h.custo) || 0, pm = Number(h.pm) || 0;
    const linhas = [];
    if (limpo(h.falta)) linhas.push(limpo(h.falta));
    else if (custo > 0) linhas.push(tpl(LN.pm, { A: pm, B: pm - custo }));
    if (limpo(h.efeito)) linhas.push(limpo(h.efeito));
    ef.habilidade = { verbo: tpl(V.habilidade, { N: limpo(h.nome) }), confirmar: C.habilidade, preco: custo > 0 ? `${custo} PM` : "", minutos: null, linhas, impedido: limpo(h.falta) };
  }
  /* 05/12 (Pacote AD): levar alguém a um SÍTIO daqui (a porta do levar dá o lugar, e não uma pessoa): o mesmo
     cartão «Ir até», com quem vem — as linhas de `quem` que quem chama pôs */
  if (ehObj(l.ausente) && !limpo(l.ausente.nome) && limpo(l.ausente.lugar)) {
    const alvo = arr(l.ausente.sitios).filter((x) => ehObj(x) && limpo(x.nome)).find((q) => mesmoNome(q.nome, l.ausente.lugar));
    if (alvo) ef.ausente = { verbo: tpl(V.ausente, { L: artigoMinusculo(alvo.nome) }), confirmar: C.ausente, preco: "", minutos: minutosDe(alvo.minutos), linhas: quemVai(l.ausente), alvo };
  }
  if (ehObj(l.ausente) && limpo(l.ausente.nome)) {
    const N = limpo(l.ausente.nome);
    let sabe = [];
    try { sabe = oQueSeSabeDaPessoa(e, N); } catch { sabe = []; }
    /* S4e: quem o sistema põe num posto (a gente da base, o figurante) — a
       leitura traz o posto, e o herói fica a saber onde a pessoa trabalha */
    if (!sabe.length && limpo(l.ausente.posto)) sabe = [{ linha: tpl(P.sabeDaPessoa.trabalha, { N, L: emLugar(limpo(l.ausente.posto)) }), lugar: limpo(l.ausente.posto), cidade: "" }];
    const aqui = limpo(e.cidadeAtual);
    const sitios = arr(l.ausente.sitios).filter((x) => ehObj(x) && limpo(x.nome));
    const daqui = sabe.find((x) => (!x.cidade || !aqui || mesmoNome(x.cidade, aqui)) && sitios.some((q) => mesmoNome(q.nome, x.lugar)));
    const alvo = daqui ? sitios.find((q) => mesmoNome(q.nome, daqui.lugar)) : null;
    ef.ausente = alvo
      ? { verbo: tpl(V.ausente, { L: artigoMinusculo(alvo.nome) }), confirmar: C.ausente, preco: "", minutos: minutosDe(alvo.minutos), linhas: [tpl(LN.ausente, { N }), ...quemVai(l.ausente), ...sabe.map((x) => x.linha)], alvo }
      : { verbo: tpl(V.ausenteSemSitio, { N }), confirmar: C.ausenteSemSitio, preco: "", minutos: null, linhas: l.ausente.desconhecido ? [tpl(LN.desconhecido, { N })] : sabe.map((x) => x.linha), semSitio: true };
  }
  if (ehObj(l.espera) && (Number(l.espera.minutos) > 0 || arr(l.espera.opcoes).length)) {
    const min = minutosDe(l.espera.minutos);
    const ate = Number.isFinite(Number(l.espera.ate)) && l.espera.ate !== null && l.espera.ate !== undefined ? Number(l.espera.ate) : null;
    /* 04/12 (Pacote S, S5): o outro pedido da frase («e sigo Hilda») fica para depois — dito no cartão, antes do
       clique (as linhas vêm prontas da leitura: a-espera-da-frase.js#oOutroPedidoDaEspera) */
    ef.espera = { verbo: ate !== null ? tpl(V.esperaAte, { H: aHoraDita(ate) }) : V.espera, confirmar: C.espera, preco: "", minutos: min,
      linhas: arr(l.espera.linhas).filter((x) => typeof x === "string" && x.trim()),
      opcoes: min ? null : arr(l.espera.opcoes).map(minutosDe).filter(Boolean) };
  }
  if (ehObj(l.pagar) && Number(l.pagar.total) > 0) {
    const total = Number(l.pagar.total), bolsa = Number(l.pagar.bolsa) || 0;
    const nomes = arr(l.pagar.itens).map((x) => (ehObj(x) && limpo(x.nome) ? `${Number(x.quantos) > 1 ? `${x.quantos} × ` : ""}${limpo(x.nome)}` : "")).filter(Boolean);
    const chega = total <= bolsa;
    ef.pagar = { verbo: nomes.length ? tpl(V.pagar, { I: nomes.join(", ") }) : tpl(V.pagarQuantia, { T: total }), confirmar: C.pagar, preco: `◉ ${total}`, minutos: null,
      linhas: [chega ? tpl(LN.pagarTotal, { B: bolsa - total }) : tpl(LN.pagarNaoChega, { B: bolsa })], impedido: chega ? "" : tpl(LN.pagarNaoChega, { B: bolsa }) };
  }
  if (ehObj(l.venda) && limpo(l.venda.item)) {
    const v = l.venda;
    const valor = Number(v.valor) || 0, bolsa = Number(v.bolsa) || 0;
    /* `rotulo`: o nome como se diz (sem o aposto); `item`, o da bolsa, é o do executor */
    ef.venda = { verbo: tpl(V.venda, { I: limpo(v.rotulo) || limpo(v.item) }), confirmar: C.venda, preco: valor > 0 ? `◉ +${valor}` : "", minutos: null,
      linhas: limpo(v.motivo) ? [limpo(v.motivo)] : [tpl(LN.venda, { N: contrair(`a ${artigoMinusculo(v.quem)}`), B: bolsa + valor })], impedido: limpo(v.motivo) };
  }
  if (ehObj(l.escambo) && limpo(l.escambo.da) && limpo(l.escambo.por)) {
    const x = l.escambo;
    ef.escambo = { verbo: tpl(V.escambo, { I: limpo(x.da), O: limpo(x.por) }), confirmar: C.escambo, preco: "", minutos: null,
      linhas: [tpl(LN.escambo, { N: limpo(x.quem).split(",")[0].trim(), I: limpo(x.da).toLowerCase(), O: limpo(x.por).toLowerCase() })] };
  }
  /* 13/12 (Pacote AM do lote da 21.ª): O QUE SAI DA MÃO SE CONFIRMA — a entrega por frase que o sistema interpretou
     (quem recebe achado pelo ofício, pelo pronome ou entre dois de mesmo nome; o item entre dois de nome próximo; a
     quantia que a bolsa calculou) ou que passa do limite: o verbo de mesa, quem recebe, o que sai, e o que fica */
  if (ehObj(l.entrega) && limpo(l.entrega.quem) && (Number(l.entrega.moedas) > 0 || arr(l.entrega.itens).length)) {
    const x = l.entrega;
    const gesto = V.entrega[x.gesto] ? x.gesto : "dar";
    const moedas = Math.max(0, Math.floor(Number(x.moedas) || 0));
    const itens = arr(x.itens).filter((i) => ehObj(i) && limpo(i.nome));
    const rotuloDoItem = (i) => `${Number(i.quantos) > 1 ? `${i.quantos} × ` : ""}${limpo(i.nome)}`;
    const I = [...(moedas ? [`◉ ${moedas}`] : []), ...itens.map(rotuloDoItem)].join(", ");
    const quem = limpo(x.quem);
    const N = contrair(`a ${artigoMinusculo(quem.split(",")[0].trim())}`);
    const comPapel = limpo(x.papel) ? tpl(LN.entregaPapel, { N: quem, P: limpo(x.papel) }) : quem;
    const linhas = [tpl(gesto === "emprestar" ? LN.entregaEmprestimo : LN.entregaQuem, { N: comPapel, I })];
    if (moedas) linhas.push(tpl(LN.pagarTotal, { B: Math.max(0, Number(x.bolsa) || 0) }));
    for (const i of itens) linhas.push(Number(i.ficam) > 0 ? tpl(LN.entregaFicam, { R: Number(i.ficam), I: limpo(i.nome) }) : tpl(LN.entregaSai, { I: limpo(i.nome) }));
    ef.entrega = { verbo: tpl(V.entrega[gesto], { I, N }), confirmar: C.entrega[gesto], preco: moedas ? `◉ ${moedas}` : "", minutos: null, linhas };
  }
  if (ehObj(l.pechincha) && limpo(l.pechincha.coisa) && Number(l.pechincha.preco) > 0) {
    const x = l.pechincha, ch = ehObj(x.chances) ? x.chances : null;
    const N = limpo(x.quem).split(",")[0].trim() || limpo(x.quem);
    const P0 = Math.floor(Number(x.preco)), O = Number(x.oferta) > 0 ? Math.floor(Number(x.oferta)) : null;
    const sinal = (b) => (Number(b) >= 0 ? "+" : "") + Number(b || 0);
    ef.pechincha = { verbo: tpl(V.pechincha, { I: limpo(x.coisa) }), confirmar: C.pechincha, preco: `◉ ${P0}`, minutos: null,
      linhas: [O ? tpl(LN.pechinchaOferta, { N, P: P0, O }) : tpl(LN.pechinchaPreco, { N, P: P0 }),
        ...(ch ? [tpl(LN.pechinchaDado, { B: sinal(ch.bonus), D: ch.dificuldade }), tpl(LN.pechinchaChance, { X: ch.baixa, G: ch.ganho, Y: ch.ofende, Z: ch.perda }), LN.pechinchaUmaVez] : [LN.pechinchaSemChance])] };
  }
  /* 08/12 (Pacote AH do lote da 21.ª, a 28.ª T13): A IDA NÃO SE PERDE PELO SONO. «Volto para a Última Brasa e durmo até
     amanhã» dava só «Dormir» — e o herói dormia onde estava. O ir que sai do turno (a estrada, a masmorra, o «Ir até» de
     quem tem sítio: o clique anda pelo mapa e o turno não corre) leva o cartão, e o sono fica para depois, dito na linha
     do outro pedido (a-porta-do-lugar.js#asLinhasDoOutroPedido: o sono é da família da espera). O passo a pé fica com o
     sono junto («Ir até… · e dormir»): o clique anda no topo do turno, e o sono escrito dorme lá, no lugar de chegada. */
  if (ef.sono && (ef.masmorra || ef.seguir || ef.viagem || ef.volta || (ef.ausente && ef.ausente.alvo))) delete ef.sono;
  /* quem não está aqui e a espera só valem sozinhos: juntos de outro ato,
     o turno é desse ato (e a frase vai inteira ao Narrador) */
  for (const so of ["ausente", "espera"]) if (ef[so] && Object.keys(ef).some((k) => k !== so)) delete ef[so];
  /* a estrada e o passo não andam juntos: quem parte não passeia antes */
  if (ef.masmorra || ef.seguir || ef.viagem || ef.volta) delete ef.passo;
  if (ef.masmorra) { delete ef.seguir; delete ef.viagem; delete ef.volta; }
  /* a meia-volta é o rumo da frase: não segue nem parte para outro lado junto */
  if (ef.volta) { delete ef.seguir; delete ef.viagem; }
  return ef;
}

const aChave = (frase) => `proposta|${sem(frase).slice(0, 80)}`;

/* ---------------- A PROPOSTA É DO SÍTIO ONDE NASCEU (S4b, 16/11) ----------------
   A prova jogada de 16/11: «Ir até Raízes · ☠ Impossível» ficou grudada na
   mesa depois de o herói viajar para OUTRO lugar. A proposta impedida não
   parte (confirmarAProposta sai cedo), e só um turno enviado a limpava — a
   viagem pelo mapa, o passo pela planta, a saída da masmorra não. A proposta
   leva agora a chave do sítio onde nasceu (a cidade, o lugar, a estrada, a
   masmorra), e o que muda o sítio leva-a embora: o que valia lá não vale aqui. */
export function chaveDoSitio(estado) {
  const e = ehObj(estado) ? estado : {};
  const s = (x) => limpo(x).toLowerCase();
  const j = ehObj(e.jornada) ? `${s(e.jornada.de)}>${s(e.jornada.para)}` : "";
  const mm = ehObj(e.masmorra) && !e.masmorra.encerrada ? s(e.masmorra.nome) : "";
  const lg = ehObj(e.lugar) ? s(e.lugar.nome) : "";
  return [s(e.cidadeAtual), lg, j, mm].join("|");
}
export function propostaAindaVale(proposta, estado) {
  if (!ehObj(proposta)) return false;
  /* a proposta de antes desta lei (sem chave) vale como sempre valeu */
  if (typeof proposta.sitio !== "string") return true;
  return proposta.sitio === chaveDoSitio(estado);
}

export function aPropostaDaFrase(leitura, estado) {
  const l = ehObj(leitura) ? leitura : {};
  const frase = limpo(l.frase);
  if (!frase || l.acorda) return null;
  const e = ehObj(estado) ? estado : {};
  const P = A_PROPOSTA_DA_FRASE;
  let ef = {};
  try { ef = osEfeitos(l, e); } catch { ef = {}; }
  const tipos = P.ordem.filter((k) => ef[k]);
  if (!tipos.length) return null;
  const [t0, ...resto] = tipos;
  const cabeca = ef[t0];
  const juntos = resto.filter((k) => !ef[k].linhaPropria);
  const junto = juntos.map((k) => tpl(P.linhas.junto, { I: ef[k].verbo.charAt(0).toLowerCase() + ef[k].verbo.slice(1) + (ef[k].preco ? ` (${ef[k].preco})` : ef[k].minutos ? ` (${aPeEmTexto(ef[k].minutos)})` : "") }));
  const linhas = [...cabeca.linhas, ...junto].filter(Boolean).slice(0, P.tetoDeLinhas);
  /* o que impede: o primeiro efeito que não pode (a bolsa, o PM) */
  const imp = tipos.map((k) => ef[k].impedido).find((x) => limpo(x)) || "";
  /* o que o App precisa para executar: o que a leitura trouxe de cada efeito */
  const dados = {};
  for (const k of tipos) if (["agressao", "habilidade", "pagar", "venda", "espera", "pechincha"].includes(k)) dados[k] = l[k];
  /* 05/12 (Pacote AD): `leva` — quem a frase leva (a porta do levar): o clique o junta antes de andar */
  if (ef.ausente && ef.ausente.alvo) dados.ausente = { nome: limpo(l.ausente.nome), alvo: ef.ausente.alvo, ...(limpo(l.ausente.leva) ? { leva: limpo(l.ausente.leva) } : {}) };
  return {
    id: aChave(frase), frase, tipo: t0, glifo: P.glifo[t0],
    verbo: cabeca.verbo, confirmar: cabeca.confirmar, preco: cabeca.preco, minutos: cabeca.minutos, linhas, efeitos: tipos,
    faz: ef.ausente && ef.ausente.semSitio ? "turno" : P.faz[t0] || "turno",
    tom: P.semVolta.includes(t0) ? "semVolta" : "convite",
    opcoes: cabeca.opcoes || null,
    /* MC8: o patamar da porta, para a tela pintar o cartão (só masmorra) */
    desafio: ef.masmorra && ef.masmorra.desafio ? { ...ef.masmorra.desafio } : null,
    impedido: imp,
    /* 04/12 (Pacote V): o passo a pé confirma no primeiro toque, com as linhas à vista (umCartaoSo) */
    direto: !imp && !juntos.length && P.umCartaoSo.includes(t0) && !(t0 === "ausente" && !(ef.ausente && ef.ausente.alvo)),
    /* 04/12 (Pacote V, V3): a partida que a porta achou por um sítio («O Touro do Rio Baixo fica em Ponto do Sul»)
       diz já no cartão fechado POR QUE a cidade é aquela — o jogador disse um sítio e o cartão fala de uma cidade */
    diz: t0 === "viagem" && ehObj(l.viagem) && l.viagem.pelaPorta ? limpo(arr(l.viagem.linhas)[0]) : "",
    dados,
    /* 05/12 (Pacote Z, Y4): o outro pedido da frase que o cartão de ir não faz ({ trecho, familia }): o clique o diz na
       tela e o veta na prosa do turno (quem confirma lê asLinhasDoOutroPedido) */
    outros: ["passo", "ausente"].includes(t0) ? arr(l.outros).filter((x) => ehObj(x) && limpo(x.trecho)) : [],
    /* S4b: o sítio onde a proposta nasceu (propostaAindaVale) */
    sitio: chaveDoSitio(e),
  };
}
