/* A CONTA NA REDE — o adaptador do cliente (pacote CT2b, 18/12/2026)

   src/a-conta-na-rede.js é o único lugar por onde o jogo fala com «as
   contas». Não há provedor ainda: o que se prova é o CONTRATO (que o
   adaptador de verdade vai cumprir), no adaptador de ensaio e no lado
   seguro (`comRede`), e a resposta certa para «não há provedor».
   · o contrato: os métodos, as voltas, nenhum lança;
   · o ensaio: entrar pelo link e pelo Google, sair, apagar, guardar e
     trazer a campanha, o direito, sem conexão;
   · sem provedor: a conta não existe, ninguém está logado;
   · o fio: o token só vai no cabeçalho quando há sessão; o resumo do
     direito lido do cabeçalho da resposta sem confiar; a recusa do direito
     pelo campo de máquina, nunca pelo texto;
   · os nomes do fio batem com os do servidor (api/_conta.js, api/_portao.js);
   · nenhum nome de provedor em src/. */
import { readFileSync, readdirSync } from "node:fs";
import * as R from "../src/a-conta-na-rede.js";
import { resumoDoDireito, PLANOS_DE_JOGO } from "../src/o-direito-de-jogar.js";
import { SESSAO } from "../api/_conta.js";
import { RECUSAS_DO_DIREITO } from "../api/_portao.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = JSON.stringify;
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const METODOS = ["sessao", "aoMudar", "pedirOLink", "continuarComOGoogle", "sair", "apagarAConta", "lerODireito", "guardarACampanha", "trazerACampanha"];
const ehVolta = (v) => v && (v.ok === true || (v.ok === false && (v.semRede === true || Object.values(R.MOTIVOS_DA_REDE).includes(v.recusa))));

/* o temporizador da suíte: guarda e roda à mão */
const relogio = () => { const fila = []; return { agendar: (fn, ms) => fila.push({ fn, ms }), correr: () => { while (fila.length) fila.shift().fn(); }, fila }; };

sec("1 · o contrato: o feitio");
{
  for (const [nome, a] of [["sem provedor", R.comRede(R.semProvedor())], ["ensaio", R.comRede(R.adaptadorDeEnsaio({ agora: () => AGORA }))]]) {
    t(`${nome}: tem os ${METODOS.length} métodos do contrato`, METODOS.every((m) => typeof a[m] === "function"), METODOS.filter((m) => typeof a[m] !== "function").join(","));
    t(`${nome}: diz se existe`, typeof a.existe === "boolean");
  }
  t("o adaptador sem provedor não existe; o de ensaio existe", R.semProvedor().existe === false && R.adaptadorDeEnsaio().existe === true);
}

sec("2 · sem provedor: a conta não existe");
await (async () => {
  const a = R.comRede(R.semProvedor());
  t("ninguém está logado", a.sessao() === null);
  for (const m of ["pedirOLink", "continuarComOGoogle", "sair", "apagarAConta", "guardarACampanha", "trazerACampanha"]) {
    const v = await a[m]("ana@exemplo.com");
    t(`${m}: recusa sem-provedor (nunca lança, nunca finge que foi)`, v.ok === false && v.recusa === R.MOTIVOS_DA_REDE.semProvedor);
  }
  t("o direito: null (não sei)", (await a.lerODireito()) === null);
  t("aoMudar devolve o desligar e nunca chama", (() => { let n = 0; const d = a.aoMudar(() => n++); d(); return typeof d === "function" && n === 0; })());
})();

