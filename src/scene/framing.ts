type FitInput = {
  width: number;
  height: number;
  stage: { top: number; bottom: number };
  lamp: { height: number; radius: number };
  fieldOfView: number;
};

// Distância do protótipo no celular: a peça nunca aparece maior que nela.
const CLOSEST = 12.4;
const TARGET_HEIGHT = 0.72;
const SIDE_ROOM = 0.94;
/** Espaço, em unidades da cena, para a frente da base e um respiro acima. */
const BASE_ROOM = 0.3;
const TOP_ROOM = 0.14;

/** Encaixa a peça na faixa livre da tela, entre o texto e os controles. */
export function fitNarrow({ width, height, stage, lamp, fieldOfView }: FitInput) {
  const visible = 2 * Math.tan((fieldOfView * Math.PI) / 360);
  const available = Math.max(1, stage.bottom - stage.top);
  const pixelsPerUnit = Math.min(
    height / (visible * CLOSEST),
    available / (lamp.height + BASE_ROOM + TOP_ROOM),
    (width * SIDE_ROOM) / (lamp.radius * 2),
  );
  // Centraliza a peça na faixa quando sobra altura.
  const used = (lamp.height + BASE_ROOM + TOP_ROOM) * pixelsPerUnit;
  const baseY = stage.bottom - (available - used) / 2 - BASE_ROOM * pixelsPerUnit;
  return {
    pixelsPerUnit,
    baseY,
    distance: height / (visible * pixelsPerUnit),
    targetHeight: TARGET_HEIGHT,
    /** Quanto a imagem sobe, em pixels, para a base ficar em `baseY`. */
    shift: height / 2 + TARGET_HEIGHT * pixelsPerUnit - baseY,
  };
}
