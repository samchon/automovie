import type {
  IAutoMoviePlanChunkedSequenceRenderProps,
  IAutoMoviePlanSequenceRenderProps,
  IAutoMovieRenderChunkPlan,
  IAutoMovieSequenceRenderPlan,
} from "@automovie/interface";

import { planChunkedRenderSequence } from "../internal/chunked-sequence/planChunkedRenderSequence";
import { planRenderSequence } from "../internal/chunked-sequence/planRenderSequence";
import { renderChunkedSequence as renderInternal } from "../internal/chunked-sequence/renderChunkedSequence";
import { renderChunkedSequenceAndSee as renderAndSeeInternal } from "../internal/chunked-sequence/renderChunkedSequenceAndSee";

/** Public operations for Auto Movie Render Sequence. */
export namespace AutoMovieRenderSequence {
  /**
   * Use the render spec's output rate and preserve the cut's editorial rate.
   *
   * Store trim, playback and transition timing from the engine timeline.
   */
  export function plan(
    props: IAutoMoviePlanSequenceRenderProps,
  ): IAutoMovieSequenceRenderPlan {
    return planRenderSequence(props);
  }

  /** Capture prepared sequence samples in order and encode the planned frames. */
  export const render: typeof renderInternal = renderInternal;

  /** Render a sequence through the supplied host and retain its review artifact. */
  export const renderAndSee: typeof renderAndSeeInternal = renderAndSeeInternal;

  /**
   * Partition a prepared sequence into independently renderable frame ranges.
   *
   * Preserve each frame's transition blend. Each chunk uses local frame indices
   * in its optional guide-pass outputs. Reject an unknown pass or nonpositive
   * chunk size. The plan still retains every frame.
   */
  export function planChunked(
    props: IAutoMoviePlanChunkedSequenceRenderProps,
  ): IAutoMovieRenderChunkPlan {
    return planChunkedRenderSequence(props);
  }
}
