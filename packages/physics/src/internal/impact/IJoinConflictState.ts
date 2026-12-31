import type { ISpareRow } from "./ISpareRow";

/** Conflict-detection state over the held rows alone (without computing the free-row Schur complement). */
export interface IJoinConflictState {
  /** Responses to the requested speeds followed by the free rows, held row first. */
  readonly solution: Float64Array;
  readonly spare: ISpareRow[];
  readonly pivoted: Uint8Array;
  conflict: ISpareRow | null;
}
