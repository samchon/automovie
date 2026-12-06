import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

/**
 * Parse query text as a capture plan request.
 *
 * @param text Query text, with or without its leading `?`.
 * @returns The parsed request; an invalid address throws.
 */
export function readInspectorAddress(
  text: string,
): IAutoMovieCapturePlanRequest {
  return AutoMovieRenderCapture.parsePlanRequest(
    new URLSearchParams(text.startsWith("?") ? text.slice(1) : text),
  );
}
