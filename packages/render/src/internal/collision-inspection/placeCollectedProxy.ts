import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionPartRead } from "./ICollisionPartRead";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import { applyProxyBounds } from "./applyProxyBounds";

/** Place the entry of one part that its mesh of many parts has read. */
export function placeCollectedProxy(
  proxy: IPersistentBodyProxy,
  read: ICollisionPartRead,
): void {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = read.part.geometry;
  proxy.part = read.part;
  proxy.surface = read.surface;
  proxy.reason = read.reason;
  proxy.shapeCollider = null;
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
    proxy.shapeCollider = geometry.collider;
  } catch (_error) {
    proxy.bounded = false;
  }
}
