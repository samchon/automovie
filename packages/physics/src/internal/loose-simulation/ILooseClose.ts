import type { ILooseCross } from "./ILooseCross";

/** Two places of loose matter that are near each other in a small step. */
export interface ILooseClose {
  /** The points of the first side, then those of the second. */
  readonly points: readonly number[];

  /** Their shares, those of the second side below 0. */
  readonly shares: readonly number[];

  /** How many of the points are on the first side. */
  readonly own: number;

  /** Unit direction from the second side to the first at the begin of the step. */
  readonly up: readonly [number, number, number];

  /** Metres between both there. */
  readonly gap: number;

  /** Metres between both when they touch. */
  readonly need: number;

  /** The side that goes on as if nothing had met it, 0 for the first and 1 for the second, or `null` when both answer. */
  readonly still: 0 | 1 | null;

  /** What both do. */
  readonly cross: ILooseCross;
}
