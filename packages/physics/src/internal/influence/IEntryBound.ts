import type { IInfluenceBound } from "./IInfluenceBound";

/** What proves over a time that a body stays out of a fluid, or in it. */
export interface IEntryBound {
  /** Bounds a number that is above 0 where some of the body is in the fluid. */
  readonly sinks: IInfluenceBound;

  /** Bounds a number that is above 0 where all of the body is out of it. */
  readonly rises: IInfluenceBound;
}
