import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/**
 * Store a proxy's world bounds, padded by how far single precision may be off at
 * their farthest coordinate. Inverted bounds leave it out of the broadphase.
 */
export function applyProxyBounds(
  proxy: IPersistentBodyProxy,
  bounds: IAutoMovieSubjectBox,
): void {
  if (
    bounds.min.x > bounds.max.x ||
    bounds.min.y > bounds.max.y ||
    bounds.min.z > bounds.max.z
  ) {
    proxy.bounded = false;
    return;
  }
  const margin: number = AutoMovieGeometrySingleRounding.reach(
    bounds.min.x, bounds.min.y, bounds.min.z,
    bounds.max.x, bounds.max.y, bounds.max.z,
  );
  proxy.rawMinX = bounds.min.x;
  proxy.rawMinY = bounds.min.y;
  proxy.rawMinZ = bounds.min.z;
  proxy.rawMaxX = bounds.max.x;
  proxy.rawMaxY = bounds.max.y;
  proxy.rawMaxZ = bounds.max.z;
  proxy.margin = margin;
  proxy.padMinX = bounds.min.x - margin;
  proxy.padMinY = bounds.min.y - margin;
  proxy.padMinZ = bounds.min.z - margin;
  proxy.padMaxX = bounds.max.x + margin;
  proxy.padMaxY = bounds.max.y + margin;
  proxy.padMaxZ = bounds.max.z + margin;
  proxy.bounded = true;
}
