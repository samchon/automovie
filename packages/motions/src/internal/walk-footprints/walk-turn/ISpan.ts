import type { IKnot } from "./IKnot";

/**
 * The curve between two knots: its length in seconds and its rates at both
 * ends, degrees per second.
 */
export interface ISpan {
  start: IKnot;
  end: IKnot;
  length: number;
  startRate: number;
  endRate: number;
}
