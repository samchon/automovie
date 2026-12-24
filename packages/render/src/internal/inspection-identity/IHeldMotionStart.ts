import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IOutcome } from "./IOutcome";

/**
 * The first instant of a motion check, kept for the next drawn second whose check
 * begins at the same instant.
 *
 * A viewer draws more often than the film has frames, so several of its seconds share
 * the preceding film frame. A surface that was not copied at collection belongs to a
 * placement that is gone, so its reader places the instant again.
 */
export interface IHeldMotionStart {
  readonly instant: ICollisionMotionInstant;

  /** The drawn instant of the latest check that began at `instant`. */
  readonly end: ICollisionMotionInstant;

  /** What the checks of that span decided, by layer and pair. */
  readonly outcomes: Map<string, IOutcome>;

  /** Undecided pairs, by the way that comes next for them. */
  readonly open: Map<string, "deforming" | "between">;
}
