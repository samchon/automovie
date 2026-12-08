import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The floor bound of a posture.
 */
export type Floor = (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number;
