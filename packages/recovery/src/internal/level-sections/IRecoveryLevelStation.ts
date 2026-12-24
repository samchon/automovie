import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "./IRecoveryLevelGroup";

/** One cut of the sweep, or the two cuts of a height where the shape changes. */
export interface IRecoveryLevelStation {
  /** The height, in millimetres. */
  heightMm: number;

  /** The curves that arrive from below. */
  before: IRecoveryLevelContour[];

  /**
   * The curves that go on above. Null where they are the curves from below and
   * one cut is enough.
   */
  after: IRecoveryLevelContour[] | null;

  /**
   * Curves of each cut that are not among its curves, because they end at this
   * height: at the point of a cone, at a ridge, or flat just before a ridge.
   */
  ended: { before: IRecoveryLevelContour[]; after: IRecoveryLevelContour[] };

  /** How the two hang together, for a height with two cuts. */
  groups: IRecoveryLevelGroup[];
}
