import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";

/** A body that leaves its support with a turning speed and shapes of its own. */
export interface IFreeFlightSpinProps {
  /** Seconds at which the shape's course may bend: release, posture keys and touchdown, ascending. */
  readonly knots: readonly number[];

  /** The posed body's mass at a time. */
  shape(second: number): IFreeFlightInertiaSample;

  /** Angular velocity at release in the axes of the released body, radians a second. */
  readonly spin: IAutoMovieVector3;
}
