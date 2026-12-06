import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The rays one near node took so far, with its nearest point.
 */
export interface INearSurfaceTally {
  rays: number;
  depth: number;
  point: IAutoMovieVector3;
}
