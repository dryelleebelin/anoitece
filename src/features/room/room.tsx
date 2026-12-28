"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { Catalog } from "@/domain/catalog/types";
import { type Combination, combinationQuery, LIGHT_RANGE } from "@/domain/combination/combination";
import { formatPrice } from "@/domain/money/format";
import { NARROW_QUERY } from "@/features/lamp-image/files";
import { LampImage } from "@/features/lamp-image/lamp-image";
import { Hint, type HintHandle } from "./hint";
import styles from "./room.module.css";
import { useLampScene } from "./use-lamp-scene";
import { useMediaQuery } from "./use-media-query";

const URL_DELAY = 200;

type RoomProps = { catalog: Catalog; initial: Combination };

export function Room({ catalog, initial }: RoomProps) {
  const [combination, setCombination] = useState(initial);
  const [lit, setLit] = useState(false);
  const [hintSeen, setHintSeen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HintHandle>(null);
  const narrow = useMediaQuery(NARROW_QUERY);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const shape = catalog.shapes.find(({ id }) => id === combination.shape);
  const glaze = catalog.glazes.find(({ id }) => id === combination.glaze);
  if (!shape || !glaze) throw new Error("Combinação fora do catálogo");

  const switchLight = (next: boolean) => {
    setLit(next);
    setHintSeen(true);
  };
  const choose = (change: Partial<Combination>) =>
    setCombination((current) => ({ ...current, ...change }));

  const ready = useLampScene(
    canvasRef,
    { shape: shape.id, glaze, kelvin: combination.kelvin, lit },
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

  useEffect(() => {
    // Espera a escolha assentar: o Safari limita trocas de endereço em sequência.
    const timer = setTimeout(() => {
      const url = window.location.pathname + combinationQuery(combination) + window.location.hash;
      window.history.replaceState(null, "", url);
    }, URL_DELAY);
    return () => clearTimeout(timer);
  }, [combination]);

  const theme = { "--wall": glaze.wall, "--ink": glaze.ink } as CSSProperties;

  return (
    <section className={styles.room} data-lit={lit} style={theme} aria-label="Sala">
      <LampImage shape={shape.id} glaze={glaze.id} lit={lit} kelvin={combination.kelvin} />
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
      </header>

      <div ref={introRef} className={styles.intro}>
        <h1>{shape.name}</h1>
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
                onClick={() => choose({ shape: id })}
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
                onClick={() => choose({ glaze: id })}
              >
                <span />
              </button>
            ))}
          </div>
        </div>

        <div className={styles.temperature}>
          <label className={styles.label} htmlFor="luz">
            Luz <span>{combination.kelvin} K</span>
          </label>
          <input
            id="luz"
            type="range"
            min={LIGHT_RANGE.min}
            max={LIGHT_RANGE.max}
            step={LIGHT_RANGE.step}
            value={combination.kelvin}
            aria-valuetext={`${combination.kelvin} kelvin`}
            onChange={(event) => {
              choose({ kelvin: event.target.valueAsNumber });
              if (!lit) switchLight(true);
            }}
          />
        </div>

        <button type="button" className={styles.toggle} onClick={() => switchLight(!lit)}>
          {lit ? "Apagar" : "Acender"}
        </button>

        <strong className={styles.price}>{formatPrice(shape.priceCents)}</strong>
      </div>

      <p className="visually-hidden" role="status">
        {hintSeen && (lit ? "Luminária acesa" : "Luminária apagada")}
      </p>
    </section>
  );
}
