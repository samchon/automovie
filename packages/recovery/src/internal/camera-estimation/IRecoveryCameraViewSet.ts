import type { IAutoMovieRecoveryCameraChartCreation } from "@automovie/interface";

/** Ordered view calibrations and admitted pixel population. */
export interface IRecoveryCameraViewSet {
  charts: IAutoMovieRecoveryCameraChartCreation.IResult[];
  pixels: number;
}
