/* ============================================================
   O PEDIDO DO TURNO, NO MOTOR (Fase 4, trilha B, 29/10/2026) — testes/teste-motor-pedido-do-turno.mjs

   O trecho de `enviar` que monta o pedido ao Narrador (da pauta ao system,
   e a arrumação de `chamarMestre` antes da rede) ganhou peça em
   src/motor/pedido-do-turno.js: `oPedidoDoTurno(estado, entrada, portas)`.
   É o segundo passo da ordem do inventário (14bde83) para o `/api/turno`,
   no padrão da pauta (teste-motor-pauta-do-turno.mjs).

   Aqui a peça é provada contra o recorte à letra do App
   (`pedido-dourado.json`, de `gerar-pedido-dourado.mjs`) sobre os 275 casos
   de `pedido-bloco.mjs`: O PEDIDO QUE VAI À REDE byte a byte (o system, as
   mensagens da janela na ordem do cache, o teto, o formato, a tarefa), o
   que o resto de `enviar` lê depois (a pauta, a nota, o corpo, o histórico
   novo, a luta de antes), os refs do fim e a ordem das portas. A prova tem
   de morder — o recorte mordido (a nota mal juntada, a escuta que não
   corta, a estrada que não segura, a frase que não vai por último, o
   histórico-base esquecido, a janela sem âncora, a ordem do cache…) e o
   contrato mordido pelo lado de fora TÊM de mudar fotos —, e o escopo do
   recorte acusa todo nome sem dublê. A suíte não lê o texto de src/motor/
   (a catraca teste-assercoes-de-texto): a peça prova-se jogando.
   ============================================================ */
import { soACena, soOsNomesCalaram, semCena, semAIda, temAIda } from "./s4c-normal.mjs";
import { lerODourado, correrOsCasos, casosDoPedido, fotoGuardada, mesmaFoto, N_CASOS, osModulos, osPadroes } from "./pedido-bloco.mjs";
import { N_DA_PAUTA } from "./pauta-bloco.mjs";
import { oPedidoDoTurno, REFS_DO_PEDIDO, RENDER_DO_PEDIDO, ENTRADA_DO_PEDIDO, PEDIDO_AO_NARRADOR } from "../src/motor/pedido-do-turno.js";
import { rng, hashSemente } from "../src/semente.js";
import { morderEmParalelo } from "./mordidas-em-paralelo.mjs";
import { A_GENTE_TEM_LUGAR } from "../src/mundo-base.js";
import { comOsNomesAoNarrador } from "../src/o-nome-ao-narrador.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const D = lerODourado();
const CASOS = casosDoPedido();
const conta = (fotos) => fotos.reduce((a, f, i) => a + (mesmaFoto(fotoGuardada(f, i), D.fotos[i]) ? 1 : 0), 0);
/* as mordidas correm sobre um terço dos casos (um em cada três, mais os do
   histórico-base e os da estrada): o recorte leva ~50 ms por caso, e o
   rodar-tudo dá 120 s a cada suíte */
const PARA_MORDER = CASOS.filter((k) => k.i % 3 === 0 || k.i % 11 === 4 || k.i % 9 === 4);
/* MOVIDA (29/10, a 13.ª): as dezasseis mordidas (as treze do recorte e as
   três da chamada, secções 4 e 5) correm juntas, repartidas por
   trabalhadores (mordidas-em-paralelo.mjs) — os mesmos casos, a mesma conta
   de fotos que mudam, mordida a mordida; a suíte passava dos 120 s do
   corredor (~166 s numa linha só). */
const IDX = PARA_MORDER.map((k) => k.i);
const ONDE = { bloco: new URL("./pedido-bloco.mjs", import.meta.url).href, caso: "casoDoPedido",
  peca: new URL("../src/motor/pedido-do-turno.js", import.meta.url).href, nomeDaPeca: "oPedidoDoTurno" };

sec("1. O dourado: o recorte à letra, e o recorte de novo dá as mesmas fotos");
const R = await correrOsCasos(D, { lado: "recorte" });
/* MOVIDA (29/10, trilha B): a prova passa a correr também os 12 casos de
   cobertura da pauta (pauta-bloco.mjs, COBERTURA: ENTRETANTO e O QUE VOLTA),
   depois dos 275 — o dourado foi regenerado contra o mesmo commit e as 275
   fotos antigas ficaram iguais; só entraram casos */
