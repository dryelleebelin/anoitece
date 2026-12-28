export const ORDER_STATUSES = ["pending", "paid", "expired", "canceled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Um pedido só sai de pendente, e uma vez só. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return from === "pending" && to !== "pending";
}

/** O que importa de uma sessão do Checkout. Nada sobre quem pagou passa daqui. */
export type PaymentSnapshot = {
  status: string | null;
  paymentStatus: string;
  amountTotal: number | null;
  currency: string | null;
  livemode: boolean;
};

export type PaymentReading = "paid" | "open" | "processing" | "expired" | "mismatch";

export function readPayment(session: PaymentSnapshot, totalCents: number): PaymentReading {
  if (session.livemode) return "mismatch";
  if (session.status === "expired") return "expired";
  if (session.status === "open") return "open";
  if (session.paymentStatus === "unpaid") return "processing";
  const matches =
    session.status === "complete" &&
    session.paymentStatus === "paid" &&
    session.amountTotal === totalCents &&
    session.currency === "brl";
  return matches ? "paid" : "mismatch";
}

/** 24 bytes aleatórios em base64url. */
const TOKEN = /^[\w-]{32}$/;

export function parseToken(value: unknown): string | null {
  return typeof value === "string" && TOKEN.test(value) ? value : null;
}
