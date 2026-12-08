/* ============================================================
   A IDA QUE A FRASE TRAZ (08/12, Pacote AH do lote da 21.ª — a 28.ª sessão)
   A frase de ir com mais uma ação nunca perde o ir: acaba no cartão de ir (o resto dito «fica para depois», ou
   junto quando o turno o faz no lugar de chegada) ou numa recusa dita. As classes:
   §1 (AH1) o futuro de UMA ação não trava a ida da outra (lugar.js#oDeclaradoDaIda, O_PLANO_DA_ACAO) — com os
       pares que separam: só ir, só a segunda ação, ir para onde não existe, ir para onde já se está;
   §2 (AH1) o cartão: o ir que sai do turno leva o cartão e o sono fica para depois; o passo a pé leva o sono junto
       (a-proposta-da-frase.js#osEfeitos) — e o «fica para depois» não mente sobre o sono (a-porta-do-lugar.js);
   §3 (AH2) pedir pouso sob teto é pedir descanso (descanso.js#oPousoDaFrase, O_POUSO_DA_FRASE), e a porta da troca
       não o lê como compra quando ninguém aqui vende quarto (uma-porta-so.js, UMA_PORTA_SO.pouso);
   §4 (AH2) o descanso sob teto se diz como tal, e não como acampamento (acampamento.js#O_DESCANSO_SOB_TETO);
   §5 (AH3) o convite curto não usa o texto de quem entra para o grupo (o-acompanhante.js#oConviteCurto);
   §6 (AH4) o preço não vira fato por uma palavra parecida, nem na frase de luta (uma-porta-so.js#oPrecoDaFrase);
   §7 (AH5) o veto da escolha aberta nomeia «pôr alguém a decidi-la» sem crescer.
   Frases novas, nenhuma da sessão.
   ============================================================ */
import { aFraseMandaIr, lugarPedido, oDeclaradoDaIda, O_PLANO_DA_ACAO } from "../src/lugar.js";
import { oPousoDaFrase, descansoDaFrase, O_POUSO_DA_FRASE } from "../src/descanso.js";
import { escolherSitio, falaDoSitio, O_DESCANSO_SOB_TETO } from "../src/acampamento.js";
import { aLinhaDeQuemNaoVem, oConviteCurto, O_ACOMPANHANTE, oLevarDaFrase } from "../src/o-acompanhante.js";
import { aPortaUnica, oPrecoDaFrase, UMA_PORTA_SO } from "../src/motor/uma-porta-so.js";
import { aPropostaDaFrase } from "../src/motor/a-proposta-da-frase.js";
import { osOutrosPedidosDaFrase } from "../src/motor/a-porta-do-lugar.js";
import { A_QUEST_ATE_O_FIM } from "../src/motor/a-quest-ate-o-fim.js";
import { aCenaDoOuvido } from "../src/motor/a-cena-do-ouvido.js";

let ok = 0, xx = 0;
const t = (nome, cond, extra) => {
  if (cond) { ok++; console.log("  ok  " + nome); }
  else { xx++; console.log("  XX  " + nome + (extra !== undefined ? "  →  " + (typeof extra === "string" ? extra : JSON.stringify(extra)) : "")); }
};
const sec = (s) => console.log("\n" + s);
const J = (x) => JSON.stringify(x);

/* ---------- a cidade (nenhuma é a da sessão) ---------- */
const SITIOS = [
  { nome: "O Javali Tostado", tipo: "estalagem", minutos: 6 },
  { nome: "Mercado da Ribeira", tipo: "mercado", minutos: 4 },
  { nome: "Capela do Sino Rachado", tipo: "templo", minutos: 0 },
];
const CTX = { cidades: [], outros: [] };
const destino = (f) => { const r = lugarPedido(f, SITIOS, CTX); return r && (r.nome || (r.lugar && r.lugar.nome)) || ""; };

