import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

/**
 * Characters the grammar writes that a query keeps readable: list, view, path,
 * focus, colour pair and cut separators.
 */
const READABLE: ReadonlyMap<string, string> = new Map<string, string>([
  ["%2C", ","],
  ["%3A", ":"],
  ["%3B", ";"],
  ["%2F", "/"],
  ["%40", "@"],
  ["%3D", "="],
]);

/**
 * `encodeURIComponent` with the readable separators put back.
 */
function escape(text: string): string {
  return encodeURIComponent(text).replace(
    /%2C|%3A|%3B|%2F|%40|%3D/gu,
    (code: string): string => READABLE.get(code)!,
  );
}

/**
 * Format a capture plan request as query text that keeps the grammar's
 * separators readable.
 *
 * @param request Capture plan request.
 * @returns Query text without a leading `?`.
 */
export function formatInspectorAddress(
  request: IAutoMovieCapturePlanRequest,
): string {
  return AutoMovieRenderCapture.formatPlanRequest(request)
    .map(([key, value]: [key: string, value: string]): string =>
      value === "" ? escape(key) : `${escape(key)}=${escape(value)}`,
    )
    .join("&");
}
