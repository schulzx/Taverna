/* A CONTA — O QUE A TELA SABE (pacote CT2a, 17/12/2026)

   O módulo puro src/a-conta.js, contra a forma de mente/formas.md §«CT»:
   · o tempo na tela: a hora local de viraEm, «hoje»/«amanhã», a contagem,
     a data por extenso, a última jogada — no fuso que entra, igual em
     qualquer máquina;
   · a folha de entrar: os dez estados, as transições, o e-mail validado só
     ao pedir, a espera para pedir outro link lida de ENTRADA;
   · a conta para visitante, grátis, assinante e cancelada; os vereditos;
   · o limite do dia: perto, e o pé fechado nos três casos;
   · duas campanhas: a identidade, o veredito, nenhuma pré-escolhida;
   · as leis: a conta nunca vendida como mais turnos; sem preço, nenhuma
     porta de assinar; null em toda entrada que pode vir vazia. */
import * as A from "../src/a-conta.js";
import { resumoDoDireito, PLANOS_DE_JOGO, AVISO_DO_FIM } from "../src/o-direito-de-jogar.js";
import { LIMITE_DO_DIA } from "../src/estilo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);

const BR = -180;
/* 17:40 de Brasília de 10/03/2027 (20:40 UTC): o dia do direito vira às 05:00 do dia 11 */
const AGORA = Date.UTC(2027, 2, 10, 20, 40);
const resumo = (plano, chamadas) => resumoDoDireito({ plano, usadas: { hoje: chamadas }, agora: AGORA, validoAte: Date.UTC(2027, 0, 14, 15) + 365 * 864e5 });
const todosOsTextos = (x) => JSON.stringify(x);

sec("1 · o tempo na tela");
{
  const vira = Date.UTC(2027, 2, 11, 8);
  t("a virada é às 05:00 em Brasília", A.horaLocal(vira, BR) === "05:00");
  t("e às 08:00 em Lisboa no inverno (UTC)", A.horaLocal(vira, 0) === "08:00");
  t("«amanhã» quando a data local é a seguinte", A.hojeOuAmanha(vira, AGORA, BR) === "amanhã");
  t("«hoje» quando é a mesma data local (02:00 em Brasília)", A.hojeOuAmanha(vira, Date.UTC(2027, 2, 11, 5), BR) === "hoje");
  t("a contagem: 11 h 20 min", A.contagemAte(vira, AGORA) === "daqui a 11 h 20 min");
  t("a contagem: só minutos", A.contagemAte(AGORA + 40 * 60000, AGORA) === "daqui a 40 min");
  t("a contagem: horas cheias", A.contagemAte(AGORA + 3 * 3600000, AGORA) === "daqui a 3 h");
  t("a contagem: menos de 1 min é «em instantes»", A.contagemAte(AGORA + 30000, AGORA) === "em instantes");
  t("a data por extenso", A.dataPorExtenso(Date.UTC(2027, 0, 14, 15), BR) === "14 de janeiro de 2027");
  t("a última jogada: hoje, ontem, e a data", A.ultimaJogada(AGORA - 3 * 60000, AGORA, BR) === "hoje, às 17:37" && A.ultimaJogada(AGORA - 864e5, AGORA, BR) === "ontem, às 17:40" && A.ultimaJogada(Date.UTC(2026, 11, 15, 1, 10), AGORA, BR) === "14/12, às 22:10");
  t("guardada há 2 minutos (hoje às 17:38)", A.guardadaHa(AGORA - 2 * 60000, AGORA, BR) === "Guardada na conta há 2 minutos (hoje às 17:38).");
  t("sem relógio, nada (nunca «NaN»)", A.horaLocal(null, BR) === "" && A.contagemAte(undefined, AGORA) === "" && A.dataPorExtenso("x") === "" && A.ultimaJogada(null, AGORA) === "" && A.guardadaHa(1, null) === "");
  t("o fuso do aparelho é um número", Number.isFinite(A.fusoDoAparelho(AGORA)) && Number.isFinite(A.fusoDoAparelho("lixo")));
}

sec("2 · o e-mail tem forma");
{
  const bons_ = ["saoirse@exemplo.com", "a.b+c@sub.dominio.com.br", " ana@ana.io "];
  const maus_ = ["", "saoirse@exemplo", "saoirse@", "@exemplo.com", "ana @x.com", "ana@x.c", "ana@@x.com", "ana@x..com", null, 42, "a".repeat(250) + "@x.com"];
  t("três e-mails com forma", bons_.every((e) => A.emailComForma(e) === e.trim()));
  t("onze sem forma (inclusive null e número)", maus_.every((e) => A.emailComForma(e) === ""), maus_.filter((e) => A.emailComForma(e) !== "").join(","));
}

