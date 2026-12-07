import type {
  IAutoMoviePathFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../diagnostic-overlays/MAXIMUM_INSPECTION_TRAIL_SAMPLES";

/**
 * A baked walk's positions as trail route points: every keyframe, or, past the
 * trail sampler's limit, both ends and an even subset between them.
 */
export function filmRoutePoints(
  frames: readonly IAutoMoviePathFrame[],
): IAutoMovieVector3[] {
  const count: number = Math.min(
    frames.length,
    MAXIMUM_INSPECTION_TRAIL_SAMPLES,
  );
  return Array.from(
    { length: count },
    (_: unknown, k: number): IAutoMovieVector3 => {
      const index: number =
        count === 1 ? 0 : Math.round((k * (frames.length - 1)) / (count - 1));
      const { x, y, z } = frames[index]!.position;
      return { x, y, z };
    },
  );
}
