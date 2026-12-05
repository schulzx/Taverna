/* QUEM ACOMPANHA ANDA JUNTO (03/12/2026, Pacote L do lote da 21.ª — a 23.ª sessão jogada)

   A 23.ª levou a Hilda numa escolta pela primeira vez, e o sistema a perdeu de
   quatro jeitos: a ficha dizia que ela vinha, o balanço dizia «não está aqui», a
   pauta a punha na taverna, e a frase «Hilda, venha comigo: partimos agora»
   partia sem ela. As classes, e não os casos:

   §1 S16 — UMA FONTE PARA «ONDE A PESSOA ESTÁ»: quem acompanha (a ficha nova
      `acompanham`, o-acompanhante.js) está onde o herói está, para todo leitor —
      o elenco da cena, a presença única, a distância («não entra nesta cena»), o
      passo da quest; e quando deixa de acompanhar, fica onde o herói ficou.
   §2 S13 — A FRASE DE DOIS PEDIDOS: quem a frase leva ou chama vem junto antes
      da estrada; o outro pedido que o cartão não faz é dito na tela; o cartão de
      partir diz antes do clique quem o passo pede ao lado e não vem; e o balanço
      não deixa a prosa pôr ao lado, na estrada, quem não veio.
   §3 S15 — «DO SEU JEITO» PELO QUE O ADVERSÁRIO É: «o morto», «o animal», «o
      sujeito», ou o pronome que o retoma, diante da criatura dessa natureza.
   §4 S14 e os miúdos: a partida pela frase com encontro é uma narração só; a
      meia-volta dita sem ser o verbo da oração; «a mais perto» é a que se
      alcança; «falta 1 avanço»; o botão da estrada e o cartão com uma conta só.

   Os casos são INÉDITOS (outros nomes, outro mundo) e vêm em pares que separam
   os dois lados: menção não é presença, e o portão morde só o necessário. */
import { readFileSync } from "node:fs";
import { aCompanhiaDe, quemOPassoPedeAoLado, aLinhaDeQuemFalta, comOLugarDeQuemFica, quemAFraseLeva, comOAcompanhante, O_ACOMPANHANTE } from "../src/o-acompanhante.js";
import { elencoDaCena, detectarForaDeLugar } from "../src/cena.js";
import { quemEstaAqui } from "../src/quem-esta-aqui.js";
import { aPortaDoLugar, asLinhasDoOutroPedido, A_PORTA_DO_LUGAR } from "../src/motor/a-porta-do-lugar.js";
import { aPropostaDaFrase, aFaltaDaEstrada } from "../src/motor/a-proposta-da-frase.js";
import { oBalancoDoTurno, oRetratoDoMundo } from "../src/motor/o-balanco-do-turno.js";
import { oSeuJeitoDaFrase, A_RESOLUCAO_A_VISTA } from "../src/motor/a-resolucao-a-vista.js";
import { oOuvido } from "../src/o-ouvido.js";
import { abrirViagem, andar } from "../src/viagem.js";
import { verificarAFicha } from "../src/motor/ficha-de-ator.js";
import { UMA_PORTA_SO } from "../src/motor/uma-porta-so.js";
import { resumoNPCsParaPrompt, PARENTESCO_NO_GRUPO } from "../src/npcs.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);
const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

/* ---------------- um mundo que nenhuma sessão jogou ---------------- */
const MAPA = { cidades: [
  { nome: "Vau Cinzento", x: 40, y: 40, porte: "vila", bioma: "planicie" },
  { nome: "Pedra Alta", x: 10, y: 42, porte: "vila", bioma: "montanha" },
  { nome: "Fundo do Junco", x: 44, y: 52, porte: "aldeia", bioma: "pantano" },
  { nome: "Porto Sereno", x: 80, y: 40, porte: "porto", bioma: "costa" },
], rotas: [] };
const NPCS = {
  Odete: { nome: "Odete Mão-Firme", local: "A Lanterna Torta, em Vau Cinzento" },
  Tiburcio: { nome: "Tibúrcio", local: "Pedra Alta" },
  Zelia: { nome: "Zélia", local: "Porto Sereno" },
};
const HEROI = (extra) => ({ nome: "Ramiro", grupo: [{ nome: "Ivo", classe: "guerreiro" }], ...extra });
const comOdete = HEROI({ acompanham: [{ nome: "Odete Mão-Firme", quest: "q_escolta", papel: "protegida" }] });
const nomes = (l) => (l || []).map((x) => x && x.nome);

