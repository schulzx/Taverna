/* ENTRAR — A FOLHA (pacote CT2a, 17/12/2026)

   src/painel-entrar.jsx contra formas.md §«CT» §5 e §14, desenhada em Node:
   cada um dos dez estados desenha o que a forma diz, na ordem dela; o campo
   tem type/autocomplete/inputmode de e-mail e o erro ligado; o impedido é
   aria-disabled com a razão; o visitante não lê que a conta dá turnos; e a
   folha não chama rede, não lê o armazenamento, não nomeia provedor. */
import { aCasaEmNode, lerSrc, PROIBIDO_NA_FOLHA, semComentarios } from "./casa-no-node.mjs";
import * as A from "../src/a-conta.js";
import { resumoDoDireito } from "../src/o-direito-de-jogar.js";
import { MARCA_DE_TERCEIRO, FOLHA_DA_CASA } from "../src/estilo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const { R, h, desenha, leia } = await aCasaEmNode();
const E = R.ENTRAR;
const W = A.PALAVRAS_DA_ENTRADA;
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const BR = -180;
const folha = (estado, extra) => h(E.PainelEntrar, { estado, agora: AGORA, fusoMin: BR, ...(extra || {}) });
const ordem = (txt, partes) => { let i = 0; for (const p of partes) { const j = txt.indexOf(p, i); if (j < 0) return false; i = j + p.length; } return true; };

sec("1 · vazio (B1, B2): a ordem da forma");
{
  const html = desenha(folha(A.entradaNova()));
  const tx = leia(folha(A.entradaNova()));
  t("cabeçalho, a razão, a promessa, o Google, «ou», o rótulo, o botão, sem senha, o que a casa guarda, os vínculos",
    ordem(tx, ["A CASA", "Voltar", "ENTRAR", W.razao, W.naoMuda, W.google, W.ou, W.rotuloEmail, W.receber, W.razaoVazio, W.semSenha, W.guarda, W.termos, W.privacidade]), tx);
  t("o campo é de e-mail: type, autocomplete, inputmode", /type="email"/.test(html) && /autoComplete="email"|autocomplete="email"/i.test(html) && /inputMode="email"|inputmode="email"/i.test(html));
  t("o convite é «nome@exemplo.com»", html.includes('placeholder="nome@exemplo.com"'));
  t("o botão do link é impedido: aria-disabled, tracejado, com a razão descrita", /aria-disabled="true"[^>]*aria-describedby="[^"]+"/.test(html) && /dashed/.test(html));
  t("um âmbar por folha: nenhum principal aceso no vazio", !html.includes("background:#F0A23B"));
  t("o Google é o primeiro foco (§14)", /data-casa-foco="google"/.test(html));
  t("o botão do Google tem o texto aprovado e as cores da marca", tx.includes("Continuar com o Google") && html.includes(MARCA_DE_TERCEIRO.google.fundo) && html.includes(MARCA_DE_TERCEIRO.google.contorno) && html.includes(MARCA_DE_TERCEIRO.google.texto));
  t("o «G» tem as quatro cores do logotipo padrão", Object.values(MARCA_DE_TERCEIRO.google.cores).every((c) => html.includes(c)));
  t("na mesa, a folha tem 460; no celular, 359", html.includes(`width:${FOLHA_DA_CASA.larguras.uma}px`) && desenha(folha(A.entradaNova(), { telefone: true })).includes(`width:${FOLHA_DA_CASA.larguras.celular}px`));
}

sec("2 · os estados do formulário");
{
  let e = A.aoEscrever(A.entradaNova(), "saoirse@exemplo.com");
  let html = desenha(folha(e));
  t("1 · e-mail escrito: o principal acende (o âmbar)", html.includes("background:#F0A23B") && leia(folha(e)).includes(W.receber) && !leia(folha(e)).includes(W.razaoVazio));
  const inc = A.aoPedirOLink(A.aoEscrever(A.entradaNova(), "saoirse@exemplo"), AGORA).estado;
  html = desenha(folha(inc));
  t("2 · incompleto: a cruz, a frase em ink, aria-invalid e o erro ligado ao campo", leia(folha(inc)).includes(W.incompleto) && /aria-invalid="true"/.test(html) && /role="alert"/.test(html) && /aria-describedby="[^"]*-erro"/.test(html));
  t("2 · o campo em Erro tem a borda do perigo", html.includes("2px solid #8A2414"));
  const env = A.aoPedirOLink(e, AGORA).estado;
  html = desenha(folha(env));
  t("3 · enviando: o campo impedido (tracejado), «Enviando…», nada some do lugar", leia(folha(env)).includes(W.enviando) && /data-estado="impedido"/.test(html) && leia(folha(env)).includes(W.google) && leia(folha(env)).includes(W.rotuloEmail));
  const sr = A.aoVoltarOPedido(env, { semRede: true });
  t("7 · sem conexão: a frase e «Tentar de novo»; o e-mail continua escrito", leia(folha(sr)).includes(W.semRede) && leia(folha(sr)).includes(W.tentarDeNovo) && desenha(folha(sr)).includes('value="saoirse@exemplo.com"'));
  const r = resumoDoDireito({ plano: "visitante", usadas: { hoje: 21 }, agora: AGORA });
  t("9 · pelo limite: a hora escrita e «guardar a campanha»", leia(folha(A.entradaNova({ abertaPor: "limite" }), { resumo: r })).includes("A conta não dá mais turnos hoje: a mesa reabre amanhã às 05:00. O que a conta faz é guardar a campanha."));
  const t10 = leia(folha(A.entradaNova({ abertaPor: "assinar" })));
  t("10 · para assinar: «PASSO 1 DE 2» e o preço antes de cobrar", t10.includes(W.casaPasso) && t10.includes(W.razaoAssinar));
}

