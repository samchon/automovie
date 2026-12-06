import type { IAutoMovieInspectionTrail } from "@automovie/interface";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";
import type { IAdmittedRoute } from "./IAdmittedRoute";

export interface IRouteAdmission {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly [ROUTE_ADMISSION]: IAdmittedRoute;
}
