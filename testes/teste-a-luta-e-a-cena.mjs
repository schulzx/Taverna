/* ============================================================
   A LUTA É A CENA (Lote C2b, 29/11/2026) — a suíte da classe

   A 17.ª e a 18.ª sessões jogadas: a luta que o sistema abria não era a
   cena que a história contava (src/a-luta-e-a-cena.js, o cabeçalho). Os
   turnos da sessão são amostra; o que se prova aqui é a classe:

   §1 O TIPO DO LOCAL: a tabela tem TODO tipo que os moldes dão (a catraca
      lê MOLDES), cada planta existe, cada sítio de achado existe;
   §2 O CHÃO DA LUTA: o tipo do lugar manda; o covil só é caverna num sítio
      que nada diz; a cidade sem sítio é a rua; o convés só embarcado; a
      masmorra continua masmorra;
   §3 O ACHADO: o sítio sai do tipo do local onde a etapa fechou;
   §4 A SURPRESA: pelo que o turno já sabe (o alvo que o ouvido resolveu,
      a perícia do desafio, o dado), nunca por um segundo leitor de frase:
      a ação à vista desfaz o «ainda não te viu», a furtiva só se falhar;
      o cartão relê as escolhas;
   §5 A PAUTA DO ENCONTRO: na luta, o nome da mesa e o veto de pôr outro
      adversário; na escolha sem ser visto, o veto de o pôr a falar;
   §6 O DESFECHO NA LINHA: poupar, matar, fugir;
   §7 a fiação no App (por leitura do código: o turno não foi jogado aqui);
   §8 o null, o determinismo e a imutabilidade.
   ============================================================ */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { O_TIPO_DO_LOCAL, oTipoDoLocal } from "../src/o-tipo-do-local.js";
import { A_SURPRESA_DA_CENA, oEncontroDianteDoTurno, oAlvoDaLeitura, LINHA_DA_ESSENCIA, aLinhaDaEssencia } from "../src/a-luta-e-a-cena.js";
import { MOLDES } from "../src/moldes.js";
import { PLANTAS, PLANTA_DO_LUGAR, PLANTA_DA_ESTRADA, cenarioDe } from "../src/grid.js";
import { ACHADO_DO_SITIO, achadosDaEtapa } from "../src/espolios.js";
import { questPorId } from "../src/biblioteca-de-quests.js";
import { oEncontroNaEstrada, avistar, escolhasDoEncontro, resolverEscolha, pautaDoEncontro, PAUTA_DO_ENCONTRO } from "../src/encontro-na-estrada.js";
import { COMO_CAIU } from "../src/livro-de-factos.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const sem = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const APP = fs.readFileSync(path.join(AQUI, "..", "src", "App.jsx"), "utf8");

sec("§1 o tipo do local: uma tabela, todo tipo do mundo");
{
  const tipos = [...new Set(MOLDES.flatMap((m) => (m.locais || []).map((l) => l.tipo)))];
  const fora = tipos.filter((x) => !oTipoDoLocal(x));
  t(`A CATRACA: todo tipo de local dos moldes está na tabela (${tipos.length} tipos)`, tipos.length > 30 && fora.length === 0, J(fora));
  const plantasMas = Object.entries(O_TIPO_DO_LOCAL).filter(([, v]) => v.planta !== null && !Object.hasOwn(PLANTAS, v.planta)).map(([k]) => k);
  t("toda planta da tabela existe (ou é null: o chão de sempre)", plantasMas.length === 0, J(plantasMas));
  const sitiosMas = Object.entries(O_TIPO_DO_LOCAL).filter(([, v]) => !Object.hasOwn(ACHADO_DO_SITIO, v.sitio)).map(([k]) => k);
  t("todo sítio da tabela tem achado (espolios.js#ACHADO_DO_SITIO)", sitiosMas.length === 0, J(sitiosMas));
  t("o tipo lê-se com ou sem acento, em qualquer caixa", J(oTipoDoLocal("Poço das Brigas")) === J(oTipoDoLocal("poco das brigas")) && oTipoDoLocal("CEMITÉRIO").sitio === "cemiterio");
  t("  PAR: o que não é tipo de local dá null", oTipoDoLocal("toca") === null && oTipoDoLocal("") === null && oTipoDoLocal(null) === null && oTipoDoLocal({}) === null);
  t("o porTipo do grid sai da tabela (os que têm planta), sem lista à mão",
    Object.entries(O_TIPO_DO_LOCAL).filter(([, v]) => v.planta).every(([k, v]) => PLANTA_DO_LUGAR.porTipo[k] === v.planta)
    && Object.keys(PLANTA_DO_LUGAR.porTipo).length === Object.values(O_TIPO_DO_LOCAL).filter((v) => v.planta).length);
}

