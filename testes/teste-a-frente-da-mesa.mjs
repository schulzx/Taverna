/* A FRENTE DA MESA, PROVADA (SA-B · 22/12/2026)

   Prova `src/a-frente-da-mesa.js`: a lente do convidado (o herói DELE à frente,
   quem abriu a mesa no grupo) e a porta única do aparelho de quem entrou (a
   frase de quem joga vira a ação dele no turno da sala; o resto, a recusa dita).

   A lente tem de ser: uma INVOLUÇÃO (duas voltas devolvem o mundo, por
   deepEqual); a IDENTIDADE no solo, no save nulo e em quem abriu a mesa (o
   mesmo objeto, não uma cópia igual); só ficha e posse — quests, dívidas,
   laços e o quadro ficam do grupo; e a entrada intacta. Os casos não saem de
   sessão nenhuma: são mesas inventadas, com os pares que separam os dois lados
   (a marca sem o meu id, o meu id sem a marca). */
import assert from "node:assert/strict";
const { aFrenteDaMesa, oRegistroDaFrente, aPortaDoConvidado, A_FRENTE_DA_MESA, A_PORTA_DO_CONVIDADO } = await import("../src/a-frente-da-mesa.js");
const { posseDe } = await import("../src/quem-tem-o-que.js");
const { idDe } = await import("../src/quem-e-quem.js");

let bom = 0, mau = 0;
const t = (nome, ok, extra = "") => {
  if (ok) bom++;
  else { mau++; console.log("  XX  " + nome + (extra ? ` — ${extra}` : "")); }
};
const igual = (a, b) => { try { assert.deepStrictEqual(a, b); return true; } catch { return false; } };
const sec = (s) => console.log(`\n${s}`);
const congelar = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) congelar(v); } return o; };
const copia = (o) => JSON.parse(JSON.stringify(o));

/* ---------------- as mesas inventadas ---------------- */
const EU = "aparelho-de-quem-entrou";
const ELA = "aparelho-de-quem-abriu";
const heroiDela = (extra = {}) => ({
  nome: "Iara Sete-Luas", classe: "Ladina", nivel: 3, vida: 18, vidaMax: 22, moedas: 41,
  inventario: ["Corda", { nome: "Adaga", qtd: 2 }], equipados: { arma: "Arco curto" }, suprimentos: { racoes: 4, tochas: 2 },
  ...extra,
});
const heroiMeu = (extra = {}) => ({
  nome: "Tobias Mão-de-Brasa", classe: "Guerreiro", nivel: 2, vida: 25, vidaMax: 25, moedas: 12,
  inventario: ["Martelo"], equipados: {}, habilidades: [{ nome: "Golpe firme", custo: 2 }],
  deJogador: true, dono: EU, ...extra,
});
const companheiro = (nome, extra = {}) => ({ nome, classe: "Clérigo", vida: 10, vidaMax: 12, inventario: ["Símbolo"], ...extra });
const mesa = ({ grupo = null, posses = null, extra = {} } = {}) => ({
  personagem: { ...heroiDela(), grupo: grupo || [companheiro("Brann"), heroiMeu(), companheiro("Oda")] },
  posses,
  quests: [{ id: "q1", nome: "O sino rachado", estado: "aberta" }],
  quadro: { cartas: ["pista-1"] },
  aliados: { "npc|Velho Ruí": { laco: 2 } },
  dia: 9, cidade: "Porto Raso",
  ...extra,
});
const possesCom = (id, moedas) => ({ v: 1, delta: { [id]: { moedas, entrou: [], saiu: [] } }, dividas: [{ id: "d1", de: "heroi", para: "npc|Mestre Cal", oQue: { tipo: "moedas", nome: "moedas", quantos: 5 }, quanto: 5, dia: 3, prazo: 12, estado: "aberta", origem: "emprestimo" }], aplicadas: [] });
const ID_MEU = idDe(heroiMeu(), "grupo");

