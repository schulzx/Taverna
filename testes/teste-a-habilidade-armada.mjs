/* A HABILIDADE ARMADA MORRE COM A LUTA (01/12/2026, a 20.ª sessão jogada)

   «✓ Tiro Preciso» ficou marcado depois da luta, e a fala seguinte saiu
   «Tiro Preciso — Devolver o livro…», com 2 PM cobrados fora de combate (na
   19.ª, «Rajada Instintiva — Seguro a ação e observo»). A classe: o que se
   arma para um golpe não sobrevive ao fim da luta, nem é cobrado numa ação
   que não é o golpe — pelo TIPO da habilidade, nunca pelo nome.

     §1 o que vale armado, na luta e fora dela (casos de outras classes);
     §2 o que sobra do fim da luta;
     §3 a fiação no App. */
import fs from "node:fs";
import { O_QUE_SE_ARMA_PARA_A_LUTA, oQueValeArmado, oQueSobraDoFimDaLuta } from "../src/a-habilidade-armada.js";
import { CLASSES } from "../src/classes.js";

let ok = 0, mal = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; console.log("  ok  " + nome); } else { mal++; console.log("  XX  " + nome + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const nomes = (l) => l.map((h) => h.nome).join(",");

/* como o save guarda: sem o tipo (o tipo sai da ficha da classe) */
const GOLPE = { nome: "Golpe Poderoso", custo: 2 };          // Guerreiro, ataque
const DEFESA = { nome: "Defesa Fluida", custo: 2 };          // Monge, defesa
const BOLA = { nome: "Bola de Fogo", custo: 5 };             // Mago, ataque
const RASTREAR = { nome: "Rastrear", custo: 1 };             // Caçador, utilidade
const MARCA = { nome: "Marca do Caçador", custo: 2 };        // Caçador, suporte

sec("§1 o que vale armado");
{
  const todas = [GOLPE, DEFESA, BOLA, RASTREAR, MARCA];
  const naLuta = oQueValeArmado(todas, { emCombate: true });
  t("na luta, tudo o que está armado vale", nomes(naLuta.valem) === nomes(todas) && naLuta.esperam.length === 0);
  const fora = oQueValeArmado(todas, { emCombate: false });
  t("fora da luta, o ataque e a defesa esperam (não entram no turno, não são cobrados)", nomes(fora.esperam) === "Golpe Poderoso,Defesa Fluida,Bola de Fogo", nomes(fora.esperam));
  t("…e a utilidade e o suporte valem como sempre valeram", nomes(fora.valem) === "Rastrear,Marca do Caçador", nomes(fora.valem));
  t("o tipo gravado na habilidade manda, quando existe", oQueValeArmado([{ nome: "Coisa Nova", tipo: "ataque" }], {}).esperam.length === 1 && oQueValeArmado([{ nome: "Coisa Nova", tipo: "utilidade" }], {}).valem.length === 1);
  t("lixo: nada vale, nada lança", oQueValeArmado(null, {}).valem.length === 0 && oQueValeArmado([null, undefined], null).valem.length === 0);
  t("os tipos só de luta existem nas classes", O_QUE_SE_ARMA_PARA_A_LUTA.soNaLuta.every((tp) => CLASSES.some((c) => c.habilidades.some((h) => h.tipo === tp))));
}

sec("§2 o que sobra do fim da luta");
{
  t("a luta acabou: o ataque e a defesa saem; a utilidade fica", nomes(oQueSobraDoFimDaLuta([BOLA, RASTREAR, DEFESA])) === "Rastrear");
  t("nada armado: nada", oQueSobraDoFimDaLuta([]).length === 0 && oQueSobraDoFimDaLuta(null).length === 0);
}

sec("§3 a fiação no App");
{
  const app = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("a luta que acaba tira da seleção o que é só de luta (em calou)", /if \(lutaDasArmadasRef\.current && !aberta\) setHabsSel\(\(hs\) => \{ const sobra = oQueSobraDoFimDaLuta\(hs\);/.test(app) && app.includes('calou("a habilidade armada · o fim da luta"') && /\}, \[combate\]\);/.test(app));
  t("o turno das habilidades só usa e cobra o que vale agora; o que espera fica armado", /const armadas = armadasAgora\(\);\s*const doTexto = armadas\.valem\.length \? null : habilidadeDeclarada\(acao, fichaViva\(\) \|\| personagem\);\s*const escolhidas = armadas\.valem\.length \? \[\.\.\.armadas\.valem\] : \(doTexto \? \[doTexto\] : \[\]\); setHabsSel\(armadas\.esperam\);/.test(app));
  t("o despachante só vê habilidade no turno se alguma vale agora", /temHabilidadesSelecionadas: armadasAgora\(\)\.valem\.length > 0/.test(app));
  t("a proposta da frase também (a 2.ª leva)", /s\.ehPortal \|\| armadasAgora\(\)\.valem\.length \|\| s\.temMilagreArmado/.test(app));
  t("o que vale é lido em calou (estourou: nada vale, nada é cobrado)", /const armadasAgora = \(\) => \{\s*try \{ return oQueValeArmado\(habsSel, \{ emCombate: !!combateRef\.current \}\); \} catch \(e\) \{ calou\("a habilidade armada · o que vale", e\); return \{ valem: \[\], esperam: habsSel \|\| \[\] \}; \}/.test(app));
}

console.log(`\n${ok} ok, ${mal} falha(s)`);
if (mal) process.exit(1);