sec("3 · a folha de entrar: os dez estados");
{
  const W = A.PALAVRAS_DA_ENTRADA;
  let e = A.entradaNova();
  let v = A.vistaDaEntrada(e, { agora: AGORA });
  t("vazio: campo vazio, botão impedido com a razão", v.estado === "vazio" && v.campo.estado === "vazio" && v.botao.papel === "impedido" && v.botao.razao === W.razaoVazio && v.google);
  t("vazio: a promessa que não se faz", v.frases[0].texto === W.razao && v.frases[1].texto === W.naoMuda);
  e = A.aoEscrever(e, "saoirse@exemplo");
  v = A.vistaDaEntrada(e, { agora: AGORA });
  t("escrito sem forma: nenhum erro enquanto se digita, e o âmbar não acende", v.erro === null && v.campo.estado === "escrito" && v.botao.papel === "impedido");
  let p = A.aoPedirOLink(e, AGORA);
  v = A.vistaDaEntrada(p.estado, { agora: AGORA });
  t("2 · incompleto só depois de pedir; nada sai", p.pedir === "" && v.estado === "incompleto" && v.erro === W.incompleto && v.campo.estado === "erro" && v.botao.papel === "principal");
  e = A.aoEscrever(p.estado, "saoirse@exemplo.com");
  v = A.vistaDaEntrada(e, { agora: AGORA });
  t("1 · escrito com forma: o principal, e o erro sumiu ao escrever", v.estado === "escrito" && v.erro === null && v.botao.papel === "principal" && v.botao.rotulo === W.receber);
  p = A.aoPedirOLink(e, AGORA);
  v = A.vistaDaEntrada(p.estado, { agora: AGORA });
  t("3 · enviando: campo impedido, «Enviando…»; o pedido leva o e-mail", p.pedir === "saoirse@exemplo.com" && v.estado === "enviando" && v.campo.estado === "impedido" && v.botao.rotulo === W.enviando && v.botao.papel === "impedido");
  t("enviando: pedir de novo não manda outro", A.aoPedirOLink(p.estado, AGORA).pedir === "");
  const semRede = A.aoVoltarOPedido(p.estado, { semRede: true }, AGORA);
  v = A.vistaDaEntrada(semRede, { agora: AGORA });
  t("7 · sem conexão: o e-mail continua escrito, «Tentar de novo»", v.estado === "semRede" && v.erro === W.semRede && v.campo.valor === "saoirse@exemplo.com" && v.botao.rotulo === W.tentarDeNovo && v.botao.papel === "principal");
  const enviado = A.aoVoltarOPedido(p.estado, { ok: true }, AGORA);
  v = A.vistaDaEntrada(enviado, { agora: AGORA + 12000 });
  t("4 · enviado: a carta, o e-mail em negrito, o recibo do link", v.corpo === "enviado" && v.chave === "carta" && v.titulo === W.titulo.enviado && v.frases[1].voz === "forte" && v.recibo[0].valor === "1 hora" && v.recibo[1].valor === "uma vez");
  t("4 · «Dá para pedir outro em 48 s.», impedido", v.botao.papel === "impedido" && v.botao.razao === "Dá para pedir outro em 48 s." && v.outroEmail);
  t("4 · a espera sai de ENTRADA", A.esperaRestante(enviado, AGORA) === A.ENTRADA.esperaSegundos);
  t("4 · antes da espera, pedir outro não manda nada", A.aoPedirOLink(enviado, AGORA + 1000).pedir === "");
  v = A.vistaDaEntrada(enviado, { agora: AGORA + A.ENTRADA.esperaSegundos * 1000 });
  t("5 · a espera acabou: secundário, e a caixa de spam; anuncia uma vez", v.estado === "podeOutro" && v.botao.papel === "secundario" && v.botao.razao === W.spam && v.anuncio === W.jaDa);
  t("5 · e pedir outro manda", A.aoPedirOLink(enviado, AGORA + A.ENTRADA.esperaSegundos * 1000).pedir === "saoirse@exemplo.com");
  const outro = A.aoUsarOutroEmail(enviado);
  t("«Usar outro e-mail» volta ao campo, com o e-mail para editar", A.vistaDaEntrada(outro, {}).corpo === "formulario" && outro.email === "saoirse@exemplo.com");
  v = A.vistaDaEntrada(A.aoLinkVencido(A.entradaNova(), "saoirse@exemplo.com"), {});
  t("6 · o link não vale mais: a frase com a validade, o campo escrito, «Receber outro link», o Google depois", v.titulo === W.titulo.vencido && v.frases[0].texto === "Cada link vale por 1 hora e só funciona uma vez. Este já venceu ou já foi usado." && v.campo.estado === "escrito" && v.botao.rotulo === W.receberOutro && v.googleDepois);
  const r = resumo("visitante", 21);
  v = A.vistaDaEntrada(A.entradaNova({ abertaPor: "limite" }), { agora: AGORA, fusoMin: BR, resumo: r });
  t("9 · aberta pelo limite: a hora escrita, nunca «amanhã» solto", v.frases[1].texto === "A conta não dá mais turnos hoje: a mesa reabre amanhã às 05:00. O que a conta faz é guardar a campanha.");
  v = A.vistaDaEntrada(A.entradaNova({ abertaPor: "assinar" }), { agora: AGORA });
  t("10 · aberta para assinar: «PASSO 1 DE 2» e a frase do preço antes", v.casa === W.casaPasso && v.frases[0].texto === W.razaoAssinar);
  const dentro = A.aoEntrar(A.entradaNova(), "saoirse@exemplo.com", A.vereditoDasDuas({ aparelho: saveDe("Saoirse Pé-Leve", 2, AGORA), conta: null }));
  v = A.vistaDaEntrada(dentro, {});
  t("8 · entrou: a chave com conta, «VOCÊ ENTROU», o e-mail, a frase e o recibo", v.chave === "comConta" && v.titulo === W.titulo.entrou && v.frases[0].texto === "saoirse@exemplo.com" && v.frases[1].texto === W.entrou.subiu && v.recibo[0].rotulo === "Saoirse Pé-Leve, nível 2" && v.recibo[0].valor === "guardada agora" && v.voltarAMesa);
  t("lixo e null não estouram, e caem no vazio", A.vistaDaEntrada(null, null).estado === "vazio" && A.vistaDaEntrada({ fase: "x" }).estado === "vazio" && A.aoEscrever(null, null).email === "" && A.aoVoltarOPedido(null, null) .fase === "escrevendo");
  t("as transições não mutam o estado", (() => { const x = A.entradaNova(); const y = A.aoEscrever(x, "a@b.com"); return x.email === "" && y !== x; })());
  t("a validade em palavras segue ENTRADA (60 min = 1 hora)", A.ENTRADA.linkMinutos === 60 && A.validadeDoLink() === "1 hora");
}