sec("3 · o ensaio: entrar, sair, apagar");
await (async () => {
  const r = relogio();
  const cru = R.adaptadorDeEnsaio({ agora: () => AGORA, agendar: r.agendar, entrarAoPedir: 1500 });
  const a = R.comRede(cru);
  const vistos = [];
  const desligar = a.aoMudar((x) => vistos.push(x.sessao));
  t("começa sem sessão", a.sessao() === null);
  t("e-mail sem forma: recusa, nada agendado", (await a.pedirOLink("ana@")).recusa === R.MOTIVOS_DA_REDE.emailSemForma && r.fila.length === 0);
  const v = await a.pedirOLink("  ana@exemplo.com ");
  t("pedir o link: ok, e ainda ninguém entrou (o link não foi aberto)", v.ok && a.sessao() === null && r.fila.length === 1 && r.fila[0].ms === 1500);
  r.correr();
  const s = a.sessao();
  t("o link aberto: a sessão tem token e o e-mail limpo", s && s.email === "ana@exemplo.com" && s.token.startsWith(R.ENSAIO.tokenPrefixo));
  t("quem ouve fica sabendo", vistos.length === 1 && vistos[0].email === "ana@exemplo.com");
  t("sair: ok, sessão null, quem ouve sabe", (await a.sair()).ok && a.sessao() === null && vistos.length === 2 && vistos[1] === null);
  t("Google: entra na hora", (await a.continuarComOGoogle()).ok && a.sessao().email === "ensaio@exemplo.com");
  t("apagar a conta: ok, e sai", (await a.apagarAConta()).ok && a.sessao() === null);
  t("apagar sem sessão: recusa sem-sessao", (await a.apagarAConta()).recusa === R.MOTIVOS_DA_REDE.semSessao);
  desligar();
  await a.continuarComOGoogle();
  t("desligado, ninguém mais ouve", vistos.length === 4);
  const semAgenda = R.comRede(R.adaptadorDeEnsaio({ entrarAoPedir: null }));
  t("entrarAoPedir null: pedir não entra sozinho", (await semAgenda.pedirOLink("bia@exemplo.com")).ok && semAgenda.sessao() === null);
})();

sec("4 · o ensaio: a campanha e o direito");
await (async () => {
  let agora = AGORA;
  const cru = R.adaptadorDeEnsaio({ agora: () => agora, sessao: { token: "ensaio.x", email: "ana@exemplo.com" } });
  const a = R.comRede(cru);
  t("trazer da conta vazia: ok, save null", J(await a.trazerACampanha()) === J({ ok: true, save: null, guardadaEm: null }));
  const save = { nomeCampanha: "A jornada de Ana", personagem: { nome: "Ana", nivel: 2 }, campanhaId: "c-" + "a".repeat(32) };
  const g = await a.guardarACampanha(save);
  t("guardar: ok, com a hora", g.ok && g.guardadaEm === AGORA);
  agora += 60000;
  const tr = await a.trazerACampanha();
  t("trazer: o mesmo save, a hora da gravação", tr.ok && tr.save.campanhaId === save.campanhaId && tr.guardadaEm === AGORA);
  t("o direito: null até o servidor dizer", (await a.lerODireito()) === null);
  const resumo = resumoDoDireito({ plano: "gratis", usadas: { hoje: 18 }, agora: AGORA });
  cru.porODireito(resumo);
  const d = await a.lerODireito();
  t("o direito: o resumo lido (sem a frase do servidor)", d && d.plano === "gratis" && d.restamHoje === resumo.restamHoje && d.momento === "perto" && !("frase" in d));
  await a.sair();
  t("sem sessão, guardar e trazer recusam", (await a.guardarACampanha(save)).recusa === "sem-sessao" && (await a.trazerACampanha()).recusa === "sem-sessao");
  const fora = R.comRede(R.adaptadorDeEnsaio({ semRede: true, sessao: { token: "ensaio.y", email: "y@exemplo.com" } }));
  for (const m of ["pedirOLink", "continuarComOGoogle", "apagarAConta", "guardarACampanha", "trazerACampanha"]) {
    t(`sem conexão: ${m} volta semRede`, (await fora[m]("y@exemplo.com")).semRede === true);
  }
})();

sec("5 · o lado seguro: nenhum método lança");
await (async () => {
  const quebrado = {};
  for (const m of METODOS) quebrado[m] = () => { throw new Error("o serviço caiu"); };
  quebrado.existe = true;
  const a = R.comRede(quebrado);
  t("sessao que lança: null", a.sessao() === null);
  t("aoMudar que lança: um desligar que não faz nada", typeof a.aoMudar(() => {}) === "function");
  for (const m of ["pedirOLink", "continuarComOGoogle", "sair", "apagarAConta", "guardarACampanha", "trazerACampanha"]) {
    const v = await a[m]("x@exemplo.com");
    t(`${m} que lança: semRede`, ehVolta(v) && v.semRede === true);
  }
  t("lerODireito que lança: null", (await a.lerODireito()) === null);
  const lixo = { existe: "sim", sessao: () => ({ token: "", email: "a@b.co" }), aoMudar: () => 7 };
  for (const m of ["pedirOLink", "continuarComOGoogle", "sair", "apagarAConta", "lerODireito", "guardarACampanha", "trazerACampanha"]) lixo[m] = async () => ({ ok: "sim", recusa: "inventada" });
  const b = R.comRede(lixo);
  t("existe que não é true: não existe", b.existe === false);
  t("sessão sem token: null", b.sessao() === null);
  t("volta de lixo: semRede (recusa inventada não passa)", (await b.pedirOLink()).semRede === true);
  t("comRede de null: sem provedor", R.comRede(null).existe === false);
  t("sessaoLida: token gigante não é sessão", R.sessaoLida({ token: "x".repeat(5000), email: "a@b.co" }) === null);
})();

