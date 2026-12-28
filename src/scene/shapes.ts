import { LatheGeometry, SplineCurve, Vector2 } from "three";

/** Pontos [raio, altura] do perfil torneado. */
type Profile = ReadonlyArray<readonly [radius: number, height: number]>;

export type ShapeId = "cogumelo" | "sino" | "lua";

export type ShapeModel = {
  base: Profile;
  shade: Profile;
  bulbHeight: number;
  globe: boolean;
  /** A Lua não tem cordinha. */
  cord: readonly [x: number, y: number, z: number] | null;
};

const GLOBE_OPENING = 0.42;

const globeProfile: Profile = Array.from({ length: 13 }, (_, index) => {
  const angle = -Math.PI / 2 + GLOBE_OPENING + ((Math.PI - GLOBE_OPENING) * index) / 12;
  return [Math.max(0, Math.cos(angle) * 0.94), 1.2 + Math.sin(angle) * 0.94] as const;
});

export const SHAPE_MODELS: Record<ShapeId, ShapeModel> = {
  cogumelo: {
    base: [
      [0, 0],
      [0.6, 0],
      [0.68, 0.05],
      [0.6, 0.2],
      [0.34, 0.5],
      [0.24, 0.9],
      [0.26, 1.3],
    ],
    shade: [
      [1.2, 1.1],
      [1.19, 1.24],
      [1.08, 1.55],
      [0.78, 1.84],
      [0.38, 1.98],
      [0, 2.01],
    ],
    bulbHeight: 1.32,
    globe: false,
    cord: [0.62, 1.2, 0.62],
  },
  sino: {
    base: [
      [0, 0],
      [0.58, 0],
      [0.6, 0.08],
      [0.3, 0.16],
      [0.1, 0.3],
      [0.09, 0.8],
      [0.1, 1.5],
    ],
    shade: [
      [1.06, 0.98],
      [0.98, 1.08],
      [0.76, 1.36],
      [0.6, 1.78],
      [0.4, 2.12],
      [0.16, 2.27],
      [0, 2.29],
    ],
    bulbHeight: 1.36,
    globe: false,
    // Mais para dentro e mais baixa que no Cogumelo: a cúpula do Sino afina
    // rápido, e na posição do protótipo o fio atravessava a cerâmica.
    cord: [0.54, 1.12, 0.54],
  },
  lua: {
    base: [
      [0, 0],
      [0.56, 0],
      [0.66, 0.1],
      [0.62, 0.26],
      [0.44, 0.36],
      [0.4, 0.4],
    ],
    shade: globeProfile,
    bulbHeight: 1.2,
    globe: true,
    cord: null,
  },
};

export function latheGeometry(profile: Profile, segments: number): LatheGeometry {
  const curve = new SplineCurve(profile.map(([radius, height]) => new Vector2(radius, height)));
  return new LatheGeometry(curve.getPoints(60), segments);
}
