/* LEVAR ALGUÉM POR FRASE (05/12/2026, Pacote AD do lote da 21.ª — a 27.ª sessão jogada)

   A 27.ª: três frases de levar uma pessoa (levá-la a outra pessoa; chamá-la e dizer o destino; perguntar onde está
   e pedir que venha), e nenhuma executada — a prosa narrou a entrega, o herói não andou, a pessoa não passou a
   acompanhar, e o passo seguiu a dizer «falta ter … ao seu lado». O chip fazia tudo num clique. As classes:

   §1 AD1 — A ORAÇÃO QUE LEVA UMA PESSOA (o-acompanhante.js#oLevarDaFrase): o verbo do levar ou o chamado, a
      pessoa por objeto (o nome ou o pronome que a retoma), o destino depois da preposição de rumo. Os pares que
      separam: levar pessoa × levar coisa; chamar para vir × chamar para conversar; negada e pergunta não levam.
   §2 AD1 — A PORTA (a-porta-do-lugar.js#aPortaDoLevar): faz (ela vem), propõe (o «Ir até» / «Partir» com quem
      vem), pergunta (o destino que nada liga) ou recusa (não está aqui, e onde anda); presente × ausente; quem
      já anda com o herói; e o veredito antes do clique de quem não é da quest (aLinhaDeQuemNaoVem).
   §3 O DESTINO POR RELAÇÃO resolve pela ficha (aEntregaDoPasso): o possessivo, a volta, o relativo, o nome
      comum sem artigo; sem ligação, pergunta — nunca um lugar chutado.
   §4 AD2 — O NÚCLEO GENÉRICO NÃO CASA SOZINHO (lugar.js#soONucleoGenerico), em cidades geradas por semente.
   §5 AD3 — UM MOVIMENTO, UMA CONTA: o passo de fora dos muros (oPassoNaCidade, `daqui`), a estrada do cartão na
      conta da jornada (aEstradaDoCartao), e o dado do sinal da estrada dentro do fato (pautaDoEncontro).
   §6 A fiação no App (por âncora).

   Nenhum caso usa as frases, os nomes ou os lugares da sessão: outro mundo, outra gente. */
import { readFileSync } from "node:fs";
import { oLevarDaFrase, aEntregaDoPasso, aLinhaDeQuemNaoVem, O_ACOMPANHANTE } from "../src/o-acompanhante.js";
import { aPortaDoLugar, aPortaDoLevar, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase, aEstradaDoCartao } from "../src/motor/a-proposta-da-frase.js";
import { soONucleoGenerico, lugarPedido, tiposPedidos } from "../src/lugar.js";
import { oPassoNaCidade, TEMPO_DA_CAMINHADA } from "../src/motor/tempo-do-turno.js";
import { minutosDaRota, abrirViagem, progressoDaViagem } from "../src/viagem.js";
import { pautaDoEncontro } from "../src/encontro-na-estrada.js";
import { arredoresDaCidade } from "../src/arredores.js";
import { locaisDaCidade } from "../src/mundo-base.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

/* o mundo de prova: Vau Cinzento, um menino que a quest manda levar de volta à avó, e gente da praça */
const PASSOS = [{ quest: "q-lume", texto: "Levar Wynn de volta a Bera Sal-Grosso",
  candidatos: { pessoa: [{ nome: "Wynn", papel: "neto", predicado: "acompanha" }, { nome: "Bera Sal-Grosso", papel: "avo", predicado: "esta_com" }], lugar: [], item: [] } }];
