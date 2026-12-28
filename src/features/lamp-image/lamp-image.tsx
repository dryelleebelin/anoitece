"use client";

import { type CSSProperties, useId, useState } from "react";
import type { GlazeId } from "@/domain/catalog/types";
import { LIGHT_RANGE } from "@/domain/combination/combination";
import { LAMP_ROOM, NARROW, visibleUnits, WIDE } from "@/scene/framing";
import { shapeSize, type ShapeId } from "@/scene/shapes";
import { FORMATS, NARROW_QUERY, photoPath, photoSrcSet, VIEWS } from "./files";
import styles from "./lamp-image.module.css";
import { lightTint } from "./tint";

type Photo = { shape: ShapeId; glaze: GlazeId };

type LampImageProps = Photo & { lit: boolean; kelvin: number };

const { sala, retrato } = VIEWS;

/** Os números do enquadramento da cena, para o CSS colocar a imagem no mesmo lugar. */
function placement(shape: ShapeId) {
  const { height, radius } = shapeSize(shape);
  return {
    "--wide-units": visibleUnits(WIDE),
    "--lamp-ratio": WIDE.lampRatio,
    "--lamp-limit": WIDE.lampLimit,
    "--sala-width": sala.width,
    "--sala-left": sala.left,
    "--narrow-units": visibleUnits(NARROW),
    "--tall": height + LAMP_ROOM.base + LAMP_ROOM.top,
    "--base-room": LAMP_ROOM.base,
    "--diameter": (radius * 2) / LAMP_ROOM.side,
    "--retrato-width": retrato.width,
    "--retrato-height": retrato.height,
    "--retrato-above": retrato.above,
  } as CSSProperties;
}

/**
 * A sala em imagem: aparece antes do 3D e fica no lugar dele quando não há WebGL,
 * quando a pessoa economiza dados ou quando o aparelho é lento.
 */
export function LampImage({ shape, glaze, lit, kelvin }: LampImageProps) {
  const filterId = useId();
  const [layers, setLayers] = useState<Photo[]>([{ shape, glaze }]);
  const newest = layers.at(-1);
  if (newest?.shape !== shape || newest.glaze !== glaze) {
    setLayers([...layers.filter((l) => l.shape !== shape || l.glaze !== glaze), { shape, glaze }]);
  }
  const [red, green, blue] = lightTint(kelvin);
  const tinted = kelvin !== LIGHT_RANGE.initial;

  return (
    <div className={styles.frame} aria-hidden="true">
      <svg width="0" height="0" className={styles.filters}>
        <filter id={filterId}>
          <feColorMatrix values={`${red} 0 0 0 0  0 ${green} 0 0 0  0 0 ${blue} 0 0  0 0 0 1 0`} />
        </filter>
      </svg>
      {layers.map((photo, index) => (
        <div
          key={`${photo.shape}-${photo.glaze}`}
          className={styles.layer}
          data-entering={index > 0}
          style={placement(photo.shape)}
          // A imagem anterior só sai quando a nova terminou de aparecer.
          onAnimationEnd={() => setLayers((current) => current.slice(current.indexOf(photo)))}
        >
          <Picture photo={photo} lit={false} />
          <div
            className={styles.lit}
            data-visible={lit}
            style={tinted ? { filter: `url(#${filterId})` } : undefined}
          >
            <Picture photo={photo} lit />
          </div>
        </div>
      ))}
    </div>
  );
}

function Picture({ photo, lit }: { photo: Photo; lit: boolean }) {
  const file = { ...photo, lit };
  return (
    <picture>
      {FORMATS.map((format) => (
        <source
          key={format}
          media={NARROW_QUERY}
          type={`image/${format}`}
          srcSet={photoSrcSet(file, "retrato", format)}
          sizes="max(100vw, 80vh)"
        />
      ))}
      <source type="image/avif" srcSet={photoSrcSet(file, "sala", "avif")} sizes="240vh" />
      <img
        src={photoPath(file, "sala", sala.widths[0], "webp")}
        srcSet={photoSrcSet(file, "sala", "webp")}
        sizes="240vh"
        alt=""
        fetchPriority={lit ? "low" : "high"}
        draggable={false}
        // A camada só entra depois da imagem pronta, para não piscar.
        ref={(image) => {
          if (image?.complete) image.dataset.loaded = "true";
        }}
        onLoad={(event) => (event.currentTarget.dataset.loaded = "true")}
      />
    </picture>
  );
}
