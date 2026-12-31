import type { ICrossingDepth } from "./ICrossingDepth";

/** What the cuts of one surface tell about a pair. */
export interface ICrossingReading {
  /** Whether that surface bounds a body. */
  readonly closed: boolean;

  /** Whether a cut parts it. */
  readonly parted: boolean;

  /** Whether `parted` stays as it is whatever the errors are. */
  readonly settled: boolean;

  /** Whether no error adds or removes a crossing of its edges that could change a side. */
  readonly steady: boolean;

  /** The places that are told, from the deepest on. Slits are told only when nothing is parted. */
  readonly places: readonly ICrossingDepth[];

  /** Whether one of them lies beyond what is admitted, or `null` where the errors decide. */
  readonly beyond: boolean | null;

  /** The deepest one is at least this deep, metres. */
  readonly low: number;

  /** The deepest one is at most this deep, metres. */
  readonly high: number;
}
