import type { IImpactSystem } from "./IImpactSystem";
import type { ISpareRow } from "./ISpareRow";

/** The rows that can only push apart, seen while all joins hold. */
export interface IProjectedJoins {
  /** Those rows alone. */
  readonly system: IImpactSystem;

  /** Push along each held row that brings it to its speed. */
  readonly given: Float64Array;

  /** Push along each held row against a unit push along each other row. */
  readonly answer: Float64Array;

  /** A held row that contradicts others, or `null`. */
  readonly conflict: ISpareRow | null;
}