function saveDe(nome, nivel, salvoEm, extra) {
  return { nomeCampanha: "A jornada de " + nome.split(" ")[0], personagem: { nome, nivel, raca: "Humana", classe: "Ladina", sexo: "f" }, cidadeAtual: "Monte Profundo", dia: 12, salvoEm, ...(extra || {}) };
}

sec("4 · a identidade da campanha e o veredito das duas");
{
  const idA = A.novaIdentidadeDaCampanha("semente-1", 1000), idB = A.novaIdentidadeDaCampanha("semente-1", 1001);
  t("a identidade é determinística e distingue o nascimento", idA === A.novaIdentidadeDaCampanha("semente-1", 1000) && idA !== idB && idA.startsWith("c-") && idA.length === 18);
  t("a identidade lida do save; sem campo, vazia", A.identidadeDaCampanha({ campanhaId: idA }) === idA && A.identidadeDaCampanha({}) === "" && A.identidadeDaCampanha(null) === "" && A.identidadeDaCampanha({ campanhaId: 7 }) === "");
  t("o campo é novo e aditivo", A.IDENTIDADE_DA_CAMPANHA.campo === "campanhaId");
  const ap = saveDe("Saoirse Pé-Leve", 2, AGORA - 60000, { campanhaId: idA });
  const ct = saveDe("Saoirse Pé-Leve", 3, AGORA - 864e5, { campanhaId: idA });
  let v = A.vereditoDasDuas({ aparelho: ap, conta: ct });
  t("a mesma campanha, o aparelho mais adiantado: não pergunta", v.caso === "mesma" && !v.pergunta && v.adiantada === "aparelho");
  t("e o desfecho diz «atualizada»", A.desfechoAoEntrar(v).frase === A.PALAVRAS_DA_ENTRADA.entrou.atualizada);
  v = A.vereditoDasDuas({ aparelho: ap, conta: saveDe("Brenna Mão-de-Ferro", 5, AGORA - 864e5, { campanhaId: idB }) });
  t("duas campanhas com identidades diferentes: pergunta", v.caso === "duas" && v.pergunta && v.adiantada === "" && v.maisRecente === "aparelho");
  t("e «entrou» não é a folha: abre as duas", A.desfechoAoEntrar(v).abreDuas === true);
  /* o par que separa os dois lados: o mesmo herói, sem identidade, não é a mesma campanha */
  v = A.vereditoDasDuas({ aparelho: saveDe("Saoirse Pé-Leve", 2, AGORA), conta: saveDe("Saoirse Pé-Leve", 4, AGORA - 5000) });
  t("o mesmo nome sem identidade NÃO junta: pergunta", v.caso === "duas");
  v = A.vereditoDasDuas({ aparelho: saveDe("Saoirse Pé-Leve", 2, AGORA), conta: saveDe("Saoirse Pé-Leve", 2, AGORA) });
  t("a cópia exata, sem identidade, é a mesma (nada a perguntar)", v.caso === "mesma" && v.adiantada === "");
  v = A.vereditoDasDuas({ aparelho: ap, conta: saveDe("Saoirse Pé-Leve", 2, AGORA) });
  t("uma com identidade e a outra sem: pergunta", v.caso === "duas");
  t("só o aparelho: sobe", A.vereditoDasDuas({ aparelho: ap, conta: null }).caso === "subir");
  t("só a conta: desce, «trazida da conta»", A.desfechoAoEntrar(A.vereditoDasDuas({ aparelho: {}, conta: ct })).recibo.valor === "trazida da conta");
  t("nenhuma: a frase das vazias", A.desfechoAoEntrar(A.vereditoDasDuas(null)).frase === A.PALAVRAS_DA_ENTRADA.entrou.vazias);
  t("save sem herói não é campanha", A.ladoDaCampanha({ personagem: { nome: "  " } }) === null && A.ladoDaCampanha({ personagem: null }) === null);
}

