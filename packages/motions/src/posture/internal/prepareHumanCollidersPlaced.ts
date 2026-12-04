import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";

/*
 * Bind the actual neutral entries needed by repeated current-bone queries.
 * Request names are snapshotted once; later edits require another reader.
 * Body geometry stays unchanged, while each map supplies fresh posed inputs.
 * Extra map frames outside the request are ignored; missing requested frames
 * are omitted and selected duplicates keep their profile order.
 */
export function prepareHumanCollidersPlaced<Prepared = undefined>(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
  prepare?: (
    segment: IAutoMovieMotionHumanColliders.ISegment,
    place: number,
  ) => Prepared,
): (
  bones: IAutoMovieResolvedBones,
) => IHumanColliderPlacementPlaced<Prepared>[] {
  const selected: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        requested.some((bone): boolean => bone === segment.bone),
    );
  return prepareHumanColliderPlacementPlace(selected, prepare);
}
