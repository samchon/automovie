import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/**
 * Store a proxy's world bounds, padded by 32 float32 epsilons scaled by their
 * largest coordinate magnitude (at least 1); inverted bounds leave it out of
 * the broadphase.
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
  const margin: number =
    MARGIN_SCALE *
    Math.max(
      1,
      Math.abs(bounds.min.x),
      Math.abs(bounds.min.y),
      Math.abs(bounds.min.z),
      Math.abs(bounds.max.x),
      Math.abs(bounds.max.y),
      Math.abs(bounds.max.z),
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

/** Exact binary64 value of `32 * 2^-23` (`2^-18`). */
const MARGIN_SCALE: number = 32 / 8_388_608;
