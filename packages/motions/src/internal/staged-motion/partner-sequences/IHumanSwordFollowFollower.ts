import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Companion types of HumanSwordFollow.
 */
/**
 * A blade's landing follower.
 */
export interface IHumanSwordFollowFollower {
  /**
   * The displacement to add to the hand at a second since the action's start,
   * world metres.
   */
  at: (t: number) => IAutoMovieVector3;
}
