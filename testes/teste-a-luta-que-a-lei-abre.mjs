/* teste-a-luta-que-a-lei-abre.mjs — Pacote AG do lote da 21.ª (07/12/2026): a luta que a lei do mundo abre

   A 28.ª sessão (mente/lancamento/mestre-vivo-sessao-28.md, «AG»): num mundo-torre, o guardião do andar
   estava na pauta («a passagem está fechada até ele cair, e quem a abre é o sistema») e no botão «Enfrentar
   …», e nada o punha à frente do herói — quem abria a luta era o Narrador, e desde a Fase NE ninguém abria.
   O botão e três frases deram prosa e nada; «subo… rumo ao Andar 22» deu prosa sem linha do sistema.

   O que esta suíte prova, sobre uma Torre de cinco andares feita aqui (nenhum nome da sessão):
     1. a porta: quem a lei põe aqui (o guardião vivo do andar), e quem não põe (vencido, topo vencido,
        outro molde, estrada, luta, masmorra, null, save antigo);
     2. a frase livre que luta contra ele (pelo nome, pelo título, pelo papel, numa oração depois de
        outra, com a arma da ficha) abre; os pares não abrem (a pergunta, a negada, a condicional, outra
        gente, o guardião de outro andar, o nome que não é de ninguém, o gesto que não é luta);
     3. o encontro é o MESMO cartão frente a frente da quest (as cinco escolhas, o veredito antes do
        clique), com a ficha da lei, e fecha como recuo fora do andar;
     4. o caminho inteiro em Node: abrir → lutar → a morte → chaveDaMorte → a trava some e o cartão de
        subir passa; e a captura, o rendido e o poupado também abrem (a queda que não é morte);
     5. o andar dito pelo número (oAndarDito) e a recusa da subida na porta do lugar. */
import { oInimigoDaLei, oInimigoQueAFraseEnfrenta, oEncontroDaLei, aQuedaNoEncontroDaLei, aEscolhaDaFraseQueAbriu, A_LUTA_QUE_A_LEI_ABRE } from "../src/a-luta-que-a-lei-abre.js";
import { guardiaoDoAndar, travaDaPartida, chaveDaMorte, chaveDaQueda, QUEDAS_QUE_ABREM, oAndarDito, O_ANDAR_DITO, proximaPerna } from "../src/lei-da-forma.js";
import { oEstadoFrenteAFrente, oConfrontoForaDoCovil, oConfrontoAqui, oCartaoDianteDaFrase } from "../src/o-confronto-da-quest.js";
import { escolhasDoEncontro, resolverEscolha, ESCOLHAS_DO_CONFRONTO } from "../src/encontro-na-estrada.js";
import { aPortaDoLugar } from "../src/motor/a-porta-do-lugar.js";
import { oOuvido } from "../src/o-ouvido.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

/* uma Torre pequena, feita aqui: cinco andares, nomes que nenhuma sessão jogou */
const MAPA = { cidades: [
  { nome: "Andar 1 — do Musgo", z: 1 }, { nome: "Andar 2 — das Correntes", z: 2 }, { nome: "Andar 3 — do Vidro", z: 3 },
  { nome: "Andar 4 — das Brasas", z: 4 }, { nome: "Andar 5 — da Coroa Partida", z: 5 },
], rotas: [] };
const GENERO = "Fantasia medieval";
const A1 = "Andar 1 — do Musgo", A2 = "Andar 2 — das Correntes", A5 = "Andar 5 — da Coroa Partida";
const sementeCom = (quer) => { for (let i = 0; i < 400; i++) { const s = `teste-ag|${i}`; const g = guardiaoDoAndar(s, MAPA, GENERO, A1); if (g && (g.nomeCurto !== g.especie) === quer) return s; } return null; };
const SEM_GENTE = sementeCom(true), SEM_BICHO = sementeCom(false);
const mundo = (semente, forma = { v: 1, vencidos: {} }, molde = "torre") => ({ molde, semente, mapa: MAPA, forma, lex: null, genero: GENERO });
const W = mundo(SEM_GENTE);
const G = guardiaoDoAndar(SEM_GENTE, MAPA, GENERO, A1);
const TITULO = G.nome.slice(G.nome.indexOf(",") + 1).trim().replace(/^(o|a)\s+/i, "");
const AQUI = { cidade: A1 };
console.log(`  (o guardião do ${A1}: ${G.nome} · ${G.especie}, nível ${G.nivel}, ${G.ameaca})`);

