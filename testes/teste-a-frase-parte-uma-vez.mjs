/* A FRASE PARTE UMA VEZ SÓ (18/12, Pacote DE do lote da 21.ª) — src/a-frase-parte-uma-vez.js e a fiação no App.jsx

   O defeito medido: na conferência de 18/12 a frase M02 partiu duas vezes (dois turnos, dois pedidos ao Narrador, o
   segundo «sem fato»). A causa é de classe: toda porta de envio decidia pelo estado do render, que só muda no commit
   seguinte, e o clique que chega nessa janela roda o onClick velho. Esta suíte prova:

   §1 a tabela (o teto, os motivos);
   §2 a marca que sobe (id, frase, relógio; entrada torta → nenhuma marca);
   §3 a porta: sem marca passa; marca nova segura; marca vencida passa; relógio torto passa (nunca prende a caixa);
   §4 a descida: o render que pinta o id (ou um mais novo) desce a marca; o teto desce; o render velho não desce;
   §5 a janela, simulada: um «React» de mentira com commits atrasados e cliques de render velho — sem a marca a frase
      parte duas vezes, com a marca uma vez só; a frase igual escrita de novo depois do commit parte;
   §6 a marca não olha a frase: nenhuma regra por palavra (frases diferentes, iguais, vazias, decidem igual);
   §7 a fiação no App: o import, a marca e a descida no commit, o agir que sobe, o envio que sobe antes de consumir,
      e as portas da mão que leem a marca antes de tudo. */
import { readFileSync } from "node:fs";
import { A_FRASE_PARTE_UMA_VEZ, aMarcaQueSobe, aFraseParte, aMarcaDesce } from "../src/a-frase-parte-uma-vez.js";

let ok = 0, mal = 0;
const t = (nome, cond) => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome); } };
const sec = (s) => console.log("\n" + s);
const TETO = A_FRASE_PARTE_UMA_VEZ.tetoMs;
const MOT = A_FRASE_PARTE_UMA_VEZ.motivos;

sec("§1 a tabela");
t("o teto é um número positivo", typeof TETO === "number" && TETO > 0);
/* 18/12: a primeira versão tinha 1–5 s aqui («dezenas a centenas de ms»). A bancada da rajada mediu o clique do
   render velho 12,8 s e 15,6 s depois do turno partir, ainda sem commit, e um teto de 2,5 s deixou a frase partir
   duas vezes em 40 de 40 corridas: o teto é a rede de baixo (a descida normal é o commit), e tem de passar a janela
   mais longa medida com folga — sem chegar a um minuto, que já seria a tela parada */
t("o teto passa a janela mais longa medida na bancada (15,6 s) com folga (≥ 20 s)", TETO >= 20000);
t("o teto não chega a um minuto", TETO < 60000);
t("os três motivos existem e são distintos", new Set([MOT.semMarca, MOT.venceu, MOT.partiu]).size === 3);

sec("§2 a marca que sobe");
const m1 = aMarcaQueSobe({ id: 1, frase: "  empresto duas moedas ao ferreiro  ", agora: 1000 });
t("a marca leva o id", m1 && m1.id === 1);
t("a marca leva a frase aparada (só para o console)", m1 && m1.frase === "empresto duas moedas ao ferreiro");
t("a marca leva quando subiu", m1 && m1.em === 1000);
t("sem id não há marca", aMarcaQueSobe({ frase: "x", agora: 1 }) === null);
t("id que não é número não faz marca", aMarcaQueSobe({ id: "1", frase: "x", agora: 1 }) === null);
t("sem relógio não há marca", aMarcaQueSobe({ id: 2, frase: "x" }) === null);
t("relógio NaN não faz marca", aMarcaQueSobe({ id: 2, frase: "x", agora: NaN }) === null);
t("frase nula vira vazia (a marca sobe assim mesmo)", aMarcaQueSobe({ id: 3, frase: null, agora: 5 }).frase === "");
t("sem argumento nenhum não estoura", aMarcaQueSobe() === null);