sec("3 · o link foi enviado, a espera, o vencido e o entrou");
{
  const enviado = A.aoVoltarOPedido(A.aoPedirOLink(A.aoEscrever(A.entradaNova(), "saoirse@exemplo.com"), AGORA).estado, { ok: true }, AGORA);
  let tx = leia(h(E.PainelEntrar, { estado: enviado, agora: AGORA + 12000 }));
  t("4 · a carta, o título, o e-mail, o recibo do link, a nota do aparelho, a espera, «Usar outro e-mail»",
    ordem(tx, [W.titulo.enviado, W.enviadoPara, "saoirse@exemplo.com", W.abra, W.linkValePor, "1 hora", W.funciona, W.umaVez, W.notaDoAparelho, W.mandarOutro, "Dá para pedir outro em 48 s.", W.outroEmail]), tx);
  t("4 · o foco vai ao título", /data-casa-foco="titulo"/.test(desenha(h(E.PainelEntrar, { estado: enviado, agora: AGORA }))));
  const html5 = desenha(h(E.PainelEntrar, { estado: enviado, agora: AGORA + 60000 }));
  tx = leia(h(E.PainelEntrar, { estado: enviado, agora: AGORA + 60000 }));
  t("5 · a espera acabou: «Mandar outro link» secundário e a caixa de spam", tx.includes(W.spam) && !tx.includes("Dá para pedir outro em"));
  t("5 · só «Já dá para pedir outro link» é anunciado (status), a contagem não", /role="status"[^>]*>Já dá para pedir outro link</.test(html5) && !/role="status"[^>]*>Dá para/.test(desenha(h(E.PainelEntrar, { estado: enviado, agora: AGORA + 1000 }))));
  tx = leia(folha(A.aoLinkVencido(A.entradaNova(), "saoirse@exemplo.com")));
  t("6 · «O LINK NÃO VALE MAIS»: a frase, o campo, «Receber outro link», «ou», o Google", ordem(tx, [W.titulo.vencido, "Cada link vale por 1 hora", W.rotuloEmail, W.receberOutro, W.ou, W.google]), tx);
  const save = { personagem: { nome: "Saoirse Pé-Leve", nivel: 2 }, salvoEm: AGORA };
  const entrou = A.aoEntrar(A.entradaNova(), "saoirse@exemplo.com", A.vereditoDasDuas({ aparelho: save }));
  tx = leia(folha(entrou));
  t("8 · «VOCÊ ENTROU»: o e-mail, a frase, o recibo do herói, a nota, «Voltar à mesa»", ordem(tx, [W.titulo.entrou, "saoirse@exemplo.com", W.entrou.subiu, "Saoirse Pé-Leve, nível 2", W.entrou.guardadaAgora, W.outroAparelho, W.voltarAMesa]), tx);
  t("8 · a chave «Com conta» (a etiqueta de papel)", /data-chave="comConta"/.test(desenha(folha(entrou))));
}

sec("4 · as leis");
{
  const todos = [A.entradaNova(), A.entradaNova({ abertaPor: "limite" }), A.entradaNova({ abertaPor: "assinar" }), A.aoLinkVencido(A.entradaNova(), "a@b.co")];
  const tudo = todos.map((e) => leia(folha(e, { resumo: resumoDoDireito({ plano: "visitante", usadas: { hoje: 21 }, agora: AGORA }) }))).join(" ");
  t("O VISITANTE NUNCA LÊ QUE A CONTA DÁ MAIS TURNOS", !/mais turnos|turnos a mais|jogue mais|joga mais/i.test(tudo.replace(/não dá mais turnos/g, "")));
  t("nenhuma palavra de bastidor na tela", !/login|logout|cadastro|sessão|token|sincroniz|nuvem|premium|upgrade|créditos|chamadas/i.test(tudo));
  t("nenhum preço e nenhuma porta de assinar na folha de entrar", !/R\$|Assinar\b/.test(tudo));
  const src = semComentarios(lerSrc("painel-entrar.jsx"));
  t("a folha não chama rede, não lê armazenamento, não nomeia provedor", PROIBIDO_NA_FOLHA.every((re) => !re.test(src)), PROIBIDO_NA_FOLHA.filter((re) => re.test(src)).join(" "));
  t("nenhuma cor literal na folha", !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src));
  t("null em toda entrada: a folha desenha o vazio", leia(h(E.PainelEntrar, { estado: null, resumo: null, agora: null })).includes(W.razao));
  t("o relógio vivo é um gancho exportado", typeof E.useRelogioDaCasa === "function" && typeof E.CorpoDeEntrar === "function");
}

console.log(`\npainel entrar: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
