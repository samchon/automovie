import { AutoMovieEngineKinematicsJointRotation } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/*
 * Original chart-choice domain construction and clinical readback ordering.
 */
export function blendHumanJointReadRotation(
  blended: IAutoMovieQuaternion,
  rig: IHumanJointBlendFrame,
): readonly [number, number, number] {
  const read: IAutoMovieResolvedJointAngles = AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
    blended,
    rig.basis,
    rig.rest,
    rig.domain,
  );
  return [read.flexion, read.abduction, read.twist];
}