t(`o dourado tem as ${N_DA_PAUTA} fotos, de um commit`, D.fotos.length === N_DA_PAUTA && /^[0-9a-f]{7,}$/.test(D.commit), D.commit);
/* 19/11 (conserto V7/V8, 9c2a07c), E O MOTIVO: o nome do lugar na linha da
   viagem passou pela apresentação (viagem.js, nomeDeLugar: «Casa valente» →
   «Casa Valente»), e doze casos com a jornada aberta (13, 49, 67, 103, 121,
   139, 175, 193, 211, 229, 247, 265) mandam esse rodapé à rede. As fotos
   deles (rede e saida) foram refeitas com o MESMO recorte guardado — o
   gerador não corre mais contra HEAD —, depois de provar caso a caso que o
   pedido de antes e o de agora têm o mesmo tamanho, são iguais sem caixa, e a
   pauta, a nota, os refs e as portas não mudaram. As outras 275 fotos ficaram
   byte a byte. */
/* 03/12 (Pacote L, S16 — quem anda comigo), E O MOTIVO: nas PESSOAS CONHECIDAS
   quem está no grupo diz «anda comigo», e não a casa de onde saiu (npcs.js,
   PARENTESCO_NO_GRUPO.onde) — a 23.ª pôs a Hilda «em O Monge Mudo, em Casa
   clara» com ela ao lado do herói. 46 casos têm um NPC do registo no grupo
   (174–193, 195…283); as fotos deles (rede, tamRede, refs.system) foram
   refeitas com o MESMO recorte guardado, depois de provar caso a caso, contra
   a árvore de HEAD, que a única linha diferente é essa («, em Ponte do Sul» →
   «, anda comigo»). A pauta, a nota, a saída, os outros refs e as portas não
   mudaram; as outras 241 fotos ficaram byte a byte. */
/* 03/12 (Pacote N, a ordem da rodada), E O MOTIVO: a ECONOMIA DE AÇÃO do system dizia que a ordem dos turnos
   «vem da INICIATIVA rolada no início do combate» — e o d20 rolado não decide nada: quem age é o herói, os
   inimigos e o grupo (combate.js#ORDEM_JOGADA). A frase passou a «é a que o sistema diz (herói, inimigos,
   grupo)». 272 fotos (rede, tamRede, refs, e o system dos da amostra) foram refeitas com o MESMO recorte
   guardado, depois de provar caso a caso que a rede nova, com a frase velha devolvida, dá a impressão digital
   guardada byte a byte, e que a saída, a pauta, a nota, as portas e o erro não mudaram. As outras 15 ficaram. */
t("o recorte corre de novo e dá as mesmas fotos (o dourado não é de outra árvore)", conta(R) === N_DA_PAUTA, `${conta(R)}/${N_DA_PAUTA}`);
t("o escopo do recorte não achou nome sem dublê (faltas: 0)", R.every((f) => f.faltas.length === 0), R.flatMap((f) => f.faltas).slice(0, 5).join());
const comRede = R.filter((f) => f.redeInteira);
t("o pedido chega à rede em quase todos (os que estouram são o lixo e a ficha torta)", comRede.length >= N_DA_PAUTA - 16, `${comRede.length}/${N_DA_PAUTA}`);
t("o pedido que vai à rede é o de chamarMestre: o teto, o formato, a tarefa e o cache são os da tabela",
  comRede.every((f) => f.redeInteira[2] === PEDIDO_AO_NARRADOR.maxTokens && f.redeInteira[3] === PEDIDO_AO_NARRADOR.formato && f.redeInteira[4] === PEDIDO_AO_NARRADOR.tarefa && f.redeInteira[5] === PEDIDO_AO_NARRADOR.comCache));
t("a frase do jogador vai na última mensagem", comRede.filter((f, j) => { const k = CASOS[R.indexOf(f)]; const m = f.redeInteira[1]; const u = m[m.length - 1]; return !k.entrada.conteudo || (u && u.role === "user" && String(u.content).includes(String(k.entrada.conteudo))); }).length === comRede.length);

