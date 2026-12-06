import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";

/**
 * A path timed through its via points.
 */
export interface IHumanTracePathTimed {
  /**
   * The second the time-optimal timing under the limits ends, seconds from its
   * start at 0.
   */
  end: number;

  /**
   * The stretches of the timing that lie on the surface, in order, seconds
   * of the time-optimal timing: each piece whose via points all lie on it.
   */
  surfaces: readonly IHumanTracePathSpan[];

  /**
   * The point at a second of the time-optimal timing, metres in the frame;
   * the first point before 0 and the last after `end`.
   */
  at(t: number): IAutoMovieVector3;
}
