import type { Metadata } from "next";
import { parseCombination } from "@/domain/combination/combination";
import { Showroom } from "@/features/showroom/showroom";
import { loadVisitorCart } from "@/server/cart/session";
import { getCatalog } from "@/server/catalog/catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home({ searchParams }: PageProps<"/">) {
  const catalog = await getCatalog();
  const initial = parseCombination(await searchParams, catalog);
  return (
    <Showroom
      catalog={catalog}
      initial={initial}
      initialCart={await loadVisitorCart()}
      page="home"
    />
  );
}
