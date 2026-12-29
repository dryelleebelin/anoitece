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

/** Falso quando a sala deve ficar com as imagens, antes mesmo de tentar o WebGL. */
export const wantsScene = () => !navigator.connection?.saveData && !isSlowDevice();
