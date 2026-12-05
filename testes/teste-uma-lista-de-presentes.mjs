/* ============================================================
   UMA LISTA DE PRESENTES (05/12/2026, Pacote AA do lote da 21.ª, a 26.ª sessão)

   Y5 — quem está aqui tem uma fonte só: a lista que a tela usa para «Em cena»
   (em-cena.js#montarEmCena, lida por quem-esta-aqui.js#osPresentesDaCena). Os
   três leitores — o bloco QUEM ESTÁ EM CENA (cena.js#resumoCenaPrompt), o veto
   dos ausentes (a-ficha-da-cena.js#pautaDosAusentesDaHistoria) e o «aqui estão
   só» da pauta — dão a mesma resposta, e quem a tela mostra nunca é dado como
   ausente. Dois blocos que diziam a mesma lista: um sai (PRESENTES aponta para
   a pauta).
   Y6 — o fato no seu turno (o-fato-no-seu-turno.js): o que muda de mão com a
   prosa no ar não volta no turno seguinte como «fato deste turno».
   E um caso por miúdo (1 a 6).
   ============================================================ */
import fs from "node:fs";
import { osPresentesDaCena, foraDeQuemEsta, UMA_LISTA_DE_PRESENTES } from "../src/quem-esta-aqui.js";
import { resumoCenaPrompt, LUGAR_NAO_E_CENA } from "../src/cena.js";
import { pautaDosAusentesDaHistoria } from "../src/a-ficha-da-cena.js";
import { aBolsaDoFimDoTurno, oRecolhimentoVaiANota, oChaoDaVitoria, O_FATO_NO_SEU_TURNO } from "../src/o-fato-no-seu-turno.js";
import { gerarGeografia } from "../src/geografia.js";
import { osFactosDoTurno, oFeitoDoTurno, FEITO_DO_SISTEMA } from "../src/feito-do-sistema.js";
import { classeNoGenero, aClasseDe, CLASSE_NO_GENERO } from "../src/nomes.js";
import { aCorCabeAgora, A_COR_ESPERA_A_HORA } from "../src/mestria.js";
import { oEnvelopeDoCaminho } from "../src/motor/envelopes-do-turno.js";
import { ENCRUZILHADA } from "../src/estilo.js";
import { A_FRASE_DIANTE_DO_CARTAO } from "../src/o-confronto-da-quest.js";
import { O_ATAQUE_AO_ENCONTRO } from "../src/a-luta-e-a-cena.js";
import { ACHADO_DO_SITIO } from "../src/espolios.js";
import { QUESTS_DO_TURNO } from "../src/motor/quests-do-turno.js";

let n = 0, falhas = 0;
const t = (nome, ok) => { n++; if (ok) console.log("  ok:", nome); else { falhas++; console.log("  FALHA:", nome); } };
const ler = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

const mapa = gerarGeografia("mundo-lista|fantasia");
const A = mapa.cidades[0].nome, B = mapa.cidades[mapa.cidades.length - 1].nome;
const npcs = {
  Varek: { nome: "Varek", papel: "padeiro", local: `Forno Velho, em ${A}`, status: "vivo" },
  "Varek~2": { nome: "Varek Duas-Mãos", papel: "contrabandista", local: B, status: "vivo" },
  Iris: { nome: "Iris", papel: "curandeira", local: A, status: "vivo" },
  Doran: { nome: "Doran", papel: "ferreiro", local: B, status: "vivo" },
};
const pessoa = (nome, x = {}) => ({ tipo: "pessoa", nome, aqui: true, ...x });
const bloco = (s) => String(s || "");
const presentesDe = (lista) => osPresentesDaCena(lista);

console.log("\n[1) a lista da tela: osPresentesDaCena]");
{
  const l = presentesDe([pessoa("Varek", { papel: "quem conta os pães da casa", id: "p:varek" }), pessoa("Bruna", { papel: "a moça do balcão" })]);
  t("quem a tela põe em cena vira presente, com o papel", l.length === 2 && l[0].nome === "Varek" && l[0].papel === "quem conta os pães da casa" && l[0].id === "p:varek");
  t("quem é só da prosa não entra (SO_DA_PROSA)", presentesDe([pessoa("Fulano", { deOnde: "prosa" })]).length === 0);
  t("quem não está aqui não entra", presentesDe([{ tipo: "pessoa", nome: "Longe", aqui: false }]).length === 0);
  t("coisa e lugar não são presentes", presentesDe([{ tipo: "coisa", nome: "Pão", aqui: true }, { tipo: "lugar", nome: "Forno", aqui: true }]).length === 0);
  t("o mesmo id duas vezes é um só", presentesDe([pessoa("Varek", { id: "p:1" }), pessoa("Varek o padeiro", { id: "p:1" })]).length === 1);
  t("o mesmo nome sem id é um só (sem acento conta igual)", presentesDe([pessoa("Íris"), pessoa("Iris")]).length === 1);
  t("papel longo demais não entra (o teto da tabela)", presentesDe([pessoa("Ana", { papel: "x".repeat(UMA_LISTA_DE_PRESENTES.papelLetras + 1) })])[0].papel === "");
  t("lixo dá lista vazia", presentesDe(null).length === 0 && presentesDe("x").length === 0 && presentesDe([null, 3, "a"]).length === 0);
  t("a lista sai congelada", Object.isFrozen(presentesDe([pessoa("Ana")])));
}

