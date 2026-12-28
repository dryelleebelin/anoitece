import { describe, expect, it } from "vitest";
import { parseItemId, parseNewItem, parseQuantity } from "./input";

describe("parseNewItem", () => {
  it("fica só com a combinação, e ignora qualquer preço enviado", () => {
    const sent = { shape: "sino", glaze: "anil", kelvin: 3000, priceCents: 1, quantity: 99 };
    expect(parseNewItem(sent)).toEqual({ shape: "sino", glaze: "anil", kelvin: 3000 });
  });

  it.each([
    [null],
    ["sino"],
    [{}],
    [{ shape: "sino", glaze: "anil" }],
    [{ shape: 1, glaze: "anil", kelvin: 3000 }],
    [{ shape: "sino", glaze: "anil", kelvin: "3000" }],
    [{ shape: "sino", glaze: "anil", kelvin: 1000 }],
    [{ shape: "sino", glaze: "anil", kelvin: 3050 }],
  ])("recusa %j", (sent) => {
    expect(parseNewItem(sent)).toBeNull();
  });
});

describe("parseQuantity", () => {
  it("aceita de 1 a 5", () => {
    expect([1, 5].map(parseQuantity)).toEqual([1, 5]);
  });

  it.each([0, 6, -1, 1.5, NaN, "2", null])("recusa %s", (value) => {
    expect(parseQuantity(value)).toBeNull();
  });
});

describe("parseItemId", () => {
  it("só aceita o formato do banco", () => {
    const id = "0b8f1c0e-6a4b-4a57-9d0e-2f1f6a1f9b11";
    expect(parseItemId(id)).toBe(id);
    expect(parseItemId("1; drop table carts")).toBeNull();
    expect(parseItemId(undefined)).toBeNull();
  });
});
