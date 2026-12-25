import type { ICollisionWorkBudget } from "./ICollisionWorkBudget";

/** Work that a check of the motion between two frames may still spend, by kind. */
export interface IMotionCollisionWorkBudget extends ICollisionWorkBudget {
  /** Halvings of a span. */
  depth?: number | null;
}
