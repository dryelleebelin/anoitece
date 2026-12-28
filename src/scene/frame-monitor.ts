/** A janela fecha com 30 quadros ou, em aparelho muito lento, em 2 segundos. */
const WINDOW_FRAMES = 30;
const WINDOW_TIME = 2000;
const MIN_FRAMES = 3;
/** Tempo desenhado, e não de relógio: a cena para sozinha quando nada muda. */
const WATCHED_TIME = 5000;
/** 30 quadros por segundo, com folga para o arredondamento do navegador. */
const SLOWEST_INTERVAL = 1000 / 28.5;

/**
 * Diz se o aparelho não dá conta da cena. Usa a mediana de cada janela, para um
 * engasgo isolado não derrubar um aparelho bom.
 */
export function createFrameMonitor() {
  let intervals: number[] = [];
  let watched = 0;
  let windowTime = 0;
  let measured = false;

  return {
    /** Já houve ao menos um veredito. */
    get measured() {
      return measured;
    },
    get done() {
      return measured && watched >= WATCHED_TIME;
    },
    /** Recebe o intervalo entre dois quadros seguidos e devolve se está lento. */
    add(interval: number): boolean {
      if (measured && watched >= WATCHED_TIME) return false;
      watched += interval;
      windowTime += interval;
      intervals.push(interval);
      const full = intervals.length >= WINDOW_FRAMES;
      const late = windowTime >= WINDOW_TIME && intervals.length >= MIN_FRAMES;
      if (!full && !late) return false;
      const median = intervals.toSorted((a, b) => a - b)[intervals.length >> 1] ?? 0;
      intervals = [];
      windowTime = 0;
      measured = true;
      return median > SLOWEST_INTERVAL;
    },
  };
}
