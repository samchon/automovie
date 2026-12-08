import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanMountPushTwist } from "./prepareHumanMountPushTwist";

/**
 * A leg goal whose knee pole is turned about the leg's line, the hip to the
 * ankle, until the foot's turn out of the knee's plane is nil
 * (`HumanMountPush.twist`): the knee then bends in the plane the foot's ankle
 * flexes in, the plane `HumanMountPush.tip` reads the ankle's bend in, so a
 * foot turned down by the ankle's excess is turned by the excess the fitted leg
 * shows. The ankle and the foot stay as they were.
 * Parameter body: The body, whose thigh and shank lengths are read.
 * Parameter hip: The hip joint, world metres.
 * Parameter goal: The leg's goal.
 * Returns: The goal, its pole turned; unchanged for a degenerate leg or a foot
 * already in the knee's plane.
 */
export function prepareHumanMountTrack(
  body: IAutoMovieMotionHumanBody,
): (
  hip: IAutoMovieVector3,
  goal: IAutoMovieHumanLimbGoal,
) => IAutoMovieHumanLimbGoal {
  const twist: ReturnType<typeof prepareHumanMountPushTwist> =
    prepareHumanMountPushTwist(body);
  return (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      hip,
    );
    if (AutoMovieEngineVector3.length(line) < 1e-9) return goal;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(line);
    const turn: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const turned = (degrees: number): IAutoMovieHumanLimbGoal => ({
      ...goal,
      bend: AutoMovieEngineVector3.add(
        hip,
        AutoMovieEngineQuaternion.rotateVector(
          turn(degrees),
          AutoMovieEngineVector3.subtract(goal.bend, hip),
        ),
      ),
    });
    const before: number | undefined = twist(hip, goal)?.degrees;
    if (before === undefined || Math.abs(before) < 1e-6) return goal;
    const after: number | undefined = twist(hip, turned(before))?.degrees;
    if (after === undefined || Math.abs(before - after) < 1e-9) return goal;
    return turned((before * before) / (before - after));
  };
}
