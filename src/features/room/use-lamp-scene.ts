import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import type { LampScene, LampSceneOptions, LampSceneState } from "@/scene/create-lamp-scene";
import { rememberSlowDevice, supportsScene } from "./supports-scene";

type Handlers = Required<Pick<LampSceneOptions, "onTap" | "onAnchorMove" | "getStage">>;

/** Liga o React à cena: cria uma vez e depois só chama as funções dela. */
export function useLampScene(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  state: LampSceneState,
  handlers: Handlers,
  reducedMotion: boolean,
) {
  const sceneRef = useRef<LampScene | null>(null);
  const [ready, setReady] = useState(false);

  const onTap = useEffectEvent(handlers.onTap);
  const onAnchorMove = useEffectEvent(handlers.onAnchorMove);
  const getStage = useEffectEvent(handlers.getStage);
  const initialState = useEffectEvent(() => state);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !supportsScene()) return;
    let active = true;
    let observer: ResizeObserver | null = null;
    const close = () => {
      active = false;
      observer?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setReady(false);
    };

    // O Three.js só é baixado depois da primeira pintura.
    const open = async () => {
      const { createLampScene } = await import("@/scene/create-lamp-scene");
      if (!active) return;
      const scene = createLampScene(canvas, initialState(), {
        reducedMotion,
        onTap: () => onTap(),
        onAnchorMove: (point) => onAnchorMove(point),
        getStage: () => getStage(),
        onReady: () => setReady(true),
        // Nos dois casos, a imagem pronta já está embaixo e assume o lugar.
        onSlow: () => {
          rememberSlowDevice();
          close();
        },
        onContextLost: close,
      });
      sceneRef.current = scene;
      observer = new ResizeObserver(() => scene.resize());
      observer.observe(canvas);
    };
    // Sem a cena, por falha de rede ou de WebGL, a sala continua com as imagens.
    open().catch(close);

    return close;
  }, [canvasRef, reducedMotion]);

  const { shape, glaze, kelvin, lit } = state;
  const { body, wall } = glaze;
  useEffect(() => sceneRef.current?.setShape(shape), [shape, ready]);
  useEffect(() => sceneRef.current?.setGlaze({ body, wall }), [body, wall, ready]);
  useEffect(() => sceneRef.current?.setTemperature(kelvin), [kelvin, ready]);
  useEffect(() => sceneRef.current?.setLit(lit), [lit, ready]);

  return ready;
}
