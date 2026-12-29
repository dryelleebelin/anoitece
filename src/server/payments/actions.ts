"use server";

import { headers } from "next/headers";
import { parseToken } from "@/domain/order/order";
import { readCartId } from "@/server/cart/session";
import { getDatabase } from "@/server/db/client";
import {
  cancelOrder,
  checkOrder,
  type CheckoutResult,
  type PaymentState,
  startCheckout,
} from "./checkout";
import { getPayments } from "./stripe";

/** Recebe o que a pessoa conferiu, no formato de `reviewKey`. */
export async function pay(reviewed: unknown): Promise<CheckoutResult> {
  const cartId = await readCartId();
  if (!cartId) return { error: "empty" };
  // O Next.js já recusou o pedido se a origem não fosse a do próprio site.
  const origin = (await headers()).get("origin");
  if (!origin) return { error: "payment" };
  return startCheckout(getDatabase(), getPayments().stripe, cartId, String(reviewed), origin);
}

export async function checkPayment(value: unknown): Promise<PaymentState | null> {
  const token = parseToken(value);
  return token ? checkOrder(getDatabase(), getPayments().stripe, token) : null;
}

export async function cancelPayment(value: unknown): Promise<PaymentState | null> {
  const token = parseToken(value);
  if (!token) return null;
  await cancelOrder(getDatabase(), getPayments().stripe, token);
  return checkOrder(getDatabase(), getPayments().stripe, token);
}
