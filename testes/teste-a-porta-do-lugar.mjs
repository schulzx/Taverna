/* A PORTA DO LUGAR (02/12/2026) — src/motor/a-porta-do-lugar.js

   A 21.ª sessão jogada mostrou que a frase que move o herói não tinha porta:
   a cidade achada por descrição partia na hora, a meia-volta na estrada não
   fazia nada, o descanso dito não chegava ao acampamento e levar alguém não
   levava a lugar nenhum. A porta dá a toda frase de movimento uma de três
   saídas: o cartão (nunca parte pela leitura), a recusa dita (a linha e o
   fato), ou nada (não era movimento, e a cascata segue).

   Os casos daqui são INÉDITOS — outro mundo, outras cidades, outras pessoas,
   outras maneiras de dizer — e os pares que separam os dois lados: menção não
   é presença, e o portão morde só o necessário.
   §1 a tabela (as linhas passam no verificador da ficha; o fato tem envelope)
   §2 o lixo não estoura; a luta, o encontro e o covil não são desta porta
   §3 a cidade por descrição vira cartão «Partir para X» (nunca partida)
   §4 na estrada: voltar, dito de cinco jeitos e mais, vira «Voltar para X»
   §5 na estrada: o rumo novo é recusado, com a linha e o fato
   §6 o descanso fora dos muros, dito de cinco jeitos, vira o cartão do sono
   §7 levar alguém até quem está noutro sítio, ou noutra cidade
   §8 os pares que NÃO são movimento
   §9 a jornada de volta: os campos de sempre, o trecho andado, o desenho
   §10 o cartão da proposta mostra a volta; o determinismo */
