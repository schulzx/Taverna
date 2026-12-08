/* ============================================================
   A PRESENÇA É UMA SÓ, TAMBÉM NA TROCA (08/12/2026)
   Pacote AI do lote da 21.ª, a 29.ª sessão — testes/teste-a-presenca-na-troca.mjs

   As classes (nenhum caso da sessão aqui: as frases, os nomes e os lugares são outros, e cada um tem o par que
   separa os dois lados):
   §1 AI1 — quem a tela mostra nunca é ausente para porta nenhuma: a lista que a tela mostra é uma só
      (quem-esta-aqui.js#aListaQueATelaMostra), e a cena do ouvido tira do «longe» quem está nela
      (a-cena-do-ouvido.js#aCenaDoOuvido, `tela`); a troca com quem a tela mostra acontece, com quem está longe não;
   §2 AI2 — quem a quest deixou num lugar fica lá: o sítio que a quest nomeia sabe a cidade
      (quem-esta-aqui.js#osLugaresDaGenteDaQuest, cena.js#cidadeDoSitio), provado na biblioteca inteira (toda etapa
      que põe uma pessoa ou uma fera num lugar), e quem anda com o herói continua com ele;
   §3 AI3 — o turno que acaba em pergunta não escreve na ficha (uma-porta-so.js#aPortaUnica): a pergunta sai sem
      veredito, e a ficha só muda com a resposta;
   §4 AI4 — nome que o sistema conhece como lugar não é candidato a pessoa na troca (uma-porta-so.js#oNomeDeFora,
      `cena.lugares`), e o nome de pessoa que não está continua a ser «não está aqui».
   ============================================================ */
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";
import { aPortaUnica } from "../src/motor/uma-porta-so.js";
import { aListaQueATelaMostra, osLugaresDaGenteDaQuest, quemEstaAqui, quemATelaPoeEmCena } from "../src/quem-esta-aqui.js";
import { cidadeDoSitio, elencoDaCena } from "../src/cena.js";
import { osLugaresDaGenteDasQuests } from "../src/motor/quests-do-turno.js";
import { aFichaDoEncontrado } from "../src/o-confronto-da-quest.js";
import { BIBLIOTECA_DE_QUESTS, questPorId } from "../src/biblioteca-de-quests.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const nomes = (l) => (l || []).map((x) => (typeof x === "string" ? x : x && x.nome));

