import type { GlazeId } from "@/domain/catalog/types";
import type { ShapeId } from "@/scene/shapes";

export type LampPhoto = { shape: ShapeId; glaze: GlazeId; lit: boolean };

/**
 * Enquadramentos gerados por `npm run images`, em unidades da cena. `left` e `above`
 * dizem onde está a base da peça, para o CSS colocar a imagem no mesmo lugar do 3D.
 */
export const VIEWS = {
  sala: { width: 9.5, left: 6.7, widths: [1200, 2400] },
  retrato: { width: 6, height: 12, above: 7, widths: [800, 1600] },
} as const;

/** Em tela estreita, a peça fica no centro, entre o texto e os controles. O CSS repete a condição. */
export const NARROW_QUERY = "(max-width: 820px), (max-aspect-ratio: 1/1)";

export type ViewId = keyof typeof VIEWS;

/** AVIF é bem menor. WebP atende navegadores mais antigos, como o Safari 16.3. */
export const FORMATS = ["avif", "webp"] as const;

export type ImageFormat = (typeof FORMATS)[number];

export function photoPath(
  { shape, glaze, lit }: LampPhoto,
  view: ViewId,
  width: number,
  format: ImageFormat,
): string {
  const state = lit ? "acesa" : "apagada";
  return `/images/luminarias/${shape}-${glaze}-${state}-${view}-${width}.${format}`;
}

export function photoSrcSet(photo: LampPhoto, view: ViewId, format: ImageFormat): string {
  return VIEWS[view].widths
    .map((width) => `${photoPath(photo, view, width, format)} ${width}w`)
    .join(", ");
}
