import type {
  IAutoMovieRenderAndSeeRequest,
  IAutoMovieRenderAndSeeResult,
} from "@automovie/interface";

import { renderVideoSpec } from "./renderVideoSpec";

/**
 * Render a clip and return the encoded output plus explicit frame artifacts.
 * The function still performs only deterministic orchestration over injected
 * host I/O; its value is the metadata contract that lets an agent inspect
 * what was captured without guessing paths or sample times.
 */
export async function renderVideoSpecAndSee(
  request: IAutoMovieRenderAndSeeRequest,
): Promise<IAutoMovieRenderAndSeeResult> {
  return {
    spec: { ...request.spec },
    durationSeconds: request.durationSeconds,
    ...(await renderVideoSpec(
      request.spec,
      request.durationSeconds,
      request.frameDir,
      request.outputPath,
      request.adapters,
    )),
  };
}
