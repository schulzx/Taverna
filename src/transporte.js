/* ============================================================
   O TRANSPORTE (v9.120) — o fio entre as duas cadeiras

   `mesa.js` sabe o que é um turno a duas mãos e não sabe o que é uma
   rede. Este arquivo é o contrário: não sabe o que é um turno, e leva
   objetos de um lado ao outro. A separação não é elegância — é o que
   permite trocar o meio sem tocar na regra, e é aqui que a troca vai
   acontecer.

   ---------------- DOIS CANAIS, LIGADOS AO MESMO TEMPO ----------------

   O LOCAL (`BroadcastChannel`, com `localStorage` de reserva) liga duas
   abas ou duas janelas da MESMA máquina, e é instantâneo.

   A REDE (`/api/sala`) liga dois APARELHOS, por um Redis que guarda os
   recados enquanto o outro lado não olha.

   Os dois ficam abertos juntos, e isso não é desperdício: quem joga na
   mesma máquina continua recebendo na hora, e quem joga longe recebe do
   mesmo jeito, sem que nada aqui precise escolher um modo. O recado que
   chega pelos dois caminhos é entregue UMA vez — todo recado leva
   carimbo, e o carimbo desempata.

   ---------------- O MUNDO NÃO ANDA NA FILA ----------------

   O save passa dos 80 KB e o convidado pergunta "mudou alguma coisa?" a
   cada dois segundos. Se o mundo viajasse na fila, ele estaria puxando 80
   KB para ouvir "não". Então o transporte parte o recado em dois sem que
   ninguém acima saiba: o mundo vai para uma chave que se sobrescreve, e
   na fila anda um ponteiro de poucos bytes. Do lado de lá, o ponteiro é
   remontado no recado inteiro antes de ser entregue.

   É por isso que `enviar` continua recebendo o recado completo e
   `aoReceber` continua devolvendo o recado completo: partir e remontar é
   assunto do fio, e o fio é este arquivo.

   ---------------- A INTERFACE ----------------

       const canal = abrirCanal(codigo, { aoReceber });
       canal.enviar(recado);
       canal.fechar();

   `aoReceber` nunca vê o que o próprio lado mandou: um canal que devolve
   o eco obriga cada leitor a filtrar por conta própria, e um deles vai
   esquecer.

   O canal diz em `tipo` por onde ele fala, e a tela mostra isso: uma sala
   que só alcança a própria máquina precisa dizer que só alcança a própria
   máquina, senão o jogador fica esperando alguém que nunca vai chegar.
   ============================================================ */
import { sorteDaCasa, comSorte } from "./semente.js";

export const PREFIXO = "taverna_mesa_";

/* Um identificador por ABA, não por pessoa: a mesma pessoa em duas janelas
   são dois participantes, e é assim que se testa a mesa sozinho. */
export function novoIdDeParticipante(rnd = sorteDaCasa) {
  return `p${Date.now().toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`;
}

const nada = () => {};
const temJanela = () => typeof window !== "undefined";
const temCanal = () => temJanela() && typeof window.BroadcastChannel === "function";

/* ---------------- O CANAL DO NAVEGADOR ----------------
   `BroadcastChannel` quando existe; `localStorage` quando não. O segundo é
   um canal de verdade e não uma gambiarra: o evento `storage` dispara em
   TODA outra aba do mesmo domínio, que é exatamente o alcance do primeiro.
   O que ele não tem é ordem garantida, e por isso todo recado leva
   carimbo. */
export const ROTA_DA_SALA = "/api/sala";
/* De quanto em quanto se pergunta se chegou recado. Dois segundos somem ao
   lado dos dez a quinze que a chamada do Mestre leva — e é o intervalo que
   mantém a conta do Upstash pequena numa sessão longa. */
export const INTERVALO_DA_ESPIA = 2000;
/* Depois de uma falha seguida da outra, espia mais devagar: insistir de dois
   em dois segundos contra um servidor fora do ar não conserta nada e ainda
   enche o console de vermelho. */