sec("6 · o fio: a sessão no pedido");
{
  t("sem sessão, nenhum cabeçalho (o pedido de hoje)", J(R.cabecalhosDaSessao(null)) === "{}" && J(R.cabecalhosDaSessao({})) === "{}" && J(R.cabecalhosDaSessao({ token: "x" })) === "{}");
  t("com sessão, o token em x-taverna-sessao", J(R.cabecalhosDaSessao({ token: "tok", email: "a@b.co" })) === J({ "x-taverna-sessao": "tok" }));
  t("o nome é o que o servidor lê (api/_conta.js, SESSAO.cabecalho)", R.CABECALHO_DA_SESSAO === SESSAO.cabecalho);
}

sec("7 · o fio: o direito na resposta");
{
  const cab = (v) => ({ get: (k) => (k === R.CABECALHO_DO_DIREITO ? v : null) });
  const bom = resumoDoDireito({ plano: "visitante", usadas: { hoje: 18 }, agora: AGORA });
  const lido = R.direitoDaResposta(cab(J(bom)));
  t("o resumo do cabeçalho se lê", lido && lido.plano === "visitante" && lido.restamHoje === bom.restamHoje && lido.momento === "perto" && lido.viraEm === bom.viraEm);
  t("sem o cabeçalho (o árbitro desligado): null", R.direitoDaResposta(cab(null)) === null && R.direitoDaResposta(null) === null && R.direitoDaResposta({}) === null);
  const tortos = [
    "não é json", "{}", J({ ...bom, plano: "rei" }), J({ ...bom, restamHoje: -1 }), J({ ...bom, restamHoje: 99 }), J({ ...bom, momento: "talvez" }),
    J({ ...bom, viraEm: "x" }), J({ ...bom, tetoHoje: 1.5 }), "x".repeat(2000), J([bom]),
  ];
  t(`${tortos.length} cabeçalhos tortos: null (o navegador não acredita no que não se lê)`, tortos.every((x) => R.direitoDaResposta(cab(x)) === null));
  t("cabeçalho cujo get lança: null", R.direitoDaResposta({ get: () => { throw new Error("x"); } }) === null);
}

sec("8 · o fio: a recusa do direito");
{
  t("os motivos são os do servidor (api/_portao.js, RECUSAS_DO_DIREITO)", J([...R.MOTIVOS_DO_DIREITO].sort()) === J(Object.values(RECUSAS_DO_DIREITO).map((r) => r.motivo).sort()));
  t("e o status também", Object.values(RECUSAS_DO_DIREITO).every((r) => r.status === 429));
  t("429 + direito_do_dia: é do direito", R.recusaDoDireito(429, { motivo: "direito_do_dia", erro: "Limite diário alcançado." }));
  t("429 + direito_do_mes: é do direito", R.recusaDoDireito(429, { motivo: "direito_do_mes" }));
  /* menção não é presença: o texto igual ao do teto de sempre não decide */
  t("429 do teto do endereço: não é", !R.recusaDoDireito(429, { motivo: "teto_do_endereco", erro: "Limite diário alcançado (500 chamadas)." }));
  t("429 da casa cheia: não é", !R.recusaDoDireito(429, { motivo: "casa_cheia", erro: "Limite diário alcançado." }));
  t("o texto sozinho não decide", !R.recusaDoDireito(429, { erro: "Limite diário alcançado. direito_do_dia" }));
  t("outro status com o motivo: não é", !R.recusaDoDireito(403, { motivo: "direito_do_dia" }) && !R.recusaDoDireito(500, { motivo: "direito_do_dia" }));
  t("corpo vazio ou lixo: não é", !R.recusaDoDireito(429, null) && !R.recusaDoDireito(429, "direito_do_dia") && !R.recusaDoDireito(429, []));
}

