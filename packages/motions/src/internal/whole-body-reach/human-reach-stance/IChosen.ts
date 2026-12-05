import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";

/**
 * The stance chosen and the one a step left from.
 */
export interface IChosen<Result> {
  /**
   * The stance the body lowered, turned or stepped into; null where the
   * entry's reaches; the last tried where none reaches.
   */
  stance: IPickUpPostureStance | null;

  /** The already tested result of the chosen stance, where the choice needed it. */
  tested: Result | undefined;

  /** The result of the stance before any step. */
  before: Result;
}
