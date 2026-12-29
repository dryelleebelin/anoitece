"use client";

import { useEffect, useRef } from "react";
import { type CartLine, MAX_LINES, MAX_QUANTITY, summarize } from "@/domain/cart/cart";
import { formatPrice, formatTotal } from "@/domain/money/format";
import { useLeave } from "@/features/checkout/use-leave";
import { LampPhoto } from "@/features/lamp-photo/lamp-photo";
import action from "@/styles/action.module.css";
import styles from "./bag.module.css";
import { type CartProblem, isProvisional } from "./use-cart";

const PROBLEMS: Record<CartProblem, string> = {
  limit: `O limite é de ${MAX_QUANTITY} unidades por peça.`,
  full: `A sacola aceita até ${MAX_LINES} combinações diferentes.`,
  unavailable: "Esta peça saiu do catálogo.",
  missing: "Esta peça já não estava na sacola.",
  invalid: "Não foi possível mudar a sacola.",
  offline: "O servidor não respondeu. A sacola voltou ao que era. Tente de novo.",
};

type BagProps = {
  open: boolean;
  lines: readonly CartLine[];
  problem: CartProblem | null;
  lit: boolean;
  onClose: () => void;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  /** Verdadeiro quando tudo que está na tela já foi guardado. */
  onSaved: () => Promise<boolean>;
};

export function Bag({
  open,
  lines,
  problem,
  lit,
  onClose,
  onQuantity,
  onRemove,
  onSaved,
}: BagProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { count, totalCents } = summarize(lines);
  const { leaving, leave } = useLeave();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open) dialog?.showModal();
    else dialog?.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.bag}
      aria-labelledby="sacola-titulo"
      onClose={onClose}
      // O clique no fundo chega com o próprio diálogo como alvo.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id="sacola-titulo">Sacola</h2>
          <button ref={closeRef} type="button" onClick={onClose}>
            Fechar
          </button>
        </header>

        {problem && (
          <p className={styles.problem} role="alert">
            {PROBLEMS[problem]}
          </p>
        )}

        {lines.length === 0 ? (
          <div className={styles.empty}>
            <p>Sua sacola está vazia. Escolha uma luminária para começar.</p>
            <button type="button" className={action.action} onClick={onClose}>
              Voltar para a sala
            </button>
          </div>
        ) : (
          <>
            <ul className={styles.lines}>
              {lines.map((line) => (
                <Line
                  key={`${line.shapeId}-${line.glazeId}-${line.kelvin}`}
                  line={line}
                  lit={lit}
                  onQuantity={onQuantity}
                  onRemove={(id) => {
                    onRemove(id);
                    // O botão some com a linha: sem isto, o foco se perderia.
                    closeRef.current?.focus();
                  }}
                />
              ))}
            </ul>
            <p className={styles.total}>
              <span>Total</span>
              <strong>{formatTotal(totalCents)}</strong>
            </p>
            {count > 0 && (
              <button
                type="button"
                className={`${action.action} ${styles.pay}`}
                aria-disabled={leaving}
                onClick={() => void leave(async () => ((await onSaved()) ? "/confirmar" : null))}
              >
                {leaving ? "Abrindo pedido" : "Pagar"}
              </button>
            )}
          </>
        )}

        <p className="visually-hidden" role="status">
          {open &&
            count > 0 &&
            `${count} ${count === 1 ? "peça" : "peças"} na sacola, total de ${formatTotal(totalCents)}`}
        </p>
      </div>
    </dialog>
  );
}

type LineProps = {
  line: CartLine;
  lit: boolean;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
};

function Line({ line, lit, onQuantity, onRemove }: LineProps) {
  const { id, quantity, available, unitPriceCents, seenPriceCents } = line;
  const name = `${line.shapeName}, esmalte ${line.glazeName.toLowerCase()}`;
  const waiting = isProvisional(line);
  const lowest = waiting || quantity <= 1;
  const highest = waiting || quantity >= MAX_QUANTITY;

  return (
    <li className={styles.line} data-available={available}>
      <span className={styles.photo}>
        <LampPhoto shape={line.shapeId} glaze={line.glazeId} lit={lit} sizes="190px" />
      </span>
      <div className={styles.details}>
        <p className={styles.name}>{line.shapeName}</p>
        <p>
          Esmalte {line.glazeName.toLowerCase()}, luz de {line.kelvin}&nbsp;K
        </p>
        {!available && (
          <p className={styles.notice}>Saiu do catálogo e não entra no total. Você pode remover.</p>
        )}
        {available && unitPriceCents !== seenPriceCents && (
          <p className={styles.notice}>
            O preço mudou de {formatPrice(seenPriceCents)} para {formatPrice(unitPriceCents)}.
          </p>
        )}
        <div className={styles.controls}>
          {available && (
            <div className={styles.quantity} role="group" aria-label={`Quantidade de ${name}`}>
              {/* aria-disabled, e não disabled, para o foco não se perder no limite. */}
              <button
                type="button"
                aria-label="Diminuir"
                aria-disabled={lowest}
                onClick={() => !lowest && onQuantity(id, quantity - 1)}
              >
                <Sign />
              </button>
              <span aria-label={`${quantity} de até ${MAX_QUANTITY}`} role="img">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Aumentar"
                aria-disabled={highest}
                onClick={() => !highest && onQuantity(id, quantity + 1)}
              >
                <Sign plus />
              </button>
            </div>
          )}
          <button
            type="button"
            className={styles.remove}
            aria-label={`Remover ${name}`}
            aria-disabled={waiting}
            onClick={() => !waiting && onRemove(id)}
          >
            Remover
          </button>
        </div>
      </div>
      {available && <span className={styles.price}>{formatPrice(unitPriceCents * quantity)}</span>}
    </li>
  );
}

function Sign({ plus = false }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d={plus ? "M8 2v12M2 8h12" : "M2 8h12"} stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
