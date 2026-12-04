import {
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/*
 * Original endpoint literal/axis/frame argument ordering without a per-read
 * closure.
 */
export function prepareBlendHumanJointRotationOf({
  basis,
  rest,
}: IHumanJointBlendFrame): (
  of: readonly [number, number, number],
) => IAutoMovieQuaternion {
  const compose: ReturnType<
    typeof AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis
  > = AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
    basis,
    rest,
  );
  return (of: readonly [number, number, number]): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      compose({ flexion: of[0], abduction: of[1], twist: of[2] }),
    );
}
