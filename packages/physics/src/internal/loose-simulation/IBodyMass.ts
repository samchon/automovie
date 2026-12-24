import type { IAutoMovieVector3 } from "@automovie/interface";

/** The mass of something rigid, in its own axes. */
export interface IBodyMass {
  /** Kilograms. */
  readonly mass: number;

  /** Its centre, metres. */
  readonly centre: IAutoMovieVector3;

  /** xx, yy, zz, yz, zx, xy about that centre, kg m squared. */
  readonly inertia: Float64Array;
}
