import type { CSSProperties } from "react";
import {
  type LampPhoto as Photo,
  photoPath,
  photoSrcSet,
  VIEWS,
} from "@/features/lamp-image/files";
import { shapeSize } from "@/scene/shapes";
import styles from "./lamp-photo.module.css";

const { retrato } = VIEWS;

type LampPhotoProps = Photo & {
  /** Largura da foto em relação à tela, para o navegador escolher o arquivo. */
  sizes: string;
  alt?: string;
};

/** Foto da peça que preenche o espaço dado, com a luminária sempre no centro. */
export function LampPhoto({ sizes, alt = "", ...photo }: LampPhotoProps) {
  const placement = {
    "--tall": shapeSize(photo.shape).height,
    "--photo-width": retrato.width,
    "--photo-height": retrato.height,
    "--photo-above": retrato.above,
  } as CSSProperties;

  return (
    <picture className={styles.photo} style={placement}>
      <source type="image/avif" srcSet={photoSrcSet(photo, "retrato", "avif")} sizes={sizes} />
      <img
        src={photoPath(photo, "retrato", retrato.widths[0], "webp")}
        srcSet={photoSrcSet(photo, "retrato", "webp")}
        sizes={sizes}
        alt={alt}
        loading="lazy"
        draggable={false}
      />
    </picture>
  );
}
