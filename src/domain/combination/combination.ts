import type { Catalog, Glaze, Shape } from "@/domain/catalog/types";

export const LIGHT_RANGE = { min: 2200, max: 4000, step: 100, initial: 2700 } as const;

export type Combination = {
  shape: Shape["id"];
  glaze: Glaze["id"];
  kelvin: number;
};

export const DEFAULT_COMBINATION: Combination = {
  shape: "cogumelo",
  glaze: "manteiga",
  kelvin: LIGHT_RANGE.initial,
};

type QueryValue = string | string[] | undefined;

const first = (value: QueryValue) => (Array.isArray(value) ? value[0] : value);

export function normalizeKelvin(value: number): number {
  if (!Number.isFinite(value)) return LIGHT_RANGE.initial;
  const stepped = Math.round(value / LIGHT_RANGE.step) * LIGHT_RANGE.step;
  return Math.min(LIGHT_RANGE.max, Math.max(LIGHT_RANGE.min, stepped));
}

/** Lê a combinação do endereço. O que não existe no catálogo volta ao valor inicial. */
export function parseCombination(query: Record<string, QueryValue>, catalog: Catalog): Combination {
  const shape = catalog.shapes.find(({ id }) => id === first(query.forma));
  const glaze = catalog.glazes.find(({ id }) => id === first(query.esmalte));
  const kelvin = first(query.luz);
  return {
    shape: shape?.id ?? DEFAULT_COMBINATION.shape,
    glaze: glaze?.id ?? DEFAULT_COMBINATION.glaze,
    kelvin: normalizeKelvin(kelvin ? Number(kelvin) : NaN),
  };
}

export function combinationQuery({ shape, glaze, kelvin }: Combination): string {
  const query = new URLSearchParams();
  if (shape !== DEFAULT_COMBINATION.shape) query.set("forma", shape);
  if (glaze !== DEFAULT_COMBINATION.glaze) query.set("esmalte", glaze);
  if (kelvin !== DEFAULT_COMBINATION.kelvin) query.set("luz", String(kelvin));
  const text = query.toString();
  return text ? `?${text}` : "";
}
