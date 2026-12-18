/* ============================================================
   A CONTA NO JOGO — a fiação das folhas da casa (pacote CT2b, 18/12/2026) — Taverna

   As folhas já existem (painel-entrar, painel-conta, pe-fechado,
   painel-duas-campanhas, CT2a) e a forma está decidida (formas.md §«CT»
   §4–§8). Este arquivo LIGA: o estado vem das transições de `a-conta.js`, as
   intenções chamam o adaptador de `a-conta-na-rede.js`, e o App só passa o
   que só ele tem (o save do aparelho, trazer um save para o aparelho, o
   relógio da virada). Fora do App de propósito: os componentes daqui são
   definidos fora de qualquer render (o campo de e-mail não perde o foco), e
   o `App.jsx` ganha poucas linhas.

   · criarFioDaConta — o que viaja entre o pedido ao Narrador (fora do
     React) e a tela: a sessão (o token vai no cabeçalho) e o último resumo
     do direito que o servidor mandou.
   · useAContaDaCasa — o estado das folhas e as intenções.
   · PortaDaContaNaChegada, ContaNoEscudo — as portas (§4).
   · FolhasDaCasa — a folha aberta, dentro de PortaDaCasa.
   · baixarCampanhaEmArquivo — o mesmo arquivo de «Guardar em arquivo».

   Com a porta fechada (`adaptador.existe === false`) nada daqui desenha nem
   pede nada: as portas devolvem null, o fio fica vazio e o hook não chama
   o adaptador.
   ============================================================ */
import React from "react";
import { T } from "./estilo.js";
import { letraDaMesa } from "./mesa-do-mestre.js";
import { Vinculo } from "./painel-chegada.jsx";
import { PortaDaCasa, ChaveGlifo, LinhaDeRecibo, AcaoDaCasa, NotaDaCasa } from "./pecas-da-casa.jsx";
import { PainelEntrar } from "./painel-entrar.jsx";
import { PainelConta } from "./painel-conta.jsx";
import { PainelJogarMais } from "./pe-fechado.jsx";
import { PainelDuasCampanhas } from "./painel-duas-campanhas.jsx";
import {
  entradaNova, aoEscrever, aoPedirOLink, aoVoltarOPedido, aoUsarOutroEmail, aoEntrar,
  vereditoDasDuas, ladoDaCampanha, guardadaHa, fusoDoAparelho, PALAVRAS_DA_PORTA, PALAVRAS_DA_CONTA,
} from "./a-conta.js";
import { resumoLido, sessaoLida } from "./a-conta-na-rede.js";
import { textoDoArquivo, nomeDoArquivo } from "./arquivo.js";

const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);

/* ---------------- O FIO ----------------
   Um por página. `sessao` é lida pelo pedido ao Narrador (o cabeçalho);
   `direito` é escrito pela resposta dele e lido pela tela. */
export function criarFioDaConta() {
  const ouvintes = new Set();
  const fio = {
    sessao: null,
    direito: null,
    porASessao: (s) => { fio.sessao = sessaoLida(s); },
    porODireito: (r) => {
      const v = r == null ? null : resumoLido(r);
      if (r != null && !v) return;
      fio.direito = v;
      for (const fn of [...ouvintes]) { try { fn(v); } catch (e) { /* segue */ } }
    },
    ouvir: (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); },
  };
  return fio;
}

/* ---------------- O ARQUIVO ----------------
   O mesmo envelope de «Guardar em arquivo» (arquivo.js). Devolve true só
   quando o download partiu; a troca das duas campanhas espera por isto. */
export function baixarCampanhaEmArquivo(sv, opcoes) {
  try {
    if (!ehObjeto(sv) || !ehObjeto(sv.personagem)) return false;
    const texto = textoDoArquivo(sv, opcoes);
    const blob = new Blob([texto], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nomeDoArquivo(sv);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* segue */ } }, 0);
    return true;
  } catch (e) { return false; }
}

/* a campanha como a folha da conta a lê */
const campanhaDaConta = (save, guardadaEm) => {
  const l = ladoDaCampanha(save, "conta");
  return l ? { heroi: l.nome, nivel: l.nivel, guardadaEm } : null;
};

/* ---------------- O HOOK ----------------
   opcoes: { adaptador (comRede), fio, lerOAparelho() → save|null,
   trazerParaOAparelho(save) → bool, baixarArquivo(save) → bool,
   aoDiaVirar() } */
