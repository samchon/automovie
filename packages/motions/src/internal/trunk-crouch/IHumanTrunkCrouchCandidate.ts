import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

/** A candidate whose shoulders can be tested before closing its legs. */
export interface IHumanTrunkCrouchCandidate {
  trunk: IAutoMovieMotionHumanPreparedPart;
  complete(): IAutoMovieMotionHumanPreparedPart;
}
