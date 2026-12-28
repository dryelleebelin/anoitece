import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from "three";

function haloTexture(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponível");
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(255,255,255,.9)");
  gradient.addColorStop(0.35, "rgba(255,255,255,.34)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

function ceramic(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    side: DoubleSide,
  });
}

export function createMaterials() {
  const halo = haloTexture();
  const materials = {
    // Todos com pontilhado, para usarem o mesmo shader. Ele evita faixas visíveis
    // no degradê escuro da parede.
    wall: new MeshStandardMaterial({ roughness: 0.96, dithering: true }),
    table: new MeshStandardMaterial({ roughness: 0.55, dithering: true }),
    shade: ceramic(),
    base: ceramic(),
    filament: new MeshBasicMaterial(),
    string: new MeshStandardMaterial({ color: "#2a1a12", dithering: true }),
    bead: new MeshStandardMaterial({
      color: "#b98142",
      roughness: 0.4,
      metalness: 0.6,
      dithering: true,
    }),
    halo: new MeshBasicMaterial({
      map: halo,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  };
  return {
    ...materials,
    dispose() {
      halo.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}

export type SceneMaterials = ReturnType<typeof createMaterials>;
