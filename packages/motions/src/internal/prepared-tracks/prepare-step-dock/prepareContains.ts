import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurface } from "./ISurface";

/**
 * Check a sole point's horizontal membership in the rectangle.
 */
export function prepareContains(
  s: ISurface,
): (position: IAutoMovieVector3) => boolean {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    s.rotation,
  );
  return (position: IAutoMovieVector3): boolean => {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(position, s.origin),
    );
    return Math.abs(local.x) <= s.x + 1e-6 && Math.abs(local.z) <= s.z + 1e-6;
  };
}
