import { cookies, headers } from "next/headers";
import { CART_DAYS } from "@/domain/cart/cart";
import { parseItemId } from "@/domain/cart/input";
import { getDatabase } from "@/server/db/client";
import { loadCart } from "./cart";

const COOKIE = "anoitece-sacola";

/** Identificador da sacola de quem visita. Valor adulterado conta como ausente. */
export async function readCartId(): Promise<string | null> {
  return parseItemId((await cookies()).get(COOKIE)?.value);
}

export async function writeCartId(id: string) {
  const [store, requestHeaders] = await Promise.all([cookies(), headers()]);
  store.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    // Em http://localhost, o Safari descarta cookie marcado como seguro.
    secure: requestHeaders.get("x-forwarded-proto") === "https",
    maxAge: CART_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

/** Vem junto com a página: a sacola já aparece certa na primeira pintura. */
export async function loadVisitorCart() {
  const cartId = await readCartId();
  return cartId ? loadCart(getDatabase(), cartId) : [];
}