sec("1. a lente põe o MEU herói à frente, e quem abriu desce ao grupo, no mesmo lugar");
{
  const S = mesa();
  const L = aFrenteDaMesa(S, EU, ELA);
  const P = L.personagem;
  t("o meu herói está à frente", P.nome === "Tobias Mão-de-Brasa");
  t("com a vida dele", P.vida === 25 && P.vidaMax === 25);
  t("com a bolsa dele (o inventário da ficha dele)", igual(P.inventario, ["Martelo"]));
  t("e as habilidades dele", P.habilidades.length === 1 && P.habilidades[0].nome === "Golpe firme");
  t("a frente não leva a marca de companheiro (deJogador) nem o dono", P.deJogador === undefined && P.dono === undefined);
  t("o grupo tem o mesmo tamanho", P.grupo.length === 3);
  t("quem abriu desce ao lugar onde eu estava (índice 1)", P.grupo[1].nome === "Iara Sete-Luas");
  t("e desce como jogadora: deJogador, com o dono de quem abriu", P.grupo[1].deJogador === true && P.grupo[1].dono === ELA);
  t("com a vida, a bolsa e as moedas dela", P.grupo[1].vida === 18 && P.grupo[1].moedas === 41 && igual(P.grupo[1].inventario, ["Corda", { nome: "Adaga", qtd: 2 }]));
  t("quem desceu não carrega um grupo próprio", P.grupo[1].grupo === undefined);
  t("os companheiros do sistema ficam como estavam, nos mesmos lugares", igual(P.grupo[0], companheiro("Brann")) && igual(P.grupo[2], companheiro("Oda")));
  t("a marca da frente diz de quem é a lente", P[A_FRENTE_DA_MESA.marcaDaFrente] && P[A_FRENTE_DA_MESA.marcaDaFrente].dono === EU);
  t("e a de quem desceu, só nele", P.grupo[1][A_FRENTE_DA_MESA.marcaDeQuemDesceu] === true && P.grupo.filter((g) => g[A_FRENTE_DA_MESA.marcaDeQuemDesceu]).length === 1);
  t("sem saber quem abriu, o dono de quem desceu fica vazio (e a marca vale igual)", aFrenteDaMesa(S, EU).personagem.grupo[1].dono === "" && aFrenteDaMesa(S, EU).personagem.grupo[1].deJogador === true);
}

sec("2. as moedas de quem sobe se materializam pela posse");
{
  const S0 = mesa();
  const S7 = mesa({ posses: possesCom(ID_MEU, 7) });
  const S20 = mesa({ posses: possesCom(ID_MEU, 20) });
  const m = (S) => aFrenteDaMesa(S, EU, ELA).personagem.moedas;
  const pela = (S) => posseDe(ID_MEU, S.posses, S.personagem, {}).moedas;
  t("a moeda à frente é a que a posse diz (sem registro)", m(S0) === pela(S0), `${m(S0)} × ${pela(S0)}`);
  t("a moeda à frente é a que a posse diz (com 7 no registro)", m(S7) === pela(S7), `${m(S7)} × ${pela(S7)}`);
  t("o registro move a frente na mesma medida (20 − 7 = 13)", m(S20) - m(S7) === 13);
  t("a moeda que a ficha de grupo trazia não é a fonte (a posse é)", m(S7) === pela(S7) && aFrenteDaMesa(mesa({ grupo: [heroiMeu({ moedas: 999 })], posses: possesCom(ID_MEU, 7) }), EU, ELA).personagem.moedas === posseDe(ID_MEU, possesCom(ID_MEU, 7), { ...heroiDela(), grupo: [heroiMeu({ moedas: 999 })] }, {}).moedas);
  t("o registro de posse em si não muda (é do grupo)", igual(aFrenteDaMesa(S7, EU, ELA).posses, S7.posses));
  t("a moeda nunca é negativa", aFrenteDaMesa(mesa({ posses: possesCom(ID_MEU, -30) }), EU, ELA).personagem.moedas >= 0);
  t("a moeda que quem subiu trazia volta guardada na marca", aFrenteDaMesa(S7, EU, ELA).personagem.lente.moedas === 12 && aFrenteDaMesa(S7, EU, ELA).personagem.lente.temMoedas === true);
}

