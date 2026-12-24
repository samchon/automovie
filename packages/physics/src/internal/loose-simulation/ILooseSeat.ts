/** Where a link stands in the rigid body that carries it. */
export interface ILooseSeat {
  /** Number of the rigid body. */
  readonly rigid: number;

  /** The link in the axes of the link of that body, as a frame that stands. */
  readonly frame: Float64Array;
}
