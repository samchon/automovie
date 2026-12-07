import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A heading's forward on the floor. */
export function signatureForward(yaw: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.fromHeading(yaw);
}
