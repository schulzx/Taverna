/* ============================================================
   teste-o-teto-e-os-miudos.mjs — O TETO DO PEDIDO E OS MIÚDOS DA 22.ª
   (03/12/2026, Pacote J do segundo passo do lote da 21.ª)

   R6. A 22.ª sessão mandou ao Narrador 83.338 caracteres no turno 18 (uma
   luta na estrada); o teto é ~82 mil e a régua antiga dizia ~77 mil, porque
   media só o system. A régua nova (o-pior-pedido.mjs) monta o PEDIDO
   INTEIRO pela peça do jogo, na pior cena — a luta com o bando mais cheio
   que o jogo deixa nascer, o Druida de nível 20 com a lista inteira, o
   grupo de três, a quest aberta, o léxico no teto, a campanha longa e a
   janela de histórico mais comprida —, em três lugares, com luta e sem
   ela. Esta suíte é a catraca: o pior caso passa do teto, ela fica
   vermelha. E prova que o que saiu é o que não serve à cena, e que os
   vetos e os fatos de ferro ficaram.

   Os miúdos, cada um pela classe:
     1. o paradeiro que o sistema afirmou não ganha um segundo na prosa;
     2. a perícia do «Do seu jeito» sai do gesto, e não cai em Atletismo;
     3. o «se falhar» do cartão (e as irmãs) em PT-BR;
     4. «Do que é feito(a)» no sexo do herói;
     5. o molde do mundo sorteado entre os do gênero.

   Casos novos; nenhum texto de sessão real.
   ============================================================ */
import { readFileSync } from "node:fs";
import { TETO_DO_PEDIDO, tamanhoDoPedido } from "../src/o-teto-do-pedido.js";
import { oPiorPedido, aPiorCena, LEX_CHEIO, LUGARES_DO_PIOR } from "./o-pior-pedido.mjs";
import { NA_LUTA_DA_ESTRADA, EM_QUALQUER_LUTA, eLutaNaEstrada, cidadeDaRelevancia, calaNaLuta, calaNaLutaDaEstrada } from "../src/a-luta-na-estrada.js";
import { HABILIDADES_PROMPT, CABECA_DA_REGRA_PROPRIA, LINHAS_DA_REGRA_PROPRIA, regrasPropriasDe, habilidadesDaFicha } from "../src/habilidades.js";
import { resumoErmos } from "../src/ermos.js";
import { portasAbertas, PORTAS_DA_CENA } from "../src/prompt.js";
import { NAO_SE_FUNDA_NO_ERMO, CELULAS_PROMPT } from "../src/celulas.js";
import { ROTULOS_DO_TABULEIRO } from "../src/grid.js";
import { LUGAR_NAO_E_CENA } from "../src/cena.js";
import { CLASSES } from "../src/classes.js";
import { O_BALANCO_DO_TURNO, oRetratoDoMundo, oBalancoDoTurno } from "../src/motor/o-balanco-do-turno.js";
import { O_SEGUNDO_PARADEIRO, oSegundoParadeiro, conferirOBalanco } from "../src/motor/o-conferente-da-prosa.js";
import { O_GESTO_DO_SEU_JEITO, aPericiaDoGesto, O_SEU_JEITO, comOSeuJeito, DESFECHOS_DO_ENCONTRO, oEncontroNaEstrada, avistar } from "../src/encontro-na-estrada.js";
import { PERICIAS } from "../src/pericias.js";
import { ROTULOS_DA_FICHA, textoNoSexo, sortearMesa, trocarNoMundo, generoPorId } from "../src/criacao-da-mesa.js";
import { moldesDoGenero, moldesDisponiveis, MOLDES } from "../src/moldes.js";
import { oPedidoDoTurno } from "../src/motor/pedido-do-turno.js";
import { semearACasa } from "../src/semente.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const ler = (arq) => readFileSync(new URL(arq, import.meta.url), "utf8");