sec("1. a porta: quem a lei põe aqui");
{
  const a = oInimigoDaLei(W, AQUI);
  t("no andar com o guardião vivo, a lei o põe aqui, com a ficha do sistema", !!a && a.lei === "guardiao" && a.ficha.id === G.id && a.ficha.nivel === G.nivel && a.andar === A1, JSON.stringify(a));
  const vencido = mundo(SEM_GENTE, { v: 1, vencidos: { "andar 1 — do musgo": true } });
  t("com o guardião deste andar vencido, ninguém", oInimigoDaLei(vencido, AQUI) === null);
  t("no andar de cima, o guardião é o de lá (outro)", (oInimigoDaLei(W, { cidade: A2 }) || {}).andar === A2 && oInimigoDaLei(W, { cidade: A2 }).ficha.id !== G.id);
  const topo = oInimigoDaLei(W, { cidade: A5 });
  t("no topo, o dono da coroa (GD 3) é quem a lei põe", !!topo && topo.ficha.gd === 3 && topo.ficha.ameaca === "lendario");
  t("no topo já vencido, ninguém", oInimigoDaLei(mundo(SEM_GENTE, { vencidos: { [A5.toLowerCase()]: true } }), { cidade: A5 }) === null);
  t("outro molde (as terras abertas), ninguém", oInimigoDaLei(mundo(SEM_GENTE, undefined, "terras"), AQUI) === null);
  t("o arquipélago (lei da maré), ninguém", oInimigoDaLei(mundo(SEM_GENTE, undefined, "arquipelago"), AQUI) === null);
  t("na estrada, na luta e na masmorra, ninguém", [{ naEstrada: true }, { emLuta: true }, { naMasmorra: true }].every((x) => oInimigoDaLei(W, { ...AQUI, ...x }) === null));
  t("um lugar que não é andar do mapa, ninguém", oInimigoDaLei(W, { cidade: "Porto Velho" }) === null);
  t("null, lixo e o save antigo (sem forma) não lançam", oInimigoDaLei(null, null) === null && oInimigoDaLei("x", 3) === null && !!oInimigoDaLei({ ...W, forma: undefined }, AQUI));
}

