/* A CARTA DO SISTEMA NÃO É FRASE LIVRE, E O SAVE NUNCA FICA ATRÁS DA TELA (07/12/2026, Pacote AF do lote da 21.ª —
   a 28.ª sessão jogada)

   A 28.ª: a carta final de uma quest fechou e pagou a quest; a frase dela partiu para o turno, a porta de levar alguém
   a leu como pedido e perguntou «Para onde?» (AF1); o turno acabou ali, e o save gravado na pergunta guardou a ficha
   de antes da paga, com a tela mostrando a de depois (AF2). As classes:

   §1 AF1 — A FRASE DECIDIDA (a-frase-do-sistema.js#aFraseDecidida): a pergunta única do começo do turno. Os pares que
      separam: o sistema já fez × o sistema só escreveu pelo jogador; a frase assinada × a reescrita; a ficha deste
      turno × a de outro.
   §2 A VARREDURA DO ACERVO: o texto de toda opção de toda escolha de toda quest da biblioteca, e as frases que o
      sistema escreve e já decidiu, marcados como frase do sistema, são decididos (nenhuma porta de frase livre os
      lê: a porta única de agirInterno, provada pela catraca); e os mesmos textos, digitados pelo jogador, continuam
      a ser lidos pelas portas puras de frase livre (o lado que não pode quebrar).
   §3 AS FAMÍLIAS: todo lugar que parte um turno tem dono (A_FRASE_DO_SISTEMA.familias).
   §4 AF2 — A FICHA DO SAVE (uma-ficha-por-turno.js#aFichaDoSave): um escritor, uma ficha, a viva.
   §5 A CONFERÊNCIA SAVE × TELA da bancada (julgar.mjs#oSaveContraATela), pura.
   §6 A fiação no App (por âncora).

   Nenhum caso usa a frase, a quest, os nomes ou o mundo da sessão. */
import { readFileSync } from "node:fs";
import { A_FRASE_DO_SISTEMA, aFichaDoSistema, aFraseDecidida, oQueAFichaFecha } from "../src/a-frase-do-sistema.js";
import { aFichaDoSave, aVistaComPassado } from "../src/uma-ficha-por-turno.js";
import { BIBLIOTECA_DE_QUESTS } from "../src/biblioteca-de-quests.js";
import { aPortaDoLugar } from "../src/motor/a-porta-do-lugar.js";
import { conviteNaFrase } from "../src/indole.js";
import { oSaveContraATela, CAMPOS_DO_SAVE_E_DA_TELA } from "./bancada-da-troca/julgar.mjs";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
const ficha = (tipo, frase, dados) => aFichaDoSistema(tipo, frase, dados);

sec("§1 AF1 — a frase decidida");
{
  const f1 = "Entregar o cálice a Odila Mão-Firme, diante do conselho";
  t("a carta da escolha da quest: decidida", aFraseDecidida(ficha("encruzilhada", f1), f1));
  t("a pechincha já rolada: decidida", aFraseDecidida(ficha("pechincha", "faço o machado por doze?"), "faço o machado por doze?"));
  t("o fim da decifração, com a colheita paga: decidida", aFraseDecidida(ficha("decifrar", "Termino de decifrar: o diário do faroleiro. Um mapa das correntes."), "Termino de decifrar: o diário do faroleiro. Um mapa das correntes."));
  t("par — a porta da abertura é atalho: a leitura livre a faz andar", !aFraseDecidida(ficha("abertura", "Vou até o mercado do porto."), "Vou até o mercado do porto."));
  t("par — o rumo da busca é atalho (a ida)", !aFraseDecidida(ficha("rumo", "Vou até a Casa das Redes."), "Vou até a Casa das Redes."));
  t("par — o lugar tocado na planta é atalho (a ida)", !aFraseDecidida(ficha("planta", "Vou a A Forja Velha."), "Vou a A Forja Velha."));
  t("a mesma frase com outra caixa, acento e pontuação continua a da ficha", aFraseDecidida(ficha("encruzilhada", f1), "entregar o calice a odila mao firme diante do conselho!"));
  t("par — reescrita pelo jogador, a frase é dele (a ficha cai)", !aFraseDecidida(ficha("encruzilhada", f1), "Entregar o cálice ao prior, diante do conselho"));
  t("par — a ficha de outro turno não decide a frase deste", !aFraseDecidida(ficha("encruzilhada", "Queimar a carta selada"), "Levo o Tobias até a ponte velha."));
  t("sem ficha, nada se decide; lixo não lança", !aFraseDecidida(null, f1) && !aFraseDecidida(undefined, undefined) && !aFraseDecidida({ tipo: "encruzilhada" }, "") && !aFraseDecidida("x", "x"));
  t("o tipo decifrar está na tabela e fecha a leitura sem virar troca", oQueAFichaFecha(ficha("decifrar", "x y")).leitura && oQueAFichaFecha(ficha("decifrar", "x y")).troca);
}

