import { AutoMovieEnginePhysics } from "@automovie/engine";

import type { IColliders } from "./IColliders";

/**
 * The nearest pair of colliders of two segments in their sampled poses.
 */
export function nearest(a: IColliders, b: IColliders): readonly [string, string] {
  let best: readonly [string, string] = ["", ""];
  let least: number = Infinity;
  for (const shapeA of a.shapes)
    for (const shapeB of b.shapes) {
      const distance: number = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        shapeA,
        shapeB,
      )(a.pose, b.pose);
      if (distance < least) {
        least = distance;
        best = [shapeA.id, shapeB.id];
      }
    }
  return best;
}
