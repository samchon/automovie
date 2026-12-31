import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IOpenGarment } from "./IOpenGarment";
import { passesObstacle } from "./passesObstacle";

/**
 * Suspend the seams of an otherwise unsupported garment during
 * assembly. Each sewn particle hangs at the mean height of its copies.
 * A corner shared by several seams contributes only once per copy.
 * This keeps an open seam from falling past what it will close over.
 * Remove these assembly springs once the seam has become one particle.
 *
 * A height serves a seam only as long as its copies can meet there. Where
 * something stands between them at that height, the stitch alone draws them,
 * past the nearer end of what is in the way.
 *
 * @param surfaces What the cloth lies on.
 * @param near Metres that count as nothing.
 * @param clearances Optional per-surface minimum signed distance from each unraised surface that a suspended chord must keep (metres).
 */
export function suspendGarment(
  { seams, particles }: Pick<IAutoMovieGarmentTopology, "seams" | "particles">,
  positions: Float64Array,
  copies: IOpenGarment["copies"],
  surfaces: readonly IGarmentDistance[],
  near: number,
  clearances?: readonly number[],
): IGarmentLevel[] {
  const heights: Map<number, number | null> = new Map();
  const levels: IGarmentLevel[] = [];
  const held: Set<number> = new Set();
  for (const { a, b } of seams)
    for (let i: number = 0; i < a.length; ++i) {
      const particle: number = particles[a[i]!]!;
      if (!heights.has(particle))
        heights.set(particle, read(copies[particle]!));
      const height: number | null = heights.get(particle)!;
      if (height === null) continue;
      for (const copy of [a[i]!, b[i]!]) {
        if (held.has(copy)) continue;
        held.add(copy);
        levels.push({ particle: copy, height });
      }
    }
  return levels;

  /** The height at which the copies meet, or `null` where they cannot meet at it. */
  function read(group: readonly number[]): number | null {
    const height: number = group.length === 2
      ? AutoMovieGeometryMath.midpoint(
          positions[3 * group[0]! + 1]!,
          positions[3 * group[1]! + 1]!,
        )
      : group.reduce(
          (sum: number, draw: number): number => sum + positions[3 * draw + 1]! / group.length,
          0,
        );
    const [first, ...others]: readonly GarmentPoint[] = group.map((
      draw: number,
    ): GarmentPoint =>
      [positions[3 * draw]!, height, positions[3 * draw + 2]!]);
    return others.some((other: GarmentPoint): boolean =>
      passesObstacle(surfaces, first!, other, near, clearances),
    )
      ? null
      : height;
  }
}
