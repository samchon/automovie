import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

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
   * Whether a moving material carries one of its contacts.
   */
  material: boolean;

  /**
   * The exact lift at a ratio of the interval; none without a held leg.
   */
  lift: ((ratio: number) => number) | undefined;
}