sec("§3 a porta");
t("sem marca a frase parte", aFraseParte(null, { agora: 1 }).parte === true && aFraseParte(null, { agora: 1 }).motivo === MOT.semMarca);
t("marca indefinida: parte", aFraseParte(undefined, { agora: 1 }).parte === true);
t("marca torta (sem id): parte", aFraseParte({ frase: "x", em: 1 }, { agora: 2 }).parte === true);
t("marca de pé, 10 ms depois: não parte", aFraseParte(m1, { agora: 1010 }).parte === false);
t("o motivo de quem não parte é o turno que acabou de partir", aFraseParte(m1, { agora: 1010 }).motivo === MOT.partiu);
t("marca de pé no mesmo milissegundo: não parte", aFraseParte(m1, { agora: 1000 }).parte === false);
t("um ms antes do teto: não parte", aFraseParte(m1, { agora: 1000 + TETO - 1 }).parte === false);
t("no teto: parte (a rede de baixo)", aFraseParte(m1, { agora: 1000 + TETO }).parte === true && aFraseParte(m1, { agora: 1000 + TETO }).motivo === MOT.venceu);
t("muito depois do teto: parte", aFraseParte(m1, { agora: 1000 + 60 * TETO }).parte === true);
t("relógio que andou para trás: parte (não prende)", aFraseParte(m1, { agora: 500 }).parte === true);
t("sem relógio na pergunta: parte (não prende)", aFraseParte(m1, {}).parte === true);
t("marca com relógio torto: parte (não prende)", aFraseParte({ id: 9, frase: "x", em: "ontem" }, { agora: 10 }).parte === true);

sec("§4 a descida");
const m5 = aMarcaQueSobe({ id: 5, frase: "abro o baú", agora: 2000 });
t("o render que pinta o id dela desce a marca", aMarcaDesce(m5, { pintada: 5, agora: 2001 }) === true);
t("o render que pinta um id mais novo também desce", aMarcaDesce(m5, { pintada: 7, agora: 2001 }) === true);
t("o render velho (id anterior) não desce", aMarcaDesce(m5, { pintada: 4, agora: 2001 }) === false);
t("o render inicial (0) não desce", aMarcaDesce(m5, { pintada: 0, agora: 2001 }) === false);
t("sem render, o teto desce", aMarcaDesce(m5, { pintada: 4, agora: 2000 + TETO }) === true);
t("sem marca, não há o que descer (desce)", aMarcaDesce(null, { pintada: 0, agora: 1 }) === true);
t("pintada torta não desce, mas o teto ainda desce", aMarcaDesce(m5, { pintada: "5", agora: 2001 }) === false && aMarcaDesce(m5, { pintada: "5", agora: 2000 + TETO }) === true);

