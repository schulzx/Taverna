/* teste-uma-presenca-so.mjs — Lote P das correções da 19.ª sessão (01/12/2026)

   A classe: o jogo tinha mais de uma resposta para «quem está aqui e pode
   ser alvo», e elas discordavam. Cinco sintomas na mesma sessão (T35 o raio
   na companheira, T5 o figurante como candidato, T24 o chip duplicado, T21
   as testemunhas da estalagem na toca, T4/T5 a gente que some e volta).

   Os casos daqui NÃO são os da sessão — são outros nomes, outros bichos,
   outros lugares — porque a regra da casa é fechar a classe, não o caso.

   §1 o adversário do encontro é presença por id (a-luta-e-a-cena.js, o-ouvido.js);
   §2 a frase que o ataca vai à escolha do cartão (aEscolhaDoAtaque);
   §3 o figurante da prosa não é presença (quemATelaPoeEmCena, aPresencaUnica);
   §4 uma pessoa, um id na presença (o id que o catálogo não conhece cede);
   §5 as testemunhas do crime são a presença (crime.js com quemAgeAqui);
   §6 a fiação no App (o retrato do ouvido, o envio, a tela, o crime). */
import fs from "node:fs";
import { osAdversariosDoEncontro, aEscolhaDoAtaque, aLinhaDoAtaque, O_ATAQUE_AO_ENCONTRO, oEncontroDianteDoTurno, oAlvoDaLeitura } from "../src/a-luta-e-a-cena.js";
import { escolhasDoEncontro } from "../src/encontro-na-estrada.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { oOuvido, O_OUVIDO } from "../src/o-ouvido.js";
import { quemEstaAqui, quemATelaPoeEmCena, aPresencaUnica, comRotuloDoHomonimo, quemAgeAqui } from "../src/quem-esta-aqui.js";
import { lerCrime } from "../src/crime.js";
import { SO_DA_PROSA } from "../src/em-cena.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? "  → " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

/* um encontro de estrada (dois javalis, ainda não viram o herói) e um confronto de quest (o rótulo da mesa) */
const ESTRADA = { fase: "escolha", quemViu: "heroi", criatura: "Javali Malhado", ameaca: "comum", quantos: 2, inimigos: [{ id: "in|jav1", nome: "Javali Malhado" }, { id: "in|jav2", nome: "Javali Malhado" }] };
const VISTO = { ...ESTRADA, quemViu: "eles" };
const CONFRONTO = { fase: "escolha", tabela: "confronto", quemViu: "heroi", criatura: "a sombra do moinho", ameaca: "competente", quantos: 1, inimigos: [{ nome: "Espectro do Moinho" }], quest: { alvo: "papel|sombra" } };
const cenaDe = (ep, extra = {}) => aCenaDoOuvido({ lugar: { nome: "a estrada" }, pessoas: [], grupo: [{ nome: "Tomasia" }], bancas: [], ausentes: [], conhecidos: [], chao: [], ficha: { moedas: 9, inventario: ["Arco curto"] }, foco: "Tomasia", adversarios: osAdversariosDoEncontro(ep), ...extra });

