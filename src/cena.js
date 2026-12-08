/* ============================================================
   QUEM ESTÁ AQUI, E QUEM SABE O QUÊ (v9.9)

   Dois furos de coerência que quebram a imersão de formas
   parecidas — o Mestre tratando o mundo como se fosse um só
   lugar e uma só cabeça:

   1) TELETRANSPORTE. O jogador deixa um aliado em Ponte do Sul,
      viaja três dias, toca "turno do mundo" — e o sujeito aparece
      desenrolando um pergaminho com uma demanda local. Ele não
      tinha como estar ali.

   2) ONISCIÊNCIA. O jogador confidencia algo a UMA pessoa, e na
      cena seguinte outra pessoa comenta o assunto. Ninguém contou
      nada a ela. Isso é pior que um furo: ensina o jogador a não
      confiar em conversa nenhuma.

   Os dois se resolvem do mesmo jeito: o sistema sabe onde cada um
   está e o que cada um ouviu, e entrega isso pronto ao Mestre —
   junto com a proibição explícita. E lê a narrativa depois, para
   corrigir quando ele escorregar.
   ============================================================ */

/* MM8c-1: a ordem é a do registo, e só ele a sabe. MM8c-2: por importância,
   com a recência a desempatar */
import { ordemDaImportancia, ehDePassagem, normalizarRecencia, retomarContador } from "./npcs.js";

const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const norm = (s) => semAcento(s).toLowerCase().trim();

/* ONDE ESTE NOME APARECE DE FATO (v9.12) — e não como pedaço de outro.
   O gerador repete nomes: o registro tem "Doran", e o gerador de chefes criou
   "Doran Queima-Campos". Com um indexOf cru, toda aparição do chefe era lida
   como o aliado teletransportando de Ponte do Sul. Isso já era um furo; virou
   um furo CARO quando estes detectores passaram a rodar no PORTÃO, porque
   agora um falso positivo paga uma chamada de conserto e reescreve uma cena
   que estava certa. Preserva caso e comprimento para poder perguntar se a
   palavra seguinte é nome próprio. */
export function ocorrenciaDoNome(narrativa, nome) {
  const cru = semAcento(narrativa);
  const texto = cru.toLowerCase();
  const alvo = norm(nome);
  if (alvo.length < 4) return -1;
  const letra = /[a-z0-9]/;
  let i = texto.indexOf(alvo);
  while (i >= 0) {
    const antes = i > 0 ? texto[i - 1] : " ";
    const fim = i + alvo.length;
    const depois = fim < texto.length ? texto[fim] : " ";
    if (!letra.test(antes) && !letra.test(depois)) {
      const seguePropio = /^[ -][A-Z][a-zà-ÿA-Z-]{2,}/.test(cru.slice(fim, fim + 40));
      const vemDePropio = /[A-Z][a-zà-ÿ]{2,}[ -]$/.test(cru.slice(Math.max(0, i - 30), i));
      if (!seguePropio && !vemDePropio) return i;
    }
    i = texto.indexOf(alvo, i + 1);
  }
  return -1;
}

/* ---------------- MENÇÃO NÃO É PRESENÇA (v9.13) ----------------
   O erro que este bloco existe para não cometer: o bardo canta uma
   balada sobre a Loba Ferida, que está num templo a três dias daqui —
   e o sistema "corrige" o Mestre, porque leu o nome dela perto de um
   verbo de fala. Só que ninguém disse que ela ESTAVA ali. Ela foi
   citada. Citar alguém é a coisa mais comum que se faz numa taverna.

   Duas travas, nesta ordem:

   1) A FRASE, NÃO A JANELA. Antes isto lia 90 caracteres para trás e
      160 para frente, atravessando pontos finais: um "diz" da frase
      anterior colava no nome da frase seguinte. Agora o contexto para
      no ponto, no ponto e vírgula, na quebra de linha e no travessão
      de diálogo. Verbo de outra frase não é verbo deste nome.

   2) SUJEITO OU COMPLEMENTO. "Merlim entra" é presença. "uma canção
      sobre Merlim" não é: ali ele vem depois de preposição, é
      complemento do que outra pessoa está fazendo. A exceção são as
      locuções que colocam alguém ao alcance da mão ("ao lado de
      Merlim") — essas também vêm depois de preposição e são presença
      pura.

   Regra de desempate, a mesma do resto do portão: na dúvida, NÃO
   morde. Deixar passar custa o comportamento antigo; morder errado
   custa uma chamada e reescreve uma cena que estava boa. */

const CORTE = /[.!?;:\n—–]/;

/* O nome vem depois de uma locução que o coloca ao alcance do herói.
   Isto é presença, mesmo com preposição no meio. */
const LOCUCAO_DE_PRESENCA = /(ao lado de|ao lado da|junto de|junto a|junto ao|perto de|proximo de|proxima de|atras de|diante de|na frente de|em frente a|a frente de|ao pe de|na companhia de|acompanhad[oa] (de|por)|de pe (ao lado|atras|diante) de|com|entre|para|ate)\s+$/;

/* O nome vem depois de preposição: ele é COMPLEMENTO da frase, não
   sujeito dela. Quem age é outro. */
