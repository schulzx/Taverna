/* A IDENTIDADE DA CAMPANHA (pacote CT2b, etapa 1, 18/12/2026)

   O save não tinha identificador de campanha, e sem ele a folha «Duas
   campanhas» perguntaria sempre (formas.md §«CT» §15). Nasce o campo NOVO e
   ADITIVO `campanhaId`: sorteado do `crypto` quando a campanha nasce, lido
   do save na volta, garantido no retrato (o save antigo ganha o seu na
   primeira gravação). O que se prova aqui:
   · o sorteio: o formato, a fonte (o `crypto` que entra), o lado seguro sem
     `crypto`, e que não é a sorte da casa;
   · o save: o campo está na tabela, o save antigo sem ele abre e volta byte
     a byte igual em todos os outros campos, e o id atravessa a ida e a
     volta, inclusive pelo arquivo exportado;
   · a fiação no App: nasce em `iniciar`, volta em `continuar`, é garantida
     no retrato, tudo dentro de `try/catch`;
   · o que a identidade compra: a mesma campanha uma à frente da outra deixa
     de perguntar. */
import { readFileSync } from "node:fs";
import * as A from "../src/a-conta.js";
import * as E from "../src/estado.js";
import { textoDoArquivo, abrir } from "../src/arquivo.js";

let bons = 0, maus = 0;
const t = (n, c, extra) => { if (c) { bons++; console.log("  ok  " + n); } else { maus++; console.log("  XX  " + n + (extra ? " — " + extra : "")); } };
const sec = (s) => console.log("\n" + s);
const J = JSON.stringify;
const FORMA = /^c-[0-9a-f]{32}$/;

/* um crypto de mentira: devolve os bytes que a suíte quer */
const criptoDe = (byte) => ({ getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = (byte + i) & 255; return a; } });

sec("1 · o sorteio");
{
  const a = A.sortearIdentidadeDaCampanha();
  t("com o crypto do Node, «c-» e 32 hexadecimais", FORMA.test(a), a);
  const muitos = new Set(Array.from({ length: 500 }, () => A.sortearIdentidadeDaCampanha()));
  t("quinhentas campanhas, quinhentos endereços", muitos.size === 500);
  t("o crypto que entra é a fonte (bytes conhecidos, id conhecido)", A.sortearIdentidadeDaCampanha(criptoDe(0)) === "c-000102030405060708090a0b0c0d0e0f");
  t("e o tamanho sai da tabela", A.SORTEIO_DA_IDENTIDADE.bytes === 16 && A.sortearIdentidadeDaCampanha(criptoDe(7)).length === 2 + A.SORTEIO_DA_IDENTIDADE.bytes * 2);
  const semCripto = A.sortearIdentidadeDaCampanha(null);
  t("sem crypto, ainda um endereço de campanha (nunca vazio)", typeof semCripto === "string" && semCripto.startsWith("c-") && semCripto.length > 10 && A.identidadeDaCampanha({ campanhaId: semCripto }) === semCripto);
  const quebrado = A.sortearIdentidadeDaCampanha({ getRandomValues: () => { throw new Error("sem entropia"); } });
  t("crypto que lança: o relógio, sem estourar", quebrado.startsWith("c-") && quebrado.length > 10);
  t("crypto que devolve lixo: o relógio", A.sortearIdentidadeDaCampanha({ getRandomValues: () => "x" }).startsWith("c-"));
  /* não é a sorte da casa: o módulo não importa o dado nem a semente */
  const SRC = readFileSync(new URL("../src/a-conta.js", import.meta.url), "utf8");
  t("o sorteio não sai da sorte da casa (a-conta.js não importa dado nem semente)", !/from "\.\/(dados|semente|sorte|rng|aleatorio)[\w-]*\.js"/.test(SRC));
}

sec("2 · a identidade que o save leva");
{
  const x = A.sortearIdentidadeDaCampanha();
  t("a que existe fica (uma vez dada, é a mesma)", A.identidadeOuNova(x) === x);
  for (const lixo of [null, undefined, "", "c-", "abc", 42, {}, [], "C-123", " c-123"]) {
    const n = A.identidadeOuNova(lixo);
    t(`${J(lixo) === undefined ? "undefined" : J(lixo)}: ganha uma nova`, FORMA.test(n), n);
  }
  t("o id é lido do save só no formato da casa", A.identidadeDaCampanha({ campanhaId: x }) === x && A.identidadeDaCampanha({ campanhaId: 7 }) === "" && A.identidadeDaCampanha(null) === "");
}

sec("3 · o campo na tabela do save");
{
  const c = E.CAMPOS.find((k) => k.campo === "campanhaId");
  t("`campanhaId` está em CAMPOS", !!c);
  t("é texto, do grupo da campanha, padrão null (o save antigo = sem id)", c && c.tipo === "texto" && c.grupo === "campanha" && c.padrao === null);
  t("e o nome é o que a-conta.js lê", A.IDENTIDADE_DA_CAMPANHA.campo === "campanhaId");
}

