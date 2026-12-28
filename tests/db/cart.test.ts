import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { MAX_LINES, MAX_QUANTITY, summarize } from "@/domain/cart/cart";
import { addItem, loadCart, removeItem, setQuantity } from "@/server/cart/cart";
import { cartItems, carts, shapes } from "@/server/db/schema";
import { testDatabase } from "./database";

const db = testDatabase();
const cogumelo = { shape: "cogumelo", glaze: "manteiga", kelvin: 2700 };

async function cartWith(...items: (typeof cogumelo)[]) {
  let cartId: string | null = null;
  for (const item of items) ({ cartId } = await addItem(db, cartId, item));
  if (!cartId) throw new Error("Sacola não criada");
  return cartId;
}

describe("sacola no banco", () => {
  it("cria a sacola na primeira peça, com validade de 30 dias", async () => {
    const cartId = await cartWith(cogumelo);
    const [cart] = await db.select().from(carts).where(eq(carts.id, cartId));
    const days = ((cart?.expiresAt.getTime() ?? 0) - Date.now()) / 86_400_000;
    expect(days).toBeCloseTo(30, 2);
  });

  it("um de cada soma R$ 4.460,00 com os preços do banco", async () => {
    const cartId = await cartWith(
      cogumelo,
      { ...cogumelo, shape: "sino" },
      { ...cogumelo, shape: "lua" },
    );
    expect(summarize(await loadCart(db, cartId))).toEqual({ count: 3, totalCents: 446_000 });
  });

  it("repetir a combinação soma na mesma linha", async () => {
    const cartId = await cartWith(cogumelo, cogumelo);
    const lines = await loadCart(db, cartId);
    expect(lines).toHaveLength(1);
    expect(summarize(lines).totalCents).toBe(258_000);
  });

  it("cliques simultâneos não perdem nem passam do limite", async () => {
    const cartId = await cartWith(cogumelo);
    const results = await Promise.all(
      Array.from({ length: 8 }, () => addItem(db, cartId, cogumelo)),
    );
    expect(results.filter(({ error }) => error === "limit")).toHaveLength(4);
    expect(await loadCart(db, cartId)).toMatchObject([{ quantity: MAX_QUANTITY }]);
  });

  it("limita as combinações diferentes", async () => {
    const items = Array.from({ length: MAX_LINES }, (_, index) => ({
      ...cogumelo,
      shape: index % 2 ? "sino" : "lua",
      kelvin: 2200 + Math.floor(index / 2) * 100,
    }));
    const cartId = await cartWith(...items);
    expect(await addItem(db, cartId, cogumelo)).toEqual({ cartId, error: "full" });
    expect(await loadCart(db, cartId)).toHaveLength(MAX_LINES);
  });

  it("recusa peça ou esmalte que não existe, sem criar sacola", async () => {
    expect(await addItem(db, null, { ...cogumelo, shape: "cubo" })).toEqual({
      cartId: null,
      error: "unavailable",
    });
    expect((await addItem(db, null, { ...cogumelo, glaze: "rosa" })).error).toBe("unavailable");
    expect(await db.$count(carts)).toBe(0);
  });

  it("peça que saiu do catálogo continua na sacola, marcada, e fora do total", async () => {
    const cartId = await cartWith(cogumelo, { ...cogumelo, shape: "sino" });
    await db.update(shapes).set({ active: false }).where(eq(shapes.id, "sino"));
    const lines = await loadCart(db, cartId);
    expect(lines.map(({ available }) => available)).toEqual([true, false]);
    expect(summarize(lines).totalCents).toBe(129_000);
    expect((await addItem(db, cartId, { ...cogumelo, shape: "sino" })).error).toBe("unavailable");
  });

  it("preço alterado no catálogo vale na hora e guarda o que a pessoa viu", async () => {
    const cartId = await cartWith(cogumelo);
    await db.update(shapes).set({ priceCents: 135_000 }).where(eq(shapes.id, "cogumelo"));
    const lines = await loadCart(db, cartId);
    expect(lines).toMatchObject([{ unitPriceCents: 135_000, seenPriceCents: 129_000 }]);
    expect(summarize(lines).totalCents).toBe(135_000);
  });

  it("ninguém muda nem apaga a sacola de outra pessoa", async () => {
    const mine = await cartWith(cogumelo);
    const other = await cartWith({ ...cogumelo, shape: "lua" });
    const [line] = await loadCart(db, mine);
    if (!line) throw new Error("Linha ausente");
    expect((await setQuantity(db, other, line.id, 4)).error).toBe("missing");
    await removeItem(db, other, line.id);
    expect(await loadCart(db, mine)).toMatchObject([{ quantity: 1 }]);
  });

  it("muda a quantidade e remove", async () => {
    const cartId = await cartWith(cogumelo);
    const [line] = await loadCart(db, cartId);
    if (!line) throw new Error("Linha ausente");
    expect(await setQuantity(db, cartId, line.id, 3)).toEqual({ cartId });
    expect(await loadCart(db, cartId)).toMatchObject([{ quantity: 3 }]);
    await removeItem(db, cartId, line.id);
    expect(await removeItem(db, cartId, line.id)).toEqual({ cartId });
    expect(await loadCart(db, cartId)).toEqual([]);
  });

  it("o banco recusa quantidade fora do limite, mesmo sem passar pelas regras", async () => {
    const cartId = await cartWith(cogumelo);
    await expect(
      db.update(cartItems).set({ quantity: 6 }).where(eq(cartItems.cartId, cartId)),
    ).rejects.toMatchObject({ cause: { constraint: "cart_items_quantity" } });
  });

  it("sacola vencida abre vazia, e a próxima peça começa outra", async () => {
    const cartId = await cartWith(cogumelo);
    await db.update(carts).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await loadCart(db, cartId)).toEqual([]);
    const next = await addItem(db, cartId, cogumelo);
    expect(next.cartId).not.toBe(cartId);
    expect(await db.$count(carts)).toBe(1);
  });
});
