/* teste-a-quest-sabe-antes-de-narrar.mjs (04/12/2026, Pacote W do lote da 21.ª — a 25.ª sessão do Mestre vivo)

   A 25.ª viu a quest fechar DEPOIS da narração: a escolta chegou, a prosa narrou a chegada, e só depois vieram
   «✓ Entregar…» e «★ … cumprida» — sem cena de entrega nem de fim; «falta ir ao Pátio do Cavalo» com o herói já
   lá; «conversou com Ceridwen» por perguntar ao taverneiro POR ela; o passo do meio de uma escolta numa terceira
   cidade fora do caminho. O que esta suíte prova (cada par falhava antes do conserto):
     §1 falar COM × falar DE (motor/ficha-de-ator.js#comQuemAFraseConversa);
     §2 chegar e fechar no mesmo turno × não chegar: a corrida de antes da pauta (quests-do-turno.js, `antesDaPauta`)
        fecha o passo de lugar, o fato vai ao DE FATO deste turno (oFatoDaQuestNoTurno), e o fim do turno não o
        fecha outra vez;
     §3 o anúncio do turno anterior sobrevive à corrida de antes da pauta, e o fim do turno o apaga;
     §4 a falta depois do movimento: a linha do passo não cita o que já se fez; a contração «em O» → «no»;
     §5 o passo do meio nasce no caminho, em vários mundos por semente (esqueleto.js#O_PASSO_ENTRE);
     §6 a situação da pessoa do passo na linha do passo (T25-a), dentro do teto;
     §7 o tamanho: o fato da quest cabe no teto do DE FATO, e o pior caso da pauta continua dentro de TETO_DA_PAUTA. */
