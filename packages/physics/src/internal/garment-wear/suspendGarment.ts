import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentLevel } from "./IGarmentLevel";
import type { IOpenGarment } from "./IOpenGarment";

/**
 * Suspend the seams of an otherwise unsupported garment during
 * assembly. Each sewn particle hangs at the mean height of its copies.
 * A corner shared by several seams contributes only once per copy.
 * This keeps a shoulder from falling below the arm before it closes.
 * Remove these assembly springs once the seam has become one particle.
 */
export function suspendGarment(
  { seams, particles }: Pick<IAutoMovieGarmentTopology, "seams" | "particles">,
  positions: Float64Array,
  copies: IOpenGarment["copies"],
): IGarmentLevel[] {
  const levels = new Map<number, number>();
  for (const { a, b } of seams) {
    for (let i = 0; i < a.length; ++i) {
      const group = copies[particles[a[i]!]!]!;
      const y: number = levels.get(a[i]!) ?? levels.get(b[i]!) ?? height(group);
      levels.set(a[i]!, y);
      levels.set(b[i]!, y);
    }
  }
  return Array.from(levels, ([particle, height]) => ({ particle, height }));

  function height(group: readonly number[]): number {
    if (group.length === 2)
      return AutoMovieGeometryMath.midpoint(positions[3 * group[0]! + 1]!, positions[3 * group[1]! + 1]!);
    return group.reduce((sum, draw) => sum + positions[3 * draw + 1]! / group.length, 0);
  }
}
