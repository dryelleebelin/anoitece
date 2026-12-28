import { describe, expect, it } from "vitest";
import { lightingFor, shadowsFor, temperatureColor } from "./lighting";

const glaze = { body: "#f4c64e", wall: "#bda6d6" };
const steps = Array.from({ length: 101 }, (_, index) => index / 100);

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

describe("shadowsFor", () => {
  it("nunca deixa as duas sombras visíveis ao mesmo tempo", () => {
    for (const lit of steps) {
      const { sun, bulb } = shadowsFor(lit);
      expect(Math.min(sun, bulb)).toBe(0);
    }
  });

  it("troca de luz quando as duas sombras estão invisíveis, para não haver salto", () => {
    for (const lit of steps) {
      const { caster, sun, bulb } = shadowsFor(lit);
      expect(caster === "sun" ? bulb : sun).toBe(0);
    }
    expect(shadowsFor(0)).toEqual({ caster: "sun", sun: 1, bulb: 0 });
    expect(shadowsFor(1)).toEqual({ caster: "bulb", sun: 0, bulb: 1 });
  });
});

describe("lightingFor", () => {
  it("apagada, a peça não emite luz", () => {
    const off = lightingFor({ lit: 0, kelvin: 2700, glaze, globe: false });
    expect([off.bulb, off.fill, off.halo, off.glow]).toEqual([0, 0, 0, 0]);
  });

  it("acesa, a lâmpada domina a luz do dia", () => {
    const on = lightingFor({ lit: 1, kelvin: 2700, glaze, globe: false });
    expect(on.bulb).toBeGreaterThan(on.sun * 100);
  });

  it("o globo brilha mais por igual do que as cúpulas", () => {
    const dome = lightingFor({ lit: 1, kelvin: 2700, glaze, globe: false });
    const globe = lightingFor({ lit: 1, kelvin: 2700, glaze, globe: true });
    expect(globe.glow).toBeGreaterThan(dome.glow);
  });
});
