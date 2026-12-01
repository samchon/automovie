import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { resolveHumanPosture } from "./resolveHumanPosture";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IPrepareHumanFloorRestRest } from "./IPrepareHumanFloorRestRest";
import { humanColliderBones } from "./HumanColliderPlacement";
import { prepareHumanColliderMinima } from "./HumanColliderPlacement";

/*
 * Prepare one unchanged body's reader of how a posture rests on a level
 * support: the root height that puts its lowest collider at zero, and the
 * named bone's place relative to the root.
 *
 * Each read resolves the posture once, its root height ignored, and reads the
 * exact world bounds of every collider (`prepareHumanColliderMinima`), so a
 * lying, rolling or falling body touches its support with whatever part is
 * lowest at that second. The demanded bones are fixed here, so the forward
 * kinematics of every read evaluates only the colliders' and the pivot's
 * ancestry.
 * Parameter body: The canonical body, unchanged for the owning plan.
 * Parameter pivot: The bone whose place each read reports, when any.
 * Returns: A reader of a posture, with the optional exact FK source and
 * same-body ROM projector borrowed from the synchronous caller and never
 * retained.
 */
export function prepareHumanFloorRest(
  body: IAutoMovieMotionHumanBody,
  pivot?: AutoMovieHumanoidBone,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IPrepareHumanFloorRestRest {
  const requested: Set<AutoMovieHumanoidBone> = new Set(
    humanColliderBones(body),
  );
  if (pivot !== undefined) requested.add(pivot);
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    requested,
  );
  const minimum: ( bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>, ) => number[] =
    prepareHumanColliderMinima(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IPrepareHumanFloorRestRest => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const lifted: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: { ...posture.root, y: 0 },
    };
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = frames(
      resolveHumanPosture(body, lifted, undefined, undefined, read).pose,
      read(),
    );
    const floor: number = -minimum(bones)[0]!;
    if (pivot === undefined) return { floor };
    const at: IAutoMovieVector3 = bones.get(pivot)!.worldPosition;
    return {
      floor,
      pivot: { x: at.x - lifted.root.x, y: at.y, z: at.z - lifted.root.z },
    };
  };
}
