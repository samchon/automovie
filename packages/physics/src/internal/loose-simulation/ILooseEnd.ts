import type { ILooseEndSite } from "./ILooseEndSite";

/** One end of a hold: some points with weights, or a frame on something that is led or on a rigid body. */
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

  /** The frame in its link as a frame that stands, or `null` for points. */
  readonly own: Float64Array | null;

  /** Place in the list of bodies of the one to which the points belong, or -1. */
  readonly index: number;

  /** The axes that go with the points. Absent for a frame, and for points whose axes nobody asks for. */
  readonly site?: ILooseEndSite;
}
