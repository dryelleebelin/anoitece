# Anoitece

Loja de luminárias de cerâmica em que acender a peça faz anoitecer no site inteiro.

![A luminária acende e a página inteira escurece junto](docs/anoitece.gif)

A marca é fictícia, criada como projeto de portfólio. O pagamento só funciona em modo de teste: nada é cobrado nem enviado.

## O problema

Quem compra uma luminária pela internet não sabe como ela fica acesa, que é justamente o que importa. Aqui a página é a sala onde a peça está. A pessoa troca a forma, o esmalte e a temperatura da luz, puxa a cordinha e vê o resultado antes de comprar.

O que dá para fazer:

- combinar 3 formas, 4 esmaltes e luz de 2200 a 4000 K, com a combinação guardada no endereço;
- acender por clique, toque ou teclado, em 3D ou, em aparelhos sem WebGL, com imagens prontas;
- guardar peças em uma sacola que continua lá ao recarregar ou abrir outra aba;
- pagar com o cartão de teste da Stripe e acompanhar o pedido até ser confirmado.

## Como funciona

```mermaid
flowchart LR
  subgraph Navegador
    Sala[Sala em React] -->|setShape, setLit...| Cena[Cena em Three.js]
    Sala -.->|sem WebGL| Imagens[Imagens prontas]
    Sala --> Sacola
  end
  Sacola -->|Server Actions| Servidor[Next.js]
  Servidor --> Banco[(PostgreSQL)]
  Servidor -->|abre a sessão| Stripe
  Navegador -->|paga| Stripe
  Stripe -->|webhook assinado| Servidor
```

| Pasta          | O que tem                                               |
| -------------- | ------------------------------------------------------- |
| `src/domain`   | Regras puras de sacola, pedido e combinação, com testes |
| `src/scene`    | Cena 3D, isolada do React                               |
| `src/server`   | Banco, sacola, pedidos e Stripe                         |
| `src/features` | Sala, coleção, oficina, sacola e pedido                 |
| `src/app`      | Rotas finas, só ligação                                 |
| `scripts`      | Geração das imagens e comparação da luz                 |

## Decisões técnicas

**Three.js puro, sem React Three Fiber.** A cena é uma só e recebe comandos. O React conhece seis funções (`setShape`, `setGlaze`, `setTemperature`, `setLit`, `resize` e `dispose`) e nada mais. Ela só desenha quando algo muda e para fora da tela.

**O 3D abre no primeiro gesto.** Criar o contexto WebGL e compilar os shaders ocupa um celular simples por quase um segundo. A primeira pintura é uma imagem gerada pela própria cena, igual à cena parada. Quem só olha não paga pelo 3D.

**As imagens prontas saem da mesma cena.** `npm run images` abre a cena com o Playwright e grava as 24 combinações. Elas servem à primeira pintura, à coleção, à sacola, ao pedido, ao compartilhamento e a quem não tem WebGL. Se o aparelho não chega a 30 quadros por segundo, a loja troca para elas sozinha.

**O navegador não diz o preço.** A sacola guarda só a combinação e a quantidade. O total sai dos preços do banco, em centavos inteiros, e o pedido copia nomes e preços: mudar o catálogo não muda pedidos antigos.

**Só a Stripe confirma um pagamento.** O pedido vira `paid` pelo webhook ou por uma consulta do servidor, nunca pela página de retorno. O webhook valida a assinatura sobre o corpo bruto. O identificador do evento é único no banco, e a confirmação trava o pedido em uma transação: o mesmo evento repetido, mesmo em paralelo, gera um só pedido pago.

**A loja não inicia com chave real.** Se a chave não começa com `sk_test_` ou `rk_test_` (a restrita, com menos permissões), o processo encerra.

**A pessoa paga o que conferiu.** A tela de confirmação envia de volta o que mostrou, só para comparar. Se a sacola ou um preço mudou, a cobrança não abre e o resumo é atualizado. O valor cobrado vem sempre do banco.

**Uma fila de envios na sacola.** Pagar logo depois de mudar a quantidade poderia cobrar a sacola antiga. As mudanças saem uma por vez, e a confirmação espera a última.

**Contraste medido na tela.** O axe não avalia texto sobre imagem. Um teste lê os pixels atrás de cada texto da sala, acesa e apagada, e exige o mínimo da WCAG AA.

### O que foi descartado

- **React Three Fiber:** mais uma camada, sem ganho para uma cena única.
- **Gerar as fotos da coleção no navegador**, como fazia o protótipo: pesava em toda visita.
- **Driver HTTP da Neon:** não faz transações interativas. O projeto usa o `pg` em tudo, o mesmo dos testes locais.
- **TypeScript 7 e ESLint 10:** plugins usados pelo projeto ainda não os aceitavam em dezembro de 2026.
- **Tela de carregamento por rota:** com ela, um endereço inexistente responderia 200 em vez de 404.

## Como rodar

Precisa do Node.js 24, do Docker e de uma conta na Stripe em modo de teste.

```bash
npm ci
cp .env.example .env.local   # preencha com as suas chaves de teste
docker compose up -d --wait
npm run db:setup
npm run dev
```

Para receber as confirmações de pagamento nesta máquina, use a Stripe CLI e copie para o `.env.local` o segredo que ela mostrar:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Na página da Stripe, use o cartão `4242 4242 4242 4242`, com qualquer validade futura e qualquer código.

Para colocar no ar, siga [docs/publicacao.md](docs/publicacao.md).

## Como testar

| Comando                 | O que verifica                                                            |
| ----------------------- | ------------------------------------------------------------------------- |
| `npm run typecheck`     | Tipos, em modo estrito                                                    |
| `npm run lint`          | ESLint, sem nenhum aviso                                                  |
| `npm run test:coverage` | Regras de negócio, com mínimo de 90% das linhas                           |
| `npm run test:db`       | Sacola, pedido e webhook contra um PostgreSQL de verdade                  |
| `npm run test:e2e`      | Compra completa em Chromium, Firefox e WebKit, no computador e no celular |
| `npm run compare:light` | Luz da cena contra o protótipo de referência                              |

Os testes no navegador usam o build de produção (`npm run build`) e um simulador local da Stripe, que assina os eventos como a original. Não precisam de chave nem de internet.

## Limites conhecidos

- Os testes automáticos usam o simulador, e não a Stripe.
- O Lighthouse não interage com a página, então a nota dele não inclui a abertura do 3D.
- A temperatura muda a cor da cena em 3D. Na versão com imagens, a mudança é um filtro, uma aproximação.
- O desenho foi feito para telas a partir de 320 px de largura.
- Não há painel, frete, estoque, cupom, conta de cliente nem envio de e-mail.

## Projetos parecidos

- [Lumina X1](https://github.com/sowndhar-dev/lumina_x1_lamp) configura uma luminária em 3D.
- [Lamp Portfolio](https://github.com/Tam-Leal/lamp-portfolio) acende uma luminária pela cordinha.

A diferença aqui é ligar a luz da peça à loja inteira e levar a combinação até o pedido.
