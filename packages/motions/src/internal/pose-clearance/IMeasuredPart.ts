import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";

/**
 * A measured part: its bone, the reader of its own collider segments and, for
 * each subject of the performer's own bones, the reader of the others'.
 */
export interface IMeasuredPart {
  part: AutoMovieHumanoidBone;
  profile: readonly IAutoMovieMotionHumanColliders.ISegment[];
  segments: (bones: IAutoMovieResolvedBones) => IMeasuredPlacement[];
  own: readonly (
    | ((
      bones: IAutoMovieResolvedBones,
    ) => IHumanColliderPlacementPlaced<number>[])
    | undefined
  )[];
}