/* ---------------- §1 AI1: quem a tela mostra nunca é ausente ---------------- */
sec("§1 AI1 — a lista que a tela mostra é uma só, e quem está nela nunca é ausente");
{
  const fichas = [{ tipo: "pessoa", nome: "Odila Sete-Velas", aqui: true }];
  const pauta = [{ tipo: "pessoa", nome: "Bram", aqui: true }];
  t("a lista das fichas (a que o chip mostra) vale sobre a cópia da pauta", aListaQueATelaMostra(fichas, pauta) === fichas);
  t("sem fichas ainda (antes da primeira fala), vale a da pauta", aListaQueATelaMostra([], pauta) === pauta);
  t("sem nenhuma das duas (logo depois de carregar), ninguém — e nunca null", J(aListaQueATelaMostra(null, null)) === "[]");
  t("a lista da tela passa por quemATelaPoeEmCena sem o que só a prosa trouxe",
    J(nomes(quemATelaPoeEmCena(aListaQueATelaMostra([...fichas, { tipo: "pessoa", nome: "um velho de capuz", aqui: true, deOnde: "prosa" }], null)))) === J(["Odila Sete-Velas"]));
}
{
  /* a forma da 29.ª, com outra gente: a presença por id não pôs a guardiã na lista de quem age (a hora do ofício), e a
     tela a mostra; ela é «conhecida» do registo e voltava como ausente */
  const base = {
    lugar: { nome: "O Fogo Manso", tipo: "estalagem" }, grupo: [{ nome: "Teodric" }],
    pessoas: [{ id: "npc|Teodric", nome: "Teodric" }],
    ausentes: [{ id: "npc|Ulla Rio-Fundo", nome: "Ulla Rio-Fundo", onde: "Ponte Alta" }],
    conhecidos: [{ id: "npc|Odila Sete-Velas", nome: "Odila Sete-Velas" }],
    ficha: { moedas: 30, inventario: ["Anel de cobre"] },
  };
  const sem = aCenaDoOuvido(base);
  t("o par: sem a tela, a guardiã conhecida é ausente (o defeito, como era)", sem.ausentes.includes("Odila Sete-Velas"), sem.ausentes);
  const com = aCenaDoOuvido({ ...base, tela: ["Odila Sete-Velas"] });
  t("com a tela, ela está na gente da cena", nomes(com.pessoas).includes("Odila Sete-Velas"), nomes(com.pessoas));
  t("…e não está mais entre os ausentes (nem pelo id)", !com.ausentes.includes("Odila Sete-Velas") && !(com.ids && com.ids.ausentes.includes("npc|Odila Sete-Velas")), com);
  t("quem a tela não mostra e está longe continua ausente (menção não é presença)", com.ausentes.includes("Ulla Rio-Fundo"), com.ausentes);
  const comAus = aCenaDoOuvido({ ...base, ausentes: [...base.ausentes, { id: "npc|Odila Sete-Velas", nome: "Odila Sete-Velas", onde: "o Paço" }], tela: [{ nome: "Odila Sete-Velas" }] });
  t("o ausente que uma lista trouxe por id, e a tela mostra, sai do longe", !comAus.ausentes.includes("Odila Sete-Velas"), comAus.ausentes);
  const morto = aCenaDoOuvido({ ...base, ausentes: [{ nome: "Gaspar", morto: true }], tela: ["Gaspar"] });
  t("o morto que a tela ainda lista continua morto, e não vira gente", morto.mortos.includes("Gaspar") && !nomes(morto.pessoas).includes("Gaspar"), morto);
  const doGrupo = aCenaDoOuvido({ ...base, tela: ["Teodric", "Odila Sete-Velas"] });
  t("o companheiro na tela não se duplica na gente", nomes(doGrupo.pessoas).filter((n) => n === "Teodric").length <= 1 && doGrupo.heroi.companheiro === "Teodric", nomes(doGrupo.pessoas));
  const jaTem = aCenaDoOuvido({ ...base, pessoas: [{ id: "npc|Odila Sete-Velas", nome: "Odila Sete-Velas" }], tela: ["Odila Sete-Velas"] });
  t("quem a tela mostra e já está na gente (com o id) não se duplica", nomes(jaTem.pessoas).filter((n) => n === "Odila Sete-Velas").length === 1 && jaTem.pessoas.find((p) => p.nome === "Odila Sete-Velas").id === "npc|Odila Sete-Velas");
  const banca = aCenaDoOuvido({ ...base, bancas: [{ nome: "A Tenda do Sal", estoque: [{ nome: "sal", preco: 1 }] }], tela: ["A Tenda do Sal"] });
  t("a banca que uma lista pôs na tela não vira gente", !nomes(banca.pessoas).includes("A Tenda do Sal"), nomes(banca.pessoas));
  t("sem `tela` (e com a tela vazia), a cena de sempre, byte a byte", J(aCenaDoOuvido(base)) === J(aCenaDoOuvido({ ...base, tela: [] })));
}
{
  const RET = {
    lugar: { nome: "O Fogo Manso", tipo: "estalagem" }, grupo: [{ nome: "Teodric" }],
    pessoas: [{ id: "npc|Teodric", nome: "Teodric" }],
    ausentes: [{ id: "npc|Ulla Rio-Fundo", nome: "Ulla Rio-Fundo", onde: "Ponte Alta" }],
    conhecidos: [{ id: "npc|Odila Sete-Velas", nome: "Odila Sete-Velas" }],
    ficha: { moedas: 30, inventario: ["Anel de cobre"] }, foco: null,
  };
  const P = (f, ret) => aPortaUnica(f, ret, { aPosse: {}, turno: 3 });
  const antes = P("Dou duas moedas a Odila.", RET);
  t("o par: sem a tela, a troca com ela dá «não está aqui» (a forma da 29.ª)", antes.caminho === "nao" && /n[aã]o est[aá] aqui/.test(String(antes.veredito && antes.veredito.linha)), antes.veredito && antes.veredito.linha);
  const r = P("Dou duas moedas a Odila.", { ...RET, tela: ["Odila Sete-Velas"] });
  t("com a tela, a troca com quem ela mostra acontece (◉ −2 para Odila)", r.caminho === "aplicado" && r.veredito && r.veredito.ficha && r.veredito.ficha.moedas === 28, { caminho: r.caminho, linha: r.veredito && r.veredito.linha });
  const r2 = P("Entrego o anel de cobre a Odila.", { ...RET, tela: ["Odila Sete-Velas"] });
  t("entregar uma coisa a quem a tela mostra também acontece", r2.caminho === "aplicado" && r2.veredito && !(r2.veredito.ficha.inventario || []).includes("Anel de cobre"), { caminho: r2.caminho, linha: r2.veredito && r2.veredito.linha });
  const r3 = P("Dou duas moedas a Ulla.", { ...RET, tela: ["Odila Sete-Velas"] });
  t("quem está longe (e a tela não mostra) continua «não está aqui», e nada sai da bolsa", r3.caminho === "nao" && /Ulla/.test(String(r3.veredito && r3.veredito.linha)) && !(r3.veredito && r3.veredito.ficha), r3.veredito && r3.veredito.linha);
}

