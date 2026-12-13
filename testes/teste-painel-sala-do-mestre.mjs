/* A SALA DO MESTRE — A TELA (SM3 · 13/12/2026)

   O painel da conversa com o Mestre fora da cena (formas.md §«SM · a Sala do
   Mestre»; o motor é a SM2, a-sala-do-mestre.js). Prova, em Node:
   · a tabela SALA_DO_MESTRE diz os números da §10 (a folha a 1440, a 1280 e
     no celular; a penumbra; as faces), e a geometria pura os aplica;
   · o véu da página com a Sala aberta é max(luz, teto), nunca a soma;
   · a volta do pedido leve: o gasto do dia acabado vira o bilhete das notas,
     toda outra queda vira «não ouviu»;
   · o que cada um dos sete tipos de bilhete desenha, com o texto vindo de
     PALAVRAS_DA_SALA (e as faces em papel: as que passam cheias);
   · a porta, nos dois estados, com o nome acessível certo; a cena que espera;
   · a folha inteira (role=dialog fica na moldura; aqui o log, os atalhos, a
     mão e o bilhete em branco);
   · nenhum texto de tela fora de tabela, nenhuma cor literal, nenhuma palavra
     de bastidor;
   · a fiação no App: o campo novo no save, a volta, as portas, a cena que
     espera, o turno que não parte.
*/
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { SALA_DO_MESTRE, LUZ_DA_MESA, TETO_DO_VEU, T } from "../src/estilo.js";
import { PALAVRAS_DA_SALA, aBoasVindas, oBilheteFolheando, aRespostaDoPedido, aMesaDaSala, responderNaSala, comATroca, garantirSalaDoMestre, TIPOS_DE_BILHETE } from "../src/a-sala-do-mestre.js";
import { SOBREVIVEM_AO_DESFEITO } from "../src/guardado.js";

