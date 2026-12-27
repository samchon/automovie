import type { ILooseGap } from "./ILooseGap";
import type { ILooseNear } from "./ILooseNear";

/** What one search found of a pair of solids. It is followed until both have moved against each other. */
export interface ILooseSearch {
  /** The nearest points. */
  readonly found: ILooseGap;

  /** Where everything was that has a distance. */
  readonly poses: Float64Array;

  /** All points at which both touch or are near, or `null` until a step asks for them. */
  near: ILooseNear | null;
}
