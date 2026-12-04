/* ============================================================
   PAINEL MAPA — pergaminho com continente, territórios e estradas (v8.8) — Taverna
   Extraído do App.jsx na modularização.
   ============================================================ */
import React from "react";
import { T } from "./constantes.js";
import { Glifo } from "./ui.jsx";
import { RELACOES, blobPath, centrosDeRegiao, gerarEstradas } from "./mapa.js";
import { PORTES } from "./geografia.js";
import { ESTADOS_FE, estadoFe, feDaCidade, temploDaCidade, temploDe, fieisDaCidade, heresiaDaCidade, patronoDaCidade, resumoNumerico } from "./devocao.js";
import { ondeEstou, pontoDoHeroi } from "./rastro.js";
import { rastrearOTurno, ondeEstaOElenco } from "./geografo.js";
import { linhaDePonto, formatarDistancia } from "./coordenadas.js";
import { PlantaCidade } from "./planta-cidade.jsx";
import { arredoresDaCidade } from "./arredores.js";
import { faltaO } from "./plural.js";

/* O ponto de leitura de um arredor no pergaminho: o RUMO verdadeiro, o raio
   de quem precisa enxergar. Um símbolo de mapa, como a montanha desenhada
   maior que a montanha. */
function noPergaminho(cidade, arredor, raio) {
  const ang = Number(arredor && arredor.ang) || 0;
  return {
    x: Math.max(1, Math.min(99, (cidade.x || 50) + Math.cos(ang) * raio)),
    y: Math.max(1, Math.min(99, (cidade.y || 50) + Math.sin(ang) * raio)),
  };
}

