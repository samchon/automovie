import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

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

  /**
   * The result of the stance before any adjustment step; the stance's own
   * where it sets a foot as it lowers (`pickUpPosture.staggered`).
   */
  before: Result;

  /**
   * The next admitted stance after this one, read once on demand, for a
   * caller whose later stage refuses this one; only where the choice admits
   * (`IChoice.admit`).
   */
  next?: () => IAutoMovieResult<IChosen<Result>, IAutoMovieMotionError, null>;
}