sec("9 · o resumo do fim");
{
  const veio = { ...resumoDoDireito({ plano: "gratis", usadas: { hoje: 21 }, agora: AGORA }) };
  const fim = R.resumoDoFim(veio, null, AGORA);
  t("veio no cabeçalho e diz acabou: é ele", fim.momento === "acabou" && fim.plano === "gratis" && fim.restamHoje === 0);
  const antes = resumoDoDireito({ plano: "assinante", usadas: { hoje: 139 }, agora: AGORA, validoAte: AGORA + 864e5 * 20 });
  const semCab = R.resumoDoFim(null, antes, AGORA);
  t("sem cabeçalho: monta pelo plano de antes, com zero e a virada certa", semCab.momento === "acabou" && semCab.plano === "assinante" && semCab.restamHoje === 0 && semCab.tetoHoje === 100 && semCab.viraEm === antes.viraEm);
  const nada = R.resumoDoFim(null, null, AGORA);
  t("sem nada: o visitante, com o teto dele", nada.plano === "visitante" && nada.tetoHoje === 15 && nada.momento === "acabou");
  t("um cabeçalho que diz «perto» não fecha nada sozinho: o fim é montado", R.resumoDoFim({ ...veio, momento: "perto", restamHoje: 2 }, null, AGORA).momento === "acabou");
}

sec("10 · nenhum nome de provedor em src/");
{
  const PROVEDORES = /supabase|firebase|auth0|clerk|stripe|mercado ?pago|asaas|upstash|resend|sendgrid/i;
  const arquivos = ["a-conta-na-rede.js", "a-conta.js", "painel-entrar.jsx", "painel-conta.jsx", "pe-fechado.jsx", "painel-duas-campanhas.jsx", "pecas-da-casa.jsx"];
  const com = arquivos.filter((f) => PROVEDORES.test(readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8")));
  t("nem no adaptador, nem nas folhas da conta", com.length === 0, com.join(","));
  const SRC = readFileSync(new URL("../src/a-conta-na-rede.js", import.meta.url), "utf8");
  t("o adaptador não chama a rede sozinho (nenhum fetch, nenhum XMLHttpRequest)", !/\bfetch\s*\(|XMLHttpRequest|sendBeacon/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, "")));
  t("e não toca no armazenamento (quem lê a chave é quem chama)", !/localStorage|sessionStorage|document\.cookie/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, "")));
}

sec("11 · a porta (etapa 3): nasce fechada");
await (async () => {
  const { modoNaPorta, MODOS_DO_BETA } = await import("../src/modos.js");
  t("«conta» é uma porta sem modo, e está fechada (fora de MODOS_DO_BETA)", modoNaPorta("conta") === false && !MODOS_DO_BETA.includes("conta"));
  const chaveLigada = (k) => (k === R.PORTA_DA_CONTA.chave.armazem ? R.PORTA_DA_CONTA.chave.valor : null);
  const semChave = () => null;
  t("sem nada: fechada", J(R.contaNaPorta({})) === J({ aberta: false, ensaio: false }) && J(R.contaNaPorta(null)) === J({ aberta: false, ensaio: false }));
  for (const host of ["taverna-sooty.vercel.app", "taverna.com.br", "localhost.exemplo.com", "127.0.0.2", "", "LOCALHOST.vercel.app"]) {
    t(`a chave de ensaio em «${host}»: fechada (só vale em host local)`, R.contaNaPorta({ host, lerChave: chaveLigada }).aberta === false);
  }
  for (const host of ["localhost", "127.0.0.1", "[::1]", "taverna.localhost", "LOCALHOST"]) {
    t(`em «${host}», com a chave: aberta para ensaio`, J(R.contaNaPorta({ host, lerChave: chaveLigada })) === J({ aberta: true, ensaio: true }));
    t(`em «${host}», sem a chave: fechada`, R.contaNaPorta({ host, lerChave: semChave }).aberta === false);
  }
  t("a chave com outro valor: fechada", R.contaNaPorta({ host: "localhost", lerChave: () => "true" }).aberta === false && R.contaNaPorta({ host: "localhost", lerChave: () => 1 }).aberta === false);
  t("ler a chave que lança: fechada, sem estourar", R.contaNaPorta({ host: "localhost", lerChave: () => { throw new Error("sem armazém"); } }).aberta === false);
  /* o adaptador da casa segue a porta */
  t("porta fechada: o adaptador da casa é o sem provedor (a conta não existe)", R.adaptadorDaCasa({ host: "taverna-sooty.vercel.app", lerChave: chaveLigada }).existe === false);
  t("host local sem chave: sem provedor", R.adaptadorDaCasa({ host: "localhost", lerChave: semChave }).existe === false);
  const ensaio = R.adaptadorDaCasa({ host: "localhost", lerChave: chaveLigada }, { entrarAoPedir: null });
  t("host local com a chave: o ensaio, pelo lado seguro", ensaio.existe === true && ensaio.sessao() === null && (await ensaio.continuarComOGoogle()).ok && ensaio.sessao().email === "ensaio@exemplo.com");
})();

console.log(`\na conta na rede: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