console.log("\n[2) quem está nunca é ausente: foraDeQuemEsta]");
{
  const aus = [{ nome: "Varek Duas-Mãos", onde: B, id: "p:varek2" }, { nome: "Doran", onde: B }, { nome: "Iris", onde: "a Feira" }];
  t("o homônimo noutra cidade de quem está à vista não vira veto (pelo primeiro nome)", !foraDeQuemEsta(aus, ["Varek"]).some((a) => a.nome.startsWith("Varek")));
  t("o ausente de verdade continua", foraDeQuemEsta(aus, ["Varek"]).some((a) => a.nome === "Doran"));
  t("pelo id: quem está, com o mesmo id, sai", !foraDeQuemEsta([{ nome: "V. D.", id: "p:x" }], [{ nome: "Alguém", id: "p:x" }]).length);
  t("pelo nome inteiro, sem acento", !foraDeQuemEsta([{ nome: "Íris" }], ["Iris"]).length);
  t("a pessoa do passo noutro sítio da mesma cidade, sem estar na tela, continua ausente", foraDeQuemEsta([{ nome: "Iris", onde: "a Feira" }], ["Varek"]).length === 1);
  t("a pessoa do passo noutra cidade continua ausente", foraDeQuemEsta([{ nome: "Doran", onde: B }], ["Varek", "Iris"]).length === 1);
  t("sem presentes, a lista dos ausentes não muda", foraDeQuemEsta(aus, []).length === aus.length);
  t("lixo não quebra", Array.isArray(foraDeQuemEsta(null, null)) && foraDeQuemEsta([null, { nome: "" }], ["x"]).length === 0);
}

console.log("\n[3) o veto dos ausentes ouve a mesma lista: pautaDosAusentesDaHistoria]");
{
  const aus = [{ nome: "Varek Duas-Mãos", onde: B }, { nome: "Doran", onde: B }];
  const sem = pautaDosAusentesDaHistoria(aus, ["Varek", "Doran"], [], []);
  const com = pautaDosAusentesDaHistoria(aus, ["Varek", "Doran"], [], ["Varek"]);
  t("sem a lista, o homônimo mordia («Varek … está noutro lugar»)", !!sem && /Varek/.test(sem.naoPode[0]));
  t("com a lista, o Varek à vista não é vetado", !!com && !/Varek/.test(com.naoPode[0]));
  t("com a lista, Doran (ausente de verdade) continua vetado", !!com && /Doran/.test(com.naoPode[0]));
  t("quando todos os ausentes estão à vista, não há veto", pautaDosAusentesDaHistoria([{ nome: "Varek", onde: B }], ["Varek"], [], ["Varek"]) === null);
  t("a pessoa do passo AQUI (na tela) não é dada como noutro lugar", pautaDosAusentesDaHistoria([{ nome: "Astrid Sem-Medo", onde: "a Torre", sitio: true }], ["Astrid"], [], [{ nome: "Astrid Sem-Medo" }]) === null);
  t("a pessoa do passo NOUTRO SÍTIO da cidade continua vetada, com o sítio", (() => { const r = pautaDosAusentesDaHistoria([{ nome: "Astrid Sem-Medo", onde: "a Torre", sitio: true }], ["Astrid"], [], ["Varek"]); return !!r && /Astrid/.test(r.naoPode[0]); })());
}