sec("§2 o chão da luta: o tipo do lugar onde se pisa");
{
  const roda = { nome: "Roda dos Punhos", distancia: "dentro", tipoDoLocal: "poço das brigas" };
  t("S18 T33: o confronto na Roda dos Punhos (poço das brigas) abre na taverna, não na caverna",
    cenarioDe({ lugar: roda, cidade: "Enseada do Vento Sul", covil: true }) === "taverna");
  t("  PAR: a mesma roda sem confronto, o mesmo chão (o covil não muda o lugar)", cenarioDe({ lugar: roda, cidade: "Enseada do Vento Sul" }) === "taverna");
  t("S17: o confronto na cidade sem sítio é a rua, não a caverna", cenarioDe({ cidade: "Andar 1 — do Sal", covil: true }) === PLANTA_DO_LUGAR.naCidade);
  t("todo tipo do mundo, com o confronto, nunca abre na caverna", Object.keys(O_TIPO_DO_LOCAL).every((k) =>
    cenarioDe({ lugar: { nome: "Lugar Sem Palavra", distancia: "dentro", tipoDoLocal: k }, cidade: "X", covil: true }) !== "caverna"));
  t("tipos de molde diferentes, chãos diferentes: cais é convés, mercado é praça, cemitério é muro caído",
    cenarioDe({ lugar: { nome: "Pedra Grande", tipoDoLocal: "cais" }, cidade: "X" }) === "navio"
    && cenarioDe({ lugar: { nome: "Pedra Grande", tipoDoLocal: "mercado" }, cidade: "X" }) === "cidade"
    && cenarioDe({ lugar: { nome: "Pedra Grande", tipoDoLocal: "cemitério" }, cidade: "X" }) === "ruina");
  t("o tipo sem planta própria (o templo) dentro de casa cai no interior de sempre, nem com covil é caverna",
    cenarioDe({ lugar: { nome: "Pedra Grande", distancia: "dentro", tipoDoLocal: "templo" }, cidade: "X", covil: true }) === PLANTA_DO_LUGAR.dentro);
  t("  PAR (sessão 12): o covil num sítio que nada diz continua caverna",
    cenarioDe({ lugar: { nome: "Molhe Velho", distancia: "dentro" }, cidade: "Ponta Quebrada", covil: true }) === PLANTA_DO_LUGAR.covil);
  t("  PAR: a palavra do nome do sítio ainda manda («A Furna do Poço»)", cenarioDe({ lugar: { nome: "A Furna do Poço" }, cidade: "x" }) === "caverna");
  t("S18 T53: a pé, sem chão dito, saindo de uma enseada, a luta é na estrada (era o convés)",
    cenarioDe({ emViagem: true, bioma: "enseada" }) === PLANTA_DA_ESTRADA.padrao);
  t("  PAR: a rota marítima é convés", cenarioDe({ emViagem: true, bioma: "planicie", chao: "maritima" }) === "navio");
  t("  PAR: o mar sem chão (mar aberto, bruma, águas fundas) só se cruza embarcado", PLANTA_DA_ESTRADA.semChao.every((b) => cenarioDe({ emViagem: true, bioma: b }) === "navio"));
  t("  a costa com terra (o recife também) a pé é estrada", cenarioDe({ emViagem: true, bioma: "recife" }) === "estrada");
  t("  PAR: o meio embarcado é convés, mesmo sem o chão dito", cenarioDe({ emViagem: true, bioma: "enseada", meio: "de barco" }) === "navio");
  t("  PAR: o bioma de terra continua o dele (a floresta, o deserto)", cenarioDe({ emViagem: true, bioma: "floresta" }) === "floresta" && cenarioDe({ emViagem: true, bioma: "deserto" }) === "deserto");
  t("a masmorra continua masmorra, com covil e tipo", cenarioDe({ emMasmorra: true, lugar: roda, covil: true }) === "masmorra");
}

