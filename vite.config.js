import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* O SERVIDOR DE DESENVOLVIMENTO NÃO TEM `/api`.

   `api/narrador.js` e `api/voz.js` são funções da Vercel: existem no deploy
   e não existem no `vite dev`. Sem isto, jogar localmente significa jogar
   sem Mestre — o que esconde justamente os defeitos que só aparecem com a
   IA no meio.

   A saída é o desenvolvimento falar com o `/api` que JÁ ESTÁ NO AR. A
   chave continua onde sempre esteve, na variável de ambiente da Vercel, e
   nunca passa por aqui nem pelo navegador.

   `TAVERNA_API` sobrepõe o endereço quando se quer apontar para outro
   deploy (uma prévia, um branch). */
const API = process.env.TAVERNA_API || "https://taverna-sooty.vercel.app";

/* O SERVIDOR NÃO VIGIA AS PASTAS DE TRABALHO DOS AGENTES.

   Cada agente em worktree ganha uma cópia inteira do projeto em
   `.claude/worktrees/` — dentro da raiz que o `vite dev` vigia. Em
   16/12/2026 eram 73 cópias, e o vigia de arquivos abria todas: o servidor
   da bancada crescia de 0,6 GB para 2,2 GB em três minutos e não parava,
   até o Windows aumentar o arquivo de paginação e zerar o disco (foi isto
   que derrubou as bancadas em 15/12 e as deixava a 10–25 minutos cada).
   Nada em `.claude/` é código do jogo; o servidor não tem por que saber
   quando muda. Vale só para o `vite dev`: o build não lê isto. */
const NAO_VIGIAR = ["**/.claude/**"];

export default defineConfig({
  plugins: [react()],
  server: {
    watch: { ignored: NAO_VIGIAR },
    proxy: {
      "/api": { target: API, changeOrigin: true, secure: true },
    },
  },
});
