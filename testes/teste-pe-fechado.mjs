/* O LIMITE DO DIA — A NOTA, O PÉ FECHADO E «JOGAR MAIS» (pacote CT2a, 17/12/2026)

   src/pe-fechado.jsx contra formas.md §«CT» §7, desenhado em Node:
   · a nota de perto do fim: status, sem botão, sem âmbar, sem assinatura;
   · o pé fechado nos três casos (visitante, grátis, assinante), os três
     vínculos sempre, nenhum véu, o foco no título;
   · sem preço, nenhuma porta de assinar — e «Jogar mais» nem existe;
   · o visitante nunca lê que a conta dá mais turnos;
   · null em toda entrada; nenhuma rede, armazenamento ou provedor. */
import { aCasaEmNode, lerSrc, PROIBIDO_NA_FOLHA, semComentarios } from "./casa-no-node.mjs";
import * as A from "../src/a-conta.js";
import { resumoDoDireito } from "../src/o-direito-de-jogar.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const { R, h, desenha, leia } = await aCasaEmNode();
const L = R.LIMITE;
const W = A.PALAVRAS_DO_LIMITE;
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const BR = -180;
const r = (plano, chamadas) => resumoDoDireito({ plano, usadas: { hoje: chamadas }, agora: AGORA, validoAte: Date.UTC(2028, 0, 1) });
const ordem = (txt, partes) => { let i = 0; for (const p of partes) { const j = txt.indexOf(p, i); if (j < 0) return false; i = j + p.length; } return true; };
const AMBAR = "background:#F0A23B";

sec("1 · a nota de perto do fim (L1)");
{
  const perto = r("visitante", 18);
  const el = h(L.NotaDoDia, { resumo: perto, agora: AGORA, fusoMin: BR, aoVer: () => {} });
  const html = desenha(el), tx = leia(el);
  /* CT2d: a nota passou a dizer o dia («amanhã às 05:00»), como a folha e o pé fechado */
  t("a frase da forma e «ver»", /^Restam \d+ turnos à mesa hoje\. O dia vira (hoje|amanhã) às 05:00\. ver$/.test(tx), tx);
  t("role=status: anunciada uma vez, sem roubar o foco", /role="status"/.test(html) && !/tabindex/i.test(html));
  t("sem âmbar, sem botão principal, sem assinatura", !html.includes(AMBAR) && !/Assinar|assinatura|R\$/i.test(tx));
  t("longe do fim, nada", desenha(h(L.NotaDoDia, { resumo: r("visitante", 0), agora: AGORA, fusoMin: BR })) === "");
  t("acabou, nada (o pé fechado é que fala)", desenha(h(L.NotaDoDia, { resumo: r("visitante", 25), agora: AGORA, fusoMin: BR })) === "");
  t("sem «ver», a nota fica sem o vínculo", !leia(h(L.NotaDoDia, { resumo: perto, agora: AGORA, fusoMin: BR })).endsWith("ver"));
}

sec("2 · o pé fechado — visitante (L2)");
{
  const acabou = r("visitante", 25);
  const el = h(L.PeFechado, { resumo: acabou, agora: AGORA, fusoMin: BR });
  const html = desenha(el), tx = leia(el);
  t("a pena e o título, a frase, a campanha, «Criar conta», os vínculos — na ordem", ordem(tx, [W.fechou, "Você jogou os 15 turnos de hoje. A mesa reabre amanhã às 05:00, daqui a 11 h 20 min.", W.campanhaAparelho, "Criar conta", "Não dá mais turnos hoje.", "O Diário", "O Códex", "Guardar em arquivo"]), tx);
  t("O VISITANTE NUNCA LÊ QUE A CONTA DÁ MAIS TURNOS", !/mais turnos|turnos a mais|joga mais/i.test(tx.replace(/Não dá mais turnos hoje\./g, "")));
  t("sem preço, nenhuma porta de assinar", !/Assinar|R\$/.test(tx));
  t("nenhum véu: é uma secção no fluxo, sem position fixa", !/position:fixed/.test(html) && /^<section/.test(html.replace(/<style>[\s\S]*?<\/style>/, "")));
  t("o título leva o foco (tabIndex -1)", /<h2 id="pe-fechado-titulo" tabindex="-1"/i.test(html));
  const comPreco = leia(h(L.PeFechado, { resumo: acabou, preco: 19.9, agora: AGORA, fusoMin: BR }));
  t("com preço: «Criar conta» e «Assinar», com o preço na segunda linha", ordem(comPreco, ["Criar conta", "Assinar", "100 turnos por dia", "19,90"]), comPreco);
  t("no celular, as propostas empilham", desenha(h(L.PeFechado, { resumo: acabou, preco: 19.9, agora: AGORA, fusoMin: BR, telefone: true })).includes("flex-direction:column"));
}

