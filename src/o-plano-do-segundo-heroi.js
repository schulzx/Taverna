/* ============================================================
   O PLANO DO SEGUNDO HERÓI (SA-F, 30/12/2026) — a vez na luta

   Na sala a dois, a luta tinha um herói e meio: a frase de quem entrou
   ia ao Narrador, e o herói dele agia pela cabeça do companheiro
   (companheiros.js#decidirAcaoCompanheiro) — o humano escrevia «curo a
   Lia» e lia o próprio herói bater no lobo. Aqui a frase vira a ação.

   ---------------- COMO ----------------
   asFrasesDaLuta(envio, sala, grupo) → { [nome]: frase }: o que cada
     herói humano do grupo (`deJogador`) escreveu neste turno. Pessoa é id:
     o `dono` da ficha acha a cadeira, e a cadeira acha a fala.
   oPlanoDoSegundoHeroi(entrada) → o plano, na forma que
     `decidirAcaoCompanheiro` devolve (atacar, habilidade, cura, poção,
     apoio, guarda), que `turnoDosCompanheiros({ planos })` executa.
   osPlanosDaSala(entrada) → { [nome]: plano } de todos eles.

   QUEM LÊ A FRASE são os leitores que a casa já tem, e nenhum novo: a
   bolsa e o poder (poderes.js), o golpe (agressao.js), o ouvido
   (o-ouvido.js) e o gesto de cuidar de uma ferida (as linhas «curar» da
   ficha de ator e «estancar» dos desafios). Frase de duas ações: vale a
   primeira que é de luta e pode acontecer.

   SEM FRASE, GUARDA — nunca age sozinho. E a guarda diz sempre por quê: o
   plano leva `linha` (a tela), `mesa` (a folha da rodada) e `nota` (o Narrador, que recebeu a frase
   dele e a contaria como feita).

   PURO E DETERMINÍSTICO: sem sorte, sem relógio (o `agora` entra), sem
   React. `null` e lixo dão guarda; nunca lança.
   Provado em testes/teste-o-plano-do-segundo-heroi.mjs.
   ============================================================ */
import { oOuvido, asAcoesDaFrase, ligarACena, O_OUVIDO } from "./o-ouvido.js";
import { ehDeclaracaoDeAtaque } from "./agressao.js";
import { soODeclarado } from "./peneira.js";
import { lerConsumo, lerPoder, habilidadeDeclarada } from "./poderes.js";
import { comoConsumivel } from "./pocoes.js";
import { ehCuraDeGrupo, ehGuarda, ehBuff, ehOfensiva } from "./companheiros.js";
import { desafioPorId } from "./desafios.js";
import { O_QUE_A_FRASE_FAZ } from "./motor/ficha-de-ator.js";
import { FICA_PARADO, garantirSala, rotuloDoJogador } from "./sala.js";
import { A_VEZ_DO_SEGUNDO_HEROI } from "./a-vez-do-segundo-heroi.js";

