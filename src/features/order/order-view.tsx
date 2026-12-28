"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useState } from "react";
import type { Glaze } from "@/domain/catalog/types";
import { formatPrice, formatTotal } from "@/domain/money/format";
import { LampImage } from "@/features/lamp-image/lamp-image";
import { LampPhoto } from "@/features/lamp-photo/lamp-photo";
import type { OrderItem } from "@/server/order/orders";
import { cancelPayment, checkPayment } from "@/server/payments/actions";
import type { PaymentState } from "@/server/payments/checkout";
import action from "@/styles/action.module.css";
import styles from "./order.module.css";

const POLL = 3000;

const STATES: Record<PaymentState["status"], { title: string; text: string }> = {
  confirming: {
    title: "Confirmando pagamento",
    text: "A Stripe ainda está respondendo. Esta página se atualiza sozinha.",
  },
  open: {
    title: "Pagamento em aberto",
    text: "O pagamento não foi concluído. Sua sacola continua guardada.",
  },
  paid: {
    title: "Pedido pago",
    text: "O pagamento de teste foi confirmado. Nada foi cobrado e nada será enviado.",
  },
  expired: {
    title: "Pedido expirado",
    text: "O prazo para pagar terminou. Sua sacola continua guardada para você tentar de novo.",
  },
  canceled: {
    title: "Pedido cancelado",
    text: "Nenhum pagamento foi feito. Sua sacola continua guardada.",
  },
};

type OrderViewProps = {
  token: string;
  initial: PaymentState;
  placedAt: string;
  items: (OrderItem & { glaze: Glaze })[];
  totalCents: number;
};

export function OrderView({ token, initial, placedAt, items, totalCents }: OrderViewProps) {
  const { state, problem, canceling, cancel } = usePayment(token, initial);
  const [first] = items;
  if (!first) throw new Error("Pedido sem itens");
  const { wall, ink } = first.glaze;
  // A luminária acende quando o pagamento é confirmado, e a página anoitece junto.
  const lit = state.status === "paid";
  const { title, text } = STATES[state.status];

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
      <main className={styles.order}>
        <div className={styles.scene}>
          <LampImage shape={first.shapeId} glaze={first.glazeId} lit={lit} kelvin={first.kelvin} />
        </div>

        <header className={styles.header}>
          <Link href="/">Anoitece</Link>
        </header>

        <div className={styles.state}>
          <div role="status">
            <h1>{title}</h1>
            <p>{text}</p>
          </div>
          {problem && (
            <p className={styles.problem} role="alert">
              {problem}
            </p>
          )}
          <div className={styles.actions}>
            {state.status === "open" && (
              <>
                <a className={action.action} href={state.url}>
                  Continuar pagamento
                </a>
                <button
                  type="button"
                  className={styles.cancel}
                  aria-disabled={canceling}
                  onClick={() => !canceling && void cancel()}
                >
                  {canceling ? "Cancelando" : "Cancelar pedido"}
                </button>
              </>
            )}
            {["paid", "expired", "canceled"].includes(state.status) && (
              <Link className={action.action} href="/">
                Voltar para a loja
              </Link>
            )}
          </div>
        </div>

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
                  Esmalte {item.glazeName.toLowerCase()}, luz de {item.kelvin} K
                  <br />
                  {item.quantity} × {formatPrice(item.unitPriceCents)}
                </span>
                <span>{formatPrice(item.unitPriceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}>
            <span>Total</span>
            <strong>{formatTotal(totalCents)}</strong>
          </p>
          <p>Pedido feito em {placedAt}.</p>
          <p>Anoitece é uma marca fictícia, criada como estudo. O pagamento é só de teste.</p>
        </section>
      </main>
    </div>
  );
}

/** Pergunta de tempos em tempos enquanto o pagamento não se resolve. */
function usePayment(token: string, initial: PaymentState) {
  const [state, setState] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const { status } = state;

  useEffect(() => {
    if (status !== "confirming" && status !== "open") return;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;

    const check = async () => {
      try {
        const next = await checkPayment(token);
        if (!active) return;
        if (next) setState(next);
        setProblem(null);
      } catch {
        if (!active) return;
        setProblem("Não foi possível falar com o servidor. Vamos tentar de novo em instantes.");
      }
      // Com o pagamento em aberto, só vale perguntar de novo quando a pessoa volta à página.
      if (status === "confirming") timer = setTimeout(check, POLL);
    };
    const onReturn = () => {
      if (document.visibilityState === "visible") void check();
    };

    if (status === "confirming") void check();
    else document.addEventListener("visibilitychange", onReturn);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [status, token]);

  const cancel = async () => {
    setCanceling(true);
    try {
      const next = await cancelPayment(token);
      if (next) setState(next);
      setProblem(null);
    } catch {
      setProblem("O pedido não foi cancelado, porque a Stripe não respondeu. Tente de novo.");
    }
    setCanceling(false);
  };

  return { state, problem, canceling, cancel };
}
