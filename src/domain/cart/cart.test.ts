import { describe, expect, it } from "vitest";
import { type CartLine, applyChange, MAX_QUANTITY, reviewKey, summarize } from "./cart";

const line = (change: Partial<CartLine> = {}): CartLine => ({
  id: "linha-1",
  shapeId: "cogumelo",
  shapeName: "Cogumelo",
  glazeId: "manteiga",
  glazeName: "Manteiga",
  kelvin: 2700,
  quantity: 1,
  unitPriceCents: 129_000,
  seenPriceCents: 129_000,
  available: true,
  ...change,
});
const sino = line({ id: "linha-2", shapeId: "sino", shapeName: "Sino", unitPriceCents: 148_000 });
const lua = line({ id: "linha-3", shapeId: "lua", shapeName: "Lua", unitPriceCents: 169_000 });

describe("reviewKey", () => {
  const reviewed = reviewKey([line(), sino]);

  it("é a mesma enquanto a compra é a mesma", () => {
    expect(reviewKey([line({ id: "outra", seenPriceCents: 1 }), sino])).toBe(reviewed);
  });

  it.each([
    ["o preço", [line({ unitPriceCents: 129_100 }), sino]],
    ["a quantidade", [line({ quantity: 2 }), sino]],
    ["o esmalte", [line({ glazeId: "anil" }), sino]],
    ["a luz", [line({ kelvin: 2800 }), sino]],
    ["a lista de peças", [line(), sino, lua]],
    ["o que está à venda", [line(), { ...sino, available: false }]],
  ])("muda quando muda %s", (_, lines) => {
    expect(reviewKey(lines)).not.toBe(reviewed);
  });

  it("peça que já estava fora do catálogo não conta", () => {
    expect(reviewKey([line(), sino, { ...lua, available: false }])).toBe(reviewed);
  });
});

describe("summarize", () => {
  it("Cogumelo, Sino e Lua, um de cada, somam R$ 4.460,00", () => {
    expect(summarize([line(), sino, lua])).toEqual({ count: 3, totalCents: 446_000 });
  });

  it("dois Cogumelos somam R$ 2.580,00", () => {
    expect(summarize([line({ quantity: 2 })])).toEqual({ count: 2, totalCents: 258_000 });
  });

  it("sacola vazia soma zero", () => {
    expect(summarize([])).toEqual({ count: 0, totalCents: 0 });
  });

  it("peça fora do catálogo não entra na conta", () => {
    expect(summarize([line(), { ...sino, available: false }])).toEqual({
      count: 1,
      totalCents: 129_000,
    });
  });

  it("vale o preço atual, não o que a pessoa viu", () => {
    expect(summarize([line({ unitPriceCents: 135_000 })]).totalCents).toBe(135_000);
  });
});

describe("applyChange", () => {
  it("adiciona uma combinação nova no fim", () => {
    expect(applyChange([line()], { type: "add", line: sino })).toEqual([line(), sino]);
  });

  it("soma à combinação que já está na sacola", () => {
    const again = line({ id: "provisoria" });
    expect(applyChange([line()], { type: "add", line: again })).toEqual([line({ quantity: 2 })]);
  });

  it("temperatura diferente é outra combinação", () => {
    const warmer = line({ id: "linha-4", kelvin: 2200 });
    expect(applyChange([line()], { type: "add", line: warmer })).toHaveLength(2);
  });

  it("não passa do limite por peça", () => {
    const full = [line({ quantity: MAX_QUANTITY })];
    expect(applyChange(full, { type: "add", line: line() })).toEqual(full);
    expect(applyChange([line()], { type: "quantity", id: "linha-1", quantity: 9 })).toEqual(full);
  });

  it("muda a quantidade e remove só a linha pedida", () => {
    const lines = [line(), sino];
    expect(applyChange(lines, { type: "quantity", id: "linha-2", quantity: 3 })).toEqual([
      line(),
      { ...sino, quantity: 3 },
    ]);
    expect(applyChange(lines, { type: "remove", id: "linha-1" })).toEqual([sino]);
  });
});