console.log("\n[4) o bloco QUEM ESTÁ EM CENA ouve a mesma lista: resumoCenaPrompt]");
{
  const pres = presentesDe([pessoa("Varek", { papel: "quem conta os pães da casa" }), pessoa("Bruna", { papel: "a moça do balcão" })]);
  const semL = bloco(resumoCenaPrompt(npcs, A, mapa, {}));
  const comL = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: pres }));
  t("sem a lista (o caminho antigo): PRESENTES dizia «ninguém do registro» com o padeiro na tela", /PRESENTES em [^\n]*ninguém do registro/.test(semL));
  t("com a lista: quem a tela mostra está em PRESENTES, do registro ou não", /PRESENTES[^\n]*Varek/.test(comL) && /PRESENTES[^\n]*Bruna \(a moça do balcão\)/.test(comL));
  t("com a lista: quem está aqui sai de NA CIDADE", !/NA CIDADE[^\n]*Varek/.test(comL) && /NA CIDADE[^\n]*Iris/.test(comL));
  t("a lista fecha com «e mais ninguém do registro»", comL.includes(LUGAR_NAO_E_CENA.fecho));
  t("o ausente de outra cidade continua em LONGE", /LONGE[^\n]*Doran/.test(comL));
  const comPauta = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: pres, pauta: "x; aqui estão só: Varek, Bruna; y" }));
  t("dois blocos não dizem a mesma lista: com «aqui estão só» na pauta cobrindo todos, PRESENTES aponta para ela", comPauta.includes(LUGAR_NAO_E_CENA.naPauta) && !/PRESENTES[^\n]*Bruna/.test(comPauta));
  const pautaCurta = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: pres, pauta: "aqui estão só: Varek; y" }));
  t("se a pauta não cobre todos da tela, PRESENTES diz a lista inteira", /PRESENTES[^\n]*Bruna/.test(pautaCurta));
  const pautaCortada = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: pres, pauta: `aqui estão só: Varek, Bruna${LUGAR_NAO_E_CENA.cortada}` }));
  t("se a lista da pauta foi cortada, PRESENTES diz a lista inteira", /PRESENTES[^\n]*Bruna/.test(pautaCortada));
  const luta = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: pres, luta: true }));
  t("na luta: a mesma lista em PRESENTES, e NA CIDADE cala", /PRESENTES[^\n]*Varek/.test(luta) && !/NA CIDADE/.test(luta));
  /* a bancada da 26.ª (L12, Rio escura): «Eira a Silenciosa (passante)» na lista do veto da pauta e, no bloco, em NA CIDADE */
  const comEira = { ...npcs, "Eira a Silenciosa": { nome: "Eira a Silenciosa", papel: "passante", local: A, status: "vivo" } };
  const vetoCortado = `aqui estão só: Greta (comigo), Eira a Silenciosa (passante), quem atende O Cálice${LUGAR_NAO_E_CENA.cortada}`;
  const eira = bloco(resumoCenaPrompt(comEira, A, mapa, { presentes: presentesDe([pessoa("Greta")]), pauta: vetoCortado }));
  t("quem o veto da cena diz que está, do registro, vai a PRESENTES e não a NA CIDADE", /PRESENTES[^\n]*Eira a Silenciosa/.test(eira) && !/NA CIDADE[^\n]*Eira/.test(eira));
  t("o veto pelo nome inteiro: um nome que só aparece dentro de outro não conta", !/PRESENTES[^\n]*Iris/.test(bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: [], pauta: "aqui estão só: Irisalda (passante)" }))));
  t("o nome com vírgula («Ingrid da Foz, o Último Paladino») não se parte", /PRESENTES[^\n]*Ingrid da Foz, o Último Paladino/.test(bloco(resumoCenaPrompt({ Ingrid: { nome: "Ingrid da Foz, o Último Paladino", papel: "paladina", local: A, status: "vivo" } }, A, mapa, { presentes: [], pauta: "aqui estão só: Ingrid da Foz, o Último Paladino, Wren" }))));
  t("sem ninguém e sem registro, nada", resumoCenaPrompt({}, A, mapa, { presentes: [] }) === "");
  const doGrupo = bloco(resumoCenaPrompt({ ...npcs, Quilla: { nome: "Quilla", papel: "caçadora", local: B, status: "vivo" } }, A, mapa, { presentes: pres, comGrupo: [{ nome: "Quilla" }] }));
  t("quem anda com o herói continua em PRESENTES junto com a lista da tela", /PRESENTES[^\n]*Quilla/.test(doGrupo) && /PRESENTES[^\n]*Varek/.test(doGrupo));
}

