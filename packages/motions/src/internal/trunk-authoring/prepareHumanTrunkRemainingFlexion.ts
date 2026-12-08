import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";

/** Bows the selected joints by a share of their remaining flexion. */
export function prepareHumanTrunkRemainingFlexion(
  bones: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
) => (share: number) => IAutoMovieMotionHumanPosture {
  const limits = bones.flatMap((bone) => {
    const limit = prepareHumanRangeLimit(bone)("flexion");
    return limit === null ? [] : [{ bone, limit }];
  });
  return (posture) => {
    const bends = limits.map(({ bone, limit }) => {
      const angles = posture.joints[bone] ?? [0, 0, 0];
      return { bone, angles, room: Math.max(0, limit - angles[0]) };
    });
    return (share) => {
      const joints = { ...posture.joints };
      for (const { bone, angles, room } of bends)
        joints[bone] = [angles[0] + share * room, angles[1], angles[2]];
      return { ...posture, joints };
    };
  };
}
