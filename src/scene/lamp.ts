import { CylinderGeometry, Group, Mesh, SphereGeometry } from "three";
import type { SceneMaterials } from "./materials";
import { latheGeometry, SHAPE_MODELS, type ShapeId } from "./shapes";

export type Lamp = {
  group: Group;
  cord: Group | null;
  /** Desce a cordinha a partir do repouso. */
  dropCord(distance: number): void;
  bulbHeight: number;
  globe: boolean;
  /** Define quais partes projetam sombra para cada luz. */
  castFrom(light: "sun" | "bulb"): void;
  dispose(): void;
};

const STRING_LENGTH = 0.62;

function createCord(materials: SceneMaterials): Group {
  const cord = new Group();
  const string = new Mesh(new CylinderGeometry(0.012, 0.012, STRING_LENGTH), materials.string);
  const bead = new Mesh(new SphereGeometry(0.062, 20, 14), materials.bead);
  string.position.y = -STRING_LENGTH / 2;
  bead.position.y = -0.65;
  cord.add(string, bead);
  return cord;
}

export function createLamp(shape: ShapeId, materials: SceneMaterials): Lamp {
  const model = SHAPE_MODELS[shape];
  const group = new Group();

  const base = new Mesh(latheGeometry(model.base, 96), materials.base);
  const shade = new Mesh(latheGeometry(model.shade, 128), materials.shade);
  const filament = new Mesh(new SphereGeometry(0.15, 24, 16), materials.filament);
  base.receiveShadow = true;
  // O globo se ilumina por dentro: receber sombra da própria lâmpada o mancharia.
  shade.receiveShadow = !model.globe;
  filament.position.y = model.bulbHeight - (model.globe ? 0 : 0.06);
  group.add(base, shade, filament);

  const cord = model.cord ? createCord(materials) : null;
  if (cord && model.cord) {
    cord.position.set(...model.cord);
    group.add(cord);
  }

  return {
    group,
    cord,
    bulbHeight: model.bulbHeight,
    globe: model.globe,
    dropCord(distance) {
      if (cord && model.cord) cord.position.y = model.cord[1] - distance;
    },
    castFrom(light) {
      const fromSun = light === "sun";
      base.castShadow = fromSun;
      shade.castShadow = fromSun || !model.globe;
      cord?.traverse((part) => {
        part.castShadow = fromSun;
      });
    },
    dispose() {
      group.removeFromParent();
      group.traverse((part) => {
        if (part instanceof Mesh) part.geometry.dispose();
      });
    },
  };
}
