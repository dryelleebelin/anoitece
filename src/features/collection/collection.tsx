"use client";

import { type MouseEvent, useEffect, useRef } from "react";
import type { Catalog, Glaze, Shape } from "@/domain/catalog/types";
import {
  type Combination,
  combinationPath,
  DEFAULT_COMBINATION,
} from "@/domain/combination/combination";
import { formatPrice } from "@/domain/money/format";
import { LampPhoto } from "@/features/lamp-photo/lamp-photo";
import styles from "./collection.module.css";

/** Curadoria da vitrine: a forma, o esmalte e a parte da largura da página. */
const SHOWCASE: readonly { shape: Shape["id"]; glaze: Glaze["id"]; sizes: string }[] = [
  { shape: "lua", glaze: "tomate", sizes: "(max-width: 820px) 200vw, 98vw" },
  { shape: "cogumelo", glaze: "anil", sizes: "(max-width: 820px) 200vw, 76vw" },
  { shape: "sino", glaze: "manteiga", sizes: "(max-width: 820px) 200vw, 60vw" },
  { shape: "cogumelo", glaze: "leite", sizes: "(max-width: 820px) 100vw, 70vw" },
  { shape: "lua", glaze: "manteiga", sizes: "(max-width: 820px) 100vw, 60vw" },
];

type CollectionProps = { catalog: Catalog; onChoose: (choice: Partial<Combination>) => void };

export function Collection({ catalog, onChoose }: CollectionProps) {
  const listRef = useRef<HTMLUListElement>(null);

  // Sem mouse, acende a peça que está no meio da tela.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !window.matchMedia("(hover: none)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute("data-near", isIntersecting);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const item of list.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  const pieces = SHOWCASE.flatMap(({ sizes, ...choice }) => {
    const shape = catalog.shapes.find(({ id }) => id === choice.shape);
    const glaze = catalog.glazes.find(({ id }) => id === choice.glaze);
    return shape && glaze ? [{ shape, glaze, sizes }] : [];
  });

  const open = (event: MouseEvent, choice: Partial<Combination>) => {
    // Abrir em outra aba continua funcionando como em qualquer link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onChoose(choice);
  };

  return (
    <section id="colecao" className={styles.collection} aria-labelledby="colecao-titulo">
      <h2 id="colecao-titulo">Chegue perto e elas acendem</h2>
      <ul ref={listRef} className={styles.grid}>
        {pieces.map(({ shape, glaze, sizes }) => (
          <li key={`${shape.id}-${glaze.id}`}>
            <a
              href={combinationPath({
                shape: shape.id,
                glaze: glaze.id,
                kelvin: DEFAULT_COMBINATION.kelvin,
              })}
              onClick={(event) => open(event, { shape: shape.id, glaze: glaze.id })}
            >
              <span className={styles.photo}>
                <LampPhoto shape={shape.id} glaze={glaze.id} lit={false} sizes={sizes} />
                <span className={styles.lit}>
                  <LampPhoto shape={shape.id} glaze={glaze.id} lit sizes={sizes} />
                </span>
              </span>
              <span className={styles.caption}>
                <span>
                  {shape.name}, {glaze.name.toLowerCase()}
                </span>
                <span>{formatPrice(shape.priceCents)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
