import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IOpenPair } from "./IOpenPair";
import type { IOutcome } from "./IOutcome";
import type { StrayingReader } from "./StrayingReader";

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

  /** The straying that the latest check of that span went by. */
  readonly strays: StrayingReader;

  /** What the checks of that span decided, by layer and pair. */
  readonly outcomes: Map<string, IOutcome>;

  /** Undecided pairs. */
  readonly open: Map<string, IOpenPair>;
}
