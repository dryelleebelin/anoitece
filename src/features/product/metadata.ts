import type { Metadata } from "next";
import type { Glaze, Shape } from "@/domain/catalog/types";
import type { Combination } from "@/domain/combination/combination";

export const productTitle = ({ name }: Pick<Shape, "name">) =>
  `${name}, luminária de cerâmica | Anoitece`;

export const productDescription = ({ description, heightCm, widthCm }: Shape) =>
  `${description} ${heightCm} cm de altura por ${widthCm} cm de largura. Loja fictícia, com pagamento de teste.`;

export const SHARE_SIZE = { width: 1200, height: 630 };

/** Feita por `npm run images`, uma para cada forma e esmalte. */
export const sharePath = ({ shape, glaze }: Pick<Combination, "shape" | "glaze">) =>
  `/images/compartilhar/${shape}-${glaze}.jpg`;

type ShareProps = { title: string; description: string; url: string; shape: Shape; glaze: Glaze };

/** O que aparece quando alguém cola o endereço em uma conversa. */
export function shareMetadata({ title, description, url, shape, glaze }: ShareProps): Metadata {
  const image = {
    url: sharePath({ shape: shape.id, glaze: glaze.id }),
    ...SHARE_SIZE,
    alt: `Luminária ${shape.name} em esmalte ${glaze.name.toLowerCase()}, acesa em uma sala escura`,
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Anoitece",
      title,
      description,
      url,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image] },
  };
}
