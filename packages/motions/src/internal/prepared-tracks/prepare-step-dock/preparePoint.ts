import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "./ISurface";

/**
 * Place a surface-local metre point in the dock's world frame.
 */
export function preparePoint(
  s: ISurface,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      s.origin,
      AutoMovieCoreQuaternion.rotateVector(s.rotation, local),
    );
}