sec("2. a frase que luta contra ele abre; os pares não");
const abre = (frase, extra = {}) => !!oInimigoQueAFraseEnfrenta(extra.mundo || W, extra.onde || AQUI, { frase, leitura: extra.leitura === undefined ? null : extra.leitura, armamento: extra.armamento || [] });
{
  const n = G.nomeCurto;
  t(`pelo nome: «Avanço contra ${n} com a lança.»`, abre(`Avanço contra ${n} com a lança.`));
  t(`pelo título: «Disparo um virote contra ${TITULO}.»`, abre(`Disparo um virote contra ${TITULO}.`));
  t("pelo papel: «Encaro o guardião e luto com ele.»", abre("Encaro o guardião e luto com ele."));
  t("pelo papel, no feminino: «Golpeio a guardiã com o machado.»", abre("Golpeio a guardiã com o machado."));
  t(`numa oração depois de outra: «Bebo um gole d'água e ataco ${n}.»`, abre(`Bebo um gole d'água e ataco ${n}.`));
  /* a próclise («e o ataco») o ouvido ainda lê como «agir» (Pacote K: a ênclise esconde o alvo) — o pronome reto é o que ele parte em ações */
  t(`o pronome que retoma quem outra ação nomeia: «Chego perto de ${n} e golpeio ela com o bastão.»`, abre(`Chego perto de ${n} e golpeio ela com o bastão.`));
  t(`e o pronome sem ninguém nomeado não abre: «Chego perto da fogueira e golpeio ela com o bastão.»`, !abre("Chego perto da fogueira e golpeio ela com o bastão."));
  t("a vontade de lutar: «Quero duelar com o guardião deste andar.»", abre("Quero duelar com o guardião deste andar.") || abre("Quero lutar com o guardião deste andar."));
  const lanca = [{ tipo: "arma", nome: "Lança Curta", ditos: [["lanca"], ["lanca", "curta"]] }];
  t(`com a arma da ficha (o ouvido lê usar): «Ergo a lança contra ${n}.»`, abre(`Ergo a lança contra ${n}.`, { armamento: lanca }));
  t("com a leitura de quem chama (a família lutar, sem cena)", abre(`Enfrento ${n}.`, { leitura: oOuvido(`Enfrento ${n}.`, {}) }));
  /* os pares */
  t(`a pergunta sobre ele não abre: «Pergunto ao ferreiro quem é ${n}.»`, !abre(`Pergunto ao ferreiro quem é ${n}.`));
  t(`a pergunta com «?» não abre: «Eu conseguiria vencer ${n}?»`, !abre(`Eu conseguiria vencer ${n}?`));
  t("a negada não abre: «Não vou lutar com o guardião hoje.»", !abre("Não vou lutar com o guardião hoje."));
  t("a condicional não abre: «Se o guardião vier, eu luto.»", !abre("Se o guardião vier, eu luto."));
  t("outra gente com palavra parecida não abre: «Ataco o guarda do portão.»", !abre("Ataco o guarda do portão."));
  t("o guardião de outro andar não abre aqui: «Enfrento o guardião do Andar 3.»", !abre("Enfrento o guardião do Andar 3."));
  t("o guardião de outro andar pelo nome inteiro: «Luto com o guardião do Andar 4 — das Brasas.»", !abre("Luto com o guardião do Andar 4 — das Brasas."));
  t("o próprio andar dito não atrapalha: «Enfrento o guardião do Andar 1.»", abre("Enfrento o guardião do Andar 1."));
  t("um nome que não é de ninguém não abre (menção não é presença): «Ataco Wilfredo com a espada.»", !abre("Ataco Wilfredo com a espada."));
  t(`o gesto que não é luta não abre: «Cumprimento ${n} com a cabeça.»`, !abre(`Cumprimento ${n} com a cabeça.`));
  t("andar até ele não é lutar: «Procuro o guardião da passagem.»", !abre("Procuro o guardião da passagem."));
  t("uma palavra do título sozinha não é ele (a chave da porta não é a Chave Viva)", !abre(`Arrombo a ${TITULO.split(" ").pop().toLowerCase()} da porta com o pé de cabra.`));
  t("com o guardião vencido, nada abre", !abre(`Ataco ${n}.`, { mundo: mundo(SEM_GENTE, { vencidos: { "andar 1 — do musgo": true } }) }));
  t("noutro molde, nada abre", !abre("Ataco o guardião.", { mundo: mundo(SEM_GENTE, undefined, "terras") }));
  t("vazio e lixo não abrem nem lançam", !abre("") && oInimigoQueAFraseEnfrenta(W, AQUI, null) === null && oInimigoQueAFraseEnfrenta(null, null, { frase: "Ataco o guardião." }) === null);
  t("a tabela nomeia a família, as quedas e o papel (sem verbo da sessão)", A_LUTA_QUE_A_LEI_ABRE.familias.includes("lutar") && !A_LUTA_QUE_A_LEI_ABRE.papeis.includes("guarda"));
}