sec(`2. A peça contra o recorte: ${N_DA_PAUTA}/${N_DA_PAUTA}`);
const P = await correrOsCasos(D, { lado: "peca", peca: oPedidoDoTurno });
/* MOVIDA (16/11, S4 — a cena verdadeira), E O MOTIVO: o pedido monta a pauta
   (aPautaDoTurno), e a pauta agora lê quem-esta-aqui.js — fora dos muros a
   cidade fica lá, e no sítio quem a ficha põe noutro posto está lá. Nos
   casos da prova com a jornada aberta ou um sítio (e só neles) a
   linha EM CENA e o ref `emCena` mudam DE PROPÓSITO (a mesma régua de
   teste-motor-pauta-do-turno §2). Nesses casos compara-se a peça com o
   recorte corrido agora, tirada a linha EM CENA; nos outros, o dourado
   byte a byte, como sempre. */
const DE_S4 = (i) => !!(CASOS[i] && CASOS[i].estado && (CASOS[i].estado.jornada || CASOS[i].estado.lugar));
const semS4 = (v) => typeof v === "string" ? v.split("\n").filter((l) => !/^EM CENA\s/.test(l)).join("\n")
  : Array.isArray(v) ? v.map(semS4) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== "emCena").map(([k, x]) => [k, semS4(x)])) : v;
/* a saída e os refs vão por impressão digital: compara-se a pauta em texto, e
   dos refs saem os dois que a lista do EM CENA alimenta (emCena, relevancia) */
const fotoS4 = (f) => JSON.stringify(semS4({ rede: f.redeInteira, pauta: f.pauta, nota: f.nota, refs: { ...f.refs, relevancia: null }, portas: f.portas, erro: f.erro }));
/* MOVIDA (16/11, S4c — o Narrador obedece à cena), E O MOTIVO: a pauta que o
   pedido monta tem agora a gente do posto no sítio, A GENTE da conta única, os
   nomes à mão só onde há figurante a nomear e a linha de quem não está
   (testes/s4c-normal.mjs). Onde a cena da pauta mudou, o pedido muda com ela
   (a mensagem à rede leva a pauta) — e a prova de que nada mais mudou é a da
   pauta (teste-motor-pauta-do-turno §2: nenhuma diferença sem a cena por
   causa). Aqui: onde a cena NÃO mudou, a régua de sempre. */
const cenaMudou = (i) => JSON.stringify(soACena({ t: String(P[i].pauta == null ? "" : P[i].pauta), r: P[i].refs })) !== JSON.stringify(soACena({ t: String(R[i].pauta == null ? "" : R[i].pauta), r: R[i].refs }));
/* e o system muda sozinho quando o módulo da gente (cenaDoPrompt, temGente) segue
   quem age aqui: num sítio sem ninguém do posto, o morador de paradeiro «a
   cidade» já não conta como gente presente — o resto do pedido, igual */
const soOSystem = (i) => { const e = CASOS[i].estado || {}; if (!(e.lugar || e.jornada) || P[i].pauta !== R[i].pauta || JSON.stringify(P[i].portas) !== JSON.stringify(R[i].portas)) return false; const ks = Object.keys({ ...(P[i].refs || {}), ...(R[i].refs || {}) }).filter((k) => JSON.stringify((P[i].refs || {})[k]) !== JSON.stringify((R[i].refs || {})[k])); return ks.length === 1 && ks[0] === "system"; };
const comCena = P.map((f, i) => i).filter((i) => cenaMudou(i) || soOSystem(i));
console.log(`      a cena da pauta mudou em ${comCena.length} pedidos`);
/* MOVIDA (16/11, S4e — o elenco do lugar), E O MOTIVO: os nomes à mão calaram
   (ELENCO_DO_LUGAR.nomesAMao = false), e saíam justamente na rua da cidade; a
   rua pode mudar agora, mas só por eles (s4c-normal.mjs, soOsNomesCalaram). */
const soNomes = (i) => soOsNomesCalaram({ t: String(P[i].pauta == null ? "" : P[i].pauta), r: P[i].refs }, { t: String(R[i].pauta == null ? "" : R[i].pauta), r: R[i].refs });
/* MOVIDA (17/11, S7c — a ida que o sistema não fez), E O MOTIVO: a frase de
   ir que o turno não levou a outro sítio ganha no NÃO PODE a linha «estou em
   X» (lugar.js, aIdaSemOSistema) — também na rua da cidade. A rua pode mudar
   agora por ela, e só por ela: tirada a linha (s4c-normal.mjs, semAIda), a
   cena é a do recorte, ou o que entra a mais é só a linha EM CENA que o teto
   rearrumou — a mesma régua de teste-motor-pauta-do-turno (casos 275/281). */
