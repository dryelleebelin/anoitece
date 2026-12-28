import type { Shape } from "@/domain/catalog/types";
import { Drawing } from "./drawing";
import styles from "./workshop.module.css";

const weight = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1 });

export function Workshop({ shape }: { shape: Shape }) {
  return (
    <section id="oficina" className={styles.workshop} aria-labelledby="oficina-titulo">
      <div>
        <h2 id="oficina-titulo">Torneada à mão, queimada duas vezes</h2>
        <p>
          A cúpula é fina o bastante para deixar passar um pouco de luz. Por isso cada esmalte muda
          de cor quando a lâmpada acende.
        </p>
        <dl>
          <dt>Peça</dt>
          <dd>{shape.name}</dd>
          <dt>Material</dt>
          <dd>Cerâmica de alta temperatura</dd>
          <dt>Lâmpada</dt>
          <dd>LED E27, incluída</dd>
          <dt>Peso</dt>
          <dd>{weight.format(shape.weightGrams / 1000)} kg</dd>
          <dt>Prazo</dt>
          <dd>Feita sob encomenda, 20 dias</dd>
        </dl>
      </div>
      <Drawing shape={shape} />
    </section>
  );
}
