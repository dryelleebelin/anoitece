import type { Shape } from "@/domain/catalog/types";
import { type Profile, shapeSize } from "@/scene/shapes";

type Point = readonly [number, number];
type Segment = { from: Point; controls: readonly [Point, Point]; to: Point };

/** A curva suave do torno, a mesma do 3D, escrita em trechos que o SVG desenha sem aproximar. */
export function curveSegments(profile: Profile): Segment[] {
  const at = (index: number): Point => {
    const point = profile[Math.min(profile.length - 1, Math.max(0, index))];
    if (!point) throw new Error("Perfil vazio");
    return point;
  };
  return profile.slice(1).map((_, index) => {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    return {
      from,
      controls: [
        [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6],
        [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6],
      ],
      to,
    };
  });
}

/** Unidades do modelo para o desenho, de modo que largura e altura batam com as cotas. */
export function drawingScale(shape: Shape, perCm: number) {
  const size = shapeSize(shape.id);
  return {
    x: (shape.widthCm * perCm) / (size.radius * 2),
    y: (shape.heightCm * perCm) / size.height,
    size,
  };
}
