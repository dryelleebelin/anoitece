import { startTransition, useOptimistic, useState } from "react";
import { applyChange, type CartChange, type CartLine } from "@/domain/cart/cart";
import {
  addToCart,
  type CartResponse,
  changeQuantity,
  readCart,
  removeFromCart,
} from "@/server/cart/actions";

export type CartProblem = NonNullable<CartResponse["error"]> | "offline";

/** Prefixo da linha que só existe na tela, até o servidor responder. */
const PROVISIONAL = "nova-";

export const isProvisional = ({ id }: CartLine) => id.startsWith(PROVISIONAL);

/**
 * A mudança aparece na hora e, se o servidor recusar ou não responder, a tela
 * volta sozinha para a última sacola confirmada.
 */
export function useCart(initial: CartLine[]) {
  const [confirmed, setConfirmed] = useState<readonly CartLine[]>(initial);
  const [lines, preview] = useOptimistic(confirmed, applyChange);
  const [problem, setProblem] = useState<CartProblem | null>(null);

  const run = (request: () => Promise<CartResponse>, change?: CartChange) =>
    startTransition(async () => {
      if (change) preview(change);
      try {
        const response = await request();
        startTransition(() => {
          setConfirmed(response.lines);
          if (change) setProblem(response.error ?? null);
        });
      } catch {
        startTransition(() => setProblem("offline"));
      }
    });

  return {
    lines,
    problem,
    refresh: () => {
      setProblem(null);
      run(readCart);
    },
    add: (line: Omit<CartLine, "id">) =>
      run(() => addToCart({ shape: line.shapeId, glaze: line.glazeId, kelvin: line.kelvin }), {
        type: "add",
        line: { ...line, id: `${PROVISIONAL}${crypto.randomUUID()}` },
      }),
    setQuantity: (id: string, quantity: number) =>
      run(() => changeQuantity(id, quantity), { type: "quantity", id, quantity }),
    remove: (id: string) => run(() => removeFromCart(id), { type: "remove", id }),
  };
}
