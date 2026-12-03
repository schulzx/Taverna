/* ============================================================
   A PODA DO AUSENTE (S7b, 17/11/2026) — src/motor/poda-do-ausente.js

   A prova jogada de 16/11 (IA real, 14 turnos) viu a tela e a prosa
   concordarem em 5 de 7 lugares; o que sobrava era o Narrador a trazer
   gente por conta própria. «Morgane Mão-Torta» — a taverneira da noite,
   que o sistema põe NOUTRO sítio — entrou e falou na Casa do Calafate em 2
   de 14 turnos, inclusive na resposta a «Quem está aqui comigo?». O veto
   da pauta (quem-esta-aqui.js#linhaDeQuemNaoEsta) só lembra quem as falas
   anteriores citaram: a primeira entrada passa sempre.

   A REGRA DE MESA, do sistema e sem IA (nenhuma segunda chamada): depois da
   resposta do Narrador e antes de a mostrar, a FRASE em que alguém que o
   sistema sabe estar noutro lugar (o longe, a gente da base posta noutro
   sítio) ou morto AGE como presente é podada:
     · sujeito de verbo de ação ou de fala — «Morgane entra pela porta e…»;
     · a etiqueta da fala — «— Não quero conversa — diz Morgane»;
   e o nome vai ao livro de vetos (o do Juiz, andarOsVetos) para o turno
   seguinte, podado ou não.

   MENÇÃO NÃO É PRESENÇA (o portão morde só o necessário): «a taverna de
   Morgane» (depois de preposição), «dizem que Morgane…» (relato),
   «Morgane não aparece hoje» (negado), «— Morgane? Saiu cedo.» (dentro da
   fala de outro) ficam. Quem está em cena, o grupo, o herói e os nomes
   protegidos (deuses, lugares, o vilão — quem chama os dá) nunca são
   candidatos.

   AS TRAVAS: se a poda tiraria mais de `limiar` do texto, ou levaria a
   única fala de uma resposta a uma pergunta do jogador, NÃO poda — só
   regista o veto. Quem chama embrulha tudo em `calou`: se estourar, a
   prosa passa como veio.

   Puro, sem React, determinístico. Provado em testes/teste-poda-do-ausente.mjs.
   ============================================================ */
import { quemEstaNoutroSitio, oMesmoPorId } from "../quem-esta-aqui.js";
import { idsDaGente } from "../quem-e-quem.js";

const ehObj = (x) => x != null && typeof x === "object" && !Array.isArray(x);
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === "string" ? x : x == null ? "" : String(x));
const sem = (x) => str(x).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const nomeDe = (x) => str(ehObj(x) ? x.nome : x).trim();
const palavrasDoNome = (nome) => sem(str(nome).split(",")[0]).replace(/[^a-z0-9-]+/g, " ").trim();

/* ---------------- A TABELA ----------------
   `limiar`: a fração do texto acima da qual a poda não poda (só veta).
   `vida`: quantos turnos o veto vive no livro. `porTurno`: quantos nomes
   uma resposta veta. `primeiroMinimo`: o primeiro nome sozinho só vale com
   estas letras e se ninguém mais o partilha. `ate`: quantas palavras depois
   do nome se procura o verbo. `age`/`fala`: os verbos (presente, 3.ª pessoa,
   singular e plural; sem acento). `pula`: o que pode estar entre o nome e o
   verbo. `fecha`: o que fecha a oração antes do verbo. `prep`: a palavra
   antes do nome que o faz complemento («de Morgane»). `relato`: a palavra
   antes do nome, na mesma frase, que a faz relato ou hipótese. `nega`. */
