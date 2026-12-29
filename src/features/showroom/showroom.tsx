"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type CartLine, summarize } from "@/domain/cart/cart";
import type { Catalog } from "@/domain/catalog/types";
import {
  type Combination,
  combinationPath,
  combinationQuery,
} from "@/domain/combination/combination";
import { Bag } from "@/features/bag/bag";
import { useCart } from "@/features/bag/use-cart";
import { Collection } from "@/features/collection/collection";
import { productTitle } from "@/features/product/metadata";
import { Room } from "@/features/room/room";
import { Workshop } from "@/features/workshop/workshop";
import styles from "./showroom.module.css";

const URL_DELAY = 200;

type ShowroomProps = {
  catalog: Catalog;
  initial: Combination;
  initialCart: CartLine[];
  /** Quem volta da confirmação para mudar a sacola já a encontra aberta. */
  initialBagOpen?: boolean;
  /** Na página de uma peça, a forma faz parte do caminho. Na inicial, da busca. */
  page: "home" | "product";
};

/** A página inteira é a sala: a peça escolhida e a luz valem para tudo que está nela. */
export function Showroom({
  catalog,
  initial,
  initialCart,
  initialBagOpen = false,
  page,
}: ShowroomProps) {
  const [combination, setCombination] = useState(initial);
  const [lit, setLit] = useState(false);
  const [bagOpen, setBagOpen] = useState(initialBagOpen);
  const cart = useCart(initialCart);
  const titleRef = useRef<HTMLHeadingElement>(null);
  /** A troca de endereço que ainda espera a escolha assentar. */
  const pendingAddress = useRef<(() => void) | null>(null);

  const shape = catalog.shapes.find(({ id }) => id === combination.shape);
  const glaze = catalog.glazes.find(({ id }) => id === combination.glaze);
  if (!shape || !glaze) throw new Error("Combinação fora do catálogo");

  const choose = (change: Partial<Combination>) =>
    setCombination((current) => ({ ...current, ...change }));

  const addToBag = () => {
    cart.add({
      shapeId: shape.id,
      shapeName: shape.name,
      glazeId: glaze.id,
      glazeName: glaze.name,
      kelvin: combination.kelvin,
      quantity: 1,
      unitPriceCents: shape.priceCents,
      seenPriceCents: shape.priceCents,
      available: true,
    });
    setBagOpen(true);
  };

  const saveAll = async () => {
    const saved = await cart.saved();
    // Quem voltar pelo navegador precisa encontrar a última escolha.
    pendingAddress.current?.();
    return saved;
  };

  const openBag = () => {
    setBagOpen(true);
    // Outra aba ou o catálogo podem ter mudado desde a última leitura.
    cart.refresh();
  };

  const bringToRoom = (change: Partial<Combination>) => {
    choose(change);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    titleRef.current?.focus({ preventScroll: true });
  };

  const { saving } = cart;
  useEffect(() => {
    pendingAddress.current = () => {
      pendingAddress.current = null;
      const { pathname, hash } = window.location;
      const url =
        page === "product"
          ? combinationPath(combination)
          : pathname + combinationQuery(combination);
      window.history.replaceState(null, "", url + hash);
    };
    // Trocar o endereço no meio de um envio faz o Next.js buscar a página de novo, e essa busca
    // traz de volta quem está saindo para pagar.
    if (saving) return;
    // Espera a escolha assentar: o Safari limita trocas de endereço em sequência.
    const timer = setTimeout(() => pendingAddress.current?.(), URL_DELAY);
    return () => clearTimeout(timer);
  }, [combination, page, saving]);

  useEffect(() => {
    if (page === "product") document.title = productTitle(shape);
  }, [page, shape]);

  const { wall, ink } = glaze;
  useEffect(() => {
    // A barra do navegador e o que aparece ao puxar a página além do fim.
    const root = document.documentElement;
    root.style.setProperty("--wall", wall);
    root.style.setProperty("--ink", ink);
    root.toggleAttribute("data-night", lit);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", lit ? ink : wall);
  }, [wall, ink, lit]);

  return (
    <div
      className={styles.house}
      data-lit={lit}
      style={{ "--wall": wall, "--ink": ink } as CSSProperties}
    >
      <main>
        <Room
          catalog={catalog}
          shape={shape}
          glaze={glaze}
          kelvin={combination.kelvin}
          lit={lit}
          titleRef={titleRef}
          onChoose={choose}
          onSwitch={setLit}
          bagCount={summarize(cart.lines).count}
          onOpenBag={openBag}
          onAdd={addToBag}
        />
        <Collection catalog={catalog} onChoose={bringToRoom} />
        <Workshop shape={shape} />
      </main>
      <footer className={styles.footer}>
        <p className={styles.name}>Anoitece</p>
        <p>Marca fictícia, criada como estudo. Nenhum pagamento é real.</p>
      </footer>
      <Bag
        open={bagOpen}
        lines={cart.lines}
        problem={cart.problem}
        lit={lit}
        onClose={() => setBagOpen(false)}
        onQuantity={cart.setQuantity}
        onSaved={saveAll}
        onRemove={cart.remove}
      />
    </div>
  );
}
