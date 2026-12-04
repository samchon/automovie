import type { IAutoMovieInspectionTrail } from "@automovie/interface";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";

interface IAdmittedRoute {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly valid: boolean;
}

export interface IRouteAdmission {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly [ROUTE_ADMISSION]: IAdmittedRoute;
}
