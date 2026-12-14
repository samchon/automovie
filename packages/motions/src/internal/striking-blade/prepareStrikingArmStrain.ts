import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    const elbow: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.subtract(
        frame.point,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, arm.grip),
      ),
      AutoMovieCoreVector3.scale(
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, arm.fingers),
        arm.forearm,
      ),
    );
    return Math.abs(
      AutoMovieCoreVector3.distance(elbow, shoulder) - arm.upperArm,
    );
  };
}