export const ESPERA_MAXIMA = 15000;

/* ---------------- A ESPIA QUE SOSSEGA (SA1, 17/12/2026) ----------------
   Dois segundos sempre era o preço de uma mesa que nunca sossega: 30 perguntas
   por minuto por aparelho, a sessão inteira, inclusive no minuto em que os dois
   estão a pensar na frase. A bancada da sala (testes/bancada-da-sala) mediu a
   mesa parada a gastar o mesmo que a mesa a jogar.

   A espia volta aos dois segundos sempre que algo acontece — chegou recado, ou
   este lado acabou de mandar o dele (é quando a resposta vem a caminho) — e,
   sem nada, alarga a cada pergunta vazia até `quieta`. Com a aba escondida (o
   celular no bolso, outra janela à frente), pergunta só a cada `escondida`.
   A espera de quem joga não muda: o turno parte de quem escreve por último, e
   é esse lado que espia depressa. */
export const A_ESPIA = Object.freeze({ base: INTERVALO_DA_ESPIA, fator: 1.5, quieta: 6000, escondida: 15000 });

/* a próxima espera, a partir da de agora e do que a última pergunta trouxe */
export function aProximaEspera(espera, sinais) {
  const o = sinais && typeof sinais === "object" ? sinais : {};
  const e = Math.max(A_ESPIA.base, Number(espera) || A_ESPIA.base);
  if (o.falhou) return Math.min(ESPERA_MAXIMA, Math.round(e * 1.8));
  if (o.chegou) return A_ESPIA.base;
  const quieta = Math.min(A_ESPIA.quieta, Math.round(e * A_ESPIA.fator));
  return o.escondida ? Math.max(quieta, A_ESPIA.escondida) : quieta;
}

/* ---------------- O MUNDO VIAJA UMA VEZ POR PERGUNTA (SA1) ----------------
   Cada estado publicado deixa na fila um ponteiro «o mundo mudou», e quem lê a
   fila atrasado (voltou de uma queda, a aba dormiu) achava vários de uma vez e
   baixava o mundo inteiro UMA VEZ POR PONTEIRO — o mesmo save de 100 KB, n
   vezes, para ficar com o último. Só o último ponteiro vale: o mundo na chave
   já é o mais novo, e os estados anteriores são passado. */
export function semOMeuEco(recados, jaVi) {
  const l = Array.isArray(recados) ? recados : [];
  return typeof jaVi === "function" ? l.filter((r) => !(r && r.__mundo && jaVi(r.__id))) : l;
}
export function soOUltimoMundo(recados) {
  const l = Array.isArray(recados) ? recados : [];
  let ultimo = -1;
  l.forEach((r, i) => { if (r && r.__mundo) ultimo = i; });
  return l.filter((r, i) => !(r && r.__mundo) || i === ultimo);
}

