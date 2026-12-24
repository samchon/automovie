/** A linear condition that follows from others, or that nothing here can change. */
export interface ISpareRow {
  /** Its number. */
  readonly row: number;

  /** The condition with the greatest share in it, or -1. */
  readonly by: number;

  /** What it lacks for each right side. */
  readonly rest: Float64Array;

  /** Greatest term that went into each rest. */
  readonly scale: Float64Array;
}
