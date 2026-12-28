declare global {
  interface Navigator {
    readonly connection?: { readonly saveData?: boolean };
  }
}

/** Diz se vale abrir a cena, ou se a sala deve ficar com as imagens prontas. */
export function supportsScene(): boolean {
  if (navigator.connection?.saveData) return false;
  // WebGL por software existe em alguns aparelhos, mas é lento demais para a sala.
  const canvas = document.createElement("canvas");
  return canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null;
}
