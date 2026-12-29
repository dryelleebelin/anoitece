import type { MetadataRoute } from "next";
import { siteUrl } from "@/features/product/site-url";
import { getCatalog } from "@/server/catalog/catalog";

/** Vem do banco a cada visita, para o build não depender dele. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { shapes } = await getCatalog();
  return ["/", ...shapes.map(({ id }) => `/luminaria/${id}`)].map((path) => ({
    url: siteUrl() + path,
  }));
}
