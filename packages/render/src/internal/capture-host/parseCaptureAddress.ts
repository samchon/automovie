import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { parseCapturePlanRequest } from "./parseCapturePlanRequest";

/**
 * Read a request from the query of an address, with or without its leading `?`.
 * An invalid query throws with the key it fails at.
 */
export function parseCaptureAddress(
  text: string,
): IAutoMovieCapturePlanRequest {
  return parseCapturePlanRequest(
    new URLSearchParams(text.startsWith("?") ? text.slice(1) : text),
  );
}
