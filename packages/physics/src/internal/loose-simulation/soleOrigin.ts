import type { ILooseGrowth } from "./ILooseGrowth";

/** The earlier point that a point is, or -1 for one that was born between several. */
export function soleOrigin(
  { points, weights }: Pick<ILooseGrowth, "points" | "weights">,
  point: number,
): number {
  const own: readonly number[] = [3 * point, 3 * point + 1, 3 * point + 2].filter(
    (at) => weights[at] > 0,
  );
  return own.length === 1 ? points[own[0]] : -1;
}
