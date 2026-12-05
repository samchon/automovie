import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanRange,
} from "@automovie/interface";

/**
 * The signed limit a motion of a joint reads.
 * Parameter bone: The joint.
 * Returns: The reader, from the motion, of the signed degrees, or null when the
 * joint has no range, the motion's axis is locked or the limit is 0.
 */
export function prepareHumanRangeLimit(
  bone: AutoMovieHumanoidBone,
): (motion: IAutoMovieMotionHumanRange.Motion) => number | null {
  const joint: IAutoMovieJointConstraint | undefined =
    AutoMovieEngineDefaultHumanoidRom[bone];
  if (joint === undefined) return (): null => null;
  return (motion: IAutoMovieMotionHumanRange.Motion): number | null => {
    const axis: IAutoMovieAngleRange | null =
      motion === "flexion" || motion === "extension"
        ? joint.flexion
        : motion === "abduction" || motion === "adduction"
          ? joint.abduction
          : joint.twist;
    if (axis === null) return null;
    const end: number =
      motion === "flexion" || motion === "abduction" || motion === "external"
        ? axis.max
        : axis.min;
    return end === 0 ? null : end;
  };
}
