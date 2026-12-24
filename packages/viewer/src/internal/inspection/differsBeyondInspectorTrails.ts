import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { writeInspectorInspection } from "./writeInspectorInspection";

/**
 * Whether two requests inspect differently in anything besides which trails
 * they sample, how far and how finely.
 */
export function differsBeyondInspectorTrails(
  request: Pick<IAutoMovieCapturePlanRequest, "inspection">,
  other: Pick<IAutoMovieCapturePlanRequest, "inspection">,
): boolean {
  const { trail, reach, ticks }: IAutoMovieCapturePlanRequest["inspection"] =
    other.inspection;
  return (
    writeInspectorInspection({
      inspection: { ...request.inspection, trail, reach, ticks },
    }) !== writeInspectorInspection(other)
  );
}