/* ---------------- §2 AI2: quem a quest deixou num lugar fica lá ---------------- */
sec("§2 AI2 — o sítio que a quest nomeia sabe a cidade de quem ela deixou lá");
{
  const reg = { id: "x", papeis: {
    salao: { nome: "Pátio das Cinzas", cidade: "Vau Negro", tipo: "lugar" },
    serva: { nome: "Hesta", cidade: "Vau Negro", local: "Pátio das Cinzas", tipo: "pessoa" },
    noivo: { nome: "Corvin", cidade: "Vau Negro", local: "A Forja Rasa", tipo: "pessoa", casa: { local: "O Moinho Torto", cidade: "Serra Alta" } },
    besta: { nome: "Cão de Ferrugem", tipo: "pessoa" },
  } };
  const lq = osLugaresDaGenteDaQuest([reg], () => [{ onde: { besta: "salao" } }]);
  const de = (sitio, cid) => (lq.find((x) => x.nome === sitio && x.cidade === cid) || { quem: [] }).quem;
  t("a pessoa com sítio e cidade fica ligada a eles", de("Pátio das Cinzas", "Vau Negro").includes("Hesta"), lq);
  t("a casa dela também (o sítio da casa, com a cidade da casa)", de("O Moinho Torto", "Serra Alta").includes("Corvin"), lq);
  t("a fera sem paradeiro no papel fica no lugar da etapa que a põe ali (`onde`), com a cidade dele", de("Pátio das Cinzas", "Vau Negro").includes("Cão de Ferrugem"), lq);
  t("nada inventado: lixo e quest sem papel dão lista vazia", J(osLugaresDaGenteDaQuest(null, null)) === "[]" && J(osLugaresDaGenteDaQuest([{ id: "y" }], () => [])) === "[]");

  /* a Torre: o mesmo nome de sítio em duas cidades (a feira de todo andar) */
  const sitios = [{ nome: "Feira do Patamar", cidade: "Andar 9" }, { nome: "Feira do Patamar", cidade: "Andar 4" }];
  const fera = { nome: "Cão de Ferrugem", local: "Feira do Patamar", status: "vivo" };
  t("o par: sem a quest, o sítio repetido empata, e a fera fica sem cidade (presente em qualquer andar)", cidadeDoSitio(fera, sitios, "Andar 9") === "");
  const comQuest = [...sitios, { nome: "Feira do Patamar", cidade: "Andar 4", quem: ["Cão de Ferrugem"] }];
  t("com a quest, a fera está no andar onde a quest a deixou", cidadeDoSitio(fera, comQuest, "Andar 9") === "Andar 4");
  t("quem a quest não liga ao sítio segue a régua de sempre (o empate)", cidadeDoSitio({ nome: "Ivo", local: "Feira do Patamar" }, comQuest, "Andar 9") === "");
  const mapa = { cidades: [{ nome: "Andar 4" }, { nome: "Andar 9" }] };
  const el = elencoDaCena({ c: fera, g: { nome: "Lis", status: "vivo", relacao: "companheira" } }, "Andar 9", mapa, { sitios: comQuest, comGrupo: [{ nome: "Lis" }] });
  t("no andar de cima, a fera está longe (no Andar 4), e não aqui", !nomes(el.aqui).includes("Cão de Ferrugem") && el.longe.some((n) => n.nome === "Cão de Ferrugem" && n.onde === "Andar 4"), el);
  const el4 = elencoDaCena({ c: fera }, "Andar 4", mapa, { sitios: comQuest });
  t("no andar dela, a fera está aqui", nomes(el4.aqui).includes("Cão de Ferrugem"), el4);
  const elG = elencoDaCena({ c: fera }, "Andar 9", mapa, { sitios: comQuest, comGrupo: [{ nome: "Cão de Ferrugem" }] });
  t("quem anda com o herói continua com ele, diga a quest o que disser («viaja com você»)", elG.aqui.some((n) => n.nome === "Cão de Ferrugem" && n.motivo === "viaja com você"), elG);
  const q9 = quemEstaAqui({ npcs: { c: fera }, cidadeAtual: "Andar 9", mapa, sitios: comQuest, grupo: [{ nome: "Lis" }] });
  t("a conta única (quemEstaAqui) diz o mesmo: a fera não age no andar de cima", !nomes(q9.aqui).includes("Cão de Ferrugem"), nomes(q9.aqui));

  /* o registo que o encontro escreve já nasce com a cidade do covil */
  const fichaE = aFichaDoEncontrado({ fase: "resolvido", desfecho: { id: "venceu" }, quest: { nome: "Cão de Ferrugem", covil: "Feira do Patamar", covilCidade: "Andar 4" } }, {}, { dia: 3 });
  t("a ficha de quem se encontrou nasce com o sítio E a cidade do covil", fichaE && fichaE.local === "Feira do Patamar" && fichaE.cidade === "Andar 4", fichaE);
  const fichaV = aFichaDoEncontrado({ fase: "resolvido", desfecho: { id: "venceu" }, quest: { nome: "Cão de Ferrugem", covil: "Feira do Patamar" } }, {}, { dia: 3 });
  t("sem a cidade do covil, a ficha de sempre (sem campo novo)", fichaV && !("cidade" in fichaV), fichaV);
}
{
  /* A BIBLIOTECA INTEIRA: toda etapa que põe uma pessoa ou uma fera num lugar (`onde`), e toda escolha final que lhe dá
     destino vivo (`precisaVivo`) — a quest a deixou no sítio da etapa, na cidade dele, e é lá que ela fica */
  let etapas = 0, falhas = [];
  const CA = "Cidade de Cima", CB = "Cidade de Baixo";
  for (const q of BIBLIOTECA_DE_QUESTS) {
    for (const e of (q.etapas || [])) {
      if (!e || !e.onde) continue;
      for (const [pk, lk] of Object.entries(e.onde)) {
        etapas++;
        const sitio = "Sítio " + lk;
        const quem = "Pessoa " + pk;
        const reg = { id: q.id, papeis: { [lk]: { nome: sitio, cidade: CA, tipo: "lugar" }, [pk]: { nome: quem, tipo: "pessoa" } } };
        const lq = osLugaresDaGenteDaQuest([reg], (id) => (questPorId(id) || {}).etapas || []);
        const sitios = [{ nome: sitio, cidade: CB }, { nome: sitio, cidade: CA }, ...lq];
        const mapa = { cidades: [{ nome: CA }, { nome: CB }] };
        const npc = { nome: quem, local: sitio, status: "vivo" };
        const longe = elencoDaCena({ p: npc }, CB, mapa, { sitios });
        const aqui = elencoDaCena({ p: npc }, CA, mapa, { sitios });
        if (!longe.longe.some((n) => n.nome === quem && n.onde === CA) || !aqui.aqui.some((n) => n.nome === quem)) falhas.push(q.id + ":" + pk + "→" + lk);
      }
    }
  }
  t(`a biblioteca inteira: ${etapas} etapas que põem alguém num lugar, e quem a quest deixou fica na cidade do lugar`, etapas >= 10 && !falhas.length, falhas);
  let vivos = 0, semLugar = [];
  for (const q of BIBLIOTECA_DE_QUESTS) for (const esc of Object.values(q.escolhas || {})) for (const o of Object.values((esc && esc.opcoes) || {})) {
    if (!o || !o.precisaVivo) continue;
    vivos++;
    if (!(q.etapas || []).some((e) => e && e.onde && e.onde[o.precisaVivo])) semLugar.push(q.id + ":" + o.precisaVivo);
  }
  t(`toda escolha final que dá destino a alguém vivo (${vivos}) tem o lugar onde a quest o deixou`, vivos >= 1 && !semLugar.length, semLugar);
  const espinha = { quests: { registos: [{ v: 1, id: "o_que_desce_ao_anoitecer", tipo: 1, papeis: { toca: { nome: "Covil do Rio", cidade: CA, tipo: "lugar" }, fera: { nome: "A Loba Cinza", tipo: "pessoa" } } }] } };
  const lqE = osLugaresDaGenteDasQuests(espinha);
  t("a espinha (registos abertos ou fechados) dá a mesma conta, pela biblioteca", lqE.some((x) => x.nome === "Covil do Rio" && x.cidade === CA && x.quem.includes("A Loba Cinza")), lqE);
  t("espinha sem quest, lista vazia (nunca lança)", J(osLugaresDaGenteDasQuests(null)) === "[]");
}

