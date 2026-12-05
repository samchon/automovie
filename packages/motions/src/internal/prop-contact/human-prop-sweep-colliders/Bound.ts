import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A lower bound on a collider's distance from a flight segment at seconds
 * since the sweep's zero, metres; minus infinity where none is known.
 */
export type Bound = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  t: number,
) => number;
