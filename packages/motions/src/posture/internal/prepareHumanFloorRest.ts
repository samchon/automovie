import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { resolveHumanPosture } from "./resolveHumanPosture";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IPrepareHumanFloorRestRest } from "./IPrepareHumanFloorRestRest";
import { humanColliderBones } from "./humanColliderBones";
import { prepareHumanColliderMinima } from "./prepareHumanColliderMinima";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IPrepareHumanFloorRestRest {
  const requested: AutoMovieHumanoidBone[] = [...humanColliderBones(body)];
  if (pivot !== undefined && !requested.includes(pivot)) requested.push(pivot);
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    requested,
  );
  const minimum: ( bones: IAutoMovieResolvedBones, ) => number[] =
    prepareHumanColliderMinima(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IPrepareHumanFloorRestRest => {
    const lifted: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: { ...posture.root, y: 0 },
    };
    const bones: IAutoMovieResolvedBones = frames(
      resolveHumanPosture(body, lifted).pose,
    );
    const floor: number = -minimum(bones)[0]!;
    if (pivot === undefined) return { floor };
    const at: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[pivot]]!.worldPosition;
    return {
      floor,
      pivot: { x: at.x - lifted.root.x, y: at.y, z: at.z - lifted.root.z },
    };
  };
}