sec("§3 o achado: o sítio é o tipo do local onde a etapa fechou");
{
  const F = questPorId("o_livro_dos_nomes");
  const R = { id: F.id, estado: "aberta", papeis: { casa: { nome: "Roda dos Punhos", sitio: "cemitério" } }, feitas: { livro: { dia: 1, ramo: "furto" }, destino: { dia: 1, ramo: "devolver" } } };
  const naRoda = achadosDaEtapa(F, R, "destino", { semente: "c2b", nivel: 1, tipoDoLugar: () => "poço das brigas" })[0];
  t("S18 T35: a etapa fechada no poço das brigas deixa o achado da arena (era o óbolo do cemitério)", !!naRoda && naRoda.sitio === "arena" && !/morto/.test(naRoda.diz), J(naRoda));
  const semTipo = achadosDaEtapa(F, R, "destino", { semente: "c2b", nivel: 1, tipoDoLugar: () => null })[0];
  t("  PAR: sem o tipo do local, a pista da ficha de sempre (o sítio do papel)", !!semTipo && semTipo.sitio === "cemiterio", J(semTipo));
  const noCais = achadosDaEtapa(F, R, "destino", { semente: "c2b", nivel: 1, tipoDoLugar: () => "cais" })[0];
  t("  outro molde, outro achado: o cais é das docas", !!noCais && noCais.sitio === "docas", J(noCais));
}

