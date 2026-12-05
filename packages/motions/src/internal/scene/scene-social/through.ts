import type { IAutoMovieMotionHumanScene, IAutoMovieMotionHumanWalkParams } from "@automovie/interface";

/** The walk that carries a passage role through its route to its exit. */
export function through(
  role: IAutoMovieMotionHumanScene.IPassageRole,
): IAutoMovieMotionHumanWalkParams {
  return {
    to: role.exit,
    via: [...role.through],
    ...(role.pace === undefined ? {} : { pace: role.pace }),
  };
}