sec("§1 o adversário do encontro é presença por id");
{
  const a = osAdversariosDoEncontro(ESTRADA);
  t("um adversário, com o id dos inimigos e o nome", a.length === 1 && a[0].id === "in|jav1" && a[0].nome === "Javali Malhado");
  const c = osAdversariosDoEncontro(CONFRONTO);
  t("no confronto: o id do papel, e as palavras da mesa e de combate", c[0].id === "papel|sombra" && c[0].ditos.includes("a sombra do moinho") && c[0].ditos.includes("Espectro do Moinho"));
  t("sem id nenhum: um id estável pela criatura", osAdversariosDoEncontro({ fase: "escolha", criatura: "Lobo Pardo" })[0].id === O_ATAQUE_AO_ENCONTRO.prefixo + "lobo pardo");
  t("só à vista: no sinal, e fora do encontro, ninguém", osAdversariosDoEncontro({ ...ESTRADA, fase: "sinal" }).length === 0 && osAdversariosDoEncontro(null).length === 0 && osAdversariosDoEncontro({ ...ESTRADA, fase: "resolvido" }).length === 0);
  const cena = cenaDe(ESTRADA);
  t("a cena do ouvido leva o adversário à parte da gente", Array.isArray(cena.adversarios) && cena.adversarios.length === 1 && !cena.pessoas.some((p) => p.nome === "Javali Malhado"));
  t("sem encontro, a cena de sempre (sem o campo)", !("adversarios" in aCenaDoOuvido({ lugar: "x", pessoas: [], grupo: [], ficha: {} })));
  const casos = [
    ["Antes que o javali perceba, atiro uma flecha nele.", "o pronome do ataque"],
    ["Acerto a fera com o arco curto", "a palavra comum"],
    ["ataco o javali", "a cabeça do nome"],
    ["Disparo uma flecha no bicho", "outra palavra comum"],
  ];
  for (const [f, nome] of casos) {
    const l = oOuvido(f, cena);
    t(`ataque pelo ${nome}: «${f}» → o javali, por id`, l.familia === "lutar" && l.quem === "Javali Malhado" && l.quemId === "in|jav1" && l.quemEstado === "aqui" && !l.companheiro, JSON.stringify({ familia: l.familia, quem: l.quem, id: l.quemId, comp: l.companheiro }));
  }
  const cc = cenaDe(CONFRONTO);
  const lc = oOuvido("Lanço o feitiço na sombra do moinho", cc);
  t("o rótulo da mesa diz o adversário do confronto", lc.familia === "lutar" && lc.quemId === "papel|sombra", JSON.stringify({ f: lc.familia, q: lc.quem, id: lc.quemId }));
  /* o aliado nunca é alvo por falta de outro */
  const lp = oOuvido("Golpeio ela com força", cena);
  t("o pronome de um ataque com adversário não vai à companheira (com ela em foco)", lp.familia !== "lutar" || (lp.quem === "Javali Malhado" && !lp.companheiro), JSON.stringify({ f: lp.familia, q: lp.quem, c: lp.companheiro }));
  /* fora do encontro, a leitura de antes (regressão zero) */
  const semEnc = aCenaDoOuvido({ lugar: { nome: "a estrada" }, pessoas: [], grupo: [{ nome: "Tomasia" }], ficha: { moedas: 9 }, foco: "Tomasia" });
  const l0 = oOuvido("Antes que o javali perceba, atiro uma flecha nele.", semEnc);
  t("sem adversário, o «javali» não vira ninguém", !l0.quemId && l0.quem !== "Javali Malhado");
  t("falar com a companheira continua falar com ela", oOuvido("falo com a Tomasia", cena).companheiro === "Tomasia");
  t("as palavras comuns estão na tabela", O_OUVIDO.adversario.genericos.includes("criatura") && O_OUVIDO.adversario.genericos.includes("fera"));
  /* e a surpresa que o turno desfaz passa a achar o adversário (o alvo tem o id dele) */
  const la = oOuvido("Grito para o javali ir embora", cena);
  const alvo = oAlvoDaLeitura({ quem: "Javali Malhado", quemId: "in|jav1", quemEstado: "aqui" });
  t("o alvo por id é o adversário para a surpresa (não furtiva desfaz)", oEncontroDianteDoTurno(ESTRADA, { alvo, pericia: null, passou: null }).quemViu === "eles" && typeof la.familia === "string");
}

