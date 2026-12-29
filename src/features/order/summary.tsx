import type { ReactNode } from "react";
import { formatPrice, formatTotal } from "@/domain/money/format";
import { LampPhoto } from "@/features/lamp-photo/lamp-photo";
import type { OrderItem } from "@/server/order/orders";
import styles from "./order.module.css";

type SummaryProps = {
  /** O recado aparece junto da peça, como em um preço que mudou. */
  items: (OrderItem & { notice?: string })[];
  lit: boolean;
  totalCents: number;
  /** O que vem depois do total. */
  children: ReactNode;
};

/** A compra peça por peça, igual antes e depois de pagar. */
export function Summary({ items, lit, totalCents, children }: SummaryProps) {
  return (
    <section className={styles.summary} aria-labelledby="resumo">
      <h2 id="resumo">Resumo</h2>
      <ul>
        {items.map((item) => (
          <li key={`${item.shapeId}-${item.glazeId}-${item.kelvin}`}>
            {items.length > 1 && (
              <span className={styles.photo}>
                <LampPhoto shape={item.shapeId} glaze={item.glazeId} lit={lit} sizes="160px" />
              </span>
            )}
            <span>
              <strong>{item.shapeName}</strong>
              <br />
              Esmalte {item.glazeName.toLowerCase()}, luz de {item.kelvin}&nbsp;K
              <br />
              {item.quantity} × {formatPrice(item.unitPriceCents)}
              {item.notice && <span className={styles.notice}>{item.notice}</span>}
            </span>
            <span>{formatPrice(item.unitPriceCents * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        <span>Total</span>
        <strong>{formatTotal(totalCents)}</strong>
      </p>
      {children}
    </section>
  );
}