export const O_PLANO_DO_SEGUNDO_HEROI = Object.freeze({
  /* a família do ouvido que é golpe, a que passa coisa de mão, e as marcas que tiram a frase da luta */
  golpe: "lutar",
  daMao: "trocar",
  /* o gesto que o ouvido não lê como golpe, feito com a arma da ficha contra quem está do outro lado («esmago o lobo com o martelo»), é golpe; e o «trocar» que só a forma sugeriu, sem
     verbo de troca, também — «entrego o martelo ao bandido» tem o verbo, e não é golpe */
  comArma: Object.freeze(["usar", "agir"]),
  naoAge: Object.freeze(["negada", "condicional", "pergunta", "fala"]),
  /* o alvo dito com artigo definido e sem marca é o nome de alguém que não está (só o definido: «disparo uma flecha» é a munição) */
  artigoDoAlvo: Object.freeze(["o", "a", "os", "as", "aquele", "aquela", "esse", "essa"]),
  /* com um inimigo só de pé, «o bandido» é ele, chame-se como se chamar; a partir de quantos o nome tem de servir */
  exigeNomeAPartirDe: 2,
  /* o frasco que se dá ou se bebe na luta (pocoes.js); a tocha é do lugar, e não do corpo */
  frascos: Object.freeze(["cura", "mana", "atributo", "limpa"]),
  /* por que ele guarda: na folha da rodada (`mesa`), na linha da cena (`tela`) e ao Narrador (`nota`) */
  guarda: Object.freeze({
    semFrase: Object.freeze({ mesa: "em guarda · não disse o que faz", tela: "🛡 {Nome} fica em guarda: não disse o que faz nesta rodada.", nota: "{Nome} ficou em guarda nesta rodada: não atacou nem curou ninguém" }),
    pediu: Object.freeze({ mesa: "em guarda", tela: "🛡 {Nome} fica em guarda nesta rodada.", nota: "{Nome} ficou em guarda nesta rodada: não atacou nem curou ninguém" }),
    semAlvo: Object.freeze({ mesa: "em guarda · «{alvo}» não está na luta", tela: "🛡 {Nome} não acha «{alvo}» nesta luta ({dePe} de pé): fica em guarda.", nota: "{Nome} procurou «{alvo}», que não está nesta luta: não golpeou ninguém e ficou em guarda" }),
    ausente: Object.freeze({ mesa: "em guarda · {alvo} não está na luta", tela: "🛡 {alvo} não está nesta luta: {Nome} fica em guarda.", nota: "{alvo} não está nesta luta: {Nome} não golpeou ninguém e ficou em guarda" }),
    caido: Object.freeze({ mesa: "em guarda · {alvo} já caiu", tela: "🛡 {alvo} já caiu: {Nome} fica em guarda.", nota: "{alvo} já tinha caído: {Nome} não golpeou ninguém e ficou em guarda" }),
    longe: Object.freeze({ mesa: "em guarda · {alvo} fora do alcance", tela: "📏 {alvo} está fora do alcance de {Nome}, que fica em guarda.", nota: "{alvo} está fora do alcance de {Nome}: não houve golpe, só a guarda" }),
    aliado: Object.freeze({ mesa: "em guarda · {alvo} luta do mesmo lado", tela: "🛡 {alvo} luta do mesmo lado: {Nome} segura o golpe e fica em guarda.", nota: "{Nome} não golpeou {alvo}, que luta do mesmo lado: ficou em guarda" }),
    semCura: Object.freeze({ mesa: "em guarda · sem com que curar {alvo}", tela: "🛡 {Nome} não tem com que curar {alvo}: fica em guarda.", nota: "{Nome} não tem com que curar {alvo}: nenhuma ferida fechou, só a guarda" }),
    inteiro: Object.freeze({ mesa: "em guarda · {alvo} sem ferida", tela: "🛡 {alvo} não tem ferida para fechar: {Nome} guarda o que ia gastar e fica em guarda.", nota: "{alvo} não tinha ferida: {Nome} não gastou nada e ficou em guarda" }),
    semItem: Object.freeze({ mesa: "em guarda · sem {alvo} na bolsa", tela: "🛡 {Nome} não tem {alvo} na bolsa: fica em guarda.", nota: "{Nome} não tem {alvo} na bolsa: nada foi usado, só a guarda" }),
    semPoder: Object.freeze({ mesa: "em guarda · sem {alvo}", tela: "🛡 {Nome} não tem {alvo}: fica em guarda.", nota: "{Nome} não tem {alvo}: nada disso saiu, só a guarda" }),
    semMana: Object.freeze({ mesa: "em guarda · sem PM para {alvo}", tela: "🛡 {Nome} não tem PM para {alvo}: fica em guarda.", nota: "{Nome} não tem PM para {alvo}: nada disso saiu, só a guarda" }),
    naoServe: Object.freeze({ mesa: "em guarda · {alvo} não resolve aqui", tela: "🛡 {alvo} não resolve nada nesta luta: {Nome} fica em guarda.", nota: "{Nome} não usou {alvo}: nada foi gasto, só a guarda" }),
  }),
});
const T = O_PLANO_DO_SEGUNDO_HEROI;

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : null);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const sem = (s) => str(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const primeiro = (nome) => str(nome).trim().split(/\s+/)[0] || str(nome).trim();
const tpl = (s, o) => str(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? str(o[k]) : ""));
const nomeDoItem = (i) => (typeof i === "string" ? i : str(obj(i) && i.nome));
const dePe = (e) => !!obj(e) && !e.derrotado && (Number(e.vida) || 0) > 0;
const inteiro = (a) => (Number(a.vidaMax) || 0) > 0 && (Number(a.vida) || 0) >= Number(a.vidaMax);