const pautaDe = (f) => String(f.pauta == null ? "" : f.pauta);
const soAIda = (i) => temAIda(pautaDe(P[i])) && (semAIda(pautaDe(P[i])) === pautaDe(R[i])
  || JSON.stringify(soACena({ t: semAIda(pautaDe(P[i])) }).linhas) === JSON.stringify(soACena({ t: pautaDe(R[i]) }).linhas)
  || (() => { const a = semAIda(pautaDe(P[i])).split("\n"), b = pautaDe(R[i]).split("\n"); return a.filter((l) => !b.includes(l)).every((l) => /^EM CENA\s/.test(l)); })());
t("S4c: a cena muda só onde há sítio, fora dos muros, masmorra ou estrada (na rua, só os nomes à mão que calaram, ou a ida sem o sistema)", comCena.every((i) => soNomes(i) || soAIda(i) || !!(CASOS[i].estado && (CASOS[i].estado.lugar || CASOS[i].estado.jornada || CASOS[i].estado.masmorra || !CASOS[i].estado.cidadeAtual))));
/* S4e: e onde a única diferença é o calou("nomesAMao") que já não pode soar (o bloco dos nomes calou) */
const soAPortaDosNomes = (i) => { const x = fotoGuardada(P[i], i), y = D.fotos[i]; return Object.keys(x).every((k) => k === "portas" || k === "nPortas" || JSON.stringify(x[k]) === JSON.stringify(y[k])) && JSON.stringify(semCena(P[i].portas)) === JSON.stringify(semCena(R[i].portas)); };
/* 03/12 (Pacote L, S16), E O MOTIVO: quem anda comigo sai de uma fonte só
   (o-acompanhante.js#aCompanhiaDe), que lê o grupo torto ({ torto: true }) como
   ninguém — antes, quemAndaComigo estourava nele e o calou("EM CENA · quem anda
   comigo") soava. Nos casos de ficha torta (e só neles) essa porta cala; o
   pedido à rede, a saída, a pauta, a nota e os refs são os do dourado, byte a byte. */
const PORTA_DO_GRUPO_TORTO = "EM CENA · quem anda comigo";
const soAPortaDoGrupoTorto = (i) => { const e = CASOS[i].estado || {}; const g = e.personagem && e.personagem.grupo; if (g == null || Array.isArray(g)) return false;
  const x = fotoGuardada(P[i], i), y = D.fotos[i]; const sem = (ps) => semCena((ps || []).filter((p) => !(p[0] === "calou" && p[1] === PORTA_DO_GRUPO_TORTO)));
  return Object.keys(x).every((k) => k === "portas" || k === "nPortas" || JSON.stringify(x[k]) === JSON.stringify(y[k])) && JSON.stringify(sem(P[i].portas)) === JSON.stringify(sem(R[i].portas)); };
/* 14/12 (Pacote AP, a 32.ª sessão), E O MOTIVO: o bloco «O QUE EXISTE EM …» diz onde cada pessoa da cidade está
   (mundo-base.js#resumoDaqui com `ondeEsta`, pela presença que a pauta devolve: quem-esta-aqui.js#ondeEstaAGente) — na
   32.ª a prosa pôs no balcão gente que o sistema tinha noutro lugar, porque o bloco dava o elenco sem lugar. O recorte
   guardado é o App de antes, que monta o bloco sem a presença: nos casos com cidade e gente (e só neles) a peça manda a
   linha «- Gente (…)» com o lugar de cada um. Ali compara-se a peça com o recorte tirada essa linha — no pedido à rede
   e no system — e o resto (a saída — sem a mesma linha, que o corpo e o histórico novo levam —, a pauta, a nota, as portas, o erro, os
   outros refs) byte a byte. As 272 fotos que a
   frase nova da instrução estática (BASE_PROMPT: «Cada pessoa vem com onde está agora…», 261 → 250 caracteres) mudou
   foram refeitas com o MESMO recorte guardado, depois de provar caso a caso que a rede e os refs novos, com a frase
   velha devolvida, dão as impressões digitais guardadas, e que a saída, a pauta, a nota, as portas e o erro não
   mudaram (as outras 15 ficaram). */
