import type { IAutoMovieMotionBearingLifted } from "./IAutoMovieMotionBearingLifted";
import type { IAutoMovieMotionBearingOn } from "./IAutoMovieMotionBearingOn";
import type { IAutoMovieMotionBearingStated } from "./IAutoMovieMotionBearingStated";
import type { IAutoMovieMotionBearingStays } from "./IAutoMovieMotionBearingStays";

/**
 * How one end that can bear a body stands while the act meets its target.
 *
 * An end may be a foot, a hoof, a seat, a hand on a rail or a wheel.
 */
export type IAutoMovieMotionBearing =
  | IAutoMovieMotionBearingOn
  | IAutoMovieMotionBearingStated
  | IAutoMovieMotionBearingStays
  | IAutoMovieMotionBearingLifted;