sec("§2 a varredura do acervo — marcadas, decididas; digitadas, lidas");
{
  /* os nomes de prova, por espécie de papel (nenhum da sessão) */
  const PESSOAS = ["Tobias Sal-Fino", "Odila Mão-Firme", "Bram Pedra-Velha", "Jessa Fio-Curto", "Corvin Lã-Cinza", "Marta Vau-Fundo", "Ilvo Pé-de-Cinza", "Nadja Ferro-Doce"];
  const LUGARES = ["a Casa das Redes", "o Poço Rachado", "a Torre do Sino", "o Celeiro Velho", "a Gruta Funda", "o Moinho Queimado"];
  const encher = (texto, papeis) => {
    const usados = {};
    let ip = 0, il = 0;
    const nomeDe = (k) => {
      if (usados[k]) return usados[k];
      const p = (papeis || {})[k] || {};
      const v = p.de === "lugar" ? LUGARES[il++ % LUGARES.length] : p.de === "item" ? (p.nome || "a caixa de prata") : PESSOAS[ip++ % PESSOAS.length];
      return (usados[k] = v);
    };
    return String(texto).replace(/\{(\w+):([^|}]*)\|[^}]*\}/g, (m, k, a) => a).replace(/\{(\w+)\}/g, (m, k) => nomeDe(k));
  };
  const textos = [];
  for (const q of BIBLIOTECA_DE_QUESTS) {
    for (const [, esc] of Object.entries(q.escolhas || {})) {
      for (const [, op] of Object.entries((esc && esc.opcoes) || {})) {
        if (op && op.texto) { const tx = encher(op.texto, q.papeis); textos.push({ quest: q.id, texto: tx.charAt(0).toUpperCase() + tx.slice(1), pessoas: Object.entries(q.papeis || {}).filter(([, p]) => p && (p.de === "elenco" || p.de === "fio")).map(([k]) => encher("{" + k + "}", q.papeis)) }); }
      }
    }
  }
  /* as frases que o sistema escreve e já decidiu, fora das cartas */
  const DECIFRAR = ["Termino de decifrar: o caderno da curandeira. Três receitas de unguento.", "Termino de decifrar: a carta cifrada. Um nome e um cais.", "Termino de decifrar: o mapa rasgado. O caminho até o Poço Rachado."];
  t(`o acervo tem cartas para varrer (${textos.length} opções de ${BIBLIOTECA_DE_QUESTS.length} quests)`, textos.length >= 60, String(textos.length));
  const naoDecididas = textos.filter((x) => !aFraseDecidida(ficha("encruzilhada", x.texto), x.texto));
  t("toda carta de toda escolha, marcada como frase do sistema, é decidida (nenhuma porta de frase livre a lê)", naoDecididas.length === 0, naoDecididas.slice(0, 3).map((x) => x.texto).join(" | "));
  t("e as frases da decifração também", DECIFRAR.every((f) => aFraseDecidida(ficha("decifrar", f), f)));
  const digitadasDecididas = textos.filter((x) => aFraseDecidida(null, x.texto));
  t("par — as mesmas cartas digitadas pelo jogador (sem ficha) não são decididas", digitadasDecididas.length === 0);
  const trocadas = textos.filter((x, i) => aFraseDecidida(ficha("encruzilhada", textos[(i + 1) % textos.length].texto), x.texto) && textos[(i + 1) % textos.length].texto !== x.texto);
  t("par — a ficha de uma carta não decide o texto de outra", trocadas.length === 0, trocadas.slice(0, 2).map((x) => x.texto).join(" | "));
  /* o lado que não pode quebrar: digitadas, as portas puras de frase livre ainda as leem — a classe é real (é
     por elas lerem estes textos que a frase decidida não pode passar por elas) */
  let lidasPeloLugar = 0, lidasPeloConvite = 0;
  const exemplos = [];
  for (const x of textos) {
    const lugar = { cidade: "Vau Cinzento", lugar: { nome: "A Lanterna Torta", cidade: "Vau Cinzento", distancia: "dentro" }, presentes: x.pessoas.slice(0, 1), companhia: [], conhecidos: x.pessoas,
      sitios: [{ nome: "A Lanterna Torta", onde: "dentro", tipo: "taverna", minutos: 5 }, { nome: "O Celeiro Velho", onde: "dentro", tipo: "mercado", minutos: 5 }], longe: [], estado: { passos: [], cidadeAtual: "Vau Cinzento", npcs: {} }, mapa: { cidades: [{ nome: "Vau Cinzento" }] } };
    let r = null;
    try { r = aPortaDoLugar({ frase: x.texto, lugar }); } catch { r = null; }
    if (r) { lidasPeloLugar++; if (exemplos.length < 3) exemplos.push(`${r.caminho}/${r.tipo || "-"}: ${x.texto.slice(0, 60)}`); }
    let c = null;
    try { c = conviteNaFrase(x.texto, { presentes: x.pessoas.map((nome) => ({ nome })), grupo: [] }); } catch { c = null; }
    if (c) lidasPeloConvite++;
  }
  console.log(`      (digitadas: a porta do lugar lê ${lidasPeloLugar}, o convite lê ${lidasPeloConvite}; ex.: ${exemplos.join(" · ")})`);
  t("digitadas, as cartas continuam a ser lidas pela porta do lugar (a ida, o levar alguém)", lidasPeloLugar >= 3, String(lidasPeloLugar));
  const leva = textos.find((x) => /^Levar /i.test(x.texto) && x.pessoas.some((p) => x.texto.includes(p)));
  t("uma carta de levar alguém, digitada, abre a porta do levar (o desenho da porta continua de pé)", !!leva && (() => { try { const r = aPortaDoLugar({ frase: leva.texto, lugar: { cidade: "Vau Cinzento", lugar: { nome: "A Lanterna Torta", cidade: "Vau Cinzento", distancia: "dentro" }, presentes: leva.pessoas, companhia: [], conhecidos: leva.pessoas, sitios: [], longe: [], estado: { passos: [], cidadeAtual: "Vau Cinzento", npcs: {} }, mapa: { cidades: [{ nome: "Vau Cinzento" }] } } }); return !!r; } catch { return false; } })(), leva ? leva.texto : "nenhuma carta de levar");
}

