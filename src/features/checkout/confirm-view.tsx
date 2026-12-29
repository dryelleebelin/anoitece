"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type CartLine, reviewKey, summarize } from "@/domain/cart/cart";
import type { Glaze } from "@/domain/catalog/types";
import { combinationQuery } from "@/domain/combination/combination";
import { formatPrice } from "@/domain/money/format";
import { LampPage } from "@/features/lamp-page/lamp-page";
import { Summary } from "@/features/order/summary";
import { pay } from "@/server/payments/actions";
import type { CheckoutError } from "@/server/payments/checkout";
import action from "@/styles/action.module.css";
import styles from "./confirm.module.css";
import { useLeave } from "./use-leave";

const PROBLEMS: Record<CheckoutError | "offline", string> = {
  empty: "Não há mais nada para pagar nesta sacola.",
  changed: "A sacola ou um preço mudou. O resumo já está atualizado: confira antes de seguir.",
  busy: "Já existe um pagamento sendo aberto para esta sacola. Tente de novo em instantes.",
  payment: "A página de pagamento não abriu. Sua sacola continua guardada. Tente de novo.",
  offline: "O servidor não respondeu. Sua sacola continua guardada. Tente de novo.",
};

type ConfirmViewProps = { lines: (CartLine & { glaze: Glaze })[] };

/** Última parada na loja: a pessoa vê tudo que vai pagar antes de sair para a Stripe. */
export function ConfirmView({ lines }: ConfirmViewProps) {
  const router = useRouter();
  const { leaving, leave } = useLeave();
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const items = lines.filter(({ available }) => available);
  const missing = lines.filter(({ available }) => !available);
  const [first] = items;

  if (!first) {
    return (
      <LampPage
        title="Nada para pagar"
        text={
          missing.length > 0
            ? "As peças da sua sacola saíram do catálogo. Escolha outra luminária para continuar."
            : "Sua sacola está vazia. Escolha uma luminária para começar."
        }
        actions={
          <Link className={action.action} href="/">
            Voltar para a loja
          </Link>
        }
      />
    );
  }

  const openPayment = async () => {
    setProblem(null);
    try {
      const result = await pay(reviewKey(lines));
      if ("url" in result) return result.url;
      setProblem(result.error);
      if (result.error === "changed" || result.error === "empty") router.refresh();
    } catch {
      setProblem("offline");
    }
    return null;
  };

  const query = new URLSearchParams(
    combinationQuery({ shape: first.shapeId, glaze: first.glazeId, kelvin: first.kelvin }),
  );
  query.set("sacola", "aberta");

  return (
    <LampPage
      title="Confirme seu pedido"
      text="Confira as peças, a luz e o total. O pagamento vem depois."
      lamps={items.map(({ shapeId, glaze, kelvin }) => ({ shape: shapeId, glaze, kelvin }))}
      lit
    >
      <Summary
        items={items.map((item) => ({
          ...item,
          notice:
            item.unitPriceCents === item.seenPriceCents
              ? undefined
              : `O preço mudou de ${formatPrice(item.seenPriceCents)} para ${formatPrice(item.unitPriceCents)}.`,
        }))}
        lit
        totalCents={summarize(items).totalCents}
      >
        <div className={styles.payment}>
          {missing.map((line) => (
            <p key={line.id} className={styles.problem}>
              {line.shapeName}, esmalte {line.glazeName.toLowerCase()}, saiu do catálogo e ficou
              fora deste pedido.
            </p>
          ))}
          <p id="aviso-pagamento">
            Esta loja é uma demonstração: nada será cobrado nem enviado. Na próxima tela, não use
            dados reais. Pague com o cartão de teste <strong>4242 4242 4242 4242</strong>, qualquer
            validade futura e qualquer código.
          </p>
          {problem && (
            <p className={styles.problem} role="alert">
              {PROBLEMS[problem]}
            </p>
          )}
          <button
            type="button"
            className={action.action}
            aria-describedby="aviso-pagamento"
            aria-disabled={leaving}
            onClick={() => void leave(openPayment)}
          >
            {leaving ? "Abrindo pagamento" : "Ir para o pagamento"}
          </button>
          <Link className={styles.edit} href={`/?${query}`}>
            Mudar a sacola
          </Link>
        </div>
      </Summary>
    </LampPage>
  );
}
