import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseHingeRoom } from "./prepareHumanTrunkPoseHingeRoom";

/**
 * The forward hinge about the hip joints' axis that carries a point of the
 * trunk nearest a goal, within the hip flexion the legs leave: the point
 * moves on a circle about the axis, so the nearest place is where its part
 * across the axis points at the goal's, `atan2(d · (axis × s⊥), d · s⊥)`,
 * clamped to the room.
 * Parameter body: The body.
 * Returns: The reader of the degrees, from 0 to the hip room, from the posture
 * hinged, the point carried by the trunk and the goal, world metres.
 */
export function prepareHumanTrunkPoseHingeNearest(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  carried: IAutoMovieVector3,
  goal: IAutoMovieVector3,
) => number {
  const axisOf: (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis =
    prepareHumanTrunkPoseAxis(body);
  const roomOf: (posture: IAutoMovieMotionHumanPosture) => number =
    prepareHumanTrunkPoseHingeRoom(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    carried: IAutoMovieVector3,
    goal: IAutoMovieVector3,
  ): number => {
    const hip: IHumanTrunkPoseAxis = axisOf(posture);
    const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      carried,
      hip.point,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      s,
      AutoMovieEngineVector3.scale(
        hip.axis,
        AutoMovieEngineVector3.dot(s, hip.axis),
      ),
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      hip.point,
    );
    const centre: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(
          d,
          AutoMovieEngineVector3.cross(hip.axis, across),
        ),
        AutoMovieEngineVector3.dot(d, across),
      ) *
        180) /
      Math.PI;
    return Math.min(roomOf(posture), Math.max(0, centre));
  };
}
