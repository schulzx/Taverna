/* A SALA NA TELA (pacote ST, 18/12/2026)

   src/a-sala-na-tela.js contra formas.md §«SA · a sala a dois»: o código
   (o alfabeto sem K, W e Y, o 3 + 3, a soletração, o que se cola), o tempo,
   a presença, a fala à espera, o pé em sala, «seguir sem», «a mesa parou», a
   folha «Jogar a dois», o saguão, os quatro vereditos de sair, a luta e as
   marcas. Todo texto é o exato da forma; nenhum é de bastidor; null em toda
   entrada devolve o vazio e não estoura. */
import * as S from "../src/a-sala-na-tela.js";
import * as SALA from "../src/sala.js";
import { rng, hashSemente } from "../src/semente.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const W = S.PALAVRAS_DA_SALA;
const AGORA = Date.UTC(2026, 11, 18, 17, 0);   /* 14:00 em Brasília */
const BR = -180;
const PRAZO = 20000;   /* o de A_PRESENCA (pacote A) entra por parâmetro */
const ha = (ms) => AGORA - ms;

sec("1 · o alfabeto do código: sem K, W e Y, e o resto como era");
{
  t("K, W e Y saíram do alfabeto que gera", !/[KWY]/.test(SALA.ALFABETO_DO_CODIGO));
  t("e as letras que se confundem continuam fora", !/[O01I5S]/.test(SALA.ALFABETO_DO_CODIGO));
  t("27 símbolos", SALA.ALFABETO_DO_CODIGO.length === 27, String(SALA.ALFABETO_DO_CODIGO.length));
  const r = rng(hashSemente("st|codigo"));
  const mil = Array.from({ length: 1000 }, () => SALA.novoCodigo(r));
  t("mil códigos semeados: nenhum com K, W ou Y", mil.every((c) => !/[KWY]/.test(c)));
  t("e todos válidos", mil.every(SALA.codigoValido));
  t("uma sala de antes (com K) continua a ler", SALA.codigoValido("KWY234") && SALA.normalizarCodigo("kwy-234") === "KWY234");
  t("toda letra que o código gera tem palavra para soletrar", [...SALA.ALFABETO_DO_CODIGO].filter((x) => /[A-Z]/.test(x)).every((x) => S.SOLETRAR_O_CODIGO[x]));
  t("a soletração não tem palavra para letra que não existe no código", Object.keys(S.SOLETRAR_O_CODIGO).every((x) => SALA.ALFABETO_DO_CODIGO.includes(x)));
  t("cada palavra começa pela sua letra", Object.entries(S.SOLETRAR_O_CODIGO).every(([l, p]) => p[0] === l));
}

sec("2 · o código na tela, soletrado e lido em voz alta (§4, §15)");
{
  const s = S.soletrarOCodigo("LPBJ2C");
  t("3 + 3", s.grupos.join("|") === "LPB|J2C");
  t("a linha soletrada da forma, grupo a grupo", s.linhas[0] === "L de Lobo · P de Ponte · B de Barco" && s.linhas[1] === "J de Jarro · 2 · C de Corda", s.linhas.join(" / "));
  t("o rótulo do leitor de tela", s.rotulo === "Código da sala: L, P, B, J, 2, C", s.rotulo);
  t("na tela, com o ponto do meio", s.naTela === "LPB·J2C" && S.oCodigoNaTela("lpbj2c") === "LPB·J2C");
  t("número se diz como número", S.soletrarOCodigo("234789").linhas.join(" ") === "2 · 3 · 4 7 · 8 · 9");
  t("letra de sala antiga é dita sozinha", S.soletrarOCodigo("KAW234").linhas[0] === "K · A de Anel · W");
  t("código incompleto: nada para soletrar", S.soletrarOCodigo("LPB") === null && S.soletrarOCodigo(null) === null && S.oCodigoEmGrupos("") === null);
  t("o meio do código aparece como foi escrito", S.oCodigoNaTela("lpbj") === "LPB·J" && S.oCodigoNaTela("lp") === "LP" && S.oCodigoNaTela(null) === "");
}

sec("3 · o que se cola ou se digita (§3)");
{
  const casos = [
    ["LPB·J2C", "LPBJ2C"], ["lpb j2c", "LPBJ2C"], ["lpb-j2c", "LPBJ2C"], ["  LpB.j2C ", "LPBJ2C"], ["lpbj2c", "LPBJ2C"],
    ["Vem jogar Taverna comigo. A sala é LPB·J2C: https://exemplo", "LPBJ2C"],
    ["o código: hmn 347, entra lá", "HMN347"], ["MAPA DA SALA: rtx-ezb", "RTXEZB"],
    ["Q", "Q"], ["qrt7", "QRT7"],
  ];
  for (const [bruto, esperado] of casos) t(`«${bruto}» → ${esperado}`, S.lerOCodigo(bruto).codigo === esperado, S.lerOCodigo(bruto).codigo);
  t("a frase colada não junta letras das palavras em volta", S.lerOCodigo("A sala é LPB·J2C, vem").codigo === "LPBJ2C");
  t("nunca troca letra (O não vira Q)", S.lerOCodigo("QOQOQO").codigo === "QQQ" && !S.lerOCodigo("QOQOQO").completo);
  t("completo só com seis", S.lerOCodigo("LPBJ2C").completo && !S.lerOCodigo("LPBJ2").completo);
  t("null e lixo: vazio", S.lerOCodigo(null).codigo === "" && S.lerOCodigo(undefined).naTela === "" && S.lerOCodigo({}).codigo === "");
}

sec("4 · o tempo (§10, §12)");
{
  const T = (s, p) => S.tempoDaSala(s * 1000, p);
  t("«45 s»", T(45) === "45 s");
  t("anda de 5 em 5", T(47) === "45 s" && T(49) === "45 s" && T(50) === "50 s");
  t("«1 min 20 s» até 2 min", T(80) === "1 min 20 s" && T(84) === "1 min 20 s");
  t("«1 min» no minuto redondo", T(60) === "1 min");
  t("depois de 2 min, só minutos", T(120) === "2 min" && T(180) === "3 min" && T(199) === "3 min");
  t("a porta conta de 1 em 1: «34 s»", T(34, 1) === "34 s");
  t("a tabela é a da forma", S.A_PRESENCA_NA_TELA.passoDoContadorS === 5 && S.A_PRESENCA_NA_TELA.viraMinutoAosS === 60 && S.A_PRESENCA_NA_TELA.soMinutoAosS === 120 && S.A_PRESENCA_NA_TELA.copiadoMs === 4000);
  t("tempo inválido: vazio", S.tempoDaSala(null) === "" && S.tempoDaSala(-5) === "" && S.tempoDaSala("x") === "");
  t("quando a sala fecha: «amanhã às 14:32»", S.quandoFecha(AGORA + 24 * 3600e3 + 32 * 60e3, AGORA, BR) === "amanhã às 14:32");
  t("e «hoje às 20:00»", S.quandoFecha(AGORA + 6 * 3600e3, AGORA, BR) === "hoje às 20:00");
  t("sala que já fechou ou sem hora: vazio", S.quandoFecha(AGORA - 1, AGORA, BR) === "" && S.quandoFecha(null, AGORA, BR) === "");
}

