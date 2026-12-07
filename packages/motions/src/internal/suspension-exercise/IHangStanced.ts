import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IHangStaged } from "./IHangStaged";

/**
 * A hang's stances as the support law's, the places their holds are staged at,
 * and the second the last one is taken.
 */
export interface IHangStanced {
  /** The support law's stances, in the order of their instants. */
  stances: readonly IAutoMovieMotionHumanSupport.IStance[];

  /** The places the stances' holds are staged at. */
  staged: readonly IHangStaged[];

  /** The second the last stance is taken. */
  end: number;
}
