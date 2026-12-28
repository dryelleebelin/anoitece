import { describe, expect, it } from "vitest";
import { createFrameMonitor } from "./frame-monitor";

const feed = (interval: number, frames: number, monitor = createFrameMonitor()) => {
  let slow = false;
  for (let i = 0; i < frames; i++) slow = monitor.add(interval) || slow;
  return { slow, monitor };
};

describe("createFrameMonitor", () => {
  it("aprova 60 e 30 quadros por segundo", () => {
    expect(feed(1000 / 60, 200).slow).toBe(false);
    expect(feed(1000 / 30, 200).slow).toBe(false);
  });

  it("reprova abaixo de 30 quadros por segundo", () => {
    expect(feed(1000 / 24, 200).slow).toBe(true);
  });

  it("reprova o aparelho tão lento que não completa a janela", () => {
    for (const interval of [220, 600, 2500]) expect(feed(interval, 60).slow).toBe(true);
  });

  it("ignora engasgos isolados, comuns no carregamento", () => {
    const monitor = createFrameMonitor();
    const slow = Array.from({ length: 200 }, (_, i) => monitor.add(i % 8 === 0 ? 180 : 16));
    expect(slow).not.toContain(true);
  });

  it("só tem veredito depois de uma janela inteira", () => {
    const monitor = createFrameMonitor();
    expect(feed(16, 29, monitor).monitor.measured).toBe(false);
    expect(feed(16, 1, monitor).monitor.measured).toBe(true);
  });

  it("para de medir depois dos primeiros segundos", () => {
    const { monitor } = feed(1000 / 60, 400);
    expect(monitor.done).toBe(true);
    expect(feed(100, 200, monitor).slow).toBe(false);
  });
});
