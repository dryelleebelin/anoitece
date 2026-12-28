declare global {
  interface Navigator {
    readonly connection?: { readonly saveData?: boolean };
  }
}

const SLOW_DEVICE = "anoitece:sem-3d";

/** Guarda a decisão durante a visita, para não baixar a cena de novo à toa. */
export function rememberSlowDevice() {
  try {
    sessionStorage.setItem(SLOW_DEVICE, "1");
  } catch {
    // Sem armazenamento, a próxima página mede de novo.
  }
}

function isSlowDevice(): boolean {
  try {
    return sessionStorage.getItem(SLOW_DEVICE) !== null;
  } catch {
    return false;
  }
}

/** Diz se vale abrir a cena, ou se a sala deve ficar com as imagens prontas. */
export function supportsScene(): boolean {
  if (navigator.connection?.saveData || isSlowDevice()) return false;
  // WebGL por software existe em alguns aparelhos, mas é lento demais para a sala.
  const canvas = document.createElement("canvas");
  return canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null;
}
