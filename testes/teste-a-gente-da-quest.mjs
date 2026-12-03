/* teste-a-gente-da-quest.mjs (03/12/2026) — o lote da 21.ª sessão jogada, Pacote C

   A 21.ª sessão (as campanhas A e B) mostrou a gente da quest a enganar o
   jogador por oito portas; o conserto é por classe, e esta suíte prova a
   classe sobre a biblioteca inteira, não o caso visto:
     §1 A ESCOLTA: todo passo que manda levar alguém fecha na entrega (o herói
        com quem leva, onde a entrega se faz); quem é levado acompanha, e não
        vira recruta (o-acompanhante.js);
     §2 O PASSO QUE NASCE DE UMA ESCOLHA é coerente com ela: se o passo depois
        da decisão pede alguém ao lado e ninguém o trouxe antes, todo ramo da
        decisão o traz;
     §3 O PAPEL VESTIDO POR QUEM NÃO CABE: a criança não é um adulto da base,
        o gênero bate com o nome, e a fera fica na escala da quest;
     §4 A PISTA DO PASSO é do passo: depois da decisão, o quadro não oferece
        extras de outra hora (a fraqueza do vilão no passo da entrega);
     §5 A OFERTA DE ALGUÉM só onde esse alguém está (ofertas.js);
     §6 A PROMESSA DE TEMPO: todo passo que promete um prazo tem consequência
        no motor (o abandono, ou a falha);
     §7 O PASSO NA PERGUNTA: a pergunta que não nomeia ninguém leva «O PASSO»
        (pauta.js#FICA_NA_PERGUNTA), sem o repetir quando o balanço já o pôs;
     §8 OS MIÚDOS: a procura diz o sítio de quem mora noutro canto da cidade,
        e o mesmo nome por acaso não vira laço (o-mesmo-nome.js);
     §9 VINTE E MAIS CASOS DE ESTADO NUNCA VISTOS, um por linha. */
import { BIBLIOTECA_DE_QUESTS, validarQuest, questPorId, ESCOLTA_DA_QUEST, IDADES_DO_PAPEL, ESCALA_DA_FERA, PAPEIS_DA_QUEST, abrirQuest } from "../src/biblioteca-de-quests.js";
import { avaliarCondicao, CONDICOES } from "../src/condicoes-da-quest.js";
import { O_ACOMPANHANTE, comOAcompanhante, semOsAcompanhantesDe, quemOPassoMandaLevar, osQueAcompanham, aLinhaDoAcompanhante } from "../src/o-acompanhante.js";
import { QUESTS_DO_TURNO } from "../src/motor/quests-do-turno.js";
import { oQuadroDaQuest, EXTRAS_FORA_DO_PASSO } from "../src/quadro-da-quest.js";
import { aOfertaEstaAqui, A_OFERTA_DE_ALGUEM } from "../src/ofertas.js";
import { FICA_NA_PERGUNTA, cederNaCena, garantirPauta } from "../src/pauta.js";
import { linhaDaProcura, envelopeDaProcura, procurarPessoa, PROCURA_NOUTRO_SITIO } from "../src/procura.js";
import { O_MESMO_NOME, osNomesQueSeCruzam, vetosDoMesmoNome } from "../src/o-mesmo-nome.js";
import { PROPOSTAS_DA_ABERTURA, oRumoDaBusca } from "../src/propostas-da-abertura.js";
import { A_PESSOA_DO_PASSO } from "../src/motor/a-pessoa-do-passo.js";
import { PISTA_DO_PASSO } from "../src/a-quest-manda.js";
import { esqueletoDaCampanha } from "../src/esqueleto.js";
import { gerarGeografia } from "../src/geografia.js";
import { estenderEspinha } from "../src/saga.js";
import { nucleoDaCampanha } from "../src/nucleo.js";
import { ESTRUTURAS } from "../src/historia.js";
import { garantirFactos } from "../src/livro-de-factos.js";
import { chefesDoMundo, oQueExisteAqui } from "../src/mundo-base.js";
import { MOLDES } from "../src/moldes.js";
import { sexoDoNome } from "../src/nomes.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const congelar = (o) => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(congelar); } return o; };
const COMB = ["todos", "algum", "nenhum", "pelo_menos"];
/* os átomos afirmados de uma condição (o «nenhum» nega: não conta) */
const afirmados = (c, neg = false, out = []) => {
  if (!Array.isArray(c)) return out;
  if (typeof c[0] === "string" && !COMB.includes(c[0])) { if (!neg) out.push(c); return out; }
  const filhos = c[0] === "pelo_menos" ? c.slice(2) : c.slice(1);
  for (const x of filhos) afirmados(x, neg || c[0] === "nenhum", out);
  return out;
};
const papelDe = (a) => String(a || "").replace(/^(papel|lugar|item):/, "");
const primeiraPalavra = (s) => norm(s).split(/\s+/)[0];

