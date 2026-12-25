import type { ILooseEndAlong } from "./ILooseEndAlong";
import type { ILooseEndMade } from "./ILooseEndMade";
import type { ILooseEndSite } from "./ILooseEndSite";

/** One end of a hold: some points with weights, a frame on something that is led or on a rigid body, or a frame made of such ends. */
export interface ILooseEnd {
  /** Numbers of the points among all points. Empty for a frame. */
  readonly points: readonly number[];

  /** Their weights. */
  readonly weights: readonly number[];

  /** Number of the mover that carries the frame, or -1. */
  readonly mover: number;

  /** Number of the rigid body that carries the frame, or -1. */
  readonly rigid: number;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;

  /** The frame in its link, or in the mean of what it is made of, as a frame that stands. `null` for points. */
  readonly own: Float64Array | null;

  /** Place in the list of bodies of the one to which the points belong, or -1. */
  readonly index: number;

  /** The axes that go with the points. Absent for a frame, and for points whose axes nobody asks for. */
  readonly site?: ILooseEndSite;

  /**
   * Where the end lies along a cord. `points` are then all between which it may lie, without a weight, and
   * `spotEnd` tells the two of a second.
   */
  readonly along?: ILooseEndAlong;

  /** What the end is made of. It then has no points, and neither a mover nor a rigid body of its own. */
  readonly made?: ILooseEndMade;
}
