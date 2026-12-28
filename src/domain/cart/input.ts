import { LIGHT_RANGE } from "@/domain/combination/combination";
import { MAX_QUANTITY } from "./cart";

/** O que chega do navegador pode ser qualquer coisa. Daqui só sai o que a loja entende. */
export type NewItem = { shape: string; glaze: string; kelvin: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function parseNewItem(value: unknown): NewItem | null {
  if (typeof value !== "object" || value === null) return null;
  const { shape, glaze, kelvin } = value as Record<string, unknown>;
  if (typeof shape !== "string" || typeof glaze !== "string" || typeof kelvin !== "number") {
    return null;
  }
  const { min, max, step } = LIGHT_RANGE;
  if (!(kelvin >= min && kelvin <= max && kelvin % step === 0)) return null;
  return { shape, glaze, kelvin };
}

export function parseQuantity(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= MAX_QUANTITY ? value : null;
}

export function parseItemId(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value : null;
}
