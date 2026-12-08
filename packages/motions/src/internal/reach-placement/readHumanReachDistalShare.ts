import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

/**
 * Where along the distal segment an effector lies, from the middle joint (0)
 * to the end joint (1): 0 for an elbow or a knee, the forearm's or the shin's
 * share (0.5 and 0.7 when absent, as the effectors state); none for an end
 * effector (a hand surface, a foot point, a held or worn prop's point).
 */
export function readHumanReachDistalShare(
  effector: IAutoMovieMotionHumanEffector | undefined,
): number | undefined {
  if (effector?.type === "elbow" || effector?.type === "knee") return 0;
  if (effector?.type === "forearm") return effector.at ?? 0.5;
  if (effector?.type === "shin") return effector.at ?? 0.7;
  return undefined;
}
