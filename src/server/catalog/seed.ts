import type { Catalog } from "@/domain/catalog/types";

export const seedCatalog: Catalog = {
  shapes: [
    {
      id: "cogumelo",
      name: "Cogumelo",
      description: "Cúpula larga e baixa, para iluminar a mesa sem ofuscar quem está sentado.",
      priceCents: 129_000,
      heightCm: 42,
      widthCm: 46,
      weightGrams: 3100,
    },
    {
      id: "sino",
      name: "Sino",
      description: "Estreita e alta, com um facho concentrado. Boa companhia para leitura.",
      priceCents: 148_000,
      heightCm: 48,
      widthCm: 40,
      weightGrams: 3600,
    },
    {
      id: "lua",
      name: "Lua",
      description: "Um globo inteiro que se acende por igual, sem direção e sem sombra dura.",
      priceCents: 169_000,
      heightCm: 38,
      widthCm: 36,
      weightGrams: 2900,
    },
  ],
  glazes: [
    { id: "manteiga", name: "Manteiga", body: "#f4c64e", wall: "#bda6d6", ink: "#1d1230" },
    { id: "tomate", name: "Tomate", body: "#d92f1c", wall: "#f3b9bd", ink: "#3a0710" },
    { id: "anil", name: "Anil", body: "#22409c", wall: "#efc53f", ink: "#1a1a3c" },
    { id: "leite", name: "Leite", body: "#f2ead9", wall: "#7f9fd4", ink: "#0d1736" },
  ],
};
