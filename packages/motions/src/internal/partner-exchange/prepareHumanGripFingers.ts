import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";

/**
 * A hand's current digit angles in a pose.
 *
 * @param side The hand.
 * @returns The reader of the clinical degrees of every digit bone a pose sets.
 */
export function prepareHumanGripFingers(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanPosture["joints"] {
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const digits: readonly { bone: AutoMovieHumanoidBone; place: number }[] = (
    ["Index", "Middle", "Ring", "Little", "Thumb"] as const
  ).flatMap(
    (
      d: IAutoMovieMotionHumanGrip.Digit,
    ): { bone: AutoMovieHumanoidBone; place: number }[] =>
      bonesOf(d).map(
        (
          bone: AutoMovieHumanoidBone,
        ): { bone: AutoMovieHumanoidBone; place: number } => ({
          bone,
          place: AutoMovieCoreBoneIndex[bone],
        }),
      ),
  );
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanPosture["joints"] => {
    // The pose's joints by the place of their bone, the last of a bone kept.
    const posed: (IAutoMovieJointPose | undefined)[] = [];
    for (const j of pose.joints) posed[AutoMovieCoreBoneIndex[j.bone]] = j;
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, place } of digits) {
      const j: IAutoMovieJointPose | undefined = posed[place];
      if (j !== undefined)
        out[bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    }
    return out;
  };
}
