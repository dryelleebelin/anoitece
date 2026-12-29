import {
  BoxGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CONTEXT_ATTRIBUTES } from "./context";
import {
  CAMERA_HEIGHT,
  FIELD_OF_VIEW,
  fitNarrow,
  NARROW as NARROW_VIEW,
  WIDE as WIDE_VIEW,
} from "./framing";
import { createFrameMonitor } from "./frame-monitor";
import { createLamp, type Lamp } from "./lamp";
import { type GlazeColors, lightingFor, shadowsFor } from "./lighting";
import { createMaterials } from "./materials";
import { approach, cordDrop } from "./motion";
import { trackPointer } from "./pointer";
import type { ShapeId } from "./shapes";

export type LampSceneState = {
  shape: ShapeId;
  glaze: GlazeColors;
  kelvin: number;
  lit: boolean;
};

export type HintAnchor = { x: number; y: number; side: "left" | "right" };

export type LampSceneOptions = {
  /** Para gerar as imagens prontas: sem animação e com a peça em um lugar fixo. */
  capture?: { lampX: number };
  reducedMotion?: boolean;
  /** Contexto já criado neste canvas. Criar outro custa caro em celular. */
  context?: WebGL2RenderingContext;
  /** Mostra erros de shader no console. A checagem trava a página, então só os testes ligam. */
  checkShaders?: boolean;
  onTap?: () => void;
  /** Ponto da peça para onde a dica deve apontar, em pixels. */
  onAnchorMove?: (point: HintAnchor) => void;
  /**
   * Em tela estreita, a faixa livre entre o texto e os controles, em pixels.
   * Com `null`, usa o enquadramento largo, com a peça à direita.
   */
  getStage?: () => { top: number; bottom: number } | null;
  /** O aparelho não chega a 30 quadros por segundo nos primeiros segundos. */
  onSlow?: () => void;
  onContextLost?: () => void;
  /** A cena desenhou o primeiro quadro e já pode aparecer. */
  onReady?: () => void;
};

export type LampScene = {
  setShape(shape: ShapeId): void;
  setGlaze(glaze: GlazeColors): void;
  setTemperature(kelvin: number): void;
  setLit(lit: boolean): void;
  resize(): void;
  dispose(): void;
};

const MAX_PIXEL_RATIO = 1.75;
const ENTRY_ANGLE = -1.1;

/** Devolve a vez à página entre duas partes pesadas, para ela continuar respondendo. */
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

function createRoom(scene: Scene, materials: ReturnType<typeof createMaterials>) {
  const wall = new Mesh(new PlaneGeometry(60, 40), materials.wall);
  wall.position.z = -2.4;
  wall.receiveShadow = true;

  // Funda o bastante para a frente da mesa descer até o fim da tela no celular.
  const table = new Mesh(new BoxGeometry(60, 8, 5.2), materials.table);
  table.position.set(0, -4, -0.1);
  table.receiveShadow = true;

  const halo = new Mesh(new PlaneGeometry(9.5, 7.5), materials.halo);
  halo.position.set(0, 1.2, -2.38);

  const sun = new DirectionalLight("#fff4e4", 0);
  sun.position.set(-5, 6.5, 6);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 9;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4 });

  const bulb = new PointLight("#ffb765", 0, 0, 2);
  bulb.shadow.mapSize.set(1024, 1024);
  bulb.shadow.radius = 9;
  bulb.shadow.bias = -0.002;
  bulb.shadow.camera.near = 0.05;
  bulb.shadow.camera.far = 30;

  const fill = new PointLight("#ffb765", 0, 0, 2);

  scene.add(wall, table, halo, sun);
  return { wall, table, halo, sun, bulb, fill };
}

