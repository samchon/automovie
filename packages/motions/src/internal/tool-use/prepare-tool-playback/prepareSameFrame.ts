import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A reader of whether a posture stands on the frame.
 */
export function prepareSameFrame(
  frame: IAutoMovieMotionHumanPosture,
): (posture: IAutoMovieMotionHumanPosture) => boolean {
  const { root, yaw, pitch, roll }: IAutoMovieMotionHumanPosture = frame;
  return (posture: IAutoMovieMotionHumanPosture): boolean =>
    Object.is(posture.root.x, root.x) &&
    Object.is(posture.root.y, root.y) &&
    Object.is(posture.root.z, root.z) &&
    Object.is(posture.yaw, yaw) &&
    Object.is(posture.pitch, pitch) &&
    Object.is(posture.roll, roll);
}
