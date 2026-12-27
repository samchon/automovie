import * as THREE from "three";

import { REPEAT_BATCHES } from "../repeat-batching/REPEAT_BATCHES";

/** The bounds of what throws and what receives shadows, in world space. */
export function readShadowExtents(root: THREE.Object3D): {
  /** Null when one of them has no known bounds. */
  casters: THREE.Sphere[] | null;

  /** Null when one of them has no known bounds. */
  receivers: THREE.Sphere[] | null;
} {
  let casters: THREE.Sphere[] | null = [];
  let receivers: THREE.Sphere[] | null = [];
  root.traverseVisible((object: THREE.Object3D): void => {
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
      if (sphere === null) casters = null;
      else casters?.push(sphere);
    }
    if (object.receiveShadow) {
      if (sphere === null) receivers = null;
      else receivers?.push(sphere);
    }
  });
  return { casters, receivers };
}