export function createLampScene(
  canvas: HTMLCanvasElement,
  initial: LampSceneState,
  options: LampSceneOptions = {},
): LampScene {
  const { capture, reducedMotion = false } = options;
  const instant = reducedMotion || capture !== undefined;

  const renderer = new WebGLRenderer({ canvas, context: options.context, ...CONTEXT_ATTRIBUTES });
  renderer.debug.checkShaderErrors = options.checkShaders ?? false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
  const lookAt = new Vector3();

  let environment: WebGLRenderTarget | null = null;

  const materials = createMaterials();
  const room = createRoom(scene, materials);

  let state = { ...initial };
  let lamp: Lamp | null = null;
  let caster: "sun" | "bulb" | null = null;
  let width = 1;
  let height = 1;

  // Valores animados, que perseguem o estado.
  let litAmount = state.lit ? 1 : 0;
  let pull = 0;
  let turn = 0;
  let sway = 0;
  let kelvin = state.kelvin;
  const wallColor = new Color(state.glaze.wall);
  const bodyColor = new Color(state.glaze.body);
  let glazeProgress = 1;
  const glazeFrom = { wall: wallColor.clone(), body: bodyColor.clone() };

  let frame = 0;
  let previous = 0;
  let onScreen = true;
  let disposed = false;
  let ready = false;
  let announced = false;
  const monitor = createFrameMonitor();

  const pointer = trackPointer(canvas, {
    parallax: !instant,
    onChange: invalidate,
    onTap: () => options.onTap?.(),
  });

  function mountLamp() {
    lamp?.dispose();
    lamp = createLamp(state.shape, materials);
    lamp.group.add(room.bulb, room.fill);
    room.bulb.position.set(0, lamp.bulbHeight, 0);
    room.fill.position.set(0, lamp.bulbHeight + 0.3, 1.5);
    scene.add(lamp.group);
    caster = null;
    // A primeira peça já está à vista na imagem pronta. Só as próximas entram girando.
    turn = instant || !announced ? 0 : ENTRY_ANGLE;
    frameCamera();
  }

  function frameCamera() {
    if (!lamp) return;
    camera.aspect = width / height;
    camera.clearViewOffset();
    const stage = options.getStage?.();
    const view = stage ? NARROW_VIEW : WIDE_VIEW;
    camera.position.set(sway, CAMERA_HEIGHT, view.distance);
    lookAt.set(0, view.target, 0);
    camera.zoom = 1;
    if (stage) {
      const fit = fitNarrow({ width, height, stage, lamp: lamp.size });
      camera.zoom = fit.zoom;
      camera.setViewOffset(width, height, 0, fit.shift, width, height);
      lamp.group.position.x = 0;
    } else {
      lamp.group.position.x =
        capture?.lampX ?? Math.min(WIDE_VIEW.lampLimit, camera.aspect * WIDE_VIEW.lampRatio);
    }
    room.halo.position.x = lamp.group.position.x;
    camera.lookAt(lookAt);
    camera.updateProjectionMatrix();
  }

  function applyLighting() {
    if (!lamp) return;
    const glaze = { body: `#${bodyColor.getHexString()}`, wall: `#${wallColor.getHexString()}` };
    const light = lightingFor({ lit: litAmount, kelvin, glaze, globe: lamp.globe });
    materials.wall.color.copy(wallColor);
    materials.table.color.copy(wallColor).multiplyScalar(0.8);
    materials.shade.color.copy(bodyColor);
    materials.base.color.copy(bodyColor);
    materials.shade.emissive.copy(light.emissive);
    materials.shade.emissiveIntensity = light.glow;
    materials.filament.color.copy(light.light).multiplyScalar(light.filament);
    materials.halo.color.copy(light.haloColor);
    materials.halo.opacity = light.halo;
    scene.environmentIntensity = light.environment;
    room.sun.intensity = light.sun;
    room.bulb.color.copy(light.light);
    room.bulb.intensity = light.bulb;
    room.fill.color.copy(light.light);
    room.fill.intensity = light.fill;

    const shadows = shadowsFor(litAmount);
    room.sun.shadow.intensity = shadows.sun;
    room.bulb.shadow.intensity = shadows.bulb;
    setCaster(shadows.caster);
  }

  function setCaster(next: "sun" | "bulb") {
    if (caster === next) return;
    caster = next;
    room.sun.castShadow = next === "sun";
    room.bulb.castShadow = next === "bulb";
    lamp?.castFrom(next);
  }

  /** O estúdio que aparece refletido na cerâmica. */
  function createEnvironment() {
    const pmrem = new PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    // A partir da r183 o cenário vem deslocado, o que muda os reflexos da cerâmica.
    studio.position.y = 0;
    environment = pmrem.fromScene(studio, 0.04);
    studio.traverse((part) => {
      if (part instanceof InstancedMesh) part.dispose();
    });
    studio.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
  }

  /**
   * Trocar a luz que projeta sombra troca o shader de todos os materiais. Compilar
   * as duas variantes antes de aparecer evita uma travada no primeiro acender.
   */
  async function warmUp() {
    const current = shadowsFor(litAmount).caster;
    const other = current === "sun" ? "bulb" : "sun";
    await nextTask();
    if (disposed) return;
    createEnvironment();
    await nextTask();
    if (disposed) return;
    applyLighting();
    // Sem a extensão não dá para esperar sem bloquear, e o Three.js avisa no console.
    const parallel = renderer.getContext().getExtension("KHR_parallel_shader_compile") !== null;
    renderer.compile(scene, camera);
    for (const next of [other, current] as const) {
      setCaster(next);
      if (parallel) await renderer.compileAsync(scene, camera);
      await nextTask();
      if (disposed) return;
      setCaster(next);
      renderer.render(scene, camera);
    }
    ready = true;
    invalidate();
  }

  /** Avança as animações e diz se alguma ainda está em curso. */
  function advance(delta: number): boolean {
    const target = state.lit ? 1 : 0;
    if (instant) {
      litAmount = target;
      kelvin = state.kelvin;
      glazeProgress = 1;
      pull = 0;
      turn = pointer.drag ?? 0;
    } else {
      litAmount = approach(litAmount, target, 7, delta);
      kelvin = approach(kelvin, state.kelvin, 14, delta, 2);
      glazeProgress = Math.min(1, glazeProgress + delta / 0.9);
      pull = Math.max(0, pull - delta * 3);
      turn = pointer.drag ?? approach(turn, pointer.x * 0.5, 3, delta);
      sway = approach(sway, pointer.x * 0.7, 2, delta);
    }
    const eased = 1 - (1 - glazeProgress) ** 3;
    wallColor.copy(glazeFrom.wall).lerp(new Color(state.glaze.wall), eased);
    // O esmalte chega antes da parede: a peça puxa a mudança da sala.
    bodyColor
      .copy(glazeFrom.body)
      .lerp(new Color(state.glaze.body), Math.min(1, glazeProgress * 2.5));

    return (
      litAmount !== target ||
      kelvin !== state.kelvin ||
      glazeProgress < 1 ||
      pull > 0 ||
      (!instant && pointer.drag === null && turn !== pointer.x * 0.5) ||
      (!instant && sway !== pointer.x * 0.7)
    );
  }

  function reportAnchor() {
    if (!options.onAnchorMove || !lamp) return;
    const point = lamp.hintAnchor().project(camera);
    options.onAnchorMove({
      x: ((point.x + 1) / 2) * width,
      y: ((1 - point.y) / 2) * height,
      side: lamp.globe ? "left" : "right",
    });
  }

  function draw(time: number) {
    frame = 0;
    if (disposed || !lamp) return;
    const elapsed = previous ? time - previous : 0;
    const moving = advance(Math.min(0.05, elapsed / 1000));
    lamp.group.rotation.y = turn;
    lamp.dropCord(cordDrop(pull));
    camera.position.x = sway;
    camera.lookAt(lookAt);
    applyLighting();
    renderer.render(scene, camera);
    reportAnchor();
    if (!announced) {
      announced = true;
      options.onReady?.();
    }
    if (elapsed && monitor.add(elapsed)) {
      options.onSlow?.();
      if (disposed) return;
    }
    // Sem nada mudando, o laço para. `invalidate` recomeça.
    // Ao abrir, desenha até saber se o aparelho dá conta.
    const running = moving || (options.onSlow !== undefined && !monitor.measured);
    previous = running ? time : 0;
    if (running) invalidate();
  }

  function invalidate() {
    if (disposed || !ready || frame || !onScreen || document.hidden) return;
    frame = requestAnimationFrame(draw);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  }

  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    if (onScreen) invalidate();
    else pause();
  });
  const onVisibilityChange = () => (document.hidden ? pause() : invalidate());
  const onContextLost = (event: Event) => {
    event.preventDefault();
    pause();
    options.onContextLost?.();
  };

  visibility.observe(canvas);
  document.addEventListener("visibilitychange", onVisibilityChange);
  canvas.addEventListener("webglcontextlost", onContextLost);

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    frameCamera();
    invalidate();
  }

  mountLamp();
  resize();
  void warmUp();

  return {
    setShape(shape) {
      if (shape === state.shape) return;
      state = { ...state, shape };
      mountLamp();
      invalidate();
    },
    setGlaze(glaze) {
      if (glaze.body === state.glaze.body && glaze.wall === state.glaze.wall) return;
      state = { ...state, glaze };
      glazeFrom.wall.copy(wallColor);
      glazeFrom.body.copy(bodyColor);
      glazeProgress = 0;
      invalidate();
    },
    setTemperature(next) {
      state = { ...state, kelvin: next };
      invalidate();
    },
    setLit(lit) {
      if (lit === state.lit) return;
      state = { ...state, lit };
      pull = 1;
      invalidate();
    },
    resize,
    dispose() {
      disposed = true;
      pause();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      pointer.dispose();
      lamp?.dispose();
      for (const mesh of [room.wall, room.table, room.halo]) mesh.geometry.dispose();
      room.sun.dispose();
      room.bulb.dispose();
      room.fill.dispose();
      materials.dispose();
      environment?.dispose();
      // O React pode recriar a cena no mesmo canvas, que guarda o estado do WebGL.
      renderer.resetState();
      renderer.dispose();
    },
  };
}
