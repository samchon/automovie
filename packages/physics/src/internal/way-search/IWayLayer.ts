import type { IWaySite } from "./IWaySite";

/** The pose of a way at one layer of time. */
export interface IWayLayer {
  /** The points of the breach on the declared way at that instant. */
  readonly site: IWaySite;
  /** Whole steps of both shifts and of the free departure. */
  readonly steps: readonly number[];
  /** The departure of each freedom. */
  readonly pose: Float64Array;
}
