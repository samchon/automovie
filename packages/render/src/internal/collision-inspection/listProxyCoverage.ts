import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";

/** Name the parts without bounds and those that only a proxy shape stands for, in path order. */
export function listProxyCoverage(
  proxies: readonly IPersistentBodyProxy[],
): Pick<IPersistentCollisionWorld, "unboundedParts" | "proxyParts"> {
  const unboundedParts: string[] = [];
  const proxyParts: string[] = [];
  for (const { id, bounded, part } of proxies) {
    if (!bounded) unboundedParts.push(id);
    if (part.geometry?.kind === "shape" && part.geometry.basis === "proxy")
      proxyParts.push(id);
  }
  return {
    unboundedParts: unboundedParts.sort(AutoMovieGeometryText.compareCodeUnits),
    proxyParts: proxyParts.sort(AutoMovieGeometryText.compareCodeUnits),
  };
}
