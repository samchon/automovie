import { AutoMovieEngineKinematicsJointRotation, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/*
 * Original endpoint literal/axis/frame argument ordering without a per-read
 * closure.
 */
export function blendHumanJointRotationOf(
  of: readonly [number, number, number],
  rig: IHumanJointBlendFrame,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
      { flexion: of[0], abduction: of[1], twist: of[2] },
      rig.basis,
      rig.rest,
    ),
  );
}
