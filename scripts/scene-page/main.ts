// Página usada só pelos scripts: abre a cena sem a loja em volta.
import {
  createLampScene,
  type LampScene,
  type LampSceneOptions,
  type LampSceneState,
} from "../../src/scene/create-lamp-scene";

declare global {
  interface Window {
    openScene(state: LampSceneState, options?: LampSceneOptions): LampScene;
  }
}

window.openScene = (state, options) => {
  const canvas = document.querySelector("canvas");
  if (!canvas) throw new Error("Canvas ausente");
  return createLampScene(canvas, state, options);
};
