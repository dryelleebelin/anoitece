import { lowContrastTexts } from "./contrast";
import { expect, expectAccessible, test } from "./helpers";

const shapes = [
  { name: "Cogumelo", price: "R$ 1.290" },
  { name: "Sino", price: "R$ 1.480" },
  { name: "Lua", price: "R$ 1.690" },
];
const glazes = ["Manteiga", "Tomate", "Anil", "Leite"];

test("as 12 combinações acendem e apagam", async ({ page }) => {
  // São 48 cliques em sequência.
  test.slow();
  await page.goto("/");
  const room = page.getByRole("region", { name: "Sala" });
  for (const shape of shapes) {
    await page.getByRole("button", { name: shape.name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(shape.name);
    await expect(room.getByText(shape.price)).toBeVisible();
    for (const glaze of glazes) {
      await page.getByRole("button", { name: glaze, exact: true }).click();
      const lamp = `Luminária ${shape.name} em esmalte ${glaze.toLowerCase()} sobre uma mesa`;
      await page.getByRole("button", { name: "Acender" }).click();
      await expect(page.getByRole("img", { name: `${lamp}, acesa` })).toBeAttached();
      await page.getByRole("button", { name: "Apagar" }).click();
      await expect(page.getByRole("img", { name: `${lamp}, apagada` })).toBeAttached();
    }
  }
});

test("funciona só com o teclado, em ordem lógica", async ({ page, browserName, isMobile }) => {
  test.skip(browserName === "webkit", "O Safari só foca botões com a opção de acesso do sistema");
  await page.goto("/");
  const focused = page.locator(":focus");
  // No celular, a página rola até a coleção e a oficina: o menu guarda só a sacola.
  const sections = isMobile ? [] : ["Coleção", "Oficina"];
  const expected = [...sections, "Sacola 0", "Cogumelo", "Sino", "Lua", ...glazes];
  for (const name of expected) {
    await page.keyboard.press("Tab");
    await expect(focused).toHaveAccessibleName(name);
  }
  await page.keyboard.press("Tab");
  await expect(focused).toHaveAccessibleName(/^Luz/);
  await page.keyboard.press("ArrowRight");
  await expect(focused).toHaveAttribute("aria-valuetext", "2800 kelvin");
  await page.keyboard.press("Tab");
  await expect(focused).toHaveAccessibleName("Apagar");
  await page.keyboard.press("Enter");
  await expect(focused).toHaveAccessibleName("Acender");
  await expect(page.getByRole("status")).toHaveText("Luminária apagada");
  await page.keyboard.press("Space");
  await expect(page.getByRole("status")).toHaveText("Luminária acesa");
});

test("a combinação fica no endereço e volta igual ao recarregar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sino", exact: true }).click();
  await page.getByRole("button", { name: "Tomate", exact: true }).click();
  await page.getByLabel(/^Luz/).fill("3000");
  await expect(page).toHaveURL("/?forma=sino&esmalte=tomate&luz=3000");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sino");
  await expect(page.getByRole("button", { name: "Tomate", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel(/^Luz/)).toHaveValue("3000");
});

test("endereço inválido abre a combinação inicial", async ({ page }) => {
  await page.goto("/?forma=cubo&esmalte=rosa&luz=abc");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cogumelo");
  await expect(page.getByLabel(/^Luz/)).toHaveValue("2700");
});

for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`em ${width} px nada passa da tela nem é cortado`, async ({ page, isMobile }) => {
    test.skip(isMobile, "As larguras já são cobertas nos perfis de computador");
    await page.setViewportSize({ width, height: width < 800 ? 740 : 800 });
    await page.goto("/");
    for (const { name } of shapes) {
      await page.getByRole("button", { name, exact: true }).click();
      const problems = await page.evaluate(() => {
        const found: string[] = [];
        if (document.documentElement.scrollWidth > window.innerWidth) found.push("rolagem lateral");
        const boxes = [
          ...document.querySelectorAll<HTMLElement>("h1, h2, p, a, dt, dd, button, label, strong"),
        ]
          .filter((element) => element.offsetParent && !element.matches(".visually-hidden"))
          .map((element) => ({ element, box: element.getBoundingClientRect() }));
        for (const { element, box } of boxes) {
          const label = element.textContent || element.ariaLabel;
          if (box.left < 0 || box.right > window.innerWidth + 0.5) found.push(`fora: ${label}`);
          if (element.scrollWidth > element.clientWidth + 1) found.push(`cortado: ${label}`);
          if (element.matches("button, nav a") && (box.width < 44 || box.height < 44)) {
            found.push(`alvo pequeno: ${label}`);
          }
        }
        const buttons = boxes.filter(({ element }) => element.matches("button"));
        buttons.forEach(({ element, box }, index) => {
          for (const other of buttons.slice(index + 1)) {
            const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
            const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
            if (x > 1 && y > 1)
              found.push(`sobrepostos: ${element.textContent}, ${other.element.textContent}`);
          }
        });
        return found;
      });
      expect(problems).toEqual([]);
    }
  });
}

