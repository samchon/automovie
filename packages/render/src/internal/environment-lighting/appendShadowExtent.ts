import type * as THREE from "three";

import { REPEAT_BATCHES } from "../repeat-batching/REPEAT_BATCHES";
import type { IShadowExtents } from "./IShadowExtents";

/** Append a visible object's world sphere to each bounded role it serves. */
export function appendShadowExtent(extents: IShadowExtents, object: THREE.Object3D): void {
  if (!object.castShadow && !object.receiveShadow) return;
  // The meshes that it stands for are listed with their closer bounds.
  if (REPEAT_BATCHES.has(object)) return;
  const drawn: THREE.Object3D & {
    geometry?: THREE.BufferGeometry;
    boundingSphere?: THREE.Sphere | null;
    computeBoundingSphere?: () => void;
  } = object;
  if (drawn.geometry === undefined) return;
  // The renderer culls by the same sphere; what it never culls has no bounds
  // that hold.
  let bounds: THREE.Sphere | null = null;
  if (object.frustumCulled) {
    if (drawn.boundingSphere !== undefined) {
      if (drawn.boundingSphere === null) drawn.computeBoundingSphere?.();
      bounds = drawn.boundingSphere;
    } else {
      if (drawn.geometry.boundingSphere === null)
        drawn.geometry.computeBoundingSphere();
      bounds = drawn.geometry.boundingSphere;
    }
  }
  if (bounds !== null && bounds.isEmpty()) return;
  if (bounds?.radius === Infinity) bounds = null;
  const sphere: THREE.Sphere | null = bounds?.clone().applyMatrix4(object.matrixWorld) ?? null;
  if (object.castShadow) {
    if (sphere === null) extents.casters = null;
    else extents.casters?.push(sphere);
  }
  if (object.receiveShadow) {
    if (sphere === null) extents.receivers = null;
    else extents.receivers?.push(sphere);
  }
}