const NOME_COMPLEMENTO = /\b(sobre|acerca de|a respeito de|em nome de|em homenagem a|em memoria de|por causa de|no lugar de|em vez de|contra|sem|de|do|da|dos|das|ao|aos|as|a)\s+$/;

/* Verbos que colocam alguém AGINDO na cena. Serve tanto para dizer que
   um nome é sujeito quanto para o portão inteiro — mora aqui para que
   os quatro detectores usem exatamente a mesma régua. */
export const AGINDO_NA_CENA = /(entra|chega|aparece|surge|se aproxima|caminha ate|senta|estende|entrega|puxa|desenrola|diz|dizia|fala|falava|responde|sussurra|grita|murmura|range|ri |ri\.|sorri|cumprimenta|acena|te encontra|esta ali|esta aqui|esta parad|ao seu lado|na sua frente|se levanta|se ergue|olha para voce|encara|saca|ataca|golpeia|avanca|recua|bate|toca|abre|fecha|serve|derrama|ergue|aponta|estala|inclina)/;

/* Recorta a frase em que o nome aparece. Índices são os do texto
   normalizado sem acento e em minúscula — os mesmos que
   ocorrenciaDoNome devolve. */
export function contextoDoNome(narrativa, pos, nome) {
  const base = semAcento(narrativa).toLowerCase();
  const len = norm(nome).length;
  if (pos < 0) return { frase: "", antes: "", depois: "", mencao: false };
  let ini = 0;
  for (let i = pos - 1; i >= 0; i--) if (CORTE.test(base[i])) { ini = i + 1; break; }
  let fim = base.length;
  for (let i = pos + len; i < base.length; i++) if (CORTE.test(base[i])) { fim = i; break; }
  const antes = base.slice(ini, pos);
  const depois = base.slice(pos + len, fim);
  const frase = base.slice(ini, fim);
  /* menção: preposição colada no nome, sem locução de presença. A única
     saída é ele retomar a frase como sujeito de uma relativa — "de
     Merlim, QUE entra na sala". Sem o "que", o verbo seguinte é do
     outro substantivo: em "a espada de Merlim está ali", quem está ali
     é a espada. */
  let mencao = false;
  if (!LOCUCAO_DE_PRESENCA.test(antes) && NOME_COMPLEMENTO.test(antes)) {
    const relativa = new RegExp(`^\\s*,?\\s*(que|quem|o qual|a qual)\\s+(${AGINDO_NA_CENA.source})`);
    mencao = !relativa.test(depois);
  }
  return { frase, antes, depois, mencao };
}

/* ---------------- ONDE CADA UM ESTÁ ---------------- */

/* Distância em dias entre duas cidades, pela malha de rotas do mapa.
   Sem rota conhecida, estima pela distância no mapa. */
export function diasEntre(mapa, de, para) {
  if (!de || !para || norm(de) === norm(para)) return 0;
  const rotas = (mapa && mapa.rotas) || [];
  const direta = rotas.find((r) =>
    (norm(r.de) === norm(de) && norm(r.para) === norm(para)) ||
    (norm(r.de) === norm(para) && norm(r.para) === norm(de)));
  if (direta && direta.dias) return Math.max(1, Math.round(direta.dias));
  const cs = (mapa && mapa.cidades) || [];
  const a = cs.find((c) => norm(c.nome) === norm(de));
  const b = cs.find((c) => norm(c.nome) === norm(para));
  if (a && b) {
    const d = Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
    /* continentes diferentes custam travessia */
    const mar = a.continente && b.continente && a.continente !== b.continente ? 6 : 0;
    return Math.max(1, Math.round(d / 6) + mar);
  }
  return 3;   // desconhecido: longe o bastante para exigir explicação
}

/* Onde o registro diz que a pessoa está. `local` é texto livre do Mestre;
   se bater com uma cidade do mapa, vira posição de verdade.

   QUANDO NÃO BATE (v9.99): antes isto devolvia o texto cru — "atrás do
   balcão da Taverna", "na forja" — como se fosse a cidade. Esse texto
   nunca é igual a `cidadeAtual`, então todo NPC registrado com um local
   descritivo (em vez do nome exato da cidade) caía para sempre no balde
   LONGE em elencoDaCena, mesmo sentado à mesa na cena atual. O cão de
   guarda de teletransporte então mordia toda aparição dele — "se
   aproxima", "senta" — e o portão entrava num looping: reescreve para
   tirar o NPC, o Mestre bota de volta porque é o ponto da cena, o cão
   de guarda morde de novo. Mesma regra do resto do arquivo: na dúvida,
   NÃO morde — devolve "", que vira "paradeiro não registrado" (presente),
   não "longe". */
export function cidadeDe(npc, mapa) {
  const bruto = (npc && (npc.cidade || npc.local)) || "";
  if (!bruto) return "";
  const cs = (mapa && mapa.cidades) || [];
  const achou = cs.find((c) => norm(bruto).includes(norm(c.nome)));
  return achou ? achou.nome : "";
}

