import { parseCombination } from "@/domain/combination/combination";
import { Room } from "@/features/room/room";
import { getCatalog } from "@/server/catalog/catalog";
import styles from "./page.module.css";

export default async function Home({ searchParams }: PageProps<"/">) {
  const catalog = await getCatalog();
  const initial = parseCombination(await searchParams, catalog);

  return (
    <>
      <main>
        <Room catalog={catalog} initial={initial} />
      </main>
      <footer className={styles.footer}>
        <p>Marca fictícia, criada como estudo. Nenhum pagamento é real.</p>
      </footer>
    </>
  );
}