/* a guarda com o motivo: sem ação, com a linha e a nota */
const guarda = (motivo, nome, alvo, outros) => Object.freeze({
  tipo: "guarda", motivo,
  linha: tpl(T.guarda[motivo].tela, { Nome: primeiro(nome), alvo, ...(outros || {}) }),
  mesa: tpl(T.guarda[motivo].mesa, { Nome: primeiro(nome), alvo, ...(outros || {}) }),
  nota: tpl(T.guarda[motivo].nota, { Nome: primeiro(nome), alvo, ...(outros || {}) }),
});

/* o gesto de cuidar de uma ferida, pelas duas linhas que a casa já tem */
const RX_DO_CUIDADO = [(O_QUE_A_FRASE_FAZ.find((x) => x.id === "curar") || {}).rx, (desafioPorId("estancar") || {}).rx].filter(Boolean);
const ehCuidado = (texto) => RX_DO_CUIDADO.some((rx) => rx.test(str(texto).toLowerCase()) || rx.test(sem(texto)));

/* o alvo que a frase nomeia com artigo e a cena não conhece («ataco o dragão»): as palavras, ou "" */
function oNomeSemDono(trecho, cena) {
  const { toks, marcas } = ligarACena(trecho, cena);
  for (let k = 1; k + 1 < toks.length; k++) {
    if (!T.artigoDoAlvo.includes(toks[k].s)) continue;
    const antes = toks[k - 1].s, w = toks[k + 1].s;
    if (O_OUVIDO.enchimento.includes(antes) || !/^\p{L}{3,}$/u.test(w)) continue;
    return marcas.some((m) => m.i <= k + 1 && k + 1 < m.j) ? "" : str(toks[k + 1].o) || w;
  }
  return "";
}

/* ============================================================
   oPlanoDoSegundoHeroi({ frase, heroi, inimigos, aliados, ausentes, aoAlcance })
     heroi     — a ficha dele no grupo (habilidades, inventário, PM);
     aliados   — quem luta do mesmo lado: quem abriu a mesa e o resto do grupo;
     ausentes  — [nome] de quem o jogo conhece e não está aqui;
     aoAlcance — [nome] de quem a arma dele alcança; null = não se mede (sem tabuleiro)
   ============================================================ */
export function oPlanoDoSegundoHeroi(entrada) {
  const e = obj(entrada) || {};
  const H = obj(e.heroi) || {};
  const nome = str(H.nome);
  try {
    const frase = str(e.frase).trim();
    if (!frase || frase === FICA_PARADO) return guarda("semFrase", nome);
    const alcanca = (n) => !Array.isArray(e.aoAlcance) || e.aoAlcance.includes(n);
    /* o preferido à frente — quem ele alcança, e desses o mais ferido: é quem «ele», «a criatura» e o golpe sem nome apanham */
    const vivos = arr(e.inimigos).filter(dePe).map((x, i) => ({ x, i }))
      .sort((a, b) => (alcanca(b.x.nome) - alcanca(a.x.nome)) || ((Number(a.x.vida) || 0) - (Number(b.x.vida) || 0)) || a.i - b.i).map(({ x }) => x);
    const aliados = arr(e.aliados).filter((a) => obj(a) && a.nome && a.nome !== nome);
    const bolsa = arr(H.inventario).filter(Boolean);
    const cena = {
      adversarios: vivos.map((x) => ({ nome: x.nome })),
      pessoas: aliados.map((a) => ({ nome: a.nome })),
      ausentes: arr(e.ausentes).filter((n) => str(n) && !aliados.some((a) => a.nome === n)),
      mortos: arr(e.inimigos).filter((x) => obj(x) && x.nome && !dePe(x) && !vivos.some((v) => v.nome === x.nome)).map((x) => x.nome),
      heroi: { carrega: [...bolsa.map(nomeDoItem), nomeDoItem(obj(H.equipados) && H.equipados.arma)].filter(Boolean) },
      foco: null,
    };
    let recusa = null;
    for (const trecho of asAcoesDaFrase(frase)) {
      const p = oPlanoDoTrecho(trecho, { H, nome, vivos, aliados, bolsa, cena, alcanca });
      if (p.quem) cena.foco = p.quem;
      if (!p.plano) continue;
      if (p.plano.tipo !== "guarda" || p.plano.habilidade) return p.plano;
      recusa = recusa || p.plano;
    }
    return recusa || guarda("pediu", nome);
  } catch {
    return guarda("pediu", nome);
  }
}