const SITIOS = [
  { nome: "A Lanterna Torta", onde: "dentro", tipo: "taverna", minutos: 5 },
  { nome: "A Forja Velha", onde: "dentro", tipo: "forja", minutos: 5 },
  { nome: "O Celeiro de Sal", onde: "dentro", tipo: "mercado", minutos: 5 },
  { nome: "a casa de muda", onde: "arredores", tipo: "cabana", minutos: 47 },
];
const BASE = {
  cidade: "Vau Cinzento", lugar: { nome: "A Lanterna Torta", cidade: "Vau Cinzento", distancia: "dentro" },
  presentes: ["Wynn", "Edric Mão-de-Cera"], companhia: [],
  conhecidos: ["Wynn", "Bera Sal-Grosso", "Edric Mão-de-Cera", "Ilsa Corda-Fina"],
  sitios: SITIOS, longe: [{ nome: "O Poço das Garças", cidade: "Pedra do Corvo" }],
  estado: { passos: PASSOS, cidadeAtual: "Vau Cinzento", npcs: {
    "Bera Sal-Grosso": { nome: "Bera Sal-Grosso", local: "O Celeiro de Sal, Vau Cinzento" },
    "Ilsa Corda-Fina": { nome: "Ilsa Corda-Fina", local: "O Poço das Garças, Pedra do Corvo" },
    "Wynn": { nome: "Wynn", local: "A Forja Velha, Vau Cinzento" } } },
  mapa: { cidades: [{ nome: "Vau Cinzento" }, { nome: "Pedra do Corvo" }] },
};
const CTX = { presentes: BASE.presentes, conhecidos: BASE.conhecidos, companhia: [], passos: PASSOS };
const lv = (f, c) => oLevarDaFrase(f, { ...CTX, ...(c || {}) });
const porta = (f, mais) => aPortaDoLugar({ frase: f, lugar: { ...BASE, ...(mais || {}) } });

sec("§1 AD1 — a oração que leva uma pessoa");
{
  const a = lv("Seguro o braço de Wynn e o levo de volta para a avó dele.");
  t("o clítico depois de um nome dito antes: quem vai é ele, o destino é o resto", a && a.quem === "Wynn" && a.destino === "a avo dele" && a.relacao);
  const b = lv("Wynn, vem comigo: vou te levar para casa.");
  t("o chamado e o «te levar» na mesma frase: uma pessoa, um destino («casa»)", b && b.quem === "Wynn" && b.chamado && b.destino === "casa" && b.relacao);
  const c = lv("Cadê ele? Quero que ele venha comigo.");
  t("a pergunta não leva; o sujeito pessoal do chamado chega à pessoa que o passo pede ao lado", c && c.quem === "Wynn" && c.chamado && c.destino === "");
  t("par — levar uma COISA a alguém não é levar ninguém", lv("Levo o pão quente para Bera Sal-Grosso.") === null);
  t("par — o clítico de uma coisa nomeada antes não vira gente", lv("Pego o lampião e o levo para a forja.") === null);
  t("par — chamar para conversar não é chamar para vir", lv("Edric, venha conversar comigo um instante.") === null);
  t("par — a negada não leva", lv("Não vou levar o Wynn a lugar nenhum.") === null);
  t("par — a pergunta não leva", lv("Posso levar o Wynn comigo?") === null);
  const d = lv("Levo o Wynn comigo.");
  t("o artigo antes do nome não o tira do objeto; «comigo» não é destino", d && d.quem === "Wynn" && d.destino === "");
  const e = lv("Conduzo Wynn até Bera Sal-Grosso.");
  t("o destino pelo nome de quem recebe", e && e.quem === "Wynn" && e.pessoaDestino === "Bera Sal-Grosso" && !e.relacao);
  const f = lv("Levo Wynn para a casa de Bera.");
  t("a casa de alguém é esse alguém (o dono não é quem vai)", f && f.quem === "Wynn" && f.pessoaDestino === "Bera Sal-Grosso");
  const g = lv("Escolto o Edric até a Forja Velha.");
  t("outro verbo da classe (escoltar), outra pessoa, um sítio pelo nome", g && g.quem === "Edric Mão-de-Cera" && g.destino === "a forja velha");
  const h = lv("Vou buscar a Ilsa.");
  t("o trazer/buscar é marcado (a pessoa longe é ir até ela, e não recusa)", h && h.quem === "Ilsa Corda-Fina" && h.traz && !h.presente);
  t("par — o clítico retoma a coisa mais perto, e não a pessoa citada antes dela", lv("Bera largou o lampião na mesa; vou levá-lo comigo.") === null && lv("Edric trouxe a corda e eu a levo até a forja.") === null);
  t("…e, sem coisa no meio, retoma a pessoa", (lv("Chamo Wynn pelo nome e o levo de volta para a avó.") || {}).quem === "Wynn");
  const i = lv("Levo-o para a Lanterna Torta.", { anteriores: [] });
  t("o clítico colado sem ninguém nomeado antes: pode ser uma coisa — não lê", i === null);
  const j = lv("Ilsa, venha comigo.");
  t("chamar quem não está à vista: lido, e ausente", j && j.quem === "Ilsa Corda-Fina" && !j.presente);
}