import { comQuemAFraseConversa, A_CONVERSA_DA_FRASE } from "../src/motor/ficha-de-ator.js";
import { esqueletoDaCampanha, comOEsqueleto, O_PASSO_ENTRE } from "../src/esqueleto.js";
import { gerarGeografia } from "../src/geografia.js";
import { estenderEspinha } from "../src/saga.js";
import { nucleoDaCampanha } from "../src/nucleo.js";
import { garantirHistoria } from "../src/historia.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { anotarOLivro } from "../src/motor/livro-do-turno.js";
import { MOLDES } from "../src/moldes.js";
import { oTurnoDasQuests, oFatoDaQuestNoTurno, O_FATO_DA_QUEST, QUESTS_DO_TURNO, aMesaDasQuests } from "../src/motor/quests-do-turno.js";
import { oCaminhoAlcancavel } from "../src/o-caminho-alcancavel.js";
import { SECOES, TETO_DA_PAUTA, textoDaPauta, O_PASSO_ADIANTA, QUEM_ESTA_A_FRENTE_ADIANTA } from "../src/pauta.js";
import fs from "node:fs";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------------------------------------------------------------- §1 */
sec("§1 falar COM × falar DE");
{
  const L1 = [{ nome: "Ceridwen Vaz", papel: "viajante" }, { nome: "Hilda", comVoce: true }];
  const L2 = [{ nome: "Ceridwen Vaz", papel: "viajante" }, { nome: "Bram Tosco", papel: "taverneira" }];
  t("«pergunto ao taverneiro por Ceridwen», sem taverneiro na cena: ninguém conversa (nem Ceridwen, que é o assunto)", J(comQuemAFraseConversa("pergunto ao taverneiro por Ceridwen", L1)) === "[]");
  t("…com a taverneira na cena: conversa ela (o papel casa pelo radical), e Ceridwen não", J(comQuemAFraseConversa("pergunto ao taverneiro por Ceridwen", L2)) === J(["Bram Tosco"]));
  /* o par: sem terceiro a quem se fala, perguntar por quem ESTÁ ali continua a ser falar com ela («entro e pergunto
     pela Matilde», teste-a-pessoa-do-passo T9) — o que muda é só a pergunta feita a OUTRO */
  t("«pergunto pela Ceridwen», com ela ali e ninguém mais a quem falar: é a conversa com ela (como antes)", J(comQuemAFraseConversa("pergunto pela Ceridwen", L1)) === J(["Ceridwen Vaz"]));
  t("«pergunto à taverneira pela Ceridwen», com as duas ali: só a taverneira conversa", J(comQuemAFraseConversa("pergunto à taverneira pela Ceridwen", L2)) === J(["Bram Tosco"]));
  t("«falo com Ceridwen»: conversa com ela", J(comQuemAFraseConversa("falo com Ceridwen", L1)) === J(["Ceridwen Vaz"]));
  t("«falo com Bram sobre Ceridwen»: com Bram, e Ceridwen é o assunto", J(comQuemAFraseConversa("falo com Bram sobre Ceridwen", L2)) === J(["Bram Tosco"]));
  t("«Ceridwen, você viu o Bram?»: o vocativo diz a quem se fala", J(comQuemAFraseConversa("Ceridwen, você viu o Bram?", L2)) === J(["Ceridwen Vaz"]));
  t("«chamo por Ceridwen»: o «por» do chamado não faz dela assunto", J(comQuemAFraseConversa("chamo por Ceridwen", L1)) === J(["Ceridwen Vaz"]));
  t("«— Bom dia!»: a fala sem nome vai ao único que está (como antes)", J(comQuemAFraseConversa("— Bom dia!", L1)) === J(["Ceridwen Vaz"]));
  t("«pergunto ao ferreiro se Ceridwen está aqui»: o ferreiro não está, e ela é o assunto", J(comQuemAFraseConversa("pergunto ao ferreiro se Ceridwen está aqui", L1)) === "[]");
  t("quem não está na cena não conversa, mesmo nomeado", J(comQuemAFraseConversa("falo com Wren", L1)) === "[]");
  t("a régua mora numa tabela nomeada (vocativo, «com» sem artigo, pronomes, terminação)", A_CONVERSA_DA_FRASE.aQuemSemArtigo instanceof RegExp && A_CONVERSA_DA_FRASE.vocativo instanceof RegExp && A_CONVERSA_DA_FRASE.terminacao instanceof RegExp && A_CONVERSA_DA_FRASE.pronomes.includes("ela"));
  t("«falo com ela»: o pronome não diz quem, e a fala vai ao único que está (como antes)", J(comQuemAFraseConversa("falo com ela", L1)) === J(["Ceridwen Vaz"]));
}

/* ---------------------------------------------------------------- o mundo */
const G = "Horror cósmico", SEMENTE = "A lenda de Barnabas|Horror cósmico", CASA = "Rio do Martelo";
const MUNDO = { semente: SEMENTE, genero: G };
function oMundo() {
  const mapa = gerarGeografia(SEMENTE, null, null);
  const espinha0 = estenderEspinha({ semente: SEMENTE, mapa, genero: G, estrutura: "misterio", cidadeInicial: CASA, antecedente: "acolito", dia: 1 });
  const nucleo = nucleoDaCampanha(SEMENTE, mapa, { espinha: espinha0, antecedente: "acolito", grupo: [] });
  const esq = esqueletoDaCampanha({ semente: SEMENTE, mapa, espinha: espinha0, genero: G, antecedente: "acolito", nucleo, cidadeInicial: CASA });
  const E = { nomeCampanha: "A lenda de Barnabas", mundo: { genero: G }, espinha: comOEsqueleto(espinha0, esq), historia: garantirHistoria({ estrutura: "misterio", etapa: 0 }),
    mapa, cidadeAtual: CASA, lugar: null, jornada: null,
    personagem: { nome: "Barnabas", grupo: [], inventario: [], moedas: 18, nivel: 1, xp: 0 }, npcs: {}, dia: 1, minuto: 600, npcTurno: 0, factos: garantirFactos(null) };
  return { esq, E };
}
const aplicar = (E, r) => (r ? { ...E, ...r.estado } : E);
const turno = (E, op = {}) => aplicar(E, oTurnoDasQuests(E, { mundo: MUNDO, ...op }));
const registo = (E, id) => (((E.espinha || {}).quests || {}).registos || []).find((r) => r.id === id) || null;

