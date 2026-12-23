import type { IAutoMovieInspectionTrail } from "@automovie/interface";

export function admitsRoute(
  route: IAutoMovieInspectionTrail.IAuthoredRoute,
): boolean {
  return (
    route.id.trim() !== "" &&
    route.points.length >= 2 &&
    route.requestedSpeed > 0 &&
    route.effectiveSpeed > 0
  );
}