export const PODA_DO_AUSENTE = Object.freeze({
  limiar: 0.4,
  vida: 3,
  porTurno: 3,
  primeiroMinimo: 4,
  ate: 6,
  especie: "ausente-em-cena",
  letras: 160,
  linha: (nome, onde, morto) => `pôr a agir ou a falar quem não está nesta cena: ${nome}${morto ? "; morreu" : onde ? ` (ficou em ${onde})` : ""}`,
  age: Object.freeze([
    "entra", "entram", "chega", "chegam", "aparece", "aparecem", "surge", "surgem", "senta", "sentam", "levanta", "levantam",
    "aproxima", "aproximam", "acena", "acenam", "olha", "olham", "encara", "encaram", "observa", "observam", "sorri", "sorriem",
    "estende", "estendem", "ergue", "erguem", "pega", "pegam", "pousa", "pousam", "serve", "servem", "empurra", "empurram",
    "inclina", "inclinam", "oferece", "oferecem", "entrega", "entregam", "ajeita", "ajeitam", "aponta", "apontam", "avanca", "avancam",
    "recua", "recuam", "cruza", "cruzam", "bate", "batem", "abre", "abrem", "fecha", "fecham", "segura", "seguram", "agarra", "agarram",
    "toca", "tocam", "vira", "viram", "atravessa", "atravessam", "caminha", "caminham", "anda", "andam",
    "espera", "esperam", "aguarda", "aguardam", "bebe", "bebem", "come", "comem", "limpa", "limpam", "enche", "enchem",
    "assente", "assentem", "franze", "franzem", "pisca", "piscam", "estala", "estalam", "debruca", "debrucam", "ri", "riem",
    "traz", "trazem", "mostra", "mostram", "guarda", "guardam", "atende", "atendem", "examina", "examinam", "cutuca", "cutucam",
  ]),
  fala: Object.freeze([
    "diz", "fala", "falam", "responde", "respondem", "pergunta", "perguntam", "murmura", "murmuram", "resmunga", "resmungam",
    "grita", "gritam", "sussurra", "sussurram", "retruca", "retrucam", "rosna", "rosnam", "completa", "completam", "acrescenta",
    "acrescentam", "continua", "continuam", "insiste", "insistem", "explica", "explicam", "declara", "declaram", "exclama", "exclamam",
    "brada", "bradam", "sibila", "sibilam", "repete", "repetem", "corta", "cortam", "interrompe", "interrompem", "suspira", "suspiram",
    "chama", "chamam", "avisa", "avisam", "emenda", "emendam", "concorda", "concordam", "provoca", "provocam", "ri", "riem",
  ]),
  pula: Object.freeze(["se", "lhe", "lhes", "me", "te", "o", "a", "os", "as", "ja", "logo", "entao", "tambem", "ainda", "devagar", "enfim", "de", "novo", "so", "apenas", "afinal"]),
  fecha: Object.freeze(["que", "quem", "cujo", "cuja", "mas", "porque", "quando", "enquanto", "voce", "ele", "ela", "eles", "elas", "eu", "nos", "ninguem", "alguem"]),
  prep: Object.freeze(["de", "da", "do", "das", "dos", "para", "pra", "com", "por", "pela", "pelo", "sobre", "sem", "contra", "entre", "ate", "ao", "aos", "em", "na", "no", "nas", "nos", "num", "numa", "sob", "perante", "conforme"]),
  relato: Object.freeze(["dizem", "diziam", "contam", "contavam", "comentam", "falam", "falavam", "ouvi", "ouviu", "ouviram", "soube", "segundo", "talvez", "caso", "lembra", "lembram", "lembrava", "recorda", "imagina", "imagine", "sonha", "sonhou", "pensa", "pensou", "parece", "se", "onde", "procura", "procuram", "pergunte", "chamada", "chamado"]),
  nega: Object.freeze(["nao", "nunca", "jamais", "nem", "sem"]),
  porque: "quem o sistema sabe noutro lugar, ou morto, não age nem fala nesta cena — a frase em que age sai antes da tela, e o nome vai ao livro de vetos",
});
const T = PODA_DO_AUSENTE;
const S = (xs) => new Set(xs);
const AGE = S(T.age), FALA = S(T.fala), PULA = S(T.pula), FECHA = S(T.fecha), PREP = S(T.prep), RELATO = S(T.relato), NEGA = S(T.nega);

/* ============================================================
   osAusentes(q, ctx) → [{ nome, onde, morto }]
   `q`: o retorno de quemEstaAqui (quem-esta-aqui.js). ctx: { gente (a gente
   da base da cidade de onde o herói é), npcs (o registo: os mortos),
   heroi, protegidos: [nome] (deuses, o vilão, lugares — nunca podados) }.
   Candidato é quem o sistema SABE noutro lugar: o longe; com o herói num
   sítio ou fora dos muros, a gente da base posta noutro local; e o morto
   do registo. Nunca quem está (aqui, posto, passo), nem o grupo.
   ============================================================ */
/* 23/11 (a décima sétima sessão, frases 1 a 4): `ctx.tambemSemSitio` (o Mestre
   vivo) — com o herói sem sítio, o elenco conhecido que tem posto noutro sítio
   desta cidade (quemEstaNoutroSitio, quem-esta-aqui.js) deixa de contar como
   presente e passa a candidato, com o posto por `onde` e `sitio: true`. Sem a
   opção, a lista de sempre. `ctx.lugares`: os sítios daqui (opcional). */
