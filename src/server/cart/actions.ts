"use server";

import type { CartLine } from "@/domain/cart/cart";
import { parseItemId, parseNewItem, parseQuantity } from "@/domain/cart/input";
import { getDatabase } from "@/server/db/client";
import { addItem, type CartError, loadCart, removeItem, setQuantity } from "./cart";
import { readCartId, writeCartId } from "./session";

/** Toda resposta traz a sacola inteira, como está no banco. */
export type CartResponse = { lines: CartLine[]; error?: CartError | "invalid" };

async function respond(
  cartId: string | null,
  error?: CartResponse["error"],
): Promise<CartResponse> {
  const lines = cartId ? await loadCart(getDatabase(), cartId) : [];
  return error ? { lines, error } : { lines };
}

export async function readCart(): Promise<CartResponse> {
  return respond(await readCartId());
}

export async function addToCart(input: unknown): Promise<CartResponse> {
  const cartId = await readCartId();
  const item = parseNewItem(input);
  if (!item) return respond(cartId, "invalid");
  const result = await addItem(getDatabase(), cartId, item);
  if (result.cartId) await writeCartId(result.cartId);
  return respond(result.cartId, result.error);
}

export async function changeQuantity(id: unknown, value: unknown): Promise<CartResponse> {
  const cartId = await readCartId();
  const itemId = parseItemId(id);
  const quantity = parseQuantity(value);
  if (!cartId || !itemId || !quantity) return respond(cartId, "invalid");
  const { error } = await setQuantity(getDatabase(), cartId, itemId, quantity);
  return respond(cartId, error);
}

export async function removeFromCart(id: unknown): Promise<CartResponse> {
  const cartId = await readCartId();
  const itemId = parseItemId(id);
  if (!cartId || !itemId) return respond(cartId, "invalid");
  const { error } = await removeItem(getDatabase(), cartId, itemId);
  return respond(cartId, error);
}
