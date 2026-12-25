import type { IDrawAhead } from "./IDrawAhead";

/**
 * Choose how many draws a run asks for ahead of the picture it writes, from the
 * memory they take and the time they save.
 *
 * It starts with two, so that the page places one picture while it reads the
 * other back, or with one where the memory holds no more. After each thirty
 * pictures it asks for one more as long as the last one made the mean time of a
 * picture more than 2 % shorter, and takes back the one that did not. The
 * pictures already asked for at a change are not counted. The number never
 * takes more than `budget` bytes, unless a single picture does. Neither the
 * order nor the content of the pictures depends on it.
 *
 * @param pictureBytes Memory of everything one draw returns.
 * @param budget Memory for the draws ahead, in bytes.
 * @param clock Elapsed milliseconds.
 */
export function createDrawAhead(
  pictureBytes: number,
  budget: number,
  clock: () => number,
): IDrawAhead {
  const most: number = Math.max(1, Math.floor(budget / pictureBytes));
  let settled: boolean = most <= 2;
  let best: number = Infinity;
  // Pictures left before the window opens, and those counted in it.
  let waiting: number = 2;
  let counted: number = 0;
  let opened: number = 0;
  const ahead: IDrawAhead = {
    depth: Math.min(2, most),
    finished: (): void => {
      if (settled) return;
      if (waiting > 0) {
        if (--waiting === 0) opened = clock();
        return;
      }
      if (++counted < WINDOW) return;
      const mean: number = (clock() - opened) / WINDOW;
      if (mean < best * (1 - GAIN)) {
        best = mean;
        if (ahead.depth === most) settled = true;
        else {
          ++ahead.depth;
          waiting = ahead.depth;
          counted = 0;
        }
      } else {
        --ahead.depth;
        settled = true;
      }
    },
  };
  return ahead;
}

/** Pictures whose mean time one number of draws ahead is judged by. */
const WINDOW: number = 30;

/** The share of the time one draw more must save to be kept. */
const GAIN: number = 0.02;