sec("3. só ficha e posse: quests, dívidas, laços e o quadro ficam do grupo");
{
  const S = mesa({ posses: possesCom(ID_MEU, 3) });
  const L = aFrenteDaMesa(S, EU, ELA);
  t("as quests são o mesmo objeto", L.quests === S.quests);
  t("as dívidas (no registro de posse) são as mesmas", L.posses === S.posses && igual(L.posses.dividas, S.posses.dividas));
  t("os laços com o mundo são o mesmo objeto", L.aliados === S.aliados);
  t("o quadro é o mesmo objeto", L.quadro === S.quadro);
  t("o dia e o lugar não mudam", L.dia === 9 && L.cidade === "Porto Raso");
  t("só `personagem` é outro objeto", Object.keys(S).filter((k) => L[k] !== S[k]).join(",") === "personagem");
}

sec("4. uma involução: duas voltas devolvem o mundo, por deepEqual");
{
  const casos = [
    ["a mesa de sempre", mesa()],
    ["com registro de posse", mesa({ posses: possesCom(ID_MEU, 7) })],
    ["eu sozinho no grupo", mesa({ grupo: [heroiMeu()] })],
    ["eu no fim do grupo", mesa({ grupo: [companheiro("Brann"), companheiro("Oda"), heroiMeu()] })],
    ["a minha ficha sem moedas", mesa({ grupo: [heroiMeu({ moedas: undefined })].map((g) => { const { moedas, ...r } = g; return r; }) })],
    ["a minha ficha com um grupo próprio (o da criação)", mesa({ grupo: [heroiMeu({ grupo: [companheiro("Lobo")] })] })],
    ["a ficha dela com campos raros", mesa({ extra: {} , grupo: [heroiMeu()] })],
  ];
  for (const [nome, S] of casos) {
    const ida = aFrenteDaMesa(S, EU, ELA);
    t(`${nome}: a ida troca`, ida !== S && ida.personagem.nome === "Tobias Mão-de-Brasa");
    t(`${nome}: a volta devolve o mundo`, igual(aFrenteDaMesa(ida, EU, ELA), S));
  }
  const S = mesa();
  t("a volta sem saber quem abriu também devolve", igual(aFrenteDaMesa(aFrenteDaMesa(S, EU), EU), S));
  t("três voltas = uma", igual(aFrenteDaMesa(aFrenteDaMesa(aFrenteDaMesa(S, EU, ELA), EU, ELA), EU, ELA), aFrenteDaMesa(S, EU, ELA)));
  t("e a volta é de quem pôs a lente: outro id não a desfaz", aFrenteDaMesa(aFrenteDaMesa(S, EU, ELA), "um-terceiro", ELA).personagem.nome === "Tobias Mão-de-Brasa");
  t("nem quem abriu a mesa", aFrenteDaMesa(aFrenteDaMesa(S, EU, ELA), ELA, ELA).personagem.nome === "Tobias Mão-de-Brasa");
}

sec("5. a identidade: o solo, o save nulo e quem abriu a mesa não mudam");
{
  const solo = mesa({ grupo: [companheiro("Brann"), companheiro("Oda")] });
  t("sem deJogador no grupo: o mesmo objeto", aFrenteDaMesa(solo, EU, ELA) === solo);
  t("save nulo devolve nulo", aFrenteDaMesa(null, EU, ELA) === null);
  t("save indefinido devolve indefinido", aFrenteDaMesa(undefined, EU) === undefined);
  t("save que não é objeto volta como veio", aFrenteDaMesa("lixo", EU) === "lixo" && aFrenteDaMesa([1, 2], EU).length === 2);
  const S = mesa();
  t("com o id de quem abriu a mesa: o mesmo objeto", aFrenteDaMesa(S, ELA, ELA) === S);
  t("sem id: o mesmo objeto", aFrenteDaMesa(S, "") === S && aFrenteDaMesa(S, null) === S);
  t("o par: a marca sem o meu id não sobe ninguém", aFrenteDaMesa(mesa({ grupo: [heroiMeu({ dono: "outro-aparelho" })] }), EU) !== undefined && aFrenteDaMesa(mesa({ grupo: [heroiMeu({ dono: "outro-aparelho" })] }), EU).personagem.nome === "Iara Sete-Luas");
  t("o par: o meu id sem a marca não sobe ninguém (companheiro do sistema com dono)", aFrenteDaMesa(mesa({ grupo: [{ ...companheiro("Brann"), dono: EU }] }), EU).personagem.nome === "Iara Sete-Luas");
  t("sem personagem: o mesmo objeto", (() => { const x = { dia: 1 }; return aFrenteDaMesa(x, EU) === x; })());
  t("personagem sem grupo: o mesmo objeto", (() => { const x = { personagem: heroiDela() }; return aFrenteDaMesa(x, EU) === x; })());
  t("uma frente que já é de jogador (outra lente) não se troca", (() => { const x = { personagem: { ...heroiDela(), deJogador: true, dono: "z", grupo: [heroiMeu()] } }; return aFrenteDaMesa(x, EU) === x; })());
}

