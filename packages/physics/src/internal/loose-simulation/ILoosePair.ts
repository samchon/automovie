import type { ILooseRule } from "./ILooseRule";

/** A point or a piece of a cord that may meet a led solid. */
export interface ILoosePair {
  /** Number of the point, or that of the piece behind all points. */
  readonly item: number;

  /** The one point, or both points of the piece. */
  readonly points: readonly number[];

  /** Number of the solid. */
  readonly solid: number;

  /** Number of the cord. */
  readonly cord: number;

  /** Where its marks stand in the state. */
  readonly slot: number;

  /** What both do. */
  readonly rule: ILooseRule;

  /** Number of the material there among those of the matter. Without it the first one counts. */
  readonly kind?: number;
}