sec("§2 a frase que ataca vai à escolha do cartão");
{
  const cena = cenaDe(ESTRADA);
  const esc = escolhasDoEncontro(ESTRADA, { bonus: {}, moedas: 9 });
  const l = oOuvido("Antes que o javali perceba, atiro uma flecha nele.", cena);
  t("ainda não viu o herói: a escolha de atacar sem ser visto (com o dado do cartão)", aEscolhaDoAtaque(ESTRADA, l, esc) === O_ATAQUE_AO_ENCONTRO.porVer);
  t("já viu: Lutar", aEscolhaDoAtaque(VISTO, oOuvido("ataco o javali", cenaDe(VISTO)), escolhasDoEncontro(VISTO, {})) === O_ATAQUE_AO_ENCONTRO.visto);
  t("no confronto (sem emboscada no cartão): Lutar", aEscolhaDoAtaque(CONFRONTO, oOuvido("Lanço o feitiço na sombra do moinho", cenaDe(CONFRONTO)), escolhasDoEncontro(CONFRONTO, {})) === "lutar");
  t("as duas escolhas existem nas tabelas do cartão", esc.some((e) => e.id === O_ATAQUE_AO_ENCONTRO.porVer) && esc.some((e) => e.id === O_ATAQUE_AO_ENCONTRO.visto));
  t("falar não é atacar", aEscolhaDoAtaque(ESTRADA, oOuvido("falo com a Tomasia", cena), esc) === null);
  t("a pergunta e a negada não atacam", aEscolhaDoAtaque(ESTRADA, { ...l, pergunta: true }, esc) === null && aEscolhaDoAtaque(ESTRADA, { ...l, negada: true }, esc) === null);
  t("outro alvo não é o adversário", aEscolhaDoAtaque(ESTRADA, { familia: "lutar", quem: "Tomasia", quemEstado: "aqui" }, esc) === null);
  t("fora da escolha, nada", aEscolhaDoAtaque({ ...ESTRADA, fase: "sinal" }, l, esc) === null);
  t("a linha diz o adversário, sem nome de mecanismo", aLinhaDoAtaque(ESTRADA).includes("Javali Malhado") && !/emboscar|escolha|ouvido/i.test(aLinhaDoAtaque(ESTRADA)));
}

sec("§3 o figurante da prosa não é presença");
{
  const lista = [
    { tipo: "pessoa", nome: "Gunnar", aqui: true, deOnde: "registo" },
    { tipo: "pessoa", nome: "Velho do cais remendando", aqui: true, deOnde: SO_DA_PROSA.deOnde[0] },
    { tipo: "pessoa", nome: "Moça", aqui: true, deOnde: "prosa" },
    { tipo: "pessoa", nome: "Edda", aqui: false, deOnde: "registo" },
    { tipo: "coisa", nome: "Remo", aqui: true },
  ];
  const tela = quemATelaPoeEmCena(lista);
  t("só a gente à vista que o sistema conhece", tela.length === 1 && tela[0].nome === "Gunnar", JSON.stringify(tela));
  const P = aPresencaUnica({ aqui: [], doSitio: [], doPasso: [] }, { tela: lista.filter((x) => x.tipo === "pessoa" && x.aqui), gente: [], npcs: { Gunnar: { nome: "Gunnar" } }, cidade: "Vau" });
  t("e a presença única não aceita o figurante da prosa nem por outra porta", P.aqui.every((p) => p.nome === "Gunnar") && P.tela.every((p) => p.nome === "Gunnar"), JSON.stringify(P.aqui.map((p) => p.nome)));
}