sec("4 · o save antigo abre, e nenhum outro campo muda");
{
  /* um save de antes do campo: nenhum campanhaId */
  const antigo = { versao: 2, nomeCampanha: "A jornada de Lia", mundo: { nome: "Vale" }, personagem: { nome: "Lia Sombra", nivel: 3, raca: "Elfa", classe: "Ladina" }, mensagens: [{ autor: "mestre", texto: "a chuva" }], historico: [], dia: 4, salvoEm: 1765000000000, campoDoFuturo: { x: 1 } };
  const e = E.estadoDoSave(antigo);
  t("lido, o id é null (o padrão), e nada estoura", e.campanhaId === null);
  const outros = Object.keys(antigo).filter((k) => J(e[k]) !== J(antigo[k]));
  t("todos os outros campos do save antigo saem iguais", outros.length === 0, outros.join(","));
  const volta = E.saveDoEstado(e);
  const perdeu = Object.keys(antigo).filter((k) => J(volta[k]) !== J(antigo[k]));
  t("regravado sem id, nenhum campo que existe muda", perdeu.length === 0, perdeu.join(","));
  /* a primeira gravação com o App: o retrato põe o id; o resto é o mesmo */
  const comId = E.saveDoEstado({ ...e, campanhaId: A.identidadeOuNova(e.campanhaId) });
  const mudou = Object.keys(antigo).filter((k) => J(comId[k]) !== J(antigo[k]));
  t("a primeira gravação só ACRESCENTA o id", FORMA.test(comId.campanhaId) && mudou.length === 0, mudou.join(","));
  /* a versão antiga do jogo ignora o campo: para ela é «um campo que a tabela não conhece» */
  const semOCampo = E.CAMPOS.filter((k) => k.campo !== "campanhaId");
  t("a versão antiga (a tabela sem o campo) deixa o id atravessar intacto", (() => {
    const nomes = new Set(semOCampo.map((k) => k.campo));
    const atravessa = Object.keys(comId).filter((k) => k !== "versao" && !nomes.has(k));
    return atravessa.includes("campanhaId");
  })());
  t("o id é o mesmo em todas as gravações seguintes", A.identidadeOuNova(comId.campanhaId) === comId.campanhaId);
}

sec("5 · o id viaja no arquivo exportado");
{
  const id = A.sortearIdentidadeDaCampanha();
  const sv = { versao: 2, nomeCampanha: "A jornada de Rui", personagem: { nome: "Rui", nivel: 2 }, mundo: { nome: "Serra" }, campanhaId: id, salvoEm: 1765000000000 };
  const texto = textoDoArquivo(sv, { versao: "v-teste", leva: "x", agora: 1765000000000 });
  const lido = abrir(texto);
  const de = lido && (lido.sv || lido.save || lido.estado || null);
  t("exportado e reaberto, o arquivo traz o mesmo id", !!de && de.campanhaId === id, J(Object.keys(lido || {})));
}

sec("6 · o que a identidade compra: a mesma campanha não pergunta");
{
  const id = A.sortearIdentidadeDaCampanha();
  const lado = (extra) => ({ nomeCampanha: "A jornada de Ana", personagem: { nome: "Ana", nivel: 4, raca: "Humana", classe: "Guerreira" }, dia: 3, salvoEm: 100, ...extra });
  const v = A.vereditoDasDuas({ aparelho: lado({ campanhaId: id, dia: 9, salvoEm: 900 }), conta: lado({ campanhaId: id }) });
  t("mesmo id, uma à frente: «mesma», a do aparelho vale, ninguém é perguntado", v.caso === "mesma" && v.adiantada === "aparelho" && v.pergunta === false);
  const homonimas = A.vereditoDasDuas({ aparelho: lado({ campanhaId: A.sortearIdentidadeDaCampanha(), salvoEm: 900 }), conta: lado({ campanhaId: A.sortearIdentidadeDaCampanha() }) });
  t("o mesmo nome com ids diferentes: «duas» (o homônimo não apaga ninguém)", homonimas.caso === "duas" && homonimas.pergunta === true);
  const umSem = A.vereditoDasDuas({ aparelho: lado({ salvoEm: 900 }), conta: lado({ campanhaId: id }) });
  t("um lado sem id (o save antigo que ainda não gravou): pergunta", umSem.caso === "duas");
}

sec("7 · a fiação no App");
{
  const APP = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  t("o App importa a identidade de a-conta.js", /import \{ identidadeOuNova, identidadeDaCampanha \} from "\.\/a-conta\.js";/.test(APP));
  t("o retrato grava `campanhaId` pela identidade garantida", /campanhaId: aIdentidadeDaCampanha\(\),/.test(APP));
  t("e a garantia mora num try/catch com calou", /const aIdentidadeDaCampanha = \(\) => \{ try \{ campanhaIdRef\.current = identidadeOuNova\(campanhaIdRef\.current\); \} catch \(e\) \{ calou\(/.test(APP));
  const iIni = APP.indexOf("const iniciar = (pers) => {"), iIniFim = APP.indexOf("const continuar = (comResumo", iIni);
  t("a campanha nova sorteia o seu id em `iniciar`", iIni > 0 && /campanhaIdRef\.current = identidadeOuNova\(null\)/.test(APP.slice(iIni, iIniFim)));
  const iCont = APP.indexOf("const continuar = (comResumo");
  const CONT = APP.slice(iCont, APP.indexOf("\n  };", iCont));
  t("a volta lê o id do save em `continuar` (e o lixo vira null)", /campanhaIdRef\.current = identidadeDaCampanha\(sv\) \|\| null/.test(CONT));
}

console.log(`\na identidade da campanha: ${bons} passaram, ${maus} falharam`);
process.exit(maus ? 1 : 0);
