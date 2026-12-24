import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionPartRead } from "./ICollisionPartRead";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import { applyProxyBounds } from "./applyProxyBounds";

/** Give a proxy the part that was read for it, and its padded bounds. */
export function placeCollectedProxy(
  proxy: IPersistentBodyProxy,
  read: ICollisionPartRead,
): void {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = read.part.geometry;
  proxy.part = read.part;
  proxy.surface = read.surface;
  proxy.reason = read.reason;
  proxy.bounded = false;
  if (geometry === null) return;
  if (geometry.kind === "envelope") {
    applyProxyBounds(proxy, geometry.bounds);
    return;
  }
  try {
    applyProxyBounds(
      proxy,
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(
        geometry.collider.shape,
      )(geometry.collider.pose),
    );
  } catch (_error) {
    proxy.bounded = false;
  }
}