sec("§1 o futuro de uma ação não trava a ida da outra (lugar.js#oDeclaradoDaIda)");
/* [frase, manda ir?, destino] */
const IDA = [
  ["Vou até o Javali Tostado e lá durmo até amanhã.", true, "O Javali Tostado"],
  ["Sigo para o Mercado da Ribeira e amanhã cedo procuro o ferreiro.", true, "Mercado da Ribeira"],
  ["Volto ao Javali Tostado, depois converso com a dona.", true, "O Javali Tostado"],
  ["Vou ao Mercado da Ribeira e compro duas maçãs.", true, "Mercado da Ribeira"],
  ["Vou até o Javali Tostado.", true, "O Javali Tostado"],                       /* só ir */
];
for (const [f, manda, d] of IDA) {
  t(`«${f}» manda ir`, aFraseMandaIr(f) === manda, aFraseMandaIr(f));
  t(`«${f}» → ${d}`, destino(f) === d, destino(f));
}
/* os pares que separam: o futuro inteiro, a segunda ação sozinha, a negada */
const NAO_IDA = [
  "Amanhã vou ao Javali Tostado e compro pão.",            /* o plano inteiro é futuro: não é ida */
  "Compro duas maçãs.",                                     /* só a segunda ação */
  "Não vou ao Mercado da Ribeira hoje, compro aqui mesmo.", /* a ida negada */
];
for (const f of NAO_IDA) t(`«${f}» não manda ir`, aFraseMandaIr(f) === false, aFraseMandaIr(f));
t("o mascarado guarda o comprimento (a peneira corta por posição)",
  oDeclaradoDaIda("Vou ao Javali e amanhã procuro a dona.").length === "Vou ao Javali e amanhã procuro a dona.".length);
t("o futuro da segunda ação vira espaço, a ida fica (o texto sai normalizado)", /vou ao javali/.test(oDeclaradoDaIda("Vou ao Javali e amanhã procuro a dona.")) && !/amanh/.test(oDeclaradoDaIda("Vou ao Javali e amanhã procuro a dona.")));
t("«até amanhã» é duração, não plano", /amanh/.test(oDeclaradoDaIda("Vou ao Javali para dormir até amanhã.")) || aFraseMandaIr("Vou ao Javali para dormir até amanhã.") === true);
t("a trava da tabela é a do futuro", O_PLANO_DA_ACAO.trava === "futuro" && O_PLANO_DA_ACAO.liga instanceof RegExp);
t("ir para onde não existe: manda ir, e nenhum sítio daqui é o destino",
  aFraseMandaIr("Vou até a Torre das Gralhas e compro corda.") === true && !SITIOS.some((s) => s.nome === destino("Vou até a Torre das Gralhas e compro corda.")));

sec("§2 o cartão: o ir que sai do turno leva o sono para depois; o passo a pé dorme no lugar de chegada");
const SONO = { tipo: "longo", preco: "", retorno: "" };
const pPasso = aPropostaDaFrase({ frase: "vou ao Javali e durmo", passo: { nome: "O Javali Tostado", onde: "", minutos: 6 }, sono: SONO }, {});
const pVia = aPropostaDaFrase({ frase: "volto a Lagoa Seca e durmo", viagem: { destino: "Lagoa Seca", dias: 1, linhas: [] }, sono: SONO }, {});
const pSo = aPropostaDaFrase({ frase: "durmo até de manhã", sono: SONO }, {});
const txt = (p) => J(p);
t("passo + sono: o cartão é o de ir", /Ir até o Javali Tostado/.test(txt(pPasso)), txt(pPasso).slice(0, 300));
t("passo + sono: o sono vai junto (dorme na chegada)", /dormir/i.test(txt(pPasso)), txt(pPasso).slice(0, 300));
t("viagem + sono: o cartão é o de partir, sem «Dormir» na cabeça", /Lagoa Seca/.test(txt(pVia)) && !/"Dormir"/.test(txt(pVia)), txt(pVia).slice(0, 300));
t("só o sono: o cartão é «Dormir»", /Dormir/.test(txt(pSo)), txt(pSo).slice(0, 200));
const LUG = { sitios: SITIOS, retratoDoOuvido: { lugar: { nome: "Capela do Sino Rachado", tipo: "templo" }, pessoas: [], grupo: [], bancas: [] } };
const outrosSono = osOutrosPedidosDaFrase("Vou até o Javali Tostado e durmo até amanhã.", LUG);
const outrosCerveja = osOutrosPedidosDaFrase("Vou até o Javali Tostado e peço uma cerveja.", LUG);
t("o sono da frase de ir a pé não fica para depois", !outrosSono.some((o) => /durm/.test(o.trecho)), outrosSono);
t("a cerveja fica para depois", outrosCerveja.some((o) => /cerveja/.test(o.trecho)), outrosCerveja);
t("só a segunda ação, sem ir: nada fica para depois", osOutrosPedidosDaFrase("Peço uma cerveja.", LUG).length === 0);

