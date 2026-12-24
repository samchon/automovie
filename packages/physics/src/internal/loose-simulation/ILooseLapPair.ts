import type { ILooseCross } from "./ILooseCross";
import type { ILooseLap } from "./ILooseLap";

/** A point or a piece of a cord that may meet a piece of a cord in a step. */
export interface ILooseLapPair {
  /** Number of the point, or that of the piece behind all points. */
  readonly a: number;

  /** Number of the other piece. */
  readonly b: number;

  /** What both do. */
  readonly cross: ILooseCross;

  /** What was kept there, or of the same place on a neighbouring piece from which it came. `null` for nothing. */
  readonly last: ILooseLap | null;

  /** Whether both were let go and are not apart since. */
  readonly gone: boolean;
}
