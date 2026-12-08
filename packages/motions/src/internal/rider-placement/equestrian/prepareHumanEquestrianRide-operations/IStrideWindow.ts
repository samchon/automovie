import type { IAutoMovieMotionHumanRide } from "@automovie/interface";

import type { IHumanEquestrianRhythmStride } from "../IHumanEquestrianRhythmStride";

/**
 * One response and its independently sampled actual hoof clock.
 */
export interface IStrideWindow extends IAutoMovieMotionHumanRide.IEquestrianStride {
  /**
   * The track's distinct touchdowns, ride-local seconds in increasing order.
   */
  times: readonly number[];
  phaseAt(t: number): number;
  rock(phase: number, weight: number): IHumanEquestrianRhythmStride;
}
