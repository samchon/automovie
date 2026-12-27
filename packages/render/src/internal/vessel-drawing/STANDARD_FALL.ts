import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The free fall for which a model is drawn whose motion states none, in world axes. */
export const STANDARD_FALL: IAutoMovieVector3 = {
  x: 0,
  y: -AutoMovieGeometryGravity.STANDARD,
  z: 0,
};