sec("6. a entrada fica intacta");
{
  const S = congelar(mesa({ posses: possesCom(ID_MEU, 5) }));
  const antes = copia(S);
  let estourou = false, L = null;
  try { L = aFrenteDaMesa(S, EU, ELA); aFrenteDaMesa(L, EU, ELA); } catch { estourou = true; }
  t("o save congelado não estoura (nada é escrito nele)", !estourou);
  t("e continua igual ao de antes", igual(copia(S), antes));
  t("a lente congelada também desfaz sem escrever", (() => { try { aFrenteDaMesa(congelar(copia(L)), EU, ELA); return true; } catch { return false; } })());
  t("determinismo: a mesma entrada dá a mesma saída", igual(aFrenteDaMesa(mesa(), EU, ELA), aFrenteDaMesa(mesa(), EU, ELA)));
}

sec("7. a porta única do convidado: a frase de quem joga vira a ação; o resto, a recusa dita");
{
  const acao = (x) => { const r = aPortaDoConvidado(x); return r.tipo === "acao" ? r.texto : null; };
  const recusa = (x) => aPortaDoConvidado(x).tipo === "recusa";
  /* frases de quem joga — prosa curta, de uma linha (inéditas) */
  for (const f of ["Vou até a ponte velha.", "Entrei para a Irmandade do Sal.", "Bato na porta do moleiro e espero", "  Pergunto pelo barqueiro ao menino  ", "Fundei a Companhia das Lanternas."]) {
    t(`frase vira ação: «${f.trim()}»`, acao(f) === f.trim());
  }
  /* envelopes do sistema — a etiqueta entre colchetes, onde quer que esteja */
  for (const e of ["[PASSAR O TEMPO — 8 horas] Simule a passagem de 8 horas.", "[ROLAGEM] Teste de força: rolei 14.", "Olho o mapa [PERGUNTA AO MESTRE — não é ação]", "[NA ESTRADA — o sistema resolveu o que a pauta diz em ACABOU DE]"]) {
    t(`envelope recusado: «${e.slice(0, 32)}…»`, recusa(e));
  }
  t("comando recusado", recusa("/dormir"));
  t("várias linhas recusadas (o envelope longo)", recusa("Uma linha\nOutra linha"));
  t("acima do teto recusado", recusa("a".repeat(A_PORTA_DO_CONVIDADO.tetoDaFrase + 1)) && !recusa("a".repeat(A_PORTA_DO_CONVIDADO.tetoDaFrase)));
  t("vazio, nulo e não-texto recusados", recusa("") && recusa("   ") && recusa(null) && recusa(undefined) && recusa(42) && recusa({ texto: "oi" }));
  t("o par: colchete que não fecha não é etiqueta", acao("Pego a corda [e subo devagar") === "Pego a corda [e subo devagar");
  t("o par: a etiqueta curta do item ([usar]) é do sistema", recusa("[usar] Poção de cura."));
  t("a recusa traz a linha da tabela", aPortaDoConvidado("[AVISO] y").linha === A_PORTA_DO_CONVIDADO.recusa);
  t("a linha é de jogo: fala com «você» e não nomeia mecanismo", /você/.test(A_PORTA_DO_CONVIDADO.recusa) && !/\btu\b|anfitri|sala|turno|solo|convidad|envelope|sistema/i.test(A_PORTA_DO_CONVIDADO.recusa));
}

sec("8. a IA fica com quem abriu a mesa: a linha de quem entrou");
{
  t("a linha da IA fechada fala com «você» e não nomeia mecanismo", /você/.test(A_PORTA_DO_CONVIDADO.semIA) && !/\btu\b|anfitri|turno|solo|convidad|envelope|sistema|\bIA\b/i.test(A_PORTA_DO_CONVIDADO.semIA));
  t("o intervalo entre duas voltas ao mundo da mesa é um número da tabela", Number.isFinite(A_PORTA_DO_CONVIDADO.intervaloMs) && A_PORTA_DO_CONVIDADO.intervaloMs > 0);
}

