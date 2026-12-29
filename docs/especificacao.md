# Especificação do Anoitece

Texto aprovado. As seções mantêm a numeração do pedido original.
Mudança de escopo só com aprovação da Dryelle.

## 2. Objetivo e conceito

**O problema:** quem compra uma luminária pela internet não sabe como ela fica acesa, que é justamente o que importa.

**O produto:** uma loja de luminárias de cerâmica em que a página inteira é a sala onde a peça está. A pessoa troca a forma, o esmalte e a temperatura da luz. Quando puxa a cordinha, a luminária acende e anoitece no site inteiro.

**O que o projeto prova:** e-commerce de ponta a ponta, com catálogo, sacola, pagamento em modo de teste e pedido, junto com 3D em tempo real que ajuda a decidir, e não só enfeita.

**Marca fictícia.** Diga isso no rodapé e na página do pedido. Nenhum pagamento real pode acontecer. Use só o nome Anoitece.

**Projetos parecidos, para citar no README:** Lumina X1 (https://github.com/sowndhar-dev/lumina_x1_lamp) configura uma luminária em 3D, e Lamp Portfolio (https://github.com/Tam-Leal/lamp-portfolio) acende pela cordinha. O diferencial aqui é ligar a luz da peça à loja inteira e levar isso até o pedido.

## 3. Design e experiência

**Referência:** o protótipo do anexo. A versão navegável fica em https://claude.ai/artifact/T6h6ScP4iyidofw5nbeR4X#anoitece (link privado, só abre na minha conta; o anexo basta).

**Conceito visual:** cor sólida e luz. Cada esmalte traz a cor da parede, e a luminária é grande, fora do centro, sobre uma mesa. Sem caixas, sem fundo branco de loja.

| Esmalte | Peça | Parede | Tinta (texto) |
|---|---|---|---|
| Manteiga | `#f4c64e` | `#bda6d6` | `#1d1230` |
| Tomate | `#d92f1c` | `#f3b9bd` | `#3a0710` |
| Anil | `#22409c` | `#efc53f` | `#1a1a3c` |
| Leite | `#f2ead9` | `#7f9fd4` | `#0d1736` |

Acesa, a interface sobre a sala passa a `#fff1dd`, e o botão principal a `#ffdca6` com texto `#2a1405`.

**Luz:** de 2200 a 4000 K, com 2700 K de início. A cor vai de `#ff9238` a `#ffd9a8` e a `#e4ecff`.

**Tipografia:** Tenor Sans para nome da peça, títulos e preço, com espaçamento -0,035em. Instrument Sans 400, 500 e 600 para a interface. O nome da peça usa `clamp(58px, 10.6vw, 176px)`, entrelinha 0,88.

**Peças**

| Forma | Preço | Altura × largura | Descrição |
|---|---|---|---|
| Cogumelo | R$ 1.290 | 42 × 46 cm | Cúpula larga e baixa, para iluminar a mesa sem ofuscar quem está sentado. |
| Sino | R$ 1.480 | 48 × 40 cm | Estreita e alta, com um facho concentrado. Boa companhia para leitura. |
| Lua | R$ 1.690 | 38 × 36 cm | Um globo inteiro que se acende por igual, sem direção e sem sombra dura. |

Os perfis torneados de cada forma, a cena, os materiais e as luzes estão no anexo. Use os mesmos números como ponto de partida.

**Telas**
1. **Sala** (`/`): nome enorme à esquerda, peça à direita e uma barra embaixo com forma, esmalte, luz, preço e "Pôr na sacola".
2. **Coleção**, na mesma página: blocos de tamanhos diferentes. Ao passar o mouse ou focar, a peça acende. Clicar leva à combinação.
3. **Oficina**: desenho técnico com cotas, material, lâmpada, peso e prazo.
4. **Peça** (`/luminaria/[forma]`): a mesma sala, com título e dados próprios para busca e compartilhamento.
5. **Sacola** lateral, com quantidade, remoção, total e "Pagar".
6. **Confirmação** (`/confirmar`), pedida em 29/12/2026: antes de sair para a Stripe, a pessoa vê as peças acesas, o resumo, o total e o aviso de demonstração. "Pagar", na sacola, leva a ela.
7. **Pedido** (`/pedido/[token]`): a peça comprada acesa, o resumo e a situação do pagamento.

A combinação fica no endereço (`?esmalte=tomate&luz=3000`), para o link abrir igual.

**Movimento**
- Ao acender, em cerca de 0,6 s: a cordinha desce e volta, a cúpula fica translúcida, a sombra da parede muda, um halo aparece e a interface escurece junto. Este é o momento principal do site. Capriche nele antes de qualquer outra animação.
- Ao trocar a forma, a peça gira para entrar. Ao trocar o esmalte, a parede acompanha em 0,9 s.
- A peça segue o cursor de leve e gira ao arrastar.
- Com movimento reduzido, tudo troca sem animação.

**Defeitos do protótipo que você deve corrigir**
- Só dá para acender clicando no desenho ou mexendo na luz. Crie um botão visível "Acender" e "Apagar", que funcione pelo teclado.
- Em 1280 px, a dica "Puxe a cordinha" é cortada na borda direita.
- A Lua não tem cordinha, então a dica precisa ser outra.
- As fotos da coleção são geradas no navegador a cada visita, o que pesa. Gere os arquivos antes, com um script.
- A sacola some ao recarregar e não tem quantidade.

**Para não parecer template nem feito por IA, evite:**
- rótulos em caixa alta espaçada acima dos títulos, numeração 01/02/03 decorativa e uma palavra do título em outra cor;
- fileiras de cards iguais com a mesma borda e a mesma sombra, vidro fosco, gradiente roxo e brilho neon;
- emoji como ícone, seta em texto de botão, fonte monoespaçada em rótulo e frases de efeito vazias;
- elementos surgindo de baixo para cima em toda seção. O movimento responde a uma ação ou explica uma mudança.

**Responsividade:** desenhe de verdade para 360, 390, 768, 1024, 1280, 1440 e 1920 px. Nada pode alargar a página. Alvos de toque com pelo menos 44 px e campos com texto de 16 px ou mais.

## 4. Funcionalidades e regras

### Cena 3D
- `three` puro, em um módulo isolado com uma interface pequena: `setShape`, `setGlaze`, `setTemperature`, `setLit`, `resize` e `dispose`. O React só chama essas funções.
- Uma única cena e uma única luz com sombra acesa por vez. Densidade de pixels limitada a 1,75. Pare de desenhar quando a sala sair da tela ou a aba ficar escondida, e também quando nada estiver mudando.
- Libere geometrias, materiais e texturas ao trocar de forma e ao sair da página.
- O protótipo usa three 0.169. Ao usar a versão atual, compare a luz com a referência e ajuste as intensidades, porque o resultado pode mudar.

### Imagens prontas
Crie `npm run images`, que abre a cena com o Playwright e gera as 24 imagens (3 formas, 4 esmaltes, acesa e apagada) em WebP ou AVIF, em dois tamanhos. Elas servem para:
- a primeira pintura da página, enquanto o 3D carrega;
- a coleção, a sacola, o pedido e a imagem de compartilhamento;
- a versão sem 3D, quando não há WebGL, quando a pessoa economiza dados ou quando o aparelho fica abaixo de 30 quadros por segundo nos primeiros segundos. Nela, acender troca uma imagem pela outra com transição suave, e a loja inteira continua funcionando.

### Loja
- Catálogo, preços e esmaltes vêm do banco. Preço em centavos inteiros.
- Sacola guardada no banco, ligada a um cookie `httpOnly` aleatório, com validade de 30 dias. Até 5 unidades por peça. Atualização otimista, que volta atrás se o servidor recusar.
- O servidor sempre recalcula o total com os preços do banco. Preço vindo do navegador é ignorado.
- Sacola vazia, peça que saiu do catálogo e preço alterado desde a última visita têm mensagem própria.

### Pagamento em modo de teste
- Stripe Checkout hospedado, em BRL. O aplicativo se recusa a iniciar se a chave não for de teste (`sk_test_` ou, como aprovado em 29/12/2026, a restrita `rk_test_`).
- Fluxo: criar o pedido como `pending`, com cópia dos nomes e preços; abrir a sessão do Checkout com o identificador do pedido; redirecionar; confirmar pelo webhook.
- O webhook lê o corpo bruto e valida a assinatura com `constructEvent`. O pedido só vira `paid` por ele ou por uma consulta do servidor à Stripe, nunca pela página de retorno.
- O mesmo evento pode chegar mais de uma vez, até ao mesmo tempo. Guarde o identificador do evento com restrição de unicidade e faça a confirmação em uma transação.
- Trate cancelamento, sessão expirada, cartão recusado e webhook atrasado. Nesse último, a página do pedido mostra "Confirmando pagamento" e se atualiza.
- Antes de pagar, avise que é uma demonstração e indique o cartão de teste público da Stripe, `4242 4242 4242 4242`.
- Não guarde nome, e-mail nem endereço de quem testar.

**Valores que os testes precisam provar**
- Cogumelo, Sino e Lua, um de cada: R$ 4.460,00. Dois Cogumelos: R$ 2.580,00.
- Alterar o preço na requisição não muda o total.
- O mesmo evento enviado três vezes, inclusive em paralelo, gera um único pedido pago.
- Assinatura inválida responde 400 e não altera nada.
- Mudar o preço no catálogo não muda pedidos antigos.

## 5. Tecnologias

| Escolha | Por quê |
|---|---|
| Next.js 16 (App Router) e React 19 | Páginas prontas para busca, com sacola e pagamento no servidor |
| TypeScript 6.0 estrito | O 7.x ainda não é aceito por `typescript-eslint` e `eslint-config-next` |
| Three.js puro | A cena é uma só e controlada por comandos. React Three Fiber somaria uma camada sem ganho |
| PostgreSQL na Neon, com Drizzle | Pedido e sacola precisam de transação, chaves e unicidade |
| Stripe em modo de teste | É o padrão que o mercado conhece, com webhook de verdade |
| CSS Modules com variáveis | A troca de esmalte é uma troca de variáveis de cor |
| Vitest, Playwright e axe | Regras, compra completa e acessibilidade |
| GitHub Actions e Vercel | Verificação a cada envio e publicação simples |

Conferi versões e compatibilidade em 28/12/2026. Confirme de novo ao instalar e fixe as versões exatas. No Next.js 16, `params`, `cookies` e `headers` são assíncronos, e o antigo `middleware` agora se chama `proxy`. O driver HTTP da Neon não faz transações interativas: use o de WebSocket onde precisar delas.

## 6. Arquitetura e dados

```
src/domain/cart/       totais, limites e testes
src/domain/order/      situações do pedido e transições permitidas
src/scene/             cena 3D, formas, materiais e luz
src/server/db/         esquema, migrações, dados iniciais
src/server/payments/   Stripe e webhook
src/features/          sala, coleção, oficina, sacola, pedido
src/app/               rotas finas, só ligação
scripts/images.ts      gera as imagens prontas
```

- `shapes`: identificador, nome, descrição, preço, medidas e ativo.
- `glazes`: identificador, nome, cor da peça, da parede e da tinta.
- `carts` e `cart_items`: combinação, temperatura e quantidade, sem repetir a mesma combinação.
- `orders` e `order_items`: token público aleatório, situação, total e cópia do que foi comprado.
- `stripe_events`: identificador único do evento e data.

Situações permitidas do pedido: `pending` para `paid`, `expired` ou `canceled`. Nenhuma outra.

## 10. Critérios de conclusão

**Funcionalidade**
- [ ] As 12 combinações de forma e esmalte funcionam acesas e apagadas, por mouse, toque e teclado.
- [ ] A compra completa funciona no endereço público, do primeiro clique ao pedido pago em modo de teste.
- [ ] Recarregar, voltar e abrir em outra aba não perdem a sacola nem a combinação.
- [ ] Webhook repetido, atrasado ou falso não gera pedido errado.
- [ ] Sem WebGL, a pessoa consegue ver a peça acesa e comprar.
- [ ] Está claro que a marca é fictícia e que o pagamento é de teste.

**Desempenho**
- [ ] Lighthouse no celular, no endereço público: desempenho 85+, acessibilidade 100, boas práticas 95+ e SEO 100.
- [ ] A imagem da peça aparece em até 2,5 s, e o 3D carrega depois, sem salto nem piscada.
- [ ] 60 quadros por segundo em computador comum e pelo menos 30 em celular simples. Abaixo disso, a versão com imagens entra sozinha.
- [ ] Trocar de forma 50 vezes não faz a memória crescer sem parar.

**Qualidade visual**
- [ ] Lado a lado com a referência, em 1280 e 390 px, a composição, as cores, as fontes e o ritmo são os mesmos, ou melhores por um motivo que você explicou.
- [ ] Todos os estados têm desenho próprio: vazio, carregando, erro, sucesso, foco, desativado, página não encontrada e erro do servidor.
- [ ] Ícone do site, título, descrição e imagem de compartilhamento próprios.

**Responsividade**
- [ ] Sem rolagem horizontal nem texto cortado em 360, 390, 768, 1024, 1280, 1440 e 1920 px, e com zoom de 200%.

**Acessibilidade (WCAG 2.2 AA)**
- [ ] Tudo funciona só com o teclado, com foco visível e ordem lógica.
- [ ] Zero violação do axe em todas as telas e estados principais.
- [ ] Textos com contraste de 4,5:1, e controles e gráficos com 3:1. Nenhuma informação depende só da cor.
- [ ] Mudanças importantes são anunciadas ao leitor de tela, e `prefers-reduced-motion` é respeitado.

**Código e testes**
- [ ] TypeScript em modo estrito, sem `any` sem justificativa, sem dependência ou código morto e sem aviso no console.
- [ ] Regras de negócio com pelo menos 90% de linhas cobertas, e os valores da seção 4 conferidos em teste.
- [ ] Playwright passa em Chromium, Firefox e WebKit, em tamanho de computador e de celular.
- [ ] GitHub Actions roda tipos, lint, testes e build a cada envio, e está verde.

**Entrega**
- [ ] No ar na Vercel, com o fluxo principal testado no endereço público.
- [ ] README com captura, link, o problema, as decisões técnicas e o que foi descartado, um diagrama simples, como rodar, como testar, limites conhecidos e projetos parecidos. Não diga que a ideia é inédita.
- [ ] Nenhum segredo no histórico do Git.

**Relatório final:** uma tabela com cada critério, a prova (comando, número ou captura) e o que ficou sem verificar. Só diga que está concluído se todos tiverem prova. O teste em celular real é meu: me passe um roteiro de 5 minutos.
