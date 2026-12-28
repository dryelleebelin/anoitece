import { describe, expect, it } from "vitest";
import { temperatureColor } from "./lighting";

describe("temperatureColor", () => {
  it.each([
    [2200, "ff9238"],
    [3100, "ffd9a8"],
    [4000, "e4ecff"],
  ])("em %i K usa a cor da especificação", (kelvin, hex) => {
    expect(temperatureColor(kelvin).getHexString()).toBe(hex);
  });

  it("limita valores fora da faixa", () => {
    expect(temperatureColor(1000).getHexString()).toBe("ff9238");
    expect(temperatureColor(9000).getHexString()).toBe("e4ecff");
  });
});
