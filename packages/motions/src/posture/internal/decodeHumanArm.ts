import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsJointRotation,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanClinicalAngles } from "./IHumanClinicalAngles";
import { solveHumanArmShoulder } from "./solveHumanArmShoulder";

/*
 * An arm's clinical triples at coordinates.
 * Parameter setup: The arm.
 * Parameter c: The coordinates.
 * Parameter turned: The shoulder's rotation at these coordinates
 * (`solveHumanArmShoulder`)
 * when the caller already holds it; computed when absent.
 * Returns: The triples.
 */
export function decodeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  c: readonly number[],
  turned: IAutoMovieQuaternion = solveHumanArmShoulder(setup, c),
): IAutoMovieMotionHumanArmClearance.IArm {
  const read: IHumanClinicalAngles =
    AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
      turned,
      setup.basis(setup.bones.upper, "decomposeJointRotation axes"),
      AutoMovieEngineHumanoidRestFrame[setup.bones.upper],
      {
        bone: setup.bones.upper,
        constraint:
          setup.constraint.upper.swingTwist !== undefined &&
          setup.constraint.upper.swingTwist !== null
            ? setup.constraint.upper
            : { ...setup.constraint.upper, swingTwist: null },
      },
    );
  return {
    upper: [read.flexion, read.abduction, read.twist],
    lower: [c[3]!, c[4]!, c[5]!],
    hand: [c[6]!, c[7]!, c[8]!],
  };
}
