import type { IAutoMoviePlanViewerFrameTimesRequest } from "@automovie/interface";

import { buildEncodedFrameTimes } from "../internal/encoded-timing/buildEncodedFrameTimes";
import { planViewerFrameTimes as planViewerFrameTimesInternal } from "../internal/encoded-timing/planViewerFrameTimes";

/** Capture times on a film's encoded grid and explicitly requested seconds. */
export namespace AutoMovieRenderScrub {
  /** Sample the encoded grid without appending the exact clip end. */
  export function frameTimes(fps: number, durationSeconds: number): number[] {
    return buildEncodedFrameTimes(fps, durationSeconds);
  }

  /** Keep explicit seconds and align interval samples to the encoded grid. */
  export function planViewerFrameTimes(
    request: IAutoMoviePlanViewerFrameTimesRequest,
  ): number[] {
    return planViewerFrameTimesInternal(request);
  }
}
