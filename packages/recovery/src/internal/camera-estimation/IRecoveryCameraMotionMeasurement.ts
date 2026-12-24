import type { IAutoMovieRecoveryCameraPoseSelection } from "@automovie/interface";

/** What the supporting pairs of one epipolar matrix say about its motion. */
export interface IRecoveryCameraMotionMeasurement {
  /** Selected pose branch, or null when its solve was refused. */
  readonly pose: IAutoMovieRecoveryCameraPoseSelection.IResult | null;

  /** Whether the calibrated matrix supports exactly the same pairs. */
  readonly supportKept: boolean;

  readonly medianSymmetricPointLinePx: number | null;
  readonly p90SymmetricPointLinePx: number | null;

  /** Every limit of the policy that the motion misses. */
  readonly reasons: readonly string[];
}
