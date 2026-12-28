import { type ReactNode, type Ref, useImperativeHandle, useRef } from "react";
import type { HintAnchor } from "@/scene/create-lamp-scene";
import styles from "./room.module.css";

export type HintHandle = { moveTo(anchor: HintAnchor): void };

type HintProps = { ref: Ref<HintHandle>; hidden: boolean; children: ReactNode };

const GAP = 12;
const LINE = 34;
const SHORTEST_LINE = 12;
const SCREEN_MARGIN = 16;

/** Texto que aponta para a cordinha. Encurta a linha, ou desce, para nunca ser cortado. */
export function Hint({ ref, hidden, children }: HintProps) {
  const element = useRef<HTMLSpanElement>(null);

  useImperativeHandle(ref, () => ({
    moveTo({ x, y, side }) {
      const hint = element.current;
      const room = hint?.parentElement;
      if (!hint || !room) return;
      hint.dataset.side = side;
      if (side === "left") {
        hint.style.setProperty("--line", `${LINE}px`);
        hint.style.transform = `translate(calc(${x - GAP}px - 100%), ${y}px)`;
        return;
      }
      const text = hint.firstElementChild?.getBoundingClientRect().width ?? 0;
      const free = room.clientWidth - SCREEN_MARGIN - x - GAP * 2 - text;
      const below = free < SHORTEST_LINE;
      hint.dataset.below = String(below);
      hint.style.setProperty("--line", `${Math.min(LINE, Math.max(0, free))}px`);
      const left = below ? Math.min(x - GAP, room.clientWidth - SCREEN_MARGIN - text) : x + GAP;
      hint.style.transform = `translate(${left}px, ${y}px)`;
    },
  }));

  return (
    <span ref={element} className={styles.hint} data-hidden={hidden} aria-hidden>
      <span>{children}</span>
    </span>
  );
}
