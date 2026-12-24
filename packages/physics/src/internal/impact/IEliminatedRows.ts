import type { ISpareRow } from "./ISpareRow";

/** What a set of linear conditions gives. */
export interface IEliminatedRows {
  /** The solution of each right side, unknown by unknown. A spare unknown is 0. */
  readonly solution: Float64Array;

  /** The conditions that were not needed. */
  readonly spare: readonly ISpareRow[];
}