export function useAContaDaCasa(opcoes) {
  const o = ehObjeto(opcoes) ? opcoes : {};
  const ad = o.adaptador;
  const existe = !!(ad && ad.existe === true);
  const fio = o.fio;
  const [sessao, setSessao] = React.useState(() => (existe ? ad.sessao() : null));
  const [resumo, setResumo] = React.useState(() => (fio ? fio.direito : null));
  const [folha, setFolha] = React.useState("");
  const [entrada, setEntrada] = React.useState(() => entradaNova());
  const [guardar, setGuardar] = React.useState("");
  const [guardadaEm, setGuardadaEm] = React.useState(null);
  const [contaSave, setContaSave] = React.useState(null);
  const [falhou, setFalhou] = React.useState(false);
  const [voltaAoEscudo, setVoltaAoEscudo] = React.useState(false);
  const opcoesRef = React.useRef(o);
  opcoesRef.current = o;
  const entradaRef = React.useRef(entrada);
  entradaRef.current = entrada;
  const chamar = (nome, ...args) => { try { const f = opcoesRef.current[nome]; return typeof f === "function" ? f(...args) : null; } catch (e) { return null; } };

  /* entrou (pelo link, pelo Google, nesta aba ou noutra): o veredito das duas */
  const aoEntrou = React.useCallback(async (s) => {
    if (!existe || !s) return;
    try {
      const tr = await ad.trazerACampanha();
      const naConta = tr && tr.ok ? tr.save : null;
      if (tr && tr.ok) setGuardadaEm(tr.guardadaEm);
      const aparelho = chamar("lerOAparelho");
      const v = vereditoDasDuas({ aparelho, conta: naConta });
      if (v.caso === "duas") { setContaSave(naConta); setFalhou(false); setFolha("duas"); return; }
      if (v.caso === "subir" || (v.caso === "mesma" && v.adiantada !== "conta")) {
        const g = await ad.guardarACampanha(aparelho);
        if (g.ok) { setGuardadaEm(g.guardadaEm); setContaSave(aparelho); }
      } else if (v.caso === "trazer" || (v.caso === "mesma" && v.adiantada === "conta")) {
        chamar("trazerParaOAparelho", naConta);
        setContaSave(naConta);
      }
      setEntrada((e) => aoEntrar(e, s.email, v));
      setFolha((f) => (f === "entrar" ? f : f === "" ? "entrar" : f));
    } catch (e) { /* a conta fora do ar nunca custa a cena */ }
  }, [existe, ad]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!existe) return undefined;
    if (fio) fio.porASessao(ad.sessao());
    const desligar = ad.aoMudar(({ sessao: s }) => {
      setSessao(s);
      if (fio) fio.porASessao(s);
      if (s) aoEntrou(s);
    });
    let vivo = true;
    ad.lerODireito().then((r) => { if (vivo && r && fio) fio.porODireito(r); }).catch(() => {});
    return () => { vivo = false; desligar(); };
  }, [existe, ad]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => (existe && fio ? fio.ouvir((r) => setResumo(r)) : undefined), [existe, fio]);

  /* a virada do dia com a tela aberta: o pé fechado dá lugar ao de sempre */
  React.useEffect(() => {
    if (!existe || !resumo || resumo.momento === "livre") return undefined;
    const falta = Number(resumo.viraEm) - Date.now();
    if (!Number.isFinite(falta)) return undefined;
    const id = setTimeout(() => { if (fio) fio.porODireito(null); chamar("aoDiaVirar"); }, Math.max(0, Math.min(falta, 2147483000)));
    return () => clearTimeout(id);
  }, [existe, resumo]); // eslint-disable-line react-hooks/exhaustive-deps

  const fechar = () => {
    setFolha("");
    if (voltaAoEscudo) { setVoltaAoEscudo(false); chamar("aoVoltarAoEscudo"); }
  };
  const abrir = (qual, extra) => {
    if (!existe) return;
    const e = ehObjeto(extra) ? extra : {};
    setVoltaAoEscudo(e.doEscudo === true);
    if (qual === "entrar") {
      const ent = entradaRef.current;
      if (!ent || ent.fase !== "enviado") setEntrada(entradaNova({ abertaPor: e.abertaPor, email: ent ? ent.email : "" }));
    }
    if (qual === "conta") { setGuardar(""); if (!contaSave && sessao) ad.trazerACampanha().then((tr) => { if (tr.ok) { setContaSave(tr.save); setGuardadaEm(tr.guardadaEm); } }).catch(() => {}); }
    setFolha(qual);
  };
  const intencoes = {
    mudarEmail: (v) => setEntrada((x) => aoEscrever(x, v)),
    pedirOLink: async () => {
      const { estado, pedir } = aoPedirOLink(entradaRef.current, Date.now());
      setEntrada(estado);
      if (!pedir) return;
      const volta = await ad.pedirOLink(pedir);
      setEntrada((x) => aoVoltarOPedido(x, { ok: volta.ok === true }, Date.now()));
    },
    google: async () => { const v = await ad.continuarComOGoogle(); if (!v.ok) setEntrada((x) => ({ ...x, erro: "semRede" })); },
    usarOutroEmail: () => setEntrada((x) => aoUsarOutroEmail(x)),
    voltarAMesa: () => { setEntrada(entradaNova()); fechar(); },
    guardarAgora: async () => {
      const sv = chamar("lerOAparelho");
      if (!sv) return;
      setGuardar("guardando");
      const g = await ad.guardarACampanha(sv);
      if (g.ok) { setGuardar("guardada"); setGuardadaEm(g.guardadaEm); setContaSave(sv); } else setGuardar("semRede");
    },
    guardarEmArquivo: () => { const sv = chamar("lerOAparelho"); if (sv) chamar("baixarArquivo", sv); },
    sair: async () => { await ad.sair(); setContaSave(null); setGuardadaEm(null); setEntrada(entradaNova()); setFolha(""); },
    apagar: async () => { const v = await ad.apagarAConta(); if (v.ok) { setContaSave(null); setGuardadaEm(null); setEntrada(entradaNova()); setFolha(""); } },
    continuarDuas: ({ fica, baixar }) => {
      const aparelho = chamar("lerOAparelho");
      const sai = baixar === "aparelho" ? aparelho : contaSave;
      if (!chamar("baixarArquivo", sai)) { setFalhou(true); return; }
      setFalhou(false);
      if (fica === "conta") chamar("trazerParaOAparelho", contaSave);
      else ad.guardarACampanha(aparelho).then((g) => { if (g.ok) { setGuardadaEm(g.guardadaEm); setContaSave(aparelho); } }).catch(() => {});
      setFolha("");
    },
    decidirDepois: () => { setFalhou(false); setFolha(""); },
  };
  return {
    existe, sessao, resumo, folha, entrada, guardar, guardadaEm, contaSave, falhou,
    abrir, fechar, intencoes,
    lerOAparelho: () => chamar("lerOAparelho"),
    campanhaNaConta: campanhaDaConta(contaSave, guardadaEm),
  };
}

