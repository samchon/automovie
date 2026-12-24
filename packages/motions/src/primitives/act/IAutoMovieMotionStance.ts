import type { IAutoMovieMotionBearing } from "./IAutoMovieMotionBearing";
import type { IAutoMovieMotionBend } from "./IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "./IAutoMovieMotionPlacing";

/**
 * How a body stands while an end of it meets a target.
 *
 * A target fixes the end alone. The comfort of the joints is no safe answer for the
 * rest, so each part is stated, or it is stated that nobody does.
 */
export interface IAutoMovieMotionStance {
  /** Each end that can bear the body. Empty where the rig or a carrier places the root. */
  readonly bearings: readonly IAutoMovieMotionBearing[];

  /** Place and facing of the root. `null`, nobody states it. */
  readonly root: IAutoMovieMotionPlacing | null;

  /** The same for further frames, such as the link from which the limb hangs. */
  readonly named: readonly IAutoMovieMotionPlacing[];

  /** Single joints that the target leaves free, such as how far an elbow is bent. */
  readonly free: readonly IAutoMovieMotionBend[];
}
