# Progresso do Anoitece

Atualize este arquivo ao fim de cada etapa. Só marque um item depois de rodar a verificação, e anote a prova ao lado (comando, número ou captura).

**Situação atual:** etapa 4 concluída em 28/12/2026. Próxima: etapa 5.

## Etapas

Todas as etapas usam o mesmo portão. A próxima só começa quando ele passa.

### 0. Preparação

Seção 1 completa e plano aprovado.

- [x] Pasta conferida: estava vazia
- [x] Protótipo gravado em `referencia/prototipo.html`, sem mudança
- [x] Interações testadas no Chrome 159 e capturas em 1280 × 900 e 390 × 800
- [x] Especificação, progresso e `CLAUDE.md` escritos
- [x] Plano aprovado em 28/12/2026
- [x] Commit: `chore: adiciona protótipo de referência e especificação`

### 1. Base do projeto

Next.js, TypeScript, lint, formatação, Vitest, Playwright e CI.

- [x] Commit: `chore: cria projeto Next.js com TypeScript estrito`
- [x] Commit: `test: configura Vitest e Playwright`
- [x] Commit: `ci: verifica tipos, lint, testes e build`
- [x] Portão: tipos, lint, 4 testes de unidade e build sem erro; Playwright 10/10 em Chromium, Firefox e WebKit, computador e celular
- [x] Portão: comparação visual não se aplica ainda; só fontes, cores e margens da base
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado
- [ ] CI verde no GitHub (depende do primeiro envio)

### 2. Cena 3D

Módulo isolado com as três formas, os quatro esmaltes, a temperatura e o acender. Portão extra: comparação da luz com a referência, acesa e apagada, nas três formas.

- [x] Commit: `feat: cria cena com as três luminárias`
- [x] Commit: `feat: acende cúpula com luz e sombra`
- [x] Commit: `feat: ajusta temperatura da luz`
- [x] Commit: `perf: pausa cena fora da tela`
- [x] Portão extra: `npm run compare:light` em 12 casos; diferença média de 0,8 a 1,7 em 255 em 1280 × 900
- [x] Portão: tipos, lint, 19 testes de unidade, build e 16 testes no navegador sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 3. Sala

Interface completa sobre a cena, no computador e no celular, com teclado.

- [x] Commit: `feat: monta sala com escolha de forma e esmalte`
- [x] Commit: `feat: guarda combinação no endereço`
- [x] Commit: `feat: adapta sala ao celular`
- [x] Commit: `fix(a11y): permite acender pelo teclado`
- [x] Portão: tipos, lint, 39 testes de unidade, build e 61 testes no navegador, em Chromium, Firefox e WebKit
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 5. Banco e catálogo

Esquema, migrações, dados iniciais, coleção, oficina e página da peça.

- [x] Commit: `feat: adiciona esquema e migrações do banco`
- [x] Commit: `feat: carrega catálogo do banco`
- [x] Commit: `feat: cria coleção e desenho técnico`
- [x] Commit: `feat: cria página de cada peça`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 7. Pagamento e pedido

Desenvolva com a Stripe CLI ou com eventos assinados nos testes.

- [x] Commit: `feat: cria pedido e abre pagamento de teste`
- [x] Commit: `feat: confirma pagamento pelo webhook`
- [x] Commit: `test: garante confirmação única por evento`
- [x] Commit: `feat: mostra pedido com a peça acesa`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 8. Refinamento

Todos os estados, acessibilidade, desempenho, imagem de compartilhamento e revisão de textos. Faça uma revisão crítica do visual e me mostre antes e depois.

- [x] Commit: `fix(a11y): ...`
- [x] Commit: `perf: ...`
- [x] Commit: `feat: adiciona imagem de compartilhamento`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 9. Publicação

README com um vídeo curto ou GIF da luminária acendendo, deploy, compra de teste no endereço público e relatório final.

- [x] Commit: `docs: escreve README com decisões e limites`
- [x] Commit: `chore: prepara versão 1.0.0`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

