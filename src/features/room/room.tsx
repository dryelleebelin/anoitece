"use client";

import { type CSSProperties, type Ref, useRef, useState } from "react";
import type { Catalog, Glaze, Shape } from "@/domain/catalog/types";
import { type Combination, LIGHT_RANGE } from "@/domain/combination/combination";
import { formatPrice } from "@/domain/money/format";
import { NARROW_QUERY } from "@/features/lamp-image/files";
import { LampImage } from "@/features/lamp-image/lamp-image";
import action from "@/styles/action.module.css";
import { Hint, type HintHandle } from "./hint";
import styles from "./room.module.css";
import { useLampScene } from "./use-lamp-scene";
import { useMediaQuery } from "./use-media-query";

type RoomProps = {
  catalog: Catalog;
  shape: Shape;
  glaze: Glaze;
  kelvin: number;
  lit: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onChoose: (change: Partial<Combination>) => void;
  onSwitch: (lit: boolean) => void;
  bagCount: number;
  onOpenBag: () => void;
  onAdd: () => void;
};

export function Room({
  catalog,
  shape,
  glaze,
  kelvin,
  lit,
  titleRef,
  onChoose,
  onSwitch,
  bagCount,
  onOpenBag,
  onAdd,
}: RoomProps) {
  const [hintSeen, setHintSeen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HintHandle>(null);
  const narrow = useMediaQuery(NARROW_QUERY);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const switchLight = (next: boolean) => {
    onSwitch(next);
    setHintSeen(true);
  };

  const ready = useLampScene(
    canvasRef,
    { shape: shape.id, glaze, kelvin, lit },
    {
      onTap: () => switchLight(!lit),
      onAnchorMove: (point) => hintRef.current?.moveTo(point),
      getStage: () => {
        const canvas = canvasRef.current?.getBoundingClientRect();
        const intro = introRef.current?.getBoundingClientRect();
        const controls = controlsRef.current?.getBoundingClientRect();
        if (!window.matchMedia(NARROW_QUERY).matches || !canvas || !intro || !controls) return null;
        return { top: intro.bottom - canvas.top, bottom: controls.top - canvas.top };
      },
    },
    reducedMotion,
  );

  return (
    <section className={styles.room} data-lit={lit} aria-label="Sala">
      <LampImage shape={shape.id} glaze={glaze.id} lit={lit} kelvin={kelvin} />
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        data-ready={ready}
        // Com a cena aberta, quem reconhece o toque na peça é ela.
        onClick={ready ? undefined : () => switchLight(!lit)}
        role="img"
        aria-label={`Luminária ${shape.name} em esmalte ${glaze.name.toLowerCase()} sobre uma mesa, ${lit ? "acesa" : "apagada"}`}
      />

      <header className={styles.header}>
        <span className={styles.brand}>Anoitece</span>
        <nav className={styles.nav} aria-label="Principal">
          <a href="#colecao">Coleção</a>
          <a href="#oficina">Oficina</a>
          <button type="button" onClick={onOpenBag}>
            Sacola <span className={styles.count}>{bagCount}</span>
          </button>
        </nav>
      </header>

      <div ref={introRef} className={styles.intro}>
        <h1 ref={titleRef} tabIndex={-1}>
          {shape.name}
        </h1>
        <p>{shape.description}</p>
      </div>

      {ready && !narrow && (
        <Hint ref={hintRef} hidden={hintSeen}>
          {shape.id === "lua" ? "Toque no globo" : "Puxe a cordinha"}
        </Hint>
      )}

      <div ref={controlsRef} className={styles.controls}>
        <div className={styles.shapes}>
          <p className={styles.label} id="forma">
            Forma
          </p>
          <div className={styles.options} role="group" aria-labelledby="forma">
            {catalog.shapes.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                className={styles.shape}
                aria-pressed={id === shape.id}
                onClick={() => onChoose({ shape: id })}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.glazes}>
          <p className={styles.label} id="esmalte">
            Esmalte <span>{glaze.name}</span>
          </p>
          <div className={styles.options} role="group" aria-labelledby="esmalte">
            {catalog.glazes.map(({ id, name, body }) => (
              <button
                key={id}
                type="button"
                className={styles.glaze}
                aria-label={name}
                aria-pressed={id === glaze.id}
                style={{ "--glaze": body } as CSSProperties}
                onClick={() => onChoose({ glaze: id })}
              >
                <span />
              </button>
            ))}
          </div>
        </div>

        <div className={styles.temperature}>
          <label className={styles.label} htmlFor="luz">
            Luz <span>{kelvin} K</span>
          </label>
          <input
            id="luz"
            type="range"
            min={LIGHT_RANGE.min}
            max={LIGHT_RANGE.max}
            step={LIGHT_RANGE.step}
            value={kelvin}
            aria-valuetext={`${kelvin} kelvin`}
            onChange={(event) => {
              onChoose({ kelvin: event.target.valueAsNumber });
              if (!lit) switchLight(true);
            }}
          />
        </div>

        <button type="button" className={styles.toggle} onClick={() => switchLight(!lit)}>
          {lit ? "Apagar" : "Acender"}
        </button>

        <div className={styles.purchase}>
          <strong>{formatPrice(shape.priceCents)}</strong>
          <button type="button" className={action.action} onClick={onAdd}>
            Pôr na sacola
          </button>
        </div>
      </div>

      <p className="visually-hidden" role="status">
        {hintSeen && (lit ? "Luminária acesa" : "Luminária apagada")}
      </p>
    </section>
  );
}
