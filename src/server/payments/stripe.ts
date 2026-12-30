import Stripe from "stripe";
import type { PaymentSnapshot } from "@/domain/order/order";
import type { Order } from "@/server/order/orders";
import { type PaymentConfig, readPaymentConfig } from "./config";

/** O mínimo da Stripe é 30 minutos. Uma hora dá folga sem prender o pedido. */
const SESSION_MINUTES = 60;

export function createStripe({ secretKey, simulator }: PaymentConfig) {
  return new Stripe(secretKey, { timeout: 10_000, maxNetworkRetries: 1, ...simulator });
}

let shared: { stripe: Stripe; webhookSecret: string } | undefined;

export function getPayments() {
  if (!shared) {
    const config = readPaymentConfig(process.env);
    shared = { stripe: createStripe(config), webhookSecret: config.webhookSecret };
  }
  return shared;
}

export function snapshot(session: Stripe.Checkout.Session): PaymentSnapshot {
  return {
    status: session.status,
    paymentStatus: session.payment_status,
    amountTotal: session.amount_total,
    currency: session.currency,
    livemode: session.livemode,
  };
}

/** Abre a página de pagamento com os nomes e preços copiados para o pedido. */
export function openSession(stripe: Stripe, order: Order, origin: string) {
  const orderUrl = `${origin}/pedido/${order.token}`;
  return stripe.checkout.sessions.create(
    {
      mode: "payment",
      allowed_payment_method_types: ["card"],
      locale: "pt-BR",
      client_reference_id: order.id,
      line_items: order.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "brl",
          unit_amount: item.unitPriceCents,
          product_data: {
            name: `${item.shapeName}, esmalte ${item.glazeName.toLowerCase()}`,
            description: `Luz de ${item.kelvin} K. Marca fictícia: nada será cobrado nem enviado.`,
          },
        },
      })),
      // Fica junto do botão: é ali que a pessoa digita o cartão.
      custom_text: {
        submit: {
          message:
            "**Pagamento de teste: nada será cobrado.** Não use um cartão de verdade. Use o número 4242 4242 4242 4242.",
        },
      },
      expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
      // As duas voltas dão na mesma página, que pergunta à Stripe o que aconteceu.
      success_url: orderUrl,
      cancel_url: orderUrl,
    },
    { idempotencyKey: order.id },
  );
}
