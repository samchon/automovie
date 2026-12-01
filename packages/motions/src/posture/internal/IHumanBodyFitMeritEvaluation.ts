import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IHumanBodyFitMeritMisses } from "./IHumanBodyFitMeritMisses";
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
   * Membership of those same selected indices, shared read-only by floor
   * misses and convexification without changing the ordered touching rows.
   */
  touchingSet: ReadonlySet<number>;

  /*
   * Actual gap and both current closest witnesses in the fit's unchanged pair
   * order; shared read-only by active pair-row construction.
   */
  gaps: readonly IHumanFitPairsGap[];
}