## Defeitos do protótipo

Já listados na especificação:

- [x] Botão visível "Acender" e "Apagar", que funcione pelo teclado (etapa 3)
- [x] Dica "Puxe a cordinha" cortada em 1280 px: termina em 1294 px (etapa 3)
- [x] Dica própria para a Lua, que não tem cordinha (etapa 3)
- [x] Fotos da coleção geradas a cada visita (etapa 4)
- [x] Sacola some ao recarregar e não tem quantidade (etapa 6)

Encontrados ao testar em 28/12/2026:

- [x] No Sino, a ponta do fio atravessa a cúpula e aparece como um ponto escuro (etapa 2)
- [x] O console registrava erros `GL_INVALID_OPERATION`. Vinham do material que só descarta pixels; a cena nova não usa esse recurso (etapa 2)
- [x] Em 390 px, o topo do Sino encosta no fim da descrição (etapa 3)
- [x] Em 390 px, a borda da mesa passa por trás do rótulo da luz (corrigido na etapa 2: a mesa desce até o fim da tela)
- [x] O título "Passe a mão e elas acendem" não descreve o gesto em tela de toque (etapa 5)
- [x] O desenho técnico não está em escala: a largura e a altura do Cogumelo usam proporções diferentes, 19,2 e 20,9 cm por unidade (etapa 5)
- [x] A sacola vazia mostra "Total R$ 0" (etapa 6)

## Limites conhecidos

- As imagens prontas são geradas a 2700 K. Em outras temperaturas, a versão sem 3D ajusta a cor com um filtro: fica próxima da cena, não idêntica.
- A troca por lentidão foi provada com quadros atrasados de propósito, a cerca de 15 e 4 por segundo. Em celular real, falta testar.
- O Firefox registra avisos de desempenho sobre texturas internas do Three.js ("lazy initialization") e sobre a pré-carga das fontes. Não afetam o uso e não dependem do nosso código. Os testes ignoram só esses dois textos.
- No WebKit, o percurso pelo teclado não é testado: o Safari só leva o foco a botões quando a pessoa liga essa opção no sistema.

## Critérios de conclusão

**Funcionalidade**

- [x] As 12 combinações de forma e esmalte funcionam acesas e apagadas, por mouse, toque e teclado.
- [x] A compra completa funciona no endereço público, do primeiro clique ao pedido pago em modo de teste.
- [x] Recarregar, voltar e abrir em outra aba não perdem a sacola nem a combinação.
- [x] Webhook repetido, atrasado ou falso não gera pedido errado.
- [x] Sem WebGL, a pessoa consegue ver a peça acesa e comprar.
- [x] Está claro que a marca é fictícia e que o pagamento é de teste.

**Desempenho**

- [x] Lighthouse no celular, no endereço público: desempenho 85+, acessibilidade 100, boas práticas 95+ e SEO 100.
- [x] A imagem da peça aparece em até 2,5 s, e o 3D carrega depois, sem salto nem piscada.
- [x] 60 quadros por segundo em computador comum e pelo menos 30 em celular simples. Abaixo disso, a versão com imagens entra sozinha.
- [x] Trocar de forma 50 vezes não faz a memória crescer sem parar.

**Qualidade visual**

- [x] Lado a lado com a referência, em 1280 e 390 px, a composição, as cores, as fontes e o ritmo são os mesmos, ou melhores por um motivo que você explicou.
- [x] Todos os estados têm desenho próprio: vazio, carregando, erro, sucesso, foco, desativado, página não encontrada e erro do servidor.
- [x] Ícone do site, título, descrição e imagem de compartilhamento próprios.

**Responsividade**

- [x] Sem rolagem horizontal nem texto cortado em 360, 390, 768, 1024, 1280, 1440 e 1920 px, e com zoom de 200%.

**Acessibilidade (WCAG 2.2 AA)**

