import type { IHumanBodyFitMeritMerit } from "../body-fit/IHumanBodyFitMeritMerit";

/** Full support merit with bounded earlier-key ranking. */
export interface IFastSupportMerit extends IHumanBodyFitMeritMerit {
  /** Return the exact violation for a strict improvement, or the incumbent. */
  seedViolation: (x: Float64Array, incumbent: number) => number;
}
