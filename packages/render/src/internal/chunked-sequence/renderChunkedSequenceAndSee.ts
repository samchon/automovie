import type {
  IAutoMovieResult,
  IAutoMovieSequenceRenderAndSeeRequest,
  IAutoMovieSequenceRenderAndSeeResult,
  IAutoMovieSequenceRenderResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { planRenderSequence } from "./planRenderSequence";
import { renderChunkedSequence } from "./renderChunkedSequence";

/**
 * Build a sequence render manifest, execute it through host adapters, and
 * return an artifact an agent can inspect without recomputing the cut.
 */
export async function renderChunkedSequenceAndSee(
  request: IAutoMovieSequenceRenderAndSeeRequest,
): Promise<IAutoMovieResult<IAutoMovieSequenceRenderAndSeeResult, IAutoMovieVideoEncodingError, IAutoMovieSequenceRenderResult.ICapture | null>> {
  const plan: ReturnType<typeof planRenderSequence> = planRenderSequence({
    production: request.production,
    spec: request.spec,
    frameDir: request.frameDir,
    outputPath: request.outputPath,
  });
  const rendered = await renderChunkedSequence(plan, request.adapters);
  if (!rendered.success) return rendered;
  return {
    ...rendered,
    value: {
      spec: { ...request.spec },
      sequence: { id: request.production.sequenceId, fps: plan.sequenceFps },
      ...rendered.value,
    },
  };
}
