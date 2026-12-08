import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IStrikingStrainArm,
} from "./prepare-striking-arm-strain/IStrikingStrainArm";

/** Measure the length mismatch of the shoulder-to-elbow link at a candidate straight-wrist hand frame. */
export function prepareStrikingArmStrain(
  arm: IStrikingStrainArm,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  shoulder: IAutoMovieVector3,
) => number {
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    shoulder: IAutoMovieVector3,
  ): number => {
    const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(
        frame.point,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.grip),
      ),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.fingers),
        arm.forearm,
      ),
    );
    return Math.abs(
      AutoMovieEngineVector3.distance(elbow, shoulder) - arm.upperArm,
    );
  };
}