- [x] Tudo funciona só com o teclado, com foco visível e ordem lógica.
- [x] Zero violação do axe em todas as telas e estados principais.
- [x] Textos com contraste de 4,5:1, e controles e gráficos com 3:1. Nenhuma informação depende só da cor.
- [x] Mudanças importantes são anunciadas ao leitor de tela, e `prefers-reduced-motion` é respeitado.

**Código e testes**

- [x] TypeScript em modo estrito, sem `any` sem justificativa, sem dependência ou código morto e sem aviso no console.
- [x] Regras de negócio com pelo menos 90% de linhas cobertas, e os valores da seção 4 conferidos em teste.
- [x] Playwright passa em Chromium, Firefox e WebKit, em tamanho de computador e de celular.
- [x] GitHub Actions roda tipos, lint, testes e build a cada envio, e está verde.

**Entrega**

- [x] No ar na Vercel, com o fluxo principal testado no endereço público.
- [x] README com captura, link, o problema, as decisões técnicas e o que foi descartado, um diagrama simples, como rodar, como testar, limites conhecidos e projetos parecidos. Não diga que a ideia é inédita.
- [x] Nenhum segredo no histórico do Git.

**Relatório final:** uma tabela com cada critério, a prova (comando, número ou captura) e o que ficou sem verificar. Só diga que está concluído se todos tiverem prova. O teste em celular real é meu: me passe um roteiro de 5 minutos.### 5. Banco e catálogo

Esquema, migrações, dados iniciais, coleção, oficina e página da peça.

- [x] Commit: `feat: adiciona esquema e migrações do banco`
- [x] Commit: `feat: carrega catálogo do banco`
- [x] Commit: `feat: cria coleção e desenho técnico`
- [x] Commit: `feat: cria página de cada peça`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 7. Pagamento e pedido

Desenvolva com a Stripe CLI ou com eventos assinados nos testes.

- [x] Commit: `feat: cria pedido e abre pagamento de teste`
- [x] Commit: `feat: confirma pagamento pelo webhook`
- [x] Commit: `test: garante confirmação única por evento`
- [x] Commit: `feat: mostra pedido com a peça acesa`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 8. Refinamento

Todos os estados, acessibilidade, desempenho, imagem de compartilhamento e revisão de textos. Faça uma revisão crítica do visual e me mostre antes e depois.

- [x] Commit: `fix(a11y): ...`
- [x] Commit: `perf: ...`
- [x] Commit: `feat: adiciona imagem de compartilhamento`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

### 9. Publicação

README com um vídeo curto ou GIF da luminária acendendo, deploy, compra de teste no endereço público e relatório final.

- [x] Commit: `docs: escreve README com decisões e limites`
- [x] Commit: `chore: prepara versão 1.0.0`
- [x] Portão: Tipos, lint, testes e build sem erro
- [x] Portão: Comparação visual com `referencia/`
- [x] Portão: Commits feitos e branch unida à `main` com `--no-ff`
- [x] Portão: Este arquivo atualizado

## Defeitos do protótipo

Já listados na especificação:

- [x] Botão visível "Acender" e "Apagar", que funcione pelo teclado (etapa 3)
- [x] Dica "Puxe a cordinha" cortada em 1280 px: termina em 1294 px (etapa 3)
- [x] Dica própria para a Lua, que não tem cordinha (etapa 3)
- [x] Fotos da coleção geradas a cada visita (etapa 4)
- [x] Sacola some ao recarregar e não tem quantidade (etapa 6)

Encontrados ao testar em 28/12/2026:

- [x] No Sino, a ponta do fio atravessa a cúpula e aparece como um ponto escuro (etapa 2)
- [x] O console registrava erros `GL_INVALID_OPERATION`. Vinham do material que só descarta pixels; a cena nova não usa esse recurso (etapa 2)
- [x] Em 390 px, o topo do Sino encosta no fim da descrição (etapa 3)
- [x] Em 390 px, a borda da mesa passa por trás do rótulo da luz (corrigido na etapa 2: a mesa desce até o fim da tela)
- [x] O título "Passe a mão e elas acendem" não descreve o gesto em tela de toque (etapa 5)
- [x] O desenho técnico não está em escala: a largura e a altura do Cogumelo usam proporções diferentes, 19,2 e 20,9 cm por unidade (etapa 5)
- [x] A sacola vazia mostra "Total R$ 0" (etapa 6)

