/** Aproxima `value` de `target` e encosta quando a diferença deixa de ser visível. */
export function approach(
  value: number,
  target: number,
  rate: number,
  delta: number,
  epsilon = 0.0005,
): number {
  const next = value + (target - value) * Math.min(1, delta * rate);
  return Math.abs(target - next) < epsilon ? target : next;
}

/** Deslocamento da cordinha: desce e volta enquanto `progress` vai de 1 a 0. */
export function cordDrop(progress: number): number {
  return Math.sin(progress * Math.PI) * 0.16;
}