export function osAusentes(q, ctx) {
  const x = ehObj(q) ? q : {};
  const c = ehObj(ctx) ? ctx : {};
  let noutro = [];
  if (c.tambemSemSitio === true && !x.noSitio && !x.fora) { try { noutro = quemEstaNoutroSitio(x, { gente: c.gente, lugares: c.lugares }); } catch { noutro = []; } }
  /* etapa 3 (identidade): com a chave (q.porId), quem já está decide-se pelo
     id quando os dois lados o têm — a homônima posta noutro sítio continua
     ausente, com o id dela, e o primeiro nome de quem está só descarta quem
     não tem id para comparar. Sem a chave, a régua de sempre, pelo nome. */
  const porId = x.porId === true;
  const igual = oMesmoPorId(porId);
  const foiPostoNoutro = (n) => noutro.some((y) => (porId && y.id && ehObj(n) && n.id ? y.id === n.id : palavrasDoNome(y.nome) === palavrasDoNome(nomeDe(n))));
  const gIds = arr(x.gruposIds);
  const comoEntrada = (n) => (ehObj(n) ? { nome: nomeDe(n), ...(str(n.id) ? { id: str(n.id) } : {}) } : { nome: nomeDe(n) });
  const presentesE = [...arr(x.doSitio), ...arr(x.doPasso)].map(comoEntrada)
    .concat(arr(x.grupo).map((g, i) => ({ nome: nomeDe(g), ...(str(gIds[i]) ? { id: str(gIds[i]) } : {}) })))
    .concat((x.noSitio ? arr(x.aqui).filter((n) => arr(x.grupo).some((g) => palavrasDoNome(g) === palavrasDoNome(nomeDe(n)))) : arr(x.aqui).filter((n) => !foiPostoNoutro(n))).map(comoEntrada))
    .concat([{ nome: nomeDe(c.heroi) }], arr(c.protegidos).map((p) => ({ nome: nomeDe(p) })))
    /* quem anda comigo (o companheiro do registo) anda com o herói */
    .concat(Object.values(ehObj(c.npcs) ? c.npcs : {}).filter((n) => ehObj(n) && /companheir/i.test(str(n.relacao)) && !/morto/i.test(str(n.status))).map((n) => ({ nome: nomeDe(n) })))
    .filter((p) => p.nome);
  const presentes = presentesE.map((p) => p.nome);
  const pres = new Set(presentes.map(palavrasDoNome));
  /* com a chave e o id do ausente: só quem está SEM id compara pelo nome */
  const semId = presentesE.filter((p) => !p.id);
  const presSemId = new Set(semId.map((p) => palavrasDoNome(p.nome)));
  const primeirosSemId = new Set(semId.map((p) => palavrasDoNome(p.nome).split(" ")[0]).filter(Boolean));
  const idsAqui = new Set(presentesE.filter((p) => p.id).map((p) => p.id));
  /* o primeiro nome de quem está não é de ninguém de fora: «Saoirse» do grupo
     é a «Saoirse Passo-de-Gato» da base, e «Godfrey» à mesa leva o nome de
     qualquer outro Godfrey (o portão morde só o necessário) */
  const primeirosAqui = new Set(presentes.map((n) => palavrasDoNome(n).split(" ")[0]).filter(Boolean));
  const out = [];
  const por = (nome, onde, morto, sitio, id0) => {
    const k = palavrasDoNome(nome);
    const id = porId ? str(id0) : "";
    if (!k) return;
    if (id) {
      if (idsAqui.has(id) || presSemId.has(k) || primeirosSemId.has(k.split(" ")[0]) || out.some((y) => igual(y, { nome, id }))) return;
    } else if (pres.has(k) || primeirosAqui.has(k.split(" ")[0]) || out.some((y) => palavrasDoNome(y.nome) === k)) return;
    out.push({ nome: str(nome).trim(), onde: str(onde).trim(), morto: !!morto, ...(sitio && c.tambemSemSitio === true ? { sitio: true } : {}), ...(id ? { id } : {}) });
  };
  for (const n of noutro) por(n.nome, n.onde, false, true, n.id);
  for (const n of arr(x.longe)) if (ehObj(n) && !/morto/i.test(str(n.status))) por(nomeDe(n), n.laFora || n.onde || n.local, false, Number(n.dias) === 0 && !!str(n.laFora).trim() && !x.fora, n.id);
  if (x.noSitio || x.fora) {
    const sitio = sem(nomeDe(c.lugar));
    let idsG = [];
    if (porId) { try { idsG = idsDaGente(arr(c.gente).map((p) => (ehObj(p) ? p : { nome: p })), str(c.cidade)); } catch { idsG = []; } }
    arr(c.gente).forEach((p, i) => {
      if (!ehObj(p) || /morto/i.test(str(p.status))) return;
      const local = str(p.local);
      if (sitio && sem(local).includes(sitio)) return;
      por(nomeDe(p), local, false, false, idsG[i]);
    });
  }
  for (const n of Object.values(ehObj(c.npcs) ? c.npcs : {})) if (ehObj(n) && /morto/i.test(str(n.status))) por(nomeDe(n), "", true);
  return out;
}

