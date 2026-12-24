import type { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";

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

  /** The frame in its link as a frame that stands, or `null` for points. */
  readonly own: Float64Array | null;

  /**
   * How the points tell an attitude, when the hold asks for one. `points` are then those that it
   * reads, in its order.
   */
  readonly site: AutoMovieGeometryLooseSiteOperations.ILooseSite | null;

  /** Place in the list of bodies of the one to which the points belong, or -1. */
  readonly index: number;
}