sec("5 · duas campanhas, um lugar: nenhuma pré-escolhida, e o veredito antes do clique");
{
  const W = A.PALAVRAS_DAS_DUAS_CAMPANHAS;
  const ap = saveDe("Saoirse Pé-Leve", 2, AGORA - 2 * 60000);
  const ct = { ...saveDe("Brenna Mão-de-Ferro", 5, Date.UTC(2026, 11, 15, 1, 10)), personagem: { nome: "Brenna Mão-de-Ferro", nivel: 5, raca: "Anã", classe: "Guerreira", sexo: "f" }, cidadeAtual: "Porto das Brumas", dia: 31 };
  let v = A.vistaDasDuas({ aparelho: ap, conta: ct, agora: AGORA, fusoMin: BR });
  t("os dois cartões, aparelho e conta, nenhum escolhido", v.cartoes.length === 2 && v.cartoes.every((c) => !c.escolhida) && v.escolhida === "");
  t("sem escolha: «Continuar» impedido, com a razão", v.principal.papel === "impedido" && v.principal.razao === W.razao && v.principal.intencao === null && v.acontece === null);
  t("o cartão: origem, quem, as três linhas", v.cartoes[1].rotuloOrigem === "NA SUA CONTA" && v.cartoes[1].quem === "Anã, guerreira · nível 5" && v.cartoes[1].linhas.map((l) => l.valor).join("|") === "Porto das Brumas|31|14/12, às 22:10");
  t("«A mais recente das duas.» só na mais recente", v.cartoes[0].maisRecente && !v.cartoes[1].maisRecente);
  t("o nome acessível lê tudo", v.cartoes[0].rotulo === "NESTE APARELHO: Saoirse Pé-Leve, Humana, ladina · nível 2. Lugar: Monte Profundo. Dia de jogo: 12. Última jogada: hoje, às 17:38.");
  v = A.vistaDasDuas({ aparelho: ap, conta: ct, escolhida: "conta", agora: AGORA, fusoMin: BR });
  t("escolhida a da conta: o que acontece, a que sai deste aparelho, o arquivo antes", v.acontece.linhas[0].rotulo === "Brenna Mão-de-Ferro" && v.acontece.linhas[0].valor === W.continua && v.acontece.linhas[1].valor === W.saiDoAparelho && v.acontece.nota.includes("a campanha de Saoirse é baixada em arquivo"));
  t("o principal «Continuar com Brenna», e a intenção baixa a que sai", v.principal.rotulo === "Continuar com Brenna" && v.principal.intencao.baixar === "aparelho" && v.principal.intencao.fica === "conta");
  v = A.vistaDasDuas({ aparelho: ap, conta: ct, escolhida: "aparelho", agora: AGORA, fusoMin: BR });
  t("escolhida a do aparelho: a outra «sai da conta»", v.acontece.linhas[1].valor === W.saiDaConta && v.principal.rotulo === "Continuar com Saoirse");
  t("a falha do arquivo: nada mudou", A.vistaDasDuas({ aparelho: ap, conta: ct, escolhida: "aparelho", falhou: true }).falhou === W.falhou);
  t("escolha inventada vale nenhuma", A.vistaDasDuas({ aparelho: ap, conta: ct, escolhida: "as-duas" }).escolhida === "");
  t("não sendo duas, não há folha", A.vistaDasDuas({ aparelho: ap, conta: null }) === null && A.vistaDasDuas(null) === null);
}