sec("§3 pedir pouso sob teto é pedir descanso (descanso.js#oPousoDaFrase)");
const POUSO = [
  ["Pego um quarto e descanso até de manhã.", "quarto"],
  ["Peço uma cama para esta noite.", "cama"],
  ["Reservo um leito no andar de cima.", "leito"],
  ["Arrumamos dois quartos para o grupo.", "quartos"],
];
for (const [f, c] of POUSO) {
  const p = oPousoDaFrase(f);
  t(`«${f}» pede pouso (${c})`, !!p && p.coisa === c, p);
  const d = descansoDaFrase(f, { sitios: SITIOS });
  t(`«${f}» é descanso longo`, !!d && d.tipo === "longo", d);
}
for (const f of ["Quanto custa um quarto aqui?", "Procuro um quarto mais barato na cidade.", "O quarto está limpo?"]) {
  t(`«${f}» não pede pouso`, oPousoDaFrase(f) === null, oPousoDaFrase(f));
}
t("pedir cama por uma hora é descanso curto", (descansoDaFrase("Peço uma cama por uma hora.", { sitios: SITIOS }) || {}).tipo === "curto");
t("a tabela do pouso tem verbos e coisas", O_POUSO_DA_FRASE.coisas.includes("quarto") && !O_POUSO_DA_FRASE.verbos.includes("procuro"));
const ESTALAGEM = { lugar: { nome: "O Javali Tostado", tipo: "estalagem" }, pessoas: [{ nome: "Dorinda", papel: "estalajadeira" }], grupo: [],
  bancas: [{ nome: "Balcão do Javali", estoque: [{ nome: "Caneca de Cerveja", preco: 1 }, { nome: "Pão de Centeio", preco: 1 }] }],
  ficha: { moedas: 20, inventario: [], suprimentos: { racoes: 1 } } };
const COM_QUARTO = { ...ESTALAGEM, bancas: [{ nome: "Balcão do Javali", estoque: [{ nome: "Quarto", preco: 5 }] }] };
const rP = aPortaUnica("Peço um quarto para esta noite.", ESTALAGEM, { aPosse: {}, turno: 4 });
t("ninguém vende quarto: a porta não abre troca, lê espera (o sono escrito dorme)", rP && rP.troca === false && rP.leitura && rP.leitura.familia === UMA_PORTA_SO.pouso.familia, rP && { troca: rP.troca, l: rP.leitura && rP.leitura.familia });
const rQ = aPortaUnica("Peço um quarto para esta noite.", COM_QUARTO, { aPosse: {}, turno: 4 });
t("a banca vende quarto: segue a troca", !(rQ && rQ.troca === false && rQ.leitura && rQ.leitura.familia === UMA_PORTA_SO.pouso.familia), rQ && { troca: rQ.troca, l: rQ.leitura && rQ.leitura.familia });
const rC = aPortaUnica("Compro uma caneca de cerveja.", ESTALAGEM, { aPosse: {}, turno: 4 });
t("a compra de verdade continua compra", rC && rC.leitura && rC.leitura.familia === "trocar", rC && rC.leitura && rC.leitura.familia);

sec("§4 o descanso sob teto se diz como tal (acampamento.js#O_DESCANSO_SOB_TETO)");
const dentro = escolherSitio({ lugar: { nome: "O Javali Tostado", distancia: "dentro" } });
t("dentro de um lugar: sob teto, com a cama", dentro && dentro.sobTeto === true && dentro.icone === O_DESCANSO_SOB_TETO.icone, dentro);
t("a fala é «se acomoda para descansar», não «monta acampamento»", /se acomoda para descansar/.test(falaDoSitio(dentro)) && !/acampamento/.test(falaDoSitio(dentro)), falaDoSitio(dentro));
const fora = escolherSitio({ bioma: "floresta" });
t("ao céu aberto: acampamento, sem a cama", fora && !fora.sobTeto && /acampamento/.test(falaDoSitio(fora)), falaDoSitio(fora));

