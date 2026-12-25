/** A force that something led, or a rigid body that is moved here, receives at one second. */
export interface ILooseLoad {
  /** Number of the statement, or -1. */
  readonly statement: number;

  /** Number of the mover that receives it, or -1. */
  readonly mover: number;

  /** Number of the rigid body that receives it, or -1. */
  readonly rigid: number;

  /** Newtons in world axes. */
  readonly force: readonly [number, number, number];

  /** Newton metres beside it. Absent, none. */
  readonly moment?: readonly [number, number, number];

  /** Where it acts, metres in the world. */
  readonly point: readonly [number, number, number];

  /** Points that tell the line of the cord whose twist brings it here. Absent where none does. */
  readonly cord?: readonly number[];
}
