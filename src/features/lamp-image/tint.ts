import { LIGHT_RANGE } from "@/domain/combination/combination";
import { LIGHT_COLORS } from "@/scene/light-colors";

type Rgb = [number, number, number];

/** Parte da luz que chega à imagem já saturada, e por isso não muda tanto quanto a lâmpada. */
const STRENGTH = 0.6;

function linear(hex: string): Rgb {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return [channel(1), channel(3), channel(5)];
}

function lightColor(kelvin: number): Rgb {
  const position = ((kelvin - LIGHT_RANGE.min) / (LIGHT_RANGE.max - LIGHT_RANGE.min)) * 2;
  const [from, to] =
    position <= 1 ? [LIGHT_COLORS[0], LIGHT_COLORS[1]] : [LIGHT_COLORS[1], LIGHT_COLORS[2]];
  const amount = position <= 1 ? position : position - 1;
  const a = linear(from);
  const b = linear(to);
  return [
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ];
}

/** Quanto multiplicar cada canal da imagem, gerada na temperatura inicial. */
export function lightTint(kelvin: number): Rgb {
  const base = lightColor(LIGHT_RANGE.initial);
  const target = lightColor(kelvin);
  return [
    (target[0] / base[0]) ** STRENGTH,
    (target[1] / base[1]) ** STRENGTH,
    (target[2] / base[2]) ** STRENGTH,
  ];
}