console.log("\n[5) os três leitores, a mesma resposta, nos cinco lugares]");
{
  /* o mesmo «Em cena» da tela em cidade, sítio (as duas formas do local gravado), estrada, masmorra e luta */
  const lugares = [
    ["cidade", { local: A }],
    ["sítio", { local: "Forno Velho" }],
    ["sítio, em cidade", { local: `Forno Velho, em ${A}` }],
    ["estrada", { estrada: true }],
    ["masmorra", { masmorra: true }],
    ["luta", { luta: true }],
  ];
  for (const [onde, o] of lugares) {
    const tela = presentesDe([pessoa("Varek", { papel: "padeiro" }), pessoa("Tilde", { papel: "a guia" })]);
    const nomes = tela.map((p) => p.nome);
    const veto = pautaDosAusentesDaHistoria([{ nome: "Varek Duas-Mãos", onde: B }, { nome: "Tilde", onde: "a Feira", sitio: true }], ["Varek", "Tilde"], [], tela);
    const cena = bloco(resumoCenaPrompt(npcs, A, mapa, { presentes: tela, luta: !!o.luta }));
    t(`${onde}: quem a tela mostra nunca é vetado, e está em PRESENTES`, veto === null && nomes.every((nm) => new RegExp(`PRESENTES[^\\n]*${nm}`).test(cena)));
  }
}