sec("5 · a presença (§1, §5): ligado · sem resposta · saiu");
{
  const p = (l, prazo = PRAZO) => S.presencaDe(l, AGORA, prazo);
  t("visto agora: ligado, chama acesa", p({ visto: ha(2000) }).estado === "ligado" && p({ visto: ha(2000) }).chama === "acesa");
  t("19 s calado: ainda ligado", p({ visto: ha(19000) }).estado === "ligado");
  t("20 s calado: sem resposta, chama fraca", p({ visto: ha(20000) }).estado === "semResposta" && p({ visto: ha(20000) }).chama === "fraca");
  t("e o tempo dito: «45 s»", p({ visto: ha(45000) }).tempo === "45 s");
  t("saiu pelo menu: chama apagada, tempo desde a saída", p({ visto: ha(130000), saiuEm: ha(120000) }).estado === "saiu" && p({ visto: ha(130000), saiuEm: ha(120000) }).tempo === "2 min");
  t("saiu e voltou (visto depois da saída): ligado", p({ visto: ha(1000), saiuEm: ha(9000) }).estado === "ligado");
  t("sem prazo, a tela não julga o silêncio", p({ visto: ha(600000) }, null).estado === "ligado");
  t("o texto da chama nunca é só a cor", ["ligado", "sem resposta", "saiu"].every((x) => Object.values(W.chama).includes(x)));
  t("null: ligado, sem estourar", S.presencaDe(null, null, null).estado === "ligado");
}

sec("6 · a fala à espera: os sete estados (§2, §5)");
{
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  const f = (q) => S.falaAEspera({ nome: "Bento", sexo: "homem", presenca: pres({ visto: ha(1000) }), ...q });
  t("escrevendo", f({ escrevendo: true }).estadoTexto === "está escrevendo…");
  t("escreveu: a fala inteira, sem estado", f({ acao: "Pergunto ao pastor quem passou por aqui ontem." }).fala === "Pergunto ao pastor quem passou por aqui ontem." && f({ acao: "x" }).estado === "escreveu");
  const d = f({ decidindo: "comprar uma corda" });
  t("decidindo: «está decidindo:» e o resumo em negrito", d.estado === "decidindo" && d.estadoTexto === "está decidindo:" && d.negrito === "comprar uma corda");
  t("sem resposta há 45 s (chama fraca)", f({ presenca: pres({ visto: ha(45000) }) }).estadoTexto === "sem resposta há 45 s" && f({ presenca: pres({ visto: ha(45000) }) }).chama === "fraca");
  t("saiu da mesa há 2 min (chama apagada)", f({ presenca: pres({ visto: ha(200000), saiuEm: ha(120000) }) }).estadoTexto === "saiu da mesa há 2 min");
  t("parado: «fica parado neste turno»", f({ parado: true }).estadoTexto === "fica parado neste turno");
  t("parada, quando é ela", S.falaAEspera({ nome: "Lia", sexo: "mulher", parado: true }).estadoTexto === "fica parada neste turno");
  const sua = S.falaAEspera({ sou: true, acao: "Subo no telhado da forja." });
  t("sua: «VOCÊ», a fala e reescrever", sua.estado === "sua" && sua.nome === "VOCÊ" && sua.reescrever && sua.fala === "Subo no telhado da forja.");
  t("voltou: «voltou à mesa e está escrevendo…»", f({ voltou: true }).estadoTexto === "voltou à mesa e está escrevendo…");
  t("nada ainda: «ainda não escreveu»", f({}).estadoTexto === "ainda não escreveu");
  t("na luta: «está escolhendo…»", f({ luta: true }).estadoTexto === "está escolhendo…");
  const sc = S.falaAEspera({ sou: true, acao: "x", semConexao: { estado: "semResposta", tempo: "10 s" } });
  t("a sua conexão caiu: «sem conexão há 10 s» e a nota", sc.estado === "semConexao" && sc.estadoTexto === "sem conexão há 10 s" && sc.nota === W.semConexaoNota);
  t("o que está escrito vale mais que o silêncio", f({ acao: "Fico.", presenca: pres({ visto: ha(90000) }) }).estado === "escreveu");
  t("parado vale mais que tudo", f({ parado: true, acao: "x" }).estado === "parado");
  t("todos os estados são da tabela", S.ESTADOS_DA_FALA.includes(f({}).estado) && S.ESTADOS_DA_FALA.length === 11);
  t("a fala lida pelo leitor de tela", S.falaLida(d) === "Bento está decidindo: comprar uma corda" && S.falaLida(null) === "");
  t("null: «ainda não escreveu»", S.falaAEspera(null).estado === "naoEscreveu");
}

sec("7 · o pé em sala (§5, §6, §7)");
{
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  const bento = (x) => ({ nome: "Bento", sexo: "homem", presenca: pres({ visto: ha(1000) }), ...x });
  const lia = (x) => ({ nome: "Lia", sexo: "mulher", presenca: pres({ visto: ha(1000) }), ...x });
  let p = S.oPeEmSala({ eu: { acao: "Sigo as pegadas." }, dupla: bento({ escrevendo: true }), souQuemAbriu: true });
  t("C1 · você escreveu: o bloco NESTE TURNO, «O turno sai quando os dois escreverem.»", p.modo === "nesteTurno" && p.titulo === "NESTE TURNO" && p.cabecalho === "O turno sai quando os dois escreverem.");
  t("C1 · a sua fala primeiro, a da dupla embaixo", p.linhas[0].estado === "sua" && p.linhas[1].estado === "escrevendo");
  t("C1 · ninguém sumiu: sem «seguir sem»", p.seguirSem === null);
  p = S.oPeEmSala({ eu: {}, dupla: lia({ acao: "Olho o chão." }), souQuemAbriu: false });
  t("C2 · você não escreveu: o pé de sempre com UMA fala por cima", p.modo === "deSempre" && p.porCima && p.porCima.fala === "Olho o chão.");
  p = S.oPeEmSala({ eu: {}, dupla: bento({}), souQuemAbriu: true });
  t("os dois calados: o pé de sempre, sem linha", p.modo === "deSempre" && p.porCima === null);
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: ha(45000) }) }), souQuemAbriu: true });
  t("D1 · sem resposta, na tela de quem abriu: «O turno espera por Bento.» e «Seguir sem Bento»", p.cabecalho === "O turno espera por Bento." && p.seguirSem && p.seguirSem.texto === "Seguir sem Bento");
  t("D1 · o preço dito antes do toque", p.seguirSem.preco === "Bento fica parado neste turno. O turno sai só com a sua ação.");
  t("D1 · a nota de baixo", p.seguirSem.nota === "Se Bento voltar antes do seu toque, o turno volta a esperar por ele.");
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: ha(300000), saiuEm: ha(120000) }) }), souQuemAbriu: true });
  t("D2 · saiu de vez: «seguir sem» vale até ele voltar (modelo §8.3)", p.seguirSem.ateVoltar && p.seguirSem.texto === "Seguir sem Bento até ele voltar" && p.seguirSem.preco === "Bento fica parado em todos os turnos até sentar de novo.");
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: lia({ presenca: pres({ visto: ha(45000) }) }), souQuemAbriu: true });
  t("e com ela: «por ela», «parada»", p.seguirSem.nota.endsWith("esperar por ela.") && p.seguirSem.preco.startsWith("Lia fica parada"));
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: bento({ presenca: pres({ visto: ha(1000) }) }), souQuemAbriu: true });
  t("D1 · ele voltou: «seguir sem» some", p.seguirSem === null);
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: { nome: "Lia", presenca: pres({ visto: ha(80000) }) }, souQuemAbriu: false });
  t("quem entrou nunca vê «seguir sem»", p.modo === "mesaParou");
  t("D3 · a mesa parou: o porquê com o tempo", p.porque === "Lia não responde há 1 min 20 s. Sem Lia a história não anda: o livro desta mesa está no aparelho de Lia.", p.porque);
  p = S.oPeEmSala({ eu: {}, dupla: lia({ presenca: pres({ visto: ha(80000) }) }), souQuemAbriu: false });
  t("D3 · com o sexo da ficha: «Sem ela»", p.porque === "Lia não responde há 1 min 20 s. Sem ela a história não anda: o livro desta mesa está no aparelho de Lia.");
  t("D3 · o que fazer, e a saída com preço", p.fazer === "Quando Lia voltar, a mesa continua daqui, sozinha. Você não precisa fazer nada." && p.sair.texto === "Voltar ao menu" && p.sair.preco === "Você sai desta mesa. A sua campanha solo está intacta, e o seu lugar aqui fica guardado.");
  t("D3 · o Diário e o Códex continuam abertos", p.abertos.join("|") === "O Diário|O Códex");
  p = S.oPeEmSala({ eu: {}, dupla: lia({ presenca: pres({ visto: ha(400000), saiuEm: ha(180000) }) }), souQuemAbriu: false });
  t("D4 · ela saiu: «Lia saiu da mesa.» e «Esperando há 3 min.»", p.porque.startsWith("Lia saiu da mesa. Sem ela") && p.fazer === "Se Lia voltar, a mesa continua daqui. Esperando há 3 min.");
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: bento({ decidindo: "comprar uma corda" }), souQuemAbriu: true });
  t("E2 · a dupla decide um cartão: «O turno sai quando Bento decidir. O cartão é só dele.»", p.cabecalho === "O turno sai quando Bento decidir." && p.cartao === "O cartão é só dele.");
  t("E2 · a linha sem botão: o resumo em negrito", p.linhas[1].negrito === "comprar uma corda");
  p = S.oPeEmSala({ eu: { acao: "x" }, dupla: { nome: "Bento", decidindo: "comprar uma corda" }, souQuemAbriu: true });
  t("sem o sexo na ficha, o nome no lugar do pronome", p.cartao === "O cartão é só de Bento.");
  t("C3·2 · os dois escreveram", S.oPeEmSala({ turnoSaiu: "osDois" }).nota === "As duas falas saíram. O Mestre escreve o turno.");
  t("C3·3 · seguiu sem", S.oPeEmSala({ turnoSaiu: "soComASua" }).nota === "O turno saiu só com a sua fala. O Mestre escreve.");
  p = S.oPeEmSala({ eu: { acao: "x", semConexao: S.presencaDe({ visto: ha(30000) }, AGORA, PRAZO) }, dupla: bento({}), souQuemAbriu: false });
  t("C3·5 · a sua conexão caiu: «VOCÊ sem conexão há 30 s» e «Nada se perdeu.»", p.modo === "nesteTurno" && p.linhas[0].estadoTexto === "sem conexão há 30 s" && p.nota.endsWith("Nada se perdeu."));
  t("null: o pé de sempre", S.oPeEmSala(null).modo === "deSempre");
}

