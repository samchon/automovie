import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders, IAutoMovieResolvedBone } from "@automovie/interface";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { humanColliderPlacementPlace } from "./humanColliderPlacementPlace";

/*
 * Bind the actual neutral entries needed by repeated current-bone queries.
 * Request names are snapshotted once; later edits require another reader.
 * Body geometry stays unchanged, while each map supplies fresh posed inputs.
 * Extra map frames outside the request are ignored; missing requested frames
 * are omitted and selected duplicates keep their profile order.
 */
export function prepareHumanCollidersPlaced(
  body: IAutoMovieMotionHumanBody,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
): (
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
) => IHumanColliderPlacementPlaced[] {
  const names: string[] = [];
  for (const bone of requested) { if (!names.includes(bone)) names.push(bone); }
  const selected: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        names.includes(segment.bone),
    );
  return (
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IHumanColliderPlacementPlaced[] => humanColliderPlacementPlace(selected, bones);
}
