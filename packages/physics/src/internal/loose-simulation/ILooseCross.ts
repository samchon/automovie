import type { ILooseRule } from "./ILooseRule";

/** Two cords that may meet, or one that may meet itself. */
export interface ILooseCross {
  /** Number of the first cord. */
  readonly first: number;

  /** Number of the other one, not below the first. */
  readonly second: number;

  /** Metres between their middles where both touch. */
  readonly near: number;

  /** What both do. */
  readonly rule: ILooseRule;
}
