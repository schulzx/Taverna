/* ============================================================
   O RESOLVER DE LUGARES (v9.57) — "aquela cidade onde o rei mora"

   O jogo já sabia levar o herói a um lugar cujo NOME ele escrevesse:
   `lugarPedido` (v9.55) casa a taverna dentro da cidade, e
   `detectarPartida` casa a cidade no mapa. Os dois exigem o nome.

   Mas ninguém joga assim o tempo todo. Joga-se dizendo "vamos para a
   capital", "quero ir ao porto do norte", "voltamos para a cidade onde
   está a guilda". São descrições, não nomes — e o jogo respondia a elas
   com silêncio: nada acontecia, e o Mestre inventava um destino.

   Aqui a descrição vira lugar. O sistema procura em tudo o que ele
   próprio gerou — nome, porte, região, continente, bioma, facção,
   domínio, o que já foi visitado — e devolve UMA de três coisas:

     ACHEI      um só candidato: vai.
     AMBÍGUO    mais de um: o SISTEMA pergunta, com as opções numeradas.
     NADA       nenhum: o SISTEMA pergunta, e diz o que ele conhece.

   A DECISÃO QUE IMPORTA: quem pergunta é o sistema, não o Mestre. Se o
   Mestre desambiguasse, ele escolheria — e escolher destino é do
   jogador. E se ele apenas perguntasse na prosa, a resposta voltaria
   como texto livre para ser interpretada de novo, o que é o mesmo
   problema um turno depois.

   NA DÚVIDA, NÃO MOVE. Um resolver que chuta teleporta o herói para o
   lugar errado, e isso custa uma sessão. Preferir perguntar é sempre
   mais barato do que preferir adivinhar.
   ============================================================ */

import { NAO_E_PARTIDA, cidadeEhDestino } from "./rastro.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/* ---------------- O DESTINO MORA NA ORAÇÃO DO VERBO (MM-C · 7.ª sessão, M50) ----------------
   O resolver procurava o destino no PERÍODO INTEIRO. Na 7.ª sessão de
   prova: "Digo a Jaco que não vou confiar em ninguém aqui. Depois me volto
   para Lia e aponto a pena queimada na mão dela: o verso que você cantou e
   essa pena no seu caderno vêm do mesmo lugar." — o "volto para" passou a
   régua de querer ir do App, e o resolver achou Sul Molhado porque "O
   Peixe Cego" (do cânone) tem por tipo "lugar", e a frase dizia "do mesmo
   LUGAR", noutra oração. Resultado: "🧭 Entendi … como Sul Molhado", uma
   viagem que ninguém pediu, uma missão paga.
   Três regras, uma tabela:
     1) quando a frase tem o verbo de querer ir (`verbo`, a mesma régua do
        App), só as orações que o trazem dão destino — o resto da frase é
        outra coisa;
     2) a oração que é virar-se para alguém (`NAO_E_PARTIDA`, rastro.js)
        não dá destino nenhum; se só havia essa, devolve `naoParte`, e quem
        chama segue a cascata sem envelope de destino;
     3) os termos do cânone que são CLASSE e não nome (`genericos`) não
        apontam cidade, e os outros casam por palavra inteira.
   Sem verbo nenhum (quem chama com a descrição pura), a frase inteira,
   como sempre. */