let bons = 0, maus = 0;
const t = (nome, cond, extra) => { if (cond) { bons++; console.log("  ok  " + nome); } else { maus++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(AQUI, "..", "src");
const ler = (f) => fs.readFileSync(path.join(SRC, f), "utf8");
const W = PALAVRAS_DA_SALA;
const S = SALA_DO_MESTRE;

const ENTRADA = `
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as P from "./painel-sala-do-mestre.jsx";
import { FacesDoD20, FolhaDeCouro, PenaQueCorre } from "./ui.jsx";
export const html = (el) => renderToStaticMarkup(el);
export { React, P, FacesDoD20, FolhaDeCouro, PenaQueCorre };
`;
const saida = path.join(AQUI, `.tmp-painel-sala-${process.pid}.mjs`);
buildSync({
  stdin: { contents: ENTRADA, resolveDir: SRC, loader: "jsx", sourcefile: "entrada-painel-sala.jsx" },
  bundle: true, format: "esm", platform: "node", outfile: saida, jsx: "automatic", logLevel: "silent", external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
  loader: { ".js": "jsx", ".webp": "file", ".png": "file" }, define: { "process.env.NODE_ENV": '"production"' },
});
const R = await import(pathToFileURL(saida).href);
fs.rmSync(saida, { force: true });
const P = R.P;
const h = R.React.createElement;
const desenha = (el) => R.html(el);
/* o texto que a tela mostra, sem marcação e sem as entidades de aspas/apóstrofos */
const texto = (html) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

sec("1 · a tabela e a geometria da folha (§3, §10)");
t("a 1440 a folha está em x 1028 com 392 (sobram 20 à direita)", S.folha.larga.x + S.folha.larga.largura + S.folha.larga.direita === 1440);
t("a 1280 a folha está em x 908 com 360 (sobram 12)", S.folha.media.x + S.folha.media.largura + S.folha.media.direita === 1280);
const g1440 = P.aFolhaNaJanela(1440, 900);
t("1440 × 900: larga, topo 20, altura 860, largura 392", g1440.forma === "larga" && g1440.estilo.top === 20 && g1440.estilo.height === 860 && g1440.estilo.width === 392 && g1440.estilo.right === 20, JSON.stringify(g1440.estilo));
const g1280 = P.aFolhaNaJanela(1280, 720);
t("1280 × 720: media, 360 de largura, enchimento 22", g1280.forma === "media" && g1280.estilo.width === 360 && g1280.enchimento.lado === 22);
t("1180 ainda é mesa; 1179 já é a do celular (a regra de §3)", P.aFolhaNaJanela(1180, 800).forma === "media" && P.aFolhaNaJanela(1179, 800).forma === "telefone");
const g800 = P.aFolhaNaJanela(800, 1000);
t("de 768 a 1179: a forma do celular, no máximo 520, centrada", g800.forma === "telefone" && g800.estilo.width === 520 && g800.estilo.left === 140, JSON.stringify(g800.estilo));
const g375 = P.aFolhaNaJanela(375, 812);
t("375 × 812: sobe da borda (520 de altura, da 292 à 812), sem o lado de baixo", g375.estilo.width === 375 && g375.estilo.height === 520 && g375.estilo.bottom === 0 && g375.semBaixo && 812 - g375.estilo.height === S.folha.telefone.topo);
const gTec = P.aFolhaNaJanela(375, 812, { alto: 480, topo: 0 });
t("com o teclado: do pé da estampa (112) ao teclado", gTec.teclado && gTec.estilo.top === 112 && gTec.estilo.top + gTec.estilo.height === 480);
t("com pouca altura útil os atalhos vão à fila única", P.aFolhaNaJanela(1440, 560).emFila === true && P.aFolhaNaJanela(1440, 900).emFila === false);
t("lixo não estoura: a janela padrão", P.aFolhaNaJanela("x", null).forma === "larga");

sec("2 · a cena em espera (§4)");
t("o véu da página com a Sala aberta é o teto (12 %), de dia e à noite", P.luzComASala({ veuDaPagina: LUZ_DA_MESA.dia.veuDaPagina }, true).veuDaPagina === TETO_DO_VEU && P.luzComASala({ veuDaPagina: 0.08 }, true).veuDaPagina === TETO_DO_VEU);
t("na masmorra não soma: continua 12 %", P.luzComASala({ veuDaPagina: 0.12 }, true).veuDaPagina === 0.12);
const luz = { veuDaPagina: 0.08, halo: 1 };
t("fechada, a luz é a mesma (o mesmo objeto)", P.luzComASala(luz, false) === luz && P.luzComASala(null, true) === null);
t("a penumbra da mesa é 20 % (§4)", S.penumbraDaSala === 0.2);
const css = P.cssDaCenaEspera();
t("a folha de estilo escurece as colunas e põe a página inerte só no pé e nos nomes", /\[data-mesa-cheia\] > aside[^}]*brightness\(0\.80\)/.test(css) && /\.tv-nome-tocavel/.test(css) && !/tv-pagina[^-]/.test(css));
t("e respeita o pouco movimento (120 ms, só opacidade)", /prefers-reduced-motion[^]*tvSalaFade 120ms/.test(css));
const espera = desenha(h(P.CenaEspera, { jogada: "Abro a porta com cuidado" }));
t("«A cena espera» com a jogada guardada, numa linha", texto(espera).includes(W.espera.comJogada) && texto(espera).includes("Abro a porta com cuidado") && /text-overflow:ellipsis/.test(espera));
t("sem jogada, «A cena espera por você.»", texto(desenha(h(P.CenaEspera, { jogada: "   " }))) === W.espera.semJogada);
t("a cena que espera não é controle (nenhum botão)", !/<button/.test(espera));

sec("3 · a volta do pedido leve");
t("402 (sem dinheiro) → o bilhete das notas", P.aVoltaDoPedido(new Error("HTTP 402")).tetoDeGasto === true);
t("a casa cheia → o bilhete das notas", P.aVoltaDoPedido(new Error("Limite diário alcançado (casa_cheia · portao)")).tetoDeGasto === true);
t("o teto do endereço → o bilhete das notas", P.aVoltaDoPedido(new Error("Limite diário alcançado (teto_do_endereco · portao)")).tetoDeGasto === true);
t("sem rede e o resto → «não ouviu»", P.aVoltaDoPedido(new Error("Failed to fetch")).semRede === true && P.aVoltaDoPedido(null).semRede === true && P.aVoltaDoPedido("HTTP 500").semRede === true);
t("a fila é a leve, com o teto de espera em tabela", P.O_PEDIDO_DA_SALA.tarefa === "leve" && P.O_PEDIDO_DA_SALA.tetoMs > 0);

sec("4 · os sete bilhetes (§6)");
const numero = { tipo: "numero", cabecalho: W.numero.cabecalho, corpo: "Para arrombar a porta:", numero: { acao: "arrombar a porta", pericia: "Atletismo", precisa: 12, preco: "Se falhar, a porta range.", faces: [12, 13, 14, 15, 16, 17, 18, 19, 20], linhaDasFaces: "9 das 20 faces passam: de 12 a 20. Você soma +2 de Atletismo.", emSeco: W.numero.emSeco } };
const bilhetes = {
  fala: aBoasVindas(),
  fato: { tipo: "fato", cabecalho: W.fato.cabecalho, corpo: "Bram é o ferreiro da praça.", fontes: [{ rotulo: W.fato.fontes[0], frase: "Ele mesmo, ontem." }] },
  numero,
  naoSabe: { tipo: "naoSabe", cabecalho: W.naoSabe.cabecalho, corpo: "Quem mandou o bilhete, você ainda não sabe.", onde: "Na casa do escrivão." },
  folheando: oBilheteFolheando(),
  naoOuviu: aRespostaDoPedido({ semRede: true }),
  jogada: { tipo: "jogada", cabecalho: W.jogada.cabecalho, corpo: W.jogada.corpo, acao: { rotulo: W.jogada.acao, texto: "Ataco o guarda" }, nota: W.jogada.preco },
};
t("os sete tipos do motor estão todos aqui", TIPOS_DE_BILHETE.every((k) => bilhetes[k] && bilhetes[k].tipo === k));
const H = {};
for (const k of TIPOS_DE_BILHETE) H[k] = desenha(h(P.BilheteDoMestre, { bilhete: bilhetes[k], aoAcao: () => {} }));
t("cada um desenha o seu tipo", TIPOS_DE_BILHETE.every((k) => H[k].includes(`data-bilhete="${k}"`)));
t("fala: o cabeçalho «O Mestre», o corpo e a nota das boas-vindas", texto(H.fala).startsWith(W.fala.cabecalho) && texto(H.fala).includes(W.boasVindas.corpo) && texto(H.fala).includes(W.boasVindas.nota));
t("fato: a resposta e a fonte, com o rótulo de quem contou", texto(H.fato).includes("Bram é o ferreiro") && texto(H.fato).includes(W.fato.fontes[0]) && texto(H.fato).includes("Ele mesmo, ontem."));
t("número: «Precisa de» e o 12 sublinhado, a perícia, o preço em brasa", texto(H.numero).includes(W.numero.precisa) && /data-precisa="12"[^>]*text-decoration:underline/.test(H.numero) && texto(H.numero).includes("Atletismo") && H.numero.includes("Se falhar, a porta range."));
t("número: as 20 faces em papel, 9 cheias de tinta, com o nome «passam: de 12 a 20»", (H.numero.match(/data-passa="sim"/g) || []).length === 9 && (H.numero.match(/data-passa="nao"/g) || []).length === 11 && H.numero.includes('data-faces="papel"') && H.numero.includes('aria-label="passam: de 12 a 20"'));
t("número: «Nada foi rolado.» (nenhum dado se lança aqui)", texto(H.numero).includes(W.numero.emSeco));
t("as faces: nenhuma e todas têm nome próprio", P.nomeDasFaces({ faces: [] }) === P.PALAVRAS_DO_PAINEL_DA_SALA.nenhumaFace && P.nomeDasFaces({ faces: Array.from({ length: 20 }, (_, i) => i + 1) }) === P.PALAVRAS_DO_PAINEL_DA_SALA.todasAsFaces && P.facesDoNumero(null).length === 20);
t("não sabe: a carta de costas, o corpo e «Onde se descobre»", H.naoSabe.includes(`aria-label="${P.PALAVRAS_DO_PAINEL_DA_SALA.carta}"`) && texto(H.naoSabe).includes("você ainda não sabe") && texto(H.naoSabe).toLowerCase().includes(W.naoSabe.onde.toLowerCase()) && texto(H.naoSabe).includes("Na casa do escrivão."));
t("folheando: a pena que corre, lida como estado", H.folheando.includes('role="status"') && texto(H.folheando) === W.folheando);
t("não ouviu: cabeçalho, corpo, nota e «Perguntar de novo»", texto(H.naoOuviu).includes(W.naoOuviu.corpo) && texto(H.naoOuviu).includes(W.naoOuviu.acao) && /<button/.test(H.naoOuviu));
const soNotas = desenha(h(P.BilheteDoMestre, { bilhete: aRespostaDoPedido({ tetoDeGasto: true }), aoAcao: () => {} }));
t("só as notas: sem botão de tentar de novo", texto(soNotas).includes(W.soAsNotas.corpo) && !/<button/.test(soNotas));
t("jogada: «Levar para a cena» e o preço de trocar a guardada", texto(H.jogada).includes(W.jogada.acao) && texto(H.jogada).includes(W.jogada.preco));
t("a resposta leve vira fala", aRespostaDoPedido({ texto: "A porta é de carvalho." }).tipo === "fala");
t("nenhum bilhete nulo estoura", desenha(h(P.BilheteDoMestre, { bilhete: null })) === "");
const jog = desenha(h(P.BilheteDoJogador, { texto: "Quem é o ferreiro?", naoChegou: true }));
t("o do jogador: à direita, com «não chegou» e a cruz", jog.includes('data-bilhete="jogador"') && texto(jog).includes(W.naoChegou) && jog.includes(T.lacreLume));
const div = desenha(h(P.DivisoriaDaConversa, { texto: "Praça · manhã" }));
t("a divisória é um separador com o lugar", div.includes('role="separator"') && div.includes('aria-label="Praça · manhã"') && texto(div) === "Praça · manhã");

sec("5 · a conversa e a folha");
let sala = garantirSalaDoMestre(null);
sala = comATroca(sala, { pergunta: "Quem é Bram?", resposta: bilhetes.fato, onde: { lugar: "Praça", parte: "manhã" } });
sala = comATroca(sala, { pergunta: "Qual a lua de hoje?", resposta: bilhetes.naoOuviu, onde: { lugar: "Praça", parte: "manhã" } });
const conversa = P.aConversaDaFolha(sala, [{ n: 1, pergunta: "E a ponte?" }]);
t("as boas-vindas são sempre a primeira", conversa[0].bilhete && conversa[0].bilhete.tipo === "fala" && conversa[0].bilhete.corpo === W.boasVindas.corpo);
t("a pergunta que não ouviu fica marcada «não chegou»; a outra não", conversa.filter((x) => x.tipo === "pergunta" && x.naoChegou).map((x) => x.texto).join() === "Qual a lua de hoje?");
t("a resposta sabe de que pergunta é (para «Perguntar de novo»)", conversa.some((x) => x.tipo === "resposta" && x.bilhete.tipo === "naoOuviu" && x.pergunta === "Qual a lua de hoje?"));
t("a pergunta a pensar entra no fim, com «folheando»", conversa[conversa.length - 1].bilhete.tipo === "folheando" && conversa[conversa.length - 2].texto === "E a ponte?");
t("com o teclado: o lugar, a última pergunta e o que veio depois", (() => { const u = P.ultimaTroca(conversa); return u[0].tipo === "divisoria" && u[1].texto === "E a ponte?" && u.length === 3; })());
t("ultimaTroca sem pergunta devolve o último", P.ultimaTroca([{ tipo: "resposta" }]).length === 1 && P.ultimaTroca(null).length === 0);
const familias = [{ id: "dado", rotulo: W.atalhos.nomes[0] }, { id: "sabe", rotulo: W.atalhos.nomes[1] }, { id: "recap", rotulo: W.atalhos.nomes[2] }, { id: "lugar", rotulo: W.atalhos.nomes[3] }, { id: "cena", rotulo: W.atalhos.nomes[4] }, { id: "ficha", rotulo: W.atalhos.nomes[5] }];
const folha = desenha(h(P.SalaDoMestre, { forma: "larga", conversa, familias }));
t("o cabeçalho: «Fora da cena», «Com o Mestre», o aviso e «Voltar à cena»", [W.cabecalho.sobre, W.cabecalho.titulo, W.cabecalho.aviso, W.voltar].every((x) => texto(folha).toLowerCase().includes(x.toLowerCase())));
t("a conversa é um log vivo, focável", /role="log"[^>]*aria-live="polite"[^>]*tabindex="0"/i.test(folha) || (/role="log"/.test(folha) && /aria-live="polite"/.test(folha) && /tabindex="0"/i.test(folha)));
t("os seis atalhos numa grade de três, com o rótulo «Perguntas prontas»", (folha.match(/data-atalho=/g) || []).length === 6 && /grid-template-columns:repeat\(3/.test(folha) && texto(folha).toLowerCase().includes(W.atalhos.rotulo.toLowerCase()));
t("o bilhete em branco convida e pergunta ao Mestre", folha.includes(`placeholder="${W.campo.convite}"`) && folha.includes(`aria-label="${W.campo.enviar}"`));
const mao = { familia: "recap", rotulo: W.atalhos.nomes[2], linhas: [{ texto: "O que aconteceu até aqui?", pergunta: {} }, { texto: "O que ficou para depois?", pergunta: {} }], livre: { rotulo: "Outra pergunta…", deixa: "Sobre " } };
const comMao = desenha(h(P.SalaDoMestre, { forma: "larga", conversa, familias, mao }));
t("a mão: o nome da família, «As seis» e as linhas com a seta", comMao.includes('data-mao="recap"') && texto(comMao).includes(W.atalhos.asSeis) && (comMao.match(/data-linha-da-mao/g) || []).length === 3 && !/data-atalho="O dado"/.test(comMao));
const tel = desenha(h(P.SalaDoMestre, { forma: "telefone", emFila: true, conversa, familias }));
t("no celular: os atalhos numa fila que rola, com o esbatimento à direita", /overflow-x:auto/.test(tel) && (tel.match(/data-atalho=/g) || []).length === 6);
const telTec = desenha(h(P.SalaDoMestre, { forma: "telefone", emFila: true, teclado: true, conversa, familias }));
t("com o teclado os atalhos saem", !/data-atalho=/.test(telTec) && /data-bilhete-em-branco/.test(telTec));

sec("6 · a porta (§2)");
const porta = desenha(h(P.BilheteDaPorta, {}));
t("a porta da mesa: «O Mestre», o nome acessível e o dialog que abre", texto(porta).toLowerCase() === W.porta.rotulo.toLowerCase() && porta.includes(`aria-label="${W.porta.nome}"`) && porta.includes('aria-haspopup="dialog"') && porta.includes('aria-expanded="false"'));
const portaR = desenha(h(P.BilheteDaPorta, { telefone: true, comResposta: true, aberta: false }));
t("com resposta à espera: a gota e o nome que diz que o Mestre respondeu", portaR.includes("data-gota") && portaR.includes(`aria-label="${W.porta.comResposta}"`));
t("no celular: alvo de 44", /width:44px;height:44px/.test(portaR));
t("a porta tem as medidas de §2", S.porta.desenho === 64 && S.porta.alvo.largura === 72 && S.porta.alvo.alto === 84 && S.porta.telefone.desenho === 34 && S.porta.telefone.alvo === 44);

sec("7 · as peças partilhadas não mudaram a cara de quem já as usava");
const folhaPadrao = desenha(h(R.FolhaDeCouro, { largura: 400, alto: 300 }, h("span", null, "x")));
t("a folha de couro de sempre: costura lisa por sombra, gap 22, rola", /inset 0 0 0 4px/.test(folhaPadrao) && /inset 0 0 0 5px/.test(folhaPadrao) && /gap:22px/.test(folhaPadrao) && /overflow-y:auto/.test(folhaPadrao) && !/<svg/.test(folhaPadrao));
const folhaTrac = desenha(h(R.FolhaDeCouro, { largura: 400, alto: 300, traco: 5, vao: 6, rola: false }, h("span", null, "x")));
t("a costura tracejada é o 5-6 da Sala", /stroke-dasharray="5 6"/.test(folhaTrac));
const pena = desenha(h(R.PenaQueCorre, { texto: "escreve" }));
t("a pena de sempre continua muda para o leitor de tela", /aria-hidden="true"/.test(pena) && /tv-lance-pena/.test(pena) && /data-pena="escreve"/.test(pena));
const facesAcerta = desenha(h(R.FacesDoD20, { faces: Array.from({ length: 20 }, (_, i) => ({ n: i + 1, acerta: i > 10 })), rotulo: "x" }));
t("as faces de sempre (âmbar) não viraram papel", !facesAcerta.includes('data-faces="papel"'));

sec("8 · nenhum texto de tela fora de tabela, nenhuma cor literal, nenhuma palavra de bastidor");
const fonte = ler("painel-sala-do-mestre.jsx");
const semComent = fonte.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const nosJsx = [...semComent.matchAll(/>\s*([A-Za-zÀ-ú][^<>{}\n]*?)\s*</g)].map((m) => m[1]).filter((x) => /[a-zà-ú]{2,}/i.test(x) && !/=>|&&|\|\|/.test(x));
t("nenhum texto solto dentro do JSX", nosJsx.length === 0, nosJsx.slice(0, 4).join(" | "));
const rotulosLiterais = [...semComent.matchAll(/(aria-label|placeholder|title)="([^"]+)"/g)].map((m) => m[2]);
t("nenhum aria-label/placeholder literal", rotulosLiterais.length === 0, rotulosLiterais.join(" | "));
const cores = [...semComent.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)].map((m) => m[0]);
t("nenhuma cor literal (tudo de T e alfa)", cores.length === 0, cores.join(" "));
const telaToda = [folha, comMao, tel, porta, portaR, espera, ...Object.values(H)].map(texto).join(" ");
t("a tela não diz «IA», «modelo», «fila», «sistema», «servidor» nem «Sala do Mestre»", !/\b(IA|modelo|fila|sistema|servidor)\b/i.test(telaToda) && !/sala do mestre/i.test(telaToda));

sec("9 · a fiação no App");
const app = ler("App.jsx");
t("o campo novo vai ao save, e volta pelo garantir", /salaDoMestre: salaDoMestreRef\.current/.test(app) && /porASalaDoMestre\(sv\.salaDoMestre\)/.test(app));
t("a campanha nova começa sem conversa", /porASalaDoMestre\(null\); \} catch \(e\) \{ calou\("SM3 · a conversa com o Mestre na campanha nova"/.test(app));
t("desfazer um turno não apaga a conversa", SOBREVIVEM_AO_DESFEITO.includes("salaDoMestre"));
t("com a Sala aberta nenhum turno parte (agir e lancarODado)", (app.match(/if \(salaDoMestreAbertaRef\.current\) return;/g) || []).length === 2);
t("o turno nunca lê a conversa: fora de REFS_DO_PEDIDO", (() => { const i = app.indexOf("REFS_DO_PEDIDO"); if (i < 0) return true; const bloco = app.slice(i, i + 4000); return !/salaDoMestre/.test(bloco); })());
t("a pergunta livre vai pela fila leve de sempre", /chamarModelo\([^;]*"texto", "leve"\)/.test(app.slice(app.indexOf("const chamarLeveDaSala"), app.indexOf("const chamarLeveDaSala") + 400)));
t("as propostas ficam impedidas e a linha do campo vira «A cena espera»", /"data-cena-espera": "", inert: ""/.test(app) && /<CenaEspera jogada=\{entrada\} \/>/.test(app));
t("o véu da página passa por luzComASala", /luzComASala\(dadosDaMesaCheia\.luz, salaDaMesa\.aberta\)/.test(app));
t("as duas portas (celular e mesa), fora da luta, e a folha", (app.match(/<BilheteDaPorta /g) || []).length === 2 && /<PortaDaSalaDoMestre sala=\{salaDaMesa\}/.test(app) && /pode: !!\(fase === "jogo" && personagem && !emBatalha && !combate/.test(app));
const mesa = aMesaDaSala({ personagem: { nome: "Ana" }, lugar: { nome: "Praça" }, jogadaGuardada: "abro a porta" });
t("o motor responde a jogada pela tela (o bilhete «Isso é jogada»)", responderNaSala("eu ataco o guarda", mesa).resposta.tipo === "jogada");

console.log(`\n${bons} ok · ${maus} falhas`);
if (maus) process.exit(1);
