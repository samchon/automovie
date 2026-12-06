import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

/**
 * The readings of one bound of one performer or pair, collapsed to one.
 */
export interface IHumanVerdictGroup {
  /**
   * The paths the finding names.
   */
  paths: readonly string[];

  /**
   * The worst reading, or the first of the faults' reading for `timing`.
   */
  worst: IAutoMovieMotionHumanVerdicts.IFinding;

  /**
   * The faults of a `timing` bound; empty for every other.
   */
  faults: string[];
}
