import type { IAutoMovieVector3 } from "@automovie/interface";

/** Pre-reduced rigid-body mass, centre, and inertia inverse at one flight instant. */
export interface IFreeFlightInertiaSample {
  readonly centre: IAutoMovieVector3;
  readonly relative: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly solve: (angularMomentum: IAutoMovieVector3) => IAutoMovieVector3;
}
