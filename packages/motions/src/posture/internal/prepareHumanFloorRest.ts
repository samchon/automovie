import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliders } from "./HumanColliders";
import { poseBones } from "./poseBones";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import type { prepareHumanPostureProjection } from "./prepareHumanPostureProjection";
import { resolveHumanPosture } from "./resolveHumanPosture";

/*
 * Prepare one unchanged body's reader of how a posture rests on a level
 * support: the root height that puts its lowest collider at zero, and the
 * named bone's place relative to the root.
 *
 * Each read resolves the posture once, its root height ignored, and reads the
 * exact world bounds of every collider (`HumanColliders.prepareMinima`), so a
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
  resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  projection?: ReturnType<typeof prepareHumanPostureProjection>,
) => prepareHumanFloorRest.IRest {
  const requested: Set<AutoMovieHumanoidBone> = new Set(
    HumanColliders.bones(body),
  );
  if (pivot !== undefined) requested.add(pivot);
  const frames: ReturnType<typeof poseBones.prepare> = poseBones.prepare(
    body,
    requested,
  );
  const minimum: ReturnType<typeof HumanColliders.prepareMinima> =
    HumanColliders.prepareMinima(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: ReturnType<typeof prepareHumanPostureProjection>,
  ): prepareHumanFloorRest.IRest => {
    const read: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution(resolution);
    const lifted: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: { ...posture.root, y: 0 },
    };
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = frames(
      resolveHumanPosture.seeded(
        body,
        lifted,
        undefined,
        undefined,
        read,
        undefined,
        projection,
      ).pose,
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

/*
 * Companion types of prepareHumanFloorRest.
 */
export namespace prepareHumanFloorRest {
  /*
   * Prepare one unchanged body's reader of the root height that rests a
   * posture's trunk and limbs, as their joint angles hold them, on a level
   * support at zero: its limb goals are dropped, so a reach or a plant the
   * posture carries does not move what touches the floor.
   * Parameter body: The canonical body, unchanged for the owning plan.
   * Returns: A reader of a posture, its root height ignored, with the
   * optional exact FK source and same-body ROM projector borrowed from the
   * synchronous caller; the height in metres.
   */
  export function height(
    body: IAutoMovieMotionHumanBody,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: ReturnType<typeof prepareHumanPostureProjection>,
  ) => number {
    const rest: ReturnType<typeof prepareHumanFloorRest> =
      prepareHumanFloorRest(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: ReturnType<typeof prepareHumanPostureProjection>,
    ): number => rest({ ...posture, limbs: {} }, resolution, projection).floor;
  }

  /*
   * How one posture rests on a level support.
   */
  export interface IRest {
    /*
     * The root height that puts the lowest collider at the support's height
     * zero, metres.
     */
    floor: number;

    /*
     * The pivot bone's place relative to the root's horizontal place, at root
     * height zero, world metres; absent when no pivot was named.
     */
    pivot?: IAutoMovieVector3;
  }
}