sec("6 · a conta: visitante, grátis, assinante, cancelada");
{
  const W = A.PALAVRAS_DA_CONTA;
  let v = A.vistaDaConta({ resumo: resumo("visitante", 7), agora: AGORA, fusoMin: BR });
  t("visitante: «VISITANTE», a chave sem conta", v.plano === "visitante" && v.titulo === "VISITANTE" && v.chave === "semConta");
  t("visitante: «Restam 10 de 15 turnos hoje» e a virada escrita", v.hoje.frase === "Restam 10 de 15 turnos hoje" && v.hoje.vira === "O dia vira amanhã às 05:00, daqui a 11 h 20 min.");
  t("visitante: a nota diz que a conta NÃO muda quanto se joga", v.oPlano.acoes[0].nota === W.entrarNota && /Não muda quanto se joga por dia/.test(W.entrarNota));
  t("visitante: «Guardar em arquivo», e nada de sair", v.aCampanha.acao.id === "guardarEmArquivo" && v.sair === null);
  t("sem preço: nenhum recibo da assinatura", v.oPlano.recibo === null);
  t("O VISITANTE NUNCA LÊ QUE A CONTA DÁ MAIS TURNOS", !/(mais turnos|turnos a mais|joga mais)/i.test(todosOsTextos(v).replace(/não (dá|muda)[^"]*/gi, "")));
  v = A.vistaDaConta({ email: "saoirse@exemplo.com", resumo: resumo("gratis", 8), campanha: { heroi: "Saoirse Pé-Leve", nivel: 2, guardadaEm: AGORA - 2 * 60000 }, agora: AGORA, fusoMin: BR });
  t("grátis: «A CONTA», 15 por dia, e a campanha na conta", v.titulo === "A CONTA" && v.oPlano.linhas[0].valor === "15 turnos por dia" && v.aCampanha.linha.rotulo === "Saoirse Pé-Leve, nível 2" && v.aCampanha.nota === "Guardada na conta há 2 minutos (hoje às 17:38).");
  t("grátis sem preço: sem recibo, sem âmbar de assinar", v.oPlano.recibo === null && v.oPlano.acoes.length === 0);
  v = A.vistaDaConta({ email: "saoirse@exemplo.com", resumo: resumo("gratis", 8), preco: 19.9, agora: AGORA, fusoMin: BR });
  t("grátis com preço: o recibo, sem a linha da sala (ela ainda não existe)", v.oPlano.recibo && v.oPlano.recibo.preco === "R$ 19,90" && v.oPlano.recibo.linhas.length === 1 && v.oPlano.recibo.linhas[0].valor === "100");
  t("o recibo não vende «a campanha na conta»", !/campanha/i.test(JSON.stringify(v.oPlano.recibo)));
  t("com a sala, a linha dela", A.reciboDaAssinatura({ preco: "19,90", salaADois: true }).linhas[1].valor === "você abre a mesa");
  t("guardar: os três estados", A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 0), guardar: "guardando" }).aCampanha.acao.papel === "impedido" && A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 0), guardar: "guardada" }).aCampanha.nota === W.guardadaAgora && A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 0), guardar: "semRede" }).aCampanha.nota === W.guardarSemRede);
  const rA = resumoDoDireito({ plano: "assinante", usadas: { hoje: 0 }, agora: AGORA, validoAte: Date.UTC(2027, 0, 14, 15) + 365 * 864e5 });
  const rAssin = { ...rA, assinaturaAte: Date.UTC(2027, 0, 14, 15) };
  v = A.vistaDaConta({ email: "a@b.co", resumo: rAssin, preco: 19.9, salaADois: true, agora: AGORA, fusoMin: BR });
  t("assinante: 100 por dia, vale até, renova, a sala", v.oPlano.linhas.map((l) => l.rotulo + "=" + l.valor).join("|") === "Assinante=100 turnos por dia|Vale até=14 de janeiro de 2027|Renova em 14 de janeiro=R$ 19,90|A sala a dois=você pode abrir");
  t("assinante: «Cancelar» diz até quando vale, antes do clique", v.oPlano.acoes[1].nota === "Cancelar não corta o plano na hora: ele vale até 14 de janeiro de 2027.");
  t("assinante: a fita de 20 contas de 5, com a legenda", v.hoje.fita.contas.length === 20 && v.hoje.fita.cada === 5 && v.hoje.fita.legenda === "Cada conta vale 5 turnos.");
  v = A.vistaDaConta({ email: "a@b.co", resumo: rAssin, assinatura: { renova: false }, agora: AGORA, fusoMin: BR });
  t("cancelada: até, «cancelada», volta ao grátis, «Voltar a renovar»", v.oPlano.linhas[1].valor === "cancelada" && v.oPlano.notas[0] === "Nada mais é cobrado. Depois dessa data você volta ao plano grátis: 15 turnos por dia." && v.oPlano.acoes[0].id === "voltarARenovar");
  t("um turno: o singular", A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 19) }).hoje.frase === "Resta 1 de 15 turnos hoje");
  /* CT2d: esta asserção dizia «Restam 15 de 15 turnos hoje» sem resumo. Mudou de
     propósito: sem resposta do servidor a folha não sabe quanto resta, e o teto
     cheio enganava quem já tinha jogado no dia. Sem resumo, nem frase nem fita. */
  t("null não estoura: visitante, e sem resumo nenhuma linha «restam»", A.vistaDaConta(null).plano === "visitante" && A.vistaDaConta({ resumo: null }).hoje.frase === "" && A.vistaDaConta({ resumo: null }).hoje.fita === null);
}

sec("7 · a fita do dia");
{
  const f = A.fitaDoDia(9, 15);
  t("15 turnos, 15 contas; 9 cheias e as gastas à direita", f.contas.length === 15 && f.contas.filter((c) => !c.gasta).length === 9 && f.contas.slice(9).every((c) => c.gasta) && f.legenda === "");
  t("o máximo da fita sai de LIMITE_DO_DIA", A.fitaDoDia(100, 100).contas.length === LIMITE_DO_DIA.maxContas);
  t("o assinante com 7 restando: 2 contas cheias (a parcial conta)", A.fitaDoDia(7, 100).contas.filter((c) => !c.gasta).length === 2);
  t("teto zero ou lixo: fita vazia", A.fitaDoDia(null, null).contas.length === 0 && A.fitaDoDia(-3, 15).contas.every((c) => c.gasta));
}

