import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * A contact as a plan places it: with the index of the stance it was last set
 * down in, its identity among the plan's contacts and its limb.
 */
export interface ISupportContactPlaced
  extends IAutoMovieMotionHumanSupport.IContact {
  /**
   * The stance it was set down in.
   */
  placed: number;

  /**
   * Its index among the plan's distinct contacts: two contacts are one where
   * they touch the same target in the same way with the same part and inset
   * since the same stance.
   */
  identity: number;

  /**
   * The index of the limb it belongs to, which steps as one: a foot and its
   * knee are one leg, a hand its arm; a part of the trunk is its own, since the
   * trunk rolls from one to another and never steps.
   */
  limb: number;
}
