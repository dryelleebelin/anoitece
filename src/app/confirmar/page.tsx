import type { Metadata } from "next";
import { ConfirmView } from "@/features/checkout/confirm-view";
import { loadVisitorCart } from "@/server/cart/session";
import { getCatalog } from "@/server/catalog/catalog";

export const metadata: Metadata = {
  title: "Confirme seu pedido | Anoitece",
  robots: { index: false, follow: false },
};

export default async function ConfirmPage() {
  const lines = await loadVisitorCart();
  const { glazes } = await getCatalog();
  return (
    <ConfirmView
      lines={lines.map((line) => {
        const glaze = glazes.find(({ id }) => id === line.glazeId);
        if (!glaze) throw new Error(`Esmalte desconhecido: ${line.glazeId}`);
        return { ...line, glaze };
      })}
    />
  );
}
