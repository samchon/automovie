import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { hipJoints } from "./hipJoints";
import { humanPostureHeading } from "./humanPostureHeading";
import { readHumanPoseResolution } from "./readHumanPoseResolution";

/*
 * A posture with its root lowered by the greatest drop its world-anchored
 * planted legs ask through `short`, the prepared knee-flexed reach of
 * `prepareHumanPostureShort`. Only world-anchored plants are lowered for: a
 * leg goal attached to a bone moves with that bone, so the root cannot be
 * solved against it here. A posture with no such plant is returned as is and
 * reads no FK supplier.
 * Parameter body: The performer's body.
 * Parameter posture: The posture.
 * Parameter short: The prepared reach drop of a world-metre hip and ankle.
 * Parameter resolution: Optional exact FK reader or lazy supplier borrowed
 * from this synchronous evaluation.
 * Returns: The posture, its root lowered when needed.
 */
export function lowerHumanPostureToPlants(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanPosture {
  const left: IAutoMovieVector3 | undefined = worldPlant(
    posture.limbs.leftLeg,
  );
  const right: IAutoMovieVector3 | undefined = worldPlant(
    posture.limbs.rightLeg,
  );
  if (left === undefined && right === undefined) return posture;
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
    body,
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
    resolution === undefined
      ? undefined
      : readHumanPoseResolution(resolution),
  );
  let drop: number = 0;
  if (left !== undefined) drop = Math.max(drop, short(hips.left, left));
  if (right !== undefined) drop = Math.max(drop, short(hips.right, right));
  return drop === 0
    ? posture
    : { ...posture, root: { ...posture.root, y: posture.root.y - drop } };
}

/*
 * The point of a world-anchored plant, read before hip FK; undefined for a
 * leg with no such plant. A present plant always holds a point.
 */
function worldPlant(
  goal: IAutoMovieHumanLimbGoal | undefined,
): IAutoMovieVector3 | undefined {
  return goal?.planted === true && goal.on === undefined
    ? goal.point
    : undefined;
}