/* ---------------- a leitura de uma frase ---------------- */
const PALAVRA = /[a-z0-9]+(?:-[a-z0-9]+)*/g;
const palavrasCom = (s) => [...sem(s).matchAll(PALAVRA)].map((m) => ({ w: m[0], i: m.index }));

/* as formas por que cada ausente se diz: o nome inteiro, e o primeiro sozinho
   se tem letras bastantes e ninguém mais (ausente ou presente) o partilha */
function formasDos(ausentes, outros) {
  const primeiros = new Map();
  for (const n of [...ausentes.map((a) => a.nome), ...arr(outros)]) {
    const p = palavrasDoNome(n).split(" ")[0];
    if (p) primeiros.set(p, (primeiros.get(p) || 0) + 1);
  }
  /* etapa 3 (identidade): o ausente cujo nome inteiro é o de quem está (a
     homônima noutro sítio) não tem forma por que se diga — o nome dito é de
     quem está (a régua do dito, quem-e-quem.js). Até aqui osAusentes nunca o
     trazia (descartava-o pelo nome); com a chave ele vem, com o id dele. */
  const inteirosAqui = new Set(arr(outros).map((n) => palavrasDoNome(nomeDe(n))).filter(Boolean));
  return ausentes.map((a) => {
    const todo = palavrasDoNome(a.nome).split(" ").filter(Boolean);
    if (inteirosAqui.has(todo.join(" "))) return { ...a, formas: [] };
    const formas = [todo];
    if (todo.length > 1 && todo[0].length >= T.primeiroMinimo && primeiros.get(todo[0]) === 1) formas.push([todo[0]]);
    return { ...a, formas };
  }).filter((a) => a.formas.length && a.formas[0].length);
}

/* o ausente AGE nesta frase? `linha` é a linha inteira (para contar os
   travessões antes do nome), `ini` onde a frase começa nela. → nome | null */
function quemAgeNaFrase(frase, linha, ini, alvos) {
  const ws = palavrasCom(frase);
  for (const a of alvos) {
    for (const f of a.formas) {
      for (let j = 0; j + f.length <= ws.length; j++) {
        if (!f.every((p, k) => ws[j + k].w === p)) continue;
        const pos = ws[j].i;
        /* o nome escreve-se com maiúscula: «o taverneiro» não é o Taverneiro da base */
        if (!/\p{Lu}/u.test(frase.charAt(pos))) continue;
        /* dentro da fala de outro (número ímpar de travessões antes, na linha) */
        if (((linha.slice(0, ini + pos).match(/[—–]/g) || []).length % 2) === 1) continue;
        const ant = ws[j - 1] ? ws[j - 1].w : "";
        const ant2 = ws[j - 2] ? ws[j - 2].w : "";
        /* complemento: «a taverna de Morgane», «falar com Morgane» */
        if (PREP.has(ant)) continue;
        /* relato ou hipótese: «dizem que Morgane…», «se Morgane entrar…» */
        if (ws.slice(0, j).some((x) => RELATO.has(x.w))) continue;
        /* B · a etiqueta da fala: «— … — diz Morgane», «responde Morgane, seca» */
        const tag = FALA.has(ant) ? ant : (PULA.has(ant) && FALA.has(ant2) ? ant2 : "");
        if (tag) return a;
        /* A · sujeito: o verbo até `ate` palavras depois, sem o que fecha a oração */
        const fim = j + f.length;
        let negado = false;
        for (let k = fim; k < Math.min(ws.length, fim + T.ate); k++) {
          const w = ws[k].w;
          if (NEGA.has(w)) { negado = true; continue; }
          if (AGE.has(w) || FALA.has(w)) { if (!negado) return a; break; }
          if (FECHA.has(w) || PREP.has(w) && k === fim) break;
          if (PULA.has(w)) continue;
        }
      }
    }
  }
  return null;
}