import { aPortaDoLugar, aJornadaDeVolta, aLeituraDaVolta, aEstradaDita, oCartaoDaPartidaInferida, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase, A_PROPOSTA_DA_FRASE } from "../src/motor/a-proposta-da-frase.js";
import { ENVELOPES_DO_CAMINHO, oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";
import { verificarAFicha } from "../src/motor/ficha-de-ator.js";
import { progressoDaViagem, minutosPorAvanco, abrirViagem, andar, linhaDaViagem } from "../src/viagem.js";
import { pontoDoHeroi } from "../src/rastro.js";
import { asCidadesPorDistancia, aEstradaEntre, aPerguntaDoDestino, PERGUNTA_DO_DESTINO, DESTINO_RELATIVO } from "../src/resolver.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const tpl = (x, v) => String(x).replace(/\{([A-Z])\}/g, (_, k) => (v[k] != null ? v[k] : ""));

/* ---------------- um mundo que nenhuma sessão jogou ---------------- */
const MAPA = { cidades: [
  { nome: "Lagoa Seca", x: 50, y: 50, porte: "vila", bioma: "planicie", pisada: true },
  { nome: "Porto Velado", x: 18, y: 52, porte: "porto", bioma: "costa" },
  { nome: "Alto do Corvo", x: 50, y: 18, porte: "vila", bioma: "montanha" },
  { nome: "Charco Fundo", x: 52, y: 84, porte: "aldeia", bioma: "pantano", populacao: 200 },
  { nome: "Feira Larga", x: 82, y: 48, porte: "vila", bioma: "planicie", pisada: true },
], rotas: [{ de: "Lagoa Seca", para: "Porto Velado", dias: 3, km: 90 }] };
const TRECHOS = ["t1", "t2", "t3", "t4", "t5", "t6"].map((id, i) => ({ id, bioma: "planicie", perigo: i, rotuloPerigo: "calmo", feicao: { nome: "marco " + id, desc: "pedra" } }));
const IDA = { ...andar(abrirViagem({ de: "Lagoa Seca", para: "Porto Velado", dia: 3, rota: MAPA.rotas[0] }), 480), trechos: TRECHOS };
const NA_ESTRADA = { cidade: "Lagoa Seca", jornada: IDA, mapa: MAPA, sono: { longo: { preco: "2 rações · 2 águas", retorno: "PV e PM cheios" }, curto: { preco: "1 h", retorno: "" } } };
const NA_CIDADE = { cidade: "Lagoa Seca", jornada: null, mapa: MAPA, sitios: [{ nome: "A Bica Quebrada", onde: "dentro", minutos: 5 }, { nome: "O Celeiro Torto", onde: "dentro", minutos: 7 }] };
const porta = (frase, lugar) => aPortaDoLugar({ frase, lugar });
const tipo = (r) => (r ? `${r.caminho}/${r.tipo}` : "null");
const P = A_PORTA_DO_LUGAR;

sec("§1 a tabela");
{
  const linhas = [...Object.values(P.linhas), ...Object.values(P.porqueDito)].map((x) => tpl(x, { P: "Porto Velado", D: "Lagoa Seca", X: "Feira Larga", H: "1 dia", N: "Tobias", R: "fica a oeste" }));
  const ruins = linhas.filter((x) => { try { const v = verificarAFicha(x); return v && v.ok === false; } catch { return false; } });
  t("toda linha da porta passa no verificador da ficha (PT-BR, sem «tu»)", !ruins.length && linhas.every((x) => !/\btu\b|\bteu\b|\btua\b/i.test(x)), J(ruins));
  t("o fato da recusa e o da volta têm envelope no caminho", typeof ENVELOPES_DO_CAMINHO[P.fato.recusa] === "function" && typeof ENVELOPES_DO_CAMINHO[P.fato.volta] === "function");
  const env = oEnvelopeDoCaminho(P.fato.recusa, { para: "Porto Velado", de: "Lagoa Seca", outro: "Feira Larga" });
  t("o fato da recusa diz que o sistema NÃO mudou o rumo, e os três nomes", /NÃO/.test(env) && /Porto Velado/.test(env) && /Feira Larga/.test(env) && /Lagoa Seca/.test(env), env);
  t("a volta tem verbo, botão e glifo no cartão", !!A_PROPOSTA_DA_FRASE.verbo.volta && !!A_PROPOSTA_DA_FRASE.confirmar.volta && A_PROPOSTA_DA_FRASE.glifo.volta === "mapa" && A_PROPOSTA_DA_FRASE.ordem.includes("volta"));
  t("a estrada dita: horas e dias de marcha", aEstradaDita(30) === P.horas.menosDeUma && aEstradaDita(240) === "4 h" && aEstradaDita(480) === P.horas.umDia && aEstradaDita(1200) === "2,5 dias", [aEstradaDita(30), aEstradaDita(240), aEstradaDita(480), aEstradaDita(1200)].join(" | "));
}

sec("§2 o lixo e as portas dos outros");
{
  let ok = true;
  for (const x of [null, undefined, 3, {}, { frase: "" }, { frase: "/viajar" }, { frase: "[SISTEMA] volto" }, { frase: "volto", lugar: null }, { frase: "volto para Lagoa Seca", lugar: { jornada: "x", mapa: 7 } }]) {
    try { if (aPortaDoLugar(x) !== null) ok = false; } catch { ok = false; }
  }
  t("o lixo devolve null e não estoura", ok);
  t("na luta, a meia-volta é da luta (fugir)", porta("dou meia-volta e corro", { ...NA_ESTRADA, emLuta: true }) === null);
  t("com o encontro à frente, o cartão do encontro decide (ele tem «Voltar atrás»)", porta("voltamos para Lagoa Seca", { ...NA_ESTRADA, encontro: true }) === null);
  t("no covil, a saída é do covil", porta("volto para a cidade", { ...NA_ESTRADA, masmorra: true }) === null);
}

sec("§3 a cidade por descrição vira cartão (nunca partida)");
{
  const casos = [
    ["Vamos para a cidade do pântano, lá no sul", "Charco Fundo"],
    ["Quero ir até a vila das montanhas", "Alto do Corvo"],
    ["Parto rumo ao porto do oeste ao amanhecer", "Porto Velado"],
    ["Voltamos para onde já estivemos, a feira", "Feira Larga"],
    ["vou pra aquela aldeia pequena do sul", "Charco Fundo"],
  ];
  for (const [f, cid] of casos) {
    const r = porta(f, NA_CIDADE);
    t(`«${f}» → cartão «Partir para ${cid}»`, r && r.caminho === "cartao" && r.tipo === "viagem" && r.leitura.viagem.destino === cid && r.leitura.viagem.inferida === true, tipo(r) + " " + J(r && r.leitura));
  }
  const r = porta("Parto rumo ao porto do oeste ao amanhecer", NA_CIDADE);
  t("o cartão diz o que o herói descreveu, em fala de mesa (não «pelo nome», não o id)", r && r.leitura.viagem.linhas.some((x) => /é um porto|fica a oeste/.test(x)) && !r.leitura.viagem.linhas.some((x) => /pelo nome|\boeste\b,|^porto$/.test(x)), J(r && r.leitura.viagem.linhas));
  t("a cidade nomeada não é desta porta (é a partida pelo nome, que já propõe)", porta("Vou para Porto Velado", NA_CIDADE) === null || porta("Vou para Porto Velado", NA_CIDADE).leitura.viagem.destino === "Porto Velado");
  /* 03/12 (Pacote I, a 22.ª sessão, T7): esta asserção dizia `=== null` — a cascata punha o envelope «destino
     não reconhecido» e o Narrador respondia. Ao vivo, isso foi silêncio do sistema e distância inventada pela
     prosa. A intenção que fica: o destino de cidade que o mapa não acha NUNCA vira cartão nem partida; o que
     muda é que agora vira a PERGUNTA do sistema (com as cidades conhecidas), e não o silêncio. */
  { const r0 = porta("Vou até a cidade de cristal flutuante", NA_CIDADE);
    t("o resolver que não acha nada não vira cartão nem parte: o sistema pergunta, com as cidades que o herói conhece", r0 && r0.caminho === "pergunta" && !r0.leitura && /Porto Velado/.test(r0.linha), J(r0)); }
  t("a cidade de agora não é destino («vou até a vila», nela)", tipo(porta("vou até a vila", { ...NA_CIDADE, mapa: { cidades: [MAPA.cidades[0]] } })) === "null");
  const inf = oCartaoDaPartidaInferida({ tipo: "achei", escolha: { cidade: { nome: "Feira Larga" }, porque: ["visitada", "pelo nome"] } }, "volto à feira");
  t("o cartão que a cascata mostra é o mesmo («você já esteve lá»)", inf && inf.leitura.viagem.destino === "Feira Larga" && inf.leitura.viagem.linhas.join(" ").includes("você já esteve lá"), J(inf));
  t("e sem «achei» não há cartão", oCartaoDaPartidaInferida({ tipo: "ambiguo" }, "x") === null && oCartaoDaPartidaInferida(null, "x") === null);
}

sec("§4 voltar na estrada, de muitos jeitos");
{
  const casos = [
    "dou meia-volta",
    "Damos meia volta e regressamos",
    "voltamos para Lagoa Seca",
    "Retorno pelo mesmo caminho até a cidade",
    "recuamos para casa antes que escureça",
    "faço o caminho de volta",
    "Viro a carroça e volto para Lagoa Seca com a Orla",
  ];
  for (const f of casos) {
    const r = porta(f, NA_ESTRADA);
    t(`«${f}» → cartão «Voltar para Lagoa Seca»`, r && r.caminho === "cartao" && r.tipo === "volta" && r.leitura.volta.para === "Lagoa Seca", tipo(r));
  }
  const r = porta("dou meia-volta", NA_ESTRADA);
  t("o preço é a estrada já andada (480 min = 1 dia de marcha) e os avanços de volta", r && r.leitura.volta.estrada === "1 dia" && r.leitura.volta.faltam === Math.ceil(480 / minutosPorAvanco(aJornadaDeVolta(IDA))), J(r && r.leitura.volta));
  t("dizer o destino da estrada é seguir nela («sigo até Porto Velado»)", tipo(porta("sigo até Porto Velado", NA_ESTRADA)) === "cartao/seguir");
  t("na volta, «voltar» é seguir a volta (não há volta da volta)", tipo(porta("volto para Lagoa Seca", { ...NA_ESTRADA, jornada: aJornadaDeVolta(IDA, { mapa: MAPA }) })) === "cartao/seguir");
  t("sem estrada andada não há volta a propor", porta("dou meia-volta", { ...NA_ESTRADA, jornada: { ...IDA, andadoMin: 0 } }) === null);
}

sec("§5 o rumo novo no meio da estrada é recusado, e dito");
{
  for (const f of ["Vou para Feira Larga", "Partimos para a vila das montanhas", "mudo de ideia e sigo rumo à aldeia do pântano"]) {
    const r = porta(f, NA_ESTRADA);
    t(`«${f}» → recusa com a linha e o fato`, r && r.caminho === "recusa" && /seguir até Porto Velado ou voltar para Lagoa Seca/.test(r.linha) && r.fato && r.fato.qual === P.fato.recusa, tipo(r) + " " + (r && r.linha));
  }
  const r = porta("Vou para Feira Larga", { ...NA_ESTRADA, jornada: aJornadaDeVolta(IDA, { mapa: MAPA }) });
  t("na volta, a recusa não oferece «voltar para» a mesma cidade", r && r.caminho === "recusa" && !/voltar para/.test(r.linha) && /termine a volta/.test(r.linha), r && r.linha);
  t("a recusa não leva cartão nem move nada (leitura nula)", r && r.leitura === null);
}

sec("§6 o descanso fora dos muros vai ao cartão do acampamento");
{
  const casos = [
    ["montamos acampamento para dormir", "longo"],
    ["Procuro um abrigo entre as pedras e deitamos para dormir até o amanhecer", "longo"],
    ["armo a barraca e durmo", "longo"],
    ["Paramos para descansar um pouco à beira da estrada", "curto"],
    ["tiro um cochilo encostado na roda da carroça", "curto"],
    ["Acampamos aqui esta noite", "longo"],
  ];
  for (const [f, tp] of casos) {
    const r = porta(f, NA_ESTRADA);
    t(`«${f}» → cartão do sono (${tp})`, r && r.caminho === "cartao" && r.tipo === "sono" && r.leitura.sono.tipo === tp && r.leitura.sono.pelaPorta, tipo(r) + " " + J(r && r.leitura));
  }
  const r = porta("montamos acampamento para dormir", NA_ESTRADA);
  t("o cartão do sono leva o preço e o retorno do acampamento", r && r.leitura.sono.preco === "2 rações · 2 águas" && r.leitura.sono.retorno === "PV e PM cheios");
  t("quem já dormiu hoje (sem longo na oferta) recebe o curto", (porta("durmo aqui mesmo", { ...NA_ESTRADA, sono: { longo: null, curto: { preco: "1 h" } } }) || {}).leitura.sono.tipo === "curto");
  t("fingir dormir não é dormir", porta("finjo dormir para ver quem se aproxima", NA_ESTRADA) === null);
  t("já acampado, o painel do acampamento manda", porta("durmo", { ...NA_ESTRADA, acampado: true }) === null);
  t("na cidade, o sono escrito segue o caminho de sempre (não é desta porta)", porta("durmo até o amanhecer", NA_CIDADE) === null);
  t("fora dos muros sem estrada (a boca de uma ruína) também acampa", tipo(porta("acampamos aqui", { ...NA_CIDADE, foraDosMuros: true })) === "cartao/sono");
}

sec("§7 levar alguém até quem está noutro sítio");
{
  const estado = { cidadeAtual: "Lagoa Seca", dia: 4, npcs: {
    "Tobias Remendão": { nome: "Tobias Remendão", local: "A Bica Quebrada, Lagoa Seca" },
    "Irmã Dalva": { nome: "Irmã Dalva", local: "Ermida do Musgo, Feira Larga" },
  } };
  const L = { ...NA_CIDADE, estado, conhecidos: ["Tobias Remendão", "Irmã Dalva", "Nico"], presentes: ["Nico"] };
  const r = porta("Levo o Nico de volta para o Tobias", L);
  t("«Levo o Nico de volta para o Tobias» → cartão «Ir até» o sítio onde o Tobias anda", r && r.caminho === "cartao" && r.tipo === "ausente" && r.leitura.ausente.nome === "Tobias Remendão", tipo(r) + " " + J(r && r.leitura));
  const p = r ? aPropostaDaFrase(r.leitura, estado) : null;
  t("…e o cartão vai à Bica Quebrada, pelo «ir» da planta", p && p.faz === "ir" && p.dados.ausente && p.dados.ausente.alvo.nome === "A Bica Quebrada", J(p && { faz: p.faz, verbo: p.verbo, dados: p.dados }));
  const r2 = porta("acompanho o Nico até a Irmã Dalva", L);
  t("quem está noutra cidade: cartão «Partir para» a cidade dela, com o que se sabe", r2 && r2.tipo === "viagem" && r2.leitura.viagem.destino === "Feira Larga" && r2.leitura.viagem.linhas.length === 1, tipo(r2) + " " + J(r2 && r2.leitura));
  /* 05/12 (Pacote AD, a 27.ª T7/T8/T10): as duas asserções abaixo diziam `=== null` — a porta calava, o Narrador
     contava a entrega, e nada acontecia na ficha. Levar alguém agora acaba em fato, cartão, pergunta ou recusa dita.
     A intenção que fica: o destino que está em cena não pede movimento (nenhum cartão de andar), e o paradeiro que
     ninguém sabe nunca vira sítio inventado. O que muda é que a porta DIZ: o Tobias não está à vista (recusa, com
     onde anda), e de quem não se sabe onde anda o sistema pergunta para onde levar. */
  { const r3 = porta("levo o Tobias até o Nico", L);
    t("quem está aqui não pede movimento («levo o Tobias até o Nico», o Nico em cena): sem cartão de andar; e o Tobias, longe, é recusa dita", r3 && r3.caminho === "recusa" && !r3.leitura && /Tobias Remendão não está aqui/.test(r3.linha) && /Bica Quebrada/.test(r3.linha), J(r3)); }
  { const r4 = porta("levo o Nico até a Rosalba", { ...L, conhecidos: [...L.conhecidos, "Rosalba"] });
    t("de quem não se sabe onde anda, a porta não inventa um sítio: pergunta", r4 && r4.caminho === "pergunta" && !r4.leitura && /Rosalba/.test(r4.linha), J(r4)); }
}

sec("§8 os pares que NÃO são movimento");
{
  const nao = [
    ["volto ao assunto do mapa", NA_CIDADE], ["volto ao assunto do mapa", NA_ESTRADA],
    ["vou pensar no que ela disse", NA_ESTRADA], ["sigo o conselho dela e espero", NA_ESTRADA],
    ["Me viro para a Orla e pergunto se ela está bem", NA_ESTRADA], ["viro-me para o carroceiro", NA_CIDADE],
    ["vou até o balcão pedir outra caneca", NA_CIDADE], ["volto para a carroça buscar a corda", NA_ESTRADA],
    ["olho para trás e volto a falar com a Orla", NA_ESTRADA], ["aceno para o Tobias", NA_CIDADE],
    ["não volto para Lagoa Seca de jeito nenhum", NA_ESTRADA], ["e se a gente voltasse para Lagoa Seca?", NA_ESTRADA],
  ];
  for (const [f, L] of nao) t(`«${f}» (${L.jornada ? "estrada" : "cidade"}) → nada`, porta(f, L) === null, tipo(porta(f, L)));
}

sec("§9 a jornada de volta");
{
  const v = aJornadaDeVolta(IDA, { mapa: MAPA });
  t("a volta é a mesma jornada para a cidade de onde saiu", v && v.de === "Lagoa Seca" && v.para === "Lagoa Seca" && v.andadoMin === 0 && v.totalMin === 480 && v.estado === "em_curso");
  const conhecidos = new Set([...Object.keys(IDA), "percurso"]);
  t("nenhum campo novo (só os da jornada e o percurso, que a marcha já grava)", v && Object.keys(v).every((k) => conhecidos.has(k)), J(v && Object.keys(v).filter((k) => !conhecidos.has(k))));
  t("os trechos andados, ao contrário", v && J(v.trechos.map((x) => x.id)) === J(["t2", "t1"]), J(v && v.trechos.map((x) => x.id)));
  const pIda = pontoDoHeroi({ cidadeAtual: "Lagoa Seca", jornada: IDA, mapa: MAPA });
  const pVolta = pontoDoHeroi({ cidadeAtual: "Lagoa Seca", jornada: v, mapa: MAPA });
  t("o mapa desenha o herói onde ele estava, não na cidade", pIda && pVolta && Math.abs(pIda.x - pVolta.x) < 0.01 && Math.abs(pIda.y - pVolta.y) < 0.01, J({ pIda, pVolta }));
  const fim = andar(v, 480);
  t("andada a volta, a jornada chega (a chegada é a de sempre)", progressoDaViagem(fim).chegou === true);
  t("a linha da estrada diz «de volta a Lagoa Seca»", /de volta a Lagoa Seca/.test(linhaDaViagem(v)), linhaDaViagem(v));
  t("a ida até uma boca volta à cidade, sem a boca", (() => { const b = aJornadaDeVolta({ ...IDA, para: "Cripta Funda", alvo: { tipo: "masmorra", nome: "Cripta Funda", origem: { x: 50, y: 50 }, coord: { x: 30, y: 30 } } }, { mapa: MAPA }); return b && b.para === "Lagoa Seca" && !("alvo" in b); })());
  t("a ida intacta (imutável)", IDA.para === "Porto Velado" && IDA.andadoMin === 480 && IDA.trechos.length === 6);
  t("a volta da volta, a sem destino e a sem estrada andada: null", aJornadaDeVolta(v) === null && aJornadaDeVolta({ ...IDA, para: "" }) === null && aJornadaDeVolta({ ...IDA, andadoMin: 0 }) === null && aJornadaDeVolta(null) === null);
}

sec("§10 o cartão e o determinismo");
{
  const lv = aLeituraDaVolta(IDA, { mapa: MAPA });
  const p = aPropostaDaFrase({ frase: "dou meia-volta", volta: lv }, { cidadeAtual: "Lagoa Seca", jornada: IDA });
  t("o cartão da volta: «Voltar para Lagoa Seca», o botão «Voltar», a estrada andada nas linhas", p && p.verbo === "Voltar para Lagoa Seca" && p.confirmar === "Voltar" && p.linhas.some((x) => /1 dia de marcha de volta/.test(x)), J(p));
  const pv = aPropostaDaFrase({ frase: "vamos à aldeia do pântano", viagem: { destino: "Charco Fundo", dias: 2, linhas: ["fica no pântano — foi o que você descreveu"] } }, {});
  t("o cartão da partida por descrição leva os dias e o que o herói descreveu", pv && pv.verbo === "Partir para Charco Fundo" && pv.linhas[0] === "2 dias de estrada" && pv.linhas[1].includes("pântano"), J(pv && pv.linhas));
  t("a volta cala o seguir da mesma frase", (() => { const q = aPropostaDaFrase({ frase: "volto", volta: lv, seguir: { para: "Porto Velado", minutos: 240 } }, {}); return q && q.tipo === "volta" && !q.efeitos.includes("seguir"); })());
  const a = J(porta("Damos meia volta e regressamos", NA_ESTRADA)), b = J(porta("Damos meia volta e regressamos", NA_ESTRADA));
  t("a mesma frase no mesmo estado dá o mesmo", a === b && a !== "null");
}

sec("§11 a parada e a volta que nomeia o lugar");
{
  const FORA = { ...NA_CIDADE, foraDosMuros: true, sono: NA_ESTRADA.sono };
  t("«paramos para recuperar o fôlego» fora dos muros: o cartão do descanso curto", (() => { const r = porta("Paramos para recuperar o fôlego um pouco", FORA); return r && r.tipo === "sono" && r.leitura.sono.tipo === "curto"; })());
  t("«paro para pensar» não é descanso nem estrada", porta("paro para pensar no que ele disse", FORA) === null);
  t("«parto para…» não é parar (o verbo de parar é palavra inteira)", (() => { const r = porta("parto para descansar em Porto Velado", FORA); return !r || r.tipo !== "sono"; })());
  t("na estrada, «regressamos a Lagoa Seca» é a volta (a origem não se exclui)", tipo(porta("regressamos a Lagoa Seca", NA_ESTRADA)) === "cartao/volta");
  t("na estrada, «volto a falar com o Tobias» não procura cidade", porta("volto a falar com o Tobias", NA_ESTRADA) === null);
  t("a volta negada dentro de outra oração («não vou voltar agora, seguimos sem pressa») não é volta", tipo(porta("Não vou voltar agora, seguimos sem pressa", NA_ESTRADA)) !== "cartao/volta");
  t("a negação longe da volta não a desfaz («nada de pressa: damos meia-volta»)", tipo(porta("nada disso, sem pressa nenhuma: damos meia-volta", NA_ESTRADA)) === "cartao/volta");
}

sec("§12 o destino relativo e o destino que o mapa não acha (03/12, Pacote I do lote da 21.ª — a 22.ª sessão, T7)");
{
  /* o mapa de Brejo Manso: a estrada mais curta é Torre Funda (2 dias); Cais do Sal a 3; Olmo Torto a 4;
     Pico Gelado só por Torre Funda (sem estrada direta daqui) */
  const MAPA2 = { cidades: [
    { nome: "Brejo Manso", x: 40, y: 40, porte: "vila" }, { nome: "Torre Funda", x: 60, y: 40, porte: "vila" },
    { nome: "Cais do Sal", x: 10, y: 45, porte: "porto" }, { nome: "Pico Gelado", x: 40, y: 5, porte: "aldeia" },
    { nome: "Olmo Torto", x: 45, y: 80, porte: "vila" },
  ], rotas: [
    { de: "Brejo Manso", para: "Torre Funda", dias: 2 }, { de: "Cais do Sal", para: "Brejo Manso", dias: 3 },
    { de: "Brejo Manso", para: "Olmo Torto", dias: 4 }, { de: "Torre Funda", para: "Pico Gelado", dias: 5 },
  ] };
  const L2 = { cidade: "Brejo Manso", jornada: null, mapa: MAPA2, sitios: [{ nome: "A Bica", onde: "dentro", minutos: 5 }] };
  const p2 = (f) => aPortaDoLugar({ frase: f, lugar: L2 });
  const destino = (r) => (r && r.leitura && r.leitura.viagem ? r.leitura.viagem.destino : "");
  const PERTO = [
    "Chega disso. Pego a estrada e vou para a cidade mais próxima daqui.",
    "Vamos para a cidade vizinha, a mais perto que houver.",
    "partimos rumo à vila mais próxima",
    "vou pra cidade mais perto",
    "seguimos para a próxima cidade",
  ];
  for (const f of PERTO) { const r = p2(f); t(`«${f}» → o cartão «Partir para Torre Funda» (a mais perto, 2 dias)`, r && r.caminho === "cartao" && destino(r) === "Torre Funda", J(r && { c: r.caminho, d: destino(r), l: r.linha })); }
  const porque = p2(PERTO[0]);
  t("o porquê diz a distância pelo mapa («é a mais perto, a 2 dias»)", J(porque && porque.leitura).includes("é a mais perto, a 2 dias"), J(porque && porque.leitura && porque.leitura.viagem));
  const longe = p2("vamos para a cidade mais distante que conhecemos");
  t("«a cidade mais distante» → Olmo Torto (a estrada mais longa daqui)", longe && longe.caminho === "cartao" && destino(longe) === "Olmo Torto", J(longe && { c: longe.caminho, d: destino(longe) }));
  /* a cidade que a frase pede e o mapa não acha: a pergunta, com a lista e os dias */
  const PERGUNTA = ["Vou para outra cidade.", "Partimos para uma vila qualquer.", "vou para a cidade das máquinas voadoras"];
  for (const f of PERGUNTA) {
    const r = p2(f);
    t(`«${f}» → a pergunta com as cidades que você conhece e os dias`, r && r.caminho === "pergunta" && !r.leitura && /Torre Funda — 2 dias de estrada/.test(r.linha) && /\(responda com o número ou o nome\)/.test(r.linha), J(r && { c: r.caminho, l: r.linha }));
  }
  const pq = p2("Vou para outra cidade.");
  t("a pergunta deixa a escolha pendente (número ou nome) — a ordem é a da estrada", pq && pq.escolha && pq.escolha.candidatos[0].cidade.nome === "Torre Funda" && pq.escolha.candidatos.length === 4, J(pq && pq.escolha && pq.escolha.candidatos.map((x) => x.cidade.nome)));
  t("sem estrada direta, a linha diz («Pico Gelado — sem estrada direta daqui»)", /Pico Gelado — sem estrada direta daqui/.test(pq && pq.linha));
  t("«pergunta» é caminho da tabela", A_PORTA_DO_LUGAR.caminhos.includes("pergunta"));
  /* os pares: o relativo que não é cidade não é viagem */
  const PARES = ["Vou até a taverna mais próxima", "Chego mais perto do balcão", "A cidade mais próxima fica longe?", "Vou para a taverna da cidade", "Volto para o balcão", "Vou até a estalagem vizinha"];
  for (const f of PARES) { const r = p2(f); t(`par: «${f}» não é viagem nem pergunta de cidade`, !r || (r.caminho !== "pergunta" && !(r.caminho === "cartao" && r.tipo === "viagem")), J(r && { c: r.caminho, t: r.tipo, d: destino(r) })); }
  t("par: «vou para Torre Funda» pelo nome não pergunta", (() => { const r = p2("vou para Torre Funda"); return !r || r.caminho !== "pergunta"; })());
  t("determinismo: a mesma frase, o mesmo cartão", J(p2(PERTO[1])) === J(p2(PERTO[1])));
  /* as peças do resolver que a porta lê (tabelas e contas puras) */
  const ord = asCidadesPorDistancia(MAPA2, "Brejo Manso").map((x) => `${x.cidade.nome}:${x.dias}`);
  t("asCidadesPorDistancia: a ordem é a dos dias de estrada direta", J(ord) === J(["Torre Funda:2", "Cais do Sal:3", "Olmo Torto:4"]), J(ord));
  t("aEstradaEntre: a estrada nos dois sentidos, e nenhuma onde não há", aEstradaEntre(MAPA2, "Brejo Manso", "Cais do Sal").dias === 3 && aEstradaEntre(MAPA2, "Brejo Manso", "Pico Gelado") === null);
  const apd = aPerguntaDoDestino(MAPA2, "Brejo Manso");
  t("aPerguntaDoDestino: o texto da tabela, com a origem e o fecho", apd.texto.startsWith(PERGUNTA_DO_DESTINO.texto.replace("{A}", "Brejo Manso")) && apd.texto.endsWith(PERGUNTA_DO_DESTINO.fecho) && apd.candidatos.length === 4);
  t("as pistas do destino relativo são tabela congelada (perto quer o menor, longe o maior)", Object.isFrozen(DESTINO_RELATIVO) && DESTINO_RELATIVO.pistas.some((p) => p.quer === "min") && DESTINO_RELATIVO.pistas.some((p) => p.quer === "max"), J(Object.keys(DESTINO_RELATIVO)));
}

console.log(`\na porta do lugar: ${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
