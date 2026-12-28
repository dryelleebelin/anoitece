type PointerOptions = {
  parallax: boolean;
  onChange: () => void;
  onTap: () => void;
};

const DRAG_THRESHOLD = 6;

/** Segue o cursor, gira ao arrastar e separa arrasto de toque. */
export function trackPointer(canvas: HTMLCanvasElement, options: PointerOptions) {
  let start: { x: number; angle: number } | null = null;
  let dragged = false;
  const tracked = {
    /** Posição horizontal do cursor, de -0,5 a 0,5. */
    x: 0,
    /** Ângulo durante o arrasto, ou `null` quando a peça está solta. */
    drag: null as number | null,
    dispose() {
      controller.abort();
    },
  };
  const controller = new AbortController();
  const listen = { signal: controller.signal, passive: true };

  if (options.parallax) {
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        tracked.x = event.clientX / window.innerWidth - 0.5;
        options.onChange();
      },
      listen,
    );
  }

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      start = { x: event.clientX, angle: tracked.x * 0.5 };
      dragged = false;
    },
    listen,
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!start) return;
      const distance = event.clientX - start.x;
      if (!dragged && Math.abs(distance) < DRAG_THRESHOLD) return;
      dragged = true;
      tracked.drag = start.angle + distance * 0.008;
      options.onChange();
    },
    listen,
  );
  const release = () => {
    if (!start) return;
    start = null;
    tracked.drag = null;
    options.onChange();
  };
  window.addEventListener("pointerup", release, listen);
  window.addEventListener("pointercancel", release, listen);
  canvas.addEventListener(
    "click",
    () => {
      if (!dragged) options.onTap();
      dragged = false;
    },
    listen,
  );

  return tracked;
}
