import type { IEliminatedRows } from "./IEliminatedRows";
import type { ISpareRow } from "./ISpareRow";

/** Conflict-detection state over the held rows alone (without computing the free-row Schur complement). */
export interface IJoinConflictState {
  readonly factor?: IEliminatedRows;
  readonly spare: ISpareRow[];
  readonly pivoted: Uint8Array;
  conflict: ISpareRow | null;
}