sec("§3 as famílias — todo lugar que parte um turno tem dono");
{
  const F = A_FRASE_DO_SISTEMA.familias;
  const chaves = F.map((f) => f.chave);
  t("as chaves são únicas", new Set(chaves).size === chaves.length);
  t("toda família é decidida, atalho, jogador ou passagem", F.every((f) => ["decidida", "atalho", "jogador", "passagem"].includes(f.familia)));
  t("toda família decidida tem um tipo que fecha a leitura", F.filter((f) => f.familia === "decidida").every((f) => A_FRASE_DO_SISTEMA.tipos[f.tipo] && A_FRASE_DO_SISTEMA.tipos[f.tipo].fechaLeitura));
  t("as decididas são a carta da escolha, a pechincha e a decifração", ["encruzilhada", "pechincha", "decifrar"].every((tp) => F.some((f) => f.familia === "decidida" && f.tipo === tp)));
  t("nenhum atalho tem tipo de leitura fechada (o atalho anda pela leitura livre)", F.filter((f) => f.familia === "atalho" && f.tipo).every((f) => !A_FRASE_DO_SISTEMA.tipos[f.tipo].fechaLeitura));
  t("toda família diz o que é, em PT-BR («você», nunca «tu»)", F.every((f) => typeof f.o === "string" && f.o.length > 8 && !/\btu\b/i.test(f.o)));
}

