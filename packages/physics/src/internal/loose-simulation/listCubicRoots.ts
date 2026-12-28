import { solveCubicBetween } from "./solveCubicBetween";

/**
 * List where a cubic changes its sign between 0 and 1, in rising order.
 *
 * Four evaluations recover the exact cubic coefficients. Between adjacent turning points
 * the cubic is monotone, so each sign-changing piece holds one root found directly from
 * those coefficients by safeguarded Newton steps.
 *
 * @param read The cubic.
 * @param within Dimensionless share tolerance for the last Newton step (`1e-9` default;
 *   one step at `1e-9` leaves `O(1e-18)` error on a simple root and `< 1e-10` m on a 1/60 s step).
 */
export function listCubicRoots(
  read: (share: number) => number,
  within: number = SHARE_TOLERANCE,
): readonly number[] {
  const [y0, a, b, y1]: readonly number[] = [0, 1 / 3, 2 / 3, 1].map(read);
  // Its coefficients from four of its values.
  const cube: number = (9 / 2) * (y1 - 3 * b + 3 * a - y0);
  const square: number = (9 / 2) * (2 * y0 - 5 * a + 4 * b - y1);
  const rise: number = -(11 / 2) * y0 + 9 * a - (9 / 2) * b + y1;
  const cubic: readonly [number, number, number, number] = [y0, rise, square, cube];
  const valueAt = (x: number): number => y0 + x * (rise + x * (square + x * cube));
  const bends: number[] = [];
  const inner: number = square * square - 3 * cube * rise;
  if (inner > 0) {
    const far: number = -(square + (square < 0 ? -1 : 1) * Math.sqrt(inner));
    bends.push(far / (3 * cube), rise / far);
  }
  const cuts: readonly number[] = [
    0,
    ...bends.filter((share) => share > 0 && share < 1).sort((one, other) => one - other),
    1,
  ];
  return cuts.slice(1).flatMap((end, piece) => {
    const low: number = cuts[piece]!;
    const above: boolean = valueAt(low) > 0;
    if (valueAt(end) > 0 === above) return [];
    return [solveCubicBetween(cubic, low, end, within)];
  });
}

/** Default share tolerance for safeguarded Newton on `[0, 1]`. */
const SHARE_TOLERANCE: number = 1e-9;