sec("8 · a porta no menu (A1, A2)");
{
  const fecha = AGORA + 24 * 3600e3 + 32 * 60e3;
  let p = S.aPortaDaSala({ lembrada: { codigo: "LPBJ2C", fechaEm: fecha }, agora: AGORA, fusoMin: BR });
  t("A1 · «Voltar à sala LPB·J2C» e a nota com a hora", p.estado === "voltar" && p.rotulo === "Voltar à sala LPB·J2C" && p.nota === "O seu lugar está guardado. A sala fica aberta até amanhã às 14:32.");
  t("sem a hora: «A sala fica aberta por um dia.» (§16.6)", S.aPortaDaSala({ lembrada: { codigo: "LPBJ2C" }, agora: AGORA }).nota === "O seu lugar está guardado. A sala fica aberta por um dia.");
  t("a sala morreu: «Jogar a dois», sem aviso", S.aPortaDaSala({ lembrada: { codigo: "LPBJ2C", fechaEm: AGORA - 1 }, agora: AGORA }).estado === "jogar" && S.aPortaDaSala({ lembrada: { codigo: "LPBJ2C", fechaEm: AGORA - 1 }, agora: AGORA }).nota === "");
  t("A2 · primeira visita: «Jogar a dois»", S.aPortaDaSala({}).rotulo === "Jogar a dois" && S.aPortaDaSala(null).secao === "A SEGUNDA CADEIRA");
  t("lembrança com lixo: «Jogar a dois»", S.aPortaDaSala({ lembrada: { codigo: "ABC" } }).estado === "jogar");
}