sec("8 · os vereditos: cancelar e apagar");
{
  const W = A.PALAVRAS_DA_CONTA;
  const c = A.vereditoDeCancelar({ resumo: { assinaturaAte: Date.UTC(2027, 0, 14, 15) }, fusoMin: BR });
  t("cancelar: quatro linhas de recibo", c.linhas.length === 4 && c.linhas[0].valor === "14 de janeiro de 2027" && c.linhas[1].valor === "15 turnos por dia" && c.linhas[2].valor === "nenhuma");
  t("cancelar: dois secundários do mesmo peso, «Cancelar» em cima, nenhum âmbar", c.botoes.length === 2 && c.botoes.every((b) => b.papel === "secundario") && c.botoes[0].id === "cancelar");
  let a = A.vereditoDeApagar({ email: "saoirse@exemplo.com", campanha: { heroi: "Saoirse Pé-Leve", nivel: 2 }, palavra: "" });
  t("apagar: o que se apaga e o que fica", a.apaga.linhas[0].valor === "saoirse@exemplo.com" && a.apaga.linhas[1].valor === "Saoirse, nível 2" && a.fica.linhas[0].valor === "continua aqui");
  t("apagar: sem a palavra, impedido com a razão", a.apagar.papel === "impedido" && a.apagar.razao === W.apagarRazao);
  t("apagar: a palavra, sem diferenciar maiúsculas, libera o Perigo", A.vereditoDeApagar({ palavra: " APAGAR " }).apagar.papel === "perigo" && A.vereditoDeApagar({ palavra: "Apagar" }).apagar.papel === "perigo");
  t("apagar: quase a palavra não libera", ["apaga", "apagar!", "deletar", null].every((p) => A.vereditoDeApagar({ palavra: p }).apagar.papel === "impedido"));
}

sec("9 · o limite do dia: perto, e o pé fechado nos três casos");
{
  const W = A.PALAVRAS_DO_LIMITE;
  t("livre: nada", A.vistaDoLimite({ resumo: resumo("gratis", 0), agora: AGORA, fusoMin: BR }) === null);
  let v = A.vistaDoLimite({ resumo: resumo("gratis", 17), agora: AGORA, fusoMin: BR });
  /* CT2d: a nota dizia «O dia vira às 05:00.» sem o dia; agora diz «amanhã às
     05:00», como a folha e o pé fechado (diaEHora). As duas de baixo ganham
     `agora`: sem relógio não há «hoje» nem «amanhã», e a nota não sai. */
  t("perto: «Restam 2 turnos à mesa hoje. O dia vira amanhã às 05:00.» e o «ver»", v.tipo === "perto" && v.texto === "Restam 2 turnos à mesa hoje. O dia vira amanhã às 05:00." && v.ver === "ver");
  t("perto no celular: a frase curta", A.vistaDoLimite({ resumo: resumo("gratis", 17), agora: AGORA, fusoMin: BR, telefone: true }).texto === "Restam 2 turnos hoje. O dia vira amanhã às 05:00.");
  t("perto com um: o singular", A.vistaDoLimite({ resumo: resumo("gratis", 20), agora: AGORA, fusoMin: BR }).texto === "Resta 1 turno hoje. O dia vira amanhã às 05:00.");
  t("o «perto» é o do direito (3)", AVISO_DO_FIM.turnosRestantes === 3);
  v = A.vistaDoLimite({ resumo: resumo("visitante", 21), agora: AGORA, fusoMin: BR });
  t("acabou, visitante: o título, a frase com a hora, onde está a campanha", v.tipo === "acabou" && v.titulo === W.fechou && v.frase === "Você jogou os 15 turnos de hoje. A mesa reabre amanhã às 05:00, daqui a 11 h 20 min." && v.campanha === W.campanhaAparelho);
  t("acabou, visitante, sem preço: só «Criar conta», que diz que NÃO dá mais turnos", v.propostas.length === 1 && v.propostas[0].id === "criarConta" && v.propostas[0].preco === "Guarda a campanha em qualquer aparelho. Não dá mais turnos hoje.");
  t("os três vínculos, sempre", v.vinculos.map((x) => x.texto).join("|") === "O Diário|O Códex|Guardar em arquivo");
  v = A.vistaDoLimite({ resumo: resumo("visitante", 21), preco: "19,90", agora: AGORA, fusoMin: BR });
  t("visitante com preço: «Assinar», com o preço que não quebra", v.propostas.length === 2 && v.propostas[1].preco === "100 turnos por dia: você continua hoje. R$ 19,90 por mês.");
  v = A.vistaDoLimite({ resumo: resumo("gratis", 21), temConta: true, agora: AGORA, fusoMin: BR });
  t("acabou, grátis, sem preço: nenhuma proposta; a campanha na conta", v.propostas.length === 0 && v.campanha === W.campanhaConta);
  t("acabou, grátis com preço: só «Assinar»", A.vistaDoLimite({ resumo: resumo("gratis", 21), temConta: true, preco: 19.9 }).propostas.map((p) => p.id).join() === "assinar");
  v = A.vistaDoLimite({ resumo: resumoDoDireito({ plano: "assinante", usadas: { hoje: 140 }, agora: AGORA }), temConta: true, preco: 19.9, agora: AGORA, fusoMin: BR });
  t("acabou, assinante: nada à venda, mesmo com preço", v.propostas.length === 0 && v.frase === "Você jogou os 100 turnos de hoje: é o que a mesa aguenta num dia. Ela reabre amanhã às 05:00, daqui a 11 h 20 min.");
  t("sem resumo, nada", A.vistaDoLimite(null) === null && A.vistaDoLimite({ resumo: null }) === null);
}

