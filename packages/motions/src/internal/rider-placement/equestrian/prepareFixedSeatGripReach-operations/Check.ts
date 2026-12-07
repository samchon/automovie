import type { IAutoMovieVector3 } from "@automovie/interface";

import type { CurrentSeat } from "./CurrentSeat";

/**
 * Each check can confirm a moving seat in the same reference frame.
 */
export type Check = (
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
  placed?: CurrentSeat,
) => void;