function oPlanoDoTrecho(trecho, c) {
  const { H, nome, vivos, aliados, bolsa, cena, alcanca } = c;
  const o = oOuvido(trecho, cena) || {};
  const quem = str(o.quem);
  const sai = (plano) => ({ plano, quem });
  if (T.naoAge.some((k) => o[k])) return sai(null);
  const dito = soODeclarado(trecho);
  if (!str(dito).trim()) return sai(null);
  const inimigo = vivos.find((x) => x.nome === quem) || null;
  const aliado = aliados.find((a) => a.nome === quem) || null;
  const nega = (motivo, alvo) => sai(guarda(motivo, nome, alvo, { dePe: vivos.map((x) => x.nome).join(", ") }));
  const arma = nomeDoItem(obj(H.equipados) && H.equipados.arma);
  const coisa = obj(o.coisa) ? str(o.coisa.nome) : str(o.coisa);
  const golpe = o.familia === T.golpe || ((T.comArma.includes(o.familia) || (o.familia === T.daMao && Number(o.confianca) <= O_OUVIDO.confianca.estrutura)) && !!inimigo && !!arma && coisa === arma) || ehDeclaracaoDeAtaque(trecho, { nomes: vivos.map((x) => x.nome) });
  /* em quem o golpe cai, ou a recusa */
  const emQuem = (perto) => {
    if (aliado) return nega("aliado", primeiro(aliado.nome));
    if (quem && !inimigo) return nega(o.quemEstado === "morto" ? "caido" : "ausente", quem);
    if (!inimigo) {
      const w = vivos.length >= T.exigeNomeAPartirDe ? oNomeSemDono(trecho, cena) : "";
      if (w) return nega("semAlvo", w);
    }
    const x = inimigo || vivos[0];
    if (!x) return sai(null);
    return perto && !alcanca(x.nome) ? nega("longe", x.nome) : x;
  };

  /* 1. A BOLSA: beber, aplicar, ou dar o frasco a quem luta ao lado */
  const con = lerConsumo(dito, H) || (o.familia === T.daMao && aliado ? lerConsumo(`uso ${dito}`, H) : null);
  if (con && con.tipo === "semItem") return nega("semItem", con.nome);
  if (con) {
    const alvo = aliado || (inimigo ? null : H);
    if (!alvo || !T.frascos.includes(con.cons.tipo)) return nega("naoServe", con.item);
    if (con.cons.tipo === "cura" && inteiro(alvo)) return nega("inteiro", primeiro(alvo.nome));
    const item = bolsa.find((i) => nomeDoItem(i) === con.item) || con.item;
    return sai({ tipo: "pocao", item, consumivel: con.cons, alvo: alvo.nome });
  }

  /* 2. O PODER que ele nomeou: o que não tem ou não paga, recusa-se com o nome */
  const falta = lerPoder(dito, H);
  if (falta && falta.tipo === "poderQueNaoTenho") return nega("semPoder", falta.nome);
  if (falta && falta.tipo === "semRecurso") return nega("semMana", falta.nome);
  const hab = habilidadeDeclarada(dito, H);
  if (hab) {
    if (ehCuraDeGrupo(hab)) {
      if (inimigo) return nega("naoServe", hab.nome);
      const alvo = aliado || H;
      return inteiro(alvo) ? nega("inteiro", primeiro(alvo.nome)) : sai({ tipo: "cura", habilidade: hab, alvo: alvo.nome });
    }
    if (ehGuarda(hab)) return sai({ tipo: "guarda", habilidade: hab });
    if (ehBuff(hab) && !inimigo) return sai({ tipo: "buff", habilidade: hab });
    if (ehOfensiva(hab)) {
      const x = emQuem(false);
      return x && x.nome ? sai({ tipo: "habilidade", habilidade: hab, alvoNome: x.nome }) : x;
    }
    return sai({ tipo: "buff", habilidade: hab });
  }

  /* 3. O CUIDADO sem nome de poder: a cura da ficha que ele paga, senão o frasco da bolsa */
  if (!inimigo && ehCuidado(dito)) {
    const alvo = aliado || (quem ? null : H);
    if (!alvo) return nega("ausente", quem);
    if (inteiro(alvo)) return nega("inteiro", primeiro(alvo.nome));
    const pm = Number(H.mana) || 0;
    const cura = arr(H.habilidades).find((h) => obj(h) && h.nome && ehCuraDeGrupo(h) && (Number(h.custo) || 0) <= pm);
    if (cura) return sai({ tipo: "cura", habilidade: cura, alvo: alvo.nome });
    const item = bolsa.find((i) => { const k = comoConsumivel(i); return k && k.tipo === "cura"; });
    return item ? sai({ tipo: "pocao", item, consumivel: comoConsumivel(item), alvo: alvo.nome }) : nega("semCura", primeiro(alvo.nome));
  }

  /* 4. O GOLPE */
  if (!golpe) return sai(null);
  /* o frasco atirado não é golpe de arma: não se troca um pelo outro calado */
  if (o.coisaTipo === "minha" && coisa && coisa !== arma && comoConsumivel(coisa)) return nega("naoServe", coisa);
  const x = emQuem(true);
  return x && x.nome ? sai({ tipo: "ataque", alvoNome: x.nome }) : x;
}

