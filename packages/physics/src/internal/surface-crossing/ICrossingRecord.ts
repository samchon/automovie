import type { ICrossingDepth } from "./ICrossingDepth";

/** What is known of the depth of one pair so far. */
export interface ICrossingRecord {
  /** Metres to which the verdict is asked. */
  readonly tolerance: number;

  /** Original error allowances for resolving ties without rounding their sum. */
  readonly errorA: number;
  readonly errorB: number;

  /** Upper bound on their sum, in metres. */
  readonly error: number;

  /** The place farthest beyond what is admitted, or `null`. */
  worst: ICrossingDepth | null;

  /** The deepest place that is admitted and deeper than the tolerance, or `null`. */
  admitted: ICrossingDepth | null;

  /** Whether a place may lie beyond what is admitted and could not be told. */
  open: boolean;
}
