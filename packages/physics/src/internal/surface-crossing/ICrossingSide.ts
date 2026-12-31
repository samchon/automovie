import type { ICrossingDepth } from "./ICrossingDepth";

/**
 * How far the smaller side of a cut goes beyond.
 *
 * Errors can leave several places equally far, and these may admit different depths. The two
 * extremes stand for all of them.
 */
export interface ICrossingSide {
  /** The place that is told. */
  readonly place: ICrossingDepth;

  /** The place that admits least among those that may be the one. */
  readonly strictest: ICrossingDepth;

  /** The place that admits most among them. */
  readonly loosest: ICrossingDepth;
}
