import type {
  IAutoMovieSequenceRenderAndSeeRequest,
  IAutoMovieSequenceRenderAndSeeResult,
} from "@automovie/interface";
import { planRenderSequence } from "./planRenderSequence";
import { renderChunkedSequence } from "./renderChunkedSequence";

/**
 * Build a sequence render manifest, execute it through host adapters, and
 * return an artifact an agent can inspect without recomputing the cut.
 */
export async function renderChunkedSequenceAndSee(
  request: IAutoMovieSequenceRenderAndSeeRequest,
): Promise<IAutoMovieSequenceRenderAndSeeResult> {
  const plan: ReturnType<typeof planRenderSequence> = planRenderSequence(
    {
      sequence: request.sequence,
      shots: request.shots,
      spec: request.spec,
      frameDir: request.frameDir,
      outputPath: request.outputPath,
    },
  );
  return {
    spec: { ...request.spec },
    sequence: { id: request.sequence.id, fps: request.sequence.fps },
    ...(await renderChunkedSequence(plan, request.adapters)),
  };
}
