import type { IAutoMoviePlaybackTimeline } from "@automovie/interface";

/**
 * The cut and the drawn instants a delivered cut is planned from.
 */
export interface IPlanDeliveredCutProps {
  /**
   * The film's cut on the output clock, entries in sequence order with
   * non-decreasing starts.
   */
  timeline: IAutoMoviePlaybackTimeline;

  /**
   * The drawn frames' instants in output seconds, increasing.
   */
  times: readonly number[];
}
