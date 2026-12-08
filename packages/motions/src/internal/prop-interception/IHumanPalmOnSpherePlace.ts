import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A hand place: its surface point, its facing into the touched surface and
 * its fingers' direction.
 */
export interface IHumanPalmOnSpherePlace {
  point: IAutoMovieVector3;
  facing: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}
