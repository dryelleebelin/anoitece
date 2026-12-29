# Como publicar

GitHub guarda o código, Neon guarda o banco e Vercel mostra o site. A ordem importa: cada passo usa algo do anterior. Os planos gratuitos bastam. Se alguma tela pedir cartão, pare.

Nenhuma chave, senha ou endereço de banco vai para o repositório, para o chat ou para uma captura de tela.

Os nomes dos botões vêm da documentação de cada serviço, lida em 29/12/2026, e podem mudar.

## 1. GitHub

1. Abra <https://github.com/new>.
2. Nome: `anoitece`. Visibilidade: **Public**, para aparecer no portfólio.
3. Deixe desmarcados README, `.gitignore` e licença: o repositório precisa nascer vazio.
4. Crie e copie o endereço, que termina em `.git`.

Depois, nesta máquina, com o endereço no lugar de `ENDERECO`:

```bash
git remote add origin ENDERECO
git push -u origin main
```

No primeiro envio, o Git abre o navegador para entrar no GitHub. Só a `main` é enviada. Na aba **Actions**, as verificações precisam terminar verdes antes de seguir.

## 2. Neon

1. Crie a conta em <https://console.neon.tech/signup>.
2. Clique em **New Project** e preencha:
   - **Project name:** `anoitece`
   - **Postgres version:** 17, a mesma dos testes
   - **Region:** AWS South America (São Paulo). Não dá para trocar depois.
3. Clique em **Connect**. A janela mostra o endereço do banco, que contém a senha. São dois:

| Endereço                      | Para que serve                       | Onde colar                         |
| ----------------------------- | ------------------------------------ | ---------------------------------- |
| Direto, sem `-pooler` no nome | Criar as tabelas e gravar o catálogo | `.env.producao`, nesta máquina     |
| Com `-pooler` no nome         | O site no ar                         | Variável `DATABASE_URL`, na Vercel |

O `.env.producao` tem uma linha só, `DATABASE_URL=`, seguida do endereço direto. O Git ignora esse arquivo. Com ele preenchido:

```bash
npx tsx --env-file=.env.producao scripts/db-setup.ts
```

Deve responder "Banco pronto: migrações aplicadas e catálogo gravado."

## 3. Chave da Stripe para o site

Use uma chave só para o site, separada da chave desta máquina: se uma vazar, dá para cancelar sem parar a outra.

1. Na área restrita (sandbox) da Stripe, abra **Chaves de API** e crie uma chave secreta.
2. Escolha o uso pela própria integração e **Acesso total (exceto operações sensíveis)**. Nome: `Anoitece Vercel`.
3. Ela precisa começar com `rk_test_` ou `sk_test_`. O site não funciona com chave real.

## 4. Vercel

1. Crie a conta em <https://vercel.com/signup> entrando com o GitHub, no plano **Hobby**.
2. Clique em **New Project** e escolha o repositório `anoitece`. Se ele não aparecer, libere o acesso em **Adjust GitHub App Permissions**.
3. Não mude as opções de build: a Vercel reconhece o Next.js, e o `vercel.json` já escolhe São Paulo.
4. Antes do primeiro deploy, abra **Environment Variables** e preencha:

| Nome                    | Valor                                                    |
| ----------------------- | -------------------------------------------------------- |
| `DATABASE_URL`          | Endereço da Neon com `-pooler`                           |
| `STRIPE_SECRET_KEY`     | Chave do passo 3                                         |
| `STRIPE_WEBHOOK_SECRET` | `whsec_provisorio`, até o passo 5 dar o valor de verdade |

5. Clique em **Deploy** e copie o endereço público, que termina em `.vercel.app`.
6. Nas configurações do projeto, em **Environment Variables**, confira se **Enable access to System Environment Variables** está ligado. É de lá que saem os endereços das imagens de compartilhamento.
7. Ainda nas configurações, restrinja as três variáveis ao ambiente **Production**, para uma prévia nunca mexer no banco do site.

## 5. Aviso de pagamento da Stripe

1. Na mesma área restrita, abra <https://dashboard.stripe.com/webhooks> e clique em **Criar um destino de evento**.
2. Escolha **Sua conta**, o formato **Snapshot** e a versão `2026-12-16.endive`, a mesma da biblioteca do projeto.
3. Marque só estes eventos:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
4. Escolha **Endpoint de webhook** e informe o endereço público seguido de `/api/stripe/webhook`.
5. Clique em **Revelar segredo**, copie o valor que começa com `whsec_` e troque o provisório na Vercel.
6. Na Vercel, em **Deployments**, abra o menu do último deploy e clique em **Redeploy**. Sem isso, a troca não vale.

## 6. Conferência no endereço público

- [ ] Comprar com o cartão `4242 4242 4242 4242` e chegar a "Pedido pago".
- [ ] Pagar e fechar a aba antes de voltar à loja: o pedido fica pago mesmo assim, pelo aviso da Stripe.
- [ ] Na Stripe, o destino de evento mostra as entregas com resposta 200.
- [ ] Lighthouse no celular: desempenho 85+, acessibilidade 100, boas práticas 95+ e SEO 100.
- [ ] [Roteiro de 5 minutos](teste-no-celular.md) em um celular simples.
- [ ] Endereço público no README, versão 1.0.0 e marca `v1.0.0` no Git.

## Limites dos planos gratuitos

- A Neon suspende o banco depois de 5 minutos sem uso. A primeira visita depois disso demora um pouco mais.
- Ao passar do limite do mês, a Neon e a Vercel pausam o serviço até ele renovar.
