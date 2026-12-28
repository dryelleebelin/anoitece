import { describe, expect, it } from "vitest";
import { lightTint } from "./tint";

describe("lightTint", () => {
  it("não muda a imagem na temperatura em que ela foi gerada", () => {
    for (const channel of lightTint(2700)) expect(channel).toBeCloseTo(1);
  });

  it("esquenta abaixo e esfria acima", () => {
    const [, , warmBlue] = lightTint(2200);
    const [coolRed, , coolBlue] = lightTint(4000);
    expect(warmBlue).toBeLessThan(1);
    expect(coolBlue).toBeGreaterThan(1);
    expect(coolRed).toBeLessThanOrEqual(1);
  });
});
