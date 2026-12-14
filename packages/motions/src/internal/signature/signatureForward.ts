import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A heading's forward on the floor. */
export function signatureForward(yaw: number): IAutoMovieVector3 {
  return AutoMovieCoreVector3.fromHeading(yaw);
}
