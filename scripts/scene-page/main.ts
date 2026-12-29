// Página usada só pelos scripts: abre a cena sem a loja em volta.
import {
  createLampScene,
  type LampScene,
  type LampSceneOptions,
  type LampSceneState,
} from "../../src/scene/create-lamp-scene";

export type CaptureView = {
  lampX: number;
  stage: { top: number; bottom: number } | null;
};

declare global {
  interface Window {
    /** Troca a cena aberta por outra parada e espera o primeiro quadro. */
    captureScene(state: LampSceneState, view: CaptureView): Promise<void>;
    openScene(state: LampSceneState, options?: LampSceneOptions): LampScene;
  }
}

window.openScene = (state, options) => {
  const canvas = document.querySelector("canvas");
  if (!canvas) throw new Error("Canvas ausente");
  return createLampScene(canvas, state, { checkShaders: true, ...options });
};

let captured: LampScene | undefined;

window.captureScene = (state, { lampX, stage }) => {
  captured?.dispose();
  return new Promise((resolve) => {
    captured = window.openScene(state, {
      capture: { lampX },
      getStage: () => stage,
      onReady: resolve,
    });
  });
};