const semAGente = (v) => (typeof v === "string" ? v.replace(/- Gente \([^\n]*/g, "- Gente") : Array.isArray(v) ? v.map(semAGente) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, semAGente(x)])) : v);
/* 14/12 (Pacote AP, etapa 2), E O MOTIVO: a mensagem do turno vai à rede com cada nome de epíteto escrito como
   uma entrada só («Base (epíteto; papel)», o-nome-ao-narrador.js) — o recorte guardado manda «Base, epíteto». A
   peça devolve os nomes que reescreveu (saida.nomesAoNarrador); do lado do recorte a MESMA reescrita, com os MESMOS
   nomes, aplica-se só à última mensagem (a do turno, na rede e no novoHist), e o resto compara-se como antes. */
const nomesDe = (i) => { try { return (P[i].ret && P[i].ret.saida && P[i].ret.saida.nomesAoNarrador) || []; } catch { return []; } };
const ultimaComNomes = (msgs, ns) => (Array.isArray(msgs) && msgs.length ? [...msgs.slice(0, -1), { ...msgs[msgs.length - 1], content: comOsNomesAoNarrador(String(msgs[msgs.length - 1].content), ns) }] : msgs);
const RN = R.map((r, i) => {
  const ns = nomesDe(i);
  if (!ns.length) return r;
  const rede = Array.isArray(r.redeInteira) ? [r.redeInteira[0], ultimaComNomes(r.redeInteira[1], ns), ...r.redeInteira.slice(2)] : r.redeInteira;
  const saidaInteira = r.saidaInteira && r.saidaInteira.novoHist ? { ...r.saidaInteira, novoHist: ultimaComNomes(r.saidaInteira.novoHist, ns) } : r.saidaInteira;
  return { ...r, redeInteira: rede, saidaInteira };
});
const comNomesNaRede = P.map((f, i) => nomesDe(i).length > 0 && JSON.stringify(RN[i].redeInteira) !== JSON.stringify(R[i].redeInteira));
console.log("      a mensagem com os nomes de epíteto reescritos vai à rede em " + comNomesNaRede.filter(Boolean).length + " pedidos");
const comAGenteComLugar = P.map((f) => !!f.redeInteira && JSON.stringify(f.redeInteira).includes(A_GENTE_TEM_LUGAR.cabeca));
const soAGenteComLugar = (i) => {
  const a = P[i], b = RN[i];
  if (!comAGenteComLugar[i] && !comNomesNaRede[i]) return false;
  const outrosRefs = (r) => JSON.stringify(Object.fromEntries(Object.entries(r || {}).filter(([k]) => k !== "system")));
  return JSON.stringify(semAGente(a.redeInteira)) === JSON.stringify(semAGente(b.redeInteira)) && semAGente(a.system) === semAGente(b.system)
    && JSON.stringify(semAGente(a.saidaInteira)) === JSON.stringify(semAGente(b.saidaInteira)) && JSON.stringify(a.pauta) === JSON.stringify(b.pauta) && a.nota === b.nota && JSON.stringify(a.portas) === JSON.stringify(b.portas) && a.erro === b.erro && outrosRefs(a.refs) === outrosRefs(b.refs);
};
/* …e nos casos da prova com sítio ou estrada (a régua S4 acima, sem a linha EM CENA), a mesma régua sem a linha da
   gente: o system vai em texto, sem a linha, no lugar da impressão digital */