sec("9 · a folha «Jogar a dois» (A3, A4)");
{
  const ordem = (v) => v.blocos.map((b) => b.texto || b.rotulo || b.tipo);
  const entra = (v) => v.blocos.find((b) => b.id === "entrar");
  let v = S.vistaDaFolha({ codigo: "", agora: AGORA });
  t("A3 · vazio: a frase, o código primeiro, quem abre depois", v.estado === "vazio" && ordem(v).join("|") === [W.folhaFrase, "TENHO UM CÓDIGO", "O CÓDIGO DA SALA", "campo", "Entrar na sala", W.entrarGratis, "ABRIR UMA MESA", W.abrirFrase, "Abrir uma mesa", W.abrirNota].join("|"));
  t("A3 · «Entrar na sala» impedido com o motivo", entra(v).papel === "impedido" && entra(v).nota === "Escreva as seis letras que você recebeu.");
  t("A3 · o convite «ABC·234»", v.campo.convite === "ABC·234" && v.campo.estado === "vazio");
  t("o título e a casa", v.titulo === "JOGAR A DOIS" && v.casa === "A CASA" && v.voltar === "Voltar");
  v = S.vistaDaFolha({ codigo: "lpb j2c", agora: AGORA });
  t("A4·1 · escrito: o âmbar acende, e é o único", v.estado === "escrito" && entra(v).papel === "principal" && v.blocos.filter((b) => b.papel === "principal").length === 1);
  t("A4·1 · o campo mostra «LPB·J2C»", v.campo.valor === "LPB·J2C");
  v = S.vistaDaFolha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: ha(5000), agora: AGORA });
  t("A4·2 · batendo: «Batendo à porta…» impedido, a nota, «Trocar o código»", v.estado === "batendo" && ordem(v).includes("Batendo à porta…") && v.blocos.find((b) => b.id === "batendo").nota === W.batendoNota && ordem(v).includes("Trocar o código"));
  t("A4·2 · sem âmbar enquanto bate", !v.blocos.some((b) => b.papel === "principal"));
  v = S.vistaDaFolha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: ha(34000), agora: AGORA });
  t("A4·3 · aos 20 s: «Ninguém respondeu a este código ainda.» e «Batendo há 34 s»", v.estado === "semResposta" && ordem(v).includes(W.ninguemRespondeu) && v.blocos.some((b) => b.rotulo === "Batendo há" && b.valor === "34 s"));
  t("A4·3 · o prazo é o de A_PORTA_DA_SALA", S.vistaDaFolha({ codigo: "LPBJ2C", fase: "batendo", batendoDesde: ha(SALA.A_PORTA_DA_SALA.semRespostaMs - 1), agora: AGORA }).estado === "batendo");
  t("A4·3 · «Voltar» também para de bater", ordem(v).includes(W.voltarParaDeBater));
  v = S.vistaDaFolha({ codigo: "LPBJ2C", fase: "cheia", agora: AGORA });
  t("A4·4 · cheia: o campo em erro, a frase e a saída", v.estado === "cheia" && v.campo.estado === "erro" && v.blocos.some((b) => b.tipo === "erro" && b.texto === "Essa sala já tem as duas pessoas.") && ordem(v).includes(W.salaCheiaNota));
  v = S.vistaDaFolha({ codigo: "", cobranca: true, podeAbrir: false, agora: AGORA });
  t("A4·5 · sem assinatura e com a cobrança: «Abrir uma mesa» sobe", v.estado === "semAssinatura" && ordem(v)[0] === "ABRIR UMA MESA" && ordem(v)[1] === W.abrirSemAssinatura);
  const rec = v.blocos.find((b) => b.tipo === "assinatura").recibo;
  t("A4·5 · o recibo «A ASSINATURA» com a caixa do preço vazia", rec.titulo === "A ASSINATURA" && rec.lugarDoPreco === "o preço" && rec.porMes === "por mês" && !JSON.stringify(rec).includes("R$"));
  t("A4·5 · «Turnos por dia» sai da tabela dos planos (100)", rec.linhas.some((l) => l.rotulo === "Turnos por dia" && l.valor === "100"));
  t("A4·5 · «Ver a assinatura» secundário; o código embaixo, de graça", v.blocos.find((b) => b.id === "verAssinatura").papel === "secundario" && ordem(v).indexOf("TENHO UM CÓDIGO") > ordem(v).indexOf("Ver a assinatura") && ordem(v).includes(W.entrarGratis));
  t("com a cobrança desligada, o estado 5 não existe", S.vistaDaFolha({ codigo: "", cobranca: false, podeAbrir: false, agora: AGORA }).estado === "vazio");
  t("e quem pode abrir lê a folha de sempre", S.vistaDaFolha({ codigo: "", cobranca: true, podeAbrir: true, agora: AGORA }).estado === "vazio");
  const fecha = AGORA + 24 * 3600e3 + 32 * 60e3;
  v = S.vistaDaFolha({ codigo: "", lembrada: { codigo: "LPBJ2C", fechaEm: fecha }, agora: AGORA, fusoMin: BR });
  t("A4·6 · o aparelho lembra: «VOCÊ TEM UM LUGAR» primeiro, «Voltar à sala» em âmbar", v.estado === "lembrada" && ordem(v)[0] === "VOCÊ TEM UM LUGAR" && v.blocos.find((b) => b.id === "voltarASala").papel === "principal");
  t("A4·6 · o recibo da sala e da hora", v.blocos.some((b) => b.rotulo === "Sala" && b.valor === "LPB·J2C") && v.blocos.some((b) => b.rotulo === "Aberta até" && b.valor === "amanhã às 14:32"));
  t("A4·6 · «ou», «OUTRO CÓDIGO» e o preço de entrar em outra", ordem(v).includes("ou") && ordem(v).includes("OUTRO CÓDIGO") && ordem(v).at(-1) === "Entrar em outra sala solta o lugar que você tem nesta.");
  v = S.vistaDaFolha({ codigo: "HMN347", lembrada: { codigo: "LPBJ2C", fechaEm: fecha }, agora: AGORA, fusoMin: BR });
  t("A4·6 · com outro código escrito, o âmbar continua um só", v.blocos.filter((b) => b.papel === "principal").length === 1);
  const todas = [{}, { codigo: "LPBJ2C" }, { fase: "batendo", codigo: "LPBJ2C", batendoDesde: ha(1000) }, { fase: "batendo", codigo: "LPBJ2C", batendoDesde: ha(60000) }, { fase: "cheia" }]
    .map((x) => JSON.stringify(S.vistaDaFolha({ ...x, agora: AGORA })));
  t("QUEM ENTRA COM CÓDIGO NUNCA LÊ PREÇO, PLANO NEM «ASSINATURA»", todas.every((s) => !/assinatura|R\$|plano|preço/i.test(s)));
  t("null: o vazio", S.vistaDaFolha(null).estado === "vazio" && S.ESTADOS_DA_FOLHA.length === 7);
}

sec("10 · o saguão (B1 a B4): só quem abriu começa, e só com as duas prontas");
{
  const fLia = { nome: "Lia da Ponte", raca: "Humano", classe: "Ladino", nivel: 2, sexo: "mulher" };
  const fBento = { nome: "Bento do Vau", raca: "Humano", classe: "Caçador", nivel: 2, sexo: "homem" };
  const sala = (outro, fichaOutro, fichaMinha = fLia) => {
    let s = SALA.criarSala({ codigo: "LPBJ2C", anfitriao: "lia", nome: "Lia" });
    if (fichaMinha) s = SALA.sentarFicha(s, "lia", fichaMinha);
    if (outro) { s = SALA.sentarNaSala(s, { id: "bento", nome: "Bento" }).sala; if (fichaOutro) s = SALA.sentarFicha(s, "bento", fichaOutro); }
    return s;
  };
  const fecha = AGORA + 24 * 3600e3 + 32 * 60e3;
  let v = S.vistaDoSaguao({ sala: sala(false), eu: "lia", fechaEm: fecha, agora: AGORA, fusoMin: BR });
  t("B1 · «A mesa está aberta» e a frase", v.titulo === "A mesa está aberta" && v.frase === "Passe o código para quem vai jogar com você. A sala espera.");
  t("B1 · «Começar a aventura» impedido, com o motivo", v.botao.rotulo === "Começar a aventura" && v.botao.papel === "impedido" && v.botao.nota === "Falta alguém sentar no outro lugar. Você pode esperar aqui: nada se perde.");
  t("B1 · o outro lugar vago, «Esperando quem tem o código»", v.lugares[1].estado === "vago" && v.lugares[1].linha === "Esperando quem tem o código" && v.lugares[1].rotulo === "O OUTRO LUGAR");
  t("B1 · o seu lugar pronto, com «VOCÊ» e «Humana, ladina · nível 2»", v.lugares[0].estado === "pronto" && v.lugares[0].etiqueta === "voce" && v.lugares[0].quem === "Humana, ladina · nível 2", v.lugares[0].quem);
  t("B1 · o que falta: o mundo · o seu herói · o outro herói", v.falta.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "O mundo=pronto|O seu herói=pronto|O outro herói=falta alguém sentar");
  t("B1 · o código soletrado e a hora da sala", v.codigo.naTela === "LPB·J2C" && v.copiar.rotulo === "Copiar o código" && v.copiar.nota === "A sala fica aberta até amanhã às 14:32.");
  t("B1 · «Sair da sala»: fecha, o código deixa de valer", v.sair.rotulo === "Sair da sala" && v.sair.nota === "Sair fecha a sala: o código deixa de valer.");
  v = S.vistaDoSaguao({ sala: sala(true, null), eu: "lia", agora: AGORA });
  t("o outro montando: «Bento sentou à mesa» · «Falta o herói de Bento.»", v.titulo === "Bento sentou à mesa" && v.botao.papel === "impedido" && v.botao.nota === "Falta o herói de Bento.");
  t("o outro montando: a carta de costas, «Entrou. Está montando o herói.»", v.lugares[1].estado === "entrou" && v.lugares[1].linha === "Entrou. Está montando o herói.");
  v = S.vistaDoSaguao({ sala: sala(true, fBento), eu: "lia", copiadoEm: AGORA - 1000, agora: AGORA });
  t("B2 · os dois prontos: «COMEÇAR A AVENTURA» em âmbar, com a nota", v.titulo === "A mesa está completa" && v.botao.papel === "principal" && v.botao.id === "comecar" && v.botao.nota === "Os dois entram juntos na mesma cena. O primeiro turno chega em alguns segundos.");
  t("B2 · «Copiado» por 4 s, com a frase", v.copiar.rotulo === "Copiado" && v.copiar.nota === "O código está copiado. Cole na conversa com quem vai jogar.");
  t("B2 · depois dos 4 s volta a «Copiar o código»", S.vistaDoSaguao({ sala: sala(true, fBento), eu: "lia", copiadoEm: AGORA - 4000, agora: AGORA }).copiar.rotulo === "Copiar o código");
  t("B2 · «SUA DUPLA» na carta de Bento; «O herói de Bento pronto»", v.lugares[1].etiqueta === "dupla" && v.falta[2].rotulo === "O herói de Bento do Vau" && v.falta[2].valor === "pronto");
  t("B2 · «Sair fecha a sala para os dois.»", v.sair.nota === "Sair fecha a sala para os dois.");
  v = S.vistaDoSaguao({ sala: sala(true, null), eu: "bento", agora: AGORA });
  t("B3 · quem entrou: «Você sentou à mesa» · «MONTAR O MEU HERÓI» · «de graça»", v.titulo === "Você sentou à mesa" && v.frase === "O mundo já existe. Falta o seu herói." && v.botao.rotulo === "Montar o meu herói" && v.botao.papel === "principal" && v.botao.nota === "Entrar e jogar aqui é de graça.");
  t("B3 · o seu lugar de costas: «Monte o seu herói.»", v.lugares[0].estado === "entrou" && v.lugares[0].linha === "Monte o seu herói.");
  t("B3 · a carta de Lia com «SUA DUPLA»", v.lugares[1].etiqueta === "dupla" && v.lugares[1].nome === "Lia da Ponte");
  t("B3 · o que falta, duas linhas", v.falta.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "O mundo=pronto|O seu herói=falta montar");
  t("B3 · «Solta o seu lugar. Dá para voltar com o mesmo código.»", v.sair.nota === "Solta o seu lugar. Dá para voltar com o mesmo código.");
  v = S.vistaDoSaguao({ sala: sala(true, fBento), eu: "bento", agora: AGORA });
  t("B4 · quem entrou e está pronto: «Esperando Lia da Ponte começar» impedido", v.botao.papel === "impedido" && v.botao.rotulo === "Esperando Lia da Ponte começar" && v.botao.nota === "É Lia da Ponte quem abre a aventura. Você não precisa fazer nada.");
  /* a régua inteira do «Começar»: em nenhum estado quem entrou tem o botão de começar aceso */
  const estados = [];
  for (const eu of ["lia", "bento"]) for (const outro of [false, true]) for (const fo of [null, fBento]) for (const fm of [null, fLia]) {
    if (!outro && eu === "bento") continue;
    const v2 = S.vistaDoSaguao({ sala: sala(outro, fo, fm), eu, agora: AGORA });
    estados.push({ eu, pronto: !!(outro && fo && fm), aceso: v2.botao.id === "comecar" && v2.botao.papel === "principal" });
  }
  t("«Começar» aceso SÓ para quem abriu e SÓ com as duas prontas", estados.every((x) => x.aceso === (x.eu === "lia" && x.pronto)), JSON.stringify(estados.filter((x) => x.aceso !== (x.eu === "lia" && x.pronto))));
  t("um âmbar por tela no saguão", estados.length > 0);
  t("o mundo por fazer fica marcado (a forma não o desenhou)", S.vistaDoSaguao({ sala: sala(false), eu: "lia", mundoPronto: false, agora: AGORA }).semForma.includes("mundoPorFazer"));
  t("null: não estoura", typeof S.vistaDoSaguao(null).titulo === "string");
}

