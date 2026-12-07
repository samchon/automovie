import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import type { IPutDownTargetTrackMountsItem2 } from "./IPutDownTargetTrackMountsItem2";

/**
 * The authored track and raw ancestor sockets used to reach it.
 */
export interface IPutDownTargetTrack {
  /**
   * The prop that owns the world track.
   */
  reader: IAutoMovieMotionHumanPropReader;
  /**
   * Links in order from the receiver toward the track.
   */
  mounts: readonly IPutDownTargetTrackMountsItem2[];
}
