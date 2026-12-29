"use client";

import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import type { Glaze } from "@/domain/catalog/types";
import { DEFAULT_COMBINATION, LIGHT_RANGE } from "@/domain/combination/combination";
import { LampImage } from "@/features/lamp-image/lamp-image";
import type { ShapeId } from "@/scene/shapes";
import styles from "./lamp-page.module.css";

/** Não vem do banco: as páginas de erro precisam abrir mesmo quando ele não responde. */
const DEFAULT_GLAZE = { id: DEFAULT_COMBINATION.glaze, wall: "#bda6d6", ink: "#1d1230" };

/** Quantas peças cabem na sala ao mesmo tempo. As outras aparecem no resumo. */
const MAX_LAMPS = 3;

export type PageLamp = {
  shape: ShapeId;
  glaze: Pick<Glaze, "id" | "wall" | "ink">;
  kelvin: number;
};

const DEFAULT_LAMP: PageLamp = {
  shape: DEFAULT_COMBINATION.shape,
  glaze: DEFAULT_GLAZE,
  kelvin: LIGHT_RANGE.initial,
};

type LampPageProps = {
  title: string;
  text: string;
  /** O que deu errado na última ação, se algo deu. */
  problem?: string | null;
  /** Botões logo abaixo do texto. */
  actions?: ReactNode;
  /** O que mais a página tem, no fim da coluna. */
  children?: ReactNode;
  /** A primeira dá as cores da página. */
  lamps?: PageLamp[];
  lit?: boolean;
};

/** Página de uma mensagem só, na mesma sala: texto à esquerda e luminária à direita. */
export function LampPage({
  title,
  text,
  problem,
  actions,
  children,
  lamps = [DEFAULT_LAMP],
  lit = false,
}: LampPageProps) {
  const { wall, ink } = (lamps[0] ?? DEFAULT_LAMP).glaze;
  const shown = lamps
    .slice(0, MAX_LAMPS)
    .map(({ shape, glaze, kelvin }) => (
      <LampImage
        key={`${shape}-${glaze.id}-${kelvin}`}
        shape={shape}
        glaze={glaze.id}
        lit={lit}
        kelvin={kelvin}
      />
    ));

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--wall", wall);
    root.style.setProperty("--ink", ink);
    root.toggleAttribute("data-night", lit);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", lit ? ink : wall);
    return () => root.removeAttribute("data-night");
  }, [wall, ink, lit]);

  return (
    <div
      className={styles.house}
      data-lit={lit}
      style={{ "--wall": wall, "--ink": ink } as CSSProperties}
    >
      <main className={styles.page}>
        <div className={styles.scene}>
          {shown.length > 1 ? (
            <div className={styles.stack}>
              {shown.map((lamp) => (
                <div key={lamp.key}>{lamp}</div>
              ))}
            </div>
          ) : (
            shown
          )}
        </div>
        <header className={styles.header}>
          <Link href="/">Anoitece</Link>
        </header>
        <div className={styles.message}>
          <div role="status">
            <h1>{title}</h1>
            <p>{text}</p>
          </div>
          {problem && (
            <p className={styles.problem} role="alert">
              {problem}
            </p>
          )}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
