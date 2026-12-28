import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Whether one polynomial piece, every repeat and the final hold have the same value. */
export function isFixedCurve({
  times, width, coefficients, repeats, terminal,
}: IAutoMovieStagedCurve): boolean {
  if (times.length !== 2) return false;
  for (let k = 0; k < width; ++k) {
    const at = 4 * k;
    if (coefficients[at + 1] !== 0 || coefficients[at + 2] !== 0 ||
      coefficients[at + 3] !== 0 || (repeats && repeats.rise[k] !== 0) ||
      (terminal && terminal[k] !== coefficients[at]))
      return false;
  }
  return true;
}
