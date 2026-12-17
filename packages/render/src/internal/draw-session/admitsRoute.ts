import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "../diagnostic-overlays/MAXIMUM_INSPECTION_TRAIL_SAMPLES";

export function admitsRoute(
  route: IAutoMovieInspectionTrail.IAuthoredRoute,
): boolean {
  return (
    route.id.trim() !== "" &&
    route.points.length >= 2 &&
    route.points.length <= MAXIMUM_INSPECTION_TRAIL_SAMPLES &&
    route.requestedSpeed > 0 &&
    route.effectiveSpeed > 0
  );
}
