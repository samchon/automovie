import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

/**
 * The options a capture command takes for a request, one argument each, in the
 * grammar's order.
 *
 * The `=` form is used for every option, so a value that starts with `-`, such
 * as an axis cut `-x:0.2`, or that is empty stays the option's value.
 */
export function formatInspectorOptions(
  request: IAutoMovieCapturePlanRequest,
): string[] {
  return AutoMovieRenderCapture.formatPlanRequest(request).map(
    ([key, value]: [key: string, value: string]): string => `--${key}=${value}`,
  );
}