sec("§4 a surpresa que o turno desfaz (pela leitura, não pela frase)");
const CULTISTA = { tipo: "perigo", criatura: "Cultista", ameaca: "comum", quantos: 1 };
const base = oEncontroNaEstrada(CULTISTA, { pers: { nivel: 1 }, bonus: { percepcao: 0 }, dia: 3, trecho: "Enseada>Recife" });
const visto = base && base.fase === "sinal" ? avistar(base, { d20: 20, bonus: { percepcao: 0 } }) : base;
/* a leitura do ouvido como a porta única a devolve (o-ouvido.js: quem, quemId, quemEstado) */
const leitura = (quem, extra = {}) => ({ familia: "agir", subtipo: null, quem, quemEstado: "aqui", ...extra });
const ALVO = oAlvoDaLeitura(leitura("Cultista"));
{
  t("o encontro de partida: escolha, «ainda não te viu»", !!visto && visto.fase === "escolha" && visto.quemViu === "heroi", J(visto && { f: visto.fase, q: visto.quemViu }));
  t("o alvo sai da leitura do ouvido (nome, id, estado)", J(oAlvoDaLeitura(leitura("Cultista", { quemId: "npc|Cultista" }))) === J({ nome: "Cultista", id: "npc|Cultista", estado: "aqui" }));
  t("  sem quem resolvido, sem alvo", oAlvoDaLeitura(leitura(null)) === null && oAlvoDaLeitura(null) === null && oAlvoDaLeitura({}) === null);
  const furtoFalhou = oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: "prestidigitacao", passou: false });
  t("S18 T51→T52: o furto (prestidigitação) contra ele que falhou: ele viu", furtoFalhou.quemViu === "eles" && furtoFalhou.vistoPelaCena === true);
  const esp = escolhasDoEncontro(furtoFalhou, { bonus: {}, moedas: 99 });
  t("  o cartão relê: o esconder e o emboscar somem com «já te viu»", esp.filter((x) => ["esconder", "emboscar"].includes(x.id)).every((x) => !x.disponivel && x.porqueNao === "já te viu"));
  t("  PAR: o furto que passou mantém «ainda não te viu»", oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: "prestidigitacao", passou: true }) === visto);
  t("  PAR: esgueirar-se dele (furtividade) que passou mantém; que falhou, desfaz",
    oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: "furtividade", passou: true }) === visto
    && oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: "furtividade", passou: false }).quemViu === "eles");
  t("  PAR: a furtiva com o dado ainda por cair espera (nada muda)", oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: "prestidigitacao", passou: null }) === visto);
  t("falar com ele (sem dado) desfaz", oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: null, passou: null }).quemViu === "eles");
  t("empurrá-lo (atletismo) desfaz, passe ou falhe o dado", ["atletismo"].every((p) => oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: p, passou: true }).quemViu === "eles" && oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: p, passou: false }).quemViu === "eles"));
  t("tomar-lhe a coisa (a troca sem dado) desfaz", oEncontroDianteDoTurno(visto, { alvo: oAlvoDaLeitura(leitura("Cultista", { familia: "trocar", subtipo: "pegar" })), pericia: null }).quemViu === "eles");
  t("  PAR: a ação cujo alvo é outro (a companheira) mantém", oEncontroDianteDoTurno(visto, { alvo: oAlvoDaLeitura(leitura("Ingrid Pé-Leve")), pericia: null }) === visto);
  t("  PAR: o alvo que o ouvido dá noutro lugar (longe) mantém", oEncontroDianteDoTurno(visto, { alvo: oAlvoDaLeitura(leitura("Cultista", { quemEstado: "longe" })), pericia: null }) === visto);
  t("  PAR: sem leitura (sem o ouvido), mantém", oEncontroDianteDoTurno(visto, { alvo: null, pericia: null }) === visto && oEncontroDianteDoTurno(visto, null) === visto);
  const comId = { ...visto, inimigos: [{ nome: "Cultista", id: "npc|Cultista do Sal" }] };
  t("o id manda quando os dois lados o têm: o mesmo id desfaz, outro id não",
    oEncontroDianteDoTurno(comId, { alvo: { nome: "Cultista", id: "npc|Cultista do Sal", estado: "aqui" } }).quemViu === "eles"
    && oEncontroDianteDoTurno(comId, { alvo: { nome: "Cultista", id: "npc|Outro Cultista", estado: "aqui" } }) === comId);
  const jaViu = { ...visto, quemViu: "eles" };
  t("  PAR: quem já viu fica como está", oEncontroDianteDoTurno(jaViu, { alvo: ALVO }) === jaViu);
  const sinal = base && base.fase === "sinal" ? base : { ...visto, fase: "sinal", quemViu: null };
  t("  PAR: no sinal (ainda sem nome) nada muda", oEncontroDianteDoTurno(sinal, { alvo: ALVO }) === sinal);
  const conf = { ...visto, tabela: "confronto", criatura: "o que desce ao anoitecer", inimigos: [{ nome: "Golem de Pedra a Viúva de Ferro" }], quest: { alvo: "vilao|golem" } };
  t("no confronto, o id do papel e o nome da luta contam; o rótulo não",
    oEncontroDianteDoTurno(conf, { alvo: { nome: "Golem de Pedra a Viúva de Ferro", id: "", estado: "aqui" } }).quemViu === "eles"
    && oEncontroDianteDoTurno(conf, { alvo: { nome: "x", id: "vilao|golem", estado: "aqui" } }).quemViu === "eles"
    && oEncontroDianteDoTurno(conf, { alvo: { nome: "o que desce ao anoitecer", id: "", estado: "aqui" } }) === conf);
  t("a classe furtiva é uma tabela de perícias, com o porquê", J(A_SURPRESA_DA_CENA.furtivas) === J(["furtividade", "prestidigitacao"]) && /viu/.test(A_SURPRESA_DA_CENA.porque));
}

