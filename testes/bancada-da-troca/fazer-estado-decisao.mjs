/* FAZ OS ESTADOS «decisao» E «confronto» (03/12/2026, Pacote K do lote da 21.ª: a quest diz a verdade até o fim).
   A 23.ª sessão jogou uma quest da biblioteca até o fim; os defeitos dela moram em dois momentos que nenhum
   estado da bancada tinha: a DECISÃO ABERTA (as três cartas na mesa) e o CONFRONTO ABERTO (o cartão
   «frente a frente» no covil). Os dois saem do estado «quest» (a campanha nova de fazer-estado-quest.mjs, «O
   Livro dos Nomes» no primeiro passo).

   AQUI O REGISTO DA QUEST É ESCRITO À MÃO, e é dito: chegar à decisão pelos botões pediria ouvir o escrivão,
   achar a casa e tirar o livro ao servo — três passos que só fecham com factos do Cronista e da luta, que o
   Narrador de mentira não escreve. O que se escreve é só o que o jogo escreveria ao fechar esses passos (as
   `feitas` e as `acesas` do registo, e o lugar do herói no confronto); o resto da campanha é a do estado
   «quest», byte a byte. O confronto abre sozinho no load (o efeito do App vê o herói no covil).
     decisao   — as três primeiras etapas feitas; a decisão «o que fica do livro» aberta;
     confronto — as duas primeiras feitas; o herói na casa do servo (o covil), com o servo por encontrar.
   Uso: node fazer-estado-decisao.mjs   (reescreve estados/decisao.json e estados/confronto.json) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(fs.readFileSync(path.join(AQUI, "estados", "quest.json"), "utf8"));
const QUEST = "o_livro_dos_nomes";

function derivar(nome, feitas, acesa, mexer, descricao) {
  const ls = { ...base.ls };
  const sv = JSON.parse(ls.taverna_save_v1);
  const regs = sv.espinha.quests.registos.map((r) => {
    if (!r || r.id !== QUEST) return r;
    const f = {}, a = { ...r.acesas };
    for (const id of feitas) { f[id] = { dia: 1 }; a[id] = 1; }
    a[acesa] = 1;
    return { ...r, feitas: f, acesas: a };
  });
  const novo = mexer({ ...sv, espinha: { ...sv.espinha, quests: { ...sv.espinha.quests, registos: regs } } });
  ls.taverna_save_v1 = JSON.stringify(novo);
  fs.writeFileSync(path.join(AQUI, "estados", nome + ".json"), JSON.stringify({ nome, descricao, receita: "do estado «quest», com o registo da quest escrito à mão (fazer-estado-decisao.mjs diz porquê)", ls }));
  console.log("GRAVOU estados/" + nome + ".json");
}

const q = JSON.parse(base.ls.taverna_save_v1).espinha.quests.registos.find((r) => r && r.id === QUEST);
const casa = q.papeis.casa;
derivar("decisao", ["escrivao", "casa", "livro"], "destino", (sv) => sv,
  `Sable em ${casa.cidade}, com «O Livro dos Nomes» na decisão: o que fica do livro (queimar, devolver a ${q.papeis.escrivao.nome}, trocar por uma cópia de ${q.papeis.copista.nome})`);
derivar("confronto", ["escrivao", "casa"], "livro",
  (sv) => ({ ...sv, lugar: { nome: casa.nome, cidade: casa.cidade, dentroDe: "", distancia: "dentro", desde: 1 } }),
  `Sable em ${casa.nome} (${casa.cidade}), o covil de quem lê o livro à noite (${q.papeis.servo.nome}, que o herói ainda não viu): o cartão do confronto abre no load`);
