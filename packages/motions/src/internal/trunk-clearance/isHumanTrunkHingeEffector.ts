import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

/** Whether a hinge must carry its own surface point. */
export function isHumanTrunkHingeEffector(
  type: IAutoMovieMotionHumanEffector["type"],
): boolean {
  return type === "head" || type === "chest" || type === "back";
}
