import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/**
 * Store a proxy's world bounds, padded by how far single precision may be off at
 * their farthest coordinate. Inverted bounds leave it out of the broadphase.
 */
export function applyProxyBounds(
  proxy: IPersistentBodyProxy,
  { min, max }: IAutoMovieSubjectBox,
): void {
  if (min.x > max.x || min.y > max.y || min.z > max.z) {
    proxy.bounded = false;
    return;
  }
  const margin: number =
    AutoMovieGeometrySingleRounding.reach(min.x, min.y, min.z, max.x, max.y, max.z);
  proxy.bounds.set([
    min.x - margin,
    min.y - margin,
    min.z - margin,
    max.x + margin,
    max.y + margin,
    max.z + margin,
  ]);
  proxy.bounded = true;
}
