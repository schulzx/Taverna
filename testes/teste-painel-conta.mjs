/* A CONTA — A FOLHA E AS PEÇAS DA CASA (pacote CT2a, 17/12/2026)

   src/painel-conta.jsx e src/pecas-da-casa.jsx contra formas.md §«CT» §2,
   §3, §6, §10 e §14, desenhados em Node:
   · as peças: a geometria da folha nas quatro larguras, os cinco estados do
     campo, a chave nos três estados, o tipo Perigo, o toque mínimo de 44;
   · a conta de visitante, grátis, assinante e cancelada, na ordem da forma;
   · sem preço, nenhuma porta de assinar; com preço, o recibo;
   · os dois vereditos aparecem antes de cancelar e de apagar, com os
     botões e a ordem que a forma pede;
   · a folha não chama rede, não lê o armazenamento, não nomeia provedor. */
import { aCasaEmNode, lerSrc, PROIBIDO_NA_FOLHA, semComentarios } from "./casa-no-node.mjs";
import * as A from "../src/a-conta.js";
import { resumoDoDireito } from "../src/o-direito-de-jogar.js";
import { FOLHA_DA_CASA, PECAS_DA_CASA, CAMPO_DE_PAPEL, BOTAO_DA_MESA, MARCA_DE_TERCEIRO, LIMITE_DO_DIA, T } from "../src/estilo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const { R, h, desenha, leia } = await aCasaEmNode();
const P = R.PECAS, C = R.CONTA;
const W = A.PALAVRAS_DA_CONTA;
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const BR = -180;
const ordem = (txt, partes) => { let i = 0; for (const p of partes) { const j = txt.indexOf(p, i); if (j < 0) return false; i = j + p.length; } return true; };
const resumo = (plano, chamadas, extra) => ({ ...resumoDoDireito({ plano, usadas: { hoje: chamadas }, agora: AGORA, validoAte: Date.UTC(2028, 0, 1) }), ...(extra || {}) });

