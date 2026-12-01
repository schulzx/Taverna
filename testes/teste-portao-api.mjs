/* O PORTÃO (v9.155)

   `api/narrador.js` respondia à internet inteira: sem origem, sem
   limite, sem nada. Hoje só uma pessoa conhece a URL — num beta ela
   circula, e quem a encontrasse gastaria as chaves do DeepSeek e do
   Gemini de graça, sem nem abrir o jogo. Um `curl` num laço faz isso a
   noite inteira.

   O QUE ESTA SUÍTE PROTEGE, e é a parte que se esquece: que as TRÊS
   rotas estejam atrás do portão. Na primeira passada eu fechei duas e
   deixei a voz aberta — a rota mais fácil de esquecer é sempre a que não
   se parece com as outras.

   E protege a decisão de deixar passar quando o Redis some: um jogo que
   para de funcionar porque o contador caiu é pior do que um jogo sem
   contador. */

const { readFileSync, readdirSync } = await import("node:fs");
const P = await import("../api/_portao.js");

let bons = 0, maus = 0;
const t = (n, c) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n); } };
const sec = (s) => console.log("\n" + s);

/* o ambiente é global: guardo e devolvo, senão uma seção contamina a
   seguinte e o resultado vira sorte */
const guardado = { ...process.env };
const comAmbiente = (vars, fn) => {
  for (const k of ["VERCEL_URL", "ORIGENS_EXTRA", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) delete process.env[k];
  Object.assign(process.env, vars);
  try { return fn(); } finally {
    for (const k of Object.keys(process.env)) if (!(k in guardado)) delete process.env[k];
    Object.assign(process.env, guardado);
  }
};
const pedido = (headers) => ({ headers: headers || {} });

sec("1. SEM DOMÍNIO CONFIGURADO, O PORTÃO FICA ABERTO");
{
  /* É a máquina de quem desenvolve. Travar ali só ensinaria a desligar o
     portão inteiro — e portão desligado para testar é portão que vai ao
     ar desligado. */
  comAmbiente({}, () => {
    t("sem VERCEL_URL, passa", P.origemAceita(pedido({ origin: "http://localhost:5173" })).ok);
    t("e passa até sem origem nenhuma", P.origemAceita(pedido({})).ok);
    t("a lista sai vazia", P.origensPermitidas().length === 0);
  });
}

sec("2. COM DOMÍNIO, SÓ O JOGO ENTRA");
{
  comAmbiente({ VERCEL_URL: "taverna.vercel.app" }, () => {
    t("o próprio domínio entra", P.origemAceita(pedido({ origin: "https://taverna.vercel.app" })).ok);
    t("com barra no fim também", P.origemAceita(pedido({ origin: "https://taverna.vercel.app/" })).ok);
    /* O CASO QUE MOTIVOU TUDO: requisição sem `Origin` não veio de página
       nenhuma. É curl, script ou robô — um navegador SEMPRE manda este
       cabeçalho num fetch. */
    t("sem origem NÃO entra", !P.origemAceita(pedido({})).ok);
    t("e o motivo é dito", P.origemAceita(pedido({})).motivo === "sem origem");
    t("outro site não entra", !P.origemAceita(pedido({ origin: "https://malandro.example" })).ok);
    /* v9.171: O LOCALHOST PASSA A ENTRAR, e a lei mudou porque a premissa
       da v9.155 estava errada. Ela dizia que quem desenvolve não tem
       domínio configurado — mas o `vite dev` não tem `/api` e fala com a
       API DE PRODUÇÃO, onde a Vercel sempre põe `VERCEL_URL`. Resultado:
       jogar localmente devolvia 403 sempre, o léxico morria junto e o
       mundo nascia genérico sem ninguém saber por quê.

       E soltar o localhost não abre nada: `Origin` só vale vindo de
       navegador, nenhum site de verdade mora em localhost, e quem monta a
       requisição à mão já forjava qualquer origem antes disso — contra
       esse quem defende é o teto diário. */
    t("o localhost entra, mesmo com domínio", P.origemAceita(pedido({ origin: "http://localhost:5173" })).ok);
    t("e diz que é desenvolvimento", P.origemAceita(pedido({ origin: "http://localhost:5173" })).motivo === "desenvolvimento");
    t("127.0.0.1 também", P.origemAceita(pedido({ origin: "http://127.0.0.1:4173" })).ok);
    /* mas o que só PARECE local não entra: o sufixo é a armadilha óbvia */
    t("mas localhost.malandro.com não", !P.origemAceita(pedido({ origin: "http://localhost.malandro.com" })).ok);
    t("nem um caminho depois do host", !P.origemAceita(pedido({ origin: "http://localhost:5173/roubo" })).ok);
    /* pré-visualizações mudam de subdomínio a cada deploy; recusá-las
       tornaria impossível testar o que se vai publicar */
    t("pré-visualização da Vercel entra", P.origemAceita(pedido({ origin: "https://taverna-git-abc123.vercel.app" })).ok);
    t("mas não um .vercel.app com caminho estranho", !P.origemAceita(pedido({ origin: "https://taverna.vercel.app.malandro.com" })).ok);
  });
  /* domínio próprio, quando houver */
  comAmbiente({ ORIGENS_EXTRA: "https://taverna.com.br, https://www.taverna.com.br" }, () => {
    t("o domínio próprio entra", P.origemAceita(pedido({ origin: "https://taverna.com.br" })).ok);
    t("e o www também", P.origemAceita(pedido({ origin: "https://www.taverna.com.br" })).ok);
    t("um vizinho não", !P.origemAceita(pedido({ origin: "https://taverna.com" })).ok);
  });
}

sec("3. QUEM É — o melhor identificador que existe sem conta");
{
  t("lê o x-forwarded-for", P.quemE(pedido({ "x-forwarded-for": "203.0.113.7" })) === "203.0.113.7");
  /* a Vercel encadeia proxies: o primeiro é o cliente */
  t("pega o primeiro da cadeia", P.quemE(pedido({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })) === "203.0.113.7");
  t("cai no x-real-ip", P.quemE(pedido({ "x-real-ip": "198.51.100.4" })) === "198.51.100.4");
  t("e nunca fica vazio", P.quemE(pedido({})) === "desconhecido");
}

sec("4. SEM REDIS, O TETO NÃO DERRUBA NINGUÉM");
{
  /* Um jogo que para de funcionar porque o contador caiu é pior do que um
     jogo sem contador. A origem continua barrando o principal. */
  const r = await comAmbiente({}, () => P.dentroDoTeto(pedido({ "x-forwarded-for": "1.2.3.4" })));
  t("passa", r.ok);
  t("e diz que não mediu", r.medido === false);
  t("o teto tem um padrão", P.TETO_DIARIO >= 100);
}

sec("5. AS TRÊS ROTAS ESTÃO ATRÁS DO PORTÃO");
{
  /* A rota mais fácil de esquecer é a que não se parece com as outras: na
     primeira passada eu fechei o narrador e a sala, e deixei a voz — que
     gasta chave de terceiro do mesmo jeito. */
  const rotas = readdirSync("../api").filter((f) => f.endsWith(".js") && !f.startsWith("_"));
  /* 29/10 (Fase 4 do plano do motor, trilha B): eram três, e passam a
     QUATRO — nasce `turno.js`, o esqueleto do turno pelo servidor. A
     contagem existe para que uma rota nova não nasça sem ser olhada aqui, e
     esta foi: sem chave ela passa pelo mesmo portão (e as asserções abaixo
     valem para ela); com chave de licenciante a trava é a licença
     (src/licenca.js, provada em teste-licenca.mjs §8), porque o servidor
     de um licenciante não manda `Origin`. */
  /* 29/11 (P0-3, a telemetria): passam a CINCO — nasce `pulso.js`, e ela
     fica FORA do portão inteiro de propósito, e por isso sai do laço abaixo
     (a asserção mudou de lugar, não sumiu). O teto de `deixarEntrar` conta
     chamadas de IA por endereço: um evento de contagem gastaria a cota do
     jogador sem gastar IA, e olharia o endereço que a telemetria promete
     não olhar. O que se exige dela fica escrito aqui: a ORIGEM conferida
     com `origemAceita`, logo na entrada do POST, e nenhum `dentroDoTeto`.
     A suíte dela (teste-pulso.mjs) prova o resto. */
  t(`há ${rotas.length} rotas: ${rotas.join(", ")}`, rotas.length === 5);
  {
    const src = readFileSync("../api/pulso.js", "utf8");
    const corpo = src.slice(src.indexOf("export default async function handler"));
    t("pulso.js importa a origem do portão", /import \{ origemAceita \} from "\.\/_portao\.js"/.test(src));
    t("pulso.js confere a origem logo na entrada do POST", (() => { const i = corpo.indexOf("origemAceita(req)"); return i > 0 && i < 400; })());
    t("pulso.js não gasta o teto de IA do jogador", !/dentroDoTeto|deixarEntrar/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
  }
  for (const r of rotas.filter((x) => x !== "pulso.js")) {
    const src = readFileSync(`../api/${r}`, "utf8");
    t(`${r} importa o portão`, /import \{ deixarEntrar \} from "\.\/_portao\.js"/.test(src));
    /* MOVIDA (P0-2, 29/11): a chamada ganhou o segundo argumento — a rota
       diz quem é (`{ rota: "narrador" }`), porque só as que gastam IA paga
       contam no orçamento do dia. A intenção é a mesma: o portão é chamado
       com o pedido; o padrão agora aceita `(req)` e `(req, …)`. */
    t(`${r} o chama`, /await deixarEntrar\(req[,)]/.test(src));
    /* e diz a sua rota, que tem linha em ROTAS_QUE_GASTAM_IA: rota nova sem
       linha conta (o lado seguro), mas tem de ser olhada aqui */
    const nome = r.replace(/\.js$/, "");
    t(`${r} diz a rota "${nome}" ao portão, e ela tem linha na tabela do orçamento`,
      new RegExp(`deixarEntrar\\(req, \\{ rota: "${nome}" \\}\\)`).test(src) && typeof P.ROTAS_QUE_GASTAM_IA[nome] === "boolean");
    /* E LOGO NO COMEÇO DO HANDLER, que é o que garante que nada é feito
       antes: não se paga pela contagem de um robô nem se revela, pelo
       tempo de resposta, se a chave existe.

       A primeira versão desta linha comparava a POSIÇÃO NO TEXTO do
       portão com a da primeira menção a uma chave — e falhou em
       `sala.js`, onde o token aparece dentro de uma função auxiliar
       declarada antes do handler e só CHAMADA bem depois dele. Posição
       no arquivo não é ordem de execução; o que se mede agora é o corpo
       do handler. */
    const corpo = src.slice(src.indexOf("export default async function handler"));
    /* MOVIDA (P0-2): a agulha perdeu o `)` pelo mesmo motivo de cima — o
       segundo argumento. A medida (o portão nos primeiros 700 caracteres
       do handler) não mudou. */
    const iPortao = corpo.indexOf("deixarEntrar(req");
    t(`${r} fecha logo na entrada`, iPortao > 0 && iPortao < 700);
  }
}

sec("6. A RECUSA EXPLICA, E NÃO ENTREGA NADA");
{
  const bloqueado = await comAmbiente({ VERCEL_URL: "taverna.vercel.app" }, () => P.deixarEntrar(pedido({ origin: "https://malandro.example" })));
  t("recusa com 403", bloqueado.status === 403);
  t("e uma frase de gente", /só responde ao jogo/.test(bloqueado.erro));
  /* a recusa NÃO diz qual origem seria aceita: dizer seria entregar a
     chave da fechadura junto com o aviso de que ela existe */
  t("sem entregar o domínio certo", !/vercel\.app/.test(bloqueado.erro));
  t("sem citar variável de ambiente", !/VERCEL_URL|ORIGENS_EXTRA/.test(bloqueado.erro));
  /* v9.171: A RECUSA GANHOU DIAGNÓSTICO, e a regra de cima passou a valer
     para o CORPO INTEIRO, não só para a frase. Um 403 mudo custou uma
     tarde: o léxico e o Mestre morriam juntos e nada dizia por quê. Agora
     o motivo e a origem RECEBIDA viajam — a origem é o que o próprio
     pedido mandou, então devolvê-la não informa nada de novo a quem
     pediu. O que não viaja, e não pode voltar a viajar, é a lista de
     permitidas: essa é a chave da fechadura. */
  t("agora diz o motivo", bloqueado.motivo === "origem não autorizada");
  t("e ecoa a origem recebida", bloqueado.origem === "https://malandro.example");
  const corpoInteiro = JSON.stringify(bloqueado);
  t("mas o corpo NÃO entrega as permitidas", !/vercel\.app/.test(corpoInteiro) && bloqueado.permitidas === undefined);
  /* e as rotas repassam o diagnóstico — sem isso ele morre no servidor */
  for (const r of ["narrador", "sala", "voz", "turno"]) {
    const src = readFileSync(new URL(`../api/${r}.js`, import.meta.url), "utf8");
    t(`${r} repassa motivo e origem`, /motivo: p\.motivo, origem: p\.origem/.test(src));
    t(`${r} não repassa as permitidas`, !/permitidas: p\.permitidas/.test(src));
  }
  const passou = await comAmbiente({ VERCEL_URL: "taverna.vercel.app" }, () => P.deixarEntrar(pedido({ origin: "https://taverna.vercel.app" })));
  t("e o jogo entra", passou.ok);
}

/* ============================================================
   P0-2 (29/11) — O ORÇAMENTO DO DIA, ensaiado sem gastar nada

   O teto por endereço não segura muitos: mil endereços gastam mil vezes
   quinhentas. O orçamento do dia conta o jogo inteiro. Tudo abaixo corre
   contra um Redis DE MENTIRA (um Map), injetado pelo `fetch` das opções —
   nenhuma chamada sai da máquina, e a IA nem é tocada.
   ============================================================ */
const VARS_DO_ORCAMENTO = ["VERCEL_URL", "ORIGENS_EXTRA", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "TETO_GLOBAL_DO_DIA"];
/* a versão que ESPERA a promessa: a de cima devolve o ambiente antes de a
   chamada assíncrona terminar, e o estorno (que corre depois de um await)
   leria um ambiente já desfeito */
const comAmbienteEsperando = async (vars, fn) => {
  for (const k of VARS_DO_ORCAMENTO) delete process.env[k];
  Object.assign(process.env, vars);
  try { return await fn(); } finally {
    for (const k of Object.keys(process.env)) if (!(k in guardado)) delete process.env[k];
    Object.assign(process.env, guardado);
  }
};
const redisDeMentira = () => {
  const mapa = new Map();
  const idas = [];
  let queda = "";
  const fetch = async (url, init) => {
    const cmds = JSON.parse(init.body);
    idas.push(cmds);
    if (queda === "lanca") throw new Error("ECONNREFUSED");
    if (queda === "500") return { ok: false, json: async () => ({ error: "fora" }) };
    const out = cmds.map(([op, k]) => {
      if (op === "INCR") { mapa.set(k, (mapa.get(k) || 0) + 1); return { result: mapa.get(k) }; }
      if (op === "DECR") { mapa.set(k, (mapa.get(k) || 0) - 1); return { result: mapa.get(k) }; }
      if (op === "GET") return { result: mapa.has(k) ? String(mapa.get(k)) : null };
      return { result: 1 };
    });
    return { ok: true, json: async () => out };
  };
  return { fetch, mapa, idas, cair: (q) => { queda = q; } };
};
const COM_REDIS = { KV_REST_API_URL: "https://redis.de-mentira.exemplo", KV_REST_API_TOKEN: "x" };
const DIA = Date.UTC(2026, 10, 29, 15, 0, 0);
const DIA_SEGUINTE = DIA + 24 * 60 * 60 * 1000;
const de = (ip) => pedido({ "x-forwarded-for": ip });
const doDia = (r) => [...r.mapa.entries()].filter(([k]) => k.startsWith(P.ORCAMENTO_DO_DIA.prefixo + ":"));

sec("7. O TETO DO DIA SAI DE TABELA, E A VERCEL O MUDA SEM CÓDIGO");
{
  t("o padrão é 4000 chamadas", P.ORCAMENTO_DO_DIA.tetoPadrao === 4000);
  t("a variável chama-se TETO_GLOBAL_DO_DIA", P.ORCAMENTO_DO_DIA.variavel === "TETO_GLOBAL_DO_DIA");
  const com = (v) => { const a = process.env.TETO_GLOBAL_DO_DIA; if (v === undefined) delete process.env.TETO_GLOBAL_DO_DIA; else process.env.TETO_GLOBAL_DO_DIA = v; try { return P.tetoGlobalDoDia(); } finally { if (a === undefined) delete process.env.TETO_GLOBAL_DO_DIA; else process.env.TETO_GLOBAL_DO_DIA = a; } };
  t("sem variável, vale o padrão", com(undefined) === 4000);
  t("com variável, vale ela (lida a cada chamada)", com("250") === 250 && com(" 9000 ") === 9000);
  /* zero é o interruptor de emergência: a casa fechada hoje */
  t("zero é aceito: a casa fechada", com("0") === 0);
  for (const torto of ["", "abc", "-3", "2.5", "NaN"]) t(`valor torto (${JSON.stringify(torto)}) volta ao padrão`, com(torto) === 4000);
  /* só a IA paga conta: a sala é Redis puro, a voz é o modelo grátis da Fish */
  t("narrador e turno contam; voz e sala não",
    P.ROTAS_QUE_GASTAM_IA.narrador === true && P.ROTAS_QUE_GASTAM_IA.turno === true
    && P.ROTAS_QUE_GASTAM_IA.voz === false && P.ROTAS_QUE_GASTAM_IA.sala === false);
}

sec("8. ABAIXO DO TETO PASSA; NO TETO, A CASA ESTÁ CHEIA — para todos, com o campo");
await comAmbienteEsperando({ ...COM_REDIS, TETO_GLOBAL_DO_DIA: "3" }, async () => {
  const r = redisDeMentira();
  const op = (rota, agora = DIA) => ({ rota, fetch: r.fetch, agora });
  /* três ENDEREÇOS DIFERENTES: é exatamente o caso que o teto por endereço
     não via */
  const a = await P.deixarEntrar(de("10.0.0.1"), op("narrador"));
  const idasDeUma = r.idas.length;
  const b = await P.deixarEntrar(de("10.0.0.2"), op("narrador"));
  const c = await P.deixarEntrar(de("10.0.0.3"), op("turno"));
  t("três endereços diferentes passam enquanto o dia tem folga", a.ok && b.ok && c.ok);
  t("continua UMA ida ao Redis por chamada (o dia vai no mesmo pipeline)", idasDeUma === 1 && r.idas.length === 3 && r.idas[0].length === 4);
  const cheia = await P.deixarEntrar(de("10.0.0.4"), op("narrador"));
  t("o quarto, de um endereço novo, encontra a casa cheia (429)", !cheia.ok && cheia.status === 429);
  t("a recusa tem o campo de máquina: motivo casa_cheia", cheia.motivo === "casa_cheia");
  t("e o turno também a encontra", (await P.deixarEntrar(de("10.0.0.5"), op("turno"))).motivo === "casa_cheia");
  /* o texto começa como o do teto antigo DE PROPÓSITO: o jogo em cache, que
     não conhece o campo, cai na linha do teto do dia (sem botão) */
  t("o texto serve de retaguarda ao jogo antigo (\"Limite diário alcançado\")", /^Limite diário alcançado/.test(cheia.erro));
  t("e não confunde com o do endereço (outro campo, outro texto)", cheia.erro !== P.RECUSAS_DO_PORTAO.tetoDoEndereco.erro && cheia.motivo !== P.RECUSAS_DO_PORTAO.tetoDoEndereco.motivo);
  /* o que não gasta IA não esbarra na casa cheia, nem a enche */
  const antes = JSON.stringify(doDia(r));
  const sala = await P.deixarEntrar(de("10.0.0.6"), op("sala"));
  const voz = await P.deixarEntrar(de("10.0.0.7"), op("voz"));
  t("a sala e a voz passam com a casa cheia", sala.ok && voz.ok);
  t("e não somam nada ao dia", JSON.stringify(doDia(r)) === antes && r.idas[r.idas.length - 1].length === 2);
  /* a consulta da chegada: lê, não soma */
  const cons = await P.consultarACasa(de("10.0.0.8"), { fetch: r.fetch, agora: DIA });
  t("a consulta diz que a casa está cheia, com o campo", cons.status === 200 && cons.corpo.cheia === true && cons.corpo.motivo === "casa_cheia");
  t("a consulta não soma ao dia", JSON.stringify(doDia(r)) === antes);
  t("e não diz número nenhum", !/\d/.test(JSON.stringify(cons.corpo)));
  /* A VIRADA DO DIA ZERA: a chave é do dia UTC */
  const amanha = await P.deixarEntrar(de("10.0.0.4"), op("narrador", DIA_SEGUINTE));
  t("no dia seguinte a casa reabre", amanha.ok);
  t("e a consulta do dia seguinte diz que não está cheia", (await P.consultarACasa(de("10.0.0.8"), { fetch: r.fetch, agora: DIA_SEGUINTE })).corpo.cheia === false);
  t("são duas chaves, uma por dia", doDia(r).length === 2);
});

sec("9. ENDEREÇO E DIA SÃO INDEPENDENTES — e a recusa do endereço não gasta o dia de ninguém");
await comAmbienteEsperando({ ...COM_REDIS, TETO_GLOBAL_DO_DIA: "100000" }, async () => {
  const r = redisDeMentira();
  const op = { rota: "narrador", fetch: r.fetch, agora: DIA };
  let passaram = 0;
  for (let i = 0; i < P.TETO_DIARIO; i++) if ((await P.deixarEntrar(de("203.0.113.9"), op)).ok) passaram++;
  t(`um endereço faz as suas ${P.TETO_DIARIO}`, passaram === P.TETO_DIARIO);
  const passou = await P.deixarEntrar(de("203.0.113.9"), op);
  t("a seguinte é recusada pelo endereço, com o campo teto_do_endereco", !passou.ok && passou.status === 429 && passou.motivo === "teto_do_endereco");
  t("e o texto do endereço continua a dizer o teto (é infra, vai ao console)", passou.erro.includes(String(P.TETO_DIARIO)));
  const outro = await P.deixarEntrar(de("203.0.113.10"), op);
  t("outro endereço passa: o dia ainda tem folga", outro.ok);
  /* o estorno: a recusada não ficou no dia */
  const noDia = doDia(r)[0][1];
  t(`o dia conta só as que passaram (${P.TETO_DIARIO} + 1), não a recusada`, noDia === P.TETO_DIARIO + 1);
  /* insistir depois do teto não enche a casa dos outros */
  for (let i = 0; i < 20; i++) await P.deixarEntrar(de("203.0.113.9"), op);
  t("vinte insistências do endereço barrado não somam ao dia", doDia(r)[0][1] === P.TETO_DIARIO + 1);
});
await comAmbienteEsperando({ ...COM_REDIS, TETO_GLOBAL_DO_DIA: "0" }, async () => {
  const r = redisDeMentira();
  const x = await P.deixarEntrar(de("198.51.100.1"), { rota: "narrador", fetch: r.fetch, agora: DIA });
  t("com o teto em zero, a casa está fechada desde a primeira chamada", !x.ok && x.motivo === "casa_cheia");
  /* as duas travas fechadas: fala a da casa, que não depende de quem chega */
  for (let i = 0; i < P.TETO_DIARIO + 1; i++) await P.deixarEntrar(de("198.51.100.2"), { rota: "narrador", fetch: r.fetch, agora: DIA });
  const ambas = await P.deixarEntrar(de("198.51.100.2"), { rota: "narrador", fetch: r.fetch, agora: DIA });
  t("com as duas travas fechadas, a recusa é a da casa", ambas.motivo === "casa_cheia");
});

sec("10. REDIS FORA DO AR, OU AUSENTE: A MESA SEGUE");
for (const queda of ["lanca", "500"]) {
  await comAmbienteEsperando({ ...COM_REDIS, TETO_GLOBAL_DO_DIA: "0" }, async () => {
    const r = redisDeMentira();
    r.cair(queda);
    const x = await P.deixarEntrar(de("192.0.2.1"), { rota: "narrador", fetch: r.fetch, agora: DIA });
    t(`Redis ${queda === "lanca" ? "que não responde" : "que devolve 500"}: passa, mesmo com o teto em zero`, x.ok);
    const m = await P.dentroDoTeto(de("192.0.2.1"), { rota: "narrador", fetch: r.fetch, agora: DIA });
    t("   e diz que não mediu", m.medido === false && m.ok);
    const cons = await P.consultarACasa(de("192.0.2.1"), { fetch: r.fetch, agora: DIA });
    t("   e a consulta diz que a casa não está cheia", cons.status === 200 && cons.corpo.cheia === false);
  });
}
await comAmbienteEsperando({ TETO_GLOBAL_DO_DIA: "0" }, async () => {
  let chamou = false;
  const espia = async () => { chamou = true; throw new Error("não devia"); };
  const x = await P.deixarEntrar(de("192.0.2.2"), { rota: "narrador", fetch: espia, agora: DIA });
  const cons = await P.consultarACasa(de("192.0.2.2"), { fetch: espia });
  t("sem credenciais do Redis: passa, a consulta diz livre, e nem se tenta a ligação", x.ok && cons.corpo.cheia === false && !chamou);
  /* `null` explícito nas opções não estoura (`= {}` não cobre null) */
  t("opções nulas não estouram", (await P.dentroDoTeto(de("192.0.2.2"), null)).ok);
});

sec("11. A CONSULTA PASSA PELA ORIGEM, E MORA NUMA ROTA QUE JÁ EXISTE");
{
  const fora = await comAmbienteEsperando({ VERCEL_URL: "taverna.vercel.app" }, () => P.consultarACasa(pedido({ origin: "https://malandro.example" })));
  t("de fora do jogo, a consulta é recusada (403) sem ir ao Redis", fora.status === 403 && fora.corpo.cheia === undefined);
  /* 01/12, visto no ar na v9.686: o navegador não manda `Origin` num GET da
     mesma origem, e a consulta do jogo de verdade saía 403. O pedido como o
     navegador o faz: sem `Origin`, com `Sec-Fetch-Site: same-origin`. */
  const doJogo = await comAmbienteEsperando({ VERCEL_URL: "taverna.vercel.app" }, () => P.consultarACasa(pedido({ [P.SINAL_DA_MESMA_ORIGEM.cabecalho]: P.SINAL_DA_MESMA_ORIGEM.valor })));
  t("o GET da própria página (sem Origin, com o sinal do navegador) é atendido", doJogo.status === 200 && doJogo.corpo.cheia === false);
  const semNada = await comAmbienteEsperando({ VERCEL_URL: "taverna.vercel.app" }, () => P.consultarACasa(pedido({})));
  t("sem Origin e sem o sinal (curl, robô), continua recusado", semNada.status === 403);
  const deOutroSite = await comAmbienteEsperando({ VERCEL_URL: "taverna.vercel.app" }, () => P.consultarACasa(pedido({ "sec-fetch-site": "cross-site" })));
  t("o sinal de outro site não abre nada", deOutroSite.status === 403);
  const origemRuimComSinal = await comAmbienteEsperando({ VERCEL_URL: "taverna.vercel.app" }, () => P.consultarACasa(pedido({ origin: "https://malandro.example", "sec-fetch-site": "same-origin" })));
  t("com Origin presente, quem manda é o Origin (o sinal não o desmente)", origemRuimComSinal.status === 403);
  const NARR = readFileSync("../api/narrador.js", "utf8");
  t("o GET do Narrador é a consulta, e responde sem IA nem portão de contagem",
    /req\.method === "GET"\) \{ const c = await consultarACasa\(req\)/.test(NARR));
  /* MOVIDA (01/12, na junção de P0-2 com P0-3): a asserção contava quatro
     rotas no diretório, e a telemetria nasceu no mesmo dia com a sua
     (`pulso.js`, decidida e provada à parte). A intenção era só esta: a
     CONSULTA DA CASA não custa uma função nova — ela mora no GET do
     Narrador. Mede-se isso, e não o tamanho do diretório. */
  t("a consulta da casa não ganhou função própria na Vercel (mora no GET do Narrador)",
    !readdirSync("../api").filter((f) => f.endsWith(".js") && !f.startsWith("_")).some((f) => /casa|consulta/.test(f)));
}

console.log(`\nportão v9.155: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