sec("10 · «Jogar mais»: só com preço");
{
  t("sem preço, a folha não existe", A.vistaDeJogarMais({ resumo: resumo("gratis", 21) }) === null && A.vistaDeJogarMais({ resumo: resumo("gratis", 21), preco: 0 }) === null && A.vistaDeJogarMais(null) === null);
  const v = A.vistaDeJogarMais({ resumo: resumo("gratis", 21), preco: 19.9, temConta: true, agora: AGORA, fusoMin: BR });
  t("com preço: o recibo, a fita gasta e a frase de continuar hoje", v.titulo === "JOGAR MAIS" && v.forte === "Você jogou os 15 turnos de hoje" && v.fita.contas.every((c) => c.gasta) && v.assinandoAgora === "Assinando agora, você continua hoje mesmo: o dia passa a ter 100 turnos, e os 15 já jogados contam.");
  t("a mesa reabre com ou sem assinatura", v.reabre === "A mesa reabre amanhã às 05:00, daqui a 11 h 20 min, com ou sem assinatura.");
  t("o visitante passa pela folha de entrar antes", A.vistaDeJogarMais({ resumo: resumo("visitante", 21), preco: 19.9 }).assinarPassaPorEntrar === true);
}

sec("11 · as palavras: PT-BR, e nenhuma da lista proibida (§9)");
{
  const tabelas = [A.PALAVRAS_DA_ENTRADA, A.PALAVRAS_DA_CONTA, A.PALAVRAS_DO_LIMITE, A.PALAVRAS_DAS_DUAS_CAMPANHAS, A.PALAVRAS_DA_PORTA, A.PALAVRAS_DO_TEMPO];
  const tudo = JSON.stringify(tabelas);
  const proibidas = ["login", "logout", "cadastro", "sessão", "token", "sincroniz", "nuvem", "premium", "upgrade", "créditos", "chamadas"];
  t("nenhuma palavra de bastidor", proibidas.every((p) => !tudo.toLowerCase().includes(p)), proibidas.filter((p) => tudo.toLowerCase().includes(p)).join(","));
  t("nenhum «tu» nem «teu»", !/\b(tu|teu|tua|tens|podes)\b/i.test(tudo));
  t("a frase «não muda quanto você joga» está na folha de entrar", A.PALAVRAS_DA_ENTRADA.naoMuda === "A conta não muda quanto você joga por dia.");
  t("as portas têm a tabela (§4), com o «não muda»", /Não muda quanto se joga por dia/.test(A.PALAVRAS_DA_PORTA.comContaVai) && A.PALAVRAS_DA_PORTA.jaTenhoConta === "Já tenho conta");
  t("o preço lido: vírgula, e nada para o que não é preço", A.precoLido(19.9) === "19,90" && A.precoLido("19,90") === "19,90" && A.precoLido("") === "" && A.precoLido(null) === "" && A.precoLido(-1) === "" && A.precoLido("abc") === "");
  t("os planos de que a conta fala são os da tabela do direito", Object.keys(A.PALAVRAS_DA_CONTA.planos).join() === Object.keys(PLANOS_DE_JOGO).join());
  t("as fases e as aberturas, lidas de volta", A.FASES_DA_ENTRADA.length === 5 && A.ABERTA_POR.join() === "porta,limite,assinar" && A.FUSO_PADRAO === -180);
}