/* ---------------- QUEM DESCE (Fase MM, MM14 · item 9) ----------------
   A sessão de prova (mm11-sessao.md, T20-T26) viu Teodoro, Isolina e
   Branca dentro da masmorra do galpão, a reagir a cada golpe, sem estarem
   no grupo. A causa era esta função: ela decidia quem está AQUI só pela
   CIDADE — "vive em Foz do Meio" é presente em Foz do Meio —, e uma
   masmorra aberta dentro da cidade não muda a cidade. Quem não tem
   paradeiro ("paradeiro não registrado") era presente em qualquer lugar,
   masmorra incluída. E tudo o que lê o `aqui` herdava o erro: as linhas A
   GENTE do Intérprete (`pessoasDaCena`), o fio da principal (MM13) e o
   PRESENTES do rodapé.

   A regra de mesa: quem está aqui é quem está no lugar onde a heroína
   está. Numa masmorra aberta, isso é o GRUPO e quem a ficha diz que está
   NA masmorra (`local` com o nome dela) — e mais ninguém. A gente da
   cidade, e quem não tem paradeiro, fica LÁ FORA: vai para o `longe`
   com `dias: 0` e `laFora` (o nome da masmorra), que é o balde que o
   Narrador já sabe ler como "não aparece nesta cena". Uma citação do
   Mestre (`emCena`) protege do teto quem JÁ está aqui; nunca traz para
   dentro quem está fora — o `emCena` não é lido neste ponto.

   Sem `masmorra` (ou com ela encerrada) a função é a de sempre, byte a
   byte: é o que deixa intocados os chamadores que não a passam.

   `nomeMinimo`: um nome de masmorra mais curto que isto casaria com
   pedaço de qualquer `local` ("Ur" dentro de "Rua do Ouro"), e ninguém
   entraria por engano — fica lá fora quem não se sabe que está dentro. */
export const QUEM_DESCE = { nomeMinimo: 3 };
export function masmorraAberta(masmorra) {
  if (!masmorra || typeof masmorra !== "object" || masmorra.encerrada) return "";
  return String(masmorra.nome || "").trim();
}

/* O motivo de quem o registo não sabe onde está. É PRESENTE por omissão
   (a regra de sempre, logo acima) — e por isso quem lê o `aqui` precisa de
   saber distinguir "vive aqui" de "ninguém escreveu onde vive": a história
   (o núcleo, a espinha) pode saber o que o registo não sabe, e o seu
   `longeDaHistoria` (nucleo.js) só cede ao registo que SABE (13/10). */
export const QUEM_ESTA_AQUI = { semParadeiro: "paradeiro não registrado" };

/* Quem não entra em cena em lado nenhum: o morto, e (29/10, o boato que se
   confirma) a pessoa que o boato inventou e que «nunca existiu»
   (boatos.js#BOATO.nuncaExistiu). Ela fica no registo — é o rasto de quem
   mentiu —, mas o elenco não a põe em cena. Minúsculas e sem acento. */
export const FORA_DE_CENA = Object.freeze(["morto", "nunca existiu"]);

/* O SÍTIO SABE A CIDADE (04/12, Pacote U do lote da 21.ª, a 25.ª sessão, V7). Orin, o moço do Punhal Magro de
   Rio escura, apareceu «em cena» na estrada, em Casa clara e em Ponto do Sul — seis turnos e três cidades; o
   ouvido respondia «Orin (aqui)». O registo dele dizia «local: O Punhal Magro» (o sítio, sem a cidade), e
   cidadeDe não acha cidade num nome de sítio: devolvia "", que é «paradeiro não registrado» — presente em
   QUALQUER lugar. A cidade de um sítio, porém, o sistema sabe: os sítios de cada cidade saem da semente
   (lugar.js, locaisDaCidade). Quem chama passa «sitios» ([{ nome, cidade }], os sítios das cidades que o
   herói conhece, a de agora incluída), e o registo que nomeia um sítio de OUTRA cidade — e nenhum desta —
   está nessa cidade. Sem «sitios», a regra de sempre, byte a byte. «minimo»: um nome de sítio mais curto
   que isto casaria com pedaço de qualquer local. */
export const O_SITIO_SABE_A_CIDADE = Object.freeze({ minimo: 4 });
const semArtigoN = (s) => norm(s).replace(/^(o|a|os|as)\s+/, "");
/* 08/12 (Pacote AI do lote da 21.ª, a 29.ª, AI2): O LUGAR DA QUEST SABE A CIDADE DE QUEM ELA DEIXOU LÁ. A fera da
   primeira quest da Torre ficou no registo com «local: Balcão do Degrau» — o nome da feira, que a Torre repete em
   TODO andar. No Andar 2 havia um Balcão do Degrau também, a régua de cima empatava (o sítio é também daqui), e a
   fera passava a «paradeiro não registrado»: presente no andar de cima. A quest, porém, sabe onde a deixou: o sítio
   que ela nomeia é o de uma cidade só. A entrada de «sitios» que traz `quem` ([nome]: a gente que a quest liga a esse
   sítio, quem-esta-aqui.js#osLugaresDaGenteDaQuest) decide antes do empate, e só para essa gente. */