sec("9. a luta aberta: cada herói na sua casa (SA-H)");
{
  const peca = (nome, x, y, extra = {}) => ({ nome, tamanho: "medio", x, y, ...extra });
  const lobo = { nome: "Lobo da Neve", vida: 9, vidaMax: 9, invocada: true };
  const luta = (aliados, extra = {}) => ({ grade: { largura: 14, altura: 10 }, rodada: 2, inimigos: [{ nome: "Salteador", vida: 7, x: 6, y: 2 }], heroi: peca("Iara Sete-Luas", 1, 8), aliados, ...extra });
  const mesa = (grupo, combate) => congelar({ personagem: heroiDela({ grupo }), combate });
  const nim = { nome: "Nim", vida: 11, vidaMax: 11 };
  const casa = (p) => (p ? p.nome + "@" + p.x + "," + p.y : "nada");
  const provar = (nome, m, minha) => {
    const v = aFrenteDaMesa(m, EU, ELA);
    t(nome + ": a minha peça vem à frente na casa dela, e a de quem abriu fica na dela", casa(v.combate.heroi) === minha && v.combate.aliados.some((a) => casa(a) === "Iara Sete-Luas@1,8") && !v.combate.aliados.some((a) => a.nome === "Tobias Mão-de-Brasa"), casa(v.combate.heroi));
    t(nome + ": cada ficha do grupo continua alinhada com a peça dela", v.personagem.grupo.every((g, i) => !v.combate.aliados[i] || v.combate.aliados[i].nome === g.nome));
    t(nome + ": duas voltas devolvem o mundo", igual(aFrenteDaMesa(v, EU, ELA), m) || igual(aFrenteDaMesa(v, EU), m));
    return v;
  };
  const eu = peca("Tobias Mão-de-Brasa", 3, 7, { vida: 25, vidaMax: 25 });
  const so = provar("os dois", mesa([heroiMeu()], luta([eu])), "Tobias Mão-de-Brasa@3,7");
  t("a vida da abertura da luta não tapa a da ficha de quem está à frente", !("vida" in so.combate.heroi) && !("vidaMax" in so.combate.heroi));
  provar("com companheiro e invocação antes de mim", mesa([nim, lobo, heroiMeu()], luta([peca("Nim", 2, 6, { vida: 11 }), peca("Lobo da Neve", 4, 4, { vida: 9 }), eu])), "Tobias Mão-de-Brasa@3,7");
  const fora = aFrenteDaMesa(mesa([nim, heroiMeu()], luta([eu, peca("Nim", 2, 6, { vida: 11 })])), EU, ELA);
  t("as peças noutra ordem que o grupo: a minha é achada pelo nome, e não pelo lugar", casa(fora.combate.heroi) === "Tobias Mão-de-Brasa@3,7");
  const semMim = mesa([heroiMeu()], luta([peca("Nim", 2, 6)]));
  t("sem peça minha no tapete, a luta fica como veio (o mesmo objeto)", aFrenteDaMesa(semMim, EU, ELA).combate === semMim.combate);
  for (const [n, c] of [["nula", null], ["sem tapete", { inimigos: [] }], ["sem lista de aliados", { heroi: peca("Iara Sete-Luas", 1, 8) }]]) {
    const m = mesa([heroiMeu()], c);
    t("luta " + n + ": intocada, e a volta fecha", aFrenteDaMesa(m, EU, ELA).combate === c && igual(aFrenteDaMesa(aFrenteDaMesa(m, EU, ELA), EU, ELA), m));
  }
  const solo = mesa([nim], luta([peca("Nim", 2, 6)]));
  t("no solo, com a luta aberta, é o mesmo objeto", aFrenteDaMesa(solo, EU, ELA) === solo && aFrenteDaMesa(solo, null) === solo);
}

