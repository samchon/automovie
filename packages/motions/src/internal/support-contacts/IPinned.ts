import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An interval with a pin.
 */
export interface IPinned {
  /**
   * The bounded posture at the interval's eased pose share and action second.
   */
  placed: (
    s: number,
    t: number,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * Direct O(1) posture assembly for a stationary-material interval given a
   * precompiled world root position (zero FK and zero collider minima).
   */
  sample?: (
    s: number,
    root: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * Known endpoint root positions `[start, end]` for non-elevated stationary
   * intervals, avoiding redundant endpoint `placed(0)` / `placed(1)` reads.
   */
  endpoints?: readonly [readonly number[], readonly number[]];

  /**
   * Whether a moving material carries one of its contacts.
   */
  material: boolean;

  /**
   * The exact lift at a ratio of the interval; none without a held leg.
   */
  lift: ((ratio: number, preplaced?: IAutoMovieMotionHumanPosture) => number) | undefined;
}
