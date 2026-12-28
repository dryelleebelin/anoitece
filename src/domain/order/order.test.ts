import { describe, expect, it } from "vitest";
import {
  canTransition,
  ORDER_STATUSES,
  parseToken,
  type PaymentSnapshot,
  readPayment,
} from "./order";

describe("canTransition", () => {
  const allowed = ORDER_STATUSES.flatMap((from) =>
    ORDER_STATUSES.filter((to) => canTransition(from, to)).map((to) => `${from} > ${to}`),
  );

  it("só deixa um pedido pendente ser pago, expirar ou ser cancelado", () => {
    expect(allowed).toEqual(["pending > paid", "pending > expired", "pending > canceled"]);
  });
});

describe("readPayment", () => {
  const paid: PaymentSnapshot = {
    status: "complete",
    paymentStatus: "paid",
    amountTotal: 129_000,
    currency: "brl",
    livemode: false,
  };
  const read = (change: Partial<PaymentSnapshot> = {}) =>
    readPayment({ ...paid, ...change }, 129_000);

  it("reconhece pago, em aberto, em processamento e expirado", () => {
    expect(read()).toBe("paid");
    expect(read({ status: "open", paymentStatus: "unpaid" })).toBe("open");
    expect(read({ paymentStatus: "unpaid" })).toBe("processing");
    expect(read({ status: "expired", paymentStatus: "unpaid" })).toBe("expired");
  });

  it.each([
    ["valor diferente", { amountTotal: 1 }],
    ["valor ausente", { amountTotal: null }],
    ["outra moeda", { currency: "usd" }],
    ["pagamento real", { livemode: true }],
    ["situação desconhecida", { status: "nova" }],
  ])("não aceita como pago: %s", (_, change) => {
    expect(read(change)).toBe("mismatch");
  });

  it("não aceita sessão sem cobrança como paga", () => {
    expect(read({ paymentStatus: "no_payment_required" })).toBe("mismatch");
  });
});

describe("parseToken", () => {
  it("só aceita o formato gerado pela loja", () => {
    const token = "a".repeat(32);
    expect(parseToken(token)).toBe(token);
    expect(parseToken("a".repeat(31))).toBeNull();
    expect(parseToken(`${"a".repeat(31)}/`)).toBeNull();
    expect(parseToken(null)).toBeNull();
  });
});
