import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { parseToken } from "@/domain/order/order";
import { OrderView } from "@/features/order/order-view";
import { getCatalog } from "@/server/catalog/catalog";
import { getDatabase } from "@/server/db/client";
import { findOrder } from "@/server/order/orders";

type Props = PageProps<"/pedido/[token]">;

const loadOrder = cache((token: string) => findOrder(getDatabase(), token));

async function findVisitorOrder(params: Props["params"]) {
  const token = parseToken((await params).token);
  const order = token && (await loadOrder(token));
  if (!order) notFound();
  return order;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await findVisitorOrder(params);
  return {
    title: "Seu pedido | Anoitece",
    robots: { index: false, follow: false },
    // O endereço dá acesso ao pedido, então não vai junto quando a pessoa sai da página.
    referrer: "no-referrer",
  };
}

const placedAt = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default async function OrderPage({ params }: Props) {
  const order = await findVisitorOrder(params);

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
