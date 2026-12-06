import type { IAutoMovieMotionFrameTargetSegment } from "@automovie/interface";

/**
 * A link's four faces, in the order `under` breaks ties.
 */
export const HUMAN_UNDER_FACES: readonly NonNullable<
  IAutoMovieMotionFrameTargetSegment["face"]
>[] = ["front", "back", "left", "right"];
