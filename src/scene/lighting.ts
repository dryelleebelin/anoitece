import { Color, MathUtils } from "three";

export const KELVIN = { min: 2200, max: 4000, initial: 2700 } as const;

const { clamp } = MathUtils;

/** Vai de âmbar a creme e a branco azulado, de 2200 a 4000 K. */
export function temperatureColor(kelvin: number): Color {
  const t = clamp((kelvin - KELVIN.min) / (KELVIN.max - KELVIN.min), 0, 1);
  return new Color("#ff9238")
    .lerp(new Color("#ffd9a8"), Math.min(1, t * 2))
    .lerp(new Color("#e4ecff"), Math.max(0, t * 2 - 1));
}
