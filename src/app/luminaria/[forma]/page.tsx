import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseCombination } from "@/domain/combination/combination";
import { productDescription, productTitle, shareMetadata } from "@/features/product/metadata";
import { Showroom } from "@/features/showroom/showroom";
import { loadVisitorCart } from "@/server/cart/session";
import { findCombination, getCatalog } from "@/server/catalog/catalog";

type Props = PageProps<"/luminaria/[forma]">;

async function findShape(params: Props["params"]) {
  const [{ forma }, catalog] = await Promise.all([params, getCatalog()]);
  const shape = catalog.shapes.find(({ id }) => id === forma);
  if (!shape) notFound();
  return { catalog, shape };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { catalog, shape } = await findShape(params);
  const { glaze } = findCombination(catalog, await searchParams);
  return shareMetadata({
    title: productTitle(shape),
    description: productDescription(shape),
    url: `/luminaria/${shape.id}`,
    shape,
    glaze,
  });
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { catalog, shape } = await findShape(params);
  const initial = parseCombination({ ...(await searchParams), forma: shape.id }, catalog);
  return (
    <Showroom
      catalog={catalog}
      initial={initial}
      initialCart={await loadVisitorCart()}
      page="product"
    />
  );
}