export function cidadeDoSitio(npc, sitios, cidadeAtual) {
  const lista = Array.isArray(sitios) ? sitios : [];
  if (!lista.length) return "";
  const local = norm(npc && (npc.local || npc.cidade));
  if (!local) return "";
  const nomeia = (x) => { const n = semArtigoN(x && x.nome); return n.length >= O_SITIO_SABE_A_CIDADE.minimo && local.includes(n); };
  const nomeNpc = norm(npc && npc.nome);
  const daQuest = nomeNpc ? lista.filter((x) => x && typeof x === "object" && x.cidade && Array.isArray(x.quem) && x.quem.some((q) => norm(q) === nomeNpc) && nomeia(x)) : [];
  const cidadesDaQuest = [...new Set(daQuest.map((x) => String(x.cidade)))];
  if (cidadesDaQuest.length === 1) return cidadesDaQuest[0];
  /* a entrada da quest só fala da gente dela: para os outros, a régua de sempre, byte a byte */
  const achados = lista.filter((x) => x && typeof x === "object" && x.cidade && !Array.isArray(x.quem) && nomeia(x));
  if (!achados.length || achados.some((x) => norm(x.cidade) === norm(cidadeAtual))) return "";
  const cidades = [...new Set(achados.map((x) => String(x.cidade)))];
  return cidades.length === 1 ? cidades[0] : "";
}

/* Quem plausivelmente está na cena, e quem está longe (com a conta feita). */
export function elencoDaCena(npcs, cidadeAtual, mapa, opcoes = {}) {
  const o = opcoes && typeof opcoes === "object" ? opcoes : {};
  const comGrupo = Array.isArray(o.comGrupo) ? o.comGrupo : [];
  const mm = masmorraAberta(o.masmorra);
  const lista = Object.values(npcs || {}).filter((n) => n && n.nome);
  const noGrupo = new Set(comGrupo.map((g) => norm(g && g.nome)));
  const aqui = [], longe = [];
  for (const n of lista) {
    if (FORA_DE_CENA.some((s) => (n.status || "").toLowerCase().includes(s))) continue;
    /* quem viaja com você está sempre onde você está */
    if (noGrupo.has(norm(n.nome))) { aqui.push({ ...n, motivo: "viaja com você" }); continue; }
    if (mm) {
      /* MM14 · 9: numa masmorra, só o que ela tem */
      const onde0 = cidadeDe(n, mapa) || cidadeDoSitio(n, o.sitios, cidadeAtual);
      const ficha = norm(n.local || n.cidade || "");
      if (norm(mm).length >= QUEM_DESCE.nomeMinimo && ficha.includes(norm(mm))) { aqui.push({ ...n, motivo: `está em ${mm}` }); continue; }
      if (onde0 && norm(onde0) !== norm(cidadeAtual)) { longe.push({ ...n, onde: onde0, dias: diasEntre(mapa, onde0, cidadeAtual) }); continue; }
      longe.push({ ...n, onde: onde0 || "", dias: 0, laFora: mm });
      continue;
    }
    const onde = cidadeDe(n, mapa) || cidadeDoSitio(n, o.sitios, cidadeAtual);
    if (!onde) { aqui.push({ ...n, motivo: QUEM_ESTA_AQUI.semParadeiro }); continue; }
    if (norm(onde) === norm(cidadeAtual)) { aqui.push({ ...n, motivo: `vive em ${onde}` }); continue; }
    longe.push({ ...n, onde, dias: diasEntre(mapa, onde, cidadeAtual) });
  }
  return { aqui, longe };
}

/* A ficção já explicou como aquele nome chegou até aqui sem o corpo junto. */
const EXPLICADO_DE_LONGE = /(carta|missiva|pergaminho selado|mensageiro|pombo|recado|bilhete|lembr|sonh|pensa|visao|falou uma vez|dias atras|de longe|cant|canc|balada|verso|poema|hino|historia de|lenda de|rumor|boato|dizem que|contam que|ouviu falar|se diz)/;

/* O cão de guarda: o Mestre pôs em cena alguém que está a dias daqui? */
export function detectarForaDeLugar(narrativa, npcs, cidadeAtual, mapa, { comGrupo = [] } = {}) {
  const texto = norm(narrativa);
  if (!texto) return [];
  const { longe } = elencoDaCena(npcs, cidadeAtual, mapa, { comGrupo });
  const achados = [];
  for (const n of longe) {
    const pos = ocorrenciaDoNome(narrativa, n.nome);
    if (pos < 0) continue;
    const { frase, mencao } = contextoDoNome(narrativa, pos, n.nome);
    if (mencao) continue;                      // "uma canção sobre ela" não a traz para a taverna
    if (!AGINDO_NA_CENA.test(frase)) continue; // sem verbo de ação na MESMA frase, é só o nome no ar
    if (EXPLICADO_DE_LONGE.test(frase)) continue;
    achados.push(n);
  }
  return achados;
}

