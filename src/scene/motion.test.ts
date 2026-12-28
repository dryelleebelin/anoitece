import { describe, expect, it } from "vitest";
import { approach, cordDrop } from "./motion";

describe("approach", () => {
  it("chega ao alvo em tempo finito, para a cena poder parar de desenhar", () => {
    let value = 0;
    let frames = 0;
    while (value !== 1 && frames < 1000) {
      value = approach(value, 1, 7, 1 / 60);
      frames++;
    }
    expect(value).toBe(1);
    expect(frames / 60).toBeLessThan(1.5);
  });

  it("não passa do alvo quando o quadro demora", () => {
    expect(approach(0, 1, 7, 5)).toBe(1);
  });
});

describe("cordDrop", () => {
  it("começa e termina em repouso e desce no meio", () => {
    expect(cordDrop(1)).toBeCloseTo(0);
    expect(cordDrop(0)).toBe(0);
    expect(cordDrop(0.5)).toBeCloseTo(0.16);
  });
});
