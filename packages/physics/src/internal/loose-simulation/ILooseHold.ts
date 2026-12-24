import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseRow } from "./ILooseRow";

/** A hold with an end on a cord or on a rigid body. It has no more than `HELD` numbers. */
export interface ILooseHold {
  /** Number of the relation, or -1 for what a rig joins by itself. */
  readonly statement: number;

  /** Seconds. */
  readonly during: IAutoMovieMotionInterval;

  /** One end. */
  readonly a: ILooseEnd;

  /** The other end, in whose axes the directions and the rows are stated. */
  readonly b: ILooseEnd;

  /**
   * Places through which a way leads from the first end to the second one. With this list, also with an empty
   * one, the hold keeps that way from becoming longer than a length. Its only row then bounds the length of the
   * way and no place, and it holds nothing else.
   */
  readonly over?: readonly ILooseEnd[];

  /** Held directions, three numbers each. */
  readonly directions: Float64Array;

  /** Whether both ends keep their turn against each other too. Then both have axes. */
  readonly turns: boolean;

  /** What else is held or bounded. Those of a place need axes at the second end, those of a turn at both. An end of points has them by its site. */
  readonly rows: readonly ILooseRow[];

  /** Newtons at which it lets go, or `null`. */
  readonly breaks: number | null;
}
