import { describe, expect, it } from "vitest";
import { seedCatalog } from "@/server/catalog/seed";
import {
  combinationPath,
  combinationQuery,
  DEFAULT_COMBINATION,
  parseCombination,
} from "./combination";

const parse = (query: string) =>
  parseCombination(Object.fromEntries(new URLSearchParams(query)), seedCatalog);

describe("parseCombination", () => {
  it("sem nada no endereço, abre na combinação inicial", () => {
    expect(parse("")).toEqual({ shape: "cogumelo", glaze: "manteiga", kelvin: 2700 });
  });

  it("lê a combinação do endereço", () => {
    expect(parse("forma=sino&esmalte=tomate&luz=3000")).toEqual({
      shape: "sino",
      glaze: "tomate",
      kelvin: 3000,
    });
  });

  it("troca por valor inicial o que não existe no catálogo", () => {
    expect(parse("forma=cubo&esmalte=__proto__&luz=abc")).toEqual(DEFAULT_COMBINATION);
  });

  it.each([
    ["100", 2200],
    ["9000", 4000],
    ["3049", 3000],
    ["3051", 3100],
  ])("luz=%s vira %i K", (luz, kelvin) => {
    expect(parse(`luz=${luz}`).kelvin).toBe(kelvin);
  });

  it("se a peça inicial sair do catálogo, abre na primeira disponível", () => {
    const catalog = { ...seedCatalog, shapes: seedCatalog.shapes.slice(1) };
    expect(parseCombination({}, catalog).shape).toBe("sino");
  });

  it("sem nenhuma peça no catálogo, avisa em vez de abrir uma sala vazia", () => {
    expect(() => parseCombination({}, { ...seedCatalog, shapes: [] })).toThrow("Catálogo vazio");
  });

  it("com parâmetro repetido, usa o primeiro", () => {
    expect(parseCombination({ esmalte: ["anil", "leite"] }, seedCatalog).glaze).toBe("anil");
  });
});

describe("combinationQuery", () => {
  it("não escreve no endereço o que já é o inicial", () => {
    expect(combinationQuery(DEFAULT_COMBINATION)).toBe("");
  });

  it("volta igual ao ser lida", () => {
    const combination = { shape: "lua", glaze: "leite", kelvin: 3600 } as const;
    expect(combinationQuery(combination)).toBe("?forma=lua&esmalte=leite&luz=3600");
    expect(parse(combinationQuery(combination))).toEqual(combination);
  });
});

describe("combinationPath", () => {
  it("leva a forma no caminho e o resto na busca", () => {
    const combination = { shape: "cogumelo", glaze: "tomate", kelvin: 3000 } as const;
    expect(combinationPath(combination)).toBe("/luminaria/cogumelo?esmalte=tomate&luz=3000");
    expect(combinationPath(DEFAULT_COMBINATION)).toBe("/luminaria/cogumelo");
  });
});
