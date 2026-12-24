import type { IAutoMovieStagingGoal } from "@automovie/interface";

import type { IAutoMovieMotionBase } from "./IAutoMovieMotionBase";
import type { IAutoMovieMotionPlacing } from "./IAutoMovieMotionPlacing";

/**
 * How a body stands at a moment, beside what bears it.
 *
 * Each part is stated, or it is stated that nobody does: `null` and an empty list mean none.
 */
export interface IAutoMovieMotionPose {
  /** Place and facing of the root. `null`, nobody states it. */
  readonly root: IAutoMovieMotionPlacing | null;

  /** The same for further frames, such as the link from which the limb hangs. */
  readonly named: readonly IAutoMovieMotionPlacing[];

  /** The pose that is meant, as a base. Every wish is stronger. */
  readonly joints: readonly IAutoMovieMotionBase[];

  /**
   * Wishes whose spread must be kept, such as how far an elbow is bent or where it turns
   * back before. Each states its own moment and gives way to the end, the root and the
   * further frames. A wish that alone moves a joint states the begin of its `approach` too.
   * Else the joint may set out before the act.
   */
  readonly free: readonly IAutoMovieStagingGoal[];
}
