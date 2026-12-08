import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import type { IRouteAdmission } from "./IRouteAdmission";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";
import { admitsRoute } from "./admitsRoute";

/** Bind admission to a fixed descriptor supplied by its producer. */
export function prepareMotionTrailRoute(
  route: IAutoMovieInspectionTrail.IAuthoredRoute,
): IRouteAdmission {
  return { route, [ROUTE_ADMISSION]: { route, valid: admitsRoute(route) } };
}
