import type { Shape } from "@/domain/catalog/types";
import { type Profile, SHAPE_MODELS } from "@/scene/shapes";
import { curveSegments, drawingScale } from "./outline";
import styles from "./workshop.module.css";

/** A mesma escala para todas: o Sino aparece mais alto que a Lua porque é. */
const PER_CM = 8.6;
const CENTER = 300;
const GROUND = 480;
const BULB_RADIUS_CM = 3;

export function Drawing({ shape }: { shape: Shape }) {
  const model = SHAPE_MODELS[shape.id];
  const scale = drawingScale(shape, PER_CM);
  const x = (radius: number) => CENTER + radius * scale.x;
  const y = (height: number) => GROUND - height * scale.y;

  const outline = (profile: Profile) =>
    [1, -1]
      .map((side) =>
        curveSegments(profile)
          .map(({ from, controls: [a, b], to }, index) => {
            const point = ([radius, height]: readonly [number, number]) =>
              `${x(radius * side).toFixed(1)} ${y(height).toFixed(1)}`;
            return `${index === 0 ? `M${point(from)}` : ""}C${point(a)} ${point(b)} ${point(to)}`;
          })
          .join(""),
      )
      .join("");

  const [rimRadius, rimHeight] = model.shade[0] ?? [0, 0];
  const footRadius = model.base[1]?.[0] ?? 0;
  const left = x(-scale.size.radius);
  const right = x(scale.size.radius);
  const top = y(scale.size.height);
  const rim = y(rimHeight);
  const base = outline(model.base);

  return (
    <svg
      className={styles.drawing}
      viewBox="0 0 680 560"
      role="img"
      aria-label={`Desenho técnico em escala: ${shape.name}, ${shape.widthCm} cm de largura e ${shape.heightCm} cm de altura`}
    >
      <defs>
        <clipPath id="abaixo-da-cupula">
          <rect x="0" y={rim} width="680" height="560" />
        </clipPath>
        <clipPath id="dentro-da-cupula">
          <rect x="0" y="0" width="680" height={rim} />
        </clipPath>
      </defs>
      <g fill="none" stroke="currentColor">
        <g strokeWidth="2.4" strokeLinejoin="round">
          <path d={`${outline(model.shade)}M${x(-rimRadius)} ${rim}H${x(rimRadius)}`} />
          <path clipPath="url(#abaixo-da-cupula)" d={base} />
          <path d={`M${x(-footRadius)} ${GROUND}H${x(footRadius)}`} />
        </g>
        {/* O que fica escondido pela cúpula vai tracejado, como manda o desenho técnico. */}
        <g strokeWidth="1.4" strokeDasharray="6 5">
          <path clipPath="url(#dentro-da-cupula)" d={base} />
          <circle cx={CENTER} cy={y(model.bulbHeight)} r={BULB_RADIUS_CM * PER_CM} />
        </g>
        <path strokeWidth="1.2" strokeDasharray="14 5 3 5" d={`M${CENTER} ${top - 26}V506`} />
        <path
          strokeWidth="1.4"
          d={`M${left} ${GROUND + 34}H${right}M${left} ${GROUND + 26}v16M${right} ${GROUND + 26}v16M${right + 40} ${GROUND}V${top}M${right + 32} ${GROUND}h16M${right + 32} ${top}h16`}
        />
      </g>
      <g fill="currentColor">
        <text x={CENTER + 12} y={GROUND + 64}>
          {shape.widthCm} cm
        </text>
        <text x={right + 54} y={(GROUND + top) / 2} dominantBaseline="middle">
          {shape.heightCm} cm
        </text>
      </g>
    </svg>
  );
}