sec("§5 a pauta do encontro: quem luta é quem a mesa tem");
{
  const pe = pautaDoEncontro(visto);
  t("na escolha sem ser visto: o veto de o pôr a falar ou a vir (S18 T50)", pe.naoPode.length === 2 && /falar comigo/.test(pe.naoPode[1]) && pe.naoPode[1].includes("Cultista"), J(pe));
  const pv = pautaDoEncontro(oEncontroDianteDoTurno(visto, { alvo: ALVO, pericia: null }));
  t("  PAR: já visto, sem esse veto, e a linha diz «já me viu»", pv.naoPode.length === 1 && /já me viu/.test(pv.acabou[0]), J(pv));
  const conf = { ...visto, tabela: "confronto", criatura: "o que desce ao anoitecer", inimigos: [{ nome: "Golem de Pedra a Viúva de Ferro", ameaca: "competente" }], fala: false };
  const luta = resolverEscolha(conf, "lutar", {});
  const pl = pautaDoEncontro(luta);
  t("S18 T33: na luta do confronto a pauta diz o nome da mesa (o Golem), não o rótulo", pl.acabou[0].startsWith("Golem de Pedra a Viúva de Ferro") && !/desce ao anoitecer/.test(pl.acabou[0]), J(pl));
  t("  e veta pôr outro adversário ou alguém da cena na luta", pl.naoPode.length === 2 && /outro adversário/.test(pl.naoPode[1]) && pl.naoPode[1].includes("Golem de Pedra a Viúva de Ferro"), J(pl));
  const lobos = resolverEscolha({ ...visto, criatura: "Lobo", quantos: 2, inimigos: [{ nome: "Lobo" }, { nome: "Lobo" }] }, "lutar", {});
  t("o bando chega contado («2× Lobo»)", pautaDoEncontro(lobos).naoPode[1].includes("2× Lobo"));
  const semLuta = resolverEscolha(visto, "evitar", { d20: 20 });
  t("  PAR: sem luta, sem o veto de quem luta", pautaDoEncontro(semLuta).naoPode.length === 1);
  const todas = [pe, pv, pl, pautaDoEncontro(lobos)].flatMap((p) => [...p.acabou, ...p.naoPode]);
  t("toda linha cabe no teto da pauta (≤ 200)", todas.every((x) => x.length <= 200), String(Math.max(...todas.map((x) => x.length))));
  t("os textos moram na tabela da pauta", typeof PAUTA_DO_ENCONTRO.naoViu === "string" && typeof PAUTA_DO_ENCONTRO.quemLuta === "string");
}

sec("§6 o desfecho na linha da essência");
{
  t("S18 T35: o golem poupado (desacordado) não «morre» na linha", !/morre/.test(aLinhaDaEssencia(1, [{ nome: "Golem", desacordado: true }])) && aLinhaDaEssencia(1, [{ nome: "Golem", desacordado: true }]).includes("+1"));
  t("  rendido e fugido também são poupados (COMO_CAIU.poupado)", COMO_CAIU.poupado.every((f) => aLinhaDaEssencia(2, [{ nome: "x", [f]: true }]) === LINHA_DA_ESSENCIA.poupado.replace("{n}", "2")));
  t("  PAR: o morto morre", aLinhaDaEssencia(3, [{ nome: "Golem" }]) === LINHA_DA_ESSENCIA.morto.replace("{n}", "3"));
  t("  PAR: basta um morto entre os poupados", /morre/.test(aLinhaDaEssencia(1, [{ nome: "a", desacordado: true }, { nome: "b" }])));
  t("  lixo: a linha de sempre, sem estourar", /morre/.test(aLinhaDaEssencia(null, null)) && aLinhaDaEssencia("x", [null, 3]).includes("+0"));
}