sec("3 · o pé fechado — grátis e assinante (L3, L4)");
{
  const g = leia(h(L.PeFechado, { resumo: r("gratis", 25), temConta: true, agora: AGORA, fusoMin: BR }));
  t("grátis sem preço: só os vínculos, a campanha guardada na conta", ordem(g, [W.fechou, W.campanhaConta, "O Diário", "O Códex", "Guardar em arquivo"]) && !/Criar conta|Assinar/.test(g), g);
  const gp = leia(h(L.PeFechado, { resumo: r("gratis", 25), temConta: true, preco: 19.9, agora: AGORA, fusoMin: BR }));
  t("grátis com preço: «Assinar», e não «Criar conta»", gp.includes("Assinar") && !gp.includes("Criar conta"));
  const a = leia(h(L.PeFechado, { resumo: r("assinante", 205), temConta: true, preco: 19.9, agora: AGORA, fusoMin: BR }));
  t("o assinante não vê nada à venda", ordem(a, [W.fechou, "Você jogou os 100 turnos de hoje: é o que a mesa aguenta num dia.", "O Diário"]) && !/Assinar|Criar conta|R\$/.test(a), a);
  t("antes de acabar, o pé fechado não existe", desenha(h(L.PeFechado, { resumo: r("visitante", 18), agora: AGORA, fusoMin: BR })) === "");
}

sec("4 · «Jogar mais» (L5)");
{
  t("sem preço, a folha não existe", desenha(h(L.PainelJogarMais, { resumo: r("visitante", 25), agora: AGORA, fusoMin: BR })) === "");
  const el = h(L.PainelJogarMais, { resumo: r("gratis", 25), temConta: true, preco: 19.9, agora: AGORA, fusoMin: BR });
  const tx = leia(el);
  t("com preço: a casa, o título, a fita, a hora, o recibo, o que muda agora", tx.includes("A CASA") && tx.includes("19,90") && tx.includes("Assinar") && tx.includes("A ASSINATURA"), tx);
  t("o assinante não abre «Jogar mais»", desenha(h(L.PainelJogarMais, { resumo: r("assinante", 205), temConta: true, preco: 19.9, agora: AGORA, fusoMin: BR })) === "");
}

sec("5 · as leis");
{
  const src = semComentarios(lerSrc("pe-fechado.jsx"));
  t("nenhuma rede, armazenamento ou provedor", PROIBIDO_NA_FOLHA.every((re) => !re.test(src)), PROIBIDO_NA_FOLHA.filter((re) => re.test(src)).join(" "));
  t("nenhuma cor literal", !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src));
  t("null em toda entrada: nada desenhado, nada estoura", desenha(h(L.NotaDoDia, { resumo: null })) === "" && desenha(h(L.PeFechado, { resumo: null, preco: null })) === "" && desenha(h(L.PainelJogarMais, { resumo: null, preco: null })) === "");
  const tudo = [leia(h(L.PeFechado, { resumo: r("visitante", 25), preco: 19.9, agora: AGORA })), leia(h(L.NotaDoDia, { resumo: r("visitante", 18), agora: AGORA }))].join(" ");
  t("nenhuma palavra de bastidor", !/login|logout|cadastro|sessão|token|sincroniz|nuvem|premium|upgrade|créditos|chamadas/i.test(tudo));
}

console.log(`\npé fechado: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
