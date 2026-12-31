import type { ICrossingDepth } from "./ICrossingDepth";

/** What is known of the depth of one pair so far. */
export interface ICrossingRecord {
  /** Metres to which the verdict is asked. */
  readonly tolerance: number;

  /**
   * Metres by which the vertices of both surfaces together may misstate a depth, by their stated
   * errors and by the rounding of their places.
   */
  readonly error: number;

  /** The place farthest beyond what is admitted, or `null`. */
  worst: ICrossingDepth | null;

  /** The deepest place that is admitted and deeper than the tolerance, or `null`. */
  admitted: ICrossingDepth | null;

  /** Whether a place may lie beyond what is admitted and could not be told. */
  open: boolean;
}