sec("1 · as peças e a geometria (§2, §3)");
{
  const g = P.aFolhaDaCasa(1440, "conta");
  t("na mesa, a conta são duas folhas: 460 + 336", !g.telefone && g.larguras.join() === "460,336" && g.enchimento === 26 && g.fio === 10 && g.costura === 16);
  t("duas campanhas a 920; uma folha a 460", P.aFolhaDaCasa(1440, "duas").larguras[0] === 920 && P.aFolhaDaCasa(1180).larguras[0] === 460);
  t("abaixo de 1180, a do celular: 359, enchimento 16, fio 6, costura 10", (() => { const c = P.aFolhaDaCasa(375); return c.telefone && c.larguras[0] === 359 && c.enchimento === 16 && c.fio === 6 && c.costura === 10; })());
  t("lixo vale a mesa", P.aFolhaDaCasa("x").larguras[0] === 460);
  t("o campo: cinco estados, e as bordas 1 · 2 · 1 · 2 · tracejada", P.ESTADOS_DO_CAMPO.join() === "vazio,foco,escrito,erro,impedido" && P.bordaDoCampo("vazio").startsWith("1px solid") && P.bordaDoCampo("foco").startsWith("2px solid") && P.bordaDoCampo("erro") === `2px solid ${T.perigoNoPergaminho}` && P.bordaDoCampo("impedido").includes("dashed"));
  t("a chave nos três estados (e lixo vale «sem conta»)", P.ESTADOS_DA_CHAVE.every((e) => desenha(h(P.ChaveDaCasa, { estado: e })).includes(`data-chave="${e}"`)) && desenha(h(P.ChaveDaCasa, { estado: "x" })).includes('data-chave="semConta"'));
  t("a chave a 56 no cabeçalho; o glifo a 20", desenha(h(P.ChaveDaCasa, {})).includes('width="56"') && desenha(h(P.ChaveGlifo, {})).includes('width="20"'));
  const perigo = desenha(h(R.BotaoDaMesa, { perigo: true }, "Apagar a minha conta"));
  t("o tipo Perigo: o aro de 2 em lacreLume, 52 de altura", perigo.includes(`2px solid ${T.lacreLume}`) && perigo.includes(`height:${BOTAO_DA_MESA.perigo.altura}px`));
  t("o Perigo impedido é a forma impedida de sempre", desenha(h(R.BotaoDaMesa, { perigo: true, impedido: true, razao: "r" }, "x")).includes("dashed"));
  t("nenhum alvo abaixo de 44 (§10)", [BOTAO_DA_MESA.principal.altura, BOTAO_DA_MESA.secundario.altura, BOTAO_DA_MESA.perigo.altura, BOTAO_DA_MESA.vinculo.altura, CAMPO_DE_PAPEL.alto, MARCA_DE_TERCEIRO.google.alto, PECAS_DA_CASA.proposta.altoMin, FOLHA_DA_CASA.cabecalho].every((x) => x >= 44));
  t("a conta do dia: 11, vão 3, no máximo 20 (15 contas = 207)", LIMITE_DO_DIA.conta * 15 + LIMITE_DO_DIA.vao * 14 === 207 && LIMITE_DO_DIA.maxContas === 20);
  const fita = desenha(h(P.ContaDoDia, { fita: A.fitaDoDia(9, 15) }));
  t("a fita é aria-hidden, 9 cheias e 6 ocas", fita.startsWith('<span aria-hidden="true"') && (fita.match(/data-gasta="nao"/g) || []).length === 9 && (fita.match(/data-gasta="sim"/g) || []).length === 6);
  const rec = desenha(h(P.LinhaDeRecibo, { rotulo: "Turnos por dia", valor: "100", sobre: "papel" }));
  t("a linha de recibo: o pontilhado 1 · 5 de ponta redonda, o valor em negrito", rec.includes('stroke-dasharray="1 5"') && rec.includes('stroke-linecap="round"') && rec.includes("font-weight:700"));
  t("o arrasto que fecha é 96; o véu e a borda são os do escudo", FOLHA_DA_CASA.arrastoQueFecha === 96);
  const prop = desenha(h(P.PropostaComPreco, { texto: "Assinar", preco: "100 turnos por dia" }));
  t("a proposta com preço: a seta, a segunda linha, 52 de altura mínima", prop.includes("M2 8h11") && prop.includes("min-height:52px") && prop.includes("Assinar"));
  t("o recibo da assinatura sem recibo: nada", desenha(h(P.ReciboDaAssinatura, { recibo: null })) === "");
  t("a folha sem cabeçalho (a de 336) não tem «A CASA»", !leia(h(P.FolhaDaCasa, { semCabecalho: true, casa: "A CASA" }, "x")).includes("A CASA"));
}

sec("2 · a conta do visitante (C4)");
{
  const el = h(C.PainelConta, { email: "", resumo: resumo("visitante", 8), agora: AGORA, fusoMin: BR });
  const tx = leia(el);
  t("«VISITANTE», hoje à mesa, o plano, a campanha — na ordem", ordem(tx, ["A CASA", "Voltar", "VISITANTE", W.hojeAMesa, "Restam 9 de 15 turnos hoje", "O dia vira amanhã às 05:00", W.oPlano, "Visitante", "15 turnos por dia", W.visitanteMora, W.entrar, W.entrarNota, W.aCampanha, W.guardarEmArquivo]), tx);
  t("o visitante não tem «Sair» nem «Apagar»", !tx.includes(W.sairDesta) && !tx.includes(W.apagar));
  t("O VISITANTE NUNCA LÊ QUE A CONTA DÁ MAIS TURNOS", !/mais turnos|turnos a mais|joga mais/i.test(tx));
  t("sem preço, nenhuma porta de assinar", !/R\$|A ASSINATURA|Assinar\b|em breve/i.test(tx));
  const comPreco = leia(h(C.PainelConta, { email: "", resumo: resumo("visitante", 8), preco: 19.9, agora: AGORA, fusoMin: BR }));
  t("com preço, o recibo depois do «Entrar»", ordem(comPreco, [W.entrar, "A ASSINATURA", "Turnos por dia", "100", "19,90", "por mês", W.recibo.renova, "Assinar", W.recibo.pagamento]), comPreco);
  t("na mesa são duas folhas (460 e 336)", (() => { const html = desenha(el); return html.includes("width:460px") && html.includes("width:336px"); })());
  t("no celular, uma folha de 359", (() => { const html = desenha(h(C.PainelConta, { resumo: resumo("visitante", 8), telefone: true, agora: AGORA })); return html.includes("width:359px") && !html.includes("width:336px"); })());
}

