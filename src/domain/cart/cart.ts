import type { Glaze, Shape } from "@/domain/catalog/types";

export const MAX_QUANTITY = 5;
/** Combinações diferentes por sacola. A Stripe aceita até 100 linhas por compra. */
export const MAX_LINES = 20;
export const CART_DAYS = 30;

export type CartLine = {
  id: string;
  shapeId: Shape["id"];
  shapeName: string;
  glazeId: Glaze["id"];
  glazeName: string;
  kelvin: number;
  quantity: number;
  /** Preço atual do catálogo, o que vale. */
  unitPriceCents: number;
  /** Preço quando a peça foi para a sacola, só para avisar se mudou. */
  seenPriceCents: number;
  /** Falso quando a peça saiu do catálogo depois de ir para a sacola. */
  available: boolean;
};

export type CartChange =
  | { type: "add"; line: CartLine }
  | { type: "quantity"; id: string; quantity: number }
  | { type: "remove"; id: string };

export function summarize(lines: readonly CartLine[]) {
  let count = 0;
  let totalCents = 0;
  for (const { available, quantity, unitPriceCents } of lines) {
    if (!available) continue;
    count += quantity;
    totalCents += quantity * unitPriceCents;
  }
  return { count, totalCents };
}

/** O que a pessoa conferiu antes de pagar: se isto mudar, ela precisa conferir de novo. */
export function reviewKey(lines: readonly CartLine[]): string {
  return lines
    .filter(({ available }) => available)
    .map((line) =>
      [line.shapeId, line.glazeId, line.kelvin, line.quantity, line.unitPriceCents].join("."),
    )
    .join("|");
}

const capped = (quantity: number) => Math.min(MAX_QUANTITY, quantity);

const sameCombination = (a: CartLine, b: CartLine) =>
  a.shapeId === b.shapeId && a.glazeId === b.glazeId && a.kelvin === b.kelvin;

/** O que a mudança deve causar. A tela mostra na hora; quem decide é o servidor. */
export function applyChange(lines: readonly CartLine[], change: CartChange): readonly CartLine[] {
  switch (change.type) {
    case "add": {
      if (!lines.some((line) => sameCombination(line, change.line))) return [...lines, change.line];
      return lines.map((line) =>
        sameCombination(line, change.line)
          ? { ...line, quantity: capped(line.quantity + change.line.quantity) }
          : line,
      );
    }
    case "quantity":
      return lines.map((line) =>
        line.id === change.id ? { ...line, quantity: capped(change.quantity) } : line,
      );
    case "remove":
      return lines.filter((line) => line.id !== change.id);
  }
}
