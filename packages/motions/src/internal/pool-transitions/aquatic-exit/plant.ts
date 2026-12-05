import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IResolvedFoot as IAquaticExitResolvedFoot } from "./IResolvedFoot";

/**
 * Under the crouched foot at the standing ankle's height.
 */
export function plant(
  crouched: IAutoMovieResolvedBone,
  standing: IAutoMovieResolvedBone,
): IAquaticExitResolvedFoot {
  return {
    from: crouched.worldPosition,
    ankle: { ...crouched.worldPosition, y: standing.worldPosition.y },
    rotation: standing.worldRotation,
  };
}
