/** Where a link stands in the rigid body that carries it. */
export interface ILooseSeat {
  /** Number of the rigid body. */
  readonly rigid: number;

  /** The link in the axes of the link of that body, as a frame that stands. Upright for one that moves in it. */
  readonly frame: Float64Array;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;
}
