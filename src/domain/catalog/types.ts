import type { ShapeId } from "@/scene/shapes";

export type Shape = {
  id: ShapeId;
  name: string;
  description: string;
  priceCents: number;
  heightCm: number;
  widthCm: number;
  weightGrams: number;
};

export type GlazeId = "manteiga" | "tomate" | "anil" | "leite";

export type Glaze = {
  id: GlazeId;
  name: string;
  /** Cores da peça, da parede e do texto. */
  body: string;
  wall: string;
  ink: string;
};

export type Catalog = {
  shapes: readonly Shape[];
  glazes: readonly Glaze[];
};