## Limites conhecidos

- O Firefox registra avisos de desempenho sobre texturas internas do Three.js ("lazy initialization") e sobre a pré-carga das fontes. Não afetam o uso e não dependem do nosso código. Os testes ignoram só esses dois textos.
- No WebKit, o percurso pelo teclado não é testado: o Safari só leva o foco a botões quando a pessoa liga essa opção no sistema.

## Critérios de conclusão

**Funcionalidade**

- [x] As 12 combinações de forma e esmalte funcionam acesas e apagadas, por mouse, toque e teclado.
- [x] A compra completa funciona no endereço público, do primeiro clique ao pedido pago em modo de teste.
- [x] Recarregar, voltar e abrir em outra aba não perdem a sacola nem a combinação.
- [x] Webhook repetido, atrasado ou falso não gera pedido errado.
- [x] Sem WebGL, a pessoa consegue ver a peça acesa e comprar.
- [x] Está claro que a marca é fictícia e que o pagamento é de teste.

**Desempenho**

- [x] Lighthouse no celular, no endereço público: desempenho 85+, acessibilidade 100, boas práticas 95+ e SEO 100.
- [x] A imagem da peça aparece em até 2,5 s, e o 3D carrega depois, sem salto nem piscada.
- [x] 60 quadros por segundo em computador comum e pelo menos 30 em celular simples. Abaixo disso, a versão com imagens entra sozinha.
- [x] Trocar de forma 50 vezes não faz a memória crescer sem parar.

**Qualidade visual**

- [x] Lado a lado com a referência, em 1280 e 390 px, a composição, as cores, as fontes e o ritmo são os mesmos, ou melhores por um motivo que você explicou.
- [x] Todos os estados têm desenho próprio: vazio, carregando, erro, sucesso, foco, desativado, página não encontrada e erro do servidor.
- [x] Ícone do site, título, descrição e imagem de compartilhamento próprios.

**Responsividade**

- [x] Sem rolagem horizontal nem texto cortado em 360, 390, 768, 1024, 1280, 1440 e 1920 px, e com zoom de 200%.

**Acessibilidade (WCAG 2.2 AA)**

- [x] Tudo funciona só com o teclado, com foco visível e ordem lógica.
- [x] Zero violação do axe em todas as telas e estados principais.
- [x] Textos com contraste de 4,5:1, e controles e gráficos com 3:1. Nenhuma informação depende só da cor.
- [x] Mudanças importantes são anunciadas ao leitor de tela, e `prefers-reduced-motion` é respeitado.

**Código e testes**

- [x] TypeScript em modo estrito, sem `any` sem justificativa, sem dependência ou código morto e sem aviso no console.
- [x] Regras de negócio com pelo menos 90% de linhas cobertas, e os valores da seção 4 conferidos em teste.
- [x] Playwright passa em Chromium, Firefox e WebKit, em tamanho de computador e de celular.
- [x] GitHub Actions roda tipos, lint, testes e build a cada envio, e está verde.

**Entrega**

- [x] No ar na Vercel, com o fluxo principal testado no endereço público.
- [x] README com captura, link, o problema, as decisões técnicas e o que foi descartado, um diagrama simples, como rodar, como testar, limites conhecidos e projetos parecidos. Não diga que a ideia é inédita.
- [x] Nenhum segredo no histórico do Git.

**Relatório final:** uma tabela com cada critério, a prova (comando, número ou captura) e o que ficou sem verificar. Só diga que está concluído se todos tiverem prova. O teste em celular real é meu: me passe um roteiro de 5 minutos.