sec("§4 uma pessoa, um id na presença");
{
  const gente = [{ nome: "Odila", papel: "ferreira", local: "A Forja Torta", cidade: "Vau Fundo" }, { nome: "Brom", papel: "aprendiz", local: "A Forja Torta", cidade: "Vau Fundo" }];
  const npcs = { Odila: { nome: "Odila", papel: "ferreira", local: "A Forja Torta, em Vau Fundo", status: "vivo" } };
  const base = { npcs, cidadeAtual: "Vau Fundo", lugar: { nome: "A Forja Torta", distancia: "dentro" }, lugares: [{ nome: "A Forja Torta" }], gente, porId: true };
  const q = quemEstaAqui({ ...base, doPasso: [{ nome: "Odila", aqui: true, rotulo: "quem viu a carroça", id: "quest|papel|testemunha" }] });
  const todas = [...q.aqui, ...q.doSitio, ...q.doPasso].filter((x) => x.nome === "Odila");
  t("a pessoa do passo com id estranho fica com o id do catálogo", q.doPasso[0] && q.doPasso[0].id && !q.doPasso[0].id.startsWith("quest|"), JSON.stringify(q.doPasso));
  t("a mesma Odila, um id só, onde quer que entre", new Set(todas.map((x) => x.id)).size === 1, JSON.stringify(todas.map((x) => x.id)));
  t("e o sítio não a põe outra vez", q.doSitio.filter((x) => x.nome === "Odila").length === 0);
  const r = comRotuloDoHomonimo(q);
  t("sem rótulo de homônimo para quem é uma pessoa só", [...r.aqui, ...r.doSitio, ...r.doPasso].every((x) => !/,\s/.test(x.nome)), JSON.stringify([...r.aqui, ...r.doSitio, ...r.doPasso].map((x) => x.nome)));
  /* o homônimo de verdade continua dois (a base dá a cada um o seu id de posto, como mundo-base.js) */
  const gente2 = [...gente, { nome: "Odila", papel: "carpinteira", local: "A Forja Torta", cidade: "Vau Fundo" }].map((g, i) => ({ ...g, id: "Vau Fundo|forja|" + (i + 1) }));
  const q2 = quemEstaAqui({ ...base, npcs: {}, gente: gente2 });
  t("duas Odilas da base continuam duas", new Set(q2.doSitio.filter((x) => x.nome === "Odila").map((x) => x.id)).size === 2, JSON.stringify(q2.doSitio.map((x) => x.nome + "#" + x.id)));
  const q3 = quemEstaAqui({ ...base, npcs: {}, gente: gente2, doPasso: [{ nome: "Odila", aqui: true, id: q2.doSitio.filter((x) => x.nome === "Odila")[1].id }] });
  t("o id de homônimo que o catálogo conhece fica", q3.doPasso[0].id === q2.doSitio.filter((x) => x.nome === "Odila")[1].id);
  t("mesma entrada, mesma saída", JSON.stringify(quemEstaAqui({ ...base, doPasso: [{ nome: "Odila", aqui: true, id: "quest|x" }] })) === JSON.stringify(quemEstaAqui({ ...base, doPasso: [{ nome: "Odila", aqui: true, id: "quest|x" }] })));
}

sec("§5 as testemunhas do crime são a presença");
{
  /* na Forja Torta (um sítio), a gente do registo com posto noutro sítio não vê */
  const gente = [{ nome: "Odila", papel: "ferreira", local: "A Forja Torta", cidade: "Vau Fundo" }, { nome: "Hrafn", papel: "taverneiro", local: "O Barril Surdo", cidade: "Vau Fundo" }];
  const npcs = { Hrafn: { nome: "Hrafn", papel: "taverneiro", local: "O Barril Surdo, em Vau Fundo", status: "vivo" }, Siv: { nome: "Siv", papel: "passante", local: "Vau Fundo", status: "vivo" }, Kel: { nome: "Kel", papel: "mendigo", local: "Vau Fundo", status: "vivo" } };
  const q = quemEstaAqui({ npcs, cidadeAtual: "Vau Fundo", lugar: { nome: "A Forja Torta", distancia: "dentro" }, lugares: [{ nome: "A Forja Torta" }, { nome: "O Barril Surdo" }], gente, porId: true });
  const presentes = quemAgeAqui(q);
  const crime = lerCrime({ tipo: "agressao", nome: "Kel" }, { npcs, presentes, grupo: [], hostis: [], elenco: [] });
  t("quem tem posto noutro sítio não testemunha", crime && !crime.testemunhas.includes("Hrafn") && !crime.testemunhas.includes("Siv"), JSON.stringify(crime && crime.testemunhas));
  t("quem está no sítio testemunha", crime && crime.testemunhas.includes("Odila"), JSON.stringify(crime && crime.testemunhas));
}