export function notaForaDeLugar(achados, cidadeAtual) {
  if (!achados.length) return "";
  const l = achados.map((n) => `${n.nome} (que está em ${n.onde}, a ${n.dias} dia${n.dias > 1 ? "s" : ""} daqui)`).join("; ");
  return `[CORREÇÃO DO SISTEMA — QUEM ESTÁ ONDE] Você colocou em cena ${l}, mas essa pessoa NÃO está em ${cidadeAtual} e não teve tempo de chegar. Refaça mentalmente: ou não é ela (é outra pessoa da cidade), ou o que chegou foi um recado/carta — nunca o corpo dela. A partir de agora, só ponha em cena quem o sistema listou como PRESENTE, ou alguém que tenha viajado com motivo e tempo para isso.`;
}

/* ---------------- QUEM SABE O QUÊ ----------------
   Toda confidência do jogador vira registro: assunto + quem ouviu. */
export function garantirConfidencias(c) {
  return Array.isArray(c) ? c.filter((x) => x && x.assunto) : [];
}

export function registrarConfidencia(confidencias, { assunto, ouvintes = [], dia = 0, exclusivo = true }) {
  const a = String(assunto || "").trim();
  if (!a) return garantirConfidencias(confidencias);
  const lista = garantirConfidencias(confidencias);
  const ja = lista.find((x) => norm(x.assunto) === norm(a));
  if (ja) {
    const novos = new Set([...(ja.ouvintes || []), ...ouvintes]);
    return lista.map((x) => (x === ja ? { ...x, ouvintes: [...novos] } : x));
  }
  return [...lista, { assunto: a, ouvintes: [...new Set(ouvintes)], dia, exclusivo }].slice(-24);
}

export function sabeDoAssunto(confidencia, nome) {
  return (confidencia.ouvintes || []).some((o) => norm(o) === norm(nome));
}

/* O outro cão de guarda: alguém falou de um assunto que só outra pessoa ouviu. */
export function detectarVazamento(narrativa, confidencias, npcsPresentes = []) {
  const texto = norm(narrativa);
  if (!texto) return [];
  const out = [];
  for (const c of garantirConfidencias(confidencias)) {
    if (!c.exclusivo) continue;
    const chave = norm(c.assunto);
    if (chave.length < 6 || !texto.includes(chave)) continue;
    /* quem está falando disso? procura um nome de presente perto da menção */
    const pos = texto.indexOf(chave);
    /* a janela sai do texto COM caso preservado — é o que deixa ocorrenciaDoNome
       distinguir "Doran" de "Doran Queima-Campos" também aqui */
    const janela = semAcento(narrativa).slice(Math.max(0, pos - 160), pos + 60);
    const falante = npcsPresentes.find((n) => ocorrenciaDoNome(janela, n.nome) >= 0);
    if (!falante) continue;
    if (sabeDoAssunto(c, falante.nome)) continue;
    out.push({ assunto: c.assunto, quem: falante.nome, sabiam: c.ouvintes });
  }
  return out;
}

export function notaVazamento(vazamentos) {
  if (!vazamentos.length) return "";
  const l = vazamentos.map((v) => `${v.quem} falou de "${v.assunto}", que eu contei só para ${v.sabiam.join(", ") || "uma pessoa"}`).join("; ");
  return `[CORREÇÃO DO SISTEMA — QUEM SABE O QUÊ] ${l}. Não há como essa pessoa saber disso: ninguém contou. Trate como se ela NÃO soubesse. Informação viaja por boca, carta ou espião — e quando viajar, tem que ser mostrado em cena, com quem contou e por quê. Nunca faça um personagem simplesmente saber o que o jogador disse a outro.`;
}

/* ---------------- O TETO DO QUEM (Fase MM, MM8c-1) ----------------
   As duas listas deste bloco eram o registo INTEIRO, em todo turno: numa
   campanha de 200 turnos com 107 pessoas, 6 mil caracteres só de nomes
   (medido no estudo da MM8). Agora cada uma tem teto de pessoas e de
   caracteres, e quem não cabe sai pela ordem do registo — desde a MM8c-2
   a IMPORTÂNCIA (`ordemDaImportancia`: grupo, laço, relação, elenco),
   com a recência a desempatar, a mesma das PESSOAS CONHECIDAS.

   Quem VIAJA COMIGO e quem a cena diz que está AQUI (`emCena`) nunca saem
   do "aqui", nem que passem do teto: tirar do texto quem está sentado à
   mesa seria mandar o Narrador narrar uma mesa vazia.

   Só o TEXTO tem teto. `elencoDaCena` continua a devolver toda a gente,
   e o cão de guarda (`detectarForaDeLugar`) continua a morder quem está
   longe e não foi listado — cortar a linha não solta ninguém.

   `+N` no fim diz que a lista é parcial: sem ele, o Narrador leria "estes
   são todos" e trataria quem ficou de fora como quem não existe. */
export const TETO_DO_QUEM = {
  aqui: { pessoas: 12, chars: 700 },
  longe: { pessoas: 8, chars: 600 },
};

function comTeto(itens, teto, texto, protegido = () => false) {
  const out = [];
  let gasto = 0, fora = 0, livres = 0;
  for (const n of itens) {
    const l = texto(n);
    if (protegido(n)) { out.push(l); gasto += l.length + 3; continue; }
    if (livres >= teto.pessoas || gasto + l.length + 3 > teto.chars) { fora++; continue; }
    out.push(l); gasto += l.length + 3; livres++;
  }
  return { linhas: out, fora };
}

