import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The share step that moves no shoulder by more than the square root of
 * machine epsilon of its distance to the hips.
 */
export function readHumanSeatedReachResolution(
  arms: readonly (readonly [
    Pick<IAutoMovieMotionMeetingRole, "bones">,
    readonly IAutoMovieMotionHumanSeatedReach.IJoint[],
    IAutoMovieVector3,
  ])[],
): number {
  const swing: number = Math.max(
    ...arms.map(
      ([role, joints, shoulder]): number =>
        AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.subtract(
            shoulder,
            role.bones[AutoMovieCoreBoneIndex.hips]!.worldPosition,
          ),
        ) *
        ((joints.reduce(
          (s: number, j: IAutoMovieMotionHumanSeatedReach.IJoint): number =>
            s + j.room,
          0,
        ) *
          Math.PI) /
          180),
    ),
  );
  return Number.EPSILON ** 0.5 / Math.max(swing, Number.MIN_VALUE);
}
