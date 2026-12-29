import type { Metadata } from "next";
import { parseCombination } from "@/domain/combination/combination";
import { shareMetadata } from "@/features/product/metadata";
import { Showroom } from "@/features/showroom/showroom";
import { loadVisitorCart } from "@/server/cart/session";
import { findCombination, getCatalog } from "@/server/catalog/catalog";

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const query = await searchParams;
  return shareMetadata({
    title: "Anoitece, luminárias para acender antes de comprar",
    description:
      "Troque a forma, o esmalte e a luz, puxe a cordinha e veja a sala anoitecer. Loja fictícia de luminárias de cerâmica, com pagamento de teste.",
    url: "/",
    ...findCombination(await getCatalog(), query),
  });
}

export default async function Home({ searchParams }: PageProps<"/">) {
  // Ler o endereço antes avisa que a página depende da visita, e o build não procura o banco.
  const query = await searchParams;
  const catalog = await getCatalog();
  return (
    <Showroom
      catalog={catalog}
      initial={parseCombination(query, catalog)}
      initialCart={await loadVisitorCart()}
      initialBagOpen={query.sacola === "aberta"}
      page="home"
    />
  );
}