sec("§7 a fiação (lida no código; o turno não foi jogado aqui)");
{
  t("o encontro relê-se depois do ouvido, pela leitura dele e pelo desafio do catálogo, em calou",
    APP.includes("oAlvoDaLeitura(ouvidoDoTurnoRef.current.leitura)") && APP.includes("try { vS = lerAcao(acao, ctxDesafio()); }")
    && APP.includes("oEncontroDianteDoTurno(ep0, { alvo: alvoS, pericia: periciaS, passou: null })") && APP.includes('calou("C2b · a surpresa que o turno desfaz", e)')
    && APP.indexOf("ouvido = ouvirAFrase(acao)") < APP.indexOf("oAlvoDaLeitura(ouvidoDoTurnoRef.current.leitura)"));
  t("sem o ouvido (sem a chave do Mestre vivo), nada: o alvo só sai da leitura dele",
    APP.includes("const alvoS = ep0 && ouvido && ouvidoDoTurnoRef.current && !combateRef.current ?"));
  t("a furtiva espera o dado: concluirRolagem relê com o passou, em calou",
    APP.includes("oEncontroDianteDoTurno(epS, { alvo: spS.alvo, pericia: spS.pericia, passou: passouS })") && APP.includes('calou("C2b · o dado furtivo e a surpresa", e)'));
  t("nenhum segundo leitor de frase sobrou", !APP.includes("oEncontroDianteDaFrase") && !fs.readFileSync(path.join(AQUI, "..", "src", "a-luta-e-a-cena.js"), "utf8").includes("semSerVisto"));
  t("a planta da luta recebe o meio da viagem", APP.includes("meio: (jornadaRef.current && jornadaRef.current.meio) || \"\" };"));
  t("a linha da essência dos dois caminhos de vitória sai da tabela",
    APP.includes("msgsU.push(aLinhaDaEssencia(essenciaGanha, derrotados));")
    && fs.readFileSync(path.join(AQUI, "..", "src", "motor", "luta-do-turno.js"), "utf8").includes("msgs.push(aLinhaDaEssencia(ess, m.__inimigosFinais));")
    && !APP.includes("o que sobra quando algo com poder morre.`"));
}

sec("§8 o null, o determinismo e a imutabilidade");
{
  t("o lixo volta como veio", oEncontroDianteDoTurno(null, { alvo: ALVO }) === null && oEncontroDianteDoTurno(undefined, { alvo: ALVO }) === undefined && oEncontroDianteDoTurno(visto, "x") === visto && oEncontroDianteDoTurno(visto, { alvo: "Cultista" }) === visto);
  const copia = J(visto);
  const a = J(oEncontroDianteDoTurno(visto, { alvo: ALVO })), b = J(oEncontroDianteDoTurno(visto, { alvo: ALVO }));
  t("determinístico, e não toca no estado que recebe", a === b && J(visto) === copia);
  t("a tabela é congelada", Object.isFrozen(O_TIPO_DO_LOCAL) && Object.values(O_TIPO_DO_LOCAL).every(Object.isFrozen));
  t("a mesma semente, o mesmo achado", J(achadosDaEtapa(questPorId("o_livro_dos_nomes"), { id: "o_livro_dos_nomes", estado: "aberta", papeis: {}, feitas: { destino: { dia: 1, ramo: "devolver" } } }, "destino", { semente: "s", tipoDoLugar: () => "arena" }))
    === J(achadosDaEtapa(questPorId("o_livro_dos_nomes"), { id: "o_livro_dos_nomes", estado: "aberta", papeis: {}, feitas: { destino: { dia: 1, ramo: "devolver" } } }, "destino", { semente: "s", tipoDoLugar: () => "arena" })));
  t("sem palavra do sistema na tela: as linhas do jogador não nomeiam mecanismo", !/covil|planta|quemViu|tabela/i.test(Object.values(LINHA_DA_ESSENCIA).join(" ")));
  t("nada de «tu» no texto novo do jogador e da pauta", ![...Object.values(LINHA_DA_ESSENCIA), PAUTA_DO_ENCONTRO.naoViu, PAUTA_DO_ENCONTRO.quemLuta].some((x) => /\btu\b|\bteu\b|\btua\b/.test(sem(x))));
}

console.log(`\nC2b · a luta é a cena: ${bons} passaram, ${maus} falharam`);
if (maus) process.exit(1);