sec("12 · CT2d: «restam» só com o servidor, e a hora da virada dita de um jeito só");
{
  const LX = 0, LXV = 60, TQ = 540; /* Lisboa no inverno, Lisboa no verão, Tóquio */
  const vira = Date.UTC(2027, 2, 11, 8); /* 05:00 de Brasília de 11/03 */
  /* os dois lados da virada, em dois fusos */
  t("Brasília, 17:40 do dia 10: «amanhã às 05:00»", A.diaEHora(vira, AGORA, BR) === "amanhã às 05:00");
  t("Brasília, 02:00 do dia 11: «hoje às 05:00»", A.diaEHora(vira, Date.UTC(2027, 2, 11, 5), BR) === "hoje às 05:00");
  t("Brasília, 04:59 do dia 11: ainda «hoje às 05:00»", A.diaEHora(vira, Date.UTC(2027, 2, 11, 7, 59), BR) === "hoje às 05:00");
  t("Lisboa (inverno), 20:40 do dia 10: «amanhã às 08:00»", A.diaEHora(vira, AGORA, LX) === "amanhã às 08:00");
  t("Lisboa (inverno), 00:30 do dia 11: «hoje às 08:00»", A.diaEHora(vira, Date.UTC(2027, 2, 11, 0, 30), LX) === "hoje às 08:00");
  t("Lisboa (verão): «amanhã às 09:00»", A.diaEHora(Date.UTC(2027, 6, 11, 8), Date.UTC(2027, 6, 10, 20), LXV) === "amanhã às 09:00");
  t("Lisboa (verão), passada a meia-noite: «hoje às 09:00»", A.diaEHora(Date.UTC(2027, 6, 11, 8), Date.UTC(2027, 6, 10, 23, 30), LXV) === "hoje às 09:00");
  t("Tóquio: a virada cai às 17:00, «hoje» de manhã", A.diaEHora(vira, Date.UTC(2027, 2, 11, 0), TQ) === "hoje às 17:00");
  t("sem relógio ou sem instante: nada", A.diaEHora(null, AGORA, BR) === "" && A.diaEHora(vira, null, BR) === "" && A.diaEHora("lixo", AGORA, BR) === "");
  t("mais longe que amanhã: nada (nunca uma data errada)", A.diaEHora(vira + 3 * 864e5, AGORA, BR) === "");
  t("a moldura mora na tabela", A.PALAVRAS_DO_TEMPO.diaEHora === "{dia} às {hora}");

  /* a mesma hora nos três lugares: a folha, a nota do dia, o pé fechado */
  for (const [nome, agora, fuso] of [["Brasília à noite", AGORA, BR], ["Brasília de madrugada", Date.UTC(2027, 2, 11, 5), BR], ["Lisboa", AGORA, LX], ["Lisboa de madrugada", Date.UTC(2027, 2, 11, 0, 30), LX]]) {
    const rr = (ch) => resumoDoDireito({ plano: "gratis", usadas: { hoje: ch }, agora });
    const dito = A.diaEHora(rr(0).viraEm, agora, fuso);
    const folha = A.vistaDaConta({ email: "a@b.co", resumo: rr(8), agora, fusoMin: fuso }).hoje.vira;
    const nota = A.vistaDoLimite({ resumo: rr(17), agora, fusoMin: fuso }).texto;
    const pe = A.vistaDoLimite({ resumo: rr(21), temConta: true, agora, fusoMin: fuso }).frase;
    const entrar = A.vistaDaEntrada(A.entradaNova({ abertaPor: "limite" }), { agora, fusoMin: fuso, resumo: rr(21) }).frases[1].texto;
    t(`${nome}: «${dito}» na folha, na nota, no pé fechado e na folha de entrar`, !!dito && [folha, nota, pe, entrar].every((x) => x.includes(` ${dito}`) && (x.match(/ às /g) || []).length === 1), [folha, nota, pe, entrar].join(" | "));
  }

  /* «Restam N de M» só com dado do servidor */
  const semServidor = A.vistaDaConta({ email: "a@b.co", resumo: null, agora: AGORA, fusoMin: BR });
  t("com conta, antes da primeira resposta: nenhuma linha «restam», nenhuma fita", semServidor.hoje.frase === "" && semServidor.hoje.fita === null && !/Rest/.test(JSON.stringify(semServidor.hoje)));
  t("…nem «—», nem o teto solto", !/—|15 de 15/.test(JSON.stringify(semServidor.hoje)));
  t("…e a virada continua dita (é regra, não dado do servidor)", semServidor.hoje.vira === "O dia vira amanhã às 05:00, daqui a 11 h 20 min.");
  t("visitante antes da resposta: o mesmo", A.vistaDaConta({ resumo: null, agora: AGORA, fusoMin: BR }).hoje.frase === "");
  t("resumo sem número de turnos (torto): não inventa", A.vistaDaConta({ email: "a@b.co", resumo: { plano: "gratis", viraEm: vira }, agora: AGORA, fusoMin: BR }).hoje.frase === "");
  t("resumo com restam e sem teto: não inventa o teto", A.vistaDaConta({ email: "a@b.co", resumo: { plano: "gratis", restamHoje: 4 }, agora: AGORA, fusoMin: BR }).hoje.frase === "");
  const depois = A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 8), agora: AGORA, fusoMin: BR });
  t("depois da resposta: a linha e a fita aparecem, com o número dele", depois.hoje.frase === "Restam 9 de 15 turnos hoje" && depois.hoje.fita.contas.filter((c) => !c.gasta).length === 9);
  t("quem já jogou o dia inteiro lê zero, e não o teto", A.vistaDaConta({ email: "a@b.co", resumo: resumo("gratis", 21), agora: AGORA, fusoMin: BR }).hoje.frase === "Restam 0 de 15 turnos hoje");
}

console.log(`\na conta: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