/* ---------------- AS PORTAS (§4) ---------------- */

/* na chegada: o vínculo com a chave; com conta, o e-mail por baixo (só na mesa) */
export function PortaDaContaNaChegada({ casa, telefone = false, primeiraVisita = false }) {
  if (!casa || !casa.existe) return null;
  const W = PALAVRAS_DA_PORTA;
  const com = !!casa.sessao;
  const rotulo = com ? W.aConta : primeiraVisita ? W.jaTenhoConta : W.entrar;
  return (
    <span data-porta-da-conta={com ? "com-conta" : "sem-conta"} style={{ display: "inline-flex", flexDirection: "column", alignItems: telefone ? "center" : "flex-end", gap: 2 }}>
      <Vinculo onClick={() => casa.abrir(com ? "conta" : "entrar")}><ChaveGlifo sobre="feltro" />{rotulo}</Vinculo>
      {com && !telefone ? <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{casa.sessao.email}</span> : null}
    </span>
  );
}

/* no escudo: o bloco na folha «A campanha» (mesa) ou a linha abaixo do título (celular) */
export function ContaNoEscudo({ casa, telefone = false, agora = null, aoAbrir = null }) {
  if (!casa || !casa.existe) return null;
  const W = PALAVRAS_DA_PORTA;
  const com = !!casa.sessao;
  const r = casa.resumo;
  const planoDito = PALAVRAS_DA_CONTA.planos[r && r.plano === "assinante" ? "assinante" : "gratis"];
  const restam = r ? W.restam.replace("{n}", String(r.restamHoje)).replace("{teto}", String(r.tetoHoje)) : "";
  const abrir = () => { if (aoAbrir) aoAbrir(); casa.abrir(com ? "conta" : "entrar", { doEscudo: true }); };
  if (telefone) {
    const segunda = com ? (r ? W.celularPlano.replace("{plano}", planoDito).replace("{n}", String(r.restamHoje)).replace("{teto}", String(r.tetoHoje)) : planoDito) : W.celularMoraSo;
    return (
      <button type="button" onClick={abrir} className="tv-anel-foco" data-conta-no-escudo="celular"
        style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", background: "transparent", border: `1.5px solid ${T.latao}`, borderRadius: 6, textAlign: "left", cursor: "pointer" }}>
        <ChaveGlifo sobre="feltro" />
        <span className="flex flex-col" style={{ minWidth: 0 }}>
          <span style={{ color: T.ink, ...letraDaMesa("proposta"), overflowWrap: "anywhere" }}>{com ? casa.sessao.email : W.entrar}</span>
          <span style={{ color: T.inkMeio, ...letraDaMesa("notaDoMestre") }}>{segunda}</span>
        </span>
      </button>
    );
  }
  const a = agora == null ? Date.now() : agora;
  const nota = com ? (casa.guardadaEm ? guardadaHa(casa.guardadaEm, a, fusoDoAparelho(a)) : "") : W.comContaVai;
  return (
    <div className="flex flex-col" data-conta-no-escudo="mesa" style={{ gap: 8 }}>
      {com ? <LinhaDeRecibo rotulo={casa.sessao.email} valor={planoDito} /> : <NotaDaCasa>{W.moraSo}</NotaDaCasa>}
      {r ? <LinhaDeRecibo rotulo={W.hoje} valor={restam} /> : null}
      <AcaoDaCasa rotulo={com ? W.aConta : W.entrar} papel="secundario" nota={nota} aoTocar={abrir} />
    </div>
  );
}

