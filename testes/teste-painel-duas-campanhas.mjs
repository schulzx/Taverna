/* DUAS CAMPANHAS, UM LUGAR — A FOLHA (pacote CT2a, 17/12/2026)

   src/painel-duas-campanhas.jsx contra formas.md §«CT» §8 e §14, desenhado
   em Node:
   · nenhuma campanha vem escolhida; o principal é impedido com a razão;
   · escolhida uma, «O QUE ACONTECE» aparece ANTES do clique, e a intenção
     manda baixar a que sai antes de trocar;
   · o grupo de rádio: role=radiogroup, aria-checked, um só na ordem do Tab;
   · «Decidir depois» é a saída e não toca em nada;
   · null em toda entrada; nenhuma rede, armazenamento ou provedor. */
import { aCasaEmNode, lerSrc, PROIBIDO_NA_FOLHA, semComentarios } from "./casa-no-node.mjs";
import * as A from "../src/a-conta.js";
import { FOLHA_DA_CASA } from "../src/estilo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const { R, h, desenha, leia } = await aCasaEmNode();
const D = R.DUAS;
const W = A.PALAVRAS_DAS_DUAS_CAMPANHAS;
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const BR = -180;
const ordem = (txt, partes) => { let i = 0; for (const p of partes) { const j = txt.indexOf(p, i); if (j < 0) return false; i = j + p.length; } return true; };
const save = (nome, salvoEm, extra) => ({ personagem: { nome, nivel: 3, raca: "Humana", classe: "Ladina" }, salvoEm, dia: 4, cidadeAtual: "Vau Cinzento", ...(extra || {}) });
const aparelho = save("Saoirse Pé-Leve", AGORA - 3600e3);
const conta = save("Brann Forja-Fria", AGORA - 86400e3);
const props = { aparelho, conta, agora: AGORA, fusoMin: BR };

sec("1 · nada escolhido (D1)");
{
  const el = h(D.PainelDuasCampanhas, props);
  const html = desenha(el), tx = leia(el);
  t("a casa, «Decidir depois», o título, a pergunta, os dois cartões, o principal, o pé — na ordem",
    ordem(tx, [W.casa, W.decidirDepois, W.titulo, W.pergunta, W.origem.aparelho, "Saoirse Pé-Leve", W.lugar, "Vau Cinzento", W.diaDeJogo, W.ultimaJogada, W.maisRecente, W.origem.conta, "Brann Forja-Fria", W.continuar, W.razao, W.pe]), tx);
  t("NENHUMA CAMPANHA VEM ESCOLHIDA", (html.match(/aria-checked="true"/g) || []).length === 0 && (html.match(/aria-checked="false"/g) || []).length === 2);
  t("o principal é impedido, com a razão", /aria-disabled="true"/.test(html) && tx.includes(W.razao));
  t("nenhum âmbar sem escolha", !html.includes("background:#F0A23B"));
  t("sem escolha, «O QUE ACONTECE» não aparece", !tx.includes(W.oQueAcontece));
  t("o grupo de rádio: radiogroup, e um só cartão na ordem do Tab", /role="radiogroup"/.test(html) && (html.match(/role="radio"[^>]*tabindex="0"/gi) || []).length === 1);
  t("cada cartão tem o rótulo inteiro para o leitor de tela", /aria-label="NESTE APARELHO: Saoirse Pé-Leve, /.test(html));
  t("«A mais recente das duas» marca só a do aparelho", (tx.match(new RegExp(W.maisRecente, "g")) || []).length === 1);
  t("na mesa, 920; no celular, 359 e os cartões empilham", html.includes(`width:${FOLHA_DA_CASA.larguras.duas}px`) && (() => { const c = desenha(h(D.PainelDuasCampanhas, { ...props, telefone: true })); return c.includes(`width:${FOLHA_DA_CASA.larguras.celular}px`) && c.includes("flex-direction:column"); })());
  t("a chave «Com aviso»", html.includes('data-chave="comAviso"'));
}

sec("2 · escolhida uma: o veredito antes do clique (D2)");
{
  for (const [fica, sai, nomeFica, nomeSai] of [["conta", "aparelho", "Brann Forja-Fria", "Saoirse Pé-Leve"], ["aparelho", "conta", "Saoirse Pé-Leve", "Brann Forja-Fria"]]) {
    const v = A.vistaDasDuas({ ...props, escolhida: fica });
    const el = h(D.CorpoDasDuas, { vista: v, aoContinuar: () => {} });
    const html = desenha(el), tx = leia(el);
    t(`fica «${fica}»: o cartão marcado, «ESTA CONTINUA»`, (html.match(/aria-checked="true"/g) || []).length === 1 && (/aria-checked="true"[^>]*data-origem="(\w+)"/.exec(html) || [])[1] === fica && tx.includes(W.estaContinua));
    t(`fica «${fica}»: «O QUE ACONTECE» — a que continua, a que sai, e o arquivo baixado antes`, ordem(tx, [W.oQueAcontece, nomeFica, W.continua, nomeSai, sai === "aparelho" ? W.saiDoAparelho : W.saiDaConta, "Antes de sair, a campanha de"]), tx);
    t(`fica «${fica}»: «Continuar com {nome}», aceso`, tx.includes(`Continuar com ${nomeFica.split(" ")[0]}`) && html.includes("background:#F0A23B"));
    t(`fica «${fica}»: a intenção diz o que fica, o que sai e o que se baixa`, v.principal.intencao && v.principal.intencao.fica === fica && v.principal.intencao.sai === sai && v.principal.intencao.baixar === sai);
  }
  const v = A.vistaDasDuas({ ...props, escolhida: "conta", falhou: true });
  const el = h(D.CorpoDasDuas, { vista: v });
  t("o arquivo falhou: a frase anunciada, e nada mudou", /role="alert"/.test(desenha(el)) && leia(el).includes(W.falhou));
}

sec("3 · as leis");
{
  const src = semComentarios(lerSrc("painel-duas-campanhas.jsx"));
  t("nenhuma rede, armazenamento ou provedor", PROIBIDO_NA_FOLHA.every((re) => !re.test(src)), PROIBIDO_NA_FOLHA.filter((re) => re.test(src)).join(" "));
  t("nenhuma cor literal", !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src));
  t("o estado começa vazio (useState(\"\")): nada pré-escolhido no código", /useState\(""\)/.test(src));
  t("«Decidir depois» é a saída: só chama aoDecidirDepois", /saida=\{W\.decidirDepois\} aoSair=\{aoDecidirDepois\}/.test(src));
  t("null em toda entrada: sem as duas, nada desenhado", desenha(h(D.PainelDuasCampanhas, { aparelho: null, conta: null })) === "");
  t("a mesma campanha nos dois lados não pergunta", desenha(h(D.PainelDuasCampanhas, { aparelho, conta: aparelho, agora: AGORA })) === "");
  t("nenhuma palavra de bastidor", !/login|logout|cadastro|sessão|token|sincroniz|nuvem|premium|upgrade|créditos|chamadas/i.test(leia(h(D.PainelDuasCampanhas, props))));
  t("o grupo é exportado para a fiação", typeof D.GrupoDeCampanhas === "function");
}

console.log(`\nduas campanhas: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
