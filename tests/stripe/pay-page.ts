import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { formatTotal } from "@/domain/money/format";
import { lightTint } from "@/features/lamp-image/tint";
import { seedCatalog } from "@/server/catalog/seed";
import type { FakeSession } from "./sessions";

export type PayItem = { name: string; detail: string; quantity: number; unitCents: number };

/** O mesmo limite da página do pedido. */
const MAX_LAMPS = 3;

const { resolve } = createRequire(import.meta.url);
const font = (file: string) =>
  `url(data:font/woff2;base64,${readFileSync(resolve(file)).toString("base64")}) format("woff2")`;

/** As mesmas fontes da loja, embutidas: a página é de outra origem e funciona sem internet. */
const FONTS = `
@font-face { font-family: "Tenor Sans"; src: ${font("@fontsource/tenor-sans/files/tenor-sans-latin-400-normal.woff2")} }
@font-face { font-family: "Instrument Sans"; font-weight: 400 700; src: ${font("@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2")} }`;

/** A mesa termina a 62% da altura da foto, que tem o dobro da largura. A conta põe esse ponto no pé. */
const STYLES = `${FONTS}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; min-width: 0 }
body { --night: oklch(from var(--wall) .2 calc(c * .55) h); --gutter: 40px; background: var(--ink); background: var(--night); color: #fff1dd; font: 500 1rem/1.5 "Instrument Sans", system-ui, sans-serif; -webkit-font-smoothing: antialiased }
h1, .brand, .total strong { font-family: "Tenor Sans", serif; font-weight: 400 }
a { color: inherit }
:focus-visible { outline: 3px solid currentColor; outline-offset: 3px }
.photo { position: fixed; top: min(0px, calc(100vh - 62vw)); right: 0; width: 50vw; height: 100vw; mask-image: linear-gradient(90deg, transparent, #000 38%) }
.stack { position: fixed; inset: 0 0 0 auto; width: 50vw; display: grid; grid-auto-rows: minmax(0, 1fr) }
.stack div { position: relative; overflow: hidden }
.stack img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 0 }
.thumb { flex: none; width: 64px; height: 80px; object-fit: cover }
main { position: relative; display: flex; flex-direction: column; gap: 30px; min-height: 100svh; width: min(50vw, 680px); padding: 28px var(--gutter) 40px }
.brand { font-size: 1.5625rem }
h1 { margin-top: 3vh; font-size: clamp(40px, 5vw, 84px); line-height: .98; letter-spacing: -.035em }
.about { max-width: 40ch; font-size: 1.125rem; line-height: 1.42; margin-top: -8px }
.alert { padding-left: 14px; border-left: 3px solid }
ul { list-style: none }
li, .total { display: flex; justify-content: space-between; align-items: baseline; gap: 20px }
li { align-items: start; padding: 12px 0; border-bottom: 1px solid #fff1dd38 }
li span:last-child { flex: none }
li span:last-child, .total strong { margin-left: auto; white-space: nowrap }
.total { padding-top: 14px }
.total strong { font-size: 1.875rem }
button { min-height: 48px; padding: 0 20px; border: 1.5px solid #fff1ddb3; border-radius: 99px; background: none; color: inherit; font: inherit; cursor: pointer }
.pay { width: 100%; min-height: 58px; border: 0; background: #ffdca6; color: #2a1405; font-weight: 600 }
fieldset { border: 0; margin-top: 26px }
legend { margin-bottom: 10px }
.others { display: flex; flex-wrap: wrap; gap: 10px }
.back { align-self: start; display: inline-flex; align-items: center; min-height: 44px; text-underline-offset: 4px }
@media (max-width: 820px) {
  body { --gutter: 18px; --strip: max(300px, 48vw) }
  .photo { position: absolute; inset: 0 0 auto; width: 100%; height: var(--strip); object-fit: cover; object-position: 50% calc(var(--strip) - 124vw); mask-image: linear-gradient(#000 72%, transparent) }
  .stack { position: absolute; inset: 0 0 auto; width: 100%; height: var(--strip); grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr) }
  .stack img { inset: auto auto calc(-137vw / var(--count)) -40%; width: 180%; height: auto }
  main { width: auto; gap: 22px; padding-top: 20px }
  h1 { margin-top: calc(var(--strip) - 66px) }
  .about { font-size: 1rem }
}`;

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** "Lua, esmalte tomate" e "Luz de 3000 K" voltam a ser a peça, para usar a foto e as cores certas. */
function lampOf({ name, detail }: PayItem) {
  const [shapeName, glazeName] = name.split(", esmalte ");
  const shape = seedCatalog.shapes.find((entry) => entry.name === shapeName);
  const glaze = seedCatalog.glazes.find((entry) => entry.name.toLowerCase() === glazeName);
  const kelvin = Number(/\d+/.exec(detail)?.[0] ?? 2700);
  return shape && glaze ? { shape, glaze, kelvin } : null;
}