const fotoS4G = (f) => JSON.stringify(semS4({ rede: semAGente(f.redeInteira), system: semAGente(f.system), saida: semAGente(f.saidaInteira), pauta: f.pauta, nota: f.nota, refs: { ...f.refs, relevancia: null, system: null }, portas: f.portas, erro: f.erro }));
const soAGenteNaS4 = (i) => DE_S4(i) && (comAGenteComLugar[i] || comNomesNaRede[i]) && fotoS4G(P[i]) === fotoS4G(RN[i]);
console.log(`      o bloco da gente com lugar vai à rede em ${comAGenteComLugar.filter(Boolean).length} pedidos`);
t("AP: o bloco da gente com lugar vai à rede (nos casos com cidade e gente)", comAGenteComLugar.some(Boolean));
const iguais = P.reduce((a, f, i) => a + ((soAGenteComLugar(i) || soAGenteNaS4(i) || cenaMudou(i) || soOSystem(i) || soAPortaDosNomes(i) || soAPortaDoGrupoTorto(i) ||(DE_S4(i) ? fotoS4(f) === fotoS4(R[i]) : mesmaFoto(fotoGuardada(f, i), D.fotos[i]))) ? 1 : 0), 0);
const naoIguais = P.map((f, i) => i).filter((i) => !(soAGenteComLugar(i) || soAGenteNaS4(i) || cenaMudou(i) || soOSystem(i) || soAPortaDosNomes(i) || soAPortaDoGrupoTorto(i) || (DE_S4(i) ? fotoS4(P[i]) === fotoS4(R[i]) : mesmaFoto(fotoGuardada(P[i], i), D.fotos[i]))));
t(`peça = recorte em ${iguais}/${N_DA_PAUTA} — o pedido à rede byte a byte, a saída, os refs do fim e as portas`, iguais === N_DA_PAUTA, naoIguais.join(","));
t("os que estouram estouram igual (e entregam ao App o que já tinham escrito)", P.every((f, i) => (f.erro === null) === (D.fotos[i].erro === null)));
{
  const tam = comRede.map((f) => f.tamRede);
  console.log(`  (o pedido à rede: de ${Math.min(...tam)} a ${Math.max(...tam)} caracteres; o system de ${Math.min(...comRede.map((f) => f.system.length))} a ${Math.max(...comRede.map((f) => f.system.length))})`);
}

sec("3. O que os casos percorrem");
{
  const n = (p) => CASOS.filter(p).length;
  t("o pedido da escuta (o de verdade) em ≥200 casos, e sem ele em ≥20 (medido: 248)", n((k) => k.entrada.pedidoEsc) >= 200 && n((k) => !k.entrada.pedidoEsc) >= 20, String(n((k) => k.entrada.pedidoEsc)));
  t("o histórico-base vem em ≥20 casos, e o histórico salta a âncora (≥49 mensagens) em ≥80", n((k) => k.entrada.histBase) >= 20 && n((k) => k.render.historico.length >= 49) >= 80);
  t("a estrada (em viagem ou acampado) em ≥25 casos", n((k) => k.estado.jornada || k.estado.acampado) >= 25, String(n((k) => k.estado.jornada || k.estado.acampado)));
  t("a luta em ≥30, a masmorra em ≥20 (medido: 35 e 25)", n((k) => k.estado.combate) >= 30 && n((k) => k.estado.masmorra) >= 20);
  const portas = P.flatMap((f) => f.portas.map((p) => p[0]));
  t("as portas são vistas: o calou e o pushMsgs", portas.includes("calou") && portas.includes("pushMsgs"), [...new Set(portas)].join());
}

