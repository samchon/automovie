import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";
import { prepareHandReach } from "../../body-kinematics/prepareHandReach";
import { prepareSeatedFlatHand } from "../prepareSeatedFlatHand";

import type { PalmRests as SeatedHandsThighsPalmRests } from "./PalmRests";
import { PALM_BREADTH } from "./PALM_BREADTH";
import { prepareCast as prepareThighSkinPrepareCast } from "../../collider-placement/prepare-thigh-skin/prepareCast";

/**
 * The palm's place on a thigh: the thigh's own collider met along the
 * surface's normal, by a ray from outside the thigh's bounding ball, then the
 * flat hand's colliders kept clear of it by how far they reach past the palm
 * toward the thigh (`handReach`) and by the thigh's curve under the palm's
 * sides, so the resting hand touches the thigh without entering it. The
 * surface region's point stands in where the ray finds no collider.
 */
export function prepareLaid(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  prepared: SeatedHandsThighsPalmRests[AutoMovieHumanSide] | undefined,
): (
  posture: IAutoMovieMotionHumanPosture,
  rotation: IAutoMovieQuaternion,
  thigh: IAutoMovieResolvedBone,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  slid: boolean,
) => IAutoMovieVector3 {
  // The thigh curves away under the palm's sides, which the reach along
  // the normal at its middle does not see: the flat hand is lifted by the
  // sagitta of its half breadth on the thigh's radius, so its thumb and
  // little finger clear the curve too.
  const half: number = (PALM_BREADTH * body.measure.hand) / 2;
  const sagitta: number = (half * half) / (2 * body.measure.thighRadius);
  const flat: ReturnType<typeof prepareSeatedFlatHand> =
    prepareSeatedFlatHand(body, side);
  const cast: ReturnType<typeof prepareThighSkinPrepareCast> =
    prepareThighSkinPrepareCast(body);
  const reachOf: ReturnType<typeof prepareHandReach> = prepareHandReach(
    body,
    side,
    "palm",
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    rotation: IAutoMovieQuaternion,
    thigh: IAutoMovieResolvedBone,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    slid: boolean,
  ): IAutoMovieVector3 => {
    const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      normal,
      -1,
    );
    // The prepared skin hit is the region point's; a slid palm casts its own.
    const skin: IAutoMovieVector3 =
      prepared === undefined || slid
        ? cast(listResolvedBones([thigh]))(point, normal)
        : prepared.skin(thigh);
    const depth: number =
      prepared === undefined
        ? reachOf(flat({ ...posture, limbs: {} }, 1))(rotation, inward)
        : prepared.reach(rotation, inward);
    return AutoMovieEngineVector3.addScaled(skin, normal, depth + sagitta);
  };
}
