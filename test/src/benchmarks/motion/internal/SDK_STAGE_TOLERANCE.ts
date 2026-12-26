import type { IAutoMovieStaging } from "@automovie/interface";

/** Position, angle, and time tolerances shared by staged SDK fixtures. */
export const SDK_STAGE_TOLERANCE: IAutoMovieStaging["tolerance"] = {
  distance: 0.001,
  angle: 0.5,
  time: 0.001,
};
