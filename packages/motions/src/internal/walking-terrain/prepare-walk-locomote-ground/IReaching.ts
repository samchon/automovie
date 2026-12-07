import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachAt } from "./IReachAt";

/**
 * The lowering a swinging leg asks of the pelvis at a ratio of its swing, under
 * the pelvis already evaluated at the read's second where the ratio falls on it,
 * for the scheduled ankle or another.
 */
export type IReaching = (
  u: number,
  current?: IReachAt,
  ankle?: IAutoMovieVector3,
) => number;
