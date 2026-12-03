import { AutoMovieEngineKinematicsJointRotation } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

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
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
    basis,
    rest,
    domain,
  );
  return (
    blended: IAutoMovieQuaternion,
  ): readonly [number, number, number] => {
    const read: IAutoMovieResolvedJointAngles = decompose(blended);
    return [read.flexion, read.abduction, read.twist];
  };
}