const photoOf = (
  { success_url }: FakeSession,
  { shape, glaze }: NonNullable<ReturnType<typeof lampOf>>,
  view: string,
) =>
  `${new URL(success_url ?? "http://localhost").origin}/images/luminarias/${shape.id}-${glaze.id}-acesa-${view}.webp`;

function page(session: FakeSession, items: PayItem[], title: string, content: string) {
  const lamps = items.flatMap((item) => lampOf(item) ?? []).slice(0, MAX_LAMPS);
  const { wall, ink } = lamps[0]?.glaze ?? { wall: "#bda6d6", ink: "#1d1230" };
  const pictures = lamps.map((lamp, index) =>
    lamps.length === 1
      ? `<img class="photo" src="${photoOf(session, lamp, "retrato-1600")}" alt="" style="filter: url(#luz-${index})">`
      : `<div><picture><source media="(max-width: 820px)" srcset="${photoOf(session, lamp, "retrato-1600")}"><img src="${photoOf(session, lamp, "sala-2400")}" alt="" style="filter: url(#luz-${index})"></picture></div>`,
  );
  // O mesmo ajuste de cor da versão sem 3D: as fotos são de 2700 K.
  const filters = lamps.map(({ kelvin }, index) => {
    const [red, green, blue] = lightTint(kelvin);
    return `<filter id="luz-${index}"><feColorMatrix values="${red} 0 0 0 0 0 ${green} 0 0 0 0 0 ${blue} 0 0 0 0 0 1 0"/></filter>`;
  });
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Anoitece</title><style>${STYLES}</style></head>
<body style="--wall: ${wall}; --ink: ${ink}; --count: ${lamps.length}">
<svg width="0" height="0" style="position: absolute" aria-hidden="true">${filters.join("")}</svg>
${lamps.length > 1 ? `<div class="stack">${pictures.join("")}</div>` : pictures.join("")}
<main><p class="brand">Anoitece</p><h1>${title}</h1>
${content}</main></body></html>`;
}

export function payPage(session: FakeSession, items: PayItem[], declined: boolean) {
  const lines = items.map((item) => {
    const { name, detail, quantity, unitCents } = item;
    const lamp = items.length > 1 && lampOf(item);
    const thumb = lamp
      ? `<img class="thumb" src="${photoOf(session, lamp, "retrato-800")}" alt="">`
      : "";
    return `<li>${thumb}<span>${escape(name)}<br>${escape(detail)}<br>${quantity} × ${formatTotal(unitCents)}</span><span>${formatTotal(quantity * unitCents)}</span></li>`;
  });
  return page(
    session,
    items,
    "Pagamento simulado",
    `<p class="about">Você está testando sem uma conta da Stripe. Com a chave de teste, quem abre aqui é a página de pagamento dela. Nada é cobrado.</p>
${declined ? '<p class="alert" role="alert">Seu cartão foi recusado.</p>' : ""}
<section aria-label="Resumo"><ul>${lines.join("")}</ul>
<p class="total"><span>Total</span><strong id="total">${formatTotal(session.amount_total ?? 0)}</strong></p></section>
<form method="post"><button class="pay" name="fim" value="pago">Pagar</button>
<fieldset><legend>Ou simule outro resultado</legend><div class="others">
<button name="fim" value="recusado">Usar cartão recusado</button>
<button name="fim" value="processando">Deixar em processamento</button>
<button name="fim" value="sem-aviso">Pagar sem avisar a loja</button>
</div></fieldset></form>
<a class="back" href="${escape(session.cancel_url ?? "/")}">Voltar sem pagar</a>`,
  );
}

export function closedPage(session: FakeSession, items: PayItem[]) {
  return page(
    session,
    items,
    "Pagamento encerrado",
    `<p class="about">Este pagamento já foi concluído, cancelado ou expirou.</p>
${session.cancel_url ? `<a class="back" href="${escape(session.cancel_url)}">Ver o pedido</a>` : "<p>Volte à loja e abra a sacola para pagar de novo.</p>"}`,
  );
}
