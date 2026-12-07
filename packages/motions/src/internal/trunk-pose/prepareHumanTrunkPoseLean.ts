import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import type { IHumanTrunkPoseHanging } from "./IHumanTrunkPoseHanging";
import { prepareHumanTrunkPoseAbout } from "./prepareHumanTrunkPoseAbout";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";

/* ------------------------------------------------------------------------
 * The hip hinge that brings work within the arms
 * ---------------------------------------------------------------------- */

/**
 * A posture hinged forward about its hip joints' axis by an angle: a hip
 * hinge, the whole body above the legs pitched about the hip joints' axis,
 * with the thighs, knees and shins (or the seat) kept as the support, so the
 * hinge keeps the hip joints in place and the legs on their goals.
 * Parameter body: The body.
 * Returns: The reader of the hinged posture from the posture, its legs keeping
 * their goals, the forward pitch about the hip axis, degrees, and the arms that
 * hang free under gravity, as they hang before the hinge (`hang`; none when
 * absent).
 */
export function prepareHumanTrunkPoseLean(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  degrees: number,
  hanging?: readonly IHumanTrunkPoseHanging[],
) => IAutoMovieMotionHumanPosture {
  const axisOf: (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis =
    prepareHumanTrunkPoseAxis(body);
  const about: ReturnType<typeof prepareHumanTrunkPoseAbout> =
    prepareHumanTrunkPoseAbout();
  return (
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
    hanging: readonly IHumanTrunkPoseHanging[] = [],
  ): IAutoMovieMotionHumanPosture => {
    const hip: IHumanTrunkPoseAxis = axisOf(posture);
    const hinged: IAutoMovieMotionHumanPosture = about(posture, hip.point, {
      pitch: degrees,
      roll: 0,
    });
    if (hanging.length === 0) return hinged;

    // A free arm hangs plumb from the shoulder the hinge carries: the arm
    // moves by the shoulder's displacement and keeps its world attitude.
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(hip.axis)(degrees);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...hinged.limbs };
    for (const arm of hanging) {
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          hip.point,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(arm.shoulder, hip.point),
          ),
        ),
        arm.shoulder,
      );
      const goal: IAutoMovieHumanLimbGoal = {
        point: AutoMovieEngineVector3.add(arm.wrist, shift),
        bend: AutoMovieEngineVector3.add(arm.elbow, shift),
        rotation: arm.rotation,
      };
      if (arm.side === "left") limbs.leftArm = goal;
      else limbs.rightArm = goal;
    }
    return { ...hinged, limbs };
  };
}