sec("§2 AD1 — a porta: faz, propõe, pergunta ou recusa");
{
  const a = porta("Wynn, vem comigo.");
  t("sem destino, à vista: faz (o convite de sempre) — quem vai é dito", a && a.caminho === "faz" && a.tipo === "levar" && a.leva === "Wynn");
  const b = porta("Seguro o braço de Wynn e o levo de volta para a avó dele.");
  t("a relação resolve pela ficha: o cartão «Ir até» onde a avó anda, com quem vem", b && b.caminho === "cartao" && b.tipo === "ausente" && b.leva === "Wynn" && b.leitura.ausente.nome === "Bera Sal-Grosso");
  const pb = b && aPropostaDaFrase({ ...b.leitura, ausente: { ...b.leitura.ausente, quem: ["Wynn vai com você"] } }, BASE.estado);
  t("…e o cartão vira «Ir até o Celeiro de Sal», com a linha de quem vem e o alvo para o clique", pb && /Ir até o Celeiro de Sal/.test(pb.verbo) && pb.linhas.includes("Wynn vai com você") && pb.dados.ausente && pb.dados.ausente.leva === "Wynn" && pb.dados.ausente.alvo.nome === "O Celeiro de Sal");
  const c = porta("Escolto o Edric até a Forja Velha.");
  t("um sítio daqui pelo nome: o «Ir até» esse sítio", c && c.caminho === "cartao" && c.tipo === "ausente" && c.leitura.ausente.lugar === "A Forja Velha");
  const pc = c && aPropostaDaFrase(c.leitura, BASE.estado);
  t("…o cartão do sítio, sem pessoa a procurar", pc && /Ir até a Forja Velha/.test(pc.verbo) && pc.dados.ausente.alvo.nome === "A Forja Velha");
  const d = porta("Levo o Wynn até a Lanterna Torta.");
  t("o destino é onde o herói já está: faz (a entrega é aqui)", d && d.caminho === "faz");
  const e = porta("Levo Wynn para Pedra do Corvo.");
  t("outra cidade: o «Partir», com quem vem", e && e.caminho === "cartao" && e.tipo === "viagem" && e.leitura.viagem.destino === "Pedra do Corvo" && e.leva === "Wynn");
  const f = porta("Levo Wynn para o pântano das rãs.");
  t("o destino que nada liga: a pergunta, nunca um lugar chutado", f && f.caminho === "pergunta" && /Para onde você quer levar Wynn/.test(f.linha));
  const g = porta("Ilsa, venha comigo.");
  t("ausente: a recusa dita, com onde anda, «isto não aconteceu» na tela e o veto na prosa", g && g.caminho === "recusa" && /Ilsa Corda-Fina não está aqui/.test(g.linha) && /Poço das Garças/.test(g.linha) && /Isto não aconteceu/.test(g.linha) && /não está aqui/.test(g.veto));
  t("par — buscar quem está longe não é recusa (a procura de gente leva até lá)", (() => { const r = porta("Vou buscar a Ilsa."); return !r || r.caminho !== "recusa"; })());
  t("quem já anda com o herói não é chamado de novo", porta("Wynn, vem comigo.", { companhia: ["Wynn"], presentes: ["Wynn", "Edric Mão-de-Cera"] }) === null);
  const h = porta("Levo o Wynn de volta para a avó.", { companhia: ["Wynn"], presentes: ["Wynn", "Edric Mão-de-Cera"] });
  t("…mas leva-o a um destino: o cartão (ele já vem)", h && h.caminho === "cartao" && h.leva === "Wynn");
  const i = porta("Conduzo Wynn até Edric.");
  t("quem recebe está à vista: faz (a entrega é aqui)", i && i.caminho === "faz");
  const j = porta("Levo Wynn até Ilsa.");
  t("quem recebe anda noutra cidade: o «Partir» para lá", j && j.caminho === "cartao" && j.tipo === "viagem" && j.leitura.viagem.destino === "Pedra do Corvo");
  t("par — levar coisa não abre porta nenhuma de levar", (() => { const r = porta("Levo o pão quente para a avó do Wynn."); return !r || r.tipo !== "levar" && !r.leva; })());
  t("na estrada a porta do levar não abre (o rumo é seguir ou voltar)", aPortaDoLevar("Wynn, vem comigo.", { ...BASE, jornada: null }) !== null && (() => { const r = porta("Wynn, vem comigo.", { jornada: { de: "Vau Cinzento", para: "Pedra do Corvo", totalMin: 480, andadoMin: 120, estado: "em_curso" } }); return !r || !r.leva; })());
  t("quem já vem e quem recebe está à vista: nada a fazer (não é recrutado de novo)", porta("Conduzo Wynn até Edric.", { companhia: ["Wynn"] }) === null);
  t("a frase de dois pedidos: o andar da outra oração é o cartão (o chamado vai nele), não o «faz»", (() => { const r = porta("Wynn, vem comigo: partimos agora para Pedra do Corvo."); return r && r.caminho === "cartao" && r.tipo === "viagem" && r.leitura.viagem.destino === "Pedra do Corvo"; })());
  t("quem não é da quest e não vem: o veredito antes do clique, com o porquê da ficha dela", aLinhaDeQuemNaoVem("Edric", { resposta: "recusa", porques: ["ninguém sabe quem você é"] }) === "⚑ Edric não vem com você: ninguém sabe quem você é.");
  t("…ou o que ela quer; e quem aceita não ganha linha de recusa", aLinhaDeQuemNaoVem("Edric", { resposta: "exige", exigencia: { o: "◉ 20 adiantadas" } }) === "⚑ Edric quer ◉ 20 adiantadas." && aLinhaDeQuemNaoVem("Edric", { resposta: "aceita", porques: [] }) === "");
}