sec("§5 o convite curto não usa o texto de recrutamento (o-acompanhante.js#oConviteCurto)");
const VEREDITO = { vem: false, falta: 9, motivo: "laco" };
const curto = oConviteCurto("o Mercado da Ribeira", "O Javali Tostado");
t("o convite curto nomeia o destino em minúscula e onde a pessoa fica", curto && curto.ate === "o Mercado da Ribeira" && /no Javali Tostado/.test(curto.onde), curto);
const lc = aLinhaDeQuemNaoVem("Dorinda", VEREDITO, curto);
t("a linha diz que não vai até lá, e onde fica", /Dorinda não vai com você até o Mercado da Ribeira/.test(lc) && /fica no Javali Tostado/.test(lc), lc);
t("a linha curta não fala de dias de estrada", !/dias de estrada|decidir/.test(lc), lc);
const lr = aLinhaDeQuemNaoVem("Dorinda", VEREDITO);
t("sem destino, a linha é a de recrutamento (a regra não mudou)", lr !== lc && !/não vai com você até/.test(String(lr)), lr);
t("sem destino, não há convite curto", oConviteCurto("", "O Javali Tostado") === null);
t("a tabela curta é a do acompanhante", /\{ate\}/.test(O_ACOMPANHANTE.curto.naoVai));
/* o pedido de companhia dito com «me acompanhe» é o mesmo convite do «venha comigo» (a bancada viu «Greta não leva
   posto»: a troca tinha tomado o convite e o ir se perdia) — e seguir alguém, ou o fato de alguém já acompanhar, não */
const CTXL = { presentes: [{ nome: "Dorinda" }], conhecidos: [], companhia: [] };
const lv = (f) => oLevarDaFrase(f, CTXL);
for (const f of ["Dorinda, me acompanhe até o Mercado da Ribeira.", "Dorinda, me acompanha até a capela.", "Acompanhe até o mercado, Dorinda."]) {
  const r = lv(f);
  t(`«${f}» é o convite, com destino`, !!r && r.quem === "Dorinda" && r.chamado === true && !!r.destino, r);
}
for (const f of ["Acompanho a Dorinda até o mercado.", "Dorinda me acompanha desde ontem."]) {
  const r = lv(f);
  t(`«${f}» não é convite`, !r || r.chamado !== true, r);
}
{
  const CASA = { lugar: { nome: "Casa da Dorinda", tipo: "casa" }, pessoas: [{ nome: "Dorinda", papel: "viúva" }], grupo: [], bancas: [],
    ficha: { moedas: 5, inventario: [], suprimentos: {} } };
  const rA = aPortaUnica("Dorinda, me acompanhe até o Mercado da Ribeira.", CASA, { aPosse: {}, turno: 3 });
  t("o «me acompanhe» não abre troca («Dorinda não leva mercado»): é o chamado", rA && rA.troca === false && rA.leitura && rA.leitura.familia === UMA_PORTA_SO.chamado.familia, rA && { troca: rA.troca, f: rA.leitura && rA.leitura.familia });
  const rD = aPortaUnica("Dorinda, me dá aquele pão.", CASA, { aPosse: {}, turno: 3 });
  t("o pedido de uma coisa continua troca", rD && rD.leitura && rD.leitura.familia === "trocar", rD && rD.leitura && rD.leitura.familia);
}

sec("§6 o preço não vira fato por palavra parecida, nem na frase de luta (uma-porta-so.js#oPrecoDaFrase)");
const CAÇA = { lugar: { nome: "Armazém do Caçador", tipo: "mercado" }, pessoas: [{ nome: "Ulrik", papel: "mercador" }], grupo: [],
  bancas: [{ nome: "Mesa de troféus", estoque: [{ nome: "Dente de urso pardo", preco: 40 }, { nome: "Pele de lobo", preco: 15 }] }],
  ficha: { moedas: 10, inventario: [], suprimentos: { racoes: 1 } } };
const preco = (f) => oPrecoDaFrase(f, aCenaDoOuvido(CAÇA));
t("«deste» não é «dente»", preco("Subo ao portão deste bairro e espero.") === null, preco("Subo ao portão deste bairro e espero."));
t("perguntar pelo dente dá o preço", (preco("Quanto custa o dente de urso?") || {}).preco === 40, preco("Quanto custa o dente de urso?"));
t("a família de luta não leva preço", UMA_PORTA_SO.precoNaFrase.semPreco.includes("lutar"));
const rL = aPortaUnica("Parto para cima do urso pardo com a lança.", CAÇA, { aPosse: {}, turno: 4 });
t("a frase de luta não leva fato de preço", !(rL && rL.fato && /custa/.test(String(rL.fato.texto || rL.fato))), rL && rL.fato);

sec("§7 o veto da escolha aberta nomeia «pôr alguém a decidi-la» sem crescer");
const veto = A_QUEST_ATE_O_FIM.aberta.naoPode;
t("o veto nomeia quem decide pelo jogador", /pôr alguém a decidi-la/.test(veto));
t("o veto não cresceu (≤ o antigo, 109 chars)", veto.length <= 109, veto.length);
t("o fim que o jogo lê fica", /só o botão a fecha$/.test(veto));

console.log(`\n${ok} ok, ${xx} falhas`);
if (xx) process.exit(1);