/* «O Livro dos Nomes» com o passo 1 feito (Mercy ouvida), o herói fora da casa do livro */
function noPassoDaCasa() {
  const { esq, E: E0 } = oMundo();
  const P = esq.atos[0].papeis;
  let E = { ...E0, npcs: { [P.escrivao.nome]: { nome: P.escrivao.nome, local: `${P.escrivao.local}, em ${CASA}`, conhecidoEm: 1 } } };
  E = turno(E);
  E = turno({ ...E, factos: anotarOLivro(E, { falouCom: [P.escrivao.nome], dia: 1, turno: 3 }, { mundo: MUNDO }).factos });
  return { P, E };
}

/* ---------------------------------------------------------------- §2 */
sec("§2 chegar e fechar no mesmo turno × não chegar");
{
  const { P, E } = noPassoDaCasa();
  const R0 = registo(E, "o_livro_dos_nomes");
  t("o mundo: «O Livro dos Nomes» aberta, «Ouvir» feito, «Saber onde…» por fazer", !!R0 && R0.estado === "aberta" && !!(R0.feitas || {}).escrivao && !(R0.feitas || {}).casa, J(R0 && R0.feitas));
  /* chegou: o prelúdio pôs o herói na casa; o livro anota o lugar (a peça do App antes da pauta); as quests correm */
  const chegou = { ...E, lugar: { nome: P.casa.nome, cidade: CASA } };
  const comLivro = { ...chegou, factos: anotarOLivro(chegou, { lugar: chegou.lugar, dia: 1, turno: 4 }, { mundo: MUNDO }).factos };
  const r = oTurnoDasQuests(comLivro, { mundo: MUNDO, antesDaPauta: true });
  t("CHEGOU: a corrida de antes da pauta fecha o passo de lugar no mesmo turno", !!r && !!r.fechou && r.fechou.etapas.some((e) => e.quest === "o_livro_dos_nomes" && /Saber onde/.test(e.etapa)), J(r && r.fechou));
  t("…e a linha ✓ da tela sai nessa mesma corrida", !!r && r.linhas.some((l) => /Saber onde/.test(l)), J(r && r.linhas));
  const fato = oFatoDaQuestNoTurno(r);
  t("…e o fato vai ao DE FATO deste turno, com o passo pelo nome", !!fato && Array.isArray(fato[O_FATO_DA_QUEST.secao]) && /acabou de se cumprir/.test(fato[O_FATO_DA_QUEST.secao][0]) && /Saber onde/.test(fato[O_FATO_DA_QUEST.secao][0]), J(fato));
  t("…numa secção de um turno que a pauta conhece", SECOES.some((s) => s.id === O_FATO_DA_QUEST.secao));
  const depois = aplicar(comLivro, r);
  t("…o registo guarda o passo feito", !!(registo(depois, "o_livro_dos_nomes").feitas || {}).casa);
  const fim = oTurnoDasQuests(depois, { mundo: MUNDO });
  t("O FIM DO TURNO não fecha outra vez o que fechou antes da pauta (nenhuma ✓ repetida)", !fim || !fim.linhas.some((l) => /Saber onde/.test(l)), J(fim && fim.linhas));
  t("…nem devolve fato repetido", !fim || !oFatoDaQuestNoTurno(fim));
  /* NÃO CHEGOU: o herói ainda na rua — nada fecha, nada vai à pauta */
  const rua = { ...E, lugar: null };
  const r2 = oTurnoDasQuests({ ...rua, factos: anotarOLivro(rua, { lugar: null, dia: 1, turno: 4 }, { mundo: MUNDO }).factos }, { mundo: MUNDO, antesDaPauta: true });
  t("NÃO CHEGOU: nada fecha", !r2 || !r2.fechou, J(r2 && r2.fechou));
  t("…e não há fato a pôr na pauta", oFatoDaQuestNoTurno(r2) === null);
  t("sem o livro anotado antes da pauta (a ordem antiga), o passo não fechava: a anotação é a peça que faltava", (() => { const r3 = oTurnoDasQuests(chegou, { mundo: MUNDO, antesDaPauta: true }); return !r3 || !r3.fechou; })());
}

