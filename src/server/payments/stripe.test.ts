import type Stripe from "stripe";
import { expect, test, vi } from "vitest";
import type { Order } from "@/server/order/orders";
import { openSession } from "./stripe";

test("a página da Stripe avisa, junto do botão, que nada será cobrado", async () => {
  const create = vi.fn<Stripe["checkout"]["sessions"]["create"]>();
  const stripe = { checkout: { sessions: { create } } } as unknown as Stripe;
  const order = { id: "pedido", token: "token", items: [] } as unknown as Order;

  await openSession(stripe, order, "http://localhost");

  const message = create.mock.calls[0]?.[0]?.custom_text?.submit;
  expect(message).toEqual({
    message:
      "**Pagamento de teste: nada será cobrado.** Não use um cartão de verdade. Use o número 4242 4242 4242 4242.",
  });
});
