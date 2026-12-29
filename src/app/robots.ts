import type { MetadataRoute } from "next";
import { siteUrl } from "@/features/product/site-url";

// A página do pedido não entra aqui: ela já pede para não ser indexada, e um buscador
// barrado no robots.txt nunca leria esse pedido.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteUrl()}/sitemap.xml` };
}