sec("§5 a janela, simulada (um React de mentira: os setState valem no commit seguinte)");
/* o estado pintado (o que o onClick velho vê), as mudanças à espera do commit, a marca síncrona */
function mesa({ comMarca }) {
  const pintado = { entrada: "", carregando: false, marcaPintada: 0 };
  let fila = {};
  const turnos = [];
  let marca = null, conta = 0, agora = 0;
  const setState = (k, v) => { fila[k] = v; };
  const subir = (frase) => { if (!comMarca) return; conta += 1; marca = aMarcaQueSobe({ id: conta, frase, agora }); setState("marcaPintada", conta); };
  const commit = () => { Object.assign(pintado, fila); fila = {}; if (comMarca && aMarcaDesce(marca, { pintada: pintado.marcaPintada, agora })) marca = null; };
  /* o envio, como o App: decide pelo que o render pintou (o fecho velho) */
  const agir = (texto) => { subir(texto); turnos.push(texto); setState("entrada", ""); setState("carregando", true); };
  const lancarODado = (visto) => { if (!visto.entrada.trim() || visto.carregando) return; subir(visto.entrada); agir(visto.entrada); };
  const porta = (visto) => { if (comMarca) { if (!aFraseParte(marca, { agora }).parte) return; subir(visto.entrada); } lancarODado(visto); };
  return {
    escrever: (f) => { setState("entrada", f); commit(); },
    clicar: () => porta({ ...pintado }),
    /* a volta da leitora: chama o envio FORA de um clique, com o fecho do render de agora */
    volta: () => lancarODado({ ...pintado }),
    passa: (ms) => { agora += ms; },
    commit, fimDoTurno: () => { setState("carregando", false); commit(); },
    turnos, get marca() { return marca; },
  };
}
for (const comMarca of [false, true]) {
  const m = mesa({ comMarca });
  m.escrever("empresto quatro moedas à Prudence");
  m.volta();               // a leitora voltou: o turno parte, o commit ainda não veio
  m.passa(40); m.clicar(); // o clique impaciente, no render velho
  m.passa(40); m.clicar();
  m.commit();              // o render que conhece o turno
  const desceu = m.marca === null;
  m.passa(40); m.clicar(); // depois do commit: a caixa vazia, nada parte
  if (comMarca) {
    t("com a marca: a frase parte uma vez só na janela", m.turnos.length === 1);
    t("com a marca: o commit que conhece o turno desce a marca (não prende a caixa)", desceu);
  } else t("sem a marca (o defeito): a frase parte três vezes na janela", m.turnos.length === 3);
}
{
  const m = mesa({ comMarca: true });
  m.escrever("bato na porta"); m.clicar(); m.commit(); m.fimDoTurno();
  m.escrever("bato na porta"); m.passa(10); m.clicar(); m.commit();
  t("a frase igual escrita de propósito no turno seguinte parte (duas frases, dois turnos)", m.turnos.length === 2 && m.turnos[0] === m.turnos[1]);
}
{
  const m = mesa({ comMarca: true });
  m.escrever("olho a chuva"); m.volta(); // o turno parte e o render que o desceria nunca chega (o pior caso)
  m.passa(TETO - 1); m.clicar();
  t("sem commit nenhum, antes do teto o clique velho ainda não parte", m.turnos.length === 1);
  m.passa(1); m.clicar();
  t("sem commit nenhum, o teto solta a porta: o clique no teto passa (nunca prende a caixa)", m.turnos.length === 2);
}
{
  /* o turno que acaba sem Narrador (a pergunta, a resposta só do sistema, o cartão recusado): a marca já desceu no
     primeiro commit, e não espera o turno acabar */
  const m = mesa({ comMarca: true });
  m.escrever("pergunto o preço"); m.clicar(); m.commit();
  t("a marca desce no primeiro commit, antes de o turno acabar", m.marca === null);
  m.fimDoTurno(); m.escrever("compro o pão"); m.clicar();
  t("e o turno seguinte parte sem esperar teto nenhum", m.turnos.length === 2);
}

sec("§6 a marca não olha a frase (nenhuma regra por palavra)");
const iguais = ["empresto quatro moedas à Prudence", "ataco o lobo", "", "devolvo o livro", "Vou a Kepler IX."];
for (const f of iguais) {
  const m = aMarcaQueSobe({ id: 11, frase: f, agora: 100 });
  t(`«${f || "(vazia)"}»: de pé segura, vencida solta, pintada desce`, aFraseParte(m, { agora: 150 }).parte === false && aFraseParte(m, { agora: 100 + TETO }).parte === true && aMarcaDesce(m, { pintada: 11, agora: 150 }) === true);
}
const fonte = readFileSync("../src/a-frase-parte-uma-vez.js", "utf8");
t("o módulo não compara a frase em decisão nenhuma (marca.frase só se guarda)", !/marca\.frase|\.frase\s*===|\.frase\s*!==/.test(fonte));