sec("3. o encontro: o mesmo cartão frente a frente, com a ficha da lei");
{
  const e = oEncontroDaLei(oInimigoDaLei(W, AQUI));
  t("tabela «confronto», na escolha, o herói vê primeiro", !!e && e.tabela === "confronto" && e.fase === "escolha" && e.quemViu === "heroi");
  t("o inimigo da luta é o guardião, com o nível e a ameaça da lei", e.inimigos.length === 1 && e.inimigos[0].nome === G.nome && e.inimigos[0].nivel === G.nivel && e.ameaca === G.ameaca);
  t("é a lei, e não uma quest, que o abriu", !e.quest && e.lei && e.lei.id === "guardiao" && e.lei.andar === A1 && e.lei.inimigo === G.id);
  const es = escolhasDoEncontro(e, { bonus: { furtividade: 2, persuasao: 1, atletismo: 3 } });
  t("as cinco escolhas do confronto, na ordem da tabela", es.map((x) => x.id).join(",") === ESCOLHAS_DO_CONFRONTO.ordem.join(","), es.map((x) => x.id).join(","));
  t("gente fala: o Falar está disponível", es.find((x) => x.id === "negociar").disponivel === true);
  const eB = oEncontroDaLei(oInimigoDaLei(mundo(SEM_BICHO), AQUI));
  const gB = guardiaoDoAndar(SEM_BICHO, MAPA, GENERO, A1);
  t(`o bicho só fala se a espécie fala (${gB.especie})`, eB.fala === ["Goblin", "Bandido", "Cultista", "Ogro", "Gigante", "Dragão Jovem", "Lich", "Dragão Ancião", "Capanga", "Batedor", "Soldado", "Atirador", "Brutamontes", "Comandante"].includes(gB.especie));
  t("o mesmo molde do confronto da quest (as mesmas chaves, fora a da origem)",
    JSON.stringify(Object.keys(oEstadoFrenteAFrente({ criatura: "x", quest: { quest: "q" } })).filter((k) => k !== "quest")) === JSON.stringify(Object.keys(e).filter((k) => k !== "lei")));
  t("a frase com o cartão aberto marca «Lutar» (o portão do cartão de sempre)", (oCartaoDianteDaFrase(e, { frase: `Ataco ${G.nomeCurto} de frente.`, leitura: oOuvido(`Ataco ${G.nomeCurto} de frente.`, {}) }) || {}).marca === "lutar");
  t("a frase que abriu o cartão marca a escolha que já disse", aEscolhaDaFraseQueAbriu(e, "Disparo uma flecha no guardião.", []) === "lutar" && aEscolhaDaFraseQueAbriu(e, "", []) === null && aEscolhaDaFraseQueAbriu(null, "x") === null);
  t("fora do andar dele, o cartão fecha como recuo", oConfrontoForaDoCovil(e, { cidade: A2 }) === true && oConfrontoForaDoCovil(e, { cidade: A1, lugar: "a praça" }) === false);
  t("o confronto da quest continua o de antes (sem quest, nada)", oConfrontoAqui([], { cidade: A1 }, {}) === null);
  t("sem achado, sem encontro", oEncontroDaLei(null) === null && oEncontroDaLei({}) === null);
}

sec("4. o caminho inteiro: abrir → vencer → a chave → a trava some");
{
  const ctx = { ...W, cidadeAtual: A1 };
  t("antes: subir é a trava do guardião", !!travaDaPartida({ ...W, de: A1, para: A2 }) && !!travaDaPartida({ ...W, de: A1, para: A2 }).guardiao);
  t("antes: a próxima perna do caminho é ele", (proximaPerna({ ...W, de: A1, para: A5 }) || {}).guardiao && proximaPerna({ ...W, de: A1, para: A5 }).guardiao.id === G.id);
  const e = oEncontroDaLei(oInimigoQueAFraseEnfrenta(W, AQUI, { frase: `Parto para cima de ${G.nomeCurto}.` }));
  const r = resolverEscolha(e, "lutar", { d20: 10, bonus: {} });
  t("Lutar abre a luta de sempre, com o guardião na lista", r && r.fase === "resolvido" && r.desfecho.luta === true && r.inimigos[0].nome === G.nome);
  t("a luta sem queda não abre nada (o encontro com luta não é queda)", aQuedaNoEncontroDaLei(r) === null);
  const abriu = chaveDaMorte(ctx, r.inimigos[0].nome);
  t("a morte dele vira a chave: o andar vencido e a passagem para o de cima", !!abriu && abriu.forma.vencidos["andar 1 — do musgo"] === true && abriu.para === A2);
  const W2 = { ...W, forma: abriu.forma };
  t("depois: subir ao andar seguinte passa", travaDaPartida({ ...W2, de: A1, para: A2 }) === null);
  t("depois: a porta não acha mais ninguém aqui", oInimigoDaLei(W2, AQUI) === null);
  t("depois: a próxima perna é partir para o andar de cima", (proximaPerna({ ...W2, de: A1, para: A5 }) || {}).perna === A2);
  /* a queda que não é morte */
  const cap = resolverEscolha(oEncontroDaLei(oInimigoDaLei(W, AQUI)), "capturar", { d20: 20, bonus: { atletismo: 5 } });
  const q = aQuedaNoEncontroDaLei(cap);
  t("a captura que dá certo é uma queda (capturado)", cap.desfecho.id === "capturou" && !!q && q.como === "capturado" && q.nome === G.nome);
  t("e a queda vira a chave", !!chaveDaQueda(ctx, q.nome, q.como));
  t("rendido e poupado (desacordado) na luta também abrem", !!chaveDaQueda(ctx, G.nome, "rendido") && !!chaveDaQueda(ctx, G.nome, "desacordado"));
  t("fugir não abre (quem fugiu segue guardando)", chaveDaQueda(ctx, G.nome, "fugiu") === null && chaveDaQueda(ctx, G.nome, "") === null);
  t("a queda de outro não abre (menção não é presença)", chaveDaQueda(ctx, "Wilfredo", "morte") === null);
  t("a tabela das quedas", QUEDAS_QUE_ABREM.join(",") === "morte,rendido,desacordado,capturado");
  const falou = resolverEscolha(oEncontroDaLei(oInimigoDaLei(W, AQUI)), "negociar", { d20: 20, bonus: { persuasao: 5 } });
  t("convencer no Falar não é queda: a luta continua aberta para depois", falou.desfecho.id === "negociou" && aQuedaNoEncontroDaLei(falou) === null && !!oInimigoDaLei(W, AQUI));
  const rec = resolverEscolha(oEncontroDaLei(oInimigoDaLei(W, AQUI)), "recuar", {});
  t("recuar não é queda", rec.desfecho.id === "recuou" && aQuedaNoEncontroDaLei(rec) === null);
}