test("a sala é acessível, apagada e acesa", async ({ page }) => {
  await page.goto("/?esmalte=anil");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Acender" }).click();
  await expectAccessible(page);
});

test.describe("com movimento reduzido", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("acender troca a cor de todos os textos na hora", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Acender" }).click();
    const colors = await page
      .getByRole("region", { name: "Sala" })
      .locator("h1, p, a, label, strong, span:not(:empty), button")
      .evaluateAll((elements) => [
        ...new Set(elements.map((element) => getComputedStyle(element).color)),
      ]);
    // O texto claro e o texto escuro dos dois botões cheios.
    expect(colors.sort()).toEqual(["rgb(255, 241, 221)", "rgb(42, 20, 5)"].sort());
  });

  // O Anil a 4000 K é a sala mais clara, e o Tomate, a de cor mais forte.
  for (const query of ["esmalte=anil&luz=4000", "esmalte=tomate&luz=2200"]) {
    test(`os textos sobre a sala acesa se leem bem (${query})`, async ({ page, isMobile }) => {
      test.slow();
      const sizes = isMobile ? [360, 390, 768] : [1024, 1280, 1920];
      for (const width of sizes) {
        await page.setViewportSize({ width, height: width < 700 ? 760 : 1024 * 0.75 });
        for (const shape of ["cogumelo", "sino", "lua"]) {
          await page.goto(`/?forma=${shape}&${query}`);
          expect(await lowContrastTexts(page), `${shape} apagada, ${width} px`).toEqual([]);
          await page.getByRole("button", { name: "Acender" }).click();
          expect(await lowContrastTexts(page), `${shape} acesa, ${width} px`).toEqual([]);
        }
      }
    });
  }
});

test("os controles não se sobrepõem em janelas baixas, quadradas ou com zoom", async ({ page }) => {
  await page.goto("/");
  for (const [width, height] of [
    [1024, 768],
    [960, 540],
    [844, 390],
    [768, 768],
    [640, 450],
    [360, 640],
  ] as const) {
    await page.setViewportSize({ width, height });
    const overlaps = await page.getByRole("region", { name: "Sala" }).evaluate((room) => {
      const parts = [...room.querySelectorAll("button, input, a, strong, label")].filter(
        (part) => part.getBoundingClientRect().width > 0,
      );
      return parts.flatMap((first, index) =>
        parts.slice(index + 1).flatMap((second) => {
          const [a, b] = [first.getBoundingClientRect(), second.getBoundingClientRect()];
          const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          return across > 3 && down > 3 ? [`${first.textContent} / ${second.textContent}`] : [];
        }),
      );
    });
    expect(overlaps, `${width} × ${height}`).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `rolagem lateral em ${width} × ${height}`,
    ).toBe(true);
  }
});
