import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHeadTargetPoint } from "../head-placement/prepareHumanHeadTargetPoint";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IHumanTrunkPoseWrist } from "../trunk-pose/IHumanTrunkPoseWrist";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import { prepareHumanTrunkTargetPoint } from "./prepareHumanTrunkTargetPoint";
import { readHumanTrunkWithinArmSide } from "./readHumanTrunkWithinArmSide";

/**
 * A goal as the trunk's hinge reads it at a second: the goal's point on its
 * target and the reach it may use, with its approach in the world. For a hand,
 * the hinge carries the arm's shoulder and the reach is its margin's; the
 * hand's goal point stands in for its wrist, which lies within a hand's depth
 * of it. A held prop uses the exact wrist goal, which can differ from its
 * working tip by the whole length of a tool. For a head point, the hinge
 * carries the point on the posture so far and applies the goal's tolerance.
 */
export function prepareHumanTrunkWithinWrist(
  context: IAutoMovieMotionHumanActionContext,
  goal: IHumanTrunkWithinWristGoal,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IHumanTrunkPoseWrist {
  const { lean, reach, held } = goal;
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    lean.goal.effector;
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    lean.goal.target,
  )().at;
  const side: AutoMovieHumanSide = readHumanTrunkWithinArmSide(goal);
  const surfacePoint:
    | ((posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3)
    | undefined =
    effector.type === "head"
      ? prepareHumanHeadTargetPoint(context, effector.point ?? "forehead")
      : effector.type === "back" || effector.type === "chest"
        ? prepareHumanTrunkTargetPoint(
            context,
            effector.type === "back" ? "upperBack" : "sternum",
          )
        : undefined;
  const approach: IAutoMovieVector3 | undefined = lean.goal.approach;
  const offset: IAutoMovieVector3 | undefined = lean.goal.offset?.position;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IHumanTrunkPoseWrist => {
    const { position, rotation }: IAutoMovieRigidTransform = frame(t);
    return {
      side,
      ...(surfacePoint === undefined ? {} : { from: surfacePoint(posture) }),
      ...(approach === undefined
        ? {}
        : {
            approach: AutoMovieEngineQuaternion.rotateVector(
              rotation,
              approach,
            ),
          }),
      point:
        held?.read(posture, t).point ??
        (offset === undefined
          ? position
          : AutoMovieEngineVector3.add(
              position,
              AutoMovieEngineQuaternion.rotateVector(rotation, offset),
            )),
      rotation,
      reach,
    };
  };
}
