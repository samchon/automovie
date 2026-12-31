import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { IAutoMovieMetaball } from "@automovie/interface";

import type { IMetaballDistance } from "./IMetaballDistance";
import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballObjective } from "./IMetaballObjective";

/**
 * Keep a probe's starting measurement while moving balls cannot affect it.
 *
 * Let d be the least distance to any starting free centre. If every free
 * support stays within d/4 of its own starting centre, it misses the probe
 * and its visible sphere stays at least 3d/4 away. Require the old distance
 * below 2d/3, leaving d/12 between the bounds for binary64 rounding.
 */
export function prepareMetaballTrials(
  balls: readonly IAutoMovieMetaball.IBall[],
  free: readonly number[],
  measured: IMetaballEvaluation,
  objective: IMetaballObjective,
): (state: readonly IAutoMovieMetaball.IBall[]) =>
  (at: number) => IMetaballDistance | undefined {
  const moving: Set<number> = new Set(free);
  const resting: IAutoMovieMetaball.IBall[] = balls.filter(
    (_, index: number): boolean => !moving.has(index),
  );
  let start: number = 0;
  for (const index of free) start = Math.max(start, balls[index]!.radius);
  const limits: Float64Array = new Float64Array(objective.probes.length);
  for (const [at, probe] of objective.probes.entries()) {
    const { centroid } = probe;
    let distance: number = Infinity;
    for (const index of free)
      distance = Math.min(distance, AutoMovieGeometrySolidVector.distance(centroid, balls[index]!.center));
    const limit: number = distance / 4;
    // The derivative uses squared distances and reciprocal squared radii.
    // Positive acceptance skips resting scans on overflow to Infinity or NaN.
    const square: number = limit * limit;
    if (
      limit > start &&
      square < Infinity &&
      square >= Number.MIN_VALUE / Number.EPSILON &&
      measured.distances[at]!.value < distance * (2 / 3)
    ) {
      // The spatial tree can reorder the resting terms on every trial.
      // At most two nonzero terms have the same binary64 sum in either order.
      let supports: number = 0;
      for (const { center, radius } of resting) {
        if (
          Math.abs(centroid[0] - center[0]) >= radius ||
          Math.abs(centroid[1] - center[1]) >= radius ||
          Math.abs(centroid[2] - center[2]) >= radius
        )
          continue;
        if (++supports > 2) break;
      }
      if (supports <= 2) limits[at] = limit;
    }
  }
  return (state) => {
    let reach: number = start;
    for (const index of free) {
      const ball: IAutoMovieMetaball.IBall = state[index]!;
      reach = Math.max(
        reach,
        AutoMovieGeometrySolidVector.distance(ball.center, balls[index]!.center) + ball.radius,
      );
    }
    return (at) => reach < limits[at]! ? measured.distances[at] : undefined;
  };
}
