import { describe, expect, it } from "vitest";
import { fitNarrow } from "./framing";

const lamps = {
  cogumelo: { height: 2.01, radius: 1.2 },
  sino: { height: 2.29, radius: 1.06 },
  lua: { height: 2.14, radius: 0.94 },
};
const screens = [
  { width: 360, height: 640, stage: { top: 210, bottom: 440 } },
  { width: 390, height: 800, stage: { top: 190, bottom: 590 } },
  { width: 768, height: 1024, stage: { top: 300, bottom: 830 } },
];
const cases = screens.flatMap((screen) =>
  Object.entries(lamps).map(([name, lamp]) => ({ name, lamp, ...screen })),
);

describe("fitNarrow", () => {
  it.each(cases)("$name cabe na faixa livre em $width × $height", (input) => {
    const { pixelsPerUnit, baseY } = fitNarrow({ ...input, fieldOfView: 26 });
    expect(baseY).toBeLessThanOrEqual(input.stage.bottom);
    expect(baseY - input.lamp.height * pixelsPerUnit).toBeGreaterThanOrEqual(input.stage.top);
    expect(input.lamp.radius * 2 * pixelsPerUnit).toBeLessThanOrEqual(input.width);
  });

  it("não cresce além do tamanho do protótipo quando sobra espaço", () => {
    const { distance } = fitNarrow({
      width: 390,
      height: 800,
      stage: { top: 0, bottom: 800 },
      lamp: lamps.lua,
      fieldOfView: 26,
    });
    expect(distance).toBeCloseTo(12.4);
  });
});
