import { Color, MathUtils } from "three";
import { LIGHT_RANGE } from "../domain/combination/combination";
import { LIGHT_COLORS } from "./light-colors";

export type GlazeColors = { body: string; wall: string };

type LightingInput = { lit: number; kelvin: number; glaze: GlazeColors; globe: boolean };

const { clamp, lerp, smoothstep } = MathUtils;

// Ponto da transição em que a sombra troca de luz.
const SHADOW_SWAP = 0.2;

/** Vai de âmbar a creme e a branco azulado, de 2200 a 4000 K. */
export function temperatureColor(kelvin: number): Color {
  const t = clamp((kelvin - LIGHT_RANGE.min) / (LIGHT_RANGE.max - LIGHT_RANGE.min), 0, 1);
  const [warm, neutral, cool] = LIGHT_COLORS;
  return new Color(warm)
    .lerp(new Color(neutral), Math.min(1, t * 2))
    .lerp(new Color(cool), Math.max(0, t * 2 - 1));
}

/**
 * Só uma luz projeta sombra por vez. A do dia some antes da troca e a da
 * lâmpada aparece depois, então a troca acontece com as duas invisíveis.
 */
export function shadowsFor(lit: number) {
  return {
    caster: lit < SHADOW_SWAP ? ("sun" as const) : ("bulb" as const),
    sun: 1 - smoothstep(lit, 0, SHADOW_SWAP),
    bulb: smoothstep(lit, SHADOW_SWAP, 0.5),
  };
}

export function lightingFor({ lit, kelvin, glaze, globe }: LightingInput) {
  const light = temperatureColor(kelvin);
  return {
    light,
    emissive: new Color(glaze.body).lerp(light, globe ? 0.62 : 0.34),
    haloColor: light.clone().lerp(new Color(glaze.wall), 0.45),
    glow: lit * (globe ? 1.35 : 0.62),
    sun: lerp(1.75, 0.03, lit),
    // Um pouco acima do protótipo: o three 0.188 reflete menos o ambiente que o 0.169.
    environment: lerp(0.47, 0.037, lit),
    bulb: lit * (globe ? 13 : 15),
    fill: lit * (globe ? 1.2 : 2.2),
    halo: lit * 0.42,
    filament: lerp(0.75, 1.6, lit),
  };
}
