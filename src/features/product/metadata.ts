import type { Shape } from "@/domain/catalog/types";

export const productTitle = ({ name }: Pick<Shape, "name">) =>
  `${name}, luminária de cerâmica | Anoitece`;

export const productDescription = ({ description, heightCm, widthCm }: Shape) =>
  `${description} ${heightCm} cm de altura por ${widthCm} cm de largura. Loja fictícia, com pagamento de teste.`;
