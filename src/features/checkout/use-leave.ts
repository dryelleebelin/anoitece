import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Sai para outra página, com o botão ocupado até ela abrir. */
export function useLeave() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!leaving) return;
    // Voltar pelo navegador pode trazer esta página como estava, com a sacola de antes.
    const refresh = (event: PageTransitionEvent) => event.persisted && window.location.reload();
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, [leaving]);

  /**
   * Sem endereço, a pessoa continua onde está. Dentro da loja, quem navega é o Next.js: se o
   * navegador saísse no meio de uma atualização da página, ele a traria de volta para cá.
   */
  const leave = async (findUrl: () => Promise<string | null>) => {
    if (leaving) return;
    setLeaving(true);
    const url = await findUrl();
    if (!url) setLeaving(false);
    else if (url.startsWith("/")) router.push(url as Route);
    else window.location.assign(url);
  };

  return { leaving, leave };
}
