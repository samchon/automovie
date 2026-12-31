import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { ICollisionPartRead } from "./ICollisionPartRead";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import { applyProxyBounds } from "./applyProxyBounds";

/**
 * Give a proxy the part that was read for it, and its bounds.
 *
 * The box of a shape is rounded outward and prepared once for this placement, so
 * the tree, the motion search and an exact contact can all read the same one.
 */
export function placeCollectedProxy(
  proxy: IPersistentBodyProxy,
  read: ICollisionPartRead,
): void {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = read.part.geometry;
  const prior = proxy.part.geometry;
  const bounds = proxy.shapeBounds;
  delete proxy.placedBox;
  delete proxy.shapeBounds;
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
    const { shape, pose } = geometry.collider;
    // Collection constructs a new local shape even for a pure translation.
    // Scale, shear or a changed mesh can change it without changing the id.
    const measure = bounds && prior?.kind === "shape" &&
      samePlainValue(prior.collider.shape, shape)
      ? bounds
      : AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape, true);
    const box = measure(pose);
    applyProxyBounds(proxy, box);
    proxy.shapeBounds = measure;
    proxy.placedBox = box;
  } catch (_error) {
    proxy.bounded = false;
  }
}
