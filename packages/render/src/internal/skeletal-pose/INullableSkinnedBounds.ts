import type * as THREE from "three";

export interface INullableSkinnedBounds {
  boundingBox: THREE.Box3 | null;
  boundingSphere: THREE.Sphere | null;
}