export function abrirCanal(codigo, { aoReceber, rede = true, sorte = null } = {}) { return comSorte(sorte, () => {
  const cod = String(codigo || "sem-sala");
  const avisar = typeof aoReceber === "function" ? aoReceber : nada;
  let vivo = true;
  const visto = new Set();

  /* O DEDUPE É COMPARTILHADO pelos dois canais, e tem de ser: o mesmo recado
     chega pela aba do lado e pela rede, e entregar duas vezes faria o
     anfitrião contar a mesma ação do convidado duas vezes. */
  const marcar = (id) => {
    if (!id || visto.has(id)) return false;
    visto.add(id);
    if (visto.size > 600) for (const v of [...visto].slice(0, 300)) visto.delete(v);
    return true;
  };
  const entregar = (r) => {
    if (!vivo || !r || !marcar(r.__id)) return;
    const { __id, __quieto, ...limpo } = r;
    try { avisar(limpo); } catch { /* um leitor que quebra não derruba o canal */ }
  };

  const local = canalLocal(cod, entregar);
  const naRede = rede ? canalDaRede(cod, entregar, (id) => !!id && visto.has(id)) : null;

  return {
    /* O que a tela mostra: uma sala que só alcança a própria máquina precisa
       dizer isso, senão o jogador espera alguém que não vai chegar. É uma
       função e não uma propriedade porque a resposta MUDA — o canal só vira
       "rede" depois da primeira espiada que der certo. */
    estado: () => ({
      tipo: naRede && naRede.ligada() ? "rede" : local.tipo,
      falha: naRede ? naRede.falha() : "",
    }),
    /* `ultimo`: a página está a fechar (SA-A) — o recado vai à rede pela
       despedida, que sobrevive ao fim da página, e não pela fila de sempre */
    enviar: (recado, opcoes) => {
      if (!vivo || !recado) return false;
      const r = { ...recado, __id: `${Date.now().toString(36)}_${sorteDaCasa().toString(36).slice(2, 8)}` };
      /* o próprio lado marca como visto ANTES de mandar: é assim que o eco
         do `localStorage` não volta como recado de outra pessoa */
      marcar(r.__id);
      const a = local.enviar(r);
      const b = naRede ? naRede.enviar(r, opcoes) : false;
      return a || b;
    },
    fechar: () => {
      vivo = false;
      local.fechar();
      if (naRede) naRede.fechar();
    },
  };
  });
}

/* ---------------- O CANAL DA MESMA MÁQUINA ----------------
   `BroadcastChannel` quando existe; `localStorage` quando não. O segundo é
   um canal de verdade e não uma gambiarra: o evento `storage` dispara em
   TODA outra aba do mesmo domínio, que é exatamente o alcance do primeiro. */
function canalLocal(cod, entregar) {
  const chave = `${PREFIXO}${cod}`;
  if (!temJanela()) return { tipo: "mudo", enviar: () => false, fechar: () => {} };
  let bc = null;
  if (temCanal()) {
    try {
      bc = new window.BroadcastChannel(chave);
      bc.onmessage = (ev) => entregar(ev && ev.data);
    } catch { bc = null; }
  }
  const noStorage = (ev) => {
    if (!ev || ev.key !== chave || !ev.newValue) return;
    try { entregar(JSON.parse(ev.newValue)); } catch { /* recado corrompido é recado perdido */ }
  };
  try { window.addEventListener("storage", noStorage); } catch { /* ambiente sem eventos */ }
  return {
    tipo: bc ? "broadcast" : "storage",
    enviar: (r) => {
      let foi = false;
      if (bc) { try { bc.postMessage(r); foi = true; } catch { /* segue para o outro caminho */ } }
      try { window.localStorage.setItem(chave, JSON.stringify(r)); foi = true; } catch { /* cota cheia ou modo privado */ }
      return foi;
    },
    fechar: () => {
      if (bc) { try { bc.close(); } catch { /* já fechado */ } }
      try { window.removeEventListener("storage", noStorage); } catch { /* nada a remover */ }
      /* o canal de reserva escreve no `localStorage`, e uma sala fechada não
         precisa deixar o último recado dela lá para sempre. Apagar dispara um
         evento com `newValue` nulo, que o leitor acima já ignora. */
      try { window.localStorage.removeItem(chave); } catch { /* modo privado */ }
    },
  };
}

/* ---------------- O CANAL DOS DOIS APARELHOS ----------------
   Publica na fila e espia de tempos em tempos o que chegou depois do que já
   viu. `desde` é o que separa uma consulta barata de um download: quando não
   houve nada, a resposta é uma lista vazia.

   O MUNDO NÃO ANDA NA FILA. Sai daqui partido em dois e chega remontado, e
   é por isso que ninguém acima deste arquivo sabe que ele foi partido. */