sec("§6 a fiação no App");
{
  const APP = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corpo = (ini, n = 4000) => { const i = APP.indexOf(ini); return i < 0 ? "" : APP.slice(i, i + n); };
  /* MOVIDA (22/12, SA-D): retratoDoOuvido ganhou o parâmetro opcional da ficha (a do herói de quem entrou na sala); a
     âncora deixa de fixar a lista de parâmetros, e a janela é a mesma função */
  const ret = APP.slice(APP.indexOf("const retratoDoOuvido = ("), APP.indexOf("/* ---------------- UMA PORTA SÓ (23/11"));
  /* MOVIDA (08/12, Pacote AI): o retrato do ouvido passou a levar também a lista da tela (tela) e os
     nomes de lugar (lugares), para a cena do ouvido não negar quem a tela mostra em cena (AI1) nem ler
     um lugar como pessoa (AI4). A intenção fica: o adversário do encontro aberto vai no retrato, em
     calou — agora com os dois campos novos depois dele. */
  t("o retrato do ouvido leva o adversário do encontro aberto (fora da luta, em calou)", /adversarios = osAdversariosDoEncontro\(encontroPendenteRef\.current\)/.test(ret) && /ficha: f0, adversarios(, [a-z]+)* \}/.test(ret) && /calou\("o ouvido · o adversário do encontro"/.test(ret));
  /* MOVIDA (01/12, a junção com o lote Q): a janela era de 20 mil caracteres, e a jogada oferecida
     do lote Q entrou antes do ouvido e empurrou as portas de troca para fora dela. Mede-se a mesma
     ordem numa janela maior. */
  const ag = corpo("const agirInterno = (texto) => {", 40000);
  const iOuvido = ag.indexOf("ouvido = ouvirAFrase(acao)");
  /* MOVIDA (01/12, a 20.ª sessão): o bloco do Lote P depois do ouvido saiu para o portão do cartão
     (oCartaoDianteDaFraseAgora), que corre ANTES do ouvido e contém o ataque que o ouvido lê
     (o-confronto-da-quest.js#oCartaoDianteDaFrase chama aEscolhaDoAtaque com a leitura da porta
     única), o ataque pelo que o herói empunha e a espera. A intenção fica: o ataque por frase lê a
     leitura, marca a escolha no cartão com a linha do ataque, as escolhas são as do cartão (com o
     bônus e a bolsa), e o turno para antes das portas de troca. */
  const iAtaque = ag.indexOf("oCartaoDianteDaFraseAgora(acao)) return;");
  const iPortas = ag.indexOf("const portasDeTroca = !ouvido");
  t("o ataque por frase vem antes do ouvido e das portas de troca", iOuvido > 0 && iAtaque > 0 && iAtaque < iOuvido && iPortas > iOuvido, JSON.stringify({ iOuvido, iAtaque, iPortas }));
  const blocoA = corpo("const oCartaoDianteDaFraseAgora = (acao) => {", 2600);
  /* alargada (01/12, a 20.ª sessão): entre a marca e o fim, o turno sem Narrador grava a frase e a linha */
  t("marca a escolha no cartão e o turno para (o veredito antes do clique)", /if \(d\.marca\) setEscolhaNoEncontro\(d\.marca\);[\s\S]{0,260}?calou\("o cartão espera · gravar", er\); \}\s*return true;/.test(blocoA) && /d\.marca \? d\.linha : d\.espera/.test(blocoA) && /calou\("o cartão espera a escolha"/.test(blocoA));
  t("as escolhas são as mesmas do cartão (escolhasDoEncontro com o bônus e a bolsa)", /escolhasDoEncontro\(ep, \{ bonus: bonusDoEncontro\(pA\), moedas: pA\.moedas \|\| 0 \}\)/.test(blocoA));
  /* MOVIDA (08/12, Pacote AI): a presença lia emCenaRef.current, que é nulo depois de carregar o save e
     fica um turno atrás do chip «Em cena»; a 29.ª sessão negou a Freya que a tela mostrava. Agora lê a
     mesma lista que o chip (aListaDaTela → aListaQueATelaMostra(listaDasFichasRef, emCenaRef)). A
     intenção fica: a presença lê a tela pelo filtro que tira o figurante da prosa. */
  t("a presença lê a tela sem o figurante da prosa", /const tela = \(\) => vale\("quem a tela põe em cena", \(\) => quemATelaPoeEmCena\(aListaDaTela\(\)\), \[\]\);/.test(APP));
  t("o crime lê as testemunhas da presença (o veredito e o crime em si)", /presentes: testemunhasAgora\(elenco\), grupo: p\.grupo \|\| \[\], hostis: \[\]/.test(corpo("const vereditoDoCrimeDe = (a, elenco, p) => {", 400)) && (APP.match(/presentes: testemunhasAgora\(elenco\)/g) || []).length === 2 && /return quemAgeAqui\(quemAgora\(\)\)/.test(APP));
  t("o cartão das fichas mostra as mesmas testemunhas", /quemAgeAqui\(quem\)/.test(corpo("const contextoDasFichas = () => {", 2500)));
}

console.log(`\n${ok} ok, ${mal} falhas`);
if (mal) process.exit(1);