sec(`4. A prova morde: o recorte mordido muda fotos (em ${PARA_MORDER.length} casos)`);
const MORDIDAS_DO_RECORTE = [
  ["a nota juntada com espaço", 'const nota = [pauta, ...doTurno].filter(Boolean).join("\\n");', 'const nota = [pauta, ...doTurno].filter(Boolean).join(" ");'],
  ["a escuta que não corta", "doTurno = rEsc.ficam;", "doTurno = doTurno;"],
  ["a estrada que não segura", "if (fe.seguram.length || fe.amarrados.length) {", "if (false) {"],
  ["a frase que não vai por último", "if (fecho) pedidoFinal = ", "if (false) pedidoFinal = "],
  ["o QUEM É que nunca coube", "pauta.includes(pq.linha) ?", "false ?"],
  ["o rodapé à meia-noite", "oRodapeDoTurno({ dia: diaRef.current, minuto: minutoRef.current", "oRodapeDoTurno({ dia: diaRef.current, minuto: 0"],
  ["o histórico-base esquecido", "const base = histBase ?? historico;", "const base = historico;"],
  ["os sinais sem a frase", "emJogoNoTurno({ frase: conteudo,", 'emJogoNoTurno({ frase: "",'],
  ["a nota que não se esvazia", 'notaRef.current = "";', "notaRef.current = notaRef.current;"],
  ["a banca aberta na masmorra", 'const merc = masmorraRef.current ? "" : ', "const merc = false ? \"\" : "],
  ["o system sem o cânone", "canoneRef.current, { ...bancoNomesRef.current", "{}, { ...bancoNomesRef.current"],
  ["a rede fora da ordem do cache", "pedido = pedidoNaOrdemDoCache(system, pedido.messages);", "pedido = pedido;"],
  ["a rede sem a janela ancorada", "messages: janelaAncorada(historico)", "messages: historico"],
];
/* a chamada mordida (secção 5): o App sem `aplicar`, a entrada sem a escuta, o histórico-base vazio */
const DA_CHAMADA = [{ semAplicar: true }, { entradaExtra: { pedidoEsc: null } }, { entradaExtra: { histBase: [] } }];
const CONTAS = await morderEmParalelo(ONDE, [
  ...MORDIDAS_DO_RECORTE.map(([, de, para]) => ({ lado: "recorte", trocas: [[de, para]], casos: IDX })),
  ...DA_CHAMADA.map((opcoes) => ({ lado: "peca", opcoes, casos: IDX })),
]);
const MORDEU_R = {};
MORDIDAS_DO_RECORTE.forEach(([nome], j) => {
  const d = CONTAS[j];
  MORDEU_R[nome] = d;
  t(`mordida: ${nome} — muda ${d} fotos`, d > 0);
});

sec("5. A prova vê o que a peça promete (chamada e escopo, sem ler o texto dela)");
{
  const [semAplicar, semEscuta, semHist] = CONTAS.slice(MORDIDAS_DO_RECORTE.length);
  t(`o App sem \`aplicar\` não vê o que a montagem escreveu — muda ${semAplicar} fotos`, semAplicar > 0);
  t(`a entrada manda: sem o pedido da escuta, muda ${semEscuta} fotos`, semEscuta > 0);
  t(`o histórico-base manda: vazio, muda ${semHist} fotos`, semHist > 0);
  /* o escopo do recorte acusa o nome que nenhum dublê dá */
  const [f] = await correrOsCasos(D, { lado: "recorte", trocas: [["const grp = resumoGrupoPrompt(p.grupo || []);", "const grp = resumoGrupoDeOutroNome(p.grupo || []);"]], casos: [CASOS[1]] });
  t("o recorte com um nome sem dublê acusa-o em `faltas`", f.faltas.includes("resumoGrupoDeOutroNome"), f.faltas.join());
}

sec("6. O estado não se muta, e a mesma entrada dá o mesmo pedido");
{
  const gelar = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { Object.freeze(x); for (const v of Object.values(x)) gelar(v); } return x; };
  let iguaisG = 0, erroG = "";
  for (const k of CASOS.filter((x) => x.i % 5 === 0)) {
    const e = JSON.parse(JSON.stringify({ ...k.estado, render: k.render }));
    const ent = JSON.parse(JSON.stringify({ frase: k.entrada.conteudo, ...k.entrada }));
    delete ent.conteudo;
    const antes = JSON.stringify(e);
    /* a pauta sorteia (o aliado que fala, a resposta da ameaça): as duas voltas com a mesma semente */
    const portas = { aplicar: () => {} };
    try {
      const a = oPedidoDoTurno(gelar(e), gelar({ ...ent, sorte: rng(hashSemente("gelo-" + k.i)) }), portas);
      const b = oPedidoDoTurno(JSON.parse(antes), { ...JSON.parse(JSON.stringify(ent)), sorte: rng(hashSemente("gelo-" + k.i)) }, portas);
      if (JSON.stringify(a.pedido) === JSON.stringify(b.pedido) && JSON.stringify(e) === antes) iguaisG++;
    } catch (x) { if (k.i < N_CASOS - 2 && !D.fotos[k.i].erro) erroG = erroG || `${k.i}: ${x.message}`; else iguaisG++; }
  }
  const n = CASOS.filter((x) => x.i % 5 === 0).length;
  t(`sobre o estado congelado até ao fundo, o mesmo pedido (${iguaisG}/${n})`, iguaisG === n && !erroG, erroG);
  const k = CASOS[7];
  const ent = { frase: k.entrada.conteudo, ...k.entrada, sorte: rng(hashSemente("pedido-7")) };
  const ent2 = { ...ent, sorte: rng(hashSemente("pedido-7")) };
  const a = oPedidoDoTurno(JSON.parse(JSON.stringify({ ...k.estado, render: k.render })), ent, {});
  const b = oPedidoDoTurno(JSON.parse(JSON.stringify({ ...k.estado, render: k.render })), ent2, {});
  t("a mesma semente dá o mesmo pedido, byte a byte", JSON.stringify(a.pedido) === JSON.stringify(b.pedido) && a.pedido.messages.length > 0);
  /* o system da rede é o da montagem arrumado na ordem do cache: o que vira a cada turno desce para a mensagem do turno */
  t("o system da montagem fica no ref, e o da rede é o começo dele, arrumado para o cache", typeof a.escritas.system === "string" && a.escritas.system.length > 1000 && a.pedido.system.length > 1000 && a.pedido.system.length <= a.escritas.system.length);
}

