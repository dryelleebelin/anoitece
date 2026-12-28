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

/** O que foi pedido, senão o inicial, senão o primeiro que existir. */
function choose<Id extends string>(
  options: readonly { id: Id }[],
  wanted: string | undefined,
  initial: Id,
): Id {
  const found =
    options.find(({ id }) => id === wanted) ??
    options.find(({ id }) => id === initial) ??
    options[0];
  if (!found) throw new Error("Catálogo vazio");
  return found.id;
}

/** Lê a combinação do endereço. O que não existe no catálogo volta ao valor inicial. */
export function parseCombination(query: Record<string, QueryValue>, catalog: Catalog): Combination {
  const shape = choose(catalog.shapes, first(query.forma), DEFAULT_COMBINATION.shape);
  const glaze = choose(catalog.glazes, first(query.esmalte), DEFAULT_COMBINATION.glaze);
  const kelvin = first(query.luz);
  return {
    shape,
    glaze,
    kelvin: normalizeKelvin(kelvin ? Number(kelvin) : NaN),
  };
}

function queryText(values: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) query.set(name, value);
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

const finishValues = ({ glaze, kelvin }: Combination) => ({
  esmalte: glaze === DEFAULT_COMBINATION.glaze ? undefined : glaze,
  luz: kelvin === DEFAULT_COMBINATION.kelvin ? undefined : String(kelvin),
});

/** Endereço da página inicial. O que já é o inicial não aparece. */
export function combinationQuery(combination: Combination): string {
  const { shape } = combination;
  return queryText({
    forma: shape === DEFAULT_COMBINATION.shape ? undefined : shape,
    ...finishValues(combination),
  });
}

/** Endereço próprio da peça, em que a forma faz parte do caminho. */
export function combinationPath(combination: Combination): string {
  return `/luminaria/${combination.shape}${queryText(finishValues(combination))}`;
}