sec("5. o andar dito pelo número, e a recusa da subida");
{
  t("«o Andar 3» é o Andar 3", (oAndarDito(MAPA, "Subo até o Andar 3.") || {}).nome === "Andar 3 — do Vidro");
  t("o nome inteiro também", (oAndarDito(MAPA, "Sigo para o Andar 4 — das Brasas") || {}).nome === "Andar 4 — das Brasas");
  t("«andar 5 minutos» não é o Andar 5", oAndarDito(MAPA, "Vou andar 5 minutos pela feira.") === null);
  t("«Andar 2» não casa com o Andar 22 de outro mapa", (oAndarDito({ cidades: [{ nome: "Andar 2 — X", z: 2 }, { nome: "Andar 22 — Y", z: 22 }] }, "Parto para o Andar 22.") || {}).nome === "Andar 22 — Y");
  t("sem mapa, nada", oAndarDito(null, "o Andar 3") === null && O_ANDAR_DITO.antes.includes("ate"));
  const fechadas = [], travas = [];
  for (const c of MAPA.cidades) { if (c.nome === A1) continue; const tv = travaDaPartida({ ...W, de: A1, para: c.nome }); if (tv) { fechadas.push(c.nome); travas.push({ nome: c.nome, lei: tv.lei, motivo: tv.motivo, dica: tv.dica || "", guardiao: !!tv.guardiao }); } }
  const L = { cidade: A1, lugar: null, jornada: null, mapa: MAPA, extra: [], fechadas, travas, sitios: [], presentes: [], longe: [], estado: {} };
  const r1 = aPortaDoLugar({ frase: "Subo os degraus rumo ao Andar 4…", lugar: L });
  t("«subo… rumo ao Andar 4» é a recusa dita, com o guardião no motivo", !!r1 && r1.caminho === "recusa" && r1.linha.includes("ainda respira"), JSON.stringify(r1 && r1.linha));
  const r2 = aPortaDoLugar({ frase: "Corro pela escadaria até o Andar 2.", lugar: L });
  t("o andar seguinte, fechado: a recusa com o guardião", !!r2 && r2.caminho === "recusa" && r2.linha.includes(G.nome));
  const W2 = { ...W, forma: { v: 1, vencidos: { "andar 1 — do musgo": true } } };
  const f2 = [], t2 = [];
  for (const c of MAPA.cidades) { if (c.nome === A1) continue; const tv = travaDaPartida({ ...W2, de: A1, para: c.nome }); if (tv) { f2.push(c.nome); t2.push({ nome: c.nome, lei: tv.lei, motivo: tv.motivo, dica: tv.dica || "", guardiao: !!tv.guardiao }); } }
  const r3 = aPortaDoLugar({ frase: "Corro pela escadaria até o Andar 2.", lugar: { ...L, fechadas: f2, travas: t2 } });
  t("com o guardião vencido, o andar seguinte é o cartão de partir", !!r3 && r3.caminho === "cartao" && r3.leitura.viagem.destino === A2);
  t("a frase sem andar nenhum não ganha recusa", aPortaDoLugar({ frase: "Vou andar 5 minutos pela feira.", lugar: L }) === null);
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
