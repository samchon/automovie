import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Rotate a shoe or ski around a foot-local support, keeping that point fixed.
 * Parameter contact: The support relative to the foot joint, metres.
 * Parameter axis: A rotation axis in that frame.
 * Returns: A reader of the adjusted ankle target, knee bend reference and
 * orientation for the goal with the world orientation of the entered foot and
 * the signed rotation angle in degrees.
 */
export function preparePivotSurfaceFoot(
  contact: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (goal: IAutoMovieHumanLimbGoal, degrees: number) => IAutoMovieHumanLimbGoal {
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  return (
    goal: IAutoMovieHumanLimbGoal,
    degrees: number,
  ): IAutoMovieHumanLimbGoal => {
    const before: IAutoMovieQuaternion = goal.rotation!;
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      before,
      turn(degrees),
    );
    const correction: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreQuaternion.rotateVector(before, contact),
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    );
    return {
      ...goal,
      point: AutoMovieCoreVector3.add(goal.point, correction),
      bend: AutoMovieCoreVector3.add(goal.bend, correction),
      rotation,
      contact,
    };
  };
}
