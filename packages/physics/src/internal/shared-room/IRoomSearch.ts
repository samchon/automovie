import type { ICrossingBudget } from "../surface-crossing/ICrossingBudget";
import type { ICrossingLaw } from "../surface-crossing/ICrossingLaw";
import type { ICrossingPart } from "../surface-crossing/ICrossingPart";

/** Two closed surfaces at their places and what is sought in both. */
export interface IRoomSearch {
  /** The two surfaces, each with a triangle. */
  readonly parts: readonly [ICrossingPart, ICrossingPart];

  /** The labels of their vertices, or `null` where a surface has none. */
  readonly labels: readonly [ArrayLike<number> | null, ArrayLike<number> | null];

  /** What the pair admits between two labels, and which labels are asked. */
  readonly law: ICrossingLaw;

  /**
   * Every depth that a place may admit, and the depth that is always admitted, from the greatest
   * down, metres.
   */
  readonly depths: readonly number[];

  /** Metres beyond an admitted depth up to which bodies only touch. */
  readonly tolerance: number;

  /** Metres by which the errors of the vertices and the rounding may change a depth. */
  readonly error: number;

  /** Metres by which a corner of a piece may lie off its place. */
  readonly grain: number;

  /** Tests that are left. It never falls below 0. */
  readonly budget: ICrossingBudget;
}
