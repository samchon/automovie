import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** An angle, degrees, and the readings it took. */
export interface IRead {
  value: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
