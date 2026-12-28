import { CylinderGeometry, Group, Mesh, SphereGeometry, Vector3 } from "three";
import type { SceneMaterials } from "./materials";
import { latheGeometry, SHAPE_MODELS, type ShapeId } from "./shapes";

export type Lamp = {
  group: Group;
  /** Desce a cordinha a partir do repouso. */
  dropCord(distance: number): void;
  bulbHeight: number;
  /** Altura e raio totais, para enquadrar a peça. */
  size: { height: number; radius: number };
  /** Onde a dica aponta: a ponta da cordinha ou, no globo, a lateral esquerda. */
  hintAnchor(): Vector3;
  globe: boolean;
  /** Define quais partes projetam sombra para cada luz. */
  castFrom(light: "sun" | "bulb"): void;
  dispose(): void;
};

const STRING_LENGTH = 0.62;
const BEAD_DROP = -0.65;

function createCord(materials: SceneMaterials): Group {
  const cord = new Group();
  const string = new Mesh(new CylinderGeometry(0.012, 0.012, STRING_LENGTH), materials.string);
  const bead = new Mesh(new SphereGeometry(0.062, 20, 14), materials.bead);
  string.position.y = -STRING_LENGTH / 2;
  bead.position.y = BEAD_DROP;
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
    bulbHeight: model.bulbHeight,
    size: {
      height: Math.max(...model.shade.map(([, height]) => height)),
      radius: Math.max(...model.shade.map(([radius]) => radius)),
    },
    hintAnchor() {
      group.updateWorldMatrix(true, true);
      if (cord) return cord.localToWorld(new Vector3(0, BEAD_DROP, 0));
      // Não gira com a peça: o globo é igual de todos os lados.
      return group.position.clone().add(new Vector3(-0.96, model.bulbHeight, 0));
    },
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
