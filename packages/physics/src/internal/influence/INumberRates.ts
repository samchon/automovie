import type { IRange } from "./IRange";
import type { IRates } from "./IRates";

/** A number over a time that is read at both ends, with its range. */
export interface INumberRates extends IRange {
  /** Its value at the begin. */
  readonly from: number;

  /** Its value at the end. */
  readonly to: number;

  /** How fast it changes. */
  readonly rates: IRates;
}
