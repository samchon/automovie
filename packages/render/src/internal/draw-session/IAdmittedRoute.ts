import type { IAutoMovieInspectionTrail } from "@automovie/interface";

/** An authored route and whether Draw admitted it. */
export interface IAdmittedRoute {
  readonly route: IAutoMovieInspectionTrail.IAuthoredRoute;
  readonly valid: boolean;
}
