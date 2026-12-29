# Anoitece

Loja fictícia de luminárias em que acender a peça faz anoitecer no site inteiro. Projeto de portfólio, com pagamento só em modo de teste.

**Ao começar uma sessão nova, ou depois de resumir a conversa, leia `docs/especificacao.md` e `docs/progresso.md` antes de qualquer outra coisa.** A especificação está aprovada: não reabra decisões.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm run typecheck`, `npm run lint`, `npm run format:check`: verificações estáticas
- `npm run test:coverage`: testes de unidade, com mínimo de 90% de linhas em `src/domain`
- `docker compose up -d --wait` e `npm run db:setup`: banco local com migrações e catálogo. Precisa do `.env.local`, com os nomes de `.env.example`
- `npm run test:db`: testes contra o PostgreSQL de `TEST_DATABASE_URL`, que é recriado a cada execução
- `npm run db:generate -- --name nome`: gera a migração depois de mudar `src/server/db/schema.ts`
- `npm run build` e depois `npm run test:e2e`: testes no navegador, contra o build de produção e o simulador da Stripe de `tests/stripe`. Com menos memória ou na bateria, use `-- --workers=3`
- `npm run compare:light [largura] [altura]`: compara a cena com o protótipo e grava os pares em `test-results/luz`
- `npm run images`: refaz as imagens prontas em `public/images` e o `favicon.ico`. Rode depois de mudar a cena, as formas ou os esmaltes
- Documentação da versão instalada do Next.js: `node_modules/next/dist/docs/`

## Como trabalhar

- Siga as etapas de `docs/progresso.md` em ordem. Cada uma só termina com tipos, lint, testes e build sem erro, comparação visual com `referencia/`, commits feitos e progresso atualizado.
- Pare e pergunte antes de criar conta, gastar dinheiro, fazer o primeiro envio ao GitHub, colocar no ar ou mudar o escopo.
- Consulte a documentação da versão instalada antes de usar uma biblioteca.
- Em regra de negócio, escreva o teste primeiro. Nunca apague, pule ou enfraqueça um teste para passar.
- Só diga que funciona o que você rodou. Se não testou, diga.
- Nada de `TODO`, texto "em breve", botão sem função ou dado inventado mostrado como real.

## Código

- Interface, documentação e commits em português do Brasil. Nomes no código em inglês.
- TypeScript estrito, sem `any` sem justificativa. Preço sempre em centavos inteiros.
- O total é calculado no servidor com os preços do banco. O pedido só vira `paid` pelo webhook ou por consulta à Stripe.
- A cena 3D fica isolada em `src/scene/`. O React só chama a interface dela. Ela abre no primeiro gesto da pessoa: antes disso, a tela mostra a imagem pronta, igual à cena parada.
- Não altere `referencia/`: é a base de comparação.

## Git

- Uma branch curta por etapa, unida à `main` com `--no-ff` depois do portão.
- Conventional Commits em português, no presente, com uma mudança por commit. O teste vai junto da regra que ele prova.
- Veja o `git diff` antes de cada commit. Nenhuma chave, senha ou `.env`: só `.env.example`, com os nomes.
- Use a identidade do Git já configurada. Não reescreva histórico já enviado.