sec("§4 AF2 — a ficha do save é a viva");
{
  const render = { nome: "Lis", moedas: 40, xp: 30, nivel: 1 };
  const viva = { ...render, moedas: 92, xp: 130 };
  t("sem ficha dada, a viva (o turno que sai cedo no mesmo clique da paga grava a paga)", aFichaDoSave({ viva, doRender: render }) === viva);
  t("a dada que é a própria viva: a viva", aFichaDoSave({ dada: viva, viva }) === viva);
  const vista = aVistaComPassado({ current: null });
  vista.current = render; vista.current = viva;
  t("a dada que JÁ FOI a viva (o render de antes da paga) é passado: a viva vence", aFichaDoSave({ dada: render, viva: vista.current, jaFoiViva: vista.jaFoiViva, doRender: render }) === viva);
  const nova = { ...viva, moedas: 80, inventario: ["Corda"] };
  t("a dada nova (quem grava acabou de a montar) vence", aFichaDoSave({ dada: nova, viva: vista.current, jaFoiViva: vista.jaFoiViva }) === nova);
  t("sem viva (antes de haver herói), a dada; sem as duas, a do render", aFichaDoSave({ dada: nova }) === nova && aFichaDoSave({ doRender: render }) === render);
  t("nada, ou lixo: null (nunca grava lixo como ficha)", aFichaDoSave({}) === null && aFichaDoSave() === null && aFichaDoSave({ dada: "x", viva: 3, doRender: [] }) === null);
  t("a dada que não é ficha não vence a viva", aFichaDoSave({ dada: "x", viva }) === viva && aFichaDoSave({ dada: null, viva }) === viva);
}

sec("§5 a conferência save × tela (a bancada, pura)");
{
  const f = { moedas: 92, xp: 130, nivel: 1, inv: ["Corda"], eq: ["arma=Faca"], rac: 3, agua: 2, toc: 1 };
  t("iguais: nada a dizer", oSaveContraATela([{ rotulo: "t1", save: f, tela: { ...f } }]).length === 0);
  const d = oSaveContraATela([{ rotulo: "o turno medido", save: { ...f, moedas: 40, xp: 30 }, tela: f }]);
  t("o save atrás da tela (a forma da 28.ª): uma linha, com os dois lados", d.length === 1 && /moedas=40/.test(d[0]) && /moedas=92/.test(d[0]) && /xp=30/.test(d[0]), d.join(" | "));
  t("a bolsa e os suprimentos contam", oSaveContraATela([{ rotulo: "t", save: { ...f, inv: [] }, tela: f }]).length === 1 && oSaveContraATela([{ rotulo: "t", save: { ...f, toc: 0 }, tela: f }]).length === 1);
  t("a tela que ainda não desenhou ficha não tem o que conferir", oSaveContraATela([{ rotulo: "t", save: f, tela: null }]).length === 0);
  t("a tela que não se pôde ler é dita", oSaveContraATela([{ rotulo: "t", erro: "CDP sem resposta" }]).length === 1);
  t("os campos conferidos são os que o jogador vê e perde", ["moedas", "xp", "nivel", "inv", "rac", "agua", "toc"].every((k) => CAMPOS_DO_SAVE_E_DA_TELA.includes(k)));
  t("o lugar e o dia não entram (andam por outros caminhos)", !CAMPOS_DO_SAVE_E_DA_TELA.includes("lugar") && !CAMPOS_DO_SAVE_E_DA_TELA.includes("dia"));
}

