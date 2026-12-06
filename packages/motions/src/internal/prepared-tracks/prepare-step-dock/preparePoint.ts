import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "./ISurface";

/**
 * Place a surface-local metre point in the dock's world frame.
 */
export function preparePoint(
  s: ISurface,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      s.origin,
      AutoMovieEngineQuaternion.rotateVector(s.rotation, local),
    );
}