/* ---------------------------------------------------------------- §2b o fato */
sec("§2b oFatoDaQuestNoTurno — o que vai e o que fica");
{
  const D = O_FATO_DA_QUEST.secao;
  t("só a quest que acabou: «O Salvo-Conduto» chegou ao fim: cumprida", (oFatoDaQuestNoTurno({ fechou: { etapas: [], quests: [{ quest: "o_salvo_conduto", titulo: "O Salvo-Conduto", estado: "concluida" }] } }) || {})[D]?.[0] === "«O Salvo-Conduto» chegou ao fim: cumprida");
  const ambos = oFatoDaQuestNoTurno({ fechou: { etapas: [{ quest: "q", etapa: "Entregar Ceridwen em Casa clara" }], quests: [{ quest: "q", titulo: "O Salvo-Conduto", estado: "concluida" }] } });
  t("o passo e o fim numa linha só: a entrega e o fim da quest", !!ambos && ambos[D].length === 1 && /Entregar Ceridwen/.test(ambos[D][0]) && /cumprida/.test(ambos[D][0]), J(ambos));
  t("o passo de escuta fica de fora (o balanço diz o que a pessoa conta)", oFatoDaQuestNoTurno({ fechou: { etapas: [{ quest: "q", etapa: "Ouvir Isen", escuta: true }], quests: [] } }) === null);
  t("a quest perdida diz «perdida»", /perdida/.test((oFatoDaQuestNoTurno({ fechou: { etapas: [], quests: [{ quest: "q", titulo: "X", estado: "falhada" }] } }) || {})[D]?.[0] || ""));
  t("lixo não é fato", oFatoDaQuestNoTurno(null) === null && oFatoDaQuestNoTurno({}) === null && oFatoDaQuestNoTurno({ fechou: { etapas: [{}], quests: [{ estado: "aberta" }] } }) === null);
  const longo = oFatoDaQuestNoTurno({ fechou: { etapas: [{ quest: "q", etapa: "x".repeat(300) }], quests: [{ quest: "q", titulo: "y".repeat(80), estado: "concluida" }] } });
  t("a linha cabe no teto da tabela (o DE FATO corta a 190)", !!longo && longo[D][0].length <= O_FATO_DA_QUEST.teto, String(longo && longo[D][0].length));
}

/* ---------------------------------------------------------------- §3 */
sec("§3 o anúncio do turno anterior sobrevive à corrida de antes da pauta");
{
  const { E } = noPassoDaCasa();
  const an = { linhas: ["◉ +30 · O Livro dos Nomes"], feito: true };
  const comAnuncio = { ...E, espinha: { ...E.espinha, quests: { ...E.espinha.quests, anuncio: an } } };
  const antes = aplicar(comAnuncio, oTurnoDasQuests(comAnuncio, { mundo: MUNDO, antesDaPauta: true }));
  t("antes da pauta: o anúncio fica (a pauta deste turno e o trinco do feito o leem)", J((antes.espinha.quests || {}).anuncio) === J(an), J((antes.espinha.quests || {}).anuncio));
  const fim = aplicar(antes, oTurnoDasQuests(antes, { mundo: MUNDO }));
  t("no fim do turno: o anúncio apaga-se (vive um turno só, como antes)", !(fim.espinha.quests || {}).anuncio, J((fim.espinha.quests || {}).anuncio));
}