sec("§3 o destino por relação resolve pela ficha");
{
  t("o passo que pede alguém ao lado diz quem recebe", JSON.stringify(aEntregaDoPasso(PASSOS, "Wynn")) === JSON.stringify({ pessoa: "Bera Sal-Grosso" }));
  t("…e, sem outra pessoa, o lugar do passo", JSON.stringify(aEntregaDoPasso([{ quest: "q", candidatos: { pessoa: [{ nome: "Wynn", predicado: "acompanha" }] }, lugares: [{ nome: "O Celeiro de Sal" }] }], "Wynn")) === JSON.stringify({ lugar: "O Celeiro de Sal" }));
  t("sem passo que a ligue, nada (quem chama pergunta)", aEntregaDoPasso(PASSOS, "Edric") === null && aEntregaDoPasso([], "Wynn") === null);
  for (const [f, q] of [["Levo o Wynn para quem o espera.", "o relativo"], ["Levo o Wynn para a sua família.", "o possessivo"], ["Levo o Wynn de volta.", "a volta"], ["Levo o Wynn para casa.", "o nome comum sem artigo"]]) {
    const r = porta(f);
    t(`${q}: a relação vai a quem a quest liga (o «Ir até» onde a avó anda)`, (r && r.caminho === "cartao" && r.leitura.ausente && r.leitura.ausente.nome === "Bera Sal-Grosso") || (q === "a volta" && r && r.caminho === "faz"), r && r.caminho);
  }
  t("par — o nome próprio sem artigo é lugar, não relação («para Pedra do Corvo»)", (() => { const r = lv("Levo o Wynn para Pedra do Corvo."); return r && !r.relacao; })());
  t("par — sem ligação, a relação pergunta (Edric não é de quest nenhuma)", (() => { const r = porta("Levo o Edric para casa."); return r && r.caminho === "pergunta"; })());
}

