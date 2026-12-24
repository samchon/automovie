import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ILooseEnd } from "./ILooseEnd";

/** A hold with an end on a cord or on a rigid body. */
export interface ILooseHold {
  /** Number of the relation, or -1 for a cord that its rig fixes to a rigid body. */
  readonly statement: number;

  /** Seconds. */
  readonly during: IAutoMovieMotionInterval;

  /** One end. */
  readonly a: ILooseEnd;

  /** The other end, in whose axes the directions are stated. */
  readonly b: ILooseEnd;

  /** Held directions, three numbers each. */
  readonly directions: Float64Array;

  /** Whether both ends keep their turn against each other too. Then none of them is of points. */
  readonly turns: boolean;

  /** Newtons at which it lets go, or `null`. */
  readonly breaks: number | null;
}
