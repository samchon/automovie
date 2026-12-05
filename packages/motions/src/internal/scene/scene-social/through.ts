import type { IAutoMovieMotionHumanScene, IAutoMovieMotionHumanWalkParams } from "@automovie/interface";

export function through(
  role: IAutoMovieMotionHumanScene.IPassageRole,
): IAutoMovieMotionHumanWalkParams {
  return {
    to: role.exit,
    via: [...role.through],
    ...(role.pace === undefined ? {} : { pace: role.pace }),
  };
}
