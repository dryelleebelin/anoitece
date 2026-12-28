type FitInput = {
  width: number;
  height: number;
  stage: { top: number; bottom: number };
  lamp: { height: number; radius: number };
};

export const FIELD_OF_VIEW = 26;
export const CAMERA_HEIGHT = 1.75;
export const WIDE = { distance: 8.6, target: 0.92, lampRatio: 0.82, lampLimit: 2.2 } as const;
export const NARROW = { distance: 12.4, target: 0.72 } as const;

/**
 * Espaço em volta da peça na tela estreita: para a frente da base e um respiro
 * acima, em unidades da cena, e a parte da largura que ela pode ocupar.
 */
export const LAMP_ROOM = { base: 0.3, top: 0.14, side: 0.94 } as const;

/** Quantas unidades da cena cabem na altura da tela, no plano da peça. */
export function visibleUnits({ distance, target }: { distance: number; target: number }): number {
  const toTarget = Math.hypot(distance, CAMERA_HEIGHT - target);
  return 2 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * toTarget;
}

/**
 * Encaixa a peça na faixa livre da tela, entre o texto e os controles.
 * A mesma conta está em lamp-image.module.css, para a imagem pronta coincidir com a cena.
 */
export function fitNarrow({ width, height, stage, lamp }: FitInput) {
  const largest = height / visibleUnits(NARROW);
  const available = Math.max(1, stage.bottom - stage.top);
  const tall = lamp.height + LAMP_ROOM.base + LAMP_ROOM.top;
  const pixelsPerUnit = Math.min(
    largest,
    available / tall,
    (width * LAMP_ROOM.side) / (lamp.radius * 2),
  );
  // Centraliza a peça na faixa quando sobra altura.
  const baseY =
    stage.bottom - (available - tall * pixelsPerUnit) / 2 - LAMP_ROOM.base * pixelsPerUnit;
  return {
    pixelsPerUnit,
    baseY,
    /** Zoom, e não distância: a perspectiva fica igual em toda tela, como na imagem pronta. */
    zoom: pixelsPerUnit / largest,
    /** Quanto a imagem sobe, em pixels, para a base ficar em `baseY`. */
    shift: height / 2 + NARROW.target * pixelsPerUnit - baseY,
  };
}
