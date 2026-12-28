import { describe, expect, it } from "vitest";
import { latheGeometry } from "./lathe";
import { SHAPE_MODELS } from "./shapes";

/** Raio da cúpula em uma altura, pelo ponto mais próximo da superfície. */
function shadeRadiusAt(shape: keyof typeof SHAPE_MODELS, height: number): number {
  const position = latheGeometry(SHAPE_MODELS[shape].shade, 8).getAttribute("position");
  let best = { distance: Infinity, radius: 0 };
  for (let index = 0; index < position.count; index++) {
    const distance = Math.abs(position.getY(index) - height);
    if (distance < best.distance) {
      best = { distance, radius: Math.hypot(position.getX(index), position.getZ(index)) };
    }
  }
  return best.radius;
}

describe("formas", () => {
  it.each(["cogumelo", "sino"] as const)("%s: a cordinha nasce dentro da cúpula", (shape) => {
    const cord = SHAPE_MODELS[shape].cord;
    if (!cord) throw new Error("A forma deveria ter cordinha");
    const [x, y, z] = cord;
    expect(Math.hypot(x, z)).toBeLessThan(shadeRadiusAt(shape, y) - 0.05);
  });

  it("a Lua não tem cordinha", () => {
    expect(SHAPE_MODELS.lua.cord).toBeNull();
  });
});