/* ================= R6 · O TETO ================= */
sec("R6 · 1. o teto é um número de tabela, e mede o pedido que vai à rede");
{
  t("TETO_DO_PEDIDO é congelado e diz o porquê", Object.isFrozen(TETO_DO_PEDIDO) && TETO_DO_PEDIDO.chars === 82000 && typeof TETO_DO_PEDIDO.porque === "string");
  t("o histórico do pior caso fica acima das médias medidas (335–385 · 40–94)", TETO_DO_PEDIDO.historico.letrasDaNarrativa >= 385 && TETO_DO_PEDIDO.historico.letrasDaFrase >= 94);
  /* o bando mais cheio que o jogo deixa nascer: o teto que encontros.js e emboscada.js passam a quantosPara */
  const enc = ler("../src/encontros.js"), emb = ler("../src/emboscada.js");
  const tetos = [...enc.matchAll(/quantosPara\([^)]*\{ max: (\d+) \}/g), ...emb.matchAll(/quantosPara\([^)]*\{ max: (\d+) \}/g)].map((m) => Number(m[1]));
  t("os inimigos do pior caso são o maior bando que o encontro e a emboscada deixam nascer", tetos.length >= 2 && TETO_DO_PEDIDO.inimigos === Math.max(...tetos), J(tetos));
  const corpo = { system: "ab", messages: [{ role: "user", content: "c" }], maxTokens: 800, formato: "json", tarefa: "narrar" };
  t("tamanhoDoPedido é o JSON do corpo, com o cache", tamanhoDoPedido(corpo) === JSON.stringify({ ...corpo, cache: {} }).length);
  t("tamanhoDoPedido aguenta lixo", tamanhoDoPedido(null) === JSON.stringify({ system: "", messages: [], maxTokens: 0, formato: "", tarefa: "", cache: {} }).length);
}

sec("R6 · 2. A CATRACA: o pior pedido, em cada lugar, com a luta e sem ela, cabe no teto");
const PIOR = {};
for (const onde of LUGARES_DO_PIOR) for (const luta of [true, false]) {
  const r = oPiorPedido({ onde, luta });
  PIOR[`${onde}|${luta ? "luta" : "paz"}`] = r;
  console.log(`      ${onde} ${luta ? "na luta" : "em paz"}: ${r.tamanho} (system ${r.system} · última ${r.ultima} · histórico ${r.historico} em ${r.mensagens} mensagens)`);
  t(`${onde}, ${luta ? "na luta" : "em paz"}: ${r.tamanho} ≤ ${TETO_DO_PEDIDO.chars}`, r.tamanho <= TETO_DO_PEDIDO.chars);
  t(`${onde}, ${luta ? "na luta" : "em paz"}: nenhum órgão estourou ao montar`, r.calados.length === 0, J(r.calados));
}
{
  const r = PIOR["estrada|luta"];
  t("a régua é a pior: 47 mensagens na janela e 12 inimigos no tabuleiro", r.mensagens === 47 && (aPiorCena().estado.combate.inimigos.length === TETO_DO_PEDIDO.inimigos));
  t("a régua é a pior: o Druida de nível 20 com a lista inteira preparada", (() => { const p = aPiorCena().estado.personagem; const dru = CLASSES.find((c) => c.nome === "Druida"); return p.nivel === 20 && p.habilidades.length === dru.habilidades.length && p.preparadas.length === dru.habilidades.length; })());
  t("a régua é a pior: o léxico no teto de todos os campos", aPiorCena().estado.mundo.lexico === LEX_CHEIO);
}

