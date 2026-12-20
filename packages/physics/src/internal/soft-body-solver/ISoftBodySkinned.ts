import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type {
  ISoftBodySkinProjection,
} from "../soft-body-skin/ISoftBodySkinProjection";
import type {
  ISoftBodySkinTargets,
} from "../soft-body-skin/ISoftBodySkinTargets";

/**
 * A skinned domain's bind, skinned positions and projections.
 */
export interface ISoftBodySkinned {
  offsets: (bind: IAutoMovieResolvedBones) => number[];
  targets: (
    offsets: readonly number[],
  ) => (bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets;
  projection: () => ISoftBodySkinProjection;
}