export const DESTINO_NA_ORACAO = {
  verbo: /\b(vou para|vamos para|vou pra|vamos pra|vou a|vamos a|vou ate|vamos ate|parto para|partimos para|sigo para|seguimos para|viajo para|viajamos para|rumo a|rumo ao|quero ir|queremos ir|preciso ir|vamos voltar para|volto para|voltamos para|me leve para|partir para|viajar para|ir para|ir ate|parto|partimos|viajo|viajamos|rumo)\b/,
  separa: /[.!?;:\n]+|\s+(?:e|mas|porem|entao|depois|antes|enquanto|ou)\s+/,
  genericos: ["lugar", "local", "pessoa", "gente", "objeto", "item", "coisa", "faccao", "criatura", "cidade", "npc", "outro", "outra", "alguem"],
  /* 11.ª sessão (M24): "Vou até o batedor de Bela do Rio" tem verbo de ir e
     o nome de uma cidade, e o resolver dava a cidade — mas o para-onde da
     oração era o batedor, que estava ali. Com o verbo, o nome só vale onde
     é destino (CIDADE_COMO_DESTINO, rastro.js), e o que o cânone sabe de uma
     pessoa ou de um sítio só aponta cidade quando a oração fala do LUGAR
     dela ("a cidade onde mora o ferreiro"), nunca quando a pessoa é o
     próprio alvo ("vou até o ferreiro") — esse está a pé, ou não está. */
  lugarDe: /\b(onde|cidade|vila|aldeia|povoado|burgo|terra|terras)\b/,
  porque: "o destino é o que a oração de partir diz, não o que o resto da frase menciona",
};
/* ---------------- O QUE ESTÁ NA CENA NÃO É ESTRADA (12/11, a 19.ª sessão, defeito 3) ----------------
   «Vou até a banca de couros e pergunto: Quem levou o livro?» deu «DESTINO
   NÃO RECONHECIDO» — o verbo de ir e nenhuma cidade com aquele nome, e o
   envelope a falar de viagem a quem só atravessou o mercado. A banca, a
   mesa, o balcão, a porta: o para-onde da oração é uma coisa da cena, a
   poucos passos, e quem diz isso não pede estrada. A oração cujo destino é
   uma destas não dá destino; se só havia ela, `naoParte` (a cascata segue
   como se esta porta não existisse, e a frase vai à cena). */
export const ALVO_NA_CENA = {
  coisas: ["banca", "bancas", "barraca", "barracas", "tenda", "tendas", "bancada", "balcao", "mesa", "mesas", "porta", "janela", "fogueira", "lareira", "carroca", "canto", "esquina", "muro", "parede", "cerca", "estatua", "pilar", "palco", "fila", "escada", "carruagem", "cavalo", "carro"],
  porque: "ir até uma coisa da cena é atravessar a cena, não tomar a estrada",
};
const RX_ALVO_NA_CENA = new RegExp("\\b(?:ate|para|pra|vou a|vamos a)\\s+(?:(?:a|o|as|os|um|uma|aquela|aquele|essa|esse|esta|este)\\s+)?(?:" + ALVO_NA_CENA.coisas.join("|") + ")\\b");

