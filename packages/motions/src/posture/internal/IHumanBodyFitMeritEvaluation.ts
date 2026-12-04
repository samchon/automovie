import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IHumanBodyFitMeritMisses } from "../../internal/body-fit/IHumanBodyFitMeritMisses";
import type { IHumanBodyFitRowsReading } from "../../internal/body-fit/IHumanBodyFitRowsReading";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";

/*
 * An iterate's reading for the loop.
 */
export interface IHumanBodyFitMeritEvaluation
  extends IAutoMovieMotionHumanSequentialConvex.IEvaluation {
  /*
   * The reading.
   */
  r: IHumanBodyFitRowsReading;

  /*
   * Its misses.
   */
  misses: IHumanBodyFitMeritMisses;

  /*
   * The selected lowest candidate for each bearing part with candidates,
   * preserving part order and repeated indices for overlapping parts.
   */
  touching: readonly number[];

  /*
   * Actual gap and both current closest witnesses in the fit's unchanged pair
   * order; shared read-only by active pair-row construction.
   */
  gaps: readonly IHumanFitPairsGap[];
}