console.log("\n[6) Y6 · o fato no seu turno]");
{
  const doEnvio = { moedas: 10 }, outro = { moedas: 12 };
  t("o retrato do fim do turno troca o do envio", aBolsaDoFimDoTurno(doEnvio, doEnvio, () => ({ moedas: 17 })).moedas === 17);
  t("se outro envio já guardou o dele, esse fica (o turno seguinte começou)", aBolsaDoFimDoTurno(outro, doEnvio, () => ({ moedas: 17 })) === outro);
  t("sem o retrato do envio, nada muda", aBolsaDoFimDoTurno(outro, null, () => ({ moedas: 1 })) === outro);
  t("o retrato de agora que estoura não troca nada", aBolsaDoFimDoTurno(doEnvio, doEnvio, () => { throw new Error("x"); }) === doEnvio);
  t("o retrato de agora nulo não troca nada", aBolsaDoFimDoTurno(doEnvio, doEnvio, () => null) === doEnvio);
  let lido = false;
  aBolsaDoFimDoTurno(outro, doEnvio, () => { lido = true; return {}; });
  t("o retrato de agora só é lido se for para trocar", lido === false);
  t("recolher sem turno no ar: o envelope vai à nota (fato do próximo envio)", oRecolhimentoVaiANota({ noAr: false, notaPendente: false }) === true);
  t("recolher com a prosa no ar e a nota já levada: fica na linha da tela", oRecolhimentoVaiANota({ noAr: true, notaPendente: false }) === false);
  t("recolher com o desfecho na fila (nota à espera): é fato desse envio", oRecolhimentoVaiANota({ noAr: true, notaPendente: true }) === true);
  t("o chão antes de recolher: a vitória diz o chão inteiro, o mesmo do veto da mão", oChaoDaVitoria({ itens: [{ nome: "Adaga" }, { nome: "Cantil" }] }, [{ nome: "Adaga" }]).length === 2);
  t("o chão depois de recolher (vazio): a vitória cai no que a luta deixou", oChaoDaVitoria({ itens: [] }, [{ nome: "Adaga" }]).length === 1);
  t("chão e espólio de lixo dão lista vazia", oChaoDaVitoria(null, null).length === 0);
  t("os porquês moram na tabela", ["bolsa", "recolhimento", "chao"].every((k) => typeof O_FATO_NO_SEU_TURNO.porque[k] === "string"));
  const app = ler("../src/App.jsx");
  t("a fiação: o retrato da mão do fim do turno corre na fila da sessão, depois do Cronista", /aBolsaDoFimDoTurno\(bolsaDoUltimoEnvioRef\.current, marcaY6/.test(app) && /filaDaSessaoRef\.current = filaDaSessaoRef\.current\.then\(\(\) => Promise\.resolve\(doCronista\)/.test(app));
  t("a fiação: o recolhimento consulta oRecolhimentoVaiANota antes de ir à nota", /if \(vaiANotaY6\) notaRef\.current/.test(app));
}

console.log("\n[7) os miúdos, um caso cada]");
{
  /* 1 · os dias pela régua da tela */
  const c1 = oEnvelopeDoCaminho("chegada", { dias: 1, destino: "Vila Serena" });
  t("miúdo 1: «1 dia de marcha», nunca «1 dias»", /1 dia de marcha/.test(c1) && !/1 dias/.test(c1));
  t("miúdo 1: «3 dias de marcha» continua", /3 dias de marcha/.test(oEnvelopeDoCaminho("chegada", { dias: 3, destino: "Vila Serena" })));
  /* 2 · a conversa pede fala */
  const livro = { pessoas: { "p:loras": { falou: { de: 1, ate: 1, vezes: 1, turno: 4 } } }, lugares: {} };
  const comFala = osFactosDoTurno({ factos: livro, houveFala: true });
  const semFala = osFactosDoTurno({ factos: livro, houveFala: false });
  t("miúdo 2: num turno sem ninguém falando (partir, comprar calado), a conversa não paga", !semFala.some((f) => f.fonte === "conversa"));
  t("miúdo 2: num turno com fala, a conversa paga", comFala.some((f) => f.fonte === "conversa") && (oFeitoDoTurno(comFala, { v: 1, vistos: [], testes: [] }, { dia: 1 }) || {}).fonte === "conversa");
  t("miúdo 2: sem o sinal (replay antigo), como antes", osFactosDoTurno({ factos: livro }).some((f) => f.fonte === "conversa"));
  t("miúdo 2: a regra mora na tabela", FEITO_DO_SISTEMA.fontes.conversa.pede === "fala");
  /* 3 · o sistema não fala de si, e uma vez só */
  const X = ENCRUZILHADA.textos;
  t("miúdo 3: a instrução sai uma vez (o rodapé da mesa cala)", X.rodape.mesa === "" && /Escreva qual destas você escolhe/.test(X.virada.linha));
  t("miúdo 3: nenhum texto do painel fala do mecanismo («marca a carta», «o botão confirma»)", !/marca a carta|botão confirma/.test(`${X.virada.linha} ${X.rodape.mesa} ${X.rodape.telefone}`));
  t("miúdo 3: a linha diante do cartão não fala do cartão nem do dado", !/cartão|dado|preço/i.test(A_FRASE_DIANTE_DO_CARTAO.marcada) && !/cartão|dado|preço/i.test(O_ATAQUE_AO_ENCONTRO.linha));
  /* 4 · gênero */
  t("miúdo 4: «Caçador» para ela é «Caçadora», em qualquer grafia do gênero", ["mulher", "fem", "ela", "Feminino"].every((g) => classeNoGenero("Caçador", g) === "Caçadora"));
  t("miúdo 4: aClasseDe junta classe e subclasse no gênero (genero, senão sexo)", aClasseDe({ classe: "Caçador", subclasse: "Arqueiro", sexo: "fem" }) === "Caçadora · Arqueira" && aClasseDe({ classe: "Caçador", genero: "homem" }) === "Caçador");
  t("miúdo 4: as grafias do feminino moram na tabela", CLASSE_NO_GENERO.feminino.includes("ela"));
  t("miúdo 4: o veto do morto na luta não tem gênero", !/tratad[oa]|viv[oa]\b/.test(QUESTS_DO_TURNO.mortoNaLuta));
  const app = ler("../src/App.jsx");
  t("miúdo 4: o painel do grupo e o registro do companheiro dizem a classe por aClasseDe", /papel: aClasseDe\(g\) \|\| g\.conceito/.test(app) && /papel: aClasseDe\(comp\) \|\| "companheiro"/.test(app));
  /* 5 · PT-PT que sobrou nos achados */
  const textos = JSON.stringify(ACHADO_DO_SITIO);
  t("miúdo 5: «morreu devendo», nunca «morreu a dever»", textos.includes("morreu devendo") && !textos.includes("morreu a dever"));
  const ptpt = textos.match(/\b(morreu|estava|está|ficou|fica|anda|continua|ficaram)\s+a\s+[a-zçãéí]+(ar|er|ir)\b/g) || [];
  t("miúdo 5: nenhum achado com «a + infinitivo» (o varredor curto)", ptpt.length === 0);
  /* 6 · a cor espera a hora */
  t("miúdo 6: com luta aberta, envelope de cor não entra", aCorCabeAgora({ luta: true }) === false);
  t("miúdo 6: com confronto aberto, envelope de cor não entra", aCorCabeAgora({ confronto: true }) === false);
  t("miúdo 6: sem nenhum dos dois, entra", aCorCabeAgora({}) === true && aCorCabeAgora(null) === true);
  t("miúdo 6: a régua mora na tabela", A_COR_ESPERA_A_HORA.seguramEm.includes("luta") && A_COR_ESPERA_A_HORA.seguramEm.includes("confronto"));
  t("miúdo 6: a fiação — o fio da memória e a onda do compasso ouvem a régua", /aCorCabeAgora\(\{ luta: !!combateRef\.current, confronto: !!encontroPendenteRef\.current \}\)/.test(app) && /encontroAberto: !!encontroPendenteRef\.current/.test(app));
}

console.log(`\n${n - falhas}/${n} casos`);
if (falhas) process.exit(1);
