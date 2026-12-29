/**
 * Os mesmos valores que o Three.js usaria. Fica fora do módulo da cena para a sala
 * testar o WebGL sem baixar o Three.js.
 */
export const CONTEXT_ATTRIBUTES = { alpha: true, antialias: true, stencil: false } as const;

/** WebGL por software existe em alguns aparelhos, mas é lento demais para a sala. */
export function createFastContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  return canvas.getContext("webgl2", {
    ...CONTEXT_ATTRIBUTES,
    failIfMajorPerformanceCaveat: true,
  });
}