function canalDaRede(cod, entregar, jaVi = () => false) {
  if (!temJanela() || typeof window.fetch !== "function") {
    return { enviar: () => false, fechar: () => {}, ligada: () => false, falha: () => "" };
  }
  /* `desde` nasce nulo: a primeira pergunta é «onde está o fim da fila?», e não
     «o que há desde o começo?». Quem chega não lê o passado da sala — os
     recados velhos (uma ação de três turnos atrás, um «cheguei» de outra aba)
     voltariam como novos, e o mundo de cada estado velho seria baixado de novo.
     O que quem chega precisa saber, o anfitrião manda quando ouve o «cheguei».
     E nada sai deste lado antes de o fim ser marcado: a resposta ao meu
     «cheguei» tem de cair DEPOIS da minha marca, senão eu a pularia. (SA1) */
  let vivo = true, desde = null, espera = INTERVALO_DA_ESPIA, ligada = false, falha = "", relogio = null, espiando = false;
  let marcou;
  const pronto = new Promise((ok) => { marcou = ok; });
  const escondida = () => { try { return typeof document !== "undefined" && document.visibilityState === "hidden"; } catch { return false; } };
  const agendar = (ms) => { if (!vivo) return; if (relogio) clearTimeout(relogio); relogio = setTimeout(espiar, ms); };

  const pedir = async (corpo) => {
    const r = await fetch(ROTA_DA_SALA, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ sala: cod, ...corpo }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erro || `sala ${r.status}`);
    return d;
  };

  async function espiar() {
    if (!vivo) return;
    if (espiando) return;
    espiando = true; relogio = null;
    let chegou = false, falhou = false;
    try {
      const d = await pedir({ acao: "ler", desde: desde == null ? "fim" : desde });
      ligada = true; falha = "";
      desde = Number.isFinite(Number(d.total)) ? Number(d.total) : (desde || 0);
      /* O ECO NÃO SE BAIXA (SA1). O anfitrião lê na fila o ponteiro do mundo
         que ele mesmo publicou, e baixava o próprio save — que `entregar`
         jogava fora logo a seguir, pelo carimbo. O carimbo é olhado ANTES da
         segunda ida; e antes de escolher o último mundo, para que o meu eco
         nunca esconda o mundo de outro. */
      const recados = soOUltimoMundo(semOMeuEco(d.recados, jaVi));
      /* SA-A: o recado quieto (o pulso do outro) não acorda a espia — só o que pede resposta */
      chegou = recados.some((r) => !(r && r.__quieto));
      for (const r of recados) {
        if (!vivo) return;
        /* o ponteiro do mundo: o save vem numa segunda ida, e só agora */
        if (r && r.__mundo) {
          try {
            const m = await pedir({ acao: "mundo" });
            entregar({ ...r, __mundo: undefined, save: m.mundo });
          } catch (e) { falha = String((e && e.message) || e).slice(0, 120); }
          continue;
        }
        entregar(r);
      }
    } catch (e) {
      ligada = false; falhou = true;
      falha = String((e && e.message) || e).slice(0, 120);
    }
    marcou();
    espiando = false;
    espera = aProximaEspera(espera, { chegou, falhou, escondida: escondida() });
    if (vivo && !relogio) agendar(espera);
  }
  espiar();

  return {
    ligada: () => ligada,
    falha: () => falha,
    enviar: (r, opcoes) => {
      if (!vivo) return false;
      if (opcoes && opcoes.ultimo) return mandarADespedida(cod, r);
      /* parte o recado: o save vai para a chave que se sobrescreve, e na fila
         anda um ponteiro. Quem chamou nem fica sabendo. */
      const { save, ...leve } = r || {};
      const corpo = save !== undefined && save !== null
        ? { acao: "publicar", recado: { ...leve, __mundo: true }, mundo: save }
        : { acao: "publicar", recado: opcoes && opcoes.quieto ? { ...r, __quieto: true } : r };
      /* NÃO adianta `desde` aqui. A primeira versão pulava o índice até o
         fim da fila "para não reler o próprio recado" — e com isso pulava
         também o que o outro tivesse publicado entre a última espiada e
         esta, que é justamente a ação dele no turno. Quem descarta o eco é
         o carimbo, que já faz esse trabalho e não descarta mais nada. */
      pronto.then(() => pedir(corpo)).then(() => {
        ligada = true; falha = "";
      }).catch((e) => { ligada = false; falha = String((e && e.message) || e).slice(0, 120); });
      /* mandei: a resposta vem a caminho, e é agora que a espia volta a correr.
         SA-A: menos quando o recado não pede resposta (`quieto`: o pulso). A
         bancada da sala mediu o pulso a acordar a espia de cada aparelho a cada
         sinal — a mesa parada voltou às 59 idas por minuto que a SA1 tinha
         levado a 21. E o lado que RECEBE o pulso também não acorda por ele
         (`__quieto`, lido em `espiar`). */
      if (opcoes && opcoes.quieto) return true;
      espera = A_ESPIA.base;
      if (!espiando) agendar(A_ESPIA.base);
      return true;
    },
    fechar: () => { vivo = false; if (relogio) clearTimeout(relogio); },
  };
}