/* ============================================================
   asFrasesDaLuta(envio, sala, grupo, agora) → { [nome]: frase }
   envio: o de oEnvioDaSala (a-vez-do-segundo-heroi.js), vivo até o Narrador ser
   chamado — a rodada corre antes. Vencido ou ausente: ninguém escreveu.
   ============================================================ */
export function asFrasesDaLuta(envio, sala, grupo, agora) {
  const saida = {};
  const humanos = arr(grupo).filter((g) => obj(g) && g.deJogador === true && g.nome);
  if (!humanos.length) return saida;
  const E = obj(envio);
  const idade = E ? Number(agora) - (Number(E.em) || 0) : -1;
  const falas = E && idade >= 0 && idade <= A_VEZ_DO_SEGUNDO_HEROI.validadeMs ? arr(E.falas) : [];
  const lugares = garantirSala(sala).lugares;
  for (const g of humanos) {
    const i = lugares.findIndex((l) => l && l.id === g.dono);
    const rotulo = i >= 0 ? rotuloDoJogador(i + 1, lugares[i].nome) : "";
    const f = rotulo ? falas.find((x) => obj(x) && x.rotulo === rotulo) : null;
    saida[g.nome] = f && f.texto !== FICA_PARADO ? str(f.texto) : "";
  }
  return saida;
}

/* ============================================================
   osPlanosDaSala({ frases, jogador, grupo, inimigos, ausentes, alcances }) → { [nome]: plano }
   Um por herói humano do grupo; `alcances`: { [nome]: [nomes ao alcance] | null }.
   ============================================================ */
export function osPlanosDaSala(entrada) {
  const e = obj(entrada) || {};
  const grupo = arr(e.grupo).filter((g) => obj(g) && g.nome);
  const planos = {};
  for (const g of grupo) {
    if (g.deJogador !== true) continue;
    planos[g.nome] = oPlanoDoSegundoHeroi({
      frase: (obj(e.frases) || {})[g.nome], heroi: g, inimigos: e.inimigos, ausentes: e.ausentes,
      aliados: [e.jogador, ...grupo].filter((x) => obj(x) && x.nome), aoAlcance: (obj(e.alcances) || {})[g.nome] || null,
    });
  }
  return planos;
}