/* o texto onde o destino pode estar: { texto, naoParte } */
function ondeMoraODestino(texto) {
  const t = norm(texto);
  const oracoes = t.split(DESTINO_NA_ORACAO.separa).map((x) => x.trim()).filter(Boolean);
  const comVerbo = oracoes.filter((o) => DESTINO_NA_ORACAO.verbo.test(o));
  if (!comVerbo.length) return { texto: t, naoParte: false, comVerbo: false };
  const valem = comVerbo.filter((o) => !NAO_E_PARTIDA.rx.test(o) && !RX_ALVO_NA_CENA.test(o));
  return valem.length ? { texto: valem.join(" . "), naoParte: false, comVerbo: true } : { texto: "", naoParte: true, comVerbo: true };
}
const palavraInteira = (t, termo) => new RegExp(`(^|[^a-z0-9])${termo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(t);

/* ---------------- O QUE SE PODE DIZER DE UM LUGAR ----------------
   Cada linha é uma maneira de descrever sem nomear. `campo` é onde a
   resposta mora na ficha da cidade; `rx` é como o jogador a escreve. */
/* `\w*` no fim de cada substantivo, e não `\b`: o jogador escreve "nas
   montanhas", não "na montanha". Foi o primeiro furo que o teste achou —
   `\bmontanha\b` não casa com "montanhas", porque o `s` é caractere de
   palavra e mata a fronteira. Vale para toda esta tabela. */
const PISTAS = [
  { id: "capital", rx: /\b(capital\w*|corte|sede do reino|trono|cidade do rei|onde o rei mora|onde mora o rei|onde fica o trono)\b/, casa: (c) => /capital|atrio|porto franco|capital orbital/i.test(String(c.porte || c.tipo || "")) },
  { id: "porto", rx: /\b(porto\w*|cais|doca\w*|orla|cidade portuaria|cidade do mar|litoral|beira[- ]mar)\b/, casa: (c) => /porto|fundeadouro|pesca|embarcad/i.test(String(c.porte || c.tipo || "")) || /costa|mar|ilha/.test(norm(c.bioma)) },
  { id: "fortaleza", rx: /\b(fortaleza\w*|forte\w*|guarnicao|quartel|praca forte|cidade murada)\b/, casa: (c) => /fortaleza|forte|base|posto avan|guarni/i.test(String(c.porte || c.tipo || "")) },
  { id: "aldeia", rx: /\b(aldeia\w*|vilarejo\w*|povoado\w*|lugarejo\w*|vila pequena)\b/, casa: (c) => /aldeia|patamar|fundeadouro|posto avan/i.test(String(c.porte || c.tipo || "")) || (Number(c.populacao) || 0) < 400 },
  { id: "grande", rx: /\b(cidade grande|metropole\w*|a maior|maior cidade|cidade populosa)\b/, casa: (c, todas) => (Number(c.populacao) || 0) >= Math.max(...todas.map((x) => Number(x.populacao) || 0)) * 0.8 },
  { id: "montanha", rx: /\b(montanha\w*|serra\w*|nas alturas|no alto|entre as pedras|pico\w*)\b/, casa: (c) => /montanha|serra|gelo/.test(norm(c.bioma)) },
  { id: "floresta", rx: /\b(floresta\w*|bosque\w*|mata\w*|entre as arvores|selva\w*)\b/, casa: (c) => /floresta|bosque|mata|selva/.test(norm(c.bioma)) },
  { id: "deserto", rx: /\b(deserto\w*|areia\w*|duna\w*)\b/, casa: (c) => /deserto|areia/.test(norm(c.bioma)) },
  { id: "pantano", rx: /\b(pantano\w*|brejo\w*|charco\w*)\b/, casa: (c) => /pantano|brejo/.test(norm(c.bioma)) },
  { id: "gelo", rx: /\b(gelo|neve|tundra\w*|geleira\w*|norte gelado)\b/, casa: (c) => /gelo|neve|tundra/.test(norm(c.bioma)) },
  { id: "minha", rx: /\b(meu dominio|meus dominios|minha cidade|minha sede|meu reino|nossa cidade|em casa|para casa)\b/, casa: (c) => !!c.sede || norm(c.relacao) === "vassala" },
  { id: "visitada", rx: /\b(onde (ja )?estivemos|que (ja )?visitamos|onde (ja )?passamos|de onde viemos|onde eu ja estive)\b/, casa: (c) => !!c.pisada },
  { id: "aliada", rx: /\b(aliad\w*|amig\w*|nossos aliados)\b/, casa: (c) => norm(c.relacao) === "aliada" },
  { id: "inimiga", rx: /\b(inimig\w*|hostil|do inimigo)\b/, casa: (c) => norm(c.relacao) === "inimiga" },
];

/* 21/11 (a sexta sessão do Mestre vivo, T48): as pistas que também são um
   ponto dentro da cidade onde o herói já está — «vou até o cais» num porto é
   o cais daqui (resolverLugar, `ficaAqui`) */
export const PISTAS_DE_AQUI = Object.freeze(["porto", "fortaleza", "capital"]);

/* Direções cardeais: a pista mais comum de todas ("a cidade do norte"). */
const CARDEAIS = [
  { id: "norte", rx: /\b(ao? norte|do norte|nortenh[ao]|setentrional)\b/, casa: (c, todas) => c.y <= media(todas, "y") - 8 },
  { id: "sul", rx: /\b(ao? sul|do sul|sulista|meridional)\b/, casa: (c, todas) => c.y >= media(todas, "y") + 8 },
  { id: "leste", rx: /\b(a leste|ao leste|do leste|oriental|do nascente)\b/, casa: (c, todas) => c.x >= media(todas, "x") + 8 },
  { id: "oeste", rx: /\b(a oeste|ao oeste|do oeste|ocidental|do poente)\b/, casa: (c, todas) => c.x <= media(todas, "x") - 8 },
];
const media = (lista, campo) => (lista.length ? lista.reduce((s, c) => s + (Number(c[campo]) || 0), 0) / lista.length : 50);

/* ---------------- O DESTINO RELATIVO (03/12, Pacote I do lote da 21.ª) ----------------
   A 22.ª sessão jogada (T6, T7): «vou para a cidade mais próxima daqui», «a
   cidade vizinha, a mais perto que houver» — o resolver não tinha pista para a
   distância, devolvia «nada», e a prosa inventou a geografia («não há outra
   cidade na rota», «dois dias de salto»). A distância é do mapa: a estrada que
   o cartão de partida já conta (`rotas`, os dias) e, sem estrada direta, a
   posição. Só vale com a cidade de onde se parte (`excluir`, a de agora): a
   mais perto DE ONDE. Um vencedor é o cartão («é a mais perto, a 2 dias»); o
   empate é a pergunta de ambiguidade que já existe. `dito`: o porquê que o
   cartão mostra ({D}: os dias ditos; sem estrada direta, a linha sem dias). */
export const DESTINO_RELATIVO = Object.freeze({
  pistas: Object.freeze([
    Object.freeze({ id: "perto", rx: /\b(mais (proxim\w*|pert\w*)|vizinh\w*|(a|o) proxim[ao]|proxim[ao] (cidade|vila|aldeia|povoado|vilarejo|burgo)|(cidade|vila|aldeia|povoado|vilarejo|burgo)s? proxim\w*|mais a mao|aqui do lado|ao lado daqui)\b/, quer: "min" }),
    Object.freeze({ id: "longe", rx: /\b(mais (long\w*|distant\w*|afastad\w*|remot\w*))\b/, quer: "max" }),
  ]),
  /* o porquê, dito como mesa */
  /* a distância só fala de CIDADE: a oração nomeia um povoado, ou o adjetivo vem logo depois da preposição
     («para a mais próxima», «pra vizinha»). «Vou até a taverna mais próxima» é um sítio daqui, não estrada. */
  assentamento: /\b(cidade|cidades|vila|vilas|aldeia|aldeias|povoado|povoados|vilarejo|vilarejos|burgo|burgos|cidadela|lugarejo|metropole)\b/,
  semNome: /\b(?:para|pra|ate|rumo a)\s+(?:(?:a|o)\s+)?(?:mais\s+[a-z]+|vizinh[a-z]*|proxim[a-z]*)\b/,
  dito: Object.freeze({ perto: "é a mais perto, a {D}", pertoSemDias: "é a mais perto", longe: "é a mais longe, a {D}", longeSemDias: "é a mais longe" }),
  dias: Object.freeze({ um: "1 dia", varios: "{N} dias", menos: "menos de 1 dia" }),
  pontos: 3,
  porque: "a distância é do mapa (a estrada e os dias que o cartão de partida já conta), nunca da prosa",
});
const diasDitos = (d) => { const D = DESTINO_RELATIVO.dias; const n = Number(d); if (!(n > 0)) return ""; if (n < 1) return D.menos; const r = Math.round(n * 2) / 2; return r === 1 ? D.um : D.varios.replace("{N}", String(r).replace(".", ",")); };
/* a estrada direta entre duas cidades (nos dois sentidos), como o App a lê */
export function aEstradaEntre(mapa, de, para) {
  if (!de || !para) return null;
  return ((mapa && mapa.rotas) || []).find((r) => r && ((norm(r.de) === norm(de) && norm(r.para) === norm(para)) || (norm(r.de) === norm(para) && norm(r.para) === norm(de)))) || null;
}
/* as cidades por distância a partir de `aqui`: [{ cidade, dias, d }] — d é a régua (os dias da estrada; sem estrada direta, a posição, depois de todas as que têm estrada).
   03/12 (Pacote N): `fora` (os nomes que a lei do mundo fecha daqui) não entra — a mais perto é a que se alcança */
export function asCidadesPorDistancia(mapa, aqui, alvo, { fora = [] } = {}) {
  const de = typeof aqui === "string" ? conhecidas(mapa).find((c) => norm(c.nome) === norm(aqui)) || { nome: aqui } : aqui;
  if (!de || !de.nome) return [];
  const semEstas = new Set((Array.isArray(fora) ? fora : []).map(norm));
  const lista = (alvo || conhecidas(mapa)).filter((c) => c && c.nome && norm(c.nome) !== norm(de.nome) && !semEstas.has(norm(c.nome)));
  const comEstrada = lista.map((c) => { const r = aEstradaEntre(mapa, de.nome, c.nome); return { cidade: c, dias: r && Number(r.dias) > 0 ? Number(r.dias) : null }; });
  const temAlguma = comEstrada.some((x) => x.dias != null);
  const pos = (c) => (Number.isFinite(Number(c.x)) && Number.isFinite(Number(de.x)) ? Math.hypot(Number(c.x) - Number(de.x), Number(c.y) - Number(de.y)) : null);
  return comEstrada
    .map((x) => ({ ...x, d: x.dias != null ? x.dias : temAlguma ? null : pos(x.cidade) }))
    .filter((x) => x.d != null)
    .sort((a, b) => a.d - b.d);
}

/* ---------------- OS CANDIDATOS ----------------
   Só entra o que o jogador PODE conhecer. Devolver uma cidade que ele
   nunca ouviu falar seria o sistema entregando o mapa de graça — e a
   névoa existe justamente para que descobrir valha alguma coisa. */
function conhecidas(mapa) {
  return ((mapa && mapa.cidades) || []).filter((c) => c && c.nome && c.descoberta !== false);
}

/* Casa pelo NOME, inteiro ou por pedaço significativo. É a via mais
   forte: quem escreve o nome sabe o que quer. */
const VAZIAS = new Set(["a", "o", "as", "os", "da", "do", "das", "dos", "de", "e", "em", "na", "no", "um", "uma", "que", "para", "pra"]);
const pedacos = (s) => norm(s).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !VAZIAS.has(p));

export const PEDACO_DE_OUTRO_NOME = Object.freeze({ liga: "(?:de|do|da|dos|das)" });
function casaPeloNome(texto, nome, comVerbo = false) {
  const t = norm(texto);
  if (!nome) return 0;
  /* com verbo de ir, o nome só conta onde é o para-onde (DESTINO_NA_ORACAO.lugarDe) */
  const esta = (n) => (comVerbo ? cidadeEhDestino(t, n) : t.includes(n));
  if (esta(norm(nome))) return 3;                 // nome inteiro: certeza
  const ps = pedacos(nome);
  if (!ps.length) return 0;
  /* 04/12 (Pacote V do lote da 21.ª, a 25.ª V5): o pedaço que, na frase, é a cabeça de OUTRO nome («a casa DE
     MUDA», «a Casa do Corvo») não é a cidade «Casa clara»: seguido de «de/do/da» e de uma palavra que o nome da
     cidade não tem, o pedaço é de outro sítio (PEDACO_DE_OUTRO_NOME). */
  /* (a direção não é outro nome: «o andar do norte» continua a descrição — CARDEAIS) */
  const deOutro = (p) => { const m = t.match(new RegExp(`\\b${p}\\s+(${PEDACO_DE_OUTRO_NOME.liga}\\s+([a-z0-9]+))`)); return !!m && !ps.includes(m[2]) && !CARDEAIS.some((c) => c.rx.test(m[1])); };
  const achou = ps.filter((p) => (comVerbo ? cidadeEhDestino(t, p) : new RegExp(`\\b${p}`).test(t)) && !deOutro(p)).length;
  if (!achou) return 0;
  /* um pedaço de um nome de duas palavras vale; "Forte" sozinho, com
     quatro "Forte alguma coisa" no mapa, vira ambiguidade — que é o
     desfecho certo, não um erro. */
  return achou === ps.length ? 3 : 2;
}

/* ---------------- A BUSCA ----------------
   `extra` deixa quem chama somar o que só ele sabe: o cânone, o códex,
   as pessoas conhecidas. Cada entrada é { cidade, termos } — os termos
   são o que aquela cidade também "responde". */
export function resolverLugar(texto, mapa, { extra = [], excluir = "" } = {}) {
  const onde = ondeMoraODestino(texto);
  const t = onde.texto;
  const todas = conhecidas(mapa);
  const alvo = todas.filter((c) => norm(c.nome) !== norm(excluir));
  if (onde.naoParte) return { tipo: "nada", naoParte: true, candidatos: [], conhecidas: alvo };
  if (!t.trim() || !alvo.length) return { tipo: "nada", candidatos: [], conhecidas: alvo };

  /* 21/11 (a sexta sessão do Mestre vivo, T48): IR PARA ONDE JÁ SE ESTÁ NÃO
     É VIAGEM. «Vou até o cais», no cais de Ponta do Sal, abriu «serve para 2
     lugares que você conhece: Ilha das Ossadas, Recife Funda» — o «cais» é
     pista de porto, a cidade de agora (excluída) também é porto, e sobraram
     as outras. A cidade de agora entra na conta (só para comparar): se ela
     responde à descrição tão bem quanto a melhor das outras, a frase fala
     daqui, e a cascata segue (`naoParte`, `ficaAqui`) — o passo a pé, ou a
     cena. Só o nome de outra cidade, ou uma pista que a de agora não tem,
     leva à estrada. A cidade de agora só soma pelo nome e pelas pistas que
     também são um ponto DENTRO dela (`PISTAS_DE_AQUI`: o cais, o forte, a
     corte) — nunca pela direção, pelo «onde já estivemos» ou pela região,
     que dizem estrada. */
  const aqui = excluir ? todas.find((c) => norm(c.nome) === norm(excluir)) || null : null;
  const pontos = new Map();
  const porque = new Map();
  const soma = (c, n, razao) => {
    pontos.set(c.nome, (pontos.get(c.nome) || 0) + n);
    if (razao) porque.set(c.nome, [...(porque.get(c.nome) || []), razao]);
  };

  const conta = aqui ? [...alvo, aqui] : alvo;
  for (const c of conta) {
    const p = casaPeloNome(t, c.nome, onde.comVerbo);
    if (p) soma(c, p, "pelo nome");
  }
  /* a região e o continente também são nomes que o jogador diz */
  for (const c of alvo) {
    const temNome = (n) => (onde.comVerbo ? cidadeEhDestino(t, norm(n)) : norm(t).includes(norm(n)));
    if (c.regiao && temNome(c.regiao)) soma(c, 2, `fica em ${c.regiao}`);
    if (c.continente && temNome(c.continente)) soma(c, 1, `fica em ${c.continente}`);
  }
  for (const pista of [...PISTAS, ...CARDEAIS]) {
    if (!pista.rx.test(t)) continue;
    for (const c of (PISTAS_DE_AQUI.includes(pista.id) ? conta : alvo)) if (pista.casa(c, alvo)) soma(c, 2, pista.id);
  }
  /* 03/12 (Pacote I): o destino relativo — a mais perto, a mais longe — DE ONDE se parte (DESTINO_RELATIVO) */
  if (aqui && (DESTINO_RELATIVO.assentamento.test(t) || DESTINO_RELATIVO.semNome.test(t))) {
    const R = DESTINO_RELATIVO;
    for (const p of R.pistas) {
      if (!p.rx.test(t)) continue;
      /* entre as que a descrição já escolheu («a aldeia mais afastada»: as aldeias), ou entre todas */
      const melhor = Math.max(0, ...alvo.map((c) => pontos.get(c.nome) || 0));
      const ord = asCidadesPorDistancia(mapa, aqui, melhor > 0 ? alvo.filter((c) => (pontos.get(c.nome) || 0) === melhor) : alvo);
      if (!ord.length) break;
      const alvoD = p.quer === "min" ? ord[0].d : ord[ord.length - 1].d;
      for (const x of ord.filter((y) => y.d === alvoD)) {
        const D = diasDitos(x.dias);
        soma(x.cidade, R.pontos, D ? R.dito[p.id].replace("{D}", D) : R.dito[p.id + "SemDias"]);
      }
      break;
    }
  }
  /* o que só quem chama sabe: cânone, códex, gente conhecida */
  const extraVale = !onde.comVerbo || DESTINO_NA_ORACAO.lugarDe.test(t);
  for (const e of (extraVale ? extra : null) || []) {
    if (!e || !e.cidade || !Array.isArray(e.termos)) continue;
    for (const termo of e.termos) {
      const n = norm(termo);
      if (n.length > 3 && !DESTINO_NA_ORACAO.genericos.includes(n) && palavraInteira(t, n)) {
        const c = alvo.find((x) => norm(x.nome) === norm(e.cidade));
        if (c) soma(c, 3, e.porque || `você conhece ${termo} de lá`);
      }
    }
  }

  const ordenados = [...pontos.entries()]
    .map(([nome, n]) => ({ cidade: alvo.find((c) => c.nome === nome), pontos: n, porque: porque.get(nome) || [] }))
    .filter((x) => x.cidade)
    .sort((a, b) => b.pontos - a.pontos);

  const deAqui = aqui ? pontos.get(aqui.nome) || 0 : 0;
  if (deAqui > 0 && (!ordenados.length || deAqui >= ordenados[0].pontos)) return { tipo: "nada", naoParte: true, ficaAqui: true, candidatos: [], conhecidas: alvo };
  if (!ordenados.length) return { tipo: "nada", candidatos: [], conhecidas: alvo };
  /* um vencedor claro é quem tem MAIS pontos que o segundo. Empate no
     topo é ambiguidade de verdade, e ambiguidade não se resolve no
     chute: o jogador escolhe. */
  const topo = ordenados[0].pontos;
  const empatados = ordenados.filter((x) => x.pontos === topo);
  if (empatados.length === 1) return { tipo: "achei", escolha: ordenados[0], candidatos: ordenados, conhecidas: alvo };
  /* v9.57: MUITOS empatados não é uma escolha, é uma lista. Medido num
     mundo-Torre de 91 andares, "a cidade do norte" empatava dezenas — e
     oferecer cinco deles, escolhidos pela ordem de geração, seria fingir
     uma pergunta: o jogador não pediu nenhum daqueles cinco em especial.
     Acima do teto, o sistema diz que a descrição é vaga e pede outra. */
  if (empatados.length > TETO_DE_OPCOES) return { tipo: "vago", candidatos: empatados, conhecidas: alvo };
  return { tipo: "ambiguo", candidatos: empatados, conhecidas: alvo };
}

/* Cinco é o que se lê de relance e se escolhe com um toque. Acima disso a
   lista deixa de ajudar e passa a ser mais uma coisa para ler. */
export const TETO_DE_OPCOES = 5;

export function perguntaDeVaguidade(r, oQueEuDisse = "") {
  if (!r || r.tipo !== "vago") return "";
  const exemplos = r.candidatos.slice(0, 3).map((x) => x.cidade.nome);
  return `🧭 "${oQueEuDisse.trim()}" serve para ${r.candidatos.length} lugares que você conhece — entre eles ${exemplos.join(", ")}. Seja mais específico: diga o nome, ou junte pistas ("o porto do norte", "a fortaleza da Marca Cinzenta").`;
}

/* ---------------- AS PERGUNTAS ----------------
   Numeradas e curtas: o jogador responde com um número, e a resposta não
   volta a ser um texto para interpretar de novo. */
export function perguntaDeAmbiguidade(r, oQueEuDisse = "") {
  if (!r || r.tipo !== "ambiguo") return "";
  const linhas = r.candidatos.map((x, i) => {
    const c = x.cidade;
    const detalhe = [c.porte || c.tipo, c.regiao, c.populacao ? `${Number(c.populacao).toLocaleString("pt-BR")} almas` : ""].filter(Boolean).join(" · ");
    return `${i + 1}. ${c.nome}${detalhe ? ` — ${detalhe}` : ""}`;
  });
  return `🧭 "${oQueEuDisse.trim()}" serve para ${r.candidatos.length} lugares que você conhece. Qual deles?\n${linhas.join("\n")}\n(responda com o número ou o nome)`;
}

export function perguntaDeVazio(r, oQueEuDisse = "") {
  if (!r || r.tipo !== "nada") return "";
  const nomes = (r.conhecidas || []).slice(0, 8).map((c) => c.nome);
  return `🧭 Não encontrei "${oQueEuDisse.trim()}" no que você conhece do mundo.${nomes.length ? ` Lugares que você conhece: ${nomes.join(", ")}${(r.conhecidas || []).length > nomes.length ? "…" : ""}.` : ""} Diga o nome, ou uma pista que eu reconheça (a capital, o porto, a cidade do norte).`;
}

/* ---------------- A PERGUNTA DO DESTINO QUE NÃO SE ACHA (03/12, Pacote I) ----------------
   «Vou para outra cidade», «partimos para uma vila qualquer»: o movimento com
   destino de cidade que o resolver não acha nunca fica em silêncio (a 22.ª
   sessão, T7: nenhuma pergunta, e a prosa inventou a distância). O sistema
   pergunta, numerado, com as cidades que o herói conhece e os dias de
   estrada daqui — a resposta é a escolha de sempre (respostaDaEscolha), e o
   turno é a pergunta: nada vai ao Narrador. */
export const PERGUNTA_DO_DESTINO = Object.freeze({
  texto: "🧭 Para qual cidade? Das que você conhece, saindo de {A}:",
  textoSemOrigem: "🧭 Para qual cidade? Das que você conhece:",
  linha: "{N}. {C}{D}",
  comEstrada: " — {D} de estrada",
  semEstrada: " — sem estrada direta daqui",
  fecho: "(responda com o número ou o nome)",
  teto: 8,
});
/* 03/12 (Pacote N): `fora` — as cidades que a lei do mundo fecha daqui não entram na lista (a pergunta só
   oferece o que se alcança); sem nenhuma que se alcance, null, e quem chama diz a recusa com o motivo */
export function aPerguntaDoDestino(mapa, aqui, { fora = [] } = {}) {
  const P = PERGUNTA_DO_DESTINO;
  const semEstas = new Set((Array.isArray(fora) ? fora : []).map(norm));
  const todas = conhecidas(mapa).filter((c) => (!aqui || norm(c.nome) !== norm(aqui)) && !semEstas.has(norm(c.nome)));
  if (!todas.length) return null;
  const ord = aqui ? asCidadesPorDistancia(mapa, aqui, todas) : [];
  const vistos = new Set(ord.map((x) => x.cidade.nome));
  const lista = [...ord.map((x) => ({ cidade: x.cidade, dias: x.dias })), ...todas.filter((c) => !vistos.has(c.nome)).map((c) => ({ cidade: c, dias: null }))].slice(0, P.teto);
  const linhas = lista.map((x, i) => P.linha.replace("{N}", String(i + 1)).replace("{C}", x.cidade.nome).replace("{D}", x.dias != null ? P.comEstrada.replace("{D}", diasDitos(x.dias)) : aqui && ((mapa && mapa.rotas) || []).length ? P.semEstrada : ""));
  return { texto: `${aqui ? P.texto.replace("{A}", aqui) : P.textoSemOrigem}\n${linhas.join("\n")}\n${P.fecho}`, candidatos: lista };
}

/* A resposta do jogador à pergunta: um número da lista, ou um nome. */
export function respostaDaEscolha(texto, candidatos = []) {
  const t = norm(texto);
  if (!t || !candidatos.length) return null;
  const n = t.match(/^\s*(\d{1,2})\b/);
  if (n) {
    const i = Number(n[1]) - 1;
    if (i >= 0 && i < candidatos.length) return candidatos[i].cidade || candidatos[i];
  }
  for (const x of candidatos) {
    const c = x.cidade || x;
    if (c && c.nome && t.includes(norm(c.nome))) return c;
  }
  return null;
}

export const RESOLVER_PROMPT = `DESTINOS POR DESCRIÇÃO (v9.57):
- O jogador pode dizer para onde vai sem usar o nome ("a capital", "o porto do norte", "a cidade onde estivemos"). Quem procura o lugar é o SISTEMA, não você: ele conhece o mapa inteiro e devolve o destino resolvido.
- Quando a descrição servir a mais de um lugar, o SISTEMA pergunta ao jogador com uma lista numerada. Você NÃO escolhe por ele e NÃO adivinha o destino — escolher para onde ir é do jogador, sempre.
- Se o sistema não reconhecer o lugar, ele também pergunta. Não invente uma cidade para preencher o vazio: um destino que não está no mapa não existe.`;
