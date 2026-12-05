import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/** A heading's forward on the floor. */
export function signatureForward(yaw: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.fromHeading(yaw);
}
