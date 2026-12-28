import { SplineCurve, Vector2 } from "three";
import { describe, expect, it } from "vitest";
import { seedCatalog } from "@/server/catalog/seed";
import { SHAPE_MODELS } from "@/scene/shapes";
import { curveSegments, drawingScale } from "./outline";

describe("curveSegments", () => {
  it.each(Object.entries(SHAPE_MODELS))("segue a mesma curva da peça em 3D: %s", (_, model) => {
    for (const profile of [model.shade, model.base]) {
      const curve = new SplineCurve(profile.map(([x, y]) => new Vector2(x, y)));
      const segments = curveSegments(profile);
      segments.forEach(({ from, controls: [a, b], to }, index) => {
        for (const t of [0.25, 0.5, 0.75]) {
          const s = 1 - t;
          const at = (axis: 0 | 1) =>
            s ** 3 * from[axis] +
            3 * s * s * t * a[axis] +
            3 * s * t * t * b[axis] +
            t ** 3 * to[axis];
          const point = curve.getPoint((index + t) / segments.length);
          expect(at(0)).toBeCloseTo(point.x, 6);
          expect(at(1)).toBeCloseTo(point.y, 6);
        }
      });
    }
  });
});

describe("drawingScale", () => {
  it("desenha cada peça na proporção exata das cotas", () => {
    for (const shape of seedCatalog.shapes) {
      const { x, y, size } = drawingScale(shape, 10);
      expect(size.radius * x * 2).toBeCloseTo(shape.widthCm * 10);
      expect(size.height * y).toBeCloseTo(shape.heightCm * 10);
    }
  });
});
