import { AutoMovieEngineKinematicsJointRotation } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/*
 * Original chart-choice domain construction and clinical readback ordering.
 */
export function prepareBlendHumanJointReadRotation({
  basis,
  rest,
  domain,
}: IHumanJointBlendFrame): (
  blended: IAutoMovieQuaternion,
) => readonly [number, number, number] {
  return (
    blended: IAutoMovieQuaternion,
  ): readonly [number, number, number] => {
    const read: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        blended,
        basis,
        rest,
        domain,
      );
    return [read.flexion, read.abduction, read.twist];
  };
}
