import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPickUpStepReach } from "./IPickUpStepReach";
import type { PickUpStepDistance } from "./PickUpStepDistance";

/**
 * Intersect the shoulder's rigid horizontal path with all wrist reach spheres,
 * since the pelvis follows half the foot's displacement.
 */
export function readPickUpStepReach(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  places: readonly IPickUpStepReach[],
  longest: number,
): PickUpStepDistance {
  let near: number = 0;
  let far: number = longest / 2;
  for (const [point, reach] of places) {
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      from,
    );
    const along: number = AutoMovieEngineVector3.dot(delta, toward);
    const halfSquared: number =
      reach * reach + along * along - AutoMovieEngineVector3.dot(delta, delta);
    if (halfSquared < 0) return null;
    const half: number = Math.sqrt(halfSquared);
    near = Math.max(near, along - half);
    far = Math.min(far, along + half);
  }
  return near <= far ? 2 * near : null;
}