sec("§7 a fiação no App.jsx");
const app = readFileSync("../src/App.jsx", "utf8");
const trecho = (de, n = 1600) => { const i = app.indexOf(de); return i < 0 ? "" : app.slice(i, i + n); };
t("o App importa as três perguntas", /import \{ aMarcaQueSobe, aFraseParte, aMarcaDesce \} from "\.\/a-frase-parte-uma-vez\.js";/.test(app));
t("a marca é um ref (síncrona), com o id pintado em estado", app.includes("const marcaDaPartidaRef = useRef(null);") && app.includes("const [marcaPintada, setMarcaPintada] = useState(0);"));
const desce = trecho("useLayoutEffect(() => {\n    try { if (aMarcaDesce(marcaDaPartidaRef.current", 400);
t("a marca desce no commit que pinta o id (layout effect, pela pergunta do módulo)", desce.includes("{ pintada: marcaPintada") && desce.includes("}, [marcaPintada]);"));
t("a descida que estoura solta a marca (nunca prende a caixa)", /calou\("DE · a marca desce", e\); marcaDaPartidaRef\.current = null;/.test(app));
const sobe = trecho("const subirAMarcaDaPartida = (frase) => {", 500);
t("subir a marca põe o id no estado (o commit que o pinta é o do turno)", sobe.includes("marcaDaPartidaRef.current = aMarcaQueSobe(") && sobe.includes("setMarcaPintada(id);"));
t("subir que estoura não deixa marca de pé", sobe.includes('calou("DE · a marca sobe", e); marcaDaPartidaRef.current = null;'));
const porta = trecho("const aPortaDoEnvioAbre = (porta, frase) => {", 700);
t("a porta pergunta ao módulo, e a pergunta que estoura deixa passar", porta.includes("aFraseParte(marcaDaPartidaRef.current") && porta.includes("r = null;") && porta.includes("if (r && !r.parte)"));
t("a porta que passa sobe a marca", porta.includes("subirAMarcaDaPartida(frase);\n    return true;"));
const agirT = trecho("  const agir = (texto) => {", 400);
t("todo turno que parte pelo agir sobe a marca (qualquer porta, inclusive a volta da leitora)", agirT.includes("subirAMarcaDaPartida(texto);"));
const envio = trecho("  const lancarODado = () => {", 9000);
const iLeitora = envio.indexOf('calou("a IA leitora · o envio", e);');
const iSobe = envio.indexOf("subirAMarcaDaPartida(entrada);");
const iConsome = envio.indexOf("const lista = escolhasAgora();");
t("o envio sobe a marca depois da leitora e antes de consumir a frase (a carta, a pergunta, a proposta, o turno)", iLeitora > 0 && iSobe > iLeitora && iConsome > iSobe);
t("o envio em si não lê a marca (a volta da leitora e o recuo do chamado chamam-no fora da mão)", !envio.slice(0, iLeitora).includes("aPortaDoEnvioAbre"));
const PORTAS = [
  ["o Enter", 'if (aPortaDoEnvioAbre("o Enter", entrada)) lancarODado();'],
  ["o dado («Agir»)", 'if (estadoDado === "pronto" && aPortaDoEnvioAbre("o dado", entrada)) lancarODado();'],
  /* SA-E (24/12): entrou antes dela o cartão que a sala entregou (daSala), que não parte turno nenhum: só manda a escolha */
  ["o cartão da proposta", 'if (!propostaDaFrase.impedido) responderOCartao("sim"); return; }\n    if (!dada && !aPortaDoEnvioAbre("o cartão"'],
  ["a encruzilhada", 'const confirmarAEscolha = (opcaoId) => {\n    if (!aPortaDoEnvioAbre("a encruzilhada"'],
  ["o mapa", 'const partirPeloMapaVivo = (id, veredito) => {\n    if (!aPortaDoEnvioAbre("o mapa"'],
  ["a porta da abertura", 'if (!aPortaDoEnvioAbre("a porta da abertura", p.frase)) return;'],
  ["o rumo da busca", 'if (!aPortaDoEnvioAbre("o rumo", rumo.frase)) return;'],
  ["a frase da luta", 'if (aPortaDoEnvioAbre("a luta", txt)) agir(txt);'],
  ["o golpe", 'if (aPortaDoEnvioAbre("o golpe", null)) declararGolpe(null);'],
  ["andar e atacar", 'if (!aPortaDoEnvioAbre("andar e atacar", nome)) return;'],
];
for (const [nome, ancora] of PORTAS) t(`a porta da mão lê a marca: ${nome}`, app.includes(ancora));
t("nenhuma porta da mão manda o envio sem ler a marca (o Enter e o dado só chamam lancarODado pela porta)", !/e\.preventDefault\(\); lancarODado\(\);/.test(app) && !/if \(estadoDado === "pronto"\) lancarODado\(\);/.test(app));
t("a marca não entra no save (memória de sessão)", !/marcaDaPartida[A-Za-z]*\s*:/.test(app));
t("a marca não fala na tela (nenhuma linha do sistema com o mecanismo)", !/texto: [^\n]*(marca|parte uma vez)/i.test(trecho("const aPortaDoEnvioAbre", 700)));

console.log(`\n${ok} ok, ${mal} falha(s)`);
process.exit(mal ? 1 : 0);