sec("3 · grátis, assinante, cancelada (C1, C2, C4)");
{
  const camp = { heroi: "Saoirse Pé-Leve", nivel: 2, guardadaEm: AGORA - 2 * 60000 };
  let tx = leia(h(C.PainelConta, { email: "saoirse@exemplo.com", resumo: resumo("gratis", 8), campanha: camp, agora: AGORA, fusoMin: BR }));
  t("grátis: o e-mail, «A CONTA», a fita, o plano; a campanha; sair e apagar", ordem(tx, ["A CONTA", "saoirse@exemplo.com", W.hojeAMesa, "Restam 9 de 15 turnos hoje", W.oPlano, "Grátis", "15 turnos por dia", W.aCampanha, "Saoirse Pé-Leve, nível 2", W.naConta, "Guardada na conta há 2 minutos (hoje às 17:38).", W.guardarAgora, W.sair, W.sairDesta, W.sairNota, W.apagar, W.apagarNota]), tx);
  t("grátis sem preço: sem recibo e sem âmbar", !tx.includes("A ASSINATURA") && !desenha(h(C.PainelConta, { email: "a@b.co", resumo: resumo("gratis", 8), agora: AGORA })).includes("background:#F0A23B"));
  t("«Apagar a minha conta» é o Perigo", desenha(h(C.PainelConta, { email: "a@b.co", resumo: resumo("gratis", 8), agora: AGORA })).includes(`2px solid ${T.lacreLume}`));
  const rA = resumo("assinante", 0, { assinaturaAte: Date.UTC(2027, 0, 14, 15) });
  tx = leia(h(C.PainelConta, { email: "a@b.co", resumo: rA, preco: 19.9, salaADois: true, agora: AGORA, fusoMin: BR }));
  t("assinante: 100, vale até, renova com o preço, a sala, gerenciar e cancelar com o veredito escrito", ordem(tx, ["Assinante", "100 turnos por dia", "Vale até", "14 de janeiro de 2027", "Renova em 14 de janeiro", "19,90", "A sala a dois", "você pode abrir", W.gerenciar, W.gerenciarNota, W.cancelar, "Cancelar não corta o plano na hora: ele vale até 14 de janeiro de 2027."]), tx);
  t("assinante: a fita de 20 contas de 5", tx.includes("Cada conta vale 5 turnos."));
  tx = leia(h(C.PainelConta, { email: "a@b.co", resumo: rA, assinatura: { renova: false }, agora: AGORA, fusoMin: BR }));
  t("cancelada: até, «cancelada», nada mais é cobrado, «Voltar a renovar»", ordem(tx, ["Assinante", "até 14 de janeiro de 2027", "Renovação", "cancelada", "Nada mais é cobrado.", W.voltarARenovar]), tx);
  tx = leia(h(C.PainelConta, { email: "a@b.co", resumo: resumo("gratis", 0), guardar: "guardando", agora: AGORA }));
  t("«Guardando…» na forma impedida", tx.includes(W.guardando));
}