/* ---------------- O LUGAR NÃO É A CENA (12.ª sessão, 19/10) ----------------
   "Ivarr Sombravinda, Greta, Yorick, Sigrun, Jarl, Rowena Rompe-Escudos,
   Rhogar, Ylva Mão-Torta, Ondine" — nove nomes do registo, sem verbo, a
   dançar e a cochichar na taverna de T4 a T14, e "Magnus o Exilado cospe
   sangue na pedra" dentro da mina. A causa estava nesta linha: na cidade,
   PRESENTES era toda a gente que o registo diz viver em Ponte Rasa (e quem
   não tem paradeiro escrito), doze nomes "(vive em Ponte Rasa)" sob "QUEM
   ESTÁ EM CENA (do sistema — obedeça)". O Mestre obedeceu: pôs a cidade
   inteira à mesa. O lugar não é a cena. PRESENTES passa a ser quem está
   NESTA cena — o grupo, quem a narração das duas últimas respostas já pôs
   aqui (`emCena`), quem a ficha diz estar neste prédio (`lugar`) — e a
   lista FECHA ("e mais ninguém do registro"), na cidade e na masmorra:
   foi a lista aberta que deixou Magnus descer à mina, onde o LONGE não o
   punha (de passagem, ou fora do teto). Quem vive cá e não está na cena
   vai para NA CIDADE, só com o nome — pode ser chamado, não está sentado.
   O pior caso não sobe: as duas linhas e o fecho cabem no teto do `aqui`
   (TETO_DO_QUEM), e o nome sem "(vive em X)" é mais curto do que era. */
export const LUGAR_NAO_E_CENA = {
  fecho: " — e mais ninguém do registro",
  naCidade: "- NA CIDADE (vivem em {cidade}; NÃO estão nesta cena — só entram se o jogador os procurar ou a cena os chamar): ",
  /* 03/12 (Pacote J, 22.ª sessão): NA ESTRADA o registo ainda guarda a
     cidade de partida, e o bloco dizia «PRESENTES em Rio valente: … Wystan
     (vive em Rio valente)» com o herói a meio do trecho — um paradeiro que o
     próprio sistema afirmava e era falso, e a cidade inteira listada em NA
     CIDADE, convidando a praça para a vala. Na estrada, PRESENTES é o
     trecho, e só quem anda com o herói ou quem a cena já pôs ali (o mercador
     da carroça, o capanga citado); quem vive na cidade de partida ficou nela. */
  naEstrada: "na estrada ({trecho})",
  /* e NA LUTA (onde for) a linha NA CIDADE cala: ela diz quem pode ser
     CHAMADO, e no meio de um golpe ninguém é chamado — a lista de PRESENTES
     fecha («e mais ninguém do registro») e é ela o veto. Volta ao fim da luta. */
  calaNaLuta: true,
  /* o prédio com menos letras do que isto casaria com pedaço de qualquer
     `local`; e o prédio que é a própria cidade não é prédio */
  lugarMinimo: 4,
  /* 05/12 (Pacote AA do lote da 21.ª, a 26.ª, Y5): UMA LISTA DE PRESENTES. Com `presentes` (a lista que a tela usa
     para «Em cena», quem-esta-aqui.js#osPresentesDaCena), PRESENTES é ela e só ela — o grupo, quem a tela mostra
     (do registo ou não: a pessoa do passo, quem atende o sítio) —, e não mais o prédio do `local` nem o nome que a
     narração citou: «PRESENTES em Forte valente: Quilla · Loras — e mais ninguém do registro» saía com Astrid à
     vista e a falar no DE FATO. E quando a pauta do turno já traz a mesma lista inteira («aqui estão só: …», o
     veto da cena), o bloco não a repete: aponta para ela (`naPauta`). Dois blocos que dizem o mesmo, um sai. */
  naPauta: "os de «aqui estão só», na pauta",
  /* o pedaço da pauta com a lista, e o sinal de que ela foi cortada pelo teto (aí o bloco diz a lista inteira) */
  listaDaPauta: /aqui estão só: ([^;\n]*)/,
  cortada: "…",
};
const encherCidade = (s, cidade) => s.replace("{cidade}", String(cidade || "").trim() || "esta cidade");

/* ---------------- O QUE O MESTRE RECEBE ---------------- */
/* ONDA 2 DO CUSTO (13/10): `naPauta` — quem a pauta deste turno já veta no
   NÃO PODE ("X está em Y, a 4 h daqui — não entra nesta cena", geografo.js)
   não se repete no LONGE. Era a mesma pessoa dita três vezes no mesmo pedido
   (as PESSOAS CONHECIDAS com o lugar, o LONGE e o veto), e às vezes com dois
   tempos diferentes ("a 1 dia" aqui, "a 4 h" na pauta). O veto fica, que
   vetos nunca saem; o LONGE fica com quem a pauta não disse. */
