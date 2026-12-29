const GESTURES = ["pointermove", "pointerdown", "keydown"] as const;

/**
 * Espera o primeiro sinal de que há alguém usando a página. A imagem pronta é igual à
 * cena parada, então quem só olha não paga pelo 3D: abrir o WebGL trava um celular
 * simples por quase um segundo.
 */
export function onFirstGesture(run: () => void): () => void {
  const controller = new AbortController();
  for (const type of GESTURES) {
    window.addEventListener(
      type,
      () => {
        controller.abort();
        run();
      },
      { passive: true, signal: controller.signal },
    );
  }
  return () => controller.abort();
}