export function PainelMapa({ mapa, faccaoJogador, cidadeAtual, devocao, divindade, jornada = null, masmorra = null, molde = null, semente = "", genero = "Fantasia medieval", lex = null, lugar = null, aoIrAoLugar = null, aoViajar = null, npcs = null, grupo = [], heroi = "" }) {
  const [selecionada, setSelecionada] = React.useState(null);
  const cidadeAqui = (mapa?.cidades || []).find((c) => cidadeAtual && (c.nome || "").toLowerCase() === String(cidadeAtual).toLowerCase()) || null;
  const podeCidade = !!cidadeAqui && !jornada;
  /* DUAS ESCALAS (v9.51): o continente e a cidade. O mesmo pergaminho conta
     as duas histórias, e o alternador só oferece a segunda quando há cidade
     sob os pés — em viagem, "mapa da cidade" não quer dizer nada.

     v9.58: E A CIDADE É A PADRÃO. Abrir no continente era mostrar primeiro a
     escala em que nada acontece: o herói passa a maior parte da campanha
     dentro de um assentamento, e é a planta que responde à pergunta que ele
     faz ao abrir o mapa — "para onde eu posso ir daqui?". O mundo continua a
     um clique, e volta a ser o padrão sozinho quando não há cidade. */
  const [escala, setEscala] = React.useState(podeCidade ? "cidade" : "mundo");
  const verCidade = podeCidade && escala === "cidade";
  /* CAMADAS (v8.9): o mesmo pergaminho conta duas histórias — quem manda
     (política) e quem reza (fé). A camada de fé só existe depois do despertar. */
  const desperto = !!(divindade && divindade.despertar);
  const [camada, setCamada] = React.useState("politica");
  const verFe = desperto && camada === "fe";
  const dev = devocao || { cidades: {} };
  const panteao = (divindade && divindade.panteao) || [];
  const numFe = desperto ? resumoNumerico(mapa, dev) : null;
  const corDaCidade = (c) => (verFe ? estadoFe(c, dev).cor : (RELACOES[c.relacao] || RELACOES.neutra).cor);
  /* NÉVOA (v9.14): o painel mostra só o que o herói conhece. O que falta vira
     UM número no rodapé — saber que há mundo lá fora é parte da graça; saber
     o nome dele sem nunca ter ido, não. */
  const todas = (mapa?.cidades || []);
  const cidades = todas.filter((c) => c.descoberta !== false);
  const ocultas = todas.length - cidades.length;
  const faccoes = (mapa?.faccoes || []);
  const dominadas = cidades.filter((c) => c.relacao === "jogador").length;
  const regioes = [...new Set(cidades.map((c) => c.regiao).filter(Boolean))];
  const gruposRegiao = {};
  cidades.forEach((c) => { if (c.regiao) (gruposRegiao[c.regiao] = gruposRegiao[c.regiao] || []).push(c); });
  if (cidades.length === 0) {
    return <div className="tv-body text-sm italic" style={{ color: T.inkDim }}>O mapa ainda está em branco. Conforme você explora, cidades e territórios aparecem aqui — e ficam salvos, para o mundo nunca mais se perder.</div>;
  }

  const rodapeNevoa = ocultas > 0 ? (
    <div className="tv-mono text-[10px] mt-2 px-2 py-1.5 rounded-lg" style={{ background: T.panelSoft, border: `1px dashed ${T.line}`, color: T.inkDim }}>
      Há {ocultas} {ocultas === 1 ? "lugar" : "lugares"} neste mundo que você ainda não conhece. Viaje até eles, ou compre o mapa da região num armazém ou casa de relíquias.
    </div>
  ) : null;

  /* v9.40: UM MUNDO VERTICAL NÃO É UM MAPA. Desenhar a Torre no pergaminho
     produzia uma coluna de pontos empilhados — cem andares num plano 4:3 se
     sobrepõem e não dizem nada. Quando o molde tem um eixo só, e ele é o Z,
     o painel vira ESCADA: de cima para baixo, o mais alto primeiro, porque é
     assim que se olha uma torre de fora. */
  const vertical = !!(molde && (molde.eixos || []).length === 1 && molde.eixos[0] === "z");
  if (vertical) {
    const rotulo = molde.assentamento || { singular: "andar", plural: "andares" };
    const degraus = [...cidades].sort((a, b) => (b.z || 0) - (a.z || 0));
    const maisAlto = Math.max(...todas.map((c) => c.z || 0));
    return (
      <div>
        <div className="flex items-baseline justify-between mb-2">
          <div className="tv-mono text-[10px] uppercase tracking-widest" style={{ color: T.violetSoft }}>
            {molde.icone} {molde.nome} · {rotulo.plural}
          </div>
          <div className="tv-mono text-[10px]" style={{ color: T.inkDim }}>
            {cidades.length} de {todas.length} {cidades.length === 1 ? "conhecido" : "conhecidos"}
          </div>
        </div>
        <div className="rounded-xl p-2 mb-3" style={{ border: `1px solid ${T.line}`, background: T.panelSoft, maxHeight: 420, overflowY: "auto" }}>
          {degraus.map((c) => {
            const atual = cidadeAtual && c.nome.toLowerCase() === String(cidadeAtual).toLowerCase();
            const perigo = molde.progressao ? 1 + Math.max(0, (c.z || 1) - 1) * molde.progressao.perigoPorPasso : 1;
            return (
              <button key={c.nome} onClick={() => setSelecionada(selecionada === c.nome ? null : c.nome)}
                className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg"
                style={{ background: atual ? T.panel : "transparent", border: `1px solid ${atual ? T.amber : "transparent"}` }}>
                {/* o fio do portal: é ele que liga um degrau ao seguinte */}
                <span className="tv-mono text-[10px] shrink-0" style={{ color: atual ? T.amberSoft : T.inkDim, width: 34, textAlign: "right" }}>
                  {c.z}
                </span>
                <span className="shrink-0" style={{ width: 1, height: 22, background: c.z === maisAlto ? "transparent" : T.line }} />
                <span className="tv-body text-xs truncate" style={{ color: atual ? T.ink : T.inkDim }}>
                  {atual ? "▸ " : ""}{c.nome}
                </span>
                <span className="tv-mono text-[9px] ml-auto shrink-0" style={{ color: perigo >= 2 ? T.danger : T.inkDim }}>
                  ×{perigo.toFixed(1)}
                </span>
              </button>
            );
          })}
        </div>
        {selecionada && (() => {
          const c = cidades.find((x) => x.nome === selecionada);
          if (!c) return null;
          return (
            <div className="rounded-xl p-3 mb-2" style={{ background: T.panelSoft, border: `1px solid ${T.violet}` }}>
              <div className="tv-display text-base" style={{ color: T.ink }}>{c.nome}</div>
              <div className="tv-body text-xs mt-0.5" style={{ color: T.inkDim }}>
                {(PORTES[c.porte || c.tipo] || {}).rotulo || c.tipo} · {c.regiao} · {Number(c.populacao || 0).toLocaleString("pt-BR")} hab.
              </div>
            </div>
          );
        })()}
        {rodapeNevoa}
      </div>
    );
  }
  /* ONDE VOCÊ ESTÁ (v9.29). O mapa mostrava o mundo e não mostrava o herói —
     e na estrada ele sumia de vez: não estava mais na origem, não estava
     ainda no destino, não estava em lugar nenhum que a tela soubesse
     desenhar. Agora o ponto existe sempre, e no meio da viagem ele cai no
     meio do trecho, com a estrada tracejada ligando as duas pontas. */
  const onde = ondeEstou({ cidadeAtual, jornada, masmorra, mapa });
  /* v9.118: o marcador passa a saber do LUGAR e do COVIL, e a fração da
     estrada é a de verdade. Antes ele ficava cravado no meio do trecho da
     partida à chegada, e sumia da fazenda de volta para a praça. */
  const eu = pontoDoHeroi({ cidadeAtual, jornada, mapa, lugar, masmorra });
  const rast = rastrearOTurno({ cidadeAtual, jornada, masmorra, mapa, lugar, semente });
  /* v9.119: e o elenco também tem ponto. A posição de cada um é derivada do
     local que o registro guarda — nada de um segundo campo para ficar velho
     — e é aqui que ela vira o rastreio que o jogador vê. */
  const elenco = ondeEstaOElenco(npcs, { cidadeAtual, jornada, masmorra, mapa, lugar, semente, grupo, heroi });
  const seletorEscala = podeCidade ? (
    <div className="flex gap-1.5 mb-3">
      {[{ id: "mundo", rotulo: "Mundo" }, { id: "cidade", rotulo: cidadeAqui.nome }].map((k) => (
        <button key={k.id} onClick={() => { setEscala(k.id); setSelecionada(null); }}
          className="tv-mono text-[10px] px-2.5 py-1.5 rounded-full"
          style={{ background: escala === k.id ? T.amber : T.panelSoft, color: escala === k.id ? T.onAccent : T.inkDim, border: `1px solid ${escala === k.id ? T.amber : T.line}`, fontWeight: 600 }}>
          {k.rotulo}
        </button>
      ))}
    </div>
  ) : null;
  if (verCidade) {
    return (
      <div>
        {seletorEscala}
        <PlantaCidade semente={semente} cidade={cidadeAqui} genero={genero} molde={molde} lex={lex} lugar={lugar}
          selecionado={selecionada} aoSelecionar={setSelecionada} aoIr={aoIrAoLugar} />
      </div>
    );
  }
  return (
    <div>
      {/* v9.118: O ENDEREÇO. A caixa dizia o NOME do lugar, e nome não se
          subtrai: não respondia para que lado fica o moinho, nem quanto
          falta de estrada, nem o que dá para alcançar a pé daqui. Agora ela
          diz a casa da grade, o par exato e o que está em volta — a mesma
          linha que o Mestre recebe em todo turno, para que a tela e a
          narração nunca discordem sobre onde o herói está. */}
      <div className="rounded-xl px-3 py-2 mb-3" style={{ background: T.panelSoft, border: `1px solid ${onde.tipo === "estrada" ? T.violet : onde.tipo === "masmorra" ? T.danger : T.line}` }}>
        <div className="flex items-baseline gap-2">
          <Glifo nome={onde.tipo === "estrada" ? "mapa" : onde.tipo === "masmorra" ? "masmorra" : "alfinete"} tamanho={14} />
          <span className="tv-body text-sm" style={{ color: T.ink }}>{onde.rotulo}</span>
          {onde.detalhe && <span className="tv-body text-[11px]" style={{ color: T.inkDim }}>· {onde.detalhe}</span>}
          {rast && <span className="tv-mono text-[10px] ml-auto shrink-0" style={{ color: T.amberSoft }}>⌖ {rast.endereco}</span>}
        </div>
        {rast && rast.marcha && (
          <div className="tv-mono text-[10px] mt-1" style={{ color: T.violetSoft }}>
            {formatarDistancia(rast.marcha.feitos)} desde {rast.marcha.de} · {faltaO(formatarDistancia(rast.marcha.faltam))} até {rast.marcha.para}
            {rast.marcha.rumo ? ` · seguindo ${rast.marcha.rumo.rotulo}` : ""}
          </div>
        )}
        {rast && rast.perto.length > 0 && (
          <div className="tv-mono text-[10px] mt-1" style={{ color: T.inkDim }}>
            daqui: {rast.perto.map(linhaDePonto).join(" · ")}
          </div>
        )}
      </div>
      {seletorEscala}
      {faccaoJogador && (
        <div className="rounded-xl p-3 mb-3" style={{ background: T.panelSoft, border: `1px solid ${T.amber}` }}>
          <div className="tv-mono text-[10px] uppercase tracking-widest" style={{ color: T.amberSoft }}>Sua facção</div>
          <div className="tv-display text-xl" style={{ color: T.ink }}>{faccaoJogador}</div>
          <div className="tv-body text-xs" style={{ color: T.inkDim }}>Domina {dominadas} {dominadas === 1 ? "cidade" : "cidades"}.</div>
        </div>
      )}
      {/* alternador de camadas: quem manda × quem reza */}
      {desperto && (
        <div className="flex gap-1.5 mb-2">
          {[{ id: "politica", rotulo: "Política" }, { id: "fe", rotulo: "Fé" }].map((k) => (
            <button key={k.id} onClick={() => setCamada(k.id)}
              className="tv-mono text-[10px] px-2.5 py-1.5 rounded-full"
              style={{ background: camada === k.id ? T.amber : T.panelSoft, color: camada === k.id ? T.onAccent : T.inkDim, border: `1px solid ${camada === k.id ? T.amber : T.line}`, fontWeight: 600 }}>
              {k.rotulo}
            </button>
          ))}
        </div>
      )}
      {verFe && numFe && (
        <div className="rounded-xl p-3 mb-3" style={{ background: T.panelSoft, border: `1px solid ${T.violet}` }}>
          <div className="tv-mono text-[10px] uppercase tracking-widest" style={{ color: T.violetSoft }}>Onde o seu nome é rezado</div>
          <div className="tv-display text-xl" style={{ color: T.ink }}>{numFe.fieis.toLocaleString("pt-BR")} fiéis</div>
          <div className="tv-body text-xs" style={{ color: T.inkDim }}>
            {numFe.lugares} lugar(es) · {numFe.templos} templo(s) · {numFe.santas} cidade(s) santa(s) · {numFe.heregias} onde você é herege
            {numFe.andarilhos ? ` · ${numFe.andarilhos.toLocaleString("pt-BR")} andarilhos sem cidade` : ""}
          </div>
        </div>
      )}
      {/* mapa visual — pergaminho */}
      <div className="relative rounded-xl mb-3" style={{ border: `1px solid ${T.line}`, aspectRatio: "4 / 3", overflow: "hidden", background: "#96b7ae" }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <defs>
            <filter id="tvPapel"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.26 0 0 0 0.28 0" /></filter>
            <filter id="tvCosta" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="3" seed="7" result="t" /><feDisplacementMap in="SourceGraphic" in2="t" scale="3.2" /></filter>
          </defs>
          {/* mar */}
          <rect x="0" y="0" width="100" height="100" fill="#96b7ae" />
          {/* continente (halo costeiro + terra) */}
          {cidades.length > 0 && (() => {
            const dCont = blobPath(cidades, 17, "continente|" + cidades.length);
            return (
              <g filter="url(#tvCosta)">
                <path d={dCont} fill="none" stroke="#f0e7cf" strokeWidth="2.6" opacity="0.55" />
                <path d={dCont} fill="#eadfc1" stroke="#6d5c40" strokeWidth="0.5" />
              </g>
            );
          })()}
          {/* territórios de região (tinta + divisa tracejada) —
              na camada de fé a tinta é a da cidade mais devota da região */}
          {Object.entries(gruposRegiao).map(([nomeR, csR], i) => {
            const cor = verFe
              ? corDaCidade([...csR].sort((a, b) => feDaCidade(dev, b.nome) - feDaCidade(dev, a.nome))[0])
              : (centrosDeRegiao(csR)[0] || {}).cor || "#9A93A6";
            return (
              <g key={`terr-${i}`} filter="url(#tvCosta)">
                <path d={blobPath(csR, 8.5, "regiao|" + nomeR)} fill={cor} opacity="0.14" stroke="#6d5c40" strokeOpacity="0.55" strokeWidth="0.35" strokeDasharray="1.6 1.2" />
              </g>
            );
          })}
          {/* estradas */}
          {gerarEstradas(cidades).map((rt, i) => {
            const a = cidades[rt.a], b = cidades[rt.b];
            if (!a || !b) return null;
            return <line key={`rd-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7a5f3d" strokeOpacity={rt.mesmaRegiao ? 0.55 : 0.35} strokeWidth={rt.mesmaRegiao ? 0.5 : 0.4} strokeDasharray={rt.mesmaRegiao ? "" : "1.2 1.2"} />;
          })}
          {/* v9.51: o cinturão da cidade onde o herói está. Fazenda, moinho e
              capela não são cidades — são a paisagem em volta, e é por isso
              que aparecem só aqui, em volta de onde ele pisa, e não no mundo
              inteiro: ninguém conhece o moinho de uma vila a dez dias daqui. */}
          {/* v9.54: E O QUE FOI VISTO NÃO SE APAGA. Até aqui o cinturão vivia
              só enquanto o herói estava dentro da cidade — sair apagava do
              pergaminho o moinho que ele tinha acabado de visitar, como se
              tivesse esquecido no portão. Agora toda cidade PISADA guarda o
              seu, desenhado apagado; a de agora continua viva e cheia. Mapa
              velho é assim: o que você andou fica, mais fraco. */}
          {/* v9.118: O CINTURÃO É SÍMBOLO, NÃO ESCALA. Até aqui ele era
              desenhado na coordenada crua, e a coordenada crua estava errada:
              6 a 11 unidades da cidade, ou seja de 150 a 275 km, para um
              moinho que o próprio registro dizia ficar a trinta e cinco
              minutos a pé. Agora a coordenada é a verdadeira — três
              quilômetros, 0,12 unidade — e nessa escala o cinturão inteiro
              cabe DENTRO do ponto da cidade, invisível.
              A saída é a de qualquer mapa de papel: um símbolo maior do que a
              coisa, no RUMO certo. O ângulo é o de verdade, o raio é de
              leitura, e a escala honesta é a da planta da cidade — que é onde
              uma caminhada de meia hora tem tamanho. */}
          {cidades.filter((c) => c && c.pisada && (!cidadeAqui || c.nome !== cidadeAqui.nome)).map((c) => (
            arredoresDaCidade(semente, c).map((a, i) => {
              const p = noPergaminho(c, a, 1.7);
              return (
                <g key={`arv-${c.nome}-${i}`} opacity="0.32">
                  <line x1={c.x} y1={c.y} x2={p.x} y2={p.y} stroke="#8a7550" strokeWidth="0.2" strokeDasharray="0.6 1" />
                  <circle cx={p.x} cy={p.y} r="0.6" fill="none" stroke="#7a6748" strokeWidth="0.18" />
                </g>
              );
            })
          ))}
          {cidadeAqui && arredoresDaCidade(semente, cidadeAqui).map((a, i) => {
            const p = noPergaminho(cidadeAqui, a, 2.4);
            return (
              <g key={`ar-${i}`}>
                <line x1={cidadeAqui.x} y1={cidadeAqui.y} x2={p.x} y2={p.y} stroke="#8a7550" strokeWidth="0.25" strokeDasharray="0.8 0.8" opacity="0.7" />
                <circle cx={p.x} cy={p.y} r="0.9" fill="#a08a5e" stroke="#5c4a30" strokeWidth="0.2" />
              </g>
            );
          })}
          {/* montanhas decorativas por região */}
          {centrosDeRegiao(cidades).map((r, i) => (
            <g key={`mt-${i}`} stroke="#6d5c40" strokeWidth="0.4" fill="none" opacity="0.6">
              <path d={`M ${r.x - 4.4} ${r.y - 4.6} L ${r.x - 3} ${r.y - 6.6} L ${r.x - 1.6} ${r.y - 4.6}`} />
              <path d={`M ${r.x - 1.2} ${r.y - 4.4} L ${r.x + 0.4} ${r.y - 6.9} L ${r.x + 2} ${r.y - 4.4}`} />
              <path d={`M ${r.x + 2.4} ${r.y - 4.6} L ${r.x + 3.8} ${r.y - 6.4} L ${r.x + 5.2} ${r.y - 4.6}`} />
            </g>
          ))}
          {/* textura de papel sobre tudo */}
          <rect x="0" y="0" width="100" height="100" filter="url(#tvPapel)" opacity="0.55" />
          {/* ---------------- ROSA DOS VENTOS (v9.55) ----------------
              A estrela existia desde sempre e não dizia nada: era um enfeite
              de oito pontas sem uma letra. Quem lia "Nova do Norte" no
              pergaminho não tinha como saber para que lado ficava o norte, e
              o mapa perdia a única informação que uma rosa dos ventos serve
              para dar.

              As letras são FIXAS e obedecem ao desenho: no SVG o y cresce
              para baixo, então N é em cima, S embaixo, L à direita e O à
              esquerda — a mesma convenção que `nomeMenteSobreOLugar` usa
              para recusar um nome cardeal fora de lugar. As duas precisam
              concordar, senão o mapa contradiz o próprio índice. */}
          <g transform="translate(90.5,87)">
            <circle r="8.4" fill="#eadfc1" opacity="0.45" stroke="#8d7a56" strokeWidth="0.2" />
            <path d="M0,-6.2 L1.3,-1.3 L6.2,0 L1.3,1.3 L0,6.2 L-1.3,1.3 L-6.2,0 L-1.3,-1.3 Z" fill="#5c4a30" opacity="0.85" />
            <path d="M0,-3.6 L0.9,-0.9 L3.6,0 L0.9,0.9 L0,3.6 L-0.9,0.9 L-3.6,0 L-0.9,-0.9 Z" fill="#c9a45a" transform="rotate(45)" opacity="0.9" />
            <circle r="0.7" fill="#eadfc1" />
            {[["N", 0, -7.4], ["S", 0, 8.6], ["L", 7.6, 0.9], ["O", -7.6, 0.9]].map(([t, dx, dy]) => (
              <text key={t} x={dx} y={dy} textAnchor="middle" fontSize="3.4" fill="#5c4a30" style={{ fontWeight: 700, letterSpacing: "0.02em" }}>{t}</text>
            ))}
          </g>
          {/* barra de escala */}
          <g transform="translate(6,93.5)">
            {[0, 1, 2, 3].map((k) => <rect key={k} x={k * 5} y="0" width="5" height="1.1" fill={k % 2 ? "#eadfc1" : "#5c4a30"} stroke="#5c4a30" strokeWidth="0.15" />)}
          </g>
          {/* a estrada que está sendo percorrida agora */}
          {eu && eu.naEstrada && eu.de && eu.para && (
            <line x1={eu.de.x} y1={eu.de.y} x2={eu.para.x} y2={eu.para.y} stroke="#8a5a2b" strokeWidth="0.6" strokeDasharray="1.8 1.4" opacity="0.9" />
          )}
          {/* moldura dupla */}
          <rect x="0.8" y="0.8" width="98.4" height="98.4" fill="none" stroke="#5c4a30" strokeWidth="0.7" opacity="0.8" />
          <rect x="2.2" y="2.2" width="95.6" height="95.6" fill="none" stroke="#5c4a30" strokeWidth="0.25" opacity="0.6" />
        </svg>
        {/* nomes das regiões */}
        {centrosDeRegiao(cidades).map((r, i) => (
          <div key={`rn-${i}`} style={{ position: "absolute", left: `${r.x}%`, top: `${r.y - 10}%`, transform: "translate(-50%,-50%)", pointerEvents: "none" }}>
            <div className="tv-display" style={{ fontSize: 12, color: "#5c4a30", opacity: 0.75, letterSpacing: "0.06em", whiteSpace: "nowrap", textShadow: "0 1px 1px #f0e6cc" }}>{r.regiao}</div>
          </div>
        ))}
        {/* cidades */}
        {cidades.map((c, i) => {
          const atual = cidadeAtual && c.nome.toLowerCase() === String(cidadeAtual).toLowerCase();
          const cor = corDaCidade(c);
          const est = verFe ? estadoFe(c, dev) : null;
          const templo = verFe ? temploDe(temploDaCidade(dev, c.nome)) : null;
          /* na camada de fé, cidade santa ganha halo dourado e herege, brasa vermelha */
          const halo = est && (est.chave === "santa" || est.chave === "devota") ? `0 0 10px ${est.cor}`
            : est && (est.chave === "hostil" || est.chave === "herege") ? `0 0 8px ${est.cor}`
            : (atual || selecionada === c.nome) ? "0 0 8px #c9a45a" : "0 1px 2px #00000040";
          return (
            <div key={i} style={{ position: "absolute", left: `${c.x}%`, top: `${c.y}%`, transform: "translate(-50%,-50%)", textAlign: "center", opacity: c.deOuvir ? 0.62 : 1 }}>
              {/* v9.51: quem se conhece DE OUVIR entra no mapa com o contorno
                  tracejado. O herói sabe que a vila existe e por qual estrada
                  se chega — não sabe como ela é. */}
              <div onClick={() => setSelecionada(selecionada === c.nome ? null : c.nome)} style={{ width: c.sede ? 15 : 10, height: c.sede ? 15 : 10, borderRadius: c.tipo === "capital" || c.sede ? 3 : "50%", background: c.deOuvir ? "transparent" : cor, border: c.deOuvir ? `1.5px dashed ${cor}` : (atual || selecionada === c.nome) ? `2px solid #3a2e1c` : `1.5px solid #3a2e1c`, boxShadow: c.deOuvir ? "none" : halo, margin: "0 auto", cursor: "pointer" }} />
              <div className="tv-mono" style={{ fontSize: 7, color: "#3a2e1c", marginTop: 1, whiteSpace: "nowrap", fontWeight: 600, textShadow: "0 1px 2px #f0e6cc, 0 -1px 2px #f0e6cc" }}>
                {templo ? `${templo.icone} ` : ""}{c.nome}{c.sede ? " ★" : ""}{verFe && feDaCidade(dev, c.nome) >= 8 ? ` ${Math.round(feDaCidade(dev, c.nome))}%` : ""}
              </div>
            </div>
          );
        })}
        {/* VOCÊ. Desenhado depois das cidades para nunca ficar por baixo de uma. */}
        {eu && (
          <div style={{ position: "absolute", left: `${eu.x}%`, top: `${eu.y}%`, transform: "translate(-50%,-50%)", pointerEvents: "none", textAlign: "center" }}>
            <div style={{ width: 13, height: 13, borderRadius: "50%", background: "#f0e6cc", border: "2.5px solid #b4322e", boxShadow: "0 0 10px #b4322e", margin: "0 auto" }} />
            <div className="tv-mono" style={{ fontSize: 7, color: "#b4322e", marginTop: 1, whiteSpace: "nowrap", fontWeight: 700, textShadow: "0 1px 2px #f0e6cc, 0 -1px 2px #f0e6cc" }}>
              {eu.naEstrada ? "você (na estrada)" : "você"}
            </div>
          </div>
        )}
      </div>
      {/* legenda — muda com a camada */}
      <div className="flex flex-wrap gap-2 mb-3">
        {(verFe ? Object.entries(ESTADOS_FE) : Object.entries(RELACOES)).map(([k, v]) => (
          <div key={k} className="flex items-center gap-1"><span style={{ width: 8, height: 8, borderRadius: "50%", background: v.cor, display: "inline-block" }} /><span className="tv-mono text-[9px]" style={{ color: T.inkDim }}>{v.rotulo}</span></div>
        ))}
      </div>
      {/* facções conhecidas */}
      {faccoes.length > 0 && (
        <div className="mb-3">
          <div className="tv-mono text-[10px] uppercase tracking-widest mb-1.5" style={{ color: T.inkDim }}>Facções</div>
          <div className="space-y-1.5">
            {faccoes.map((f, i) => {
              const rel = RELACOES[f.relacao] || RELACOES.neutra;
              return (
                <div key={i} className="rounded-lg px-3 py-2 flex items-center justify-between gap-2" style={{ background: T.panelSoft, border: `1px solid ${T.line}` }}>
                  <div><span className="tv-body text-sm" style={{ color: T.ink }}>{f.nome}</span>{f.lider ? <span className="tv-body text-xs" style={{ color: T.inkDim }}> · {f.lider}</span> : null}</div>
                  <span className="tv-mono text-[9px] px-1.5 py-0.5 rounded shrink-0" style={{ color: rel.cor, border: `1px solid ${rel.cor}` }}>{rel.rotulo}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* lista de cidades por região */}
      <div className="tv-mono text-[10px] uppercase tracking-widest mb-1.5" style={{ color: T.inkDim }}>Cidades ({cidades.length})</div>
      <div className="space-y-2">
        {cidades.map((c, i) => {
          const rel = RELACOES[c.relacao] || RELACOES.neutra;
          const aberta = selecionada === c.nome;
          const atual = cidadeAtual && c.nome.toLowerCase() === String(cidadeAtual).toLowerCase();
          const est = desperto ? estadoFe(c, dev) : null;
          const fe = desperto ? feDaCidade(dev, c.nome) : 0;
          const templo = desperto ? temploDe(temploDaCidade(dev, c.nome)) : null;
          const etiqueta = verFe && est ? { rotulo: est.rotulo, cor: est.cor } : { rotulo: rel.rotulo, cor: rel.cor };
          const patrono = desperto ? patronoDaCidade(c, panteao) : null;
          return (
            <div key={i} className="rounded-lg px-3 py-2" style={{ background: T.panelSoft, border: `1px solid ${aberta ? T.amber : atual ? T.amberSoft : T.line}`, cursor: "pointer" }} onClick={() => setSelecionada(aberta ? null : c.nome)}>
              <div className="flex items-center justify-between gap-2">
                <span className="tv-body text-sm" style={{ color: T.ink }}>{c.sede ? "★ " : ""}{atual ? <><Glifo nome="alfinete" tamanho={14} rotulo="você está aqui" /> </> : null}{templo ? `${templo.icone} ` : ""}{c.nome}</span>
                <span className="tv-mono text-[9px] px-1.5 py-0.5 rounded shrink-0" style={{ color: etiqueta.cor, border: `1px solid ${etiqueta.cor}` }}>{etiqueta.rotulo}</span>
              </div>
              <div className="tv-body text-xs mt-0.5" style={{ color: T.inkDim }}>{c.tipo}{c.regiao ? ` · ${c.regiao}` : ""}{c.faccao ? ` · ${c.faccao}` : ""}</div>
              {verFe && (
                <div className="mt-1.5">
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: T.panel }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.round(fe)}%`, background: est.cor }} />
                  </div>
                  <div className="tv-mono text-[9px] mt-0.5" style={{ color: T.inkDim }}>
                    {Math.round(fe)}% devotos · ≈{fieisDaCidade(c, dev).toLocaleString("pt-BR")} fiéis
                    {templo ? ` · ${templo.nome}` : ""}
                    {patrono && heresiaDaCidade(c, dev) >= 25 ? ` · culto de ${patrono.nome} resiste (${heresiaDaCidade(c, dev)}%)` : ""}
                  </div>
                </div>
              )}
              {aberta && (verFe || c.notas || (c.locais || []).length > 0 || (aoViajar && !atual)) && (
                <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${T.line}` }}>
                  {verFe && est && <div className="tv-body text-xs mb-1" style={{ color: est.cor }}>{est.icone} Ao chegar: {est.recepcao}.</div>}
                  {c.notas && <div className="tv-body text-xs" style={{ color: T.inkDim }}>{c.notas}</div>}
                  {(c.locais || []).length > 0 && <div className="tv-body text-xs mt-1" style={{ color: T.violetSoft }}>Locais: {c.locais.join(", ")}</div>}
                  {/* v9.58: PARTIR PELO MAPA. Até aqui só se viajava escrevendo,
                      e escrever bem o nome de uma cidade que está na tela é uma
                      exigência do teclado, não do jogo. O botão manda o mesmo
                      pedido que a frase mandaria — o resto do caminho é o
                      mesmo, inclusive a jornada e os trechos. */}
                  {aoViajar && !atual && !jornada && !masmorra && (
                    <button onClick={(e) => { e.stopPropagation(); aoViajar(c.nome); }}
                      className="tv-mono text-[10px] mt-2 px-2.5 py-1.5 rounded-full"
                      style={{ background: T.violet, color: T.onAccent, border: `1px solid ${T.violet}`, fontWeight: 600 }}>
                      <Glifo nome="mapa" tamanho={14} /> Viajar para {c.nome}
                    </button>
                  )}
                  {aoViajar && !atual && (jornada || masmorra) && (
                    <div className="tv-mono text-[9px] mt-2" style={{ color: T.inkDim }}>{jornada ? "Você já está na estrada." : "Saia do covil antes de abrir estrada."}</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {/* ---------------- ONDE ESTÁ CADA UM (v9.119) ----------------
          O registro sempre soube o LOCAL de cada pessoa da história, e local
          nunca foi posição: não dava para perguntar quem está perto, para
          que lado, nem a quantos dias. Esta lista é a leitura que o Geógrafo
          faz do mesmo texto — derivada, nunca guardada — e o que é palpite
          vai marcado como palpite, porque um chute desenhado como fato é
          pior do que nenhum desenho. */}
      {elenco.length > 0 && (
        <div className="mt-3">
          <div className="tv-mono text-[10px] uppercase tracking-widest mb-1.5" style={{ color: T.inkDim }}>Onde está cada um ({elenco.length})</div>
          <div className="space-y-1">
            {elenco.slice(0, 14).map((e, i) => (
              <div key={"el-" + i} className="rounded-lg px-3 py-1.5 flex items-baseline justify-between gap-2" style={{ background: T.panelSoft, border: `1px solid ${T.line}` }}>
                <span className="tv-body text-xs truncate" style={{ color: T.ink }}>
                  {e.comigo ? <><Glifo nome="grupo" tamanho={12} rotulo="anda com você" /> </> : e.suposto ? "· " : <><Glifo nome="alfinete" tamanho={12} rotulo="paradeiro registrado" /> </>}{e.nome}
                  {e.papel ? <span style={{ color: T.inkDim }}> · {e.papel}</span> : null}
                </span>
                <span className="tv-mono text-[9px] shrink-0" style={{ color: e.comigo ? T.amberSoft : T.inkDim }}>
                  {e.comigo ? "anda comigo" : `${e.rumo ? `${e.rumo.curto} ` : ""}${formatarDistancia(e.km || 0)}`}
                </span>
              </div>
            ))}
          </div>
          <div className="tv-mono text-[9px] mt-1" style={{ color: T.inkDim }}>
            <Glifo nome="alfinete" tamanho={12} /> paradeiro registrado · «·» sem lugar nomeado — suposto aqui
          </div>
        </div>
      )}
      {rodapeNevoa}
    </div>
  );
}

/* Painel de PESSOAS: todo o elenco conhecido, com retrato determinístico,
   relação colorida e o que se sabe de cada um. Segredos ficam FORA da tela —
   são memória do Mestre, não spoiler para o jogador. */
