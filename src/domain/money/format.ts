const whole = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const withCents = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function toReais(cents: number): number {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError(`O valor precisa estar em centavos inteiros: ${cents}`);
  }
  return cents / 100;
}

/** Preço de vitrine: sem centavos quando o valor é inteiro. */
export function formatPrice(cents: number): string {
  const reais = toReais(cents);
  return (cents % 100 === 0 ? whole : withCents).format(reais);
}

/** Total de sacola e pedido: sempre com centavos. */
export function formatTotal(cents: number): string {
  return withCents.format(toReais(cents));
}
