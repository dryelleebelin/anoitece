import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseToken } from "@/domain/order/order";
import { OrderView } from "@/features/order/order-view";
import { getCatalog } from "@/server/catalog/catalog";
import { getDatabase } from "@/server/db/client";
import { findOrder } from "@/server/order/orders";

export const metadata: Metadata = {
  title: "Seu pedido",
  robots: { index: false, follow: false },
  // O endereço dá acesso ao pedido, então não vai junto quando a pessoa sai da página.
  referrer: "no-referrer",
};

const placedAt = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default async function OrderPage({ params }: PageProps<"/pedido/[token]">) {
  const token = parseToken((await params).token);
  const order = token && (await findOrder(getDatabase(), token));
  if (!order) notFound();

  const { glazes } = await getCatalog();
  const items = order.items.map((item) => {
    const glaze = glazes.find(({ id }) => id === item.glazeId);
    if (!glaze) throw new Error(`Esmalte desconhecido: ${item.glazeId}`);
    return { ...item, glaze };
  });

  return (
    <OrderView
      token={order.token}
      // Mostra o que o banco sabe, sem esperar a Stripe. A página pergunta em seguida.
      initial={{ status: order.status === "pending" ? "confirming" : order.status }}
      placedAt={placedAt.format(order.createdAt)}
      items={items}
      totalCents={order.totalCents}
    />
  );
}
