/** WebGL por software existe em alguns aparelhos, mas é lento demais para a sala. */
export function supportsScene(): boolean {
  const canvas = document.createElement("canvas");
  return canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null;
}
