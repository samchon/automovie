import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LEFT } from "../../reference-frames/LEFT";
import { HumanMountPushSquare } from "./HumanMountPushSquare";
import type { IHumanMountPushTwist } from "./IHumanMountPushTwist";
import { prepareHumanMountPushKnee } from "./prepareHumanMountPushKnee";

/**
 * How far a leg's foot is turned about its shank out of the knee's own plane.
 * The ankle has no axial twist of its own (its range leaves that axis
 * immobile), so the knee's swivel must supply this turn: at zero the leg's
 * closed-form root lies at the goal's pole. The knee is the pole-vector
 * two-link solution (`bend`), the shank runs from the ankle to it, and the
 * turn is the angle about the shank from the knee's hinge to the foot's own
 * lateral axis, the axis the ankle flexes about, both square to the shank:
 * unlike the toes, which a pointed foot lays along the shank, it never runs
 * along it.
 * Parameter body: The body, whose thigh and shank lengths are read.
 * Parameter hip: The hip joint, world metres.
 * Parameter goal: The leg's goal, its pole and foot rotation.
 * Returns: The turn, degrees, about the shank; null for a degenerate leg or a
 * foot's lateral axis along the shank.
 */
export function prepareHumanMountPushTwist(
  body: IAutoMovieMotionHumanBody,
): (hip: IAutoMovieVector3, goal: IAutoMovieHumanLimbGoal) => IHumanMountPushTwist | null {
  const kneeAt: ReturnType<typeof prepareHumanMountPushKnee> = prepareHumanMountPushKnee(
    body,
  );
  return (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
  ): IHumanMountPushTwist | null => {
    if (goal.rotation === undefined) return null;
    const knee: IAutoMovieVector3 | null = kneeAt(hip, goal.point, goal.bend);
    if (knee === null) return null;
    const leg: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      knee,
      goal.point,
    );
    if (AutoMovieEngineVector3.length(leg) < 1e-9) return null;
    const shank: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(leg);
  // The knee's hinge, signed as the foot's own lateral axis lies in a
  // straight leg whose knee points ahead.
    const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(goal.point, hip),
    );
    const out: IAutoMovieVector3 = HumanMountPushSquare(
      AutoMovieEngineVector3.subtract(goal.bend, hip),
      down,
    )!;
    const hinge: IAutoMovieVector3 | null = HumanMountPushSquare(
      AutoMovieEngineVector3.cross(out, down),
      shank,
    );
    const lateral: IAutoMovieVector3 | null = HumanMountPushSquare(
      AutoMovieEngineQuaternion.rotateVector(goal.rotation, LEFT),
      shank,
    );
    if (hinge === null || lateral === null) return null;
    return {
    degrees:
      Math.atan2(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(hinge, lateral),
          shank,
        ),
        AutoMovieEngineVector3.dot(hinge, lateral),
      ) / AutoMovieEngineQuaternion.DEG2RAD,
    shank,
  };
  };
}
