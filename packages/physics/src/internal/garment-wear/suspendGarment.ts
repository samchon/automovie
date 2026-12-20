import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentLevel } from "../garment-newton/IGarmentLevel";

/**
 * Suspend the seams of an otherwise unsupported garment during
 * assembly. Each pair hangs at the mean of its two placement heights.
 * This keeps a shoulder from falling below the arm before it closes.
 * Remove these assembly springs once the seam has become one particle.
 */
export function suspendGarment(
  { seams }: Pick<IAutoMovieGarmentTopology, "seams">,
  positions: Float64Array,
): IGarmentLevel[] {
  const levels = new Map<number, number>();
  for (const { a, b } of seams) {
    for (let i = 0; i < a.length; ++i) {
      const y = height(a[i]!, b[i]!);
      levels.set(a[i]!, y);
      levels.set(b[i]!, y);
    }
  }
  return Array.from(levels, ([particle, height]) => ({ particle, height }));

  function height(a: number, b: number): number {
    return (positions[3 * a + 1]! + positions[3 * b + 1]!) / 2;
  }
}
