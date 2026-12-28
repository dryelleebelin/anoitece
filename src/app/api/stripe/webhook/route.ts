import { getDatabase } from "@/server/db/client";
import { getPayments } from "@/server/payments/stripe";
import { receiveWebhook } from "@/server/payments/webhook";

export async function POST(request: Request) {
  const status = await receiveWebhook(getDatabase(), getPayments(), {
    // O texto exato, sem interpretar: a assinatura vale para estes bytes.
    body: await request.text(),
    signature: request.headers.get("stripe-signature"),
  });
  return new Response(null, { status });
}