/* ---------------- A DESPEDIDA (SA-A, 18/12/2026) ----------------
   Quem fecha a aba sumia em silêncio: nada saía no `pagehide`, e o outro
   esperava um turno que ninguém ia escrever. O recado de quem sai vai agora
   numa ida que sobrevive ao fim da página.

   POR QUE `fetch` COM `keepalive`, E NÃO `sendBeacon` (a pergunta da §6 do
   modelo, respondida com o navegador da bancada, Edge 159): os dois passam
   pelo portão — levam `Origin` e `Sec-Fetch-Site: same-origin` —, mas o
   `sendBeacon` de um texto chega como `text/plain`, e a Vercel só lê o corpo
   como objeto quando ele vem `application/json`: a rota leria «código de sala
   inválido». O `sendBeacon` de um Blob JSON chegou certo neste Edge, mas
   navegadores já o recusaram (é tipo fora da lista segura); o `keepalive`
   leva o mesmo cabeçalho do resto da sala, e a rota não muda. O beacon com
   Blob fica de reserva, para o navegador sem `keepalive`.

   Sem `pronto`: a página não espera a primeira espiada para se despedir. */
export function mandarADespedida(cod, recado, meios) {
  const m = meios && typeof meios === "object" ? meios : {};
  const corpo = JSON.stringify({ sala: String(cod || ""), acao: "publicar", recado });
  const f = m.fetch || (temJanela() && typeof window.fetch === "function" ? window.fetch.bind(window) : null);
  const nav = m.navigator || (typeof navigator !== "undefined" ? navigator : null);
  try {
    if (f) {
      const p = f(ROTA_DA_SALA, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: corpo });
      if (p && typeof p.catch === "function") p.catch(() => {});
      return true;
    }
  } catch { /* sem keepalive: o beacon, abaixo */ }
  try {
    if (nav && typeof nav.sendBeacon === "function" && typeof Blob === "function") return !!nav.sendBeacon(ROTA_DA_SALA, new Blob([corpo], { type: "application/json" }));
  } catch { /* a página fecha de qualquer jeito: o prazo de «sem resposta» cobre */ }
  return false;
}

/* Fora do navegador (as provas rodam em node) os dois canais existem e não
   fazem nada — `canalLocal` devolve "mudo" e `canalDaRede` não espia. Um
   `null` obrigaria todo chamador a testar, e um deles ia esquecer: é a mesma
   razão pela qual A REDE existe nos acervos. */

/* ---------------- O QUE ATRAVESSA, E QUANTO ----------------
   O estado do mundo é o save inteiro, e ele passa dos 80 KB numa campanha
   de dois dias. `BroadcastChannel` aguenta; `localStorage` tem cota, e uma
   cota estourada é um turno que some em silêncio. Quem manda o mundo
   pergunta antes se ele cabe. */
export const TETO_DO_RECADO = 4 * 1024 * 1024;

export function cabeNoFio(carga) {
  try { return JSON.stringify(carga).length <= TETO_DO_RECADO; } catch { return false; }
}

