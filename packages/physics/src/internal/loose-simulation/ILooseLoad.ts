/** A force that something led receives at one second. */
export interface ILooseLoad {
  /** Number of the statement, or -1. */
  readonly statement: number;

  /** Number of the mover that receives it. */
  readonly mover: number;

  /** Newtons in world axes. */
  readonly force: readonly [number, number, number];

  /** Newton metres beside it. Absent, none. */
  readonly moment?: readonly [number, number, number];

  /** Where it acts, metres in the world. */
  readonly point: readonly [number, number, number];
}