sec("11 · sair: os quatro vereditos (B5)");
{
  const fecha = AGORA + 24 * 3600e3 + 32 * 60e3;
  const base = { codigo: "LPBJ2C", fechaEm: fecha, agora: AGORA, fusoMin: BR };
  let v = S.vereditoDeSair({ ...base, souQuemAbriu: true, andando: false, dupla: { nome: "Bento" } });
  t("1 · quem abriu, no saguão: «FECHAR A SALA?», Perigo", v.titulo === "FECHAR A SALA?" && v.frase === "Sair agora fecha a sala para os dois." && v.botao.papel === "perigo" && v.botao.rotulo === "Fechar a sala");
  t("1 · as três linhas", v.linhas.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "O código LPB·J2C=deixa de valer|Bento=volta ao menu|O mundo desta sala=não fica guardado");
  t("1 · a saída sem preço: «Continuar na sala»", v.ficar === "Continuar na sala");
  v = S.vereditoDeSair({ ...base, souQuemAbriu: false, andando: false });
  t("2 · quem entrou, no saguão: «SAIR DA SALA?», secundário", v.titulo === "SAIR DA SALA?" && v.botao.papel === "secundario" && v.linhas.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "O seu lugar=fica vago|Para voltar=o mesmo código|A sua campanha solo=intacta");
  v = S.vereditoDeSair({ ...base, souQuemAbriu: true, andando: true, dupla: { nome: "Bento" } });
  t("3 · quem abriu, andando: «LEVANTAR DA MESA?» · «A mesa para para Bento até você voltar.»", v.titulo === "LEVANTAR DA MESA?" && v.frase === "A mesa para para Bento até você voltar." && v.ficar === "Continuar jogando");
  t("3 · as linhas, com a hora", v.linhas.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "A campanha=guardada neste aparelho|A sala=aberta até amanhã às 14:32|Bento=lê que a mesa parou");
  v = S.vereditoDeSair({ ...base, souQuemAbriu: false, andando: true, dupla: { nome: "Lia" }, eu: { nome: "Bento", sexo: "homem" } });
  t("4 · quem entrou, andando: «Lia continua jogando. Bento fica parado até você voltar.»", v.frase === "Lia continua jogando. Bento fica parado até você voltar." && v.linhas.map((l) => `${l.rotulo}=${l.valor}`).join("|") === "O seu lugar=guardado até amanhã às 14:32|A sua campanha solo=intacta");
  t("4 · e com ela: «parada»", S.vereditoDeSair({ ...base, andando: true, dupla: { nome: "Bento" }, eu: { nome: "Lia", sexo: "mulher" } }).frase.endsWith("Lia fica parada até você voltar."));
  t("só o primeiro é Perigo", [[true, false], [false, false], [true, true], [false, true]].map(([a, b]) => S.vereditoDeSair({ ...base, souQuemAbriu: a, andando: b }).botao.papel).join("|") === "perigo|secundario|secundario|secundario");
  t("sem a hora, a linha que a diria sai (nada de promessa)", !S.vereditoDeSair({ codigo: "LPBJ2C", souQuemAbriu: true, andando: true, dupla: { nome: "Bento" } }).linhas.some((l) => l.rotulo === "A sala"));
  t("null: o saguão de quem entrou", S.vereditoDeSair(null).titulo === "SAIR DA SALA?");
}