/* ---------------- §3 AI3: a pergunta não escreve na ficha ---------------- */
sec("§3 AI3 — o turno que acaba em pergunta não escreve na ficha");
{
  const RET = {
    lugar: { nome: "A Lanterna Torta", tipo: "taverna" }, grupo: [{ nome: "Teodric" }],
    pessoas: [{ nome: "Mira", papel: "cozinheira" }, { nome: "Osgar", papel: "carroceiro" }],
    ficha: { moedas: 20, inventario: ["Corda de cânhamo"] }, foco: null,
  };
  const P = (f, ctx) => aPortaUnica(f, RET, { aPosse: {}, turno: 5, ...(ctx || {}) });
  const p = P("Dou uma moeda.");
  t("sem dizer a quem, com duas pessoas, o Mestre pergunta a quem", p.caminho === "pergunta" && p.pergunta && /Mira/.test(p.pergunta.linha) && /Osgar/.test(p.pergunta.linha), p.pergunta && p.pergunta.linha);
  t("a pergunta não traz veredito nem ficha nova: nada sai da bolsa ainda", !p.veredito && !p.intencao, { veredito: p.veredito, intencao: p.intencao });
  const p2 = P("Dou uma moeda e entrego a corda de cânhamo ao Osgar.");
  t("a pergunta na primeira ação não aplica a segunda agora (a ficha fica como estava)", p2.caminho === "pergunta" && !p2.veredito && !(p2.seguinte && (p2.seguinte.r || p2.seguinte.agora)), { caminho: p2.caminho, seguinte: p2.seguinte && { agora: p2.seguinte.agora, temR: !!p2.seguinte.r } });
  const resp = P("2", { pendente: p.pergunta.pendente ? { pendente: p.pergunta.pendente, opcoes: p.pergunta.opcoes } : p.pergunta });
  t("a resposta fecha a troca, e só então a moeda sai (◉ 19)", resp.caminho === "aplicado" && resp.veredito && resp.veredito.ficha && resp.veredito.ficha.moedas === 19, { caminho: resp.caminho, linha: resp.veredito && resp.veredito.linha });
  const direto = P("Dou uma moeda à Mira.");
  t("o par: dizendo a quem, não há pergunta, e a moeda sai na hora", direto.caminho === "aplicado" && direto.veredito.ficha.moedas === 19, { caminho: direto.caminho });
}

