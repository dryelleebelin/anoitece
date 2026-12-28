import { describe, expect, it } from "vitest";
import { formatPrice, formatTotal } from "./format";

// O Intl separa o símbolo do valor com espaço não separável.
const plain = (text: string) => text.replace(/\u00a0/g, " ");

describe("formatPrice", () => {
  it("omite os centavos quando o valor é inteiro", () => {
    expect(plain(formatPrice(129_000))).toBe("R$ 1.290");
  });

  it("mostra os centavos quando existem", () => {
    expect(plain(formatPrice(129_050))).toBe("R$ 1.290,50");
  });
});

describe("formatTotal", () => {
  it("sempre mostra os centavos", () => {
    expect(plain(formatTotal(446_000))).toBe("R$ 4.460,00");
  });

  it("recusa valor que não esteja em centavos inteiros", () => {
    expect(() => formatTotal(10.5)).toThrow(RangeError);
  });
});
