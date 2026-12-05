import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The two turns of the contact's direction a law names, unit world axes
 * square to the preferred direction; the default's when absent.
 */
export interface IHumanPalmOnSphereAxes {
  first: IAutoMovieVector3;
  second: IAutoMovieVector3;
}
