import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { ZERO } from "./ZERO";
import { BONES } from "./BONES";
import type { IFit } from "./IFit";
import type { Joints } from "./Joints";
import type { Angles } from "./Angles";

/**
 * Prepare the move of only the trunk coordinates that the closed bilateral fit
 * supplied: the fit's angle of each trunk bone. The reader moves a base posture
 * toward them by a ratio.
 */
export function prepareWithTrunk(
  target: Joints,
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
    const joints: Joints = { ...base.joints };
    for (const { bone, fit } of fits) {
      const a: Angles = base.joints[bone] ?? ZERO;
      const b: Angles = fit ?? a;
      joints[bone] = [
        a[0] + ratio * (b[0] - a[0]),
        a[1] + ratio * (b[1] - a[1]),
        a[2] + ratio * (b[2] - a[2]),
      ];
    }
    return { ...base, joints };
  };
}