export function resumoCenaPrompt(npcs, cidadeAtual, mapa, { comGrupo = [], confidencias = [], emCena = [], elenco = [], missao = [], vistos = null, masmorra = null, naPauta = [], lugar = null, estrada = null, luta = false, presentes = null, pauta = "" } = {}) {
  /* MM14 · 9: numa masmorra aberta, PRESENTES é a masmorra, e a gente da
     cidade vai para o LONGE, com o mesmo teto dele (o pior caso não sobe) */
  const mm = masmorraAberta(masmorra);
  const { aqui: aqui0, longe: longe0 } = elencoDaCena(npcs, cidadeAtual, mapa, { comGrupo, masmorra });
  /* Pacote AA (Y5): a lista que a tela usa para «Em cena» — quem está nela está em PRESENTES, do registo ou não */
  const daTela = Array.isArray(presentes) ? presentes.filter((p) => p && typeof p === "object" && String(p.nome || "").trim()) : null;
  const naTela = new Set((daTela || []).map((p) => norm(p.nome)));
  /* quem anda comigo e o registro não tem não abre o bloco sozinho (como antes): o grupo já vai na ficha */
  const doGrupo0 = new Set((comGrupo || []).map((g) => norm(g && g.nome)));
  if (!aqui0.length && !longe0.length && !(daTela && daTela.some((p) => !doGrupo0.has(norm(p.nome))))) return "";
  /* a ordem do registo: quem importa primeiro, a recência desempata */
  const ordem = new Map(ordemDaImportancia(npcs, { grupo: comGrupo, elenco }).map((n, i) => [norm(n.nome), i]));
  const rank = (n) => (ordem.has(norm(n.nome)) ? ordem.get(norm(n.nome)) : Infinity);
  const noGrupo = new Set((comGrupo || []).map((g) => norm(g && g.nome)));
  const naCena = new Set((Array.isArray(emCena) ? emCena : []).map((x) => norm(x && typeof x === "object" ? x.nome : x)).filter(Boolean));
  /* e quem o veto da cena da MESMA pauta diz que está («aqui estão só: …», a conta única de quem-esta-aqui.js): na
     bancada, «Eira a Silenciosa (passante)» estava na lista da pauta e o bloco a mandava para NA CIDADE. A régua é a
     do veto, pelo nome inteiro do registo (o nome com vírgula, «Ingrid da Foz, o Último Paladino», não se parte) */
  const listaDoVeto = typeof pauta === "string" ? norm((pauta.match(LUGAR_NAO_E_CENA.listaDaPauta) || [])[1] || "") : "";
  const noVeto = (nome) => { const k = norm(nome).trim(); if (!listaDoVeto || k.length < LUGAR_NAO_E_CENA.lugarMinimo) return false; const i = listaDoVeto.indexOf(k); const fim = listaDoVeto[i + k.length]; return i >= 0 && (i === 0 || !/[a-z0-9]/.test(listaDoVeto[i - 1])) && (fim === undefined || !/[a-z0-9]/.test(fim)); };
  const protegido = (n) => noGrupo.has(norm(n.nome)) || (daTela ? naTela.has(norm(n.nome)) : naCena.has(norm(n.nome))) || noVeto(n.nome);
  /* quem anda comigo primeiro, depois quem a cena põe aqui, depois o resto por importância */
  const peso = (n) => (noGrupo.has(norm(n.nome)) ? 0 : protegido(n) ? 1 : 2);
  const aqui = [...aqui0].sort((a, b) => peso(a) - peso(b) || rank(a) - rank(b));
  /* MM8d: quem está longe e é de passagem (sem laço, sem relação, sem
     segredo, fora do elenco, do grupo e das missões) não entra no LONGE —
     nem conta no +N, porque não é gente que a cena possa pedir */
  const agora = retomarContador(normalizarRecencia(npcs && typeof npcs === "object" ? npcs : {}) || {});
  /* MM8e: e quem o herói viu em dias diferentes (`vistos`) voltou a ele */
  const contexto = { grupo: comGrupo, elenco, emCena, missao, vistos };
  const vetados = new Set((Array.isArray(naPauta) ? naPauta : []).map((x) => norm(x)).filter(Boolean));
  const longe = longe0.filter((n) => !ehDePassagem(n, contexto, agora) && !vetados.has(norm(n.nome))).sort((a, b) => rank(a) - rank(b));
  /* 12.ª sessão: na cidade, PRESENTES é só quem está na cena (o grupo, quem
     a narração já pôs aqui, quem a ficha diz estar neste prédio); o resto
     de quem vive cá vai para NA CIDADE, só com o nome (LUGAR_NAO_E_CENA) */
  const P = LUGAR_NAO_E_CENA;
  const lugares = (Array.isArray(lugar) ? lugar : [lugar]).map((x) => norm(String(x || "")).replace(/^(o|a|os|as) /, "").trim()).filter((x) => x.length >= P.lugarMinimo && x !== norm(String(cidadeAtual || "")).trim());
  const noPredio = (n) => { const l = norm(n.local || ""); return lugares.some((x) => l.includes(x)); };
  const trecho = !mm && typeof estrada === "string" && estrada.trim() ? estrada.trim() : "";
  /* com a lista da tela, o prédio do `local` não põe ninguém à mesa: a tela é que diz quem está (Y5) */
  const naMesa = (n) => !!mm || protegido(n) || (!daTela && !trecho && noPredio(n));
  const ta = comTeto(aqui.filter(naMesa), { ...TETO_DO_QUEM.aqui, chars: TETO_DO_QUEM.aqui.chars - P.fecho.length }, (n) => `${n.nome} (${n.motivo})`, protegido);
  /* quem a tela mostra e o registo não tem (a pessoa do passo da base, quem atende o sítio): entra com o papel */
  const doRegisto = new Set(aqui.filter(naMesa).map((n) => norm(n.nome)));
  for (const p of daTela || []) if (!doRegisto.has(norm(p.nome)) && !noGrupo.has(norm(p.nome))) ta.linhas.push(`${String(p.nome).trim()}${String(p.papel || "").trim() ? ` (${String(p.papel).trim()})` : ""}`);
  const daCidade = trecho || (luta === true && P.calaNaLuta) ? [] : aqui.filter((n) => !naMesa(n));
  const gastoAqui = ta.linhas.reduce((a, l) => a + l.length + 3, 0);
  const cabeca = encherCidade(P.naCidade, cidadeAtual);
  const tc = daCidade.length
    ? comTeto(daCidade, { pessoas: Math.max(0, TETO_DO_QUEM.aqui.pessoas - ta.linhas.length), chars: TETO_DO_QUEM.aqui.chars - P.fecho.length - gastoAqui - cabeca.length }, (n) => n.nome)
    : { linhas: [], fora: 0 };
  const tl = comTeto(longe, TETO_DO_QUEM.longe, (n) => (n.laFora ? `${n.nome} ficou fora de ${n.laFora}` : `${n.nome} está em ${n.onde}, a ${n.dias} dia${n.dias > 1 ? "s" : ""} daqui`));
  /* a lista fechada: sem +N, quem não está nela não está na cena */
  /* a pauta já diz a lista inteira (o veto da cena, sem corte): o bloco aponta para ela (Y5: um dos dois sai) */
  const listaP = daTela && typeof pauta === "string" ? (pauta.match(P.listaDaPauta) || [])[1] || "" : "";
  const nomesAqui = [...(daTela || []).map((p) => p.nome), ...aqui.filter((n) => noGrupo.has(norm(n.nome))).map((n) => n.nome)];
  const pautaCobre = !!listaP && !listaP.includes(P.cortada) && !ta.fora && nomesAqui.length > 0 && nomesAqui.every((n) => norm(listaP).includes(norm(n)));
  const linhaAqui = pautaCobre ? `${P.naPauta}${P.fecho}` : ta.linhas.length ? `${ta.linhas.join(" · ")}${ta.fora ? ` · +${ta.fora}` : P.fecho}` : "ninguém do registro";
  const linhaCidade = tc.linhas.length ? `${cabeca}${tc.linhas.join(" · ")}${daCidade.length > tc.linhas.length ? ` · +${daCidade.length - tc.linhas.length}` : ""}.\n` : "";
  const linhaLonge = tl.linhas.length ? `${tl.linhas.join(" · ")}${tl.fora ? ` · +${tl.fora}` : ""}` : "";
  const segredos = garantirConfidencias(confidencias).filter((c) => c.exclusivo && (c.ouvintes || []).length);
  const linhaSegredo = segredos.length
    ? segredos.map((c) => `"${c.assunto}" — sabem disso: ${c.ouvintes.join(", ")}`).join(" · ")
    : "";
  return `QUEM ESTÁ EM CENA (do sistema — obedeça):
- PRESENTES ${trecho ? P.naEstrada.replace("{trecho}", trecho) : `em ${mm || cidadeAtual || "onde estou"}`}: ${linhaAqui}.
${linhaCidade}${linhaLonge ? `- LONGE (NÃO podem aparecer nesta cena; no máximo mandam carta ou recado, e mesmo assim só se fizer sentido): ${linhaLonge}.\n` : ""}${linhaSegredo ? `- O QUE FOI DITO EM PARTICULAR (só estas pessoas sabem — ninguém mais pode mencionar, nem de leve): ${linhaSegredo}.\n` : ""}`;
}

export const CENA_PROMPT = `PRESENÇA E CONHECIMENTO (v9.9 — duas regras duras):
- QUEM ESTÁ LONGE ESTÁ LONGE. O envelope traz a lista de quem está PRESENTE e de quem está a dias de viagem. Não coloque em cena alguém da lista "LONGE" — nem para entregar um pergaminho, nem para dar uma missão, nem "por acaso". Se essa pessoa precisa se comunicar, use carta, mensageiro ou boato, e diga quantos dias a notícia levou. Se ela precisa mesmo aparecer, isso é uma VIAGEM dela: mostre o motivo e o custo, e só na cena seguinte.
- NINGUÉM SABE O QUE NÃO OUVIU. O que o jogador contou a uma pessoa não é conhecimento público. O envelope lista o que foi dito em particular e para quem. Nenhum outro personagem pode mencionar, insinuar ou reagir a isso. Se a informação precisa circular, mostre COMO circulou (alguém contou, alguém escutou atrás da porta, uma carta foi interceptada) — em cena, não de graça.
- Isto vale inclusive para aliados leais e para quem "adivinharia": deduzir é permitido, saber não.`;