sec("§6 a fiação no App");
{
  const trecho = (ini, n) => { const i = APP.indexOf(ini); return i < 0 ? "" : APP.slice(i, i + n); };
  const ag = trecho("const agirInterno = (texto) => {", 60000);
  const iPerg = ag.indexOf("decidida = aFraseDecidida(fichaDoTurnoRef.current, acao)");
  const iPorta = ag.indexOf("if (decidida) { seguirAFraseDecidida(acao); return; }");
  const iLugar = ag.indexOf("aPortaDoLugar({ frase: acao");
  const iOuvido = ag.indexOf("ouvido = ouvirAFrase(acao)");
  t("a pergunta vem depois da ficha do turno, e a porta antes do ouvido e da porta do lugar", iPerg > ag.indexOf("fichaDoTurnoRef.current = fS && aFichaNaVez(fS, acao)") && iPorta > iPerg && iPorta < iOuvido && iPorta < iLugar, JSON.stringify({ iPerg, iPorta, iOuvido, iLugar }));
  const sg = trecho("const seguirAFraseDecidida = (acao) => {", 2600);
  t("a porta da frase decidida: o eco, o relógio e a narração com a ficha viva", /pushMsgs\(\[\{ autor: "jogador", texto: acao \}\]\)/.test(sg) && /fecharMeuTurno\(fichaViva\(\) \|\| personagem, \(rv\) => \{ enviar\(/.test(sg) && /oRelogioDoTurno\(acao, /.test(sg));
  t("o relógio do turno mora num lugar só, e agirInterno chama o mesmo", (APP.match(/avancarMinutos\(MINUTOS_POR_TURNO\)/g) || []).length === 1 && APP.includes('extraTempo = oRelogioDoTurno(acao, "soPergunta no tempo");'));
  t("o elenco fechado corre nos dois turnos (uma função só)", /const oElencoFechadoDoTurno = \(acao\) => \{/.test(APP) && (APP.match(/oElencoFechadoDoTurno\(acao\)/g) || []).length === 2);
  t("a decifração parte com a ficha dela", /fraseDoSistemaRef\.current = aFichaDoSistema\("decifrar", fD\);[\s\S]{0,140}agirInterno\(fD\);/.test(APP));
  t("o save leva a ficha viva (o extra refeito com ela por último; o retrato não passa por cima)", /extra = \{ \.\.\.\(extra \|\| \{\}\), personagem: aFichaDoSave\(\{ dada: extra \? extra\.personagem : null, viva: personagemRef\.current, jaFoiViva: personagemRef\.jaFoiViva, doRender: personagem \}\) \};\s*const dados = \{ \.\.\.retratoDoJogo\(\), \.\.\.extra \};/.test(APP));
  t("a cobrança da prosa não relê a frase decidida", /if \(aFraseDecidida\(fichaDoTurnoRef\.current, pedidoDaBolsa\)\) pedidoDaCobranca = "";/.test(APP));
  t("a ficha da tela para a bancada só existe no dev-server", /if \(import\.meta\.env && import\.meta\.env\.DEV && typeof window !== "undefined"\) window\.__TAVERNA_A_TELA__ = personagem;/.test(APP));
  t("tudo em calou", ["a frase decidida · a pergunta", "a frase decidida · o ouvido", "a frase decidida · o relógio", "a frase decidida · a cobrança", "a ficha da decifração"].every((n) => APP.includes(`calou("${n}"`)));
}

console.log(`\n${bons} ok, ${maus} falha(s)`);
if (maus) process.exit(1);