/* ---------------- §4 AI4: nome de lugar não é pessoa ---------------- */
sec("§4 AI4 — o nome que o sistema conhece como lugar não é candidato a pessoa na troca");
{
  const RET = {
    lugar: { nome: "A Lanterna Torta", tipo: "taverna" }, grupo: [{ nome: "Teodric" }],
    pessoas: [{ nome: "Mira", papel: "cozinheira" }],
    ausentes: [{ nome: "Bram Ferreiro", onde: "a forja" }],
    ficha: { moedas: 20, inventario: ["Corda de cânhamo"] }, foco: null,
  };
  const lugares = ["O Moinho Torto", "Ponte das Garças", "Bram Velho", "Serra Alta"];
  const P = (f, ret) => aPortaUnica(f, ret, { aPosse: {}, turno: 6 });
  const linha = (r) => String((r && r.veredito && r.veredito.linha) || "");
  const sem = P("Vendo a corda de cânhamo ao Moinho Torto.", RET);
  t("o par: sem os nomes de lugar, o sítio vira «não está aqui» (o defeito, como era)", /Moinho Torto n[aã]o est[aá] aqui/.test(linha(sem)), linha(sem));
  const com = P("Vendo a corda de cânhamo ao Moinho Torto.", { ...RET, lugares });
  t("com eles, o sítio não é tomado por pessoa", !/Moinho Torto n[aã]o est[aá] aqui/.test(linha(com)), linha(com));
  const com2 = P("Levo duas moedas para a Ponte das Garças.", { ...RET, lugares });
  t("o nome de lugar com artigo e preposição também não", !/Garças n[aã]o est[aá] aqui/.test(linha(com2)), linha(com2));
  const cid = P("Mando três moedas para Serra Alta.", { ...RET, lugares });
  t("o nome de uma cidade também não", !/Serra Alta n[aã]o est[aá] aqui/.test(linha(cid)), linha(cid));
  const pessoa = P("Dou duas moedas a Taddeo.", { ...RET, lugares });
  t("o portão morde só o necessário: um nome de pessoa que ninguém tem continua «não está aqui»", /Taddeo n[aã]o est[aá] aqui/.test(linha(pessoa)), linha(pessoa));
  const bram = P("Dou duas moedas a Bram.", { ...RET, lugares });
  t("o primeiro nome de alguém que o sistema conhece não vira lugar pelo pedaço («Bram» ≠ «Bram Velho»)", bram.caminho === "nao" && /Bram/.test(linha(bram)), linha(bram));
  t("a cena só leva os lugares quando o retrato os traz (byte a byte sem eles)", !("lugares" in aCenaDoOuvido(RET)) && J(aCenaDoOuvido({ ...RET, lugares }).lugares) === J(lugares));
}

console.log(`\n${ok} ok, ${xx} XX`);
if (xx) process.exit(1);
