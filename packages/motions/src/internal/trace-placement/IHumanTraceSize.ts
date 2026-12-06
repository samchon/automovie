import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * One pass's size: the scale the path is drawn at, the smallest and the
 * largest scale its draw can give, where the reach is judged, and its report
 * entry; scale 1 and no entry for a circle sized by a site.
 */
export interface IHumanTraceSize {
  scale: number;
  extremes: readonly number[];
  use?: IAutoMovieMotionHumanVariation.IUse;
}
