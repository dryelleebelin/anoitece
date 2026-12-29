import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import { siteUrl } from "@/features/product/site-url";
import { instrument, tenor } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Anoitece",
  description:
    "Luminárias de cerâmica para acender antes de comprar. Loja fictícia, com pagamento de teste.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Anoitece" },
};

export const viewport: Viewport = { themeColor: "#bda6d6" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${tenor.variable} ${instrument.variable}`}>
      <body>{children}</body>
    </html>
  );
}