sec("12 · o cartão, a recusa, a luta e as marcas (D, E, F, G)");
{
  t("E1 · «Só você vê este cartão. Lia lê que você está decidindo.»", S.notaDoCartaoDoDono("Lia") === "Só você vê este cartão. Lia lê que você está decidindo.");
  t("E3 · o molde da recusa", S.notaDaRecusa({ oQue: "A ida ao porto não aconteceu", nome: "Lia", escreveu: "fica" }) === "A ida ao porto não aconteceu: Lia escreveu que fica. A mesa anda junta.");
  t("E3 · sem uma das partes, nada (nunca meia frase)", S.notaDaRecusa({ oQue: "x", nome: "" , escreveu: "y" }) === "" && S.notaDaRecusa() === "");
  t("«Bento saiu da mesa.» substitui «O outro jogador saiu da sala.»", S.notaDuplaSaiu("Bento") === "Bento saiu da mesa." && S.notaDuplaSaiu("") === "");
  t("F2 · «É A SUA VEZ»", S.cabecalhoDaVez("eu", "Bento") === "É A SUA VEZ");
  t("F1 · «A VEZ DE BENTO»", S.cabecalhoDaVez("dupla", "Bento") === "A VEZ DE BENTO");
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  let tira = S.aTiraDaRodada({ vezDe: "dupla", eu: { acao: "Ataco o Rato Gigante 1 com a adaga." }, dupla: { nome: "Bento", sexo: "homem", presenca: pres({ visto: ha(1000) }) }, souQuemAbriu: true });
  t("F1 · a tira: o título, a frase, as duas falas", tira.titulo === "A VEZ DE BENTO" && tira.frase === "Bento escolhe no aparelho dele. A rodada sai quando ele escolher." && tira.linhas[0].fala.startsWith("Ataco") && tira.linhas[1].estadoTexto === "está escolhendo…");
  t("F1 · ele está ligado: sem «seguir sem»", tira.seguirSem === null);
  tira = S.aTiraDaRodada({ vezDe: "dupla", eu: { acao: "x" }, dupla: { nome: "Bento", sexo: "homem", presenca: pres({ visto: ha(30000) }) }, souQuemAbriu: true });
  t("F1b · sem resposta há 30 s, na tela de quem abriu: «Seguir sem Bento» e a guarda", tira.linhas[1].estadoTexto === "sem resposta há 30 s" && tira.seguirSem.preco === "Bento fica em guarda nesta rodada: não ataca, e se defende.");
  t("F1b · na tela de quem entrou, nunca", S.aTiraDaRodada({ vezDe: "dupla", dupla: { nome: "Lia", presenca: pres({ visto: ha(30000) }) }, souQuemAbriu: false }).seguirSem === null);
  t("F2 · a sua vez: sem tira", S.aTiraDaRodada({ vezDe: "eu" }) === null && S.aTiraDaRodada(null) === null);
  t("F3 · «Bento não escolheu nesta rodada: ficou em guarda.»", S.notaEmGuarda("Bento") === "Bento não escolheu nesta rodada: ficou em guarda.");
  t("G · a etiqueta: você à frente, a dupla, o companheiro sem nada", S.etiquetaDoHeroi({ aFrente: true }) === "voce" && S.etiquetaDoHeroi({ deJogador: true }) === "dupla" && S.etiquetaDoHeroi({}) === null);
  t("G · fora da sala, nenhuma etiqueta", S.etiquetaDoHeroi({ aFrente: true, emSala: false }) === null && S.etiquetaDoHeroi() === null);
  t("G · «suas moedas» em sala; o de sempre fora", S.rotuloDasMoedas(true, "moedas") === "suas moedas" && S.rotuloDasMoedas(false, "moedas") === "moedas");
  t("§15 · «Lia, sua dupla, ligada»", S.rotuloDaEtiqueta("Lia", "acesa") === "Lia, sua dupla, ligada" && S.rotuloDaEtiqueta("Bento", "apagada") === "Bento, sua dupla, saiu");
  t("§15 · o anúncio diz a troca, nunca o contador", S.anuncioDaFala(S.falaAEspera({ nome: "Bento", acao: "x" })) === "Bento escreveu" && S.anuncioDaFala(S.falaAEspera({ nome: "Bento", presenca: S.presencaDe({ visto: ha(45000) }, AGORA, PRAZO) })) === "Bento sem resposta" && S.anuncioDaFala(S.falaAEspera({ nome: "Bento", presenca: S.presencaDe({ visto: ha(200000), saiuEm: ha(130000) }, AGORA, PRAZO) })) === "Bento saiu da mesa");
  t("§15 · a sua fala e o silêncio não se anunciam", S.anuncioDaFala(S.falaAEspera({ sou: true, acao: "x" })) === "" && S.anuncioDaFala(S.falaAEspera({ nome: "Bento" })) === "" && S.anuncioDaFala(null) === "");
  t("o fuso: o que vier, ou o do aparelho", S.fusoDaSala(-180, AGORA) === -180 && Number.isFinite(S.fusoDaSala(null, AGORA)));
  t("os pronomes saem da ficha, nunca inventados", S.pronomesDe("Lia", "mulher").ele === "ela" && S.pronomesDe("Bento", "homem").dele === "dele" && S.pronomesDe("Rui", "").dele === "de Rui");
}

sec("12b · a sala à vista na luta (SA-H)");
{
  const pres = (l) => S.presencaDe(l, AGORA, PRAZO);
  const aqui = pres({ visto: ha(1000) });
  const vez = (eu, dupla, extra = {}) => ({ eu: { nome: "Lia", sexo: "mulher", ...eu }, dupla: { nome: "Bento", sexo: "homem", presenca: aqui, ...dupla }, souQuemAbriu: true, ...extra });
  const heroi = { nome: "Lia da Ponte" }, bento = { nome: "Bento Quatro-Ventos", deJogador: true };
  const ler = (x) => S.aSalaNaLuta({ vez: vez({}, {}), heroi, grupo: [{ nome: "Nim" }, bento], ...x });
  t("o sexo da ficha: `genero` (a criação) ou `sexo` (o menu)", S.oSexoDaFicha({ genero: "homem" }) === "homem" && S.oSexoDaFicha({ sexo: "mulher", genero: "homem" }) === "mulher" && S.oSexoDaFicha(null) === "");
  t("o nome na sala é o primeiro; inteiro quando os dois têm o mesmo", S.oNomeNaSala("Bento Quatro-Ventos", "Lia da Ponte") === "Bento" && S.oNomeNaSala("Bento Quatro-Ventos", "Bento Lima") === "Bento Quatro-Ventos" && S.oNomeNaSala(null) === "");
  t("SA-8 · com a ficha da criação, a tira diz o texto exato", S.aTiraDaRodada({ vezDe: "dupla", eu: { acao: "x" }, dupla: { nome: S.oNomeNaSala("Bento Quatro-Ventos", "Lia"), sexo: S.oSexoDaFicha({ genero: "homem" }), presenca: aqui } }).frase === "Bento escolhe no aparelho dele. A rodada sai quando ele escolher.");
  let v = ler({});
  t("F2 · a sua vez: a legenda, e quem é quem", v.vezDe === "eu" && v.legenda === "É A SUA VEZ" && v.nomeDaVez === "Lia" && v.eu === "Lia da Ponte" && v.dupla.nome === "Bento Quatro-Ventos" && v.dupla.chama === "acesa");
  v = ler({ vez: vez({ acao: "Ataco" }, {}) });
  t("F1 · escrevi, falta a dupla: «A VEZ DE BENTO»", v.vezDe === "dupla" && v.legenda === "A VEZ DE BENTO" && v.nomeDaVez === "Bento");
  v = ler({ registro: [{ quem: bento.nome, guarda: "semFrase" }, { quem: "Nim", guarda: "pediu" }] });
  t("F3 · em guarda: a etiqueta da peça e a nota de quem não escolheu", v.guardas.join() === bento.nome && v.nota === "Bento" && S.notaEmGuarda(v.nota) === "Bento não escolheu nesta rodada: ficou em guarda.");
  v = ler({ registro: [{ quem: bento.nome, guarda: "longe" }] });
  t("guardou por outro motivo: a etiqueta sim, a nota não", v.guardas.length === 1 && v.nota === "");
  v = S.aSalaNaLuta({ vez: vez({}, {}), heroi: { nome: bento.nome }, grupo: [{ nome: heroi.nome, deJogador: true }], registro: [{ quem: bento.nome, guarda: "semFrase" }] });
  t("na tela de quem guardou, a etiqueta na peça dele, sem a nota do outro", v.guardas.join() === bento.nome && v.nota === "");
  t("a rodada seguinte sem guarda, ou a luta no fim: nada fica", ler({ registro: [{ quem: bento.nome, diz: "4 de dano" }] }).guardas.length === 0 && ler({ registro: [{ quem: bento.nome, guarda: "semFrase" }], fim: true }).guardas.length === 0);
  t("fora da sala, ou sem outro humano: null", S.aSalaNaLuta(null) === null && ler({ vez: null }) === null && ler({ grupo: [{ nome: "Nim" }] }) === null);
  v = ler({});
  t("a etiqueta de cada nome: você, a dupla, e nada no companheiro", S.etiquetaDe(v, heroi.nome).tipo === "voce" && S.etiquetaDe(v, bento.nome).tipo === "dupla" && S.etiquetaDe(v, "Nim") === null && S.etiquetaDe(null, heroi.nome) === null);
  const pe = S.oPeEmSala(vez({ acao: "Compro uma tocha", decidindo: "comprar tochas" }, { acao: "Olho a rua" }));
  t("SA-2 · o pé de quem decide: «O turno sai quando você decidir.»", JSON.stringify(pe).includes(W.esperaSeuCartao) && JSON.stringify(pe).includes(W.cartaoSoSeu) && !JSON.stringify(pe).includes(W.esperaOsDois) && W.esperaSeuCartao === "O turno sai quando você decidir.");
}

