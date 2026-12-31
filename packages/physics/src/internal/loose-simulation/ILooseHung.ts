import type { ILoosePulled } from "./ILoosePulled";

/** Where all points would hang at a second. */
export interface ILooseHung {
  /** Metres, three numbers for each point of the request. */
  readonly places: Float64Array;

  /** Metres per second of the points that links hold, in the same way. The others have 0. */
  readonly speeds: Float64Array;

  /** Radians per second at which each point that follows comes back there, in their order. */
  readonly rates: Float64Array;

  /** What pulls at them there, from which the bound of a step starts. */
  readonly pulled: ILoosePulled;
}
