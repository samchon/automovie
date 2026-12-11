import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

/** Measure path error in shares of its bound or report the failed observation. */
export type HumanFittedKeyProbe = (
  time: number,
) => number | IAutoMovieResult<number, IAutoMovieMotionError, null>;
