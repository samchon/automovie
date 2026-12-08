import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { ZERO_TUPLE } from "../../../reference-frames/ZERO_TUPLE";
import type { FixedSeatAngles } from "../FixedSeatAngles";
import type { FixedSeatJoints } from "../FixedSeatJoints";
import { BONES } from "./BONES";
import type { IFit } from "./IFit";

/**
 * Prepare the move of only the trunk coordinates that the closed bilateral fit
 * supplied: the fit's angle of each trunk bone. The reader moves a base posture
 * toward them by a ratio.
 */
export function prepareWithTrunk(
  target: FixedSeatJoints,
): (
  base: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const fits: readonly IFit[] = BONES.map(
    (bone: AutoMovieHumanoidBone): IFit => ({ bone, fit: target[bone] }),
  );
  return (
    base: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const joints: FixedSeatJoints = { ...base.joints };
    for (const { bone, fit } of fits) {
      const a: FixedSeatAngles = base.joints[bone] ?? ZERO_TUPLE;
      const b: FixedSeatAngles = fit ?? a;
      joints[bone] = [
        a[0] + ratio * (b[0] - a[0]),
        a[1] + ratio * (b[1] - a[1]),
        a[2] + ratio * (b[2] - a[2]),
      ];
    }
    return { ...base, joints };
  };
}