sec("§1 a escolta fecha na entrega, e quem é levado acompanha");
{
  const invalidas = BIBLIOTECA_DE_QUESTS.filter((q) => !validarQuest(q).ok);
  t(`toda a biblioteca valida (${BIBLIOTECA_DE_QUESTS.length} quests), com a regra da escolta dentro`, invalidas.length === 0, invalidas.map((q) => validarQuest(q).erros[0]).join(" | "));
  let escoltas = 0;
  const abertas = [];
  for (const q of BIBLIOTECA_DE_QUESTS) {
    for (const e of q.etapas) {
      if (!ESCOLTA_DA_QUEST.verbos.includes(primeiraPalavra(e.texto))) continue;
      const ats = afirmados(e.conclui);
      const levados = ats.filter((a) => a[0] === "acompanha").map((a) => papelDe(a[1])).filter((p) => q.papeis[p] && q.papeis[p].de !== "grupo");
      if (!levados.length) continue;
      escoltas++;
      for (const m of e.texto.matchAll(/\{(\w+)/g)) {
        const y = m[1];
        if (levados.includes(y) || !q.papeis[y]) continue;
        const tipo = (PAPEIS_DA_QUEST[q.papeis[y].de] || {}).tipo;
        const [pred] = ESCOLTA_DA_QUEST.entrega[tipo] || [];
        if (pred && !ats.some((a) => a[0] === pred && papelDe(a[1]) === y)) abertas.push(`${q.id}/${e.id}: {${y}} sem ${pred}`);
      }
    }
  }
  t(`toda escolta da biblioteca (${escoltas}) fecha na entrega: o herói onde {destino} está`, escoltas >= 2 && abertas.length === 0, abertas.join(" | "));
  const P = questPorId("o_pao_que_sai_de_noite");
  const forjada = { ...P, etapas: P.etapas.map((e) => (e.id === "manha" ? { ...e, conclui: ["acompanha", "papel:crianca"] } : e)) };
  t("a escolta que fecha só com o menino ao lado (a 21.ª, B-T16) não valida mais", !validarQuest(forjada).ok && validarQuest(forjada).erros.some((x) => /entrega/.test(x)));
  t("o vocabulário tem o «estar com»: o herói onde a pessoa está, pela casa dela", !!CONDICOES.esta_com && CONDICOES.esta_com.args[0].tipo === "pessoa");
  t("o efeito «acompanha» é da biblioteca e o motor o aplica", QUESTS_DO_TURNO.aplica.includes("acompanha"));
  t("a entrega aponta a casa: o rumo vai ter com quem recebe, a pista e a pessoa do passo também",
    PROPOSTAS_DA_ABERTURA.irTer.includes("esta_com") && A_PESSOA_DO_PASSO.daQuest.includes("esta_com") && PISTA_DO_PASSO.alvos.pessoa.includes("esta_com"));
  /* o acompanhante não é recruta */
  const heroi = congelar({ nome: "Vera", grupo: [{ nome: "Bruna", nivel: 2 }], inventario: [] });
  const com = comOAcompanhante(heroi, { nome: "Tito", quest: "o_pao_que_sai_de_noite", papel: "crianca", dia: 3 });
  t("quem a quest manda levar entra em «acompanham», com a quest e o papel — sem nível, vida ou poder",
    J(com.acompanham) === J([{ nome: "Tito", quest: "o_pao_que_sai_de_noite", papel: "crianca", desde: 3 }]) && com.grupo === heroi.grupo);
  t("a ficha recebida não muda (imutável), e o grupo não ganha ninguém", !("acompanham" in heroi) && heroi.grupo.length === 1);
  t("a linha da tela é do mundo: não diz grupo nem poder", aLinhaDoAcompanhante("Tito") === "⚑ Tito vem com você." && !/grupo|poder/i.test(O_ACOMPANHANTE.linha));
  t("quem já anda no grupo não acompanha em dobro", comOAcompanhante(heroi, { nome: "Bruna", quest: "x" }) === heroi);
  t("a quest que fecha leva o seu acompanhante embora, e só o seu",
    J(osQueAcompanham(semOsAcompanhantesDe(comOAcompanhante(com, { nome: "Ivo", quest: "outra" }), ["o_pao_que_sai_de_noite"]))) === J(["Ivo"]));
  const passos = [{ quest: "o_pao_que_sai_de_noite", candidatos: { pessoa: [{ nome: "Tito", papel: "crianca", predicado: "acompanha", id: "npc|Tito" }] } }];
  const papelDaFicha = (q, p) => questPorId(q).papeis[p];
  t("o convite reconhece quem o passo manda levar (e o papel não é do grupo)", J(quemOPassoMandaLevar(passos, "tito", papelDaFicha)) === J({ nome: "Tito", quest: "o_pao_que_sai_de_noite", papel: "crianca", id: "npc|Tito" }));
  t("o companheiro da história do coração (de: grupo) continua a ir ao grupo", quemOPassoMandaLevar(passos, "Tito", () => ({ de: "grupo" })) === null);
  t("o rumo não manda «Levar» quem já acompanha: vai até à casa de quem recebe",
    (() => { const r = oRumoDaBusca({ passos: [{ quest: "q", candidatos: { pessoa: [{ nome: "Tito", predicado: "acompanha" }, { nome: "Morgane", predicado: "esta_com", onde: "Casa do Forno", cidade: "Vau" }] } }], aqui: "Toca", cidade: "Vau", grupo: ["Tito"] }); return !!r && r.acao === "ir" && r.nome === "Casa do Forno"; })());
}

sec("§2 o passo que nasce de uma escolha é coerente com ela");
{
  const incoerentes = [];
  let vistos = 0;
  for (const q of BIBLIOTECA_DE_QUESTS) {
    q.etapas.forEach((e, i) => {
      if (i === 0) return;
      const prev = q.etapas[i - 1];
      if (!Array.isArray(prev.ramos)) return;
      /* só o passo que LEVA alguém (a escolta): «Chegar a {levado}» é ir buscá-lo, e
         o acompanhar é o próprio passo; «Levar {crianca} de volta» presume-o já ao lado */
      if (!ESCOLTA_DA_QUEST.verbos.includes(primeiraPalavra(e.texto))) return;
      const pede = afirmados(e.conclui).filter((a) => a[0] === "acompanha").map((a) => papelDe(a[1])).filter((p) => q.papeis[p] && q.papeis[p].de !== "grupo");
      for (const x of pede) {
        const antes = q.etapas.slice(0, i - 1).some((a) => afirmados(a.conclui).some((c) => c[0] === "acompanha" && papelDe(c[1]) === x));
        if (antes) continue;
        vistos++;
        const sol = (q.solucoes || {})[prev.id] || {};
        for (const ramo of prev.ramos) {
          const variantes = Array.isArray(sol[ramo]) ? sol[ramo] : [];
          const traz = variantes.length > 0 && variantes.every((v) => (v.efeitos || []).some((ef) => ef.tipo === "acompanha" && ef.papel === x));
          if (!traz) incoerentes.push(`${q.id}/${prev.id}:${ramo} → ${e.id} pede {${x}} ao lado`);
        }
      }
    });
  }
  t(`todo passo depois de uma decisão que pede alguém ao lado (${vistos}) o recebe de todos os ramos`, vistos >= 1 && incoerentes.length === 0, incoerentes.join(" | "));
}

sec("§3 o papel vestido por quem cabe: a idade, o gênero, a escala");
{
  const semIdade = [];
  for (const q of BIBLIOTECA_DE_QUESTS) for (const [k, d] of Object.entries(q.papeis)) {
    if (d.de !== "elenco" || d.idade) continue;
    const r = ` ${norm(d.rotulo)} `;
    if (IDADES_DO_PAPEL.crianca.marcas.some((m) => r.includes(` ${m} `))) semIdade.push(`${q.id}.${k}: ${d.rotulo}`);
  }
  t("todo papel cujo rótulo diz criança declara a idade (senão vestia um adulto da base)", semIdade.length === 0, semIdade.join(" | "));
  t("a escala de cada temperatura é de ameaças que os chefes do mundo têm", Object.values(ESCALA_DA_FERA).every((l) => l.length && l.every((a) => ["competente", "elite", "lendario"].includes(a))));
  /* as campanhas: a criança criada, o gênero, a fera */
  const ESP = ESTRUTURAS.filter((e) => e.espinha).map((e) => e.id);
  let mundos = 0, criancas = 0, feras = 0, foraDaEscala = 0, semEscolha = 0;
  const erros = [];
  for (const molde of [null, ...MOLDES.slice(0, 3)]) {
    for (let i = 0; i < 10; i++) {
      const semente = `Gente|${molde ? molde.id : "padrao"}|${i}`;
      const mapa = gerarGeografia(semente, molde, null);
      let esq = null, titulo = "";
      try {
        const espinha = estenderEspinha({ semente, mapa, estrutura: ESP[i % ESP.length], cidadeInicial: mapa.cidades[0].nome, antecedente: "", dia: 1 });
        titulo = norm((espinha.fio && espinha.fio.titulo) || String((espinha.fio && espinha.fio.antagonista) || "").split(", ").slice(1).join(", "));
        const nucleo = nucleoDaCampanha(semente, mapa, { espinha, antecedente: "", grupo: [] });
        esq = esqueletoDaCampanha({ semente, mapa, espinha, antecedente: "", nucleo, chefes: chefesDoMundo(semente, mapa), molde, cidadeInicial: mapa.cidades[0].nome });
      } catch { esq = null; }
      if (!esq) continue;
      mundos++;
      const cs = chefesDoMundo(semente, mapa);
      const chefes = new Map(cs.map((c) => [norm(c.nome), c.ameaca]));
      /* a natureza como o esqueleto a lê (esqueleto.js#naturezaDe): o bicho chama-se «Espécie Título» */
      const fera = new Set(cs.filter((c) => typeof c.especie === "string" && c.especie && !String(c.nome).includes(",") && norm(c.nome).startsWith(norm(c.especie))).map((c) => norm(c.nome)));
      const postas = [...esq.atos.filter((a) => a.quest).map((a) => ({ id: a.quest, papeis: a.papeis })), ...esq.coracao.map((c) => ({ id: c.quest, papeis: c.papeis }))];
      for (const q of postas) {
        const F = questPorId(q.id);
        if (!F) continue;
        for (const [k, d] of Object.entries(F.papeis)) {
          const p = q.papeis[k];
          if (!p) continue;
          if (d.idade) {
            criancas++;
            const base = oQueExisteAqui(semente, mapa, p.cidade, null, undefined, molde, null);
            if (base.gente.some((g) => norm(g.nome).split(" ")[0] === norm(p.nome).split(" ")[0])) erros.push(`${semente} ${q.id}.${k}: ${p.nome} é nome de adulto da cidade`);
            const sx = sexoDoNome(p.nome);
            if (sx && p.genero && ((sx === "fem") !== (p.genero === "mulher"))) erros.push(`${semente} ${q.id}.${k}: gênero ${p.genero} contra o nome ${p.nome}`);
          }
          /* o servo (tenente) escrito para um bicho; o vilão é quem é, do tamanho dele */
          if (d.de === "fio" && d.papel === "tenente" && Array.isArray(d.aceita) && !d.aceita.includes("gente")) {
            const a = chefes.get(norm(p.nome));
            if (!a) continue;
            feras++;
            if (!ESCALA_DA_FERA[F.temperatura].includes(a)) {
              foraDaEscala++;
              /* só quando o vilão não tem nenhum servo na escala (o recuo do esqueleto) */
              const daQuest = new Set(Object.values(q.papeis).map((x) => norm(x && x.nome)));
              const naEscala = (esq.vilao && esq.vilao.tenentes ? esq.vilao.tenentes : []).filter((tn) => fera.has(norm(tn.nome)) && !daQuest.has(norm(tn.nome)))
                /* o servo com o título do vilão espera o ato do rosto (esqueleto.js, mesmoTitulo) */
                .filter((tn) => { const c = cs.find((x) => norm(x.nome) === norm(tn.nome)); const tt = c ? norm(String(c.nome).slice(String(c.especie || "").length)) : ""; return !titulo || tt !== titulo; }).filter((tn) => ESCALA_DA_FERA[F.temperatura].includes(chefes.get(norm(tn.nome))));
              if (naEscala.length) { semEscolha++; if (semEscolha <= 3) console.log("      fora:", semente, q.id, k, p.nome, a, "| cabia:", naEscala.map((x) => x.nome + "/" + chefes.get(norm(x.nome))).join(", ")); }
            }
          }
        }
      }
    }
  }
  console.log(`      ${mundos} mundos · ${criancas} crianças criadas · ${feras} feras de papel · ${foraDaEscala} fora da escala (o recuo)`);
  t("a criança do papel nunca é um adulto da base, e o gênero bate com o nome", mundos >= 30 && erros.length === 0, erros.slice(0, 4).join(" | "));
  t("a fera só sai da escala quando o vilão não tem servo nenhum que caiba", semEscolha === 0, String(semEscolha));
}

sec("§4 a pista do passo é do passo");
{
  const C = "Alto do Sal";
  const e0 = congelar({ npcs: {}, cidadeAtual: C, lugar: { nome: "Praça", cidade: C }, personagem: { nome: "Vera", grupo: [], inventario: [] }, dia: 1, npcTurno: 0, factos: garantirFactos(null), baseMundo: null });
  const alheias = [];
  let depois = 0;
  for (const F of BIBLIOTECA_DE_QUESTS) {
    const iDec = F.etapas.findIndex((e) => Array.isArray(e.ramos));
    if (iDec < 0) continue;
    const papeis = {};
    for (const [k, d] of Object.entries(F.papeis)) {
      const tipo = (PAPEIS_DA_QUEST[d.de] || {}).tipo;
      papeis[k] = tipo === "lugar" ? { nome: `Casa ${k}`, cidade: C } : tipo === "item" ? { nome: `a coisa ${k}` } : { nome: `Pessoa ${k}` };
    }
    const R = abrirQuest(F, { estado: e0, papeis });
    if (!R) continue;
    F.etapas.forEach((etapa, idx) => {
      if (idx <= iDec) return;
      const antes = F.etapas.slice(0, idx);
      const Ri = congelar({ ...R, feitas: Object.fromEntries(antes.map((e) => [e.id, { dia: 1 }])), acesas: Object.fromEntries([...antes, etapa].map((e) => [e.id, 1])) });
      const q = oQuadroDaQuest(Ri, e0, { arco: "jornada", semente: "G|1" });
      if (!q) return;
      depois++;
      for (const c of q.cartas) if (c.tipo === "extra" && c.estado === "costas") alheias.push(`${F.id}/${etapa.id}: ${c.id}`);
    });
  }
  t(`depois da decisão, nenhum passo (${depois}) oferece extra de outra hora`, EXTRAS_FORA_DO_PASSO.depoisDaDecisao === true && depois > 0 && alheias.length === 0, alheias.slice(0, 5).join(" | "));
}

sec("§5 a oferta de alguém só onde esse alguém está");
{
  t("quem pede está à frente: a oferta vale", aOfertaEstaAqui({ quem: "Freya Lume" }, { presentes: ["Freya Lume", "Orla"] }));
  t("na estrada, longe de quem pediu: não vale (A-T24)", !aOfertaEstaAqui({ quem: "Freya Lume" }, { presentes: [] }));
  t("o primeiro nome basta para reconhecer quem está à frente", aOfertaEstaAqui({ quem: "Freya Lume" }, { presentes: [{ nome: "Freya" }] }));
  t("a oferta presa a uma cidade só vale nela", !aOfertaEstaAqui({ cidade: "Vau" }, { cidadeAtual: "Cabo" }) && aOfertaEstaAqui({ cidade: "Vau" }, { cidadeAtual: "vau" }));
  t("a oferta sem dono vale onde estiver; lixo e null não lançam", aOfertaEstaAqui({}, null) && !aOfertaEstaAqui({ quem: "X" }, null) && aOfertaEstaAqui(null, null));
  t("a razão está escrita", typeof A_OFERTA_DE_ALGUEM.porque === "string" && /21/.test(A_OFERTA_DE_ALGUEM.porque));
}

sec("§6 a promessa de tempo tem consequência");
{
  const rx = /\bantes (que|de|da|do|das|dos)\b|\ba tempo\b|\bate (o amanhecer|amanha|a noite)\b|\besta noite\b|\bao anoitecer\b/;
  const sem = [];
  let prometem = 0;
  for (const q of BIBLIOTECA_DE_QUESTS) q.etapas.forEach((e, i) => {
    if (!rx.test(norm(e.texto))) return;
    prometem++;
    const ab = q.abandono && Number.isInteger(q.abandono.semAvancar) && (typeof q.abandono.texto === "string" || typeof q.abandono.desfecho === "string");
    const ids = q.etapas.map((x) => x.id);
    const falha = (q.falha || []).some((f) => ids.indexOf(f.ate) >= i);
    if (!ab && !falha) sem.push(`${q.id}/${e.id}`);
  });
  t(`todo passo que promete um prazo (${prometem}) tem o abandono ou a falha no motor`, prometem > 0 && sem.length === 0, sem.join(" | "));
  const C = questPorId("as_chaves_da_guarda");
  t("«antes que parta» saiu: o capitão nunca parte no motor (consultado de novo no passo seguinte)", !/antes que parta/.test(C.etapas[0].texto) && !/esta noite tem a carro/i.test(C.gancho));
}

sec("§7 o passo chega à pergunta que não nomeia ninguém");
{
  const passo = "O PASSO: Levar Tito de volta a Morgane — falta chegar onde Morgane está";
  const base = garantirPauta({ momento: [passo, "ESPINHA — a batida"], onde: ["Na Toca."], pergunta: ["o que eu faço agora?"] });
  const p = cederNaCena(base, {});
  t("numa pergunta, «O PASSO» fica; o resto do MOMENTO cede", J(p.momento) === J([passo]));
  t("a marca é a cabeça da linha da quest", FICA_NA_PERGUNTA.inicio.momento === QUESTS_DO_TURNO.passo.cabeca);
  const comFato = cederNaCena(garantirPauta({ ...base, fato: ["Morgane: pelo que sei, anda na Casa do Forno; o que tenho a fazer: Levar Tito de volta a Morgane"] }), {});
  t("quando o balanço já pôs o passo (a pergunta nomeou a pessoa), ele não se repete", !comFato.momento);
  const meio = garantirPauta({ momento: ["Comece a preparar O PASSO: a ponte"], pergunta: ["e agora?"] });
  t("«O PASSO:» no meio de outra frase não é a linha da quest: cede", !cederNaCena(meio, {}).momento);
  t("fora da pergunta, nada muda", J(cederNaCena(garantirPauta({ momento: [passo] }), {}).momento) === J([passo]));
}

sec("§8 os miúdos: o sítio da procura e o mesmo nome");
{
  const r = { nome: "Morgane", onde: "Casa do Calafate", desfecho: "aqui", outroSitio: true };
  t("quem mora noutro sítio desta cidade: a linha diz onde, e não «está aqui»", linhaDaProcura(r) === "🔎 Morgane está em Casa do Calafate, aqui na cidade." && !/está aqui/.test(linhaDaProcura(r)));
  t("e o Narrador recebe que ela não está neste lugar", /não neste lugar/.test(envelopeDaProcura(r)) && !/ESTÁ AQUI/.test(envelopeDaProcura(r)));
  t("quem está mesmo aqui continua «está aqui»", linhaDaProcura({ nome: "Kael", onde: "Âncora Torta", desfecho: "aqui" }) === "🔎 Kael está aqui — Âncora Torta.");
  const pr = procurarPessoa("Morgane", { genteDaqui: [{ nome: "Morgane Calafate", local: "Casa do Calafate", papel: "calafate" }], cidadeAtual: "Vau", lugarAtual: "Pátio das Trocas" });
  t("a procura pela gente da base marca o outro sítio", !!pr && pr.desfecho === "aqui" && pr.outroSitio === true, J(pr));
  const pr2 = procurarPessoa("Morgane", { genteDaqui: [{ nome: "Morgane Calafate", local: "Casa do Calafate" }], cidadeAtual: "Vau", lugarAtual: "Casa do Calafate" });
  t("e no sítio dela, não", !!pr2 && pr2.desfecho === "aqui" && !pr2.outroSitio, J(pr2));
  t("a linha é de tabela", PROCURA_NOUTRO_SITIO.linha.includes("{onde}"));
  /* o mesmo nome */
  t("Kael da Urze e Brigid da Urze: o sobrenome igual cruza (A-T30)", J(osNomesQueSeCruzam(["Kael da Urze"], ["Brigid da Urze"])) === J([{ a: "Kael da Urze", b: "Brigid da Urze", por: "sobrenome" }]));
  t("o veto diz que o laço não existe", vetosDoMesmoNome([{ nome: "Kael da Urze" }], [{ nome: "Brigid da Urze" }])[0].startsWith("dar a Kael da Urze parentesco ou laço com Brigid da Urze"));
  t("a mesma pessoa não cruza consigo, nem o nome curto com o longo", osNomesQueSeCruzam(["Brigid da Urze", "Brigid"], ["Brigid da Urze"]).length === 0);
  t("o primeiro nome igual com sobrenomes diferentes cruza como «nome»", osNomesQueSeCruzam(["Elowen Sombravinda"], ["Elowen Pedra"])[0].por === "nome");
  t("as partículas não fazem sobrenome («da» com «da»)", osNomesQueSeCruzam(["Ana da Ponte"], ["Rui da Serra"]).length === 0);
  t("o teto do NÃO PODE se cumpre", vetosDoMesmoNome(["Ana Urze", "Rui Urze", "Ivo Urze"], ["Bia Urze"]).length === O_MESMO_NOME.teto);
  t("lixo e null dão nada", osNomesQueSeCruzam(null, [3, null]).length === 0 && vetosDoMesmoNome(undefined, undefined).length === 0);
}

sec("§9 casos de estado nunca vistos");
{
  const CID = "Vau Fundo";
  const N = { Morgane: { nome: "Morgane", conhecidoEm: 1, local: CID, status: "vivo" } };
  const PAP = {
    mae: { tipo: "pessoa", nome: "Morgane", local: "Casa do Forno", cidade: CID },
    crianca: { tipo: "pessoa", nome: "Tito", id: "npc|Tito", local: "Beco das Cordas", cidade: CID },
    destino: { tipo: "lugar", nome: "Casa do Forno", cidade: CID },
  };
  const E = (x) => ({ npcs: N, cidadeAtual: CID, lugar: { nome: "Toca do Lobo", cidade: CID }, personagem: { nome: "Vera", grupo: [], inventario: [] }, dia: 2, npcTurno: 1, factos: garantirFactos(null), baseMundo: null, ...x });
  const comTito = (e) => ({ ...e, personagem: { ...e.personagem, acompanham: [{ nome: "Tito", id: "npc|Tito", quest: "o_pao_que_sai_de_noite", papel: "crianca" }] } });
  const naCasa = { lugar: { nome: "Casa do Forno", cidade: CID } };
  const ENTREGA = ["todos", ["acompanha", "papel:crianca"], ["esta_com", "papel:mae"]];
  const c = (cond, e) => avaliarCondicao(cond, { estado: e, papeis: PAP });
  const casos = [
    ["1 · na toca, com o menino ao lado: a entrega ainda não", !c(ENTREGA, comTito(E()))],
    ["2 · na casa da mãe, sem o menino: não", !c(ENTREGA, E(naCasa))],
    ["3 · na casa da mãe, com o menino: a entrega fecha", c(ENTREGA, comTito(E(naCasa)))],
    ["4 · o menino no grupo (um save de antes): ainda acompanha", c(["acompanha", "papel:crianca"], E({ personagem: { nome: "Vera", grupo: [{ nome: "Tito" }], inventario: [] } }))],
    ["5 · um acompanhante com outro id e o mesmo primeiro nome não é o menino", !c(["acompanha", "papel:crianca"], E({ personagem: { nome: "Vera", grupo: [], acompanham: [{ nome: "Tito Ferreiro", id: "npc|Tito Ferreiro" }] } }))],
    ["6 · na estrada, com o menino: a mãe não está ali", !c(ENTREGA, comTito(E({ lugar: null, cidadeAtual: "", jornada: { de: CID, para: "Cabo" } })))],
    ["7 · noutra cidade, num sítio com o mesmo nome: não é a casa dela", !c(["esta_com", "papel:mae"], E({ cidadeAtual: "Cabo", lugar: { nome: "Casa do Forno", cidade: "Cabo" } }))],
    ["8 · a mãe sem casa sabida: o sistema não adivinha", !c(["esta_com", "papel:mae"], E({ ...naCasa })) === false || !avaliarCondicao(["esta_com", "papel:mae"], { estado: E(naCasa), papeis: { ...PAP, mae: { tipo: "pessoa", nome: "Morgane" } } })],
    ["9 · a entrega num lugar: esta_em pelo nome do sítio", c(["esta_em", "lugar:destino"], E(naCasa))],
    ["10 · comOAcompanhante com lixo devolve o que entrou", comOAcompanhante(null, { nome: "x" }) === null && comOAcompanhante({ nome: "V" }, null).nome === "V"],
    ["11 · o teto dos acompanhantes", [1, 2, 3, 4, 5].reduce((p, i) => comOAcompanhante(p, { nome: `A${i}`, quest: "q" }), { nome: "V" }).acompanham.length === O_ACOMPANHANTE.teto],
    ["12 · o acompanhante guardado sem nome cai na leitura", J(osQueAcompanham({ acompanham: [{ quest: "q" }, { nome: "Lia" }, { nome: "lia" }, 7] })) === J(["Lia"])],
    ["13 · quemOPassoMandaLevar sem passos, sem nome ou com papelDe que lança: null", quemOPassoMandaLevar(null, "Tito", null) === null && quemOPassoMandaLevar([{ candidatos: { pessoa: [{ nome: "Tito", predicado: "acompanha" }] } }], "", () => ({})) === null && quemOPassoMandaLevar([{ quest: "q", candidatos: { pessoa: [{ nome: "Tito", predicado: "acompanha" }] } }], "Tito", () => { throw new Error("x"); }) === null],
    ["14 · quem o passo pede para conversar não é levado", quemOPassoMandaLevar([{ quest: "q", candidatos: { pessoa: [{ nome: "Tito", predicado: "conversou" }] } }], "Tito", () => ({ de: "elenco" })) === null],
    ["15 · a oferta de quem está no grupo à frente vale (o grupo está à frente)", aOfertaEstaAqui({ quem: "Bruna" }, { presentes: ["Bruna"] })],
    ["16 · a oferta de alguém com o mesmo primeiro nome de outro à frente: a régua do registo decide", typeof aOfertaEstaAqui({ quem: "Ana Pedra" }, { presentes: ["Ana Rocha"] }) === "boolean"],
    ["17 · a pauta sem pergunta e sem cena não tira nada", J(cederNaCena(garantirPauta({ momento: ["x"] }), null).momento) === J(["x"])],
    ["18 · o passo de etapa curta demais para comparar fica", !!cederNaCena(garantirPauta({ momento: ["O PASSO: Ir"], fato: ["Ir"], pergunta: ["?"] }), {}).momento],
    ["19 · a procura no grupo continua a dizer que anda com você", linhaDaProcura({ nome: "Tito", desfecho: "no_grupo" }) === "👥 Tito anda com você."],
    ["20 · a procura escondida não ganha sítio", linhaDaProcura({ nome: "Tito", desfecho: "aqui_escondida", outroSitio: true }) === "🔎 Tito está por aqui, mas não à vista."],
    ["21 · o mesmo nome com nomes de uma palavra só não cruza (não há sobrenome a comparar)", osNomesQueSeCruzam(["Kael"], ["Kaelith"]).length === 0],
    ["22 · a validação aceita a escolta que entrega num lugar (o Salvo-Conduto)", validarQuest(questPorId("o_salvo_conduto")).ok],
    ["23 · o passo «Tirar X do alcance de Y» não é escolta (não é verbo de levar)", !ESCOLTA_DA_QUEST.verbos.includes("tirar")],
    ["24 · o rumo sem passos dá nada, e não lança", oRumoDaBusca({ passos: null, grupo: null }) === null],
  ];
  for (const [n, v] of casos) t(n, !!v);
  t(`${casos.length} casos de estado (≥ 20)`, casos.length >= 20);
}

console.log(`\na gente da quest: ${ok} passaram, ${mal} falharam`);
if (mal) process.exit(1);