/* ---------------- QUEM EU SOU DEPOIS DE RECARREGAR (SA1, 17/12/2026) ----------------
   O id nascia novo a cada carga da página. Recarregar no meio da sala — o
   celular que dormiu, o F5 — fazia o convidado bater à porta com um id que a
   sala não conhecia, e a cadeira dele continuava ocupada pelo id de antes: «a
   sala está cheia», na sala dele. E o anfitrião que recarregava perdia a sala
   inteira, porque ela só vivia na memória da aba.

   Três lembranças, cada uma no armazém que tem o alcance certo:
   · o id da ABA, no `sessionStorage`: sobrevive ao recarregar, e uma aba nova
     continua a ser outro participante (a mesa testada com duas janelas segue);
   · a SALA VIVA da aba (o código, se sou o anfitrião, e a sala dele), também no
     `sessionStorage`: é o que a aba recarregada retoma sozinha;
   · a CADEIRA que este aparelho teve em cada sala, no `localStorage`: quem
     fecha a aba e volta com o código senta onde estava, com a ficha dele.
   Nada disto é save: é a mesa, e some com ela. Todo armazém pode faltar (modo
   privado, cota): sem ele, o comportamento é o de antes. */
export const LEMBRANCAS_DA_MESA = Object.freeze({ eu: `${PREFIXO}eu`, viva: `${PREFIXO}viva`, cadeira: `${PREFIXO}cadeira_` });

const ler = (g, k) => { try { return g && typeof g.getItem === "function" ? g.getItem(k) : null; } catch { return null; } };
const gravar = (g, k, v) => { try { if (g && typeof g.setItem === "function") { g.setItem(k, v); return true; } } catch { /* cota ou modo privado */ } return false; };
const apagar = (g, k) => { try { if (g && typeof g.removeItem === "function") g.removeItem(k); } catch { /* nada a apagar */ } };
const idBom = (x) => typeof x === "string" && /^p[a-z0-9]{4,38}$/.test(x);

export function idDaAba(guarda, rnd = sorteDaCasa) {
  const visto = ler(guarda, LEMBRANCAS_DA_MESA.eu);
  if (idBom(visto)) return visto;
  const novo = novoIdDeParticipante(rnd);
  gravar(guarda, LEMBRANCAS_DA_MESA.eu, novo);
  return novo;
}

/* a cadeira deste aparelho na sala `codigo`: o id que sentou lá antes, ou o de agora (e lembra-o) */
export function cadeiraNaSala(guarda, codigo, idAgora) {
  const k = LEMBRANCAS_DA_MESA.cadeira + String(codigo || "");
  const visto = ler(guarda, k);
  if (idBom(visto)) return visto;
  if (idBom(idAgora)) gravar(guarda, k, idAgora);
  return idAgora;
}
export function esquecerACadeira(guarda, codigo) { apagar(guarda, LEMBRANCAS_DA_MESA.cadeira + String(codigo || "")); }

/* a sala viva da aba: { codigo, anfitriao, sala } ou null (lixo é null) */
export function lembrarDaSala(guarda, viva) {
  if (!viva || typeof viva !== "object" || !viva.codigo) { apagar(guarda, LEMBRANCAS_DA_MESA.viva); return false; }
  return gravar(guarda, LEMBRANCAS_DA_MESA.viva, JSON.stringify({ codigo: String(viva.codigo), anfitriao: !!viva.anfitriao, sala: viva.anfitriao && viva.sala && typeof viva.sala === "object" ? viva.sala : null }));
}
export function salaLembrada(guarda) {
  const bruto = ler(guarda, LEMBRANCAS_DA_MESA.viva);
  if (!bruto) return null;
  try {
    const v = JSON.parse(bruto);
    if (!v || typeof v !== "object" || typeof v.codigo !== "string" || !v.codigo) return null;
    return { codigo: v.codigo, anfitriao: !!v.anfitriao, sala: v.anfitriao && v.sala && typeof v.sala === "object" ? v.sala : null };
  } catch { return null; }
}
