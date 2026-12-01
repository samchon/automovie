import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { clampHumanArmJoint } from "./clampHumanArmJoint";

/*
 * A joint's articulation from its clinical triple, clamped to the skeleton's
 * range (`AutoMovieEngineKinematics.clampJointToSkeleton`), using the same
 * clinical articulation as the
 * displayed posture, so the arm planned is the arm shown.
 * Parameter setup: The arm.
 * Parameter bone: The joint's bone.
 * Returns: The reader of the rotation from the bone's rest from its flexion,
 * abduction and twist, degrees.
 */
export function prepareReadHumanArmJointRotation(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  bone: AutoMovieHumanoidBone,
): (of: readonly [number, number, number]) => IAutoMovieQuaternion {
  const basis: ReturnType<typeof setup.basis> = setup.basis(
    bone,
    "jointToQuaternion axes",
  );
  const frame: (typeof AutoMovieEngineHumanoidRestFrame)[AutoMovieHumanoidBone] =
    AutoMovieEngineHumanoidRestFrame[bone];
  return (of: readonly [number, number, number]): IAutoMovieQuaternion => {
    const [flexion, abduction, twist]: [number, number, number] =
      clampHumanArmJoint(setup, bone, of);
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
        { flexion, abduction, twist },
        basis,
        frame,
      ),
    );
  };
}