sec("§4 AD2 — o núcleo genérico não casa sozinho");
{
  t("«para casa» não é «a casa de muda»", soONucleoGenerico("vou levar voce para casa", "a casa de muda") && lugarPedido("Vou levar você para casa.", SITIOS) === null);
  t("par — o nome inteiro casa", lugarPedido("Vou até a casa de muda.", SITIOS)?.nome === "a casa de muda");
  t("par — o qualificador dito casa («o celeiro de sal» por «sal»)", !soONucleoGenerico("vou ao sal", "O Celeiro de Sal"));
  t("o núcleo dito acha pelo tipo, quando o tipo existe (a outra leitura)", lugarPedido("Vou à forja.", SITIOS)?.nome === "A Forja Velha");
  t("um nome de uma palavra só não tem qualificador: casa", !soONucleoGenerico("vou a forja", "A Forja"));
  /* cidades geradas por semente: nenhuma frase que só diz o núcleo abre um sítio com qualificador por nome —
     ou não acha nada, ou acha pelo tipo que a palavra pede */
  let casos = 0, ruins = [];
  const portes = ["capital", "cidade", "vila", "aldeia"];
  for (let k = 0; k < 24; k++) {
    const cid = { nome: `Cidade ${k}`, porte: portes[k % 4], tipo: portes[k % 4], bioma: ["planicie", "floresta", "montanha", "costa"][k % 4] };
    let ls = [];
    try { ls = [...locaisDaCidade(`semente-ad-${k}`, cid, "Fantasia medieval", null).map((l) => ({ ...l, onde: "dentro" })), ...arredoresDaCidade(`semente-ad-${k}`, cid).map((a) => ({ ...a, onde: "arredores" }))]; } catch { ls = []; }
    for (const l of ls) {
      const ws = String(l.nome).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["das", "dos", "uma"].includes(w));
      if (ws.length < 2) continue;
      for (const w of ws) {
        if (!soONucleoGenerico(`vou para ${w}`, l.nome)) continue;
        casos++;
        const r = lugarPedido(`Vou para ${w}.`, ls);
        if (r && r.nome === l.nome && !tiposPedidos(w).includes(l.tipo)) ruins.push(`${w} → ${l.nome}`);
      }
    }
  }
  t(`cidades por semente: o núcleo só nunca casa o nome com qualificador (${casos} casos)`, casos >= 20 && !ruins.length, ruins.slice(0, 4).join("; "));
}

sec("§5 AD3 — um movimento, uma conta");
{
  const cid = { nome: "Vau Cinzento", coord: { x: 10, y: 10 } };
  const mapa = { cidades: [cid] };
  const dentro = { cidadeAtual: "Vau Cinzento", lugar: { nome: "A Lanterna Torta", distancia: "dentro" }, dia: 3, mapa };
  const fora = { ...dentro, lugar: { nome: "a casa de muda", distancia: "arredores" }, daqui: 47 };
  const alvo = { nome: "A Forja Velha", onde: "dentro" };
  t("de dentro dos muros, o passo de dentro", oPassoNaCidade(dentro, alvo).minutos === TEMPO_DA_CAMINHADA.dentro);
  t("de fora dos muros, o caminho começa por voltar a eles (47 + 5)", oPassoNaCidade(fora, alvo).minutos === 47 + TEMPO_DA_CAMINHADA.dentro);
  t("…e a caminhada de verdade aparece no relógio da tela", oPassoNaCidade(fora, alvo).caminhadaNaTela === true && oPassoNaCidade(dentro, alvo).caminhadaNaTela === false);
  t("de fora, sem os minutos do arredor, a caminhada de fora da tabela (nunca os 5 de dentro)", oPassoNaCidade({ ...fora, daqui: undefined }, alvo).minutos === TEMPO_DA_CAMINHADA.arredores + TEMPO_DA_CAMINHADA.dentro);
  t("de um arredor a outro, as duas caminhadas", oPassoNaCidade(fora, { nome: "O Moinho Torto", onde: "arredores", minutos: 30 }).minutos === 77);
  t("o cartão da proposta mostra a mesma conta de fora", (() => { const p = aPropostaDaFrase({ frase: "vou à forja", passo: { nome: "A Forja Velha", onde: "dentro", minutos: oPassoNaCidade(fora, alvo).minutos, cidade: "Vau Cinzento" } }, {}); return p && p.minutos === 52; })());
  const j = abrirViagem({ de: "Vau Cinzento", para: "Pedra do Corvo", rota: { dias: 1 } });
  const pr = progressoDaViagem(j);
  t("a estrada do cartão na conta da jornada: um dia de rota são as horas que a tela conta", aEstradaDoCartao(1) === `${pr.horasTotais} h` && minutosDaRota(1) === j.totalMin);
  t("mais de um dia de marcha é dito em dias", aEstradaDoCartao(3) === "3 dias" && aEstradaDoCartao(0) === "");
  t("o cartão de partir diz a mesma estrada", (() => { const p = aPropostaDaFrase({ frase: "partimos para Pedra do Corvo", viagem: { destino: "Pedra do Corvo", dias: 1 } }, {}); return p && p.linhas.some((l) => l === `${pr.horasTotais} h de estrada`); })());
  const enc = { fase: "escolha", criatura: "Batedor", quantos: 2, quemViu: "heroi", percepcao: { pericia: "percepcao", d20: 13, bonus: 2, total: 15, cd: 12, passou: true } };
  const pe = pautaDoEncontro(enc);
  t("o dado do sinal que passou vai no fato da escolha (a mesma conta da bandeja)", /Percepção 15 contra 12: passou/.test(pe.acabou[0]), pe.acabou[0]);
  t("par — o sinal automático (sem dado) não inventa conta", !/contra/.test(pautaDoEncontro({ ...enc, percepcao: { pericia: "percepcao", automatico: "sucesso", total: null, cd: 12, passou: true } }).acabou[0]));
}

