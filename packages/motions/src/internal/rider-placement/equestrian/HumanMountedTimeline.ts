import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";

import type { IHumanMountedMembersSupport } from "./IHumanMountedMembersSupport";

/**
 * The clock of a mounted performance.
 */
export interface HumanMountedTimeline {
  /**
   * Each figure's transfer start, local seconds.
   */
  readonly starts: readonly number[];

  /**
   * Each figure's arrival, the transfer's end, local seconds.
   */
  readonly arrivals: readonly number[];

  /**
   * The whole performance, seconds.
   */
  readonly duration: number;

  /**
   * The figure a second falls in and how far its transfer has gone, 0 to 1
   * eased by minimum jerk; 1 through its hold.
   * Parameter t: Local seconds.
   * Returns: The figure's index and the eased ratio.
   */
  readonly at: (t: number) => IAutoMovieMotionHumanMounted.IPhase;

  /**
   * How far a hand has taken the contact it holds at a second, 0 free to 1
   * holding: held through a transfer between two figures that both name it, or
   * from the entry when it already holds the first figure's contact, taken over
   * a transfer into a figure that newly names it, and let go over a transfer
   * into one that drops it.
   * Parameter side: The hand.
   * Returns: A reader of local seconds, giving the ratio.
   */
  readonly prepareHand: (side: AutoMovieHumanSide) => (t: number) => number;

  /**
   * The contact windows of every support, as ratios of the duration.
   * Parameter members: Each figure's supports, with the window each holds.
   * Parameter entry: The supports the entry holds.
   * Returns: The windows.
   */
  readonly windows: (
    members: readonly (readonly IHumanMountedMembersSupport[])[],
    entry: readonly IHumanMountedMembersSupport[],
  ) => IAutoMovieMotionHumanContactWindow[];
}