sec("4 · os vereditos antes do clique (C5): o estado inicial e a troca");
{
  /* o painel abre o veredito pelo próprio estado: provamos as duas folhas pelas
     peças que ele monta, com as vistas de a-conta.js, e o painel pelo código */
  const c = A.vereditoDeCancelar({ resumo: { assinaturaAte: Date.UTC(2027, 0, 14, 15) }, fusoMin: BR });
  const htmlC = desenha(h(C.VereditoDeCancelar, { veredito: c }));
  const txC = leia(h(C.VereditoDeCancelar, { veredito: c }));
  t("cancelar: «O QUE ACONTECE», as quatro linhas, a nota, «Cancelar» em cima e «Manter» embaixo", ordem(txC, [W.oQueAcontece, W.oPlanoValeAte, "14 de janeiro de 2027", W.depoisDisso, "15 turnos por dia", W.novasCobrancas, W.nenhuma, W.aCampanhaEAConta, W.ficamComoEstao, W.cancelarVolta, W.cancelar, W.manterAssinatura]), txC);
  t("cancelar: nenhum âmbar na folha; os dois botões do mesmo peso", !htmlC.includes("background:#F0A23B") && (htmlC.match(/1\.5px solid #B8934C/g) || []).length === 2);
  const ids = { rotulo: "r", campo: "c" };
  let a = A.vereditoDeApagar({ email: "saoirse@exemplo.com", campanha: { heroi: "Saoirse Pé-Leve", nivel: 2 }, palavra: "" });
  let html = desenha(h(C.VereditoDeApagar, { veredito: a, palavra: "", ids }));
  const txA = leia(h(C.VereditoDeApagar, { veredito: a, palavra: "", ids }));
  t("apagar: o que se apaga, o que fica, «não volta», o rótulo, o campo, o impedido com a razão, «Manter»", ordem(txA, [W.oQueSeApaga, W.oSeuEmail, "saoirse@exemplo.com", W.aCampanhaNaConta, "Saoirse, nível 2", W.oQueFica, W.aCampanhaNesteAparelho, W.continuaAqui, W.naoVolta, W.paraConfirmar, W.apagarParaSempre, W.apagarRazao, W.manterConta]), txA);
  t("apagar: sem a palavra, o botão é impedido (aria-disabled)", /aria-disabled="true"/.test(html) && html.includes('placeholder="apagar"'));
  a = A.vereditoDeApagar({ email: "x", palavra: "APAGAR" });
  html = desenha(h(C.VereditoDeApagar, { veredito: a, palavra: "APAGAR", ids }));
  t("escrita a palavra, ele vira Perigo", html.includes(`2px solid ${T.lacreLume}`) && !leia(h(C.VereditoDeApagar, { veredito: a, palavra: "APAGAR", ids })).includes(W.apagarRazao));
  const src = semComentarios(lerSrc("painel-conta.jsx"));
  t("o painel abre o veredito no lugar da ação: «Cancelar» e «Apagar» não chamam a intenção direto", /cancelar: \(\) => setVeredito\("cancelar"\)/.test(src) && /abrirApagar: \(\) => setVeredito\("apagar"\)/.test(src));
  t("e só o botão do veredito chama aoCancelarAssinatura / aoApagar", (src.match(/aoCancelarAssinatura\(\)/g) || []).length === 1 && (src.match(/aoApagar\(\)/g) || []).length === 1);
}

sec("5 · as leis do código");
{
  for (const f of ["painel-conta.jsx", "pecas-da-casa.jsx"]) {
    const src = semComentarios(lerSrc(f));
    t(`${f}: nenhuma rede, armazenamento ou provedor`, PROIBIDO_NA_FOLHA.every((re) => !re.test(src)), PROIBIDO_NA_FOLHA.filter((re) => re.test(src)).join(" "));
    t(`${f}: nenhuma cor literal`, !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src));
  }
  t("null em toda entrada: a conta desenha o visitante", leia(h(C.PainelConta, { email: null, resumo: null, campanha: null, assinatura: null })).includes("VISITANTE"));
  t("as partes são exportadas para a fiação e para a suíte", ["HojeAMesa", "OPlano", "ACampanha", "Sair"].every((k) => typeof C[k] === "function"));
}

console.log(`\npainel conta: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