sec("10. o registro da rodada de quem entrou (SA-H)");
{
  const r = congelar([{ quem: "Iara", alvo: "Salteador", diz: "4 de dano", teu: true, feriu: false }, { quem: "Salteador", alvo: "Tobias", diz: "3 de dano", teu: false, feriu: false, fere: true }, { quem: "Salteador", alvo: "Iara", diz: "2 de dano", teu: false, feriu: true, fere: true }, { quem: "Salteador", alvo: "Tobias", diz: "errou", teu: false, feriu: false, fere: false }]);
  const v = oRegistroDaFrente(r, "Tobias");
  t("as mesmas linhas, e a ferida é a de quem está à frente", v.map((l) => l.diz).join("|") === r.map((l) => l.diz).join("|") && v.map((l) => l.feriu).join() === "false,true,false,false");
  t("lixo, vazio e nulo: nada", oRegistroDaFrente(null, "x") === null && oRegistroDaFrente([], "x") === null && oRegistroDaFrente([null, {}, 3], "x") === null && oRegistroDaFrente("x") === null);
}

sec("11. a vez na rodada é a do herói à frente (SA-K)");
{
  const { economiaDaVez } = await import("../src/vez-na-mesa.js");
  const peca = (nome, x, y) => ({ nome, tamanho: "medio", x, y });
  const eu = (x = {}) => heroiMeu({ classe: "Guerreiro", nivel: 2, ...x });
  const luta = (extra = {}) => ({ grade: { largura: 14, altura: 10 }, rodada: 3, inimigos: [{ nome: "Salteador", vida: 7, x: 6, y: 2 }], heroi: peca("Iara Sete-Luas", 1, 8), aliados: [peca("Tobias Mão-de-Brasa", 3, 7)], economia: { acao: 0, extra: 0, movM: 1.5 }, recursos: { acao: true, bonus: true, reacao: false, movimento: true }, ...extra });
  const m = (combate, ficha = eu()) => congelar({ personagem: heroiDela({ grupo: [ficha] }), combate });
  const conta = (S) => { const v = economiaDaVez(S.combate, S.personagem, { passoTotalM: 9 }); return [v.acao.resta, v.bonus.resta, v.reacao.resta, v.movimento.restaM].join("|"); };
  const S = m(luta()), L = aFrenteDaMesa(S, EU, ELA);
  t("quem abriu gastou tudo: a conta dela, na tela dela", conta(S) === "0|0|false|1.5", conta(S));
  t("na de quem entrou, a rodada dele está inteira: ação, bônus da classe dele, reação e passo", conta(L) === "1|1|true|9", conta(L));
  t("a bônus sai da ficha dele: sem ela na classe, sem ela na conta", (() => { const s = m(luta({ economia: { acao: 1, extra: 1 } }), eu({ classe: "Mago", nivel: 1 })); return aFrenteDaMesa(s, EU, ELA).combate.economia.extra === 0; })());
  t("duas voltas devolvem o mundo, com a economia e a reação de quem abriu", igual(aFrenteDaMesa(L, EU, ELA), S) && igual(aFrenteDaMesa(L, EU), S));
  t("a rodada, os inimigos e o terreno são de todos: os mesmos objetos", L.combate.inimigos === S.combate.inimigos && L.combate.grade === S.combate.grade && L.combate.rodada === 3);
  for (const [n, c] of [["sem reação guardada", luta({ recursos: undefined })], ["sem economia", luta({ economia: null })], ["sem a minha peça no tapete", luta({ aliados: [] })], ["sem tapete nenhum", { inimigos: [], economia: { acao: 0, extra: null } }]]) {
    const s = m(c);
    t("luta " + n + ": a volta fecha", igual(aFrenteDaMesa(aFrenteDaMesa(s, EU, ELA), EU, ELA), s));
  }
  t("luta sem economia não ganha uma inventada (a tela conta pela ficha)", aFrenteDaMesa(m(luta({ economia: null, recursos: null })), EU, ELA).combate.economia === null);
  const solo = congelar({ personagem: heroiDela({ grupo: [companheiro("Brann")] }), combate: luta() });
  t("no solo, e em quem abriu, o mesmo objeto", aFrenteDaMesa(solo, EU, ELA) === solo && aFrenteDaMesa(S, ELA, ELA) === S);
}

console.log(`\na frente da mesa (SA-B): ${bom} passaram, ${mau} falharam`);
process.exit(mau ? 1 : 0);
