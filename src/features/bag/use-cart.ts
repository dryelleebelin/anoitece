import { startTransition, useEffect, useEffectEvent, useOptimistic, useRef, useState } from "react";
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

/** Quem volta pelo navegador recebe a página guardada, com a sacola de quando ela abriu. */
let leftBefore = false;

/**
 * A mudança aparece na hora e, se o servidor recusar ou não responder, a tela
 * volta sozinha para a última sacola confirmada.
 */
export function useCart(initial: CartLine[]) {
  const [confirmed, setConfirmed] = useState<readonly CartLine[]>(initial);
  const [lines, preview] = useOptimistic(confirmed, applyChange);
  const [problem, setProblem] = useState<CartProblem | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const failures = useRef(0);

  /**
   * Um envio por vez, na ordem dos cliques. O Next.js também enfileira, mas larga a fila
   * quando o endereço muda, e a sacola pode mudar logo depois de trocar o esmalte.
   */
  const inOrder = <T>(request: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(request);
    queue.current = result.catch(() => undefined);
    return result;
  };

  const run = (request: () => Promise<CartResponse>, change?: CartChange) =>
    startTransition(async () => {
      if (change) preview(change);
      try {
        const response = await inOrder(request);
        if (response.error) failures.current += 1;
        startTransition(() => {
          setConfirmed(response.lines);
          if (change) setProblem(response.error ?? null);
        });
      } catch {
        failures.current += 1;
        startTransition(() => setProblem("offline"));
      }
    });

  const onReturn = useEffectEvent(() => run(readCart));
  useEffect(() => {
    if (leftBefore) onReturn();
    return () => {
      leftBefore = true;
    };
  }, []);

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
    /**
     * Espera a sacola terminar de ser guardada, para seguir com o que está na tela. Falso
     * se uma mudança falhar na espera: a sacola voltou atrás e a pessoa precisa ver antes.
     */
    saved: (): Promise<boolean> => {
      const before = failures.current;
      return inOrder(async () => failures.current === before);
    },
  };
}