/* ---------------- AS FOLHAS ---------------- */
export function FolhasDaCasa({ casa, preco = null, salaADois = false }) {
  if (!casa || !casa.existe || !casa.folha) return null;
  const f = casa.folha, i = casa.intencoes;
  const idTitulo = "casa-" + f + "-titulo";
  /* o véu não fecha com algo escrito no campo (§2); nas duas campanhas o véu vale «Decidir depois» (§8) */
  const fecharNoVeu = f === "entrar" ? !(casa.entrada && casa.entrada.email) : true;
  const aoFechar = f === "duas" ? i.decidirDepois : casa.fechar;
  return (
    <PortaDaCasa aberta aoFechar={aoFechar} idTitulo={idTitulo} fecharNoVeu={fecharNoVeu}>
      {({ telefone }) => {
        if (f === "entrar") {
          return <PainelEntrar estado={casa.entrada} resumo={casa.resumo} telefone={telefone} idTitulo={idTitulo}
            aoMudarEmail={i.mudarEmail} aoPedirOLink={i.pedirOLink} aoContinuarComOGoogle={i.google} aoUsarOutroEmail={i.usarOutroEmail}
            aoVoltar={casa.fechar} aoVoltarAMesa={i.voltarAMesa} aoAbrirTermos={null} aoAbrirPrivacidade={null} />;
        }
        if (f === "conta") {
          return <PainelConta email={casa.sessao ? casa.sessao.email : ""} resumo={casa.resumo} preco={preco} salaADois={salaADois}
            campanha={casa.campanhaNaConta} guardar={casa.guardar} telefone={telefone} idTitulo={idTitulo}
            aoVoltar={casa.fechar} aoEntrar={() => casa.abrir("entrar")} aoAssinar={() => casa.abrir("jogarMais")}
            aoGuardarAgora={i.guardarAgora} aoGuardarEmArquivo={i.guardarEmArquivo} aoSair={i.sair} aoApagar={i.apagar} />;
        }
        if (f === "jogarMais") {
          return <PainelJogarMais resumo={casa.resumo} temConta={!!casa.sessao} preco={preco} salaADois={salaADois} telefone={telefone} idTitulo={idTitulo}
            aoVoltar={casa.fechar} aoAssinar={() => casa.abrir("entrar", { abertaPor: "assinar" })} />;
        }
        if (f === "duas") {
          return <PainelDuasCampanhas aparelho={casa.lerOAparelho()} conta={casa.contaSave} telefone={telefone} idTitulo={idTitulo}
            falhou={casa.falhou} aoDecidirDepois={i.decidirDepois} aoContinuar={i.continuarDuas} />;
        }
        return null;
      }}
    </PortaDaCasa>
  );
}