sec("13 · as leis do texto");
{
  const valores = [];
  const juntar = (o) => { for (const v of Object.values(o)) { if (typeof v === "string") valores.push(v); else if (v && typeof v === "object") juntar(v); } };
  juntar(W);
  const tudo = valores.join(" \n ").toLowerCase();
  t("nenhuma palavra que a tela nunca usa (§10)", S.PALAVRAS_QUE_A_SALA_NAO_DIZ.every((p) => !tudo.includes(p)), S.PALAVRAS_QUE_A_SALA_NAO_DIZ.filter((p) => tudo.includes(p)).join(", "));
  t("nenhum preço na tabela da sala", !/R\$|\d+,\d\d/.test(tudo));
  t("PT-BR: nada de «tu», «teu», «ecrã», «telemóvel»", !/\btu\b|\bteu\b|\btua\b|ecrã|telemóvel|registo/.test(tudo));
  t("os textos da forma, um a um (§10)", W.porta === "Jogar a dois" && W.escrevendo === "está escrevendo…" && W.mesaParou === "A MESA PAROU" && W.suaVez === "É A SUA VEZ" && W.esperaOsDois === "O turno sai quando os dois escreverem." && W.entrarGratis === "Entrar numa sala é de graça, com ou sem conta.");
  t("a tabela é congelada", Object.isFrozen(W) && Object.isFrozen(S.SOLETRAR_O_CODIGO) && Object.isFrozen(S.A_PRESENCA_NA_TELA));
}

