import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import type { IAdmittedRoute } from "./IAdmittedRoute";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";

export interface IRouteAdmission {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly [ROUTE_ADMISSION]: IAdmittedRoute;
}