sec("§1 S16 — quem acompanha está onde o herói está, para todo leitor");
{
  const c0 = aCompanhiaDe(comOdete);
  t("a companhia traz o grupo e quem acompanha (marcado), sem repetir", J(nomes(c0)) === J(["Ivo", "Odete Mão-Firme"]) && c0[1].acompanha === true && !c0[0].acompanha);
  t("sem ninguém a acompanhar, é o grupo tal como está (o mesmo array)", aCompanhiaDe(HEROI()) === HEROI().grupo || J(aCompanhiaDe(HEROI())) === J(HEROI().grupo));
  t("lixo não estoura: null, número, grupo ausente", J(aCompanhiaDe(null)) === "[]" && J(aCompanhiaDe(7)) === "[]" && J(nomes(aCompanhiaDe({ acompanham: [{ nome: "Zélia" }] }))) === J(["Zélia"]));
  t("quem já é do grupo não entra duas vezes", J(nomes(aCompanhiaDe(HEROI({ acompanham: [{ nome: "Ivo" }] })))) === J(["Ivo"]));
  t("o id do papel vem junto (a criança que ainda não está no registo)", aCompanhiaDe({ grupo: [], acompanham: [{ nome: "Nino", id: "papel|nino" }] })[0].id === "papel|nino");
  /* o elenco da cena: no Porto Sereno, a Odete (que vive em Vau Cinzento) está aqui se acompanha */
  const ePorto = elencoDaCena(NPCS, "Porto Sereno", MAPA, { comGrupo: aCompanhiaDe(comOdete) });
  t("no Porto Sereno, quem acompanha está AQUI («viaja com você»)", ePorto.aqui.some((n) => n.nome === "Odete Mão-Firme" && n.motivo === "viaja com você"));
  t("… e o par: sem acompanhar, a Odete está LONGE (vive em Vau Cinzento)", elencoDaCena(NPCS, "Porto Sereno", MAPA, { comGrupo: HEROI().grupo }).longe.some((n) => n.nome === "Odete Mão-Firme"));
  t("o Tibúrcio, que não acompanha, continua longe nos dois casos", ePorto.longe.some((n) => n.nome === "Tibúrcio"));
  t("em Pedra Alta, a mesma régua (a cidade não importa: acompanha = aqui)", elencoDaCena(NPCS, "Pedra Alta", MAPA, { comGrupo: aCompanhiaDe(comOdete) }).aqui.some((n) => n.nome === "Odete Mão-Firme"));
  /* a distância: «não entra nesta cena» */
  const prosa = "Odete Mão-Firme ajeita a capa e caminha ao seu lado pela doca.";
  t("a linha da distância NÃO acusa quem acompanha", detectarForaDeLugar(prosa, NPCS, "Porto Sereno", MAPA, { comGrupo: aCompanhiaDe(comOdete) }).length === 0);
  t("… e acusa a mesma Odete quando ela não acompanha (o par)", detectarForaDeLugar(prosa, NPCS, "Porto Sereno", MAPA, { comGrupo: HEROI().grupo }).length > 0);
  /* a presença única */
  const q = quemEstaAqui({ npcs: NPCS, cidadeAtual: "Porto Sereno", mapa: MAPA, personagem: comOdete, grupo: aCompanhiaDe(comOdete), lugares: [], gente: [] });
  t("a presença única põe quem acompanha entre os que estão aqui", nomes(q.aqui).includes("Odete Mão-Firme"), J(nomes(q.aqui)));
  const q2 = quemEstaAqui({ npcs: NPCS, cidadeAtual: "Porto Sereno", mapa: MAPA, personagem: HEROI(), grupo: aCompanhiaDe(HEROI()), lugares: [], gente: [] });
  t("… e sem acompanhar, não (o par)", !nomes(q2.aqui).includes("Odete Mão-Firme"));
  /* o retrato do mundo (o balanço): quem acompanha está com o herói */
  const r = oRetratoDoMundo({ cidade: "Porto Sereno", grupo: aCompanhiaDe(comOdete), presentes: [] });
  t("o retrato do balanço conta quem acompanha no grupo", r && r.grupo.includes("Odete Mão-Firme"));
  /* quando deixa de acompanhar, fica onde o herói ficou */
  const fica = comOLugarDeQuemFica(NPCS.Odete, { cidade: "Porto Sereno", lugar: { nome: "A Doca Velha" } });
  t("quem deixa de acompanhar fica onde o herói está: «sítio, em cidade»", fica.local === "A Doca Velha, em Porto Sereno");
  t("só a cidade, quando o sítio é a própria cidade", comOLugarDeQuemFica(NPCS.Odete, { cidade: "Porto Sereno", lugar: "Porto Sereno" }).local === "Porto Sereno");
  t("na estrada (sem cidade), o registo fica como estava (o mesmo objeto)", comOLugarDeQuemFica(NPCS.Odete, { cidade: "" }) === NPCS.Odete);
  t("o campo `cidade` só muda se já existia (campo de save não nasce)", !("cidade" in fica) && comOLugarDeQuemFica({ nome: "X", local: "a", cidade: "b" }, { cidade: "Porto Sereno" }).cidade === "Porto Sereno");
  t("imutável: o registo de entrada não muda", NPCS.Odete.local === "A Lanterna Torta, em Vau Cinzento");
  /* os leitores do App: todos pela mesma fonte */
  t("App: nenhum comGrupo lê `.grupo` cru (todos por aCompanhiaDe)", !/comGrupo:\s*[\w.()]+\.grupo\b/.test(APP) && (APP.match(/comGrupo: aCompanhiaDe\(/g) || []).length >= 10);
  t("App: a presença única, o em-cena e o mapa leem a companhia inteira", /quemAgora[\s\S]{0,400}grupo: aCompanhiaDe\(p0\)/.test(APP) && /grupo=\{aCompanhiaDe\(personagem\)\}/.test(APP));
  t("App: o retrato do balanço soma quem acompanha ao grupo", /grupo: \[\.\.\.\(o\.grupo \|\| \[\]\), \.\.\.aCompanhiaDe\(/.test(APP));
}

sec("§2 S13 — a frase de dois pedidos faz os dois, ou diz o que não fez");
{
  const pres = [{ nome: "Odete Mão-Firme" }, { nome: "Tibúrcio" }, { nome: "Ivo" }];
  const G = [{ nome: "Ivo" }];
  const leva = (f) => quemAFraseLeva(f, pres, G);
  t("«levo a Odete e partimos para Porto Sereno»: a Odete", leva("levo a Odete e partimos para Porto Sereno") === "Odete Mão-Firme");
  t("«Odete, vem com a gente: vamos embora»: a Odete", leva("Odete, vem com a gente: vamos embora") === "Odete Mão-Firme");
  t("«Tibúrcio, você vem junto? Seguimos viagem»: o Tibúrcio", leva("Tibúrcio, você vem junto? Seguimos viagem") === "Tibúrcio");
  t("«escoltamos a Odete até a doca»: a Odete", leva("escoltamos a Odete até a doca") === "Odete Mão-Firme");
  t("«trago o Tibúrcio comigo e saímos»: o Tibúrcio", leva("trago o Tibúrcio comigo e saímos") === "Tibúrcio");
  t("par: «não levo a Odete, partimos sozinhos» — ninguém", leva("não levo a Odete, partimos sozinhos") === "");
  t("par: «levanto e partimos» — levantar não é levar", leva("levanto e partimos com pressa") === "");
  t("par: «levo o mapa e partimos» — sem pessoa, ninguém", leva("levo o mapa e partimos") === "");
  t("par: «conto à Odete que partimos amanhã» — menção não é chamado", leva("conto à Odete que partimos amanhã") === "");
  t("par: «Ivo, vem comigo» — quem já anda junto não é chamado de novo", leva("Ivo, vem comigo") === "");
  t("par: alguém fora da cena não é chamado («levo a Zélia»)", leva("levo a Zélia e partimos") === "");
  /* a porta leva as outras ações da frase, e diz o outro pedido que não faz */
  const NA_CIDADE = { cidade: "Vau Cinzento", jornada: null, mapa: MAPA, sitios: [] };
  const r1 = aPortaDoLugar({ frase: "compro pão e partimos para a cidade mais próxima", lugar: NA_CIDADE });
  t("a porta: o cartão de partir leva o outro pedido da frase (a compra) em `outros`", r1 && r1.caminho === "cartao" && (r1.outros || []).some((x) => x.familia === "trocar"), J(r1 && r1.outros));
  const l1 = asLinhasDoOutroPedido(r1);
  t("… e a linha da tela diz que ele fica para depois, com o que foi dito", l1.length === 1 && l1[0].includes("compro pão") && /fica para depois/.test(l1[0]), J(l1));
  t("… e o veto do turno diz que não aconteceu", asLinhasDoOutroPedido(r1, "veto")[0].includes("não aconteceu"));
  const r2 = aPortaDoLugar({ frase: "partimos para a cidade mais próxima", lugar: NA_CIDADE });
  t("par: a partida sozinha não tem outro pedido (nenhuma linha)", r2 && asLinhasDoOutroPedido(r2).length === 0);
  t("par: o lixo não estoura", J(asLinhasDoOutroPedido(null)) === "[]" && J(asLinhasDoOutroPedido({ outros: [null, 3] })) === "[]");
  /* quem o passo pede ao lado e não vem */
  const PASSOS = [{ quest: "q_escolta", texto: "Leve Odete até Porto Sereno", candidatos: { pessoa: [{ nome: "Odete Mão-Firme", predicado: "acompanha", papel: "protegida" }] } },
    { quest: "q_outra", texto: "Fale com Tibúrcio", candidatos: { pessoa: [{ nome: "Tibúrcio", predicado: "conversou" }] } }];
  const falta = quemOPassoPedeAoLado(PASSOS, HEROI());
  t("o passo que pede alguém ao lado, sem ele junto: o nome e o passo", falta.length === 1 && falta[0].nome === "Odete Mão-Firme" && falta[0].passo === "Leve Odete até Porto Sereno", J(falta));
  t("… e com ela a acompanhar, nada falta (o par)", quemOPassoPedeAoLado(PASSOS, comOdete).length === 0);
  t("o passo de conversa não pede ninguém ao lado", !falta.some((x) => x.nome === "Tibúrcio"));
  const linha = aLinhaDeQuemFalta(falta[0]);
  t("a linha do cartão: o passo e quem não vem, em PT-BR", linha.includes("Odete Mão-Firme") && linha.includes("não vem com você") && (() => { const v = verificarAFicha(linha); return !(v && v.ok === false); })(), linha);
  t("sem nome ou sem passo, a linha é vazia", aLinhaDeQuemFalta({ nome: "", passo: "x" }) === "" && aLinhaDeQuemFalta({ nome: "x" }) === "" && aLinhaDeQuemFalta(null) === "");
  /* o cartão mostra quem vai e quem falta, antes do clique */
  const pv = aPropostaDaFrase({ frase: "partimos", viagem: { destino: "Porto Sereno", dias: 2, quem: [linha] } }, {});
  t("o cartão de partir diz, antes do clique, quem o passo pede e não vem", pv && pv.linhas.includes(linha) && pv.linhas[0] === "2 dias de estrada", J(pv && pv.linhas));
  const pq = aPropostaDaFrase({ frase: "dou meia-volta", volta: { para: "Vau Cinzento", minutos: 240, faltam: 2, estrada: "1 dia", quem: [linha] } }, {});
  t("o cartão da meia-volta também", pq && pq.linhas.includes(linha));
  const ps = aPropostaDaFrase({ frase: "sigo", seguir: { para: "Porto Sereno", minutos: 240, faltam: 3, quem: [A_PORTA_DO_LUGAR.linhas.leva.replace("{N}", "Odete Mão-Firme")] } }, {});
  t("o cartão de seguir diz quem vai com você", ps && ps.linhas[0] === "Odete Mão-Firme vai com você", J(ps && ps.linhas));
  t("par: sem `quem`, o cartão é o de sempre", J(aPropostaDaFrase({ frase: "sigo", seguir: { para: "Porto Sereno", minutos: 240, faltam: 3 } }, {}).linhas) === J(["faltam 3 avanços na estrada"]));
  /* o balanço: na estrada, quem o passo pede e não veio não fica ao lado na prosa */
  const IDA = andar(abrirViagem({ de: "Vau Cinzento", para: "Porto Sereno", dia: 2, rota: { de: "Vau Cinzento", para: "Porto Sereno", dias: 2, km: 60 } }), 240);
  const naEstrada = oRetratoDoMundo({ cidade: "Vau Cinzento", jornada: IDA, grupo: aCompanhiaDe(HEROI()), presentes: [] });
  const aoLado = [{ nome: "Odete Mão-Firme", passo: "Leve Odete até Porto Sereno" }];
  const b1 = oBalancoDoTurno({ frase: "", antes: null, depois: naEstrada, aoLado, saber: { npcs: NPCS }, turno: 3 });
  const tudo = (b) => (b ? Object.values(b.pauta).flat().join(" | ") : "");
  t("o balanço, na estrada: quem não veio vai ao DE FATO e ao veto", b1 && /Odete Mão-Firme não veio comigo/.test(tudo(b1)) && (b1.pauta.naoPode || []).some((x) => /ao meu lado/.test(x)), tudo(b1));
  t("… e à conferência da prosa (a poda da companhia)", b1 && b1.conferir && b1.conferir.companhia.some((x) => x.nome === "Odete Mão-Firme"));
  const naEstradaCom = oRetratoDoMundo({ cidade: "Vau Cinzento", jornada: IDA, grupo: aCompanhiaDe(comOdete), presentes: [] });
  t("par: com ela a acompanhar, o balanço não diz nada dela", !/Odete/.test(tudo(oBalancoDoTurno({ frase: "", antes: null, depois: naEstradaCom, aoLado, saber: { npcs: NPCS }, turno: 3 }))));
  const naCidade = oRetratoDoMundo({ cidade: "Vau Cinzento", grupo: aCompanhiaDe(HEROI()), presentes: [] });
  t("par: parado na mesma cidade (o lugar não mudou), o balanço não a cobra", !/Odete/.test(tudo(oBalancoDoTurno({ frase: "", antes: naCidade, depois: naCidade, aoLado, saber: { npcs: NPCS }, turno: 3 }))));
  const noutra = oRetratoDoMundo({ cidade: "Porto Sereno", grupo: aCompanhiaDe(HEROI()), presentes: [] });
  t("… mas tendo mudado de cidade, cobra (o lugar mudou)", /Odete Mão-Firme não veio comigo/.test(tudo(oBalancoDoTurno({ frase: "", antes: naCidade, depois: noutra, aoLado, saber: { npcs: NPCS }, turno: 3 }))));
  /* a fiação: quem a frase chama é juntado antes da estrada, sem turno próprio */
  /* 05/12 (Pacote AD): a chamada ganhou o segundo argumento (`r && r.leva`, quem a porta do levar já leu); a
     intenção fica: o executor junta quem a frase chama antes da estrada */
  t("App: o executor da porta junta quem a frase chama antes da estrada", /const executarAPortaDoLugar = [\s\S]{0,400}juntarQuemAFraseChama\(acao(?:, r && r\.leva)?\)/.test(APP));
  t("App: seguir pela frase também junta", /juntarQuemAFraseChama\(acao\); \} catch \(e\) \{ calou\("a porta do lugar: quem vem junto no seguir"/.test(APP));
  t("App: o convite com partida na mesma frase não come a partida", /if \(cv && partidaJunto\) \{ juntarQuemAFraseChama\(acao\); \}/.test(APP));
  t("App: o acompanhante dentro de outro pedido não faz turno próprio (o fato vai na nota)", /if \(semTurno\) notaRef\.current = /.test(APP) && /levarOAcompanhante\(nome, true, true\)/.test(APP));
  t("App: o balanço recebe quem o passo pede ao lado", /aoLado: \(\(\) => \{ try \{ return quemOPassoPedeAoLado\(passosDasQuestsAgora\(\)/.test(APP));
  t("App: o executor diz e veta o outro pedido", /asLinhasDoOutroPedido\(rO, "veto"\)/.test(APP));
  /* a troca com cartão e a partida na mesma frase: a partida fica para depois, dita (uma-porta-so.js) */
  t("a porta única: a segunda ação de outra porta (ir, esperar) fica para depois quando a troca espera o clique",
    UMA_PORTA_SO.outraPorta.familias.includes("mover") && UMA_PORTA_SO.outraPorta.primeira.includes("cartao") && /fica para depois/.test(UMA_PORTA_SO.tela.depois));
  /* as pessoas conhecidas do turno (motor/pedido-do-turno.js) leem a companhia inteira: a peça é provada byte a
     byte em teste-motor-pedido-do-turno (os 46 casos com gente do registo no grupo dizem «anda comigo»); aqui,
     a conta que ela chama (teste-assercoes-de-texto: nenhuma suíte lê o texto de src/motor/) */
  {
    const NPCS2 = { Odete: { nome: "Odete Mão-Firme", local: "A Lanterna Torta, em Vau Cinzento", papel: "taverneira" }, Tiburcio: { nome: "Tibúrcio", local: "Pedra Alta", papel: "ferreiro" } };
    const txt = resumoNPCsParaPrompt(NPCS2, undefined, { grupo: aCompanhiaDe(comOdete) });
    t("as PESSOAS CONHECIDAS: quem acompanha «anda comigo», e não «em A Lanterna Torta»", /Odete Mão-Firme \([^)]*anda comigo/.test(txt) && !/Odete Mão-Firme \([^)]*Lanterna Torta/.test(txt), txt.slice(0, 300));
    t("… e quem não acompanha continua com a casa (o par)", /Tibúrcio \([^)]*em Pedra Alta/.test(txt) && /Lanterna Torta/.test(resumoNPCsParaPrompt(NPCS2, undefined, { grupo: aCompanhiaDe(HEROI()) })));
    t("a palavra sai da tabela (PARENTESCO_NO_GRUPO.onde)", PARENTESCO_NO_GRUPO.onde === "anda comigo");
  }
  /* a ficha do acompanhante: o teto e o registo, como antes */
  t("comOAcompanhante continua a não repetir nem pôr o do grupo", comOAcompanhante(comOdete, { nome: "Odete Mão-Firme" }) === comOdete && comOAcompanhante(HEROI(), { nome: "Ivo" }).acompanham === undefined);
  t("a tabela do chamado lê-se de volta (raízes, vir-com, negação)", O_ACOMPANHANTE.leva.raizes.includes("lev") && O_ACOMPANHANTE.leva.vir.test("vem com") && O_ACOMPANHANTE.leva.negacao.includes("nao"));
}

sec("§3 S15 — «Do seu jeito» pelo que o adversário é, e pelo pronome");
{
  const enc = (criatura) => ({ fase: "escolha", tabela: "estrada", criatura, inimigos: [{ nome: criatura, id: "i1" }], ameaca: "baixa", viu: false });
  const cena = (adv) => ({ heroi: { nome: "Ramiro", companheiro: "Ivo" }, pessoas: [{ nome: "Ivo" }], adversarios: [adv], tipo: "estrada" });
  const sj = (criatura, f) => { const l = oOuvido(f, cena(criatura)); return oSeuJeitoDaFrase(enc(criatura), { frase: f, leitura: l, pericia: "", armamento: [] }); };
  const SIM = [
    ["Esqueleto", "Atiro um osso para longe para o morto correr atrás"],
    ["Esqueleto", "Bato o escudo na pedra para atrair o morto para a ravina"],
    ["Espectro", "Espalho sal na trilha para o defunto não passar"],
    ["Zumbi", "Faço barulho do outro lado da clareira para afastar o cadáver"],
    ["Zumbi", "Jogo a tocha no mato seco, para ele recuar"],
    ["Lobo", "Jogo um pedaço de carne longe para o animal ir atrás"],
    ["Lobo", "Bato palmas e grito alto para espantar o animal"],
    ["Urso", "Recuo devagar, sem dar as costas, para não assustar o animal"],
    ["Bandido", "Ofereço umas moedas ao sujeito para ele nos deixar passar"],
    ["Bandido", "Mostro a espada e mando o sujeito largar o porrete"],
    ["Salteador", "Aponto a besta carregada para o homem e mando ele sair da estrada"],
    ["Zumbi", "Arremesso uma pedra contra a árvore para distraí-lo"],
  ];
  for (const [c, f] of SIM) t(`${c}: «${f}» vira Do seu jeito`, !!sj(c, f) && sj(c, f).marca === "doSeuJeito");
  const NAO = [
    ["Lobo", "Jogo uma pedra longe para o morto ir atrás", "diante de um lobo, «o morto» não é ele"],
    ["Bandido", "Jogo carne para o animal ir atrás", "diante de um bandido, «o animal» não é ele"],
    ["Esqueleto", "Olho bem para o morto", "olhar não age"],
    ["Zumbi", "Será que o morto me vê?", "a pergunta não é gesto"],
    ["Zumbi", "Não jogo nada no morto", "a negada não é gesto"],
    ["Lobo", "Ivo, segura a tocha um instante", "o gesto é com o companheiro"],
    ["Lobo", "Pergunto ao Ivo se ele já viu um animal assim", "falar com o companheiro sobre o bicho"],
    ["Zumbi", "Espero o morto passar pela trilha", "esperar não age"],
  ];
  for (const [c, f, pq] of NAO) t(`par — ${c}: «${f}» não vira (${pq})`, !sj(c, f));
  t("a tabela da natureza lê-se de volta (as três mentes)", ["morto", "besta", "pensa"].every((k) => A_RESOLUCAO_A_VISTA.peloQueE[k].length > 0) && A_RESOLUCAO_A_VISTA.pronomes.includes("ele"));
}

sec("§4 S14 e os miúdos");
{
  t("S14 — App: pela frase, o encontro da estrada não pede chamada própria (uma narração, na ordem do tempo)",
    /quemResponde\("encontro"\)\.chamadas && !\(opcoes && opcoes\.origem === "frase"\)\) qr = quemResponde\("encontro"\)/.test(APP));
  t("S14 — par: pelo toque, o encontro continua com a chamada dele (o envio do trecho não muda)", /if \(qr\.chamadas\) enviar\(textoDaViagem, persV\);/.test(APP));
  /* a meia-volta dita sem ser o verbo da oração */
  const IDA = andar(abrirViagem({ de: "Vau Cinzento", para: "Porto Sereno", dia: 2, rota: { de: "Vau Cinzento", para: "Porto Sereno", dias: 2, km: 60 } }), 300);
  const EST = { cidade: "Vau Cinzento", jornada: IDA, mapa: MAPA };
  const tipo = (f) => { const r = aPortaDoLugar({ frase: f, lugar: EST }); return r ? `${r.caminho}/${r.tipo}` : "null"; };
  t("na estrada: «Acho melhor a gente voltar para buscar o Ivo» é o cartão da meia-volta", tipo("Acho melhor a gente voltar para buscar o Ivo") === "cartao/volta");
  t("na estrada: «voltemos para avisá-la» é o cartão da meia-volta", tipo("voltemos para avisá-la") === "cartao/volta");
  t("par: «Ivo volta para a fogueira» é o Ivo, não o herói", tipo("Ivo volta para a fogueira") === "null");
  t("par: «Ivo volta para perto da fogueira e eu fico de guarda» — a volta é do Ivo (lida como movimento, e não do herói)", tipo("Ivo volta para perto da fogueira e eu fico de guarda") === "null");
  t("e a do herói pelo movimento continua: «voltamos para Vau Cinzento», «dou meia-volta»", tipo("voltamos para Vau Cinzento") === "cartao/volta" && tipo("dou meia-volta") === "cartao/volta");
  t("par: «vou voltar a falar com ele» é fazer de novo, não dar meia-volta", tipo("vou voltar a falar com ele") === "null");
  t("par: «não vamos voltar agora» — negada", tipo("não vamos voltar agora") === "null");
  /* a bancada (frases-da-porta-do-lugar PL10) pegou: a volta dentro de uma dúvida é pergunta, não decisão */
  t("par: «Pergunto ao Ivo se devemos voltar» é pergunta, não o cartão", tipo("Pergunto ao Ivo se devemos voltar") === "null");
  t("par: «Será que é melhor voltar?» é dúvida, não o cartão", tipo("Será que é melhor voltar?") === "null");
  t("e a decisão sem dúvida continua: «Acho que devemos voltar para avisá-los» é o cartão", tipo("Acho que devemos voltar para avisá-los") === "cartao/volta");
  /* a mais perto é a que se alcança */
  const CID = { cidade: "Vau Cinzento", jornada: null, mapa: MAPA, sitios: [] };
  const dest = (f, extra) => { const r = aPortaDoLugar({ frase: f, lugar: { ...CID, ...extra } }); return r && r.leitura && r.leitura.viagem ? r.leitura.viagem.destino : null; };
  t("«a cidade mais próxima», sem lei a fechar: a do mapa (Fundo do Junco)", dest("partimos para a cidade mais próxima") === "Fundo do Junco");
  t("com Fundo do Junco fechado pela lei do mundo, a mais próxima é a que se alcança", dest("partimos para a cidade mais próxima", { fechadas: ["Fundo do Junco"] }) === "Pedra Alta");
  /* 03/12 (Pacote N): a asserção mudou de lado — o destino fechado pedido pelo nome já não é cartão com o «Partir»
     calado (a trava dita só no clique): é a recusa dita na hora, com o motivo de mundo (teste-as-sobras-do-terceiro-passo §5) */
  t("par: pelo nome, a fechada é a recusa dita (nenhum cartão com botão que não parte)", dest("partimos para Fundo do Junco", { fechadas: ["Fundo do Junco"] }) === null && aPortaDoLugar({ frase: "partimos para Fundo do Junco", lugar: { ...CID, fechadas: ["Fundo do Junco"] } }).caminho === "recusa");
  /* 03/12 (Pacote N): o retrato passou a levar também a trava de cada uma (`travas`, para a recusa dizer o motivo); o
     filtro virou um laço que guarda os dois — a intenção (as fechadas saem da trava da forma) é a mesma */
  t("App: o retrato da porta leva as cidades que a trava da forma fecha", /const tv = travaDaFormaDaqui\(c\.nome\);\s*if \(tv\) \{ fechadas\.push\(c\.nome\);/.test(APP));
  /* «faltam 1 avanço» */
  t("«falta 1 avanço na estrada», «faltam 2 avanços na estrada»", aFaltaDaEstrada(1) === "falta 1 avanço na estrada" && aFaltaDaEstrada(2) === "faltam 2 avanços na estrada" && aFaltaDaEstrada(0) === "");
  t("o cartão da meia-volta com um avanço só concorda", aPropostaDaFrase({ frase: "volto", volta: { para: "Vau Cinzento", minutos: 120, faltam: 1, estrada: "2 h" } }, {}).linhas.includes("falta 1 avanço na estrada"));
  /* S17: o botão da estrada e o cartão da frase, uma conta só */
  /* 03/12 (Pacote N): a frase do botão deixou de ser "" — com ela vazia aPropostaDaFrase devolvia null e o botão caía
     sempre na conta de baixo; a frase é agora o verbo da tabela do cartão. A intenção (uma conta só) é a mesma */
  t("S17 — App: o «Seguir para» da soleira sai da mesma conta do cartão (comOAvanco + aPropostaDaFrase)", /const cS = aPropostaDaFrase\(comQuemVai\(comOAvanco\(\{ frase: A_PROPOSTA_DA_FRASE\.verbo\.seguir\.replace\("\{D\}", jornada\.para\), seguir: \{ para: jornada\.para, faltam: p\.turnosRestantes \} \}\)\), \{\}\);/.test(APP));
}

console.log(`\nquem acompanha anda junto: ${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
