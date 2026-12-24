/** What carries a link of a rig: a rigid body that is moved here, or something that leads. */
export interface ILooseCarrier {
  /** Number of the mover, or -1. */
  readonly mover: number;

  /** Number of the rigid body, or -1. */
  readonly rigid: number;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;

  /** The link in the axes of its carrier, as a frame that stands. Upright for one that moves in it. */
  readonly frame: Float64Array;

  /** Whether its movement is given. Else it stands against the root of its body as at the begin. */
  readonly known: boolean;
}
