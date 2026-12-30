import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILooseBreaks } from "./ILooseBreaks";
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
   * Metres that a permanent tie keeps between two mesh points. Without this
   * field the stated directions and rows apply to the centres as usual.
   */
  readonly gap?: number;

  /** The gap joins two touching surfaces at their local contact radii. */
  readonly contactGap?: true;

  /**
   * Places through which a way leads from the first end to the second one. With this list, also with an empty
   * one, the hold keeps that way from becoming longer than a length. Its only row then bounds the length of the
   * way and no place, and it holds nothing else.
   */
  readonly over?: readonly ILooseEnd[];

  /**
   * How such a way stretches: newtons for each unit of strain and for each unit of strain per second, and the share of
   * both that acts over time, `null` for all. Absent, it does not stretch.
   */
  readonly yields?: { readonly stretch: number; readonly damping: number; readonly size: IAutoMovieStagedCurve | null };

  /** Held directions, three numbers each. */
  readonly directions: Float64Array;

  /** Whether both ends keep their turn against each other too. Then both have axes. */
  readonly turns: boolean;

  /** What else is held or bounded. Those of a place need axes at the second end, those of a turn at both. An end of points has them by its site. */
  readonly rows: readonly ILooseRow[];

  /** Seconds from its begin in which its ends are drawn together. Absent, they have met. */
  readonly closes?: number | undefined;

  /** What it bears before it lets go, or `null`. */
  readonly breaks: ILooseBreaks | null;

  /** The loop of a rig that it closes: the place of the body in the list of bodies, and the number of the coupling. */
  readonly loop?: { readonly index: number; readonly coupling: number };
}
