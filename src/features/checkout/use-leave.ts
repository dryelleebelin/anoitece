import { useEffect, useState } from "react";

/** Sai para outra página, com o botão ocupado até ela abrir. */
export function useLeave() {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!leaving) return;
    // Voltar pelo navegador pode trazer esta página como estava, com a sacola de antes.
    const refresh = (event: PageTransitionEvent) => event.persisted && window.location.reload();
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, [leaving]);

  /** Sem endereço, a pessoa continua onde está. */
  const leave = async (findUrl: () => Promise<string | null>) => {
    if (leaving) return;
    setLeaving(true);
    const url = await findUrl();
    if (url) window.location.assign(url);
    else setLeaving(false);
  };

  return { leaving, leave };
}