/* ---------------------------------------------------------------- §4 */
sec("§4 a falta depois do movimento, e a contração");
{
  const { P, E } = noPassoDaCasa();
  const linhaDoPasso = (X) => J(aMesaDasQuests(X, { mundo: MUNDO }));
  const antes = linhaDoPasso(E);
  t("antes de chegar, o passo é «Saber onde…»", /Saber onde/.test(antes), antes.slice(0, 300));
  const chegou = { ...E, lugar: { nome: P.casa.nome, cidade: CASA } };
  const comLivro = { ...chegou, factos: anotarOLivro(chegou, { lugar: chegou.lugar, dia: 1, turno: 4 }, { mundo: MUNDO }).factos };
  const depois = aplicar(comLivro, oTurnoDasQuests(comLivro, { mundo: MUNDO, antesDaPauta: true }));
  const agora = linhaDoPasso(depois);
  t("DEPOIS DE CHEGAR, a mesa da MESMA pauta já é do passo seguinte, e não manda ir aonde o herói está", !/Saber onde/.test(agora) && /Tirar o livro/.test(agora), agora.slice(0, 300));
  t("…e não diz «falta ir até» a casa onde ele já pisou", !new RegExp("ir até " + P.casa.nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(agora));
  /* a contração: o caminho alcançável que manda estar num sítio com artigo */
  const falta = [{ predicado: "algum", opcoes: [[{ predicado: "conversou", args: [{ tipo: "pessoa", nome: "Wren", papel: "vilao" }] }], [{ predicado: "esta_em", args: [{ tipo: "lugar", nome: "O Entreposto do Trigo", papel: "casa" }] }]] }];
  const cam = oCaminhoAlcancavel(falta, { escondido: (at) => at.predicado === "conversou" });
  t("«estar em O Entreposto do Trigo» → «estar no Entreposto do Trigo»", !!cam && cam.texto === "estar no Entreposto do Trigo", J(cam && cam.texto));
  const cam2 = oCaminhoAlcancavel([{ predicado: "algum", opcoes: [[{ predicado: "conversou", args: [{ tipo: "pessoa", nome: "Wren", papel: "vilao" }] }], [{ predicado: "esta_em", args: [{ tipo: "lugar", nome: "A Sepultura", papel: "casa" }] }]] }], { escondido: (at) => at.predicado === "conversou" });
  t("«estar em A Sepultura» → «estar na Sepultura»", !!cam2 && cam2.texto === "estar na Sepultura", J(cam2 && cam2.texto));
}

/* ---------------------------------------------------------------- §5 */
sec("§5 o passo do meio nasce no caminho, em vários mundos por semente");
{
  t("a regra mora numa tabela nomeada: o sítio nasce na cidade de chegada (o segundo papel do `entre`)", O_PASSO_ENTRE.cidade === 1);
  let achados = 0, noCaminho = 0, mesmos = 0;
  const ruins = [];
  for (const m of MOLDES) for (let i = 0; i < 25 && achados < 40; i++) {
    const semente = `W|${m.id}|${i}`;
    const mapa = gerarGeografia(semente, m, null);
    const casa = Array.isArray(mapa.cidades) ? mapa.cidades[0].nome : Object.keys(mapa.cidades || {})[0];
    let esq;
    try {
      const esp = estenderEspinha({ semente, mapa, molde: m, estrutura: "vinganca", cidadeInicial: casa, antecedente: "", dia: 1 });
      const nuc = nucleoDaCampanha(semente, mapa, { espinha: esp, antecedente: "", grupo: [] });
      esq = esqueletoDaCampanha({ semente, mapa, espinha: esp, molde: m, antecedente: "", nucleo: nuc, cidadeInicial: casa });
      const de2 = esqueletoDaCampanha({ semente, mapa, espinha: esp, molde: m, antecedente: "", nucleo: nuc, cidadeInicial: casa });
      if (J(de2) === J(esq)) mesmos++;
    } catch { continue; }
    for (const a of [...(esq.atos || []), ...(esq.coracao || [])]) {
      if (!a || a.quest !== "o_salvo_conduto") continue;
      achados++;
      const { origem, destino, passo } = a.papeis;
      if (passo && destino && passo.cidade === destino.cidade && passo.cidade !== origem.cidade) noCaminho++;
      else ruins.push(J({ origem, destino, passo }));
    }
  }
  t(`a varredura acha a escolta em vários mundos (${achados})`, achados >= 5, String(achados));
  t("em TODOS, «Passar {passo}» é um sítio da cidade de destino — nunca uma terceira cidade, nunca a origem", achados > 0 && noCaminho === achados, ruins.slice(0, 2).join(" | "));
  t("mesma semente, mesmo esqueleto (determinismo)", mesmos > 0);
  /* a quest já instanciada num save não muda: o registo guarda o passo que nasceu, e quem o lê é o registo */
  const { E: E00 } = oMundo();
  const E = turno(E00);
  const regs = ((E.espinha.quests || {}).registos) || [];
  t("o esqueleto composto vai no save (comOEsqueleto) e não se recompõe ao carregar: a regra vale para o que nasce", !!E.espinha.esqueleto && J(comOEsqueleto(E.espinha, E.espinha.esqueleto).esqueleto) === J(E.espinha.esqueleto) && Array.isArray(regs));
}

/* ---------------------------------------------------------------- §6 */
sec("§6 a situação da pessoa do passo na linha do passo (T25-a)");
{
  const { P, E } = noPassoDaCasa();
  const chegou = { ...E, lugar: { nome: P.casa.nome, cidade: CASA } };
  const comLivro = { ...chegou, factos: anotarOLivro(chegou, { lugar: chegou.lugar, dia: 1, turno: 4 }, { mundo: MUNDO }).factos };
  const depois = aplicar(comLivro, oTurnoDasQuests(comLivro, { mundo: MUNDO, antesDaPauta: true }));
  const mesa = aMesaDasQuests(depois, { mundo: MUNDO });
  const txt = J(mesa);
  t("a tabela da situação mora em QUESTS_DO_TURNO (linha, teto, máximo)", !!QUESTS_DO_TURNO.situacao && QUESTS_DO_TURNO.situacao.max === 1 && QUESTS_DO_TURNO.situacao.teto > 0);
  /* «Tirar o livro das mãos de {servo}»: o servo é gente do fio do vilão — o rótulo dele NÃO entra (camada da revelação) */
  t("a gente do fio do vilão não ganha situação (o nome dela é camada da revelação)", !/; [^;"]*: quem guarda/.test(txt), txt.slice(0, 400));
  /* com o passo «Ouvir {escrivao}» aberto, o rótulo de Mercy entra: «quem guardava o livro» */
  const { E: A0 } = oMundo();
  const A = turno({ ...A0, npcs: {} });
  const mercy = (((A.espinha.quests || {}).registos || []).find((r) => r.id === "o_livro_dos_nomes") || { papeis: {} }).papeis.escrivao.nome;
  const mLonge = J(aMesaDasQuests(A, { mundo: MUNDO }));
  t("com ela longe, a linha do passo não ganha a situação (o quem é quem da premissa já a diz; a linha a mais derrubava quem é quem na pauta cheia)", !/; [^;\"]*: quem guardava o livro/.test(mLonge), mLonge.slice(0, 400));
  const mA = J(aMesaDasQuests(A, { mundo: MUNDO, cena: { presentes: [mercy], lugar: "" } }));
  t("com «Ouvir {escrivao}» aberto e ela À FRENTE, a linha do passo diz quem ela É na quest («quem guardava o livro»)", /quem guardava o livro/.test(mA), mA.slice(0, 500));
  const linhas = mA.match(/"[^"]*quem guardava o livro[^"]*"/);
  t("…e a linha inteira cabe no teto do passo", !!linhas && linhas[0].length - 2 <= QUESTS_DO_TURNO.passo.teto, String(linhas && linhas[0].length));
}

/* ---------------------------------------------------------------- §7 */
sec("§7 o tamanho: o pior caso da pauta continua dentro do teto");
{
  /* o pior caso medido depois do U (1376 de 1400) mais o fato da quest no DE FATO: o cortador (pauta.js) garante o
     teto; o que se prova aqui é que a pauta montada com o fato no pior caso não passa de TETO_DA_PAUTA, e que o
     passo aberto, quem está à frente e o fim da luta (as secções de ferro) não caem */
  /* a cena da chegada com a luta acabada no mesmo turno: o fim da luta (DESFECHO, de ferro), o fato da quest no DE
     FATO, o passo seguinte, quem está à frente, a mão, o ONDE, a cena, a premissa e os vetos — cada um no tamanho
     máximo do seu teto */
  const fato = oFatoDaQuestNoTurno({ fechou: { etapas: [{ quest: "q", etapa: "Entregar Ceridwen Vaz-de-Morais em Casa clara do Outro Lado do Rio Largo, " + "x".repeat(80) }], quests: [{ quest: "q", titulo: "O Salvo-Conduto", estado: "concluida" }] } });
  const x = (n, c) => c.repeat(n);
  const PASSO_L = O_PASSO_ADIANTA.inicio + x(QUESTS_DO_TURNO.passo.teto - O_PASSO_ADIANTA.inicio.length, "p");
  const FRENTE_L = QUEM_ESTA_A_FRENTE_ADIANTA.inicio + x(120, "q");
  const pauta = {
    desfecho: [x(220, "d")],
    balanco: fato.balanco,
    momento: [PASSO_L],
    naoPode: [FRENTE_L, x(150, "n"), x(150, "n")],
    mao: [x(120, "m")],
    onde: ["em Casa clara (Serra Fria)", "⌖ C4 12,0 · 40,0"],
    emCena: [x(90, "c")],
    premissa: [x(180, "h")],
  };
  const texto = textoDaPauta(pauta);
  console.log(`      o pior caso montado: ${texto.length} de ${TETO_DA_PAUTA} (o fato da quest: ${fato.balanco[0].length})`);
  t("a pauta com o fato da quest no pior caso não passa de TETO_DA_PAUTA", texto.length > 0 && texto.length <= TETO_DA_PAUTA, String(texto.length));
  t("…o fim da luta continua nela", texto.includes(x(220, "d")));
  t("…o passo aberto continua nela", texto.includes(PASSO_L));
  t("…e quem está à frente continua nela", texto.includes(FRENTE_L));
  t("…e o fato da quest também", texto.includes(fato.balanco[0]));
}

/* ---------------------------------------------------------------- a fiação */
sec("a fiação no App: um ponto só, nomeado, dentro de try, depois do prelúdio e antes do balanço");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const iPre = app.indexOf("await oPreludioDoTurno(");
  /* 05/12 (Pacote AE, AE2): a corrida leva também `escondidoPerdido` (o escondido da quest cuja essencial virou
     pagando neste turno); a âncora é o começo da chamada, que continua a ser uma só */
  const iW = app.indexOf("oTurnoDasQuests(estadoDasQuests(), { mundo: mundoDoLivro(), antesDaPauta: true");
  const iBal = app.indexOf("oBalancoDoTurno(", iW);
  const iPed = app.indexOf("oPedidoDoTurno(", iW);
  t("a corrida de antes da pauta vem depois do prelúdio e antes do balanço e do pedido", iPre > 0 && iW > iPre && iBal > iW && iPed > iW, J([iPre, iW, iBal, iPed]));
  t("…dentro de calou (nunca custa o turno)", /calou\("W · a quest antes da pauta"/.test(app));
  t("…o fato vai à pauta de um turno", /const fW = oFatoDaQuestNoTurno\(rW\); if \(fW\) porNaPautaDoTurno\(fW\);/.test(app));
  t("…e o livro anota o lugar antes, com a peça do fim da resposta", /anotarNoLivro\("antes da pauta"/.test(app));
}

console.log(`\na quest sabe antes de narrar: ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
