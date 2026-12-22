import type { ILoadOutcome } from "./ILoadOutcome";

/** The farthest place of a region along a direction. */
export interface IRegionReach extends ILoadOutcome {
  /** Contact forces there, three numbers each, as shares of the vertical demand. */
  readonly loads: Float64Array;
}
