import type { IRange } from "./IRange";
import type { IRates } from "./IRates";

/** A vector over a time with the range of its length. */
export interface ILengthRates extends IRange {
  /** The vector, no longer than the greatest length. */
  readonly vector: IRates;

  /** The square of its length. */
  readonly square: IRates;
}