sec("7. O lixo: estoura onde o App estoura, e nunca antes de entregar o que escreveu");
{
  /* sem ficha nenhuma, o system não se monta — no App também não (`fichaTexto` lê os atributos), e é o caso que o dourado guarda como erro */
  for (const [nome, e, ent, p] of [["estado nulo", null, null, null], ["estado vazio", {}, {}, {}]]) {
    let erro = "";
    try { oPedidoDoTurno(e, ent, p); } catch (x) { erro = x.message; }
    t(`${nome}: só estoura onde o App estoura — o system sem ficha`, /forca|atributos/.test(erro), erro);
  }
  {
    const k = CASOS[3];
    let erro = "", r = null;
    try { r = oPedidoDoTurno({ ...JSON.parse(JSON.stringify(k.estado)), render: k.render }, { frase: "olá" }, null); } catch (x) { erro = x.message; }
    t("portas nulas e entrada mínima: o pedido sai na mesma", !erro && r && r.pedido.messages.length > 0, erro);
  }
  let entregues = null;
  try { oPedidoDoTurno({ mapa: { cidades: [] } }, { frase: "x" }, { aplicar: (x) => { entregues = Object.keys(x); } }); } catch { /* o system sem ficha */ }
  t("quando estoura, o que já escreveu chegou ao App", Array.isArray(entregues) && entregues.length > 0, String(entregues));
}

sec("8. As tabelas são as do App");
{
  const mods = await osModulos(D.imports), padroes = osPadroes(D, mods);
  const refsD = Object.entries(D.refs).filter(([ref]) => Object.values(REFS_DO_PEDIDO).some((r) => r.ref === ref));
  const tortos = Object.entries(REFS_DO_PEDIDO).filter(([c, r]) => !(D.refs[r.ref] && D.refs[r.ref].campo === c && D.refs[r.ref].salvo === r.salvo && JSON.stringify(r.padrao()) === JSON.stringify(padroes[r.ref]())));
  t("cada ref da peça é um ref do recorte, com o mesmo campo, salvo e valor de partida", tortos.length === 0, tortos.map(([c]) => c).join());
  t(`a peça lê ${Object.keys(REFS_DO_PEDIDO).length} dos ${Object.keys(D.refs).length} refs do recorte (o resto é da pauta, que é a peça dela)`, refsD.length === Object.keys(REFS_DO_PEDIDO).length && refsD.length < Object.keys(D.refs).length);
  t("o render da peça é o do recorte", JSON.stringify([...RENDER_DO_PEDIDO].sort()) === JSON.stringify([...D.render].sort()));
  t("a entrada da peça é o que `enviar` escreveu antes do trecho (a frase é `frase`)", JSON.stringify([...ENTRADA_DO_PEDIDO].sort()) === JSON.stringify(D.entrada.map((n) => (n === "conteudo" ? "frase" : n)).sort()), ENTRADA_DO_PEDIDO.join());
}

console.log(`\n${ok} ok, ${mal} mal`);
console.log(`(as mordidas do recorte: ${Object.entries(MORDEU_R).map(([k, v]) => `${k} ${v}`).join(" · ")})`);
process.exit(mal ? 1 : 0);