sec("§6 a fiação no App");
{
  t("o turno: levar quem está à vista é o convite de sempre (convidarNpc), pela frase", /if \(rP && rP\.caminho === "faz" && rP\.tipo === "levar" && rP\.leva\) \{[\s\S]{0,300}convidarNpc\(rP\.leva, \{ daFrase: true \}\);/.test(APP));
  t("a proposta: o «faz» não vira cartão", /lf\.portaDoLugar\.caminho === "recusa" \|\| lf\.portaDoLugar\.caminho === "faz"/.test(APP));
  /* 08/12 (Pacote AH): a chamada ganhou o terceiro argumento — o convite curto (oConviteCurto: o sítio daqui, e onde
     quem não vem fica); a intenção é a mesma: juntar quem vai ANTES de andar pelo mapa */
  t("o clique do «Ir até» junta quem vai antes de andar", /if \(d\.ausente\.leva\) juntarQuemAFraseChama\(p\.frase, d\.ausente\.leva, oConviteCurto\([^;]*\)\);[\s\S]{0,120}irAoLugarPeloMapa\(d\.ausente\.alvo\)/.test(APP));
  t("o clique do «Partir» junta quem a porta diz", /juntarQuemAFraseChama\(acao, r && r\.leva\)/.test(APP));
  /* 08/12 (Pacote AH): o veredito segue o mesmo; a linha leva o convite curto («curto») quando o ir é até um sítio daqui */
  t("o cartão diz quem vem pelo veredito (aLinhaDeQuemVem → aLinhaDeQuemNaoVem)", /return aLinhaDeQuemNaoVem\(nome, vereditoDoConvite\(nome\), curto\) \|\| vem;/.test(APP));
  t("o retrato leva a companhia; os passos na cidade levam os minutos de onde o herói está", /companhia: \(\(\) => \{ try \{ return aCompanhiaDe\(p\)/.test(APP) && (APP.match(/daqui: osMinutosDaqui\(\)/g) || []).length === 4);
  t("quem já anda com o herói não é juntado de novo (não vira recruta)", /quem já anda com o herói não é chamado de novo \(o convite o poria no grupo\)/.test(APP));
  t("as linhas moram em tabela", !!A_PORTA_DO_LUGAR.levarAlguem.ausente && !!O_ACOMPANHANTE.naoVem && !!O_ACOMPANHANTE.levarPessoa.relacao);
}

console.log(`\nlevar alguém por frase: ${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
