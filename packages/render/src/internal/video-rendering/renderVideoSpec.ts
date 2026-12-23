import type {
  IAutoMovieRenderSpec,
  IAutoMovieResult,
  IAutoMovieSequenceRenderAdapters,
  IAutoMovieSequenceRenderPlan,
  IAutoMovieSequenceRenderResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { planClip } from "../chunked-sequence/planClip";
import { renderChunkedSequence } from "../chunked-sequence/renderChunkedSequence";

/**
 * Render a clip of `durationSeconds` into a video, deterministically: plan it as
 * a sequence with one shot, capture each frame through the host adapter at its
 * exact `t = i / fps`, then encode the frames with the pinned ffmpeg args.
 * On this encoded grid the last frame precedes the exact end, so a shortened
 * last interval has a frame of its own.
 *
 * The schedule and effect order are deterministic; pixel and encoder output
 * depend on the supplied host. The host also owns file and task cleanup when
 * capture or encoding fails.
 */
export async function renderVideoSpec(
  spec: IAutoMovieRenderSpec,
  durationSeconds: number,
  dir: string,
  outputPath: string,
  adapters: IAutoMovieSequenceRenderAdapters,
): Promise<IAutoMovieResult<IAutoMovieSequenceRenderResult, IAutoMovieVideoEncodingError, IAutoMovieSequenceRenderResult.ICapture | null>> {
  const plan: IAutoMovieResult<IAutoMovieSequenceRenderPlan, IAutoMovieVideoEncodingError, null> =
    planClip({ spec, durationSeconds, frameDir: dir, outputPath });
  return plan.success ? renderChunkedSequence(plan.value, adapters) : plan;
}
