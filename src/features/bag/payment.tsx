import { useEffect, useState } from "react";
import type { CheckoutError, CheckoutResult } from "@/server/payments/checkout";
import action from "@/styles/action.module.css";
import styles from "./bag.module.css";

const PROBLEMS: Record<CheckoutError | "offline", string> = {
  empty: "Não há nada para pagar. As peças da sacola saíram do catálogo.",
  busy: "Já existe um pagamento sendo aberto para esta sacola. Tente de novo em instantes.",
  payment: "A página de pagamento não abriu. Sua sacola continua aqui. Tente de novo.",
  offline: "O servidor não respondeu. Sua sacola continua aqui. Tente de novo.",
};

/** O aviso de demonstração fica junto do botão: ninguém paga sem passar por ele. */
export function Payment({ onPay }: { onPay: () => Promise<CheckoutResult | null> }) {
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);

  useEffect(() => {
    if (!opening) return;
    // Voltar pelo navegador traz esta página como estava, com a sacola de antes de pagar.
    const refresh = (event: PageTransitionEvent) => event.persisted && window.location.reload();
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, [opening]);

  const open = async () => {
    setOpening(true);
    setProblem(null);
    try {
      const result = await onPay();
      if (result && "url" in result) return window.location.assign(result.url);
      setProblem(result?.error ?? null);
    } catch {
      setProblem("offline");
    }
    setOpening(false);
  };

  return (
    <div className={styles.payment}>
      {problem && (
        <p className={styles.problem} role="alert">
          {PROBLEMS[problem]}
        </p>
      )}
      <p id="aviso-pagamento">
        Esta loja é uma demonstração: nada será cobrado nem enviado. Na próxima tela, não use dados
        reais. Pague com o cartão de teste <strong>4242 4242 4242 4242</strong>, qualquer validade
        futura e qualquer código.
      </p>
      <button
        type="button"
        className={action.action}
        aria-describedby="aviso-pagamento"
        aria-disabled={opening}
        onClick={() => !opening && void open()}
      >
        {opening ? "Abrindo pagamento" : "Pagar"}
      </button>
    </div>
  );
}