/* as frases de uma linha de narração, com onde começam */
function frasesDaLinha(linha) {
  const out = [];
  const rx = /[^.!?…]+(?:[.!?…]+["»”']?|$)\s*/g;
  for (const m of linha.matchAll(rx)) if (m[0]) out.push({ texto: m[0], ini: m.index });
  return out;
}

/* a frase tem fala: o travessão, as aspas, ou um verbo de dizer */
const falaNaFrase = (t) => /[—–«»“”"]/.test(str(t)) || palavrasCom(t).some((x) => FALA.has(x.w));
const ehPergunta = (frase) => {
  const f = sem(frase).trim();
  return /\?\s*$/.test(f) || /^(quem|que|qual|quais|onde|como|quando|por que|porque|ha|tem)\b/.test(f);
};
const temFala = (t) => /(^|\n)\s*[—–]/.test(t) || /[—–]\s*\S/.test(t);

/* o veto de um ausente, no formato do livro do Juiz */
export function vetoDoAusente(a, turno) {
  const linha = T.linha(a.nome, a.onde, a.morto);
  const corta = linha.length > T.letras ? linha.slice(0, T.letras - 1) + "…" : linha;
  const toques = [...new Set(palavrasDoNome(a.nome).split(" ").filter((p) => p.length >= T.primeiroMinimo))];
  const t = Number.isFinite(Number(turno)) && turno !== null && turno !== "" ? Number(turno) : null;
  return { especie: T.especie, alvo: `ausente:${palavrasDoNome(a.nome)}`, nome: a.nome, linha: corta, toques, turno: t, ate: t == null ? null : t + T.vida, cidade: "" };
}

/* ============================================================
   podarOAusente(narrativa, ausentes, opcoes) →
     { narrativa, podadas: [{ nome, frase, onde, morto }], vetos, recusou }
   opcoes: { frase (a do jogador), outros (nomes presentes, para o primeiro
   nome não casar com quem está), turno }. `recusou`: "" | "limiar" |
   "unica-fala" — a poda achou e não podou; os vetos vão na mesma.
   21/11 (o-mestre-vivo.md §24): duas opções só do conferente da prosa
   (motor/o-conferente-da-prosa.js), que decide sozinho o que pôr no lugar
   quando a poda leva demais: `limiar` (a fração acima da qual não poda;
   sem ela, a da tabela) e `semTravaDaFala` (não guarda a única fala de uma
   pergunta). Quem não as passa tem a poda de sempre, byte a byte.
   ============================================================ */
export function podarOAusente(narrativa, ausentes, opcoes) {
  const o = ehObj(opcoes) ? opcoes : {};
  const texto = str(narrativa);
  const nada = { narrativa: texto, podadas: [], vetos: [], recusou: "" };
  if (!texto.trim()) return nada;
  /* quem o jogador nomeou na frase ele foi procurar: a resposta é da recusa
     do ausente (antes do Narrador), e a prosa sobre essa pessoa não se poda */
  const naFrase = " " + sem(o.frase).replace(/[^a-z0-9-]+/g, " ") + " ";
  const alvos = formasDos(arr(ausentes).filter((a) => ehObj(a) && nomeDe(a)), o.outros)
    .filter((a) => !a.formas.some((f) => naFrase.includes(" " + f.join(" ") + " ")));
  if (!alvos.length) return nada;
  /* atalho: nenhum nome na prosa, nada a ler */
  const base = " " + sem(texto).replace(/[^a-z0-9-]+/g, " ") + " ";
  const vivos = alvos.filter((a) => a.formas.some((f) => base.includes(" " + f.join(" ") + " ")));
  if (!vivos.length) return nada;
  const podadas = [];
  const linhas = texto.split("\n");
  const novas = [];
  let arrastaFala = false;
  for (const linha of linhas) {
    const eFala = /^\s*[—–]/.test(linha);
    if (eFala && arrastaFala) { podadas.push({ ...podadas[podadas.length - 1], frase: linha.trim() }); continue; }
    arrastaFala = false;
    if (!linha.trim()) { novas.push(linha); continue; }
    if (eFala) {
      const a = quemAgeNaFrase(linha, linha, 0, vivos);
      if (a) { podadas.push({ nome: a.nome, frase: linha.trim(), onde: a.onde, morto: a.morto }); continue; }
      novas.push(linha);
      continue;
    }
    let fica = "";
    let dela = null, ultimaPodada = false;
    for (const f of frasesDaLinha(linha)) {
      /* a fala colada à frase podada é de quem a frase pôs a agir («Helga
         pousa a mão no seu ombro. — Então fica assim.»): vai junto, até a
         narração voltar */
      const naFala = /^\s*[—–]/.test(f.texto) || ((linha.slice(0, f.ini).match(/[—–]/g) || []).length % 2) === 1;
      if (dela && naFala) { podadas.push({ ...dela, frase: f.texto.trim() }); ultimaPodada = true; continue; }
      dela = null;
      let a = quemAgeNaFrase(f.texto, linha, f.ini, vivos);
      /* 21/11 (a oitava sessão, T28): \`soFala\` — só a frase que FALA sai («Freya
         deixa cair a tábua e espera» é gesto de quem está, não fala fora da vez) */
      if (a && o.soFala === true && !falaNaFrase(f.texto)) a = null;
      if (a) {
        dela = { nome: a.nome, onde: a.onde, morto: a.morto };
        podadas.push({ ...dela, frase: f.texto.trim() });
        ultimaPodada = true;
        continue;
      }
      ultimaPodada = false;
      fica += f.texto;
    }
    /* «Morgane entra e diz:» — a linha de fala seguinte é dela, e vai junto */
    if (ultimaPodada && dela) arrastaFala = true;
    if (fica.trim()) novas.push(fica.replace(/\s+$/, ""));
  }
  if (!podadas.length) return nada;
  const nomes = [];
  for (const p of podadas) if (!nomes.some((n) => n.nome === p.nome)) nomes.push(p);
  const vetos = nomes.slice(0, T.porTurno).map((a) => vetoDoAusente(a, o.turno));
  const podado = novas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const tirou = 1 - podado.length / texto.trim().length;
  const limiar = typeof o.limiar === "number" && o.limiar > 0 && o.limiar <= 1 ? o.limiar : T.limiar;
  if (tirou > limiar || (!podado && limiar < 1)) return { narrativa: texto, podadas, vetos, recusou: "limiar" };
  if (o.semTravaDaFala !== true && ehPergunta(o.frase) && temFala(texto) && !temFala(podado)) return { narrativa: texto, podadas, vetos, recusou: "unica-fala" };
  return { narrativa: podado, podadas, vetos, recusou: "" };
}

/* ============================================================
   A CHEGADA QUE NÃO HOUVE E A COMPANHIA QUE O ESTADO DESMENTE
   (02/12/2026, Pacote B do lote da 21.ª — motor/o-balanco-do-turno.js)

   A 21.ª sessão: a frase pediu voltar à cidade, a ficha seguiu na estrada,
   e a prosa CHEGOU à cidade (A-T5); a frase quis levar o menino à mãe, e a
   prosa entregou-o três vezes com o menino a duas ruas dali (B-T8/T9/T13).
   O balanço do turno sabe o que não aconteceu (o destino a que o herói não
   chegou, quem não está com ele); estas duas podas tiram da prosa a FRASE
   que o afirma, pela régua de sempre (a frase inteira, a fala colada a ela,
   o veto do lugar dentro da fala de outro não conta).

   MENÇÃO NÃO É PRESENÇA: «a estrada para Ponta do Cão» (rumo), «faltam dois
   dias até Ponta do Cão» (relato da distância), «se chegar a Ponta do Cão»
   (hipótese), «ainda não chega a Ponta do Cão» (negado) ficam; «Você pensa
   em Astrid», «Morgane pergunta por Astrid», «sem Astrid» ficam. Sai a
   frase em que o herói CHEGA ao destino (o verbo de chegada e o destino
   depois de uma preposição de lugar, ou o destino por sujeito de «surge»),
   e a frase em que a pessoa que não está comigo ANDA comigo (levada,
   trazida, pela mão, ao meu lado, «com» ela num verbo de andar).
   ============================================================ */
export const A_CHEGADA_E_A_COMPANHIA = Object.freeze({
  chegada: Object.freeze(["chega", "chegam", "chegou", "chegaram", "chegando", "chegamos", "entra", "entram", "entrou", "entraram", "entrando", "alcanca", "alcancam", "alcancou", "alcancaram", "pisa", "pisam", "pisou", "desembarca", "desembarcam", "adentra", "adentram", "atravessa", "atravessam", "atravessou"]),
  /* o que faz da frase hipótese, lembrança ou boato (o «se» só abrindo a frase) */
  hipotese: Object.freeze(["talvez", "caso", "quando", "imagina", "imagine", "sonha", "sonhou", "lembra", "lembrava", "pensa", "pensou", "dizem", "diziam", "contam", "contavam", "ouviu", "soube"]),
  /* a preposição de lugar antes do destino («chega a/à/em/no/na…») */
  noLugar: Object.freeze(["a", "as", "ao", "aos", "em", "no", "na", "nos", "nas", "ate", "dentro"]),
  /* o destino por sujeito: «Ponta do Cão surge à frente» */
  surge: Object.freeze(["surge", "surgem", "aparece", "aparecem", "recebe", "recebem", "se abre", "se ergue"]),
  /* o que faz do destino rumo, distância ou hipótese */
  rumo: Object.freeze(["para", "pra", "pro", "rumo", "caminho", "estrada", "faltam", "falta", "longe", "distante", "dias", "horas", "volta"]),
  /* quem está comigo: o verbo de levar logo antes da pessoa, ou o que vem logo depois dela */
  leva: Object.freeze(["leva", "levo", "levando", "levou", "traz", "trago", "trazendo", "trouxe", "carrega", "carregando", "carregou", "conduz", "conduzindo", "conduziu", "entrega", "entregando", "entregou", "devolve", "devolvendo", "devolveu", "acompanha", "acompanhando"]),
  comigo: Object.freeze(["ao seu lado", "pela mao", "nos bracos", "no colo", "atras de voce", "junto de voce", "junto a voce", "consigo", "a tiracolo", "ao lado"]),
  /* «com» a pessoa só conta num verbo de andar até quatro palavras antes */
  anda: Object.freeze(["sai", "saem", "saiu", "volta", "voltam", "voltou", "caminha", "caminham", "caminhou", "segue", "seguem", "seguiu", "anda", "andam", "andou", "sobe", "sobem", "subiu", "desce", "descem", "desceu", "entra", "entram", "entrou", "chega", "chegam", "chegou", "atravessa", "atravessam", "parte", "partem", "partiu", "vai", "vem", "veio", "foi", "corre", "correu", "segue", "vai"].filter((w, i, a) => a.indexOf(w) === i)),
  antesDoVerbo: 4,
});
const CC = A_CHEGADA_E_A_COMPANHIA;
const CHEGA = S(CC.chegada), NOLUGAR = S(CC.noLugar), RUMO = S(CC.rumo), LEVA = S(CC.leva), ANDA = S(CC.anda);

/* as formas de um nome de lugar ou de pessoa (sem o artigo do começo; o primeiro nome sozinho com letras bastantes) */
const formasDoNome = (nome, comPrimeiro) => {
  const todo = palavrasDoNome(nome).split(" ").filter(Boolean).filter((w, i) => !(i === 0 && ["o", "a", "os", "as"].includes(w)));
  if (!todo.length) return [];
  const f = [todo];
  if (comPrimeiro && todo.length > 1 && todo[0].length >= T.primeiroMinimo) f.push([todo[0]]);
  return f;
};
const ondeCasa = (ws, f) => { const out = []; for (let j = 0; j + f.length <= ws.length; j++) if (f.every((p, k) => ws[j + k].w === p)) out.push(j); return out; };
const negadoAntes = (ws, ate) => ws.slice(Math.max(0, ate - 4), ate).some((x) => NEGA.has(x.w));
const HIPOTESE = S(CC.hipotese);
const relatoAntes = (ws, ate) => (ws[0] && ws[0].w === "se") || ws.slice(0, ate).some((x) => HIPOTESE.has(x.w) || RELATO.has(x.w));

/* a frase afirma que o herói chegou a um destino? → nome | null */
function chegadaNaFrase(frase, linha, ini, destinos) {
  const ws = palavrasCom(frase);
  for (const d of destinos) {
    for (const f of d.formas) {
      for (const j of ondeCasa(ws, f)) {
        if (((linha.slice(0, ini + ws[j].i).match(/[—–]/g) || []).length % 2) === 1) continue;
        const ant = ws[j - 1] ? ws[j - 1].w : "";
        const ant0 = ant === "o" || ant === "a" || ant === "os" || ant === "as" ? (ws[j - 2] ? ws[j - 2].w : "") : ant;
        if (RUMO.has(ant0) || RUMO.has(ant) || relatoAntes(ws, j)) continue;
        /* a. o verbo de chegada antes do destino, e o destino depois de uma preposição de lugar */
        const v = ws.slice(0, j).map((x, k) => ({ ...x, k })).reverse().find((x) => CHEGA.has(x.w));
        if (v && (NOLUGAR.has(ant) || NOLUGAR.has(ant0)) && j - v.k <= 6 && !negadoAntes(ws, v.k + 1) && !ws.slice(v.k, j).some((x) => RUMO.has(x.w))) return d;
        /* b. o destino por sujeito do que surge à frente */
        const dep = ws.slice(j + f.length, j + f.length + 3).map((x) => x.w).join(" ");
        if (CC.surge.some((s) => dep === s || dep.startsWith(s + " ")) && !negadoAntes(ws, j)) return d;
      }
    }
  }
  return null;
}
/* a frase põe comigo quem não está comigo? → nome | null */
function companhiaNaFrase(frase, linha, ini, pessoas) {
  const ws = palavrasCom(frase);
  for (const p of pessoas) {
    for (const f of p.formas) {
      for (const j of ondeCasa(ws, f)) {
        if (!/\p{Lu}/u.test(frase.charAt(ws[j].i))) continue;
        if (((linha.slice(0, ini + ws[j].i).match(/[—–]/g) || []).length % 2) === 1) continue;
        if (negadoAntes(ws, j) || relatoAntes(ws, j)) continue;
        const ant = ws[j - 1] ? ws[j - 1].w : "";
        const ant1 = ["o", "a", "os", "as"].includes(ant) ? (ws[j - 2] ? ws[j - 2].w : "") : ant;
        if (LEVA.has(ant1)) return p;
        /* logo depois dela, ou depois de um verbo de andar dela («Astrid caminha ao seu lado») */
        const dep = ws.slice(j + f.length, j + f.length + 5).map((x) => x.w);
        const depois = ` ${dep.join(" ")} `;
        const depoisDoAndar = ANDA.has(dep[0]) ? ` ${dep.slice(1).join(" ")} ` : "";
        if (CC.comigo.some((c) => depois.startsWith(` ${c} `) || depoisDoAndar.startsWith(` ${c} `))) return p;
        if (ant === "com" && ws.slice(Math.max(0, j - 1 - CC.antesDoVerbo), j - 1).some((x) => ANDA.has(x.w))) return p;
      }
    }
  }
  return null;
}
/* a poda pela régua de uma frase (a mesma de podarOAusente: a frase sai, e a fala colada a ela vai junto) */
function podarPor(narrativa, alvos, achar) {
  const texto = str(narrativa);
  const nada = { narrativa: texto, podadas: [] };
  if (!texto.trim() || !alvos.length) return nada;
  const podadas = [];
  const novas = [];
  for (const linha of texto.split("\n")) {
    if (!linha.trim()) { novas.push(linha); continue; }
    let fica = "", dela = null;
    for (const f of frasesDaLinha(linha)) {
      const naFala = /^\s*[—–]/.test(f.texto);
      if (dela && naFala) { podadas.push({ ...dela, frase: f.texto.trim() }); continue; }
      dela = null;
      const a = achar(f.texto, linha, f.ini, alvos);
      if (a) { dela = { nome: a.nome }; podadas.push({ nome: a.nome, frase: f.texto.trim() }); continue; }
      fica += f.texto;
    }
    if (fica.trim()) novas.push(fica.replace(/\s+$/, ""));
  }
  if (!podadas.length) return nada;
  return { narrativa: novas.join("\n").replace(/\n{3,}/g, "\n\n").trim(), podadas };
}
/* podarAChegada(narrativa, destinos) → { narrativa, podadas: [{ nome, frase }] }
   destinos: [nome | { nome }] — os lugares a que o herói NÃO chegou neste turno */
export function podarAChegada(narrativa, destinos) {
  try {
    const alvos = arr(destinos).map((d) => ({ nome: nomeDe(d), formas: formasDoNome(nomeDe(d), false) })).filter((d) => d.nome && d.formas.length);
    return podarPor(narrativa, alvos, chegadaNaFrase);
  } catch { return { narrativa: str(narrativa), podadas: [] }; }
}
/* podarACompanhia(narrativa, pessoas) → { narrativa, podadas: [{ nome, frase }] }
   pessoas: [nome | { nome }] — quem NÃO está comigo neste turno */
export function podarACompanhia(narrativa, pessoas) {
  try {
    const alvos = arr(pessoas).map((p) => ({ nome: nomeDe(p), formas: formasDoNome(nomeDe(p), true) })).filter((p) => p.nome && p.formas.length);
    return podarPor(narrativa, alvos, companhiaNaFrase);
  } catch { return { narrativa: str(narrativa), podadas: [] }; }
}
