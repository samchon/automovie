import type { ILooseRule } from "./ILooseRule";

/** Two loose parts that may meet, or one that may meet itself. */
export interface ILooseCross {
  /** Number of the first part. */
  readonly first: number;

  /** Number of the other one, not below the first. */
  readonly second: number;

  /** Metres between their middles where both touch. */
  readonly near: number;

  /** What both do. */
  readonly rule: ILooseRule;

  /** Numbers of the material of each side among those of its matter. Without them each has its first one. */
  readonly kinds?: readonly [number, number];

  /**
   * The same two for each material of the first with each one of the second, those of the second counting faster,
   * where one of both has several. Without them this stands for all.
   */
  readonly runs?: readonly ILooseCross[];
}