sec("R6 · 3. o que FICOU na pior luta: os vetos, os fatos de ferro, o chão e quem está");
{
  const est = PIOR["estrada|luta"], cid = PIOR["cidade|luta"], mm = PIOR["masmorra|luta"];
  const tudo = (r) => r.pedido.system + "\n" + r.pedido.messages.map((m) => m.content).join("\n");
  for (const [nome, r] of [["estrada", est], ["cidade", cid], ["masmorra", mm]]) {
    const x = tudo(r);
    t(`${nome}: o NÃO PODE da pauta continua`, /NÃO PODE/.test(x));
    t(`${nome}: QUEM ESTÁ EM CENA, com a lista que fecha`, /QUEM ESTÁ EM CENA/.test(x) && x.includes(LUGAR_NAO_E_CENA.fecho));
    t(`${nome}: as cidades que o herói conhece («só estas existem») e o AINDA NO ESCURO`, /só estas existem/.test(x) && /AINDA NO ESCURO/.test(x));
    t(`${nome}: o cânone e as pessoas conhecidas`, /CÂNONE/.test(x) && /PESSOAS CONHECIDAS/.test(x));
    t(`${nome}: a COESÃO DE RESULTADO e o COMBATE RESOLVIDO PELO SISTEMA`, /COESÃO DE RESULTADO/.test(x) && /COMBATE RESOLVIDO PELO SISTEMA/.test(x));
    t(`${nome}: o tabuleiro diz que as posições são fato`, x.includes(ROTULOS_DO_TABULEIRO.fato));
  }
  const xe = tudo(est);
  t("estrada: a VIAGEM PAUSADA diz o trecho e que a estrada espera", /VIAGEM PAUSADA/.test(xe));
  t("estrada: o veto de fundar povoado no ermo fica de pé na luta", xe.includes(NAO_SE_FUNDA_NO_ERMO));
  t("estrada: PRESENTES é o trecho, e não a cidade de partida", /- PRESENTES na estrada \(/.test(xe) && !/- PRESENTES em /.test(xe));
  t("cidade: os locais e a gente da cidade onde se luta ficam («use ISTO, não invente»)", /O QUE EXISTE EM (?!<)/.test(tudo(cid)));
}

sec("R6 · 4. o que CALOU na pior luta (e volta na paz)");
{
  const est = PIOR["estrada|luta"], cid = PIOR["cidade|luta"];
  const estP = PIOR["estrada|paz"], cidP = PIOR["cidade|paz"];
  const tudo = (r) => r.pedido.system + "\n" + r.pedido.messages.map((m) => m.content).join("\n");
  const [xe, xc, xeP, xcP] = [est, cid, estP, cidP].map(tudo);
  t("estrada na luta: os locais e a gente da cidade de partida calam", !/O QUE EXISTE EM (?!<)/.test(xe));
  t("em qualquer luta: os sítios fora dos muros calam (e voltam na paz da cidade)", !/FORA DOS MUROS/.test(xe) && !/FORA DOS MUROS/.test(xc) && /FORA DOS MUROS/.test(xcP));
  t("em qualquer luta: a forma da cidade cala (e volta na paz)", !/A FORMA DAQUI/.test(xc) && /A FORMA DAQUI/.test(xcP));
  t("em qualquer luta: as bancas abertas calam (e voltam na paz)", !/BANCAS ABERTAS/.test(xc) && /BANCAS ABERTAS/.test(xcP));
  t("na luta da cidade: NA CIDADE cala, a lista de PRESENTES fecha", !/- NA CIDADE \(/.test(xc) && /- PRESENTES em /.test(xc));
  t("na luta: o mural, o preparo de magia e os destinos por descrição calam (e voltam na paz)",
    !/TRABALHO DO MUNDO/.test(xe) && !/MAGIA PREPARADA/.test(xe) && !/DESTINOS POR DESCRIÇÃO/.test(xe)
    && /TRABALHO DO MUNDO/.test(xeP) && /DESTINOS POR DESCRIÇÃO/.test(xeP));
  t("na luta: a DIVERSIDADE VIVA e a PROFISSÃO DO HERÓI calam (e voltam na paz)", !/DIVERSIDADE VIVA/.test(xe) && !/PROFISSÃO DO HERÓI \(/.test(xe) && /DIVERSIDADE VIVA/.test(xeP) && /PROFISSÃO DO HERÓI \(/.test(xeP));
  t("na luta: a linha que contradizia o tamanho da resposta («2-4 frases») e a dos ATAQUES MÚLTIPLOS (a AÇÃO DE TURNO já o diz) saíram", !/mantenha a narrativa CURTA/.test(xe) && !/ATAQUES MÚLTIPLOS DO HERÓI/.test(xe) && /AÇÃO DE TURNO DO HERÓI/.test(xe));
  t("na luta da estrada: os suprimentos dão lugar à exaustão (o ritmo da estrada não decide um golpe)", !/SUPRIMENTOS:/.test(xe) || !/ritmo/i.test((xe.match(/SUPRIMENTOS:[^\n]*/) || [""])[0]));
}

sec("R6 · 4b. a sentinela: o pedido que a régua não imaginou avisa, e não se corta");
{
  const { estado, entrada } = aPiorCena({ onde: "estrada" });
  const gigante = { ...estado, render: { ...estado.render, historico: estado.render.historico.map((m) => ({ ...m, content: m.content.repeat(6) })) } };
  semearACasa("a sentinela");
  const calados = [];
  const r = oPedidoDoTurno(gigante, entrada, { calou: (o) => calados.push(o) });
  t("passou do teto: o calou avisa «o pedido passou do teto», e o pedido segue inteiro", tamanhoDoPedido(r.pedido) > TETO_DO_PEDIDO.chars && calados.includes("o pedido passou do teto"), J(calados));
  t("o pior caso da régua não dispara a sentinela", PIOR["estrada|luta"].calados.length === 0);
}

sec("R6 · 5. as tabelas da luta");
{
  t("NA_LUTA_DA_ESTRADA: cada chave diz se cala e por quê", Object.values(NA_LUTA_DA_ESTRADA).every((x) => typeof x.cala === "boolean" && typeof x.porque === "string" && x.porque.length > 20));
  t("EM_QUALQUER_LUTA: cada chave cala e diz por quê", Object.values(EM_QUALQUER_LUTA).every((x) => x.cala === true && x.porque.length > 20));
  t("as duas tabelas não disputam a mesma chave", Object.keys(NA_LUTA_DA_ESTRADA).every((k) => !Object.prototype.hasOwnProperty.call(EM_QUALQUER_LUTA, k)));
  const luta = { combate: {} }, jorn = { jornada: { de: "A", para: "B" } };
  t("eLutaNaEstrada: luta e jornada; nunca na masmorra aberta; nunca lixo", eLutaNaEstrada({ ...luta, ...jorn }) && !eLutaNaEstrada(luta) && !eLutaNaEstrada(jorn) && !eLutaNaEstrada({ ...luta, ...jorn, masmorra: { nome: "x" } }) && eLutaNaEstrada({ ...luta, ...jorn, masmorra: { encerrada: true } }) && !eLutaNaEstrada(null));
  t("calaNaLutaDaEstrada: só na luta da estrada, só o que a tabela manda", calaNaLutaDaEstrada("daqui", { ...luta, ...jorn }) && !calaNaLutaDaEstrada("daqui", jorn) && !calaNaLutaDaEstrada("viagem", { ...luta, ...jorn }) && !calaNaLutaDaEstrada("inventada", { ...luta, ...jorn }));
  t("calaNaLuta: em qualquer luta, só o que a tabela manda; sem luta nada", calaNaLuta("mercado", luta) && calaNaLuta("povoar", luta) && calaNaLuta("arredores", luta) && !calaNaLuta("mercado", {}) && !calaNaLuta("daqui", luta) && !calaNaLuta("toString", luta));
  t("cidadeDaRelevancia: a cidade do registo só em paz e fora da estrada e da masmorra", cidadeDaRelevancia({ cidadeAtual: "Vau" }) === "Vau" && cidadeDaRelevancia({ cidadeAtual: "Vau", ...jorn }) === "" && cidadeDaRelevancia({ cidadeAtual: "Vau", ...luta }) === "" && cidadeDaRelevancia({ cidadeAtual: "Vau", masmorra: { nome: "m" } }) === "" && cidadeDaRelevancia({ cidadeAtual: "Vau", masmorra: { encerrada: true } }) === "Vau" && cidadeDaRelevancia(null) === "");
}

sec("R6 · 6. as portas da luta");
{
  const P = (c) => portasAbertas(c);
  t("o preparo de magia: quem conjura, fora da luta", P({ conjura: true }).preparo && !P({ conjura: true, emCombate: true }).preparo && P({ conjura: true, emCombate: true }).magia);
  t("a presença divina: na luta, só com o envelope dela ou o herói desperto", !P({ emCombate: true }).presenca && P({ emCombate: true, temPresenca: true }).presenca && P({ emCombate: true, despertou: true }).presenca);
  t("o mural: com missão, fora da luta (a missão continua na luta)", P({ temMissao: true }).mural && !P({ temMissao: true, emCombate: true }).mural && P({ temMissao: true, emCombate: true }).missao);
  t("o ermo cala na luta e o veto de fundar fica (ermoNaLuta)", !P({ emCombate: true, emViagem: true }).ermo && P({ emCombate: true, emViagem: true }).ermoNaLuta && !P({ emViagem: true }).ermoNaLuta && !P({ emCombate: true, emMasmorra: true }).ermoNaLuta);
  t("a cidade e a viagem calam na luta", !P({ emCidade: true, emCombate: true }).cidade && P({ emCidade: true }).cidade && !P({ emViagem: true, emCombate: true }).viagem && P({ emViagem: true }).viagem);
  t("sem cena, todas as portas abrem (quem chama sem o objeto recebe o prompt inteiro)", Object.values(portasAbertas(null)).every(Boolean) && PORTAS_DA_CENA.every((p) => typeof p.porque === "string"));
  t("o veto de fundar mora numa linha só, e o bloco do ermo a leva", CELULAS_PROMPT.endsWith(NAO_SE_FUNDA_NO_ERMO) && /PROIBIDO fundar povoado/.test(NAO_SE_FUNDA_NO_ERMO));
}

sec("R6 · 7. a regra própria pela família da ficha");
{
  t("o bloco inteiro é a cabeça e as linhas da tabela, na ordem", HABILIDADES_PROMPT === [CABECA_DA_REGRA_PROPRIA, ...LINHAS_DA_REGRA_PROPRIA.map((l) => l.linha)].join("\n"));
  t("fora de um turno (sem lista): o bloco inteiro", habilidadesDaFicha(null) === HABILIDADES_PROMPT && habilidadesDaFicha(undefined) === HABILIDADES_PROMPT);
  t("lista sem família conhecida: o bloco inteiro (regra pela metade é pior que regra a mais)", habilidadesDaFicha([]) === HABILIDADES_PROMPT && habilidadesDaFicha(["nada"]) === HABILIDADES_PROMPT);
  const um = LINHAS_DA_REGRA_PROPRIA[0];
  t("uma família: a cabeça e a linha dela, só", habilidadesDaFicha([um.id]) === `${CABECA_DA_REGRA_PROPRIA}\n${um.linha}`);
  const dru = CLASSES.find((c) => c.nome === "Druida");
  const ids = regrasPropriasDe([{ habilidades: dru.habilidades }]);
  t("o Druida: as famílias que a ficha dele tem (forma, entre elas), e não as oito", ids.includes("forma") && ids.length < LINHAS_DA_REGRA_PROPRIA.length, J(ids));
  t("regrasPropriasDe aguenta lixo", J(regrasPropriasDe(null)) === "[]" && J(regrasPropriasDe([null, { habilidades: [null] }])) === "[]");
}

sec("R6 · 8. a exaustão na luta");
{
  t("na luta, sem exaustão: nada", resumoErmos(null, 0, null, 1, { luta: true }) === "");
  const ex = resumoErmos(null, 2, null, 1, { luta: true });
  t("na luta, com exaustão: só a linha dela", /^EXAUSTÃO nível 2/.test(ex) && !/bração|bágua|btocha/i.test(ex));
  t("fora da luta: o resumo de sempre (o quinto argumento ausente)", resumoErmos(null, 2, null, 1) === resumoErmos(null, 2, null, 1, null) && resumoErmos(null, 0, null, 1).length > 0);
}

/* ================= OS MIÚDOS ================= */
sec("M1 · o paradeiro que o sistema afirmou não ganha um segundo");
{
  const B = O_BALANCO_DO_TURNO;
  const OUVIDO = { pessoas: [{ nome: "Tessa Ruiva", papel: "ferreira" }], grupo: ["Dario"], ausentes: [{ nome: "Teobaldo Junco", onde: "a Forja Velha" }, { nome: "Quirino Sal", onde: "" }], conhecidos: [], ficha: {} };
  const aqui = () => oRetratoDoMundo({ cidade: "Vau Claro", lugar: { nome: "Taverna do Sino" }, presentes: ["Tessa Ruiva"], grupo: ["Dario"], passos: [] });
  const bal = (frase) => oBalancoDoTurno({ frase, ouvido: OUVIDO, antes: aqui(), depois: aqui(), lugares: [{ nome: "Vau Claro" }, { nome: "Forja Velha" }], saber: { cidadeAtual: "Vau Claro" }, calado: true, turno: 5 });
  const r = bal("falo com Teobaldo Junco sobre o preço do conserto");
  const vs = (r && r.pauta && r.pauta.naoPode) || [];
  t("com o lugar sabido, o mesmo veto proíbe a cena e o OUTRO lugar", vs.some((v) => /Teobaldo Junco aparecer, falar ou agir nesta cena, ou estar em outro lugar que não na Forja Velha/.test(v)), J(vs));
  const q = bal("falo com Quirino Sal sobre a estrada");
  const vq = (q && q.pauta && q.pauta.naoPode) || [];
  t("sem lugar sabido, o veto de sempre (não há outro lugar a proibir)", vq.some((v) => /Quirino Sal aparecer, falar ou agir nesta cena/.test(v)) && !vq.some((v) => /outro lugar que não/.test(v)), J(vq));
  t("o veto com lugar é tabela (pessoaLugar), e cabe no corte de 160", typeof B.vetos.pessoaLugar === "string" && B.vetos.pessoaLugar.replace("{N}", "x".repeat(40)).replace("{L}", "y".repeat(40)).length <= 160);

  const S = O_SEGUNDO_PARADEIRO;
  const N = "Teobaldo Junco", L = "a Forja Velha";
  const corta = (p) => oSegundoParadeiro(p, N, L).frases;
  t("«Teobaldo está no Arquivo das Cartas.» — outro lugar: sai", corta("A ferreira limpa as mãos. Teobaldo está no Arquivo das Cartas. Volte amanhã.").join("|") === "Teobaldo está no Arquivo das Cartas.");
  t("a frase sem sujeito logo depois do nome: «— Teobaldo? Desceu pro Cais Velho.» sai", corta("— Teobaldo? Desceu pro Cais Velho. Ninguém o viu voltar.").join("|") === "Desceu pro Cais Velho.");
  t("o PAR: o lugar certo na frase fica («foi ao Cais, e agora está na Forja Velha»)", corta("Teobaldo foi ao Cais Velho de manhã, e agora está na Forja Velha.").length === 0);
  t("o PAR: citar outro lugar não é paradeiro («fala muito do Arquivo»)", corta("Teobaldo fala muito do Arquivo das Cartas, dizem.").length === 0);
  t("o PAR: outra pessoa noutro lugar não é dele («Tessa desceu pro Cais Velho»)", corta("Tessa desceu pro Cais Velho.").length === 0);
  t("o PAR: sem o nome antes, a frase sem sujeito não é dele", corta("Desceu pro Cais Velho, a ferreira.").length === 0);
  t("o PAR: o lugar sem nome próprio («está na taverna») não é um segundo paradeiro", corta("Teobaldo está na taverna, bebendo.").length === 0);
  t("lixo e nome curto: nada", oSegundoParadeiro("", N, L).frases.length === 0 && oSegundoParadeiro("Al está no Cais Velho.", "Al", L).frases.length === 0 && oSegundoParadeiro("x", N, "").frases.length === 0);
  t("a tabela diz os verbos de estar e de ir, e a folga", S.verbos.includes("desceu") && S.verbos.includes("esta") && S.folga >= 1 && Object.isFrozen(S));
  const prosa = "A ferreira não ergue os olhos da bigorna. — Teobaldo? Desceu pro Cais Velho ainda cedo. Se quer o conserto, espere por ele.";
  const cf = conferirOBalanco(prosa, { ausentes: [{ nome: N, onde: L }], chegadas: [], companhia: [], reposicao: "Teobaldo Junco não está aqui." }, { outros: ["Tessa Ruiva"], heroi: "Ivo" });
  t("conferirOBalanco poda o segundo paradeiro (motivo «paradeiro») e deixa o resto", cf.podadas.some((p) => p.motivo === "paradeiro" && /Cais Velho/.test(p.frase)) && !/Cais Velho/.test(cf.narrativa) && /bigorna/.test(cf.narrativa), J(cf));
  const certo = conferirOBalanco("A ferreira aponta a rua. — Teobaldo? Está na Forja Velha, como sempre.", { ausentes: [{ nome: N, onde: L }], chegadas: [], companhia: [] }, { outros: [], heroi: "Ivo" });
  t("o PAR: a prosa que diz o lugar certo passa inteira", !certo.podadas.some((p) => p.motivo === "paradeiro"), J(certo));
}

sec("M2 · a perícia do «Do seu jeito» sai do gesto");
{
  const G = O_GESTO_DO_SEU_JEITO;
  const ids = PERICIAS.map((p) => p.id);
  t("cada gesto é uma perícia do jogo, com raízes", G.gestos.every((g) => ids.includes(g.pericia) && g.raizes.length > 0 && g.raizes.every((r) => r.length >= G.raizMinima)));
  t("os seis gestos do pedido: enganar, esconder, intimidar, convencer, forçar e a destreza", ["enganar", "esconder", "intimidar", "convencer", "forcar"].every((id) => G.gestos.some((g) => g.id === id)) && G.gestos.some((g) => g.pericia === "acrobacia") && G.gestos.some((g) => g.pericia === "prestidigitacao"));
  const casos = [
    ["Imito o pio de um pássaro ferido para atrair os capangas para longe da carroça", "enganacao"],
    ["Finjo ser um peregrino perdido diante dos bandidos", "enganacao"],
    ["Minto para os capangas que a guarda vem logo atrás de mim", "enganacao"],
    ["Jogo uma pedra no mato para distrair os bandidos", "enganacao"],
    ["Disfarço-me de mercador e passo pelo bloqueio", "enganacao"],
    ["Me escondo atrás da carroça tombada até eles passarem", "furtividade"],
    ["Me esgueiro pela vala sem que os capangas me vejam", "furtividade"],
    ["Rastejo pelo capim alto, rente ao chão", "furtividade"],
    ["Ameaço os capangas com a tocha acesa", "intimidacao"],
    ["Rosno e mostro a lâmina para o lobo", "intimidacao"],
    ["Encaro o ogro sem piscar até ele recuar", "intimidacao"],
    ["Convenço os bandidos de que não levo nada de valor", "persuasao"],
    ["Ofereço pão aos capangas e peço passagem", "persuasao"],
    ["Acalmo o lobo com a voz baixa", "persuasao"],
    ["Imploro pela vida do mercador", "persuasao"],
    ["Empurro a carroça contra os capangas", "atletismo"],
    ["Derrubo a árvore seca sobre a estrada para bloquear o caminho", "atletismo"],
    ["Levanto a grade do portão com as duas mãos", "atletismo"],
    ["Salto por cima do tronco e passo pelos bandidos", "acrobacia"],
    ["Equilibro-me na viga da ponte e atravesso", "acrobacia"],
    ["Desamarro os cavalos dos capangas sem fazer barulho", "prestidigitacao"],
    ["Corto a corda da armadilha com a faca", "prestidigitacao"],
  ];
  for (const [frase, per] of casos) {
    const g = aPericiaDoGesto(frase);
    t(`«${frase}» → ${per}`, !!g && g.pericia === per, J(g));
  }
  /* os pares que separam os lados: a mesma cena, o gesto muda a perícia */
  const pares = [
    ["Empurro o ogro para dentro do rio", "atletismo", "Convenço o ogro a entrar no rio", "persuasao"],
    ["Salto o tronco caído", "acrobacia", "Arrasto o tronco caído", "atletismo"],
    ["Finjo que estou ferido", "enganacao", "Mostro que estou ferido e peço piedade", "persuasao"],
    ["Ameaço o guarda com a espada", "intimidacao", "Ofereço a espada ao guarda", "persuasao"],
    ["Me escondo no mato", "furtividade", "Grito do mato para assustar os bandidos", "intimidacao"],
  ];
  for (const [a, pa, b, pb] of pares) {
    const ga = aPericiaDoGesto(a), gb = aPericiaDoGesto(b);
    t(`PAR: «${a}» (${pa}) × «${b}» (${pb})`, ga && gb && ga.pericia === pa && gb.pericia === pb, J([ga, gb]));
  }
  t("o primeiro verbo que a tabela conhece decide: em «jogo… para distrair», o «jogo» não é gesto", aPericiaDoGesto("Jogo pão para distrair o cão").gesto === "enganar");
  t("«atrás» não é «atrair»: «fico atrás da pedra» não é enganar", (aPericiaDoGesto("Fico atrás da pedra") || {}).gesto !== "enganar");
  t("«nada» não é «nadar»", aPericiaDoGesto("Não faço nada") === null);
  t("sem gesto: null; lixo: null", aPericiaDoGesto("Olho para eles") === null && aPericiaDoGesto(null) === null && aPericiaDoGesto(42) === null);
  t("a família nunca cai em Atletismo por padrão", !Object.values(O_SEU_JEITO.porFamilia).includes("atletismo"));
  /* o cartão: a escolha a mais lê o gesto antes do catálogo e da família */
  const enc = { tipo: "perigo", criatura: "Bandido", ameaca: "comum", quantos: 3, nivelRef: 2, perigo: "baixo" };
  let ep = oEncontroNaEstrada(enc, { pers: { nivel: 3, atributos: {}, grupo: [] }, dia: 1, trecho: "A>B" });
  if (ep.fase !== "escolha") ep = avistar(ep, { d20: 20, sorte: () => 0.99 });
  const pio = comOSeuJeito(ep, { frase: "Imito o pio de um pássaro ferido para atrair os bandidos", familia: "agir" });
  t("o cartão: «imito o pio» rola Enganação, não Atletismo", !!pio && pio.seuJeito.pericia === "enganacao", J(pio && pio.seuJeito));
  const sem = comOSeuJeito(ep, { frase: "Faço o que der para passar por eles", familia: "agir" });
  t("o cartão: sem gesto, a família (agir → Sobrevivência)", !!sem && sem.seuJeito.pericia === "sobrevivencia", J(sem && sem.seuJeito));
  const cat = comOSeuJeito(ep, { frase: "Faço o que der para passar por eles", familia: "agir", pericia: "intimidacao" });
  t("o cartão: sem gesto, o catálogo vem antes da família", !!cat && cat.seuJeito.pericia === "intimidacao");
}

sec("M3 · o «se falhar» do cartão, e as irmãs, em PT-BR");
{
  const D = DESFECHOS_DO_ENCONTRO.desfechos;
  t("«fui visto, e a luta vem direto para cima de mim»", D.descoberto.frase === "fui visto, e a luta vem direto para cima de mim");
  const textos = Object.entries(D).flatMap(([id, d]) => [[id, d.frase], [id, d.tela]]);
  const enclise = /\b\p{L}+-(me|te|se|lhe|nos|vos|o|a|os|as)\b/u;
  t("nenhuma frase nem tela da tabela com ênclise de Portugal («escondi-me», «deixaram-me»)", textos.every(([, x]) => !enclise.test(x)), J(textos.filter(([, x]) => enclise.test(x))));
  t("nenhuma com «direita a» (a forma torta da 22.ª)", textos.every(([, x]) => !/direita a /.test(x)));
}

sec("M4 · «Do que é feito(a)» no sexo do herói");
{
  t("a tabela guarda a forma das tabelas de texto («feito(a)»)", ROTULOS_DA_FICHA.doQueEFeito === "Do que é feito(a)" && Object.isFrozen(ROTULOS_DA_FICHA));
  t("homem: «Do que é feito»; mulher: «Do que é feita»", textoNoSexo(ROTULOS_DA_FICHA.doQueEFeito, "homem") === "Do que é feito" && textoNoSexo(ROTULOS_DA_FICHA.doQueEFeito, "mulher") === "Do que é feita");
  const painel = ler("../src/painel-criacao.jsx");
  t("a tela não tem mais o rótulo literal no feminino, e lê a tabela pelo sexo do herói nos três lugares", !/Do que é feita/.test(painel) && (painel.match(/textoNoSexo\(ROTULOS_DA_FICHA\.doQueEFeito, h\.sexo\)/g) || []).length === 3);
}

sec("M5 · o molde do mundo sorteado entre os do gênero");
{
  const fantasia = moldesDoGenero("Fantasia medieval").map((m) => m.id);
  const scifi = moldesDoGenero("Ficção científica").map((m) => m.id);
  t("Fantasia medieval: os moldes que se declaram dela, e nunca o Braço Estelar", fantasia.length >= 1 && !fantasia.includes("estelar") && fantasia.every((id) => MOLDES.find((m) => m.id === id).generoPadrao === "Fantasia medieval"));
  t("Ficção científica: o Braço Estelar", scifi.includes("estelar") && scifi.every((id) => MOLDES.find((m) => m.id === id).generoPadrao === "Ficção científica"));
  t("o gênero que nenhum molde declara: todos, como antes", moldesDoGenero("Cyberpunk").length === moldesDisponiveis().length && moldesDoGenero("").length === moldesDisponiveis().length && moldesDoGenero(null).length === moldesDisponiveis().length);
  let estelarEmFantasia = 0, variam = new Set();
  for (let i = 0; i < 300; i++) {
    const m = sortearMesa(`teste-molde|${i}`);
    variam.add(m.mundo.molde);
    if (generoPorId(m.mundo.generoId).label === "Fantasia medieval" && m.mundo.molde === "estelar") estelarEmFantasia++;
  }
  t("300 mesas sorteadas: nenhuma nasce «Fantasia medieval · O Braço Estelar»", estelarEmFantasia === 0);
  t("…e o molde continua a variar entre os do gênero", variam.size === fantasia.length, J([...variam]));
  t("a mesma semente dá a mesma mesa", J(sortearMesa("teste-molde|7")) === J(sortearMesa("teste-molde|7")));
  const m0 = sortearMesa("teste-molde|3");
  const fc = trocarNoMundo(m0, "generoId", "scifi");
  t("trocar o gênero para Ficção científica traz o molde dela, pela semente", fc.mundo.molde === "estelar" && J(trocarNoMundo(m0, "generoId", "scifi")) === J(fc));
  const volta = trocarNoMundo(fc, "generoId", "fantasia");
  t("…e voltar à Fantasia tira o Braço Estelar", volta.mundo.molde !== "estelar" && fantasia.includes(volta.mundo.molde));
  const escolhido = trocarNoMundo({ ...m0, mundo: { ...m0.mundo, molde: "torre" } }, "generoId", "cyberpunk");
  t("o molde que já serve ao gênero novo fica (a escolha do jogador não é desfeita à toa)", escolhido.mundo.molde === "torre");
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