sec("a marca de transporte não chega à tela (SA-K)");
const { readFileSync } = await import("node:fs");
const { aFrenteDaMesa } = await import("../src/a-frente-da-mesa.js");
const { O_FATO_DE_CADA_HEROI } = await import("../src/pauta.js");
const { arrumarORelato } = await import("../src/glifos.js");
const fonte = (a) => readFileSync(new URL("../src/" + a, import.meta.url), "utf8");
{
  /* a mesa montada por quem a monta no jogo: sala.js escreve as frases, a lente põe quem entrou à frente */
  const mesaDe = (a, b) => {
    let s = SALA.criarSala({ codigo: "BCDEFG", anfitriao: "p1", nome: "x" });
    s = SALA.sentarNaSala(SALA.sentarFicha(s, "p1", a), { id: "p2", nome: "y" }).sala;
    s = SALA.sentarFicha(s, "p2", b);
    const naDeQuemAbriu = { ...a, grupo: [{ nome: "Brann" }, { ...b, deJogador: true, dono: "p2" }] };
    return { s, A: naDeQuemAbriu, C: aFrenteDaMesa({ personagem: naDeQuemAbriu }, "p2", "p1").personagem };
  };
  const semMarca = (v) => !O_FATO_DE_CADA_HEROI.marca.test(v) && !/\[JOGADOR|cadeira \d/.test(v);
  const pares = [
    [{ nome: "Ana Rocha", genero: "mulher" }, { nome: "Davi Lume", genero: "homem" }, "Ana", "Davi"],
    [{ nome: "Rui do Cais", sexo: "homem" }, { nome: "Rui Pedra-Alta", sexo: "homem" }, "Rui do Cais", "Rui Pedra-Alta"],
    [{ nome: "Zé" }, { nome: "Íris Vantel", genero: "mulher" }, "Zé", "Íris"],
    [{ nome: "Tarsila — a Muda", genero: "mulher" }, { nome: "D'Ávila Corvo", genero: "homem" }, "Tarsila", "D'Ávila"],
  ];
  const frases = ["Abro a porta devagar.", "«Quem vem lá?»", "Conto 2 — ou 3 — guardas [de longe]", "Escrevo:\numa carta\ne selo", "JOGADOR nenhum me engana"];
  for (const [a, b, na, nb] of pares) {
    const { s, A, C } = mesaDe(a, b);
    frases.forEach((f, i) => {
      const g = frases[(i + 1) % frases.length];
      const cheio = SALA.textoDoTurno({ ...s, turno: { numero: 1, acoes: { p2: g, p1: f } } });
      const [f2, f1] = SALA.asFalasDoTurno({ ...s, turno: { numero: 1, acoes: { p2: g, p1: f } } });
      const lista = [{ autor: "mestre", texto: "A praça." }, { autor: "jogador", texto: f }, { autor: "jogador", texto: f2.rotulo + " " + f2.texto }, { autor: "jogador", texto: f1.rotulo + " " + f1.texto }, { autor: "jogador", texto: cheio }, { autor: "sistema", texto: f2.rotulo + " guarda o lugar" }];
      const antes = JSON.stringify(lista);
      const [tA, tC] = [S.asFalasNaTela(lista, A), S.asFalasNaTela(lista, C)];
      const esperado = ["", na + ": " + f, nb + ": " + g, na + ": " + f, nb + ": " + g + "\n" + na + ": " + f];
      t(`${na} e ${nb}, frase ${i + 1}: cada fala com o nome do herói, sem marca, igual nos dois aparelhos`,
        [1, 2, 3, 4].every((k) => tA[k].naFolha === esperado[k]) && JSON.stringify(tA) === JSON.stringify(tC) && tA.every((m) => semMarca(m.texto) && semMarca(m.naFolha || "")) && tA[5].texto === nb + " guarda o lugar",
        JSON.stringify(tA.map((m) => m.naFolha)));
      t("  · a lista guardada não muda, nem o tamanho, nem a ordem", JSON.stringify(lista) === antes && tA.length === lista.length && tA[0] === lista[0]);
    });
  }
  const { s, A, C } = mesaDe(pares[0][0], pares[0][1]);
  t("o que o Narrador recebe continua com a marca (a de sempre, letra por letra)", SALA.textoDoTurno({ ...s, turno: { numero: 1, acoes: { p1: "Vou.", p2: "Fico." } } }) === "[JOGADOR 1 — Ana Rocha] Vou.\n[JOGADOR 2 — Davi Lume] Fico.");
  t("quem escreve a marca, quem a lê de volta e a pauta falam da mesma", [SALA.rotuloDoJogador(2, "Davi Lume"), SALA.rotuloDoJogador(1, "")].every((r) => O_FATO_DE_CADA_HEROI.marca.test(r) && (r + " x").replace(SALA.A_MARCA_DE_TRANSPORTE, "") === "x"));
  t("a cadeira sem nome na marca ganha o nome da ficha", S.asFalasNaTela([{ autor: "jogador", texto: SALA.rotuloDoJogador(2, "") + " Vou." }], C)[0].naFolha === "Davi: Vou.");
  t("a cadeira parada diz-se com a palavra da casa, no gênero dela", S.asFalasNaTela([{ autor: "jogador", texto: SALA.rotuloDoJogador(1, "Ana Rocha") + " " + SALA.FICA_PARADO }], A)[0].naFolha === "Ana fica parada neste turno");
  t("a prosa do Mestre que copiou a marca fica com o nome", S.asFalasNaTela([{ autor: "mestre", texto: "Então [JOGADOR 2 — Davi Lume] avança." }], A)[0].texto === "Então Davi avança.");
  const solo = [{ autor: "jogador", texto: "Vou." }, null, { autor: "recibo" }];
  t("no solo, o mesmo objeto; com companheiro do sistema também; e lixo não estoura", S.asFalasNaTela(solo, { nome: "Ana", grupo: [] }) === solo && S.asFalasNaTela(solo, { nome: "Ana", grupo: [{ nome: "Brann" }] }) === solo && S.asFalasNaTela(null, null) === null && S.asFalasNaTela(solo, A).length === 3);
  t("a dupla que já não está no grupo: o histórico continua sem marca", S.asFalasNaTela([{ autor: "jogador", texto: "[JOGADOR 2 — Davi Lume] Fui." }], { nome: "Ana", grupo: [] })[0].naFolha === "Davi: Fui.");
  t("a frase do cartão: sem marca é a mesma; com marca, com o nome", S.aFraseNaTela("Vou.", A) === "Vou." && S.aFraseNaTela("[JOGADOR 1 — Ana Rocha] Vou.\n[JOGADOR 2 — Davi Lume] Fico.", A) === "Ana: Vou.\nDavi: Fico." && S.aFraseNaTela(undefined, A) === undefined);
  t("a frase que volta ao campo de quem abriu é só a dele", S.aFraseDeVolta("[JOGADOR 2 — Davi Lume] Fico.\n[JOGADOR 1 — Ana Rocha] Vou.") === "Vou." && S.aFraseDeVolta("Vou.") === "Vou.");
  const luta = arrumarORelato(S.asFalasNaTela([{ autor: "jogador", texto: "[JOGADOR 2 — Davi Lume] Golpeio o lobo", naLuta: true }, { autor: "sistema", texto: "⚔ Davi → Lobo: 3 de dano", naLuta: true, fimDaLuta: { desfecho: "vitoria" } }], A), { frasesDosVerbos: [] }).find((x) => x.tipo === "luta");
  t("a dobra da luta diz de quem foi a fala", !!luta && luta.linhas.some((l) => l.voz === "jogador" && l.texto === "Davi: Golpeio o lobo"), JSON.stringify(luta));
  const app = fonte("App.jsx");
  t("CATRACA: nenhum desenho do App recebe a lista crua, e a página escreve a da folha", !/mensagens=\{mensagens[}.]/.test(app) && !/PropostaDaFrase proposta=\{propostaDaFrase\}/.test(app) && !/momentoDaProposta\(propostaDaFrase,/.test(app) && /\{m\.naFolha \|\| m\.texto\}/.test(fonte("painel-relato.jsx")));
}

sec("um leitor só para o gênero da ficha (SA-K)");
{
  const linhas = fonte("a-sala-na-tela.js").replace(/\/\*[\s\S]*?\*\//g, "").split("\n");
  const soltas = linhas.filter((l) => /\.(sexo|genero)\b/.test(l)).filter((l) => l.trim() !== "return texto(f.sexo) || texto(f.genero);" && !/oSexoDaFicha|h\.sexo/.test(l));
  t("CATRACA: fora de oSexoDaFicha, ninguém lê o campo", soltas.length === 0, soltas.join(" | "));
  t("CATRACA: nem por desestruturação", !linhas.some((l) => /(?:const|let|\()\s*\{[^}():]*\b(sexo|genero)\b[^}():]*\}/.test(l)));
  const com = (campo, v, nome, o = {}) => ({ nome, [campo]: v, ...o });
  const caido = S.presencaDe(ha(30000), AGORA, PRAZO);
  for (const [v, ele, parado] of [["mulher", "ela", "parada"], ["homem", "ele", "parado"]]) {
    const dois = ["sexo", "genero"].map((campo) => {
      const q = (o) => com(campo, v, "Noa", o);
      let s = SALA.criarSala({ codigo: "BCDEFG", anfitriao: "p1", nome: "x" });
      s = SALA.sentarNaSala(SALA.sentarFicha(s, "p1", q({ nome: "Noa", raca: "Humano", classe: "Guerreiro", nivel: 1 })), { id: "p2", nome: "Eli" }).sala;
      return JSON.stringify([
        S.falaAEspera(q({ parado: true })), S.oPeEmSala({ eu: { nome: "Eli", acao: "x" }, dupla: q({ presenca: caido }), souQuemAbriu: true }), S.oPeEmSala({ eu: { nome: "Eli" }, dupla: q({ presenca: caido }) }),
        S.aPropostaDeSeguirSem(q({ saiu: true })), S.aTiraDaRodada({ vezDe: "dupla", eu: { acao: "x" }, dupla: q({ presenca: caido }), souQuemAbriu: true }),
        S.vereditoDeSair({ andando: true, dupla: { nome: "Eli" }, eu: q() }), S.vistaDoSaguao({ sala: s, eu: "p2" }), S.vistaDoSaguao({ sala: s, eu: "p1" }),
      ].map((x) => JSON.parse(JSON.stringify(x, (k, y) => (k === "ficha" ? undefined : y)))));
    });
    t(`ficha de ${v}: só \`genero\` e só \`sexo\` dão a mesma tela`, dois[0] === dois[1]);
    t(`  · e concorda: ${ele}, ${parado}`, dois[1].includes("fica " + parado) && new RegExp("até " + ele + " voltar").test(dois[1]) && dois[1].includes(v === "mulher" ? "guerreira" : "guerreiro"), dois[1].slice(0, 200));
  }
  t("sem gênero na ficha, o nome no lugar do pronome", S.aPropostaDeSeguirSem({ nome: "Noa", saiu: true }).texto === "Seguir sem Noa até Noa voltar" && !!S.aPropostaDeSeguirSem(null));
}

sec("a carta da dupla abre só para ler (SA-K, §9)");
{
  t("só o herói com uma pessoa do outro lado", S.soParaLer({ nome: "Davi", deJogador: true }) && !S.soParaLer({ nome: "Brann" }) && !S.soParaLer(null) && !S.soParaLer({ deJogador: "sim" }));
  const P = { nome: "Ana", grupo: [{ nome: "Davi Lume", deJogador: true }, { nome: "Brann" }, null] };
  t("pelo nome, só ele: o companheiro do sistema e o meu herói seguem com os verbos", S.soParaLerPeloNome(P, "Davi Lume") && !S.soParaLerPeloNome(P, "Brann") && !S.soParaLerPeloNome(P, "eu") && !S.soParaLerPeloNome(P, "Ana") && !S.soParaLerPeloNome(null, "Davi Lume"));
  const app = fonte("App.jsx");
  for (const f of ["equiparComp", "desequiparComp", "desmontarEquip", "trocarCaminho", "removerDoGrupo", "transferirItem"]) {
    const i = app.indexOf("  const " + f + " = (");
    t(`a porta ${f} confere de quem é a ficha antes de mexer`, i > 0 && app.slice(i, i + 420).includes("soParaLerPeloNome("));
  }
  t("a carta aberta entrega linhas sem ação e nenhum equipar", app.includes("if (soLer) { linhas = linhas.map((l) => ({ ...l, acoes: [] })); aoEquiparAqui = null; aoDesequiparAqui = null; }"));
}

console.log(`\na sala na tela: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
