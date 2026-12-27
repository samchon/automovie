import type { IAutoMovieRecoveryCameraChartCreation } from "../contracts";

/** Ordered view calibrations and admitted pixel population. */
export interface IRecoveryCameraViewSet {
  charts: IAutoMovieRecoveryCameraChartCreation.IResult[];
  pixels: number;
}
